import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import * as ScreenOrientation from "expo-screen-orientation";
import { Ionicons } from "@expo/vector-icons";

// Cap system font scaling so large display/font settings do not blow up buttons and layouts.
type Scalable = { defaultProps?: { maxFontSizeMultiplier?: number } };
for (const C of [Text, TextInput] as unknown as Scalable[]) C.defaultProps = { ...(C.defaultProps ?? {}), maxFontSizeMultiplier: 1.15 };
ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
import { Stack, router, usePathname, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as Linking from "expo-linking";
import type { Session } from "@supabase/supabase-js";
import mobileAds, { MaxAdContentRating } from "react-native-google-mobile-ads";
import { supabase } from "../lib/supabase";
import { ADS_DISABLED, TEST_DEVICE_IDS } from "../lib/config";
import { hydrateAdGuard } from "../lib/ad-guard";
import { theme } from "../lib/theme";
import { sharedDestination } from "../lib/account-rules";
import { setupNotifications } from "../lib/notifications";
import { shareDestinationFromUrl } from "../lib/share-navigation";

const SessionContext = createContext<Session | null>(null);
// eslint-disable-next-line react-refresh/only-export-components
export const useSession = () => useContext(SessionContext);

export default function RootLayout() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const [blockCheck, setBlockCheck] = useState<{ userId: string | null; checked: boolean; blocked: boolean; reason: string | null }>({ userId: null, checked: false, blocked: false, reason: null });
  const [signingOut, setSigningOut] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSplashDone(true), 1800); return () => clearTimeout(t); }, []);
  const segments = useSegments();
  const pathname = usePathname();
  const [pendingFile, setPendingFile] = useState<`/s/${string}` | null>(null);
  const sessionRef = useRef<Session | null>(null);
  useEffect(() => { sessionRef.current = session; }, [session]);

  const refreshBlockStatus = useCallback(async (uid: string) => {
    const { data, error } = await supabase.from("profiles").select("blocked, block_reason").eq("id", uid).maybeSingle();
    if (error) { setBlockCheck(prev => prev.userId === uid ? { ...prev, checked: true } : { userId: uid, checked: true, blocked: false, reason: null }); return; }
    setBlockCheck({ userId: uid, checked: true, blocked: !!data?.blocked, reason: data?.block_reason ?? null });
  }, []);

  useEffect(() => {
    void hydrateAdGuard();
    if (!ADS_DISABLED) {
      mobileAds()
        .setRequestConfiguration({ testDeviceIdentifiers: TEST_DEVICE_IDS, maxAdContentRating: MaxAdContentRating.T })
        .then(() => mobileAds().initialize())
        .catch(() => {});
    }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const uid = session?.user.id ?? null;
    if (!uid) { setBlockCheck({ userId: null, checked: true, blocked: false, reason: null }); return; }
    setBlockCheck(prev => prev.userId === uid ? prev : { userId: uid, checked: false, blocked: false, reason: null });
    void refreshBlockStatus(uid);
    const appSub = AppState.addEventListener("change", state => { if (state === "active") void refreshBlockStatus(uid); });
    return () => appSub.remove();
  }, [session?.user.id, refreshBlockStatus]);

  // Ask for notification permission once the user is signed in.
  useEffect(() => { if (session) void setupNotifications().catch(() => {}); }, [session?.user.id]);

  // Shared links (https://tanyora.com/s/<slug> or tanyora://s/<slug>) must open
  // the shared file itself — never just the app home. Handles both a cold start
  // from a link and a link tapped while the app is already open.
  useEffect(() => {
    const openShared = (url: string | null) => {
      if (!url) return;
      const destination = shareDestinationFromUrl(url);
      if (!destination) return;
      if (sessionRef.current) router.push({ pathname: "/s/[slug]", params: { slug: destination.slice(3) } });
      else setPendingFile(destination);
    };
    Linking.getInitialURL().then(openShared).catch(() => {});
    const sub = Linking.addEventListener("url", ({ url }) => openShared(url));
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Signed-out users start at login; shared links (/s/...) stay reachable after login.
  useEffect(() => {
    if (!ready) return;
    const atLogin = segments[0] === "(auth)";
    if (!session && !atLogin) {
      const destination = sharedDestination(pathname);
      if (destination) setPendingFile(destination);
      router.replace("/login");
    } else if (session && atLogin) {
      const destination = pendingFile;
      setPendingFile(null);
      if (destination) router.replace({ pathname: "/s/[slug]", params: { slug: destination.slice(3) } });
      else router.replace("/(tabs)");
    }
  }, [ready, session, segments, pathname, pendingFile]);

  if (!ready || !splashDone) {
    return (
      <View style={styles.splash}>
        <StatusBar style="dark" />
        <Image source={require("../assets/splash-screen.png")} style={styles.splashArt} resizeMode="cover" />
      </View>
    );
  }

  if (session && (!blockCheck.checked || blockCheck.userId !== session.user.id)) {
    return (
      <View style={styles.center}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (session && blockCheck.blocked) {
    const reason = blockCheck.reason?.trim() || "Violation of Tanyora Terms of Service.";
    return (
      <View style={styles.blockedWrap}>
        <StatusBar style="dark" />
        <View style={styles.blockedCard}>
          <View style={styles.blockedIcon}>
            <Ionicons name="ban-outline" size={32} color="#DC2626" />
          </View>
          <Text style={styles.blockedTitle}>Account Blocked</Text>
          <Text style={styles.blockedSub}>
            Your account{session.user.email ? ` (${session.user.email})` : ""} has been suspended by an administrator and cannot access Tanyora.
          </Text>
          <View style={styles.reasonBox}>
            <Text style={styles.reasonLabel}>REASON</Text>
            <Text style={styles.reasonText}>{reason}</Text>
          </View>
          <Pressable
            style={[styles.logoutBtn, signingOut && { opacity: 0.7 }]}
            disabled={signingOut}
            onPress={async () => { setSigningOut(true); await supabase.auth.signOut().catch(() => {}); setSigningOut(false); }}
          >
            <Text style={styles.logoutText}>{signingOut ? "Logging out..." : "Log out"}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <SessionContext.Provider value={session}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg }, animation: "slide_from_right", animationDuration: 250 }} />
    </SessionContext.Provider>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, backgroundColor: "#FFFFFF" },
  splashArt: { width: "100%", height: "100%" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: theme.bg },
  blockedWrap: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: theme.bg, padding: 20 },
  blockedCard: { width: "100%", maxWidth: 400, borderRadius: 20, backgroundColor: "#FFFFFF", padding: 24, alignItems: "center", borderWidth: 1, borderColor: "#E5E7EB" },
  blockedIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: "#FEE2E2", alignItems: "center", justifyContent: "center", marginBottom: 14 },
  blockedTitle: { fontSize: 22, fontWeight: "800", color: "#111827" },
  blockedSub: { marginTop: 8, fontSize: 14, color: "#6B7280", textAlign: "center", lineHeight: 20 },
  reasonBox: { marginTop: 18, width: "100%", borderRadius: 12, borderWidth: 1, borderColor: "#FECACA", backgroundColor: "#FEF2F2", padding: 14 },
  reasonLabel: { fontSize: 11, fontWeight: "700", color: "#DC2626", letterSpacing: 0.8 },
  reasonText: { marginTop: 6, fontSize: 14, fontWeight: "500", color: "#111827", lineHeight: 20 },
  logoutBtn: { marginTop: 20, width: "100%", height: 46, borderRadius: 999, backgroundColor: "#DC2626", alignItems: "center", justifyContent: "center" },
  logoutText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
});
