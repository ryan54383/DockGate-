import { LogOut, Warehouse as WarehouseIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { isOfflinePreview } from '../lib/api.js';

const ROLE_LABELS = {
  supplier: 'Supplier',
  guard: 'Gate Guard',
  supervisor: 'Supervisor',
};

export default function Navbar() {
  const { user, logout } = useAuth();
  if (!user) return null;

  const offline = isOfflinePreview();

  return (
    <header className="bg-white/95 backdrop-blur border-b border-slate-200 sticky top-0 z-20">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-slate-950 text-white flex items-center justify-center">
            <WarehouseIcon className="w-4 h-4" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-950 text-sm">DockGate</span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {ROLE_LABELS[user.role] || user.role}
              </span>
              {offline && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                  Preview Mode
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500">
              {user.name}
              {user.companyName ? ` · ${user.companyName}` : ''}
            </p>
          </div>
        </div>

        <button
          onClick={logout}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-950 bg-slate-100 hover:bg-slate-200 rounded-full transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign out
        </button>
      </div>
    </header>
  );
}
