import fs from 'node:fs';
import os from 'node:os';
import { ErrorCodes, QanError } from '../errors.js';
import { redact } from '../redact.js';
import { decidePlatform, type ArchDecision } from './arch.js';
import { buildDockerRunArgs, type DockerRunSpec } from './args.js';
import { type ExecResult, type ExecRunner } from './exec.js';
import { parseQvmctlFailure } from './logs.js';
import { isWsl, resolveDockerSocket } from './paths.js';
import { silentUi, type DockerUi } from './ui.js';

export interface DockerCheck {
  serverVersion: string;
  dockerArch: string;
  decision: ArchDecision;
  socketPath?: string;
}

export interface DockerRunnerOptions {
  exec: ExecRunner;
  hostArch?: string;
  platform?: NodeJS.Platform;
  env?: NodeJS.ProcessEnv;
  requestedPlatform?: string;
  wslInterop?: 'linux' | 'windows';
  procVersion?: string;
  home?: string;
  socketExists?: (candidate: string) => boolean;
  configuredSocket?: string;
  ui?: DockerUi;
  secrets?: readonly string[];
  verbose?: boolean;
}

export class DockerRunner {
  private readonly exec: ExecRunner;
  private readonly hostArch: string;
  private readonly platform: NodeJS.Platform;
  private readonly env: NodeJS.ProcessEnv;
  private readonly requestedPlatform?: string;
  private readonly wslInterop: 'linux' | 'windows';
  private readonly procVersion: string;
  private readonly home: string;
  private readonly socketExists: (candidate: string) => boolean;
  private readonly configuredSocket?: string;
  private readonly ui: DockerUi;
  private readonly secrets: readonly string[];
  private readonly verbose: boolean;

  constructor(options: DockerRunnerOptions) {
    this.exec = options.exec;
    this.hostArch = options.hostArch ?? process.arch;
    this.platform = options.platform ?? process.platform;
    this.env = options.env ?? process.env;
    this.requestedPlatform = options.requestedPlatform;
    this.wslInterop = options.wslInterop ?? 'linux';
    this.procVersion = options.procVersion ?? '';
    this.home = options.home ?? os.homedir();
    this.socketExists = options.socketExists ?? ((candidate) => fs.existsSync(candidate));
    this.configuredSocket = options.configuredSocket;
    this.ui = options.ui ?? silentUi;
    this.secrets = options.secrets ?? [];
    this.verbose = options.verbose ?? false;
  }

  async check(): Promise<DockerCheck> {
    let version: ExecResult;
    try {
      version = await this.exec.exec('docker', ['version', '--format', '{{.Server.Version}}']);
    } catch (cause) {
      throw dockerSpawnError(cause);
    }

    if (version.exitCode !== 0 || version.stdout.trim() === '') {
      throw new QanError(
        ErrorCodes.DOCKER_DAEMON,
        'Docker is installed, but the daemon is not responding.',
        'Start Docker Desktop or the docker service, then rerun `qan doctor`.',
      );
    }

    const info = await this.exec.exec('docker', ['info', '--format', '{{.Architecture}}']);
    const dockerArch = info.exitCode === 0 ? info.stdout.trim() : this.hostArch;
    const decision = decidePlatform({
      hostArch: this.hostArch,
      dockerArch,
      requestedPlatform: this.requestedPlatform,
    });

    if (decision.warning) this.ui.warn(decision.warning);

    const socketPath = resolveDockerSocket({
      configured: this.configuredSocket,
      env: this.env,
      platform: this.platform,
      home: this.home,
      exists: this.socketExists,
    });

    return {
      serverVersion: version.stdout.trim(),
      dockerArch,
      decision,
      socketPath,
    };
  }

  async imagePresent(image: string): Promise<boolean> {
    const inspect = await this.exec.exec('docker', [
      'image',
      'inspect',
      image,
      '--format',
      '{{.Id}}',
    ]);
    return inspect.exitCode === 0 && inspect.stdout.trim().length > 0;
  }

  async pull(image: string, mode: 'missing' | 'always' = 'missing'): Promise<void> {
    const status = await this.check();
    if (status.decision.error) throw status.decision.error;

    if (mode === 'missing') {
      const inspect = await this.exec.exec('docker', [
        'image',
        'inspect',
        image,
        '--format',
        '{{.Id}}',
      ]);
      if (inspect.exitCode === 0 && inspect.stdout.trim().length > 0) return;
    }

    const args = ['pull'];
    if (status.decision.platform) args.push('--platform', status.decision.platform);
    args.push(image);

    const spinner = this.ui.spin(`Pulling ${image}`);
    const result = await this.exec.exec('docker', args, {
      onStdout: (chunk) => spinner.text(chunk),
      onStderr: (chunk) => spinner.text(chunk),
    });
    if (result.exitCode !== 0) {
      spinner.fail(`Could not pull ${image}`);
      throw new QanError(
        ErrorCodes.IMAGE_PULL_FAILED,
        parseQvmctlFailure(result),
        'Check the image tag (images.qvmctl) and that this machine can reach Docker Hub.',
      );
    }
    spinner.succeed(`Pulled ${image}`);
  }

  async run(
    spec: Omit<DockerRunSpec, 'platform' | 'host' | 'dockerSocket'> & {
      dockerSocket?: string;
    },
  ): Promise<ExecResult> {
    const status = await this.check();
    if (status.decision.error) throw status.decision.error;

    const args = buildDockerRunArgs({
      ...spec,
      platform: status.decision.platform,
      dockerSocket: spec.dockerSocket ?? status.socketPath,
      host: {
        platform: this.platform,
        wsl: isWsl(this.env, this.procVersion),
        wslInterop: this.wslInterop,
      },
    });

    const rendered = redact(['docker', ...args].join(' '), this.secrets);
    if (this.verbose) this.ui.info(rendered);
    const isDeploy = spec.qvmctlArgs[0] === 'deploy';

    let result = await this.execDocker(args);
    for (let pulled = 0; pulled < 4 && result.exitCode !== 0; pulled += 1) {
      const image = missingArmToolchainImage(result);
      const platform = status.decision.platform;
      if (!image || !platform) break;
      this.ui.info(
        `Pulling ${image} for ${platform}. This toolchain image has no build for the host architecture.`,
      );
      const pull = await this.exec.exec('docker', ['pull', '--platform', platform, image]);
      if (pull.exitCode !== 0) {
        throw new QanError(
          ErrorCodes.IMAGE_PULL_FAILED,
          parseQvmctlFailure(pull),
          'Check that this machine can reach Docker Hub, then rerun the deploy.',
        );
      }
      result = await this.execDocker(args);
    }
    for (
      let attempt = 0;
      attempt < 4 && result.exitCode !== 0 && isPreBroadcastTimeout(result);
      attempt += 1
    ) {
      this.ui.info('Public RPC timed out before the transaction was sent. Trying once more.');
      result = await this.execDocker(args);
    }

    if (result.exitCode !== 0 && isAwaitTimeout(result)) {
      this.ui.info(
        'qvmctl broadcast the transaction, then lost the receipt. qan will wait for it.',
      );
      return result;
    }

    if (result.exitCode !== 0 && isDeploy && isUncertainBroadcast(result)) {
      this.ui.info(
        'The RPC dropped a deploy POST that may already be mined. qan will look it up instead of sending another transaction.',
      );
      return result;
    }

    if (result.exitCode !== 0) {
      const message = parseQvmctlFailure(result);
      throw new QanError(
        ErrorCodes.QVMCTL_FAILED,
        message,
        hintForQvmctl(message, { arm64: isArm64(this.hostArch) }),
      );
    }
    return result;
  }

  private execDocker(args: string[]): Promise<ExecResult> {
    return this.exec.exec('docker', args, {
      onStdout: (chunk) => {
        if (this.verbose) this.ui.info(chunk.trimEnd());
      },
      onStderr: (chunk) => {
        if (this.verbose) this.ui.info(chunk.trimEnd());
      },
    });
  }
}

function isAwaitTimeout(result: ExecResult): boolean {
  const message = parseQvmctlFailure(result);
  if (/insufficient funds|invalid xlink/i.test(message)) return false;
  if (!txHashIn(result)) return false;
  return /failed to await transaction|context deadline exceeded/i.test(
    `${message}\n${result.stdout}\n${result.stderr}`,
  );
}

const PRE_BROADCAST =
  /failed to get latest from nonce|failed to suggest gas price|create deployer failed/i;

function isPreBroadcastTimeout(result: ExecResult): boolean {
  const message = parseQvmctlFailure(result);
  const text = `${result.stdout}\n${result.stderr}`;
  if (/insufficient funds|invalid xlink/i.test(message)) return false;
  if (message.includes('failed to await transaction')) return false;
  if (txHashIn(result)) return false;
  return PRE_BROADCAST.test(text);
}

/** A deploy POST timed out with no hash. The node may already have the transaction. */
export function isUncertainBroadcast(result: ExecResult): boolean {
  const message = parseQvmctlFailure(result);
  const text = `${result.stdout}\n${result.stderr}`;
  if (/insufficient funds|invalid xlink/i.test(message)) return false;
  if (message.includes('failed to await transaction')) return false;
  if (txHashIn(result)) return false;
  if (PRE_BROADCAST.test(text)) return false;
  return /deploy contract failed/i.test(message) && /context deadline exceeded/i.test(text);
}

function missingArmToolchainImage(result: ExecResult): string | undefined {
  const text = `${result.stdout}\n${result.stderr}`;
  if (!/no matching manifest for linux\/arm64/i.test(text)) return undefined;
  const match = text.match(/No such image: ([^\s"']+)/);
  return match?.[1];
}

function txHashIn(result: ExecResult): boolean {
  return /0x[a-fA-F0-9]{64}(?![a-fA-F0-9])/.test(`${result.stdout}\n${result.stderr}`);
}

function isArm64(arch: string): boolean {
  const reported = arch.toLowerCase();
  return reported === 'arm64' || reported === 'aarch64';
}

function hintForQvmctl(message: string, context: { arm64: boolean } = { arm64: false }): string {
  if (/insufficient funds/i.test(message)) {
    return 'This account has no QANX for gas. Request some at https://faucet.qanplatform.com from a normal browser (the faucet uses reCAPTCHA), then rerun the deploy.';
  }
  if (/pretest failed/i.test(message) && context.arm64) {
    return 'The QVM pretest uses ptrace, and that aborts under amd64 emulation on Apple Silicon. The contract compiled. Deploy it from an amd64 machine.';
  }
  if (/invalid xlink/i.test(message)) {
    return 'The testnet rejected this key because it is not an XLINK address. Start qanplatform/xlink:testnet, fund the address it prints, and deploy with the privkey from that volume. https://docs.qanplatform.com/testnet/setup/qan-xlink/docker';
  }
  if (
    /context deadline exceeded|failed to get latest from nonce|failed to suggest gas price/i.test(
      message,
    )
  ) {
    return 'The public testnet RPC dropped the call. Run the command again. `qan doctor` checks that chain id 1121 still answers.';
  }
  return 'Rerun with --verbose for the redacted log. `qan doctor` checks Docker, the image arch, and the RPC.';
}

function dockerSpawnError(cause: unknown): QanError {
  const code = typeof cause === 'object' && cause && 'code' in cause ? String(cause.code) : '';
  if (code === 'ENOENT') {
    return new QanError(
      ErrorCodes.DOCKER_MISSING,
      'Docker is not installed, or it is not on PATH.',
      'Install Docker Desktop (or the Docker engine) and rerun `qan doctor`.',
      { cause },
    );
  }
  return new QanError(
    ErrorCodes.DOCKER_DAEMON,
    'Could not talk to Docker.',
    'Start Docker and confirm `docker version` prints a server version.',
    { cause },
  );
}
