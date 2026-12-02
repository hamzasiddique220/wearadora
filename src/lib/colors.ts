import { COLOR_HEX } from '@/lib/constants';

const UNKNOWN_COLOR = '#cccccc';

/** Everyday color names beyond the preset list. Used both ways: a typed name
 *  finds its hex, and a typed hex finds its closest name. */
const NAMED_COLORS: Record<string, string> = {
  ...COLOR_HEX,
  'Off White': '#f8f5ee',
  Cream: '#f5eedc',
  Champagne: '#f1dcb8',
  Khaki: '#b8a77a',
  Camel: '#b98b56',
  Mustard: '#d9a520',
  Yellow: '#f5d327',
  Orange: '#ee7f2d',
  Rust: '#a9502a',
  Copper: '#b87333',
  Bronze: '#8c6a3f',
  Peach: '#f9c6a5',
  Coral: '#f4806a',
  'Rose Gold': '#c98d86',
  'Blush Pink': '#f1c9c8',
  'Baby Pink': '#f7cfdc',
  Pink: '#ec8fb0',
  'Hot Pink': '#e6398a',
  Magenta: '#c2187f',
  Burgundy: '#5e1426',
  Wine: '#722f37',
  Mehroon: '#800000',
  Plum: '#6b2c5e',
  Purple: '#6f3196',
  Lavender: '#c9b6e4',
  Lilac: '#c8a2c8',
  'Navy Blue': '#16213f',
  Navy: '#16213f',
  'Royal Blue': '#2a4fc1',
  Blue: '#2f6fd0',
  'Sky Blue': '#87c5ea',
  'Powder Blue': '#b4d3e2',
  Turquoise: '#35c4bd',
  Teal: '#0f6f70',
  Mint: '#b2e2c8',
  'Sea Green': '#3a9270',
  'Emerald Green': '#0b6b4a',
  Emerald: '#0b6b4a',
  Green: '#2e7d3c',
  'Bottle Green': '#0c3b2a',
  Olive: '#6f6b2c',
  Grey: '#8a8a8a',
  Gray: '#8a8a8a',
  Charcoal: '#3b3b3d',
  Chocolate: '#452a1c',
  Coffee: '#5a4030',
};

const HEX_BY_LOWER_NAME = new Map(
  Object.entries(NAMED_COLORS).map(([name, hex]) => [name.toLowerCase(), hex])
);

/** "#0B6" → "#00bb66", " 0B6B4A" → "#0b6b4a"; null if it isn't a hex code. */
export function normalizeHex(input: string): string | null {
  const raw = input.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{3}$/.test(raw)) return `#${raw.replace(/./g, '$&$&')}`;
  return /^[0-9a-f]{6}$/.test(raw) ? `#${raw}` : null;
}

export const hexForName = (name: string): string | undefined =>
  HEX_BY_LOWER_NAME.get(name.trim().toLowerCase());

const toRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Closest everyday name for a normalized hex, weighted for how eyes see color. */
export function nameForHex(hex: string): string {
  const [r, g, b] = toRgb(hex);
  let best = '';
  let bestDistance = Infinity;
  for (const [name, candidate] of Object.entries(NAMED_COLORS)) {
    const [cr, cg, cb] = toRgb(candidate);
    const mean = (r + cr) / 2;
    const distance =
      (2 + mean / 256) * (r - cr) ** 2 +
      4 * (g - cg) ** 2 +
      (2 + (255 - mean) / 256) * (b - cb) ** 2;
    if (distance < bestDistance) {
      best = name;
      bestDistance = distance;
    }
  }
  return best;
}

/** Swatch color: the product's own hex first, then the known color names. */
export const swatchHex = (color: string, colorHex?: Record<string, string>): string =>
  colorHex?.[color] || hexForName(color) || UNKNOWN_COLOR;
