import { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { ArrowLeft, Building2, Shield, Truck } from 'lucide-react';
import BrandMark from '../components/BrandMark.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const AUTH_SCENES = {
  login: {
    src: '/img/dockgate/signin.jpg',
    alt: 'Modern warehouse operations control office overlooking sunlit loading bays',
    headline: 'One shared schedule for suppliers, guards, and dock teams.',
    pillLeft: 'Keystone Cargo',
    pillMid: '8 Bays Live',
    pillRight: '4-Digit Gate Pass',
  },
  register: {
    src: '/img/dockgate/signup.jpg',
    alt: 'Clean freight truck entering an open sunlit modern distribution center gate',
    headline: 'Book your first 1-hour loading bay slot in under 30 seconds.',
    pillLeft: 'Instant Bay Assignment',
    pillMid: '5 Starter Drivers',
    pillRight: 'Driver Pass Included',
  },
};

const QUICK_SWITCH = [
  {
    label: 'Supervisor',
    email: 'SUP01@KEYSTONECARGO.IN',
    password: 'sup01@keystonecargo.in',
    dot: 'bg-[#8a3f14]',
  },
  {
    label: 'Gate Guard',
    email: 'GRD01@KEYSTONECARGO.IN',
    password: 'grd01@keystonecargo.in',
    dot: 'bg-[#e8862a]',
  },
  {
    label: 'Supplier',
    email: 'supplier1@acme-logistics.local',
    password: 'DockGate123!',
    dot: 'bg-[#16a34a]',
  },
];

const ONBOARD_ROLES = [
  { id: 'supplier', label: 'Supplier', desc: 'Book bays', icon: Truck },
  { id: 'guard', label: 'Gate Guard', desc: 'Check-in', icon: Shield },
  { id: 'supervisor', label: 'Supervisor', desc: 'Manage hub', icon: Building2 },
];

const INPUT_CLS =
  'w-full min-h-11 rounded-[14px] border border-[#16161d]/[0.09] bg-[#f5f2ec]/65 px-3.5 py-2.5 text-sm text-[#16161d] placeholder:text-[#8b8b97] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8a3f14]/25 focus:border-[#8a3f14]/50 transition';

const LABEL_CLS = 'block text-[11px] font-semibold text-[#4f4f5c] mb-1';

export default function LoginPage({
  initialMode = 'login',
  onBack,
  verifyOnly = false,
}) {
  const { user, login, googleLogin, completeGoogle, register, logout } =
    useAuth();
  const hasGoogleClient = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);
  const [mode, setMode] = useState(initialMode);
  const [onboardRole, setOnboardRole] = useState('supplier');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [gstin, setGstin] = useState('');
  const [primaryPlate, setPrimaryPlate] = useState('');
  const [fleetRcNumber, setFleetRcNumber] = useState('');
  const [staffId, setStaffId] = useState('');
  const [warehouseCode, setWarehouseCode] = useState('WH-KEYSTONE-01');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (verifyOnly) {
        await completeGoogle({
          role: onboardRole,
          companyName,
          gstin,
          primaryPlate,
          fleetRcNumber,
          staffId,
          warehouseCode,
        });
      } else if (mode === 'login') {
        await login(email, password);
      } else {
        await register({
          email,
          password,
          name,
          companyName,
          gstin,
          primaryPlate,
          fleetRcNumber,
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function quickLogin(acct) {
    setError('');
    setSubmitting(true);
    try {
      await login(acct.email, acct.password);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const activeScene = verifyOnly ? 'register' : mode;

  return (
    <div className="relative min-h-screen bg-[#f5f2ec] text-[#16161d] overflow-hidden flex items-center justify-center p-4 sm:p-8">
      {/* Warm Pastel Mesh Backdrop */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute -left-24 -top-24 w-[52vmax] h-[52vmax] rounded-full opacity-75"
          style={{
            background:
              'radial-gradient(closest-side, #f0d2bd, rgba(240,210,189,0))',
          }}
        />
        <div
          className="absolute -right-24 top-10 w-[50vmax] h-[50vmax] rounded-full opacity-75"
          style={{
            background:
              'radial-gradient(closest-side, #d6dde0, rgba(214,221,224,0))',
          }}
        />
        <div
          className="absolute left-1/4 -bottom-32 w-[48vmax] h-[48vmax] rounded-full opacity-75"
          style={{
            background:
              'radial-gradient(closest-side, #f7dcb8, rgba(247,220,184,0))',
          }}
        />
      </div>

      {/* Main Split Editorial Container */}
      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Framed Editorial Warehouse Photo Card (Crossfades by Mode) */}
        <div className="lg:col-span-6 relative rounded-[32px] overflow-hidden min-h-[240px] lg:min-h-[600px] shadow-[0_34px_70px_-34px_rgba(40,28,16,0.45)] ring-1 ring-white/80 flex flex-col justify-between p-6 sm:p-8">
          <img
            src={AUTH_SCENES.login.src}
            alt={AUTH_SCENES.login.alt}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ease-out ${
              activeScene === 'login' ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <img
            src={AUTH_SCENES.register.src}
            alt={AUTH_SCENES.register.alt}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ease-out ${
              activeScene === 'register' ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#16161d]/80 via-[#16161d]/25 to-[#16161d]/30" />

          {/* Top Bar inside Photo */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-white/80 backdrop-blur-md shadow-sm ring-1 ring-white/90">
              <BrandMark size={24} />
              <span className="font-display text-sm font-bold tracking-tight text-[#16161d]">
                DockGate
              </span>
            </div>

            {onBack && !verifyOnly && (
              <button
                type="button"
                onClick={onBack}
                className="btn-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/75 hover:bg-white/95 backdrop-blur-md text-xs font-semibold text-[#16161d] ring-1 ring-white/90 shadow-sm"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Home
              </button>
            )}
          </div>

          {/* Bottom Caption + Liquid Glass Telemetry Pill */}
          <div
            key={activeScene}
            className="relative z-10 space-y-4 mt-10 animate-page-enter"
          >
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.03em] leading-[1.1] text-white">
              {AUTH_SCENES[activeScene]?.headline}
            </h2>
            <div className="inline-flex flex-wrap items-center gap-3 px-4 py-2.5 rounded-full bg-white/20 backdrop-blur-xl text-white text-xs font-medium ring-1 ring-white/40 shadow-lg">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#4ade80]" />
                {AUTH_SCENES[activeScene]?.pillLeft}
              </span>
              <span className="opacity-40">|</span>
              <span className="font-mono">
                {AUTH_SCENES[activeScene]?.pillMid}
              </span>
              <span className="opacity-40">|</span>
              <span className="font-mono">
                {AUTH_SCENES[activeScene]?.pillRight}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Clean Warm Frosted Editorial Auth Card */}
        <div className="lg:col-span-6 rounded-[32px] bg-white/86 backdrop-blur-xl ring-1 ring-white/95 shadow-[0_34px_70px_-40px_rgba(40,28,16,0.42)] p-6 sm:p-9 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            {/* Heading */}
            <div>
              <p className="text-xs font-semibold text-[#8a3f14]">
                {verifyOnly
                  ? 'Finish Registration'
                  : mode === 'login'
                  ? 'Welcome back'
                  : 'Create account'}
              </p>
              <h1 className="font-display text-2xl sm:text-[28px] font-semibold tracking-[-0.03em] text-[#16161d] mt-0.5">
                {verifyOnly
                  ? 'Choose your role'
                  : mode === 'login'
                  ? 'Sign in to DockGate'
                  : 'Register as a Supplier'}
              </h1>
              <p className="text-xs sm:text-sm text-[#4f4f5c] mt-1">
                {verifyOnly
                  ? `Signed in with Google as ${user?.email}`
                  : mode === 'login'
                  ? 'Existing Google & email accounts sign in directly.'
                  : 'Verify your company & fleet to unlock instant bay booking.'}
              </p>
            </div>

            {/* Mode Segmented Toggle */}
            {!verifyOnly && (
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="relative grid grid-cols-2 p-1 rounded-full bg-[#16161d]/[0.06] ring-1 ring-white/80"
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-white shadow-[0_2px_8px_rgba(22,22,29,0.12)] transition-transform duration-300 ${
                    mode === 'register' ? 'translate-x-full' : 'translate-x-0'
                  }`}
                  style={{
                    transitionTimingFunction:
                      'cubic-bezier(0.34, 1.56, 0.64, 1)',
                  }}
                />
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className={`relative z-10 min-h-9 rounded-full text-xs font-semibold transition-colors ${
                    mode === 'login' ? 'text-[#16161d]' : 'text-[#4f4f5c]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                  className={`relative z-10 min-h-9 rounded-full text-xs font-semibold transition-colors ${
                    mode === 'register' ? 'text-[#16161d]' : 'text-[#4f4f5c]'
                  }`}
                >
                  Register
                </button>
              </div>
            )}

            {/* First-Class Google Sign-In for All Users */}
            {!verifyOnly && hasGoogleClient && (
              <div className="space-y-3">
                <div className="flex justify-center">
                  <GoogleLogin
                    onSuccess={async (cred) => {
                      setError('');
                      setSubmitting(true);
                      try {
                        await googleLogin(cred.credential);
                      } catch (err) {
                        setError(err.message);
                      } finally {
                        setSubmitting(false);
                      }
                    }}
                    onError={() =>
                      setError('Google Sign-In failed. Please try again.')
                    }
                    shape="pill"
                    theme="outline"
                    size="large"
                    width="320"
                    text={mode === 'register' ? 'signup_with' : 'continue_with'}
                  />
                </div>
                <div className="flex items-center gap-3">
                  <span className="h-px flex-1 bg-[#16161d]/[0.08]" />
                  <span className="text-[11px] font-medium text-[#8b8b97]">
                    or with email
                  </span>
                  <span className="h-px flex-1 bg-[#16161d]/[0.08]" />
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="animate-banner-enter rounded-[14px] bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]"
              >
                {error}
              </div>
            )}

            {/* Form */}
            <form
              key={verifyOnly ? `verify-${onboardRole}` : mode}
              onSubmit={handleSubmit}
              className="space-y-3 animate-page-enter"
            >
              {/* Google New-Account 1-Step Role Selector */}
              {verifyOnly && (
                <div className="grid grid-cols-3 gap-2">
                  {ONBOARD_ROLES.map((r) => {
                    const Icon = r.icon;
                    const active = onboardRole === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setOnboardRole(r.id)}
                        className={`btn-press p-3 rounded-[18px] border text-left transition-all ${
                          active
                            ? 'bg-[#16161d] border-[#16161d] text-white shadow-sm'
                            : 'bg-[#f5f2ec]/80 border-[#16161d]/[0.08] text-[#16161d] hover:bg-white'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 mb-1.5 ${
                            active ? 'text-[#f7dcb8]' : 'text-[#8a3f14]'
                          }`}
                        />
                        <div className="text-xs font-semibold leading-tight">
                          {r.label}
                        </div>
                        <div
                          className={`text-[10px] mt-0.5 ${
                            active ? 'text-white/70' : 'text-[#6e6e7a]'
                          }`}
                        >
                          {r.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Guard / Supervisor ID Proof Fields on Google Onboarding */}
              {verifyOnly && onboardRole !== 'supplier' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="auth-staff-id" className={LABEL_CLS}>
                      {onboardRole === 'guard'
                        ? 'Guard Badge ID (GRD01–GRD20)'
                        : 'Supervisor ID (SUP01–SUP02)'}
                    </label>
                    <input
                      id="auth-staff-id"
                      type="text"
                      required
                      value={staffId}
                      onChange={(e) => setStaffId(e.target.value.toUpperCase())}
                      placeholder={onboardRole === 'guard' ? 'GRD01' : 'SUP01'}
                      className={`${INPUT_CLS} font-mono uppercase`}
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-wh-code" className={LABEL_CLS}>
                      Warehouse Code
                    </label>
                    <input
                      id="auth-wh-code"
                      type="text"
                      required
                      value={warehouseCode}
                      onChange={(e) =>
                        setWarehouseCode(e.target.value.toUpperCase())
                      }
                      placeholder="WH-KEYSTONE-01"
                      className={`${INPUT_CLS} font-mono uppercase`}
                    />
                  </div>
                </div>
              )}

              {/* Supplier Details (Register Tab OR Google Supplier Onboarding) */}
              {((verifyOnly && onboardRole === 'supplier') ||
                mode === 'register') && (
                <>
                  <div
                    className={`grid grid-cols-1 ${
                      verifyOnly ? 'sm:grid-cols-2' : 'sm:grid-cols-2'
                    } gap-2.5`}
                  >
                    {!verifyOnly && (
                      <div>
                        <label htmlFor="auth-name" className={LABEL_CLS}>
                          Full Name
                        </label>
                        <input
                          id="auth-name"
                          type="text"
                          required
                          autoComplete="name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Rohan Kulkarni"
                          className={INPUT_CLS}
                        />
                      </div>
                    )}
                    <div>
                      <label htmlFor="auth-company" className={LABEL_CLS}>
                        Company Name
                      </label>
                      <input
                        id="auth-company"
                        type="text"
                        required
                        autoComplete="organization"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Acme Logistics"
                        className={INPUT_CLS}
                      />
                    </div>
                    {verifyOnly && (
                      <div>
                        <label htmlFor="auth-gstin" className={LABEL_CLS}>
                          GSTIN (15-char)
                        </label>
                        <input
                          id="auth-gstin"
                          type="text"
                          required
                          maxLength={15}
                          value={gstin}
                          onChange={(e) =>
                            setGstin(e.target.value.toUpperCase())
                          }
                          placeholder="27AABCU9603R1ZM"
                          className={`${INPUT_CLS} font-mono uppercase`}
                        />
                      </div>
                    )}
                  </div>

                  {!verifyOnly && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor="auth-email" className={LABEL_CLS}>
                          Email
                        </label>
                        <input
                          id="auth-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@company.com"
                          className={INPUT_CLS}
                        />
                      </div>
                      <div>
                        <label htmlFor="auth-password" className={LABEL_CLS}>
                          Password
                        </label>
                        <input
                          id="auth-password"
                          type="password"
                          required
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className={INPUT_CLS}
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {!verifyOnly && (
                      <div>
                        <label htmlFor="auth-gstin" className={LABEL_CLS}>
                          GSTIN (15-char)
                        </label>
                        <input
                          id="auth-gstin"
                          type="text"
                          required
                          maxLength={15}
                          value={gstin}
                          onChange={(e) =>
                            setGstin(e.target.value.toUpperCase())
                          }
                          placeholder="27AABCU9603R1ZM"
                          className={`${INPUT_CLS} font-mono uppercase`}
                        />
                      </div>
                    )}
                    <div>
                      <label htmlFor="auth-plate" className={LABEL_CLS}>
                        Primary Truck Plate
                      </label>
                      <input
                        id="auth-plate"
                        type="text"
                        required
                        value={primaryPlate}
                        onChange={(e) =>
                          setPrimaryPlate(e.target.value.toUpperCase())
                        }
                        placeholder="MH-12-TR-9088"
                        className={`${INPUT_CLS} font-mono uppercase`}
                      />
                    </div>
                    <div className={verifyOnly ? '' : 'sm:col-span-2'}>
                      <label htmlFor="auth-rc" className={LABEL_CLS}>
                        Vehicle RC / Fleet Proof #
                      </label>
                      <input
                        id="auth-rc"
                        type="text"
                        required
                        value={fleetRcNumber}
                        onChange={(e) =>
                          setFleetRcNumber(e.target.value.toUpperCase())
                        }
                        placeholder="RC-MH12-2026-441"
                        className={`${INPUT_CLS} font-mono uppercase`}
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Sign In Email + Password */}
              {!verifyOnly && mode === 'login' && (
                <>
                  <div>
                    <label htmlFor="auth-email" className={LABEL_CLS}>
                      Email
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="SUP01@KEYSTONECARGO.IN or name@company.com"
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-password" className={LABEL_CLS}>
                      Password
                    </label>
                    <input
                      id="auth-password"
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className={INPUT_CLS}
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-press w-full min-h-11 mt-1 rounded-full bg-[#16161d] hover:bg-black text-white text-sm font-medium shadow-[0_12px_24px_-12px_rgba(22,22,29,0.55)] disabled:opacity-50"
              >
                {submitting
                  ? 'Please wait...'
                  : verifyOnly
                  ? 'Complete Registration'
                  : mode === 'login'
                  ? 'Sign In'
                  : 'Create Supplier Account'}
              </button>

              {verifyOnly && (
                <button
                  type="button"
                  onClick={logout}
                  className="w-full text-center text-xs font-semibold text-[#6e6e7a] hover:text-[#16161d] pt-1"
                >
                  Use a different account
                </button>
              )}
            </form>
          </div>

          {/* Subtle Demo Quick Switch Footer */}
          {!verifyOnly && (
            <div className="pt-4 border-t border-[#16161d]/[0.07] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8b8b97]">
                  Quick Switch (Demo)
                </span>
                <span className="text-[10px] font-mono text-[#8b8b97]">
                  SUP01–02 · GRD01–20
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {QUICK_SWITCH.map((acct) => (
                  <button
                    key={acct.email}
                    type="button"
                    disabled={submitting}
                    onClick={() => quickLogin(acct)}
                    className="btn-press min-h-9 flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-full bg-[#f5f2ec] hover:bg-white border border-[#16161d]/[0.08] hover:border-[#16161d]/25 text-xs font-semibold text-[#16161d] disabled:opacity-50"
                  >
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${acct.dot}`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{acct.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
