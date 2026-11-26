import AsyncStorage from "@react-native-async-storage/async-storage";

// Client-side frequency caps for full-screen and banner ads to reduce invalid-traffic bursts.
export const FULLSCREEN_AD_COOLDOWN_MS = 30_000;
export const MAX_FULLSCREEN_ADS_PER_HOUR = 12;
export const MAX_FULLSCREEN_ADS_PER_DAY = 40;
export const BANNER_RELOAD_COOLDOWN_MS = 20_000;

const ONE_HOUR_MS = 60 * 60 * 1000;
const ONE_DAY_MS = 24 * ONE_HOUR_MS;
const STORAGE_KEY = "@tanyora/ad_guard_v1";

let recentShownAt: number[] = [];
let bannerRequestedAt: Record<string, number> = {};

function prune(now: number) {
  recentShownAt = recentShownAt.filter(ts => Number.isFinite(ts) && ts <= now + 60_000 && now - ts < ONE_DAY_MS);
}

function persist(): void {
  void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(recentShownAt)).catch(() => {});
}

export async function hydrateAdGuard(now = Date.now()): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    const merged = [...recentShownAt, ...parsed.filter((n): n is number => typeof n === "number" && Number.isFinite(n))];
    recentShownAt = Array.from(new Set(merged)).sort((a, b) => a - b);
    prune(now);
  } catch {
    // Ignore corrupt local storage and keep in-memory state.
  }
}

export function canShowFullscreenAd(now = Date.now(), appActive = true): boolean {
  if (!appActive) return false;
  prune(now);
  const last = recentShownAt[recentShownAt.length - 1];
  if (last !== undefined && now - last < FULLSCREEN_AD_COOLDOWN_MS) return false;
  const lastHourCount = recentShownAt.filter(ts => now - ts < ONE_HOUR_MS).length;
  if (lastHourCount >= MAX_FULLSCREEN_ADS_PER_HOUR) return false;
  return recentShownAt.length < MAX_FULLSCREEN_ADS_PER_DAY;
}

export function recordFullscreenAdShown(now = Date.now()): void {
  prune(now);
  recentShownAt.push(now);
  persist();
}

export function canRequestBannerAd(slot: string, now = Date.now()): boolean {
  const last = bannerRequestedAt[slot];
  return last === undefined || now - last >= BANNER_RELOAD_COOLDOWN_MS;
}

export function recordBannerAdRequested(slot: string, now = Date.now()): void {
  bannerRequestedAt[slot] = now;
}

export function resetFullscreenAdGuard(): void {
  recentShownAt = [];
  bannerRequestedAt = {};
}