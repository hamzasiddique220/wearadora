'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useVisibleProductsData, useSiteSettingsData } from '@/lib/stores/data';
import { getProductType } from '@/lib/constants';
import { canonicalHref } from '@/lib/footwearCategories';
import { categoryHrefFor } from '@/lib/collections';
import { productHandle } from '@/lib/utils';
import { Product, HeroSlideOverride } from '@/types';

interface Slide {
  image: string;
  eyebrow: string;
  title: string;
  italic: string;
  tail: string;
  description: string;
  primary: { label: string; href: string };
  secondary: { label: string; href: string };
  kind: 'shoe' | 'jewel';
}

/** Enough to feel alive without turning the hero into a catalogue. */
const MAX_SLIDES = 6;
const AUTOPLAY_MS = 6000;

function overrideToSlide(o: HeroSlideOverride): Slide {
  return {
    image: o.image,
    eyebrow: o.eyebrow,
    title: o.title,
    italic: o.italic,
    tail: o.tail || '',
    description: o.description,
    // Slides saved in Firestore may still point at the old /slippers path.
    primary: { label: o.primaryLabel, href: canonicalHref(o.primaryHref) },
    secondary: { label: o.secondaryLabel, href: canonicalHref(o.secondaryHref) },
    kind: o.kind,
  };
}

function buildSlideFromProduct(p: Product, img: string): Slide {
  const productType = p.productType || getProductType(p.category as string);
  const words = p.name.split(' ');
  const italic = words.length > 1 ? words[words.length - 1] : '';
  const title = words.length > 1 ? words.slice(0, -1).join(' ') : p.name;

  return {
    image: img,
    eyebrow: String(p.category),
    title,
    italic: italic || String(p.category),
    tail: '',
    description:
      p.description ||
      (productType === 'watches'
        ? 'Explore our premium ladies watches, chosen to finish every look.'
        : `Explore our ${p.category.toString().toLowerCase()} collection — handcrafted for moments that matter.`),
    primary: { label: 'Shop Now', href: `/product/${productHandle(p)}` },
    secondary: {
      label: 'View Category',
      href: categoryHrefFor(productType, p.category as string),
    },
    kind: productType === 'jewelry' ? 'jewel' : 'shoe',
  };
}

/** The bundled cut-out PNGs (transparent background) are shown whole; every
 *  uploaded photo is its own frame: never cropped, and as tall or wide as fits,
 *  since uploads come in every shape. */
const isCutout = (src: string) => src.startsWith('/images/') && /\.png(\?|$)/i.test(src);

/** Product descriptions are written in markdown; the hero shows plain text. */
const plainText = (text: string) =>
  text.replace(/[*_#`~>]+/g, '').replace(/\s+/g, ' ').trim();

/**
 * Home hero: copy on the left, one tall framed photo on the right, cross-
 * fading between up to six slides. Deliberately calm — no 3D tilt or drag —
 * so it reads as premium and costs almost nothing on a phone.
 */
export default function Hero() {
  const { products } = useVisibleProductsData();
  const { settings } = useSiteSettingsData();
  const jewelryEnabled = settings.jewelryEnabled === true;
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  const fallbackSlides = useMemo<Slide[]>(
    () =>
      settings.heroSlides
        .filter((s) => jewelryEnabled || s.kind !== 'jewel')
        .map(overrideToSlide),
    [settings.heroSlides, jewelryEnabled]
  );

  const slides = useMemo<Slide[]>(() => {
    const productSlides: Slide[] = [];
    for (const p of products) {
      for (const img of (p.slideImages || []).filter(Boolean)) {
        productSlides.push(buildSlideFromProduct(p, img));
      }
    }
    const list =
      productSlides.length === 0
        ? fallbackSlides
        : productSlides.length < 2
          ? [...productSlides, ...fallbackSlides]
          : productSlides;
    return list.slice(0, MAX_SLIDES);
  }, [products, fallbackSlides]);

  const count = slides.length;
  const next = useCallback(() => setCurrent((c) => (c + 1) % count), [count]);
  const prev = useCallback(() => setCurrent((c) => (c - 1 + count) % count), [count]);

  useEffect(() => {
    if (current >= count) setCurrent(0);
  }, [count, current]);

  useEffect(() => {
    if (paused || count <= 1) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(next, AUTOPLAY_MS);
    return () => clearInterval(timer);
  }, [next, paused, count]);

  if (count === 0) return null;
  const slide = slides[current] ?? slides[0];

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured products"
      className="relative bg-cream border-b border-stone/60"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-10 pt-4 pb-8 md:py-12 grid md:grid-cols-12 gap-6 md:gap-12 items-center">
        {/* Photo — first on mobile, right on desktop */}
        <div className="order-1 md:order-2 md:col-span-7">
          <div className="relative aspect-[4/5] sm:aspect-[4/3] md:aspect-auto md:h-[min(74vh,660px)]">
            {slides.map((s, i) => {
              // Only the visible slide and the next one are in the DOM.
              const isActive = i === current;
              const isNext = count > 1 && i === (current + 1) % count;
              if (!isActive && !isNext) return null;
              const cutout = isCutout(s.image);
              return (
                <div
                  key={`${s.image}-${i}`}
                  aria-hidden={!isActive}
                  className={`absolute inset-0 flex items-center justify-center transition-opacity duration-[900ms] ease-in-out ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  } ${cutout ? 'overflow-hidden rounded-2xl bg-[radial-gradient(ellipse_at_center,#f3ece1_0%,#e8ddc7_70%)]' : ''}`}
                >
                  <Image
                    src={s.image}
                    alt={isActive ? `${s.title} ${s.italic}` : ''}
                    // Placeholder size only: the CSS keeps the photo's real shape.
                    {...(cutout ? { fill: true } : { width: 1200, height: 1200 })}
                    priority={i === 0}
                    fetchPriority={i === 0 ? 'high' : 'auto'}
                    sizes="(min-width: 768px) 58vw, 100vw"
                    className={
                      cutout
                        ? 'object-contain p-6 md:p-10 drop-shadow-[0_24px_36px_rgba(26,22,20,0.28)]'
                        : 'h-auto w-auto max-h-full max-w-full rounded-2xl shadow-[0_30px_60px_-35px_rgba(26,22,20,0.55)]'
                    }
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Copy */}
        <div className="order-2 md:order-1 md:col-span-5">
          <div key={`text-${current}`} className="animate-in">
            <span className="text-[11px] tracking-[0.3em] uppercase text-bronze-ink font-medium">
              {slide.eyebrow.replace(/^✦\s*/, '')}
            </span>
            {/* H2, not H1 — the page H1 is the brand heading in HomeIntro. */}
            <h2 className="font-serif text-[30px] sm:text-[40px] lg:text-[54px] leading-[1.06] font-light text-charcoal mt-3 mb-4 line-clamp-3 text-balance">
              {slide.title} <span className="font-italic-serif text-bronze">{slide.italic}</span>
              {slide.tail ? ` ${slide.tail}` : ''}
            </h2>
            <p className="text-mocha text-[14px] md:text-base leading-relaxed max-w-md line-clamp-3 mb-6 md:mb-8">
              {plainText(slide.description)}
            </p>
            <div className="flex gap-3 flex-wrap">
              <Link href={slide.primary.href} className="hero-cta group inline-flex items-center gap-3">
                {slide.primary.label}
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </Link>
              <Link href={slide.secondary.href} className="hero-cta hero-cta--outline">
                {slide.secondary.label}
              </Link>
            </div>
          </div>

          {count > 1 && (
            <div className="mt-8 md:mt-12 flex items-center gap-4">
              <button
                onClick={prev}
                aria-label="Previous slide"
                className="w-10 h-10 rounded-full border border-stone flex items-center justify-center text-charcoal hover:bg-charcoal hover:text-cream hover:border-charcoal transition-colors"
              >
                <ChevronLeft size={18} />
              </button>
              <div className="flex items-center gap-1.5" role="group" aria-label="Choose slide">
                {slides.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrent(i)}
                    aria-label={`Show slide ${i + 1} of ${count}`}
                    aria-current={i === current}
                    className={`h-[3px] rounded-full transition-all duration-500 ${
                      i === current ? 'w-8 bg-charcoal' : 'w-4 bg-charcoal/25 hover:bg-charcoal/50'
                    }`}
                  />
                ))}
              </div>
              <button
                onClick={next}
                aria-label="Next slide"
                className="w-10 h-10 rounded-full border border-stone flex items-center justify-center text-charcoal hover:bg-charcoal hover:text-cream hover:border-charcoal transition-colors"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
