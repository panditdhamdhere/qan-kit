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
    <>
      <header className="bar">
        <a className="brand" href="https://github.com/panditdhamdhere/qan-kit">
          <span className="mark" aria-hidden="true" />
          qan-kit
        </a>
        <div className="bar-meta">
          <a href="https://github.com/panditdhamdhere/qan-kit">GitHub</a>
          <p className="pill">testnet · chain 1121</p>
        </div>
      </header>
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
        </section>
        <section>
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
      <footer>
        <p>Mainnet is not available. Put the key in QAN_PRIVATE_KEY, then fund it from the faucet in a normal browser.</p>
      </footer>
    </>
  );
}
