import { parsePlaceOrderRequest, placeCustomerOrder } from '@/lib/server/customerOrders';
import { handleOrderRoute } from '@/lib/server/orderRoute';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Checkout: creates the order and takes its items out of stock together. */
export function POST(req: Request) {
  return handleOrderRoute(req, { key: 'order-place', max: 10, windowMs: 10 * 60 * 1000 }, (body) =>
    placeCustomerOrder(parsePlaceOrderRequest(body))
  );
}
