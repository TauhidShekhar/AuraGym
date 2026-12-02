import { LayoutDashboard, Settings } from 'lucide-react';
import DashboardHeader from '../dashboard/DashboardHeader';

const ADMIN_PROFILE_LINKS = [
  { label: 'Admin Overview', to: '/admin', icon: LayoutDashboard },
  { label: 'Admin Settings', to: '/admin/settings', icon: Settings },
];

export default function AdminHeader({
  onOpenSidebar,
  contextLabel = 'Admin Control Center',
  actions = null,
  notifications = [],
  unreadCount = null,
  onMarkNotificationRead = null,
  onMarkAllNotificationsRead = null,
  user = { name: 'Aura Admin', email: 'admin@auragym.com', roleLabel: 'Administrator', avatar: '' },
  onLogout = null,
}) {
  return (
    <DashboardHeader
      onOpenSidebar={onOpenSidebar}
      contextLabel={contextLabel}
      actions={actions}
      notifications={notifications}
      unreadCount={unreadCount}
      onMarkNotificationRead={onMarkNotificationRead}
      onMarkAllNotificationsRead={onMarkAllNotificationsRead}
      user={user}
      profileLinks={ADMIN_PROFILE_LINKS}
      onLogout={onLogout}
    />
  );
}
