'use client';

import type { Product } from '@/types';
import { LOW_STOCK } from '@/lib/productFilters';
import { sizeConversion } from '@/lib/sizeGuide';
import { stockForVariant } from '@/lib/variants';
import SizeGuideButton from '@/components/shop/SizeGuideButton';

interface SizePickerProps {
  product: Product;
  sizes: number[];
  /** Set for products that come in colors; stock is then known per size. */
  color?: string;
  selected?: number;
  onSelect: (size: number) => void;
}

/** Size buttons, each with how many pairs are left in the chosen color. */
export default function SizePicker({
  product,
  sizes,
  color,
  selected,
  onSelect,
}: SizePickerProps) {
  const conversion = selected === undefined ? undefined : sizeConversion(selected);

  return (
    <div className="mb-5 md:mb-6">
      <div className="flex items-center justify-between mb-2.5 md:mb-3">
        <span
          id="size-picker-label"
          className="text-[10px] tracking-[0.25em] md:tracking-[0.3em] uppercase text-mocha"
        >
          Select Size
        </span>
        <SizeGuideButton />
      </div>

      {sizes.length === 0 ? (
        <p className="text-xs text-mocha italic">No sizes available for {color} right now.</p>
      ) : (
        <div className="flex flex-wrap gap-2" role="group" aria-labelledby="size-picker-label">
          {sizes.map((size) => {
            // Products without colors only have a total, so no number per size.
            const left = color ? stockForVariant(product.variantStock, color, size) : undefined;
            const soldOut = left === 0;
            const isSelected = selected === size;
            return (
              <button
                key={size}
                type="button"
                disabled={soldOut}
                aria-pressed={isSelected}
                onClick={() => onSelect(size)}
                className={`flex min-w-[62px] flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2 leading-none transition-colors ${
                  soldOut
                    ? 'cursor-not-allowed border-dashed border-stone bg-sand/30 text-mocha/70'
                    : isSelected
                      ? 'border-charcoal bg-charcoal text-cream'
                      : 'border-stone bg-white text-charcoal hover:border-charcoal'
                }`}
              >
                <span className={`text-[15px] font-medium ${soldOut ? 'line-through' : ''}`}>
                  {size}
                </span>
                {left !== undefined && (
                  <span
                    className={`whitespace-nowrap text-[11px] ${
                      soldOut || isSelected
                        ? ''
                        : left <= LOW_STOCK
                          ? 'font-medium text-[#b23a3a]'
                          : 'text-[#2d6a4f]'
                    }`}
                  >
                    {soldOut ? 'Sold out' : `${left} left`}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {conversion && (
        <p className="mt-2.5 text-[12px] text-mocha" aria-live="polite">
          Pakistani size {selected} = {conversion}
        </p>
      )}
    </div>
  );
}
