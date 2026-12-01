'use client';

import { useState, useEffect, useMemo, useRef, useDeferredValue } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Menu,
  Search,
  Heart,
  ShoppingBag,
  X,
  ChevronDown,
  MessageCircle,
} from 'lucide-react';
import { useCartStore } from '@/lib/stores/cart';
import { useWishlistStore } from '@/lib/stores/wishlist';
import { useVisibleProductsData, useSiteSettingsData } from '@/lib/stores/data';
import { STORE_CONFIG } from '@/lib/constants';
import { formatPrice, productHandle } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { JEWELRY_CATEGORY_DEFS, jewelryCategoryHref } from '@/lib/categories';
import {
  SHOES_BEST_SELLERS_PATH,
  SLIPPERS_CATEGORY_DEFS,
  slippersCategoryHref,
} from '@/lib/footwearCategories';
import { WATCHES_BASE } from '@/lib/collections';

interface NavLink {
  href: string;
  label: string;
  /** Category links shown in the desktop dropdown and mobile drawer. */
  children?: { href: string; label: string }[];
}

interface HeaderProps {
  /**
   * Server-fetched jewelryEnabled — used as the source of truth until the
   * client-side data store finishes hydrating, so /jewelry links render in
   * the initial HTML (SEO + no post-hydration flicker).
   */
  initialJewelryEnabled?: boolean;
}

export default function Header({ initialJewelryEnabled = false }: HeaderProps) {
  const [mobileMenu, setMobileMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const pathname = usePathname();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const cartCount = useCartStore((state) => state.getCount());
  const wishlistCount = useWishlistStore((state) => state.items.length);
  const { products, jewelryEnabled: storeJewelryEnabled } =
    useVisibleProductsData();
  const { loading: settingsLoading } = useSiteSettingsData();
  // Prefer the server-fetched value until the client store has loaded — this
  // keeps SSR and first client render identical (no hydration mismatch).
  const jewelryEnabled = settingsLoading
    ? initialJewelryEnabled
    : storeJewelryEnabled;
  const deferredQuery = useDeferredValue(searchQuery);

  useEffect(() => {
    if (searchOpen) {
      inputRef.current?.focus();
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [searchOpen]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && searchOpen) setSearchOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [searchOpen]);

  const searchResults = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.category && String(p.category).toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [deferredQuery, products]);

  if (pathname?.startsWith('/admin')) return null;

  const navLinks: NavLink[] = [
    { href: '/', label: 'Home' },
    {
      href: '/shoes',
      label: 'Shoes',
      children: [
        { href: '/shoes', label: 'All shoes' },
        { href: SHOES_BEST_SELLERS_PATH, label: 'Best sellers' },
        ...SLIPPERS_CATEGORY_DEFS.map((d) => ({ href: `/shoes/${d.slug}`, label: d.plural })),
      ],
    },
    ...(jewelryEnabled
      ? [
          {
            // Short label keeps the nav on one line from 768px up; the SEO
            // phrase "artificial jewellery" lives in the /jewelry H1.
            href: '/jewelry',
            label: 'Jewellery',
            children: [
              { href: '/jewelry', label: 'All jewellery' },
              ...JEWELRY_CATEGORY_DEFS.map((d) => ({ href: `/jewelry/${d.slug}`, label: d.plural })),
            ],
          },
        ]
      : []),
    { href: WATCHES_BASE, label: 'Watches' },
    { href: '/blog', label: 'Journal' },
    { href: '/about', label: 'About' },
  ];

  const isActive = (href: string) =>
    pathname === href || (href !== '/' && !!pathname?.startsWith(href + '/'));

  // Real links to the canonical /jewelry/[category] & /shoes/[category]
  // SEO pages — not /shop?category=, which a crawler never sees since these
  // used to render as onClick buttons rather than <Link>s.
  const quickLinks = [
    { label: 'Slides', href: slippersCategoryHref('Slides') },
    { label: 'Heels', href: slippersCategoryHref('Heels') },
    { label: 'Sandal', href: slippersCategoryHref('Sandal') },
    ...(jewelryEnabled
      ? [
          { label: 'Necklace', href: jewelryCategoryHref('Necklace') },
          { label: 'Ring', href: jewelryCategoryHref('Ring') },
          { label: 'Earring', href: jewelryCategoryHref('Earring') },
        ]
      : []),
    { label: 'Watches', href: WATCHES_BASE },
  ];

  const closeAll = () => {
    setSearchOpen(false);
    setMobileMenu(false);
    setSearchQuery('');
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-cream/95 backdrop-blur-md border-b border-stone">
        <div className="max-w-[1400px] mx-auto px-3 sm:px-4 md:px-8 py-3 md:py-4 grid grid-cols-[auto_1fr_auto] lg:grid-cols-3 items-center gap-2 sm:gap-4">
          {/* LEFT — menu toggle (mobile) + brand logo */}
          <div className="flex items-center gap-2 sm:gap-3 justify-self-start min-w-0">
            <button
              // Hamburger up to 1023px; the full nav only fits on one line from 1024px.
              className="lg:hidden p-1 -ml-1 shrink-0"
              onClick={() => setMobileMenu(!mobileMenu)}
              aria-label="Toggle menu"
            >
              <Menu size={22} />
            </button>

            <Link
              href="/"
              className="flex flex-col items-center min-w-0 shrink-0"
              aria-label={`${STORE_CONFIG.name} — ${STORE_CONFIG.tagline}`}
            >
              {/* Wordmark without the baked-in tagline (it was ~4px tall
                  when scaled down); the tagline is real text below. Fixed
                  heights on both → no layout shift. */}
              <Image
                src="/wearadora-wordmark-dark-notag.png"
                alt={STORE_CONFIG.name}
                width={1446}
                height={372}
                // Eager (above the fold) but NOT priority — priority preloads it
                // with fetchpriority=high, competing with the hero LCP image.
                loading="eager"
                sizes="(min-width: 768px) 210px, (min-width: 640px) 170px, 124px"
                className="h-8 sm:h-11 md:h-[54px] w-auto object-contain"
              />
              <span
                aria-hidden="true"
                className="hidden sm:block font-tagline text-[10px] md:text-[11px] leading-[14px] tracking-[0.32em] uppercase text-bronze-ink mt-1 whitespace-nowrap"
              >
                {STORE_CONFIG.tagline}
              </span>
            </Link>
          </div>

          {/* CENTER — primary navigation */}
          <nav className="hidden lg:flex justify-self-center gap-8 text-xs tracking-[0.15em] uppercase">
            {navLinks.map((link) => (
              // Collections open a small dropdown of their categories on
              // hover or keyboard focus.
              <div key={link.href} className="relative group">
                <Link
                  href={link.href}
                  className={cn(
                    'hover:text-bronze transition-colors relative py-1 whitespace-nowrap inline-flex items-center gap-1',
                    isActive(link.href) &&
                      'text-bronze after:absolute after:bottom-0 after:left-0 after:right-0 after:h-px after:bg-bronze'
                  )}
                >
                  {link.label}
                  {link.children && (
                    <ChevronDown size={12} aria-hidden="true" className="transition-transform group-hover:rotate-180" />
                  )}
                </Link>
                {link.children && (
                  <div className="absolute left-1/2 top-full -translate-x-1/2 pt-4 invisible opacity-0 translate-y-1 transition-all duration-200 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:visible group-focus-within:opacity-100 group-focus-within:translate-y-0 z-50">
                    <ul className="min-w-[200px] rounded-xl bg-white p-2 shadow-[0_24px_48px_-20px_rgba(26,22,20,0.35)] ring-1 ring-stone/70 normal-case tracking-normal">
                      {link.children.map((child) => (
                        <li key={child.href}>
                          <Link
                            href={child.href}
                            className={cn(
                              'block rounded-lg px-3 py-2 text-[13px] text-charcoal hover:bg-sand/60 transition-colors',
                              pathname === child.href && 'bg-sand/60 font-medium'
                            )}
                          >
                            {child.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </nav>

          {/* RIGHT — actions */}
          <div className="flex items-center gap-3 sm:gap-4 md:gap-5 justify-self-end">
            <button
              onClick={() => setSearchOpen(true)}
              className="hover:text-bronze transition-colors"
              aria-label="Search"
            >
              <Search size={20} />
            </button>

            <Link
              href="/wishlist"
              aria-label={
                wishlistCount > 0
                  ? `Wishlist, ${wishlistCount} item${wishlistCount === 1 ? '' : 's'}`
                  : 'Wishlist'
              }
              className="relative hover:text-bronze hide-mobile transition-colors"
            >
              <Heart size={20} aria-hidden="true" />
              {wishlistCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 bg-bronze text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center"
                >
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              href="/cart"
              aria-label={
                cartCount > 0
                  ? `Cart, ${cartCount} item${cartCount === 1 ? '' : 's'}`
                  : 'Cart'
              }
              className="relative hover:text-bronze transition-colors"
            >
              <ShoppingBag size={20} aria-hidden="true" />
              {cartCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 bg-bronze text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center"
                >
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>

      </header>

      {/* Mobile drawer — outside <header>, whose backdrop-filter would
          otherwise trap these fixed elements inside the header box. */}
      {mobileMenu && (
        <div className="lg:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Menu">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileMenu(false)}
            className="absolute inset-0 bg-charcoal/45 backdrop-blur-[2px] animate-in"
          />
          <nav className="drawer-in absolute inset-y-0 left-0 w-[86%] max-w-[340px] bg-cream shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-stone">
              <span className="font-serif text-xl">Menu</span>
              <button
                type="button"
                onClick={() => setMobileMenu(false)}
                aria-label="Close menu"
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-sand"
              >
                <X size={18} />
              </button>
            </div>

            <ul className="flex-1 overflow-y-auto px-5 py-3">
              {navLinks.map((link) => (
                <li key={link.href} className="border-b border-stone/70 py-3">
                  <Link
                    href={link.href}
                    onClick={() => setMobileMenu(false)}
                    className={cn(
                      'block font-serif text-lg',
                      isActive(link.href) ? 'text-bronze' : 'text-charcoal'
                    )}
                  >
                    {link.label}
                  </Link>
                  {link.children && (
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {link.children.slice(1).map((child) => (
                        <li key={child.href}>
                          <Link
                            href={child.href}
                            onClick={() => setMobileMenu(false)}
                            className={cn(
                              'inline-block rounded-full px-3 py-1.5 text-[12px] ring-1 transition-colors',
                              pathname === child.href
                                ? 'bg-charcoal text-cream ring-charcoal'
                                : 'bg-white text-charcoal ring-stone'
                            )}
                          >
                            {child.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>

            <div className="border-t border-stone px-5 py-4 space-y-3 text-sm">
              <Link
                href="/wishlist"
                onClick={() => setMobileMenu(false)}
                className="flex items-center gap-2 text-charcoal"
              >
                <Heart size={16} aria-hidden="true" />
                Wishlist {wishlistCount > 0 && `(${wishlistCount})`}
              </Link>
              <a
                href={`https://wa.me/${STORE_CONFIG.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-charcoal"
              >
                <MessageCircle size={16} aria-hidden="true" />
                Order on WhatsApp
              </a>
            </div>
          </nav>
        </div>
      )}

      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-charcoal/40 backdrop-blur-sm flex items-start justify-center p-4 md:p-8 animate-in">
          <div className="bg-cream w-full max-w-2xl mt-12 md:mt-20 shadow-2xl">
            <div className="flex items-center gap-3 p-4 md:p-6 border-b border-stone">
              <Search size={20} className="text-bronze shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={jewelryEnabled ? 'Search jewellery, shoes, watches...' : 'Search shoes, watches...'}
                className="flex-1 bg-transparent outline-none text-base md:text-lg font-serif"
              />
              <button
                onClick={closeAll}
                className="w-8 h-8 flex items-center justify-center hover:bg-sand rounded-full"
                aria-label="Close search"
              >
                <X size={18} />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto">
              {searchQuery.trim() === '' ? (
                <div className="p-6 text-center text-mocha">
                  <div className="text-[10px] tracking-[0.3em] uppercase text-bronze mb-3">
                    ✦ Quick Links
                  </div>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {quickLinks.map((cat) => (
                      <Link
                        key={cat.label}
                        href={cat.href}
                        onClick={closeAll}
                        className="px-4 py-2 border border-stone text-xs tracking-[0.15em] uppercase hover:border-charcoal hover:bg-white transition"
                      >
                        {cat.label}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : searchResults.length === 0 ? (
                <div className="p-10 text-center">
                  <p className="text-mocha">
                    No products match &ldquo;{searchQuery}&rdquo;
                  </p>
                </div>
              ) : (
                <div>
                  {searchResults.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        router.push(`/product/${productHandle(p)}`);
                        closeAll();
                      }}
                      className="w-full flex items-center gap-4 p-4 hover:bg-sand/50 border-b border-stone/50 text-left transition"
                    >
                      <div className="relative w-14 h-14 bg-sand overflow-hidden rounded-lg shrink-0">
                        <Image
                          src={p.image}
                          alt={p.name}
                          fill
                          sizes="56px"
                          className="object-cover object-center"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[9px] tracking-[0.3em] uppercase text-bronze">
                          {p.category}
                        </div>
                        <div className="font-serif text-base truncate">{p.name}</div>
                      </div>
                      <div className="text-sm font-medium shrink-0">
                        {formatPrice(p.price)}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
