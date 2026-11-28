# Tanyora

Cloud file sharing with a public website, creator/admin web dashboard, native Android app, and website-side Telegram tools.

**Start here if you are continuing this project in Antigravity or another coding tool.** This is the existing application, not a starter template. Do not recreate it, replace the backend, or create another Expo project.

## Where the product runs

| Part | Location | Source / configuration |
| --- | --- | --- |
| Public website and share links | https://tanyora.com | `src/`, `src/lib/site.ts` |
| Account and admin website | https://app.tanyora.com | `src/routes/`, `src/components/` |
| Production database, login and storage API | Owner's VPS; https://app.tanyora.com/backend | Docker under `/opt/tanyora-backend`; server environment |
| Website process | Owner's VPS, `/var/www/tanyora`, Nginx + PM2 | `deploy/ecosystem.config.cjs` |
| File storage | Operator-owned Google Drive for new uploads; Cloudflare R2 for existing objects | VPS storage adapter and safety services in `deploy/safety/` |
| Telegram bots and converters | Owner's VPS, separate from the Android app | `deploy/safety/telegram_service.py` |
| Native Android app | Expo / React Native project | `mobile/` |
| APK / AAB builder | Existing owner's Expo EAS project | `mobile/app.json`, `mobile/eas.json` |
| Android distribution | Existing Google Play Console app | Owner's Play Console account |
| Android advertising | AdMob SDK inside the Android build | `mobile/app.json`, `mobile/lib/config.ts` |

Lovable is a development/preview tool, **not the production host**. Production remains on the owner's VPS when development moves to another tool. The GitHub repository contains source and migration files, not production database rows, uploaded files, credentials, or proof of the current Play release.

## Read these before changing anything

1. [`AGENTS.md`](AGENTS.md): project boundaries and invariants.
2. [`HANDOVER.md`](HANDOVER.md): access, deployment, Android signing and release instructions; ready-to-paste Antigravity brief.
3. [`roadmap.md`](roadmap.md): pending tasks and blockers.
4. [`mobile/AGENTS.md`](mobile/AGENTS.md) before Android changes.
5. [`deploy/safety/AGENTS.md`](deploy/safety/AGENTS.md) and [`deploy/safety/README.md`](deploy/safety/README.md) before bot/storage/scanner changes.
6. Any other directory-local `AGENTS.md` before editing that directory.

## Code map

- `src/routes/`: TanStack Start web routes, account/admin/public pages and HTTP endpoints.
- `src/components/`: web UI; not the native Android application.
- `src/lib/`: shared website business rules, formatting, branding, payouts and server operations.
- `src/integrations/`: generated backend integrations; follow `AGENTS.md` rather than editing generated clients.
- `mobile/app/`, `mobile/components/`, `mobile/lib/`: Expo screens, native UI and app logic.
- `drizzle/migrations/`: application database migrations; GitHub sync does not apply them to the VPS.
- `deploy/`: website deployment templates and process configuration.
- `deploy/safety/`: Python upload safety, Drive delivery and Telegram services; these run on Linux, not inside web SSR.
- `deploy/backups/`: private VPS Drive backup transport; read its [backup guide](deploy/backups/README.md) before changing cadence, retention, credentials or recovery.
- `public/`, `src/assets/`, `mobile/assets/`: website and Android assets.
- `src/test/`, adjacent `*.test.*` files: regression tests.

Legacy wrapper/config files outside `mobile/` do not replace the current Expo app. `/mobileapp` is an isolated review area, not the Android release source.

## Local website development

Use Node.js 22+ and Bun. Install from the repository lockfile:

```bash
bun install --frozen-lockfile
bun run dev
bun run test
```

Use the dev URL printed by Vite. For a self-hosted Node production build:

```bash
NITRO_PRESET=node-server bun run build
```

The existing TanStack/Vite bootstrap must remain intact; do not add another router or duplicate plugins. The `@lovable.dev/*` packages remain dependencies: consult `HANDOVER.md` before replacing them.

Obtain environment values securely from the owner. Preview defaults are not evidence of the production backend configuration. Never point production at a preview backend.

## Android development and builds

From the `mobile/` directory:

```bash
bun install --frozen-lockfile
bunx eas-cli login
bunx eas-cli whoami
bunx eas-cli project:info
bunx eas-cli build --platform android --profile preview
bunx eas-cli build --platform android --profile production
```

- `preview` produces a signed **APK** for direct installation.
- `production` produces a signed **AAB** for Google Play.
- The existing package is **`com.tanyora.twa`**. Preserve it and compatible upload signing credentials.
- `mobile/app.json` is the release-version source, not `mobile/package.json`.
- Source is prepared for **1.1.12 / versionCode 17**. Its APK/AAB has **not** been produced; EAS quota blocked it. See `roadmap.md` and recheck the actual Expo quota before retrying.
- The previous verified artifacts were **1.1.11 / versionCode 16**; do not assume they include the latest video-only ad changes.
- Expo Go cannot validate the complete native AdMob app. Use a native build with test ads/test devices or ads disabled.

## Non-negotiable product boundaries

- Android remains cloud sharing only: Home, My Files, Upload, Shared, Profile. Earnings, referrals, wallet, payments and bots stay on the website/VPS.
- Latest Android source allows ads only at explicit video opening; no screen banners, surrounding display ads, or back/exit ads. Preserve exemptions, test-device handling, frequency guards and earned-reward accounting.
- Website and Android share the existing production accounts and backend; do not create a second production database.
- Preserve backend rolling 24-hour view deduplication, conversion ownership, referral attribution and existing payout rules.
- Keep full-file antivirus checks, expiry, report/admin holds and guarded media delivery. Speed optimizations must not bypass safety.
- UI remains professional English. Secrets, database dumps, private user files and signing keys must never be committed.

## GitHub, VPS and Play are separate steps

**Commit/push → source saved in GitHub.**
**Deploy on VPS → website/server change becomes live.**
**Build and publish APK/AAB → installed Android app changes.**

One step does not automatically perform the others. Do not run the bootstrap script over the existing production installation. Follow the backup, environment and verification checklist in [`HANDOVER.md`](HANDOVER.md).

A GitHub access token grants repository access only. It does not sign in to the VPS, Expo, AdMob, or Play Console. Use repository-scoped access, secure credential storage and the owner's existing service accounts; never paste tokens into source or documentation.

## Scheduled private Drive backups

The VPS runs independent backup timers: existing daily database archives upload at 03:15 UTC (08:45 IST), retaining the newest five successful daily snapshots; GitHub default-branch source is checked every 15 minutes and uploaded only when its commit changes, replacing the previous code ZIP after verification. Initial uploads of November 24–28, 2026 database archives and website/native source were verified on November 28, 2026. See [`deploy/backups/README.md`](deploy/backups/README.md) for service names, failure checks, credential dependencies, exclusions and restore limitations. These backups do not deploy the website, build Android, copy storage videos or include server/Expo signing secrets; never make their Drive folders public.
