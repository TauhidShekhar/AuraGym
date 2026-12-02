import api from './api';

/**
 * Member portal API client.
 * Endpoints /api/memberships/* and /api/payments/* will be implemented in Phases 7–10.
 * When backend returns 404 (not yet implemented), callers receive an honest unprovisioned/empty state.
 */
async function safeMemberGet(url) {
  try {
    const res = await api.get(url);
    return { available: true, data: res.data?.data ?? null };
  } catch (err) {
    if (err.response?.status === 501) {
      return { available: false, data: null };
    }
    throw err;
  }
}

export const memberService = {
  async getMyMembership() {
    return safeMemberGet('/api/memberships/my');
  },

  async getMembershipHistory() {
    return safeMemberGet('/api/memberships/history');
  },

  async getPaymentHistory() {
    return safeMemberGet('/api/payments/my-history');
  },
};
