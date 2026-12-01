'use client';

import { usePathname } from 'next/navigation';

const repo = 'https://github.com/panditdhamdhere/qan-kit';

export function SiteHeader({ version }: { version: string }) {
  const pathname = usePathname();
  return (
    <div className="bar-wrap">
      <header className="bar">
        <a className="brand" href="/">
          <span className="mark" aria-hidden="true" />
          qan-kit
        </a>
        <nav className="nav" aria-label="Site">
          <a href="/docs" aria-current={pathname.startsWith('/docs') ? 'page' : undefined}>
            Docs
          </a>
          <a href="/changelog" aria-current={pathname === '/changelog' ? 'page' : undefined}>
            Changelog
          </a>
          <a href="/#packages">Packages</a>
          <a href={repo}>GitHub</a>
        </nav>
        <div className="bar-meta">
          <p className="pill">{version}</p>
          <p className="pill">chain 1121</p>
        </div>
      </header>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer>
      <div className="foot">
        <div>
          <p className="foot-title">qan-kit</p>
          <p>
            Mainnet is not available. Put the key in QAN_PRIVATE_KEY, then fund it from the faucet in a
            normal browser.
          </p>
        </div>
        <div>
          <p className="foot-title">Network</p>
          <a href="https://rpc-testnet.qanplatform.com">RPC</a>
          <a href="https://testnet.qanscan.com">QANscan</a>
          <a href="https://faucet.qanplatform.com">Faucet</a>
        </div>
        <div>
          <p className="foot-title">Project</p>
          <a href="/docs">Docs</a>
          <a href="/changelog">Changelog</a>
          <a href="https://www.npmjs.com/package/qan-kit">npm</a>
          <a href={repo}>GitHub</a>
        </div>
      </div>
    </footer>
  );
}
