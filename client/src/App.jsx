import { useEffect, useState } from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SupplierDashboard from './pages/SupplierDashboard.jsx';
import GuardDashboard from './pages/GuardDashboard.jsx';
import SupervisorDashboard from './pages/SupervisorDashboard.jsx';
import DriverPassPage from './pages/DriverPassPage.jsx';
import ClickSpark from './components/reactbits/ClickSpark/ClickSpark.jsx';

function AppShell() {
  const { user, loading } = useAuth();
  const [authView, setAuthView] = useState(null); // null -> LandingPage, 'login' | 'register' -> LoginPage

  // Pre-warm Render backend in the background so login is instant
  useEffect(() => {
    fetch('/api/health').catch(() => {});
  }, []);

  // Reset authView once logged in so signing out always returns to LandingPage
  useEffect(() => {
    if (user) {
      setAuthView(null);
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f5f2ec] flex flex-col items-center justify-center gap-3 text-sm text-[#4f4f5c]">
        <div className="w-10 h-10 rounded-[12px] bg-[#16161d] text-[#f5f2ec] flex items-center justify-center animate-pulse-subtle shadow-sm">
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            warehouse
          </span>
        </div>
        <span>Loading DockGate...</span>
      </div>
    );
  }

  if (!user) {
    if (!authView) {
      return (
        <div key="landing" className="animate-page-enter">
          <LandingPage onNavigateLogin={(mode) => setAuthView(mode)} />
        </div>
      );
    }
    return (
      <div key={`auth-${authView}`} className="animate-page-enter">
        <LoginPage initialMode={authView} onBack={() => setAuthView(null)} />
      </div>
    );
  }

  if (user.role === 'supplier' && user.fleetVerified === false) {
    return (
      <div key="verify-supplier" className="animate-page-enter">
        <LoginPage verifyOnly />
      </div>
    );
  }

  return (
    <div key={`role-${user.role}`} className="animate-page-enter">
      {user.role === 'supplier' && <SupplierDashboard />}
      {user.role === 'guard' && <GuardDashboard />}
      {user.role === 'supervisor' && <SupervisorDashboard />}
    </div>
  );
}

export default function App() {
  const passMatch = window.location.pathname.match(/^\/pass\/([^/]+)/);
  if (passMatch) {
    return (
      <div className="animate-page-enter">
        <DriverPassPage token={decodeURIComponent(passMatch[1])} />
      </div>
    );
  }

  return (
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID || ''}>
      <AuthProvider>
        <ClickSpark
          sparkColor="#8a3f14"
          sparkSize={8}
          sparkRadius={18}
          sparkCount={7}
          duration={360}
          shape="line"
        >
          <AppShell />
        </ClickSpark>
      </AuthProvider>
    </GoogleOAuthProvider>
  );
}
