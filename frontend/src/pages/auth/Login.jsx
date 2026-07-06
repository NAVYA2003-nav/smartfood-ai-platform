import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import AuthLayout from '../../components/common/AuthLayout';
import FormField from '../../components/common/FormField';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import PageTransition from '../../components/common/PageTransition';
import { login, clearAuthFeedback } from '../../store/slices/authSlice';

const DEMO_ACCOUNTS = [
  { role: 'Admin',     emoji: '🛡️', email: 'admin@smartfoodai.com', password: 'Admin@123',  color: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-50 dark:bg-violet-900/20 border-violet-200 dark:border-violet-700/40' },
  { role: 'Donor',     emoji: '🍱', email: 'donor@demo.com',        password: 'Demo@1234', color: 'text-primary',                          bg: 'bg-primary/5 border-primary/20 dark:border-primary/30' },
  { role: 'NGO',       emoji: '🏢', email: 'ngo@demo.com',          password: 'Demo@1234', color: 'text-accent-600 dark:text-accent-300',  bg: 'bg-accent/5 border-accent/20 dark:border-yellow-700/30' },
  { role: 'Volunteer', emoji: '🚴', email: 'volunteer@demo.com',    password: 'Demo@1234', color: 'text-success',                          bg: 'bg-success/5 border-success/20 dark:border-success/30' },
];

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const { user, actionStatus, actionError } = useSelector((state) => state.auth);

  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const isLoading = actionStatus.login === 'loading';

  useEffect(() => () => dispatch(clearAuthFeedback()), [dispatch]);

  useEffect(() => {
    if (user) {
      const roleBase = `/${user.role}`;
      const from = location.state?.from;
      const redirectTo = (from && from.startsWith(roleBase)) ? from : `/${user.role}/dashboard`;
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, location.state]);

  const update = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const validate = () => {
    const errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = t('errors.invalidEmail');
    if (!form.password) errors.password = t('errors.requiredField');
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    dispatch(login({ email: form.email.trim().toLowerCase(), password: form.password, rememberMe }));
  };

  const fillDemo = (account) => {
    setForm({ email: account.email, password: account.password });
    setFieldErrors({});
  };

  return (
    <PageTransition>
      <Helmet>
        <title>{t('loginPage.pageTitle')}</title>
        <meta name="description" content={t('loginPage.metaDesc')} />
        <link rel="canonical" href="https://smartfoodai.app/login" />
      </Helmet>
      <AuthLayout
        title={t('loginPage.welcomeBack')}
        subtitle={t('loginPage.signInSubtitle')}
        footer={
          <>
            {t('loginPage.newToPlatform')}{' '}
            <Link to="/register" className="font-semibold text-primary hover:underline">{t('auth.createAccount')}</Link>
          </>
        }
      >
        {/* Demo credential quick-fill */}
        <div className="mb-5">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-secondary-400 dark:text-slate-500">
            {t('loginPage.tryDemoAccount')}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <motion.button
                key={acc.role}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => fillDemo(acc)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all hover:shadow-sm ${acc.bg} ${acc.color}`}
              >
                <span className="text-base leading-none">{acc.emoji}</span>
                <div>
                  <p className="font-bold">{acc.role}</p>
                  <p className="text-[10px] font-normal opacity-70 truncate">{acc.email}</p>
                </div>
              </motion.button>
            ))}
          </div>
          <p className="mt-2 text-[10px] text-secondary-400 dark:text-slate-600 text-center">
            {t('loginPage.clickToAutofill')}
          </p>
        </div>

        <div className="relative mb-5">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-secondary-200 dark:border-white/10" /></div>
          <div className="relative flex justify-center"><span className="bg-white dark:bg-secondary-900 px-3 text-xs text-secondary-400 dark:text-slate-500">{t('loginPage.orSignInWithEmail')}</span></div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {actionError && <Alert variant="error">{actionError}</Alert>}

          <FormField label={t('auth.email')} id="email" error={fieldErrors.email} required>
            <input
              id="email"
              type="email"
              autoComplete="email"
              className="input-field"
              placeholder="you@example.com"
              value={form.email}
              onChange={update('email')}
            />
          </FormField>

          <FormField label={t('auth.password')} id="password" error={fieldErrors.password} required>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className="input-field pr-12"
                placeholder="••••••••"
                value={form.password}
                onChange={update('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute inset-y-0 right-0 grid w-12 place-items-center text-secondary-400 hover:text-primary"
                aria-label={showPassword ? t('loginPage.hidePassword') : t('loginPage.showPassword')}
              >
                {showPassword ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.5 5.1A10.4 10.4 0 0 1 12 5c5 0 9 4 10 7-.4 1.2-1.1 2.5-2.1 3.7M6.3 6.3C4.5 7.6 3.1 9.4 2 12c1 3 5 7 10 7 1.3 0 2.5-.2 3.6-.6" />
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </FormField>

          <div className="flex items-center justify-between text-sm">
            <label className="flex items-center gap-2 text-secondary-500 dark:text-slate-400">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-secondary-300 text-primary focus:ring-primary/30"
              />
              {t('loginPage.rememberMe')}
            </label>
            <Link to="/forgot-password" className="font-semibold text-primary hover:underline">{t('auth.forgotPassword')}</Link>
          </div>

          <button type="submit" disabled={isLoading} className="btn-primary w-full">
            {isLoading ? <Spinner /> : null}
            {isLoading ? t('common.loading') : t('auth.signIn')}
          </button>

          <p className="text-center text-xs text-secondary-400 dark:text-slate-500">
            {t('loginPage.notVerifiedEmail')}{' '}
            <Link to="/verify-email" className="font-semibold text-primary hover:underline">{t('auth.resendVerificationLink')}</Link>
          </p>
        </form>
      </AuthLayout>
    </PageTransition>
  );
};

export default Login;
