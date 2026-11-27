import {
  collection,
  doc,
  query,
  orderBy,
  onSnapshot,
  runTransaction,
  Transaction,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  CartItem,
  CustomerInfo,
  CustomerOrderView,
  Order,
  OrderStatus,
  Product,
} from '@/types';
import {
  applyStockChange,
  availableStock,
  InsufficientStockError,
  shouldRestockOnDelete,
  stockDirectionForStatus,
} from '@/lib/orderStock';

const COLLECTION = 'orders';

/** The server refused a request, with a message meant for the customer. */
export class OrderRequestError extends Error {
  constructor(
    message: string,
    /** Live price per product id (null = gone), when the cart is stale. */
    readonly prices?: Record<string, number | null>
  ) {
    super(message);
  }
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new OrderRequestError(
      data?.error || 'Something went wrong. Please try again.',
      data?.prices
    );
  }
  return data as T;
}

/** Moves every line of an order into (`direction` 1) or out of (-1) stock. */
async function moveOrderStock(tx: Transaction, items: CartItem[], direction: 1 | -1) {
  const ids = Array.from(new Set(items.map((item) => item.id)));
  const refs = ids.map((id) => doc(db, 'products', id));
  const snapshots = await Promise.all(refs.map((ref) => tx.get(ref)));

  ids.forEach((id, index) => {
    const snapshot = snapshots[index];
    // A product deleted since the order was placed has no stock to adjust.
    if (!snapshot.exists()) return;

    let product = snapshot.data() as Product;
    for (const item of items.filter((line) => line.id === id)) {
      if (direction === -1 && availableStock(product, item) < item.quantity) {
        throw new InsufficientStockError(`Not enough stock left for ${item.name}`);
      }
      product = applyStockChange(product, item, direction * item.quantity);
    }
    // Legacy products with no stock number are not tracked.
    if (typeof product.stock !== 'number') return;
    tx.update(refs[index], {
      stock: product.stock,
      ...(product.variantStock && { variantStock: product.variantStock }),
    });
  });
}

export const orderService = {
  /**
   * Subscribe to all orders with real-time updates
   */
  subscribe: (callback: (orders: Order[]) => void): Unsubscribe => {
    const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(
        (doc) => ({ id: doc.id, ...doc.data() }) as Order
      );
      callback(items);
    });
  },

  /**
   * Place an order through the server, which checks prices and stock and
   * takes the items out of stock in the same step
   */
  place: (customer: CustomerInfo, items: CartItem[], expectedTotal: number) =>
    postJson<{ orderId: string; total: number }>('/api/orders', {
      customer,
      expectedTotal,
      items: items.map((item) => ({
        productId: item.id,
        quantity: item.quantity,
        selectedSize: item.selectedSize,
        selectedColor: item.selectedColor,
      })),
    }),

  /**
   * A customer's own order, found by order ID and phone number
   */
  lookup: (orderId: string, phone: string) =>
    postJson<CustomerOrderView>('/api/orders/lookup', { orderId, phone }),

  /**
   * Cancel on the customer's request (allowed within 3 hours of ordering)
   */
  cancelByCustomer: (orderId: string, phone: string) =>
    postJson<CustomerOrderView>('/api/orders/cancel', { orderId, phone }),

  /**
   * Update order status (admin), returning items to stock when an order is
   * cancelled and taking them back out if it is reopened
   */
  updateStatus: async (id: string, status: OrderStatus): Promise<void> => {
    const ref = doc(db, COLLECTION, id);
    await runTransaction(db, async (tx) => {
      const snapshot = await tx.get(ref);
      if (!snapshot.exists()) throw new Error('Order not found');
      const order = snapshot.data() as Order;

      const direction = stockDirectionForStatus(order, status);
      if (direction !== 0) await moveOrderStock(tx, order.items, direction);

      tx.update(ref, {
        status,
        ...(direction !== 0 && { stockRestored: direction === 1 }),
        // A new status set by the admin replaces the customer's cancellation.
        ...(order.cancelledBy && { cancelledBy: null, cancelledAt: null }),
      });
    });
  },

  /**
   * Delete an order (admin), returning its items to stock if they never shipped
   */
  delete: async (id: string): Promise<void> => {
    const ref = doc(db, COLLECTION, id);
    await runTransaction(db, async (tx) => {
      const snapshot = await tx.get(ref);
      if (!snapshot.exists()) return;
      const order = snapshot.data() as Order;
      if (shouldRestockOnDelete(order)) await moveOrderStock(tx, order.items, 1);
      tx.delete(ref);
    });
  },
};
