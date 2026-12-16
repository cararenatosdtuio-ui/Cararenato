# Cararenato — new platform

A separate new platform experience in the existing Git repository. The legacy Cararenato files at the repository root are untouched.

## Current first-release foundation

- Responsive game discovery website and navigation.
- Game search and genre filters.
- Browser-local demo account signup/login and Canato display.
- Game detail modal and Three.js 3D movement demo (WASD, Space, mouse drag).
- Creator Hub, avatar, marketplace, inventory, friends and owned-games entry screens.
- Windows desktop wrapper using Electron.
- GitHub Actions workflow that builds a Windows NSIS installer on push or manual dispatch.

## Run the website locally

Open `index.html` with a local static server. The 3D demo imports Three.js from esm.sh and therefore needs an internet connection.

## Build Windows installer

From this directory:

```bash
npm install
npm run desktop:dev
npm run desktop:build
```

The installer is generated under `dist/`. GitHub Actions also builds it and uploads it as a workflow artifact.

## Important release status

This is an early playable platform shell, not yet a complete Roblox-equivalent service. Accounts are browser-local demo accounts (not secure server authentication); game cards are sample content; worlds are not yet user-publishable; the 3D module is a local single-player demo, not multiplayer authoritative simulation. There is no production payments/Canato ledger, content moderation, uploaded asset hosting, scripting sandbox, or live game server infrastructure yet. Do not use real passwords or payment information in the demo.

iOS and Android native apps are not included in this Windows-first build. iOS signing/App Store review and Android packaging are separate releases.


## Distribution

The Windows workflow now publishes a prerelease named `cararenato-desktop-v0.1.0` with the NSIS installer attached after a successful build.
