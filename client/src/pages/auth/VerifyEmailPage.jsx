import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, MailCheck, XCircle } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import SeoHead from '../../components/layout/SeoHead';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import Alert from '../../components/common/Alert';
import { authService } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';

export default function VerifyEmailPage() {
  const { token } = useParams();
  const { refreshUser, isAuthenticated } = useAuth();
  const [status, setStatus] = useState('verifying'); // verifying | success | error
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;

    async function verify() {
      if (!token) {
        setStatus('error');
        setMessage('Verification token is missing.');
        return;
      }

      try {
        const res = await authService.verifyEmail({ token });
        if (!active) return;
        setStatus('success');
        setMessage(res.message || 'Your email address has been verified.');
        await refreshUser();
      } catch (err) {
        if (!active) return;
        setStatus('error');
        setMessage(err.response?.data?.message || 'Verification link is invalid or has expired.');
      }
    }

    verify();
    return () => {
      active = false;
    };
  }, [token, refreshUser]);

  return (
    <AuthLayout>
      <SeoHead
        title="Verify Email"
        description="Verify your Aura Gym account email address."
        path={`/verify-email/${token || ''}`}
        noIndex
      />

      <Card variant="highlighted" padding="lg" className="text-center space-y-5">
        {status === 'verifying' && (
          <div className="py-6 flex flex-col items-center gap-3">
            <Spinner size="lg" label="Verifying email..." />
            <h1 className="font-display text-headline-sm text-text-primary">Verifying Email Address...</h1>
            <p className="text-body-md text-text-secondary">Please wait while we validate your verification link.</p>
          </div>
        )}

        {status === 'success' && (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-success/15 text-status-success">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="font-display text-headline-md text-text-primary">Email Verified</h1>
            <Alert variant="success" message={message} />
            <Link to={isAuthenticated ? '/dashboard' : '/login'} className="block">
              <Button variant="primary" fullWidth leftIcon={<MailCheck className="h-4 w-4" />}>
                {isAuthenticated ? 'Go To Member Dashboard' : 'Continue To Login'}
              </Button>
            </Link>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-error/15 text-status-error">
              <XCircle className="h-6 w-6" />
            </div>
            <h1 className="font-display text-headline-md text-text-primary">Verification Failed</h1>
            <Alert variant="error" message={message} />
            <div className="flex flex-col sm:flex-row gap-3">
              <Link to="/login" className="flex-1">
                <Button variant="primary" fullWidth>
                  Back To Login
                </Button>
              </Link>
              <Link to="/" className="flex-1">
                <Button variant="secondary" fullWidth>
                  Return Home
                </Button>
              </Link>
            </div>
          </>
        )}
      </Card>
    </AuthLayout>
  );
}
