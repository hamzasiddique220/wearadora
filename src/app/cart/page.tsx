'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { ShoppingBag, Plus, Minus, Trash2, Truck, Package, Banknote, RotateCcw } from 'lucide-react';
import { useCartStore } from '@/lib/stores/cart';
import { formatPrice } from '@/lib/utils';
import { DELIVERY_TEXT, STORE_CONFIG, getDeliveryFee } from '@/lib/constants';
import { swatchHex } from '@/lib/colors';
import { useSiteSettings } from '@/hooks/useSiteSettings';
import { trackInitiateCheckout } from '@/lib/analytics';

const CheckoutModal = dynamic(
  () => import('@/components/cart/CheckoutModal'),
  { ssr: false }
);

export default function CartPage() {
  const items = useCartStore((state) => state.items);
  const subtotal = useCartStore((state) => state.getTotal());
  const itemCount = useCartStore((state) => state.getCount());
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const { settings } = useSiteSettings();
  const jewelryEnabled = settings.jewelryEnabled === true;

  const deliveryFee = getDeliveryFee(subtotal);
  const total = subtotal + deliveryFee;
  const amountToFreeDelivery = Math.max(
    0,
    STORE_CONFIG.freeDeliveryMinTotal - subtotal
  );

  const [showCheckout, setShowCheckout] = useState(false);

  if (items.length === 0) {
    return (
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-12 py-16 md:py-20 text-center">
        <div className="w-20 h-20 bg-sand flex items-center justify-center mx-auto mb-6 rounded-full">
          <ShoppingBag size={32} className="text-bronze" />
        </div>
        <h2 className="font-serif text-2xl sm:text-3xl mb-3">Your bag is empty</h2>
        <p className="text-mocha mb-8 text-sm md:text-base">Start adding treasures to your collection</p>
        <div className="flex gap-3 justify-center flex-wrap">
          <Link href="/shoes" className="btn-primary inline-block">
            Shop Shoes
          </Link>
          {jewelryEnabled && (
            <Link href="/jewelry" className="btn-outline inline-block">
              Shop Jewellery
            </Link>
          )}
          <Link href="/watches" className="btn-outline inline-block">
            Shop Watches
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="max-w-[1400px] mx-auto px-3 sm:px-6 md:px-12 pt-8 pb-28 md:py-12">
        <div className="text-center mb-8 md:mb-10">
          <span className="text-[10px] tracking-[0.35em] md:tracking-[0.4em] uppercase text-bronze">
            ✦ Your Selection
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-light mt-2">
            Shopping Bag
          </h1>
          <p className="text-xs md:text-sm text-mocha mt-2">
            {items.length} {items.length === 1 ? 'item' : 'items'} in your bag
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 md:gap-8">
          <div className="md:col-span-2 space-y-3 md:space-y-4">
            {items.map((item) => (
              <div
                key={item.cartLineId}
                className="bg-white p-3 sm:p-4 md:p-5 rounded-xl ring-1 ring-stone/70 grid grid-cols-[88px_1fr] md:grid-cols-[112px_1fr_auto] gap-3 sm:gap-4 md:gap-6 items-start md:items-center"
              >
                <div className="relative aspect-[4/5] bg-sand overflow-hidden rounded-lg">
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="(min-width: 768px) 120px, 88px"
                    className="object-cover object-center"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2 flex-wrap mb-1">
                    <div className="text-[9px] tracking-[0.25em] md:tracking-[0.3em] uppercase text-bronze">
                      {item.category}
                    </div>
                  </div>
                  <h3 className="font-serif text-base sm:text-lg mb-1.5 leading-tight line-clamp-2">
                    {item.name}
                  </h3>

                  {(item.selectedSize || item.selectedColor) && (
                    <div className="flex flex-wrap gap-1.5 md:gap-2 mb-2 text-[11px] text-mocha">
                      {item.selectedSize && (
                        <span className="px-2.5 py-0.5 rounded-full bg-sand">
                          Size {item.selectedSize}
                        </span>
                      )}
                      {item.selectedColor && (
                        <span className="px-2.5 py-0.5 rounded-full bg-sand flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-stone"
                            style={{
                              backgroundColor:
                                swatchHex(item.selectedColor, item.colorHex),
                            }}
                          />
                          {item.selectedColor}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex items-baseline gap-2 mb-2 md:mb-3 flex-wrap">
                    <span className="text-sm font-medium">{formatPrice(item.price)}</span>
                    {item.originalPrice && item.originalPrice > item.price && (
                      <span className="text-xs text-mocha line-through">
                        {formatPrice(item.originalPrice)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 md:gap-3 flex-wrap">
                    <div className="inline-flex items-center rounded-full ring-1 ring-stone bg-white">
                      <button
                        onClick={() => updateQuantity(item.cartLineId, -1)}
                        className="w-9 h-9 md:w-8 md:h-8 rounded-full hover:bg-sand"
                        aria-label={`Decrease quantity of ${item.name}`}
                      >
                        <Minus size={14} className="mx-auto" />
                      </button>
                      <span className="w-10 text-center text-sm">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.cartLineId, 1)}
                        className="w-9 h-9 md:w-8 md:h-8 rounded-full hover:bg-sand"
                        aria-label={`Increase quantity of ${item.name}`}
                      >
                        <Plus size={14} className="mx-auto" />
                      </button>
                    </div>
                    <button
                      onClick={() => removeItem(item.cartLineId)}
                      className="text-[#b23a3a] hover:bg-[#fdecec] rounded-full p-2 ml-auto md:ml-0"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <div className="text-right col-span-2 md:col-span-1 font-medium pt-2 md:pt-0 border-t md:border-t-0 border-stone/40">
                  {formatPrice(item.price * item.quantity)}
                </div>
              </div>
            ))}
          </div>

          <div className="bg-charcoal text-cream p-6 sm:p-7 md:p-8 h-fit md:sticky md:top-28 rounded-2xl shadow-[0_30px_60px_-30px_rgba(26,22,20,0.6)]">
            <h3 className="font-serif text-xl sm:text-2xl mb-5 md:mb-6 pb-3 md:pb-4 border-b border-stone/20">
              Order Summary
            </h3>

            {amountToFreeDelivery > 0 ? (
              <div className="mb-5">
                <div className="flex items-start gap-2 text-[12px] mb-2">
                  <Truck size={14} className="text-[#d9b866] mt-0.5 shrink-0" />
                  <span>
                    Add{' '}
                    <strong className="text-[#f1dca6]">{formatPrice(amountToFreeDelivery)}</strong>{' '}
                    more for <strong>free delivery</strong>
                  </span>
                </div>
                {/* Progress toward the free-delivery threshold. */}
                <div
                  className="h-1.5 rounded-full bg-white/10 overflow-hidden"
                  role="progressbar"
                  aria-label="Progress to free delivery"
                  aria-valuemin={0}
                  aria-valuemax={STORE_CONFIG.freeDeliveryMinTotal}
                  aria-valuenow={Math.min(subtotal, STORE_CONFIG.freeDeliveryMinTotal)}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#b8913f] to-[#f1dca6] transition-[width] duration-500"
                    style={{ width: `${Math.min(100, (subtotal / STORE_CONFIG.freeDeliveryMinTotal) * 100)}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="bg-[#2d6a4f]/25 ring-1 ring-[#2d6a4f]/60 rounded-lg text-cream p-3 mb-5 text-[12px] flex items-start gap-2">
                <Truck size={14} className="text-[#7ac196] mt-0.5 shrink-0" />
                <span>
                  <strong className="text-[#7ac196]">FREE delivery</strong>{' '}
                  unlocked on your order.
                </span>
              </div>
            )}

            <div className="space-y-3 text-sm mb-6">
              <div className="flex justify-between">
                <span className="text-stone">Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone">Delivery</span>
                <span>
                  {deliveryFee === 0 ? (
                    <span className="text-[#7ac196]">FREE</span>
                  ) : (
                    formatPrice(deliveryFee)
                  )}
                </span>
              </div>
              <div className="text-[11px] text-stone/70 -mt-1">
                Estimated arrival: {STORE_CONFIG.deliveryDays}
              </div>
            </div>
            <div className="flex justify-between font-serif text-xl pb-6 border-b border-stone/20 mb-6">
              <span>Total</span>
              <span className="text-[#f1dca6]">{formatPrice(total)}</span>
            </div>
            <button
              onClick={() => {
                trackInitiateCheckout(items, total);
                setShowCheckout(true);
              }}
              className="w-full rounded-full bg-cream text-charcoal py-4 text-xs font-medium tracking-[0.2em] uppercase hover:bg-[#f1dca6] transition-colors flex items-center justify-center gap-2"
            >
              <Package size={14} /> Place Order
            </button>
            <ul className="mt-5 space-y-2.5 text-[12px] text-stone">
              <li className="flex items-center gap-2.5">
                <Banknote size={15} className="text-[#d9b866] shrink-0" aria-hidden="true" />
                Cash on delivery, pay when it arrives
              </li>
              <li className="flex items-center gap-2.5">
                <RotateCcw size={15} className="text-[#d9b866] shrink-0" aria-hidden="true" />
                7-day exchange &amp; refund
              </li>
              <li className="flex items-center gap-2.5">
                <Truck size={15} className="text-[#d9b866] shrink-0" aria-hidden="true" />
                Delivered in {DELIVERY_TEXT.summary}
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Phones: total and checkout stay in reach below a long bag. */}
      <div className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-cream/95 backdrop-blur border-t border-stone px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] flex items-center gap-3">
        <div className="min-w-0">
          <div className="text-[11px] text-mocha">Total</div>
          <div className="font-semibold text-charcoal">{formatPrice(total)}</div>
        </div>
        <button
          onClick={() => {
            trackInitiateCheckout(items, total);
            setShowCheckout(true);
          }}
          className="ml-auto rounded-full bg-charcoal text-cream px-6 py-3 text-xs font-medium tracking-[0.15em] uppercase flex items-center gap-2"
        >
          <Package size={14} /> Place Order
        </button>
      </div>

      <CheckoutModal isOpen={showCheckout} onClose={() => setShowCheckout(false)} />
    </>
  );
}
