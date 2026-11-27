import 'server-only';
import type { DocumentReference, Transaction } from 'firebase-admin/firestore';
import type { CartItem, CustomerInfo, CustomerOrderView, Order, Product } from '@/types';
import { getDeliveryFee, ORDER_LIMITS, sanitizePhone } from '@/lib/constants';
import {
  applyStockChange,
  availableStock,
  canCustomerCancel,
  customerCancelDeadline,
  stockDirectionForStatus,
  usesVariantStock,
} from '@/lib/orderStock';
import { generateOrderId } from '@/lib/utils';
import { variantKey } from '@/lib/variants';
import { adminDb } from '@/lib/server/firebaseAdmin';

/** A refusal the customer should see, as opposed to an unexpected failure. */
export class OrderRejection extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** Live price per product id (null = gone), sent when the bag is stale. */
    readonly prices?: Record<string, number | null>
  ) {
    super(message);
  }
}

const invalid = (message: string) => new OrderRejection(400, message);

function text(value: unknown, field: string, min: number, max: number): string {
  if (value !== undefined && value !== null && typeof value !== 'string') {
    throw invalid(`${field} is invalid`);
  }
  const trimmed = (value ?? '').toString().trim();
  if (trimmed.length < min) throw invalid(min > 0 ? `${field} is required` : `${field} is invalid`);
  if (trimmed.length > max) throw invalid(`${field} is too long`);
  return trimmed;
}

/** Same phone rule as the Firestore order rule, plus at least 10 digits. */
function parsePhone(value: unknown): string {
  const phone = sanitizePhone(typeof value === 'string' ? value : '');
  if (!/^[0-9+ ()-]{10,20}$/.test(phone) || phone.replace(/\D/g, '').length < 10) {
    throw invalid('Invalid phone number');
  }
  return phone;
}

/** Compares phone numbers regardless of a +92 or 0 prefix and spacing. */
const phoneKey = (phone: string) => phone.replace(/\D/g, '').slice(-10);

const parseOrderId = (value: unknown): string => {
  const id = text(value, 'Order ID', 1, 20).toUpperCase();
  if (!/^WA-[0-9]{6,12}$/.test(id)) throw invalid('Please check your Order ID');
  return id;
};

interface RequestedLine {
  productId: string;
  quantity: number;
  selectedSize?: number;
  selectedColor?: string;
}

export interface PlaceOrderRequest {
  customer: CustomerInfo;
  items: RequestedLine[];
  expectedTotal: number;
}

function parseLine(value: unknown): RequestedLine {
  const line = (value ?? {}) as Record<string, unknown>;
  const productId = text(line.productId, 'Product', 1, 128);
  if (productId.includes('/')) throw invalid('Product is invalid');
  const quantity = line.quantity;
  if (
    typeof quantity !== 'number' ||
    !Number.isInteger(quantity) ||
    quantity < 1 ||
    quantity > ORDER_LIMITS.maxQtyPerLine
  ) {
    throw invalid('Quantity is invalid');
  }
  const selectedSize = line.selectedSize;
  const selectedColor = line.selectedColor;
  if (selectedSize !== undefined && (typeof selectedSize !== 'number' || !Number.isFinite(selectedSize))) {
    throw invalid('Size is invalid');
  }
  if (selectedColor !== undefined && (typeof selectedColor !== 'string' || selectedColor.length > 60)) {
    throw invalid('Color is invalid');
  }
  return {
    productId,
    quantity,
    selectedSize: selectedSize as number | undefined,
    selectedColor: selectedColor as string | undefined,
  };
}

/** Validates untrusted checkout input with the same limits as the order rule.
 *  Prices are deliberately not accepted from it. */
export function parsePlaceOrderRequest(body: unknown): PlaceOrderRequest {
  const { customer, items, expectedTotal } = (body ?? {}) as Record<string, unknown>;
  const info = (customer ?? {}) as Record<string, unknown>;
  const L = ORDER_LIMITS;

  if (!Array.isArray(items) || items.length === 0 || items.length > L.maxLines) {
    throw invalid('Your bag is empty or has too many different items');
  }
  if (typeof expectedTotal !== 'number' || !Number.isFinite(expectedTotal)) {
    throw invalid('Order total is invalid');
  }
  const mapLink = text(info.mapLink, 'Location', 0, 300);

  return {
    customer: {
      name: text(info.name, 'Name', L.name.min, L.name.max),
      phone: parsePhone(info.phone),
      address: text(info.address, 'Address', L.address.min, L.address.max),
      city: text(info.city, 'City', L.city.min, L.city.max),
      notes: text(info.notes, 'Notes', 0, L.notes.max),
      mapLink: /^https:\/\/maps\.google\.com\//.test(mapLink) ? mapLink : '',
    },
    items: items.map(parseLine),
    expectedTotal,
  };
}

/** Same format as the cart's line id (src/lib/stores/cart.ts). */
const lineId = (line: RequestedLine) =>
  [
    line.productId,
    ...(line.selectedSize !== undefined ? [`s${line.selectedSize}`] : []),
    ...(line.selectedColor ? [`c${line.selectedColor}`] : []),
  ].join('-');

const lineLabel = (product: Product, line: RequestedLine) =>
  [
    product.name,
    [line.selectedColor, line.selectedSize !== undefined ? `size ${line.selectedSize}` : null]
      .filter(Boolean)
      .join(', '),
  ]
    .filter(Boolean)
    .join(' - ');

function isOffered(product: Product, line: RequestedLine): boolean {
  if (usesVariantStock(product)) {
    return (
      !!line.selectedColor &&
      line.selectedSize !== undefined &&
      !!product.colors?.includes(line.selectedColor) &&
      variantKey(line.selectedColor, line.selectedSize) in (product.variantStock ?? {})
    );
  }
  return (
    !product.sizes?.length ||
    (line.selectedSize !== undefined && product.sizes.includes(line.selectedSize))
  );
}

/** Writes changed stock back. Legacy products with no stock number are untracked. */
function writeStock(tx: Transaction, ref: DocumentReference, product: Product) {
  if (typeof product.stock !== 'number') return;
  tx.update(ref, {
    stock: product.stock,
    ...(usesVariantStock(product) && { variantStock: product.variantStock ?? {} }),
  });
}

/**
 * Creates the order and takes its items out of stock in one transaction, so
 * two customers can never buy the same last unit. Prices come from the catalog.
 */
export async function placeCustomerOrder(request: PlaceOrderRequest) {
  const db = adminDb();
  const orderRef = db.collection('orders').doc();
  const productIds = Array.from(new Set(request.items.map((line) => line.productId)));
  const productRefs = productIds.map((id) => db.collection('products').doc(id));

  return db.runTransaction(async (tx) => {
    const snapshots = await tx.getAll(...productRefs);
    const products = new Map<string, Product>();
    snapshots.forEach((snap) => {
      if (snap.exists) products.set(snap.id, { ...(snap.data() as Product), id: snap.id });
    });

    const livePrices: Record<string, number | null> = {};
    productIds.forEach((id) => {
      const price = products.get(id)?.price;
      livePrices[id] = typeof price === 'number' && price > 0 ? price : null;
    });
    if (Object.values(livePrices).some((price) => price === null)) {
      throw new OrderRejection(
        409,
        'Some items in your cart are no longer available. Please review your cart.',
        livePrices
      );
    }

    const items: CartItem[] = [];
    for (const line of request.items) {
      const product = products.get(line.productId)!;
      if (!isOffered(product, line)) {
        throw new OrderRejection(409, `${lineLabel(product, line)} is no longer available`);
      }
      const available = availableStock(product, line);
      if (line.quantity > available) {
        throw new OrderRejection(
          409,
          available > 0
            ? `Not enough stock left for ${lineLabel(product, line)}: only ${available} left`
            : `Not enough stock left for ${lineLabel(product, line)}`
        );
      }
      products.set(line.productId, applyStockChange(product, line, -line.quantity));

      items.push({
        ...product,
        image: (line.selectedColor && product.colorImages?.[line.selectedColor]) || product.image,
        quantity: line.quantity,
        cartLineId: lineId(line),
        ...(line.selectedSize !== undefined && { selectedSize: line.selectedSize }),
        ...(line.selectedColor !== undefined && { selectedColor: line.selectedColor }),
      });
    }

    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const deliveryFee = getDeliveryFee(subtotal);
    const total = subtotal + deliveryFee;
    if (total !== request.expectedTotal) {
      throw new OrderRejection(
        409,
        'Some prices or items in your cart changed. Please review your total and place the order again.',
        livePrices
      );
    }

    productIds.forEach((id, index) => writeStock(tx, productRefs[index], products.get(id)!));

    const now = new Date();
    const order: Omit<Order, 'id'> = {
      orderId: generateOrderId(),
      customer: request.customer,
      items,
      subtotal,
      deliveryFee,
      total,
      status: 'pending',
      createdAt: now.toISOString(),
      // The server clock is not on Pakistan time.
      dateDisplay: now.toLocaleString('en-PK', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Karachi',
      }),
      stockDeducted: true,
    };
    tx.set(orderRef, order);
    return { orderId: order.orderId, total };
  });
}

function toView(order: Order, now: number): CustomerOrderView {
  return {
    orderId: order.orderId,
    dateDisplay: order.dateDisplay,
    status: order.status,
    total: order.total,
    items: (order.items || []).map((item) => ({
      name: item.name,
      quantity: item.quantity,
      price: item.price,
      ...(item.selectedSize !== undefined && { selectedSize: item.selectedSize }),
      ...(item.selectedColor !== undefined && { selectedColor: item.selectedColor }),
    })),
    cancelDeadline: customerCancelDeadline(order),
    canCancel: canCustomerCancel(order, now),
  };
}

export function parseOrderLookup(body: unknown) {
  const { orderId, phone } = (body ?? {}) as Record<string, unknown>;
  return { orderId: parseOrderId(orderId), phone: parsePhone(phone) };
}

const notFound = () =>
  new OrderRejection(404, 'No order found. Please check your Order ID and phone number.');

/** A customer's own order, found by order ID and the phone used to place it. */
export async function findCustomerOrder(orderId: string, phone: string): Promise<CustomerOrderView> {
  const snapshot = await adminDb()
    .collection('orders')
    .where('orderId', '==', orderId)
    .limit(5)
    .get();
  const match = snapshot.docs
    .map((d) => d.data() as Order)
    .find((o) => phoneKey(o.customer?.phone || '') === phoneKey(phone));
  if (!match) throw notFound();
  return toView(match, Date.now());
}

/**
 * Cancels on the customer's request and returns the items to stock. The
 * 3-hour window is checked here against the server clock.
 */
export async function cancelCustomerOrder(orderId: string, phone: string): Promise<CustomerOrderView> {
  const db = adminDb();
  const ordersQuery = db.collection('orders').where('orderId', '==', orderId).limit(5);

  return db.runTransaction(async (tx) => {
    const snapshot = await tx.get(ordersQuery);
    const doc = snapshot.docs.find(
      (d) => phoneKey((d.data() as Order).customer?.phone || '') === phoneKey(phone)
    );
    if (!doc) throw notFound();
    const order = doc.data() as Order;
    const now = Date.now();
    if (!canCustomerCancel(order, now)) {
      throw new OrderRejection(409, 'This order can no longer be cancelled');
    }

    const restock = stockDirectionForStatus(order, 'cancelled') === 1;
    if (restock) {
      const ids = Array.from(new Set(order.items.map((item) => item.id)));
      const refs = ids.map((id) => db.collection('products').doc(id));
      const snapshots = ids.length ? await tx.getAll(...refs) : [];
      snapshots.forEach((snap, index) => {
        // A product deleted since the order was placed has no stock to return.
        if (!snap.exists) return;
        let product = snap.data() as Product;
        for (const item of order.items.filter((line) => line.id === ids[index])) {
          product = applyStockChange(product, item, item.quantity);
        }
        writeStock(tx, refs[index], product);
      });
    }

    const cancelledAt = new Date(now).toISOString();
    tx.update(doc.ref, {
      status: 'cancelled',
      cancelledBy: 'customer',
      cancelledAt,
      ...(restock && { stockRestored: true }),
    });
    return toView({ ...order, status: 'cancelled' }, now);
  });
}
