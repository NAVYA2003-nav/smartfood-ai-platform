import { useEffect, useRef, useState, useCallback } from 'react';
import { Camera, CameraOff, Upload, X, ScanLine } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import Spinner from './Spinner';

// jsQR is loaded dynamically to avoid blocking the main bundle
let jsQRModule = null;
const loadJsQR = async () => {
  if (jsQRModule) return jsQRModule;
  jsQRModule = (await import('jsqr')).default;
  return jsQRModule;
};

const QrScanner = ({ onScan, onClose }) => {
  const { t } = useTranslation();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const streamRef = useRef(null);

  const [mode, setMode] = useState('camera'); // 'camera' | 'file'
  const [cameraError, setCameraError] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [loadingCamera, setLoadingCamera] = useState(false);
  const [jsQR, setJsQR] = useState(null);

  useEffect(() => {
    // setJsQR(mod) would be wrong here: mod IS a function (jsqr's default
    // export), and React's setState treats any function argument as a lazy
    // updater and calls it immediately with the previous state — i.e.
    // jsQR(null) — crashing inside the library's binarizer on `null.length`.
    // Wrapping it in another function stores it as the state value instead.
    loadJsQR().then((mod) => setJsQR(() => mod)).catch(() => {
      setCameraError(t('qr.libraryLoadFailed'));
      setMode('file');
    });
  }, []);

  const stopCamera = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScanning(false);
  }, []);

  const startCamera = useCallback(async () => {
    if (!jsQR) return;
    setLoadingCamera(true);
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setScanning(true);
    } catch {
      setCameraError(t('qr.cameraError'));
      setMode('file');
    } finally {
      setLoadingCamera(false);
    }
  }, [jsQR]);

  // Scan loop
  useEffect(() => {
    if (!scanning || !jsQR) return;
    let active = true;

    const tick = () => {
      if (!active) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      // video.videoWidth/Height can still be 0 for a frame or two right as a
      // fresh/virtual camera device spins up even after HAVE_ENOUGH_DATA — a
      // 0×0 canvas produces degenerate ImageData that jsQR's internal
      // binarizer doesn't guard against, crashing the whole page. Skip until
      // the frame has real dimensions.
      if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA || !video.videoWidth || !video.videoHeight) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      // jsQR is a third-party lib whose binarizer can still throw on an
      // otherwise-valid-looking frame it can't decode — never let that take
      // the whole scan page down.
      let code = null;
      try {
        code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });
      } catch {
        // Treat as "no code found this frame" and keep scanning.
      }
      if (code) {
        stopCamera();
        onScan(code.data);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      active = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [scanning, jsQR, onScan, stopCamera]);

  // Start camera when jsQR loads in camera mode
  useEffect(() => {
    if (jsQR && mode === 'camera' && !scanning && !loadingCamera) {
      startCamera();
    }
    return () => {
      stopCamera();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jsQR, mode]);

  // Cleanup on unmount
  useEffect(() => () => stopCamera(), [stopCamera]);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !jsQR) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let code = null;
      try {
        code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'attemptBoth',
        });
      } catch {
        // Fall through to the "no QR found" path below.
      }
      if (code) {
        onScan(code.data);
      } else {
        setCameraError(t('qr.noQrFound'));
      }
    };
    img.src = URL.createObjectURL(file);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-secondary-900 dark:text-white flex items-center gap-2">
          <ScanLine size={18} className="text-primary" /> {t('qr.title')}
        </h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => { stopCamera(); setMode(mode === 'camera' ? 'file' : 'camera'); setCameraError(null); }}
            className="rounded-lg border border-secondary-200 px-3 py-1.5 text-xs font-medium text-secondary-600 hover:border-primary hover:text-primary dark:border-white/10 dark:text-slate-400 flex items-center gap-1.5"
          >
            {mode === 'camera' ? <><Upload size={13} /> {t('qr.useFile')}</> : <><Camera size={13} /> {t('qr.useCamera')}</>}
          </button>
          {onClose && (
            <button type="button" onClick={() => { stopCamera(); onClose(); }} className="rounded-lg p-1.5 text-secondary-400 hover:text-secondary-700 dark:text-slate-500">
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {mode === 'camera' ? (
        <div className="relative overflow-hidden rounded-2xl bg-black">
          {loadingCamera && (
            <div className="flex h-64 items-center justify-center">
              <Spinner size={32} />
            </div>
          )}
          {cameraError ? (
            <div className="flex h-64 flex-col items-center justify-center gap-3 p-4 text-center">
              <CameraOff size={32} className="text-secondary-400" />
              <p className="text-sm text-secondary-400">{cameraError}</p>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                muted
                playsInline
                className={`w-full rounded-2xl ${loadingCamera ? 'hidden' : 'block'}`}
                style={{ maxHeight: 320 }}
              />
              {scanning && (
                <motion.div
                  className="pointer-events-none absolute inset-4 rounded-xl border-2 border-primary"
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                />
              )}
            </>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>
      ) : (
        <label className="flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-secondary-200 bg-secondary-50/50 p-8 transition-colors hover:border-primary dark:border-white/10 dark:bg-white/[0.02]">
          <Upload size={32} className="text-secondary-300 dark:text-slate-600" />
          <span className="text-sm font-medium text-secondary-600 dark:text-slate-400">{t('qr.uploadQr')}</span>
          <span className="text-xs text-secondary-400 dark:text-slate-500">{t('qr.fileFormats')}</span>
          <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
        </label>
      )}

      {cameraError && mode === 'camera' && (
        <button
          type="button"
          onClick={() => { setMode('file'); setCameraError(null); }}
          className="btn-secondary w-full justify-center gap-2 text-sm"
        >
          <Upload size={15} /> {t('qr.switchToFile')}
        </button>
      )}

      <p className="text-center text-xs text-secondary-400 dark:text-slate-500">
        {t('qr.pointCamera')}
      </p>
    </div>
  );
};

export default QrScanner;
