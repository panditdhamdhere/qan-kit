import { describe, expect, it } from 'vitest';
import type { ExecResult, ExecRunner } from './exec.js';
import { DockerRunner } from './runner.js';
import { silentUi } from './ui.js';

function fakeExec(handler: (args: readonly string[]) => ExecResult | Promise<ExecResult>): {
  runner: ExecRunner;
  calls: string[][];
} {
  const calls: string[][] = [];
  return {
    calls,
    runner: {
      async exec(_file, args) {
        calls.push([...args]);
        return handler(args);
      },
    },
  };
}

describe('DockerRunner', () => {
  it('reports a dead daemon when the server version is empty', async () => {
    const { runner } = fakeExec(() => ({ exitCode: 1, stdout: '', stderr: 'Cannot connect' }));
    const docker = new DockerRunner({
      exec: runner,
      hostArch: 'arm64',
      requestedPlatform: 'linux/amd64',
      ui: silentUi,
      socketExists: () => false,
    });
    await expect(docker.check()).rejects.toMatchObject({ code: 'DOCKER_DAEMON' });
  });

  it('pulls with --platform linux/amd64 on arm64 and skips a second pull when the image is present', async () => {
    const { runner, calls } = fakeExec((args) => {
      if (args[0] === 'version') return { exitCode: 0, stdout: '27.4.0\n', stderr: '' };
      if (args[0] === 'info') return { exitCode: 0, stdout: 'aarch64\n', stderr: '' };
      if (args[0] === 'image') return { exitCode: 0, stdout: 'sha256:abc\n', stderr: '' };
      return { exitCode: 0, stdout: '', stderr: '' };
    });
    const docker = new DockerRunner({
      exec: runner,
      hostArch: 'arm64',
      requestedPlatform: 'linux/amd64',
      ui: silentUi,
      socketExists: () => true,
      platform: 'darwin',
    });

    await docker.pull('qanplatform/qvmctl:latest', 'missing');
    expect(calls.some((call) => call[0] === 'pull')).toBe(false);

    await docker.pull('qanplatform/qvmctl:latest', 'always');
    const pull = calls.find((call) => call[0] === 'pull');
    expect(pull).toEqual(['pull', '--platform', 'linux/amd64', 'qanplatform/qvmctl:latest']);
  });

  it('refuses to run qvmctl on arm64 without emulation', async () => {
    const { runner } = fakeExec((args) => {
      if (args[0] === 'version') return { exitCode: 0, stdout: '27.4.0\n', stderr: '' };
      if (args[0] === 'info') return { exitCode: 0, stdout: 'aarch64\n', stderr: '' };
      return { exitCode: 0, stdout: '', stderr: '' };
    });
    const docker = new DockerRunner({
      exec: runner,
      hostArch: 'arm64',
      ui: silentUi,
      socketExists: () => false,
    });
    await expect(
      docker.run({
        image: 'qanplatform/qvmctl:latest',
        projectDir: '/tmp/proj',
        containerWorkdir: '/ws',
        mountDockerSocket: true,
        qvmctlArgs: ['version'],
      }),
    ).rejects.toMatchObject({ code: 'UNSUPPORTED_ARCH' });
  });

  it('maps a qvmctl fatal log to QVMCTL_FAILED', async () => {
    const { runner } = fakeExec((args) => {
      if (args[0] === 'version') return { exitCode: 0, stdout: '27.4.0\n', stderr: '' };
      if (args[0] === 'info') return { exitCode: 0, stdout: 'x86_64\n', stderr: '' };
      return {
        exitCode: 1,
        stdout: '',
        stderr: 'level=fatal msg="expect at least one argument"\n',
      };
    });
    const docker = new DockerRunner({
      exec: runner,
      hostArch: 'x64',
      ui: silentUi,
      socketExists: () => false,
      platform: 'linux',
    });
    await expect(
      docker.run({
        image: 'qanplatform/qvmctl:latest',
        projectDir: '/work',
        containerWorkdir: '/ws',
        mountDockerSocket: false,
        qvmctlArgs: ['deploy'],
      }),
    ).rejects.toMatchObject({
      code: 'QVMCTL_FAILED',
      message: 'expect at least one argument',
    });
  });

  it('retries once when the public RPC times out before deploy starts', async () => {
    let runs = 0;
    const { runner, calls } = fakeExec((args) => {
      if (args[0] === 'version') return { exitCode: 0, stdout: '27.4.0\n', stderr: '' };
      if (args[0] === 'info') return { exitCode: 0, stdout: 'x86_64\n', stderr: '' };
      runs += 1;
      if (runs === 1) {
        return {
          exitCode: 1,
          stdout: '',
          stderr:
            'level=error msg="create deployer failed" error="Post \\"https://rpc-testnet.qanplatform.com\\": context deadline exceeded"\n',
        };
      }
      return { exitCode: 0, stdout: 'deployed\n', stderr: '' };
    });
    const docker = new DockerRunner({
      exec: runner,
      hostArch: 'x64',
      ui: silentUi,
      socketExists: () => false,
      platform: 'linux',
    });
    const result = await docker.run({
      image: 'qanplatform/qvmctl:latest',
      projectDir: '/work',
      containerWorkdir: '/ws',
      mountDockerSocket: false,
      qvmctlArgs: ['deploy'],
    });
    expect(result.stdout).toBe('deployed\n');
    expect(calls.filter((call) => call[0] === 'run')).toHaveLength(2);
  });

  it('retries a nonce lookup that failed before a transaction existed', async () => {
    let runs = 0;
    const { runner, calls } = fakeExec((args) => {
      if (args[0] === 'version') return { exitCode: 0, stdout: '27.4.0\n', stderr: '' };
      if (args[0] === 'info') return { exitCode: 0, stdout: 'x86_64\n', stderr: '' };
      runs += 1;
      if (runs === 1) {
        return {
          exitCode: 1,
          stdout: '',
          stderr:
            'level=error msg="deploy contract failed" error="failed to get latest from nonce"\n',
        };
      }
      return { exitCode: 0, stdout: 'deployed\n', stderr: '' };
    });
    const docker = new DockerRunner({
      exec: runner,
      hostArch: 'x64',
      ui: silentUi,
      socketExists: () => false,
      platform: 'linux',
    });
    const result = await docker.run({
      image: 'qanplatform/qvmctl:latest',
      projectDir: '/work',
      containerWorkdir: '/ws',
      mountDockerSocket: false,
      qvmctlArgs: ['deploy'],
    });
    expect(result.stdout).toBe('deployed\n');
    expect(calls.filter((call) => call[0] === 'run')).toHaveLength(2);
  });

  it('retries a gas-price timeout and stops once a transaction hash exists', async () => {
    const hash = `0x${'cd'.repeat(32)}`;
    let runs = 0;
    const { runner, calls } = fakeExec((args) => {
      if (args[0] === 'version') return { exitCode: 0, stdout: '27.4.0\n', stderr: '' };
      if (args[0] === 'info') return { exitCode: 0, stdout: 'x86_64\n', stderr: '' };
      runs += 1;
      if (runs === 1) {
        return {
          exitCode: 1,
          stdout: '',
          stderr:
            'level=error msg="failed to suggest gas price" error="Post \\"https://rpc-testnet.qanplatform.com\\": context deadline exceeded"\n',
        };
      }
      return {
        exitCode: 1,
        stdout: '',
        stderr: `level=error msg="failed to await transaction" error="context deadline exceeded" hash=${hash}\n`,
      };
    });
    const docker = new DockerRunner({
      exec: runner,
      hostArch: 'x64',
      ui: silentUi,
      socketExists: () => false,
      platform: 'linux',
    });
    const result = await docker.run({
      image: 'qanplatform/qvmctl:latest',
      projectDir: '/work',
      containerWorkdir: '/ws',
      mountDockerSocket: false,
      qvmctlArgs: ['deploy'],
    });
    expect(result.stderr).toContain(hash);
    expect(calls.filter((call) => call[0] === 'run')).toHaveLength(2);
  });

  it('points an empty account at the faucet', async () => {
    const { runner } = fakeExec((args) => {
      if (args[0] === 'version') return { exitCode: 0, stdout: '27.4.0\n', stderr: '' };
      if (args[0] === 'info') return { exitCode: 0, stdout: 'x86_64\n', stderr: '' };
      return {
        exitCode: 1,
        stdout: '',
        stderr:
          'level=error msg="deploy contract failed" error="insufficient funds for transfer"\n',
      };
    });
    const docker = new DockerRunner({
      exec: runner,
      hostArch: 'x64',
      ui: silentUi,
      socketExists: () => false,
      platform: 'linux',
    });
    await expect(
      docker.run({
        image: 'qanplatform/qvmctl:latest',
        projectDir: '/work',
        containerWorkdir: '/ws',
        mountDockerSocket: false,
        qvmctlArgs: ['deploy'],
      }),
    ).rejects.toMatchObject({
      code: 'QVMCTL_FAILED',
      hint: expect.stringContaining('faucet.qanplatform.com'),
    });
  });

  it('pulls an amd64 toolchain image when the host daemon asked for arm64', async () => {
    const image = 'qanplatform/compiler-golang:v1.3.0-nonroot';
    let runs = 0;
    const { runner, calls } = fakeExec((args) => {
      if (args[0] === 'version') return { exitCode: 0, stdout: '27.4.0\n', stderr: '' };
      if (args[0] === 'info') return { exitCode: 0, stdout: 'aarch64\n', stderr: '' };
      if (args[0] === 'pull') return { exitCode: 0, stdout: 'pulled\n', stderr: '' };
      runs += 1;
      if (runs === 1) {
        return {
          exitCode: 1,
          stdout: '',
          stderr: `{"error":"no matching manifest for linux/arm64/v8 in the manifest list entries"}\nlevel=error msg="compile contract failed" error="failed to create container: Error response from daemon: No such image: ${image}"\n`,
        };
      }
      return { exitCode: 0, stdout: 'deployed\n', stderr: '' };
    });
    const docker = new DockerRunner({
      exec: runner,
      hostArch: 'arm64',
      requestedPlatform: 'linux/amd64',
      ui: silentUi,
      socketExists: () => false,
      platform: 'darwin',
    });
    const result = await docker.run({
      image: 'qanplatform/qvmctl:latest',
      projectDir: '/work',
      containerWorkdir: '/ws',
      mountDockerSocket: false,
      qvmctlArgs: ['deploy'],
    });
    expect(result.stdout).toBe('deployed\n');
    expect(calls.find((call) => call[0] === 'pull')).toEqual([
      'pull',
      '--platform',
      'linux/amd64',
      image,
    ]);
  });

  it('does not send the deploy again when the POST times out with no hash', async () => {
    const { runner, calls } = fakeExec((args) => {
      if (args[0] === 'version') return { exitCode: 0, stdout: '27.4.0\n', stderr: '' };
      if (args[0] === 'info') return { exitCode: 0, stdout: 'x86_64\n', stderr: '' };
      return {
        exitCode: 1,
        stdout: '',
        stderr:
          'level=error msg="deploy contract failed" error="Post \\"https://rpc-testnet.qanplatform.com\\": context deadline exceeded"\n',
      };
    });
    const docker = new DockerRunner({
      exec: runner,
      hostArch: 'x64',
      ui: silentUi,
      socketExists: () => false,
      platform: 'linux',
    });
    const result = await docker.run({
      image: 'qanplatform/qvmctl:latest',
      projectDir: '/work',
      containerWorkdir: '/ws',
      mountDockerSocket: false,
      qvmctlArgs: ['deploy'],
    });
    expect(result.exitCode).toBe(1);
    expect(calls.filter((call) => call[0] === 'run')).toHaveLength(1);
  });

  it('returns a deadline log that already contains a tx hash', async () => {
    const hash = `0x${'ef'.repeat(32)}`;
    const { runner, calls } = fakeExec((args) => {
      if (args[0] === 'version') return { exitCode: 0, stdout: '27.4.0\n', stderr: '' };
      if (args[0] === 'info') return { exitCode: 0, stdout: 'x86_64\n', stderr: '' };
      return {
        exitCode: 1,
        stdout: '',
        stderr: `level=info msg="submitted" hash=${hash}\nlevel=error msg="deploy contract failed" error="Post \\"https://rpc-testnet.qanplatform.com\\": context deadline exceeded"\n`,
      };
    });
    const docker = new DockerRunner({
      exec: runner,
      hostArch: 'x64',
      ui: silentUi,
      socketExists: () => false,
      platform: 'linux',
    });
    const result = await docker.run({
      image: 'qanplatform/qvmctl:latest',
      projectDir: '/work',
      containerWorkdir: '/ws',
      mountDockerSocket: false,
      qvmctlArgs: ['deploy'],
    });
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain(hash);
    expect(calls.filter((call) => call[0] === 'run')).toHaveLength(1);
  });

  it('returns the log when qvmctl already broadcast and then lost the receipt', async () => {
    const hash = `0x${'ab'.repeat(32)}`;
    const { runner } = fakeExec((args) => {
      if (args[0] === 'version') return { exitCode: 0, stdout: '27.4.0\n', stderr: '' };
      if (args[0] === 'info') return { exitCode: 0, stdout: 'x86_64\n', stderr: '' };
      return {
        exitCode: 1,
        stdout: '',
        stderr: `level=error msg="failed to await transaction" error="context deadline exceeded" hash=${hash}\n`,
      };
    });
    const docker = new DockerRunner({
      exec: runner,
      hostArch: 'x64',
      ui: silentUi,
      socketExists: () => false,
      platform: 'linux',
    });
    const result = await docker.run({
      image: 'qanplatform/qvmctl:latest',
      projectDir: '/work',
      containerWorkdir: '/ws',
      mountDockerSocket: false,
      qvmctlArgs: ['deploy'],
    });
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain(hash);
  });

  it('tells an Apple Silicon host that the QVM pretest cannot be emulated', async () => {
    const { runner } = fakeExec((args) => {
      if (args[0] === 'version') return { exitCode: 0, stdout: '27.4.0\n', stderr: '' };
      if (args[0] === 'info') return { exitCode: 0, stdout: 'aarch64\n', stderr: '' };
      return {
        exitCode: 1,
        stdout: '',
        stderr:
          'thread \'main\' panicked at reverie/reverie-ptrace/src/tracer.rs:166:13\nlevel=error msg="deploy contract failed" error="pretest failed"\n',
      };
    });
    const docker = new DockerRunner({
      exec: runner,
      hostArch: 'arm64',
      requestedPlatform: 'linux/amd64',
      ui: silentUi,
      socketExists: () => false,
      platform: 'darwin',
    });
    await expect(
      docker.run({
        image: 'qanplatform/qvmctl:latest',
        projectDir: '/work',
        containerWorkdir: '/ws',
        mountDockerSocket: false,
        qvmctlArgs: ['deploy'],
      }),
    ).rejects.toMatchObject({
      code: 'QVMCTL_FAILED',
      message: 'deploy contract failed: pretest failed',
      hint: expect.stringContaining('ptrace'),
    });
  });

  it('points an unbound key at the XLINK container', async () => {
    const { runner } = fakeExec((args) => {
      if (args[0] === 'version') return { exitCode: 0, stdout: '27.4.0\n', stderr: '' };
      if (args[0] === 'info') return { exitCode: 0, stdout: 'x86_64\n', stderr: '' };
      return {
        exitCode: 1,
        stdout: '',
        stderr: 'level=error msg="deploy contract failed" error="invalid xlink"\n',
      };
    });
    const docker = new DockerRunner({
      exec: runner,
      hostArch: 'x64',
      ui: silentUi,
      socketExists: () => false,
      platform: 'linux',
    });
    await expect(
      docker.run({
        image: 'qanplatform/qvmctl:latest',
        projectDir: '/work',
        containerWorkdir: '/ws',
        mountDockerSocket: false,
        qvmctlArgs: ['deploy'],
      }),
    ).rejects.toMatchObject({
      code: 'QVMCTL_FAILED',
      message: 'deploy contract failed: invalid xlink',
      hint: expect.stringContaining('qanplatform/xlink:testnet'),
    });
  });
});
