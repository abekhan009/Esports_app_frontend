import { Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './components/common/Toast';
import ProtectedRoute from './components/common/ProtectedRoute';

// Admin pages
import Login      from './pages/Login';
import Dashboard  from './pages/Dashboard';
import Sessions   from './pages/Sessions';
import AddSession from './pages/AddSession';
import Sponsors   from './pages/Sponsors';
import Reports    from './pages/Reports';
import Settings   from './pages/Settings';

// Viewer pages (read-only)
import ViewerDashboard from './pages/viewer/ViewerDashboard';
import ViewerSessions  from './pages/viewer/ViewerSessions';
import ViewerSponsors  from './pages/viewer/ViewerSponsors';
import ViewerReports   from './pages/viewer/ViewerReports';

export default function App() {
  return (
    <ToastProvider>
      <Routes>
        {/* ── Public ── */}
        <Route path="/login" element={<Login />} />

        {/* ── Admin routes — require role="admin" ── */}
        <Route path="/dashboard"       element={<ProtectedRoute role="admin"><Dashboard  /></ProtectedRoute>} />
        <Route path="/sessions"        element={<ProtectedRoute role="admin"><Sessions   /></ProtectedRoute>} />
        <Route path="/sessions/add"    element={<ProtectedRoute role="admin"><AddSession /></ProtectedRoute>} />
        <Route path="/sessions/edit/:id" element={<ProtectedRoute role="admin"><AddSession /></ProtectedRoute>} />
        <Route path="/sponsors"        element={<ProtectedRoute role="admin"><Sponsors   /></ProtectedRoute>} />
        <Route path="/reports"         element={<ProtectedRoute role="admin"><Reports    /></ProtectedRoute>} />
        <Route path="/settings"        element={<ProtectedRoute role="admin"><Settings   /></ProtectedRoute>} />

        {/* ── Viewer routes — any authenticated user ── */}
        <Route path="/viewer"          element={<ProtectedRoute><ViewerDashboard /></ProtectedRoute>} />
        <Route path="/viewer/sessions" element={<ProtectedRoute><ViewerSessions  /></ProtectedRoute>} />
        <Route path="/viewer/sponsors" element={<ProtectedRoute><ViewerSponsors  /></ProtectedRoute>} />
        <Route path="/viewer/reports"  element={<ProtectedRoute><ViewerReports   /></ProtectedRoute>} />

        {/* ── Root redirect — login page decides where to send each role ── */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </ToastProvider>
  );
}
