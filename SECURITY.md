# Security & Data Governance Policy

## Zero-Exfiltration Commitment

Threshold Intelligence Suite is engineered for high-noise public and enterprise data workflows where raw source records, intermediate econometric tables, and API credentials must never leave the local workstation.

- **Local-Only Vault**: Raw data caches and API keys stay strictly inside local ignored directories (`.local/`, `private/`, `.env`).
- **Dual Mechanical Gates**: Every public build passes mechanical number traceability (`audit_numbers.py`) and zero-exfiltration cleanroom verification (`audit_cleanroom.py`) before any remote push.
- **Personal-Data Filtering**: Stage 1 (`data-gatekeeper`) excludes tables matching natural-person identifier rules prior to modeling.

## Reporting a Vulnerability or Data Leak

If you discover a security vulnerability, cleanroom bypass, or accidental credential exposure:

1. Do **not** open a public issue containing sensitive payloads.
2. Contact the maintainer directly at `yuxuan6426@foxmail.com` with reproduction steps and affected file paths.
3. We will acknowledge reports within 48 hours and coordinate a verified fix.
