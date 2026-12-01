# @qan-kit/hardhat

Hardhat network and `hardhat qan:deploy` for QAN testnet.

## Install

```bash
npm i @qan-kit/hardhat
```

Node 20 or newer, plus Hardhat and Docker.

## Three commands

```bash
docker run -d --name xlink-testnet qanplatform/xlink:testnet
qan init --template solidity
qan doctor && qan deploy contracts/Counter.sol --name Counter
```

Use the private key and address `qanplatform/xlink:testnet` prints. Fund that address at https://faucet.qanplatform.com and keep the container running so it can cross-sign. A normal secp256k1 key is rejected with `invalid xlink`, even when it is funded. `hardhat qan:deploy` uses the same key.

Source: https://github.com/panditdhamdhere/qan-kit
