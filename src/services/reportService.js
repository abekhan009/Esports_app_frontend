import api from './api';

export const getDashboard = async (params = {}) => {
  const { data } = await api.get('/reports/dashboard', { params });
  return data;
};

export const getMonthlyReport = async (params = {}) => {
  const { data } = await api.get('/reports/monthly', { params });
  return data;
};

export const getSponsorReport = async (id, params = {}) => {
  const { data } = await api.get(`/reports/sponsor/${id}`, { params });
  return data;
};

export const getSponsorProfitLoss = async (params = {}) => {
  const { data } = await api.get('/reports/sponsor-profit-loss', { params });
  return data;
};

export const getTeamPerformance = async (params = {}) => {
  const { data } = await api.get('/reports/team-performance', { params });
  return data;
};

export const getSettings = async () => {
  const { data } = await api.get('/settings');
  return data.settings;
};

export const updateSettings = async (payload) => {
  const { data } = await api.put('/settings', payload);
  return data.settings;
};

// Export downloads — open as file download in browser
export const getExportURL = (format, params = {}) => {
  const base = import.meta.env.VITE_API_URL || '/api';
  const q = new URLSearchParams(params).toString();
  return `${base}/export/${format}${q ? '?' + q : ''}`;
};

export const downloadExport = async (format, params = {}) => {
  const { data, headers } = await api.get(`/export/${format}`, {
    params,
    responseType: 'blob',
  });
  const disposition = headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/);
  const filename = match ? match[1] : `report.${format}`;
  const url  = window.URL.createObjectURL(new Blob([data]));
  const link = document.createElement('a');
  link.href  = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};
