import api from './api';

export const login = async (email, password) => {
  const { data } = await api.post('/auth/login', { email, password });
  return data; // { token, user }
};

export const getMe = async () => {
  const { data } = await api.get('/auth/me');
  return data.user;
};

export const changePassword = async (currentPassword, newPassword) => {
  const { data } = await api.post('/auth/change-password', { currentPassword, newPassword });
  return data;
};
