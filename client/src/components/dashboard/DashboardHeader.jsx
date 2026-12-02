import { Menu, Zap } from 'lucide-react';
import IconButton from '../common/IconButton';
import NotificationDropdown from './NotificationDropdown';
import ProfileDropdown from './ProfileDropdown';

export default function DashboardHeader({
  onOpenSidebar = () => {},
  contextLabel = 'Member Portal',
  actions = null,
  notifications = [],
  unreadCount = null,
  onMarkNotificationRead = null,
  onMarkAllNotificationsRead = null,
  user,
  profileLinks,
  onLogout,
}) {
  return (
    <header className="sticky top-0 z-20 h-20 w-full bg-canvas/90 backdrop-blur-xl border-b border-border-subtle">
      <div className="flex h-full items-center justify-between gap-3 px-4 xs:px-5 md:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <IconButton
            icon={<Menu className="h-5 w-5" />}
            label="Open navigation sidebar"
            variant="surface"
            size="sm"
            className="lg:hidden"
            onClick={onOpenSidebar}
          />
          <div className="flex items-center gap-2 min-w-0 text-label-sm sm:text-label-md uppercase tracking-wider text-text-secondary">
            <Zap className="h-4 w-4 text-accent shrink-0" />
            <span className="hidden md:inline truncate">{contextLabel}</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {actions}
          <NotificationDropdown
            notifications={notifications}
            unreadCount={unreadCount}
            onMarkRead={onMarkNotificationRead}
            onMarkAllRead={onMarkAllNotificationsRead}
          />
          <ProfileDropdown user={user} links={profileLinks} onLogout={onLogout} />
        </div>
      </div>
    </header>
  );
}
