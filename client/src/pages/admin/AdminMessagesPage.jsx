import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  Mail,
  MessageSquarePlus,
  Send,
  Trash2,
} from 'lucide-react';
import AdminDashboardLayout from '../../layouts/AdminDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import FilterBar from '../../components/admin/FilterBar';
import DataTable from '../../components/admin/DataTable';
import Pagination from '../../components/admin/Pagination';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ErrorState from '../../components/common/ErrorState';
import FormField from '../../components/forms/FormField';
import Input from '../../components/forms/Input';
import Textarea from '../../components/forms/Textarea';
import Select from '../../components/forms/Select';
import { adminService } from '../../services/adminService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useToast } from '../../context/ToastContext';
import { formatDateIST, formatDateTimeIST } from '../../utils/formatters';
import { triggerBlobDownload } from '../../utils/cloudinaryUpload';

const STATUS_BADGE = {
  New: 'accent',
  Read: 'warning',
  Contacted: 'info',
  'In Progress': 'warning',
  Resolved: 'success',
  Archived: 'neutral',
};

const FORM_TYPE_OPTIONS = [
  { value: '', label: 'All Inquiry Types' },
  { value: 'contact', label: 'General Contact' },
  { value: 'membership', label: 'Membership Inquiry' },
  { value: 'trainer', label: 'Trainer Consultation' },
  { value: 'personal-training', label: 'Personal Training' },
  { value: 'feedback', label: 'Feedback' },
];

const STATUS_OPTIONS = [
  { value: 'New', label: 'New' },
  { value: 'Read', label: 'Read' },
  { value: 'Contacted', label: 'Contacted' },
  { value: 'In Progress', label: 'In Progress' },
  { value: 'Resolved', label: 'Resolved' },
  { value: 'Archived', label: 'Archived' },
];

const PAGE_SIZE = 10;

export default function AdminMessagesPage() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeChip, setActiveChip] = useState('all');
  const [formTypeFilter, setFormTypeFilter] = useState('');
  const [page, setPage] = useState(1);

  const [selectedMessage, setSelectedMessage] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [mutating, setMutating] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [noteInput, setNoteInput] = useState('');
  const [replyOpen, setReplyOpen] = useState(false);
  const [replySubject, setReplySubject] = useState('');
  const [replyBody, setReplyBody] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const messagesQuery = useAsyncData(
    () =>
      adminService.getMessages({
        page,
        limit: PAGE_SIZE,
        search: debouncedSearch || undefined,
        status: activeChip !== 'all' ? activeChip : undefined,
        formType: formTypeFilter || undefined,
      }),
    null,
    [page, debouncedSearch, activeChip, formTypeFilter]
  );

  const staffQuery = useAsyncData(adminService.getStaffList, []);
  const staffList = Array.isArray(staffQuery.data) ? staffQuery.data : [];

  const paginated = Array.isArray(messagesQuery.data?.messages)
    ? messagesQuery.data.messages
    : Array.isArray(messagesQuery.data)
      ? messagesQuery.data
      : [];
  const totalItems = typeof messagesQuery.data?.total === 'number' ? messagesQuery.data.total : paginated.length;
  const totalPages = Math.max(1, messagesQuery.data?.totalPages || Math.ceil(totalItems / PAGE_SIZE));

  const openModal = (row) => {
    setSelectedMessage(row);
    setNoteInput('');
    setReplyOpen(false);
    setReplySubject(`Re: ${row.subject || 'Your Aura Gym Inquiry'}`);
    setReplyBody(`Hi ${row.name || 'there'},\n\nThank you for reaching out to Aura Gym.\n\n`);
  };

  const handleUpdateCrm = async (msg, payload, toastTitle = 'CRM Updated') => {
    setMutating(true);
    try {
      const res = await adminService.updateMessage(msg._id, payload);
      const updated = res.data || { ...msg, ...payload };
      setSelectedMessage((prev) => (prev && prev._id === msg._id ? updated : prev));
      showToast({ title: toastTitle, variant: 'success' });
      await messagesQuery.reload();
    } catch (err) {
      showToast({
        title: 'Update Failed',
        message: err.response?.data?.message || 'Unable to update inquiry.',
        variant: 'error',
      });
    } finally {
      setMutating(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!selectedMessage || !noteInput.trim()) return;
    await handleUpdateCrm(selectedMessage, { internalNote: noteInput.trim() }, 'Internal Note Added');
    setNoteInput('');
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!selectedMessage || !replySubject.trim() || !replyBody.trim()) return;
    setMutating(true);
    try {
      const res = await adminService.replyToMessage(selectedMessage._id, {
        subject: replySubject.trim(),
        message: replyBody.trim(),
      });
      if (res.data?.inquiry) {
        setSelectedMessage(res.data.inquiry);
      }
      showToast({
        title: 'Reply Logged',
        message: res.message || 'Reply saved and dispatched.',
        variant: res.data?.emailResult?.delivered ? 'success' : 'warning',
      });
      setReplyOpen(false);
      await messagesQuery.reload();
    } catch (err) {
      showToast({
        title: 'Reply Failed',
        message: err.response?.data?.message || 'Unable to send reply.',
        variant: 'error',
      });
    } finally {
      setMutating(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blob = await adminService.exportMessagesCsv({
        status: activeChip !== 'all' ? activeChip : undefined,
        formType: formTypeFilter || undefined,
      });
      triggerBlobDownload(blob, 'aura-gym-inquiries.csv');
      showToast({ title: 'Inquiries CSV Exported', variant: 'success' });
    } catch (err) {
      showToast({ title: 'Export Failed', message: err.response?.data?.message || 'Unable to export inquiries.', variant: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteMessage = async () => {
    if (!deleteTarget) return;
    setMutating(true);
    try {
      await adminService.deleteMessage(deleteTarget._id);
      if (selectedMessage?._id === deleteTarget._id) {
        setSelectedMessage(null);
      }
      showToast({ title: 'Inquiry Deleted', message: 'Removed from CRM inbox.', variant: 'success' });
      setDeleteTarget(null);
      await messagesQuery.reload();
    } catch (err) {
      showToast({
        title: 'Delete Failed',
        message: err.response?.data?.message || 'Unable to delete inquiry.',
        variant: 'error',
      });
      setDeleteTarget(null);
    } finally {
      setMutating(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Lead / Sender',
      render: (row) => (
        <div>
          <p className="font-semibold text-text-primary">{row.name}</p>
          <p className="text-caption text-text-muted">{row.email}</p>
          {row.formType && (
            <Badge variant="neutral" className="mt-1 capitalize">
              {row.formType.replace('-', ' ')}
            </Badge>
          )}
        </div>
      ),
    },
    {
      key: 'subject',
      label: 'Subject & Assignee',
      render: (row) => (
        <div>
          <p className="text-text-primary">{row.subject}</p>
          {row.assignedTo?.name && (
            <p className="text-caption text-accent">Assigned: {row.assignedTo.name}</p>
          )}
        </div>
      ),
    },
    {
      key: 'createdAt',
      label: 'Received',
      render: (row) => (
        <div>
          <p className="tabular-nums text-caption">{formatDateIST(row.createdAt)}</p>
          {row.emailDeliveryStatus && (
            <p className="text-caption text-text-muted capitalize">Email: {row.emailDeliveryStatus}</p>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <Badge variant={STATUS_BADGE[row.status] || 'neutral'}>{row.status}</Badge>,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-2">
          <Button variant="secondary" size="sm" leftIcon={<Eye className="h-3.5 w-3.5" />} onClick={() => openModal(row)}>
            Open CRM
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
      <SeoHead title="Form Inquiries CRM" description="Manage Aura Gym leads and contact submissions" path="/admin/messages" noIndex />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Lead & CRM Inbox"
          title="Form Inquiries & Contact CRM"
          subtitle="Track contact, membership, trainer booking, and personal-training leads—assign staff, add notes, send email replies, and export CSV."
          breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Form Inquiries' }]}
          actions={
            <Button
              variant="secondary"
              size="sm"
              loading={exporting}
              leftIcon={<Download className="h-4 w-4" />}
              onClick={handleExportCsv}
            >
              Export CSV
            </Button>
          }
        />

        <FilterBar
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search by sender name, email, or subject..."
          selects={[
            {
              name: 'formType',
              label: 'Inquiry Type',
              value: formTypeFilter,
              onChange: (val) => {
                setFormTypeFilter(val);
                setPage(1);
              },
              options: FORM_TYPE_OPTIONS,
            },
          ]}
          chips={[
            { label: 'All', value: 'all' },
            { label: 'New', value: 'New' },
            { label: 'Contacted', value: 'Contacted' },
            { label: 'In Progress', value: 'In Progress' },
            { label: 'Resolved', value: 'Resolved' },
            { label: 'Archived', value: 'Archived' },
          ]}
          activeChip={activeChip}
          onChipChange={(chip) => {
            setActiveChip(chip);
            setPage(1);
          }}
          onReset={() => {
            setSearch('');
            setFormTypeFilter('');
            setActiveChip('all');
            setPage(1);
          }}
        />

        {messagesQuery.error ? (
          <ErrorState title="Unable to Load Inquiries" message={messagesQuery.error} onRetry={messagesQuery.reload} />
        ) : (
          <>
            <DataTable
              columns={columns}
              data={paginated}
              keyField="_id"
              loading={messagesQuery.loading}
              emptyTitle="No Form Inquiries"
              emptyDescription="No submissions match the selected filters."
              mobileCardRenderer={(row) => (
                <Card padding="sm" className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-text-primary">{row.name}</p>
                      <p className="text-caption text-text-muted">{row.subject}</p>
                    </div>
                    <Badge variant={STATUS_BADGE[row.status] || 'neutral'}>{row.status}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" className="flex-1 min-w-[120px]" onClick={() => openModal(row)}>
                      Open CRM
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => setDeleteTarget(row)}>
                      Delete
                    </Button>
                  </div>
                </Card>
              )}
            />
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* CRM Detail, Assignment, Notes & Direct Reply Modal */}
      <Modal
        isOpen={Boolean(selectedMessage)}
        onClose={() => setSelectedMessage(null)}
        title={selectedMessage?.subject || 'Inquiry Dossier'}
        subtitle={
          selectedMessage
            ? `From ${selectedMessage.name} (${selectedMessage.email})${selectedMessage.phone ? ` • ${selectedMessage.phone}` : ''}`
            : ''
        }
        size="lg"
      >
        {selectedMessage && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-text-muted">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="neutral" className="capitalize">{selectedMessage.formType || 'contact'}</Badge>
                {selectedMessage.sourcePage && <span>Source: {selectedMessage.sourcePage}</span>}
                <span>• {formatDateTimeIST(selectedMessage.createdAt)}</span>
              </div>
              <Badge variant={STATUS_BADGE[selectedMessage.status] || 'neutral'}>{selectedMessage.status}</Badge>
            </div>

            <div className="rounded-lg border border-border-subtle bg-surface-secondary p-4 text-body-md text-text-primary whitespace-pre-wrap leading-relaxed">
              {selectedMessage.message}
            </div>

            {selectedMessage.metadata && Object.keys(selectedMessage.metadata).length > 0 && (
              <div className="rounded-lg border border-border-subtle bg-surface-secondary p-3 text-caption">
                <p className="font-bold uppercase tracking-wider text-text-muted mb-1">Attached Context Metadata</p>
                <div className="flex flex-wrap gap-3 text-text-secondary">
                  {Object.entries(selectedMessage.metadata).map(([k, v]) => (
                    <span key={k}>
                      <strong className="text-text-primary">{k}:</strong> {String(v)}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Workflow Status & Assignment */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="CRM Status" id="crm-status">
                <Select
                  id="crm-status"
                  value={selectedMessage.status}
                  options={STATUS_OPTIONS}
                  disabled={mutating}
                  onChange={(e) => handleUpdateCrm(selectedMessage, { status: e.target.value }, `Status changed to ${e.target.value}`)}
                />
              </FormField>
              <FormField label="Assigned Staff Member" id="crm-assign">
                <Select
                  id="crm-assign"
                  value={selectedMessage.assignedTo?._id || selectedMessage.assignedTo || ''}
                  options={[
                    { value: '', label: 'Unassigned' },
                    ...staffList.map((s) => ({ value: s._id, label: `${s.name} (${s.role})` })),
                  ]}
                  disabled={mutating}
                  onChange={(e) =>
                    handleUpdateCrm(
                      selectedMessage,
                      { assignedTo: e.target.value || null },
                      e.target.value ? 'Lead assigned cleanly' : 'Lead unassigned'
                    )
                  }
                />
              </FormField>
            </div>

            {/* Direct Reply Composer */}
            <div className="rounded-lg border border-border-subtle bg-surface-secondary p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-label-md text-text-primary">
                  <Mail className="h-4 w-4 text-accent" />
                  <span>Direct Email Reply</span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setReplyOpen((prev) => !prev)}
                >
                  {replyOpen ? 'Hide Composer' : 'Compose Email Reply'}
                </Button>
              </div>
              {replyOpen && (
                <form onSubmit={handleSendReply} className="space-y-3 pt-2 border-t border-border-divider">
                  <FormField label="Reply Subject" id="reply-subj" required>
                    <Input
                      id="reply-subj"
                      value={replySubject}
                      onChange={(e) => setReplySubject(e.target.value)}
                      required
                    />
                  </FormField>
                  <FormField label="Reply Message" id="reply-body" required>
                    <Textarea
                      id="reply-body"
                      rows={4}
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      required
                    />
                  </FormField>
                  <div className="flex justify-end">
                    <Button type="submit" size="sm" variant="primary" loading={mutating} leftIcon={<Send className="h-3.5 w-3.5" />}>
                      Send Reply & Log in CRM
                    </Button>
                  </div>
                </form>
              )}
            </div>

            {/* Internal Notes Timeline */}
            <div className="rounded-lg border border-border-subtle bg-surface-secondary p-4 space-y-3">
              <p className="text-label-sm uppercase tracking-wider text-text-muted font-bold">Internal CRM Notes</p>
              {Array.isArray(selectedMessage.internalNotes) && selectedMessage.internalNotes.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {selectedMessage.internalNotes.map((n, idx) => (
                    <div key={idx} className="rounded bg-canvas p-2.5 border border-border-divider text-caption">
                      <div className="flex justify-between gap-2 text-text-muted mb-1">
                        <span className="font-semibold text-text-primary">{n.authorName || 'Admin'}</span>
                        <span>{formatDateTimeIST(n.createdAt)}</span>
                      </div>
                      <p className="text-text-secondary whitespace-pre-wrap">{n.note}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-caption text-text-muted">No internal follow-up notes added yet.</p>
              )}

              <form onSubmit={handleAddNote} className="flex flex-col sm:flex-row gap-2 pt-2">
                <Input
                  placeholder="Add a follow-up call or walk-in note..."
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="secondary"
                  loading={mutating}
                  leftIcon={<MessageSquarePlus className="h-3.5 w-3.5" />}
                >
                  Add Note
                </Button>
              </form>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border-divider">
              {selectedMessage.status !== 'Resolved' ? (
                <Button
                  variant="primary"
                  size="sm"
                  loading={mutating}
                  leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                  onClick={() => handleUpdateCrm(selectedMessage, { status: 'Resolved' }, 'Marked Resolved')}
                >
                  Mark Resolved
                </Button>
              ) : (
                <span />
              )}
              <Button
                variant="destructive"
                size="sm"
                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                onClick={() => setDeleteTarget(selectedMessage)}
              >
                Delete
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteMessage}
        loading={mutating}
        variant="danger"
        title="Delete Inquiry?"
        description="This permanently removes the lead/inquiry record from MongoDB."
        confirmLabel="Delete Inquiry"
      />
    </AdminDashboardLayout>
  );
}
