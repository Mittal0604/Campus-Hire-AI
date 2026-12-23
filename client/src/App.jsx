import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/routing/ProtectedRoute';
import { Navbar } from './components/ui/Navbar';
import { AuthProvider } from './context/AuthContext';
import { AdminDashboard } from './pages/AdminDashboard';
import { JobsPage } from './pages/JobsPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { MockInterviewPage } from './pages/MockInterviewPage';
import { RegisterPage } from './pages/RegisterPage';
import { ResumeScannerPage } from './pages/ResumeScannerPage';
import { StudentDashboard } from './pages/StudentDashboard';
import { UnauthorizedPage } from './pages/UnauthorizedPage';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
          <Navbar />

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 sm:px-6 lg:px-8">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />

              <Route
                path="/student"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <StudentDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/jobs"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <JobsPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/resume-scanner"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <ResumeScannerPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/mock-interview"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <MockInterviewPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/interview"
                element={<Navigate to="/mock-interview" replace />}
              />

              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
