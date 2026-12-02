export function formatDateIST(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(date);
}

export function formatDateTimeIST(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(date);
}

export function formatCurrencyINR(amount) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '—';
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function calculateRemainingDays(endDate) {
  if (!endDate) return null;
  const end = new Date(endDate);
  if (Number.isNaN(end.getTime())) return null;
  const diffMs = end.getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

/**
 * Computes optional comparison baseline and savings strictly from live DB plan prices.
 */
export function computePlanPricingMeta(plan, allPlans = []) {
  if (!plan || typeof plan.price !== 'number') {
    return { originalPrice: undefined, discountLabel: '' };
  }
  const monthlyPlan = Array.isArray(allPlans)
    ? allPlans.find((p) => p.durationMonths === 1 && typeof p.price === 'number')
    : null;
  const computedBaseline =
    monthlyPlan && plan.durationMonths > 1 ? monthlyPlan.price * plan.durationMonths : null;
  const originalPrice =
    typeof plan.originalPrice === 'number' && plan.originalPrice > plan.price
      ? plan.originalPrice
      : computedBaseline && computedBaseline > plan.price
      ? computedBaseline
      : undefined;
  const savings = originalPrice ? originalPrice - plan.price : 0;
  const discountLabel =
    plan.discountLabel || (savings > 0 ? `Save ₹${savings.toLocaleString('en-IN')}` : '');

  return { originalPrice, discountLabel };
}
