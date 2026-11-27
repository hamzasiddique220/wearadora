import type { Metadata } from 'next';
import { STORE_CONFIG } from '@/lib/constants';

export const metadata: Metadata = {
  // `absolute` bypasses the root layout's "%s | Wear Adora" template so the
  // brand name doesn't appear twice.
  title: {
    absolute: `Ladies Watches Online in Pakistan | Premium Watches for Women | ${STORE_CONFIG.name}`,
  },
  description:
    'Buy premium ladies watches online in Pakistan from Wear Adora. Elegant watches for women and gifts for her, with cash on delivery, free delivery over Rs. 4,500 and a 7-day return policy.',
  keywords: [
    'ladies watches online Pakistan',
    'women watches Pakistan',
    'premium ladies watches',
    'watches for girls Pakistan',
    'ladies watch price in Pakistan',
    'gift watch for her',
    'elegant watches for women',
    'watches cash on delivery Pakistan',
  ],
  alternates: { canonical: '/watches' },
  openGraph: {
    title: `Ladies Watches Online in Pakistan | ${STORE_CONFIG.name}`,
    description:
      'Premium ladies watches with cash on delivery nationwide, free delivery over Rs. 4,500 and a 7-day return policy.',
    url: `${STORE_CONFIG.siteUrl}/watches`,
    type: 'website',
  },
};

export default function WatchesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
