import api from './api';

export const paymentService = {
  async createOrder(planSlugOrId) {
    const payload = /^[0-9a-fA-F]{24}$/.test(String(planSlugOrId || ''))
      ? { planId: planSlugOrId }
      : { planSlug: String(planSlugOrId || '').toLowerCase() };
    const res = await api.post('/api/payments/create-order', payload);
    return res.data;
  },

  async verifyPayment(payload) {
    const res = await api.post('/api/payments/verify', payload);
    return res.data;
  },

  async markPaymentFailed(payload) {
    const res = await api.post('/api/payments/mark-failed', payload);
    return res.data;
  },

  async getOrderStatus(orderId) {
    const res = await api.get(`/api/payments/status/${encodeURIComponent(orderId)}`);
    return res.data;
  },
};
