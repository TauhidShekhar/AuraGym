import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/common/Spinner';

export default function MemberRoute({ children }) {
  const { user, isAuthenticated, isAdmin, isTrainer, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col items-center justify-center gap-3">
        <Spinner size="lg" label="Checking session..." />
        <p className="text-caption uppercase tracking-widest text-text-muted">Verifying Member Session</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  // Administrators and Trainers are routed to their respective portals
  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }
  if (isTrainer || user?.role === 'trainer') {
    return <Navigate to="/trainer/dashboard" replace />;
  }

  return children || <Outlet />;
}
