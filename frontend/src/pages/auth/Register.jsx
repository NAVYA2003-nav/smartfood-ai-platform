import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import AuthLayout from '../../components/common/AuthLayout';
import FormField from '../../components/common/FormField';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import PageTransition from '../../components/common/PageTransition';
import { register, clearAuthFeedback } from '../../store/slices/authSlice';

const ROLES = [
  {
    value: 'donor',
    title: 'Donor',
    desc: 'Restaurant, hotel, caterer or individual donating surplus food',
    icon: 'M12 5v14M5 12h14',
  },
  {
    value: 'ngo',
    title: 'NGO',
    desc: 'Organisation distributing food to people in need',
    icon: 'M3 21h18M5 21V7l7-4 7 4v14',
  },
  {
    value: 'volunteer',
    title: 'Volunteer',
    desc: 'Pick up and deliver food between donors and NGOs',
    icon: 'M9 20H4v-5M20 4h-5l-7 7-4 4M15 9l5-5',
  },
];

const DONOR_TYPES = [
  { value: 'restaurant', label: 'Restaurant' },
  { value: 'hotel', label: 'Hotel' },
  { value: 'catering', label: 'Catering Service' },
  { value: 'individual', label: 'Individual' },
  { value: 'other', label: 'Other' },
];

const PASSWORD_RULES = [
  { test: (v) => v.length >= 8, label: 'At least 8 characters' },
  { test: (v) => /[A-Z]/.test(v), label: 'One uppercase letter' },
  { test: (v) => /[a-z]/.test(v), label: 'One lowercase letter' },
  { test: (v) => /[0-9]/.test(v), label: 'One number' },
];

const Register = () => {
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();
  const { actionStatus, actionError, actionMessage } = useSelector((state) => state.auth);

  const preselectedRole = searchParams.get('role');
  const [form, setForm] = useState({
    role: ROLES.some((r) => r.value === preselectedRole) ? preselectedRole : '',
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    organizationName: '',
    donorType: '',
    registrationNumber: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [agreed, setAgreed] = useState(false);

  useEffect(() => () => dispatch(clearAuthFeedback()), [dispatch]);

  const isLoading = actionStatus.register === 'loading';
  const isDone = actionStatus.register === 'succeeded';

  const update = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const passwordChecks = useMemo(
    () => PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(form.password) })),
    [form.password]
  );

  const validate = () => {
    const errors = {};
    if (!form.role) errors.role = 'Please select how you want to participate';
    if (!form.name.trim() || form.name.trim().length < 2) errors.name = 'Enter your full name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = 'Enter a valid email address';
    if (form.phone && !/^\+?[0-9]{7,15}$/.test(form.phone)) errors.phone = 'Enter a valid phone number';
    if (!passwordChecks.every((c) => c.passed)) errors.password = 'Password does not meet all requirements';
    if (form.password !== form.confirmPassword) errors.confirmPassword = 'Passwords do not match';
    if ((form.role === 'donor' || form.role === 'ngo') && !form.organizationName.trim()) {
      errors.organizationName = 'Organization name is required';
    }
    if (form.role === 'donor' && !form.donorType) errors.donorType = 'Select a donor type';
    if (form.role === 'ngo' && !form.registrationNumber.trim()) {
      errors.registrationNumber = 'NGO registration number is required';
    }
    if (!agreed) errors.agreed = 'You must accept the terms to continue';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      password: form.password,
      role: form.role,
      phone: form.phone.trim() || undefined,
    };
    if (form.role === 'donor') {
      payload.organizationName = form.organizationName.trim();
      payload.donorType = form.donorType;
    }
    if (form.role === 'ngo') {
      payload.organizationName = form.organizationName.trim();
      payload.registrationNumber = form.registrationNumber.trim();
    }

    dispatch(register(payload));
  };

  if (isDone) {
    return (
      <PageTransition>
        <AuthLayout title="Check your inbox" subtitle="One last step before you can sign in.">
          <Alert variant="success">{actionMessage}</Alert>
          <p className="mt-6 text-sm text-secondary-500 dark:text-slate-400">
            We've sent a verification link to <span className="font-semibold text-secondary-800 dark:text-white">{form.email}</span>.
            {form.role === 'ngo' && ' Your NGO account will also need admin approval before you can log in — we will notify you once approved.'}
          </p>
          <Link to="/login" className="btn-primary mt-8 w-full">Go to login</Link>
        </AuthLayout>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <AuthLayout
        title="Create your SmartFood AI account"
        subtitle="Join the network reducing food waste and feeding lives."
        footer={
          <>
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-primary hover:underline">Sign in</Link>
          </>
        }
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {actionError && <Alert variant="error">{actionError}</Alert>}

          <FormField label="I want to join as" error={fieldErrors.role} required>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {ROLES.map((role) => (
                <button
                  type="button"
                  key={role.value}
                  onClick={() => {
                    setForm((prev) => ({ ...prev, role: role.value }));
                    setFieldErrors((prev) => ({ ...prev, role: undefined }));
                  }}
                  className={`flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-all duration-200 ${
                    form.role === role.value
                      ? 'border-primary bg-primary/10 shadow-glow'
                      : 'border-secondary-200 dark:border-white/10 bg-white/60 dark:bg-white/5 hover:border-primary/50'
                  }`}
                >
                  <span className={`grid h-9 w-9 place-items-center rounded-lg ${form.role === role.value ? 'bg-primary text-white' : 'bg-secondary-100 dark:bg-white/10 text-secondary-500 dark:text-slate-300'}`}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d={role.icon} />
                    </svg>
                  </span>
                  <span className="text-sm font-bold text-secondary-900 dark:text-white">{role.title}</span>
                  <span className="text-xs text-secondary-500 dark:text-slate-400">{role.desc}</span>
                </button>
              ))}
            </div>
          </FormField>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <FormField label="Full name" id="name" error={fieldErrors.name} required>
              <input id="name" type="text" autoComplete="name" className="input-field" placeholder="Jane Doe" value={form.name} onChange={update('name')} />
            </FormField>
            <FormField label="Phone number" id="phone" error={fieldErrors.phone} hint="Optional">
              <input id="phone" type="tel" autoComplete="tel" className="input-field" placeholder="+91 98765 43210" value={form.phone} onChange={update('phone')} />
            </FormField>
          </div>

          <FormField label="Email address" id="email" error={fieldErrors.email} required>
            <input id="email" type="email" autoComplete="email" className="input-field" placeholder="you@example.com" value={form.email} onChange={update('email')} />
          </FormField>

          <AnimatePresence>
            {(form.role === 'donor' || form.role === 'ngo') && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <FormField label="Organization name" id="organizationName" error={fieldErrors.organizationName} required>
                  <input id="organizationName" type="text" className="input-field" placeholder={form.role === 'donor' ? 'Green Leaf Restaurant' : 'Asha Foundation'} value={form.organizationName} onChange={update('organizationName')} />
                </FormField>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {form.role === 'donor' && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <FormField label="Donor type" id="donorType" error={fieldErrors.donorType} required>
                  <select id="donorType" className="input-field" value={form.donorType} onChange={update('donorType')}>
                    <option value="">Select a type…</option>
                    {DONOR_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </FormField>
              </motion.div>
            )}
            {form.role === 'ngo' && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <FormField label="NGO registration number" id="registrationNumber" error={fieldErrors.registrationNumber} required hint="Your account will need admin approval after email verification">
                  <input id="registrationNumber" type="text" className="input-field" placeholder="NGO-2024-00123" value={form.registrationNumber} onChange={update('registrationNumber')} />
                </FormField>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <FormField label="Password" id="password" error={fieldErrors.password} required>
              <input id="password" type="password" autoComplete="new-password" className="input-field" placeholder="••••••••" value={form.password} onChange={update('password')} />
            </FormField>
            <FormField label="Confirm password" id="confirmPassword" error={fieldErrors.confirmPassword} required>
              <input id="confirmPassword" type="password" autoComplete="new-password" className="input-field" placeholder="••••••••" value={form.confirmPassword} onChange={update('confirmPassword')} />
            </FormField>
          </div>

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

          <label className="flex items-start gap-2.5 text-sm text-secondary-500 dark:text-slate-400">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 rounded border-secondary-300 text-primary focus:ring-primary/30"
              checked={agreed}
              onChange={(e) => {
                setAgreed(e.target.checked);
                setFieldErrors((prev) => ({ ...prev, agreed: undefined }));
              }}
            />
            <span>
              I agree to the <a href="/#contact" className="font-semibold text-primary hover:underline">Terms of Service</a> and{' '}
              <a href="/#contact" className="font-semibold text-primary hover:underline">Privacy Policy</a>.
            </span>
          </label>
          {fieldErrors.agreed && <p className="-mt-3 text-xs font-medium text-danger">{fieldErrors.agreed}</p>}

          <button type="submit" disabled={isLoading} className="btn-primary w-full">
            {isLoading ? <Spinner /> : null}
            {isLoading ? 'Creating your account…' : 'Create account'}
          </button>
        </form>
      </AuthLayout>
    </PageTransition>
  );
};

export default Register;
