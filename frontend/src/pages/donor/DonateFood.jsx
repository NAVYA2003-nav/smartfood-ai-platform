import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { HandHeart } from 'lucide-react';
import FormField from '../../components/common/FormField';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import LocationPicker from '../../components/dashboard/LocationPicker';
import ImageUploader from '../../components/dashboard/ImageUploader';
import { createDonation, clearDonationFeedback } from '../../store/slices/donationSlice';

const CATEGORIES = [
  { value: 'cooked_meals', label: 'Cooked Meals' },
  { value: 'bakery', label: 'Bakery' },
  { value: 'produce', label: 'Produce' },
  { value: 'packaged', label: 'Packaged' },
  { value: 'dairy', label: 'Dairy' },
  { value: 'beverages', label: 'Beverages' },
  { value: 'other', label: 'Other' },
];

const FOOD_TYPES = [
  { value: 'veg', label: 'Vegetarian' },
  { value: 'non_veg', label: 'Non-Vegetarian' },
  { value: 'vegan', label: 'Vegan' },
  { value: 'mixed', label: 'Mixed' },
];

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

const DonateFood = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { actionStatus, actionError, actionMessage } = useSelector((state) => state.donations);

  const [form, setForm] = useState(initialForm);
  const [location, setLocation] = useState(null);
  const [images, setImages] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});

  const isSubmitting = actionStatus.create === 'loading';

  useEffect(() => () => dispatch(clearDonationFeedback()), [dispatch]);

  useEffect(() => {
    if (actionStatus.create === 'succeeded') {
      const timer = setTimeout(() => navigate('/donor/donations'), 1200);
      return () => clearTimeout(timer);
    }
  }, [actionStatus.create, navigate]);

  const update = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const validate = () => {
    const errors = {};
    if (!form.foodName.trim()) errors.foodName = 'Food name is required';
    if (!form.quantityValue || Number(form.quantityValue) <= 0) errors.quantityValue = 'Enter a quantity greater than 0';
    if (!form.category) errors.category = 'Select a category';
    if (!form.foodType) errors.foodType = 'Select a food type';
    if (!form.expiryTime) errors.expiryTime = 'Expiry date/time is required';
    else if (new Date(form.expiryTime) <= new Date()) errors.expiryTime = 'Expiry must be in the future';
    if (!location?.lat) errors.location = 'Pick a pickup location';
    else if (!location?.address?.trim()) errors.location = 'Add a pickup address';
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
    images.forEach((file) => formData.append('images', file));

    dispatch(createDonation(formData));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <HandHeart size={14} aria-hidden="true" /> New Donation
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">Share surplus food</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          Tell us what you have, where to pick it up, and by when — we'll match it with a nearby NGO.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="glass-card space-y-6 p-6">
        {actionError && <Alert variant="error">{actionError}</Alert>}
        {actionMessage && actionStatus.create === 'succeeded' && <Alert variant="success">{actionMessage} Redirecting to your donations…</Alert>}

        <FormField label="Food name" id="foodName" error={fieldErrors.foodName} required>
          <input id="foodName" type="text" className="input-field" placeholder="e.g. Vegetable biryani" value={form.foodName} onChange={update('foodName')} />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Quantity" id="quantityValue" error={fieldErrors.quantityValue} required>
            <div className="flex gap-2">
              <input id="quantityValue" type="number" min="0.1" step="0.1" className="input-field" placeholder="e.g. 25" value={form.quantityValue} onChange={update('quantityValue')} />
              <select className="input-field max-w-[9.5rem]" value={form.quantityUnit} onChange={update('quantityUnit')} aria-label="Quantity unit">
                {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
          </FormField>

          <FormField label="Estimated meals" id="estimatedMeals" hint="Optional — we'll estimate it for you if left blank">
            <input id="estimatedMeals" type="number" min="0" className="input-field" placeholder="e.g. 50" value={form.estimatedMeals} onChange={update('estimatedMeals')} />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Category" id="category" error={fieldErrors.category} required>
            <select id="category" className="input-field" value={form.category} onChange={update('category')}>
              <option value="">Select a category</option>
              {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </FormField>

          <FormField label="Food type" id="foodType" error={fieldErrors.foodType} required>
            <select id="foodType" className="input-field" value={form.foodType} onChange={update('foodType')}>
              <option value="">Select a food type</option>
              {FOOD_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </FormField>
        </div>

        <FormField label="Pickup must happen by" id="expiryTime" error={fieldErrors.expiryTime} required hint="Choose a realistic window before the food spoils">
          <input id="expiryTime" type="datetime-local" min={minExpiry()} className="input-field" value={form.expiryTime} onChange={update('expiryTime')} />
        </FormField>

        <FormField label="Description" id="description" hint="Optional — ingredients, allergens, packaging, etc.">
          <textarea id="description" rows={3} className="input-field resize-none" placeholder="Anything an NGO/volunteer should know" value={form.description} onChange={update('description')} />
        </FormField>

        <FormField label="Notes for the volunteer" id="notes" hint="Optional — e.g. gate code, parking instructions">
          <textarea id="notes" rows={2} className="input-field resize-none" value={form.notes} onChange={update('notes')} />
        </FormField>

        <FormField label="Photos">
          <ImageUploader files={images} onChange={setImages} />
        </FormField>

        <FormField label="Pickup location" required error={fieldErrors.location}>
          <LocationPicker value={location} onChange={setLocation} />
        </FormField>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full justify-center">
          {isSubmitting ? <Spinner size={18} /> : <HandHeart size={18} aria-hidden="true" />}
          {isSubmitting ? 'Submitting…' : 'Submit donation'}
        </button>
      </form>
    </div>
  );
};

export default DonateFood;
