import { findCustomerOrder, parseOrderLookup } from '@/lib/server/customerOrders';
import { handleOrderRoute } from '@/lib/server/orderRoute';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Cancel page: a customer's own order, by order ID and phone number. */
export function POST(req: Request) {
  return handleOrderRoute(req, { key: 'order-lookup', max: 30, windowMs: 15 * 60 * 1000 }, (body) => {
    const { orderId, phone } = parseOrderLookup(body);
    return findCustomerOrder(orderId, phone);
  });
}
