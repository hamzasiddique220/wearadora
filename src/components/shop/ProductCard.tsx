'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Heart, Eye, ShoppingBag, ImageOff, Crown } from 'lucide-react';
import { Product } from '@/types';
import { useCartStore } from '@/lib/stores/cart';
import { useWishlistStore } from '@/lib/stores/wishlist';
import { useUIStore } from '@/lib/stores/ui';
import { formatPrice, formatSold, productHandle } from '@/lib/utils';
import { getProductType, COLOR_HEX } from '@/lib/constants';
import { categoryHrefFor } from '@/lib/collections';
import { stockForColor } from '@/lib/variants';
import { heartBurst } from '@/lib/heartBurst';
import { trackAddToCart } from '@/lib/analytics';
import { useRouter } from 'next/navigation';

interface ProductCardProps {
  product: Product;
  /** Card represents only this color of a multi-color product. */
  color?: string;
  onClick: () => void;
  delay?: number;
  /** Card sits on a dark (e.g. charcoal) background — softens its outline there. */
  theme?: 'light' | 'dark';
  /** Set on the first visible row of a grid so its image loads eagerly instead of lazily — avoids delaying LCP when this card, not the page hero, is the largest above-the-fold element. */
  priority?: boolean;
}

const CARD_SIZES =
  '(min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw';

export default function ProductCard({
  product,
  color,
  onClick,
  delay = 0,
  theme = 'light',
  priority = false,
}: ProductCardProps) {
  const isDark = theme === 'dark';
  const router = useRouter();
  const addToCart = useCartStore((state) => state.addItem);
  const toggleWishlist = useWishlistStore((state) => state.toggle);
  const isWishlisted = useWishlistStore((state) => state.isWishlisted(product.id));
  const showToast = useUIStore((state) => state.showToast);
  const [primaryError, setPrimaryError] = useState(false);
  const [hoverError, setHoverError] = useState(false);
  // Most product photos are 3:4 and fill the 4:5 frame with only a sliver
  // trimmed. Wider (landscape) photos would lose their sides, so they are
  // shown whole instead.
  const [primaryWide, setPrimaryWide] = useState(false);
  const [hoverWide, setHoverWide] = useState(false);
  const isWide = (e: React.SyntheticEvent<HTMLImageElement>) =>
    e.currentTarget.naturalWidth > e.currentTarget.naturalHeight;
  const [cardColor, setCardColor] = useState<string | undefined>(color);

  const productType =
    product.productType || getProductType(product.category as string);
  const isSlippers = productType === 'slippers';
  const hasVariants =
    isSlippers &&
    ((product.sizes && product.sizes.length > 0) ||
      (product.colors && product.colors.length > 0));
  const displayName = color ? `${product.name} - ${color}` : product.name;
  const listedStock = color ? stockForColor(product.variantStock, color) : product.stock;
  const outOfStock = listedStock === 0;
  const isBestSeller = !!product.isBestSeller && !outOfStock;

  const colorPreviewImage = cardColor ? product.colorImages?.[cardColor] : undefined;
  const primaryImage =
    colorPreviewImage || (product.images && product.images[0]) || product.image || '';
  const hoverImage =
    !colorPreviewImage && product.images && product.images.length > 1
      ? product.images[1]
      : null;
  const showPlaceholder = primaryError || !primaryImage;

  const hasDiscount =
    typeof product.originalPrice === 'number' &&
    product.originalPrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round((1 - product.price / product.originalPrice!) * 100)
    : 0;
  const hasLowStock = listedStock > 0 && listedStock <= 3;
  const hasColors = isSlippers && !!product.colors && product.colors.length > 0;
  // Sizes are shown only on the product page; the card shows how many sold.
  const soldLabel = formatSold(product.soldCount);

  // Carry a color chosen right on the card into the product page, so sizes
  // are visible immediately there without an extra click.
  const detailHref = cardColor
    ? `/product/${productHandle(product)}?color=${encodeURIComponent(cardColor)}`
    : `/product/${productHandle(product)}`;
  const categoryHref = categoryHrefFor(productType, product.category as string);
  const imageAlt =
    productType === 'watches'
      ? `${displayName}, premium ladies watch by Wear Adora Pakistan`
      : `${displayName} — handcrafted ${product.category} by Wear Adora Pakistan`;

  const handleColorSelect = (e: React.MouseEvent, color: string) => {
    e.preventDefault();
    e.stopPropagation();
    setCardColor((c) => (c === color ? undefined : color));
    setPrimaryError(false);
    setPrimaryWide(false);
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) return;
    if (hasVariants) {
      router.push(detailHref);
      return;
    }
    addToCart(product);
    trackAddToCart(product, 1);
    showToast('Added to bag');
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleWishlist(product);
    if (added) heartBurst(e.clientX, e.clientY);
    showToast(added ? 'Added to wishlist' : 'Removed from wishlist');
  };

  const handleQuickView = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onClick();
  };

  const pill = 'rounded-full px-2.5 py-1 text-[10px] font-medium leading-none tracking-wide';

  return (
    <article
      className="group relative h-full animate-in"
      style={{ animationDelay: `${delay}s` }}
    >
      {/* One bordered box per product. Best sellers swap the hairline for a
          turning gold border; regular cards lift a little on hover. */}
      <div
        className={
          isBestSeller
            ? 'vip-frame h-full'
            : `h-full rounded-xl p-px transition-[transform,box-shadow] duration-500 group-hover:-translate-y-1 group-hover:shadow-[0_24px_44px_-24px_rgba(26,22,20,0.45)] ${
                isDark ? 'bg-white/20' : 'bg-stone'
              }`
        }
      >
        <div className="flex h-full flex-col overflow-hidden rounded-[11px] bg-white">
          <Link
            href={detailHref}
            className="relative block aspect-[4/5] overflow-hidden bg-[#f3eee6]"
          >
            {showPlaceholder ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-mocha/60">
                <ImageOff size={28} strokeWidth={1.2} />
                <span className="text-[11px]">Image unavailable</span>
              </div>
            ) : (
              <>
                <Image
                  src={primaryImage}
                  alt={imageAlt}
                  fill
                  sizes={CARD_SIZES}
                  {...(priority ? { priority: true } : { loading: 'lazy' as const })}
                  onError={() => setPrimaryError(true)}
                  onLoad={(e) => setPrimaryWide(isWide(e))}
                  className={`${primaryWide ? 'object-contain' : 'object-cover'} object-center transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04] ${
                    hoverImage && !hoverError ? 'group-hover:opacity-0' : ''
                  }`}
                />
                {hoverImage && !hoverError && (
                  <Image
                    src={hoverImage}
                    alt=""
                    fill
                    sizes={CARD_SIZES}
                    loading="lazy"
                    onError={() => setHoverError(true)}
                    onLoad={(e) => setHoverWide(isWide(e))}
                    className={`${hoverWide ? 'object-contain' : 'object-cover'} object-center opacity-0 transition-opacity duration-700 group-hover:opacity-100`}
                  />
                )}
              </>
            )}

            {isBestSeller && <span className="vip-shine" aria-hidden="true" />}

            <div className="absolute top-2.5 left-2.5 z-30 flex flex-col items-start gap-1.5">
              {outOfStock ? (
                <span className={`${pill} bg-charcoal text-cream`}>Sold out</span>
              ) : (
                <>
                  {isBestSeller && (
                    <span className={`${pill} vip-badge inline-flex items-center gap-1 shadow-sm`}>
                      <Crown size={11} strokeWidth={2.2} aria-hidden="true" />
                      Best seller
                    </span>
                  )}
                  {hasDiscount && (
                    <span className={`${pill} bg-[#b23a3a] text-white`}>
                      {discountPercent}% off
                    </span>
                  )}
                  {product.isNew && (
                    <span className={`${pill} bg-white/90 text-charcoal backdrop-blur`}>New</span>
                  )}
                </>
              )}
            </div>

            <div className="absolute top-2.5 right-2.5 z-30 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleWishlist}
                className="w-9 h-9 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-sm hover:bg-charcoal hover:text-cream transition-colors"
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                aria-pressed={isWishlisted}
              >
                <Heart
                  size={15}
                  fill={isWishlisted ? '#8b6f47' : 'none'}
                  color={isWishlisted ? '#8b6f47' : 'currentColor'}
                />
              </button>
              <button
                type="button"
                onClick={handleQuickView}
                className="w-9 h-9 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-sm hover:bg-charcoal hover:text-cream transition-all duration-300 opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 focus-visible:opacity-100 focus-visible:translate-x-0"
                aria-label="Quick view"
              >
                <Eye size={15} />
              </button>
            </div>

            <div className="absolute inset-x-2.5 bottom-2.5 z-30 translate-y-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 focus-within:translate-y-0 focus-within:opacity-100">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={outOfStock}
                className="w-full rounded-full bg-charcoal/95 backdrop-blur py-2.5 text-[11px] font-medium tracking-wide text-cream shadow-md inline-flex items-center justify-center gap-1.5 hover:bg-bronze transition-colors disabled:opacity-50"
              >
                <ShoppingBag size={12} />
                {outOfStock ? 'Sold out' : hasVariants ? 'Choose size' : 'Add to bag'}
              </button>
            </div>
          </Link>

          <div
            className={`flex flex-1 flex-col border-t px-3 pt-2.5 pb-3 md:px-3.5 ${
              isBestSeller
                ? 'border-[#b8913f] bg-gradient-to-b from-[#2a221c] to-[#1a1614]'
                : 'border-stone/60'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-0.5">
              <Link
                href={categoryHref}
                onClick={(e) => e.stopPropagation()}
                className={`text-[11px] truncate transition-colors ${
                  isBestSeller ? 'text-[#d9b866] hover:text-[#f1dca6]' : 'text-mocha hover:text-bronze'
                }`}
              >
                {product.category}
              </Link>
              {hasColors && !color && (
                <div className="flex items-center gap-1.5 shrink-0">
                  {product.colors!.slice(0, 5).map((c) => {
                    const selected = cardColor === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        title={c}
                        aria-label={`Preview ${c}`}
                        aria-pressed={selected}
                        onClick={(e) => handleColorSelect(e, c)}
                        // Desktop: hovering a dot previews that color's photo.
                        onMouseEnter={() => {
                          if (cardColor === c) return;
                          setCardColor(c);
                          setPrimaryError(false);
                          setPrimaryWide(false);
                        }}
                        className={`w-4 h-4 rounded-full border transition-transform ${
                          selected
                            ? 'border-charcoal ring-1 ring-offset-1 ring-charcoal scale-110'
                            : 'border-stone hover:scale-110'
                        }`}
                        style={{ backgroundColor: COLOR_HEX[c] || '#ccc' }}
                      />
                    );
                  })}
                  {product.colors!.length > 5 && (
                    <span className="text-[10px] text-mocha self-center">
                      +{product.colors!.length - 5}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* line-clamp sets its own display, so no `block` here. */}
            <Link
              href={detailHref}
              className={`font-serif text-[15px] md:text-base leading-snug line-clamp-2 min-h-[2.6em] transition-colors ${
                isBestSeller ? 'text-cream hover:text-[#f1dca6]' : 'text-charcoal hover:text-bronze'
              }`}
            >
              {displayName}
            </Link>

            {/* Price on the left, sold count on the right — one line. */}
            <div className="mt-auto pt-2 flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-1.5 min-w-0">
                <span
                  className={`font-semibold text-[15px] whitespace-nowrap ${
                    isBestSeller ? 'text-[#f1dca6]' : 'text-charcoal'
                  }`}
                >
                  {formatPrice(product.price)}
                </span>
                {hasDiscount && (
                  <span
                    className={`text-[11px] line-through whitespace-nowrap truncate ${
                      isBestSeller ? 'text-stone/70' : 'text-mocha/80'
                    }`}
                  >
                    {formatPrice(product.originalPrice!)}
                  </span>
                )}
              </div>
              {soldLabel && (
                <span
                  className={`text-[11px] whitespace-nowrap shrink-0 ${
                    isBestSeller ? 'font-medium text-[#e9d39a]' : 'text-mocha'
                  }`}
                >
                  {soldLabel}
                </span>
              )}
            </div>

            {(hasDiscount || hasLowStock) && (
              <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px]">
                {hasDiscount ? (
                  <span className={`font-medium ${isBestSeller ? 'text-[#9fd6b5]' : 'text-[#2d6a4f]'}`}>
                    Save {formatPrice(product.originalPrice! - product.price)}
                  </span>
                ) : (
                  <span />
                )}
                {hasLowStock && (
                  <span className={`font-medium ${isBestSeller ? 'text-[#ffaaaa]' : 'text-[#b23a3a]'}`}>
                    Only {listedStock} left
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
