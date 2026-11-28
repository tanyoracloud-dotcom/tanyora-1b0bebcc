# Tanyora — Handover / Self-Host Guide

Last verified: 2026-11-28 (UTC). This file is meant to travel with the code so any
developer or AI coding tool (Antigravity, Claude Code, Cursor, etc.) can continue
work without Lovable.

## 1. What runs where (verified 2026-11-28)

| Piece | Where it lives | Owner control |
| --- | --- | --- |
| Website code | This repo (`src/`, TanStack Start + Vite) | Yes, in git |
| Live website | `https://tanyora.com`, `https://app.tanyora.com` on the owner's VPS (PM2 + Nginx) | Yes |
| Database + login + storage API | `https://app.tanyora.com/backend` (self-hosted on the VPS, Docker) | Yes |
| Uploaded files | Cloudflare R2 | Yes (owner's R2 keys) |
| Telegram bots + Drive/OC converters | `deploy/safety/*.py` on the VPS (PM2/systemd) | Yes |
| Android app | `mobile/` (Expo), builds via EAS | Yes (owner's Expo account) |
| Lovable preview | `https://tanyora.lovable.app` | Only a preview — not the live site |

Health checks run on 2026-11-28: `tanyora.com` → 200, `app.tanyora.com` → 200,
`app.tanyora.com/backend` → 401 (reachable, needs auth). So the live product is
already off Lovable.

## 2. Getting the code out of Lovable

Two official options:

1. **GitHub sync (all plans)** — Project settings → Git → GitHub. Lovable creates a
   new private repository; clone it with HTTPS/SSH/`gh`. One branch at a time.
2. **Download codebase (paid plan)** — Code editor → "Download codebase" at the
   bottom of the file panel, or Project settings → Git → Download codebase (`.zip`).

Both include application source, config files and database migration files.
They do **not** include database rows or stored files — those are already on the
VPS database and Cloudflare R2, so keep a fresh VPS backup before switching tools.

## 3. Running the project outside Lovable

```bash
bun install            # @lovable.dev/* packages are published on public npm (verified)
bun run dev            # dev server on http://localhost:8080
bun run build          # production build (nitro node-server preset)
bun run test           # full web test suite
bun run lint
```

Requirements: Node 22+, bun. `.env` holds only publishable values (safe in client
code); it is tracked in git. Server-only secrets are never in the repo — see
`deploy/env.production.example` for the list the VPS needs.

## 4. Lovable-only bits and their status

- `@lovable.dev/vite-tanstack-config` (devDependency) — build wrapper only. It is
  on public npm, so `bun install` and `bun run build` work outside Lovable.
- `@lovable.dev/cloud-auth-js` + `src/integrations/lovable/index.ts` — "Sign in
  with Lovable". Used only by `src/routes/auth.tsx`, and only on the Lovable
  preview path. Email/password and the own-backend Google path call Supabase
  directly, so the deployed app does not depend on it.
- No AI Gateway usage, no MCP server in this project — nothing else is bound to
  Lovable.

## 5. Deploying changes to the VPS

```bash
# on the VPS, from /var/www/tanyora
git pull
bun install --frozen-lockfile
NITRO_PRESET=node-server bun run build
pm2 startOrReload deploy/ecosystem.config.cjs --update-env
```

`deploy/deploy-vps.sh <git-repo-url> <domain>` is the one-time bootstrap script.
Nginx template: `deploy/nginx-tanyora.conf`. Python services: `deploy/safety/`
(`tanyora-safety`, `tanyora-drive`, `tanyora-telegram`), each with its own unit
file and unit tests (`bun`/`pytest` style Python tests live next to the code).

Database changes go through `drizzle/migrations/` (41 migrations, applied to the
VPS database in order).

## 6. Android app

`mobile/` is a separate Expo project that uses the same backend
(`mobile/lib/config.ts` defaults to `https://app.tanyora.com/backend`).
Builds run through Expo EAS (`mobile/eas.json`), which needs the owner's Expo
account and build quota. Current release: 1.1.11 (versionCode 16) live in Play
Console internal testing; 1.1.12 (versionCode 17) is coded and waiting on EAS
free-build quota.

## 7. Rules the next tool must follow

Read `AGENTS.md` (root) and the `AGENTS.md` files inside `mobile/` and
`deploy/safety/` before changing anything — they carry the product rules (native
app stays file-sharing only, ads only at video opening, referral/view counting
rules, payout method list, upload safety, etc.). `roadmap.md` holds open tasks.

## 8. Credentials the owner must keep (not in this repo)

VPS SSH, domain/DNS and Cloudflare access, Cloudflare R2 keys, Telegram bot
tokens, Expo/EAS account, Google AdMob account, Play Console account, and the
server-side `.env.production` on the VPS (chmod 600).
