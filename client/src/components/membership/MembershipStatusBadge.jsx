import Badge from '../common/Badge';

const MEMBERSHIP_STATUS_MAP = {
  Active: { variant: 'success', label: 'Active' },
  Pending: { variant: 'warning', label: 'Pending' },
  Expired: { variant: 'error', label: 'Expired' },
  Cancelled: { variant: 'neutral', label: 'Cancelled' },
};

const PAYMENT_STATUS_MAP = {
  Created: { variant: 'neutral', label: 'Created' },
  Pending: { variant: 'warning', label: 'Pending' },
  Paid: { variant: 'success', label: 'Paid' },
  Failed: { variant: 'error', label: 'Failed' },
  Refunded: { variant: 'accent', label: 'Refunded' },
  'Partially Refunded': { variant: 'warning', label: 'Partially Refunded' },
};

export default function MembershipStatusBadge({ status = 'Pending', type = 'membership', className = '' }) {
  const map = type === 'payment' ? PAYMENT_STATUS_MAP : MEMBERSHIP_STATUS_MAP;
  const cfg = map[status] || { variant: 'neutral', label: status };

  return (
    <Badge variant={cfg.variant} dot className={className}>
      {cfg.label}
    </Badge>
  );
}
