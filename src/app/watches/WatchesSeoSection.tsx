import { STORE_CONFIG, DELIVERY_TEXT } from '@/lib/constants';
import { productHandle, formatPrice } from '@/lib/utils';
import type { Product } from '@/types';

interface WatchesSeoSectionProps {
  products: Product[];
}

/**
 * Server-rendered SEO block for /watches: plain-text answers plus ItemList and
 * FAQPage JSON-LD built from the same `faqs` array, so the schema always
 * matches the visible text. It only states facts the store guarantees
 * (delivery, payment, returns), never product specs like water resistance.
 */
export default function WatchesSeoSection({ products }: WatchesSeoSectionProps) {
  const prices = products.map((p) => p.price).filter((n) => n > 0);
  const range =
    prices.length > 0
      ? `${formatPrice(Math.min(...prices))} to ${formatPrice(Math.max(...prices))}`
      : null;
  const freeOver = formatPrice(STORE_CONFIG.freeDeliveryMinTotal);

  const faqs: { question: string; answer: string }[] = [
    ...(range
      ? [
          {
            question: 'What is the price range of ladies watches at Wear Adora?',
            answer: `Ladies watches at Wear Adora currently range from ${range}. Each product page shows the exact price and stock.`,
          },
        ]
      : []),
    {
      question: 'Is cash on delivery available for watches?',
      answer: `Yes, cash on delivery is available across Pakistan. Delivery takes ${DELIVERY_TEXT.summary}, and it is free on orders above ${freeOver}.`,
    },
    {
      question: 'Can I return or exchange a watch?',
      answer:
        'Yes, you can request a return or exchange within 7 days of delivery, as long as the watch is unused and in its original packaging.',
    },
    {
      question: 'Are your watches good for gifting?',
      answer:
        'Yes, our watches are chosen as gifts for birthdays, Eid, anniversaries and weddings. You can add a note at checkout if you would like it delivered to someone else.',
    },
    {
      question: 'How do I care for my watch?',
      answer:
        'Wipe the case and strap with a soft dry cloth, keep perfume and lotion off the strap, and keep it away from water unless the product description says it is water resistant.',
    },
  ];

  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Ladies Watches | Wear Adora',
    numberOfItems: products.length,
    itemListElement: products.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: p.name,
      url: `${STORE_CONFIG.siteUrl}/product/${productHandle(p)}`,
    })),
  };

  const faqPage = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };

  return (
    <section className="max-w-[900px] mx-auto px-4 sm:px-6 md:px-8 pb-16 md:pb-24 pt-4">
      {products.length > 0 && (
        <script
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }}
        />
      )}
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqPage) }}
      />

      <div className="border-t border-stone pt-10 md:pt-14">
        <span className="text-[10px] tracking-[0.35em] uppercase text-bronze">
          ✦ About the Collection
        </span>
        <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-light mt-3 mb-4">
          Premium Ladies Watches, Delivered Across Pakistan
        </h2>
        <p className="text-mocha leading-relaxed text-sm md:text-base">
          Wear Adora&apos;s watch collection brings premium watches for women to
          the same store you know for handcrafted shoes. Each watch is chosen to
          sit as easily with everyday wear as with dawaat and wedding outfits, and
          to make a gift she will actually wear.
          {range ? ` Prices currently range from ${range}.` : ''} We deliver
          nationwide in {DELIVERY_TEXT.summary} with cash on delivery, free delivery
          on orders above {freeOver}, and a 7-day return policy on unused watches
          in their original packaging.
        </p>
      </div>

      <div className="mt-10 md:mt-14">
        <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-light mb-6">
          Frequently Asked Questions
        </h2>
        <dl className="divide-y divide-stone">
          {faqs.map((f) => (
            <div key={f.question} className="py-4 md:py-5">
              <dt className="font-serif text-base md:text-lg text-charcoal mb-1.5">
                {f.question}
              </dt>
              <dd className="text-mocha leading-relaxed text-sm md:text-base">
                {f.answer}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
