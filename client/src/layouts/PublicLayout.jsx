import { Link } from 'react-router-dom';
import { ArrowRight, Wrench } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import FloatingActionButtons from '../components/common/FloatingActionButtons';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { cn } from '../utils/cn';

const BANNER_STYLES = {
  accent: 'bg-accent/15 border-accent/35 text-text-primary',
  info: 'bg-surface-elevated border-white/15 text-text-primary',
  warning: 'bg-status-warning/15 border-status-warning/35 text-text-primary',
};

export default function PublicLayout({ children }) {
  const { settings } = useSettings();
  const { isAdmin } = useAuth();

  const banner = settings?.announcementBanner;
  const showBanner =
    settings?.sectionVisibility?.showAnnouncement !== false &&
    banner?.enabled &&
    Boolean(banner?.text) &&
    (!banner?.expiresAt || new Date(banner.expiresAt).getTime() > Date.now());

  const maintenanceMode = Boolean(settings?.theme?.maintenanceMode);

  if (maintenanceMode && !isAdmin) {
    return (
      <div className="min-h-screen bg-canvas text-text-primary flex items-center justify-center p-6">
        <Card variant="highlighted" padding="lg" className="max-w-md w-full text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent/15 text-accent">
            <Wrench className="h-6 w-6" />
          </div>
          <h1 className="font-display text-headline-md uppercase">{settings.gymName || 'Aura Gym'}</h1>
          <p className="text-body-md text-text-secondary">
            {settings.theme?.maintenanceMessage ||
              'Scheduled maintenance is currently in progress. Please check back shortly.'}
          </p>
          <div className="pt-2">
            <Link to="/login">
              <Button variant="secondary" size="sm">
                Administrator Sign In
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-text-primary">
      {showBanner && (
        <div
          className={cn(
            'border-b px-4 py-2 text-center text-caption sm:text-body-md flex flex-wrap items-center justify-center gap-2',
            BANNER_STYLES[banner.variant] || BANNER_STYLES.accent
          )}
        >
          <span>{banner.text}</span>
          {banner.linkText && banner.linkUrl && (
            <Link
              to={banner.linkUrl}
              className="inline-flex items-center gap-1 font-semibold text-accent hover:text-accent-hover underline underline-offset-4"
            >
              <span>{banner.linkText}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      )}
      {maintenanceMode && isAdmin && (
        <div className="bg-status-warning/20 border-b border-status-warning/40 px-4 py-1.5 text-center text-caption text-text-primary">
          Maintenance Mode is ACTIVE for public visitors — visible only because you are signed in as Staff/Admin.
        </div>
      )}
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <FloatingActionButtons />
    </div>
  );
}
