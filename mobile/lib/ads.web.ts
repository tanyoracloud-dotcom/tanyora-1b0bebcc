// Quick view stand-in for the Google Mobile Ads SDK, which is native-only.
// Nothing here requests, loads or shows an ad: the phone build uses `ads.ts`.
type Listener = (...args: unknown[]) => void;

const inertAd = {
  addAdEventListener: (_event: unknown, _listener: Listener) => () => {},
  load: () => {},
  show: async () => {},
  loaded: false,
};

export const TestIds = { BANNER: "", INTERSTITIAL: "", REWARDED: "" } as const;
export const BannerAdSize = { BANNER: "BANNER", MEDIUM_RECTANGLE: "MEDIUM_RECTANGLE" } as const;
export const MaxAdContentRating = { G: "G", PG: "PG", T: "T", MA: "MA" } as const;
export const AdEventType = { LOADED: "loaded", CLOSED: "closed", ERROR: "error" } as const;
export const RewardedAdEventType = { LOADED: "rewarded_loaded", EARNED_REWARD: "rewarded_earned_reward" } as const;

export const InterstitialAd = { createForAdRequest: (_unitId: string) => inertAd };
export const RewardedAd = { createForAdRequest: (_unitId: string) => inertAd };

export function BannerAd(_props: Record<string, unknown>) {
  return null;
}

const sdk = {
  setAppMuted: (_muted: boolean) => {},
  setRequestConfiguration: async (_config: unknown) => {},
  initialize: async () => [],
};

export default function mobileAds() {
  return sdk;
}
