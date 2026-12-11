import { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { ArrowLeft, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import BrandMark from '../components/BrandMark.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const ROLES = [
  { id: 'supplier', label: 'Supplier' },
  { id: 'guard', label: 'Gate Guard' },
  { id: 'supervisor', label: 'Supervisor' },
];

const INPUT_CLS =
  'w-full h-11 rounded-[10px] border border-[#dcd8ce] bg-white px-3.5 text-sm text-[#16161d] placeholder:text-[#9a9891] focus:outline-none focus:border-[#16161d] focus:ring-2 focus:ring-[#f0b93b]/30 transition';

const LABEL_CLS = 'block text-xs font-medium text-[#2a2a33] mb-1.5';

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
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setNotice('');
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
      {/* Unified Warm Cream Card */}
      <div
        className="w-full max-w-[1040px] rounded-[28px] overflow-hidden shadow-[0_28px_70px_-28px_rgba(22,22,29,0.24)] ring-1 ring-white/80 grid grid-cols-1 lg:grid-cols-12"
        style={{
          background:
            'linear-gradient(155deg, #f8f7f3 0%, #f8f6ef 60%, #fbf1cf 100%)',
        }}
      >
        {/* Left Column */}
        <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between min-h-[600px]">
          {/* Top-Left Back Link */}
          <div className="h-6">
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

          {/* Centered Form Column */}
          <div className="w-full max-w-[350px] mx-auto my-6 space-y-5">
            {/* Centered Logo + Title */}
            <div className="text-center space-y-3">
              <div className="inline-flex items-center justify-center gap-2">
                <BrandMark size={26} />
                <span className="font-display text-[17px] font-bold tracking-tight text-[#16161d]">
                  DockGate
                </span>
              </div>
              <div>
                <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.025em] text-[#16161d]">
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
                    : 'Register your role to access DockGate'}
                </p>
              </div>
            </div>

            {notice && (
              <div
                role="status"
                className="rounded-[10px] bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-2.5 text-xs font-medium text-[#065F46] text-center"
              >
                {notice}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-xs font-medium text-[#991B1B] text-center"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* Role Selector (Register or Google New-Account Onboarding) */}
              {isRegistering && (
                <div className="grid grid-cols-3 gap-2">
                  {ROLES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setRole(r.id);
                        setError('');
                      }}
                      className={`h-9 rounded-[10px] text-xs font-semibold border transition-colors ${
                        role === r.id
                          ? 'bg-[#16161d] border-[#16161d] text-white'
                          : 'bg-white border-[#dcd8ce] text-[#4f4f5c] hover:border-[#16161d]/40'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              )}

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
                <>
                  <div>
                    <label htmlFor="auth-email" className={LABEL_CLS}>
                      Email
                    </label>
                    <div className="relative">
                      <Mail
                        className="w-4 h-4 text-[#8b8b97] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.com"
                        className={`${INPUT_CLS} pl-10`}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="auth-password"
                        className="text-xs font-medium text-[#2a2a33]"
                      >
                        Password
                      </label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() =>
                            setNotice(
                              'Contact your Keystone Cargo supervisor or use Google Sign-In.'
                            )
                          }
                          className="text-[11px] font-medium text-[#5c5c66] hover:text-[#16161d] underline"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock
                        className="w-4 h-4 text-[#8b8b97] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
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
                        className={`${INPUT_CLS} pl-10 pr-10`}
                      />
                      <button
                        type="button"
                        aria-label={
                          showPassword ? 'Hide password' : 'Show password'
                        }
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7b786f] hover:text-[#16161d]"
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

              {/* Supplier Verification Fields */}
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

              {/* Warm Golden Submit Button */}
              <button
                type="submit"
                disabled={submitting}
                className="btn-press w-full h-11 mt-1 rounded-[10px] bg-[#f0b93b] hover:bg-[#e3aa29] text-[#16161d] text-sm font-semibold shadow-xs transition-colors disabled:opacity-50"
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

            {/* Divider + Google Sign-In */}
            {!verifyOnly && hasGoogleClient && (
              <div className="space-y-3.5">
                <div className="flex items-center gap-3">
                  <span className="h-px flex-1 bg-[#e5e1d8]" />
                  <span className="text-[11px] text-[#7b786f]">
                    Or continue with
                  </span>
                  <span className="h-px flex-1 bg-[#e5e1d8]" />
                </div>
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
                    width="350"
                    text={mode === 'register' ? 'signup_with' : 'continue_with'}
                  />
                </div>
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

          {/* Bottom Footer */}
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
                        setNotice('');
                      }}
                      className="font-semibold text-[#16161d] underline"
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
                        setNotice('');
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

        {/* Right Column: Clean Framed Photo */}
        <div className="hidden lg:block lg:col-span-6 p-3.5">
          <div className="relative w-full h-full min-h-[572px] rounded-[22px] overflow-hidden bg-[#16161d]">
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
