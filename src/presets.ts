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
  // CATEGORÍA 1: FOTOGRAFÍA SUBMARINA (UNDERWATER) - 8 Presets (#1-#8)
  // =========================================================================
  {
    id: 'uw-shallow-reef',
    number: 1,
    name: 'Shallow Reef',
    subtitle: 'Arrecife Somero · 0–5m',
    category: 'underwater',
    description:
      'Restaura tonos cálidos en aguas someras con luz natural, recuperando rojos y corales con curva S suave.',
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
    subtitle: 'Azul Profundo · 6–20m',
    category: 'underwater',
    description:
      'Compensación cromática intensiva para inmersiones profundas con fuerte absorción roja y dominancia cian/azul.',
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
    subtitle: 'Rayos de Sol',
    category: 'underwater',
    description:
      'Realza contraluces y haces solares filtrándose en el agua con turquesas cálidos y viñeta natural.',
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
    subtitle: 'Explosión Coralina',
    category: 'underwater',
    description:
      'Destaca la biodiversidad marina impulsando rojos, naranjas, amarillos y magentas sobre aguas controladas.',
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
    subtitle: 'Monocromo Marino',
    category: 'underwater',
    description:
      'Blanco y negro artístico bajo el agua enfatizando siluetas, textura de superficie y negros profundos.',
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
    subtitle: 'Turquesa Cristal · Snorkel',
    category: 'underwater',
    description:
      'Luminosidad caribeña para aguas turquesas cristalinas con arena cálida, sombras abiertas y cian limpio.',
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
    subtitle: 'Aguas Verdes · Agua Fría',
    category: 'underwater',
    description:
      'Neutraliza la dominancia verdosa de aguas frías mediante tinte magenta (+20), realce dorado en algas y dehaze (+26).',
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
    subtitle: 'Pecio Profundo · Dramático',
    category: 'underwater',
    description:
      'Contraste profundo azul-acero con dehaze intenso (+32), micro-contraste estructural y viñeta inmersiva para pecios y pelágicos.',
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
  // CATEGORÍA 2: BOUDOIR & RETRATO ÍNTIMO - 8 Presets (#9-#16)
  // =========================================================================
  {
    id: 'boudoir-warm-fine-art',
    number: 9,
    name: 'Warm Fine Art / Editorial Boudoir',
    subtitle: 'Preset de Referencia Exacto',
    category: 'boudoir',
    featured: true,
    description:
      'Estética boudoir cálida y analógica formato medio: altas luces cremosas, negros aterciopelados (Y=12), piel dorada radiante y grano Portra.',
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
    subtitle: 'Blanco y Negro Boudoir',
    category: 'boudoir',
    description:
      'Monocromo atemporal con piel suave, mezcla de canal verde luminosa y negros mate delicados.',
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
    subtitle: 'Ámbar Íntimo',
    category: 'boudoir',
    description:
      'Calidez ámbar envolvente en sombras con contraste cinematográfico y altas luces controladas.',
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
    subtitle: 'High-Key Etéreo',
    category: 'boudoir',
    description:
      'Luminosidad aireada, tonos pastel suaves y difusión delicada ideal para lencería clara y luz de ventana.',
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
    subtitle: 'Sombras Frías · Piel Cálida',
    category: 'boudoir',
    description:
      'Contraste editorial profundo con curva levantada, sombras azul terciopelo y pieles doradas cálidas.',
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
    subtitle: 'Seda Rosada · Delicado',
    category: 'boudoir',
    description:
      'Matiz rosado sutil en altas luces, piel durazno luminosa, negros aterciopelados (Y=10) y difusión fina.',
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
    subtitle: 'Claroscuro · Bronce',
    category: 'boudoir',
    description:
      'Iluminación low-key escultórica (-0.22 EV) con reflejos bronce cálidos, sombras profundas y viñeta íntima.',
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
    subtitle: 'Luz de Ventana · Neutro',
    category: 'boudoir',
    description:
      'Luz matutina limpia y cremosa sin dominante amarilla intensa, sombras abiertas (+20) y textura de piel suave.',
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
  // CATEGORÍA 3: FILM & VINTAGE (ESTILO PELÍCULA) - 8 Presets (#17-#24)
  // =========================================================================
  {
    id: 'film-portra-400',
    number: 17,
    name: 'Portra 400 Classic',
    subtitle: 'Película 35mm Clásica',
    category: 'film',
    description:
      'Reproducción fiel de película negativa con pieles cremosas, sombras abiertas y grano fino de 35mm.',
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
    subtitle: 'Cálido Retro · Grano Denso',
    category: 'film',
    description:
      'Rojos y amarillos soleados, sombras bronce nostálgicas y grano denso de verano analógico.',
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
    subtitle: 'Pastel Suave · Verdes Fríos',
    category: 'film',
    description:
      'Diapositiva suave con tonos de piel delicados, verdes pastel desaturados, sombras frías y contraste contenido.',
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
    subtitle: 'Cine Blockbuster',
    category: 'film',
    description:
      'Separación cromática cinematográfica con sombras azul-turquesa (205°), luces cálidas naranja (38°) y alto contraste.',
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
    subtitle: 'Mate Extremo · Sepia 70s',
    category: 'film',
    description:
      'Curva mate intensa con negros elevados a Y=25, pátina cálida sepia, desaturación vintage y grano grueso.',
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
    subtitle: 'Tungsteno · Halación Nocturna',
    category: 'film',
    description:
      'Emulsión balanceada a tungsteno (-14) con sombras cian-verde, luces cálidas con matiz rojizo y grano de cine 35mm.',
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
    subtitle: 'B&W 400 · Grano Clásico',
    category: 'film',
    description:
      'Película documental blanco y negro de amplia latitud en sombras, medios tonos ricos y grano orgánico de haluro de plata.',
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
    subtitle: 'Diapositiva · Colores Ricos',
    category: 'film',
    description:
      'Diapositiva clásica de archivo con rojos intensos, amarillos dorados, azules cobalto profundos y negros firmes.',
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
  // CATEGORÍA 4: LIFESTYLE & LUZ NATURAL - 8 Presets (#25-#32)
  // =========================================================================
  {
    id: 'life-natural-daylight',
    number: 25,
    name: 'Natural Daylight',
    subtitle: 'Luz Natural Equilibrada',
    category: 'lifestyle',
    description:
      'Acabado limpio y fiel al color real con micro-contraste sutil (+8) y claridad equilibrada (+12).',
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
    subtitle: 'Dorado Solar',
    category: 'lifestyle',
    description:
      'Baña la escena en luz dorada de tarde con altas luces cálidas (+12) y vibrancia solar (+14).',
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
    subtitle: 'Luminoso y Aireado',
    category: 'lifestyle',
    description:
      'Exposición elevada (+0.35), sombras abiertas (+28) y negros levantados (+15) para interiores diáfanos.',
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
    subtitle: 'Atmósfera Terrosa Profunda',
    category: 'lifestyle',
    description:
      'Subexposición dramática (-0.25), sombras densas y paleta terrosa desaturada para interiores editoriales.',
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
    subtitle: 'Monocromo Mate Neutro',
    category: 'lifestyle',
    description:
      'Conversión monocromática equilibrada con negros suavemente lavados y matiz cálido apenas perceptible.',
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
    subtitle: 'Brisa Costera · Verano',
    category: 'lifestyle',
    description:
      'Paleta veraniega luminosa con cielos aguamarina suaves, luces arenosas cálidas y verdes relajados.',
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
    subtitle: 'Café de Barrio · Cálido',
    category: 'lifestyle',
    description:
      'Estilo editorial cotidiano con sombras moca, negros ligeramente mate (Y=10) y azules suavizados para cafeterías.',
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
    subtitle: 'Documental Fiel · Prensa',
    category: 'lifestyle',
    description:
      'Color honesto de reportaje con rango dinámico recuperado (-20 luces, +18 sombras) y micro-contraste definido.',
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
  // CATEGORÍA 5: BODAS Y EDITORIAL (WEDDING & FINE ART) - 8 Presets (#33-#40)
  // =========================================================================
  {
    id: 'wedding-ivory-vows',
    number: 33,
    name: 'Ivory Vows',
    subtitle: 'Marfil Nupcial',
    category: 'wedding',
    description:
      'Blancos limpios y cremosos, piel luminosa suave, sombras abiertas (+18) y curva mate delicada para ceremonias.',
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
    subtitle: 'Revista Nupcial · Cálido',
    category: 'wedding',
    description:
      'Estética editorial nupcial con calidez champán (+10), altas luces comprimidas (-24) y Split Toning dorado sutil.',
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
    subtitle: 'Jardín Romántico · Salvia',
    category: 'wedding',
    description:
      'Verdes botánicos oliva/salvia desaturados, piel natural radiante y contraste aireado para bodas en exteriores.',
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
    subtitle: 'Ceremonia Monocromo',
    category: 'wedding',
    description:
      'Blanco y negro ceremonial de rango tonal amplio con detalle fino en encajes, contraste elegante y grano 35mm.',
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
    subtitle: 'Recepción Dorada · Velas',
    category: 'wedding',
    description:
      'Calidez íntima para luces de velas y guirnaldas nocturnas con recuperación de altas luces (-28) y sombras bronce.',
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
    subtitle: 'Hora Azul · Elegante',
    category: 'wedding',
    description:
      'Equilibra el crepúsculo azul zafiro en sombras (215°/10%) con pieles cálidas y luces de salón suaves.',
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
    subtitle: 'Formato Medio · Fuji 400H',
    category: 'wedding',
    description:
      'Estética híbrida de formato medio con verdes pastel aireados, piel luminosa, transición suave en blancos y matiz cian sutil.',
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
    subtitle: 'Sol Toscano · Destino',
    category: 'wedding',
    description:
      'Calidez mediterránea para bodas al aire libre con tonos oliva y terracota suaves, altas luces doradas y negros cremosos.',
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
  // CATEGORÍA 6: NOCTURNA Y NEÓN URBANO (NIGHT & STREET) - 8 Presets (#41-#48)
  // =========================================================================
  {
    id: 'night-tokyo-neon',
    number: 41,
    name: 'Tokyo Neon',
    subtitle: 'Neón Urbano · Cian y Magenta',
    category: 'night',
    description:
      'Sombras azul-cian profundas, impulso de neones magenta y cian, y recuperación de farolas (-32).',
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
    subtitle: 'Cian Nocturno · Lluvia',
    category: 'night',
    description:
      'Estética cinematográfica nocturna con balance frío (-14), claridad marcada (+24), dehaze y alto contraste.',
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
    subtitle: 'Farolas Ámbar · Cine Urbano',
    category: 'night',
    description:
      'Equilibra el sodio urbano cálido con sombras azul acero, negros profundos y grano nocturno realista.',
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
    subtitle: 'Nocturna Editorial Mate',
    category: 'night',
    description:
      'Atmósfera nocturna suave con negros lavados (Y=14), contraste contenido y desaturación cinematográfica.',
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
    subtitle: 'Callejero B&W · ISO 3200',
    category: 'night',
    description:
      'Blanco y negro nocturno de alto impacto con contraste dramático (+38), claridad (+28) y grano empujado.',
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
    subtitle: 'Lluvia Neón · Verde Esmeralda',
    category: 'night',
    description:
      'Sombras verde esmeralda cinematográficas (152°/16%) combinadas con reflejos cálidos y claridad urbana (+22).',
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
    subtitle: 'Hora Azul · Horizonte',
    category: 'night',
    description:
      'Cielo azul cobalto limpio para horizontes urbanos al anochecer con ventanas doradas y dehaze arquitectónico (+18).',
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
    subtitle: 'Rojo Carmesí · Callejón',
    category: 'night',
    description:
      'Impulsa letreros rojos y luces de freno carmesí sobre sombras índigo oscuras y contraste dramático.',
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
  // CATEGORÍA 7: PAISAJE Y AVENTURA (LANDSCAPE & NATURE) - 8 Presets (#49-#56)
  // =========================================================================
  {
    id: 'land-alpine-emerald',
    number: 49,
    name: 'Alpine Emerald',
    subtitle: 'Bosque Esmeralda · Montaña',
    category: 'landscape',
    description:
      'Verdes profundos de montaña, cielos cobalto nítidos y recuperación de neblina atmosférica (+22).',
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
    subtitle: 'Atardecer Dorado · Relieve',
    category: 'landscape',
    description:
      'Calidez épica en rocas y arena (+18), realce de naranjas/rojos, recuperación de cielo (-26) y contraste rico.',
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
    subtitle: 'Niebla Nórdica · Desaturado',
    category: 'landscape',
    description:
      'Tonos fríos desaturados (-18), sombras abiertas y atmósfera brumosa suave para climas nublados y costa.',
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
    subtitle: 'Horizonte HDR Natural',
    category: 'landscape',
    description:
      'Rango dinámico expandido (-38 luces, +28 sombras) con claridad (+26), dehaze (+20) y curva S marcada.',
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
    subtitle: 'Bosque Otoñal · Cobre',
    category: 'landscape',
    description:
      'Desplaza amarillos hacia cobre/ámbar, convierte verdes en musgo cálido y añade profundidad terrosa.',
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
    subtitle: 'Glaciar · Nieve y Hielo',
    category: 'landscape',
    description:
      'Blancos limpios para nieve (+14), balance ártico frío (-12), profundidad glaciar en cianes y nitidez de alta montaña.',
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
    subtitle: 'Dunas · Arena y Ocre',
    category: 'landscape',
    description:
      'Esculpe relieves de arena con tonos ocre y terracota cálidos, cielos suaves y resplandor dorado en altas luces.',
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
    subtitle: 'Paisaje B&W · Fine Art',
    category: 'landscape',
    description:
      'Blanco y negro clásico de paisaje con cielos dramáticos oscurecidos, negros obsidiana y fuerte micro-contraste.',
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
  // CATEGORÍA 8: GASTRONOMÍA Y PRODUCTO (FOOD & COMMERCIAL) - 8 Presets (#57-#64)
  // =========================================================================
  {
    id: 'food-crisp-bistro',
    number: 57,
    name: 'Crisp Bistro',
    subtitle: 'Bistró Luminoso · Vajilla',
    category: 'food',
    description:
      'Blancos limpios neutros para platos, micro-contraste apetitoso (+16) y tonos cálidos frescos.',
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
    subtitle: 'Mesa Oscura · Claroscuro',
    category: 'food',
    description:
      'Claroscuro gastronómico (-0.20 EV, sombras -16, viñeta -22) que esculpe texturas de pan, vino y madera.',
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
    subtitle: 'Fresco Natural · Vibrante',
    category: 'food',
    description:
      'Frescura y luminosidad para frutas, ensaladas y bebidas impulsando verdes y amarillos limpios.',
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
    subtitle: 'Tostado Cálido · Café',
    category: 'food',
    description:
      'Paleta profunda para café, cacao y repostería con sombras tabaco, calidez (+14) y azules neutralizados.',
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
    subtitle: 'Catálogo Neutro · E-Commerce',
    category: 'food',
    description:
      'Fidelidad cromática comercial con balance neutro exacto, blancos puros (+10) y nitidez de producto (+14).',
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
    subtitle: 'Panadería · Dorado Suave',
    category: 'food',
    description:
      'Resalta cortezas doradas, harinas y bollería con calidez acogedora (+10), altas luces suaves y textura fina (+14).',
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
    subtitle: 'Cosmética · Editorial',
    category: 'food',
    description:
      'Acabado pulido de estudio para perfumes y cosmética con brillos nacarados, sombras sedosas y saturación elegante.',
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
    subtitle: 'Coctelería · Barra Nocturna',
    category: 'food',
    description:
      'Atmósfera de barra nocturna con destellos en cristal y hielo (+12), tonos ámbar/rubí intensos y viñeta profunda.',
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
  // CATEGORÍA 9: ARQUITECTURA Y MINIMALISMO (ARCHITECTURE) - 8 Presets (#65-#72)
  // =========================================================================
  {
    id: 'arch-concrete-brutalist',
    number: 65,
    name: 'Concrete Brutalist',
    subtitle: 'Hormigón Brutalista',
    category: 'architecture',
    description:
      'Desaturación estructural (-30), micro-contraste arquitectónico (+32) y tonos minerales neutros-fríos.',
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
    subtitle: 'Minimalismo Nórdico',
    category: 'architecture',
    description:
      'Espacios diáfanos luminosos (+0.20 EV), sombras limpias (+22) y saturación contenida con maderas suaves.',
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
    subtitle: 'Acero y Cristal · Urbano',
    category: 'architecture',
    description:
      'Realza fachadas de vidrio y metal con balance frío (-12), azules profundos y contraste geométrico.',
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
    subtitle: 'Piedra y Sol · Mediterráneo',
    category: 'architecture',
    description:
      'Destaca piedra caliza, adobe y geometría solar mediterránea con sombras suaves y azules contenidos.',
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
    subtitle: 'B&W Geométrico · Galería',
    category: 'architecture',
    description:
      'Monocromo de galería de alto contraste (+40) con mezcla de canal azul que oscurece cielos y resalta formas.',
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
    subtitle: 'Terracota · Bauhaus',
    category: 'architecture',
    description:
      'Realza fachadas de arcilla, ladrillo y arquitectura solar con naranjas óxido intensos, cielo azul profundo y líneas limpias.',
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
    subtitle: 'Madera Japonesa · Wabi-Sabi',
    category: 'architecture',
    description:
      'Interiores orgánicos serenos con maderas de cedro naturales, negros suavemente mate (Y=10) y verdes desaturados.',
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
    subtitle: 'Plata Gelatina · B&W Puro',
    category: 'architecture',
    description:
      'Monocromo puro de museo sin grano con blancos puros (+16), sombras arquitectónicas limpias y claridad geométrica (+28).',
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
