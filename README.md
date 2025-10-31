# CloudVault — Encrypted Cloud Password & Secret Manager

CloudVault is a self-hosted, cloud-native secret manager for storing credentials,
API keys, and secrets with end-to-end encryption. This starter project demonstrates
core features needed for a secure secrets service while remaining simple to run locally.

**Features**
- User registration & JWT authentication
- Vaults and secret entries with client-side style encryption using a server master key
- Secret versioning
- Role-based access placeholders (extendable)
- Dockerized backend and frontend for easy local testing

**Warning:** This is a demo starter project. For production:
- Use a hardware security module (HSM) or cloud KMS (AWS KMS, Google KMS) to manage master keys.
- Enforce strict access controls and audit logging.
- Use TLS, rotate master keys securely, and harden the environment.

## Quickstart (local)
1. Copy `.env.example` -> `.env` and set `MASTER_KEY` (a 32-byte base64 string) and `JWT_SECRET`.
2. Build and run:
   ```bash
   docker-compose up --build
   ```
3. Backend: http://localhost:6000
   Frontend: http://localhost:3000

## What's included
- `backend/` — Node.js + Express API (encryption using AES-256-GCM)
- `frontend/` — Minimal React app for interacting with the API
- `docker-compose.yml` — run backend and frontend
- `.env.example` and `README.md`

