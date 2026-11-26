# Tanyora Roadmap

- [x] Fix video playback failures (double-encoded signed URLs causing 403) and 1–2 min startup delay (missing `Accept-Ranges`, slow Drive gateway roundtrips, `HEAD` full-GET, HTTP/1.0, unpooled sessions, hot-media range cache) in `deploy/safety/drive_service.py` & `drive_provider.py`, plus web/mobile video player robustness.
- [x] Run unit tests for Drive adapter, web video player, and mobile app.
- [x] Deploy updated streaming service and latest website changes (including Withdraw balance fix) to VPS and verify live playback speed and 206 Range streaming.
- [x] Build and verify new signed Android APK & AAB (bumping versionCode) with latest ad safeguards and playback improvements, and deliver to `/mnt/documents`.