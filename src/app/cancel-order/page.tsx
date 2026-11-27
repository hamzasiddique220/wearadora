import type { Metadata } from 'next';
import CancelOrderClient from './CancelOrderClient';

export const metadata: Metadata = {
  title: 'Cancel Your Order | Wear Adora',
  description: 'Cancel a Wear Adora order within 3 hours of placing it.',
  robots: { index: false, follow: false },
};

export default function CancelOrderPage() {
  return <CancelOrderClient />;
}
