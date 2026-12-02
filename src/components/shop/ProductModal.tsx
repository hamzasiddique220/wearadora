'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  X,
  Heart,
  ShoppingBag,
  Star,
  Truck,
  Shield,
  RotateCcw,
  ArrowRight,
  Check,
} from 'lucide-react';
import { Product } from '@/types';
import { useCartStore } from '@/lib/stores/cart';
import { useWishlistStore } from '@/lib/stores/wishlist';
import { useUIStore } from '@/lib/stores/ui';
import { formatPrice, formatSold, productHandle } from '@/lib/utils';
import { sizeConversion } from '@/lib/sizeGuide';
import SizeGuideButton from '@/components/shop/SizeGuideButton';
import { getProductType } from '@/lib/constants';
import { swatchHex } from '@/lib/colors';
import { sizesForColor, stockForVariant, totalVariantStock } from '@/lib/variants';
import Modal from '@/components/ui/Modal';
import { heartBurst } from '@/lib/heartBurst';
import { trackAddToCart } from '@/lib/analytics';

interface ProductModalProps {
  product: Product | null;
  /** Color to open with, e.g. the color of the card that was clicked. */
  initialColor?: string;
  onClose: () => void;
}

export default function ProductModal({ product, initialColor, onClose }: ProductModalProps) {
  const addToCart = useCartStore((state) => state.addItem);
  const toggleWishlist = useWishlistStore((state) => state.toggle);
  const isWishlisted = useWishlistStore((state) =>
    product ? state.isWishlisted(product.id) : false
  );
  const showToast = useUIStore((state) => state.showToast);

  const [selectedSize, setSelectedSize] = useState<number | undefined>(undefined);
  const [selectedColor, setSelectedColor] = useState<string | undefined>(undefined);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    // Default to the first color so sizes are visible immediately, matching
    // the full product page.
    setSelectedSize(undefined);
    setSelectedColor(initialColor ?? product?.colors?.[0]);
    setActiveImage(0);
  }, [product?.id, product?.colors, initialColor]);

  const galleryImages = useMemo(() => {
    if (!product) return [];
    const list = [
      ...(product.images || []),
      ...(product.image ? [product.image] : []),
      ...(product.colorImages ? Object.values(product.colorImages) : []),
    ];
    return Array.from(new Set(list.filter(Boolean)));
  }, [product]);

  const colorImageUrl =
    selectedColor && product?.colorImages
      ? product.colorImages[selectedColor]
      : undefined;

  // When a color with a mapped image is selected, jump the gallery to that image
  useEffect(() => {
    if (!colorImageUrl) return;
    const idx = galleryImages.indexOf(colorImageUrl);
    if (idx >= 0) setActiveImage(idx);
  }, [colorImageUrl, galleryImages]);

  if (!product) return null;

  const productType =
    product.productType || getProductType(product.category as string);
  const isSlippers = productType === 'slippers';
  const hasColors = isSlippers && !!product.colors && product.colors.length > 0;
  const availableSizes = !isSlippers
    ? []
    : hasColors
      ? selectedColor
        ? sizesForColor(product.variantStock, selectedColor)
        : []
      : product.sizes || [];
  const hasSizes = hasColors ? !!selectedColor : availableSizes.length > 0;
  const maxQty = hasColors
    ? selectedColor && selectedSize
      ? stockForVariant(product.variantStock, selectedColor, selectedSize)
      : totalVariantStock(product.variantStock)
    : product.stock;
  const currentImage =
    colorImageUrl || galleryImages[activeImage] || product.image;

  const handleAddToCart = () => {
    if (hasColors && !selectedColor) {
      showToast('Please select a color', 'error');
      return;
    }
    if (hasColors && selectedColor && availableSizes.length === 0) {
      showToast('This color has no sizes available right now', 'error');
      return;
    }
    if (hasSizes && !selectedSize) {
      showToast('Please select a size', 'error');
      return;
    }
    if (hasColors && selectedColor && selectedSize && maxQty === 0) {
      showToast('That size is out of stock', 'error');
      return;
    }
    addToCart(product, {
      selectedSize,
      selectedColor,
    });
    trackAddToCart(product, 1, { size: selectedSize, color: selectedColor });
    const variantText = [
      selectedSize ? `Size ${selectedSize}` : null,
      selectedColor,
    ]
      .filter(Boolean)
      .join(' • ');
    showToast(variantText ? `Added — ${variantText}` : 'Added to bag');
    onClose();
  };

  const handleWishlist = (e: React.MouseEvent) => {
    const added = toggleWishlist(product);
    if (added) heartBurst(e.clientX, e.clientY);
    showToast(added ? 'Added to wishlist' : 'Removed from wishlist');
  };

  return (
    <Modal isOpen={!!product} onClose={onClose} maxWidth="max-w-4xl">
      <div className="grid md:grid-cols-[0.9fr_1.1fr]">
        <div className="relative bg-cream flex flex-col">
          <div className="relative aspect-[4/3] sm:aspect-square flex items-center justify-center">
            <Image
              src={currentImage}
              alt={`${product.name} — handcrafted ${product.category} by Wear Adora`}
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-contain p-4 md:p-6 mix-blend-darken"
            />
            <button
              onClick={onClose}
              className="absolute top-3 right-3 w-9 h-9 bg-white/95 flex items-center justify-center hover:bg-white shadow z-10"
              aria-label="Close"
            >
              <X size={16} />
            </button>
            {product.isNew && (
              <div className="absolute top-3 left-3 bg-bronze text-white text-[9px] tracking-[0.3em] uppercase px-2.5 py-1 z-10">
                New
              </div>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="flex gap-2 p-3 overflow-x-auto scrollbar-hide bg-white/40">
              {galleryImages.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImage(i)}
                  aria-label={`View image ${i + 1}`}
                  className={`relative shrink-0 w-14 h-14 overflow-hidden border transition-all bg-cream ${
                    activeImage === i
                      ? 'border-bronze'
                      : 'border-stone/60 hover:border-stone'
                  }`}
                >
                  <Image
                    src={img}
                    alt=""
                    fill
                    sizes="56px"
                    className="object-contain p-1 mix-blend-darken"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 sm:p-6 md:p-10 overflow-y-auto md:max-h-[90vh]">
          <div className="text-[9px] tracking-[0.35em] md:tracking-[0.4em] uppercase text-bronze mb-2 md:mb-3">
            ✦ {product.category}
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-light mb-3 leading-tight">
            {product.name}
          </h2>

          <div className="flex items-center gap-3 mb-4">
            <div className="flex gap-0.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} size={14} fill="#8b6f47" color="#8b6f47" />
              ))}
            </div>
            <span className="text-xs text-mocha">Premium Quality</span>
            {formatSold(product.soldCount) && (
              <span className="text-xs text-mocha">• {formatSold(product.soldCount)}</span>
            )}
          </div>

          <div className="flex items-baseline gap-2 md:gap-3 mb-5 md:mb-6 flex-wrap">
            <span className="text-2xl sm:text-3xl font-medium">{formatPrice(product.price)}</span>
            {product.originalPrice && product.originalPrice > product.price && (
              <>
                <span className="text-lg text-mocha line-through">
                  {formatPrice(product.originalPrice)}
                </span>
                <span className="bg-[#c94b4b] text-white text-[10px] tracking-[0.2em] uppercase px-2 py-1">
                  Save {Math.round((1 - product.price / product.originalPrice) * 100)}%
                </span>
              </>
            )}
          </div>

          <p className="text-sm text-mocha leading-relaxed mb-6">
            {product.description ||
              'A beautiful handcrafted piece from the Wear Adora collection.'}
          </p>

          {hasColors && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <label className="text-[10px] tracking-[0.3em] uppercase text-mocha">
                  Select Color
                </label>
                {selectedColor && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-charcoal font-medium">
                    <span
                      className="w-3 h-3 rounded-full border border-stone"
                      style={{
                        backgroundColor: swatchHex(selectedColor, product.colorHex),
                      }}
                    />
                    {selectedColor}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {product.colors!.map((color) => {
                  const selected = selectedColor === color;
                  return (
                    <button
                      key={color}
                      onClick={() => {
                        setSelectedColor(color);
                        setSelectedSize(undefined);
                      }}
                      className={`flex items-center gap-2 px-3 py-2 border text-xs transition-all ${
                        selected
                          ? 'bg-charcoal text-cream border-charcoal'
                          : 'bg-white border-stone hover:border-charcoal'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-stone"
                        style={{ backgroundColor: swatchHex(color, product.colorHex) }}
                      />
                      {color}
                      {selected && <Check size={12} />}
                    </button>
                  );
                })}
              </div>
              {selectedColor && (
                <div className="mt-3 inline-flex items-center gap-2 bg-sand/60 border border-stone px-3 py-1.5 text-xs">
                  <span className="text-mocha">Selected:</span>
                  <span
                    className="w-4 h-4 rounded-full border border-stone"
                    style={{
                      backgroundColor: swatchHex(selectedColor, product.colorHex),
                    }}
                  />
                  <span className="font-medium text-charcoal">
                    {selectedColor}
                  </span>
                </div>
              )}
            </div>
          )}

          {isSlippers && (hasColors ? !!selectedColor : availableSizes.length > 0) && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <label className="text-[10px] tracking-[0.3em] uppercase text-mocha">
                  Select Size
                </label>
                <div className="flex items-center gap-3">
                  {selectedSize && (
                    <span className="text-xs text-charcoal">Size {selectedSize}</span>
                  )}
                  <SizeGuideButton />
                </div>
              </div>
              {availableSizes.length === 0 ? (
                <p className="text-xs text-mocha italic">
                  No sizes available for {selectedColor} right now.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {availableSizes.map((size) => {
                    const variantOutOfStock =
                      hasColors &&
                      selectedColor !== undefined &&
                      stockForVariant(product.variantStock, selectedColor, size) === 0;
                    return (
                      <button
                        key={size}
                        disabled={variantOutOfStock}
                        onClick={() => !variantOutOfStock && setSelectedSize(size)}
                        className={`w-12 h-12 border text-sm font-medium transition-all ${
                          variantOutOfStock
                            ? 'opacity-35 cursor-not-allowed line-through bg-sand/40 border-stone'
                            : selectedSize === size
                              ? 'bg-charcoal text-cream border-charcoal'
                              : 'bg-white border-stone hover:border-charcoal'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              )}
              {selectedSize !== undefined && sizeConversion(selectedSize) && (
                <p className="mt-2.5 text-[12px] text-mocha" aria-live="polite">
                  Pakistani size {selectedSize} = {sizeConversion(selectedSize)}
                </p>
              )}
            </div>
          )}

          <div className="space-y-3 mb-6 text-sm">
            <div className="flex items-center justify-between pb-3 border-b border-stone">
              <span className="text-mocha">Availability</span>
              <span
                className={
                  maxQty > 0 ? 'text-[#2d6a4f] font-medium' : 'text-[#c94b4b]'
                }
              >
                {maxQty > 0 ? `✓ In Stock (${maxQty})` : '✗ Out of Stock'}
              </span>
            </div>
            <div className="flex items-center justify-between pb-3 border-b border-stone">
              <span className="text-mocha">Delivery</span>
              <span>2-4 days nationwide</span>
            </div>
          </div>

          <div className="flex gap-3 mb-4">
            <button
              onClick={handleAddToCart}
              disabled={maxQty === 0}
              className="btn-primary flex-1 flex items-center justify-center gap-2"
            >
              <ShoppingBag size={14} /> Add to Bag
            </button>
            <button
              onClick={handleWishlist}
              className="btn-outline px-4"
              aria-label="Wishlist"
            >
              <Heart
                size={16}
                fill={isWishlisted ? '#8b6f47' : 'none'}
                color={isWishlisted ? '#8b6f47' : 'currentColor'}
              />
            </button>
          </div>

          <Link
            href={`/product/${productHandle(product)}${
              selectedColor ? `?color=${encodeURIComponent(selectedColor)}` : ''
            }`}
            onClick={onClose}
            className="flex items-center justify-center gap-2 text-[11px] tracking-[0.25em] uppercase text-bronze hover:text-charcoal border-b border-bronze/40 hover:border-charcoal pb-1 mb-6 w-fit mx-auto transition"
          >
            View Full Details <ArrowRight size={12} />
          </Link>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-stone text-center">
            <div className="flex flex-col items-center gap-1.5">
              <Truck size={18} className="text-bronze" />
              <span className="text-[10px] tracking-[0.2em] uppercase text-mocha">
                Fast Delivery
              </span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <Shield size={18} className="text-bronze" />
              <span className="text-[10px] tracking-[0.2em] uppercase text-mocha">
                Authentic
              </span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <RotateCcw size={18} className="text-bronze" />
              <span className="text-[10px] tracking-[0.2em] uppercase text-mocha">
                Easy Returns
              </span>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
