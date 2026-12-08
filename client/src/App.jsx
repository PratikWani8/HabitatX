import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { ErrorBoundary } from './components/common/ErrorBoundary';

const lazyPage = (loader, exportName) =>
  lazy(() => loader().then((mod) => ({ default: mod[exportName] })));

const LandingPage = lazyPage(() => import('./pages/LandingPage'), 'LandingPage');
const LoginPage = lazyPage(() => import('./pages/LoginPage'), 'LoginPage');
const RegisterPage = lazyPage(() => import('./pages/RegisterPage'), 'RegisterPage');
const DashboardPage = lazyPage(() => import('./pages/DashboardPage'), 'DashboardPage');
const SettingsPage = lazyPage(() => import('./pages/SettingsPage'), 'SettingsPage');
const MissionsPage = lazyPage(() => import('./pages/MissionsPage'), 'MissionsPage');
const MissionConfigPage = lazyPage(() => import('./pages/MissionConfigPage'), 'MissionConfigPage');
const ProjectsPage = lazyPage(() => import('./pages/ProjectsPage'), 'ProjectsPage');
const HabitatEditorPage = lazyPage(() => import('./pages/HabitatEditorPage'), 'HabitatEditorPage');
const ValidationCenterPage = lazyPage(
  () => import('./pages/ValidationCenterPage'),
  'ValidationCenterPage'
);
const AssistantPage = lazyPage(() => import('./pages/AssistantPage'), 'AssistantPage');
const Viewer3DPage = lazyPage(() => import('./pages/Viewer3DPage'), 'Viewer3DPage');
const ComparisonPage = lazyPage(() => import('./pages/ComparisonPage'), 'ComparisonPage');
const ReportsPage = lazyPage(() => import('./pages/ReportsPage'), 'ReportsPage');

function RouteLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen items-center justify-center bg-[#050505] font-mono text-xs tracking-wider text-[#929292]"
    >
      LOADING WORKSPACE MODULE...
    </div>
  );
}

export function App() {
  const initialize = useAuthStore((s) => s.initialize);

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <BrowserRouter>
      <ErrorBoundary fallbackTitle="Workspace Navigation Error">
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/missions"
              element={
                <ProtectedRoute>
                  <MissionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/missions/new"
              element={
                <ProtectedRoute>
                  <MissionConfigPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/missions/:id/edit"
              element={
                <ProtectedRoute>
                  <MissionConfigPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/editor"
              element={
                <ProtectedRoute>
                  <HabitatEditorPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/editor/:layoutId"
              element={
                <ProtectedRoute>
                  <HabitatEditorPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/viewer-3d"
              element={
                <ProtectedRoute>
                  <Viewer3DPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/validation"
              element={
                <ProtectedRoute>
                  <ValidationCenterPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/validation/:layoutId"
              element={
                <ProtectedRoute>
                  <ValidationCenterPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/assistant"
              element={
                <ProtectedRoute>
                  <AssistantPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/comparisons"
              element={
                <ProtectedRoute>
                  <ComparisonPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/reports"
              element={
                <ProtectedRoute>
                  <ReportsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/projects"
              element={
                <ProtectedRoute>
                  <ProjectsPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </BrowserRouter>
  );
}

export default App;
