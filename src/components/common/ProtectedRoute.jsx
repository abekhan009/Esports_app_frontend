import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';

/**
 * ProtectedRoute — requires the user to be authenticated.
 * Optionally enforces a specific role.
 *
 * Usage:
 *   <ProtectedRoute>            — any authenticated user
 *   <ProtectedRoute role="admin"> — admin only
 *   <ProtectedRoute role="user">  — viewer only (but admin can also view)
 */
export default function ProtectedRoute({ children, role }) {
  const { isAuthenticated, loading, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // Not logged in → go to login
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Admin-only route — user role is blocked
  if (role === 'admin' && user?.role !== 'admin') {
    // Redirect viewer to their own dashboard
    return <Navigate to="/viewer" replace />;
  }

  return children;
}
