import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { UserCircle, KeyRound, Save, LogOut } from 'lucide-react';
import FormField from '../../components/common/FormField';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import LocationPicker from '../../components/dashboard/LocationPicker';
import { updateProfile, changePassword, logout, clearAuthFeedback } from '../../store/slices/authSlice';

const DONOR_TYPE_VALUES = ['restaurant', 'hotel', 'catering', 'individual', 'other'];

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

  const DONOR_TYPES = DONOR_TYPE_VALUES.map((value) => ({ value, label: t(`donorProfilePage.types.${value}`) }));

  const [profileForm, setProfileForm] = useState(() => ({
    name: user?.name || '',
    phone: user?.phone || '',
    organizationName: user?.donorProfile?.organizationName || '',
    donorType: user?.donorProfile?.donorType || '',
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

  const updateProfileField = (key) => (e) => setProfileForm((prev) => ({ ...prev, [key]: e.target.value }));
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
        organizationName: profileForm.organizationName.trim(),
        donorType: profileForm.donorType || undefined,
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
          <UserCircle size={14} aria-hidden="true" /> {t('donor.profile')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('donorProfilePage.accountSettings')}</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">{t('donorProfilePage.accountSettingsSubtitle')}</p>
      </div>

      <form onSubmit={handleProfileSubmit} className="glass-card space-y-5 p-6">
        <h2 className="text-lg font-bold text-secondary-900 dark:text-white">{t('donorProfilePage.personalOrgDetails')}</h2>
        {profileFeedback.error && <Alert variant="error">{profileFeedback.error}</Alert>}
        {profileFeedback.message && profileFeedback.status === 'succeeded' && <Alert variant="success">{profileFeedback.message}</Alert>}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={t('donorProfilePage.fullName')} id="name" required>
            <input id="name" type="text" className="input-field" value={profileForm.name} onChange={updateProfileField('name')} />
          </FormField>
          <FormField label={t('donorProfilePage.phoneNumber')} id="phone" hint={t('donorProfilePage.phoneHint')}>
            <input id="phone" type="tel" className="input-field" value={profileForm.phone} onChange={updateProfileField('phone')} />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={t('profile.organization')} id="organizationName" hint={t('donorProfilePage.organizationHint')}>
            <input id="organizationName" type="text" className="input-field" value={profileForm.organizationName} onChange={updateProfileField('organizationName')} />
          </FormField>
          <FormField label={t('donorProfilePage.donorTypeLabel')} id="donorType">
            <select id="donorType" className="input-field" value={profileForm.donorType} onChange={updateProfileField('donorType')}>
              <option value="">{t('donorProfilePage.selectType')}</option>
              {DONOR_TYPES.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </select>
          </FormField>
        </div>

        <FormField label={t('donorProfilePage.defaultPickupLocation')} hint={t('donorProfilePage.defaultPickupLocationHint')}>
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
          <Alert variant="success">{passwordFeedback.message} {t('donorProfilePage.signingOut')}</Alert>
        )}

        <FormField label={t('profile.currentPassword')} id="currentPassword" error={passwordErrors.currentPassword} required>
          <input id="currentPassword" type="password" className="input-field" value={passwordForm.currentPassword} onChange={updatePasswordField('currentPassword')} />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label={t('profile.newPassword')} id="newPassword" error={passwordErrors.newPassword} required hint={t('donorProfilePage.minPasswordHint', { min: 8 })}>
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
