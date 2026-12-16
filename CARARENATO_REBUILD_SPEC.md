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
- Daily login reward: 10 Canto.
- Valid playtime reward: 1 Canto per 10 minutes.
- Exchange: 100 Canto = 100 Canato.
- No cash-out / withdrawal of virtual currency.
- A cumulative Canato purchase of KRW 100,000 unlocks fee-free Canato transfers between users on web and in-game.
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
- Add a premium-style membership called **Plus**, with the purchasable membership tier presented as **VIP** (UI can show “Plus VIP”).
- **VIP membership price: KRW 10,000 (₩10,000).** Keep the billing period and renewal/cancellation policy configurable until the user specifies them; do not assume this is a monthly or lifetime price. Do not claim purchases work until payment integration is approved and tested.
- VIP members can list eligible Limited items without paying the normal additional Limited listing fee. This benefit waives only the extra Limited listing surcharge; it does not waive unrelated fees or platform rules unless explicitly configured.
- VIP members receive **5% off eligible avatar/item marketplace purchases and gamepasses**. Calculate and validate discounts server-side; show the undiscounted price, discount, and final price clearly. Do not stack discounts unless an explicit platform rule allows it.
- VIP members receive free access to create/use private (VIP) servers for eligible games. Game creators may still control whether their game supports private servers; do not promise a private server for games that do not implement the feature.
- VIP-exclusive avatar items are included, including a **nickname visual effect** (nameplate / nickname effect). These are platform-owned membership perks and must be clearly marked VIP-exclusive.
- Membership status and benefits must be checked server-side and reflected consistently on web, PC, and mobile.
- Provide a visible membership page explaining benefits, active status, expiry/renewal state, and cancellation/manage options once billing is implemented.

## Creator marketplace
- Avatar-item upload fee: 100 Canato.
- Standard item price range: 50–100 Canato (target average around 95).
- Limited listing surcharge: 500 Canato for ordinary non-VIP creators.
- Standard creator limited quantity range: 10–10,000.
- Standard limited price range: 50–1,000 Canato.
- **VIP exception:** eligible VIP members do not pay the additional Limited listing surcharge.
- **Developer exception:** Cararenato can list Limited items without a quantity cap, choose an optional sale end date, and set any price freely, including outside ordinary creator price limits. Developer privileges supersede ordinary creator and VIP listing constraints.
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
