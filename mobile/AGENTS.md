# Native data loading
- Shared-view credits require a rewarded completion and actual content opening; retry rejected writes within the active file/account lifecycle, with backend 24-hour deduplication preventing duplicate credit.
- Share only in-flight user-scoped file/profile reads, and refresh on focus/resume; settled plan data must not be permanently cached because website upgrades must appear in the app.
- Associate async file/profile/avatar state with its account/path and reject stale completions so account changes cannot display previous-user data.
- Read owned files in stable, bounded backend pages until complete; do not derive storage or category totals from a truncated page. Large libraries still require a separately staged aggregate/lazy-list rollout.

# Play release builds
- Release AABs must run R8/ProGuard (`enableProguardInReleaseBuilds` via `expo-build-properties` in `app.json`) because Google Play's DEX obfuscation threshold warns below 25% and can affect visibility and publishing after its deadline.

# AdMob traffic safety
- Gate the explicit video-opening ad through `playback-ad-policy.ts` inside `useSharedPlayback`; no navigation or display placement mounts ad components, so other file types and screen/back transitions never request ads. Always use official `TestIds` in `__DEV__`, configure `TEST_DEVICE_IDS` and `ADS_DISABLED` via `mobile/lib/config.ts`, and retain persisted full-screen limits in `mobile/lib/ad-guard.ts` to reduce request spikes.
- Import the ads SDK only through `mobile/lib/ads.ts`; `ads.web.ts` is an inert Quick view stand-in because the SDK has no web build, so Quick view never requests an ad.
