import { ALLOWED_AUDIO_MIME_TYPES, MAX_AUDIO_BYTES, normalizeAudioMimeType } from '@shared/aiSchemas';
import { formatBytes } from './imageCompression';

export interface PreparedAudioPayload {
  mimeType: string;
  dataBase64: string;
  previewUrl: string;
  fileName: string;
  bytes: number;
}

const MIME_EXTENSION_FALLBACK: Record<string, string> = {
  mp3: 'audio/mp3',
  mpeg: 'audio/mpeg',
  wav: 'audio/wav',
  webm: 'audio/webm',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  m4a: 'audio/x-m4a',
  mp4: 'audio/mp4',
  aac: 'audio/aac',
  flac: 'audio/flac',
};

function inferAudioMimeType(file: File | Blob, explicitMime?: string): string {
  const candidates = [explicitMime, file.type];
  for (const candidate of candidates) {
    if (candidate) {
      const normalized = normalizeAudioMimeType(candidate);
      if ((ALLOWED_AUDIO_MIME_TYPES as readonly string[]).includes(normalized)) {
        return normalized;
      }
    }
  }
  if ('name' in file && typeof file.name === 'string') {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (ext in MIME_EXTENSION_FALLBACK) {
      return MIME_EXTENSION_FALLBACK[ext];
    }
  }
  return '';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const idx = reader.result.indexOf(',');
        resolve(idx >= 0 ? reader.result.slice(idx + 1) : reader.result);
      } else {
        reject(new Error('Failed to encode audio clip.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read audio clip.'));
    reader.readAsDataURL(blob);
  });
}

export async function prepareAudioForUpload(
  fileOrBlob: File | Blob,
  explicitMime?: string,
): Promise<PreparedAudioPayload> {
  if (fileOrBlob.size === 0) {
    throw new Error('The audio clip is empty. Please record or select a valid audio file.');
  }
  if (fileOrBlob.size > MAX_AUDIO_BYTES) {
    throw new Error(
      `Audio clip (${formatBytes(fileOrBlob.size)}) exceeds the 4 MB limit. Keep clips short (under ~45 seconds).`,
    );
  }

  const resolvedMime = inferAudioMimeType(fileOrBlob, explicitMime);
  if (!resolvedMime) {
    throw new Error(
      'Unsupported audio format. Please record with the microphone or upload WEBM, MP3, WAV, OGG, M4A, AAC, MP4, or FLAC audio.',
    );
  }

  const dataBase64 = await blobToBase64(fileOrBlob);
  const previewUrl = URL.createObjectURL(fileOrBlob);
  const fileName =
    'name' in fileOrBlob && typeof fileOrBlob.name === 'string' && fileOrBlob.name
      ? fileOrBlob.name
      : `announcement-${Date.now()}.${resolvedMime.split('/')[1] ?? 'webm'}`;

  return {
    mimeType: resolvedMime,
    dataBase64,
    previewUrl,
    fileName,
    bytes: fileOrBlob.size,
  };
}

export function getPreferredRecorderMimeType(): string | undefined {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return undefined;
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];
  for (const mime of candidates) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return undefined;
}
