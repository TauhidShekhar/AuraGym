import { useState } from 'react';
import { Edit3, Layers, Plus, Power, Trash2 } from 'lucide-react';
import AdminDashboardLayout from '../../layouts/AdminDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import DataTable from '../../components/admin/DataTable';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Alert from '../../components/common/Alert';
import ErrorState from '../../components/common/ErrorState';
import FormField from '../../components/forms/FormField';
import Input from '../../components/forms/Input';
import Textarea from '../../components/forms/Textarea';
import Checkbox from '../../components/forms/Checkbox';
import { adminService } from '../../services/adminService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useToast } from '../../context/ToastContext';
import { broadcastLiveContentUpdate, useSettings } from '../../context/SettingsContext';
import { formatCurrencyINR } from '../../utils/formatters';

function toSlug(value = '') {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const EMPTY_FORM = {
  name: '',
  slug: '',
  durationMonths: 1,
  price: 999,
  originalPrice: '',
  discountLabel: '',
  description: '',
  rules: '',
  benefitsText: '',
  displayOrder: 1,
  isPopular: false,
  isActive: true,
};

export default function AdminPlansPage() {
  const { showToast } = useToast();
  const { reloadSettings } = useSettings();
  const plansQuery = useAsyncData(adminService.getPlans, []);
  const plans = Array.isArray(plansQuery.data) ? plansQuery.data : [];

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const openCreateModal = () => {
    setEditingPlan(null);
    setFormState({ ...EMPTY_FORM, displayOrder: plans.length + 1 });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (plan) => {
    setEditingPlan(plan);
    setFormState({
      name: plan.name || '',
      slug: plan.slug || '',
      durationMonths: plan.durationMonths ?? 1,
      price: plan.price ?? 999,
      originalPrice: plan.originalPrice ?? '',
      discountLabel: plan.discountLabel || '',
      description: plan.description || '',
      rules: plan.rules || '',
      benefitsText: Array.isArray(plan.benefits) ? plan.benefits.join('\n') : '',
      displayOrder: plan.displayOrder ?? 1,
      isPopular: Boolean(plan.isPopular),
      isActive: plan.isActive !== false,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');

    const payload = {
      name: formState.name.trim(),
      slug: toSlug(formState.slug || formState.name),
      durationMonths: Number(formState.durationMonths),
      price: Number(formState.price),
      originalPrice: formState.originalPrice ? Number(formState.originalPrice) : null,
      discountLabel: formState.discountLabel.trim(),
      description: formState.description.trim(),
      rules: formState.rules.trim(),
      benefits: formState.benefitsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      displayOrder: Number(formState.displayOrder || 1),
      isPopular: Boolean(formState.isPopular),
      isActive: Boolean(formState.isActive),
    };

    try {
      if (editingPlan) {
        await adminService.updatePlan(editingPlan._id, payload);
        showToast({ title: 'Plan updated', message: `${payload.name} saved cleanly.`, variant: 'success' });
      } else {
        await adminService.createPlan(payload);
        showToast({ title: 'Plan created', message: `${payload.name} added to catalog.`, variant: 'success' });
      }
      setModalOpen(false);
      await Promise.all([plansQuery.reload(), reloadSettings({ silent: true })]);
      broadcastLiveContentUpdate();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Could not save membership plan.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (plan) => {
    try {
      await adminService.updatePlanStatus(plan._id, !plan.isActive);
      showToast({
        title: plan.isActive ? 'Plan Deactivated' : 'Plan Activated',
        message: `${plan.name} is now ${plan.isActive ? 'hidden from new purchases' : 'active for purchase'}.`,
        variant: 'success',
      });
      await Promise.all([plansQuery.reload(), reloadSettings({ silent: true })]);
      broadcastLiveContentUpdate();
    } catch (err) {
      showToast({
        title: 'Status Update Failed',
        message: err.response?.data?.message || 'Unable to change plan status.',
        variant: 'error',
      });
    }
  };

  const handleDeletePlan = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminService.deletePlan(deleteTarget._id);
      showToast({ title: 'Plan deleted', message: `${deleteTarget.name} was removed.`, variant: 'success' });
      setDeleteTarget(null);
      await Promise.all([plansQuery.reload(), reloadSettings({ silent: true })]);
      broadcastLiveContentUpdate();
    } catch (err) {
      showToast({
        title: 'Cannot Delete Plan',
        message: err.response?.data?.message || 'Unable to delete this plan.',
        variant: 'error',
      });
      setDeleteTarget(null);
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Plan Name',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-text-primary">{row.name}</span>
          {row.isPopular && <Badge variant="solidAccent">Popular</Badge>}
          {row.discountLabel && <Badge variant="neutral">{row.discountLabel}</Badge>}
        </div>
      ),
    },
    {
      key: 'durationMonths',
      label: 'Duration',
      render: (row) => <span className="tabular-nums">{row.durationMonths} Month(s)</span>,
    },
    {
      key: 'price',
      label: 'Price',
      render: (row) => <span className="font-semibold tabular-nums">{formatCurrencyINR(row.price)}</span>,
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (row) => (
        <Badge variant={row.isActive ? 'success' : 'neutral'}>{row.isActive ? 'Active' : 'Disabled'}</Badge>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-2">
          <Button variant="secondary" size="sm" leftIcon={<Edit3 className="h-3.5 w-3.5" />} onClick={() => openEditModal(row)}>
            Edit
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Power className="h-3.5 w-3.5" />}
            onClick={() => handleToggleStatus(row)}
          >
            {row.isActive ? 'Disable' : 'Enable'}
          </Button>
          <Button variant="destructive" size="sm" leftIcon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setDeleteTarget(row)}>
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminDashboardLayout>
      <SeoHead title="Membership Plans Management" description="Manage Aura Gym membership plans" path="/admin/plans" noIndex />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Pricing & Tiers"
          title="Membership Plans Management"
          subtitle="Create, edit, activate, or disable Monthly, Half-Yearly, and Yearly plans. Price changes never alter historical payment records."
          breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Membership Plans' }]}
          actions={
            <Button variant="primary" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
              Create Plan
            </Button>
          }
        />

        {plansQuery.error ? (
          <ErrorState title="Unable to Load Plans" message={plansQuery.error} onRetry={plansQuery.reload} />
        ) : (
          <DataTable
            columns={columns}
            data={plans}
            keyField="_id"
            loading={plansQuery.loading}
            emptyTitle="No Database Plans Found"
            emptyDescription="Create your first membership tier or run the seed script to populate Monthly, Half-Yearly, and Yearly plans."
            emptyActionLabel="Create Plan"
            onEmptyAction={openCreateModal}
            mobileCardRenderer={(row) => (
              <Card padding="sm" className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-text-primary">{row.name}</p>
                    <p className="text-caption text-text-muted tabular-nums">
                      {row.durationMonths} Mo • {formatCurrencyINR(row.price)}
                    </p>
                  </div>
                  <Badge variant={row.isActive ? 'success' : 'neutral'}>{row.isActive ? 'Active' : 'Disabled'}</Badge>
                </div>
                <div className="flex flex-wrap gap-2 pt-2 border-t border-border-divider">
                  <Button variant="secondary" size="sm" onClick={() => openEditModal(row)}>
                    Edit
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => handleToggleStatus(row)}>
                    {row.isActive ? 'Disable' : 'Enable'}
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => setDeleteTarget(row)}>
                    Delete
                  </Button>
                </div>
              </Card>
            )}
          />
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPlan ? `Edit ${editingPlan.name}` : 'Create Membership Plan'}
        subtitle="Changes persist directly to MongoDB MembershipPlans."
      >
        <form onSubmit={handleSavePlan} className="space-y-4">
          {formError && <Alert variant="error" message={formError} onDismiss={() => setFormError('')} />}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Plan Name" htmlFor="plan-name" required>
              <Input
                id="plan-name"
                value={formState.name}
                onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                placeholder="e.g., Half-Yearly Membership"
                leftIcon={<Layers className="h-4 w-4" />}
                required
              />
            </FormField>
            <FormField label="Slug" htmlFor="plan-slug" hint="Lowercase URL key (auto-generated if blank)">
              <Input
                id="plan-slug"
                value={formState.slug}
                onChange={(e) => setFormState((s) => ({ ...s, slug: e.target.value }))}
                placeholder="half-yearly"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Duration (Months)" htmlFor="plan-duration" required>
              <Input
                id="plan-duration"
                type="number"
                min={1}
                max={60}
                value={formState.durationMonths}
                onChange={(e) => setFormState((s) => ({ ...s, durationMonths: e.target.value }))}
                required
              />
            </FormField>
            <FormField label="Price (INR)" htmlFor="plan-price" required>
              <Input
                id="plan-price"
                type="number"
                min={1}
                value={formState.price}
                onChange={(e) => setFormState((s) => ({ ...s, price: e.target.value }))}
                required
              />
            </FormField>
            <FormField label="Original Price (Optional)" htmlFor="plan-orig-price">
              <Input
                id="plan-orig-price"
                type="number"
                min={1}
                value={formState.originalPrice}
                onChange={(e) => setFormState((s) => ({ ...s, originalPrice: e.target.value }))}
                placeholder="5994"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Promotional / Discount Label" htmlFor="plan-discount">
              <Input
                id="plan-discount"
                value={formState.discountLabel}
                onChange={(e) => setFormState((s) => ({ ...s, discountLabel: e.target.value }))}
                placeholder="e.g., Save ₹995"
              />
            </FormField>
            <FormField label="Display Order" htmlFor="plan-order">
              <Input
                id="plan-order"
                type="number"
                min={0}
                value={formState.displayOrder}
                onChange={(e) => setFormState((s) => ({ ...s, displayOrder: e.target.value }))}
              />
            </FormField>
          </div>

          <FormField label="Short Description" htmlFor="plan-desc">
            <Input
              id="plan-desc"
              value={formState.description}
              onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
              placeholder="Ideal for consistent mid-term training."
            />
          </FormField>

          <FormField label="Plan Rules / Terms (Optional)" htmlFor="plan-rules">
            <Input
              id="plan-rules"
              value={formState.rules}
              onChange={(e) => setFormState((s) => ({ ...s, rules: e.target.value }))}
              placeholder="Non-transferable · Access during operational hours"
            />
          </FormField>

          <FormField label="Benefits (One per line)" htmlFor="plan-benefits">
            <Textarea
              id="plan-benefits"
              rows={4}
              value={formState.benefitsText}
              onChange={(e) => setFormState((s) => ({ ...s, benefitsText: e.target.value }))}
              placeholder="Full gym floor access&#10;Locker & shower suites"
            />
          </FormField>

          <div className="flex flex-wrap gap-5">
            <Checkbox
              id="plan-popular"
              label="Mark as Popular Plan"
              checked={formState.isPopular}
              onChange={(e) => setFormState((s) => ({ ...s, isPopular: e.target.checked }))}
            />
            <Checkbox
              id="plan-active"
              label="Active for Purchase"
              checked={formState.isActive}
              onChange={(e) => setFormState((s) => ({ ...s, isActive: e.target.checked }))}
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {editingPlan ? 'Save Plan' : 'Create Plan'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeletePlan}
        loading={saving}
        variant="danger"
        title="Delete Membership Plan?"
        description={`Deleting "${deleteTarget?.name || 'this plan'}" permanently removes it. Plans referenced by existing memberships or payments cannot be deleted and should be disabled instead.`}
        confirmLabel="Delete Plan"
      />
    </AdminDashboardLayout>
  );
}
