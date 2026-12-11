import {
  ArrowLeft,
  CheckCircle2,
  Mail,
  ShieldCheck,
  User,
  Warehouse,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const ROLE_DETAILS = {
  supervisor: {
    title: 'Dock Supervisor',
    badge: 'Warehouse Operations',
    pill: 'bg-[#EFF6FF] text-[#1D4ED8]',
    ring: 'ring-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]',
    permissions: [
      'View live yard & inbound truck map for assigned warehouse',
      'Pause or reopen loading bays (upcoming trucks auto-move)',
      'Update warehouse shift hours & export schedule CSV',
      'View permanent read-only past gate activity log',
    ],
  },
  guard: {
    title: 'Gate Guard',
    badge: 'Main Gate Security',
    pill: 'bg-[#FFF7ED] text-[#9A3412]',
    ring: 'ring-[#FED7AA] bg-[#FFF7ED] text-[#9A3412]',
    permissions: [
      "View today's approved & at-dock trucks only",
      'Verify 4-digit Gate Passes and truck plates',
      'Check trucks in and out at the main gate',
      'No access to PO / Challan numbers or supplier lists',
    ],
  },
  supplier: {
    title: 'Supplier / Transporter',
    badge: 'Inbound Fleet',
    pill: 'bg-[#ECFDF5] text-[#065F46]',
    ring: 'ring-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]',
    permissions: [
      'Book 1-hour unloading slots with instant 4-digit Gate Pass',
      'Reuse saved trucks & open challans from dropdowns',
      'Share zero-login Driver Pass links with drivers',
      'Swap truck or cancel before gate check-in',
    ],
  },
};

export default function ProfilePage({ onBack }) {
  const { user, logout } = useAuth();
  if (!user) return null;

  const info = ROLE_DETAILS[user.role] || ROLE_DETAILS.supplier;
  const initials =
    user.name
      ?.split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'DG';

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="bg-white/82 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-6 flex flex-wrap items-center justify-between gap-4 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]">
        <div className="flex items-center gap-4">
          <div
            className={`w-14 h-14 rounded-full ring-2 ${info.ring} flex items-center justify-center text-lg font-bold shrink-0`}
          >
            {initials}
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-[#0B0B0C]">
              {user.name}
            </h2>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${info.pill}`}
              >
                {info.title}
              </span>
              <span className="text-xs text-[#46464E]">{info.badge}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="btn-press min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] border border-[#E3E5E8] bg-white hover:bg-[#ECEEF0] text-xs font-semibold text-[#0B0B0C]"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="btn-press min-h-10 px-5 py-2 rounded-full bg-[#16161d] hover:bg-black text-white text-xs font-medium shadow-xs"
          >
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="card-interactive bg-white/82 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-6 space-y-4 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.3)]">
          <h3 className="text-[11px] font-semibold text-[#76767F] uppercase tracking-wider">
            Account Details
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-3 text-[#46464E] min-w-0">
              <Mail
                className="w-4 h-4 text-[#0B0B0C] shrink-0"
                aria-hidden="true"
              />
              <span className="break-all sm:truncate">{user.email}</span>
            </div>
            <div className="flex items-center gap-3 text-[#46464E]">
              <User
                className="w-4 h-4 text-[#0B0B0C] shrink-0"
                aria-hidden="true"
              />
              <span>{user.companyName || 'DockGate Operations'}</span>
            </div>
            <div className="flex items-center gap-3 text-[#46464E]">
              <Warehouse
                className="w-4 h-4 text-[#0B0B0C] shrink-0"
                aria-hidden="true"
              />
              <span>
                {user.warehouseId
                  ? 'Assigned to Keystone Cargo Hub (WH-KEYSTONE-01)'
                  : 'All Active Warehouses'}
              </span>
            </div>
            {user.staffId && (
              <div className="pt-2 border-t border-[#16161d]/[0.06]">
                <p className="text-xs font-mono text-[#46464E]">
                  Verified Staff ID:{' '}
                  <span className="font-semibold text-[#0B0B0C]">
                    {user.staffId}
                  </span>
                </p>
              </div>
            )}
            {user.role === 'supplier' && user.fleetVerified && (
              <div className="pt-2 border-t border-[#16161d]/[0.06] space-y-1.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[11px] font-semibold text-[#065F46]">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Verified Fleet Carrier
                </span>
                {user.gstin && (
                  <p className="text-xs font-mono text-[#46464E]">
                    GSTIN: <span className="font-semibold text-[#0B0B0C]">{user.gstin}</span>
                  </p>
                )}
                {user.fleetRcNumber && (
                  <p className="text-xs font-mono text-[#46464E]">
                    Fleet RC: <span className="font-semibold text-[#0B0B0C]">{user.fleetRcNumber}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        <section className="card-interactive bg-white/82 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-6 space-y-4 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.3)]">
          <div className="flex items-center gap-2">
            <ShieldCheck
              className="w-4 h-4 text-[#006D30]"
              aria-hidden="true"
            />
            <h3 className="text-[11px] font-semibold text-[#76767F] uppercase tracking-wider">
              Role Access
            </h3>
          </div>
          <ul className="space-y-2.5">
            {info.permissions.map((perm) => (
              <li
                key={perm}
                className="flex items-start gap-2 text-xs text-[#46464E]"
              >
                <CheckCircle2
                  className="w-4 h-4 text-[#006D30] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{perm}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
