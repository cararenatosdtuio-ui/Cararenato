# Cararenato

Dark-themed browser-first game platform foundation. Repository modules: public site, platform hub, browser 3D Creator Studio, world runtime, R6-style avatar editor, account UI, and Cloudflare Pages Functions + D1 API.

## Included
- Responsive game discovery landing page and platform hub
- Creator Studio: 3D primitives, selection, color, position, rotation, scale, transform gizmos, JSON save/import/export
- Browser world runtime: first-person WASD movement, mouse look and jump
- R6 block avatar editor with per-body-part colors and account/local save
- Username/password account signup and login
- API source for password hashing, signed sessions, public worlds, groups, avatar profiles, daily rewards, Canto conversion, marketplace purchases and inventory
- PWA manifest and service worker

## Cloudflare Pages deployment
1. Connect this GitHub repository to Cloudflare Pages. Use main branch, no build command, output directory /.
2. In the Pages project's Settings → Functions → D1 database bindings, add binding name DB and select a D1 database.
3. Create the D1 database and apply worker/schema.sql using the D1 console or Wrangler.
4. In Pages Settings → Variables and Secrets, add secret JWT_SECRET with a long random value.
5. Redeploy the Pages project so the Functions receive the bindings.
6. Open /account.html on the deployed site. The API uses the same site origin automatically; the API URL field is optional.

Cloudflare Worker can alternatively be deployed separately with wrangler.worker.example.toml and worker/README.md.

## Important limitations
This is an early MVP foundation, not a Roblox replacement. The world runtime is browser-based; multiplayer presence is an early polling-based prototype, not authoritative real-time simulation; it has no full physics engine, scripting sandbox, authoritative server simulation, matchmaking, moderation, creator analytics or matchmaking. Avatar editing changes block-body colors only; no mesh clothing, layered accessories, rig animation or user-created avatar uploads yet. Marketplace entries are demo catalog items; real-money payments, transfers, payouts and phone verification are not implemented. Native Windows/macOS executables and Android/iOS apps are not built. Cloudflare resources and deployment are still required for online operation.