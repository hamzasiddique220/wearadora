import type { Metadata } from 'next';
import { STORE_CONFIG } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Shop All — Shoes, Jewellery & Watches',
  description: `Browse the complete ${STORE_CONFIG.name} collection — handcrafted slides, heels, sandals, timeless jewellery and premium ladies watches. Free delivery on orders Rs 4,500+, nationwide in ${STORE_CONFIG.deliveryDays}.`,
  alternates: { canonical: '/shop' },
  openGraph: {
    title: `Shop All | ${STORE_CONFIG.name}`,
    description: `${STORE_CONFIG.tagline} · Handcrafted shoes & jewellery, and premium ladies watches.`,
    url: `${STORE_CONFIG.siteUrl}/shop`,
    type: 'website',
  },
};

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
