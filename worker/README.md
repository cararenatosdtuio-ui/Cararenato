# Cararenato API — Cloudflare Pages Functions / Workers + D1

## Routes
- GET /api/health
- POST /api/auth/signup and /api/auth/login
- GET /api/me
- GET /api/worlds (public), GET /api/worlds/mine (owner), GET /api/worlds/:id
- POST /api/worlds, DELETE /api/worlds/:id
- GET /api/groups, POST /api/groups, GET /api/groups/mine, POST /api/groups/:id/join
- GET /api/avatar, PUT /api/avatar
- GET /api/market/items, POST /api/market/purchase
- GET, POST and DELETE /api/worlds/:id/players (multiplayer presence)
- GET /api/inventory
- POST /api/wallet/daily
- POST /api/wallet/convert

## Cloudflare Pages (recommended)
The Pages route adapter is functions/api/[...path].js and forwards requests to worker/index.js.
1. Create a D1 database.
2. Apply worker/schema.sql to it.
3. In Pages project Settings → Functions → D1 database bindings, add binding name DB and select that database.
4. In Pages project Settings → Variables and Secrets, add secret JWT_SECRET.
5. Redeploy Pages. Frontend account pages use the same-origin /api endpoints automatically.

## Standalone Worker alternative
1. Copy wrangler.worker.example.toml to wrangler.toml and set database_id to your D1 database ID.
2. Apply worker/schema.sql to the D1 database.
3. Run npx wrangler secret put JWT_SECRET.
4. Run npx wrangler deploy.
5. Enter the Worker URL in account.html → server connection settings.

## Security and scope
Passwords use PBKDF2-SHA256 with random salts. Sessions are HMAC-signed bearer tokens with a seven-day expiry. D1 is required. This is an MVP foundation, not a production-hardened consumer platform. Rate limiting, account recovery, email/phone verification, moderation, audit logs, backups, payment compliance and anti-fraud systems are still required. No real-money payments are implemented.
