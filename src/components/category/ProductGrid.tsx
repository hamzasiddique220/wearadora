'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import ProductCard from '@/components/shop/ProductCard';
import EmptyState from '@/components/ui/EmptyState';
import type { ColorListing } from '@/lib/variants';

const ProductModal = dynamic(() => import('@/components/shop/ProductModal'), {
  ssr: false,
});

export interface CategoryFilterLink {
  label: string;
  href: string;
  /** The page currently being viewed. */
  active?: boolean;
}

interface ProductGridProps {
  /** Already-paginated slice of product cards to render on this page. */
  listings: ColorListing[];
  currentPage: number;
  totalPages: number;
  /** Category URL, e.g. '/jewelry/necklace' — pagination links append `?page=`. */
  basePath: string;
  emptyMessage: string;
  /** Sibling category pages (plus "All Items"), so shoppers can switch
   *  category here instead of going back to the collection page. */
  filters?: CategoryFilterLink[];
  searchPlaceholder?: string;
}

export default function ProductGrid({
  listings,
  currentPage,
  totalPages,
  basePath,
  emptyMessage,
  filters,
  searchPlaceholder = 'Search this category…',
}: ProductGridProps) {
  const [selected, setSelected] = useState<ColorListing | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredQuery = useDeferredValue(searchQuery);

  // Searches the cards on this page, same as the collection page's search box.
  const visible = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    if (!q) return listings;
    return listings.filter(({ product, color }) =>
      [product.name, color, product.category, product.sku]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q))
    );
  }, [listings, deferredQuery]);

  const pageHref = (page: number) => (page <= 1 ? basePath : `${basePath}?page=${page}`);
  const searching = deferredQuery.trim().length > 0;

  return (
    <div className="max-w-[1400px] mx-auto px-3 sm:px-6 md:px-12 pt-5 md:pt-6 pb-8 md:pb-12">
      {/* Same toolbar as the collection page: category chips + search. */}
      <div className="flex flex-col-reverse gap-3 md:flex-row md:items-center md:justify-between md:gap-6 mb-5 md:mb-6">
        <nav
          aria-label="Categories"
          className="flex gap-2 overflow-x-auto scrollbar-hide -mx-3 px-3 sm:-mx-1.5 sm:px-1.5 py-1.5 -my-1.5"
        >
          {filters?.map((f) => (
            <Link
              key={f.href}
              href={f.href}
              aria-current={f.active ? 'page' : undefined}
              className={`whitespace-nowrap px-4 py-2 text-[10px] tracking-[0.18em] md:tracking-[0.2em] uppercase border transition-all ${
                f.active
                  ? 'bg-charcoal text-cream border-charcoal'
                  : 'bg-transparent text-charcoal border-stone hover:border-charcoal'
              }`}
            >
              {f.label}
            </Link>
          ))}
        </nav>

        <div className="relative w-full md:w-72 lg:w-80 shrink-0">
          <Search
            size={16}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-bronze-ink pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder.replace(/…$/, '')}
            className="w-full h-10 pl-10 pr-9 bg-white border border-stone rounded-full text-[13px] text-charcoal placeholder:text-mocha/70 focus:border-bronze transition"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-mocha hover:text-charcoal text-sm"
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          message={
            searching ? 'No products match your search. Try a different word.' : emptyMessage
          }
        />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-3 md:gap-4">
          {visible.map((listing, i) => (
            <ProductCard
              key={`${listing.product.id}-${listing.color ?? ''}`}
              product={listing.product}
              color={listing.color}
              onClick={() => setSelected(listing)}
              delay={i * 0.03}
              // The banner image is the page's only `priority` image (LCP).
              priority={false}
            />
          ))}
        </div>
      )}

      {totalPages > 1 && !searching && (
        <nav
          aria-label="Pagination"
          className="mt-10 md:mt-14 flex items-center justify-center gap-2"
        >
          <Link
            href={pageHref(Math.max(1, currentPage - 1))}
            aria-disabled={currentPage === 1}
            className={`w-10 h-10 flex items-center justify-center border transition-colors ${
              currentPage === 1
                ? 'border-stone text-mocha/40 pointer-events-none'
                : 'border-stone hover:border-charcoal'
            }`}
            aria-label="Previous page"
          >
            <ChevronLeft size={16} />
          </Link>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={pageHref(p)}
              aria-current={p === currentPage ? 'page' : undefined}
              className={`w-10 h-10 flex items-center justify-center text-sm border transition-colors ${
                p === currentPage
                  ? 'bg-charcoal text-cream border-charcoal'
                  : 'border-stone hover:border-charcoal'
              }`}
            >
              {p}
            </Link>
          ))}
          <Link
            href={pageHref(Math.min(totalPages, currentPage + 1))}
            aria-disabled={currentPage === totalPages}
            className={`w-10 h-10 flex items-center justify-center border transition-colors ${
              currentPage === totalPages
                ? 'border-stone text-mocha/40 pointer-events-none'
                : 'border-stone hover:border-charcoal'
            }`}
            aria-label="Next page"
          >
            <ChevronRight size={16} />
          </Link>
        </nav>
      )}

      <ProductModal
        product={selected?.product ?? null}
        initialColor={selected?.color}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
