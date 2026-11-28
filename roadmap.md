# Tanyora Roadmap

- [x] Set up private Drive source backups on change from `tanyoracloud-dotcom/tanyora-1b0bebcc` and daily existing database archive uploads with five-snapshot retention. Verified five November 24–28 archives and website/native source on Drive, checksum checks and unchanged-source skip; enabled 03:15 UTC daily database and 15-minute changed-code checks on VPS. Existing archive producer unchanged; isolated database restore not tested, media/secrets excluded. Configuration and recovery boundaries are in `deploy/backups/README.md`.

- [x] Document the existing GitHub-to-Antigravity handover, VPS deployment, Expo signing/builds, AdMob configuration and Play Console release workflow without changing the live product.

- [x] Remove native screen/display/back ads; retain video-opening ads only and verify playback safety tests.
- [ ] Build signed 1.1.12 APK/AAB with versionCode 17 and verify/deliver both artifacts. User chose to wait for Expo free-build quota reset on 1 December 2026; resume when the user requests after reset, not automatically. Local build cannot run here because Java and Android SDK are absent. No new APK/AAB was produced; physical-device playback remains unverified.

- [x] Fix video playback failures (double-encoded signed URLs causing 403) and 1–2 min startup delay (missing `Accept-Ranges`, slow Drive gateway roundtrips, `HEAD` full-GET, HTTP/1.0, unpooled sessions, hot-media range cache) in `deploy/safety/drive_service.py` & `drive_provider.py`, plus web/mobile video player robustness.
- [x] Run unit tests for Drive adapter, web video player, and mobile app.
- [x] Deploy updated streaming service and latest website changes (including Withdraw balance fix) to VPS and verify live playback speed and 206 Range streaming.
- [x] Build and verify new signed Android APK & AAB (bumping versionCode) with latest ad safeguards and playback improvements, and deliver to `/mnt/documents`.