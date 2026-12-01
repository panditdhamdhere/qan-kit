# Deploy to QAN in 5 minutes

QAN testnet is chain id **1121**. Gas token is **QANX**. `qan` wraps the Docker CLI `qvmctl` so you do not have to remember the mount flags.

## 1. Install

```bash
npm i -g qan-kit
# or, from this repo:
pnpm install && pnpm --filter qan-kit build
```

Docker has to be running. Solidity deploys work on a Mac with `docker.platform` set to `linux/amd64`. QVM (Go/Python) pretest currently panics under amd64 emulation on Apple Silicon (`reverie-ptrace`). QVM deploys need an x86_64 machine. `qan doctor` will tell you about the platform.

## 2. Scaffold

```bash
docker run -d --name xlink-testnet qanplatform/xlink:testnet
docker logs xlink-testnet
qan init --template solidity
cp .env.example .env
```

Use the private key and address that container prints. Fund that address at https://faucet.qanplatform.com. A normal secp256k1 key is rejected with `invalid xlink`, even when it is funded. Keep the container running so it can cross-sign.

## 3. Check, then deploy

```bash
qan doctor && qan deploy contracts/Counter.sol --name Counter
```

You get an address, a tx hash, an explorer link, and `deployments/qan-testnet/Counter.json`.

```bash
qan send Counter increment
qan call Counter count
```

Mainnet is not wired up. Asking for it fails on purpose.
