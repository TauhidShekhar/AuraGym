import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import AdminSidebar, { ADMIN_NAV_ITEMS } from '../components/admin/AdminSidebar';
import AdminHeader from '../components/admin/AdminHeader';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { adminService } from '../services/adminService';
import { formatDateTimeIST } from '../utils/formatters';

const ROLE_LABELS = {
  super_admin: 'Super Admin',
  admin: 'Administrator',
  staff: 'Gym Staff',
  trainer: 'Trainer',
};

export default function AdminDashboardLayout({
  children,
  user: userProp = null,
  notifications: notificationsProp = null,
  onLogout: onLogoutProp = null,
}) {
  const { user: authUser, logout, hasPermission } = useAuth();
  const navigate = useNavigate();
  const [liveNotifications, setLiveNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = useCallback(async () => {
    if (!authUser || Array.isArray(notificationsProp)) return;
    try {
      const res = await adminService.getNotifications();
      if (res.available && res.data) {
        const list = Array.isArray(res.data.notifications) ? res.data.notifications : [];
        setLiveNotifications(
          list.map((n) => ({
            id: n._id || n.id,
            title: n.title,
            message: n.message,
            read: Boolean(n.isRead),
            isRead: Boolean(n.isRead),
            link: n.link || '',
            time: formatDateTimeIST(n.createdAt),
            type: n.type || 'system',
            severity: n.severity || 'info',
          }))
        );
        setUnreadCount(typeof res.data.unreadCount === 'number' ? res.data.unreadCount : 0);
      }
    } catch {
      // Fail-safe: notification polling must never interrupt admin work
    }
  }, [authUser, notificationsProp]);

  useEffect(() => {
    fetchNotifications();
    if (Array.isArray(notificationsProp)) return undefined;
    const timer = setInterval(fetchNotifications, 30000);
    return () => clearInterval(timer);
  }, [fetchNotifications, notificationsProp]);

  const handleMarkNotificationRead = async (id) => {
    if (!id) return;
    setLiveNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true, isRead: true } : item))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    try {
      await adminService.markNotificationRead(id);
    } catch {
      fetchNotifications();
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    setLiveNotifications((prev) => prev.map((item) => ({ ...item, read: true, isRead: true })));
    setUnreadCount(0);
    try {
      await adminService.markAllNotificationsRead();
    } catch {
      fetchNotifications();
    }
  };

  const filteredNavItems = useMemo(() => {
    const visible = [];
    for (let i = 0; i < ADMIN_NAV_ITEMS.length; i += 1) {
      const item = ADMIN_NAV_ITEMS[i];
      if (item.type === 'section') {
        // Keep section header only if at least one subsequent item before the next section is permitted
        let hasChild = false;
        for (let j = i + 1; j < ADMIN_NAV_ITEMS.length; j += 1) {
          const next = ADMIN_NAV_ITEMS[j];
          if (next.type === 'section') break;
          if (!next.permission || hasPermission(next.permission)) {
            hasChild = true;
            break;
          }
        }
        if (hasChild) visible.push(item);
      } else if (!item.permission || hasPermission(item.permission)) {
        visible.push(item);
      }
    }
    return visible;
  }, [hasPermission]);

  const resolvedUser = userProp || {
    name: authUser?.name || 'Administrator',
    email: authUser?.email || '',
    roleLabel: ROLE_LABELS[authUser?.role] || 'Administrator',
    avatar: authUser?.profileImage || '',
  };

  const handleLogout =
    onLogoutProp ||
    (async () => {
      await logout();
      navigate('/login', { replace: true });
    });

  const resolvedNotifications = Array.isArray(notificationsProp) ? notificationsProp : liveNotifications;
  const resolvedUnreadCount = Array.isArray(notificationsProp)
    ? notificationsProp.filter((n) => !n.read && !n.isRead).length
    : unreadCount;

  return (
    <DashboardLayout
      brandTag="AURA ADMIN"
      contextLabel="HQ Administration"
      navItems={filteredNavItems}
      user={resolvedUser}
      notifications={resolvedNotifications}
      unreadCount={resolvedUnreadCount}
      onMarkNotificationRead={Array.isArray(notificationsProp) ? null : handleMarkNotificationRead}
      onMarkAllNotificationsRead={Array.isArray(notificationsProp) ? null : handleMarkAllNotificationsRead}
      onLogout={handleLogout}
      sidebarComponent={AdminSidebar}
      headerComponent={AdminHeader}
      headerActions={
        hasPermission('plans:manage') ? (
          <Link to="/admin/plans" className="hidden sm:inline-flex">
            <Button variant="secondary" size="sm">
              Manage Plans
            </Button>
          </Link>
        ) : null
      }
    >
      {children}
    </DashboardLayout>
  );
}
