import { CopyCommand } from './copy-command';

const steps = [
  {
    command: 'qan init --template solidity',
    detail: 'Writes qan.config.ts, an env example, and a sample contract.',
  },
  {
    command: 'qan doctor',
    detail: 'Checks Docker, the image architecture, chain id 1121, and the key.',
  },
  {
    command: 'qan deploy contracts/Counter.sol --name Counter',
    detail: 'Broadcasts the contract and writes deployments/qan-testnet/Counter.json.',
  },
];

const packages = [
  {
    name: 'qan-kit',
    href: 'https://www.npmjs.com/package/qan-kit',
    detail: 'The qan binary. Install it globally.',
  },
  {
    name: '@qan-kit/hardhat',
    href: 'https://www.npmjs.com/package/@qan-kit/hardhat',
    detail: 'A qan network and the hardhat qan:deploy task.',
  },
  {
    name: '@qan-kit/sdk',
    href: 'https://www.npmjs.com/package/@qan-kit/sdk',
    detail: 'Typed clients and a deploy helper.',
  },
  {
    name: '@qan-kit/chains',
    href: 'https://www.npmjs.com/package/@qan-kit/chains',
    detail: 'viem chain and an ethers network for testnet.',
  },
  {
    name: '@qan-kit/core',
    href: 'https://www.npmjs.com/package/@qan-kit/core',
    detail: 'Docker runner, flattener, slot scanner, and deploy.',
  },
];

export default function HomePage() {
  return (
    <main>
        <section className="hero">
          <p className="kicker">QAN testnet</p>
          <h1>Deploy a contract without writing the Docker command.</h1>
          <p className="lede">
            qan wraps qvmctl. Solidity is flattened into one file, then deployed to chain id 1121.
            You get an address, a transaction hash, and a QANscan link.
          </p>
          <CopyCommand command="npm i -g qan-kit" />
          <p className="need">Docker, and Node 22.13 or newer. On Apple Silicon the image runs as linux/amd64.</p>
        </section>
        <section>
          <h2>Three commands</h2>
          <ol className="steps">
            {steps.map((step, index) => (
              <li key={step.command}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <code>{step.command}</code>
                  <p>{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
          <h2>What comes back</h2>
          <pre className="result">
            <span>Counter</span>
            {'\n'}
            <a href="https://testnet.qanscan.com/address/0x3eef4bbef6d76bf608099c7769213d37e1e05cdc">
              0x3eef4bbef6d76bf608099c7769213d37e1e05cdc
            </a>
            {'\n'}
            <a href="https://testnet.qanscan.com/tx/0x9ae707c87d8d92a3f459b1cb67d5ad506692bcb6324b79d8d1a786f7738ed94b">
              https://testnet.qanscan.com/tx/0x9ae707c87d8d92a3f459b1cb67d5ad506692bcb6324b79d8d1a786f7738ed94b
            </a>
            {'\n'}
            <span>deployments/qan-testnet/Counter.json</span>
          </pre>
          <p className="need">A Counter deploy that mined on testnet. qan prints the name, address, QANscan link, and file.</p>
        </section>
        <section id="packages">
          <h2>Packages</h2>
          <ul className="packages">
            {packages.map((item) => (
              <li key={item.name}>
                <a href={item.href}>
                  <span>{item.name}</span>
                  <p>{item.detail}</p>
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Network</h2>
          <dl className="facts">
            <div>
              <dt>Chain</dt>
              <dd>1121</dd>
            </div>
            <div>
              <dt>Gas token</dt>
              <dd>QANX</dd>
            </div>
            <div>
              <dt>RPC</dt>
              <dd>
                <a href="https://rpc-testnet.qanplatform.com">rpc-testnet.qanplatform.com</a>
              </dd>
            </div>
            <div>
              <dt>Explorer</dt>
              <dd>
                <a href="https://testnet.qanscan.com">testnet.qanscan.com</a>
              </dd>
            </div>
            <div>
              <dt>Faucet</dt>
              <dd>
                <a href="https://faucet.qanplatform.com">faucet.qanplatform.com</a>
              </dd>
            </div>
          </dl>
        </section>
      </main>
  );
}
