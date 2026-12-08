import { lazy, Suspense } from 'react';
import { Spinner } from '@fluentui/react-components';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './theme';
import { AppShell } from '../components/AppShell';
import { AuthProvider, useAuth } from '../hooks/useAuth';
import { LoginPage } from '../pages/LoginPage';
import { CreateAccountPage } from '../pages/CreateAccountPage';

const OverviewPage = lazy(() => import('../pages/OverviewPage').then((module) => ({ default: module.OverviewPage })));
const AddDevicePage = lazy(() => import('../pages/AddDevicePage').then((module) => ({ default: module.AddDevicePage })));
const DeviceRecoveryPage = lazy(() => import('../pages/DeviceRecoveryPage').then((module) => ({ default: module.DeviceRecoveryPage })));
const HistoryPage = lazy(() => import('../pages/HistoryPage').then((module) => ({ default: module.HistoryPage })));
const AccountPage = lazy(() => import('../pages/AccountPage').then((module) => ({ default: module.AccountPage })));

function ProtectedRoutes() {
  const { user, status } = useAuth();
  if (status === 'loading') {
    return <main className="auth-page"><Spinner label="Restoring owner session" /></main>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return (
    <Suspense fallback={<main className="page-loading"><Spinner label="Loading recovery workspace" /></main>}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<OverviewPage />} />
          <Route path="devices/new" element={<AddDevicePage />} />
          <Route path="devices/:deviceId/recovery" element={<DeviceRecoveryPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="account" element={<AccountPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/create-account" element={<CreateAccountPage />} />
            <Route path="/*" element={<ProtectedRoutes />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
