'use client';

import { useId, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { X, MapPin, Loader2, Truck, CheckCircle2, Package, Banknote, MessageCircle } from 'lucide-react';
import { CustomerInfo } from '@/types';
import { useCartStore } from '@/lib/stores/cart';
import { useUIStore } from '@/lib/stores/ui';
import { orderService, OrderRequestError } from '@/lib/services/orders';
import { productService } from '@/lib/services/products';
import { formatPrice } from '@/lib/utils';
import { STORE_CONFIG, getDeliveryFee, ORDER_LIMITS, sanitizePhone } from '@/lib/constants';
import { trackPurchase } from '@/lib/analytics';
import Modal from '@/components/ui/Modal';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CheckoutModal({ isOpen, onClose }: CheckoutModalProps) {
  const items = useCartStore((state) => state.items);
  const subtotal = useCartStore((state) => state.getTotal());
  const itemCount = useCartStore((state) => state.getCount());
  const clearCart = useCartStore((state) => state.clearCart);
  const syncPrices = useCartStore((state) => state.syncPrices);
  const showToast = useUIStore((state) => state.showToast);

  const deliveryFee = getDeliveryFee(subtotal);
  const grandTotal = subtotal + deliveryFee;

  const [info, setInfo] = useState<CustomerInfo>({
    name: '',
    phone: '',
    address: '',
    city: '',
    notes: '',
    mapLink: '',
  });
  const [errors, setErrors] = useState<Partial<Record<keyof CustomerInfo, string>>>(
    {}
  );
  const [submitting, setSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<{
    orderId: string;
    phone: string;
    total: number;
  } | null>(null);

  const handleClose = () => {
    if (placedOrder) {
      // Reset everything after success
      setPlacedOrder(null);
      setInfo({
        name: '',
        phone: '',
        address: '',
        city: '',
        notes: '',
        mapLink: '',
      });
      setErrors({});
    }
    onClose();
  };

  const validate = (): boolean => {
    // Same limits the Firestore order rule enforces (ORDER_LIMITS), so a
    // customer is told here instead of hitting a silent permission error.
    const newErrors: typeof errors = {};
    const L = ORDER_LIMITS;
    const len = (v: string | undefined) => (v || '').trim().length;
    if (!len(info.name)) newErrors.name = 'Required';
    else if (len(info.name) < L.name.min) newErrors.name = 'Please enter your full name';
    else if (len(info.name) > L.name.max) newErrors.name = `Max ${L.name.max} characters`;
    const phone = sanitizePhone(info.phone);
    if (!info.phone.trim()) newErrors.phone = 'Required';
    else if (phone.replace(/\D/g, '').length < 10 || phone.length < L.phone.min)
      newErrors.phone = 'Invalid phone number';
    if (!len(info.address)) newErrors.address = 'Required';
    else if (len(info.address) < L.address.min) newErrors.address = 'Please enter your full address';
    else if (len(info.address) > L.address.max) newErrors.address = `Max ${L.address.max} characters`;
    if (!len(info.city)) newErrors.city = 'Required';
    else if (len(info.city) < L.city.min) newErrors.city = 'Please enter your city';
    else if (len(info.city) > L.city.max) newErrors.city = `Max ${L.city.max} characters`;
    if (len(info.notes) > L.notes.max) newErrors.notes = `Max ${L.notes.max} characters`;
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const useCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      showToast('Location not supported on this device', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const link = `https://maps.google.com/?q=${latitude.toFixed(
          6
        )},${longitude.toFixed(6)}`;
        setInfo((prev) => ({ ...prev, mapLink: link }));
        setLocating(false);
        showToast('Location captured');
      },
      (err) => {
        setLocating(false);
        showToast(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied'
            : 'Could not get location',
          'error'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    // The Firestore rules check every line against the catalog with one
    // lookup each, capped at 10 lines per order.
    if (items.length > ORDER_LIMITS.maxLines) {
      showToast('For more than 10 different items, please order on WhatsApp.', 'error');
      return;
    }

    setSubmitting(true);

    try {
      // Cart lines are price snapshots from add-to-cart; the rules reject
      // orders whose prices no longer match the catalog. Re-price first and
      // let the customer confirm the new total if anything changed.
      const prices = await productService.getCurrentPrices(items.map((i) => i.id));
      if (syncPrices(prices)) {
        showToast('Some prices or items in your cart changed. Please review your total and place the order again.', 'error');
        return;
      }
      // Recompute from the (unchanged) cart so the totals are exact.
      const liveSubtotal = useCartStore.getState().getTotal();
      const liveFee = getDeliveryFee(liveSubtotal);

      // The server re-checks prices and stock, then saves the order and
      // takes the items out of stock together.
      const { orderId, total } = await orderService.place(
        {
          name: info.name.trim(),
          phone: sanitizePhone(info.phone),
          address: info.address.trim(),
          city: info.city.trim(),
          notes: (info.notes || '').trim(),
          mapLink: info.mapLink || '',
        },
        useCartStore.getState().items,
        liveSubtotal + liveFee
      );

      trackPurchase({ orderId, items, value: total });
      setPlacedOrder({
        orderId,
        phone: info.phone,
        total,
      });
      clearCart();
      showToast('Order placed successfully!');
    } catch (error) {
      console.error('Order error:', error);
      if (error instanceof OrderRequestError) {
        if (error.prices) syncPrices(error.prices);
        showToast(error.message, 'error');
      } else {
        showToast('Something went wrong. Please try again.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    return (
      <Modal isOpen={isOpen} onClose={handleClose}>
        <div className="p-6 sm:p-8 md:p-10 text-center">
          <button
            onClick={handleClose}
            aria-label="Close"
            className="absolute top-4 right-4"
          >
            <X size={22} />
          </button>
          <div className="w-20 h-20 bg-[#2d6a4f]/15 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 size={42} className="text-[#2d6a4f]" />
          </div>
          <div className="text-[10px] tracking-[0.4em] uppercase text-bronze mb-2">
            ✦ Order Placed
          </div>
          <h2 className="font-serif text-3xl md:text-4xl font-light mb-3">
            Thank you!
          </h2>
          <p className="text-mocha mb-6 max-w-sm mx-auto">
            Aap ka order successfully place ho gaya hai. Hum jald hi aap ko{' '}
            <strong className="text-charcoal">{placedOrder.phone}</strong> par
            call/WhatsApp kar ke confirm karenge.
          </p>

          <div className="bg-white ring-1 ring-stone/70 rounded-xl p-4 mb-6 inline-flex flex-col gap-2 text-sm text-left min-w-[240px]">
            <div className="flex items-center gap-2 text-bronze">
              <Package size={14} />
              <span className="text-[10px] tracking-[0.3em] uppercase">
                Order ID
              </span>
            </div>
            <div className="font-mono text-base text-charcoal">
              {placedOrder.orderId}
            </div>
            <div className="border-t border-stone/70 pt-2 flex justify-between">
              <span className="text-mocha text-xs">Total</span>
              <span className="font-medium">{formatPrice(placedOrder.total)}</span>
            </div>
          </div>

          <p className="text-[11px] text-mocha mb-6">
            Estimated delivery: <strong>{STORE_CONFIG.deliveryDays}</strong> nationwide
            <br />
            Order 3 ghante ke andar cancel ho sakta hai.{' '}
            <Link
              href={`/cancel-order?id=${encodeURIComponent(placedOrder.orderId)}`}
              onClick={handleClose}
              className="text-bronze-ink underline underline-offset-2"
            >
              Cancel Order
            </Link>
          </p>

          <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
            <a
              href={`https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encodeURIComponent(
                `Hi! I just placed order ${placedOrder.orderId} on the website.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-[#25D366] text-white px-5 py-3 text-xs font-medium tracking-[0.12em] uppercase inline-flex items-center justify-center gap-2"
            >
              <MessageCircle size={15} aria-hidden="true" /> Confirm on WhatsApp
            </a>
            <button
              onClick={handleClose}
              className="rounded-full bg-charcoal text-cream px-6 py-3 text-xs font-medium tracking-[0.12em] uppercase"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose}>
      <div className="p-4 sm:p-6 md:p-8">
        <div className="flex items-start justify-between gap-3 mb-5 md:mb-6">
          <div className="min-w-0">
            <div className="text-[10px] tracking-[0.3em] uppercase text-bronze-ink">
              Final step
            </div>
            <h2 className="font-serif text-2xl md:text-3xl mt-1">Delivery details</h2>
          </div>
          <button
            onClick={handleClose}
            aria-label="Close"
            className="shrink-0 w-9 h-9 -mr-1 rounded-full flex items-center justify-center hover:bg-sand"
          >
            <X size={20} />
          </button>
        </div>

        {/* What they're ordering, at a glance. */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex -space-x-3">
            {items.slice(0, 4).map((item) => (
              <div
                key={item.cartLineId}
                className="relative w-12 h-12 rounded-lg overflow-hidden bg-sand ring-2 ring-cream"
              >
                <Image src={item.image} alt="" fill sizes="48px" className="object-cover" />
              </div>
            ))}
          </div>
          <div className="text-sm text-mocha">
            {itemCount} {itemCount === 1 ? 'item' : 'items'} ·{' '}
            <span className="font-medium text-charcoal">{formatPrice(grandTotal)}</span>
          </div>
        </div>

        <div className="bg-sand/60 rounded-xl p-3 mb-5 text-[12px] text-mocha flex items-start gap-2">
          <Truck size={14} className="text-bronze mt-0.5 shrink-0" />
          <span>
            {deliveryFee === 0 ? (
              <>
                <strong className="text-[#2d6a4f]">FREE delivery</strong> applied —
                arrives in <strong>{STORE_CONFIG.deliveryDays}</strong>.
              </>
            ) : (
              <>
                Delivery charge <strong>{formatPrice(deliveryFee)}</strong> —
                spend{' '}
                <strong>
                  {formatPrice(STORE_CONFIG.freeDeliveryMinTotal - subtotal)}
                </strong>{' '}
                more for free delivery. Arrives in{' '}
                <strong>{STORE_CONFIG.deliveryDays}</strong>.
              </>
            )}
          </span>
        </div>

        <div className="space-y-4">
          <FormField
            label="Full Name *"
            value={info.name}
            onChange={(v) => setInfo({ ...info, name: v })}
            error={errors.name}
            placeholder="Enter your full name"
            autoComplete="name"
          />
          <div className="grid sm:grid-cols-2 gap-4">
          <FormField
            label="Phone Number *"
            value={info.phone}
            onChange={(v) => setInfo({ ...info, phone: v })}
            error={errors.phone}
            placeholder="03XX XXXXXXX"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
          />
          <FormField
            label="City *"
            value={info.city}
            onChange={(v) => setInfo({ ...info, city: v })}
            error={errors.city}
            placeholder="Karachi / Lahore / etc."
            autoComplete="address-level2"
          />
          </div>
          <FormField
            label="Complete Address *"
            value={info.address}
            onChange={(v) => setInfo({ ...info, address: v })}
            error={errors.address}
            placeholder="House#, Street, Area"
            autoComplete="street-address"
            multiline
          />

          <div>
            <label className="text-[10px] tracking-[0.3em] uppercase text-mocha mb-2 block">
              Pin Location (Optional)
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={useCurrentLocation}
                disabled={locating}
                className="rounded-full ring-1 ring-stone bg-white px-4 py-2 text-xs whitespace-nowrap flex items-center gap-2 hover:ring-charcoal transition disabled:opacity-50"
              >
                {locating ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <MapPin size={14} />
                )}
                {locating ? 'Locating...' : 'Use My Location'}
              </button>
              {info.mapLink && (
                <a
                  href={info.mapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-bronze underline truncate flex-1 self-center"
                >
                  View on map
                </a>
              )}
            </div>
            <p className="text-[10px] text-mocha mt-1">
              Helps our rider find you faster
            </p>
          </div>

          <FormField
            label="Order Notes (Optional)"
            value={info.notes || ''}
            onChange={(v) => setInfo({ ...info, notes: v })}
            error={errors.notes}
            placeholder="Any special instructions..."
            multiline
          />
        </div>

        <div className="bg-white ring-1 ring-stone/70 rounded-xl p-4 my-6 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-mocha">Subtotal ({itemCount} items)</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-mocha">Delivery</span>
            <span>
              {deliveryFee === 0 ? (
                <span className="text-[#2d6a4f]">FREE</span>
              ) : (
                formatPrice(deliveryFee)
              )}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-mocha">Payment</span>
            <span className="inline-flex items-center gap-1.5">
              <Banknote size={14} className="text-[#2d6a4f]" aria-hidden="true" />
              Cash on delivery
            </span>
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-stone">
            <span className="text-xs tracking-[0.2em] uppercase">Order Total</span>
            <span className="font-serif text-xl">{formatPrice(grandTotal)}</span>
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full rounded-full bg-charcoal text-cream py-4 text-xs font-medium tracking-[0.2em] uppercase flex items-center justify-center gap-2 hover:bg-bronze transition-colors disabled:opacity-50"
        >
          <Package size={14} />
          {submitting ? 'Placing Order...' : 'Place Order'}
        </button>
        <p className="text-[11px] text-mocha text-center mt-3">
          We&apos;ll contact you on your phone shortly to confirm
        </p>
        <p className="text-[11px] text-mocha/80 text-center mt-1.5">
          By placing this order you agree to our{' '}
          <a
            href="/return-policy"
            target="_blank"
            rel="noopener noreferrer"
            className="text-bronze hover:text-charcoal underline underline-offset-2"
          >
            7-day Return Policy
          </a>
          .
        </p>
      </div>
    </Modal>
  );
}

interface FormFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string;
  type?: string;
  multiline?: boolean;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
}

function FormField({
  label,
  value,
  onChange,
  placeholder,
  error,
  type = 'text',
  multiline,
  autoComplete,
  inputMode,
}: FormFieldProps) {
  // Ties the label (and any error) to the field for screen readers.
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} className="text-[10px] tracking-[0.3em] uppercase text-mocha mb-2 block">
        {label}
      </label>
      {multiline ? (
        <textarea
          id={id}
          autoComplete={autoComplete}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="input-field min-h-[80px] resize-none"
        />
      ) : (
        <input
          id={id}
          type={type}
          autoComplete={autoComplete}
          inputMode={inputMode}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="input-field"
        />
      )}
      {error && <div id={errorId} className="text-xs text-[#b23a3a] mt-1">{error}</div>}
    </div>
  );
}
