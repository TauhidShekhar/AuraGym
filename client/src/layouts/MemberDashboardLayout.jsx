import { Link, useNavigate } from 'react-router-dom';
import { CalendarCheck, CreditCard, History, LayoutDashboard, Shield, ShieldCheck, User } from 'lucide-react';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';

export const MEMBER_NAV_ITEMS = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, end: true },
  { label: 'My Membership', to: '/dashboard/membership', icon: ShieldCheck },
  { label: 'Personal Training', to: '/dashboard/personal-training', icon: CalendarCheck },
  { label: 'Membership History', to: '/dashboard/history', icon: History },
  { label: 'Payment History', to: '/dashboard/payments', icon: CreditCard },
  { type: 'section', label: 'Account' },
  { label: 'My Profile', to: '/dashboard/profile', icon: User },
  { label: 'Account Settings', to: '/dashboard/security', icon: Shield },
];

const MEMBER_PROFILE_LINKS = [
  { label: 'My Profile', to: '/dashboard/profile', icon: User },
  { label: 'Account Settings', to: '/dashboard/security', icon: Shield },
];

export default function MemberDashboardLayout({
  children,
  user: userProp = null,
  notifications = [],
  onLogout: onLogoutProp = null,
}) {
  const { user: authUser, logout } = useAuth();
  const navigate = useNavigate();

  const resolvedUser = userProp || {
    name: authUser?.name || 'Member',
    email: authUser?.email || '',
    roleLabel: authUser?.isEmailVerified ? 'Verified Member' : 'Member',
    avatar: authUser?.profileImage || '',
  };

  const handleLogout =
    onLogoutProp ||
    (async () => {
      await logout();
      navigate('/login', { replace: true });
    });

  return (
    <DashboardLayout
      brandTag="AURA PORTAL"
      contextLabel="Member Dashboard"
      navItems={MEMBER_NAV_ITEMS}
      user={resolvedUser}
      profileLinks={MEMBER_PROFILE_LINKS}
      notifications={notifications}
      onLogout={handleLogout}
      headerActions={
        <Link to="/plans" className="hidden sm:inline-flex">
          <Button variant="primary" size="sm">
            Explore Plans
          </Button>
        </Link>
      }
    >
      {children}
    </DashboardLayout>
  );
}
