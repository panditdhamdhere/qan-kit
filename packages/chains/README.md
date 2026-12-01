# @qan-kit/chains

viem chain and an ethers network for QAN testnet (chain id 1121). Mainnet throws.

## Install

```bash
npm i @qan-kit/chains
```

Node 20 or newer.

## Three commands

Deploying still goes through the `qan` CLI:

```bash
docker run -d --name xlink-testnet qanplatform/xlink:testnet
qan init --template solidity
qan doctor && qan deploy contracts/Counter.sol --name Counter
```

Use the private key and address `qanplatform/xlink:testnet` prints. Fund that address at https://faucet.qanplatform.com and keep the container running so it can cross-sign. A normal secp256k1 key is rejected with `invalid xlink`, even when it is funded.

Source: https://github.com/panditdhamdhere/qan-kit
