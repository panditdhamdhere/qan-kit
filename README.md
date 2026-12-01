# qan-kit

[![ci](https://github.com/panditdhamdhere/qan-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/panditdhamdhere/qan-kit/actions/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![node](https://img.shields.io/badge/node-%3E%3D20-339933.svg)](./packages/cli/package.json)

Deploy to [QAN testnet](https://docs.qanplatform.com/testnet) (chain id 1121) without hand-writing `docker run` lines. Solidity goes through `qvmctl` as one flattened file. QVM contracts get their storage slots declared, because an undeclared read comes back empty and does not revert.

The site is [qan-kit.vercel.app](https://qan-kit.vercel.app).

![Deploy walkthrough](docs/assets/deploy.gif)

## Install

```bash
npm i -g qan-kit
```

Same command on [qan-kit.vercel.app](https://qan-kit.vercel.app).

You need Docker and Node 20 or newer. On Apple Silicon the qvmctl image is amd64-only, so the config asks for `--platform linux/amd64`. Solidity deploys work on a Mac with that setting. QVM (Go/Python) pretest currently panics under amd64 emulation on Apple Silicon (`reverie-ptrace`). QVM deploys need an x86_64 machine.

## Three commands

```bash
docker run -d --name xlink-testnet qanplatform/xlink:testnet
docker logs xlink-testnet
qan init --template solidity
qan doctor && qan deploy contracts/Counter.sol --name Counter
```

Start `qanplatform/xlink:testnet` and use the private key and address it prints. Fund that address at https://faucet.qanplatform.com. Keep the container running so it can cross-sign, then run `qan doctor && qan deploy`. A normal secp256k1 key is rejected with `invalid xlink`, even when it is funded.

The deploy writes `deployments/qan-testnet/Counter.json` and prints a QANscan link. qvmctl 0.1.0 ignores constructor args. The public RPC can be flaky.

## Layout

```mermaid
flowchart LR
  cli[qan CLI]
  hardhat[Hardhat plugin]
  foundry[qan-forge.sh]
  sdk["@qan-kit/sdk"]
  core["@qan-kit/core"]
  qvmctl[qvmctl container]
  rpc[QAN testnet RPC]

  cli --> core
  hardhat --> core
  foundry --> cli
  sdk --> core
  core --> qvmctl
  core --> rpc
  qvmctl --> rpc
```

| Piece                       | What it does                                                  |
| --------------------------- | ------------------------------------------------------------- |
| `@qan-kit/chains`           | viem chain and an ethers network for testnet. Mainnet throws. |
| `@qan-kit/core`             | Docker runner, flattener, slot scanner, config, deploy        |
| `qan-kit`                   | The `qan` binary                                              |
| `@qan-kit/hardhat`          | `qan` network and `hardhat qan:deploy`                        |
| `@qan-kit/sdk`              | Clients, deploy helper, XLINK stub                            |
| `foundry/qan-forge.sh`      | `forge build`, `forge flatten`, `qan deploy`                  |
| `action/`                   | GitHub Action, cached qvmctl image                            |
| `examples/solidity-counter` | A one-file Counter for `qan deploy`                           |
| `examples/go-counter`       | QVM counter that needs `-r COUNTER`                           |
| `examples/notary-dapp`      | Hash files, anchor the Merkle root                            |

Guides are published at [qan-kit.vercel.app/docs](https://qan-kit.vercel.app/docs). The source stays in `docs/`. The flags we actually saw on `qvmctl` v0.1.0 are in `docs/ASSUMPTIONS.md`. If something was not in the help text, it is config, not a guess.

## Contributing

```bash
pnpm install
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

Published packages declare Node 20 or newer. This repo's CI runs on Node 22. Commits are conventional (`feat(cli): ...`) and small. Do not commit a private key, a `.env`, or a deployment that was signed with a real key. Do not enable mainnet. Live RPC tests stay behind `QAN_LIVE=1`.

If you hit a rough edge while deploying, add a row to `docs/DX-AUDIT.md`.

## License

MIT. See [LICENSE](./LICENSE).
