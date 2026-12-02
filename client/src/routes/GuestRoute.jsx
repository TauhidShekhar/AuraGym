import { Navigate, Outlet, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/common/Spinner';

export default function GuestRoute({ children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const [searchParams] = useSearchParams();

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col items-center justify-center gap-3">
        <Spinner size="lg" label="Loading..." />
      </div>
    );
  }

  if (isAuthenticated) {
    const redirectParam = searchParams.get('redirect');
    const safeRedirect =
      redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')
        ? redirectParam
        : isAdmin
          ? '/admin'
          : '/dashboard';
    return <Navigate to={safeRedirect} replace />;
  }

  return children || <Outlet />;
}
