import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import AuthLayout from '../../components/common/AuthLayout';
import FormField from '../../components/common/FormField';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import PageTransition from '../../components/common/PageTransition';
import { verifyEmail, resendVerification, clearAuthFeedback } from '../../store/slices/authSlice';

const TokenVerification = ({ token }) => {
  const dispatch = useDispatch();
  const { actionStatus, actionError, actionMessage } = useSelector((state) => state.auth);

  const status = actionStatus.verifyEmail;

  useEffect(() => {
    dispatch(verifyEmail(token));
    return () => dispatch(clearAuthFeedback());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <AuthLayout
      title="Verifying your email"
      subtitle="Hang tight while we confirm your verification link."
      footer={
        <>
          Already verified?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">Sign in</Link>
        </>
      }
    >
      {status === 'loading' || status === 'idle' ? (
        <div className="flex flex-col items-center gap-4 py-6 text-secondary-500 dark:text-slate-400">
          <Spinner size={32} />
          <p>Verifying your email address…</p>
        </div>
      ) : status === 'succeeded' ? (
        <div className="space-y-4">
          <Alert variant="success">{actionMessage}</Alert>
          <Link to="/login" className="btn-primary w-full">Continue to login</Link>
        </div>
      ) : (
        <div className="space-y-4">
          <Alert variant="error">{actionError}</Alert>
          <p className="text-sm text-secondary-500 dark:text-slate-400">
            Your link may have expired. Request a fresh one below.
          </p>
          <Link to="/verify-email" className="btn-secondary w-full">Resend verification email</Link>
        </div>
      )}
    </AuthLayout>
  );
};

const ResendVerificationForm = () => {
  const dispatch = useDispatch();
  const { actionStatus, actionError, actionMessage } = useSelector((state) => state.auth);
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState('');

  const isLoading = actionStatus.resendVerification === 'loading';
  const isDone = actionStatus.resendVerification === 'succeeded';

  useEffect(() => () => dispatch(clearAuthFeedback()), [dispatch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError('Enter a valid email address');
      return;
    }
    setFieldError('');
    dispatch(resendVerification(email.trim().toLowerCase()));
  };

  return (
    <AuthLayout
      title="Resend verification link"
      subtitle="Enter your email and we'll send you a fresh verification link."
      footer={
        <>
          Already verified?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">Back to sign in</Link>
        </>
      }
    >
      {isDone ? (
        <Alert variant="success">{actionMessage}</Alert>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {actionError && <Alert variant="error">{actionError}</Alert>}

          <FormField label="Email address" id="email" error={fieldError} required>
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
            {isLoading ? 'Sending link…' : 'Send verification link'}
          </button>
        </form>
      )}
    </AuthLayout>
  );
};

const VerifyEmail = () => {
  const { token } = useParams();

  return (
    <PageTransition>
      {token ? <TokenVerification token={token} /> : <ResendVerificationForm />}
    </PageTransition>
  );
};

export default VerifyEmail;
