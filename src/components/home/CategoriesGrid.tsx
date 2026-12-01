'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Reveal from '@/components/ui/Reveal';
import { useSiteSettingsData, useVisibleProductsData } from '@/lib/stores/data';
import { productTypeOf, WATCHES_BASE } from '@/lib/collections';
import { SHOES_BEST_SELLERS_PATH } from '@/lib/footwearCategories';
import type { Product } from '@/types';

interface CategoryTile {
  name: string;
  href: string;
  kind: 'shoe' | 'jewel' | 'watch';
}

const CATEGORY_TILES: CategoryTile[] = [
  { name: 'Best Sellers', href: SHOES_BEST_SELLERS_PATH, kind: 'shoe' },
  { name: 'Slides', href: '/shoes/slides', kind: 'shoe' },
  { name: 'Heels', href: '/shoes/heels', kind: 'shoe' },
  { name: 'Sandal', href: '/shoes/sandals', kind: 'shoe' },
  { name: 'Necklace', href: '/jewelry/necklace', kind: 'jewel' },
  { name: 'Ring', href: '/jewelry/rings', kind: 'jewel' },
  { name: 'Earring', href: '/jewelry/earrings', kind: 'jewel' },
  { name: 'Bangles', href: '/jewelry/bangles', kind: 'jewel' },
  { name: 'Watches', href: WATCHES_BASE, kind: 'watch' },
];

interface CategoriesGridProps {
  /** Server-fetched products from the home page, so tiles that depend on the
   *  catalogue (Best Sellers, Watches) are in the first HTML, not added later. */
  products?: Product[];
}

export default function CategoriesGrid({ products: initialProducts }: CategoriesGridProps) {
  const { settings } = useSiteSettingsData();
  const { products: storeProducts, loading } = useVisibleProductsData();
  const products = loading && initialProducts ? initialProducts : storeProducts;
  const firstWatch = products.find((p) => productTypeOf(p) === 'watches');
  const firstBestSeller = products.find(
    (p) => p.isBestSeller && productTypeOf(p) === 'slippers'
  );
  const tiles = CATEGORY_TILES.filter(
    (t) =>
      (settings.jewelryEnabled || t.kind !== 'jewel') &&
      // No best sellers marked yet → no empty "Best Sellers" tile.
      (t.name !== 'Best Sellers' || !!firstBestSeller)
  );
  // Until a tile photo is uploaded in Settings, use a matching product's photo.
  const fallbackImage: Record<string, string | undefined> = {
    Watches: firstWatch?.images?.[0] || firstWatch?.image,
    'Best Sellers': firstBestSeller?.images?.[0] || firstBestSeller?.image,
  };

  return (
    <section className="py-14 md:py-20 px-4 sm:px-6 md:px-12 max-w-[1400px] mx-auto">
      <Reveal>
        <div className="flex items-end justify-between mb-8 md:mb-12 flex-wrap gap-3 md:gap-4">
          <div>
            <span className="text-[10px] tracking-[0.35em] md:tracking-[0.4em] uppercase text-bronze">
              ✦ Explore
            </span>
            <h2 id="categories" className="scroll-mt-28 font-serif text-3xl sm:text-4xl md:text-5xl font-light mt-2">
              Shop by Category
            </h2>
          </div>
          <Link
            href="/shop"
            className="text-[11px] md:text-xs tracking-[0.18em] md:tracking-[0.2em] uppercase hover:text-bronze flex items-center gap-2"
          >
            View All <ArrowRight size={14} />
          </Link>
        </div>
      </Reveal>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 xl:grid-cols-9 gap-3 md:gap-4 perspective-1000">
        {tiles.map((cat, i) => {
          const image = settings.categoryImages[cat.name] || fallbackImage[cat.name] || '';
          const isProductImage =
            image.startsWith('/images/') || image.includes('cloudinary');
          const displayName = cat.name === 'Sandal' ? 'Sandals' : cat.name;
          const isBest = cat.name === 'Best Sellers';
          return (
            <Reveal key={cat.name} delay={i * 70}>
              <Link
                href={cat.href}
                className={`tilt-card group relative block aspect-[3/4] overflow-hidden rounded-sm transition-all duration-500 ${
                  isBest ? 'ring-2 ring-[#d9b866] ring-offset-2 ring-offset-cream ' : ''
                }${
                  isProductImage
                    ? 'product-surface-light shadow-sm hover:shadow-2xl hover:shadow-bronze/30'
                    : 'bg-gradient-to-br from-sand/70 via-cream to-sand/40 shadow-sm hover:shadow-2xl hover:shadow-bronze/25'
                }`}
              >
                {image && (
                  <Image
                    src={image}
                    alt={displayName}
                    fill
                    sizes="(min-width: 1280px) 11vw, (min-width: 768px) 20vw, (min-width: 640px) 33vw, 50vw"
                    className={
                      isProductImage
                        ? 'cat-product-img z-10 object-contain drop-shadow-[0_18px_24px_rgba(26,22,20,0.25)]'
                        : 'object-cover transition-transform duration-700 group-hover:scale-110'
                    }
                  />
                )}
                <div
                  className={`absolute inset-0 ${
                    isProductImage
                      ? 'bg-gradient-to-t from-charcoal/70 via-transparent to-transparent'
                      : 'bg-gradient-to-t from-charcoal/80 via-charcoal/20 to-transparent'
                  }`}
                />
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none shine-overlay" />
                <div className="absolute bottom-0 left-0 right-0 p-4 text-white z-20 translate-z-10">
                  {isBest && (
                    <div className="vip-badge inline-flex items-center rounded-full px-2 py-0.5 mb-1.5 text-[9px] font-medium tracking-wide">
                      Customer favourites
                    </div>
                  )}
                  <div className="font-serif text-lg">{displayName}</div>
                  <div className="text-[9px] tracking-[0.3em] uppercase opacity-80">
                    Shop Now →
                  </div>
                </div>
              </Link>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
