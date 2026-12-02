import {
  Activity,
  BarChart3,
  CreditCard,
  FileText,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Settings,
  Shield,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import DashboardSidebar from '../dashboard/DashboardSidebar';

export const ADMIN_NAV_ITEMS = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true, permission: 'dashboard:view' },
  { label: 'Reports & Exports', to: '/admin/reports', icon: BarChart3, permission: 'reports:view' },
  { label: 'Members', to: '/admin/members', icon: Users, permission: 'members:manage' },
  { label: 'Memberships', to: '/admin/memberships', icon: ShieldCheck, permission: 'memberships:manage' },
  { label: 'Membership Plans', to: '/admin/plans', icon: Layers, permission: 'plans:manage' },
  { label: 'Payments', to: '/admin/payments', icon: CreditCard, permission: 'payments:manage' },
  { type: 'section', label: 'CRM & Content' },
  { label: 'Form Inquiries', to: '/admin/messages', icon: MessageSquare, permission: 'messages:manage' },
  { label: 'Website CMS', to: '/admin/content', icon: FileText, permission: 'cms:manage' },
  { label: 'Trainers', to: '/admin/trainers', icon: UserCheck, permission: 'trainers:manage' },
  { label: 'Gallery', to: '/admin/gallery', icon: ImageIcon, permission: 'gallery:manage' },
  { type: 'section', label: 'System & Security' },
  { label: 'Email & SMTP', to: '/admin/email-notifications', icon: Mail, permission: 'email:manage' },
  { label: 'Staff & Roles', to: '/admin/staff', icon: Shield, permission: 'staff:manage' },
  { label: 'Activity Logs', to: '/admin/audit-logs', icon: Activity, permission: 'audit:view' },
  { label: 'Website Settings', to: '/admin/settings', icon: Settings, permission: 'settings:manage' },
];

export default function AdminSidebar({
  isOpen,
  onClose,
  navItems = ADMIN_NAV_ITEMS,
  user = { name: 'Aura Admin', roleLabel: 'Administrator', avatar: '' },
  onLogout = null,
  drawerOnly = false,
}) {
  return (
    <DashboardSidebar
      isOpen={isOpen}
      onClose={onClose}
      brandTag="AURA ADMIN"
      navItems={navItems}
      user={user}
      onLogout={onLogout}
      drawerOnly={drawerOnly}
    />
  );
}
