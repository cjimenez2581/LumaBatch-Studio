import {
  CurvePoint,
  EditParameters,
  HslChannelKey,
  HslMap,
  PresetCategory,
  PresetDefinition,
} from './types/editor';

export const HSL_CHANNELS: Array<{
  key: HslChannelKey;
  swatch: string;
  centerHue: number;
}> = [
  { key: 'red', swatch: '#E04848', centerHue: 0 },
  { key: 'orange', swatch: '#E58A3C', centerHue: 30 },
  { key: 'yellow', swatch: '#DFC23D', centerHue: 60 },
  { key: 'green', swatch: '#4EB869', centerHue: 120 },
  { key: 'cyan', swatch: '#3CB6C4', centerHue: 185 },
  { key: 'blue', swatch: '#4A7FE0', centerHue: 230 },
  { key: 'purple', swatch: '#8E5CE0', centerHue: 275 },
  { key: 'magenta', swatch: '#D64FA6', centerHue: 320 },
];

export const PRESET_CATEGORIES: Array<{
  id: PresetCategory | 'all';
}> = [
  { id: 'all' },
  { id: 'underwater' },
  { id: 'boudoir' },
  { id: 'film' },
  { id: 'lifestyle' },
  { id: 'wedding' },
  { id: 'night' },
  { id: 'landscape' },
  { id: 'food' },
  { id: 'architecture' },
  { id: 'custom' },
];

export const DEFAULT_TONE_CURVE: CurvePoint[] = [
  { x: 0, y: 0 },
  { x: 64, y: 64 },
  { x: 128, y: 128 },
  { x: 192, y: 192 },
  { x: 255, y: 255 },
];

export function createNeutralHsl(): HslMap {
  return {
    red: { h: 0, s: 0, l: 0 },
    orange: { h: 0, s: 0, l: 0 },
    yellow: { h: 0, s: 0, l: 0 },
    green: { h: 0, s: 0, l: 0 },
    cyan: { h: 0, s: 0, l: 0 },
    blue: { h: 0, s: 0, l: 0 },
    purple: { h: 0, s: 0, l: 0 },
    magenta: { h: 0, s: 0, l: 0 },
  };
}

export function createNeutralParams(): EditParameters {
  return {
    temperature: 0,
    tint: 0,
    exposure: 0,
    contrast: 0,
    highlights: 0,
    shadows: 0,
    whites: 0,
    blacks: 0,
    clarity: 0,
    dehaze: 0,
    vibrance: 0,
    saturation: 0,
    bwEnabled: false,
    bwMixer: { red: 35, green: 45, blue: 20 },
    hsl: createNeutralHsl(),
    toneCurve: DEFAULT_TONE_CURVE.map((p) => ({ ...p })),
    splitToning: {
      highlightHue: 40,
      highlightSat: 0,
      shadowHue: 210,
      shadowSat: 0,
      balance: 0,
    },
    grain: {
      amount: 0,
      size: 20,
      roughness: 20,
    },
    vignette: {
      amount: 0,
      midpoint: 50,
      feather: 65,
    },
  };
}

type DeepPartialParams = Partial<
  Omit<EditParameters, 'hsl' | 'splitToning' | 'grain' | 'vignette' | 'bwMixer'>
> & {
  hsl?: Partial<Record<HslChannelKey, Partial<{ h: number; s: number; l: number }>>>;
  splitToning?: Partial<EditParameters['splitToning']>;
  grain?: Partial<EditParameters['grain']>;
  vignette?: Partial<EditParameters['vignette']>;
  bwMixer?: Partial<EditParameters['bwMixer']>;
};

function defineParams(overrides: DeepPartialParams): EditParameters {
  const base = createNeutralParams();
  const hsl = createNeutralHsl();
  if (overrides.hsl) {
    for (const key of Object.keys(overrides.hsl) as HslChannelKey[]) {
      const ch = overrides.hsl[key];
      if (ch) {
        hsl[key] = {
          h: ch.h ?? 0,
          s: ch.s ?? 0,
          l: ch.l ?? 0,
        };
      }
    }
  }
  return {
    ...base,
    ...overrides,
    hsl,
    bwMixer: { ...base.bwMixer, ...(overrides.bwMixer ?? {}) },
    splitToning: { ...base.splitToning, ...(overrides.splitToning ?? {}) },
    grain: { ...base.grain, ...(overrides.grain ?? {}) },
    vignette: { ...base.vignette, ...(overrides.vignette ?? {}) },
    toneCurve: overrides.toneCurve
      ? overrides.toneCurve.map((p) => ({ ...p }))
      : base.toneCurve,
  };
}

/**
 * Exact mathematical catalog of the 72 curated presets across 9 categories (8 per category).
 * Highlights:
 *  - Category 1 (#1–#8): Underwater spectral red/orange restoration, cold-water kelp & clarity
 *  - Preset #9 (id: boudoir-warm-fine-art): Warm Fine Art / Editorial Boudoir (Exact Reference Specification)
 */
export const BUILT_IN_PRESETS: PresetDefinition[] = [
  // =========================================================================
  // CATEGORY 1: UNDERWATER PHOTOGRAPHY - 8 Presets (#1-#8)
  // =========================================================================
  {
    id: 'uw-shallow-reef',
    number: 1,
    name: 'Shallow Reef',
    subtitle: 'Shallow Reef · 0–5m',
    category: 'underwater',
    description:
      'Restores warm reds and corals lost in shallow water while keeping crisp turquoise clarity and clean skin tones.',
    params: defineParams({
      temperature: 16,
      tint: 10,
      exposure: 0.15,
      contrast: 18,
      highlights: -10,
      shadows: 15,
      clarity: 22,
      dehaze: 22,
      hsl: {
        red: { s: 45, l: 10 },
        orange: { s: 30 },
        yellow: { s: 15 },
        cyan: { s: -18, l: 5 },
        blue: { s: -10 },
      },
      toneCurve: [
        { x: 0, y: 0 },
        { x: 64, y: 58 },
        { x: 128, y: 128 },
        { x: 192, y: 199 },
        { x: 255, y: 255 },
      ],
    }),
  },
  {
    id: 'uw-deep-blue',
    number: 2,
    name: 'Deep Blue / Dive',
    subtitle: 'Deep Blue · 6–20m',
    category: 'underwater',
    description:
      'Compensates heavy red-spectrum attenuation at depth with strong dehaze (+28), clarity (+35), and rich warm recovery.',
    params: defineParams({
      temperature: 28,
      tint: 16,
      exposure: 0.25,
      contrast: 25,
      highlights: -15,
      shadows: 20,
      clarity: 35,
      dehaze: 28,
      hsl: {
        red: { s: 65, l: 15 },
        orange: { s: 40, l: 10 },
        yellow: { s: 20 },
        cyan: { s: -30, l: 18 },
        blue: { s: -20, l: 12 },
      },
      toneCurve: [
        { x: 0, y: 0 },
        { x: 58, y: 50 },
        { x: 128, y: 130 },
        { x: 196, y: 204 },
        { x: 255, y: 255 },
      ],
    }),
  },
  {
    id: 'uw-sunray-light',
    number: 3,
    name: 'Sunray & Light',
    subtitle: 'Sunbeams & Clarity',
    category: 'underwater',
    description:
      'Enhances god rays breaking through the ocean surface with luminous highlights, golden beams, and gentle edge framing.',
    params: defineParams({
      temperature: 14,
      tint: 6,
      exposure: 0.3,
      contrast: 15,
      highlights: 20,
      whites: 15,
      shadows: 10,
      clarity: 25,
      hsl: {
        cyan: { h: 12 },
        yellow: { s: 25, l: 15 },
      },
      vignette: {
        amount: -15,
        midpoint: 48,
        feather: 72,
      },
    }),
  },
  {
    id: 'uw-coral-pop',
    number: 4,
    name: 'Coral Pop',
    subtitle: 'Coral Color Boost',
    category: 'underwater',
    description:
      'Boosts crimson, magenta, and orange coral reefs while moderating cyan and blue water casts.',
    params: defineParams({
      temperature: 12,
      tint: 12,
      contrast: 22,
      shadows: 18,
      clarity: 20,
      vibrance: 28,
      hsl: {
        red: { s: 38, l: 8 },
        orange: { s: 25 },
        yellow: { s: 22 },
        magenta: { s: 35 },
        cyan: { s: -15 },
        blue: { s: -8 },
      },
    }),
  },
  {
    id: 'uw-abyssal-mono',
    number: 5,
    name: 'Abyssal Monochrome',
    subtitle: 'Marine Monochrome',
    category: 'underwater',
    description:
      'Artistic underwater black and white emphasizing silhouettes, surface texture, and deep abyssal blacks.',
    params: defineParams({
      bwEnabled: true,
      bwMixer: { red: 45, green: 35, blue: 20 },
      contrast: 35,
      shadows: -10,
      highlights: 18,
      clarity: 30,
      grain: {
        amount: 18,
        size: 34,
        roughness: 28,
      },
      toneCurve: [
        { x: 0, y: 0 },
        { x: 52, y: 36 },
        { x: 128, y: 126 },
        { x: 198, y: 212 },
        { x: 255, y: 255 },
      ],
    }),
  },
  {
    id: 'uw-tropical-turquoise',
    number: 6,
    name: 'Tropical Lagoon',
    subtitle: 'Crystal Turquoise · Snorkel',
    category: 'underwater',
    description:
      'Caribbean brightness for crystal-clear turquoise water with warm sand, open shadows, and clean cyan tones.',
    params: defineParams({
      temperature: 10,
      tint: 4,
      exposure: 0.2,
      contrast: 12,
      highlights: -8,
      shadows: 20,
      whites: 10,
      clarity: 16,
      dehaze: 14,
      vibrance: 18,
      hsl: {
        orange: { s: 18, l: 8 },
        yellow: { s: 12, l: 6 },
        cyan: { h: -6, s: 16, l: 10 },
        blue: { h: -10, s: 8, l: 8 },
      },
    }),
  },
  {
    id: 'uw-kelp-emerald',
    number: 7,
    name: 'Kelp Forest',
    subtitle: 'Green Water · Cold Dive',
    category: 'underwater',
    description:
      'Neutralizes cold-water green casts using magenta tint (+20), golden kelp accents, and atmospheric dehaze (+26).',
    params: defineParams({
      temperature: 18,
      tint: 20,
      exposure: 0.15,
      contrast: 22,
      highlights: -12,
      shadows: 18,
      clarity: 26,
      dehaze: 26,
      hsl: {
        red: { s: 32, l: 6 },
        orange: { s: 28, l: 8 },
        yellow: { h: -8, s: 22, l: 6 },
        green: { h: 12, s: -26, l: -4 },
        cyan: { s: -14, l: 6 },
      },
    }),
  },
  {
    id: 'uw-wreck-mystery',
    number: 8,
    name: 'Sunken Wreck',
    subtitle: 'Deep Wreck · Dramatic',
    category: 'underwater',
    description:
      'Deep steel-blue contrast with strong dehaze (+32), structural micro-contrast, and immersive vignette for wrecks and pelagics.',
    params: defineParams({
      temperature: 6,
      tint: 8,
      exposure: -0.05,
      contrast: 30,
      highlights: -18,
      shadows: 6,
      blacks: -12,
      clarity: 34,
      dehaze: 32,
      saturation: -12,
      hsl: {
        cyan: { h: 8, s: -22, l: -6 },
        blue: { s: -8, l: -12 },
        orange: { s: 24, l: 4 },
      },
      splitToning: {
        highlightHue: 200,
        highlightSat: 8,
        shadowHue: 215,
        shadowSat: 14,
        balance: -15,
      },
      vignette: {
        amount: -20,
        midpoint: 44,
        feather: 68,
      },
    }),
  },

  // =========================================================================
  // CATEGORY 2: BOUDOIR & INTIMATE PORTRAIT - 8 Presets (#9-#16)
  // =========================================================================
  {
    id: 'boudoir-warm-fine-art',
    number: 9,
    name: 'Warm Fine Art / Editorial Boudoir',
    subtitle: 'Exact Reference Preset',
    category: 'boudoir',
    featured: true,
    description:
      'Warm medium-format analog boudoir aesthetic: creamy highlights, velvety blacks (Y=12), radiant golden skin, and Portra grain.',
    params: defineParams({
      temperature: 14,
      tint: 5,
      exposure: 0.05,
      contrast: -8,
      highlights: -22,
      whites: -15,
      shadows: 14,
      blacks: 8,
      clarity: -10,
      dehaze: -5,
      vibrance: 8,
      saturation: -4,
      toneCurve: [
        { x: 0, y: 12 },
        { x: 50, y: 45 },
        { x: 128, y: 125 },
        { x: 210, y: 195 },
        { x: 255, y: 242 },
      ],
      splitToning: {
        highlightHue: 42,
        highlightSat: 8,
        shadowHue: 32,
        shadowSat: 6,
        balance: 0,
      },
      hsl: {
        orange: { h: 3, s: 5, l: 12 },
        red: { h: 2, s: -4, l: 6 },
        yellow: { s: -12, l: 8 },
        blue: { s: -22 },
        green: { s: -22 },
      },
      grain: {
        amount: 14,
        size: 12,
        roughness: 15,
      },
      vignette: {
        amount: -12,
        midpoint: 45,
        feather: 75,
      },
    }),
  },
  {
    id: 'boudoir-timeless-noir',
    number: 10,
    name: 'Timeless Noir',
    subtitle: 'Boudoir Black & White',
    category: 'boudoir',
    description:
      'Timeless monochrome with smooth skin tones, luminous green channel mix, and delicate matte blacks.',
    params: defineParams({
      bwEnabled: true,
      bwMixer: { red: 40, green: 42, blue: 18 },
      contrast: 14,
      shadows: 12,
      blacks: -5,
      highlights: -10,
      clarity: -5,
      grain: {
        amount: 16,
        size: 18,
        roughness: 20,
      },
      toneCurve: [
        { x: 0, y: 10 },
        { x: 55, y: 50 },
        { x: 128, y: 128 },
        { x: 205, y: 202 },
        { x: 255, y: 248 },
      ],
    }),
  },
  {
    id: 'boudoir-moody-golden',
    number: 11,
    name: 'Moody Golden Hour',
    subtitle: 'Intimate Amber',
    category: 'boudoir',
    description:
      'Enveloping amber warmth in shadows with cinematic contrast and controlled highlights.',
    params: defineParams({
      temperature: 24,
      tint: 6,
      contrast: 12,
      highlights: -15,
      shadows: 10,
      blacks: -8,
      splitToning: {
        highlightHue: 40,
        highlightSat: 6,
        shadowHue: 35,
        shadowSat: 12,
        balance: -10,
      },
      hsl: {
        orange: { s: 8, l: 6 },
        blue: { s: -18 },
      },
      vignette: {
        amount: -14,
        midpoint: 46,
        feather: 72,
      },
    }),
  },
  {
    id: 'boudoir-soft-linen',
    number: 12,
    name: 'Soft Linen / Fine Art Light',
    subtitle: 'Ethereal High-Key',
    category: 'boudoir',
    description:
      'Airy luminosity, soft pastel tones, and delicate diffusion ideal for light linen and window portraits.',
    params: defineParams({
      temperature: 8,
      tint: 4,
      exposure: 0.25,
      contrast: -15,
      highlights: -20,
      shadows: 25,
      clarity: -12,
      vibrance: 4,
      saturation: -6,
      toneCurve: [
        { x: 0, y: 10 },
        { x: 64, y: 70 },
        { x: 128, y: 132 },
        { x: 196, y: 198 },
        { x: 255, y: 248 },
      ],
      hsl: {
        orange: { l: 10 },
        yellow: { s: -15, l: 8 },
      },
    }),
  },
  {
    id: 'boudoir-cinematic-velvet',
    number: 13,
    name: 'Cinematic Velvet',
    subtitle: 'Cool Shadows · Warm Skin',
    category: 'boudoir',
    description:
      'Deep editorial contrast with lifted matte curve, cool velvet-blue shadows, and warm golden skin tones.',
    params: defineParams({
      temperature: 10,
      tint: 2,
      contrast: 18,
      shadows: 5,
      blacks: -12,
      toneCurve: [
        { x: 0, y: 14 },
        { x: 52, y: 44 },
        { x: 128, y: 126 },
        { x: 204, y: 204 },
        { x: 255, y: 246 },
      ],
      splitToning: {
        highlightHue: 38,
        highlightSat: 12,
        shadowHue: 210,
        shadowSat: 10,
        balance: 0,
      },
      grain: {
        amount: 12,
        size: 16,
        roughness: 18,
      },
    }),
  },
  {
    id: 'boudoir-rose-silk',
    number: 14,
    name: 'Rose Silk',
    subtitle: 'Blush Silk · Delicate',
    category: 'boudoir',
    description:
      'Subtle rose tint in highlights, luminous peach skin, velvety blacks (Y=10), and fine optical softness.',
    params: defineParams({
      temperature: 6,
      tint: 8,
      exposure: 0.12,
      contrast: -10,
      highlights: -18,
      shadows: 18,
      clarity: -10,
      vibrance: 6,
      saturation: -6,
      toneCurve: [
        { x: 0, y: 10 },
        { x: 56, y: 54 },
        { x: 128, y: 129 },
        { x: 204, y: 198 },
        { x: 255, y: 246 },
      ],
      splitToning: {
        highlightHue: 348,
        highlightSat: 7,
        shadowHue: 28,
        shadowSat: 5,
        balance: 8,
      },
      hsl: {
        red: { h: -4, s: -6, l: 8 },
        orange: { h: 2, s: 4, l: 10 },
        blue: { s: -24 },
        green: { s: -24 },
      },
      grain: {
        amount: 10,
        size: 12,
        roughness: 14,
      },
    }),
  },
  {
    id: 'boudoir-chiaroscuro-bronze',
    number: 15,
    name: 'Chiaroscuro Bronze',
    subtitle: 'Chiaroscuro · Bronze',
    category: 'boudoir',
    description:
      'Sculptural low-key lighting (-0.22 EV) with warm bronze speculars, deep shadows, and intimate vignetting.',
    params: defineParams({
      temperature: 16,
      tint: 4,
      exposure: -0.22,
      contrast: 20,
      highlights: -16,
      shadows: -12,
      blacks: -10,
      clarity: -4,
      saturation: -8,
      vibrance: 10,
      hsl: {
        orange: { h: -2, s: 12, l: 4 },
        yellow: { s: -14, l: -4 },
        blue: { s: -26, l: -10 },
      },
      splitToning: {
        highlightHue: 38,
        highlightSat: 10,
        shadowHue: 28,
        shadowSat: 8,
        balance: -12,
      },
      vignette: {
        amount: -22,
        midpoint: 42,
        feather: 72,
      },
    }),
  },
  {
    id: 'boudoir-morning-window',
    number: 16,
    name: 'Morning Window',
    subtitle: 'Window Light · Neutral',
    category: 'boudoir',
    description:
      'Clean, creamy morning daylight without heavy yellow cast, open shadows (+20), and soft skin rendering.',
    params: defineParams({
      temperature: 4,
      tint: 2,
      exposure: 0.16,
      contrast: -6,
      highlights: -16,
      shadows: 20,
      whites: -6,
      clarity: -8,
      vibrance: 6,
      saturation: -4,
      hsl: {
        orange: { s: 2, l: 10 },
        yellow: { s: -16, l: 8 },
        blue: { s: -14, l: 6 },
      },
      toneCurve: [
        { x: 0, y: 6 },
        { x: 60, y: 62 },
        { x: 128, y: 130 },
        { x: 202, y: 200 },
        { x: 255, y: 250 },
      ],
    }),
  },

  // =========================================================================
  // CATEGORY 3: FILM & VINTAGE - 8 Presets (#17-#24)
  // =========================================================================
  {
    id: 'film-portra-400',
    number: 17,
    name: 'Portra 400 Classic',
    subtitle: 'Classic 35mm Negative',
    category: 'film',
    description:
      'Faithful color negative film emulation with creamy skin tones, open shadows, and fine 35mm grain.',
    params: defineParams({
      temperature: 8,
      tint: 2,
      contrast: 10,
      highlights: -10,
      shadows: 12,
      vibrance: 6,
      saturation: -6,
      hsl: {
        orange: { h: 2, s: 4, l: 6 },
        green: { h: -6, s: -12 },
        blue: { s: -10, l: 4 },
      },
      toneCurve: [
        { x: 0, y: 8 },
        { x: 60, y: 58 },
        { x: 128, y: 128 },
        { x: 200, y: 202 },
        { x: 255, y: 248 },
      ],
      grain: {
        amount: 18,
        size: 20,
        roughness: 22,
      },
    }),
  },
  {
    id: 'film-kodak-gold',
    number: 18,
    name: 'Kodak Gold Nostalgia',
    subtitle: 'Warm Retro · Rich Grain',
    category: 'film',
    description:
      'Sun-drenched reds and yellows, nostalgic bronze shadows, and dense analog summer grain.',
    params: defineParams({
      temperature: 16,
      tint: 4,
      contrast: 14,
      highlights: -8,
      shadows: 8,
      vibrance: 10,
      hsl: {
        red: { h: 4, s: 14 },
        orange: { s: 16, l: 4 },
        yellow: { h: -4, s: 18, l: 6 },
        blue: { h: -8, s: -14 },
      },
      splitToning: {
        highlightHue: 45,
        highlightSat: 10,
        shadowHue: 32,
        shadowSat: 12,
        balance: -8,
      },
      toneCurve: [
        { x: 0, y: 10 },
        { x: 58, y: 52 },
        { x: 128, y: 129 },
        { x: 198, y: 203 },
        { x: 255, y: 247 },
      ],
      grain: {
        amount: 26,
        size: 28,
        roughness: 32,
      },
    }),
  },
  {
    id: 'film-fuji-astia',
    number: 19,
    name: 'Fuji Astia / Soft Film',
    subtitle: 'Soft Pastel · Cool Greens',
    category: 'film',
    description:
      'Soft slide film aesthetic with delicate skin tones, desaturated pastel greens, cool shadows, and restrained contrast.',
    params: defineParams({
      temperature: -2,
      tint: 4,
      contrast: -10,
      highlights: -12,
      shadows: 14,
      saturation: -6,
      hsl: {
        orange: { s: -4, l: 8 },
        green: { h: 12, s: -18, l: 8 },
        cyan: { h: 6, s: -8, l: 6 },
      },
      splitToning: {
        highlightHue: 38,
        highlightSat: 4,
        shadowHue: 205,
        shadowSat: 8,
        balance: -15,
      },
      grain: {
        amount: 12,
        size: 16,
        roughness: 18,
      },
    }),
  },
  {
    id: 'film-teal-orange',
    number: 20,
    name: 'Cinematic Teal & Orange',
    subtitle: 'Blockbuster Cinema',
    category: 'film',
    description:
      'Cinematic color separation pairing cool teal shadows (205 deg) with warm orange highlights (38 deg) and bold contrast.',
    params: defineParams({
      temperature: 4,
      tint: -2,
      contrast: 24,
      highlights: -10,
      shadows: -6,
      clarity: 14,
      splitToning: {
        highlightHue: 38,
        highlightSat: 16,
        shadowHue: 205,
        shadowSat: 18,
        balance: 0,
      },
      hsl: {
        orange: { h: -3, s: 18, l: 4 },
        yellow: { h: -12, s: -10 },
        cyan: { h: -8, s: 16 },
        blue: { h: -14, s: 14, l: -8 },
      },
      toneCurve: [
        { x: 0, y: 4 },
        { x: 56, y: 44 },
        { x: 128, y: 128 },
        { x: 200, y: 210 },
        { x: 255, y: 252 },
      ],
      vignette: {
        amount: -16,
        midpoint: 48,
        feather: 68,
      },
    }),
  },
  {
    id: 'film-retro-matte-70s',
    number: 21,
    name: 'Retro Matte 70s',
    subtitle: 'Heavy Matte · 70s Sepia',
    category: 'film',
    description:
      'Strong matte tone curve lifting blacks to Y=25, warm sepia patina, vintage desaturation, and coarse film grain.',
    params: defineParams({
      temperature: 18,
      tint: 4,
      contrast: -6,
      highlights: -16,
      shadows: 12,
      saturation: -22,
      toneCurve: [
        { x: 0, y: 25 },
        { x: 58, y: 62 },
        { x: 128, y: 126 },
        { x: 202, y: 196 },
        { x: 255, y: 236 },
      ],
      splitToning: {
        highlightHue: 40,
        highlightSat: 14,
        shadowHue: 30,
        shadowSat: 12,
        balance: 0,
      },
      grain: {
        amount: 30,
        size: 42,
        roughness: 45,
      },
      vignette: {
        amount: -18,
        midpoint: 45,
        feather: 70,
      },
    }),
  },
  {
    id: 'film-cinestill-800t',
    number: 22,
    name: 'CineStill 800T',
    subtitle: 'Tungsten · Night Halation',
    category: 'film',
    description:
      'Tungsten-balanced cinema stock (-14 temp) with cyan-green shadows, warm reddish highlights, and 35mm motion-picture grain.',
    params: defineParams({
      temperature: -14,
      tint: -2,
      contrast: 18,
      highlights: -14,
      shadows: 10,
      blacks: -6,
      clarity: 8,
      hsl: {
        red: { h: 4, s: 20, l: 4 },
        orange: { s: 14 },
        cyan: { h: -10, s: 18 },
        blue: { h: -8, s: 12, l: -8 },
      },
      splitToning: {
        highlightHue: 16,
        highlightSat: 10,
        shadowHue: 196,
        shadowSat: 14,
        balance: -14,
      },
      toneCurve: [
        { x: 0, y: 8 },
        { x: 56, y: 50 },
        { x: 128, y: 128 },
        { x: 202, y: 206 },
        { x: 255, y: 248 },
      ],
      grain: {
        amount: 22,
        size: 24,
        roughness: 28,
      },
    }),
  },
  {
    id: 'film-ilford-hp5',
    number: 23,
    name: 'Ilford HP5 Plus',
    subtitle: 'B&W 400 · Classic Grain',
    category: 'film',
    description:
      'Documentary black-and-white film with wide shadow latitude, rich midtones, and organic silver-halide grain.',
    params: defineParams({
      bwEnabled: true,
      bwMixer: { red: 38, green: 40, blue: 22 },
      contrast: 18,
      highlights: -10,
      shadows: 16,
      blacks: -4,
      clarity: 12,
      toneCurve: [
        { x: 0, y: 10 },
        { x: 56, y: 52 },
        { x: 128, y: 128 },
        { x: 200, y: 204 },
        { x: 255, y: 246 },
      ],
      grain: {
        amount: 24,
        size: 28,
        roughness: 32,
      },
    }),
  },
  {
    id: 'film-kodachrome-64',
    number: 24,
    name: 'Kodachrome 64',
    subtitle: 'Slide Film · Rich Color',
    category: 'film',
    description:
      'Archival slide film aesthetic with rich reds, golden yellows, deep cobalt blues, and crisp blacks.',
    params: defineParams({
      temperature: 6,
      tint: 2,
      contrast: 22,
      highlights: -8,
      shadows: -6,
      blacks: -10,
      clarity: 12,
      vibrance: 14,
      hsl: {
        red: { h: -4, s: 22, l: -4 },
        orange: { s: 12 },
        yellow: { h: -8, s: 16 },
        green: { h: 8, s: -12, l: -6 },
        blue: { h: -6, s: 14, l: -12 },
      },
      toneCurve: [
        { x: 0, y: 2 },
        { x: 58, y: 48 },
        { x: 128, y: 128 },
        { x: 200, y: 208 },
        { x: 255, y: 252 },
      ],
      grain: {
        amount: 14,
        size: 16,
        roughness: 18,
      },
    }),
  },

  // =========================================================================
  // CATEGORY 4: LIFESTYLE & NATURAL LIGHT - 8 Presets (#25-#32)
  // =========================================================================
  {
    id: 'life-natural-daylight',
    number: 25,
    name: 'Natural Daylight',
    subtitle: 'Balanced Natural Light',
    category: 'lifestyle',
    description:
      'Clean, true-to-life natural finish with subtle micro-contrast (+8) and balanced clarity (+12).',
    params: defineParams({
      temperature: 2,
      tint: 0,
      contrast: 8,
      highlights: -6,
      shadows: 6,
      clarity: 12,
      vibrance: 6,
    }),
  },
  {
    id: 'life-warm-sunkissed',
    number: 26,
    name: 'Warm Sun-kissed',
    subtitle: 'Golden Sunlight',
    category: 'lifestyle',
    description:
      'Bathes the scene in late-afternoon golden light with warm highlights (+12) and sunny vibrance (+14).',
    params: defineParams({
      temperature: 12,
      tint: 2,
      exposure: 0.1,
      contrast: 6,
      highlights: 12,
      shadows: 10,
      vibrance: 14,
      splitToning: {
        highlightHue: 44,
        highlightSat: 9,
        shadowHue: 34,
        shadowSat: 4,
        balance: 15,
      },
    }),
  },
  {
    id: 'life-high-key-airy',
    number: 27,
    name: 'High-Key / Bright & Airy',
    subtitle: 'Bright & Airy',
    category: 'lifestyle',
    description:
      'Elevated exposure (+0.35 EV), open shadows (+28), and lifted blacks (+15) for bright, airy interiors.',
    params: defineParams({
      temperature: 4,
      tint: 2,
      exposure: 0.35,
      contrast: -10,
      highlights: -14,
      shadows: 28,
      whites: 8,
      blacks: 15,
      clarity: -4,
      vibrance: 6,
    }),
  },
  {
    id: 'life-dark-moody',
    number: 28,
    name: 'Dark & Moody Interior',
    subtitle: 'Deep Earthy Atmosphere',
    category: 'lifestyle',
    description:
      'Moody underexposure (-0.25 EV), dense shadows, and a muted earthy palette for editorial interiors.',
    params: defineParams({
      temperature: 6,
      tint: 0,
      exposure: -0.25,
      contrast: 18,
      highlights: -15,
      shadows: -10,
      blacks: -8,
      clarity: 10,
      saturation: -10,
      hsl: {
        orange: { s: 8, l: -4 },
        yellow: { h: -10, s: -18, l: -6 },
        green: { h: -14, s: -32, l: -12 },
        blue: { s: -28, l: -10 },
      },
      vignette: {
        amount: -18,
        midpoint: 44,
        feather: 70,
      },
    }),
  },
  {
    id: 'life-matte-mono',
    number: 29,
    name: 'Classic Matte Monochrome',
    subtitle: 'Neutral Matte Monochrome',
    category: 'lifestyle',
    description:
      'Balanced monochrome conversion with softly lifted matte blacks and a whisper-subtle warm tint.',
    params: defineParams({
      bwEnabled: true,
      bwMixer: { red: 36, green: 44, blue: 20 },
      contrast: 8,
      highlights: -8,
      shadows: 10,
      clarity: 4,
      toneCurve: [
        { x: 0, y: 16 },
        { x: 60, y: 58 },
        { x: 128, y: 128 },
        { x: 200, y: 198 },
        { x: 255, y: 244 },
      ],
      splitToning: {
        highlightHue: 40,
        highlightSat: 5,
        shadowHue: 35,
        shadowSat: 4,
        balance: 0,
      },
      grain: {
        amount: 12,
        size: 18,
        roughness: 20,
      },
    }),
  },
  {
    id: 'life-coastal-breeze',
    number: 30,
    name: 'Coastal Breeze',
    subtitle: 'Coastal Breeze · Summer',
    category: 'lifestyle',
    description:
      'Bright summer palette featuring soft aquamarine skies, warm sandy highlights, and relaxed foliage greens.',
    params: defineParams({
      temperature: 6,
      tint: 0,
      exposure: 0.16,
      contrast: 4,
      highlights: -14,
      shadows: 18,
      clarity: 6,
      vibrance: 12,
      saturation: -4,
      hsl: {
        orange: { s: 8, l: 6 },
        green: { h: -10, s: -22, l: 4 },
        cyan: { h: -8, s: 12, l: 8 },
        blue: { h: -12, s: -6, l: 6 },
      },
    }),
  },
  {
    id: 'life-urban-coffee',
    number: 31,
    name: 'Urban Coffee',
    subtitle: 'Neighborhood Cafe · Warm',
    category: 'lifestyle',
    description:
      'Everyday editorial warmth with mocha shadows, gentle matte blacks (Y=10), and calmed blues for cafe scenes.',
    params: defineParams({
      temperature: 10,
      tint: 3,
      contrast: 12,
      highlights: -14,
      shadows: 12,
      clarity: 8,
      saturation: -10,
      vibrance: 8,
      hsl: {
        orange: { s: 8, l: 4 },
        yellow: { h: -8, s: -14 },
        green: { h: -14, s: -26, l: -6 },
        blue: { s: -24, l: -6 },
      },
      toneCurve: [
        { x: 0, y: 10 },
        { x: 58, y: 56 },
        { x: 128, y: 128 },
        { x: 202, y: 200 },
        { x: 255, y: 246 },
      ],
      splitToning: {
        highlightHue: 40,
        highlightSat: 6,
        shadowHue: 32,
        shadowSat: 8,
        balance: -8,
      },
    }),
  },
  {
    id: 'life-clean-documentary',
    number: 32,
    name: 'Clean Documentary',
    subtitle: 'True Documentary · Press',
    category: 'lifestyle',
    description:
      'Honest photojournalistic color with recovered dynamic range (-20 highlights, +18 shadows) and crisp micro-contrast.',
    params: defineParams({
      temperature: 0,
      tint: 0,
      exposure: 0.04,
      contrast: 12,
      highlights: -20,
      shadows: 18,
      whites: 6,
      blacks: -4,
      clarity: 14,
      dehaze: 6,
      vibrance: 8,
    }),
  },

  // =========================================================================
  // CATEGORY 5: WEDDING & EDITORIAL - 8 Presets (#33-#40)
  // =========================================================================
  {
    id: 'wedding-ivory-vows',
    number: 33,
    name: 'Ivory Vows',
    subtitle: 'Bridal Ivory',
    category: 'wedding',
    description:
      'Clean creamy whites, radiant soft skin, open shadows (+18), and a delicate matte curve tailored for ceremonies.',
    params: defineParams({
      temperature: 6,
      tint: 3,
      exposure: 0.15,
      contrast: -6,
      highlights: -18,
      whites: -8,
      shadows: 18,
      blacks: 6,
      clarity: -6,
      vibrance: 8,
      saturation: -4,
      hsl: {
        orange: { h: 2, s: 4, l: 10 },
        yellow: { s: -14, l: 8 },
        green: { h: -8, s: -18, l: 4 },
        blue: { s: -16, l: 6 },
      },
      toneCurve: [
        { x: 0, y: 6 },
        { x: 60, y: 62 },
        { x: 128, y: 130 },
        { x: 202, y: 200 },
        { x: 255, y: 248 },
      ],
      grain: {
        amount: 8,
        size: 14,
        roughness: 16,
      },
    }),
  },
  {
    id: 'wedding-editorial-champagne',
    number: 34,
    name: 'Editorial Champagne',
    subtitle: 'Bridal Magazine · Warm',
    category: 'wedding',
    description:
      'Editorial bridal finish with champagne warmth (+10), rolled-off highlights (-24), and subtle golden split toning.',
    params: defineParams({
      temperature: 10,
      tint: 4,
      exposure: 0.08,
      contrast: 4,
      highlights: -24,
      whites: -10,
      shadows: 14,
      clarity: -4,
      vibrance: 6,
      saturation: -6,
      splitToning: {
        highlightHue: 44,
        highlightSat: 8,
        shadowHue: 36,
        shadowSat: 5,
        balance: 10,
      },
      hsl: {
        orange: { h: 2, s: 6, l: 8 },
        yellow: { s: -10, l: 6 },
        green: { h: -12, s: -24 },
      },
      toneCurve: [
        { x: 0, y: 8 },
        { x: 58, y: 56 },
        { x: 128, y: 128 },
        { x: 205, y: 199 },
        { x: 255, y: 246 },
      ],
      grain: {
        amount: 10,
        size: 14,
        roughness: 18,
      },
    }),
  },
  {
    id: 'wedding-garden-romance',
    number: 35,
    name: 'Garden Romance',
    subtitle: 'Garden Romance · Sage',
    category: 'wedding',
    description:
      'Desaturated olive and sage botanical greens, radiant natural skin, and airy contrast for outdoor weddings.',
    params: defineParams({
      temperature: 8,
      tint: 3,
      exposure: 0.12,
      contrast: -4,
      highlights: -16,
      shadows: 20,
      clarity: -5,
      vibrance: 10,
      saturation: -4,
      hsl: {
        orange: { s: 4, l: 9 },
        yellow: { h: -8, s: -14, l: 6 },
        green: { h: -10, s: -22, l: 2 },
        cyan: { s: -14, l: 6 },
      },
      splitToning: {
        highlightHue: 46,
        highlightSat: 6,
        shadowHue: 150,
        shadowSat: 4,
        balance: 12,
      },
    }),
  },
  {
    id: 'wedding-classic-chapel-bw',
    number: 36,
    name: 'Classic Chapel B&W',
    subtitle: 'Ceremony Monochrome',
    category: 'wedding',
    description:
      'Wide-tonality ceremonial black and white preserving delicate lace detail, elegant contrast, and fine 35mm grain.',
    params: defineParams({
      bwEnabled: true,
      bwMixer: { red: 38, green: 44, blue: 18 },
      exposure: 0.05,
      contrast: 20,
      highlights: -14,
      shadows: 14,
      whites: 6,
      blacks: -6,
      clarity: 8,
      toneCurve: [
        { x: 0, y: 6 },
        { x: 56, y: 50 },
        { x: 128, y: 128 },
        { x: 200, y: 206 },
        { x: 255, y: 250 },
      ],
      grain: {
        amount: 14,
        size: 16,
        roughness: 18,
      },
    }),
  },
  {
    id: 'wedding-golden-reception',
    number: 37,
    name: 'Golden Reception',
    subtitle: 'Candlelight Reception',
    category: 'wedding',
    description:
      'Intimate warmth for candlelight and string-light receptions with highlight recovery (-28) and bronze shadows.',
    params: defineParams({
      temperature: 18,
      tint: 5,
      exposure: 0.05,
      contrast: 10,
      highlights: -28,
      shadows: 16,
      blacks: -4,
      clarity: -4,
      vibrance: 8,
      splitToning: {
        highlightHue: 40,
        highlightSat: 10,
        shadowHue: 30,
        shadowSat: 10,
        balance: -8,
      },
      hsl: {
        orange: { s: 8, l: 6 },
        yellow: { s: -12, l: 4 },
        blue: { s: -20 },
      },
      vignette: {
        amount: -14,
        midpoint: 46,
        feather: 72,
      },
    }),
  },
  {
    id: 'wedding-velvet-twilight',
    number: 38,
    name: 'Velvet Twilight',
    subtitle: 'Blue Hour · Elegant',
    category: 'wedding',
    description:
      'Balances sapphire-blue twilight shadows (215 deg / 10%) with warm skin tones and gentle venue highlights.',
    params: defineParams({
      temperature: -4,
      tint: 4,
      exposure: 0.04,
      contrast: 12,
      highlights: -22,
      shadows: 14,
      blacks: -4,
      clarity: 4,
      vibrance: 8,
      hsl: {
        orange: { s: 8, l: 8 },
        blue: { s: 10, l: -8 },
        green: { s: -20 },
      },
      splitToning: {
        highlightHue: 42,
        highlightSat: 8,
        shadowHue: 215,
        shadowSat: 10,
        balance: -10,
      },
      grain: {
        amount: 10,
        size: 16,
        roughness: 18,
      },
    }),
  },
  {
    id: 'wedding-fine-art-medium',
    number: 39,
    name: 'Fine Art Medium Format',
    subtitle: 'Medium Format · Fuji 400H',
    category: 'wedding',
    description:
      'Hybrid medium-format aesthetic with airy pastel greens, luminous skin, smooth white roll-off, and subtle cyan undertone.',
    params: defineParams({
      temperature: 2,
      tint: 3,
      exposure: 0.2,
      contrast: -8,
      highlights: -22,
      whites: -6,
      shadows: 24,
      clarity: -8,
      saturation: -6,
      vibrance: 8,
      hsl: {
        orange: { s: 2, l: 12 },
        yellow: { s: -16, l: 10 },
        green: { h: 10, s: -20, l: 8 },
        cyan: { s: -8, l: 8 },
      },
      splitToning: {
        highlightHue: 46,
        highlightSat: 5,
        shadowHue: 192,
        shadowSat: 5,
        balance: 6,
      },
      toneCurve: [
        { x: 0, y: 8 },
        { x: 60, y: 64 },
        { x: 128, y: 132 },
        { x: 204, y: 202 },
        { x: 255, y: 250 },
      ],
    }),
  },
  {
    id: 'wedding-tuscany-sun',
    number: 40,
    name: 'Tuscany Sun',
    subtitle: 'Tuscan Sun · Destination',
    category: 'wedding',
    description:
      'Mediterranean warmth for outdoor weddings with soft olive and terracotta tones, golden highlights, and creamy blacks.',
    params: defineParams({
      temperature: 14,
      tint: 4,
      exposure: 0.1,
      contrast: 6,
      highlights: -20,
      shadows: 16,
      clarity: -2,
      vibrance: 10,
      saturation: -4,
      hsl: {
        orange: { h: 2, s: 10, l: 8 },
        yellow: { h: -10, s: -8, l: 4 },
        green: { h: -18, s: -28, l: -4 },
        blue: { s: -18, l: 4 },
      },
      toneCurve: [
        { x: 0, y: 8 },
        { x: 58, y: 56 },
        { x: 128, y: 128 },
        { x: 202, y: 200 },
        { x: 255, y: 248 },
      ],
      splitToning: {
        highlightHue: 42,
        highlightSat: 9,
        shadowHue: 34,
        shadowSat: 6,
        balance: 8,
      },
    }),
  },

  // =========================================================================
  // CATEGORY 6: NIGHT & URBAN NEON - 8 Presets (#41-#48)
  // =========================================================================
  {
    id: 'night-tokyo-neon',
    number: 41,
    name: 'Tokyo Neon',
    subtitle: 'Urban Neon · Cyan & Magenta',
    category: 'night',
    description:
      'Deep blue-cyan shadows, boosted magenta and cyan neon signage, and streetlamp highlight recovery (-32).',
    params: defineParams({
      temperature: -10,
      tint: 10,
      exposure: 0.05,
      contrast: 22,
      highlights: -32,
      shadows: 12,
      blacks: -8,
      clarity: 18,
      dehaze: 12,
      vibrance: 18,
      hsl: {
        red: { h: -6, s: 18 },
        cyan: { h: -8, s: 24, l: 6 },
        blue: { h: -10, s: 20, l: -8 },
        purple: { s: 22 },
        magenta: { s: 32, l: 6 },
      },
      splitToning: {
        highlightHue: 315,
        highlightSat: 8,
        shadowHue: 210,
        shadowSat: 16,
        balance: -18,
      },
      vignette: {
        amount: -16,
        midpoint: 48,
        feather: 68,
      },
    }),
  },
  {
    id: 'night-midnight-blade',
    number: 42,
    name: 'Midnight Blade',
    subtitle: 'Night Cyan · Rain',
    category: 'night',
    description:
      'Nocturnal neo-noir aesthetic with cool white balance (-14), crisp clarity (+24), dehaze, and strong contrast.',
    params: defineParams({
      temperature: -14,
      tint: -4,
      contrast: 26,
      highlights: -22,
      shadows: -4,
      blacks: -12,
      clarity: 24,
      dehaze: 16,
      saturation: -6,
      hsl: {
        orange: { s: 18, l: 4 },
        yellow: { h: -12, s: -14 },
        cyan: { h: -6, s: 20 },
        blue: { h: -12, s: 18, l: -12 },
      },
      splitToning: {
        highlightHue: 36,
        highlightSat: 10,
        shadowHue: 198,
        shadowSat: 18,
        balance: -15,
      },
      toneCurve: [
        { x: 0, y: 2 },
        { x: 54, y: 42 },
        { x: 128, y: 126 },
        { x: 202, y: 210 },
        { x: 255, y: 252 },
      ],
    }),
  },
  {
    id: 'night-amber-streetlights',
    number: 43,
    name: 'Amber Streetlights',
    subtitle: 'Amber Sodium · Street Film',
    category: 'night',
    description:
      'Balances warm urban sodium lamps against steel-blue shadows, deep blacks, and authentic night film grain.',
    params: defineParams({
      temperature: 10,
      tint: 2,
      contrast: 18,
      highlights: -26,
      shadows: 8,
      blacks: -10,
      clarity: 14,
      hsl: {
        orange: { h: -4, s: 16, l: 4 },
        yellow: { h: -14, s: 8 },
        blue: { s: 14, l: -10 },
      },
      splitToning: {
        highlightHue: 38,
        highlightSat: 12,
        shadowHue: 215,
        shadowSat: 14,
        balance: -10,
      },
      grain: {
        amount: 22,
        size: 24,
        roughness: 28,
      },
      vignette: {
        amount: -18,
        midpoint: 44,
        feather: 68,
      },
    }),
  },
  {
    id: 'night-after-hours-matte',
    number: 44,
    name: 'After Hours Matte',
    subtitle: 'Editorial Night Matte',
    category: 'night',
    description:
      'Moody late-night atmosphere with lifted matte blacks (Y=14), restrained contrast, and cinematic desaturation.',
    params: defineParams({
      temperature: -6,
      tint: 2,
      contrast: 8,
      highlights: -24,
      shadows: 14,
      saturation: -14,
      vibrance: 8,
      hsl: {
        red: { s: -12 },
        blue: { h: -8, s: -8, l: -6 },
      },
      toneCurve: [
        { x: 0, y: 14 },
        { x: 56, y: 52 },
        { x: 128, y: 126 },
        { x: 204, y: 198 },
        { x: 255, y: 242 },
      ],
      splitToning: {
        highlightHue: 45,
        highlightSat: 6,
        shadowHue: 212,
        shadowSat: 10,
        balance: -12,
      },
      grain: {
        amount: 16,
        size: 22,
        roughness: 24,
      },
    }),
  },
  {
    id: 'night-nocturne-noir',
    number: 45,
    name: 'Nocturne Noir',
    subtitle: 'Street B&W · ISO 3200',
    category: 'night',
    description:
      'High-impact pushed street black and white with dramatic contrast (+38), clarity (+28), and gritty ISO 3200 grain.',
    params: defineParams({
      bwEnabled: true,
      bwMixer: { red: 44, green: 36, blue: 20 },
      contrast: 38,
      highlights: -10,
      shadows: -14,
      blacks: -12,
      clarity: 28,
      toneCurve: [
        { x: 0, y: 2 },
        { x: 52, y: 34 },
        { x: 128, y: 128 },
        { x: 198, y: 214 },
        { x: 255, y: 255 },
      ],
      grain: {
        amount: 24,
        size: 32,
        roughness: 38,
      },
      vignette: {
        amount: -22,
        midpoint: 44,
        feather: 66,
      },
    }),
  },
  {
    id: 'night-cyber-emerald',
    number: 46,
    name: 'Cyber Emerald',
    subtitle: 'Neon Rain · Emerald Green',
    category: 'night',
    description:
      'Cinematic emerald-green shadows (152 deg / 16%) paired with warm specular reflections and urban clarity (+22).',
    params: defineParams({
      temperature: -8,
      tint: -12,
      contrast: 24,
      highlights: -26,
      shadows: 6,
      blacks: -10,
      clarity: 22,
      dehaze: 14,
      hsl: {
        orange: { s: 18, l: 4 },
        green: { h: 16, s: 20, l: -4 },
        cyan: { h: -12, s: 18 },
        blue: { h: -16, s: 10, l: -12 },
      },
      splitToning: {
        highlightHue: 42,
        highlightSat: 8,
        shadowHue: 152,
        shadowSat: 16,
        balance: -16,
      },
      vignette: {
        amount: -16,
        midpoint: 46,
        feather: 68,
      },
    }),
  },
  {
    id: 'night-blue-hour-city',
    number: 47,
    name: 'Blue Hour Skyline',
    subtitle: 'Blue Hour · Skyline',
    category: 'night',
    description:
      'Clean cobalt twilight skies for city skylines with golden illuminated windows and architectural dehaze (+18).',
    params: defineParams({
      temperature: -10,
      tint: 2,
      exposure: 0.08,
      contrast: 20,
      highlights: -24,
      shadows: 14,
      clarity: 20,
      dehaze: 18,
      vibrance: 16,
      hsl: {
        orange: { s: 16, l: 6 },
        yellow: { h: -6, s: 10 },
        blue: { s: 18, l: -8 },
        cyan: { s: 12 },
      },
      splitToning: {
        highlightHue: 38,
        highlightSat: 8,
        shadowHue: 220,
        shadowSat: 12,
        balance: -12,
      },
    }),
  },
  {
    id: 'night-crimson-alley',
    number: 48,
    name: 'Crimson Alley',
    subtitle: 'Crimson Neon · Alley',
    category: 'night',
    description:
      'Pushes crimson signs and tail lights over deep indigo shadows with dramatic nocturnal contrast.',
    params: defineParams({
      temperature: -6,
      tint: 8,
      contrast: 26,
      highlights: -28,
      shadows: -4,
      blacks: -12,
      clarity: 18,
      saturation: -8,
      vibrance: 14,
      hsl: {
        red: { h: -4, s: 34, l: 4 },
        orange: { h: -10, s: 14 },
        yellow: { s: -22 },
        green: { s: -32 },
        blue: { s: 14, l: -14 },
        magenta: { s: 20 },
      },
      splitToning: {
        highlightHue: 355,
        highlightSat: 10,
        shadowHue: 225,
        shadowSat: 14,
        balance: -18,
      },
      grain: {
        amount: 18,
        size: 22,
        roughness: 26,
      },
    }),
  },

  // =========================================================================
  // CATEGORY 7: LANDSCAPE & ADVENTURE - 8 Presets (#49-#56)
  // =========================================================================
  {
    id: 'land-alpine-emerald',
    number: 49,
    name: 'Alpine Emerald',
    subtitle: 'Emerald Forest · Mountain',
    category: 'landscape',
    description:
      'Deep alpine greens, crisp cobalt skies, and atmospheric haze removal (+22) for mountain vistas.',
    params: defineParams({
      temperature: -4,
      tint: 2,
      contrast: 18,
      highlights: -24,
      shadows: 18,
      clarity: 20,
      dehaze: 22,
      vibrance: 12,
      hsl: {
        yellow: { h: -8, s: -16, l: -4 },
        green: { h: 14, s: -15, l: -14 },
        cyan: { s: 10, l: -6 },
        blue: { s: 14, l: -12 },
      },
    }),
  },
  {
    id: 'land-golden-canyon',
    number: 50,
    name: 'Golden Canyon',
    subtitle: 'Golden Sunset · Relief',
    category: 'landscape',
    description:
      'Epic sunset warmth on rock and sand (+18), boosted oranges and reds, sky recovery (-26), and rich contrast.',
    params: defineParams({
      temperature: 18,
      tint: 6,
      contrast: 20,
      highlights: -26,
      shadows: 16,
      clarity: 18,
      dehaze: 14,
      vibrance: 16,
      hsl: {
        red: { h: 4, s: 18 },
        orange: { s: 24, l: 4 },
        yellow: { h: -10, s: 14 },
        blue: { s: -10, l: -14 },
      },
      splitToning: {
        highlightHue: 40,
        highlightSat: 12,
        shadowHue: 220,
        shadowSat: 6,
        balance: 10,
      },
    }),
  },
  {
    id: 'land-nordic-mist',
    number: 51,
    name: 'Nordic Mist',
    subtitle: 'Nordic Mist · Muted',
    category: 'landscape',
    description:
      'Cool desaturated tones (-18), open shadows, and soft misty atmosphere for overcast highlands and coastlines.',
    params: defineParams({
      temperature: -10,
      tint: 0,
      contrast: 8,
      highlights: -14,
      shadows: 18,
      clarity: 6,
      dehaze: -8,
      saturation: -18,
      hsl: {
        green: { h: 10, s: -28, l: -8 },
        blue: { h: -6, s: -12, l: -8 },
      },
      toneCurve: [
        { x: 0, y: 12 },
        { x: 60, y: 58 },
        { x: 128, y: 128 },
        { x: 202, y: 200 },
        { x: 255, y: 245 },
      ],
      splitToning: {
        highlightHue: 205,
        highlightSat: 5,
        shadowHue: 215,
        shadowSat: 10,
        balance: -15,
      },
    }),
  },
  {
    id: 'land-dramatic-horizon',
    number: 52,
    name: 'Dramatic Horizon',
    subtitle: 'Natural HDR Horizon',
    category: 'landscape',
    description:
      'Expanded dynamic range (-38 highlights, +28 shadows) with crisp clarity (+26), dehaze (+20), and a bold S-curve.',
    params: defineParams({
      temperature: 4,
      tint: 2,
      contrast: 22,
      highlights: -38,
      shadows: 28,
      whites: 10,
      blacks: -8,
      clarity: 26,
      dehaze: 20,
      vibrance: 18,
      hsl: {
        blue: { s: 16, l: -16 },
        cyan: { s: 12, l: -8 },
      },
      toneCurve: [
        { x: 0, y: 0 },
        { x: 56, y: 46 },
        { x: 128, y: 128 },
        { x: 198, y: 208 },
        { x: 255, y: 255 },
      ],
      vignette: {
        amount: -14,
        midpoint: 50,
        feather: 70,
      },
    }),
  },
  {
    id: 'land-autumn-woods',
    number: 53,
    name: 'Autumn Woods',
    subtitle: 'Autumn Woods · Copper',
    category: 'landscape',
    description:
      'Shifts yellows toward rich copper and amber, warms foliage into golden moss, and adds earthy depth.',
    params: defineParams({
      temperature: 14,
      tint: 4,
      contrast: 16,
      highlights: -18,
      shadows: 12,
      clarity: 16,
      dehaze: 10,
      vibrance: 10,
      hsl: {
        red: { h: 6, s: 14, l: -4 },
        orange: { h: -6, s: 22, l: 2 },
        yellow: { h: -24, s: 20, l: -4 },
        green: { h: -32, s: -26, l: -10 },
        blue: { s: -24, l: -6 },
      },
      splitToning: {
        highlightHue: 42,
        highlightSat: 8,
        shadowHue: 28,
        shadowSat: 10,
        balance: -8,
      },
    }),
  },
  {
    id: 'land-glacier-crisp',
    number: 54,
    name: 'Glacier Crisp',
    subtitle: 'Glacier · Snow & Ice',
    category: 'landscape',
    description:
      'Clean snow whites (+14), cool arctic white balance (-12), deep glacial cyans, and crisp high-altitude detail.',
    params: defineParams({
      temperature: -12,
      tint: 0,
      exposure: 0.14,
      contrast: 18,
      highlights: -16,
      shadows: 14,
      whites: 14,
      clarity: 20,
      dehaze: 18,
      vibrance: 10,
      hsl: {
        cyan: { h: -4, s: 18, l: -4 },
        blue: { s: 14, l: -10 },
        yellow: { s: -18 },
      },
    }),
  },
  {
    id: 'land-desert-dunes',
    number: 55,
    name: 'Desert Dunes',
    subtitle: 'Dunes · Sand & Ochre',
    category: 'landscape',
    description:
      'Sculpts wind-swept dunes with warm ochre and terracotta tones, soft skies, and a golden highlight glow.',
    params: defineParams({
      temperature: 16,
      tint: 4,
      exposure: 0.06,
      contrast: 14,
      highlights: -20,
      shadows: 12,
      clarity: 16,
      dehaze: 12,
      saturation: -6,
      vibrance: 14,
      hsl: {
        orange: { h: -4, s: 20, l: 4 },
        yellow: { h: -14, s: 12, l: 4 },
        blue: { s: -22, l: -6 },
        cyan: { s: -18 },
      },
      toneCurve: [
        { x: 0, y: 6 },
        { x: 58, y: 54 },
        { x: 128, y: 128 },
        { x: 200, y: 202 },
        { x: 255, y: 248 },
      ],
      splitToning: {
        highlightHue: 40,
        highlightSat: 10,
        shadowHue: 30,
        shadowSat: 6,
        balance: 10,
      },
    }),
  },
  {
    id: 'land-volcanic-mono',
    number: 56,
    name: 'Volcanic Monochrome',
    subtitle: 'Landscape B&W · Fine Art',
    category: 'landscape',
    description:
      'Classic fine-art landscape monochrome with darkened dramatic skies, obsidian blacks, and strong micro-contrast.',
    params: defineParams({
      bwEnabled: true,
      bwMixer: { red: 46, green: 32, blue: 22 },
      contrast: 36,
      highlights: -14,
      shadows: 6,
      whites: 12,
      blacks: -14,
      clarity: 30,
      dehaze: 22,
      toneCurve: [
        { x: 0, y: 0 },
        { x: 52, y: 36 },
        { x: 128, y: 128 },
        { x: 198, y: 214 },
        { x: 255, y: 255 },
      ],
      vignette: {
        amount: -16,
        midpoint: 48,
        feather: 70,
      },
    }),
  },

  // =========================================================================
  // CATEGORY 8: FOOD & PRODUCT - 8 Presets (#57-#64)
  // =========================================================================
  {
    id: 'food-crisp-bistro',
    number: 57,
    name: 'Crisp Bistro',
    subtitle: 'Bright Bistro · Tableware',
    category: 'food',
    description:
      'Clean neutral whites for tableware, appetizing micro-contrast (+16), and fresh warm culinary tones.',
    params: defineParams({
      temperature: 4,
      tint: 2,
      exposure: 0.14,
      contrast: 12,
      highlights: -10,
      shadows: 16,
      whites: 10,
      clarity: 16,
      vibrance: 14,
      hsl: {
        red: { s: 14, l: 4 },
        orange: { s: 12, l: 4 },
        green: { s: 10, l: 2 },
        blue: { s: -20 },
      },
    }),
  },
  {
    id: 'food-dark-table',
    number: 58,
    name: 'Dark Table / Rustic',
    subtitle: 'Dark Table · Chiaroscuro',
    category: 'food',
    description:
      'Editorial culinary chiaroscuro (-0.20 EV, shadows -16, vignette -22) sculpting rustic bread, wine, and wood textures.',
    params: defineParams({
      temperature: 8,
      tint: 2,
      exposure: -0.2,
      contrast: 22,
      highlights: -14,
      shadows: -16,
      blacks: -10,
      clarity: 22,
      dehaze: 8,
      saturation: -6,
      vibrance: 12,
      hsl: {
        red: { s: 16, l: -4 },
        orange: { s: 14, l: -2 },
        yellow: { s: -10, l: -6 },
        blue: { s: -32, l: -12 },
      },
      vignette: {
        amount: -22,
        midpoint: 42,
        feather: 68,
      },
    }),
  },
  {
    id: 'food-fresh-citrus',
    number: 59,
    name: 'Fresh Citrus & Greens',
    subtitle: 'Fresh Natural · Vibrant',
    category: 'food',
    description:
      'Bright, crisp vitality for fruit, salads, and drinks boosting clean botanical greens and citrus yellows.',
    params: defineParams({
      temperature: 4,
      tint: 0,
      exposure: 0.2,
      contrast: 10,
      highlights: -12,
      shadows: 20,
      whites: 12,
      clarity: 14,
      vibrance: 18,
      hsl: {
        orange: { s: 14, l: 4 },
        yellow: { s: 16, l: 6 },
        green: { h: 4, s: 14, l: 6 },
        cyan: { s: 8 },
      },
    }),
  },
  {
    id: 'food-espresso-roast',
    number: 60,
    name: 'Espresso & Roast',
    subtitle: 'Warm Roast · Coffee',
    category: 'food',
    description:
      'Rich palette for coffee, cacao, and pastries with tobacco shadows, inviting warmth (+14), and muted blues.',
    params: defineParams({
      temperature: 14,
      tint: 4,
      exposure: -0.05,
      contrast: 16,
      highlights: -16,
      shadows: 6,
      blacks: -6,
      clarity: 18,
      saturation: -8,
      vibrance: 10,
      hsl: {
        orange: { h: -4, s: 16, l: -4 },
        yellow: { h: -10, s: -8, l: -4 },
        blue: { s: -35, l: -10 },
        cyan: { s: -28 },
      },
      splitToning: {
        highlightHue: 40,
        highlightSat: 8,
        shadowHue: 30,
        shadowSat: 10,
        balance: -10,
      },
      vignette: {
        amount: -14,
        midpoint: 46,
        feather: 70,
      },
    }),
  },
  {
    id: 'food-clean-studio',
    number: 61,
    name: 'Clean Studio Product',
    subtitle: 'Neutral Catalog · E-Commerce',
    category: 'food',
    description:
      'Commercial color accuracy with exact neutral balance, crisp whites (+10), and clean product clarity (+14).',
    params: defineParams({
      temperature: 0,
      tint: 0,
      exposure: 0.1,
      contrast: 10,
      highlights: -8,
      shadows: 14,
      whites: 10,
      blacks: -2,
      clarity: 14,
      dehaze: 6,
      vibrance: 6,
      saturation: 2,
    }),
  },
  {
    id: 'food-artisan-bakery',
    number: 62,
    name: 'Artisan Bakery',
    subtitle: 'Bakery · Soft Golden Crust',
    category: 'food',
    description:
      'Highlights golden crusts, flour dust, and pastries with inviting warmth (+10), soft highlights, and fine texture (+14).',
    params: defineParams({
      temperature: 10,
      tint: 3,
      exposure: 0.08,
      contrast: 10,
      highlights: -16,
      shadows: 14,
      clarity: 14,
      vibrance: 10,
      hsl: {
        orange: { h: -2, s: 14, l: 4 },
        yellow: { h: -6, s: 8, l: 4 },
        blue: { s: -26, l: -4 },
      },
      splitToning: {
        highlightHue: 42,
        highlightSat: 7,
        shadowHue: 34,
        shadowSat: 6,
        balance: 4,
      },
    }),
  },
  {
    id: 'food-luxury-cosmetics',
    number: 63,
    name: 'Luxury Cosmetics',
    subtitle: 'Cosmetics · Editorial',
    category: 'food',
    description:
      'Polished studio finish for fragrances and beauty products with pearlescent highlights, silky shadows, and refined saturation.',
    params: defineParams({
      temperature: 2,
      tint: 2,
      exposure: 0.1,
      contrast: 8,
      highlights: -12,
      shadows: 16,
      whites: 8,
      clarity: 10,
      saturation: -10,
      vibrance: 6,
      hsl: {
        orange: { s: 4, l: 6 },
        yellow: { s: -14, l: 4 },
        blue: { s: -18 },
      },
      toneCurve: [
        { x: 0, y: 6 },
        { x: 60, y: 60 },
        { x: 128, y: 130 },
        { x: 204, y: 204 },
        { x: 255, y: 252 },
      ],
    }),
  },
  {
    id: 'food-cocktail-lounge',
    number: 64,
    name: 'Cocktail Lounge',
    subtitle: 'Mixology · Night Bar',
    category: 'food',
    description:
      'Moody cocktail-bar atmosphere with sparkling glass and ice highlights (+12), rich amber/ruby tones, and deep vignette.',
    params: defineParams({
      temperature: 8,
      tint: 4,
      exposure: -0.14,
      contrast: 24,
      highlights: 12,
      shadows: -14,
      blacks: -10,
      clarity: 20,
      dehaze: 10,
      vibrance: 16,
      hsl: {
        red: { s: 22, l: 2 },
        orange: { s: 18, l: 4 },
        yellow: { s: 10 },
        blue: { s: -18, l: -12 },
      },
      splitToning: {
        highlightHue: 38,
        highlightSat: 8,
        shadowHue: 218,
        shadowSat: 10,
        balance: -14,
      },
      vignette: {
        amount: -20,
        midpoint: 44,
        feather: 68,
      },
    }),
  },

  // =========================================================================
  // CATEGORY 9: ARCHITECTURE & MINIMALISM - 8 Presets (#65-#72)
  // =========================================================================
  {
    id: 'arch-concrete-brutalist',
    number: 65,
    name: 'Concrete Brutalist',
    subtitle: 'Brutalist Concrete',
    category: 'architecture',
    description:
      'Structural desaturation (-30), architectural micro-contrast (+32), and cool neutral mineral concrete tones.',
    params: defineParams({
      temperature: -6,
      tint: 0,
      contrast: 22,
      highlights: -14,
      shadows: 10,
      blacks: -8,
      clarity: 32,
      dehaze: 14,
      saturation: -30,
      hsl: {
        blue: { s: -18, l: -10 },
        green: { s: -38 },
        yellow: { s: -28 },
      },
      toneCurve: [
        { x: 0, y: 4 },
        { x: 58, y: 48 },
        { x: 128, y: 128 },
        { x: 198, y: 206 },
        { x: 255, y: 252 },
      ],
    }),
  },
  {
    id: 'arch-scandi-minimal',
    number: 66,
    name: 'Scandi Minimal',
    subtitle: 'Nordic Minimalism',
    category: 'architecture',
    description:
      'Bright, airy interiors (+0.20 EV) with clean lifted shadows (+22), restrained saturation, and soft natural timber.',
    params: defineParams({
      temperature: 2,
      tint: 0,
      exposure: 0.2,
      contrast: -4,
      highlights: -16,
      shadows: 22,
      whites: 8,
      clarity: 6,
      saturation: -14,
      hsl: {
        orange: { s: -8, l: 8 },
        yellow: { s: -20, l: 8 },
        blue: { s: -22, l: 6 },
        green: { s: -24 },
      },
    }),
  },
  {
    id: 'arch-steel-glass',
    number: 67,
    name: 'Steel & Glass',
    subtitle: 'Steel & Glass · Urban',
    category: 'architecture',
    description:
      'Enhances glass and metal facades with cool balance (-12), deep architectural blues, and sharp geometric contrast.',
    params: defineParams({
      temperature: -12,
      tint: -2,
      contrast: 24,
      highlights: -18,
      shadows: 8,
      whites: 8,
      blacks: -8,
      clarity: 26,
      dehaze: 16,
      saturation: -8,
      hsl: {
        cyan: { h: -6, s: 12, l: -4 },
        blue: { s: 12, l: -12 },
        yellow: { s: -24 },
        green: { s: -28 },
      },
      splitToning: {
        highlightHue: 205,
        highlightSat: 6,
        shadowHue: 218,
        shadowSat: 10,
        balance: -10,
      },
    }),
  },
  {
    id: 'arch-warm-travertine',
    number: 68,
    name: 'Warm Travertine',
    subtitle: 'Limestone & Sun · Mediterranean',
    category: 'architecture',
    description:
      'Celebrates sunlit limestone, plaster, and Mediterranean architectural geometry with soft shadows and calm skies.',
    params: defineParams({
      temperature: 12,
      tint: 2,
      exposure: 0.08,
      contrast: 10,
      highlights: -20,
      shadows: 16,
      clarity: 12,
      saturation: -8,
      vibrance: 8,
      hsl: {
        orange: { h: 2, s: 6, l: 8 },
        yellow: { s: -12, l: 6 },
        blue: { s: -16, l: -4 },
        green: { s: -26 },
      },
      toneCurve: [
        { x: 0, y: 8 },
        { x: 60, y: 58 },
        { x: 128, y: 128 },
        { x: 202, y: 200 },
        { x: 255, y: 248 },
      ],
    }),
  },
  {
    id: 'arch-geometric-mono',
    number: 69,
    name: 'Architectural Mono',
    subtitle: 'Geometric B&W · Gallery',
    category: 'architecture',
    description:
      'High-contrast gallery monochrome (+40) with heavy blue-channel weighting that darkens skies and carves structural lines.',
    params: defineParams({
      bwEnabled: true,
      bwMixer: { red: 30, green: 30, blue: 40 },
      contrast: 40,
      highlights: -8,
      shadows: -8,
      whites: 14,
      blacks: -14,
      clarity: 30,
      dehaze: 14,
      toneCurve: [
        { x: 0, y: 0 },
        { x: 50, y: 34 },
        { x: 128, y: 128 },
        { x: 202, y: 216 },
        { x: 255, y: 255 },
      ],
      grain: {
        amount: 6,
        size: 12,
        roughness: 14,
      },
    }),
  },
  {
    id: 'arch-terracotta-modern',
    number: 70,
    name: 'Terracotta Modern',
    subtitle: 'Terracotta · Bauhaus',
    category: 'architecture',
    description:
      'Elevates clay, brick, and sunlit modernist facades with rich rust oranges, deep blue skies, and crisp lines.',
    params: defineParams({
      temperature: 10,
      tint: 4,
      contrast: 18,
      highlights: -18,
      shadows: 12,
      clarity: 18,
      dehaze: 12,
      vibrance: 12,
      hsl: {
        red: { h: 6, s: 18, l: -4 },
        orange: { h: -6, s: 22, l: 2 },
        yellow: { s: -12 },
        green: { s: -32 },
        blue: { s: 12, l: -12 },
      },
    }),
  },
  {
    id: 'arch-zen-wood',
    number: 71,
    name: 'Zen Timber',
    subtitle: 'Japanese Timber · Wabi-Sabi',
    category: 'architecture',
    description:
      'Serene organic interiors with warm natural cedar wood, gentle matte blacks (Y=10), and quiet desaturated greens.',
    params: defineParams({
      temperature: 8,
      tint: 2,
      exposure: 0.06,
      contrast: -4,
      highlights: -18,
      shadows: 18,
      clarity: 4,
      saturation: -16,
      vibrance: 6,
      hsl: {
        orange: { h: 2, s: 8, l: 6 },
        yellow: { h: -8, s: -16, l: 4 },
        green: { h: -10, s: -30, l: -4 },
        blue: { s: -28 },
      },
      toneCurve: [
        { x: 0, y: 10 },
        { x: 60, y: 58 },
        { x: 128, y: 128 },
        { x: 202, y: 198 },
        { x: 255, y: 246 },
      ],
    }),
  },
  {
    id: 'arch-high-contrast-silver',
    number: 72,
    name: 'Silver Gelatin Arch',
    subtitle: 'Silver Gelatin · Pure B&W',
    category: 'architecture',
    description:
      'Pure grainless museum silver-gelatin monochrome with bright whites (+16), clean shadows, and crisp geometric clarity (+28).',
    params: defineParams({
      bwEnabled: true,
      bwMixer: { red: 34, green: 38, blue: 28 },
      exposure: 0.05,
      contrast: 32,
      highlights: -10,
      shadows: 4,
      whites: 16,
      blacks: -12,
      clarity: 28,
      dehaze: 12,
      toneCurve: [
        { x: 0, y: 0 },
        { x: 54, y: 40 },
        { x: 128, y: 128 },
        { x: 200, y: 214 },
        { x: 255, y: 255 },
      ],
    }),
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function blendCurveWithIdentity(points: CurvePoint[], strength: number): CurvePoint[] {
  return points.map((pt) => ({
    x: pt.x,
    y: Math.round(lerp(pt.x, pt.y, strength)),
  }));
}

/**
 * Combines a base preset (scaled by presetStrength 0..100) with non-destructive
 * user manual fine-tuning adjustments and optional custom tone curve override.
 */
export function resolveEffectiveParameters(
  preset: PresetDefinition | null,
  presetStrength: number,
  manual: EditParameters,
  customCurveOverride: CurvePoint[] | null
): EditParameters {
  const s = clamp(presetStrength, 0, 100) / 100;
  const p = preset ? preset.params : createNeutralParams();

  const hsl = createNeutralHsl();
  for (const ch of HSL_CHANNELS) {
    const k = ch.key;
    hsl[k] = {
      h: clamp(p.hsl[k].h * s + manual.hsl[k].h, -100, 100),
      s: clamp(p.hsl[k].s * s + manual.hsl[k].s, -100, 100),
      l: clamp(p.hsl[k].l * s + manual.hsl[k].l, -100, 100),
    };
  }

  const effectiveBw = manual.bwEnabled || (p.bwEnabled && s > 0.05);
  const bwWeight = p.bwEnabled && !manual.bwEnabled ? s : 1;

  // Determine active tone curve
  let effectiveCurve: CurvePoint[];
  if (customCurveOverride && customCurveOverride.length >= 2) {
    effectiveCurve = customCurveOverride.map((pt) => ({ ...pt }));
  } else if (preset) {
    effectiveCurve = blendCurveWithIdentity(p.toneCurve, s);
  } else {
    effectiveCurve = manual.toneCurve.map((pt) => ({ ...pt }));
  }

  // Combine split toning (manual overrides hue if user added manual sat, else preset hue)
  const effectiveHighlightSat = clamp(
    p.splitToning.highlightSat * s + manual.splitToning.highlightSat,
    0,
    100
  );
  const effectiveShadowSat = clamp(
    p.splitToning.shadowSat * s + manual.splitToning.shadowSat,
    0,
    100
  );

  return {
    temperature: clamp(p.temperature * s + manual.temperature, -100, 100),
    tint: clamp(p.tint * s + manual.tint, -100, 100),
    exposure: clamp(p.exposure * s + manual.exposure, -3, 3),
    contrast: clamp(p.contrast * s + manual.contrast, -100, 100),
    highlights: clamp(p.highlights * s + manual.highlights, -100, 100),
    shadows: clamp(p.shadows * s + manual.shadows, -100, 100),
    whites: clamp(p.whites * s + manual.whites, -100, 100),
    blacks: clamp(p.blacks * s + manual.blacks, -100, 100),
    clarity: clamp(p.clarity * s + manual.clarity, -100, 100),
    dehaze: clamp(p.dehaze * s + manual.dehaze, -100, 100),
    vibrance: clamp(p.vibrance * s + manual.vibrance, -100, 100),
    saturation: clamp(
      (effectiveBw && bwWeight < 1 ? lerp(p.saturation * s, -100, bwWeight) : p.saturation * s) +
        manual.saturation,
      -100,
      100
    ),
    bwEnabled: effectiveBw && bwWeight >= 0.99,
    bwMixer: manual.bwEnabled ? { ...manual.bwMixer } : { ...p.bwMixer },
    hsl,
    toneCurve: effectiveCurve,
    splitToning: {
      highlightHue:
        manual.splitToning.highlightSat > 0
          ? manual.splitToning.highlightHue
          : p.splitToning.highlightHue,
      highlightSat: effectiveHighlightSat,
      shadowHue:
        manual.splitToning.shadowSat > 0
          ? manual.splitToning.shadowHue
          : p.splitToning.shadowHue,
      shadowSat: effectiveShadowSat,
      balance: clamp(p.splitToning.balance * s + manual.splitToning.balance, -100, 100),
    },
    grain: {
      amount: clamp(p.grain.amount * s + manual.grain.amount, 0, 100),
      size: manual.grain.amount > 0 ? manual.grain.size : p.grain.size,
      roughness: manual.grain.amount > 0 ? manual.grain.roughness : p.grain.roughness,
    },
    vignette: {
      amount: clamp(p.vignette.amount * s + manual.vignette.amount, -100, 100),
      midpoint: manual.vignette.amount !== 0 ? manual.vignette.midpoint : p.vignette.midpoint,
      feather: manual.vignette.amount !== 0 ? manual.vignette.feather : p.vignette.feather,
    },
  };
}
