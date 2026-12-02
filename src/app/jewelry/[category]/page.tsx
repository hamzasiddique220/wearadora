import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import {
  fetchAllProducts,
  fetchSiteSettings,
} from '@/lib/server/firestoreRest';
import { getProductType, normalizeCategory, STORE_CONFIG } from '@/lib/constants';
import {
  getCategoryDef,
  JEWELRY_CATEGORY_DEFS,
  JEWELRY_CATEGORY_SLUGS,
  relatedCategoryDefs,
} from '@/lib/categories';
import {
  DEFAULT_CATEGORY_IMAGES,
  DEFAULT_JEWELRY_HERO,
} from '@/lib/defaults/siteSettings';
import { buildCategoryMetadata, NOT_FOUND_METADATA } from '@/lib/seo';
import { buildCollectionPageSchema } from '@/lib/schema';
import { expandColorListings } from '@/lib/variants';
import DataInitializer from '@/components/DataInitializer';
import Breadcrumbs from '@/components/layout/Breadcrumbs';
import CategoryBanner from '@/components/category/CategoryBanner';
import CategoryDescription from '@/components/category/CategoryDescription';
import CategoryFAQ from '@/components/category/CategoryFAQ';
import CategoryNavigation from '@/components/category/CategoryNavigation';
import ProductGrid from '@/components/category/ProductGrid';

interface PageProps {
  params: { category: string };
  searchParams: { page?: string };
}

const PAGE_SIZE = 24;

export const revalidate = 60;

export function generateStaticParams() {
  return JEWELRY_CATEGORY_SLUGS.map((category) => ({ category }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const def = getCategoryDef(params.category);
  if (!def) return NOT_FOUND_METADATA;

  const settings = await fetchSiteSettings();
  if (settings?.jewelryEnabled !== true) return NOT_FOUND_METADATA;

  const image = settings?.categoryImages?.[def.category] || DEFAULT_CATEGORY_IMAGES[def.category];
  return buildCategoryMetadata(def, { image });
}

export default async function JewelryCategoryPage({ params, searchParams }: PageProps) {
  const def = getCategoryDef(params.category);
  if (!def) notFound();

  const [products, settings] = await Promise.all([
    fetchAllProducts(),
    fetchSiteSettings(),
  ]);

  if (settings?.jewelryEnabled !== true) notFound();

  const categoryProducts = products.filter((p) => {
    const type = p.productType || getProductType(p.category as string);
    return type === 'jewelry' && normalizeCategory(p.category as string) === def.category;
  });

  const listings = expandColorListings(categoryProducts);
  const requestedPage = parseInt(searchParams?.page || '1', 10);
  const totalPages = Math.max(1, Math.ceil(listings.length / PAGE_SIZE));
  const currentPage = Math.min(
    Math.max(1, Number.isNaN(requestedPage) ? 1 : requestedPage),
    totalPages
  );
  const pagedListings = listings.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const bannerImage =
    settings?.categoryImages?.[def.category] ||
    DEFAULT_CATEGORY_IMAGES[def.category] ||
    DEFAULT_JEWELRY_HERO.image;

  const collectionSchema = buildCollectionPageSchema({
    name: def.h1,
    description: def.metaDescription,
    url: `${STORE_CONFIG.siteUrl}/jewelry/${def.slug}`,
    products: categoryProducts,
  });

  return (
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }}
      />
      <DataInitializer
        initialProducts={products}
        initialSettings={settings}
        realtime={false}
      />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8 pt-4 pb-1">
        <Breadcrumbs
          items={[{ label: 'Jewellery', href: '/jewelry' }, { label: def.plural }]}
        />
      </div>
      <CategoryBanner def={def} image={bannerImage} eyebrow="✦ The Jewellery Collection" />
      <ProductGrid
        listings={pagedListings}
        allIds={listings.map((l) => l.product.id)}
        currentPage={currentPage}
        totalPages={totalPages}
        basePath={`/jewelry/${def.slug}`}
        filters={[
          { label: 'All Items', href: '/jewelry' },
          ...JEWELRY_CATEGORY_DEFS.map((d) => ({
            label: d.category,
            href: `/jewelry/${d.slug}`,
            active: d.slug === def.slug,
          })),
        ]}
        searchPlaceholder={`Search ${def.plural.toLowerCase()}…`}
        emptyMessage={`No ${def.plural.toLowerCase()} in stock right now — check back soon or browse the full jewellery collection.`}
      />
      <CategoryDescription def={def} />
      {def.slug === 'bridal' && (
        <div className="max-w-[900px] mx-auto px-4 sm:px-6 md:px-8 -mt-6 pb-10 md:pb-14 text-center">
          <Link
            href="/blog/bridal-jewellery-guide-barat-walima-mayun"
            className="text-xs tracking-[0.2em] uppercase text-bronze hover:text-charcoal inline-flex items-center gap-2"
          >
            Read Our Full Bridal Jewellery Guide (Mayun, Barat &amp; Walima)
            <ArrowRight size={14} />
          </Link>
        </div>
      )}
      <CategoryFAQ def={def} products={categoryProducts} />
      <CategoryNavigation
        others={relatedCategoryDefs(def.slug)}
        basePath="/jewelry"
        viewAll={{ href: '/jewelry', label: 'View All Jewellery' }}
      />
    </>
  );
}
