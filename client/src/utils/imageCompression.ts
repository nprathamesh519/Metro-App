export type SupportedImageMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

export const SUPPORTED_IMAGE_MIME_TYPES: SupportedImageMimeType[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

export const MAX_ORIGINAL_FILE_BYTES = 15 * 1024 * 1024; // 15 MB pre-compression cap
export const MAX_COMPRESSED_BYTES = 3.5 * 1024 * 1024; // Keep well below 4 MB server limit
const MAX_DIMENSION_PX = 1600;

export interface PreparedImagePayload {
  mimeType: SupportedImageMimeType;
  dataBase64: string;
  previewUrl: string;
  fileName: string;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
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

export async function prepareImageForUpload(file: File): Promise<PreparedImagePayload> {
  if (!SUPPORTED_IMAGE_MIME_TYPES.includes(file.type as SupportedImageMimeType)) {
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

  // Convert PNG/large images to JPEG when compressing for efficient mobile transfer unless small PNG
  let targetMime: SupportedImageMimeType =
    file.type === 'image/png' && file.size <= 750 * 1024 ? 'image/png' : 'image/jpeg';
  if (file.type === 'image/webp') {
    targetMime = 'image/webp';
  }

  let quality = 0.82;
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
