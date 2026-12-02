import { useMemo, useState } from 'react';
import {
  CheckSquare,
  CloudUpload,
  Edit3,
  Eye,
  Image as ImageIcon,
  Images,
  Plus,
  Power,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import AdminDashboardLayout from '../../layouts/AdminDashboardLayout';
import SeoHead from '../../components/layout/SeoHead';
import PageHeader from '../../components/layout/PageHeader';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Alert from '../../components/common/Alert';
import Skeleton from '../../components/common/Skeleton';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import FormField from '../../components/forms/FormField';
import Input from '../../components/forms/Input';
import Select from '../../components/forms/Select';
import Textarea from '../../components/forms/Textarea';
import Checkbox from '../../components/forms/Checkbox';
import { adminService } from '../../services/adminService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useToast } from '../../context/ToastContext';
import { broadcastLiveContentUpdate, useSettings } from '../../context/SettingsContext';
import { getOptimizedImageUrl, toSeoFilename, uploadFileToCloudinary } from '../../utils/cloudinaryUpload';
import { cn } from '../../utils/cn';

const GALLERY_CATEGORIES = [
  'Gym Interior',
  'Gym Equipment',
  'Strength Training',
  'Cardio Zone',
  'Personal Training',
  'Workout Sessions',
  'Group Training',
  'Gym Facilities',
  'Trainers',
  'Events & Activities',
  'Other',
];

const USAGE_SECTIONS = [
  'Gallery',
  'Homepage Hero',
  'About Section',
  'Programs',
  'Trainers',
  'Facilities',
];

const EMPTY_FORM = {
  title: '',
  seoFilename: '',
  imageUrl: '',
  thumbnailUrl: '',
  cloudinaryPublicId: '',
  category: 'Gym Facilities',
  usageSection: 'Gallery',
  caption: '',
  description: '',
  altText: '',
  tagsText: '',
  featured: false,
  displayOrder: 1,
  isPublished: true,
};

export default function AdminGalleryPage() {
  const { showToast } = useToast();
  const { reloadSettings } = useSettings();
  const galleryQuery = useAsyncData(adminService.getGallery, []);
  const items = useMemo(() => (Array.isArray(galleryQuery.data) ? galleryQuery.data : []), [galleryQuery.data]);

  // Filters & Multi-Select
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all'); // all | published | draft
  const [selectedIds, setSelectedIds] = useState([]);

  // Single Modal / Replace
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [saving, setSaving] = useState(false);

  // Batch Multi-Upload Modal
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkCategory, setBulkCategory] = useState('Gym Facilities');
  const [bulkUsageSection, setBulkUsageSection] = useState('Gallery');
  const [bulkPublished, setBulkPublished] = useState(true);
  const [bulkFiles, setBulkFiles] = useState([]);

  // Delete / Force-Delete Conflict Guard
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteConflictMsg, setDeleteConflictMsg] = useState('');
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== 'All' && (item.category || 'Gym Facilities') !== categoryFilter) return false;
      if (statusFilter === 'published' && !item.isPublished) return false;
      if (statusFilter === 'draft' && item.isPublished) return false;
      if (q) {
        const hay = `${item.title || ''} ${item.caption || ''} ${item.description || ''} ${item.seoFilename || ''} ${item.category || ''} ${(item.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, searchTerm, categoryFilter, statusFilter]);

  const toggleSelectId = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setFormState({ ...EMPTY_FORM, displayOrder: items.length + 1 });
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormState({
      title: item.title || '',
      seoFilename: item.seoFilename || '',
      imageUrl: item.imageUrl || '',
      thumbnailUrl: item.thumbnailUrl || '',
      cloudinaryPublicId: item.cloudinaryPublicId || '',
      category: item.category || 'Gym Facilities',
      usageSection: item.usageSection || 'Gallery',
      caption: item.caption || '',
      description: item.description || '',
      altText: item.altText || '',
      tagsText: Array.isArray(item.tags) ? item.tags.join(', ') : '',
      featured: Boolean(item.featured),
      displayOrder: item.displayOrder ?? 1,
      isPublished: Boolean(item.isPublished),
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleCloudinaryFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingFile(true);
    setFormError('');
    try {
      const folderMap = {
        'Homepage Hero': 'auragym/website/hero',
        'About Section': 'auragym/website/about',
        Programs: 'auragym/website/programs',
        Trainers: 'auragym/website/trainers',
        Facilities: 'auragym/gallery/facilities',
        Gallery: 'auragym/gallery',
      };
      const targetFolder = folderMap[formState.usageSection] || 'auragym/gallery';
      const uploaded = await uploadFileToCloudinary(file, targetFolder);
      setFormState((s) => ({
        ...s,
        imageUrl: uploaded.imageUrl,
        thumbnailUrl: uploaded.thumbnailUrl || s.thumbnailUrl,
        cloudinaryPublicId: uploaded.cloudinaryPublicId,
        seoFilename: s.seoFilename || uploaded.seoFilename,
      }));
      showToast({
        title: 'Uploaded to Cloudinary',
        message: 'Optimized URL and Cloudinary public ID populated.',
        variant: 'success',
      });
    } catch (err) {
      setFormError(err.response?.data?.message || err.message || 'Cloudinary upload failed.');
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  };

  const handleBulkUpload = async (e) => {
    e.preventDefault();
    if (!bulkFiles.length) return;
    setUploadingFile(true);
    setFormError('');
    try {
      const uploadedItems = [];
      for (let i = 0; i < bulkFiles.length; i += 1) {
        const file = bulkFiles[i];
        const uploaded = await uploadFileToCloudinary(file, 'auragym/gallery');
        const cleanTitle =
          file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || `Facility Photo ${i + 1}`;
        uploadedItems.push({
          title: cleanTitle,
          seoFilename: uploaded.seoFilename || `${toSeoFilename(file.name)}.webp`,
          imageUrl: uploaded.imageUrl,
          thumbnailUrl: uploaded.thumbnailUrl || '',
          cloudinaryPublicId: uploaded.cloudinaryPublicId,
          category: bulkCategory.trim() || 'Gym Facilities',
          usageSection: bulkUsageSection || 'Gallery',
          caption: cleanTitle,
          altText: cleanTitle,
          width: uploaded.width || 0,
          height: uploaded.height || 0,
          tags: [],
          featured: false,
          displayOrder: items.length + i + 1,
          isPublished: Boolean(bulkPublished),
        });
      }
      await adminService.createGalleryBulk(uploadedItems);
      showToast({ title: `${uploadedItems.length} gallery photos added`, variant: 'success' });
      setBulkOpen(false);
      setBulkFiles([]);
      await Promise.all([galleryQuery.reload(), reloadSettings({ silent: true })]);
      broadcastLiveContentUpdate();
    } catch (err) {
      setFormError(err.response?.data?.message || err.message || 'Bulk upload failed.');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');

    const payload = {
      title: formState.title.trim(),
      seoFilename: formState.seoFilename.trim() || `${toSeoFilename(formState.title || formState.caption)}.webp`,
      imageUrl: formState.imageUrl.trim(),
      thumbnailUrl: formState.thumbnailUrl.trim(),
      cloudinaryPublicId: formState.cloudinaryPublicId.trim(),
      category: formState.category.trim() || 'Gym Facilities',
      usageSection: formState.usageSection || 'Gallery',
      caption: formState.caption.trim(),
      description: formState.description.trim(),
      altText: formState.altText.trim() || formState.caption.trim(),
      tags: formState.tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      featured: Boolean(formState.featured),
      displayOrder: Number(formState.displayOrder || 1),
      isPublished: Boolean(formState.isPublished),
    };

    try {
      if (editingItem) {
        await adminService.updateGalleryItem(editingItem._id, payload);
        showToast({ title: 'Gallery item updated', message: 'Image metadata saved.', variant: 'success' });
      } else {
        await adminService.createGalleryItem(payload);
        showToast({ title: 'Gallery image added', message: 'Image saved to MongoDB.', variant: 'success' });
      }
      setModalOpen(false);
      await Promise.all([galleryQuery.reload(), reloadSettings({ silent: true })]);
      broadcastLiveContentUpdate();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Unable to save gallery image.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (item) => {
    try {
      await adminService.updateGalleryItem(item._id, { isPublished: !item.isPublished });
      showToast({
        title: item.isPublished ? 'Moved to Draft' : 'Published',
        message: 'Gallery item visibility updated.',
        variant: 'success',
      });
      await galleryQuery.reload();
      broadcastLiveContentUpdate();
    } catch (err) {
      showToast({
        title: 'Update Failed',
        message: err.response?.data?.message || 'Could not update visibility.',
        variant: 'error',
      });
    }
  };

  const handleDeleteItem = async (force = false) => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminService.deleteGalleryItem(deleteTarget._id, { force });
      showToast({ title: 'Image deleted', message: 'Removed cleanly from gallery database.', variant: 'success' });
      setDeleteTarget(null);
      setDeleteConflictMsg('');
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget._id));
      await galleryQuery.reload();
      broadcastLiveContentUpdate();
    } catch (err) {
      if (err.response?.status === 409) {
        setDeleteConflictMsg(err.response?.data?.message || 'Image is referenced on another website section.');
      } else {
        showToast({
          title: 'Delete Failed',
          message: err.response?.data?.message || 'Unable to delete image.',
          variant: 'error',
        });
        setDeleteTarget(null);
        setDeleteConflictMsg('');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleBulkAction = async (action, force = false) => {
    if (selectedIds.length === 0) return;
    setSaving(true);
    try {
      const res = await adminService.bulkGalleryAction({ ids: selectedIds, action, force });
      showToast({ title: 'Bulk Action Complete', message: res.message, variant: 'success' });
      setSelectedIds([]);
      setBulkDeleteConfirm(false);
      await galleryQuery.reload();
      broadcastLiveContentUpdate();
    } catch (err) {
      showToast({
        title: 'Bulk Action Blocked',
        message: err.response?.data?.message || 'Unable to apply bulk action.',
        variant: 'error',
      });
      setBulkDeleteConfirm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminDashboardLayout>
      <SeoHead title="Gallery & Website Images" description="Manage Aura Gym images, metadata, categories, and visibility" path="/admin/gallery" noIndex />

      <div className="space-y-6">
        <PageHeader
          eyebrow="Media Assets & Optimization"
          title="Gallery & Website Images"
          subtitle="Manage SEO filenames, Cloudinary uploads, titles, captions, categories, section assignments, and draft/publish status."
          breadcrumbs={[{ label: 'Admin', to: '/admin' }, { label: 'Gallery' }]}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" leftIcon={<Images className="h-4 w-4" />} onClick={() => setBulkOpen(true)}>
                Batch Multi-Upload
              </Button>
              <Button variant="primary" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
                Add Photo
              </Button>
            </div>
          }
        />

        {/* Filter & Bulk Action Toolbar */}
        <Card padding="md" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-5">
              <Input
                placeholder="Search title, caption, filename, or tags..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
            <div className="md:col-span-4">
              <Select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                options={[{ value: 'All', label: 'All Categories' }, ...GALLERY_CATEGORIES.map((c) => ({ value: c, label: c }))]}
              />
            </div>
            <div className="md:col-span-3">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: 'all', label: `All Status (${items.length})` },
                  { value: 'published', label: `Published (${items.filter((i) => i.isPublished).length})` },
                  { value: 'draft', label: `Drafts (${items.filter((i) => !i.isPublished).length})` },
                ]}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-divider text-caption">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<CheckSquare className="h-3.5 w-3.5" />}
                onClick={() =>
                  setSelectedIds(
                    selectedIds.length === filteredItems.length
                      ? []
                      : filteredItems.map((i) => i._id)
                  )
                }
              >
                {selectedIds.length === filteredItems.length && filteredItems.length > 0 ? 'Unselect All' : 'Select Visible'}
              </Button>
              {selectedIds.length > 0 && (
                <span className="text-text-secondary font-medium">{selectedIds.length} selected</span>
              )}
            </div>

            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" size="sm" loading={saving} onClick={() => handleBulkAction('publish')}>
                  Bulk Publish
                </Button>
                <Button variant="secondary" size="sm" loading={saving} onClick={() => handleBulkAction('unpublish')}>
                  Move to Draft
                </Button>
                <Button variant="destructive" size="sm" loading={saving} onClick={() => setBulkDeleteConfirm(true)}>
                  Bulk Delete
                </Button>
              </div>
            )}
          </div>
        </Card>

        {galleryQuery.error ? (
          <ErrorState title="Unable to Load Gallery" message={galleryQuery.error} onRetry={galleryQuery.reload} />
        ) : galleryQuery.loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((idx) => (
              <Skeleton key={idx} className="h-56 w-full" variant="card" />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <EmptyState
            icon={<ImageIcon className="h-7 w-7 text-text-muted" />}
            title={items.length === 0 ? 'No Gallery Items In Database' : 'No Matching Images'}
            description={
              items.length === 0
                ? 'Add facility and equipment images to publish them on the public Gallery page.'
                : 'Try clearing your search or category filter.'
            }
            actionLabel={items.length === 0 ? 'Add Photo' : 'Reset Filters'}
            onAction={
              items.length === 0
                ? openCreateModal
                : () => {
                    setSearchTerm('');
                    setCategoryFilter('All');
                    setStatusFilter('all');
                  }
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredItems.map((item) => {
              const isSelected = selectedIds.includes(item._id);
              const thumbSrc = getOptimizedImageUrl(item.thumbnailUrl || item.imageUrl);
              return (
                <Card
                  key={item._id}
                  padding="none"
                  hover
                  className={cn(
                    'overflow-hidden group flex flex-col justify-between transition-all',
                    isSelected && 'ring-2 ring-accent border-accent/60'
                  )}
                >
                  <div>
                    <div className="relative aspect-[16/10] overflow-hidden bg-surface-elevated">
                      <img
                        src={thumbSrc}
                        alt={item.altText || item.caption}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-slow group-hover:scale-105"
                      />
                      <label className="absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded bg-black/75 px-2 py-1 text-xs text-white cursor-pointer backdrop-blur-sm">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectId(item._id)}
                          className="accent-accent h-3.5 w-3.5"
                        />
                        <span>Select</span>
                      </label>
                      {item.usageSection && item.usageSection !== 'Gallery' && (
                        <span className="absolute top-2.5 right-2.5 rounded bg-black/75 px-2 py-0.5 text-[11px] font-medium text-accent border border-accent/40">
                          {item.usageSection}
                        </span>
                      )}
                    </div>
                    <div className="p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-caption text-text-muted tabular-nums">
                          {item.category || 'Gym Facilities'} • #{item.displayOrder}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {item.featured && <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />}
                          {item.cloudinaryPublicId && <Badge variant="info">Cloudinary</Badge>}
                          <Badge variant={item.isPublished ? 'success' : 'neutral'}>
                            {item.isPublished ? 'Published' : 'Draft'}
                          </Badge>
                        </div>
                      </div>
                      {item.title && <p className="font-semibold text-text-primary">{item.title}</p>}
                      <p className="text-body-md text-text-secondary line-clamp-2">{item.caption}</p>
                      {item.seoFilename && (
                        <p className="text-[11px] font-mono text-text-muted truncate">{item.seoFilename}</p>
                      )}
                    </div>
                  </div>
                  <div className="px-4 pb-4 pt-2 border-t border-border-divider flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                      onClick={() => openEditModal(item)}
                    >
                      Edit / Replace
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Power className="h-3.5 w-3.5" />}
                      onClick={() => handleTogglePublished(item)}
                    >
                      {item.isPublished ? 'Draft' : 'Publish'}
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                      onClick={() => {
                        setDeleteTarget(item);
                        setDeleteConflictMsg('');
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* ADD / EDIT / REPLACE MODAL */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? `Edit / Replace Image` : 'Add Gallery Image'}
        subtitle="Upload cleanly to Cloudinary when configured or specify a verified local/HTTPS image path."
        size="lg"
      >
        <form onSubmit={handleSaveItem} className="space-y-4 max-h-[78vh] overflow-y-auto pr-1">
          {formError && <Alert variant="error" message={formError} onDismiss={() => setFormError('')} />}

          {formState.imageUrl && (
            <div className="overflow-hidden rounded-lg border border-border-subtle aspect-[16/9] max-h-52 w-full bg-surface-elevated">
              <img
                src={getOptimizedImageUrl(formState.imageUrl)}
                alt={formState.altText || formState.caption || 'Preview'}
                className="h-full w-full object-cover"
              />
            </div>
          )}

          <div className="rounded-lg border border-border-subtle bg-surface-secondary p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-label-md text-text-primary">Cloudinary Direct Upload / Replace</p>
              <p className="text-caption text-text-muted">Auto-generates SEO public_id inside the selected section folder.</p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded bg-surface-elevated border border-border-subtle px-3 py-2 text-label-md text-text-primary hover:border-accent transition-colors shrink-0">
              <CloudUpload className="h-4 w-4 text-accent" />
              <span>{uploadingFile ? 'Uploading...' : editingItem ? 'Replace File' : 'Upload File'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploadingFile}
                onChange={handleCloudinaryFileChange}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Image URL or /images/... Path" htmlFor="gal-url" required>
              <Input
                id="gal-url"
                value={formState.imageUrl}
                onChange={(e) => setFormState((s) => ({ ...s, imageUrl: e.target.value }))}
                placeholder="/images/website/aura-gym-..."
                leftIcon={<ImageIcon className="h-4 w-4" />}
                required
              />
            </FormField>
            <FormField label="SEO Filename" htmlFor="gal-seo">
              <Input
                id="gal-seo"
                value={formState.seoFilename}
                onChange={(e) => setFormState((s) => ({ ...s, seoFilename: e.target.value }))}
                placeholder="aura-gym-power-rack-platforms.webp"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Gallery Category" htmlFor="gal-cat">
              <Select
                id="gal-cat"
                value={formState.category}
                onChange={(e) => setFormState((s) => ({ ...s, category: e.target.value }))}
                options={GALLERY_CATEGORIES.map((c) => ({ value: c, label: c }))}
              />
            </FormField>
            <FormField label="Website Section Usage" htmlFor="gal-usage">
              <Select
                id="gal-usage"
                value={formState.usageSection}
                onChange={(e) => setFormState((s) => ({ ...s, usageSection: e.target.value }))}
                options={USAGE_SECTIONS.map((u) => ({ value: u, label: u }))}
              />
            </FormField>
            <FormField label="Display Order" htmlFor="gal-order">
              <Input
                id="gal-order"
                type="number"
                min={0}
                value={formState.displayOrder}
                onChange={(e) => setFormState((s) => ({ ...s, displayOrder: e.target.value }))}
              />
            </FormField>
          </div>

          <FormField label="Photo Title" htmlFor="gal-title">
            <Input
              id="gal-title"
              value={formState.title}
              onChange={(e) => setFormState((s) => ({ ...s, title: e.target.value }))}
              placeholder="Competition Power Racks Zone"
            />
          </FormField>

          <FormField label="Caption" htmlFor="gal-caption" required>
            <Input
              id="gal-caption"
              value={formState.caption}
              onChange={(e) => setFormState((s) => ({ ...s, caption: e.target.value }))}
              placeholder="Calibrated barbell bays with competition plates"
              required
            />
          </FormField>

          <FormField label="Detailed Description (Optional)" htmlFor="gal-desc">
            <Textarea
              id="gal-desc"
              rows={2}
              value={formState.description}
              onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
              placeholder="Describe the training zone or equipment details shown in this image."
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Alt Text (SEO & Accessibility)" htmlFor="gal-alt">
              <Input
                id="gal-alt"
                value={formState.altText}
                onChange={(e) => setFormState((s) => ({ ...s, altText: e.target.value }))}
              />
            </FormField>
            <FormField label="Tags (comma-separated)" htmlFor="gal-tags">
              <Input
                id="gal-tags"
                value={formState.tagsText}
                onChange={(e) => setFormState((s) => ({ ...s, tagsText: e.target.value }))}
              />
            </FormField>
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <Checkbox
              id="gal-pub"
              label="Publish to Public Gallery"
              checked={formState.isPublished}
              onChange={(e) => setFormState((s) => ({ ...s, isPublished: e.target.checked }))}
            />
            <Checkbox
              id="gal-feat"
              label="Feature on Home Page Showcase"
              checked={formState.featured}
              onChange={(e) => setFormState((s) => ({ ...s, featured: e.target.checked }))}
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving || uploadingFile}>
              {editingItem ? 'Save Changes' : 'Add Photo'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* BATCH UPLOAD MODAL */}
      <Modal
        isOpen={bulkOpen}
        onClose={() => !uploadingFile && setBulkOpen(false)}
        title="Batch Multi-Upload Gallery Photos"
        subtitle="Select up to 10 images to upload to Cloudinary and populate Gallery items."
      >
        <form onSubmit={handleBulkUpload} className="space-y-4">
          {formError && <Alert variant="error" message={formError} onDismiss={() => setFormError('')} />}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Category" id="bulk-cat">
              <Select
                id="bulk-cat"
                value={bulkCategory}
                onChange={(e) => setBulkCategory(e.target.value)}
                options={GALLERY_CATEGORIES.map((c) => ({ value: c, label: c }))}
              />
            </FormField>
            <FormField label="Usage Section" id="bulk-usage">
              <Select
                id="bulk-usage"
                value={bulkUsageSection}
                onChange={(e) => setBulkUsageSection(e.target.value)}
                options={USAGE_SECTIONS.map((u) => ({ value: u, label: u }))}
              />
            </FormField>
          </div>
          <FormField label="Select Image Files" id="bulk-files" required>
            <input
              id="bulk-files"
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setBulkFiles(Array.from(e.target.files || []).slice(0, 10))}
              className="block w-full text-caption text-text-secondary file:mr-3 file:rounded file:border file:border-border-subtle file:bg-surface-elevated file:px-3 file:py-2 file:text-label-md file:text-text-primary"
            />
          </FormField>
          {bulkFiles.length > 0 && (
            <p className="text-caption text-text-secondary">{bulkFiles.length} file(s) queued for Cloudinary upload.</p>
          )}
          <Checkbox
            id="bulk-pub"
            label="Publish all uploaded photos immediately"
            checked={bulkPublished}
            onChange={(e) => setBulkPublished(e.target.checked)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setBulkOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={uploadingFile} disabled={bulkFiles.length === 0}>
              Upload & Save All
            </Button>
          </div>
        </form>
      </Modal>

      {/* SAFE DELETE / USAGE WARNING MODAL */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteConflictMsg('');
        }}
        title={deleteConflictMsg ? 'Image Actively Referenced' : 'Delete Gallery Image?'}
        subtitle={deleteTarget?.title || deleteTarget?.caption || ''}
        size="sm"
      >
        <div className="space-y-4">
          {deleteConflictMsg ? (
            <Alert variant="warning" title="Section Reference Warning" message={deleteConflictMsg} />
          ) : (
            <p className="text-body-md text-text-secondary">
              This removes the photo from MongoDB and destroys its linked Cloudinary asset if present.
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setDeleteTarget(null);
                setDeleteConflictMsg('');
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={saving}
              onClick={() => handleDeleteItem(Boolean(deleteConflictMsg))}
            >
              {deleteConflictMsg ? 'Force Delete Anyway' : 'Delete Image'}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={bulkDeleteConfirm}
        onClose={() => setBulkDeleteConfirm(false)}
        onConfirm={() => handleBulkAction('delete', false)}
        loading={saving}
        variant="danger"
        title={`Delete ${selectedIds.length} Selected Images?`}
        description="Images referenced in active Hero, About, Programs, or Trainer sections are protected from accidental deletion."
        confirmLabel="Confirm Bulk Delete"
      />
    </AdminDashboardLayout>
  );
}
