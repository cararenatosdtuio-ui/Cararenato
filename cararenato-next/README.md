# Cararenato Platform 0.2.0

A separate Cararenato platform build stored under `cararenato-next/`. The legacy root-level site and files are preserved.

## Platform interface

- Roblox-inspired, light desktop navigation with a left service sidebar.
- Home feed with recent experiences, recommendation tiles, category filters and friend rail.
- Search, discovery categories, charts, experience detail modal, local favorites and likes.
- Browser-local demo accounts, player profile, friends list and Canato wallet display.
- Avatar color customizer, sample marketplace and local inventory.
- Creator Hub and an interactive Three.js Studio scene with parts, selection, move/rotate/scale drag tools, properties, undo/redo, local save and JSON export.
- 3D local single-player movement demo (WASD, Space and mouse camera control).
- Dedicated Windows app download page.

## Website

The production website is deployed at https://cararenato-next.vercel.app.

## Windows app

The Electron wrapper is configured to load the same platform locally, with renderer process isolation and no Node integration.

Build from this folder:

```bash
npm install
npm run desktop:dev
npm run desktop:build
```

Windows NSIS installer output name: `Cararenato-Setup-0.2.0.exe`.

The GitHub Actions workflow builds the installer, stores an artifact and publishes the prerelease tagged `cararenato-desktop-v0.2.0`.

## Current limitations — read before public launch

This is an Early Access prototype, not a complete Roblox-scale service. Demo accounts, friends, favorites, purchases, avatar presets and Studio drafts are stored locally in the current browser/device. The displayed experiences and their sample visit/ratings are demonstration content, not a live catalog or realtime counters. The 3D player is a local single-player test scene; there is no multiplayer session service, authoritative physics, user-uploaded games/assets, hosted publishing, Lua-like secure script runtime, content moderation, real payments or production Canato ledger. The desktop client currently wraps this same platform experience.

Native Android and iOS application packages are not part of this Windows build. iOS release also requires Apple signing and App Store review. Do not use real payment details or reused passwords in this demo.
