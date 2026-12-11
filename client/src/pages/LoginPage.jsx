import { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const AUTH_SCENES = {
  login: {
    src: '/img/dockgate/signin.jpg',
    alt: 'Modern warehouse operations control office overlooking sunlit loading bays',
    headline: 'One shared schedule for suppliers, guards, and dock teams.',
    pillLeft: 'Northgate Hub',
    pillMid: '8 Bays Live',
    pillRight: '4-Digit Gate Pass',
  },
  register: {
    src: '/img/dockgate/signup.jpg',
    alt: 'Clean freight truck entering an open sunlit modern distribution center gate',
    headline: 'Book your first 1-hour loading bay slot in under 30 seconds.',
    pillLeft: 'Instant Bay Assignment',
    pillMid: 'Zero Paperwork',
    pillRight: 'Driver Pass Included',
  },
};

const QUICK_SWITCH = [
  {
    label: 'Supervisor (SUP01)',
    email: 'SUP01@KEYSTONECARGO.IN',
    password: 'sup01@keystonecargo.in',
    dot: 'bg-[#8a3f14]',
  },
  {
    label: 'Guard (GRD01)',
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

function BrandMark() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#16161d" />
      <path
        d="M7 16.5V7.5H12.2C14.8 7.5 16.8 9.5 16.8 12C16.8 14.5 14.8 16.5 12.2 16.5H7Z"
        fill="none"
        stroke="#f5f2ec"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="17.2" cy="7.5" r="1.9" fill="#e8862a" />
    </svg>
  );
}

export default function LoginPage({ initialMode = 'login', onBack, verifyOnly = false }) {
  const { user, login, googleLogin, completeGoogle, register, logout } = useAuth();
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
        <div className="lg:col-span-6 relative rounded-[32px] overflow-hidden min-h-[260px] lg:min-h-[600px] shadow-[0_34px_70px_-34px_rgba(40,28,16,0.45)] ring-1 ring-white/80 flex flex-col justify-between p-6 sm:p-8">
          <img
            src={AUTH_SCENES.login.src}
            alt={AUTH_SCENES.login.alt}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ease-out ${
              mode === 'login' ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <img
            src={AUTH_SCENES.register.src}
            alt={AUTH_SCENES.register.alt}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ease-out ${
              mode === 'register' ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#16161d]/80 via-[#16161d]/25 to-[#16161d]/30" />

          {/* Top Bar inside Photo */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-white/80 backdrop-blur-md shadow-sm ring-1 ring-white/90">
              <BrandMark />
              <span className="font-display text-sm font-bold tracking-tight text-[#16161d]">
                DockGate
              </span>
            </div>

            {onBack && (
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
          <div key={mode} className="relative z-10 space-y-4 mt-10 animate-page-enter">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.03em] leading-[1.1] text-white">
              {AUTH_SCENES[mode]?.headline}
            </h2>
            <div className="inline-flex flex-wrap items-center gap-3 px-4 py-2.5 rounded-full bg-white/20 backdrop-blur-xl text-white text-xs font-medium ring-1 ring-white/40 shadow-lg">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#4ade80]" />
                {AUTH_SCENES[mode]?.pillLeft}
              </span>
              <span className="opacity-40">|</span>
              <span className="font-mono">{AUTH_SCENES[mode]?.pillMid}</span>
              <span className="opacity-40">|</span>
              <span className="font-mono">{AUTH_SCENES[mode]?.pillRight}</span>
            </div>
          </div>
        </div>

        {/* Right: Warm Frosted Editorial Auth Card */}
        <div className="lg:col-span-6 rounded-[32px] bg-white/82 backdrop-blur-xl ring-1 ring-white/95 shadow-[0_34px_70px_-40px_rgba(40,28,16,0.42)] p-6 sm:p-10 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-[#8a3f14]">
                {verifyOnly
                  ? 'One-Time Fleet Verification'
                  : mode === 'login'
                  ? 'Welcome back'
                  : 'Verified Carrier Onboarding'}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-[#16161d] mt-1">
                {verifyOnly
                  ? 'Verify your company & fleet'
                  : mode === 'login'
                  ? 'Sign in to DockGate'
                  : 'Register as a Supplier'}
              </h1>
              <p className="text-sm text-[#4f4f5c] mt-1.5">
                {verifyOnly
                  ? `Signed in as ${user?.email}. Choose your role to finish setting up your account.`
                  : mode === 'login'
                  ? 'Sign in with your email, or continue with Google for any role.'
                  : 'Register your supplier company & fleet to start booking bays.'}
              </p>
            </div>

            {!verifyOnly && (
              /* Spring-Thumb Segmented Pill Toggle */
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="relative grid grid-cols-2 p-1.5 rounded-full bg-[#16161d]/[0.06] ring-1 ring-white/80"
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-1.5 bottom-1.5 left-1.5 w-[calc(50%-6px)] rounded-full bg-white shadow-[0_2px_8px_rgba(22,22,29,0.12)] transition-transform duration-300 ${
                    mode === 'register' ? 'translate-x-full' : 'translate-x-0'
                  }`}
                  style={{
                    transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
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
                  className={`relative z-10 min-h-10 rounded-full text-xs font-semibold transition-colors ${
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
                  className={`relative z-10 min-h-10 rounded-full text-xs font-semibold transition-colors ${
                    mode === 'register' ? 'text-[#16161d]' : 'text-[#4f4f5c]'
                  }`}
                >
                  New Supplier
                </button>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="animate-banner-enter rounded-[16px] bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-xs font-medium text-[#991B1B]"
              >
                {error}
              </div>
            )}

            <form
              key={verifyOnly ? 'verify' : mode}
              onSubmit={handleSubmit}
              className="space-y-3.5 animate-page-enter"
            >
              {verifyOnly && (
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'supplier', label: 'Supplier' },
                    { id: 'guard', label: 'Gate Guard' },
                    { id: 'supervisor', label: 'Supervisor' },
                  ].map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setOnboardRole(r.id)}
                      className={`btn-press min-h-10 rounded-full text-xs font-semibold border transition-all ${
                        onboardRole === r.id
                          ? 'bg-[#16161d] border-[#16161d] text-white'
                          : 'bg-[#f5f2ec] border-[#16161d]/10 text-[#2a2a33] hover:bg-white'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              )}

              {((verifyOnly && onboardRole === 'supplier') || mode === 'register') && (
                <>
                  <div className={`grid grid-cols-1 ${verifyOnly ? '' : 'sm:grid-cols-2'} gap-3`}>
                    {!verifyOnly && (
                      <div>
                        <label
                          htmlFor="auth-name"
                          className="block text-xs font-semibold text-[#2a2a33] mb-1.5"
                        >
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
                          className="w-full min-h-11 rounded-[14px] border border-[#16161d]/10 bg-white/90 px-4 py-2.5 text-sm text-[#16161d] placeholder:text-[#8b8b97] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8a3f14]/25 focus:border-[#8a3f14]/60 transition"
                        />
                      </div>
                    )}
                    <div>
                      <label
                        htmlFor="auth-company"
                        className="block text-xs font-semibold text-[#2a2a33] mb-1.5"
                      >
                        Registered Company Name
                      </label>
                      <input
                        id="auth-company"
                        type="text"
                        required
                        autoComplete="organization"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Acme Logistics Pvt Ltd"
                        className="w-full min-h-11 rounded-[14px] border border-[#16161d]/10 bg-white/90 px-4 py-2.5 text-sm text-[#16161d] placeholder:text-[#8b8b97] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8a3f14]/25 focus:border-[#8a3f14]/60 transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="auth-gstin"
                      className="block text-xs font-semibold text-[#2a2a33] mb-1.5"
                    >
                      Company GSTIN (15-character)
                    </label>
                    <input
                      id="auth-gstin"
                      type="text"
                      required
                      maxLength={15}
                      value={gstin}
                      onChange={(e) => setGstin(e.target.value.toUpperCase())}
                      placeholder="27AABCU9603R1ZM"
                      className="w-full min-h-11 rounded-[14px] border border-[#16161d]/10 bg-white/90 px-4 py-2.5 font-mono text-sm uppercase text-[#16161d] placeholder:text-[#8b8b97] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8a3f14]/25 focus:border-[#8a3f14]/60 transition"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="auth-plate"
                        className="block text-xs font-semibold text-[#2a2a33] mb-1.5"
                      >
                        Primary Fleet Truck Plate
                      </label>
                      <input
                        id="auth-plate"
                        type="text"
                        required
                        value={primaryPlate}
                        onChange={(e) => setPrimaryPlate(e.target.value.toUpperCase())}
                        placeholder="MH-12-TR-9088"
                        className="w-full min-h-11 rounded-[14px] border border-[#16161d]/10 bg-white/90 px-4 py-2.5 font-mono text-sm uppercase text-[#16161d] placeholder:text-[#8b8b97] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8a3f14]/25 focus:border-[#8a3f14]/60 transition"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="auth-rc"
                        className="block text-xs font-semibold text-[#2a2a33] mb-1.5"
                      >
                        Vehicle RC / Fleet Proof #
                      </label>
                      <input
                        id="auth-rc"
                        type="text"
                        required
                        value={fleetRcNumber}
                        onChange={(e) => setFleetRcNumber(e.target.value.toUpperCase())}
                        placeholder="RC-MH12-2026-441"
                        className="w-full min-h-11 rounded-[14px] border border-[#16161d]/10 bg-white/90 px-4 py-2.5 font-mono text-sm uppercase text-[#16161d] placeholder:text-[#8b8b97] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8a3f14]/25 focus:border-[#8a3f14]/60 transition"
                      />
                    </div>
                  </div>
                </>
              )}

              {!verifyOnly && (
                <>
                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-xs font-semibold text-[#2a2a33] mb-1.5"
                    >
                      {mode === 'login' ? 'Staff ID Email or Supplier Email' : 'Email (Company or Personal Gmail)'}
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={
                        mode === 'login'
                          ? 'SUP01@KEYSTONECARGO.IN or GRD01@KEYSTONECARGO.IN'
                          : 'name@company.com'
                      }
                      className="w-full min-h-11 rounded-[14px] border border-[#16161d]/10 bg-white/90 px-4 py-2.5 text-sm text-[#16161d] placeholder:text-[#8b8b97] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8a3f14]/25 focus:border-[#8a3f14]/60 transition"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-semibold text-[#2a2a33] mb-1.5"
                    >
                      Password
                    </label>
                    <input
                      id="auth-password"
                      type="password"
                      required
                      autoComplete={
                        mode === 'login' ? 'current-password' : 'new-password'
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full min-h-11 rounded-[14px] border border-[#16161d]/10 bg-white/90 px-4 py-2.5 text-sm text-[#16161d] placeholder:text-[#8b8b97] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8a3f14]/25 focus:border-[#8a3f14]/60 transition"
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-press w-full min-h-12 mt-2 rounded-full bg-[#16161d] hover:bg-black text-white text-sm font-medium shadow-[0_12px_24px_-12px_rgba(22,22,29,0.55)] disabled:opacity-50"
              >
                {submitting
                  ? 'Please wait...'
                  : verifyOnly
                  ? 'Verify Fleet & Enter Portal'
                  : mode === 'login'
                  ? 'Sign In'
                  : 'Verify & Create Supplier Account'}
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

            {!verifyOnly && mode === 'login' && (
              <p className="text-[11px] text-[#6e6e7a] bg-[#f5f2ec]/80 rounded-[14px] px-3.5 py-2.5 border border-[#16161d]/[0.06]">
                <span className="font-semibold text-[#16161d]">Keystone Cargo Staff:</span>{' '}
                <span className="font-mono">SUP01–SUP02@KEYSTONECARGO.IN</span> (Supervisors) ·{' '}
                <span className="font-mono">GRD01–GRD20@KEYSTONECARGO.IN</span> (Guards) — password is lowercase email.
              </p>
            )}
          </div>

          {!verifyOnly && (
            /* Suppliers-Only Google Sign-In + Warm Pill Quick Switch Demo */
            <div className="pt-5 border-t border-[#16161d]/[0.08] space-y-3">
              {hasGoogleClient && (
                <div className="space-y-2 pb-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e7a] text-center">
                    Continue with Google
                  </p>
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
                      text={mode === 'register' ? 'signup_with' : 'signin_with'}
                    />
                  </div>
                </div>
              )}
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                Quick Switch (Demo)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {QUICK_SWITCH.map((acct) => (
                  <button
                    key={acct.email}
                    type="button"
                    disabled={submitting}
                    onClick={() => quickLogin(acct)}
                    className="btn-press min-h-10 flex items-center justify-center gap-2 py-2 px-3 rounded-full bg-[#f5f2ec] hover:bg-white border border-[#16161d]/[0.08] hover:border-[#16161d]/25 text-xs font-semibold text-[#16161d] shadow-2xs disabled:opacity-50"
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${acct.dot}`}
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
