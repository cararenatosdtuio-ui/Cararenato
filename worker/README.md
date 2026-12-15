# Cararenato API — Cloudflare Workers + D1

## Implemented routes
- `GET /api/health`
- `POST /api/auth/signup` — username/password registration (PBKDF2-SHA256)
- `POST /api/auth/login`
- `GET /api/me` — bearer token required
- `GET /api/worlds` — public worlds
- `GET /api/worlds/mine` — signed-in user's worlds
- `GET /api/worlds/:id` — public world or owner's private world
- `POST /api/worlds` — create a world (bearer token required)
- `DELETE /api/worlds/:id` — delete own world
- `GET /api/groups`, `POST /api/groups`
- `POST /api/wallet/daily` — one 25 Canto claim per UTC day
- `POST /api/wallet/convert` — convert Canto to Canato (1:1; amount 100–100000)

## Deploy
1. Create a Cloudflare D1 database named `cararenato`.
2. Apply `worker/schema.sql` to that database.
3. Put the D1 database ID into `wrangler.toml` under `database_id`.
4. Run `npx wrangler secret put JWT_SECRET` and enter a long random secret.
5. Deploy with `npx wrangler deploy`.
6. Deploy the static repository to Cloudflare Pages with output directory `/`.
7. Open `account.html`, expand **서버 연결 설정**, and save the deployed Worker URL.

## Security / production status
Passwords are hashed with PBKDF2-SHA256 and random salts. API sessions are signed HMAC bearer tokens with a seven-day expiry. D1 is required. This is an MVP foundation, not a production-hardened consumer platform: add abuse/rate limiting, email/phone verification, moderation, audit logs, backups, and payment compliance before public launch. No real-money payments are implemented.
