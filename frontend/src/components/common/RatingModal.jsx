import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import RatingStars from './RatingStars';
import Spinner from './Spinner';
import { useToast } from './Toast';
import api from '../../services/api';

const RATING_LABEL_KEYS = ['', 'ratings.poor', 'ratings.fair', 'ratings.good', 'ratings.veryGood', 'ratings.excellent'];

const RatingModal = ({ isOpen, onClose, deliveryId, ratingType, targetName, onSubmit }) => {
  const { t } = useTranslation();
  const toast = useToast();
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!score) { setError(t('ratings.ratingRequired')); return; }
    setLoading(true);
    setError(null);
    try {
      await api.post('/ratings', { deliveryId, ratingType, score, feedback: feedback.trim() || undefined });
      toast.success(t('ratings.ratingSuccess'));
      onSubmit?.();
      onClose();
      setScore(0);
      setFeedback('');
    } catch (err) {
      setError(err.response?.data?.message || t('ratings.ratingFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 16 }}
            transition={{ type: 'spring', stiffness: 340, damping: 30 }}
            className="glass-card w-full max-w-sm p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-secondary-900 dark:text-white">
                  {t('common.rate', 'Rate')} <span className="text-primary">{targetName}</span>
                </h3>
                <p className="text-xs text-secondary-400 dark:text-slate-500 mt-0.5">
                  {t('ratings.feedbackHelps')}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-secondary-400 hover:text-secondary-700 dark:text-slate-500"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex flex-col items-center gap-2 rounded-xl bg-secondary-50/50 py-5 dark:bg-white/[0.03]">
                <RatingStars value={score} onChange={setScore} size="lg" />
                {score > 0 && (
                  <motion.p
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-sm font-semibold text-yellow-500"
                  >
                    {t(RATING_LABEL_KEYS[score])}
                  </motion.p>
                )}
                {score === 0 && (
                  <p className="text-xs text-secondary-400 dark:text-slate-500">{t('ratings.tapToRate')}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-secondary-600 dark:text-slate-400">
                  {t('ratings.feedbackLabel')} <span className="font-normal text-secondary-400">({t('common.optional')})</span>
                </label>
                <textarea
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder={t('ratings.sharePlaceholder')}
                  className="w-full rounded-xl border border-secondary-200 bg-white/60 px-4 py-2.5 text-sm text-secondary-900 placeholder:text-secondary-400 focus:border-primary focus:outline-none dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-slate-500"
                />
                <p className="mt-1 text-right text-xs text-secondary-400 dark:text-slate-500">
                  {feedback.length}/500
                </p>
              </div>

              {error && (
                <p className="rounded-lg border border-danger/20 bg-danger/10 px-3 py-2 text-xs text-danger">
                  {error}
                </p>
              )}

              <div className="flex gap-2">
                <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center text-sm">
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={loading || score === 0}
                  className="btn-primary flex-1 justify-center gap-2 text-sm disabled:opacity-60"
                >
                  {loading ? <Spinner size={15} /> : <Star size={15} aria-hidden="true" />}
                  {t('ratings.submitRating')}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default RatingModal;
