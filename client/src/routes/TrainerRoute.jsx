import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import PublicLayout from '../layouts/PublicLayout';
import Container from '../components/layout/Container';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Spinner from '../components/common/Spinner';
import SeoHead from '../components/layout/SeoHead';

export default function TrainerRoute({ children }) {
  const { isAuthenticated, isTrainer, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col items-center justify-center gap-3">
        <Spinner size="lg" label="Verifying trainer session..." />
        <p className="text-caption uppercase tracking-widest text-text-muted">Checking Coach Access</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  if (!isTrainer) {
    return (
      <PublicLayout>
        <SeoHead title="Trainer Access Required" description="Trainer portal authorization required." noIndex />
        <section className="py-20 bg-canvas">
          <Container size="sm">
            <Card padding="lg" className="text-center space-y-4 border-status-error/40">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-error/15 text-status-error">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <h1 className="font-display text-headline-md text-text-primary">403 — Trainer Portal Only</h1>
              <p className="text-body-md text-text-secondary">
                This dashboard is restricted to authenticated Aura Gym trainers.
              </p>
              <div className="pt-2 flex justify-center gap-3">
                <Link to={isAdmin ? '/admin' : '/dashboard'}>
                  <Button variant="primary">Return to Your Portal</Button>
                </Link>
                <Link to="/trainers">
                  <Button variant="secondary">View Public Trainers</Button>
                </Link>
              </div>
            </Card>
          </Container>
        </section>
      </PublicLayout>
    );
  }

  return children || <Outlet />;
}
