import { useCallback, useEffect, useState } from "react";
import { AppState, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import mobileAds, { BannerAd, BannerAdSize, TestIds } from "react-native-google-mobile-ads";
import { ADS } from "../lib/config";

/** Single labelled 320x50 banner placed at screen footers, mounted only while focused and active. */
export function InlineBanner() {
  const [muted, setMuted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [focused, setFocused] = useState(false);
  const [foreground, setForeground] = useState(AppState.currentState === "active");

  useFocusEffect(useCallback(() => {
    setFocused(true);
    return () => setFocused(false);
  }, []));

  useEffect(() => {
    mobileAds().setAppMuted(true);
    setMuted(true);
    const subscription = AppState.addEventListener("change", state => setForeground(state === "active"));
    return () => subscription.remove();
  }, []);

  if (!muted || !focused || !foreground || failed) return null;
  return <View style={s.wrap} accessibilityLabel="Advertisement">
    <Text style={s.label}>Advertisement</Text>
    <View style={s.slot}>
      <BannerAd unitId={__DEV__ ? TestIds.BANNER : ADS.banner} size={BannerAdSize.BANNER} onAdFailedToLoad={() => setFailed(true)} />
    </View>
  </View>;
}

const s = StyleSheet.create({
  wrap: { alignItems: "center", alignSelf: "stretch", marginTop: 24, marginBottom: 16, gap: 6 },
  slot: { minWidth: 320, minHeight: 50, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 10, color: "#8A94A6" },
});
