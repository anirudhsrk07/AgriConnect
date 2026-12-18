import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Database,
  Eye,
  EyeOff,
  ShieldCheck,
  Sprout,
  User,
} from 'lucide-react';
import { useApp } from '../context/useApp';
import { DEMO_PREVIEW_ACCOUNTS } from '../services/authService';
import { getSupabaseStatus } from '../services/supabaseClient';

export default function LoginPage() {
  const { login, loginAsDemo, isLiveMode } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const supabaseStatus = getSupabaseStatus();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('customer');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const emailError =
    touched.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ? 'Enter a valid email address (for example, name@example.com).'
      : '';
  const passwordError =
    touched.password && password.length < 6
      ? 'Password must contain at least 6 characters.'
      : '';

  const redirectByRole = (userRole) => {
    if (userRole === 'farmer') navigate('/farmer');
    else if (userRole === 'admin') navigate('/admin');
    else navigate('/customer');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setTouched({ email: true, password: true });

    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    const validPass = password.length >= 6;

    if (!validEmail) {
      emailRef.current?.focus();
      return;
    }
    if (!validPass) {
      passwordRef.current?.focus();
      return;
    }

    try {
      setSubmitting(true);
      const session = await login({ email, password, role });
      const redirectTo = location.state?.from?.pathname;
      if (redirectTo) {
        navigate(redirectTo, { replace: true });
      } else {
        redirectByRole(session.user.role);
      }
    } catch (err) {
      setFormError(err.message || 'Sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoSwitch = async (account) => {
    setFormError('');
    const session = await loginAsDemo(account.id);
    redirectByRole(session.user.role);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Honest Auth Mode Disclosure */}
      <div
        role="note"
        className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#CBE2D2] bg-[#EDF7F0] px-5 py-4 text-sm text-[#1B4332]"
      >
        <div className="flex items-start gap-3">
          <Database className="h-5 w-5 shrink-0 text-[#2D6A4F] mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-bold">
              {isLiveMode
                ? supabaseStatus.configured
                  ? 'Live Supabase Authentication Active'
                  : 'Live Mode Enabled — Supabase Credentials Missing'
                : 'Demonstration Preview Session Mode (Not Production Auth)'}
            </p>
            <p className="mt-0.5 text-xs sm:text-sm text-[#37483D]">
              {isLiveMode
                ? 'Authenticate using your registered Supabase Auth account. Roles are verified strictly from public.profiles.'
                : 'This academic build prepares authService.js and supabaseClient.js for live Supabase Auth without hardcoding secrets. Use any valid input or the one-click role previews below.'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sign-In Form */}
        <section className={`${isLiveMode ? 'lg:col-span-8 lg:col-start-3' : 'lg:col-span-7'} rounded-3xl border border-[#E2DACB] bg-white p-6 sm:p-8 shadow-xs`}>
          <div className="mb-6">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332]">
              Sign In to AgriConnect
            </h1>
            <p className="mt-1.5 text-sm text-[#526258]">
              Access your farmer inventory, buyer purchase requests, or admin console.
            </p>
          </div>

          {formError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#F2C8C4] bg-[#FEF7F6] px-4 py-3 text-sm text-[#991B1B]"
            >
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {!isLiveMode && (
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold text-[#1E2923]">
                  Select Role Context
                </legend>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { id: 'customer', label: 'Customer', icon: User },
                    { id: 'farmer', label: 'Farmer', icon: Sprout },
                    { id: 'admin', label: 'Admin', icon: ShieldCheck },
                  ].map((opt) => (
                    <label
                      key={opt.id}
                      className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${
                        role === opt.id
                          ? 'border-[#1B4332] bg-[#D8F3DC]/60 text-[#1B4332]'
                          : 'border-[#D4CAB8] bg-[#FAF8F3] text-[#526258] hover:bg-[#F2ECE0]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="role"
                        value={opt.id}
                        checked={role === opt.id}
                        onChange={() => setRole(opt.id)}
                        className="sr-only"
                      />
                      <opt.icon className="h-4 w-4" aria-hidden="true" />
                      {opt.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold text-[#1E2923]">
                Email Address <span aria-hidden="true" className="text-[#C93B32]">*</span>
              </label>
              <span id="login-email-hint" className="mt-0.5 block text-xs text-[#526258]">
                Format: you@example.com
              </span>
              <input
                ref={emailRef}
                id="login-email"
                name="email"
                type="email"
                required
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="next"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? 'login-email-hint login-email-error' : 'login-email-hint'}
                placeholder="farmer@karnataka.in"
                className={`mt-1.5 w-full rounded-xl border px-4 py-3 text-sm text-[#1E2923] transition-colors ${
                  emailError ? 'border-[#C93B32] bg-[#FEF7F6]' : 'border-[#D4CAB8] bg-white'
                }`}
              />
              {emailError && (
                <p id="login-email-error" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#C93B32]">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {emailError}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="block text-sm font-semibold text-[#1E2923]">
                  Password <span aria-hidden="true" className="text-[#C93B32]">*</span>
                </label>
              </div>
              <span id="login-password-hint" className="mt-0.5 block text-xs text-[#526258]">
                Minimum 6 characters for demo preview validation.
              </span>
              <div className="relative mt-1.5">
                <input
                  ref={passwordRef}
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={
                    passwordError ? 'login-password-hint login-password-error' : 'login-password-hint'
                  }
                  placeholder="Enter your password"
                  className={`w-full rounded-xl border py-3 pl-4 pr-12 text-sm text-[#1E2923] transition-colors ${
                    passwordError ? 'border-[#C93B32] bg-[#FEF7F6]' : 'border-[#D4CAB8] bg-white'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-1.5 my-auto inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#526258] hover:bg-[#FAF8F3] hover:text-[#1B4332]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {passwordError && (
                <p id="login-password-error" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#C93B32]">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {passwordError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-5 py-3.5 text-sm font-bold text-white hover:bg-[#2D6A4F] disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Signing In…' : isLiveMode ? 'Sign In' : 'Sign In to Demo Session'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#526258]">
            New to AgriConnect?{' '}
            <Link to="/register" className="font-semibold text-[#1B4332] hover:underline">
              Create Farmer or Customer account
            </Link>
          </p>
        </section>

        {/* One-Click Demo Accounts Panel (Demo Mode Only) */}
        {!isLiveMode && (
          <aside className="lg:col-span-5 rounded-3xl border border-[#E2DACB] bg-white p-6 shadow-xs space-y-4">
            <div>
              <span className="inline-flex items-center rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-bold text-[#92400E]">
                For Project Demonstration
              </span>
              <h2 className="font-display text-xl font-bold text-[#1B4332] mt-2">
                Quick Demo Role Previews
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#526258]">
                Jump directly into any role portal with realistic Karnataka sample records—no hardcoded production passwords needed.
              </p>
            </div>

            <div className="space-y-3">
              {DEMO_PREVIEW_ACCOUNTS.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => handleDemoSwitch(acc)}
                  className="w-full text-left rounded-2xl border border-[#E2DACB] bg-[#FAF8F3] p-4 hover:border-[#2D6A4F] hover:bg-[#EDF7F0]/60 transition-all group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#2D6A4F]">
                      {acc.label}
                    </span>
                    <ArrowRight
                      className="h-4 w-4 text-[#526258] group-hover:translate-x-0.5 group-hover:text-[#1B4332] transition-transform"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-1 text-sm font-bold text-[#1E2923]">{acc.name}</p>
                  <p className="text-xs text-[#526258]">{acc.subtitle}</p>
                </button>
              ))}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
