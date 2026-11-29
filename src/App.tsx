import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { FlowFloatingPill } from './components/FlowFloatingPill';
import { useAppStore } from './store/useAppStore';

const OnboardingPage = lazy(() => import('./pages/OnboardingPage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const HomePage = lazy(() => import('./pages/HomePage'));
const CustomersPage = lazy(() => import('./pages/CustomersPage'));
const CustomerDetailPage = lazy(() => import('./pages/CustomerDetailPage'));
const RemindersPage = lazy(() => import('./pages/RemindersPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const PriceListPage = lazy(() => import('./pages/PriceListPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

function LoadingScreen() {
  return (
    <div className="min-h-screen max-w-md mx-auto flex items-center justify-center bg-surface">
      <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
    </div>
  );
}

export default function App() {
  const { initialized, init, settings, setOnline } = useAppStore();

  useEffect(() => {
    void init();
  }, [init]);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [setOnline]);

  if (!initialized) {
    return <LoadingScreen />;
  }

  return (
    <BrowserRouter>
      <FlowFloatingPill />
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route
            path="/"
            element={
              !settings.onboardingDone ? (
                <Navigate to="/onboarding" replace />
              ) : !settings.isAuthenticated ? (
                <Navigate to="/auth" replace />
              ) : (
                <HomePage />
              )
            }
          />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/customers/:id" element={<CustomerDetailPage />} />
          <Route path="/reminders" element={<RemindersPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/prices" element={<PriceListPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
