export type HslChannelKey =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'cyan'
  | 'blue'
  | 'purple'
  | 'magenta';

export interface HslChannelAdjustment {
  h: number; // -100 to +100
  s: number; // -100 to +100
  l: number; // -100 to +100
}

export type HslMap = Record<HslChannelKey, HslChannelAdjustment>;

export interface CurvePoint {
  x: number; // 0 to 255
  y: number; // 0 to 255
}

export interface SplitToningSettings {
  highlightHue: number; // 0 to 360
  highlightSat: number; // 0 to 100
  shadowHue: number; // 0 to 360
  shadowSat: number; // 0 to 100
  balance: number; // -100 to +100
}

export interface GrainSettings {
  amount: number; // 0 to 100
  size: number; // 0 to 100
  roughness: number; // 0 to 100
}

export interface VignetteSettings {
  amount: number; // -100 to +100 (negative darkens edges)
  midpoint: number; // 0 to 100
  feather: number; // 0 to 100
}

export interface BwMixer {
  red: number; // 0 to 100 (percentage weight)
  green: number; // 0 to 100
  blue: number; // 0 to 100
}

export interface EditParameters {
  // White Balance & Light
  temperature: number; // -100 to +100
  tint: number; // -100 to +100
  exposure: number; // -3.0 to +3.0 EV
  contrast: number; // -100 to +100
  highlights: number; // -100 to +100
  shadows: number; // -100 to +100
  whites: number; // -100 to +100
  blacks: number; // -100 to +100

  // Presence
  clarity: number; // -100 to +100
  dehaze: number; // -100 to +100
  vibrance: number; // -100 to +100
  saturation: number; // -100 to +100

  // Monochrome
  bwEnabled: boolean;
  bwMixer: BwMixer;

  // Color Mixer
  hsl: HslMap;

  // Tone Curve (monotone spline control points)
  toneCurve: CurvePoint[];

  // Split Toning / Color Grading
  splitToning: SplitToningSettings;

  // Effects
  grain: GrainSettings;
  vignette: VignetteSettings;
}

export type PresetCategory =
  | 'underwater'
  | 'boudoir'
  | 'film'
  | 'lifestyle'
  | 'wedding'
  | 'night'
  | 'landscape'
  | 'food'
  | 'architecture'
  | 'custom';

export interface PresetDefinition {
  id: string;
  number?: number;
  name: string;
  subtitle: string;
  category: PresetCategory;
  description: string;
  featured?: boolean;
  isCustom?: boolean;
  params: EditParameters;
}

export type CropAspectPreset =
  | 'original'
  | 'free'
  | '1:1'
  | '4:5'
  | '3:4'
  | '2:3'
  | '5:4'
  | '4:3'
  | '3:2'
  | '16:9'
  | '9:16'
  | '21:9'
  | 'custom';

export type CropGridOverlay = 'thirds' | 'golden' | 'diagonal' | 'none';

export interface CropTransform {
  x: number; // 0 to 1 (left edge in coarse-rotated base frame)
  y: number; // 0 to 1 (top edge in coarse-rotated base frame)
  width: number; // 0.05 to 1
  height: number; // 0.05 to 1
  aspectPreset: CropAspectPreset;
  customAspect: {
    width: number;
    height: number;
  };
  aspectLocked: boolean;
  rotation90: 0 | 90 | 180 | 270;
  straighten: number; // -45 to +45 degrees
  flipH: boolean;
  flipV: boolean;
}

export interface PhotoItem {
  id: string;
  name: string;
  sourceUrl: string;
  file?: File;
  width: number;
  height: number;
  fileSize?: number;
  isSample?: boolean;
  thumbnailUrl: string;
  proxyWidth: number;
  proxyHeight: number;
  proxyPixels: Uint8ClampedArray;
  smallWidth: number;
  smallHeight: number;
  smallPixels: Uint8ClampedArray;
  presetId: string | null;
  presetStrength: number; // 0 to 100
  manualAdjustments: EditParameters;
  customCurveOverride: CurvePoint[] | null;
  crop: CropTransform;
  status: 'pending' | 'applied';
  selected: boolean;
}

export interface HistogramData {
  r: Uint32Array;
  g: Uint32Array;
  b: Uint32Array;
  luma: Uint32Array;
  maxCount: number;
}

export type ExportFormat = 'image/jpeg' | 'image/png' | 'image/webp';
export type ExportScaleMode = 'original' | '75' | '50' | 'max2048' | 'max1080';
export type ExportScope = 'all' | 'selected';
export type ExportDestination = 'zip' | 'folder';

export interface ExportConfig {
  format: ExportFormat;
  quality: number; // 10 to 100
  scaleMode: ExportScaleMode;
  prefix: string;
  scope: ExportScope;
  destination: ExportDestination;
}

export interface BatchProgress {
  running: boolean;
  completed: number;
  total: number;
  percentage: number;
  currentFileName: string;
  phase: 'idle' | 'rendering' | 'packaging' | 'saving' | 'done' | 'cancelled' | 'error';
  errorMessage?: string;
}
