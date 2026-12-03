import type { ProductType } from '@/types';

/**
 * Customer CALL number (tel: links, schema telephone), available 24/7.
 * WhatsApp uses a separate number — WHATSAPP_PHONE below.
 * Neither is overridable by env (an old NEXT_PUBLIC_WHATSAPP_NUMBER once made
 * links and visible text disagree). Change them here and only here.
 */
export const CONTACT_PHONE = {
  /** wa.me format — digits only, country code, no + */
  digits: '923132166431',
  /** tel: links and schema telephone */
  e164: '+923132166431',
  /** schema.org-friendly dashed form */
  dashed: '+92-313-2166431',
  /** local display */
  display: '0313 2166431',
  /** international display */
  international: '+92 313 2166431',
  availability: 'Available 24/7 on call and WhatsApp',
} as const;

/** Customer WHATSAPP number — every wa.me link and "WhatsApp …" text. */
export const WHATSAPP_PHONE = {
  /** wa.me format — digits only, country code, no + */
  digits: '923111217189',
  /** local display */
  display: '0311 1217189',
  /** international display */
  international: '+92 311 1217189',
} as const;

/**
 * Delivery times, in working days. Every page reads them from here.
 * `sindhPunjab` includes Islamabad. "Rest of Pakistan" is the northern areas, KPK, Balochistan and anywhere else.
 * Urgent (online payment only): Karachi 1, Punjab 2 working days.
 */
export const DELIVERY_TIMES = {
  karachi: { min: 1, max: 2 },
  sindhPunjab: { min: 2, max: 4 },
  restOfPakistan: { min: 4, max: 7 },
  urgent: { karachi: 1, punjab: 2 },
} as const;

const range = (r: { min: number; max: number }) => `${r.min}–${r.max}`;

export const DELIVERY_TEXT = {
  karachi: `${range(DELIVERY_TIMES.karachi)} working days`,
  sindhPunjab: `${range(DELIVERY_TIMES.sindhPunjab)} working days`,
  restOfPakistan: `${range(DELIVERY_TIMES.restOfPakistan)} working days`,
  /** Full sentence fragment for FAQs / footers. */
  summary: `${range(DELIVERY_TIMES.karachi)} working days in Karachi, ${range(DELIVERY_TIMES.sindhPunjab)} in Sindh, Punjab and Islamabad, and ${range(DELIVERY_TIMES.restOfPakistan)} in northern areas and the rest of Pakistan`,
  /** Short nationwide range for tight UI slots (announcement bar, cart). */
  short: `${DELIVERY_TIMES.karachi.min}–${DELIVERY_TIMES.restOfPakistan.max} working days`,
} as const;

/** The same times as a list, for product pages. */
export const DELIVERY_ZONES = [
  { name: 'Karachi', time: DELIVERY_TEXT.karachi },
  { name: 'Sindh, Punjab & Islamabad', time: DELIVERY_TEXT.sindhPunjab },
  { name: 'Northern areas & others', time: DELIVERY_TEXT.restOfPakistan },
] as const;

export const STORE_CONFIG = {
  // Brand name used everywhere in text — page titles, meta tags, structured
  // data, on-site copy. The header/footer logo is a separate design asset
  // (wearadora-wordmark-*.png) and keeps its stylised all-caps "WEARADORA"
  // look regardless of this value.
  name: process.env.NEXT_PUBLIC_STORE_NAME || 'Wear Adora',
  tagline: process.env.NEXT_PUBLIC_STORE_TAGLINE || 'Adorned in Artistry',
  whatsappNumber: WHATSAPP_PHONE.digits,
  whatsappDisplay: WHATSAPP_PHONE.display,
  phoneDisplay: CONTACT_PHONE.display,
  email: 'info@wearadora.com',
  location: 'Karachi, Pakistan',
  deliveryFee: 250,
  freeDeliveryMinTotal: 4500,
  /** Short nationwide range ("1–7 working days"). Prefer DELIVERY_TEXT.summary
   *  wherever there's room for the split by area. */
  deliveryDays: DELIVERY_TEXT.short,
  // KEPT IN SYNC BY HAND with the SITE_URL constant at the top of
  // next.config.mjs (same env var, same fallback, same trailing-slash strip)
  // — that file can't import this module, so a change here needs the same
  // change there or the www→apex redirect and this site's canonical URLs
  // will silently disagree.
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ||
    'https://wearadora.com',
} as const;

export const SOCIAL_LINKS = {
  instagram: 'https://www.instagram.com/wearadora.pk',
  facebook: 'https://www.facebook.com/share/18hu2xPWS8/',
  tiktok: 'https://www.tiktok.com/@wearadora',
} as const;

/** Free delivery is INCLUSIVE: a subtotal of exactly Rs 4,500 ships free.
 *  firestore.rules (feeOk) hardcodes the same 4500 / 250 — the rules tests
 *  import STORE_CONFIG and fail if the two ever drift apart. */
export const getDeliveryFee = (subtotal: number): number =>
  subtotal >= STORE_CONFIG.freeDeliveryMinTotal ? 0 : STORE_CONFIG.deliveryFee;

/**
 * Order limits enforced by firestore.rules (isValidOrder). Checkout and the
 * cart use the same numbers so a valid customer is never blocked by a rule
 * the UI didn't warn about. Change both together; tests cover each limit.
 */
export const ORDER_LIMITS = {
  /** One catalog price lookup per line; Firestore allows 10 per request. */
  maxLines: 10,
  maxQtyPerLine: 99,
  name: { min: 2, max: 100 },
  address: { min: 3, max: 500 },
  city: { min: 2, max: 80 },
  notes: { max: 1000 },
  phone: { min: 10, max: 20 },
} as const;

/** Keep only the characters the order rule accepts in a phone number. */
export const sanitizePhone = (phone: string): string =>
  phone.replace(/[^0-9+ ()-]/g, '').replace(/\s+/g, ' ').trim().slice(0, ORDER_LIMITS.phone.max);

export const JEWELRY_CATEGORIES = [
  'Necklace',
  'Ring',
  'Earring',
  'Bangles',
  'Anklet',
  'Bridal',
] as const;

export const SLIPPERS_CATEGORIES = ['Slides', 'Heels', 'Sandal'] as const;

/** Premium ladies watches. One category for now, listed at /watches. */
export const WATCH_CATEGORIES = ['Watches'] as const;

export const PRODUCT_CATEGORIES = [
  ...JEWELRY_CATEGORIES,
  ...SLIPPERS_CATEGORIES,
  ...WATCH_CATEGORIES,
] as const;

export const SLIPPER_SIZES = [5, 6, 7, 8, 9, 10, 11, 12] as const;

export const DEFAULT_SLIPPER_COLORS = [
  'Black',
  'Gold',
  'Golden',
  'Silver',
  'Beige',
  'Nude',
  'Tan',
  'Ash',
  'Brown',
  'Red',
  'Maroon',
  'White',
] as const;

export const COLOR_HEX: Record<string, string> = {
  Black: '#1a1614',
  Gold: '#d4af37',
  Golden: '#d4af37',
  Silver: '#c0c0c0',
  Beige: '#e8ddc7',
  Nude: '#e3c9b7',
  Tan: '#c9a27d',
  Ash: '#b5b0a8',
  Brown: '#6b4423',
  Red: '#c94b4b',
  Maroon: '#800000',
  White: '#ffffff',
};

/** Where a piece is worn. Set per product in admin; shoppers filter by it. */
export const OCCASIONS = [
  { slug: 'daily', label: 'Daily Wear' },
  { slug: 'party', label: 'Party Wear' },
  { slug: 'wedding', label: 'Wedding Wear' },
  { slug: 'office', label: 'Office Wear' },
  { slug: 'festive', label: 'Eid & Festive' },
] as const;

export const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'shipped',
  'completed',
  'cancelled',
] as const;

export const getProductType = (category?: string): ProductType => {
  if (!category) return 'jewelry';
  const normalized = normalizeCategory(category);
  if ((SLIPPERS_CATEGORIES as readonly string[]).includes(normalized)) return 'slippers';
  if ((WATCH_CATEGORIES as readonly string[]).includes(normalized)) return 'watches';
  return 'jewelry';
};

const CATEGORY_ALIASES: Record<string, string> = {
  // Jewellery variations
  bracelet: 'Bangles',
  bracelets: 'Bangles',
  bangle: 'Bangles',
  bangles: 'Bangles',
  necklace: 'Necklace',
  necklaces: 'Necklace',
  ring: 'Ring',
  rings: 'Ring',
  earring: 'Earring',
  earrings: 'Earring',
  anklet: 'Anklet',
  anklets: 'Anklet',
  bridal: 'Bridal',
  'bridal set': 'Bridal',
  'bridal sets': 'Bridal',
  // Slipper variations
  slide: 'Slides',
  slides: 'Slides',
  slipper: 'Slides',
  slippers: 'Slides',
  khussa: 'Slides',
  khussas: 'Slides',
  heel: 'Heels',
  heels: 'Heels',
  sandal: 'Sandal',
  sandals: 'Sandal',
  // Watch variations
  watch: 'Watches',
  watches: 'Watches',
  'ladies watch': 'Watches',
  'ladies watches': 'Watches',
};

export const normalizeCategory = (category?: string): string => {
  if (!category) return '';
  const trimmed = category.trim();
  if (!trimmed) return '';
  return CATEGORY_ALIASES[trimmed.toLowerCase()] || trimmed;
};
