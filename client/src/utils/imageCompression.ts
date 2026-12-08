export type SupportedImageMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

export const SUPPORTED_IMAGE_MIME_TYPES: SupportedImageMimeType[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

export const MAX_ORIGINAL_FILE_BYTES = 15 * 1024 * 1024; // 15 MB pre-compression cap
export const MAX_COMPRESSED_BYTES = 1.2 * 1024 * 1024; // Fast upload & well below Vercel 4.5 MB JSON cap
const MAX_DIMENSION_PX = 1280;

export type ClientImageQualityIssue =
  | 'very_dark'
  | 'low_light'
  | 'overexposed'
  | 'blurry'
  | 'low_detail';

export interface ClientImageQualityAssessment {
  status: 'good' | 'warning';
  issues: ClientImageQualityIssue[];
  meanBrightness: number;
  sharpnessScore: number;
}

export interface PreparedImagePayload {
  mimeType: SupportedImageMimeType;
  dataBase64: string;
  previewUrl: string;
  fileName: string;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
  quality: ClientImageQualityAssessment;
}

export function analyzeCanvasImageQuality(
  sourceCanvas: HTMLCanvasElement,
): ClientImageQualityAssessment {
  const sampleSize = 160;
  const scale = Math.min(1, sampleSize / Math.max(sourceCanvas.width, sourceCanvas.height));
  const w = Math.max(8, Math.round(sourceCanvas.width * scale));
  const h = Math.max(8, Math.round(sourceCanvas.height * scale));

  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = w;
  sampleCanvas.height = h;
  const sCtx = sampleCanvas.getContext('2d');
  if (!sCtx) {
    return { status: 'good', issues: [], meanBrightness: 128, sharpnessScore: 50 };
  }
  sCtx.drawImage(sourceCanvas, 0, 0, w, h);

  const pixels = sCtx.getImageData(0, 0, w, h).data;
  const totalPixels = w * h;
  const lum = new Float32Array(totalPixels);
  let sum = 0;

  for (let i = 0; i < totalPixels; i += 1) {
    const idx = i * 4;
    const y = 0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2];
    lum[i] = y;
    sum += y;
  }

  const meanBrightness = sum / totalPixels;
  let varianceSum = 0;
  for (let i = 0; i < totalPixels; i += 1) {
    const d = lum[i] - meanBrightness;
    varianceSum += d * d;
  }
  const stdDev = Math.sqrt(varianceSum / totalPixels);

  let lapSum = 0;
  let lapCount = 0;
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      const center = lum[y * w + x];
      const lap = Math.abs(
        4 * center -
          lum[(y - 1) * w + x] -
          lum[(y + 1) * w + x] -
          lum[y * w + (x - 1)] -
          lum[y * w + (x + 1)],
      );
      lapSum += lap;
      lapCount += 1;
    }
  }
  const sharpnessScore = lapCount > 0 ? lapSum / lapCount : 50;

  const issues: ClientImageQualityIssue[] = [];
  if (meanBrightness < 38) {
    issues.push('very_dark');
  } else if (meanBrightness < 62) {
    issues.push('low_light');
  } else if (meanBrightness > 235) {
    issues.push('overexposed');
  }

  if (stdDev < 14) {
    issues.push('low_detail');
  }
  if (sharpnessScore < 16) {
    issues.push('blurry');
  }

  return {
    status: issues.length > 0 ? 'warning' : 'good',
    issues,
    meanBrightness: Math.round(meanBrightness),
    sharpnessScore: Math.round(sharpnessScore),
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to decode selected image.'));
    img.src = src;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: SupportedImageMimeType,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Image compression failed.'));
        }
      },
      mimeType,
      quality,
    );
  });
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const idx = reader.result.indexOf(',');
        resolve(idx >= 0 ? reader.result.slice(idx + 1) : reader.result);
      } else {
        reject(new Error('Failed to encode compressed image.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to encode compressed image.'));
    reader.readAsDataURL(blob);
  });
}

function inferImageMimeType(file: File): SupportedImageMimeType | null {
  const normalized = file.type.trim().toLowerCase();
  if (normalized === 'image/jpg') {
    return 'image/jpeg';
  }
  if (SUPPORTED_IMAGE_MIME_TYPES.includes(normalized as SupportedImageMimeType)) {
    return normalized as SupportedImageMimeType;
  }
  // Accept browser-decodable camera formats (e.g. HEIC/HEIF/BMP) and normalize to JPEG via canvas
  if (normalized.startsWith('image/')) {
    return 'image/jpeg';
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'jpg' || ext === 'jpeg' || ext === 'heic' || ext === 'heif') return 'image/jpeg';
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  return null;
}

export async function prepareImageForUpload(file: File): Promise<PreparedImagePayload> {
  const sourceMime = inferImageMimeType(file);
  if (!sourceMime) {
    throw new Error('Unsupported image format. Please select a JPEG, PNG, or WebP image.');
  }
  if (file.size === 0) {
    throw new Error('The selected image file is empty.');
  }
  if (file.size > MAX_ORIGINAL_FILE_BYTES) {
    throw new Error('Image is larger than 15 MB. Please choose a smaller photo.');
  }

  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(dataUrl);

  const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(img.width, img.height));
  const targetWidth = Math.max(1, Math.round(img.width * scale));
  const targetHeight = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas image processing is unavailable in this browser.');
  }
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
  const qualityAssessment = analyzeCanvasImageQuality(canvas);

  // Convert PNG/large images to JPEG when compressing for efficient mobile transfer unless tiny PNG
  let targetMime: SupportedImageMimeType =
    sourceMime === 'image/png' && file.size <= 350 * 1024 ? 'image/png' : 'image/jpeg';
  if (sourceMime === 'image/webp') {
    targetMime = 'image/webp';
  }

  let quality = 0.78;
  let blob = await canvasToBlob(canvas, targetMime, quality);

  if (blob.size > MAX_COMPRESSED_BYTES && targetMime === 'image/png') {
    targetMime = 'image/jpeg';
    blob = await canvasToBlob(canvas, targetMime, quality);
  }

  while (blob.size > MAX_COMPRESSED_BYTES && quality > 0.45) {
    quality -= 0.12;
    blob = await canvasToBlob(canvas, targetMime, quality);
  }

  if (blob.size > MAX_COMPRESSED_BYTES) {
    throw new Error('Image remains too large after compression. Please capture a closer or smaller photo.');
  }

  const dataBase64 = await blobToBase64(blob);
  const previewUrl = URL.createObjectURL(blob);

  return {
    mimeType: targetMime,
    dataBase64,
    previewUrl,
    fileName: file.name,
    originalBytes: file.size,
    compressedBytes: blob.size,
    width: targetWidth,
    height: targetHeight,
    quality: qualityAssessment,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
