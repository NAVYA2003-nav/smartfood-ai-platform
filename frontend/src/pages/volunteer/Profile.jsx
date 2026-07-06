import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { UserCircle, KeyRound, Save, LogOut, Bike, Car, Truck, Footprints, MoreHorizontal, Star, Award, Gift } from 'lucide-react';
import FormField from '../../components/common/FormField';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import LocationPicker from '../../components/dashboard/LocationPicker';
import { updateProfile, changePassword, logout, clearAuthFeedback } from '../../store/slices/authSlice';

const VEHICLE_TYPES = [
  { key: 'bike', tKey: 'volunteerProfilePage.vehicles.bike', icon: Bike },
  { key: 'car', tKey: 'volunteerProfilePage.vehicles.car', icon: Car },
  { key: 'van', tKey: 'volunteerProfilePage.vehicles.van', icon: Truck },
  { key: 'on_foot', tKey: 'volunteerProfilePage.vehicles.onFoot', icon: Footprints },
  { key: 'other', tKey: 'volunteerProfilePage.vehicles.other', icon: MoreHorizontal },
];

const toLocationValue = (location) => {
  if (!location?.coordinates?.length) return null;
  const [lng, lat] = location.coordinates;
  return {
    lat,
    lng,
    address: location.address || '',
    city: location.city || '',
    state: location.state || '',
    pincode: location.pincode || '',
    country: location.country || '',
  };
};

const Profile = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, actionStatus, actionError, actionMessage } = useSelector((state) => state.auth);
  const volunteerProfile = user?.volunteerProfile || {};

  const [profileForm, setProfileForm] = useState(() => ({
    name: user?.name || '',
    phone: user?.phone || '',
    vehicleType: volunteerProfile.vehicleType || 'bike',
    isAvailable: volunteerProfile.isAvailable ?? true,
  }));
  const [location, setLocation] = useState(() => toLocationValue(user?.location));
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [activeForm, setActiveForm] = useState(null);

  useEffect(() => () => dispatch(clearAuthFeedback()), [dispatch]);

  useEffect(() => {
    if (actionStatus.changePassword === 'succeeded') {
      const timer = setTimeout(() => {
        dispatch(logout());
        navigate('/login');
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [actionStatus.changePassword, dispatch, navigate]);

  const isSavingProfile = actionStatus.updateProfile === 'loading';
  const isChangingPassword = actionStatus.changePassword === 'loading';

  const profileFeedback = useMemo(
    () => (activeForm === 'profile' ? { error: actionError, message: actionMessage, status: actionStatus.updateProfile } : {}),
    [activeForm, actionError, actionMessage, actionStatus.updateProfile]
  );
  const passwordFeedback = useMemo(
    () => (activeForm === 'password' ? { error: actionError, message: actionMessage, status: actionStatus.changePassword } : {}),
    [activeForm, actionError, actionMessage, actionStatus.changePassword]
  );

  const updateField = (key) => (e) => setProfileForm((prev) => ({ ...prev, [key]: e.target.value }));
  const updatePasswordField = (key) => (e) => {
    setPasswordForm((prev) => ({ ...prev, [key]: e.target.value }));
    setPasswordErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    setActiveForm('profile');
    dispatch(clearAuthFeedback());
    dispatch(
      updateProfile({
        name: profileForm.name.trim(),
        phone: profileForm.phone.trim() || undefined,
        vehicleType: profileForm.vehicleType,
        isAvailable: profileForm.isAvailable,
        locationLat: location?.lat,
        locationLng: location?.lng,
        locationAddress: location?.address?.trim(),
        locationCity: location?.city,
        locationState: location?.state,
        locationPincode: location?.pincode,
        locationCountry: location?.country,
      })
    );
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    const errors = {};
    if (!passwordForm.currentPassword) errors.currentPassword = t('errors.requiredField');
    if (passwordForm.newPassword.length < 8) errors.newPassword = t('validation.minLength', { field: t('profile.newPassword'), min: 8 });
    if (passwordForm.newPassword !== passwordForm.confirmPassword) errors.confirmPassword = t('errors.passwordMismatch');
    setPasswordErrors(errors);
    if (Object.keys(errors).length) return;

    setActiveForm('password');
    dispatch(clearAuthFeedback());
    dispatch(changePassword({ currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword }));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <UserCircle size={14} aria-hidden="true" /> {t('volunteer.profile')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('volunteerProfilePage.heading')}</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          {t('volunteerProfilePage.subheading')}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="glass-card flex flex-col items-center gap-1.5 p-4 text-center">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-warning/10 text-warning"><Star size={16} aria-hidden="true" /></span>
          <p className="text-lg font-extrabold text-secondary-900 dark:text-white">{volunteerProfile.rating || 0}<span className="text-xs font-medium text-secondary-400">/5</span></p>
          <p className="text-xs font-medium text-secondary-400 dark:text-slate-500">{t('volunteerProfilePage.rating')}</p>
        </div>
        <div className="glass-card flex flex-col items-center gap-1.5 p-4 text-center">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary"><Award size={16} aria-hidden="true" /></span>
          <p className="text-lg font-extrabold text-secondary-900 dark:text-white">{volunteerProfile.score || 0}</p>
          <p className="text-xs font-medium text-secondary-400 dark:text-slate-500">{t('volunteerProfilePage.score')}</p>
        </div>
        <div className="glass-card flex flex-col items-center gap-1.5 p-4 text-center">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent/10 text-accent-600 dark:text-accent-300"><Gift size={16} aria-hidden="true" /></span>
          <p className="text-lg font-extrabold text-secondary-900 dark:text-white">{volunteerProfile.rewardsPoints || 0}</p>
          <p className="text-xs font-medium text-secondary-400 dark:text-slate-500">{t('volunteerProfilePage.rewardPoints')}</p>
        </div>
      </div>

      <form onSubmit={handleProfileSubmit} className="glass-card space-y-5 p-6">
        <h2 className="text-lg font-bold text-secondary-900 dark:text-white">{t('volunteerProfilePage.detailsHeading')}</h2>
        {profileFeedback.error && <Alert variant="error">{profileFeedback.error}</Alert>}
        {profileFeedback.message && profileFeedback.status === 'succeeded' && <Alert variant="success">{profileFeedback.message}</Alert>}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={t('auth.name')} id="name" required>
            <input id="name" type="text" className="input-field" value={profileForm.name} onChange={updateField('name')} />
          </FormField>
          <FormField label={t('auth.phone')} id="phone" hint={t('volunteerProfilePage.phoneHint')}>
            <input id="phone" type="tel" className="input-field" value={profileForm.phone} onChange={updateField('phone')} />
          </FormField>
        </div>

        <FormField label={t('profile.vehicleType')} hint={t('volunteerProfilePage.vehicleHint')}>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            {VEHICLE_TYPES.map(({ key, tKey, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setProfileForm((prev) => ({ ...prev, vehicleType: key }))}
                className={`flex flex-col items-center gap-1.5 rounded-xl border px-3 py-3 text-xs font-semibold transition-colors ${
                  profileForm.vehicleType === key
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-secondary-200 text-secondary-500 hover:border-primary/30 dark:border-white/10 dark:text-slate-400'
                }`}
              >
                <Icon size={18} aria-hidden="true" />
                {t(tKey)}
              </button>
            ))}
          </div>
        </FormField>

        <FormField label={t('profile.isAvailable')} hint={t('volunteerProfilePage.availabilityHint')}>
          <button
            type="button"
            role="switch"
            aria-checked={profileForm.isAvailable}
            onClick={() => setProfileForm((prev) => ({ ...prev, isAvailable: !prev.isAvailable }))}
            className={`flex w-fit items-center gap-3 rounded-full border px-4 py-2.5 text-sm font-semibold transition-colors ${
              profileForm.isAvailable
                ? 'border-success/30 bg-success/10 text-success'
                : 'border-secondary-200 text-secondary-500 dark:border-white/10 dark:text-slate-400'
            }`}
          >
            <span className={`relative h-5 w-9 rounded-full transition-colors ${profileForm.isAvailable ? 'bg-success' : 'bg-secondary-300 dark:bg-white/10'}`}>
              <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${profileForm.isAvailable ? 'translate-x-[1.125rem]' : 'translate-x-0.5'}`} />
            </span>
            {profileForm.isAvailable ? t('profile.isAvailable') : t('volunteerProfilePage.unavailable')}
          </button>
        </FormField>

        <FormField label={t('volunteerProfilePage.locationLabel')} hint={t('volunteerProfilePage.locationHint')}>
          <LocationPicker value={location} onChange={setLocation} />
        </FormField>

        <button type="submit" disabled={isSavingProfile} className="btn-primary">
          {isSavingProfile ? <Spinner size={18} /> : <Save size={18} aria-hidden="true" />}
          {isSavingProfile ? t('common.loading') : t('profile.updateProfile')}
        </button>
      </form>

      <form onSubmit={handlePasswordSubmit} className="glass-card space-y-5 p-6">
        <h2 className="inline-flex items-center gap-2 text-lg font-bold text-secondary-900 dark:text-white">
          <KeyRound size={18} className="text-primary" aria-hidden="true" /> {t('profile.changePassword')}
        </h2>
        {passwordFeedback.error && <Alert variant="error">{passwordFeedback.error}</Alert>}
        {passwordFeedback.message && passwordFeedback.status === 'succeeded' && (
          <Alert variant="success">{passwordFeedback.message} {t('volunteerProfilePage.signingOut')}</Alert>
        )}

        <FormField label={t('profile.currentPassword')} id="currentPassword" error={passwordErrors.currentPassword} required>
          <input id="currentPassword" type="password" className="input-field" value={passwordForm.currentPassword} onChange={updatePasswordField('currentPassword')} />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={t('profile.newPassword')} id="newPassword" error={passwordErrors.newPassword} required hint={t('validation.minLengthHint', { min: 8 })}>
            <input id="newPassword" type="password" className="input-field" value={passwordForm.newPassword} onChange={updatePasswordField('newPassword')} />
          </FormField>
          <FormField label={t('profile.confirmPassword')} id="confirmPassword" error={passwordErrors.confirmPassword} required>
            <input id="confirmPassword" type="password" className="input-field" value={passwordForm.confirmPassword} onChange={updatePasswordField('confirmPassword')} />
          </FormField>
        </div>

        <button type="submit" disabled={isChangingPassword} className="btn-secondary">
          {isChangingPassword ? <Spinner size={18} /> : <LogOut size={18} aria-hidden="true" />}
          {isChangingPassword ? t('common.loading') : t('profile.changePassword')}
        </button>
      </form>
    </div>
  );
};

export default Profile;
