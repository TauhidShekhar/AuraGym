import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  Calendar,
  CalendarCheck,
  CheckSquare,
  ClipboardList,
  Clock,
  Dumbbell,
  LayoutDashboard,
  Settings,
  TrendingUp,
  User,
  Users,
} from 'lucide-react';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { trainingService } from '../services/trainingService';
import { formatDateTimeIST } from '../utils/formatters';

export const TRAINER_NAV_ITEMS = [
  { label: 'Overview', to: '/trainer/dashboard', icon: LayoutDashboard, end: true },
  { label: 'My Profile', to: '/trainer/dashboard/profile', icon: User },
  { label: 'My Clients', to: '/trainer/dashboard/clients', icon: Users },
  { label: 'Training Programs', to: '/trainer/dashboard/programs', icon: Dumbbell },
  { label: 'My Schedule', to: '/trainer/dashboard/schedule', icon: Clock },
  { label: 'Bookings', to: '/trainer/dashboard/bookings', icon: Calendar },
  { type: 'section', label: 'Coaching Operations' },
  { label: 'Session Management', to: '/trainer/dashboard/sessions', icon: CalendarCheck },
  { label: 'Workout Plans', to: '/trainer/dashboard/workouts', icon: ClipboardList },
  { label: 'Client Progress', to: '/trainer/dashboard/progress', icon: TrendingUp },
  { label: 'Attendance', to: '/trainer/dashboard/attendance', icon: CheckSquare },
  { type: 'section', label: 'Alerts & Account' },
  { label: 'Notifications', to: '/trainer/dashboard/notifications', icon: Bell },
  { label: 'Settings', to: '/trainer/dashboard/settings', icon: Settings },
];

export default function TrainerDashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const data = await trainingService.getTrainerNotifications();
      const list = Array.isArray(data?.notifications) ? data.notifications : [];
      setNotifications(
        list.map((n) => ({
          id: n._id || n.id,
          title: n.title,
          message: n.message,
          read: Boolean(n.isRead),
          isRead: Boolean(n.isRead),
          link: n.link || '/trainer/dashboard',
          time: formatDateTimeIST(n.createdAt),
        }))
      );
      setUnreadCount(typeof data?.unreadCount === 'number' ? data.unreadCount : 0);
    } catch {
      // ignore polling errors silently
    }
  }, [user]);

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 30000);
    return () => clearInterval(timer);
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    await trainingService.markTrainerNotificationRead(id).catch(() => loadNotifications());
  };

  const resolvedUser = {
    name: user?.name || 'Aura Coach',
    email: user?.email || '',
    roleLabel: 'Certified Trainer',
    avatar: user?.profileImage || '',
  };

  return (
    <DashboardLayout
      brandTag="AURA COACH"
      contextLabel="Trainer Dashboard"
      navItems={TRAINER_NAV_ITEMS}
      user={resolvedUser}
      profileLinks={[
        { label: 'Coach Overview', to: '/trainer/dashboard', icon: LayoutDashboard },
        { label: 'My Schedule', to: '/trainer/dashboard/schedule', icon: Activity },
      ]}
      notifications={notifications}
      unreadCount={unreadCount}
      onMarkNotificationRead={handleMarkRead}
      onLogout={async () => {
        await logout();
        navigate('/login', { replace: true });
      }}
      headerActions={
        <Link to="/trainer/dashboard/bookings" className="hidden sm:inline-flex">
          <Button variant="secondary" size="sm">
            Today&apos;s Bookings
          </Button>
        </Link>
      }
    >
      {children}
    </DashboardLayout>
  );
}
