# @qan-kit/core

Docker runner, config, flattener, and deploy helpers for QAN testnet.

## Install

```bash
npm i @qan-kit/core
```

Node 20 or newer. Deploys also need Docker.

## Three commands

The `qan` binary lives in `qan-kit` and calls this package:

```bash
docker run -d --name xlink-testnet qanplatform/xlink:testnet
qan init --template solidity
qan doctor && qan deploy contracts/Counter.sol --name Counter
```

Use the private key and address `qanplatform/xlink:testnet` prints. Fund that address at https://faucet.qanplatform.com and keep the container running so it can cross-sign. A normal secp256k1 key is rejected with `invalid xlink`, even when it is funded.

Source: https://github.com/panditdhamdhere/qan-kit
