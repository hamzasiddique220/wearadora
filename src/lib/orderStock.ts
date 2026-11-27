import type { Order, OrderStatus, Product } from '@/types';
import { getProductType } from '@/lib/constants';
import { totalVariantStock, variantKey } from '@/lib/variants';

export interface StockLine {
  quantity: number;
  selectedSize?: number;
  selectedColor?: string;
}

type StockProduct = Pick<
  Product,
  'category' | 'productType' | 'colors' | 'stock' | 'variantStock'
>;
type StockFields = Pick<Product, 'stock' | 'variantStock'>;

export class InsufficientStockError extends Error {}

/** Colored slippers track stock per (color, size); everything else uses `stock`. */
export const usesVariantStock = (product: StockProduct): boolean =>
  (product.productType || getProductType(product.category as string)) === 'slippers' &&
  (product.colors?.length ?? 0) > 0;

/** Units that can be sold for this line. Legacy products with no stock number are untracked. */
export const availableStock = (product: StockProduct, line: StockLine): number => {
  if (usesVariantStock(product)) {
    if (!line.selectedColor || line.selectedSize === undefined) return 0;
    return product.variantStock?.[variantKey(line.selectedColor, line.selectedSize)] ?? 0;
  }
  return typeof product.stock === 'number' ? product.stock : Infinity;
};

/** New stock fields after adding `delta` units (negative to sell, positive to restock). */
export const applyStockChange = <T extends StockProduct>(
  product: T,
  line: StockLine,
  delta: number
): T => {
  const changed = (fields: Partial<StockFields>): T => ({ ...product, ...fields });

  if (usesVariantStock(product)) {
    if (!line.selectedColor || line.selectedSize === undefined) return product;
    const key = variantKey(line.selectedColor, line.selectedSize);
    // The admin may have removed this size since the order was placed.
    if (!product.variantStock || !(key in product.variantStock)) return product;
    const variantStock = {
      ...product.variantStock,
      [key]: Math.max(0, product.variantStock[key] + delta),
    };
    return changed({ variantStock, stock: totalVariantStock(variantStock) });
  }

  if (typeof product.stock !== 'number') return product;
  return changed({ stock: Math.max(0, product.stock + delta) });
};

/**
 * Stock movement caused by moving an order to `nextStatus`: 1 returns the items
 * to stock, -1 takes them out again, 0 changes nothing. Orders placed before
 * stock tracking never deducted anything, so they never restock.
 */
export const stockDirectionForStatus = (
  order: Pick<Order, 'stockDeducted' | 'stockRestored'>,
  nextStatus: OrderStatus
): -1 | 0 | 1 => {
  if (!order.stockDeducted) return 0;
  if (nextStatus === 'cancelled') return order.stockRestored ? 0 : 1;
  return order.stockRestored ? -1 : 0;
};

/** Customers may cancel for this long after ordering, before the parcel is dispatched. */
export const CUSTOMER_CANCEL_WINDOW_MS = 3 * 60 * 60 * 1000;

export const customerCancelDeadline = (order: Pick<Order, 'createdAt'>): number =>
  new Date(order.createdAt).getTime() + CUSTOMER_CANCEL_WINDOW_MS;

export const canCustomerCancel = (
  order: Pick<Order, 'status' | 'createdAt'>,
  now: number = Date.now()
): boolean =>
  (order.status === 'pending' || order.status === 'confirmed') &&
  now < customerCancelDeadline(order);

/** Deleting an order that has not left the shop puts its items back on sale. */
export const shouldRestockOnDelete = (
  order: Pick<Order, 'stockDeducted' | 'stockRestored' | 'status'>
): boolean =>
  !!order.stockDeducted &&
  !order.stockRestored &&
  (order.status === 'pending' || order.status === 'confirmed');
