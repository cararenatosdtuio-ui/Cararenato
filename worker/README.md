# Cararenato API (Cloudflare Workers + D1)

This is the first server-side foundation for real accounts and cloud data.

## Included endpoints
- GET /api/health
- POST /api/auth/signup
- POST /api/auth/login
- GET /api/me
- GET /api/worlds
- POST /api/worlds (authenticated; private by default)
- GET /api/groups
- POST /api/groups (authenticated)
- POST /api/wallet/daily (authenticated; one claim per UTC day)

Passwords are PBKDF2-SHA-256 hashed with a per-user random salt. Auth tokens are HMAC-signed and expire after seven days. Never expose JWT_SECRET to browser code.

## Required Cloudflare resources
1. A Cloudflare Worker and a D1 database named cararenato.
2. Run worker/schema.sql against the D1 database.
3. Set a strong JWT_SECRET Worker secret.
4. Replace the placeholder database_id in wrangler.toml and deploy the Worker.
5. Set the API base URL in the front-end configuration before enabling server authentication.

The API is source code only until those Cloudflare resources are provisioned and deployed. No live account service is claimed yet.

## Economy safety
Canato and Canto are virtual test balances. There are no payment, cash-out, or transfer endpoints.
