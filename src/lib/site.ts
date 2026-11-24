export const site = {
  name: "Tanyora", intendedDomain: "tanyora.com",
  // Verified custom domains — split is live.
  publicUrl: "https://tanyora.com",
  supportEmail: "tanyora@support.com", updated: "October 14, 2026",
  appId: "com.tanyora.app", appScheme: "tanyora",
  // Installed Android package (PWABuilder TWA); Play Store links must use this.
  androidPackage: "com.tanyora.twa",
  // Share links live on the main domain (opens app); the dashboard lives on the web subdomain.
  shareUrl: "https://tanyora.com",
  webUrl: "https://app.tanyora.com",
  // Owner supplied this package in Android App Links; replace with the final listing URL when supplied.
  playStoreUrl: "https://play.google.com/store/apps/details?id=com.tanyora.twa",
  ogImage: "https://tanyora.com/og-image.png",
} as const;

export type PageHeadOptions = {
  ogType?: "website" | "article";
  jsonLd?: Record<string, unknown>[];
};

export function breadcrumbJsonLd(items: ReadonlyArray<{ name: string; path: string }>): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${site.publicUrl}${item.path}`,
    })),
  };
}

export function pageHead(
  title: string,
  description: string,
  path?: string,
  privatePage = false,
  options?: PageHeadOptions,
) {
  const fullTitle = `${title} — ${site.name}`;
  const ogType = options?.ogType ?? "website";
  const jsonLd = options?.jsonLd ?? [];
  return {
    meta: [
      { title: fullTitle }, { name: "description", content: description },
      { property: "og:title", content: fullTitle }, { property: "og:description", content: description },
      { property: "og:type", content: ogType },
      { property: "og:locale", content: "en_US" },
      { name: "twitter:card", content: privatePage ? "summary" : "summary_large_image" },
      { name: "twitter:title", content: fullTitle },
      { name: "twitter:description", content: description },
      ...(privatePage
        ? [{ name: "robots", content: "noindex, nofollow" }]
        : [
            { name: "robots", content: "index, follow" },
            { property: "og:image", content: site.ogImage },
            { property: "og:image:width", content: "1200" },
            { property: "og:image:height", content: "630" },
            { name: "twitter:image", content: site.ogImage },
          ]),
      ...(path ? [{ property: "og:url", content: `${site.publicUrl}${path}` }] : []),
    ],
    links: path ? [{ rel: "canonical", href: `${site.publicUrl}${path}` }] : [],
    ...(jsonLd.length > 0
      ? {
          scripts: jsonLd.map((schema) => ({
            type: "application/ld+json",
            children: JSON.stringify(schema),
          })),
        }
      : {}),
  };
}
