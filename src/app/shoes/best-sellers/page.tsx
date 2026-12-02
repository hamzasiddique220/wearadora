import type { Metadata } from 'next';
import { fetchAllProducts, fetchSiteSettings } from '@/lib/server/firestoreRest';
import { STORE_CONFIG } from '@/lib/constants';
import { SHOES_BEST_SELLERS_PATH, shoeFilterLinks } from '@/lib/footwearCategories';
import { productTypeOf } from '@/lib/collections';
import { DEFAULT_SLIPPERS_HERO } from '@/lib/defaults/siteSettings';
import { expandColorListings } from '@/lib/variants';
import type { CategoryDef } from '@/lib/categories';
import DataInitializer from '@/components/DataInitializer';
import Breadcrumbs from '@/components/layout/Breadcrumbs';
import CategoryBanner from '@/components/category/CategoryBanner';
import ProductGrid from '@/components/category/ProductGrid';

interface PageProps {
  searchParams: { page?: string };
}

const PAGE_SIZE = 24;

export const revalidate = 60;

// Only the fields the banner reads; this page has no long SEO copy or FAQ.
const BEST_SELLERS: Pick<CategoryDef, 'h1' | 'intro'> = {
  h1: 'Best Selling Shoes',
  intro: 'The heels, slides and sandals our customers order again and again, all in one place.',
};

export const metadata: Metadata = {
  title: {
    absolute: `Best Selling Ladies Shoes in Pakistan | ${STORE_CONFIG.name}`,
  },
  description:
    'Shop Wear Adora’s best selling ladies shoes: the heels, slides and sandals customers order most. Cash on delivery across Pakistan and free delivery over Rs. 4,500.',
  alternates: { canonical: SHOES_BEST_SELLERS_PATH },
};

export default async function BestSellersPage({ searchParams }: PageProps) {
  const [products, settings] = await Promise.all([fetchAllProducts(), fetchSiteSettings()]);

  const bestSellers = products.filter(
    (p) => p.isBestSeller && productTypeOf(p) === 'slippers'
  );

  const listings = expandColorListings(bestSellers);
  const requestedPage = parseInt(searchParams?.page || '1', 10);
  const totalPages = Math.max(1, Math.ceil(listings.length / PAGE_SIZE));
  const currentPage = Math.min(
    Math.max(1, Number.isNaN(requestedPage) ? 1 : requestedPage),
    totalPages
  );
  const pagedListings = listings.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const bannerImage =
    settings?.categoryImages?.['Best Sellers'] ||
    bestSellers[0]?.images?.[0] ||
    bestSellers[0]?.image ||
    DEFAULT_SLIPPERS_HERO.image;

  return (
    <>
      <DataInitializer initialProducts={products} initialSettings={settings} realtime={false} />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8 pt-4 pb-1">
        <Breadcrumbs items={[{ label: 'Shoes', href: '/shoes' }, { label: 'Best Sellers' }]} />
      </div>
      <CategoryBanner
        def={BEST_SELLERS as CategoryDef}
        image={bannerImage}
        eyebrow="✦ Customer Favourites"
      />
      <ProductGrid
        listings={pagedListings}
        allIds={listings.map((l) => l.product.id)}
        currentPage={currentPage}
        totalPages={totalPages}
        basePath={SHOES_BEST_SELLERS_PATH}
        filters={shoeFilterLinks(SHOES_BEST_SELLERS_PATH)}
        searchPlaceholder="Search best sellers…"
        emptyMessage="No best sellers marked yet. Browse the full footwear collection in the meantime."
      />
    </>
  );
}
