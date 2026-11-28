import api from './api';

export const getSponsors = async (status = 'all') => {
  const { data } = await api.get('/sponsors', { params: { status } });
  return data.sponsors;
};

export const getSponsorById = async (id) => {
  const { data } = await api.get(`/sponsors/${id}`);
  return data.sponsor;
};

export const createSponsor = async (payload) => {
  const { data } = await api.post('/sponsors', payload);
  return data.sponsor;
};

export const updateSponsor = async (id, payload) => {
  const { data } = await api.put(`/sponsors/${id}`, payload);
  return data.sponsor;
};

export const updateSponsorStatus = async (id, status) => {
  const { data } = await api.patch(`/sponsors/${id}/status`, { status });
  return data.sponsor;
};
