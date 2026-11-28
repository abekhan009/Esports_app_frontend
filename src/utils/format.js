/**
 * Client-side formatting helpers.
 * Calculations are always done on the backend — these only format for display.
 */

export const formatPKR = (amount) => {
  const n = typeof amount === 'number' ? amount : parseFloat(amount) || 0;
  return `Rs. ${n.toLocaleString('en-PK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-PK', {
    year: 'numeric', month: 'short', day: '2-digit',
    timeZone: 'Asia/Karachi',
  });
};

export const formatDateInput = (dateStr) => {
  // Returns YYYY-MM-DD for <input type="date">
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const shifted = new Date(d.getTime() + 5 * 60 * 60 * 1000); // UTC+5
  return shifted.toISOString().slice(0, 10);
};

export const todayKarachi = () => {
  const now = new Date(Date.now() + 5 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 10);
};

export const getMonthName = (m) =>
  ['January','February','March','April','May','June',
   'July','August','September','October','November','December'][(m || 1) - 1];

/** Preview-only: mirrors the backend calculation. Backend is authoritative. */
export const previewCalculation = (grossIncome, sponsorPct) => {
  const g = parseFloat(grossIncome) || 0;
  const p = parseFloat(sponsorPct)  || 0;
  if (g < 0 || p < 0 || p > 100) return { sponsorShare: 0, ourEarnings: 0 };
  const sponsorShare = Math.round((g * p / 100) * 100) / 100;
  const ourEarnings  = Math.round((g - sponsorShare) * 100) / 100;
  return { sponsorShare, ourEarnings };
};
