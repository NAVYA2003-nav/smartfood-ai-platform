import { useState } from 'react';
import { Download, QrCode, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';

const QrCodeDisplay = ({ donationId, qrDataUrl, qrToken, compact = false }) => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `SmartFoodAI-QR-${donationId || 'donation'}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  if (!qrDataUrl) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-secondary-200 bg-secondary-50/50 p-6 dark:border-white/10 dark:bg-white/[0.02]">
        <QrCode size={40} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
        <p className="text-sm text-secondary-400 dark:text-slate-500">{t('qr.notAvailable')}</p>
        {qrToken && (
          <p className="font-mono text-xs text-secondary-300 dark:text-slate-600 break-all text-center">{qrToken}</p>
        )}
      </div>
    );
  }

  if (compact) {
    return (
      <>
        <div className="flex items-center gap-4">
          <img
            src={qrDataUrl}
            alt={t('qr.donationQrCode')}
            className="h-[120px] w-[120px] rounded-lg border border-secondary-200 dark:border-white/10"
          />
          <div className="space-y-2">
            <p className="text-xs text-secondary-500 dark:text-slate-400">{t('qr.scanToVerify')}</p>
            <button
              onClick={() => setExpanded(true)}
              className="btn-secondary !px-3 !py-1.5 text-xs gap-1.5"
            >
              <QrCode size={13} aria-hidden="true" /> {t('qr.viewFullQr')}
            </button>
            <button
              onClick={handleDownload}
              className="btn-secondary !px-3 !py-1.5 text-xs gap-1.5"
            >
              <Download size={13} aria-hidden="true" /> {t('common.download')}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
              onClick={() => setExpanded(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="glass-card p-6 max-w-sm w-full"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-secondary-900 dark:text-white">{t('qr.donationQrCode')}</h3>
                  <button onClick={() => setExpanded(false)} className="rounded-lg p-1 text-secondary-400 hover:text-secondary-700 dark:text-slate-500">
                    <X size={18} aria-hidden="true" />
                  </button>
                </div>
                <QrCodeDisplay qrDataUrl={qrDataUrl} qrToken={qrToken} donationId={donationId} compact={false} />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="rounded-2xl border border-secondary-200 bg-white p-3 shadow-sm dark:border-white/10 dark:bg-white/5">
        <img
          src={qrDataUrl}
          alt="Donation QR code"
          className="h-[280px] w-[280px] rounded-lg"
        />
      </div>
      <p className="text-sm text-secondary-500 dark:text-slate-400">{t('qr.scanToVerify')}</p>
      {qrToken && (
        <p className="font-mono text-xs text-secondary-400 dark:text-slate-500 break-all text-center max-w-xs">
          {t('qr.tokenLabel', { token: `${qrToken.slice(0, 16)}…` })}
        </p>
      )}
      <button
        onClick={handleDownload}
        className="btn-primary gap-2"
      >
        <Download size={16} aria-hidden="true" /> {t('qr.downloadQrCode')}
      </button>
    </div>
  );
};

export default QrCodeDisplay;
