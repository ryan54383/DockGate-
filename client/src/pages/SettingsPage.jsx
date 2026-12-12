import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Truck,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const ROLE_META = {
  supplier: {
    label: 'Supplier & Carrier',
    subtitle: 'Manage your carrier profile, fleet registration details, and password.',
    idLabel: 'GSTIN',
  },
  guard: {
    label: 'Gate Security Guard',
    subtitle: 'Review your verified gate badge, assigned warehouse, and password.',
    idLabel: 'Guard Badge ID',
  },
  supervisor: {
    label: 'Dock Supervisor',
    subtitle: 'Review your manager credentials, assigned warehouse, and password.',
    idLabel: 'Supervisor Manager ID',
  },
};

const INPUT_CLS =
  'w-full h-11 px-3.5 rounded-[12px] border border-[#16161d]/12 bg-white text-sm text-[#16161d] placeholder:text-[#8b8b97] focus:outline-none focus:ring-2 focus:ring-[#8a3f14]/25 focus:border-[#8a3f14]/40 transition';

const READONLY_CLS =
  'w-full h-11 px-3.5 rounded-[12px] border border-[#16161d]/[0.08] bg-[#f5f2ec]/70 text-sm text-[#4f4f5c] flex items-center';

export default function SettingsPage({ onBack }) {
  const { user, updateProfile, changePassword } = useAuth();
  const roleMeta = ROLE_META[user?.role] || ROLE_META.supplier;

  const [name, setName] = useState(user?.name || '');
  const [companyName, setCompanyName] = useState(user?.companyName || '');
  const [gstin, setGstin] = useState(user?.gstin || '');
  const [primaryPlate, setPrimaryPlate] = useState(user?.primaryPlate || '');
  const [fleetRcNumber, setFleetRcNumber] = useState(user?.fleetRcNumber || '');

  const [profileSaving, setProfileSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState('');
  const [profileError, setProfileError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwNotice, setPwNotice] = useState('');
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    setName(user?.name || '');
    setCompanyName(user?.companyName || '');
    setGstin(user?.gstin || '');
    setPrimaryPlate(user?.primaryPlate || '');
    setFleetRcNumber(user?.fleetRcNumber || '');
  }, [user]);

  async function handleSaveProfile(e) {
    e.preventDefault();
    setProfileError('');
    setProfileNotice('');
    setProfileSaving(true);
    try {
      const payload = { name: name.trim() };
      if (user?.role === 'supplier') {
        payload.companyName = companyName.trim();
        payload.gstin = gstin.trim().toUpperCase();
        payload.primaryPlate = primaryPlate.trim().toUpperCase();
        payload.fleetRcNumber = fleetRcNumber.trim().toUpperCase();
      }
      await updateProfile(payload);
      setProfileNotice('Profile changes saved to your account.');
      setTimeout(() => setProfileNotice(''), 3500);
    } catch (err) {
      setProfileError(err.message || 'Could not update profile');
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setPwError('');
    setPwNotice('');
    if (newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }
    setPwSaving(true);
    try {
      await changePassword({
        currentPassword: currentPassword.trim(),
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwNotice('Password updated. You can now sign in with your new password.');
      setTimeout(() => setPwNotice(''), 4000);
    } catch (err) {
      setPwError(err.message || 'Could not update password');
    } finally {
      setPwSaving(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#16161d] tracking-tight">
            Account &amp; Profile
          </h1>
          <p className="text-sm text-[#4f4f5c] mt-0.5">{roleMeta.subtitle}</p>
        </div>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="btn-press min-h-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#16161d]/10 bg-white/90 text-xs font-semibold text-[#16161d] hover:bg-white shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back
          </button>
        )}
      </div>

      {/* Card 1: Role-Oriented Profile Details */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-5 sm:p-6 space-y-5 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#16161d]/[0.07]">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-[14px] bg-[#16161d] text-[#f5f2ec] flex items-center justify-center shrink-0">
              {user?.role === 'supplier' ? (
                <Truck className="w-5 h-5" aria-hidden="true" />
              ) : user?.role === 'guard' ? (
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Building2 className="w-5 h-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <h2 className="font-display text-base font-semibold text-[#16161d]">
                Profile Details
              </h2>
              <p className="text-xs text-[#6e6e7a]">{user?.email}</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fdf4ec] border border-[#f0d2bd] text-[11px] font-semibold text-[#8a3f14]">
            <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
            {roleMeta.label}
          </span>
        </div>

        {profileNotice && (
          <div
            role="status"
            className="animate-banner-enter p-3 rounded-[14px] bg-[#DCFCE7] border border-[#16a34a]/20 text-xs font-semibold text-[#14532d] flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0" aria-hidden="true" />
            {profileNotice}
          </div>
        )}
        {profileError && (
          <div
            role="alert"
            className="animate-banner-enter p-3 rounded-[14px] bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#991B1B]"
          >
            {profileError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="settings-name"
              className="block text-xs font-semibold text-[#2a2a33] mb-1.5"
            >
              Full Name
            </label>
            <div className="relative">
              <UserIcon
                className="w-4 h-4 text-[#8b8b97] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="settings-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`${INPUT_CLS} pl-10`}
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#2a2a33] mb-1.5">
              Account Email
            </span>
            <div className={`${READONLY_CLS} font-mono text-xs truncate`}>
              {user?.email || '—'}
            </div>
          </div>

          {/* Supplier-specific editable fields */}
          {user?.role === 'supplier' && (
            <>
              <div>
                <label
                  htmlFor="settings-company"
                  className="block text-xs font-semibold text-[#2a2a33] mb-1.5"
                >
                  Company / Carrier Name
                </label>
                <input
                  id="settings-company"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Acme Logistics Ltd."
                  className={INPUT_CLS}
                />
              </div>

              <div>
                <label
                  htmlFor="settings-gstin"
                  className="block text-xs font-semibold text-[#2a2a33] mb-1.5"
                >
                  GSTIN (15-character)
                </label>
                <input
                  id="settings-gstin"
                  type="text"
                  maxLength={15}
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  placeholder="27AABCU9603R1ZM"
                  className={`${INPUT_CLS} font-mono uppercase`}
                />
              </div>

              <div>
                <label
                  htmlFor="settings-plate"
                  className="block text-xs font-semibold text-[#2a2a33] mb-1.5"
                >
                  Primary Truck Plate
                </label>
                <input
                  id="settings-plate"
                  type="text"
                  value={primaryPlate}
                  onChange={(e) => setPrimaryPlate(e.target.value.toUpperCase())}
                  placeholder="MH-12-TR-9088"
                  className={`${INPUT_CLS} font-mono uppercase`}
                />
              </div>

              <div>
                <label
                  htmlFor="settings-rc"
                  className="block text-xs font-semibold text-[#2a2a33] mb-1.5"
                >
                  Vehicle RC / Fleet Registration #
                </label>
                <input
                  id="settings-rc"
                  type="text"
                  value={fleetRcNumber}
                  onChange={(e) => setFleetRcNumber(e.target.value.toUpperCase())}
                  placeholder="RC-MH12-2026-441"
                  className={`${INPUT_CLS} font-mono uppercase`}
                />
              </div>
            </>
          )}

          {/* Guard & Supervisor verified credentials */}
          {(user?.role === 'guard' || user?.role === 'supervisor') && (
            <>
              <div>
                <span className="block text-xs font-semibold text-[#2a2a33] mb-1.5">
                  {roleMeta.idLabel}
                </span>
                <div className={`${READONLY_CLS} font-mono font-bold text-[#16161d]`}>
                  {user?.staffId || 'Verified Staff'}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#2a2a33] mb-1.5">
                  Assigned Warehouse
                </span>
                <div className={READONLY_CLS}>
                  {user?.companyName || 'Keystone Cargo Hub'}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={profileSaving}
            className="btn-press min-h-11 px-6 py-2.5 rounded-full bg-[#16161d] hover:bg-black text-white text-sm font-medium shadow-[0_12px_24px_-12px_rgba(22,22,29,0.5)] disabled:opacity-50"
          >
            {profileSaving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>

      {/* Card 2: Change / Set Password */}
      <form
        onSubmit={handleChangePassword}
        className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-5 sm:p-6 space-y-5 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#16161d]/[0.07]">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-[14px] bg-[#f5f2ec] text-[#16161d] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-base font-semibold text-[#16161d]">
                Password &amp; Security
              </h2>
              <p className="text-xs text-[#6e6e7a]">
                Change your password or set one if you signed up with Google.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4f4f5c] hover:text-[#16161d]"
          >
            {showPasswords ? (
              <EyeOff className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Eye className="w-4 h-4" aria-hidden="true" />
            )}
            {showPasswords ? 'Hide' : 'Show'}
          </button>
        </div>

        {pwNotice && (
          <div
            role="status"
            className="animate-banner-enter p-3 rounded-[14px] bg-[#DCFCE7] border border-[#16a34a]/20 text-xs font-semibold text-[#14532d] flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0" aria-hidden="true" />
            {pwNotice}
          </div>
        )}
        {pwError && (
          <div
            role="alert"
            className="animate-banner-enter p-3 rounded-[14px] bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#991B1B]"
          >
            {pwError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="settings-current-pw"
              className="block text-xs font-semibold text-[#2a2a33] mb-1.5"
            >
              Current Password <span className="font-normal text-[#8b8b97]">(optional for Google)</span>
            </label>
            <input
              id="settings-current-pw"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Leave blank if Google login"
              className={INPUT_CLS}
            />
          </div>

          <div>
            <label
              htmlFor="settings-new-pw"
              className="block text-xs font-semibold text-[#2a2a33] mb-1.5"
            >
              New Password
            </label>
            <input
              id="settings-new-pw"
              type={showPasswords ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 6 characters"
              className={INPUT_CLS}
            />
          </div>

          <div>
            <label
              htmlFor="settings-confirm-pw"
              className="block text-xs font-semibold text-[#2a2a33] mb-1.5"
            >
              Confirm New Password
            </label>
            <input
              id="settings-confirm-pw"
              type={showPasswords ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className={INPUT_CLS}
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={pwSaving || !newPassword || !confirmPassword}
            className="btn-press min-h-11 px-6 py-2.5 rounded-full bg-[#16161d] hover:bg-black text-white text-sm font-medium shadow-[0_12px_24px_-12px_rgba(22,22,29,0.5)] disabled:opacity-50"
          >
            {pwSaving ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
