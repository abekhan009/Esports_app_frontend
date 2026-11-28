import api from './api';

export const getSessions = async (params = {}) => {
  const { data } = await api.get('/sessions', { params });
  return data; // { sessions, pagination }
};

export const getSessionById = async (id) => {
  const { data } = await api.get(`/sessions/${id}`);
  return data.session;
};

export const getNextSessionNumber = async (date) => {
  const { data } = await api.get('/sessions/next-number', { params: { date } });
  return data.nextNumber;
};

export const createSession = async (payload) => {
  const { data } = await api.post('/sessions', payload);
  return data.session;
};

export const updateSession = async (id, payload) => {
  const { data } = await api.put(`/sessions/${id}`, payload);
  return data.session;
};

export const deleteSession = async (id) => {
  const { data } = await api.delete(`/sessions/${id}`);
  return data;
};
