'use client';

import { useMemo } from 'react';
import CategoryPage from '@/components/shop/CategoryPage';
import { useSiteSettingsData, useVisibleProductsData } from '@/lib/stores/data';
import { STORE_CONFIG } from '@/lib/constants';
import { productTypeOf } from '@/lib/collections';
import { mergeSettings } from '@/lib/defaults/siteSettings';
import type { Product, SiteSettings } from '@/types';

interface WatchesClientProps {
  initialProducts?: Product[];
  /** Server-fetched settings doc, so SSR renders the real hero, not defaults. */
  initialSettings?: SiteSettings | null;
}

export default function WatchesClient({ initialProducts, initialSettings }: WatchesClientProps) {
  const { settings: storeSettings, loading: settingsLoading } = useSiteSettingsData();
  const { products: storeProducts, loading: productsLoading } = useVisibleProductsData();
  // Until the store hydrates, use the server's data so the first paint matches.
  const settings = useMemo(
    () => (settingsLoading && initialSettings ? mergeSettings(initialSettings) : storeSettings),
    [settingsLoading, initialSettings, storeSettings]
  );
  const products = productsLoading && initialProducts ? initialProducts : storeProducts;

  // Admin-chosen hero first, then each watch's slide images, then its cover
  // photo, so the hero is never empty once a watch has been added.
  const heroImages = useMemo(() => {
    const watches = products.filter((p) => productTypeOf(p) === 'watches');
    const slides = watches.flatMap((p) => (p.slideImages || []).filter(Boolean));
    return slides.length > 0
      ? slides
      : watches.map((p) => p.images?.[0] || p.image).filter(Boolean);
  }, [products]);

  return (
    <CategoryPage
      productType="watches"
      eyebrow="✦ The Watch Collection"
      title="Ladies Watches Online in Pakistan"
      heroImage={settings.watchesHero.image}
      heroImages={heroImages}
      heroKind={settings.watchesHero.kind}
      description={`Premium watches for women, chosen to finish every look and made to be gifted. Free delivery from Rs ${STORE_CONFIG.freeDeliveryMinTotal.toLocaleString('en-PK')} and cash on delivery nationwide.`}
      searchPlaceholder="Search watches…"
      itemNoun="watches"
      initialProducts={initialProducts}
    />
  );
}
