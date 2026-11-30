import { useState, useEffect, useCallback } from 'react';
import { FileDown, BarChart2 } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts';
import AppLayout from '../components/layout/AppLayout';
import PageHeader from '../components/common/PageHeader';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import { useToast } from '../components/common/Toast';
import { getMonthlyReport } from '../services/reportService';
import { downloadExport } from '../services/reportService';
import { getSponsors } from '../services/sponsorService';
import { formatPKR, getMonthName } from '../utils/format';

const PKRTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-3 text-sm">
      <p className="font-medium text-slate-700 mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }}>{p.name}: {formatPKR(p.value)}</p>
      ))}
    </div>
  );
};

export default function Reports() {
  const toast = useToast();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear]   = useState(now.getFullYear());
  const [sponsor, setSponsor] = useState('');
  const [data, setData]   = useState(null);
  const [sponsors, setSponsors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');

  useEffect(() => {
    getSponsors('all').then(setSponsors).catch(() => {});
  }, []);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = { month, year };
      if (sponsor) params.sponsor = sponsor;
      const result = await getMonthlyReport(params);
      setData(result);
    } catch {
      toast('Failed to load report.', 'error');
    } finally {
      setLoading(false);
    }
  }, [month, year, sponsor]);

  useEffect(() => { fetchReport(); }, [fetchReport]);

  const handleExport = async (format) => {
    setExporting(format);
    try {
      const params = { month, year };
      if (sponsor) params.sponsor = sponsor;
      await downloadExport(format, params);
      toast(`${format.toUpperCase()} exported successfully.`, 'success');
    } catch {
      toast(`Failed to export ${format.toUpperCase()}.`, 'error');
    } finally {
      setExporting('');
    }
  };

  const currentYear = now.getFullYear();
  const years  = Array.from({ length: 5 }, (_, i) => currentYear - i);
  const months = Array.from({ length: 12 }, (_, i) => ({ v: i + 1, l: getMonthName(i + 1) }));

  const s = data?.summary || {};

  return (
    <AppLayout>
      <PageHeader title="Monthly Reports" subtitle="Detailed income breakdown by month and sponsor">
        <div className="flex flex-wrap gap-2">
          {['csv', 'xlsx', 'pdf'].map((fmt) => (
            <button
              key={fmt}
              onClick={() => handleExport(fmt)}
              disabled={Boolean(exporting)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors text-slate-700"
            >
              {exporting === fmt ? (
                <div className="h-3 w-3 animate-spin rounded-full border-2 border-slate-400 border-t-transparent" />
              ) : (
                <FileDown className="h-3.5 w-3.5" />
              )}
              {fmt.toUpperCase()}
            </button>
          ))}
        </div>
      </PageHeader>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 mb-6">
        <div className="flex flex-wrap gap-3">
          <select
            value={month} onChange={(e) => setMonth(Number(e.target.value))}
            className="flex-1 min-w-[120px] px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {months.map((m) => <option key={m.v} value={m.v}>{m.l}</option>)}
          </select>
          <select
            value={year} onChange={(e) => setYear(Number(e.target.value))}
            className="flex-1 min-w-[100px] px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <select
            value={sponsor} onChange={(e) => setSponsor(e.target.value)}
            className="flex-1 min-w-[140px] px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Sponsors</option>
            {sponsors.map((sp) => <option key={sp._id} value={sp._id}>{sp.name}</option>)}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner className="mt-20" size="lg" />
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Total Sessions',  value: s.totalSessions ?? 0,            plain: true },
              { label: 'Gross Income',    value: formatPKR(s.totalGrossIncome)  },
              { label: 'Sponsor Share',   value: formatPKR(s.totalSponsorShare), color: 'text-orange-600' },
              { label: 'Our Earnings',    value: formatPKR(s.totalOurEarnings),  color: 'text-green-700' },
            ].map((item) => (
              <div key={item.label} className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
                <p className="text-xs text-slate-500 uppercase tracking-wide font-medium mb-1">{item.label}</p>
                <p className={`text-xl font-bold ${item.color || 'text-slate-800'}`}>
                  {item.plain ? item.value : item.value}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">{getMonthName(month)} {year}</p>
              </div>
            ))}
          </div>

          {s.totalSessions === 0 ? (
            <EmptyState title="No sessions for this period" message="Try selecting a different month or year." />
          ) : (
            <>
              {/* Sponsor breakdown */}
              {data?.sponsorBreakdown?.length > 0 && (
                <div className="bg-white rounded-xl border border-slate-100 shadow-sm mb-6">
                  <div className="p-5 border-b border-slate-100">
                    <h2 className="font-semibold text-slate-800">Sponsor-wise Breakdown</h2>
                  </div>
                  {/* Mobile cards */}
                  <div className="sm:hidden divide-y divide-slate-100">
                    {data.sponsorBreakdown.map((sp, i) => (
                      <div key={i} className="p-4 space-y-1.5">
                        <p className="font-semibold text-slate-800">{sp.sponsorName}</p>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span>{sp.sessions} session{sp.sessions !== 1 ? 's' : ''}</span>
                          <span>Gross: <span className="text-slate-700 font-medium">{formatPKR(sp.grossIncome)}</span></span>
                          <span>Sponsor: <span className="text-orange-600 font-medium">{formatPKR(sp.sponsorShare)}</span></span>
                          <span>Ours: <span className="text-green-600 font-semibold">{formatPKR(sp.ourEarnings)}</span></span>
                        </div>
                      </div>
                    ))}
                  </div>
                  {/* Desktop table */}
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 border-b border-slate-100">
                        <tr>
                          {['Sponsor','Sessions','Gross Income','Sponsor Share','Our Earnings'].map((h) => (
                            <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {data.sponsorBreakdown.map((sp, i) => (
                          <tr key={i} className="border-b border-slate-50 hover:bg-slate-50">
                            <td className="px-5 py-3 font-medium text-slate-800">{sp.sponsorName}</td>
                            <td className="px-5 py-3 text-slate-600">{sp.sessions}</td>
                            <td className="px-5 py-3 text-slate-700">{formatPKR(sp.grossIncome)}</td>
                            <td className="px-5 py-3 text-orange-600">{formatPKR(sp.sponsorShare)}</td>
                            <td className="px-5 py-3 text-green-600 font-semibold">{formatPKR(sp.ourEarnings)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Daily breakdown */}
              {data?.dailyBreakdown?.length > 0 && (
                <>
                  <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 mb-6">
                    <h2 className="font-semibold text-slate-800 text-sm mb-4">Daily Income Trend</h2>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={data.dailyBreakdown}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} axisLine={false}
                          tickFormatter={(v) => v.slice(5)} />
                        <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false}
                          tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                        <Tooltip content={<PKRTooltip />} />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar dataKey="ourEarnings" name="Our Earnings" fill="#2563eb" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="sponsorShare" name="Sponsor Share" fill="#f97316" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-100 shadow-sm">
                    <div className="p-5 border-b border-slate-100">
                      <h2 className="font-semibold text-slate-800">Daily Breakdown</h2>
                    </div>
                    {/* Mobile cards */}
                    <div className="sm:hidden divide-y divide-slate-100">
                      {data.dailyBreakdown.map((d) => (
                        <div key={d.date} className="p-4 space-y-1.5">
                          <p className="font-medium text-slate-700 text-sm">{d.date}</p>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                            <span>{d.sessions} session{d.sessions !== 1 ? 's' : ''}</span>
                            <span>Gross: <span className="text-slate-700 font-medium">{formatPKR(d.grossIncome)}</span></span>
                            <span>Sponsor: <span className="text-orange-600 font-medium">{formatPKR(d.sponsorShare)}</span></span>
                            <span>Ours: <span className="text-green-600 font-semibold">{formatPKR(d.ourEarnings)}</span></span>
                          </div>
                        </div>
                      ))}
                    </div>
                    {/* Desktop table */}
                    <div className="hidden sm:block overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 border-b border-slate-100">
                          <tr>
                            {['Date','Sessions','Gross Income','Sponsor Share','Our Earnings'].map((h) => (
                              <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {data.dailyBreakdown.map((d) => (
                            <tr key={d.date} className="border-b border-slate-50 hover:bg-slate-50">
                              <td className="px-5 py-3 text-slate-700 whitespace-nowrap">{d.date}</td>
                              <td className="px-5 py-3 text-slate-600">{d.sessions}</td>
                              <td className="px-5 py-3 text-slate-700">{formatPKR(d.grossIncome)}</td>
                              <td className="px-5 py-3 text-orange-600">{formatPKR(d.sponsorShare)}</td>
                              <td className="px-5 py-3 text-green-600 font-semibold">{formatPKR(d.ourEarnings)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </>
      )}
    </AppLayout>
  );
}
