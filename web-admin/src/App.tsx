import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider, Card, CardContent } from './components/ui';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { BatchesPage } from './pages/BatchesPage';
import { LiveClassesPage } from './pages/LiveClassesPage';
import { RecordingsPage } from './pages/RecordingsPage';
import { NotesPage } from './pages/NotesPage';
import { MockTestsPage } from './pages/MockTestsPage';
import { TestEditorPage } from './pages/TestEditorPage';
import { TestResultsPage } from './pages/TestResultsPage';
import { UsersPage } from './pages/UsersPage';
import { DeletionRequestsPage } from './pages/DeletionRequestsPage';
import { ShieldAlert, Loader2 } from 'lucide-react';

const ProtectedRoute: React.FC<{
  children: React.ReactNode;
  allowedRoles?: string[];
}> = ({ children, allowedRoles = ['admin', 'teacher'] }) => {
  const { user, role, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
          <span className="text-xs font-medium text-slate-500">Verifying session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(role)) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#F8FAFC] p-6">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center">
            <div className="mx-auto h-11 w-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mb-4">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900 mb-1.5">Access Restricted</h2>
            <p className="text-sm text-slate-500 mb-6 leading-relaxed">
              Your account role (<span className="font-semibold text-slate-700">{role}</span>) does not have
              permission to open the Teacher & Admin console.
            </p>
            <a
              href="/login"
              className="inline-flex items-center justify-center h-9 px-4 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors"
            >
              Back to Sign In
            </a>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
};

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />

            <Route
              element={
                <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/batches" element={<BatchesPage />} />
              <Route path="/live-classes" element={<LiveClassesPage />} />
              <Route path="/recordings" element={<RecordingsPage />} />
              <Route path="/notes" element={<NotesPage />} />
              <Route path="/mock-tests" element={<MockTestsPage />} />
              <Route path="/mock-tests/:id/editor" element={<TestEditorPage />} />
              <Route path="/mock-tests/:id/results" element={<TestResultsPage />} />

              {/* Admin Only Routes */}
              <Route
                path="/users"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <UsersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/compliance"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <DeletionRequestsPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
