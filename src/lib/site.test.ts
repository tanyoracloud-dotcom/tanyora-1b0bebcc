import { describe, expect, it } from 'vitest';
import { breadcrumbJsonLd, pageHead, site } from './site';
import { getGuideBySlug, GUIDES } from './guides';
describe('Tanyora public destinations', () => {
  it('targets the owner supplied Android package, not the reference app', () => {
    const url = new URL(site.playStoreUrl);
    expect(url.origin).toBe('https://play.google.com');
    expect(url.searchParams.get('id')).toBe('com.tanyora.twa');
  });

  it('emits canonical, indexable robots, OG image and JSON-LD for public pages', () => {
    const crumbs = breadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'Cloud Storage', path: '/cloud-storage' },
    ]);
    const head = pageHead('Cloud Storage', 'Store files online.', '/cloud-storage', false, {
      jsonLd: [crumbs],
    });
    expect(head.links).toEqual([{ rel: 'canonical', href: 'https://tanyora.com/cloud-storage' }]);
    expect(head.meta).toContainEqual({ name: 'robots', content: 'index, follow' });
    expect(head.meta).toContainEqual({ property: 'og:image', content: 'https://tanyora.com/og-image.png' });
    expect(head.meta).toContainEqual({ name: 'twitter:card', content: 'summary_large_image' });
    expect(head.scripts?.[0]?.type).toBe('application/ld+json');
    expect(head.scripts?.[0]?.children).toContain('BreadcrumbList');
  });

  it('marks private pages noindex and omits canonical and OG image', () => {
    const head = pageHead('Dashboard', 'Your files.', undefined, true);
    expect(head.links).toEqual([]);
    expect(head.meta).toContainEqual({ name: 'robots', content: 'noindex, nofollow' });
    expect(head.meta.some((m) => 'property' in m && m.property === 'og:image')).toBe(false);
  });

  it('resolves every guide by its unique slug', () => {
    const slugs = new Set(GUIDES.map((g) => g.slug));
    expect(slugs.size).toBe(GUIDES.length);
    for (const guide of GUIDES) {
      expect(getGuideBySlug(guide.slug)?.title).toBe(guide.title);
    }
  });
});
