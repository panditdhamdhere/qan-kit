# Apple Silicon

`qanplatform/qvmctl:latest` has no arm64 manifest. Pulled on an M-series Mac without a platform flag, Docker says:

```text
no matching manifest for linux/arm64/v8
```

QAN's own docs also say contract compilation does not support ARM64 yet.

`qan init` writes `docker.platform: linux/amd64`. That makes Docker emulate amd64. Solidity deploys work on a Mac with that setting. QVM (Go/Python) pretest currently panics under that emulation (`reverie-ptrace`). QVM deploys need an x86_64 machine, or GitHub-hosted `ubuntu-latest`.

`qan doctor` prints this instead of failing halfway through a deploy. If you set the platform back to `linux/arm64`, deploy refuses with `UNSUPPORTED_ARCH`.
