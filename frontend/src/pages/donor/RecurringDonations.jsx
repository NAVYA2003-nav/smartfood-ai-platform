import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Repeat, Plus, X, Pause, Play, Trash2, Clock, Bell, MapPin } from 'lucide-react';
import FormField from '../../components/common/FormField';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import Select from '../../components/common/Select';
import LocationPicker from '../../components/dashboard/LocationPicker';
import {
  fetchSchedules, createSchedule, pauseSchedule, resumeSchedule, deleteSchedule, clearScheduleFeedback,
} from '../../store/slices/scheduleSlice';

const CATEGORY_VALUES = ['cooked_meals', 'bakery', 'produce', 'packaged', 'dairy', 'beverages', 'other'];
const FOOD_TYPE_VALUES = ['veg', 'non_veg', 'vegan', 'mixed'];
const UNITS = ['servings', 'kg', 'plates', 'packets', 'liters'];
const FREQUENCIES = ['daily', 'weekly', 'monthly', 'custom'];
const DAY_VALUES = [0, 1, 2, 3, 4, 5, 6];

const initialForm = {
  foodName: '', quantityValue: '', quantityUnit: 'servings', category: '', foodType: '', notes: '',
  frequency: 'weekly', timeOfDay: '09:00', daysOfWeek: [1, 3, 5], dayOfMonth: 1, intervalDays: 7,
  reminderEnabled: true, reminderMinutesBefore: 60,
};

const ScheduleForm = ({ onClose }) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { actionStatus, actionError, actionMessage } = useSelector((state) => state.schedules);
  const [form, setForm] = useState(initialForm);
  const [location, setLocation] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const CATEGORIES = CATEGORY_VALUES.map((value) => ({ value, label: t(`donation.categories.${value}`) }));
  const FOOD_TYPES = FOOD_TYPE_VALUES.map((value) => ({ value, label: t(`donation.foodTypes.${value}`) }));
  const isSubmitting = actionStatus === 'loading';

  useEffect(() => {
    if (actionStatus === 'succeeded') {
      const timer = setTimeout(() => { dispatch(clearScheduleFeedback()); onClose(); }, 900);
      return () => clearTimeout(timer);
    }
  }, [actionStatus, dispatch, onClose]);

  const update = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));
  const toggleDay = (day) => setForm((prev) => ({
    ...prev,
    daysOfWeek: prev.daysOfWeek.includes(day) ? prev.daysOfWeek.filter((d) => d !== day) : [...prev.daysOfWeek, day].sort(),
  }));

  const validate = () => {
    const errors = {};
    if (!form.foodName.trim()) errors.foodName = t('validation.required', { field: t('donation.foodName') });
    if (!form.quantityValue || Number(form.quantityValue) <= 0) errors.quantityValue = t('validation.positiveNumber');
    if (!form.category) errors.category = t('donation.selectCategory');
    if (!form.foodType) errors.foodType = t('donation.selectFoodType');
    if (!location?.lat) errors.location = t('donation.pickLocation');
    else if (!location?.address?.trim()) errors.location = t('donation.addAddress');
    if (form.frequency === 'weekly' && form.daysOfWeek.length === 0) errors.daysOfWeek = t('donorSchedulePage.selectAtLeastOneDay');
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    dispatch(createSchedule({
      foodName: form.foodName.trim(),
      quantityValue: form.quantityValue,
      quantityUnit: form.quantityUnit,
      category: form.category,
      foodType: form.foodType,
      notes: form.notes.trim() || undefined,
      pickupLat: location.lat,
      pickupLng: location.lng,
      pickupAddress: location.address.trim(),
      pickupCity: location.city,
      pickupState: location.state,
      pickupPincode: location.pincode,
      pickupCountry: location.country,
      frequency: form.frequency,
      timeOfDay: form.timeOfDay,
      daysOfWeek: form.frequency === 'weekly' ? form.daysOfWeek : undefined,
      dayOfMonth: form.frequency === 'monthly' ? Number(form.dayOfMonth) : undefined,
      intervalDays: form.frequency === 'custom' ? Number(form.intervalDays) : undefined,
      reminderEnabled: form.reminderEnabled,
      reminderMinutesBefore: Number(form.reminderMinutesBefore),
    }));
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="glass-card space-y-5 p-6">
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold text-secondary-900 dark:text-white">{t('donorSchedulePage.newSchedule')}</p>
        <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-secondary-400 hover:bg-secondary-100 dark:hover:bg-white/10" aria-label={t('common.close')}>
          <X size={16} />
        </button>
      </div>

      {actionError && <Alert variant="error">{actionError}</Alert>}
      {actionMessage && actionStatus === 'succeeded' && <Alert variant="success">{actionMessage}</Alert>}

      <FormField label={t('donation.foodName')} id="sf-foodName" error={fieldErrors.foodName} required>
        <input id="sf-foodName" type="text" className="input-field" value={form.foodName} onChange={update('foodName')} />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={t('donation.quantity')} id="sf-quantityValue" error={fieldErrors.quantityValue} required>
          <div className="flex gap-2">
            <input id="sf-quantityValue" type="number" min="0.1" step="0.1" className="input-field" value={form.quantityValue} onChange={update('quantityValue')} />
            <Select value={form.quantityUnit} onChange={update('quantityUnit')} options={UNITS.map((u) => ({ value: u, label: u }))} className="w-36 flex-shrink-0" />
          </div>
        </FormField>
        <FormField label={t('donation.category')} id="sf-category" error={fieldErrors.category} required>
          <Select value={form.category} onChange={update('category')} options={CATEGORIES} placeholder={t('donation.selectCategory')} />
        </FormField>
      </div>

      <FormField label={t('donation.foodType')} id="sf-foodType" error={fieldErrors.foodType} required>
        <Select value={form.foodType} onChange={update('foodType')} options={FOOD_TYPES} placeholder={t('donation.selectFoodType')} />
      </FormField>

      <hr className="border-secondary-200 dark:border-white/10" />
      <p className="text-xs font-bold uppercase tracking-widest text-secondary-400 dark:text-slate-500">{t('donorSchedulePage.recurrenceSection')}</p>

      <FormField label={t('donorSchedulePage.frequency')} id="sf-frequency">
        <Select value={form.frequency} onChange={update('frequency')} options={FREQUENCIES.map((f) => ({ value: f, label: t(`donorSchedulePage.frequencies.${f}`) }))} />
      </FormField>

      <FormField label={t('donorSchedulePage.timeOfDay')} id="sf-timeOfDay">
        <input id="sf-timeOfDay" type="time" className="input-field" value={form.timeOfDay} onChange={update('timeOfDay')} />
      </FormField>

      {form.frequency === 'weekly' && (
        <FormField label={t('donorSchedulePage.daysOfWeek')} error={fieldErrors.daysOfWeek}>
          <div className="flex flex-wrap gap-2">
            {DAY_VALUES.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  form.daysOfWeek.includes(day)
                    ? 'border-primary bg-primary text-white'
                    : 'border-secondary-200 bg-white/50 text-secondary-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-400'
                }`}
              >
                {t(`common.daysShort.${day}`)}
              </button>
            ))}
          </div>
        </FormField>
      )}

      {form.frequency === 'monthly' && (
        <FormField label={t('donorSchedulePage.dayOfMonth')} id="sf-dayOfMonth">
          <input id="sf-dayOfMonth" type="number" min="1" max="28" className="input-field" value={form.dayOfMonth} onChange={update('dayOfMonth')} />
        </FormField>
      )}

      {form.frequency === 'custom' && (
        <FormField label={t('donorSchedulePage.intervalDays')} id="sf-intervalDays">
          <input id="sf-intervalDays" type="number" min="1" className="input-field" value={form.intervalDays} onChange={update('intervalDays')} />
        </FormField>
      )}

      <hr className="border-secondary-200 dark:border-white/10" />
      <p className="text-xs font-bold uppercase tracking-widest text-secondary-400 dark:text-slate-500">{t('donorSchedulePage.reminderSection')}</p>

      <label className="flex items-center gap-2 text-sm text-secondary-700 dark:text-slate-300">
        <input type="checkbox" checked={form.reminderEnabled} onChange={(e) => setForm((p) => ({ ...p, reminderEnabled: e.target.checked }))} className="h-4 w-4 rounded border-secondary-300 text-primary focus:ring-primary" />
        {t('donorSchedulePage.enableReminders')}
      </label>

      {form.reminderEnabled && (
        <FormField label={t('donorSchedulePage.reminderMinutesBefore')} id="sf-reminderMinutes">
          <input id="sf-reminderMinutes" type="number" min="5" max="1440" className="input-field" value={form.reminderMinutesBefore} onChange={update('reminderMinutesBefore')} />
        </FormField>
      )}

      <hr className="border-secondary-200 dark:border-white/10" />

      <FormField label={t('donation.pickupLocation')} required error={fieldErrors.location}>
        <LocationPicker value={location} onChange={setLocation} />
      </FormField>

      <button type="submit" disabled={isSubmitting} className="btn-primary w-full justify-center">
        {isSubmitting ? <Spinner size={18} /> : <Repeat size={18} aria-hidden="true" />}
        {isSubmitting ? t('common.loading') : t('donorSchedulePage.createSchedule')}
      </button>
    </form>
  );
};

const FREQUENCY_SUMMARY = (schedule, t) => {
  if (schedule.frequency === 'daily') return t('donorSchedulePage.summaryDaily', { time: schedule.timeOfDay });
  if (schedule.frequency === 'weekly') {
    const days = (schedule.daysOfWeek || []).map((d) => t(`common.daysShort.${d}`)).join(', ');
    return t('donorSchedulePage.summaryWeekly', { days, time: schedule.timeOfDay });
  }
  if (schedule.frequency === 'monthly') return t('donorSchedulePage.summaryMonthly', { day: schedule.dayOfMonth, time: schedule.timeOfDay });
  return t('donorSchedulePage.summaryCustom', { days: schedule.intervalDays, time: schedule.timeOfDay });
};

const RecurringDonations = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { items, status } = useSelector((state) => state.schedules);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => { dispatch(fetchSchedules()); }, [dispatch]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <Repeat size={14} aria-hidden="true" /> {t('donorSchedulePage.eyebrow')}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('donorSchedulePage.heading')}</h1>
          <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">{t('donorSchedulePage.subheading')}</p>
        </div>
        {!showForm && (
          <button type="button" onClick={() => setShowForm(true)} className="btn-primary shrink-0">
            <Plus size={18} aria-hidden="true" /> {t('donorSchedulePage.newSchedule')}
          </button>
        )}
      </div>

      {showForm && <ScheduleForm onClose={() => { setShowForm(false); dispatch(fetchSchedules()); }} />}

      <div className="glass-card p-6">
        {status === 'loading' && !items.length ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-20 w-full" />)}
          </div>
        ) : items.length === 0 ? (
          <div className="grid place-items-center gap-3 rounded-xl border border-dashed border-secondary-200 px-6 py-14 text-center dark:border-white/10">
            <Repeat size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
            <p className="text-sm text-secondary-500 dark:text-slate-400">{t('donorSchedulePage.noSchedules')}</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((schedule) => (
              <li key={schedule._id} className="flex flex-col gap-3 rounded-xl border border-secondary-200/70 bg-white/50 px-4 py-4 dark:border-white/10 dark:bg-white/[0.02] sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{schedule.foodName}</p>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${schedule.isActive ? 'bg-success/15 text-success' : 'bg-secondary-200/60 text-secondary-500 dark:bg-white/10 dark:text-slate-400'}`}>
                      {schedule.isActive ? t('donorSchedulePage.active') : t('donorSchedulePage.paused')}
                    </span>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-secondary-400 dark:text-slate-500">
                    <Clock size={12} aria-hidden="true" /> {FREQUENCY_SUMMARY(schedule, t)}
                  </p>
                  <p className="mt-0.5 text-xs text-secondary-400 dark:text-slate-500">
                    {t('donorSchedulePage.nextRun', { date: new Date(schedule.nextRunAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) })}
                  </p>
                  {schedule.pickupLocation?.address && (
                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-secondary-400 dark:text-slate-500">
                      <MapPin size={12} aria-hidden="true" /> {schedule.pickupLocation.address}
                    </p>
                  )}
                  {schedule.reminderEnabled && (
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-secondary-400 dark:text-slate-500">
                      <Bell size={12} aria-hidden="true" /> {t('donorSchedulePage.reminderBefore', { minutes: schedule.reminderMinutesBefore })}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {schedule.isActive ? (
                    <button type="button" onClick={() => dispatch(pauseSchedule(schedule._id))} className="btn-secondary !px-3 !py-1.5 text-xs gap-1">
                      <Pause size={13} aria-hidden="true" /> {t('donorSchedulePage.pause')}
                    </button>
                  ) : (
                    <button type="button" onClick={() => dispatch(resumeSchedule(schedule._id))} className="btn-secondary !px-3 !py-1.5 text-xs gap-1">
                      <Play size={13} aria-hidden="true" /> {t('donorSchedulePage.resume')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => { if (window.confirm(t('donorSchedulePage.confirmDelete'))) dispatch(deleteSchedule(schedule._id)); }}
                    className="btn-secondary !px-3 !py-1.5 text-xs gap-1 !text-danger border-danger/30 hover:!border-danger/60"
                  >
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default RecurringDonations;
