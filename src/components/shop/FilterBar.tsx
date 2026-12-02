'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, SlidersHorizontal, X } from 'lucide-react';
import type { ProductFiltersState } from '@/hooks/useProductFilters';
import { COLOR_FAMILIES } from '@/lib/colors';
import { LOW_STOCK, occasionLabel, SORT_LABELS, type SortKey } from '@/lib/productFilters';
import { formatPrice } from '@/lib/utils';
import SizeGuideButton from '@/components/shop/SizeGuideButton';

interface FilterBarProps {
  state: ProductFiltersState;
  /** How many products the page is showing right now. */
  total: number;
  /** Adds category, low stock, out of stock and "no occasion set". */
  admin?: boolean;
}

const toggle = <T,>(list: T[], value: T): T[] =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

const priceLabel = (min?: number, max?: number) =>
  min !== undefined && max !== undefined
    ? `${formatPrice(min)} – ${formatPrice(max)}`
    : min !== undefined
      ? `Over ${formatPrice(min)}`
      : `Under ${formatPrice(max!)}`;

/** Filters button, result count, sort menu and the removable chips of every
 *  filter that is on. The choices themselves open in a side panel. */
export default function FilterBar({ state, total, admin = false }: FilterBarProps) {
  const { filters: f, update, clear, activeCount } = state;
  const [open, setOpen] = useState(false);

  const chips: { label: string; remove: () => void }[] = [
    ...f.categories.map((v) => ({
      label: v,
      remove: () => update({ categories: toggle(f.categories, v) }),
    })),
    ...f.occasions.map((v) => ({
      label: occasionLabel(v),
      remove: () => update({ occasions: toggle(f.occasions, v) }),
    })),
    ...f.sizes.map((v) => ({
      label: `Size ${v}`,
      remove: () => update({ sizes: toggle(f.sizes, v) }),
    })),
    ...f.colors.map((v) => ({
      label: v,
      remove: () => update({ colors: toggle(f.colors, v) }),
    })),
    ...f.materials.map((v) => ({
      label: v,
      remove: () => update({ materials: toggle(f.materials, v) }),
    })),
  ];
  if (f.minPrice !== undefined || f.maxPrice !== undefined)
    chips.push({
      label: priceLabel(f.minPrice, f.maxPrice),
      remove: () => update({ minPrice: undefined, maxPrice: undefined }),
    });
  if (f.stock)
    chips.push({
      label: { in: 'In stock', low: 'Low stock', out: 'Out of stock' }[f.stock],
      remove: () => update({ stock: '' }),
    });
  if (f.sale) chips.push({ label: 'On sale', remove: () => update({ sale: false }) });
  if (f.isNew) chips.push({ label: 'New', remove: () => update({ isNew: false }) });
  if (f.best) chips.push({ label: 'Best sellers', remove: () => update({ best: false }) });

  return (
    <div className="mb-5 md:mb-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={open}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-full border border-charcoal bg-charcoal text-cream text-[12px] font-medium tracking-wide hover:bg-bronze hover:border-bronze transition-colors"
          >
            <SlidersHorizontal size={14} aria-hidden="true" />
            Filters
            {activeCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-cream text-charcoal text-[10px] leading-[18px] text-center">
                {activeCount}
              </span>
            )}
          </button>
          <span className="text-[12px] text-mocha whitespace-nowrap" aria-live="polite">
            {total} {total === 1 ? 'product' : 'products'}
          </span>
        </div>

        <select
          value={f.sort}
          onChange={(e) => update({ sort: e.target.value as SortKey })}
          aria-label="Sort products"
          className="h-10 min-w-0 max-w-[46vw] pl-3.5 pr-2 rounded-full border border-stone bg-white text-[12px] text-charcoal cursor-pointer hover:border-charcoal transition-colors"
        >
          {(Object.keys(SORT_LABELS) as SortKey[])
            // The admin list is already newest first by default.
            .filter((k) => !(admin && k === 'newest'))
            .map((k) => (
              <option key={k} value={k}>
                {admin && k === 'featured' ? SORT_LABELS.newest : SORT_LABELS[k]}
              </option>
            ))}
        </select>
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mt-3">
          {chips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.remove}
              aria-label={`Remove filter ${chip.label}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-sand/70 px-3 py-1.5 text-[12px] text-charcoal hover:bg-sand transition-colors"
            >
              {chip.label}
              <X size={12} aria-hidden="true" />
            </button>
          ))}
          <button
            type="button"
            onClick={clear}
            className="px-1 py-1.5 text-[12px] text-bronze-ink underline underline-offset-4 hover:text-charcoal"
          >
            Clear all
          </button>
        </div>
      )}

      {open && <FilterPanel state={state} admin={admin} onClose={() => setOpen(false)} />}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-b border-stone/60 py-5">
      <legend className="float-left w-full mb-3 text-[13px] font-medium text-charcoal">
        {title}
      </legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}

function Option({
  active,
  count,
  onClick,
  children,
}: {
  active: boolean;
  count: number;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={count === 0 && !active}
      onClick={onClick}
      className={`inline-flex items-center gap-2 min-h-[38px] rounded-full border px-3.5 py-1.5 text-[13px] transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
        active
          ? 'bg-charcoal border-charcoal text-cream'
          : 'bg-white border-stone text-charcoal enabled:hover:border-charcoal'
      }`}
    >
      {children}
      <span className={`text-[11px] ${active ? 'text-cream/70' : 'text-mocha'}`}>{count}</span>
    </button>
  );
}

function PriceInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: number;
  onChange: (value?: number) => void;
}) {
  return (
    <label className="flex-1 min-w-0">
      <span className="block text-[11px] text-mocha mb-1">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min="0"
        value={value ?? ''}
        onChange={(e) => {
          const n = parseFloat(e.target.value);
          onChange(Number.isFinite(n) && n >= 0 ? n : undefined);
        }}
        placeholder="Rs."
        // 16px on phones: iOS zooms the page into anything smaller.
        className="w-full h-10 rounded-lg border border-stone bg-white px-3 text-base md:text-sm"
      />
    </label>
  );
}

function FilterPanel({
  state,
  admin,
  onClose,
}: {
  state: ProductFiltersState;
  admin: boolean;
  onClose: () => void;
}) {
  const { filters: f, update, clear, choices, filtered, activeCount } = state;
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
      if (e.key !== 'Tab' || !panelRef.current) return;
      // Keep Tab inside the panel while it covers the page.
      const items = panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input'
      );
      const first = items[0];
      const last = items[items.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === panelRef.current)) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && at === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, []);

  const samePrice = (min?: number, max?: number) => f.minPrice === min && f.maxPrice === max;

  // Portal: a transformed ancestor would otherwise trap `position: fixed`.
  return createPortal(
    <div className="fixed inset-0 z-[90] flex justify-end bg-black/50" onClick={onClose}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Filter products"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[420px] flex-col bg-cream shadow-2xl outline-none"
      >
        <div className="flex items-center justify-between border-b border-stone px-5 py-4">
          <h2 className="font-serif text-2xl text-charcoal">Filters</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="w-10 h-10 -mr-2 flex items-center justify-center hover:text-bronze"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5">
          {admin && choices.categories.length > 1 && (
            <Section title="Category">
              <div className="flex flex-wrap gap-2">
                {choices.categories.map(({ value, count }) => (
                  <Option
                    key={value}
                    active={f.categories.includes(value)}
                    count={count}
                    onClick={() => update({ categories: toggle(f.categories, value) })}
                  >
                    {value}
                  </Option>
                ))}
              </div>
            </Section>
          )}

          {choices.occasions.length > 0 && (
            <Section title="Occasion">
              <div className="flex flex-wrap gap-2">
                {choices.occasions.map(({ value, count }) => (
                  <Option
                    key={value}
                    active={f.occasions.includes(value)}
                    count={count}
                    onClick={() => update({ occasions: toggle(f.occasions, value) })}
                  >
                    {occasionLabel(value)}
                  </Option>
                ))}
              </div>
            </Section>
          )}

          {choices.sizes.length > 0 && (
            <Section title="Shoe size">
              <div className="flex flex-wrap gap-2">
                {choices.sizes.map(({ value, count }) => (
                  <Option
                    key={value}
                    active={f.sizes.includes(value)}
                    count={count}
                    onClick={() => update({ sizes: toggle(f.sizes, value) })}
                  >
                    {value}
                  </Option>
                ))}
              </div>
              {!admin && (
                <div className="mt-3">
                  <SizeGuideButton />
                </div>
              )}
            </Section>
          )}

          {choices.colors.length > 0 && (
            <Section title="Color">
              <div className="flex flex-wrap gap-2">
                {choices.colors.map(({ value, count }) => (
                  <Option
                    key={value}
                    active={f.colors.includes(value)}
                    count={count}
                    onClick={() => update({ colors: toggle(f.colors, value) })}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/15"
                      style={{ backgroundColor: COLOR_FAMILIES[value].hex }}
                      aria-hidden="true"
                    />
                    {value}
                  </Option>
                ))}
              </div>
            </Section>
          )}

          <Section title="Price">
            <div className="flex flex-wrap gap-2 mb-4">
              {choices.prices.map((b) => (
                <Option
                  key={b.label}
                  active={samePrice(b.min, b.max)}
                  count={b.count}
                  onClick={() =>
                    update(
                      samePrice(b.min, b.max)
                        ? { minPrice: undefined, maxPrice: undefined }
                        : { minPrice: b.min, maxPrice: b.max }
                    )
                  }
                >
                  {b.label}
                </Option>
              ))}
            </div>
            <div className="flex gap-3">
              <PriceInput
                label="Lowest price"
                value={f.minPrice}
                onChange={(minPrice) => update({ minPrice })}
              />
              <PriceInput
                label="Highest price"
                value={f.maxPrice}
                onChange={(maxPrice) => update({ maxPrice })}
              />
            </div>
          </Section>

          {choices.materials.length > 0 && (
            <Section title="Material">
              <div className="flex flex-wrap gap-2">
                {choices.materials.map(({ value, count }) => (
                  <Option
                    key={value}
                    active={f.materials.includes(value)}
                    count={count}
                    onClick={() => update({ materials: toggle(f.materials, value) })}
                  >
                    {value}
                  </Option>
                ))}
              </div>
            </Section>
          )}

          <Section title="Offers and availability">
            <div className="flex flex-wrap gap-2">
              <Option
                active={f.stock === 'in'}
                count={choices.inStock}
                onClick={() => update({ stock: f.stock === 'in' ? '' : 'in' })}
              >
                In stock
              </Option>
              {admin && (
                <>
                  <Option
                    active={f.stock === 'low'}
                    count={choices.lowStock}
                    onClick={() => update({ stock: f.stock === 'low' ? '' : 'low' })}
                  >
                    Low stock (1–{LOW_STOCK})
                  </Option>
                  <Option
                    active={f.stock === 'out'}
                    count={choices.outOfStock}
                    onClick={() => update({ stock: f.stock === 'out' ? '' : 'out' })}
                  >
                    Out of stock
                  </Option>
                </>
              )}
              <Option active={f.sale} count={choices.sale} onClick={() => update({ sale: !f.sale })}>
                On sale
              </Option>
              <Option
                active={f.isNew}
                count={choices.isNew}
                onClick={() => update({ isNew: !f.isNew })}
              >
                New
              </Option>
              <Option active={f.best} count={choices.best} onClick={() => update({ best: !f.best })}>
                Best sellers
              </Option>
            </div>
          </Section>
        </div>

        <div className="flex gap-3 border-t border-stone bg-cream px-5 py-4">
          <button
            type="button"
            onClick={clear}
            disabled={activeCount === 0}
            className="h-12 px-5 rounded-full border border-stone text-[13px] text-charcoal hover:border-charcoal transition-colors disabled:opacity-40"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-12 inline-flex items-center justify-center gap-2 rounded-full bg-charcoal text-cream text-[13px] font-medium hover:bg-bronze transition-colors"
          >
            <Check size={15} aria-hidden="true" />
            Show {filtered.length} {filtered.length === 1 ? 'product' : 'products'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
