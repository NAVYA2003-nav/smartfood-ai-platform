import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, XCircle, ScanLine, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import QrScanner from '../../components/common/QrScanner';
import Spinner from '../../components/common/Spinner';
import StatusBadge from '../../components/dashboard/StatusBadge';
import api from '../../services/api';

// Lazily fetch geolocation at scan time; resolves null if denied or unavailable
const getCoords = () =>
  new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve(coords),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 30000 }
    );
  });

// scanType: 'pickup' (volunteer collecting from donor) or 'delivery' (NGO
// receiving from volunteer) — same scanner/verification flow, backend
// enforces the role + status rules per type (qrController.js scanQr).
const QrScanPage = ({ scanType = 'pickup' }) => {
  const { t } = useTranslation();
  const [result, setResult] = useState(null); // { success, donation?, message }
  const [loading, setLoading] = useState(false);
  const [showScanner, setShowScanner] = useState(true);

  const handleScan = async (rawData) => {
    setShowScanner(false);
    setLoading(true);
    setResult(null);

    const coords = await getCoords();

    try {
      // QR payload is a JSON string { donationId, token, foodName, createdAt }
      // Fall back to treating rawData as the token directly if not JSON
      let token = rawData;
      try {
        const parsed = JSON.parse(rawData);
        if (parsed.token) token = parsed.token;
      } catch {
        // rawData is already the token string
      }

      const body = {
        token,
        scanType,
        ...(coords ? { latitude: coords.latitude, longitude: coords.longitude } : {}),
      };
      const { data } = await api.post('/qr/scan', body);
      // Backend returns { success, message, data: { donationId, foodName, newStatus, ... } }
      setResult({ success: true, donation: data.data, message: data.message });
    } catch (err) {
      setResult({
        success: false,
        message: err.response?.data?.message || t('errors.invalidQr'),
      });
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setResult(null);
    setShowScanner(true);
  };

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <ScanLine size={14} aria-hidden="true" /> {t('qr.title')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white">
          {scanType === 'delivery' ? t('qr.scanDeliveryTitle') : t('qr.scanDonation')}
        </h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          {scanType === 'delivery' ? t('qr.deliverySubtitle') : t('qr.subtitle')}
        </p>
      </div>

      <AnimatePresence mode="wait">
        {loading && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="glass-card flex flex-col items-center gap-4 p-10"
          >
            <Spinner size={36} />
            <p className="text-sm font-medium text-secondary-600 dark:text-slate-400">{t('qr.verifying')}</p>
          </motion.div>
        )}

        {!loading && result && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            <div className={`glass-card p-6 border ${result.success ? 'border-success/30' : 'border-danger/30'}`}>
              <div className="flex items-start gap-4">
                {result.success
                  ? <CheckCircle2 size={28} className="shrink-0 text-success mt-0.5" />
                  : <XCircle size={28} className="shrink-0 text-danger mt-0.5" />}
                <div>
                  <p className={`font-bold ${result.success ? 'text-success' : 'text-danger'}`}>
                    {result.success
                      ? (scanType === 'delivery' ? t('qr.deliveryConfirmed') : t('qr.pickupConfirmed'))
                      : t('qr.scanFailed')}
                  </p>
                  <p className="mt-1 text-sm text-secondary-600 dark:text-slate-400">{result.message}</p>
                </div>
              </div>

              {result.success && result.donation && (
                <div className="mt-5 space-y-2 border-t border-secondary-100 pt-4 dark:border-white/10">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-secondary-900 dark:text-white">
                      {result.donation.foodName}
                    </span>
                    <StatusBadge status={result.donation.status} />
                  </div>
                  {result.donation.estimatedMeals && (
                    <p className="text-xs text-secondary-500 dark:text-slate-400">
                      {result.donation.estimatedMeals} {t('donation.estimatedMeals')}
                    </p>
                  )}
                  {result.donation.category && (
                    <p className="text-xs text-secondary-400 dark:text-slate-500 capitalize">
                      {result.donation.category.replace('_', ' ')}
                    </p>
                  )}
                </div>
              )}
            </div>

            <button type="button" onClick={reset} className="btn-secondary w-full justify-center gap-2">
              <RotateCcw size={16} aria-hidden="true" /> {t('qr.scanAnother')}
            </button>
          </motion.div>
        )}

        {!loading && !result && showScanner && (
          <motion.div
            key="scanner"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="glass-card p-6"
          >
            <QrScanner onScan={handleScan} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default QrScanPage;
