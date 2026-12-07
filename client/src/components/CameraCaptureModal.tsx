import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Check, RefreshCw, RotateCcw, Upload, X } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';

interface CameraCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onCaptureFile: (file: File) => void;
  onFallbackFilePicker: () => void;
}

export function CameraCaptureModal({
  open,
  onClose,
  onCaptureFile,
  onFallbackFilePicker,
}: CameraCaptureModalProps) {
  const { t } = usePreferences();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [streamReady, setStreamReady] = useState(false);
  const [capturedPreview, setCapturedPreview] = useState<{
    file: File;
    url: string;
  } | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setStreamReady(false);
  }, []);

  const clearCapturedPreview = useCallback(() => {
    setCapturedPreview((prev) => {
      if (prev?.url) {
        URL.revokeObjectURL(prev.url);
      }
      return null;
    });
  }, []);

  useEffect(() => {
    if (!open || capturedPreview) {
      stopStream();
      if (!open) {
        setError(null);
        clearCapturedPreview();
      }
      return;
    }

    let cancelled = false;

    const startCamera = async () => {
      stopStream();
      setError(null);
      setStarting(true);

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setStarting(false);
        setError(t.cameraModal.unsupportedError);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode } },
          audio: false,
        });
        if (cancelled) {
          for (const track of stream.getTracks()) {
            track.stop();
          }
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setStreamReady(true);
      } catch (err) {
        if (cancelled) {
          return;
        }
        if (
          err instanceof DOMException &&
          (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
        ) {
          setError(t.cameraModal.permissionDeniedError);
        } else if (err instanceof DOMException && err.name === 'NotFoundError') {
          setError(t.cameraModal.noCameraError);
        } else {
          setError(t.cameraModal.unsupportedError);
        }
      } finally {
        if (!cancelled) {
          setStarting(false);
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [
    capturedPreview,
    clearCapturedPreview,
    facingMode,
    open,
    stopStream,
    t.cameraModal.noCameraError,
    t.cameraModal.permissionDeniedError,
    t.cameraModal.unsupportedError,
  ]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          return;
        }
        const file = new File([blob], `camera-capture-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        const url = URL.createObjectURL(blob);
        stopStream();
        setCapturedPreview({ file, url });
      },
      'image/jpeg',
      0.92,
    );
  };

  const handleUseCapturedPhoto = () => {
    if (!capturedPreview) {
      return;
    }
    const { file } = capturedPreview;
    clearCapturedPreview();
    onCaptureFile(file);
    onClose();
  };

  const handleRetake = () => {
    clearCapturedPreview();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.cameraModal.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-base font-bold text-slate-900">{t.cameraModal.title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cameraModal.closeBtn}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 sm:p-5">
          {capturedPreview ? (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
                <img
                  src={capturedPreview.url}
                  alt={t.visualNavigatorPage.previewAlt}
                  className="max-h-[55vh] w-full object-contain"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={handleRetake}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>{t.cameraModal.retakeBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={handleUseCapturedPhoto}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#7C3AED] px-6 py-2.5 text-base font-bold text-white hover:bg-[#6D28D9] sm:flex-none"
                >
                  <Check className="h-5 w-5" aria-hidden="true" />
                  <span>{t.cameraModal.usePhotoBtn}</span>
                </button>
              </div>
            </div>
          ) : error ? (
            <div className="space-y-4 rounded-2xl border border-[#EA4335]/35 bg-[#EA4335]/10 p-5 text-center">
              <p className="text-sm font-semibold text-[#991B1B]">{error}</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onFallbackFilePicker();
                }}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#7C3AED] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#6D28D9]"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>{t.cameraModal.useFileFallbackBtn}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative overflow-hidden rounded-2xl bg-slate-950">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="max-h-[55vh] w-full object-contain"
                />
                {streamReady && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-6 rounded-2xl border-2 border-dashed border-white/50"
                  />
                )}
                {starting && !streamReady && (
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 text-sm font-semibold text-white">
                    {t.cameraModal.startingCamera}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                    }
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    <span>{t.cameraModal.switchCameraBtn}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onFallbackFilePicker();
                    }}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    <span>{t.cameraModal.galleryBtn}</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!streamReady}
                  onClick={handleCapturePhoto}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#7C3AED] px-6 py-2.5 text-base font-bold text-white hover:bg-[#6D28D9] disabled:opacity-50 sm:flex-none"
                >
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  <span>{t.cameraModal.captureBtn}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
