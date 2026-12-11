import { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { ArrowLeft } from 'lucide-react';
import BrandMark from '../components/BrandMark.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const QUICK_SWITCH = [
  {
    label: 'Supervisor',
    email: 'SUP01@KEYSTONECARGO.IN',
    password: 'sup01@keystonecargo.in',
  },
  {
    label: 'Guard',
    email: 'GRD01@KEYSTONECARGO.IN',
    password: 'grd01@keystonecargo.in',
  },
  {
    label: 'Supplier',
    email: 'supplier1@acme-logistics.local',
    password: 'DockGate123!',
  },
];

const ROLES = [
  { id: 'supplier', label: 'Supplier' },
  { id: 'guard', label: 'Gate Guard' },
  { id: 'supervisor', label: 'Supervisor' },
];

const INPUT_CLS =
  'w-full h-10 rounded-[10px] border border-[#d6d2c8] bg-white px-3 text-sm text-[#16161d] placeholder:text-[#9a9891] focus:outline-none focus:border-[#16161d] focus:ring-2 focus:ring-[#16161d]/10 transition';

const LABEL_CLS = 'block text-xs font-medium text-[#3b3b44] mb-1.5';

export default function LoginPage({
  initialMode = 'login',
  onBack,
  verifyOnly = false,
}) {
  const { user, login, googleLogin, completeGoogle, register, logout } =
    useAuth();
  const hasGoogleClient = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);
  const [mode, setMode] = useState(initialMode);
  const [role, setRole] = useState('supplier');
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
          role,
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
          role,
          email,
          password,
          name,
          companyName,
          gstin,
          primaryPlate,
          fleetRcNumber,
          staffId,
          warehouseCode,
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

  const isRegistering = verifyOnly || mode === 'register';

  return (
    <div className="min-h-screen bg-[#f5f2ec] text-[#16161d] grid grid-cols-1 lg:grid-cols-2">
      {/* Left Half: Clean Editorial Form Column */}
      <div className="flex flex-col justify-between px-6 py-7 sm:px-12 lg:px-16">
        {/* Top Brand Bar */}
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2.5">
            <BrandMark size={26} />
            <span className="font-display text-[15px] font-bold tracking-tight text-[#16161d]">
              DockGate
            </span>
          </div>
          {onBack && !verifyOnly && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5c5c66] hover:text-[#16161d] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back
            </button>
          )}
        </div>

        {/* Centered Form */}
        <div className="w-full max-w-[390px] mx-auto my-10 space-y-6">
          <div>
            <h1 className="font-display text-2xl sm:text-[26px] font-semibold tracking-[-0.025em] text-[#16161d]">
              {verifyOnly
                ? 'Complete your registration'
                : mode === 'login'
                ? 'Sign in'
                : 'Create your account'}
            </h1>
            <p className="text-sm text-[#5c5c66] mt-1">
              {verifyOnly
                ? `Signed in as ${user?.email}`
                : mode === 'login'
                ? 'Enter your credentials or continue with Google.'
                : 'Select your role and verify your credentials.'}
            </p>
          </div>

          {/* Google Sign-In */}
          {!verifyOnly && hasGoogleClient && (
            <div className="space-y-4">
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
                  shape="rectangular"
                  theme="outline"
                  size="large"
                  width="390"
                  text={mode === 'register' ? 'signup_with' : 'continue_with'}
                />
              </div>
              <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-[#dedad0]" />
                <span className="text-[11px] text-[#7c7a72]">or</span>
                <span className="h-px flex-1 bg-[#dedad0]" />
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-xs font-medium text-[#991B1B]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Role Selector (Register OR Google New-Account Onboarding) */}
            {isRegistering && (
              <div>
                <span className={LABEL_CLS}>Role</span>
                <div className="grid grid-cols-3 gap-2">
                  {ROLES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setRole(r.id);
                        setError('');
                      }}
                      className={`h-9 rounded-[10px] text-xs font-medium border transition-colors ${
                        role === r.id
                          ? 'bg-[#16161d] border-[#16161d] text-white'
                          : 'bg-white border-[#d6d2c8] text-[#3b3b44] hover:border-[#16161d]/40'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Email + Password + Name (when not Google verifyOnly) */}
            {!verifyOnly && mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className={LABEL_CLS}>
                  Full name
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

            {!verifyOnly && (
              <div
                className={
                  mode === 'register'
                    ? 'grid grid-cols-1 sm:grid-cols-2 gap-3'
                    : 'space-y-3.5'
                }
              >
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
                    autoComplete={
                      mode === 'login' ? 'current-password' : 'new-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={INPUT_CLS}
                  />
                </div>
              </div>
            )}

            {/* Supplier Verification Proofs */}
            {isRegistering && role === 'supplier' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="auth-company" className={LABEL_CLS}>
                      Company name
                    </label>
                    <input
                      id="auth-company"
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Acme Logistics"
                      className={INPUT_CLS}
                    />
                  </div>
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
                      onChange={(e) => setGstin(e.target.value.toUpperCase())}
                      placeholder="27AABCU9603R1ZM"
                      className={`${INPUT_CLS} font-mono uppercase`}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="auth-plate" className={LABEL_CLS}>
                      Primary truck plate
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
                  <div>
                    <label htmlFor="auth-rc" className={LABEL_CLS}>
                      Vehicle RC #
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

            {/* Guard & Supervisor ID Proofs */}
            {isRegistering && role !== 'supplier' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="auth-staff-id" className={LABEL_CLS}>
                    {role === 'guard'
                      ? 'Guard ID (GRD01–GRD20)'
                      : 'Supervisor ID (SUP01–SUP02)'}
                  </label>
                  <input
                    id="auth-staff-id"
                    type="text"
                    required
                    value={staffId}
                    onChange={(e) => setStaffId(e.target.value.toUpperCase())}
                    placeholder={role === 'guard' ? 'GRD01' : 'SUP01'}
                    className={`${INPUT_CLS} font-mono uppercase`}
                  />
                </div>
                <div>
                  <label htmlFor="auth-wh-code" className={LABEL_CLS}>
                    Warehouse code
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

            <button
              type="submit"
              disabled={submitting}
              className="btn-press w-full h-10 mt-1 rounded-[10px] bg-[#16161d] hover:bg-black text-white text-sm font-medium transition-colors disabled:opacity-50"
            >
              {submitting
                ? 'Please wait...'
                : verifyOnly
                ? 'Complete registration'
                : mode === 'login'
                ? 'Sign in'
                : 'Create account'}
            </button>
          </form>

          {/* Clean Mode Switch Link */}
          <div className="text-center text-xs text-[#5c5c66]">
            {verifyOnly ? (
              <button
                type="button"
                onClick={logout}
                className="font-medium text-[#16161d] hover:underline"
              >
                Use a different account
              </button>
            ) : mode === 'login' ? (
              <>
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                  className="font-semibold text-[#16161d] hover:underline"
                >
                  Register
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className="font-semibold text-[#16161d] hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>

        {/* Quiet Demo Switch Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#7c7a72] border-t border-[#e5e1d8] pt-4">
          {!verifyOnly ? (
            <div className="flex flex-wrap items-center gap-2">
              <span>Try demo:</span>
              {QUICK_SWITCH.map((acct, i) => (
                <span key={acct.email} className="inline-flex items-center gap-2">
                  {i > 0 && <span aria-hidden="true">·</span>}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => quickLogin(acct)}
                    className="font-medium text-[#3b3b44] hover:text-[#16161d] hover:underline disabled:opacity-50"
                  >
                    {acct.label}
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <span>Keystone Cargo · WH-KEYSTONE-01</span>
          )}
          <span className="font-mono text-[11px]">© 2026 DockGate</span>
        </div>
      </div>

      {/* Right Half: Full-Bleed Architectural Warehouse Photo */}
      <div className="hidden lg:block relative overflow-hidden bg-[#16161d]">
        <img
          src="/img/dockgate/signin.jpg"
          alt="Modern warehouse operations control office overlooking sunlit loading bays"
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
            isRegistering ? 'opacity-0' : 'opacity-100'
          }`}
        />
        <img
          src="/img/dockgate/signup.jpg"
          alt="Freight truck entering an open sunlit modern distribution center gate"
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
            isRegistering ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
        <p className="absolute bottom-6 left-7 text-xs font-medium text-white/85 tracking-wide">
          Keystone Cargo Hub · Bhiwandi
        </p>
      </div>
    </div>
  );
}
