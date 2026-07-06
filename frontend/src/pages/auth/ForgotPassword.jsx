import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import AuthLayout from '../../components/common/AuthLayout';
import FormField from '../../components/common/FormField';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import PageTransition from '../../components/common/PageTransition';
import { forgotPassword, clearAuthFeedback } from '../../store/slices/authSlice';

const ForgotPassword = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { actionStatus, actionError, actionMessage } = useSelector((state) => state.auth);
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState('');

  const isLoading = actionStatus.forgotPassword === 'loading';
  const isDone = actionStatus.forgotPassword === 'succeeded';

  useEffect(() => () => dispatch(clearAuthFeedback()), [dispatch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError(t('errors.invalidEmail'));
      return;
    }
    setFieldError('');
    dispatch(forgotPassword(email.trim().toLowerCase()));
  };

  return (
    <PageTransition>
      <AuthLayout
        title={t('forgotPasswordPage.title')}
        subtitle={t('forgotPasswordPage.subtitle')}
        footer={
          <>
            {t('forgotPasswordPage.rememberedIt')}{' '}
            <Link to="/login" className="font-semibold text-primary hover:underline">{t('auth.backToLogin')}</Link>
          </>
        }
      >
        {isDone ? (
          <Alert variant="success">{actionMessage}</Alert>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {actionError && <Alert variant="error">{actionError}</Alert>}

            <FormField label={t('auth.email')} id="email" error={fieldError} required>
              <input
                id="email"
                type="email"
                autoComplete="email"
                className="input-field"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFieldError('');
                }}
              />
            </FormField>

            <button type="submit" disabled={isLoading} className="btn-primary w-full">
              {isLoading ? <Spinner /> : null}
              {isLoading ? t('common.loading') : t('auth.sendResetLink')}
            </button>
          </form>
        )}
      </AuthLayout>
    </PageTransition>
  );
};

export default ForgotPassword;
