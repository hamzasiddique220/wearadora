'use client';

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import type { Product } from '@/types';
import {
  applyFilters,
  buildChoices,
  countActive,
  EMPTY_FILTERS,
  filtersFromParams,
  filtersToParams,
  type ProductFilters,
} from '@/lib/productFilters';

/** Filter state for one listing, kept in the page URL. `products` is the whole
 *  listing before filtering. */
export function useProductFilters(products: Product[], admin = false) {
  const [filters, setFilters] = useState<ProductFilters>(EMPTY_FILTERS);

  // Read after mount rather than with `useSearchParams`, which would push the
  // whole grid behind a Suspense boundary and out of the first HTML.
  useEffect(() => {
    setFilters(filtersFromParams(new URLSearchParams(window.location.search)));
  }, []);

  const update = useCallback(
    (patch: Partial<ProductFilters>) => {
      const next = { ...filters, ...patch };
      setFilters(next);
      const query = filtersToParams(next, new URLSearchParams(window.location.search)).toString();
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`
      );
    },
    [filters]
  );

  const clear = useCallback(
    () => update({ ...EMPTY_FILTERS, minPrice: undefined, maxPrice: undefined, sort: filters.sort }),
    [update, filters.sort]
  );

  // Typing a price stays smooth while the grid catches up.
  const deferred = useDeferredValue(filters);
  const opts = useMemo(() => ({ includeSoldOut: admin }), [admin]);
  const filtered = useMemo(() => applyFilters(products, deferred, opts), [products, deferred, opts]);
  const choices = useMemo(() => buildChoices(products, deferred, opts), [products, deferred, opts]);
  const activeCount = countActive(filters);

  return {
    filters,
    update,
    clear,
    filtered,
    choices,
    activeCount,
    /** Anything on that changes which products show, or their order. */
    isActive: activeCount > 0 || filters.sort !== 'featured',
  };
}

export type ProductFiltersState = ReturnType<typeof useProductFilters>;
