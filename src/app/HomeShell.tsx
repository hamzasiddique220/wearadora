'use client';

import { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useVisibleProductsData } from '@/lib/stores/data';
import Hero from '@/components/home/Hero';
import HomeIntro from '@/components/home/HomeIntro';
import { getFootwearSizeRange } from '@/lib/sizeRange';
import { productTypeOf, WATCHES_BASE } from '@/lib/collections';
import type { Product } from '@/types';

// Below-fold sections are dynamic-imported so the initial JS payload only
// ships Hero on first load. They still render server-side (no `ssr: false`)
// so SEO content is preserved; only their client JS is split.
const StatsBar = dynamic(() => import('@/components/home/StatsBar'));
const CategoriesGrid = dynamic(() => import('@/components/home/CategoriesGrid'));
const FeaturedProducts = dynamic(() => import('@/components/home/FeaturedProducts'));
const StorySection = dynamic(() => import('@/components/home/StorySection'));
const Testimonials = dynamic(() => import('@/components/home/Testimonials'));
const HomeFaq = dynamic(() => import('@/components/home/HomeFaq'));

interface HomeShellProps {
  /**
   * Server-fetched products used to render the FeaturedProducts grid in the
   * initial HTML — kills the "Loading collection..." flash (better LCP + CLS).
   * Once the client-side store finishes loading, we switch to the store copy.
   */
  initialProducts?: Product[];
  /** Server-fetched flag — used until the client store hydrates. */
  initialJewelryEnabled?: boolean;
}

export default function HomeShell({
  initialProducts,
  initialJewelryEnabled = false,
}: HomeShellProps) {
  const {
    products: storeProducts,
    loading: storeLoading,
    jewelryEnabled: storeJewelryEnabled,
  } = useVisibleProductsData();
  const hasInitial = Boolean(initialProducts && initialProducts.length > 0);
  const products =
    storeLoading && hasInitial ? initialProducts! : storeProducts;
  const loading = storeLoading && !hasInitial;
  const jewelryEnabled = storeLoading
    ? initialJewelryEnabled
    : storeJewelryEnabled;
  const bestSellers = products.filter((p) => p.isBestSeller);
  const hasWatches = products.some((p) => productTypeOf(p) === 'watches');

  const sizeRange = useMemo(() => getFootwearSizeRange(products), [products]);

  return (
    <>
      <HomeIntro jewelryEnabled={jewelryEnabled} />
      <Hero />
      <StatsBar />
      <CategoriesGrid />

      {bestSellers.length > 0 && (
        <FeaturedProducts
          products={bestSellers}
          loading={loading}
          productType="slippers"
          eyebrow="✦ Customer Favorites"
          title="Best Selling Slippers"
          description="Our most loved footwear, chosen again and again by Wear Adora customers."
          viewAllHref="/shoes"
          viewAllLabel="Shop All Slippers"
          limit={20}
        />
      )}

      <FeaturedProducts
        products={products}
        loading={loading}
        productType="slippers"
        eyebrow="✦ Signature Footwear"
        title="Slides & Heels"
        description="Handcrafted footwear with embellished detailing — where contemporary design meets lasting comfort."
        viewAllHref="/shoes"
        viewAllLabel="Shop Ladies Shoes"
        limit={20}
        headingId="footwear"
      />

      {hasWatches && (
        <FeaturedProducts
          products={products}
          loading={loading}
          productType="watches"
          eyebrow="✦ The Watch Collection"
          title="Premium Ladies Watches"
          description="Elegant watches for women, chosen to finish every look and made to be gifted."
          viewAllHref={WATCHES_BASE}
          viewAllLabel="Shop Ladies Watches"
          limit={20}
          headingId="watches"
        />
      )}

      {jewelryEnabled && (
        <FeaturedProducts
          products={products}
          loading={loading}
          productType="jewelry"
          eyebrow="✦ Jewellery Collection"
          title="Handcrafted American Diamond Jewellery"
          description="Handcrafted American diamond jewellery in polished gold-, silver- and rose-tone finishes."
          viewAllHref="/jewelry"
          viewAllLabel="Shop Jewellery"
          limit={20}
          theme="dark"
          headingId="jewelry"
        />
      )}

      <StorySection />
      <Testimonials />
      <HomeFaq jewelryEnabled={jewelryEnabled} sizeRange={sizeRange} />
    </>
  );
}
