import { fetchAllProducts, fetchSiteSettings } from '@/lib/server/firestoreRest';
import { productTypeOf } from '@/lib/collections';
import DataInitializer from '@/components/DataInitializer';
import Breadcrumbs from '@/components/layout/Breadcrumbs';
import WatchesClient from './WatchesClient';
import WatchesSeoSection from './WatchesSeoSection';

export const revalidate = 60;

export default async function WatchesPage() {
  const [products, settings] = await Promise.all([
    fetchAllProducts(),
    fetchSiteSettings(),
  ]);

  const watchProducts = products.filter((p) => productTypeOf(p) === 'watches');

  return (
    <>
      <DataInitializer
        initialProducts={products}
        initialSettings={settings}
        realtime={false}
      />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-8 pt-4 pb-1">
        <Breadcrumbs items={[{ label: 'Watches' }]} />
      </div>
      <WatchesClient initialProducts={watchProducts} initialSettings={settings} />
      <WatchesSeoSection products={watchProducts} />
    </>
  );
}
