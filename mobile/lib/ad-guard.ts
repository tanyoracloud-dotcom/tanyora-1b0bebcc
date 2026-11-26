// Client-side frequency cap for full-screen ads to reduce rapid-fire invalid traffic.
export const FULLSCREEN_AD_COOLDOWN_MS = 30_000;
export const MAX_FULLSCREEN_ADS_PER_HOUR = 12;
const ONE_HOUR_MS = 60 * 60 * 1000;

let recentShownAt: number[] = [];

function prune(now: number) {
  recentShownAt = recentShownAt.filter(ts => now - ts < ONE_HOUR_MS);
}

export function canShowFullscreenAd(now = Date.now()): boolean {
  prune(now);
  const last = recentShownAt[recentShownAt.length - 1];
  if (last !== undefined && now - last < FULLSCREEN_AD_COOLDOWN_MS) return false;
  return recentShownAt.length < MAX_FULLSCREEN_ADS_PER_HOUR;
}

export function recordFullscreenAdShown(now = Date.now()): void {
  prune(now);
  recentShownAt.push(now);
}

export function resetFullscreenAdGuard(): void {
  recentShownAt = [];
}