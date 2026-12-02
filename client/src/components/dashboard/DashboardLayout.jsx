import { useState } from 'react';
import DashboardSidebar from './DashboardSidebar';
import DashboardHeader from './DashboardHeader';

export default function DashboardLayout({
  children,
  brandTag = 'PORTAL',
  contextLabel = 'Member Portal',
  navItems = [],
  user,
  profileLinks,
  notifications = [],
  unreadCount = null,
  onMarkNotificationRead = null,
  onMarkAllNotificationsRead = null,
  headerActions = null,
  onLogout = null,
  sidebarComponent: SidebarComp = DashboardSidebar,
  headerComponent: HeaderComp = DashboardHeader,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-canvas text-text-primary">
      <SidebarComp
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        brandTag={brandTag}
        navItems={navItems}
        user={user}
        onLogout={onLogout}
      />

      <div className="lg:pl-64 flex flex-col min-h-screen min-w-0">
        <HeaderComp
          onOpenSidebar={() => setSidebarOpen(true)}
          contextLabel={contextLabel}
          actions={headerActions}
          notifications={notifications}
          unreadCount={unreadCount}
          onMarkNotificationRead={onMarkNotificationRead}
          onMarkAllNotificationsRead={onMarkAllNotificationsRead}
          user={user}
          profileLinks={profileLinks}
          onLogout={onLogout}
        />

        <main className="flex-1 min-w-0 px-3.5 xs:px-5 md:px-8 py-5 md:py-8">
          <div className="mx-auto w-full max-w-canvas min-w-0">{children}</div>
        </main>
      </div>
    </div>
  );
}
