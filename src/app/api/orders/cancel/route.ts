import { cancelCustomerOrder, parseOrderLookup } from '@/lib/server/customerOrders';
import { handleOrderRoute } from '@/lib/server/orderRoute';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Customer cancellation, allowed within 3 hours of ordering. */
export function POST(req: Request) {
  return handleOrderRoute(req, { key: 'order-cancel', max: 10, windowMs: 15 * 60 * 1000 }, (body) => {
    const { orderId, phone } = parseOrderLookup(body);
    return cancelCustomerOrder(orderId, phone);
  });
}
