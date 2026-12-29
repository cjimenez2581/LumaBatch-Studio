import { createNeutralParams } from '../presets';
import { PhotoItem } from '../types/editor';
import { createDefaultCrop, normalizeCropTransform } from './cropGeometry';
import type { StoredPhotoMeta } from './sessionDb';

const PROXY_MAX_EDGE = 1280;
const SMALL_MAX_EDGE = 148;
const FILMSTRIP_MAX_EDGE = 240;

function fitDimensions(
  w: number,
  h: number,
  maxEdge: number
): { width: number; height: number } {
  const longest = Math.max(w, h);
  if (longest <= maxEdge) return { width: w, height: h };
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
  };
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load image: ${src}`));
    img.src = src;
  });
}

function extractCanvasPixels(
  img: HTMLImageElement,
  width: number,
  height: number
): { pixels: Uint8ClampedArray; dataUrl: string } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  return {
    pixels: new Uint8ClampedArray(imageData.data),
    dataUrl: canvas.toDataURL('image/jpeg', 0.82),
  };
}

export async function createPhotoItemFromFile(file: File): Promise<PhotoItem> {
  const objectUrl = URL.createObjectURL(file);
  const img = await loadImageElement(objectUrl);
  const naturalW = img.naturalWidth;
  const naturalH = img.naturalHeight;

  const proxyDim = fitDimensions(naturalW, naturalH, PROXY_MAX_EDGE);
  const smallDim = fitDimensions(naturalW, naturalH, SMALL_MAX_EDGE);
  const thumbDim = fitDimensions(naturalW, naturalH, FILMSTRIP_MAX_EDGE);

  const proxy = extractCanvasPixels(img, proxyDim.width, proxyDim.height);
  const small = extractCanvasPixels(img, smallDim.width, smallDim.height);
  const thumb = extractCanvasPixels(img, thumbDim.width, thumbDim.height);

  return {
    id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: file.name,
    sourceUrl: objectUrl,
    file,
    width: naturalW,
    height: naturalH,
    fileSize: file.size,
    isSample: false,
    thumbnailUrl: thumb.dataUrl,
    proxyWidth: proxyDim.width,
    proxyHeight: proxyDim.height,
    proxyPixels: proxy.pixels,
    smallWidth: smallDim.width,
    smallHeight: smallDim.height,
    smallPixels: small.pixels,
    presetId: null,
    presetStrength: 100,
    manualAdjustments: createNeutralParams(),
    customCurveOverride: null,
    crop: createDefaultCrop(),
    status: 'pending',
    selected: true,
  };
}

export async function restorePhotoItemFromStored(
  meta: StoredPhotoMeta,
  blob: Blob
): Promise<PhotoItem> {
  const file =
    blob instanceof File
      ? blob
      : new File([blob], meta.name, { type: blob.type || 'image/jpeg' });
  const objectUrl = URL.createObjectURL(file);
  const img = await loadImageElement(objectUrl);
  const naturalW = img.naturalWidth;
  const naturalH = img.naturalHeight;

  const proxyDim = fitDimensions(naturalW, naturalH, PROXY_MAX_EDGE);
  const smallDim = fitDimensions(naturalW, naturalH, SMALL_MAX_EDGE);
  const thumbDim = fitDimensions(naturalW, naturalH, FILMSTRIP_MAX_EDGE);

  const proxy = extractCanvasPixels(img, proxyDim.width, proxyDim.height);
  const small = extractCanvasPixels(img, smallDim.width, smallDim.height);
  const thumb = extractCanvasPixels(img, thumbDim.width, thumbDim.height);

  const neutral = createNeutralParams();

  return {
    id: meta.id,
    name: meta.name,
    sourceUrl: objectUrl,
    file,
    width: naturalW,
    height: naturalH,
    fileSize: meta.fileSize ?? file.size,
    isSample: false,
    thumbnailUrl: thumb.dataUrl,
    proxyWidth: proxyDim.width,
    proxyHeight: proxyDim.height,
    proxyPixels: proxy.pixels,
    smallWidth: smallDim.width,
    smallHeight: smallDim.height,
    smallPixels: small.pixels,
    presetId: meta.presetId ?? null,
    presetStrength: typeof meta.presetStrength === 'number' ? meta.presetStrength : 100,
    manualAdjustments: meta.manualAdjustments
      ? {
          ...neutral,
          ...meta.manualAdjustments,
          hsl: { ...neutral.hsl, ...(meta.manualAdjustments.hsl ?? {}) },
          bwMixer: { ...neutral.bwMixer, ...(meta.manualAdjustments.bwMixer ?? {}) },
          splitToning: {
            ...neutral.splitToning,
            ...(meta.manualAdjustments.splitToning ?? {}),
          },
          grain: { ...neutral.grain, ...(meta.manualAdjustments.grain ?? {}) },
          vignette: { ...neutral.vignette, ...(meta.manualAdjustments.vignette ?? {}) },
        }
      : neutral,
    customCurveOverride: meta.customCurveOverride ?? null,
    crop: normalizeCropTransform(meta.crop),
    status: meta.status === 'applied' ? 'applied' : 'pending',
    selected: typeof meta.selected === 'boolean' ? meta.selected : true,
  };
}
