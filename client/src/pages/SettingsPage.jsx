import { useState } from 'react';
import { ArrowLeft, Bell, CheckCircle2, Globe, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

function ToggleSwitch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`btn-press relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
        checked ? 'bg-[#16161d]' : 'bg-[#d6d3cb]'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-150 ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

const PREFS_KEY = 'dockgate_prefs_v1';

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { autoSharePass: true, soundAlerts: true, autoRefresh: true };
    const p = JSON.parse(raw);
    return {
      autoSharePass: p.autoSharePass ?? true,
      soundAlerts: p.soundAlerts ?? true,
      autoRefresh: p.autoRefresh ?? true,
    };
  } catch {
    return { autoSharePass: true, soundAlerts: true, autoRefresh: true };
  }
}

export default function SettingsPage({ onBack }) {
  const { user } = useAuth();
  const initial = loadPrefs();
  const [autoSharePass, setAutoSharePass] = useState(initial.autoSharePass);
  const [soundAlerts, setSoundAlerts] = useState(initial.soundAlerts);
  const [autoRefresh, setAutoRefresh] = useState(initial.autoRefresh);
  const [savedToast, setSavedToast] = useState(false);

  function handleSave() {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({ autoSharePass, soundAlerts, autoRefresh })
      );
    } catch {
      // ignore storage errors
    }
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  }

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B0B0C]">
            Settings
          </h1>
          <p className="text-sm text-[#46464E] mt-0.5">
            Workspace preferences for {user?.name}.
          </p>
        </div>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="btn-press min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] border border-[#E3E5E8] bg-white text-xs font-semibold text-[#0B0B0C] hover:bg-[#ECEEF0]"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back
          </button>
        )}
      </div>

      {savedToast && (
        <div
          role="status"
          className="animate-banner-enter p-3 rounded-[8px] bg-[#DCFCE7] border border-[#006D30]/20 text-xs font-semibold text-[#003916] flex items-center gap-2"
        >
          <CheckCircle2
            className="w-4 h-4 text-[#006D30]"
            aria-hidden="true"
          />
          Preferences saved for this device.
        </div>
      )}

      <section className="bg-white/82 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] divide-y divide-[#16161d]/[0.07] shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]">
        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Bell
              className="w-4 h-4 text-[#0B0B0C] mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-[#0B0B0C]">
                Gate &amp; Arrival Alerts
              </p>
              <p className="text-xs text-[#46464E] mt-0.5">
                Highlight approaching trucks and bay updates in real time.
              </p>
            </div>
          </div>
          <ToggleSwitch
            checked={soundAlerts}
            onChange={setSoundAlerts}
            label="Toggle Gate and Arrival Alerts"
          />
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Globe
              className="w-4 h-4 text-[#0B0B0C] mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-[#0B0B0C]">
                Auto-refresh Yard Board
              </p>
              <p className="text-xs text-[#46464E] mt-0.5">
                Keep bay status and driver GPS coordinates synced automatically.
              </p>
            </div>
          </div>
          <ToggleSwitch
            checked={autoRefresh}
            onChange={setAutoRefresh}
            label="Toggle Auto-refresh Yard Board"
          />
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Shield
              className="w-4 h-4 text-[#0B0B0C] mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold text-[#0B0B0C]">
                Instant Driver Pass Links
              </p>
              <p className="text-xs text-[#46464E] mt-0.5">
                Generate zero-login Driver Pass links immediately upon booking.
              </p>
            </div>
          </div>
          <ToggleSwitch
            checked={autoSharePass}
            onChange={setAutoSharePass}
            label="Toggle Instant Driver Pass Links"
          />
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSave}
          className="btn-press w-full sm:w-auto min-h-11 px-6 py-2.5 rounded-full bg-[#16161d] hover:bg-black text-white text-sm font-medium shadow-xs"
        >
          Save Preferences
        </button>
      </div>
    </div>
  );
}
