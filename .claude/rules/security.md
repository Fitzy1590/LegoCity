---
paths:
  - "src/net/**"
---
# Two-device play

- Every message from the other device is untrusted: check types and ranges before use.
- Never put received text into `innerHTML`.
- Skill: web-security-audit.

## Everywhere
- No keys, personal details or analytics: the repository is public. The CSP in `index.html` stays.
- Anything exported (the `?fps` report) replaces join codes with [REDACTED].
- Storage reads survive damaged or blocked storage.
