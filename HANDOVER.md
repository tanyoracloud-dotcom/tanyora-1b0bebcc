# Tanyora — Antigravity / Developer Handover

Documentation updated: 2026-11-28 UTC. Source configuration was inspected on this date. Previously recorded production checks are historical, not a fresh deployment or health verification in this documentation update.

## 1. Start with the existing repository

The owner reports GitHub sync is already connected. Use that repository; **do not disconnect/reconnect Git sync or create a replacement repository**. Confirm its actual URL and synced branch in the owner's Git settings. Do not infer either from a spoken repository name.

Open/clone the repository in Antigravity. Read `README.md`, root and applicable directory `AGENTS.md`, then `roadmap.md`. Source commits on the connected branch can sync back to Lovable; do not rewrite published history. A GitHub commit is not a VPS deployment.

The owner's GitHub token should be supplied through a secure Git credential manager or the tool's secure authentication flow. Prefer access restricted to this repository, read-only for inspection and Contents write only when code pushes are required. Never include a token in a clone URL, terminal output, prompt, README, `.env` committed to Git, or screenshot. Revoke/rotate a token if accidentally exposed.

## 2. Production topology

```text
GitHub source
  ├── src/ ── website build ── VPS Nginx + PM2
  │                            ├── tanyora.com (public / share links)
  │                            └── app.tanyora.com (account / admin)
  ├── mobile/ ── Expo EAS + existing upload key ── APK / AAB
  │                                                └── Google Play release
  └── deploy/safety/ ── VPS Python services (bots / storage / scanning)

Website + Android ── existing VPS backend ── database / login
                                       └── guarded Drive / R2 storage
Android AdMob SDK ── Google advertising service (not VPS advertising)
```

Production website directory: `/var/www/tanyora`. Backend Docker installation: `/opt/tanyora-backend`. Backend API: `https://app.tanyora.com/backend`.

Operator-owned Google Drive is the primary new-upload provider, behind the storage-protocol adapter. Existing R2 objects remain supported. Do not move files, change provider ownership, or remove R2 just because a new upload uses Drive. Every delivery still checks safety/expiry.

Telegram services live under `deploy/safety/`; website channel broadcasting also has web server code. Tokens stay server-side. Bot/converter changes must not enter the APK.

## 3. Access checklist — separate permissions

| Access | Needed for | Not provided by |
| --- | --- | --- |
| Existing GitHub repository | Read/edit/push code | Expo or VPS credentials |
| VPS SSH | Backup, build/deploy website, restart services, inspect logs | GitHub token |
| Existing backend environment/database access | Authorized migrations and server operations | Cloning source |
| Cloudflare / Drive provider credentials | Storage administration, only when needed | APK installation |
| Existing Expo/EAS owner account or authorized collaborator | Build project and use stored signing credentials | GitHub token or AdMob login |
| AdMob owner account | Reports, test devices, ad units, policy/suspension status | VPS SSH or EAS login |
| Existing Play Console app permission | Upload/release AAB and manage testing | EAS build completion |

Give the new tool only access needed for the current task. The code can be inspected without production credentials. No migration of accounts to a new provider is required just to change coding tools.

## 4. Website development and environment

At repository root, use Node.js 22+ and Bun:

```bash
bun install --frozen-lockfile
bun run dev
bun run test
bun run lint
NITRO_PRESET=node-server bun run build
```

Check the current scripts and lockfiles rather than relying on historical dependency/test counts. `@lovable.dev/vite-tanstack-config` and `@lovable.dev/cloud-auth-js` are existing npm dependencies; package availability was checked in the earlier handover. Do not remove them as a prerequisite to moving tools. The own-backend login path and preview login path differ; preserve their separation.

Production environment values already exist on the VPS. Inspect variable names without displaying values. `deploy/env.production.example` is a template, **not the active credentials**. Its preview-era comments/default assumptions must not replace the owner's working VPS values. The generated web client reads build-time backend settings; preserve that integration rather than hardcoding another backend.

All `VITE_*` and `EXPO_PUBLIC_*` values are exposed to the browser/app. Put only intended public configuration there. Private bot/provider/admin keys, passwords and signing material must stay in secure server/EAS credential storage. Check ignored/tracked files before staging: `.gitignore` alone does not guarantee every environment file or signing file is excluded. Never overwrite the production environment with the repository's preview environment.

## 5. Updating the live website safely

This is an **existing installation**, not first-time setup. Do not blindly rerun `deploy/deploy-vps.sh`, overwrite Nginx, replace backend Docker configuration, or delete/recreate services.

Before deployment:

1. Obtain owner authorization and verify the SSH destination and application directory.
2. Back up the database when changing data/schema, plus the deployed source/build and relevant configuration. Keep backups private on the VPS.
3. Check working-tree changes, current branch/commit, PM2/service status, free space and the active production environment. Never discard uncommitted server work automatically.
4. Choose the reviewed GitHub commit. Confirm the VPS repository remote and deployed branch actually match; use a fast-forward-only update on a clean checkout. If the existing directory is not a usable Git checkout, deploy the reviewed source through the established method instead of inventing a new remote.
5. Apply only missing reviewed database migrations in order after checking the migration ledger/schema. Some migrations may already be live; do not replay blindly. GitHub sync never applies them.

Example website commands **after those checks**, in `/var/www/tanyora`:

```bash
# Only for a clean, confirmed production Git checkout:
git pull --ff-only
bun install --frozen-lockfile
# Load the existing verified production environment securely before building.
# Retain the deployed backend values; do not source an untrusted/repo preview .env.
NITRO_PRESET=node-server bun run build
pm2 startOrReload deploy/ecosystem.config.cjs --update-env
```

PM2 runs `.output/server/index.mjs`, process `tanyora`, behind Nginx. Confirm the deployment method actually loads the existing environment; do not assume a template or an `env_file` entry alone proves the process/build received it. A failed build must not replace the working release.

Restart bot/Drive/scanner services only if their code/config changed, using the existing service units. Read their local rules and tests first. Do not restart the database for an ordinary website UI update.

After deployment verify process logs, both website domains, signed-in affected flows, backend reachability and applicable media range/safety behavior. A 200 sign-in page alone does not verify an admin or upload workflow. Keep a rollback to the previous build/config; schema rollback needs a separate reviewed plan.

## 6. Expo: how Antigravity can build Android

Antigravity edits source and runs the build commands. **Expo EAS is the build service**, not an attachment inside the APK. Use the owner's existing account/project so builds retain their identity and signing continuity.

Current source identifiers:

| Item | Value / source |
| --- | --- |
| Expo owner | `tanyora` |
| Expo slug | `tanyora` |
| EAS project ID | `e143658f-2a3f-49d7-b710-23db3c1e7943` |
| Android application ID | `com.tanyora.twa` |
| Release version | `mobile/app.json`: `1.1.12` |
| Android versionCode | `mobile/app.json`: `17` |
| APK profile | `preview` in `mobile/eas.json` |
| AAB profile | `production` in `mobile/eas.json` |

From `mobile/`:

```bash
bun install --frozen-lockfile
bunx eas-cli login
bunx eas-cli whoami
bunx eas-cli project:info
bunx eas-cli build --platform android --profile preview
bunx eas-cli build --platform android --profile production
```

Stop if the account lacks project permissions or credentials are unavailable. Do not run `eas init` to create a new project and do not generate a replacement keystore for an existing Play app. Use the compatible existing upload key; if it is lost, follow Play's authorized upload-key reset process, not a random replacement.

A GitHub token is not an Expo token. Interactive Expo login or a securely stored authorized Expo token is needed separately. Cloud builds need available quota; local builds are another route only with a properly configured Android SDK/JDK, native toolchain and compatible signing material. They are not automatically available in every AI environment.

**Pending release:** 1.1.12 source removes screen/display/back ads and retains video-opening ads. Its builds were blocked by EAS quota; the owner chose to retry after the expected 1 December 2026 reset. Recheck quota/date rather than claiming a build exists. Do not bump versionCode again unless needed after inspecting Play's highest uploaded code.

Earlier 1.1.11 APK/AAB artifacts were verified, but contain the earlier ad placements. Verify Play Console directly for current track/status; the repository cannot confirm whether a user completed publication.

After each successful build: download from the verified EAS result, inspect package/version/signature, validate AAB structure, and test real-device playback, uploads, shared links, foreground/background and ad behavior. Keep R8 enabled. Changing website source alone does not update an installed APK.

## 7. AdMob: preserve configuration, not reconnect the VPS

The Android app includes `react-native-google-mobile-ads`. Its AdMob application ID is in the plugin configuration in `mobile/app.json`; ad-unit IDs and public environment overrides are in `mobile/lib/config.ts`. These IDs are configuration, not account passwords. Building from this source with the existing settings includes the same AdMob integration; no separate VPS-to-AdMob reconnection is required.

AdMob Console access is only needed for reporting, test-device management, changing units or resolving Google policy issues. Antigravity does not need the owner's AdMob password merely to compile the app. Existing account suspension is not fixed by an APK build, new IDs or a new coding tool.

Testing safeguards:

- Development uses Google's official test IDs. Internal Play testing **does not automatically make live ads test ads**.
- Use registered test-device IDs (`EXPO_PUBLIC_ADMOB_TEST_DEVICES`) or set `EXPO_PUBLIC_ADS_DISABLED=true` for a testing build.
- These values are compiled into the app; changing a local variable after producing an APK does not change that APK. Verify the actual EAS build environment.
- Keep `mobile/lib/ad-guard.ts` limits and `playback-ad-policy.ts` intact. No banner/back/exit placements; other file types do not request playback ads.
- Do not self-click, ask users to click ads, or equate internal file-view logs with Google's ad-click evidence. Safeguards reduce risks but cannot guarantee account approval or prevent all invalid traffic.

## 8. Play Console: build is not publication

Upload the verified **AAB**, not APK, to the existing app/appropriate testing track. A tester list and opt-in link are separate Play settings. Test the release before promoting it to production, especially after the invalid-traffic incident.

Preserve application ID, upload signing continuity and a versionCode higher than any uploaded release when creating future updates. Play App Signing may use a different distribution certificate from the upload key; verified Android share links must include the actual Play signing certificate in the site's assetlinks configuration. Do not overwrite certificates blindly.

Review policy declarations, privacy/data-safety information and ads declarations against the actual build. Native earnings/payment/bot features must remain absent. Uploading an AAB does not deploy website or database changes. EAS submission, if authorized/configured later, still does not replace Play review/release management.

## 9. Antigravity brief — paste after opening this repository

> Continue the existing Tanyora project; do not recreate it. Read README.md, HANDOVER.md, roadmap.md, root AGENTS.md and relevant directory AGENTS.md before editing. Production website is on the owner's VPS at tanyora.com and app.tanyora.com, source deployment directory /var/www/tanyora; database/login/storage API is the existing self-hosted backend at app.tanyora.com/backend, with backend Docker under /opt/tanyora-backend. New uploads use operator-owned Drive through the guarded VPS adapter, and existing R2 objects remain supported. Native Expo Android source is mobile/, using the same production backend. Preserve com.tanyora.twa, the existing EAS project/owner, compatible signing keys and version continuity. Source 1.1.12/versionCode 17 is ready but artifacts are blocked pending verified Expo quota. Ads only at explicit video opening; preserve test devices, ads-disabled configuration, cooldowns, exemptions and rewarded accounting. Website earnings/referrals/payments and Telegram bots remain outside Android. GitHub access grants source access only; ask securely for separate VPS/Expo/Play authorization only when the task needs it. Never expose credentials, overwrite production environment with preview values, create a new database/project, replay migrations blindly or bypass upload safety. Make focused changes, run relevant tests, and distinguish source commit, VPS deployment, Android build and Play publication. Back up before authorized production deployment; verify the real affected signed-in flow and keep rollback. Report blockers honestly; do not claim generated artifacts or a live deployment without verification.

## 10. Owner backup checklist

Keep privately: repository access, VPS SSH, domain/DNS control, backend/server environment, database backups, Drive/R2 administration, bot/provider tokens, Expo ownership/build credentials, compatible upload keystore/password backup, and AdMob/Play Console ownership. Never put these in this README or GitHub.

Source exports do not contain production data or stored media. Existing service connections do not need to be recreated simply because Antigravity replaces Lovable as the editor.
