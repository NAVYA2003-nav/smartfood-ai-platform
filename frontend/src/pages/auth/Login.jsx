import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import AuthLayout from '../../components/common/AuthLayout';
import FormField from '../../components/common/FormField';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import PageTransition from '../../components/common/PageTransition';
import { login, clearAuthFeedback } from '../../store/slices/authSlice';

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, actionStatus, actionError } = useSelector((state) => state.auth);

  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  const isLoading = actionStatus.login === 'loading';

  useEffect(() => () => dispatch(clearAuthFeedback()), [dispatch]);

  useEffect(() => {
    if (user) {
      const redirectTo = location.state?.from || `/${user.role}/dashboard`;
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, location.state]);

  const update = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const validate = () => {
    const errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = 'Enter a valid email address';
    if (!form.password) errors.password = 'Password is required';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    dispatch(login({ email: form.email.trim().toLowerCase(), password: form.password }));
  };

  return (
    <PageTransition>
      <AuthLayout
        title="Welcome back"
        subtitle="Sign in to continue making an impact."
        footer={
          <>
            New to SmartFood AI?{' '}
            <Link to="/register" className="font-semibold text-primary hover:underline">Create an account</Link>
          </>
        }
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {actionError && <Alert variant="error">{actionError}</Alert>}

          <FormField label="Email address" id="email" error={fieldErrors.email} required>
            <input id="email" type="email" autoComplete="email" className="input-field" placeholder="you@example.com" value={form.email} onChange={update('email')} />
          </FormField>

          <FormField label="Password" id="password" error={fieldErrors.password} required>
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
                aria-label={showPassword ? 'Hide password' : 'Show password'}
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
              <input type="checkbox" className="h-4 w-4 rounded border-secondary-300 text-primary focus:ring-primary/30" />
              Remember me
            </label>
            <Link to="/forgot-password" className="font-semibold text-primary hover:underline">Forgot password?</Link>
          </div>

          <button type="submit" disabled={isLoading} className="btn-primary w-full">
            {isLoading ? <Spinner /> : null}
            {isLoading ? 'Signing in…' : 'Sign in'}
          </button>

          <p className="text-center text-xs text-secondary-400 dark:text-slate-500">
            Haven't verified your email?{' '}
            <Link to="/verify-email" className="font-semibold text-primary hover:underline">Resend verification link</Link>
          </p>
        </form>
      </AuthLayout>
    </PageTransition>
  );
};

export default Login;
