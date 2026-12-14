import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './components/AuthContext';
import { ConnectClaudePage } from './pages/ConnectClaudePage';
import { DashboardOverview } from './pages/DashboardOverview';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { PublicProcedurePage } from './pages/PublicProcedurePage';
import { SettingsPage } from './pages/SettingsPage';
import { SopEditorPage } from './pages/SopEditorPage';
import { SopRunPage } from './pages/SopRunPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { workspace, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-slate-500">
        Verifying workspace session...
      </div>
    );
  }
  if (!workspace) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/p/:shareToken" element={<PublicProcedurePage />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardOverview mode="overview" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/sops"
            element={
              <ProtectedRoute>
                <DashboardOverview mode="all" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/published"
            element={
              <ProtectedRoute>
                <DashboardOverview mode="published" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/sops/new"
            element={
              <ProtectedRoute>
                <SopEditorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/sops/:id"
            element={
              <ProtectedRoute>
                <SopEditorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/sops/:id/run"
            element={
              <ProtectedRoute>
                <SopRunPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/connect"
            element={
              <ProtectedRoute>
                <ConnectClaudePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/settings"
            element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
