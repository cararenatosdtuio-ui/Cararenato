# Cararenato — Rebuild Specification

This document is the source of truth for the clean rebuild. Existing project history and the `main` branch are preserved; implementation work starts on `rebuild-from-scratch`.

## Product identity
- Product name: **Cararenato (카라리나토)**
- Tagline: **CREATE · PLAY · CONNECT**
- Product direction: an independent Roblox-like user-generated game platform, not a Roblox plugin or Roblox clone using Roblox assets.
- Visual direction: polished dark UI, responsive, no blank/white-screen startup.
- Do not reuse LANTERN / Lantern Worlds branding or rename the platform to Lantern.

## Platforms and release order
1. Website / PC browser first.
2. Windows PC app and separate PC Creator Studio.
3. Android app (play-only; no Studio on mobile).
4. iOS app later.
- One account and shared server-side data across supported clients.
- Keep the existing public Cararenato address/domain where possible; do not delete the existing project/domain while rebuilding.

## Accounts and identity
- Username + password registration/login; do not require Google login.
- Profile, avatar, settings, password change, and phone verification setting.
- Phone verification is a planned account setting; do not claim SMS works until a provider is configured.
- **Developer account username/display name: `Cararenato`** (replaces the previous `Cararenato_Studio10` name).
- Migrate the previous developer account's ownership, permissions, assets, and creator history to the Cararenato developer identity without losing data. Do not silently create a second unrelated developer account.
- Developer account receives administrator/developer privileges and unlimited Canato, Canto, and platform generation quotas.
- Developer account may set Limited item prices freely, without the ordinary creator price range or listing-price restrictions. Developer listings may have unlimited quantity and an optional sale end date.
- Never store plaintext passwords; use secure password hashing and server-side sessions.

## Core platform
- Home/discovery, search, game details, game play, creator profile, user profile.
- Games: create, edit, save, publish, update without deleting old data, discover and join.
- Creator Studio is a separate PC application/workspace, not a Roblox Studio plugin.
- Studio direction: baseplate, parts, models, R6/R15 character support, camera controls, properties, scripts, assets, save/publish workflow.
- Multiplayer, friends, messaging, groups, badges, inventory, marketplace, reporting, and admin tools.
- Keep user-generated data persistent across updates.

## Currency
- Primary currency: **Canato** (never spell it Knato).
- Secondary currency: **Canto**.
- Daily login reward: **10 Canto** per account per platform-defined day.
- Valid playtime reward: **1 Canto for every 10 minutes** of eligible gameplay.
- Exchange: **100 Canto = 50 Canato**. This is a one-way conversion from the user's own Canto balance into Canato, not a user-to-user trade.
- **Canto is non-tradable and non-transferable** between users. It cannot be sold, exchanged between users, or sent as a gift.
- No cash-out / withdrawal of virtual currency.
- A cumulative Canato purchase of KRW 100,000 unlocks fee-free Canato transfers between users on web and in-game, subject to the separate gifting restriction below.
- Developer account has unlimited Canato and Canto.

### Purchase packs (user-defined baseline)
| KRW | Mobile Canato |
|---:|---:|
| 100 | 10 |
| 500 | 50 |
| 1,000 | 110 |
| 5,000 | 600 |
| 10,000 | 1,200 |
| 50,000 | 7,000 |
| 100,000 | 50,000 |

- PC/web purchase target: 1.2× the mobile amount, with the previously requested additional bonuses.
- Payment provider integration is not to be represented as live until credentials, merchant approval, and payment tests exist.

## Plus / VIP membership
- Provide two premium membership tiers: **VIP** and **VIP+**.
- **VIP pricing:** KRW 10,000 per month, or KRW 30,000 for a one-time lifetime purchase.
- **VIP+ pricing:** KRW 30,000 per month, or KRW 50,000 for a one-time lifetime purchase.
- Monthly memberships remain active for the purchased month and require renewal to continue. Lifetime purchases never expire and do not require renewal.
- Do not silently convert a monthly purchase into a lifetime purchase or vice versa. Clearly show the selected plan, billing type, price, renewal/expiry details, and cancellation/manage options.
- **VIP benefits:**
  - No additional Limited listing surcharge for eligible Limited listings.
  - 5% off eligible avatar/item marketplace purchases and gamepasses.
  - Free access to create/use private (VIP) servers for eligible games.
  - VIP-exclusive avatar items, including a nickname visual effect (nameplate / nickname effect).
- **VIP+ benefits:**
  - Daily reward: 100 Canto and 50 Canato.
  - No additional Limited listing surcharge for eligible Limited listings.
  - Ability to add a small particle effect to Limited item listings, subject to platform moderation and technical limits.
  - 15% off eligible avatar/item marketplace purchases and gamepasses.
  - VIP-exclusive avatar items.
  - Includes VIP benefits unless a benefit is explicitly superseded by a stronger VIP+ benefit.
- VIP and VIP+ discounts are mutually exclusive; apply only the highest eligible membership discount (VIP+ 15% or VIP 5%) and do not stack with each other or other discounts unless a future platform rule explicitly allows it.
- VIP+ daily rewards are granted once per account per platform-defined day, server-side, with duplicate-claim protection and an audit record. Lifetime VIP+ receives the same daily rewards for as long as the membership remains active.
- Membership status and benefits must be checked server-side and reflected consistently on web, PC, and mobile.
- Game creators may still control whether their game supports private servers; do not promise a private server for games that do not implement the feature.
- Membership purchases must not be represented as live until payment integration is approved and tested.
## Creator earnings and settlement
- When a user purchases a gamepass or avatar/item from a creator, calculate the platform fee from the **seller/creator's active membership tier at the time of purchase**:
  - No VIP membership: **5% platform fee**; creator receives 95%.
  - Active VIP membership: **3% platform fee**; creator receives 97%.
  - Active VIP+ membership: **1.3% platform fee**; creator receives 98.7%.
- VIP and VIP+ commission rates are mutually exclusive; apply only the seller's highest active tier. The buyer's membership discount is a separate price calculation and must not change the seller's commission tier. Do not retroactively change fees on completed transactions when a creator upgrades, downgrades, or expires.
- Creator proceeds are held as pending earnings for **3 days after the purchase**, then automatically become available in the creator's withdrawable/available balance (subject to payment-provider and legal requirements).
- Show each transaction's gross sale amount, buyer discount (if any), applicable platform fee rate and amount, net creator earnings, purchase timestamp, pending settlement date, seller membership tier used for the fee, and settlement status.
- Calculate fees and settlement eligibility server-side; never trust client-provided amounts or timestamps.
- Use idempotent settlement jobs so the same transaction cannot be paid/credited twice. Keep immutable audit records for purchases, refunds, chargebacks, fee deductions, and settlements.
- If a purchase is refunded, disputed, or charged back before settlement, hold or reverse the pending creator proceeds according to the platform's published policy. Do not pay out funds that are under dispute.
- Do not claim automatic real-money payouts are active until a payment/payout provider is configured, approved, and end-to-end tested. If no payout provider is available, reflect the 3-day release as available platform balance only, not a completed bank transfer.

## Creator marketplace
- Avatar-item upload fee: 100 Canato.
- Standard item price range: 50–100 Canato (target average around 95).
- Limited listing surcharge: 500 Canato for ordinary non-VIP creators.
- Standard creator limited quantity range: 10–10,000.
- Standard limited price range: 50–1,000 Canato.
- **VIP exception:** eligible VIP members do not pay the additional Limited listing surcharge.
- **Developer exception:** Cararenato can list Limited items without a quantity cap, choose an optional sale end date, and set any price freely, including outside ordinary creator price limits. Developer privileges supersede ordinary creator and VIP listing constraints.
- **Trading and gifting rules:** ordinary users cannot trade or transfer items, gamepasses, or currencies directly between accounts. A dedicated gifting feature is available only to users with an active VIP or VIP+ membership; gifting is a one-way gift flow, not a trade or exchange. Only platform-designated gift-eligible items/gamepasses may be gifted. Canto is never giftable or transferable, including through the gifting feature. Canato transfers remain governed only by the separate Canato transfer eligibility rule; they are not part of item gifting.
- Preserve the existing user-defined item trading restrictions and eligibility rules; do not invent cash-out or off-platform item transfer.

## Creator status and special items
- C check mark: developer-recognized creator status; one qualifying route is a game reaching 100,000 concurrent users within its first year. Group games may also qualify.
- VFX accessories and spawn effects: developer-only by default; may be available to users with the C check mark.
- Titles: developer-only.
- Developer ranking is fixed and excluded from ordinary user TOP 100.
- Developer display name and new platform UI branding must say **Cararenato**. Do not show the old `Cararenato_Studio10` name in new UI, except where needed privately for safe account/data migration.

## Security, compliance, and implementation rules
- Use secure server-side authorization for developer-only actions and economy changes.
- Never trust client-supplied balances, ownership, purchase status, membership status, discount amount, or admin role.
- Do not expose secrets in client code or public commits.
- Keep an audit trail for currency, item uploads, purchases, transfers, membership changes, discounts, and admin changes.
- Clearly distinguish implemented features, demos, and features awaiting external provider setup.
- Build for free/zero-cost services wherever practical; do not add paid APIs or subscriptions without explicit approval.

## Rebuild execution
- Start with a clean, consistent information architecture and design system.
- Implement the website shell and real navigation first, then authentication/data persistence, platform modules, Creator Studio, game runtime, and desktop/mobile packaging.
- Keep all previous settings above unless the user explicitly changes them.


## Owner account
- The developer account username/display name is exactly **Cararenato**.
- The Cararenato owner account has unlimited **all currencies**: Canato, Canto, and every game-specific currency in every game. Show available balances as **INF** and allow eligible purchases without balance deductions.
- Show an **Owner** tag next to the Cararenato account name in chat messages and identity surfaces (profile, member list, etc.).
- Owner role must be granted and verified server-side from the protected account record, never from a client-editable username or localStorage value. The current browser-only preview may render the badge based on the account name for visual testing, but this is not secure authorization and must not be used for production permissions.


## Video, live, creator social, and asset image requirements
- Remove Creator Studio links/entry points from the public website navigation and homepage. Do not expose a Studio website route in the redesigned public site.
- Support game video recording/import and upload, public video feed, creator profiles, follow/unfollow, and creator live streaming with chat and viewer counts. These require authenticated backend, video storage/transcoding, moderation, and a streaming ingest/playback service; never label local previews as published uploads or real broadcasts.
- Follow relationships and creator supporter records must be persistent and server-side.
- Add creator donations/support. The independent Cararenato website cannot directly transfer Roblox Robux or debit a Roblox account; do not claim Robux transfer is available unless an official Roblox-supported integration actually exists. Provide a separate Cararenato Canato support flow only after secure wallet and transaction APIs are implemented. Donation should not require VIP/VIP+.
- Game icon, gamepass icon, and in-game badge icon uploads must be exactly 150×150 pixels (square). Validate image dimensions before upload and server-side. If a game has no custom icon, use its configured map/experience thumbnail as the fallback display image.
- Redesign the entire website UI consistently, responsive, dark, game-first, with dedicated discovery, videos, live, creators, and upload surfaces. Remove the old Creator Studio promotional panels and navigation.


## Game runtime, camera, and client access policy
- Default gameplay camera is third-person, following the player's avatar.
- Mouse wheel zooms smoothly between third-person distance and first-person camera; near-zero camera distance switches to first-person and hides the local avatar mesh from the camera.
- Hold right mouse button and move the mouse to orbit/rotate the camera. Prevent the browser context menu while the game canvas is active. ESC releases pointer lock.
- Standard desktop controls: WASD movement, Space jump, Shift sprint where supported. Mobile has touch movement and look controls.
- Runtime foundation includes player avatar, movement, camera collision/obstacle checks, world object collision, animation states, physics, and multiplayer replication. Each game may extend controls and mechanics.
- Website/browser play is opt-in per game: only games explicitly marked webPlayable=true are playable in the website. Other games show a PC app requirement instead of a browser play button.
- Logged-in PC app users can launch all public games without VIP/VIP+ or per-game Canato payment. Game access is free in the app; in-game optional purchases/gamepasses remain separate and clearly disclosed.
- Native PC app must authenticate the same Cararenato account and request a server-issued app session. Never trust a URL query parameter or client-side flag as proof that a player is using the native app. The web/app entitlement decision must be enforced by the game API.
- The current website play runtime is a basic Three.js prototype and native app client is not yet built. Do not claim Roblox-equivalent physics, scripting, networking, avatar rigs, moderation, voice, or full engine APIs are complete until implemented and tested.
