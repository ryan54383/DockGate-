import { useEffect, useState } from 'react';
import {
  LogOut,
  Menu,
  Search,
  Settings,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { isOfflinePreview } from '../lib/api.js';
import ProfilePage from '../pages/ProfilePage.jsx';
import SettingsPage from '../pages/SettingsPage.jsx';

const ROLE_PILL = {
  supplier: {
    label: 'Supplier',
    dot: 'bg-[#16a34a]',
  },
  guard: {
    label: 'Gate Security',
    dot: 'bg-[#e8862a]',
  },
  supervisor: {
    label: 'Warehouse Ops',
    dot: 'bg-[#8a3f14]',
  },
};

function BrandMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="26"
      height="26"
      aria-hidden="true"
      className="shrink-0"
    >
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

function getInitials(name = '') {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'DG'
  );
}

export default function AppShellLayout({
  navItems = [],
  activeNav,
  onSelectNav,
  pageTitle,
  pageSubtitle,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  headerActions = null,
  warehouseSelector = null,
  hideSearchBar = false,
  children,
}) {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountView, setAccountView] = useState(null);
  const offline = isOfflinePreview();

  const rolePill = ROLE_PILL[user?.role] || ROLE_PILL.supervisor;
  const initials = getInitials(user?.name);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKey(e) {
      if (e.key === 'Escape') setMobileOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const SidebarRail = (
    <div className="w-[256px] h-full rounded-[28px] bg-white/72 backdrop-blur-xl ring-1 ring-white/95 shadow-[0_24px_60px_-30px_rgba(40,28,16,0.28),inset_0_1px_0_rgba(255,255,255,0.95)] flex flex-col overflow-hidden">
      {/* Brand Header */}
      <div className="px-5 pt-5 pb-4 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            setAccountView(null);
            if (navItems[0]) onSelectNav(navItems[0].id);
            setMobileOpen(false);
          }}
          className="flex items-center gap-2.5 text-left"
        >
          <BrandMark />
          <div>
            <h1 className="font-display text-[15px] font-bold tracking-tight text-[#16161d] leading-none">
              DockGate
            </h1>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#4f4f5c] mt-1 leading-none">
              <span className={`w-1.5 h-1.5 rounded-full ${rolePill.dot}`} />
              {rolePill.label}
            </span>
          </div>
        </button>

        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden min-h-10 min-w-10 flex items-center justify-center rounded-full text-[#4f4f5c] hover:text-[#16161d] hover:bg-[#16161d]/[0.06]"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Warehouse Switcher Slot */}
      {warehouseSelector && (
        <div className="px-4 pb-3">
          <div className="w-full">{warehouseSelector}</div>
        </div>
      )}

      {/* Navigation Links */}
      <nav
        className="flex-1 px-3 py-2 space-y-1 overflow-y-auto"
        aria-label="Primary Navigation"
      >
        <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#8b8b97]">
          Workspace
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = !accountView && item.id === activeNav;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                setAccountView(null);
                onSelectNav(item.id);
                setMobileOpen(false);
              }}
              className={`btn-press w-full min-h-11 lg:min-h-10 flex items-center justify-between gap-2 px-3.5 py-2 rounded-full text-[13px] text-left transition-all ${
                active
                  ? 'bg-[#16161d] text-white font-semibold shadow-[0_8px_20px_-10px_rgba(22,22,29,0.55)]'
                  : 'text-[#4f4f5c] hover:text-[#16161d] hover:bg-white/70 font-medium'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  aria-hidden="true"
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-[#f7dcb8]' : 'text-[#6e6e7a]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold tabular-nums ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-[#fdf4ec] text-[#8a3f14] border border-[#f0d2bd]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-4 mt-4 border-t border-[#16161d]/[0.07] space-y-1">
          <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#8b8b97]">
            Account
          </p>
          <button
            type="button"
            aria-current={accountView === 'profile' ? 'page' : undefined}
            onClick={() => {
              setAccountView('profile');
              setMobileOpen(false);
            }}
            className={`btn-press w-full min-h-11 lg:min-h-10 flex items-center gap-2.5 px-3.5 py-2 rounded-full text-[13px] text-left transition-all ${
              accountView === 'profile'
                ? 'bg-[#16161d] text-white font-semibold shadow-sm'
                : 'text-[#4f4f5c] hover:text-[#16161d] hover:bg-white/70 font-medium'
            }`}
          >
            <UserIcon
              aria-hidden="true"
              className={`w-4 h-4 shrink-0 ${
                accountView === 'profile' ? 'text-[#f7dcb8]' : 'text-[#6e6e7a]'
              }`}
            />
            <span>Profile</span>
          </button>
          <button
            type="button"
            aria-current={accountView === 'settings' ? 'page' : undefined}
            onClick={() => {
              setAccountView('settings');
              setMobileOpen(false);
            }}
            className={`btn-press w-full min-h-11 lg:min-h-10 flex items-center gap-2.5 px-3.5 py-2 rounded-full text-[13px] text-left transition-all ${
              accountView === 'settings'
                ? 'bg-[#16161d] text-white font-semibold shadow-sm'
                : 'text-[#4f4f5c] hover:text-[#16161d] hover:bg-white/70 font-medium'
            }`}
          >
            <Settings
              aria-hidden="true"
              className={`w-4 h-4 shrink-0 ${
                accountView === 'settings' ? 'text-[#f7dcb8]' : 'text-[#6e6e7a]'
              }`}
            />
            <span>Preferences</span>
          </button>
        </div>
      </nav>

      {/* Bottom User Profile & Demo Reset */}
      <div className="p-3.5 border-t border-[#16161d]/[0.07] space-y-2.5">
        {offline && (
          <div className="flex items-center justify-between px-3 py-1.5 rounded-full bg-[#fdf4ec] border border-[#f0d2bd] text-[11px] font-semibold text-[#8a3f14]">
            <span>Demo Mode</span>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem('dockgate_mock_state_v1');
                window.location.reload();
              }}
              className="underline hover:text-[#16161d]"
            >
              Reset
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setAccountView('profile');
            setMobileOpen(false);
          }}
          className="btn-press w-full flex items-center gap-2.5 text-left rounded-[18px] p-2 hover:bg-white/80 transition-colors"
        >
          <span className="w-8 h-8 rounded-full bg-[#16161d] text-[#f5f2ec] text-xs font-bold flex items-center justify-center shrink-0">
            {initials}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#16161d] truncate">
              {user?.name}
            </p>
            <p className="text-[11px] text-[#4f4f5c] truncate">
              {user?.companyName || rolePill.label}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={logout}
          className="btn-press w-full min-h-9 flex items-center justify-center gap-1.5 py-2 px-3 rounded-full bg-[#16161d]/[0.05] hover:bg-[#16161d]/[0.1] text-xs font-semibold text-[#2a2a33]"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          Sign out
        </button>
      </div>
    </div>
  );

  const viewKey = accountView || activeNav;

  return (
    <div className="relative min-h-screen bg-[#f5f2ec] text-[#16161d] flex">
      {/* Subtle Warm Pastel Mesh Backdrop */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
        aria-hidden="true"
      >
        <div
          className="absolute -left-24 -top-24 w-[48vmax] h-[48vmax] rounded-full opacity-60"
          style={{
            background:
              'radial-gradient(closest-side, #f0d2bd, rgba(240,210,189,0))',
          }}
        />
        <div
          className="absolute -right-24 top-12 w-[46vmax] h-[46vmax] rounded-full opacity-55"
          style={{
            background:
              'radial-gradient(closest-side, #d6dde0, rgba(214,221,224,0))',
          }}
        />
        <div
          className="absolute left-1/3 -bottom-32 w-[46vmax] h-[46vmax] rounded-full opacity-55"
          style={{
            background:
              'radial-gradient(closest-side, #f7dcb8, rgba(247,220,184,0))',
          }}
        />
      </div>

      {/* Desktop Floating Liquid Glass Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen p-3.5 z-20">
        {SidebarRail}
      </aside>

      {/* Mobile Frosted Slide-In Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex p-3"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#16161d]/40 backdrop-blur-[2px] animate-fade-in"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full animate-drawer-enter">
            {SidebarRail}
          </div>
        </div>
      )}

      {/* Main Right Column */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        {/* Mobile Floating Top Bar (< lg) */}
        <header className="lg:hidden sticky top-0 z-30 pt-3 px-4">
          <div className="rounded-full bg-white/75 backdrop-blur-xl ring-1 ring-white/95 shadow-[0_10px_28px_-12px_rgba(22,22,29,0.16)] px-3.5 h-13 py-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileOpen(true)}
                className="min-h-10 min-w-10 flex items-center justify-center rounded-full text-[#16161d] hover:bg-[#16161d]/[0.06]"
              >
                <Menu className="w-5 h-5" aria-hidden="true" />
              </button>
              <BrandMark />
              <span className="font-display text-sm font-bold text-[#16161d]">
                DockGate
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f5f2ec] text-[11px] font-semibold text-[#2a2a33]">
              <span className={`w-1.5 h-1.5 rounded-full ${rolePill.dot}`} />
              {rolePill.label}
            </span>
          </div>
        </header>

        {/* Spacious Content Canvas */}
        <main
          key={viewKey}
          className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-7 space-y-6 animate-page-enter"
        >
          {!accountView &&
            (pageTitle ||
              headerActions ||
              (onSearchChange && !hideSearchBar)) && (
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  {pageTitle && (
                    <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#16161d] tracking-[-0.03em]">
                      {pageTitle}
                    </h1>
                  )}
                  {pageSubtitle && (
                    <p className="text-sm text-[#4f4f5c] mt-1">
                      {pageSubtitle}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {onSearchChange && !hideSearchBar && (
                    <div className="relative flex-1 sm:flex-initial sm:w-64">
                      <Search
                        aria-hidden="true"
                        className="w-4 h-4 text-[#6e6e7a] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      />
                      <input
                        type="text"
                        value={searchValue}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder={searchPlaceholder}
                        className="w-full min-h-10 pl-10 pr-8 py-2 bg-white/85 backdrop-blur-md border border-[#16161d]/10 rounded-full text-xs text-[#16161d] placeholder:text-[#6e6e7a] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8a3f14]/25 transition"
                      />
                      {searchValue && (
                        <button
                          type="button"
                          aria-label="Clear search"
                          onClick={() => onSearchChange('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6e6e7a] hover:text-[#16161d]"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}
                  {headerActions}
                </div>
              </div>
            )}

          {accountView === 'profile' ? (
            <ProfilePage onBack={() => setAccountView(null)} />
          ) : accountView === 'settings' ? (
            <SettingsPage onBack={() => setAccountView(null)} />
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
