import api from './api';

export const publicService = {
  async getPlans() {
    const res = await api.get('/api/plans');
    return res.data;
  },

  async getPlanById(idOrSlug) {
    const res = await api.get(`/api/plans/${encodeURIComponent(idOrSlug)}`);
    return res.data;
  },

  async getTrainers() {
    const res = await api.get('/api/trainers');
    return res.data;
  },

  async getGallery() {
    const res = await api.get('/api/gallery');
    return res.data;
  },

  async getPublicSettings() {
    const res = await api.get('/api/settings/public');
    return res.data;
  },

  async getSettingsVersion() {
    const res = await api.get('/api/settings/version');
    return res.data;
  },

  async submitContact(payload) {
    const res = await api.post('/api/contact', payload);
    return res.data;
  },
};
