import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Sprout,
  User,
} from 'lucide-react';
import { useApp } from '../context/useApp';
import { KARNATAKA_DISTRICTS } from '../data/karnatakaMockData';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'farmer' ? 'farmer' : 'customer';
  const { register } = useApp();
  const navigate = useNavigate();

  const [role, setRole] = useState(initialRole);
  const [buyerSegment, setBuyerSegment] = useState('Consumer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [farmName, setFarmName] = useState('');
  const [district, setDistrict] = useState('Kolar');
  const [taluk, setTaluk] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const phoneRef = useRef(null);
  const pinRef = useRef(null);
  const passwordRef = useRef(null);

  const errors = {
    name: touched.name && name.trim().length < 2 ? 'Enter your full name (at least 2 characters).' : '',
    email:
      touched.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ? 'Enter an email address in the format you@example.com.'
        : '',
    phone:
      touched.phone && !/^[+\d\s-]{10,15}$/.test(phone.trim())
        ? 'Enter a valid 10-digit Indian mobile number.'
        : '',
    pinCode:
      touched.pinCode && !/^\d{6}$/.test(pinCode.trim())
        ? 'Enter a valid 6-digit Karnataka PIN code (e.g., 563101).'
        : '',
    password:
      touched.password && !/^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(password)
        ? 'Password must be at least 8 characters and include a letter and a number.'
        : '',
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setTouched({ name: true, email: true, phone: true, pinCode: true, password: true });

    const validName = name.trim().length >= 2;
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    const validPhone = /^[+\d\s-]{10,15}$/.test(phone.trim());
    const validPin = /^\d{6}$/.test(pinCode.trim());
    const validPass = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(password);

    if (!validName) return nameRef.current?.focus();
    if (!validEmail) return emailRef.current?.focus();
    if (!validPhone) return phoneRef.current?.focus();
    if (!validPin) return pinRef.current?.focus();
    if (!validPass) return passwordRef.current?.focus();

    try {
      setSubmitting(true);
      const session = await register({
        name,
        email,
        phone,
        password,
        role,
        buyerSegment,
        farmName,
        district,
        taluk,
        pinCode,
      });
      if (session?.requiresEmailConfirmation) {
        navigate('/login');
        return;
      }
      navigate(session.user.role === 'farmer' ? '/farmer' : '/customer');
    } catch (err) {
      setSubmitError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-[#E2DACB] bg-white p-6 sm:p-10 shadow-xs">
        <div className="border-b border-[#EFE9DC] pb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDF7F0] px-3 py-1 text-xs font-semibold text-[#1B4332]">
            Demo Registration · Supabase-Ready Schema
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B4332] mt-3">
            Create Your AgriConnect Account
          </h1>
          <p className="mt-1.5 text-sm text-[#526258]">
            Choose whether you are listing farm produce or purchasing directly from Karnataka growers.
          </p>
        </div>

        {submitError && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2.5 rounded-xl border border-[#F2C8C4] bg-[#FEF7F6] px-4 py-3 text-sm text-[#991B1B]"
          >
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
          {/* Role Selection */}
          <fieldset>
            <legend className="text-sm font-semibold text-[#1E2923]">
              I am joining as <span aria-hidden="true" className="text-[#C93B32]">*</span>
            </legend>
            <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label
                className={`relative flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 transition-all ${
                  role === 'farmer'
                    ? 'border-[#1B4332] bg-[#EDF7F0] ring-1 ring-[#1B4332]'
                    : 'border-[#D4CAB8] bg-[#FAF8F3] hover:bg-[#F2ECE0]'
                }`}
              >
                <input
                  type="radio"
                  name="accountRole"
                  value="farmer"
                  checked={role === 'farmer'}
                  onChange={() => setRole('farmer')}
                  className="sr-only"
                />
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1B4332] text-[#D8F3DC]">
                  <Sprout className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#1B4332]">Farmer / FPO</span>
                    {role === 'farmer' && (
                      <CheckCircle2 className="h-4 w-4 text-[#1B4332]" aria-hidden="true" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#526258]">
                    List harvests, compare APMC rates &amp; fulfill buyer purchase requests.
                  </p>
                </div>
              </label>

              <label
                className={`relative flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 transition-all ${
                  role === 'customer'
                    ? 'border-[#1B4332] bg-[#EDF7F0] ring-1 ring-[#1B4332]'
                    : 'border-[#D4CAB8] bg-[#FAF8F3] hover:bg-[#F2ECE0]'
                }`}
              >
                <input
                  type="radio"
                  name="accountRole"
                  value="customer"
                  checked={role === 'customer'}
                  onChange={() => setRole('customer')}
                  className="sr-only"
                />
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2D6A4F] text-white">
                  <User className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#1B4332]">Customer / Buyer</span>
                    {role === 'customer' && (
                      <CheckCircle2 className="h-4 w-4 text-[#1B4332]" aria-hidden="true" />
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#526258]">
                    Consumer, retailer, or wholesaler buying directly from verified farms.
                  </p>
                </div>
              </label>
            </div>
          </fieldset>

          {role === 'customer' && (
            <fieldset>
              <legend className="text-sm font-semibold text-[#1E2923]">Buyer Type</legend>
              <div className="mt-2 grid grid-cols-3 gap-2.5">
                {['Consumer', 'Retailer', 'Wholesaler'].map((seg) => (
                  <label
                    key={seg}
                    className={`flex cursor-pointer items-center justify-center rounded-xl border px-3 py-2.5 text-sm font-semibold ${
                      buyerSegment === seg
                        ? 'border-[#1B4332] bg-[#D8F3DC]/60 text-[#1B4332]'
                        : 'border-[#D4CAB8] bg-white text-[#526258]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="buyerSegment"
                      value={seg}
                      checked={buyerSegment === seg}
                      onChange={() => setBuyerSegment(seg)}
                      className="sr-only"
                    />
                    {seg}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="reg-name" className="block text-sm font-semibold text-[#1E2923]">
                Full Name <span aria-hidden="true" className="text-[#C93B32]">*</span>
              </label>
              <input
                ref={nameRef}
                id="reg-name"
                name="name"
                type="text"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'reg-name-error' : undefined}
                placeholder="e.g., Siddharth Gowda"
                className={`mt-1.5 w-full rounded-xl border px-4 py-3 text-sm ${
                  errors.name ? 'border-[#C93B32] bg-[#FEF7F6]' : 'border-[#D4CAB8] bg-white'
                }`}
              />
              {errors.name && (
                <p id="reg-name-error" className="mt-1.5 flex items-center gap-1 text-xs font-medium text-[#C93B32]">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-sm font-semibold text-[#1E2923]">
                Mobile Number <span aria-hidden="true" className="text-[#C93B32]">*</span>
              </label>
              <input
                ref={phoneRef}
                id="reg-phone"
                name="phone"
                type="tel"
                required
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? 'reg-phone-error' : undefined}
                placeholder="+91 98450 12345"
                className={`mt-1.5 w-full rounded-xl border px-4 py-3 text-sm ${
                  errors.phone ? 'border-[#C93B32] bg-[#FEF7F6]' : 'border-[#D4CAB8] bg-white'
                }`}
              />
              {errors.phone && (
                <p id="reg-phone-error" className="mt-1.5 flex items-center gap-1 text-xs font-medium text-[#C93B32]">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {errors.phone}
                </p>
              )}
            </div>
          </div>

          {role === 'farmer' && (
            <div>
              <label htmlFor="reg-farm" className="block text-sm font-semibold text-[#1E2923]">
                Farm or FPO Collective Name
              </label>
              <input
                id="reg-farm"
                name="farmName"
                type="text"
                value={farmName}
                onChange={(e) => setFarmName(e.target.value)}
                placeholder="e.g., Kaveri Organic Farms"
                className="mt-1.5 w-full rounded-xl border border-[#D4CAB8] bg-white px-4 py-3 text-sm"
              />
            </div>
          )}

          <div>
            <label htmlFor="reg-email" className="block text-sm font-semibold text-[#1E2923]">
              Email Address <span aria-hidden="true" className="text-[#C93B32]">*</span>
            </label>
            <span id="reg-email-hint" className="mt-0.5 block text-xs text-[#526258]">
              Format: you@example.com
            </span>
            <input
              ref={emailRef}
              id="reg-email"
              name="email"
              type="email"
              required
              autoComplete="username"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, email: true }))}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'reg-email-hint reg-email-error' : 'reg-email-hint'}
              placeholder="name@example.com"
              className={`mt-1.5 w-full rounded-xl border px-4 py-3 text-sm ${
                errors.email ? 'border-[#C93B32] bg-[#FEF7F6]' : 'border-[#D4CAB8] bg-white'
              }`}
            />
            {errors.email && (
              <p id="reg-email-error" className="mt-1.5 flex items-center gap-1 text-xs font-medium text-[#C93B32]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {errors.email}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="reg-district" className="block text-sm font-semibold text-[#1E2923]">
                Karnataka District
              </label>
              <select
                id="reg-district"
                name="district"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#D4CAB8] bg-white px-3.5 py-3 text-sm"
              >
                {KARNATAKA_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="reg-taluk" className="block text-sm font-semibold text-[#1E2923]">
                Village / Taluk
              </label>
              <input
                id="reg-taluk"
                name="taluk"
                type="text"
                value={taluk}
                onChange={(e) => setTaluk(e.target.value)}
                placeholder="e.g., Mulbagal"
                className="mt-1.5 w-full rounded-xl border border-[#D4CAB8] bg-white px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label htmlFor="reg-pin" className="block text-sm font-semibold text-[#1E2923]">
                PIN Code <span aria-hidden="true" className="text-[#C93B32]">*</span>
              </label>
              <input
                ref={pinRef}
                id="reg-pin"
                name="pinCode"
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={6}
                required
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                onBlur={() => setTouched((t) => ({ ...t, pinCode: true }))}
                aria-invalid={Boolean(errors.pinCode)}
                aria-describedby={errors.pinCode ? 'reg-pin-error' : undefined}
                placeholder="563101"
                className={`mt-1.5 w-full rounded-xl border px-4 py-3 text-sm tabular-nums ${
                  errors.pinCode ? 'border-[#C93B32] bg-[#FEF7F6]' : 'border-[#D4CAB8] bg-white'
                }`}
              />
              {errors.pinCode && (
                <p id="reg-pin-error" className="mt-1.5 flex items-center gap-1 text-xs font-medium text-[#C93B32]">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {errors.pinCode}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-sm font-semibold text-[#1E2923]">
              Create Password <span aria-hidden="true" className="text-[#C93B32]">*</span>
            </label>
            <span id="reg-password-rules" className="mt-0.5 block text-xs text-[#526258]">
              Must be at least 8 characters with at least one letter and one number.
            </span>
            <div className="relative mt-1.5">
              <input
                ref={passwordRef}
                id="reg-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                enterKeyHint="done"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? 'reg-password-rules reg-password-error' : 'reg-password-rules'
                }
                placeholder="Create a strong password"
                className={`w-full rounded-xl border py-3 pl-4 pr-12 text-sm ${
                  errors.password ? 'border-[#C93B32] bg-[#FEF7F6]' : 'border-[#D4CAB8] bg-white'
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
            {errors.password && (
              <p id="reg-password-error" className="mt-1.5 flex items-center gap-1 text-xs font-medium text-[#C93B32]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {errors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-5 py-3.5 text-sm font-bold text-white hover:bg-[#2D6A4F] disabled:opacity-60 transition-colors"
          >
            {submitting
              ? 'Creating Demo Account…'
              : role === 'farmer'
              ? 'Create Farmer Account'
              : 'Create Customer Account'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#526258]">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#1B4332] hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
