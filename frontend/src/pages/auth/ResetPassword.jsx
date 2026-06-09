import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import AuthLayout from '../../components/common/AuthLayout';
import FormField from '../../components/common/FormField';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import PageTransition from '../../components/common/PageTransition';
import { resetPassword, clearAuthFeedback } from '../../store/slices/authSlice';

const PASSWORD_RULES = [
  { test: (v) => v.length >= 8, label: 'At least 8 characters' },
  { test: (v) => /[A-Z]/.test(v), label: 'One uppercase letter' },
  { test: (v) => /[a-z]/.test(v), label: 'One lowercase letter' },
  { test: (v) => /[0-9]/.test(v), label: 'One number' },
];

const ResetPassword = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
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
    if (!passwordChecks.every((c) => c.passed)) errors.password = 'Password does not meet all requirements';
    if (form.password !== form.confirmPassword) errors.confirmPassword = 'Passwords do not match';
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    dispatch(resetPassword({ token, password: form.password }));
  };

  if (!token) {
    return (
      <PageTransition>
        <AuthLayout title="Invalid link" subtitle="This password reset link is missing its token.">
          <Alert variant="error">The reset link appears to be incomplete. Please request a new one.</Alert>
          <Link to="/forgot-password" className="btn-primary mt-6 w-full">Request new link</Link>
        </AuthLayout>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <AuthLayout
        title="Set a new password"
        subtitle="Choose a strong password you haven't used before."
        footer={
          <>
            Remembered your old one?{' '}
            <Link to="/login" className="font-semibold text-primary hover:underline">Back to sign in</Link>
          </>
        }
      >
        {isDone ? (
          <div className="space-y-4">
            <Alert variant="success">{actionMessage} Redirecting you to sign in…</Alert>
            <Link to="/login" className="btn-primary w-full">Go to login now</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {actionError && <Alert variant="error">{actionError}</Alert>}

            <FormField label="New password" id="password" error={fieldErrors.password} required>
              <input id="password" type="password" autoComplete="new-password" className="input-field" placeholder="••••••••" value={form.password} onChange={update('password')} />
            </FormField>

            {form.password && (
              <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                {passwordChecks.map((rule) => (
                  <li key={rule.label} className={`flex items-center gap-1.5 ${rule.passed ? 'text-success' : 'text-secondary-400 dark:text-slate-500'}`}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d={rule.passed ? 'M5 13 9 17 19 7' : 'M6 6l12 12M18 6 6 18'} />
                    </svg>
                    {rule.label}
                  </li>
                ))}
              </ul>
            )}

            <FormField label="Confirm new password" id="confirmPassword" error={fieldErrors.confirmPassword} required>
              <input id="confirmPassword" type="password" autoComplete="new-password" className="input-field" placeholder="••••••••" value={form.confirmPassword} onChange={update('confirmPassword')} />
            </FormField>

            <button type="submit" disabled={isLoading} className="btn-primary w-full">
              {isLoading ? <Spinner /> : null}
              {isLoading ? 'Resetting password…' : 'Reset password'}
            </button>
          </form>
        )}
      </AuthLayout>
    </PageTransition>
  );
};

export default ResetPassword;
