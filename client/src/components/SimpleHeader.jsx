import { LogOut, Warehouse } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { isOfflinePreview } from '../lib/api.js';

const ROLE_LABELS = {
  supplier: 'Supplier',
  guard: 'Gate Guard',
  supervisor: 'Supervisor',
};

export default function SimpleHeader() {
  const { user, logout } = useAuth();
  if (!user) return null;
  const offline = isOfflinePreview();

  return (
    <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-20">
      <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#081B3E] text-[#7DD3FC] flex items-center justify-center">
            <Warehouse className="w-4 h-4" />
          </div>
          <span className="font-extrabold text-[#081B3E] text-sm tracking-tight">
            DockGate
          </span>
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569]">
            {ROLE_LABELS[user.role] || user.role}
          </span>
          {offline && (
            <span className="hidden sm:inline-flex text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309]">
              Preview
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline text-xs font-medium text-[#475569]">
            {user.name}
          </span>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F7F9FC] text-xs font-semibold text-[#081B3E]"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
