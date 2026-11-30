'use client';

import { useMemo } from 'react';
import CategoryPage from '@/components/shop/CategoryPage';
import { useSiteSettingsData } from '@/lib/stores/data';
import { STORE_CONFIG } from '@/lib/constants';
import { slippersCategoryHref } from '@/lib/footwearCategories';
import { mergeSettings } from '@/lib/defaults/siteSettings';
import type { Product, SiteSettings } from '@/types';

interface SlippersClientProps {
  initialProducts?: Product[];
  /** Server-fetched settings doc — so SSR renders the real hero, not defaults. */
  initialSettings?: SiteSettings | null;
}

export default function SlippersClient({
  initialProducts,
  initialSettings,
}: SlippersClientProps) {
  const { settings: storeSettings, loading: settingsLoading } = useSiteSettingsData();
  // The store hydrates in an effect (after the first render). Until then use
  // the server's settings, so the first paint is the same hero the client
  // ends up showing — no default-image flash.
  const settings = useMemo(
    () => (settingsLoading && initialSettings ? mergeSettings(initialSettings) : storeSettings),
    [settingsLoading, initialSettings, storeSettings]
  );

  return (
    <CategoryPage
      productType="slippers"
      // "40+ years" appears ONCE on this screen (in the paragraph) — the
      // announcement bar no longer repeats it and the old chips are gone.
      eyebrow="✦ The Footwear Collection"
      title="Ladies Shoes Online in Pakistan"
      // One large feature photo, chosen in admin Settings > Shoes Page Hero.
      heroImage={settings.slippersHero.image}
      heroKind={settings.slippersHero.kind}
      heroSize="large"
      description={`Heels, slides, sandals and flats, handcrafted in Karachi with 40+ years of shoemaking experience. Free delivery from Rs ${STORE_CONFIG.freeDeliveryMinTotal.toLocaleString('en-PK')} and cash on delivery nationwide.`}
      cta={{ label: 'Shop Heels', href: slippersCategoryHref('Heels') }}
      searchPlaceholder="Search heels, sandals, slides…"
      itemNoun="shoes"
      initialProducts={initialProducts}
    />
  );
}
