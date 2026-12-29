import { CropAspectPreset, CropTransform } from '../types/editor';

export type CropHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export const CROP_ASPECT_PRESETS: Array<{
  id: CropAspectPreset;
  ratio: number | null; // width / height, null for dynamic ('original' | 'free' | 'custom')
}> = [
  { id: 'original', ratio: null },
  { id: 'free', ratio: null },
  { id: '1:1', ratio: 1 },
  { id: '4:5', ratio: 4 / 5 },
  { id: '3:4', ratio: 3 / 4 },
  { id: '2:3', ratio: 2 / 3 },
  { id: '5:4', ratio: 5 / 4 },
  { id: '4:3', ratio: 4 / 3 },
  { id: '3:2', ratio: 3 / 2 },
  { id: '16:9', ratio: 16 / 9 },
  { id: '9:16', ratio: 9 / 16 },
  { id: '21:9', ratio: 21 / 9 },
  { id: 'custom', ratio: null },
];

const MIN_CROP_FRACTION = 0.06;
const EPS = 1e-4;

export function createDefaultCrop(): CropTransform {
  return {
    x: 0,
    y: 0,
    width: 1,
    height: 1,
    aspectPreset: 'original',
    customAspect: { width: 4, height: 5 },
    aspectLocked: false,
    rotation90: 0,
    straighten: 0,
    flipH: false,
    flipV: false,
  };
}

export function normalizeCropTransform(
  raw?: Partial<CropTransform> | null
): CropTransform {
  const def = createDefaultCrop();
  if (!raw || typeof raw !== 'object') return def;

  const rot = raw.rotation90;
  const rotation90: 0 | 90 | 180 | 270 =
    rot === 90 || rot === 180 || rot === 270 ? rot : 0;

  const straighten =
    typeof raw.straighten === 'number' && Number.isFinite(raw.straighten)
      ? Math.max(-45, Math.min(45, raw.straighten))
      : 0;

  const width =
    typeof raw.width === 'number' && Number.isFinite(raw.width)
      ? Math.max(MIN_CROP_FRACTION, Math.min(1, raw.width))
      : 1;
  const height =
    typeof raw.height === 'number' && Number.isFinite(raw.height)
      ? Math.max(MIN_CROP_FRACTION, Math.min(1, raw.height))
      : 1;
  const x =
    typeof raw.x === 'number' && Number.isFinite(raw.x)
      ? Math.max(0, Math.min(1 - width, raw.x))
      : 0;
  const y =
    typeof raw.y === 'number' && Number.isFinite(raw.y)
      ? Math.max(0, Math.min(1 - height, raw.y))
      : 0;

  const validPresets = new Set<CropAspectPreset>(CROP_ASPECT_PRESETS.map((p) => p.id));
  const aspectPreset: CropAspectPreset =
    raw.aspectPreset && validPresets.has(raw.aspectPreset)
      ? raw.aspectPreset
      : 'original';

  const customW =
    raw.customAspect &&
    typeof raw.customAspect.width === 'number' &&
    raw.customAspect.width > 0
      ? Math.max(0.1, Math.min(100, raw.customAspect.width))
      : def.customAspect.width;
  const customH =
    raw.customAspect &&
    typeof raw.customAspect.height === 'number' &&
    raw.customAspect.height > 0
      ? Math.max(0.1, Math.min(100, raw.customAspect.height))
      : def.customAspect.height;

  return {
    x,
    y,
    width,
    height,
    aspectPreset,
    customAspect: { width: customW, height: customH },
    aspectLocked: typeof raw.aspectLocked === 'boolean' ? raw.aspectLocked : false,
    rotation90,
    straighten,
    flipH: Boolean(raw.flipH),
    flipV: Boolean(raw.flipV),
  };
}

export function hasCropEdits(crop: CropTransform): boolean {
  return (
    Math.abs(crop.x) > EPS ||
    Math.abs(crop.y) > EPS ||
    Math.abs(crop.width - 1) > EPS ||
    Math.abs(crop.height - 1) > EPS ||
    crop.rotation90 !== 0 ||
    Math.abs(crop.straighten) > 0.01 ||
    crop.flipH ||
    crop.flipV
  );
}

export function getRotatedBaseDimensions(
  srcW: number,
  srcH: number,
  rotation90: 0 | 90 | 180 | 270
): { baseW: number; baseH: number } {
  if (rotation90 === 90 || rotation90 === 270) {
    return { baseW: Math.max(1, srcH), baseH: Math.max(1, srcW) };
  }
  return { baseW: Math.max(1, srcW), baseH: Math.max(1, srcH) };
}

export function getTargetAspectRatio(
  crop: CropTransform,
  baseW: number,
  baseH: number
): number | null {
  if (crop.aspectPreset === 'free') return null;
  if (crop.aspectPreset === 'original') {
    return baseW / Math.max(1, baseH);
  }
  if (crop.aspectPreset === 'custom') {
    const w = Math.max(0.1, crop.customAspect.width);
    const h = Math.max(0.1, crop.customAspect.height);
    return w / h;
  }
  const found = CROP_ASPECT_PRESETS.find((p) => p.id === crop.aspectPreset);
  return found?.ratio ?? null;
}

/**
 * Checks whether all 4 corners of a normalized crop rect [x, x+w] x [y, y+h]
 * stay 100% inside the rotated base image (zero black corners).
 */
export function isRectInsideRotatedImage(
  x: number,
  y: number,
  w: number,
  h: number,
  baseW: number,
  baseH: number,
  straightenDeg: number
): boolean {
  if (x < -EPS || y < -EPS || x + w > 1 + EPS || y + h > 1 + EPS) return false;
  if (Math.abs(straightenDeg) < 0.001) return true;

  const rad = (straightenDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const halfW = baseW / 2 + 1e-3;
  const halfH = baseH / 2 + 1e-3;

  const x0 = (x - 0.5) * baseW;
  const x1 = (x + w - 0.5) * baseW;
  const y0 = (y - 0.5) * baseH;
  const y1 = (y + h - 0.5) * baseH;

  const corners: Array<[number, number]> = [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];

  for (const [px, py] of corners) {
    const rx = px * cos + py * sin;
    const ry = -px * sin + py * cos;
    if (Math.abs(rx) > halfW || Math.abs(ry) > halfH) {
      return false;
    }
  }
  return true;
}

/**
 * Computes the largest centered normalized rectangle of a given pixel aspect ratio R
 * that fits 100% inside the base image rotated by straightenDeg.
 */
export function computeMaxCenteredRect(
  aspectRatio: number,
  baseW: number,
  baseH: number,
  straightenDeg: number
): { x: number; y: number; width: number; height: number } {
  const safeR = Math.max(0.05, Math.min(20, aspectRatio));
  const rad = (straightenDeg * Math.PI) / 180;
  const c = Math.abs(Math.cos(rad));
  const s = Math.abs(Math.sin(rad));

  const maxHalfHByW = baseW / 2 / (safeR * c + s);
  const maxHalfHByH = baseH / 2 / (safeR * s + c);
  const halfH = Math.min(maxHalfHByW, maxHalfHByH);
  const halfW = safeR * halfH;

  const width = Math.max(MIN_CROP_FRACTION, Math.min(1, (halfW * 2) / baseW));
  const height = Math.max(MIN_CROP_FRACTION, Math.min(1, (halfH * 2) / baseH));

  return {
    x: (1 - width) / 2,
    y: (1 - height) / 2,
    width,
    height,
  };
}

/**
 * Ensures any crop rect stays 100% within the rotated image polygon.
 * First attempts shifting the center toward (0.5, 0.5); if still too large
 * (e.g. after increasing straighten angle), smoothly shrinks preserving current aspect ratio.
 */
export function clampCropToRotatedBounds(
  crop: CropTransform,
  baseW: number,
  baseH: number
): CropTransform {
  let x = Math.max(0, Math.min(1 - MIN_CROP_FRACTION, crop.x));
  let y = Math.max(0, Math.min(1 - MIN_CROP_FRACTION, crop.y));
  let w = Math.max(MIN_CROP_FRACTION, Math.min(1 - x, crop.width));
  let h = Math.max(MIN_CROP_FRACTION, Math.min(1 - y, crop.height));

  if (isRectInsideRotatedImage(x, y, w, h, baseW, baseH, crop.straighten)) {
    return { ...crop, x, y, width: w, height: h };
  }

  const currentAspect = (w * baseW) / Math.max(1e-5, h * baseH);
  const maxCentered = computeMaxCenteredRect(
    currentAspect,
    baseW,
    baseH,
    crop.straighten
  );

  // Shrink if larger than maximum inscribed rectangle at this angle
  if (w > maxCentered.width || h > maxCentered.height) {
    const shrink = Math.min(maxCentered.width / w, maxCentered.height / h);
    const cx = x + w / 2;
    const cy = y + h / 2;
    w = Math.max(MIN_CROP_FRACTION, w * shrink);
    h = Math.max(MIN_CROP_FRACTION, h * shrink);
    x = cx - w / 2;
    y = cy - h / 2;
  }

  // Binary search pulling the center toward (0.5, 0.5) until all 4 corners are valid
  const cx = x + w / 2;
  const cy = y + h / 2;
  if (!isRectInsideRotatedImage(cx - w / 2, cy - h / 2, w, h, baseW, baseH, crop.straighten)) {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      const tcx = cx + (0.5 - cx) * mid;
      const tcy = cy + (0.5 - cy) * mid;
      if (
        isRectInsideRotatedImage(
          tcx - w / 2,
          tcy - h / 2,
          w,
          h,
          baseW,
          baseH,
          crop.straighten
        )
      ) {
        hi = mid;
      } else {
        lo = mid;
      }
    }
    const finalCx = cx + (0.5 - cx) * hi;
    const finalCy = cy + (0.5 - cy) * hi;
    x = finalCx - w / 2;
    y = finalCy - h / 2;
  }

  return {
    ...crop,
    x: Math.max(0, Math.min(1 - w, x)),
    y: Math.max(0, Math.min(1 - h, y)),
    width: w,
    height: h,
  };
}

export function applyAspectPreset(
  crop: CropTransform,
  preset: CropAspectPreset,
  baseW: number,
  baseH: number,
  customAspect?: { width: number; height: number }
): CropTransform {
  const nextCustom = customAspect ?? crop.customAspect;
  const draft: CropTransform = {
    ...crop,
    aspectPreset: preset,
    customAspect: nextCustom,
    aspectLocked: preset !== 'free',
  };

  if (preset === 'free') {
    return clampCropToRotatedBounds(draft, baseW, baseH);
  }

  const targetR = getTargetAspectRatio(draft, baseW, baseH);
  if (!targetR) return draft;

  const rect = computeMaxCenteredRect(targetR, baseW, baseH, draft.straighten);
  return {
    ...draft,
    x: rect.x,
    y: rect.y,
    width: rect.width,
    height: rect.height,
  };
}

const SWAP_PRESET_MAP: Partial<Record<CropAspectPreset, CropAspectPreset>> = {
  '4:5': '5:4',
  '5:4': '4:5',
  '3:4': '4:3',
  '4:3': '3:4',
  '2:3': '3:2',
  '3:2': '2:3',
  '16:9': '9:16',
  '9:16': '16:9',
};

export function swapCropOrientation(
  crop: CropTransform,
  baseW: number,
  baseH: number
): CropTransform {
  const swappedPreset = SWAP_PRESET_MAP[crop.aspectPreset];
  if (swappedPreset) {
    return applyAspectPreset(crop, swappedPreset, baseW, baseH);
  }

  if (crop.aspectPreset === 'custom') {
    return applyAspectPreset(crop, 'custom', baseW, baseH, {
      width: crop.customAspect.height,
      height: crop.customAspect.width,
    });
  }

  // For 'original', 'free', '21:9', or '1:1': invert current crop pixel aspect ratio
  const currentPxW = crop.width * baseW;
  const currentPxH = crop.height * baseH;
  const invertedRatio = currentPxH / Math.max(1, currentPxW);
  const rect = computeMaxCenteredRect(invertedRatio, baseW, baseH, crop.straighten);

  if (crop.aspectPreset === '21:9') {
    return {
      ...crop,
      aspectPreset: 'custom',
      customAspect: { width: 9, height: 21 },
      aspectLocked: true,
      ...rect,
    };
  }

  return {
    ...crop,
    ...rect,
  };
}

export function moveCropByDelta(
  startCrop: CropTransform,
  dxNorm: number,
  dyNorm: number,
  baseW: number,
  baseH: number
): CropTransform {
  const targetX = Math.max(0, Math.min(1 - startCrop.width, startCrop.x + dxNorm));
  const targetY = Math.max(0, Math.min(1 - startCrop.height, startCrop.y + dyNorm));

  if (
    isRectInsideRotatedImage(
      targetX,
      targetY,
      startCrop.width,
      startCrop.height,
      baseW,
      baseH,
      startCrop.straighten
    )
  ) {
    return { ...startCrop, x: targetX, y: targetY };
  }

  // Binary search maximum valid movement fraction along (dx, dy)
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2;
    const tx = startCrop.x + (targetX - startCrop.x) * mid;
    const ty = startCrop.y + (targetY - startCrop.y) * mid;
    if (
      isRectInsideRotatedImage(
        tx,
        ty,
        startCrop.width,
        startCrop.height,
        baseW,
        baseH,
        startCrop.straighten
      )
    ) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  return {
    ...startCrop,
    x: startCrop.x + (targetX - startCrop.x) * lo,
    y: startCrop.y + (targetY - startCrop.y) * lo,
  };
}

export function resizeCropByHandle(
  startCrop: CropTransform,
  handle: CropHandle,
  dxNorm: number,
  dyNorm: number,
  baseW: number,
  baseH: number
): CropTransform {
  const lockedRatio = startCrop.aspectLocked
    ? getTargetAspectRatio(startCrop, baseW, baseH) ??
      (startCrop.width * baseW) / Math.max(1e-5, startCrop.height * baseH)
    : null;

  const left0 = startCrop.x;
  const top0 = startCrop.y;
  const right0 = startCrop.x + startCrop.width;
  const bottom0 = startCrop.y + startCrop.height;

  const computeCandidate = (factor: number): { x: number; y: number; w: number; h: number } => {
    const dx = dxNorm * factor;
    const dy = dyNorm * factor;

    let left = left0;
    let right = right0;
    let top = top0;
    let bottom = bottom0;

    if (!lockedRatio) {
      if (handle.includes('w')) left = Math.max(0, Math.min(right0 - MIN_CROP_FRACTION, left0 + dx));
      if (handle.includes('e')) right = Math.min(1, Math.max(left0 + MIN_CROP_FRACTION, right0 + dx));
      if (handle.includes('n')) top = Math.max(0, Math.min(bottom0 - MIN_CROP_FRACTION, top0 + dy));
      if (handle.includes('s')) bottom = Math.min(1, Math.max(top0 + MIN_CROP_FRACTION, bottom0 + dy));
      return { x: left, y: top, w: right - left, h: bottom - top };
    }

    // Locked aspect ratio in normalized space: (w * baseW) / (h * baseH) = lockedRatio
    // => w / h = lockedRatio * (baseH / baseW) = normRatio
    const normRatio = lockedRatio * (baseH / Math.max(1, baseW));
    const minW = Math.max(MIN_CROP_FRACTION, MIN_CROP_FRACTION * normRatio);
    const minH = minW / normRatio;

    const isHorizontalEdge = handle === 'e' || handle === 'w';
    const isVerticalEdge = handle === 'n' || handle === 's';

    if (isHorizontalEdge) {
      const cy = (top0 + bottom0) / 2;
      let newW = handle === 'e' ? right0 + dx - left0 : right0 - (left0 + dx);
      newW = Math.max(minW, Math.min(1, newW));
      let newH = newW / normRatio;
      if (newH > 1) {
        newH = 1;
        newW = newH * normRatio;
      }
      left = handle === 'e' ? left0 : right0 - newW;
      right = left + newW;
      top = cy - newH / 2;
      bottom = cy + newH / 2;
      if (top < 0) {
        bottom -= top;
        top = 0;
      }
      if (bottom > 1) {
        top -= bottom - 1;
        bottom = 1;
      }
      return { x: Math.max(0, left), y: Math.max(0, top), w: newW, h: newH };
    }

    if (isVerticalEdge) {
      const cx = (left0 + right0) / 2;
      let newH = handle === 's' ? bottom0 + dy - top0 : bottom0 - (top0 + dy);
      newH = Math.max(minH, Math.min(1, newH));
      let newW = newH * normRatio;
      if (newW > 1) {
        newW = 1;
        newH = newW / normRatio;
      }
      top = handle === 's' ? top0 : bottom0 - newH;
      bottom = top + newH;
      left = cx - newW / 2;
      right = cx + newW / 2;
      if (left < 0) {
        right -= left;
        left = 0;
      }
      if (right > 1) {
        left -= right - 1;
        right = 1;
      }
      return { x: Math.max(0, left), y: Math.max(0, top), w: newW, h: newH };
    }

    // Corner handles ('nw' | 'ne' | 'se' | 'sw'): anchor opposite corner
    const anchorX = handle.includes('w') ? right0 : left0;
    const anchorY = handle.includes('n') ? bottom0 : top0;

    const rawW = handle.includes('w') ? anchorX - (left0 + dx) : right0 + dx - anchorX;
    const rawH = handle.includes('n') ? anchorY - (top0 + dy) : bottom0 + dy - anchorY;

    // Pick dominant pointer axis for natural feel
    const useWidth = Math.abs(dx * baseW) >= Math.abs(dy * baseH);
    let newW = useWidth ? rawW : rawH * normRatio;
    let newH = newW / normRatio;

    const maxAvailW = handle.includes('w') ? anchorX : 1 - anchorX;
    const maxAvailH = handle.includes('n') ? anchorY : 1 - anchorY;
    const maxW = Math.min(maxAvailW, maxAvailH * normRatio);

    newW = Math.max(minW, Math.min(maxW, newW));
    newH = newW / normRatio;

    left = handle.includes('w') ? anchorX - newW : anchorX;
    top = handle.includes('n') ? anchorY - newH : anchorY;

    return { x: left, y: top, w: newW, h: newH };
  };

  const full = computeCandidate(1);
  if (
    isRectInsideRotatedImage(
      full.x,
      full.y,
      full.w,
      full.h,
      baseW,
      baseH,
      startCrop.straighten
    )
  ) {
    return { ...startCrop, x: full.x, y: full.y, width: full.w, height: full.h };
  }

  // Binary search maximum valid resize step when straighten rotation constrains a corner
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    const c = computeCandidate(mid);
    if (
      isRectInsideRotatedImage(c.x, c.y, c.w, c.h, baseW, baseH, startCrop.straighten)
    ) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const best = computeCandidate(lo);
  return { ...startCrop, x: best.x, y: best.y, width: best.w, height: best.h };
}

export function getCroppedOutputDimensions(
  srcW: number,
  srcH: number,
  crop: CropTransform
): { width: number; height: number } {
  const { baseW, baseH } = getRotatedBaseDimensions(srcW, srcH, crop.rotation90);
  return {
    width: Math.max(1, Math.round(crop.width * baseW)),
    height: Math.max(1, Math.round(crop.height * baseH)),
  };
}

/**
 * Adapts a source photo's crop/transform cleanly to another photo in the batch:
 * - Preserves rotation90, straighten, flipH, flipV, aspectPreset, customAspect, aspectLocked.
 * - For fixed/named/custom aspect presets, centers the maximum valid frame of that ratio
 *   on the target photo's actual dimensions so mixed-orientation batches never break.
 * - For 'free' or 'original', transfers normalized coordinates clamped to valid rotated bounds.
 */
export function adaptCropForTargetPhoto(
  sourceCrop: CropTransform,
  targetSrcW: number,
  targetSrcH: number
): CropTransform {
  const cloned: CropTransform = {
    ...sourceCrop,
    customAspect: { ...sourceCrop.customAspect },
  };
  const { baseW, baseH } = getRotatedBaseDimensions(
    targetSrcW,
    targetSrcH,
    cloned.rotation90
  );

  if (cloned.aspectPreset !== 'free' && cloned.aspectPreset !== 'original') {
    const targetR = getTargetAspectRatio(cloned, baseW, baseH);
    if (targetR) {
      const centered = computeMaxCenteredRect(
        targetR,
        baseW,
        baseH,
        cloned.straighten
      );
      return {
        ...cloned,
        x: centered.x,
        y: centered.y,
        width: centered.width,
        height: centered.height,
      };
    }
  }

  return clampCropToRotatedBounds(cloned, baseW, baseH);
}

/**
 * Renders a source image/bitmap with exact rotation90, flipH/flipV, straighten,
 * and normalized crop window onto any 2D Canvas / OffscreenCanvas context.
 * Matches the CSS transform projection in ImageViewer pixel-for-pixel.
 */
export function drawCroppedTransformedToCanvas(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  crop: CropTransform,
  targetW: number,
  targetH: number
): void {
  const { baseW, baseH } = getRotatedBaseDimensions(srcW, srcH, crop.rotation90);
  const cropPxW = Math.max(1, crop.width * baseW);
  const cropPxH = Math.max(1, crop.height * baseH);
  const cropCenterX = (crop.x + crop.width / 2 - 0.5) * baseW;
  const cropCenterY = (crop.y + crop.height / 2 - 0.5) * baseH;

  const scaleX = targetW / cropPxW;
  const scaleY = targetH / cropPxH;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(targetW / 2, targetH / 2);
  ctx.scale(scaleX, scaleY);
  ctx.translate(-cropCenterX, -cropCenterY);
  if (Math.abs(crop.straighten) > 0.001) {
    ctx.rotate((crop.straighten * Math.PI) / 180);
  }
  if (crop.flipH || crop.flipV) {
    ctx.scale(crop.flipH ? -1 : 1, crop.flipV ? -1 : 1);
  }
  if (crop.rotation90 !== 0) {
    ctx.rotate((crop.rotation90 * Math.PI) / 180);
  }
  ctx.drawImage(source, -srcW / 2, -srcH / 2, srcW, srcH);
  ctx.restore();
}
