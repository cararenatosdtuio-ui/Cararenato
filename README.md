# Cararenato

Dark-themed browser-first game platform foundation. This repository contains the public site, platform hub, browser 3D Creator Studio, world runtime, R6-style avatar editor, account UI, and Cloudflare Worker + D1 API source.

## Included now
- Landing page with game discovery/search and responsive layout
- Platform hub: discovery, creator dashboard, avatar, marketplace, groups, wallet, profile
- Browser 3D Creator Studio: add/select/delete blocks, spheres, cylinders and cones; color, position, rotation and scale editing; transform gizmos; save/import/export project JSON
- Local world preview runtime: first-person WASD movement, mouse look and jump
- R6-style block avatar editor with per-body-part color customization and local save
- Username/password account UI connected to Worker signup/login endpoints
- Worker API source for hashed-password accounts, signed sessions, public/private world storage, groups, avatar profiles, daily rewards, Canto conversion, marketplace purchases and inventory
- PWA manifest and service worker

## Cloudflare setup required for online features
The frontend and Worker are source code in this repository; they are not deployed automatically by a GitHub commit.
1. Create a Cloudflare D1 database named cararenato.
2. Apply worker/schema.sql to the database.
3. Copy the D1 database ID into wrangler.toml in place of REPLACE_WITH_CLOUDFLARE_D1_DATABASE_ID.
4. Set a secret: npx wrangler secret put JWT_SECRET.
5. Deploy the Worker: npx wrangler deploy.
6. Deploy this repository to Cloudflare Pages, using the repository's main branch, no build command, and / as the output directory.
7. Open account.html, expand 서버 연결 설정, and save the deployed Worker URL.

Worker route and deployment details: worker/README.md.

## Important limitations
This is an early MVP foundation, not a complete Roblox replacement. The world runtime is single-player and browser-based; it has no collision engine, physics simulation, scripting sandbox, multiplayer networking, moderation, creator analytics, or server matchmaking. Avatar editing currently changes block-body colors; it does not yet support mesh clothing, layered accessories, rig animation or avatar marketplace uploads. Marketplace items are seeded demo catalog entries; real-money payments, transfers, payouts and phone verification are not implemented. Native Windows/macOS executables and Android/iOS apps are not built. Online features require the Cloudflare resources and deployment steps above.