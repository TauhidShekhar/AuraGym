import { AlertTriangle } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  description = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  confirmLabel = '',
  cancelText = 'Cancel',
  cancelLabel = '',
  variant = 'destructive',
  loading = false,
}) {
  const resolvedVariant = variant === 'danger' ? 'destructive' : variant;
  const resolvedConfirmLabel = confirmLabel || confirmText;
  const resolvedCancelLabel = cancelLabel || cancelText;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {resolvedCancelLabel}
          </Button>
          <Button variant={resolvedVariant} onClick={onConfirm} loading={loading}>
            {resolvedConfirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-status-error/15 border border-status-error/30 text-status-error">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <p className="text-body-md text-text-secondary leading-relaxed">{description}</p>
      </div>
    </Modal>
  );
}
