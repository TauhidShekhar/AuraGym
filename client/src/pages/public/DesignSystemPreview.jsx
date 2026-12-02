import { useState } from 'react';
import {
  Activity,
  CreditCard,
  Dumbbell,
  Mail,
  Menu,
  Plus,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import Container from '../../components/layout/Container';
import SectionHeading from '../../components/layout/SectionHeading';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import IconButton from '../../components/common/IconButton';
import Badge from '../../components/common/Badge';
import Avatar from '../../components/common/Avatar';
import Card, { CardFooter, CardHeader } from '../../components/common/Card';
import Divider from '../../components/common/Divider';
import Spinner from '../../components/common/Spinner';
import Skeleton from '../../components/common/Skeleton';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Alert from '../../components/common/Alert';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Accordion from '../../components/common/Accordion';
import Input from '../../components/forms/Input';
import PasswordInput from '../../components/forms/PasswordInput';
import Textarea from '../../components/forms/Textarea';
import Select from '../../components/forms/Select';
import Checkbox from '../../components/forms/Checkbox';
import Radio from '../../components/forms/Radio';
import FormField from '../../components/forms/FormField';
import PricingCard from '../../components/membership/PricingCard';
import MembershipStatusBadge from '../../components/membership/MembershipStatusBadge';
import MembershipSummaryCard from '../../components/membership/MembershipSummaryCard';
import StatCard from '../../components/dashboard/StatCard';
import ProfileDropdown from '../../components/dashboard/ProfileDropdown';
import NotificationDropdown from '../../components/dashboard/NotificationDropdown';
import AdminSidebar from '../../components/admin/AdminSidebar';
import FilterBar from '../../components/admin/FilterBar';
import DataTable from '../../components/admin/DataTable';
import Pagination from '../../components/admin/Pagination';
import { useToast } from '../../context/ToastContext';

const COLOR_SWATCHES = [
  { name: 'Primary Background', hex: '#101010', className: 'bg-canvas' },
  { name: 'Secondary Background', hex: '#1B1B1B', className: 'bg-surface-secondary' },
  { name: 'Card Background', hex: '#181818', className: 'bg-surface-card' },
  { name: 'Elevated Surface', hex: '#1F1F1F', className: 'bg-surface-elevated' },
  { name: 'Overlay Surface', hex: '#252525', className: 'bg-surface-overlay' },
  { name: 'Primary Accent', hex: '#E53935', className: 'bg-accent' },
  { name: 'Hover Accent', hex: '#FF4545', className: 'bg-accent-hover' },
  { name: 'Border Subtle', hex: '#303030', className: 'bg-border-subtle' },
  { name: 'Success', hex: '#22C55E', className: 'bg-status-success' },
  { name: 'Warning', hex: '#F59E0B', className: 'bg-status-warning' },
  { name: 'Error', hex: '#EF4444', className: 'bg-status-error' },
];

const SAMPLE_ROWS = [
  {
    id: 'USR-101',
    name: 'Vikram Aditya',
    email: 'vikram@auragym.com',
    plan: 'Yearly Membership',
    amount: '₹8,999',
    membershipStatus: 'Active',
    paymentStatus: 'Paid',
  },
  {
    id: 'USR-102',
    name: 'Ananya Sharma',
    email: 'ananya@auragym.com',
    plan: 'Six Month Pass',
    amount: '₹4,999',
    membershipStatus: 'Pending',
    paymentStatus: 'Pending',
  },
  {
    id: 'USR-103',
    name: 'Rohan Sen',
    email: 'rohan@auragym.com',
    plan: 'Monthly Base',
    amount: '₹999',
    membershipStatus: 'Expired',
    paymentStatus: 'Failed',
  },
  {
    id: 'USR-104',
    name: 'Nikhil Parekh',
    email: 'nikhil@auragym.com',
    plan: 'Six Month Pass',
    amount: '₹4,999',
    membershipStatus: 'Cancelled',
    paymentStatus: 'Refunded',
  },
];

const FAQ_SAMPLE = [
  {
    question: 'How does calendar-month duration calculation work?',
    answer: 'Monthly (1 month), Half-Yearly (6 months), and Yearly (12 months) terms are calculated in Asia/Kolkata server time.',
  },
  {
    question: 'When does a renewed membership start if I already have an active plan?',
    answer: 'New purchases chain automatically after your current active membership expires—no days are lost.',
  },
];

export default function DesignSystemPreview() {
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [drawerPreviewOpen, setDrawerPreviewOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [activeChip, setActiveChip] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedMethod, setSelectedMethod] = useState('upi');
  const [agreed, setAgreed] = useState(true);
  const [btnLoading, setBtnLoading] = useState(false);

  const filteredRows = SAMPLE_ROWS.filter((row) => {
    const matchesSearch =
      !search ||
      row.name.toLowerCase().includes(search.toLowerCase()) ||
      row.email.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = !statusFilter || row.membershipStatus === statusFilter;
    const matchesChip = activeChip === 'all' || row.membershipStatus.toLowerCase() === activeChip;
    return matchesSearch && matchesStatus && matchesChip;
  });

  const columns = [
    {
      key: 'name',
      label: 'Member',
      render: (row) => (
        <div className="flex items-center gap-3">
          <Avatar name={row.name} size="sm" />
          <div className="min-w-0">
            <p className="font-semibold text-text-primary truncate">{row.name}</p>
            <p className="text-caption text-text-muted truncate">{row.email}</p>
          </div>
        </div>
      ),
    },
    { key: 'plan', label: 'Plan' },
    {
      key: 'amount',
      label: 'Amount',
      cellClassName: 'font-semibold tabular-nums',
    },
    {
      key: 'membershipStatus',
      label: 'Membership',
      render: (row) => <MembershipStatusBadge status={row.membershipStatus} type="membership" />,
    },
    {
      key: 'paymentStatus',
      label: 'Payment',
      render: (row) => <MembershipStatusBadge status={row.paymentStatus} type="payment" />,
    },
  ];

  return (
    <PublicLayout>
      <div className="py-10 sm:py-14 space-y-14">
        <Container>
          <PageHeader
            eyebrow="Phase 2 • Development Inspection"
            title="Aura Gym Design System"
            subtitle="Centralized tokens, typography, accessible controls, membership cards, dashboard modules, and responsive admin patterns."
            breadcrumbs={[{ label: 'Home', to: '/' }, { label: 'Design System' }]}
            actions={
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Menu className="h-4 w-4" />}
                  onClick={() => setDrawerPreviewOpen(true)}
                >
                  Preview Drawer
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() =>
                    showToast({
                      title: 'Design System Ready',
                      message: 'Toast notification rendered with dark glass contrast.',
                      variant: 'success',
                    })
                  }
                >
                  Trigger Toast
                </Button>
              </>
            }
          />
        </Container>

        {/* 1. Color Tokens */}
        <Container>
          <SectionHeading
            eyebrow="01 • Palette"
            title="Color Tokens"
            subtitle="High-contrast charcoal surface hierarchy paired with electric crimson accents."
          />
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-4">
            {COLOR_SWATCHES.map((swatch) => (
              <Card key={swatch.name} padding="sm">
                <div className={`h-14 w-full rounded border border-border-subtle ${swatch.className}`} />
                <p className="mt-3 text-label-md text-text-primary truncate">{swatch.name}</p>
                <p className="text-caption text-text-muted tabular-nums">{swatch.hex}</p>
              </Card>
            ))}
          </div>
        </Container>

        {/* 2. Typography Scale */}
        <Container>
          <SectionHeading eyebrow="02 • Typography" title="Manrope + Inter Hierarchy" />
          <Card className="mt-6 space-y-5">
            <div>
              <span className="text-label-sm uppercase tracking-widest text-accent">Display / Manrope 800</span>
              <p className="mt-1 font-display text-display-sm md:text-display-xl text-text-primary uppercase">
                Build Your Stronger Self
              </p>
            </div>
            <Divider />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <span className="text-label-sm uppercase tracking-widest text-text-muted">Headline LG</span>
                <p className="mt-1 font-display text-headline-lg text-text-primary">Transparent Membership Plans</p>
              </div>
              <div>
                <span className="text-label-sm uppercase tracking-widest text-text-muted">Body & Tabular Metrics</span>
                <p className="mt-1 text-body-lg text-text-secondary">
                  Inter delivers clinical clarity for billing records, dates, and member controls.
                </p>
                <p className="mt-2 font-display text-headline-md text-text-primary tabular-nums">
                  ₹4,82,500 • 142 Days Remaining
                </p>
              </div>
            </div>
          </Card>
        </Container>

        {/* 3. Buttons & Badges */}
        <Container>
          <SectionHeading eyebrow="03 • Triggers & Status" title="Buttons, Icon Buttons & Badges" />
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="space-y-5">
              <p className="text-label-sm uppercase tracking-widest text-text-muted">Button Variants & States</p>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary">Primary Action</Button>
                <Button variant="secondary">Secondary Ghost</Button>
                <Button variant="ghost">Text Ghost</Button>
                <Button variant="destructive" leftIcon={<Trash2 className="h-4 w-4" />}>
                  Destructive
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm">Small</Button>
                <Button size="md">Medium (44px)</Button>
                <Button size="lg">Large CTA</Button>
                <Button
                  variant="primary"
                  loading={btnLoading}
                  onClick={() => {
                    setBtnLoading(true);
                    setTimeout(() => setBtnLoading(false), 1200);
                  }}
                >
                  {btnLoading ? 'Processing...' : 'Test Loading'}
                </Button>
                <Button disabled>Disabled</Button>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <IconButton icon={<Dumbbell className="h-4 w-4" />} label="Facility" variant="primary" />
                <IconButton icon={<Users className="h-4 w-4" />} label="Members" variant="surface" />
                <IconButton icon={<Trash2 className="h-4 w-4" />} label="Delete" variant="danger" />
                <Spinner size="sm" />
                <Spinner size="md" />
              </div>
            </Card>

            <Card className="space-y-5">
              <p className="text-label-sm uppercase tracking-widest text-text-muted">Badges & Status Pills</p>
              <div className="flex flex-wrap gap-2">
                <Badge variant="solidAccent">Most Popular</Badge>
                <Badge variant="accent" dot>
                  Live Hub
                </Badge>
                <Badge variant="neutral">Standard Tier</Badge>
              </div>
              <Divider label="Membership Statuses" />
              <div className="flex flex-wrap gap-2">
                <MembershipStatusBadge status="Active" type="membership" />
                <MembershipStatusBadge status="Pending" type="membership" />
                <MembershipStatusBadge status="Expired" type="membership" />
                <MembershipStatusBadge status="Cancelled" type="membership" />
              </div>
              <Divider label="Payment Statuses" />
              <div className="flex flex-wrap gap-2">
                <MembershipStatusBadge status="Created" type="payment" />
                <MembershipStatusBadge status="Pending" type="payment" />
                <MembershipStatusBadge status="Paid" type="payment" />
                <MembershipStatusBadge status="Failed" type="payment" />
                <MembershipStatusBadge status="Refunded" type="payment" />
              </div>
            </Card>
          </div>
        </Container>

        {/* 4. Form Fields */}
        <Container>
          <SectionHeading eyebrow="04 • Forms" title="Inputs, Validation & Selectors" />
          <Card className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <FormField label="Email Address" htmlFor="ds-email" required>
                <Input
                  id="ds-email"
                  type="email"
                  placeholder="athlete@auragym.com"
                  leftIcon={<Mail className="h-4 w-4" />}
                />
              </FormField>

              <FormField
                label="Password"
                htmlFor="ds-password"
                required
                topRight={<span className="text-caption text-accent">Toggle visibility</span>}
              >
                <PasswordInput id="ds-password" defaultValue="AuraGym@2026" />
              </FormField>

              <FormField label="Plan Selection" htmlFor="ds-plan">
                <Select
                  id="ds-plan"
                  placeholder="Choose a membership tier"
                  options={[
                    { value: 'monthly', label: 'Monthly — ₹999' },
                    { value: 'half-yearly', label: 'Half-Yearly — ₹4,999' },
                    { value: 'yearly', label: 'Yearly — ₹8,999' },
                  ]}
                />
              </FormField>

              <FormField
                label="Error State Input"
                htmlFor="ds-err"
                error="Please enter a valid 10-digit mobile number."
              >
                <Input id="ds-err" error defaultValue="12345" />
              </FormField>

              <FormField label="Inquiry Message" htmlFor="ds-msg" className="md:col-span-2">
                <Textarea id="ds-msg" placeholder="Tell us about your fitness goals..." rows={3} />
              </FormField>

              <div className="space-y-3">
                <p className="text-label-sm uppercase tracking-widest text-text-muted">Payment Method Radio</p>
                <div className="flex flex-wrap gap-5">
                  <Radio
                    id="r-upi"
                    name="method"
                    value="upi"
                    label="UPI / QR"
                    checked={selectedMethod === 'upi'}
                    onChange={(e) => setSelectedMethod(e.target.value)}
                  />
                  <Radio
                    id="r-card"
                    name="method"
                    value="card"
                    label="Card / NetBanking"
                    checked={selectedMethod === 'card'}
                    onChange={(e) => setSelectedMethod(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex items-center">
                <Checkbox
                  id="ds-terms"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  label="I accept Aura Gym Terms of Membership & Privacy Policy"
                />
              </div>
            </div>
          </Card>
        </Container>

        {/* 5. Cards, Alerts, Modals, States & Accordion */}
        <Container>
          <SectionHeading eyebrow="05 • Feedback & Overlays" title="Alerts, Modals, States & Accordion" />
          <div className="mt-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Alert variant="success" title="Membership Activated" message="Your Six Month Pass is now active until Oct 28, 2027." />
              <Alert variant="warning" title="Verification Pending" message="Awaiting confirmation from Razorpay webhook." />
              <Alert variant="error" title="Payment Failed" message="Bank authorization timed out. No amount was captured." />
              <Alert variant="info" title="Session Notice" message="All dates are computed in Asia/Kolkata server time." />
            </div>

            <div className="flex flex-wrap gap-3">
              <Button variant="primary" onClick={() => setModalOpen(true)}>
                Open Modal Dialog
              </Button>
              <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
                Open Confirm Dialog
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  showToast({
                    title: 'Payment Verification Pending',
                    message: 'Polling transaction status safely...',
                    variant: 'warning',
                  })
                }
              >
                Show Warning Toast
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <Card>
                <CardHeader>
                  <h3 className="font-display text-headline-sm">Skeleton Loading</h3>
                  <Spinner size="sm" />
                </CardHeader>
                <div className="space-y-3">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-24 w-full" variant="card" />
                </div>
                <CardFooter className="text-caption text-text-muted">Accessible async placeholder</CardFooter>
              </Card>

              <EmptyState
                title="No Membership History"
                description="Purchase your first Aura Gym plan to unlock member portal tracking."
                actionLabel="Explore Plans"
                onAction={() => showToast({ title: 'Navigation Preview', message: 'Would route to /plans', variant: 'info' })}
              />

              <ErrorState
                title="Unable to Sync Payments"
                message="Network connection interrupted while contacting the server."
                onRetry={() => showToast({ title: 'Retrying...', message: 'Re-fetching payment records', variant: 'info' })}
              />
            </div>

            <Accordion items={FAQ_SAMPLE} />
          </div>
        </Container>

        {/* 6. Membership & Dashboard Components */}
        <Container>
          <SectionHeading eyebrow="06 • Domain Modules" title="Membership & Dashboard Components" />
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard label="Total Members" value="1,248" trend="+12%" trendType="positive" subtext="vs last month" icon={<Users className="h-4 w-4" />} />
            <StatCard label="Monthly Revenue" value="₹4,82,500" trend="+18.4%" trendType="positive" subtext="Razorpay verified" highlight icon={<TrendingUp className="h-4 w-4" />} />
            <StatCard label="Active Floor" value="1,085" trend="87%" trendType="neutral" subtext="retention rate" icon={<Activity className="h-4 w-4" />} />
            <StatCard label="Expiring Soon" value="38" trend="7 Days" trendType="warning" subtext="reminders queued" icon={<CreditCard className="h-4 w-4" />} />
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5">
              <PricingCard
                tierLabel="Tier 02 // Recommended"
                name="Six Month Pass"
                description="Structured strength & conditioning commitment."
                price={4999}
                originalPrice={5994}
                discountLabel="Save ₹995"
                isPopular
                billingPeriodLabel="/ 6 months"
                benefits={[
                  'Full strength & cardio floor access',
                  'Locker room & shower suite access',
                  'Online receipt & renewal tracking',
                  { label: 'Personal trainer booking (Future MVP)', included: false },
                ]}
                ctaText="Choose 6 Months"
                onSelect={() => showToast({ title: 'Plan Selected', message: 'Six Month Pass (₹4,999)', variant: 'info' })}
              />
            </div>

            <div className="lg:col-span-7 space-y-5">
              <MembershipSummaryCard
                membershipId="AG-2026-8821"
                planName="Six Month Pass"
                status="Active"
                startDate="01 Dec 2026"
                endDate="01 Jun 2027"
                remainingDays={142}
                totalDays={182}
                amountPaid={4999}
                onRenew={() => showToast({ title: 'Renewal Flow', message: 'Queues new term after expiry.', variant: 'info' })}
                onViewDetails={() => setModalOpen(true)}
              />

              <Card className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 text-accent" />
                  <div>
                    <p className="text-title-md text-text-primary">Header Dropdown Controls</p>
                    <p className="text-caption text-text-secondary">Interactive bell & profile menus</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <NotificationDropdown
                    notifications={[
                      { id: '1', title: 'Payment Verified', description: '₹4,999 paid via Razorpay UPI', time: '2m ago', read: false },
                      { id: '2', title: 'Membership Active', description: 'Six Month Pass activated', time: '1h ago', read: true },
                    ]}
                  />
                  <ProfileDropdown
                    user={{ name: 'Sarah Jenkins', email: 'sarah@auragym.com', roleLabel: 'Member' }}
                    onLogout={() => showToast({ title: 'Logout Clicked', message: 'Demo interaction only.', variant: 'info' })}
                  />
                </div>
              </Card>
            </div>
          </div>
        </Container>

        {/* 7. Admin Table, Filters & Pagination */}
        <Container>
          <SectionHeading eyebrow="07 • Admin Data" title="FilterBar, Responsive DataTable & Pagination" />
          <div className="mt-6 space-y-4">
            <FilterBar
              searchValue={search}
              onSearchChange={setSearch}
              searchPlaceholder="Search by member name or email..."
              selects={[
                {
                  name: 'status',
                  value: statusFilter,
                  onChange: setStatusFilter,
                  placeholder: 'All Statuses',
                  options: [
                    { value: 'Active', label: 'Active' },
                    { value: 'Pending', label: 'Pending' },
                    { value: 'Expired', label: 'Expired' },
                    { value: 'Cancelled', label: 'Cancelled' },
                  ],
                },
              ]}
              chips={[
                { label: 'All', value: 'all', count: SAMPLE_ROWS.length },
                { label: 'Active', value: 'active', count: 1 },
                { label: 'Pending', value: 'pending', count: 1 },
                { label: 'Expired', value: 'expired', count: 1 },
              ]}
              activeChip={activeChip}
              onChipChange={setActiveChip}
              onReset={() => {
                setSearch('');
                setStatusFilter('');
                setActiveChip('all');
              }}
            />

            <DataTable
              columns={columns}
              data={filteredRows}
              onEmptyAction={() => {
                setSearch('');
                setStatusFilter('');
                setActiveChip('all');
              }}
              emptyActionLabel="Reset Filters"
              mobileCardRenderer={(row) => (
                <Card padding="sm" className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={row.name} size="sm" />
                      <div className="min-w-0">
                        <p className="text-body-md font-semibold text-text-primary truncate">{row.name}</p>
                        <p className="text-caption text-text-muted truncate">{row.email}</p>
                      </div>
                    </div>
                    <span className="font-semibold text-text-primary tabular-nums">{row.amount}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-divider">
                    <span className="text-caption text-text-secondary">{row.plan}</span>
                    <div className="flex items-center gap-1.5">
                      <MembershipStatusBadge status={row.membershipStatus} type="membership" />
                      <MembershipStatusBadge status={row.paymentStatus} type="payment" />
                    </div>
                  </div>
                </Card>
              )}
            />

            <Pagination currentPage={page} totalPages={5} totalItems={48} pageSize={10} onPageChange={setPage} />
          </div>
        </Container>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Membership Plan Details"
        subtitle="Verified snapshot from MongoDB"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Close
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setModalOpen(false);
                showToast({ title: 'Confirmed', message: 'Modal action executed.', variant: 'success' });
              }}
            >
              Done
            </Button>
          </>
        }
      >
        <p className="text-body-md text-text-secondary leading-relaxed">
          Modals lock background scroll, close via Escape or backdrop click, and fit cleanly on 320px+ mobile viewports.
        </p>
      </Modal>

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Deactivate Member Account?"
        description="Deactivated members are blocked from signing in until an administrator reactivates their account."
        confirmText="Deactivate"
        onConfirm={() => {
          setConfirmOpen(false);
          showToast({ title: 'Action Confirmed', message: 'ConfirmDialog verified.', variant: 'warning' });
        }}
      />

      <AdminSidebar isOpen={drawerPreviewOpen} onClose={() => setDrawerPreviewOpen(false)} drawerOnly />
    </PublicLayout>
  );
}
