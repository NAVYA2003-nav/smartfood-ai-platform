import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { HandHeart, Sparkles, X, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import FormField from '../../components/common/FormField';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import Select from '../../components/common/Select';
import LocationPicker from '../../components/dashboard/LocationPicker';
import ImageUploader from '../../components/dashboard/ImageUploader';
import { createDonation, clearDonationFeedback } from '../../store/slices/donationSlice';
import api from '../../services/api';

const CATEGORY_VALUES = ['cooked_meals', 'bakery', 'produce', 'packaged', 'dairy', 'beverages', 'other'];
const FOOD_TYPE_VALUES = ['veg', 'non_veg', 'vegan', 'mixed'];

const UNITS = ['servings', 'kg', 'plates', 'packets', 'liters'];

const minExpiry = () => {
  const d = new Date(Date.now() + 30 * 60 * 1000);
  d.setSeconds(0, 0);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const initialForm = {
  foodName: '',
  quantityValue: '',
  quantityUnit: 'servings',
  estimatedMeals: '',
  category: '',
  foodType: '',
  description: '',
  notes: '',
  expiryTime: '',
};

/* ── Helpers ────────────────────────────────────────────────────────── */

function estimateMeals(value, unit) {
  const v = Number(value) || 0;
  if (!v) return null;
  switch (unit) {
    case 'kg':       return Math.round(v * 2.86);
    case 'liters':   return Math.round(v * 2);
    case 'servings':
    case 'plates':
    case 'meals':    return Math.round(v);
    case 'packets':  return Math.round(v * 4);
    default:         return Math.round(v);
  }
}

function getSpoilageRisk(expiryTime, t) {
  if (!expiryTime) return null;
  const hrs = (new Date(expiryTime).getTime() - Date.now()) / 3600000;
  if (hrs <= 0)  return { emoji: '🔴', label: t('donation.risk.criticalExpired'), color: 'text-danger' };
  if (hrs <= 6)  return { emoji: '🔴', label: t('donation.risk.critical'), color: 'text-danger' };
  if (hrs <= 24) return { emoji: '🟠', label: t('donation.risk.high'), color: 'text-warning' };
  if (hrs <= 48) return { emoji: '🟡', label: t('donation.risk.medium'), color: 'text-amber-500 dark:text-amber-400' };
  return { emoji: '🟢', label: t('donation.risk.low'), color: 'text-success' };
}

function getPickupWindow(expiryTime, t) {
  if (!expiryTime) return null;
  const hrs = (new Date(expiryTime).getTime() - Date.now()) / 3600000;
  if (hrs <= 0)  return t('donation.pickupWindow.expired');
  if (hrs <= 3)  return t('donation.pickupWindow.h1to2');
  if (hrs <= 6)  return t('donation.pickupWindow.h4to5');
  if (hrs <= 12) return t('donation.pickupWindow.h8');
  if (hrs <= 24) return t('donation.pickupWindow.h12to24');
  return t('donation.pickupWindow.hoursTemplate', { hours: Math.round(hrs) });
}

/* ── AI Recommendation Panel ─────────────────────────────────────────── */
function AiRecommendationPanel({ form, location, onDismiss }) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [fetched, setFetched] = useState(false);

  const spoilageRisk = getSpoilageRisk(form.expiryTime, t);
  const estimatedMeals = estimateMeals(form.quantityValue, form.quantityUnit);
  const pickupWindow = getPickupWindow(form.expiryTime, t);
  const confidence = 82; // static until backend returns per-call confidence

  const fetchRecommendation = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.post('/ai/insights', {
        context: 'donation_recommendation',
        foodName: form.foodName,
        category: form.category,
        quantityValue: form.quantityValue,
        quantityUnit: form.quantityUnit,
        expiryTime: form.expiryTime,
        location: location ? { lat: location.lat, lng: location.lng, address: location.address } : undefined,
      });
      setResult(data?.data?.insights || data?.data?.text || data?.insights || 'AI analysis complete.');
    } catch {
      setError(t('ai.recommendationError'));
    } finally {
      setLoading(false);
      setFetched(true);
    }
  }, [form, location]);

  useEffect(() => {
    if (!fetched) fetchRecommendation();
  }, [fetched, fetchRecommendation]);

  return (
    <motion.div
      initial={{ opacity: 0, y: -12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -12, scale: 0.98 }}
      transition={{ duration: 0.25 }}
      className="relative rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 to-violet-500/5 p-5 dark:border-primary/30"
    >
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10">
            <Sparkles size={16} className="text-primary" aria-hidden="true" />
          </span>
          <p className="font-bold text-secondary-900 dark:text-white">{t('ai.donationAnalysisTitle')}</p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="grid h-7 w-7 place-items-center rounded-lg text-secondary-400 hover:bg-secondary-100 hover:text-secondary-700 dark:hover:bg-white/10 dark:hover:text-white"
          aria-label={t('ai.dismissPanel')}
        >
          <X size={15} />
        </button>
      </div>

      {/* Quick metrics row — always shown from form data */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-white/60 px-3 py-2.5 dark:bg-white/5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-secondary-400 dark:text-slate-500">{t('ai.spoilageRisk')}</p>
          {spoilageRisk ? (
            <p className={`mt-0.5 text-sm font-bold ${spoilageRisk.color}`}>
              {spoilageRisk.emoji} {spoilageRisk.label}
            </p>
          ) : (
            <p className="mt-0.5 text-sm text-secondary-400">—</p>
          )}
        </div>

        <div className="rounded-xl bg-white/60 px-3 py-2.5 dark:bg-white/5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-secondary-400 dark:text-slate-500">{t('ai.estMeals')}</p>
          <p className="mt-0.5 text-sm font-bold text-secondary-900 dark:text-white">
            {estimatedMeals != null ? `~${estimatedMeals.toLocaleString()}` : '—'}
          </p>
        </div>

        <div className="rounded-xl bg-white/60 px-3 py-2.5 dark:bg-white/5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-secondary-400 dark:text-slate-500">{t('ai.bestPickup')}</p>
          <p className="mt-0.5 text-sm font-bold text-secondary-900 dark:text-white">
            {pickupWindow || '—'}
          </p>
        </div>

        <div className="rounded-xl bg-white/60 px-3 py-2.5 dark:bg-white/5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-secondary-400 dark:text-slate-500">{t('ai.confidence')}</p>
          <p className="mt-0.5 text-sm font-bold text-primary">{confidence}%</p>
        </div>
      </div>

      {/* AI insight text */}
      {loading ? (
        <div className="space-y-2">
          <div className="h-3 animate-pulse rounded bg-secondary-100 dark:bg-white/10" />
          <div className="h-3 animate-pulse rounded bg-secondary-100 dark:bg-white/10 w-5/6" />
          <div className="h-3 animate-pulse rounded bg-secondary-100 dark:bg-white/10 w-4/6" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger">
          {error}
          <button
            type="button"
            onClick={fetchRecommendation}
            className="ml-2 underline hover:no-underline"
          >
            {t('common.retry')}
          </button>
        </div>
      ) : result ? (
        <blockquote className="rounded-xl border-l-4 border-primary/40 bg-white/60 px-4 py-3 text-sm leading-relaxed text-secondary-700 dark:bg-white/5 dark:text-slate-300">
          {result}
        </blockquote>
      ) : null}

      {/* Footer */}
      <p className="mt-3 text-right text-[10px] text-secondary-400 dark:text-slate-500">
        {t('ai.poweredBy')} ✨
      </p>
    </motion.div>
  );
}

/* ── Main component ──────────────────────────────────────────────────── */
const DonateFood = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { actionStatus, actionError, actionMessage } = useSelector((state) => state.donations);

  const [form, setForm] = useState(initialForm);
  const [location, setLocation] = useState(null);
  const [images, setImages] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [showAiPanel, setShowAiPanel] = useState(false);

  const isSubmitting = actionStatus.create === 'loading';

  const CATEGORIES = CATEGORY_VALUES.map((value) => ({ value, label: t(`donation.categories.${value}`) }));
  const FOOD_TYPES = FOOD_TYPE_VALUES.map((value) => ({ value, label: t(`donation.foodTypes.${value}`) }));

  // AI button is available once basic donation fields are filled
  const canRequestAi = !!(
    form.foodName.trim() &&
    form.quantityValue &&
    Number(form.quantityValue) > 0 &&
    form.category &&
    form.expiryTime &&
    new Date(form.expiryTime) > new Date()
  );

  useEffect(() => () => dispatch(clearDonationFeedback()), [dispatch]);

  useEffect(() => {
    if (actionStatus.create === 'succeeded') {
      const timer = setTimeout(() => navigate('/donor/donations'), 1200);
      return () => clearTimeout(timer);
    }
  }, [actionStatus.create, navigate]);

  // Dismiss AI panel when key fields change after opening it
  useEffect(() => {
    setShowAiPanel(false);
  }, [form.foodName, form.category, form.quantityValue, form.quantityUnit, form.expiryTime]);

  const update = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const validate = () => {
    const errors = {};
    if (!form.foodName.trim()) errors.foodName = t('validation.required', { field: t('donation.foodName') });
    if (!form.quantityValue || Number(form.quantityValue) <= 0) errors.quantityValue = t('validation.positiveNumber');
    if (!form.category) errors.category = t('donation.selectCategory');
    if (!form.foodType) errors.foodType = t('donation.selectFoodType');
    if (!form.expiryTime) errors.expiryTime = t('validation.required', { field: t('donation.expiryTime') });
    else if (new Date(form.expiryTime) <= new Date()) errors.expiryTime = t('validation.futureDate');
    if (!location?.lat) errors.location = t('donation.pickLocation');
    else if (!location?.address?.trim()) errors.location = t('donation.addAddress');
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const formData = new FormData();
    formData.append('foodName', form.foodName.trim());
    formData.append('quantityValue', form.quantityValue);
    formData.append('quantityUnit', form.quantityUnit);
    if (form.estimatedMeals) formData.append('estimatedMeals', form.estimatedMeals);
    formData.append('category', form.category);
    formData.append('foodType', form.foodType);
    if (form.description.trim()) formData.append('description', form.description.trim());
    if (form.notes.trim()) formData.append('notes', form.notes.trim());
    formData.append('expiryTime', new Date(form.expiryTime).toISOString());
    formData.append('pickupLat', location.lat);
    formData.append('pickupLng', location.lng);
    formData.append('pickupAddress', location.address.trim());
    if (location.city) formData.append('pickupCity', location.city);
    if (location.state) formData.append('pickupState', location.state);
    if (location.pincode) formData.append('pickupPincode', location.pincode);
    if (location.country) formData.append('pickupCountry', location.country);
    images.forEach((file) => formData.append('images', file));

    dispatch(createDonation(formData));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <HandHeart size={14} aria-hidden="true" /> {t('donation.newDonation')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('donation.shareSurplusFood')}</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          {t('donation.donateFoodSubtitle')}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="glass-card space-y-6 p-6 sm:p-8">
        {actionError && <Alert variant="error">{actionError}</Alert>}
        {actionMessage && actionStatus.create === 'succeeded' && <Alert variant="success">{actionMessage} {t('donation.redirectingToDonations')}</Alert>}

        {/* ── Food details ── */}
        <div className="space-y-5">
          <p className="text-xs font-bold uppercase tracking-widest text-secondary-400 dark:text-slate-500">{t('donation.foodDetailsSection')}</p>

          <FormField label={t('donation.foodName')} id="foodName" error={fieldErrors.foodName} required>
            <input id="foodName" type="text" className="input-field" placeholder={t('donation.foodNamePlaceholder')} value={form.foodName} onChange={update('foodName')} />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={t('donation.quantity')} id="quantityValue" error={fieldErrors.quantityValue} required>
              <div className="flex gap-2">
                <input id="quantityValue" type="number" min="0.1" step="0.1" className="input-field" placeholder={t('donation.quantityPlaceholder')} value={form.quantityValue} onChange={update('quantityValue')} />
                <Select
                  value={form.quantityUnit}
                  onChange={update('quantityUnit')}
                  options={UNITS.map((u) => ({ value: u, label: u }))}
                  className="w-36 flex-shrink-0"
                />
              </div>
            </FormField>

            <FormField label={t('donation.estimatedMeals')} id="estimatedMeals" hint={t('common.optional')}>
              <input id="estimatedMeals" type="number" min="0" className="input-field" placeholder={t('donation.estimatedMealsPlaceholder')} value={form.estimatedMeals} onChange={update('estimatedMeals')} />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={t('donation.category')} id="category" error={fieldErrors.category} required>
              <Select
                value={form.category}
                onChange={update('category')}
                options={CATEGORIES}
                placeholder={t('donation.selectCategory')}
              />
            </FormField>

            <FormField label={t('donation.foodType')} id="foodType" error={fieldErrors.foodType} required>
              <Select
                value={form.foodType}
                onChange={update('foodType')}
                options={FOOD_TYPES}
                placeholder={t('donation.selectFoodType')}
              />
            </FormField>
          </div>
        </div>

        <hr className="border-secondary-200 dark:border-white/10" />

        {/* ── Timing & notes ── */}
        <div className="space-y-5">
          <p className="text-xs font-bold uppercase tracking-widest text-secondary-400 dark:text-slate-500">{t('donation.timingSection')}</p>

          <FormField label={t('donation.expiryTime')} id="expiryTime" error={fieldErrors.expiryTime} required hint={t('donation.expiryHint')}>
            <input id="expiryTime" type="datetime-local" min={minExpiry()} className="input-field" value={form.expiryTime} onChange={update('expiryTime')} />
          </FormField>

          <FormField label={t('donation.description')} id="description" hint={t('common.optional')}>
            <textarea id="description" rows={3} className="input-field resize-none" placeholder={t('donation.descriptionPlaceholder')} value={form.description} onChange={update('description')} />
          </FormField>

          <FormField label={t('donation.notes')} id="notes" hint={t('common.optional')}>
            <textarea id="notes" rows={2} className="input-field resize-none" placeholder={t('donation.notesPlaceholder')} value={form.notes} onChange={update('notes')} />
          </FormField>
        </div>

        <hr className="border-secondary-200 dark:border-white/10" />

        {/* ── Location & photos ── */}
        <div className="space-y-5">
          <p className="text-xs font-bold uppercase tracking-widest text-secondary-400 dark:text-slate-500">{t('donation.locationPhotosSection')}</p>

          <FormField label={t('donation.photos')}>
            <ImageUploader files={images} onChange={setImages} />
          </FormField>

          <FormField label={t('donation.pickupLocation')} required error={fieldErrors.location}>
            <LocationPicker value={location} onChange={setLocation} />
          </FormField>
        </div>

        <hr className="border-secondary-200 dark:border-white/10" />

        {/* ── AI Recommendation section ── */}
        <div className="space-y-3">
          {canRequestAi && !showAiPanel && (
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              onClick={() => setShowAiPanel(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm font-semibold text-primary transition-colors hover:bg-primary/10 dark:border-primary/20 dark:bg-primary/10 dark:hover:bg-primary/15"
            >
              <Sparkles size={16} aria-hidden="true" />
              {t('ai.getRecommendation')}
              <ChevronDown size={14} className="ml-auto" aria-hidden="true" />
            </motion.button>
          )}

          <AnimatePresence>
            {showAiPanel && (
              <AiRecommendationPanel
                form={form}
                location={location}
                onDismiss={() => setShowAiPanel(false)}
              />
            )}
          </AnimatePresence>
        </div>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full justify-center">
          {isSubmitting ? <Spinner size={18} /> : <HandHeart size={18} aria-hidden="true" />}
          {isSubmitting ? t('common.loading') : t('donation.submit')}
        </button>
      </form>
    </div>
  );
};

export default DonateFood;
