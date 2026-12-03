import Image from 'next/image';
import type { CategoryDef } from '@/lib/categories';
import CategoryHero from './CategoryHero';

interface CategoryBannerProps {
  def: CategoryDef;
  image: string;
  eyebrow: string;
}

/**
 * Hero for a /jewelry/[category] or /shoes/[category] page — the same split
 * layout as the collection pages (text on cream, image beside it), rendered
 * on the server with no client JS. No CTA: the product grid follows directly.
 */
export default function CategoryBanner({ def, image, eyebrow }: CategoryBannerProps) {
  return (
    <CategoryHero
      eyebrow={eyebrow}
      title={def.h1}
      description={def.intro}
      size="banner"
      media={
        <>
          {/* Product photos are mostly portrait and this panel is wide, so the
              whole photo is shown and a blurred copy fills the sides. */}
          <Image
            src={image}
            alt=""
            aria-hidden="true"
            fill
            sizes="64px"
            className="object-cover scale-110 blur-2xl opacity-70"
          />
          <Image
            src={image}
            alt={def.h1}
            fill
            priority
            fetchPriority="high"
            sizes="(min-width: 768px) 58vw, 100vw"
            className="object-contain object-center"
          />
        </>
      }
    />
  );
}
