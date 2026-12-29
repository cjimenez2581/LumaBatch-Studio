import { CurvePoint, EditParameters, HistogramData, HslChannelKey } from '../types/editor';

/**
 * Pure TypeScript 10-stage color grading & film pipeline.
 * Zero DOM dependencies so it executes natively inside Web Workers at full speed.
 */

const HSL_BANDS: Array<{ key: HslChannelKey; center: number; width: number }> = [
  { key: 'red', center: 0, width: 32 },
  { key: 'orange', center: 30, width: 30 },
  { key: 'yellow', center: 60, width: 34 },
  { key: 'green', center: 120, width: 55 },
  { key: 'cyan', center: 185, width: 42 },
  { key: 'blue', center: 230, width: 44 },
  { key: 'purple', center: 275, width: 40 },
  { key: 'magenta', center: 320, width: 40 },
];

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

/**
 * Builds a smooth 256-entry Tone Curve LUT using Monotone Cubic Hermite Spline
 * (Fritsch-Carlson method) so lifted blacks, compressed highlights, and S-curves
 * render with analog silkiness and zero ringing/overshoot.
 */
export function buildToneCurveLUT(points: CurvePoint[]): Uint8Array {
  const lut = new Uint8Array(256);
  const sorted = [...points]
    .map((p) => ({
      x: Math.max(0, Math.min(255, p.x)),
      y: Math.max(0, Math.min(255, p.y)),
    }))
    .sort((a, b) => a.x - b.x);

  // Deduplicate identical x coordinates
  const pts: CurvePoint[] = [];
  for (const pt of sorted) {
    if (pts.length === 0 || pt.x - pts[pts.length - 1].x > 0.5) {
      pts.push(pt);
    } else {
      pts[pts.length - 1] = pt;
    }
  }

  if (pts.length === 0) {
    for (let i = 0; i < 256; i++) lut[i] = i;
    return lut;
  }
  if (pts.length === 1) {
    lut.fill(Math.round(pts[0].y));
    return lut;
  }

  const n = pts.length;
  const dx: number[] = new Array(n - 1);
  const dy: number[] = new Array(n - 1);
  const m: number[] = new Array(n - 1);

  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1].x - pts[i].x;
    dy[i] = pts[i + 1].y - pts[i].y;
    m[i] = dy[i] / Math.max(1e-5, dx[i]);
  }

  const tangents: number[] = new Array(n);
  tangents[0] = m[0];
  tangents[n - 1] = m[n - 2];

  for (let i = 1; i < n - 1; i++) {
    if (m[i - 1] * m[i] <= 0) {
      tangents[i] = 0;
    } else {
      const common = dx[i - 1] + dx[i];
      tangents[i] =
        (3 * common) / ((common + dx[i]) / m[i - 1] + (common + dx[i - 1]) / m[i]);
    }
  }

  let seg = 0;
  for (let x = 0; x < 256; x++) {
    if (x <= pts[0].x) {
      lut[x] = Math.round(clamp255(pts[0].y));
      continue;
    }
    if (x >= pts[n - 1].x) {
      lut[x] = Math.round(clamp255(pts[n - 1].y));
      continue;
    }
    while (seg < n - 2 && x > pts[seg + 1].x) {
      seg++;
    }
    const h = dx[seg];
    const t = (x - pts[seg].x) / Math.max(1e-5, h);
    const t2 = t * t;
    const t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h10 = t3 - 2 * t2 + t;
    const h01 = -2 * t3 + 3 * t2;
    const h11 = t3 - t2;
    const y =
      h00 * pts[seg].y +
      h10 * h * tangents[seg] +
      h01 * pts[seg + 1].y +
      h11 * h * tangents[seg + 1];
    lut[x] = Math.round(clamp255(y));
  }

  return lut;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const max = r > g ? (r > b ? r : b) : g > b ? g : b;
  const min = r < g ? (r < b ? r : b) : g < b ? g : b;
  const l = (max + min) * 0.5;
  const d = max - min;
  if (d < 1e-6) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) {
    h = (g - b) / d + (g < b ? 6 : 0);
  } else if (max === g) {
    h = (b - r) / d + 2;
  } else {
    h = (r - g) / d + 4;
  }
  return [h * 60, s, l];
}

function hueToRgb(p: number, q: number, t: number): number {
  let tt = t;
  if (tt < 0) tt += 1;
  if (tt > 1) tt -= 1;
  if (tt < 1 / 6) return p + (q - p) * 6 * tt;
  if (tt < 0.5) return q;
  if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
  return p;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s <= 1e-6) return [l, l, l];
  const hn = (((h % 360) + 360) % 360) / 360;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    hueToRgb(p, q, hn + 1 / 3),
    hueToRgb(p, q, hn),
    hueToRgb(p, q, hn - 1 / 3),
  ];
}

function hueDistance(h1: number, h2: number): number {
  const diff = Math.abs(h1 - h2) % 360;
  return diff > 180 ? 360 - diff : diff;
}

/**
 * Fast separable 1D box blur on luminance buffer for Clarity micro-contrast / romantic bloom.
 */
function computeBlurredLuminance(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number
): Float32Array {
  const len = width * height;
  const lum = new Float32Array(len);
  for (let i = 0, p = 0; i < len; i++, p += 4) {
    lum[i] = (0.299 * src[p] + 0.587 * src[p + 1] + 0.114 * src[p + 2]) / 255;
  }

  const temp = new Float32Array(len);
  const out = new Float32Array(len);
  const r = Math.max(1, Math.min(radius, 18));
  const win = 2 * r + 1;

  // Horizontal pass
  for (let y = 0; y < height; y++) {
    const row = y * width;
    let sum = 0;
    for (let dx = -r; dx <= r; dx++) {
      const cx = dx < 0 ? 0 : dx >= width ? width - 1 : dx;
      sum += lum[row + cx];
    }
    for (let x = 0; x < width; x++) {
      temp[row + x] = sum / win;
      const removeX = x - r < 0 ? 0 : x - r;
      const addX = x + r + 1 >= width ? width - 1 : x + r + 1;
      sum += lum[row + addX] - lum[row + removeX];
    }
  }

  // Vertical pass
  for (let x = 0; x < width; x++) {
    let sum = 0;
    for (let dy = -r; dy <= r; dy++) {
      const cy = dy < 0 ? 0 : dy >= height ? height - 1 : dy;
      sum += temp[cy * width + x];
    }
    for (let y = 0; y < height; y++) {
      out[y * width + x] = sum / win;
      const removeY = y - r < 0 ? 0 : y - r;
      const addY = y + r + 1 >= height ? height - 1 : y + r + 1;
      sum += temp[addY * width + x] - temp[removeY * width + x];
    }
  }

  return out;
}

/**
 * Fast deterministic hash for analog film grain without external RNG state overhead.
 */
function hashNoise(x: number, y: number): number {
  let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  n = (n ^ (n >>> 13)) * 1274126177;
  n = n ^ (n >>> 16);
  return ((n >>> 0) / 4294967295) * 2 - 1;
}

export interface ProcessResult {
  pixels: Uint8ClampedArray;
  histogram: HistogramData;
}

/**
 * Runs the complete 10-stage color grading pipeline over RGBA pixel buffer.
 * Returns a new Uint8ClampedArray (preserving source buffer untouched) plus RGB histogram.
 */
export function processImageBuffer(
  source: Uint8ClampedArray,
  width: number,
  height: number,
  params: EditParameters,
  computeHistogram = true
): ProcessResult {
  const pixelCount = width * height;
  const out = new Uint8ClampedArray(source.length);

  // Precompute parameters outside pixel loop
  const tempNorm = params.temperature / 100;
  const tintNorm = params.tint / 100;
  // Calibrated white balance RGB multipliers (restores red strongly on positive temp)
  const wbR = 1 + tempNorm * 0.38 + tintNorm * 0.14;
  const wbG = 1 + tempNorm * 0.04 - tintNorm * 0.22;
  const wbB = 1 - tempNorm * 0.36 + tintNorm * 0.14;

  const expGain = Math.pow(2, params.exposure);
  const contrastFactor = 1 + params.contrast / 100;
  const highlightsNorm = params.highlights / 100;
  const shadowsNorm = params.shadows / 100;
  const whitesNorm = params.whites / 100;
  const blacksNorm = params.blacks / 100;
  const dehazeNorm = params.dehaze / 100;
  const clarityNorm = params.clarity / 100;
  const vibranceNorm = params.vibrance / 100;
  const satNorm = params.saturation / 100;

  // Clarity blurred luminance (only computed when needed)
  const clarityBlur =
    Math.abs(clarityNorm) > 0.005
      ? computeBlurredLuminance(
          source,
          width,
          height,
          Math.max(2, Math.round(Math.min(width, height) * 0.012))
        )
      : null;

  // Check if any HSL adjustments are non-zero
  let hasHsl = false;
  for (let i = 0; i < HSL_BANDS.length; i++) {
    const adj = params.hsl[HSL_BANDS[i].key];
    if (Math.abs(adj.h) > 0.1 || Math.abs(adj.s) > 0.1 || Math.abs(adj.l) > 0.1) {
      hasHsl = true;
      break;
    }
  }

  // B&W mixer normalized weights
  const bwSum = Math.max(
    1,
    params.bwMixer.red + params.bwMixer.green + params.bwMixer.blue
  );
  const bwR = params.bwMixer.red / bwSum;
  const bwG = params.bwMixer.green / bwSum;
  const bwB = params.bwMixer.blue / bwSum;

  // Tone Curve LUT
  const curveLUT = buildToneCurveLUT(params.toneCurve);

  // Split Toning colors (converted once to RGB)
  const hasSplitHigh = params.splitToning.highlightSat > 0.2;
  const hasSplitShad = params.splitToning.shadowSat > 0.2;
  const [stHR, stHG, stHB] = hasSplitHigh
    ? hslToRgb(params.splitToning.highlightHue, 1, 0.5)
    : [0, 0, 0];
  const [stSR, stSG, stSB] = hasSplitShad
    ? hslToRgb(params.splitToning.shadowHue, 1, 0.5)
    : [0, 0, 0];
  const stHighAmt = (params.splitToning.highlightSat / 100) * 0.42;
  const stShadAmt = (params.splitToning.shadowSat / 100) * 0.42;
  const stBalance = (params.splitToning.balance / 100) * 0.25;

  // Film Grain parameters
  const grainAmt = (params.grain.amount / 100) * 0.14;
  const grainScale = Math.max(1, 0.75 + (params.grain.size / 100) * 2.4);
  const grainRough = 0.4 + (params.grain.roughness / 100) * 0.6;
  const hasGrain = grainAmt > 0.001;

  // Vignette parameters
  const vigAmt = params.vignette.amount / 100;
  const hasVig = Math.abs(vigAmt) > 0.005;
  const vigMid = 0.25 + (params.vignette.midpoint / 100) * 0.55;
  const vigFeather = Math.max(0.12, (params.vignette.feather / 100) * 0.85);
  const invHalfW = 2 / Math.max(1, width);
  const invHalfH = 2 / Math.max(1, height);

  // Histogram buffers
  const histR = new Uint32Array(256);
  const histG = new Uint32Array(256);
  const histB = new Uint32Array(256);
  const histL = new Uint32Array(256);

  for (let idx = 0, p = 0; idx < pixelCount; idx++, p += 4) {
    // 1. White Balance & Exposure
    let r = (source[p] / 255) * wbR * expGain;
    let g = (source[p + 1] / 255) * wbG * expGain;
    let b = (source[p + 2] / 255) * wbB * expGain;

    // 2. Dehaze (atmospheric/underwater veil removal or ethereal soft haze)
    if (Math.abs(dehazeNorm) > 0.005) {
      if (dehazeNorm > 0) {
        const blackCut = dehazeNorm * 0.12;
        const scale = 1 / (1 - blackCut);
        r = (r - blackCut) * scale;
        g = (g - blackCut) * scale;
        b = (b - blackCut) * scale;
        // Slight local contrast + saturation recovery from dehaze
        const lD = 0.299 * r + 0.587 * g + 0.114 * b;
        const satBoost = 1 + dehazeNorm * 0.18;
        r = lD + (r - lD) * satBoost;
        g = lD + (g - lD) * satBoost;
        b = lD + (b - lD) * satBoost;
      } else {
        // Negative dehaze: soft ethereal glow/veil
        const lift = -dehazeNorm * 0.09;
        r = r * (1 - lift) + lift * 0.92;
        g = g * (1 - lift) + lift * 0.9;
        b = b * (1 - lift) + lift * 0.88;
      }
    }

    r = clamp01(r);
    g = clamp01(g);
    b = clamp01(b);

    // 3. Tonal Zones: Highlights, Shadows, Whites, Blacks, Contrast
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    let toneDelta = 0;

    if (highlightsNorm !== 0) {
      // Smooth bell targeting bright highlights (0.55..1.0)
      const hMask = lum > 0.35 ? Math.pow((lum - 0.35) / 0.65, 1.55) : 0;
      toneDelta += highlightsNorm * 0.34 * hMask;
    }
    if (shadowsNorm !== 0) {
      // Smooth mask targeting shadows (0.0..0.55)
      const sMask = lum < 0.65 ? Math.pow((0.65 - lum) / 0.65, 1.55) : 0;
      toneDelta += shadowsNorm * 0.32 * sMask * (0.25 + lum * 0.75);
    }
    if (whitesNorm !== 0) {
      const wMask = Math.pow(lum, 2.2);
      toneDelta += whitesNorm * 0.22 * wMask;
    }
    if (blacksNorm !== 0) {
      const bMask = Math.pow(1 - lum, 2.4);
      toneDelta += blacksNorm * 0.18 * bMask;
    }

    if (toneDelta !== 0) {
      r = clamp01(r + toneDelta);
      g = clamp01(g + toneDelta);
      b = clamp01(b + toneDelta);
    }

    // Sigmoid-friendly Contrast around mid-grey 0.5
    if (contrastFactor !== 1) {
      r = clamp01((r - 0.5) * contrastFactor + 0.5);
      g = clamp01((g - 0.5) * contrastFactor + 0.5);
      b = clamp01((b - 0.5) * contrastFactor + 0.5);
    }

    // 4. Clarity (Local micro-contrast or romantic skin bloom when negative)
    if (clarityBlur !== null) {
      const origLum = 0.299 * r + 0.587 * g + 0.114 * b;
      const detail = origLum - clarityBlur[idx];
      // Protect extreme highlights & blacks from halos
      const midWeight = 4 * origLum * (1 - origLum);
      const clarityDelta = detail * clarityNorm * 0.85 * (0.35 + 0.65 * midWeight);
      r = clamp01(r + clarityDelta);
      g = clamp01(g + clarityDelta);
      b = clamp01(b + clarityDelta);
    }

    // 5. Monochrome B&W Channel Mixer OR 8-Band HSL + Vibrance/Saturation
    if (params.bwEnabled) {
      const gray = clamp01(r * bwR + g * bwG + b * bwB);
      r = gray;
      g = gray;
      b = gray;
    } else {
      if (hasHsl) {
        let [h, s, l] = rgbToHsl(r, g, b);
        if (s > 0.015) {
          let dh = 0;
          let ds = 0;
          let dl = 0;
          for (let bi = 0; bi < HSL_BANDS.length; bi++) {
            const band = HSL_BANDS[bi];
            const adj = params.hsl[band.key];
            if (adj.h === 0 && adj.s === 0 && adj.l === 0) continue;
            const dist = hueDistance(h, band.center);
            if (dist < band.width) {
              const t = dist / band.width;
              // Smooth raised-cosine falloff
              const w = 0.5 * (1 + Math.cos(Math.PI * t));
              dh += adj.h * w;
              ds += adj.s * w;
              dl += adj.l * w;
            }
          }
          if (dh !== 0 || ds !== 0 || dl !== 0) {
            h = (h + dh * 0.45 + 360) % 360;
            const sScale = ds >= 0 ? 1 + (ds / 100) * 0.95 : 1 + ds / 100;
            s = clamp01(s * sScale);
            // Weight luminance shift by saturation so neutral whites/grays stay pure
            const satWeight = Math.min(1, s * 2.2);
            l = clamp01(l + (dl / 100) * 0.24 * satWeight);
            const rgb = hslToRgb(h, s, l);
            r = rgb[0];
            g = rgb[1];
            b = rgb[2];
          }
        }
      }

      // 6. Vibrance (skin-tone aware) & Saturation
      if (vibranceNorm !== 0 || satNorm !== 0) {
        const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
        const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
        const avg = (r + g + b) / 3;
        const curSat = maxC - minC;

        let totalSatBoost = satNorm;
        if (vibranceNorm !== 0) {
          // Dampen vibrance on already saturated pixels and warm skin tones
          const skinProtect = r > g && g > b ? 0.65 : 1.0;
          totalSatBoost += vibranceNorm * (1 - curSat) * skinProtect * 0.85;
        }
        const mult = Math.max(0, 1 + totalSatBoost);
        r = clamp01(avg + (r - avg) * mult);
        g = clamp01(avg + (g - avg) * mult);
        b = clamp01(avg + (b - avg) * mult);
      }
    }

    // 7. Monotone Spline Tone Curve LUT
    r = curveLUT[Math.round(r * 255)] / 255;
    g = curveLUT[Math.round(g * 255)] / 255;
    b = curveLUT[Math.round(b * 255)] / 255;

    // 8. Split Toning / Color Grading (Highlights & Shadows)
    if (hasSplitHigh || hasSplitShad) {
      const lSt = 0.299 * r + 0.587 * g + 0.114 * b;
      const pivot = clamp01(0.5 - stBalance);
      if (hasSplitHigh) {
        const hw = clamp01((lSt - pivot * 0.65) / (1 - pivot * 0.65)) * stHighAmt;
        r = clamp01(r + (stHR - 0.5) * hw);
        g = clamp01(g + (stHG - 0.5) * hw);
        b = clamp01(b + (stHB - 0.5) * hw);
      }
      if (hasSplitShad) {
        const sw = clamp01(1 - lSt / Math.max(0.2, pivot * 1.35)) * stShadAmt;
        r = clamp01(r + (stSR - 0.5) * sw);
        g = clamp01(g + (stSG - 0.5) * sw);
        b = clamp01(b + (stSB - 0.5) * sw);
      }
    }

    // 9. Optical Radial Vignette
    if (hasVig) {
      const x = idx % width;
      const y = (idx - x) / width;
      const nx = x * invHalfW - 1;
      const ny = y * invHalfH - 1;
      const dist = Math.sqrt(nx * nx + ny * ny) / 1.41421356;
      if (dist > vigMid) {
        const vT = clamp01((dist - vigMid) / vigFeather);
        // Smoothstep radial roll-off
        const smooth = vT * vT * (3 - 2 * vT);
        const factor = 1 + vigAmt * smooth * 0.85;
        r = clamp01(r * factor);
        g = clamp01(g * factor);
        b = clamp01(b * factor);
      }
    }

    // 10. Procedural Analog Film Grain (Midtone-weighted, deterministic size & roughness)
    if (hasGrain) {
      const x = idx % width;
      const y = (idx - x) / width;
      const gx = Math.floor(x / grainScale);
      const gy = Math.floor(y / grainScale);
      const coarse = hashNoise(gx, gy);
      const fine = hashNoise(x, y);
      const noise = coarse * (1 - grainRough * 0.45) + fine * (grainRough * 0.45);
      const lGr = 0.299 * r + 0.587 * g + 0.114 * b;
      // Film emulsion grain peaks in midtones and tapers softly in pure blacks/whites
      const emulsionWeight = 0.35 + 0.65 * (4 * lGr * (1 - lGr));
      const delta = noise * grainAmt * emulsionWeight;
      r = clamp01(r + delta);
      g = clamp01(g + delta);
      b = clamp01(b + delta);
    }

    const rByte = (r * 255 + 0.5) | 0;
    const gByte = (g * 255 + 0.5) | 0;
    const bByte = (b * 255 + 0.5) | 0;

    out[p] = rByte;
    out[p + 1] = gByte;
    out[p + 2] = bByte;
    out[p + 3] = source[p + 3];

    if (computeHistogram) {
      histR[rByte]++;
      histG[gByte]++;
      histB[bByte]++;
      const lByte = (0.299 * rByte + 0.587 * gByte + 0.114 * bByte + 0.5) | 0;
      histL[lByte]++;
    }
  }

  let maxCount = 1;
  if (computeHistogram) {
    // Exclude extreme 0 and 255 clipping spikes slightly if inner bins exist, else use max
    for (let i = 2; i < 254; i++) {
      if (histR[i] > maxCount) maxCount = histR[i];
      if (histG[i] > maxCount) maxCount = histG[i];
      if (histB[i] > maxCount) maxCount = histB[i];
      if (histL[i] > maxCount) maxCount = histL[i];
    }
    if (maxCount <= 1) {
      for (let i = 0; i < 256; i++) {
        if (histL[i] > maxCount) maxCount = histL[i];
      }
    }
  }

  return {
    pixels: out,
    histogram: {
      r: histR,
      g: histG,
      b: histB,
      luma: histL,
      maxCount,
    },
  };
}
