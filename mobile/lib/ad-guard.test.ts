import { beforeEach, describe, expect, it } from "vitest";
import {
  canShowFullscreenAd,
  FULLSCREEN_AD_COOLDOWN_MS,
  MAX_FULLSCREEN_ADS_PER_HOUR,
  recordFullscreenAdShown,
  resetFullscreenAdGuard,
} from "./ad-guard";

describe("Full-screen ad frequency guard", () => {
  beforeEach(() => resetFullscreenAdGuard());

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
});