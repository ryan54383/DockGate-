import { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { Eye, EyeOff, X } from 'lucide-react';
import BrandMark from '../components/BrandMark.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const ROLES = [
  { id: 'supplier', label: 'Supplier' },
  { id: 'guard', label: 'Gate Guard' },
  { id: 'supervisor', label: 'Supervisor' },
];

const INPUT_CLS =
  'w-full h-11 rounded-full border border-white/80 bg-white/90 px-4 text-sm text-[#16161d] placeholder:text-[#a09d95] shadow-[0_1px_2px_rgba(22,22,29,0.04)] focus:bg-white focus:outline-none focus:border-[#d6c28f] focus:ring-2 focus:ring-[#f5c857]/35 transition';

const LABEL_CLS = 'block text-[11px] font-medium text-[#7b786f] mb-1.5 pl-3';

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
  const [showPassword, setShowPassword] = useState(false);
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

  const isRegistering = verifyOnly || mode === 'register';

  return (
    <div className="min-h-screen bg-[#dfe2e6] text-[#16161d] flex items-center justify-center p-4 sm:p-8">
      {/* Single Unified Warm Cream-to-Butter Card */}
      <div
        className="relative w-full max-w-[1040px] rounded-[32px] overflow-hidden shadow-[0_32px_80px_-28px_rgba(22,22,29,0.28)] ring-1 ring-white/80 grid grid-cols-1 lg:grid-cols-12"
        style={{
          background:
            'linear-gradient(155deg, #f4f4f2 0%, #f6f4ec 55%, #f8ecc2 100%)',
        }}
      >
        {/* Top-Right Close / Back Circle Button */}
        {onBack && !verifyOnly && (
          <button
            type="button"
            aria-label="Back to home"
            onClick={onBack}
            className="btn-press absolute top-5 right-5 z-20 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-[#16161d] flex items-center justify-center shadow-md ring-1 ring-black/[0.06]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}

        {/* Left Column: Form */}
        <div className="lg:col-span-6 p-6 sm:p-9 lg:p-10 flex flex-col justify-between min-h-[600px]">
          {/* Top-Left Brand Pill */}
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#d6d3c8] bg-white/50">
              <BrandMark size={20} />
              <span className="font-display text-xs font-semibold tracking-tight text-[#16161d]">
                DockGate
              </span>
            </div>
          </div>

          {/* Centered Form Content */}
          <div className="w-full max-w-[350px] mx-auto my-8 space-y-5">
            <div className="text-center">
              <h1 className="font-display text-2xl sm:text-[28px] font-semibold tracking-[-0.025em] text-[#16161d]">
                {verifyOnly
                  ? 'Finish registration'
                  : mode === 'login'
                  ? 'Welcome back'
                  : 'Create an account'}
              </h1>
              <p className="text-xs text-[#7b786f] mt-1">
                {verifyOnly
                  ? `Signed in as ${user?.email}`
                  : mode === 'login'
                  ? 'Sign in to access your DockGate workspace'
                  : 'Verify your role and credentials to get started'}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-[16px] bg-[#FEF2F2] border border-[#FECACA] px-4 py-2.5 text-xs font-medium text-[#991B1B] text-center"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              {/* Role Selector (Register OR Google New-Account Onboarding) */}
              {isRegistering && (
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full bg-white/65 border border-white">
                  {ROLES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setRole(r.id);
                        setError('');
                      }}
                      className={`h-8 rounded-full text-[11px] font-semibold transition-all ${
                        role === r.id
                          ? 'bg-[#16161d] text-white shadow-xs'
                          : 'text-[#5c5c66] hover:text-[#16161d]'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Full Name (Email Register only) */}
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

              {/* Email + Password */}
              {!verifyOnly && (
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
                      placeholder="name@company.com"
                      className={INPUT_CLS}
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-password" className={LABEL_CLS}>
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete={
                          mode === 'login' ? 'current-password' : 'new-password'
                        }
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className={`${INPUT_CLS} pr-11`}
                      />
                      <button
                        type="button"
                        aria-label={
                          showPassword ? 'Hide password' : 'Show password'
                        }
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#7b786f] hover:text-[#16161d]"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </>
              )}

              {/* Supplier Proofs */}
              {isRegistering && role === 'supplier' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                        className={`${INPUT_CLS} font-mono text-xs uppercase`}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="auth-plate" className={LABEL_CLS}>
                        Truck plate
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
                        className={`${INPUT_CLS} font-mono text-xs uppercase`}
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
                        className={`${INPUT_CLS} font-mono text-xs uppercase`}
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Guard & Supervisor ID Proofs */}
              {isRegistering && role !== 'supplier' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="auth-staff-id" className={LABEL_CLS}>
                      {role === 'guard'
                        ? 'Guard ID (GRD01–20)'
                        : 'Supervisor ID (SUP01–02)'}
                    </label>
                    <input
                      id="auth-staff-id"
                      type="text"
                      required
                      value={staffId}
                      onChange={(e) => setStaffId(e.target.value.toUpperCase())}
                      placeholder={role === 'guard' ? 'GRD01' : 'SUP01'}
                      className={`${INPUT_CLS} font-mono text-xs uppercase`}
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
                      className={`${INPUT_CLS} font-mono text-xs uppercase`}
                    />
                  </div>
                </div>
              )}

              {/* Warm Golden Pill Submit CTA */}
              <button
                type="submit"
                disabled={submitting}
                className="btn-press w-full h-11 mt-2 rounded-full bg-[#f5c857] hover:bg-[#eab83e] text-[#16161d] text-sm font-semibold shadow-[0_10px_24px_-12px_rgba(180,128,16,0.65)] transition-colors disabled:opacity-50"
              >
                {submitting
                  ? 'Please wait...'
                  : verifyOnly
                  ? 'Complete registration'
                  : mode === 'login'
                  ? 'Sign in'
                  : 'Submit'}
              </button>
            </form>

            {/* Google Sign-In below Submit */}
            {!verifyOnly && hasGoogleClient && (
              <div className="pt-1 flex justify-center">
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
                  width="350"
                  text={mode === 'register' ? 'signup_with' : 'continue_with'}
                />
              </div>
            )}

            {verifyOnly && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={logout}
                  className="text-xs font-medium text-[#5c5c66] hover:text-[#16161d] underline"
                >
                  Use a different account
                </button>
              </div>
            )}
          </div>

          {/* Bottom Footer Row */}
          <div className="flex items-center justify-between text-[11px] text-[#7b786f]">
            {!verifyOnly ? (
              <span>
                {mode === 'login' ? (
                  <>
                    No account yet?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setError('');
                      }}
                      className="font-semibold text-[#16161d] underline"
                    >
                      Register
                    </button>
                  </>
                ) : (
                  <>
                    Have an account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setError('');
                      }}
                      className="font-semibold text-[#16161d] underline"
                    >
                      Sign in
                    </button>
                  </>
                )}
              </span>
            ) : (
              <span>Keystone Cargo Hub</span>
            )}
            <span>© 2026 DockGate</span>
          </div>
        </div>

        {/* Right Column: Framed Warehouse Photo inside Unified Card */}
        <div className="hidden lg:block lg:col-span-6 p-3.5">
          <div className="relative w-full h-full min-h-[572px] rounded-[24px] overflow-hidden bg-[#16161d]">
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
          </div>
        </div>
      </div>
    </div>
  );
}
