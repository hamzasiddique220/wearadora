'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { CustomerOrderView } from '@/types';
import { orderService, OrderRequestError } from '@/lib/services/orders';
import { useUIStore } from '@/lib/stores/ui';
import { STORE_CONFIG } from '@/lib/constants';
import { formatDate, formatPrice } from '@/lib/utils';
import StatusBadge from '@/components/ui/StatusBadge';

const errorMessage = (err: unknown) =>
  err instanceof OrderRequestError ? err.message : 'Something went wrong. Please try again.';

export default function CancelOrderClient() {
  const showToast = useUIStore((state) => state.showToast);

  const [orderId, setOrderId] = useState('');
  const [phone, setPhone] = useState('');
  /** The phone the shown order was found with, reused for cancelling. */
  const [lookupPhone, setLookupPhone] = useState('');
  const [order, setOrder] = useState<CustomerOrderView | null>(null);
  const [error, setError] = useState('');
  const [searching, setSearching] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    // Read from the URL directly so the page does not need a Suspense boundary.
    const id = new URLSearchParams(window.location.search).get('id');
    if (id) setOrderId(id);
  }, []);

  // Removes the cancel button if the window closes while the page is open.
  useEffect(() => {
    if (!order) return;
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, [order]);

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setOrder(null);
    if (!orderId.trim() || phone.replace(/\D/g, '').length < 10) {
      setError('Please enter your Order ID and the phone number used for the order.');
      return;
    }

    setSearching(true);
    try {
      setOrder(await orderService.lookup(orderId.trim(), phone));
      setLookupPhone(phone);
      setNow(Date.now());
    } catch (err) {
      setError(errorMessage(err));
    }
    setSearching(false);
  };

  const handleCancel = async () => {
    if (!order || cancelling) return;
    if (!window.confirm('Are you sure you want to cancel this order?')) return;

    setCancelling(true);
    try {
      setOrder(await orderService.cancelByCustomer(order.orderId, lookupPhone));
      showToast('Your order has been cancelled');
    } catch (err) {
      // Refresh so the page shows why it can no longer be cancelled.
      setOrder(await orderService.lookup(order.orderId, lookupPhone).catch(() => order));
      setNow(Date.now());
      showToast(errorMessage(err), 'error');
    }
    setCancelling(false);
  };

  const cancellable = !!order && order.canCancel && now < order.cancelDeadline;

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-12 md:py-20">
      <div className="text-center mb-8">
        <span className="text-[10px] tracking-[0.4em] uppercase text-bronze-ink">
          ✦ Order Help
        </span>
        <h1 className="font-serif text-4xl md:text-5xl font-light mt-3 mb-3">
          Cancel Your Order
        </h1>
        <p className="text-sm text-mocha leading-relaxed">
          Orders can be cancelled within 3 hours of placing them. After that, your
          order is prepared for dispatch.
        </p>
      </div>

      <form onSubmit={handleSearch} className="bg-white border border-stone p-5 sm:p-6 space-y-4">
        <div>
          <label
            htmlFor="cancel-order-id"
            className="text-[10px] tracking-[0.3em] uppercase text-mocha mb-2 block"
          >
            Order ID
          </label>
          <input
            id="cancel-order-id"
            type="text"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            className="input-field font-mono"
            placeholder="WA-12345678"
            autoComplete="off"
          />
        </div>
        <div>
          <label
            htmlFor="cancel-order-phone"
            className="text-[10px] tracking-[0.3em] uppercase text-mocha mb-2 block"
          >
            Phone Number
          </label>
          <input
            id="cancel-order-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="input-field"
            placeholder="03XX XXXXXXX"
            autoComplete="tel"
          />
        </div>
        {error && (
          <p role="alert" className="text-xs text-[#c94b4b]">
            {error}
          </p>
        )}
        <button type="submit" disabled={searching} className="btn-primary w-full disabled:opacity-50">
          {searching ? 'Finding Order...' : 'Find My Order'}
        </button>
      </form>

      {order && (
        <section aria-live="polite" className="bg-white border border-stone p-5 sm:p-6 mt-5">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="min-w-0">
              <div className="font-mono text-base text-charcoal break-all">{order.orderId}</div>
              <div className="text-xs text-mocha mt-1">{order.dateDisplay}</div>
            </div>
            <StatusBadge status={order.status} />
          </div>

          <div className="border-t border-stone pt-3 space-y-2">
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between gap-3 text-sm">
                <span className="min-w-0">
                  {item.name}
                  {item.selectedColor ? ` - ${item.selectedColor}` : ''}
                  {item.selectedSize ? `, size ${item.selectedSize}` : ''} × {item.quantity}
                </span>
                <span className="shrink-0">{formatPrice(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-stone mt-3 pt-3 flex justify-between font-medium">
            <span>Total</span>
            <span>{formatPrice(order.total)}</span>
          </div>

          <div className="mt-5">
            {order.status === 'cancelled' ? (
              <p className="text-sm text-mocha">This order has been cancelled.</p>
            ) : cancellable ? (
              <>
                <p className="text-xs text-mocha mb-3">
                  You can cancel until{' '}
                  <strong className="text-charcoal">
                    {formatDate(new Date(order.cancelDeadline))}
                  </strong>
                  .
                </p>
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={cancelling}
                  className="w-full border border-[#c94b4b] text-[#c94b4b] py-3 text-xs tracking-[0.2em] uppercase hover:bg-[#c94b4b] hover:text-white transition-colors disabled:opacity-50"
                >
                  {cancelling ? 'Cancelling...' : 'Cancel Order'}
                </button>
              </>
            ) : (
              <p className="text-sm text-mocha">
                This order can no longer be cancelled because the 3-hour window has
                passed or it has already been dispatched. Need help?{' '}
                <a
                  href={`https://wa.me/${STORE_CONFIG.whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-bronze-ink underline underline-offset-2"
                >
                  Contact us on WhatsApp
                </a>
                .
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
