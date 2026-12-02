/** Shoe size guide. Same figures as the poster in public/images/size-guide.webp:
 *  change both together. US sizes are women's; Dubai shops use EU sizes. */
export const SIZE_CHART = [
  { pk: 5, us: 5, eu: 35, cm: 22 },
  { pk: 6, us: 6, eu: 36, cm: 22.5 },
  { pk: 7, us: 6.5, eu: 37, cm: 23 },
  { pk: 8, us: 7.5, eu: 38, cm: 23.5 },
  { pk: 9, us: 8.5, eu: 39, cm: 24 },
  { pk: 10, us: 9, eu: 40, cm: 24.5 },
  { pk: 11, us: 10, eu: 41, cm: 25 },
  { pk: 12, us: 11, eu: 42, cm: 25.5 },
] as const;

/** "US 7.5 · Dubai / EU 38 · 23.5 cm" for a Pakistani size, if it is in the chart. */
export function sizeConversion(pk: number): string | undefined {
  const row = SIZE_CHART.find((r) => r.pk === pk);
  return row && `US ${row.us} · Dubai / EU ${row.eu} · ${row.cm.toFixed(1)} cm foot`;
}

export const MEASURE_STEPS = [
  'Place your foot on a paper.',
  'Mark the longest point, heel to toe.',
  'Measure the length in centimeters (cm).',
] as const;

export const SIZE_TIPS = [
  'Measure your foot in the evening for best results.',
  'Wear the socks you usually wear.',
  'If between sizes, choose the larger size.',
] as const;

export const SIZE_FAQ = {
  question: 'How do I choose the right shoe size?',
  answer:
    'Measure your foot from heel to longest toe in centimeters and match it to our size guide. For example, a 23.5 cm foot is Pakistani size 8 (US 7.5, Dubai / EU 38). If you are between two sizes, choose the larger one.',
};
