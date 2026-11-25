'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Product, ProductType } from '@/types';
import { getProductType } from '@/lib/constants';
import { expandColorListings, type ColorListing } from '@/lib/variants';
import ProductCard from '@/components/shop/ProductCard';
import EmptyState from '@/components/ui/EmptyState';
import Loading from '@/components/ui/Loading';
import Reveal from '@/components/ui/Reveal';

const ProductModal = dynamic(() => import('@/components/shop/ProductModal'), {
  ssr: false,
});

interface FeaturedProductsProps {
  products: Product[];
  loading: boolean;
  productType?: ProductType;
  eyebrow?: string;
  title?: string;
  description?: string;
  viewAllHref?: string;
  /** Keyword-rich anchor text for the "view all" link (SEO). */
  viewAllLabel?: string;
  limit?: number;
  theme?: 'light' | 'dark';
  /** id on the section heading so it can be deep-linked (#footwear). */
  headingId?: string;
}

export default function FeaturedProducts({
  products,
  loading,
  productType,
  eyebrow = '✦ Bestsellers',
  title = 'Curated Favorites',
  description = 'Pieces loved most by our community, each one handpicked for its exceptional craftsmanship.',
  viewAllHref = '/shop',
  viewAllLabel = 'View All',
  limit = 8,
  theme = 'light',
  headingId,
}: FeaturedProductsProps) {
  const [selected, setSelected] = useState<ColorListing | null>(null);

  const filtered = useMemo(() => {
    const list = productType
      ? products.filter(
          (p) =>
            (p.productType || getProductType(p.category as string)) === productType
        )
      : products;
    return expandColorListings(list).slice(0, limit);
  }, [products, productType, limit]);

  const isDark = theme === 'dark';

  return (
    <>
      <section
        className={`py-14 md:py-20 px-4 sm:px-6 md:px-12 ${
          isDark ? 'bg-charcoal text-cream' : ''
        }`}
      >
        <div className="max-w-[1400px] mx-auto">
          <Reveal>
            <div className="flex items-end justify-between mb-8 md:mb-12 flex-wrap gap-3 md:gap-4">
              <div>
                <span className="text-[10px] tracking-[0.35em] md:tracking-[0.4em] uppercase text-bronze">
                  {eyebrow}
                </span>
                <h2
                  id={headingId}
                  className="scroll-mt-28 font-serif text-3xl sm:text-4xl md:text-5xl font-light mt-2 leading-tight"
                >
                  {title}
                </h2>
                <p
                  className={`text-[13px] sm:text-sm mt-3 max-w-xl ${
                    isDark ? 'text-stone' : 'text-mocha'
                  }`}
                >
                  {description}
                </p>
              </div>
              <Link
                href={viewAllHref}
                className={`text-[11px] md:text-xs tracking-[0.18em] md:tracking-[0.2em] uppercase flex items-center gap-2 border-b pb-1 hover:gap-3 transition-all ${
                  isDark
                    ? 'border-stone/40 hover:border-bronze text-cream'
                    : 'border-charcoal hover:text-bronze hover:border-bronze'
                }`}
              >
                {viewAllLabel} <ArrowRight size={14} />
              </Link>
            </div>
          </Reveal>

          {loading ? (
            <Loading message="Loading collection..." />
          ) : filtered.length === 0 ? (
            <EmptyState message="No products yet. Admin needs to add products first." />
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-3 md:gap-4">
              {filtered.map((listing, i) => (
                <ProductCard
                  key={`${listing.product.id}-${listing.color ?? ''}`}
                  product={listing.product}
                  color={listing.color}
                  onClick={() => setSelected(listing)}
                  delay={i * 0.05}
                  theme={theme}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <ProductModal
        product={selected?.product ?? null}
        initialColor={selected?.color}
        onClose={() => setSelected(null)}
      />
    </>
  );
}
