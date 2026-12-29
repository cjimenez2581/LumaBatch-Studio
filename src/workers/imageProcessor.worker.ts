/// <reference lib="webworker" />

import { processImageBuffer } from '../engine/colorPipeline';
import {
  CropTransform,
  EditParameters,
  ExportFormat,
  ExportScaleMode,
} from '../types/editor';
import {
  drawCroppedTransformedToCanvas,
  getCroppedOutputDimensions,
  hasCropEdits,
} from '../utils/cropGeometry';

export type WorkerRequest =
  | {
      type: 'preview';
      jobId: number;
      width: number;
      height: number;
      buffer: ArrayBuffer;
      params: EditParameters;
    }
  | {
      type: 'thumbnail';
      jobId: number;
      presetId: string;
      width: number;
      height: number;
      buffer: ArrayBuffer;
      params: EditParameters;
    }
  | {
      type: 'batchRenderBlob';
      jobId: number;
      photoId: string;
      sourceBlob: Blob;
      params: EditParameters;
      crop?: CropTransform;
      format: ExportFormat;
      quality: number;
      scaleMode: ExportScaleMode;
    }
  | {
      type: 'batchRenderPixels';
      jobId: number;
      photoId: string;
      width: number;
      height: number;
      buffer: ArrayBuffer;
      params: EditParameters;
      format: ExportFormat;
      quality: number;
    };

export type WorkerResponse =
  | {
      type: 'previewDone';
      jobId: number;
      width: number;
      height: number;
      buffer: ArrayBuffer;
      histR: ArrayBuffer;
      histG: ArrayBuffer;
      histB: ArrayBuffer;
      histL: ArrayBuffer;
      maxCount: number;
    }
  | {
      type: 'thumbnailDone';
      jobId: number;
      presetId: string;
      width: number;
      height: number;
      buffer: ArrayBuffer;
    }
  | {
      type: 'batchDone';
      jobId: number;
      photoId: string;
      encodedBuffer?: ArrayBuffer;
      rawBuffer?: ArrayBuffer;
      width: number;
      height: number;
      mimeType: ExportFormat;
    }
  | {
      type: 'error';
      jobId: number;
      message: string;
    };

function computeTargetDimensions(
  srcWidth: number,
  srcHeight: number,
  scaleMode: ExportScaleMode
): { width: number; height: number } {
  if (scaleMode === 'original') {
    return { width: srcWidth, height: srcHeight };
  }
  if (scaleMode === '75') {
    return {
      width: Math.max(1, Math.round(srcWidth * 0.75)),
      height: Math.max(1, Math.round(srcHeight * 0.75)),
    };
  }
  if (scaleMode === '50') {
    return {
      width: Math.max(1, Math.round(srcWidth * 0.5)),
      height: Math.max(1, Math.round(srcHeight * 0.5)),
    };
  }
  const maxDim = scaleMode === 'max2048' ? 2048 : 1080;
  const longest = Math.max(srcWidth, srcHeight);
  if (longest <= maxDim) {
    return { width: srcWidth, height: srcHeight };
  }
  const ratio = maxDim / longest;
  return {
    width: Math.max(1, Math.round(srcWidth * ratio)),
    height: Math.max(1, Math.round(srcHeight * ratio)),
  };
}

const ctx: DedicatedWorkerGlobalScope = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;

  try {
    if (msg.type === 'preview') {
      const source = new Uint8ClampedArray(msg.buffer);
      const { pixels, histogram } = processImageBuffer(
        source,
        msg.width,
        msg.height,
        msg.params,
        true
      );
      const res: WorkerResponse = {
        type: 'previewDone',
        jobId: msg.jobId,
        width: msg.width,
        height: msg.height,
        buffer: pixels.buffer as ArrayBuffer,
        histR: histogram.r.buffer as ArrayBuffer,
        histG: histogram.g.buffer as ArrayBuffer,
        histB: histogram.b.buffer as ArrayBuffer,
        histL: histogram.luma.buffer as ArrayBuffer,
        maxCount: histogram.maxCount,
      };
      ctx.postMessage(res, [
        res.buffer,
        res.histR,
        res.histG,
        res.histB,
        res.histL,
      ]);
      return;
    }

    if (msg.type === 'thumbnail') {
      const source = new Uint8ClampedArray(msg.buffer);
      const { pixels } = processImageBuffer(
        source,
        msg.width,
        msg.height,
        msg.params,
        false
      );
      const res: WorkerResponse = {
        type: 'thumbnailDone',
        jobId: msg.jobId,
        presetId: msg.presetId,
        width: msg.width,
        height: msg.height,
        buffer: pixels.buffer as ArrayBuffer,
      };
      ctx.postMessage(res, [res.buffer]);
      return;
    }

    if (msg.type === 'batchRenderBlob') {
      // Fully off-main-thread decode -> geometry crop/rotate/flip/straighten -> scale -> 10-stage color -> encode
      const bitmap = await createImageBitmap(msg.sourceBlob);
      const useCrop = msg.crop && hasCropEdits(msg.crop);
      const preScaleDims =
        useCrop && msg.crop
          ? getCroppedOutputDimensions(bitmap.width, bitmap.height, msg.crop)
          : { width: bitmap.width, height: bitmap.height };
      const { width, height } = computeTargetDimensions(
        preScaleDims.width,
        preScaleDims.height,
        msg.scaleMode
      );

      const canvas = new OffscreenCanvas(width, height);
      const c2d = canvas.getContext('2d', { willReadFrequently: true });
      if (!c2d) {
        bitmap.close();
        throw new Error('Could not initialize OffscreenCanvas 2D in Web Worker.');
      }

      if (useCrop && msg.crop) {
        drawCroppedTransformedToCanvas(
          c2d,
          bitmap,
          bitmap.width,
          bitmap.height,
          msg.crop,
          width,
          height
        );
      } else {
        c2d.imageSmoothingEnabled = true;
        c2d.imageSmoothingQuality = 'high';
        c2d.drawImage(bitmap, 0, 0, width, height);
      }
      bitmap.close();

      const imageData = c2d.getImageData(0, 0, width, height);
      const { pixels } = processImageBuffer(
        imageData.data,
        width,
        height,
        msg.params,
        false
      );

      const outImageData = new ImageData(
        new Uint8ClampedArray(pixels.buffer as ArrayBuffer),
        width,
        height
      );
      c2d.putImageData(outImageData, 0, 0);

      const blob = await canvas.convertToBlob({
        type: msg.format,
        quality: msg.format === 'image/png' ? undefined : msg.quality / 100,
      });
      const encodedBuffer = await blob.arrayBuffer();

      const res: WorkerResponse = {
        type: 'batchDone',
        jobId: msg.jobId,
        photoId: msg.photoId,
        encodedBuffer,
        width,
        height,
        mimeType: msg.format,
      };
      ctx.postMessage(res, [encodedBuffer]);
      return;
    }

    if (msg.type === 'batchRenderPixels') {
      const source = new Uint8ClampedArray(msg.buffer);
      const { pixels } = processImageBuffer(
        source,
        msg.width,
        msg.height,
        msg.params,
        false
      );

      if (typeof OffscreenCanvas !== 'undefined') {
        const canvas = new OffscreenCanvas(msg.width, msg.height);
        const c2d = canvas.getContext('2d');
        if (c2d) {
          c2d.putImageData(
            new ImageData(
              new Uint8ClampedArray(pixels.buffer as ArrayBuffer),
              msg.width,
              msg.height
            ),
            0,
            0
          );
          const blob = await canvas.convertToBlob({
            type: msg.format,
            quality: msg.format === 'image/png' ? undefined : msg.quality / 100,
          });
          const encodedBuffer = await blob.arrayBuffer();
          const res: WorkerResponse = {
            type: 'batchDone',
            jobId: msg.jobId,
            photoId: msg.photoId,
            encodedBuffer,
            width: msg.width,
            height: msg.height,
            mimeType: msg.format,
          };
          ctx.postMessage(res, [encodedBuffer]);
          return;
        }
      }

      const rawBuffer = pixels.buffer as ArrayBuffer;
      const res: WorkerResponse = {
        type: 'batchDone',
        jobId: msg.jobId,
        photoId: msg.photoId,
        rawBuffer,
        width: msg.width,
        height: msg.height,
        mimeType: msg.format,
      };
      ctx.postMessage(res, [rawBuffer]);
    }
  } catch (err) {
    const res: WorkerResponse = {
      type: 'error',
      jobId: msg.jobId,
      message: err instanceof Error ? err.message : 'Internal Web Worker error',
    };
    ctx.postMessage(res);
  }
};
