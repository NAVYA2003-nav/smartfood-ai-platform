import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import AuthLayout from '../../components/common/AuthLayout';
import FormField from '../../components/common/FormField';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import PageTransition from '../../components/common/PageTransition';
import { resetPassword, clearAuthFeedback } from '../../store/slices/authSlice';

const PASSWORD_RULES = [
  { test: (v) => v.length >= 8, key: 'minLength' },
  { test: (v) => /[A-Z]/.test(v), key: 'uppercase' },
  { test: (v) => /[a-z]/.test(v), key: 'lowercase' },
  { test: (v) => /[0-9]/.test(v), key: 'number' },
];

const ResetPassword = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { token } = useParams();
  const { actionStatus, actionError, actionMessage } = useSelector((state) => state.auth);

  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [fieldErrors, setFieldErrors] = useState({});

  const isLoading = actionStatus.resetPassword === 'loading';
  const isDone = actionStatus.resetPassword === 'succeeded';

  const passwordChecks = useMemo(
    () => PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(form.password) })),
    [form.password]
  );

  useEffect(() => () => dispatch(clearAuthFeedback()), [dispatch]);

  useEffect(() => {
    if (isDone) {
      const timer = setTimeout(() => navigate('/login', { replace: true }), 2500);
      return () => clearTimeout(timer);
    }
  }, [isDone, navigate]);

  const update = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errors = {};
    if (!passwordChecks.every((c) => c.passed)) errors.password = t('resetPasswordPage.passwordDoesNotMeet');
    if (form.password !== form.confirmPassword) errors.confirmPassword = t('errors.passwordMismatch');
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    dispatch(resetPassword({ token, password: form.password }));
  };

  if (!token) {
    return (
      <PageTransition>
        <AuthLayout title={t('resetPasswordPage.invalidLinkTitle')} subtitle={t('resetPasswordPage.invalidLinkSubtitle')}>
          <Alert variant="error">{t('resetPasswordPage.invalidLinkBody')}</Alert>
          <Link to="/forgot-password" className="btn-primary mt-6 w-full">{t('auth.requestNewLink')}</Link>
        </AuthLayout>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <AuthLayout
        title={t('resetPasswordPage.title')}
        subtitle={t('resetPasswordPage.subtitle')}
        footer={
          <>
            {t('resetPasswordPage.rememberedOldOne')}{' '}
            <Link to="/login" className="font-semibold text-primary hover:underline">{t('auth.backToLogin')}</Link>
          </>
        }
      >
        {isDone ? (
          <div className="space-y-4">
            <Alert variant="success">{actionMessage} {t('resetPasswordPage.redirecting')}</Alert>
            <Link to="/login" className="btn-primary w-full">{t('auth.goToLoginNow')}</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {actionError && <Alert variant="error">{actionError}</Alert>}

            <FormField label={t('profile.newPassword')} id="password" error={fieldErrors.password} required>
              <input id="password" type="password" autoComplete="new-password" className="input-field" placeholder="••••••••" value={form.password} onChange={update('password')} />
            </FormField>

            {form.password && (
              <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                {passwordChecks.map((rule) => (
                  <li key={rule.key} className={`flex items-center gap-1.5 ${rule.passed ? 'text-success' : 'text-secondary-400 dark:text-slate-500'}`}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d={rule.passed ? 'M5 13 9 17 19 7' : 'M6 6l12 12M18 6 6 18'} />
                    </svg>
                    {t(`resetPasswordPage.rules.${rule.key}`)}
                  </li>
                ))}
              </ul>
            )}

            <FormField label={t('profile.confirmPassword')} id="confirmPassword" error={fieldErrors.confirmPassword} required>
              <input id="confirmPassword" type="password" autoComplete="new-password" className="input-field" placeholder="••••••••" value={form.confirmPassword} onChange={update('confirmPassword')} />
            </FormField>

            <button type="submit" disabled={isLoading} className="btn-primary w-full">
              {isLoading ? <Spinner /> : null}
              {isLoading ? t('common.loading') : t('auth.resetPassword')}
            </button>
          </form>
        )}
      </AuthLayout>
    </PageTransition>
  );
};

export default ResetPassword;
