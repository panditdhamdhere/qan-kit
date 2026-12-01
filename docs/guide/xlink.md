# XLINK (status: evolving)

XLINK is how QAN binds a normal secp256k1 key to a post-quantum key. The desktop app and the `qanplatform/xlink:testnet` image are documented. The old `xlinkSet` RPC is deprecated, and the contract ABI is not public.

qan-kit does not hardcode an XLINK contract ABI and does not call `xlinkSet`. `XlinkProvider.getStatus(address)` is the seam. The default is `HttpXlinkProvider`, which calls the documented HTTP lookup `GET /xlinkValid/{address}/` and reads the string field `Validity` (unix seconds). A future expiry passes `qan doctor`. A missing or expired binding fails and points at the Docker docs.

- https://docs.qanplatform.com/testnet/setup/qan-xlink/docker
- https://docs.qanplatform.com/testnet/qan-api-methods/qan_xlinkvalid

If that response is not a string `Validity`, the check fails closed. Do not add `xlinkSet` back.
