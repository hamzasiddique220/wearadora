'use client';

import { useState, useMemo, useEffect, useDeferredValue } from 'react';
import dynamic from 'next/dynamic';
import { Search } from 'lucide-react';
import { useVisibleProductsData } from '@/lib/stores/data';
import { Product } from '@/types';
import { normalizeCategory } from '@/lib/constants';
import { expandColorListings, type ColorListing } from '@/lib/variants';
import { matchedColor, matchesSearch } from '@/lib/productFilters';
import { useProductFilters } from '@/hooks/useProductFilters';
import FilterBar from '@/components/shop/FilterBar';
import ProductCard from '@/components/shop/ProductCard';
import EmptyState from '@/components/ui/EmptyState';
import Loading from '@/components/ui/Loading';

const ProductModal = dynamic(() => import('@/components/shop/ProductModal'), {
  ssr: false,
});

interface ShopClientProps {
  /** Server-fetched products to render the grid in the initial HTML. */
  initialProducts?: Product[];
}

function ShopContent({ initialProducts }: ShopClientProps) {
  const { products: storeProducts, loading: storeLoading } =
    useVisibleProductsData();
  const hasInitial = Boolean(initialProducts && initialProducts.length > 0);
  const products =
    storeLoading && hasInitial ? initialProducts! : storeProducts;
  const loading = storeLoading && !hasInitial;

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredQuery = useDeferredValue(searchQuery);
  const [selected, setSelected] = useState<ColorListing | null>(null);

  useEffect(() => {
    // Client-side URL param read (avoids `useSearchParams` which suspends
    // the entire subtree during SSR).
    if (typeof window === 'undefined') return;
    const urlCategory = new URLSearchParams(window.location.search).get(
      'category'
    );
    if (urlCategory) setSelectedCategory(normalizeCategory(urlCategory));
  }, []);

  const categories = useMemo(
    () => [
      'all',
      ...Array.from(
        new Set(
          products
            .map((p) => normalizeCategory(p.category as string))
            .filter(Boolean)
        )
      ),
    ],
    [products]
  );

  const baseProducts = useMemo(() => {
    const matching = products.filter((p) => {
      const productCat = normalizeCategory(p.category as string);
      const matchCat =
        selectedCategory === 'all' || productCat === selectedCategory;
      return matchCat && matchesSearch(p, deferredQuery);
    });
    return expandColorListings(matching).map((l) => l.product);
  }, [products, selectedCategory, deferredQuery]);

  const filterState = useProductFilters(baseProducts);
  const { filtered: filteredProducts, filters } = filterState;

  return (
    <>
      <div className="max-w-[1400px] mx-auto px-6 md:px-12 py-12">
        <div className="text-center mb-10">
          <span className="text-[10px] tracking-[0.4em] uppercase text-bronze">
            ✦ Collection
          </span>
          <h1 className="font-serif text-4xl md:text-6xl font-light mt-2">
            The Boutique
          </h1>
        </div>

        <div className="mb-8 max-w-md mx-auto relative">
          <Search
            size={18}
            className="absolute left-5 top-1/2 -translate-y-1/2 text-bronze pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products..."
            className="search-field"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-5 top-1/2 -translate-y-1/2 text-mocha hover:text-charcoal"
              aria-label="Clear"
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex gap-2 mb-10 overflow-x-auto scrollbar-hide pb-2 justify-start md:justify-center">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`whitespace-nowrap px-5 py-2 text-[10px] tracking-[0.2em] uppercase border transition-all ${
                selectedCategory === cat
                  ? 'bg-charcoal text-cream border-charcoal'
                  : 'bg-transparent text-charcoal border-stone hover:border-charcoal'
              }`}
            >
              {cat === 'all' ? 'All Items' : cat}
            </button>
          ))}
        </div>

        {!loading && <FilterBar state={filterState} total={filteredProducts.length} />}

        {loading ? (
          <Loading message="Loading products..." />
        ) : filteredProducts.length === 0 ? (
          <EmptyState message="No products found. Try a different search or remove a filter." />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4">
            {filteredProducts.map((product, i) => {
              const previewColor = matchedColor(product, filters);
              return (
                <ProductCard
                  key={`${product.id}-${previewColor ?? ''}`}
                  product={product}
                  previewColor={previewColor}
                  onClick={() => setSelected({ product, color: previewColor })}
                  delay={Math.min(i, 12) * 0.03}
                />
              );
            })}
          </div>
        )}
      </div>

      <ProductModal
        product={selected?.product ?? null}
        initialColor={selected?.color}
        onClose={() => setSelected(null)}
      />
    </>
  );
}

export default function ShopClient(props: ShopClientProps) {
  return <ShopContent {...props} />;
}
