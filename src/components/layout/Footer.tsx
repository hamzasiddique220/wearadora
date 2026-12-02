'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Instagram, Facebook, Phone, Mail, MapPin } from 'lucide-react';
import { STORE_CONFIG, SOCIAL_LINKS, CONTACT_PHONE, DELIVERY_TEXT } from '@/lib/constants';
import { JEWELRY_CATEGORY_DEFS } from '@/lib/categories';
import SizeGuideButton from '@/components/shop/SizeGuideButton';
import { useSiteSettingsData } from '@/lib/stores/data';
import { trackContact } from '@/lib/analytics';

function TikTokIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5.8 20.1a6.34 6.34 0 0 0 10.86-4.43V8.81a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.84-.24z" />
    </svg>
  );
}

interface FooterProps {
  /**
   * Server-fetched jewelryEnabled — used as the source of truth until the
   * client-side data store finishes hydrating. Mirrors Header's pattern:
   * reads the shared store WITHOUT opening a realtime subscription, since
   * every storefront page already hydrates it once via DataInitializer.
   */
  initialJewelryEnabled?: boolean;
}

export default function Footer({ initialJewelryEnabled = false }: FooterProps) {
  const pathname = usePathname();
  const { settings, loading } = useSiteSettingsData();
  const jewelryEnabled = loading
    ? initialJewelryEnabled
    : settings.jewelryEnabled === true;

  if (pathname?.startsWith('/admin')) return null;

  return (
    <footer className="bg-charcoal text-cream py-12 md:py-16 px-4 sm:px-6 md:px-8 mt-16 md:mt-20 relative overflow-hidden grain">
      <div className="max-w-[1400px] mx-auto grid grid-cols-2 md:grid-cols-5 gap-8 sm:gap-10 relative">
        <div className="col-span-2 md:col-span-1">
          <Link
            href="/"
            aria-label={STORE_CONFIG.name}
            className="inline-block mb-2"
          >
            {/* Wordmark only — the tagline is the real text just below
                (the full PNG repeated it as tiny unreadable text). */}
            <Image
              src="/wearadora-wordmark-light-notag.png"
              alt={STORE_CONFIG.name}
              width={1446}
              height={372}
              className="h-10 sm:h-12 w-auto object-contain"
            />
          </Link>
          <div className="font-tagline text-[10px] tracking-[0.35em] sm:tracking-[0.4em] text-bronze uppercase mb-3 sm:mb-4">
            ✦ {STORE_CONFIG.tagline} ✦
          </div>
          <p className="text-[13px] sm:text-sm text-stone leading-relaxed max-w-md">
            {jewelryEnabled
              ? 'Curated jewellery, artisan footwear and premium watches for those who appreciate timeless elegance.'
              : 'Artisan handcrafted footwear and premium watches for those who appreciate timeless elegance.'}
          </p>
        </div>

        <div>
          <p className="text-xs tracking-[0.3em] uppercase mb-4 text-bronze font-normal">
            Shop
          </p>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/shop" className="hover:text-bronze">
                All Products
              </Link>
            </li>
            <li>
              <Link href="/shoes/slides" className="hover:text-bronze">
                Slides
              </Link>
            </li>
            <li>
              <Link href="/shoes/heels" className="hover:text-bronze">
                Heels
              </Link>
            </li>
            <li>
              <Link href="/shoes/sandals" className="hover:text-bronze">
                Sandals
              </Link>
            </li>
            <li>
              <Link href="/watches" className="hover:text-bronze">
                Watches
              </Link>
            </li>
            {jewelryEnabled &&
              JEWELRY_CATEGORY_DEFS.map((def) => (
                <li key={def.slug}>
                  <Link href={`/jewelry/${def.slug}`} className="hover:text-bronze">
                    {def.plural}
                  </Link>
                </li>
              ))}
          </ul>
        </div>

        <div>
          <p className="text-xs tracking-[0.3em] uppercase mb-4 text-bronze font-normal">
            Help
          </p>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/about" className="hover:text-bronze">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/shipping" className="hover:text-bronze">
                Shipping &amp; Delivery
              </Link>
            </li>
            <li>
              <Link href="/cancel-order" className="hover:text-bronze">
                Cancel Order
              </Link>
            </li>
            <li>
              <Link href="/faq" className="hover:text-bronze">
                FAQs
              </Link>
            </li>
            <li>
              <SizeGuideButton className="no-underline hover:text-bronze">
                Shoe Size Guide
              </SizeGuideButton>
            </li>
            <li>
              <Link href="/return-policy" className="hover:text-bronze">
                Return &amp; Exchange Policy
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-bronze">
                Contact Us
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="hover:text-bronze">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="hover:text-bronze">
                Terms &amp; Conditions
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs tracking-[0.3em] uppercase mb-4 text-bronze font-normal">
            Contact
          </p>
          <ul className="space-y-2 text-sm">
            <li className="flex items-center gap-2">
              <Phone size={14} />
              <a
                href={`tel:${CONTACT_PHONE.e164}`}
                className="hover:text-bronze"
              >
                {STORE_CONFIG.phoneDisplay}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Mail size={14} /> {STORE_CONFIG.email}
            </li>
            <li className="flex items-center gap-2">
              <MapPin size={14} /> {STORE_CONFIG.location}
            </li>
            <li className="text-xs text-stone/80 pt-1 leading-relaxed">
              Delivery {DELIVERY_TEXT.summary} · FREE on orders Rs{' '}
              {STORE_CONFIG.freeDeliveryMinTotal.toLocaleString('en-PK')}+,
              otherwise Rs. {STORE_CONFIG.deliveryFee} · 7-day exchange &amp;
              refund
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs tracking-[0.3em] uppercase mb-4 text-bronze font-normal">
            Follow
          </p>
          <div className="flex gap-3 flex-wrap">
            <a
              href={SOCIAL_LINKS.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="w-10 h-10 border border-stone/30 flex items-center justify-center hover:bg-bronze hover:border-bronze transition-colors"
            >
              <Instagram size={16} />
            </a>
            <a
              href={SOCIAL_LINKS.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="w-10 h-10 border border-stone/30 flex items-center justify-center hover:bg-bronze hover:border-bronze transition-colors"
            >
              <Facebook size={16} />
            </a>
            <a
              href={SOCIAL_LINKS.tiktok}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="TikTok"
              className="w-10 h-10 border border-stone/30 flex items-center justify-center hover:bg-bronze hover:border-bronze transition-colors"
            >
              <TikTokIcon size={16} />
            </a>
            <a
              href={`https://wa.me/${STORE_CONFIG.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackContact('footer_whatsapp')}
              aria-label="WhatsApp"
              className="w-10 h-10 border border-stone/30 flex items-center justify-center hover:bg-bronze hover:border-bronze transition-colors"
            >
              <Phone size={16} />
            </a>
          </div>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto mt-10 md:mt-12 pt-6 md:pt-8 border-t border-stone/20 text-[11px] sm:text-xs text-stone/60 tracking-wider flex justify-between flex-wrap gap-2">
        <span>© 2026 {STORE_CONFIG.name}. All rights reserved.</span>
        <span>Handcrafted in Pakistan</span>
      </div>
    </footer>
  );
}
