// Native monetization is limited to explicit video opening, never navigation.
export function allowsPlaybackAd(fileType: string): boolean {
  return fileType === "video";
}