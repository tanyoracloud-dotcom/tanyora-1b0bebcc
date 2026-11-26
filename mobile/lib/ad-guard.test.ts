import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => new Map<string, string>());
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: vi.fn(async (key: string) => store.get(key) ?? null),
    setItem: vi.fn(async (key: string, value: string) => { store.set(key, value); }),
  },
}));

import {
  BANNER_RELOAD_COOLDOWN_MS,
  canRequestBannerAd,
  canShowFullscreenAd,
  FULLSCREEN_AD_COOLDOWN_MS,
  hydrateAdGuard,
  MAX_FULLSCREEN_ADS_PER_DAY,
  MAX_FULLSCREEN_ADS_PER_HOUR,
  recordBannerAdRequested,
  recordFullscreenAdShown,
  resetFullscreenAdGuard,
} from "./ad-guard";

describe("Full-screen ad frequency guard", () => {
  beforeEach(() => { store.clear(); resetFullscreenAdGuard(); });

  it("enforces the 30-second cooldown between consecutive full-screen ads", () => {
    const t0 = 1_700_000_000_000;
    expect(canShowFullscreenAd(t0)).toBe(true);
    recordFullscreenAdShown(t0);
    expect(canShowFullscreenAd(t0 + FULLSCREEN_AD_COOLDOWN_MS - 1)).toBe(false);
    expect(canShowFullscreenAd(t0 + FULLSCREEN_AD_COOLDOWN_MS)).toBe(true);
  });

  it("caps full-screen ads at 12 per rolling hour", () => {
    const t0 = 1_700_000_000_000;
    for (let i = 0; i < MAX_FULLSCREEN_ADS_PER_HOUR; i++) {
      const ts = t0 + i * (FULLSCREEN_AD_COOLDOWN_MS + 1000);
      expect(canShowFullscreenAd(ts)).toBe(true);
      recordFullscreenAdShown(ts);
    }
    const afterCap = t0 + MAX_FULLSCREEN_ADS_PER_HOUR * (FULLSCREEN_AD_COOLDOWN_MS + 1000);
    expect(canShowFullscreenAd(afterCap)).toBe(false);
    // One hour after the first ad, one slot opens up again.
    expect(canShowFullscreenAd(t0 + 60 * 60 * 1000 + 1)).toBe(true);
  });

  it("caps full-screen ads at 40 per rolling 24 hours and blocks when app is backgrounded", () => {
    const t0 = 1_700_000_000_000;
    expect(canShowFullscreenAd(t0, false)).toBe(false);
    for (let i = 0; i < MAX_FULLSCREEN_ADS_PER_DAY; i++) {
      const hour = Math.floor(i / 10);
      const slot = i % 10;
      const ts = t0 + hour * 60 * 60 * 1000 + slot * (FULLSCREEN_AD_COOLDOWN_MS + 1000);
      expect(canShowFullscreenAd(ts)).toBe(true);
      recordFullscreenAdShown(ts);
    }
    const afterDayCap = t0 + 5 * 60 * 60 * 1000;
    expect(canShowFullscreenAd(afterDayCap)).toBe(false);
    expect(canShowFullscreenAd(t0 + 24 * 60 * 60 * 1000 + 1)).toBe(true);
  });

  it("persists full-screen ad timestamps across app restarts", async () => {
    const t0 = 1_700_000_000_000;
    recordFullscreenAdShown(t0);
    resetFullscreenAdGuard();
    expect(canShowFullscreenAd(t0 + 5_000)).toBe(true);
    await hydrateAdGuard(t0 + 5_000);
    expect(canShowFullscreenAd(t0 + 5_000)).toBe(false);
    expect(canShowFullscreenAd(t0 + FULLSCREEN_AD_COOLDOWN_MS)).toBe(true);
  });

  it("throttles rapid banner reloads per tab slot", () => {
    const t0 = 1_700_000_000_000;
    expect(canRequestBannerAd("home", t0)).toBe(true);
    recordBannerAdRequested("home", t0);
    expect(canRequestBannerAd("home", t0 + BANNER_RELOAD_COOLDOWN_MS - 1)).toBe(false);
    expect(canRequestBannerAd("files", t0 + 1_000)).toBe(true);
    expect(canRequestBannerAd("home", t0 + BANNER_RELOAD_COOLDOWN_MS)).toBe(true);
  });
});