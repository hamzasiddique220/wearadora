'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { Ruler, X } from 'lucide-react';
import { MEASURE_STEPS, SIZE_CHART, SIZE_TIPS } from '@/lib/sizeGuide';

interface SizeGuideButtonProps {
  className?: string;
  /** Link text; defaults to a ruler icon and "Size guide". */
  children?: ReactNode;
}

/** A text button that opens the shoe size guide over the current page. */
export default function SizeGuideButton({
  className = 'text-[12px] text-mocha hover:text-bronze',
  children,
}: SizeGuideButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={`inline-flex items-center gap-1.5 underline underline-offset-4 transition-colors ${className}`}
      >
        {children ?? (
          <>
            <Ruler size={13} aria-hidden="true" />
            Size guide
          </>
        )}
      </button>
      {open && <SizeGuideDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function SizeGuideDialog({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    // Restored rather than cleared: the quick view or filter panel may be open
    // underneath and still need the page locked.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // Close only the guide, not the panel it was opened from.
        e.stopImmediatePropagation();
        onCloseRef.current();
      } else if (e.key === 'Tab') {
        // Close is the only control, so focus stays on it.
        e.preventDefault();
        e.stopImmediatePropagation();
        closeRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, []);

  return createPortal(
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 p-3 md:p-6"
      onClick={(e) => {
        // React events bubble through portals; keep them off the opener's parents.
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Shoe size guide"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[min(1080px,125vh)] max-h-[94vh] overflow-y-auto overscroll-contain rounded-2xl bg-cream text-left normal-case tracking-normal shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex h-0 justify-end">
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close size guide"
            className="m-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-charcoal shadow-md hover:bg-charcoal hover:text-cream transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <Image
          src="/images/size-guide.webp"
          alt="Wear Adora shoe size guide: how to measure your foot, and Pakistani sizes 5 to 12 with their US size, Dubai / EU size and foot length"
          width={1800}
          height={1199}
          sizes="(min-width: 1100px) 1080px, 100vw"
          className="block h-auto w-full"
        />

        {/* The poster's print is too small to read on a phone, so the same
            guide follows as text. Larger screens keep it for screen readers. */}
        <div className="p-5 md:sr-only">
          <h2 className="font-serif text-2xl text-charcoal mb-3">Size chart</h2>
          <table className="w-full text-center text-sm">
            <thead className="bg-charcoal text-cream">
              <tr>
                <th scope="col" className="py-2.5 font-medium">Pakistan</th>
                <th scope="col" className="py-2.5 font-medium">US</th>
                <th scope="col" className="py-2.5 font-medium">Dubai / EU</th>
                <th scope="col" className="py-2.5 font-medium">Foot</th>
              </tr>
            </thead>
            <tbody>
              {SIZE_CHART.map((row) => (
                <tr key={row.pk} className="border-b border-stone text-charcoal even:bg-sand/40">
                  <th scope="row" className="py-2.5 font-medium">{row.pk}</th>
                  <td className="py-2.5">{row.us}</td>
                  <td className="py-2.5">{row.eu}</td>
                  <td className="py-2.5">{row.cm.toFixed(1)} cm</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[13px] text-mocha">
            US sizes are women&rsquo;s sizes and vary a little by brand, so go by your foot length.
          </p>

          <h3 className="font-serif text-xl text-charcoal mt-6 mb-2">How to measure your foot</h3>
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-mocha">
            {MEASURE_STEPS.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>

          <h3 className="font-serif text-xl text-charcoal mt-6 mb-2">Quick tips</h3>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-mocha">
            {SIZE_TIPS.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>,
    document.body
  );
}
