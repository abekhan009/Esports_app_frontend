import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp, DollarSign, Users, Calendar,
  ArrowUpRight, PlusCircle, TrendingDown, Award, Target,
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend, LineChart, Line,
} from 'recharts';
import AppLayout from '../components/layout/AppLayout';
import StatCard from '../components/common/StatCard';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import PageHeader from '../components/common/PageHeader';
import { getDashboard, getSponsorProfitLoss, getTeamPerformance } from '../services/reportService';
import { formatPKR, formatDate } from '../utils/format';

const FILTERS = [
  { label: 'Today',      value: 'today' },
  { label: 'This Week',  value: 'week' },
  { label: 'This Month', value: 'month' },
  { label: 'Custom',     value: 'custom' },
];

const PKRTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg p-3 text-sm">
      <p className="font-medium text-slate-700 mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: {formatPKR(p.value)}
        </p>
      ))}
    </div>
  );
};

export default function Dashboard() {
  const [data, setData]       = useState(null);
  const [profitLoss, setProfitLoss] = useState(null);
  const [teamPerf, setTeamPerf] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter]   = useState('month');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate]     = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { filter };
      if (filter === 'custom' && startDate) {
        params.startDate = startDate;
        params.endDate   = endDate || startDate;
        delete params.filter;
      } else if (filter === 'today') {
        const today = new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10);
        params.startDate = today;
        params.endDate   = today;
        delete params.filter;
      }
      const [dashData, plData, perfData] = await Promise.all([
        getDashboard(params),
        getSponsorProfitLoss(params),
        getTeamPerformance(params),
      ]);
      setData(dashData);
      setProfitLoss(plData);
      setTeamPerf(perfData);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [filter, startDate, endDate]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const t  = data?.rangeTotals  || {};
  const td = data?.todayTotals  || {};
  const overall = teamPerf?.overall || {};

  return (
    <AppLayout>
      <PageHeader title="Dashboard" subtitle="Financial overview of all esports sessions">
        <Link
          to="/sessions/add"
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <PlusCircle className="h-4 w-4" /> Add Session
        </Link>
      </PageHeader>

      {/* Filter bar */}
      <div className="mb-6">
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${
                filter === f.value
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        {filter === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <input
              type="date" value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs flex-1 min-w-0"
            />
            <span className="text-slate-400 text-xs">to</span>
            <input
              type="date" value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="border border-slate-300 rounded-lg px-2 py-1.5 text-xs flex-1 min-w-0"
            />
          </div>
        )}
      </div>

      {/* Today Cards */}
      <div className="mb-2">
        <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Today</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard title="Today's Sessions"     value={td.totalSessions    ?? 0}        icon={Calendar}    color="blue"   loading={loading} />
          <StatCard title="Today's Gross Income" value={formatPKR(td.totalGrossIncome)}  icon={DollarSign}  color="green"  loading={loading} />
          <StatCard title="Today's Sponsor Share" value={formatPKR(td.totalSponsorShare)} icon={Users}      color="orange" loading={loading} />
          <StatCard title="Today's Our Earnings"  value={formatPKR(td.totalOurEarnings)}  icon={TrendingUp}  color="teal"  loading={loading} />
        </div>
      </div>

      {/* Period Cards */}
      <div className="mb-2">
        <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
          {filter === 'today' ? 'Today' : filter === 'week' ? 'This Week' : filter === 'month' ? 'This Month' : 'Selected Period'}
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard title="Total Sessions"      value={t.totalSessions    ?? 0}         icon={Calendar}   color="blue"   loading={loading} />
          <StatCard title="Gross Income"        value={formatPKR(t.totalGrossIncome)}   icon={DollarSign} color="green"  loading={loading} />
          <StatCard title="Sponsor Share"       value={formatPKR(t.totalSponsorShare)}  icon={Users}      color="orange" loading={loading} />
          <StatCard title="Our Earnings"        value={formatPKR(t.totalOurEarnings)}   icon={TrendingUp} color="teal"   loading={loading} />
        </div>
      </div>

      {/* Sponsor Breakdown */}
      {!loading && data?.sponsorBreakdown?.length > 0 && (
        <div className="mb-6">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Sponsor Breakdown</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.sponsorBreakdown.map((sp) => (
              <div key={sp.sponsorId} className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-slate-800 text-sm">{sp.sponsorName || 'Unknown'}</h3>
                  <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                    {sp.totalSessions} session{sp.totalSessions !== 1 ? 's' : ''}
                  </span>
                </div>
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Gross Income</span>
                    <span className="font-medium">{formatPKR(sp.totalGrossIncome)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Sponsor Share</span>
                    <span className="font-medium text-orange-600">{formatPKR(sp.totalSponsorShare)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600 border-t pt-1.5">
                    <span className="font-medium">Our Earnings</span>
                    <span className="font-bold text-green-600">{formatPKR(sp.totalOurEarnings)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sponsor Profit/Loss Analysis */}
      {!loading && profitLoss?.profitLoss?.length > 0 && (
        <div className="mb-6">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
            Sponsor Profit/Loss Analysis
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {profitLoss.profitLoss.map((sp) => {
              const isProfit = sp.profitLoss >= 0;
              return (
                <div key={sp.sponsorId} className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-slate-800 text-sm">{sp.sponsorName || 'Unknown'}</h3>
                    <div className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${
                      isProfit ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                    }`}>
                      {isProfit ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                      {isProfit ? 'Profit' : 'Loss'}
                    </div>
                  </div>
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between text-slate-600">
                      <span>Investment</span>
                      <span className="font-medium text-orange-600">{formatPKR(sp.totalInvestment)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Returns</span>
                      <span className="font-medium text-blue-600">{formatPKR(sp.totalReturns)}</span>
                    </div>
                    <div className={`flex justify-between border-t pt-1.5 font-semibold ${
                      isProfit ? 'text-green-700' : 'text-red-600'
                    }`}>
                      <span>Net {isProfit ? 'Profit' : 'Loss'}</span>
                      <span>{isProfit ? '+' : ''}{formatPKR(sp.profitLoss)}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-500 pt-1">
                      <span>ROI</span>
                      <span className={`font-medium ${isProfit ? 'text-green-600' : 'text-red-600'}`}>
                        {sp.roi >= 0 ? '+' : ''}{sp.roi}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Team Performance Metrics */}
      {!loading && teamPerf?.overall && (
        <div className="mb-6">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
            Team Performance Overview
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-1">
                <Award className="h-4 w-4 text-amber-600" />
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Win Rate</p>
              </div>
              <p className="text-base sm:text-xl font-bold text-amber-600">{overall.winRate}%</p>
              <p className="text-xs text-slate-400 mt-0.5">{overall.topFinishes} top-3 finishes</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-1">
                <Target className="h-4 w-4 text-blue-600" />
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Avg Position</p>
              </div>
              <p className="text-base sm:text-xl font-bold text-slate-800">
                {overall.avgPosition ? `${overall.avgPosition}th` : 'N/A'}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">{overall.sessionsWithPosition} ranked</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="h-4 w-4 text-green-600" />
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Total Prizes</p>
              </div>
              <p className="text-base sm:text-xl font-bold text-green-700 break-words">{formatPKR(overall.totalPrizePool)}</p>
              <p className="text-xs text-slate-400 mt-0.5">Prize pool won</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-1">
                <TrendingDown className="h-4 w-4 text-red-600" />
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Total Spent</p>
              </div>
              <p className="text-base sm:text-xl font-bold text-red-600 break-words">{formatPKR(overall.totalSlotCost)}</p>
              <p className="text-xs text-slate-400 mt-0.5">Slot purchases</p>
            </div>
          </div>
          
          {/* Net Profit Summary */}
          <div className={`bg-gradient-to-r ${
            overall.netProfit >= 0 ? 'from-green-50 to-emerald-50' : 'from-red-50 to-orange-50'
          } rounded-xl border ${
            overall.netProfit >= 0 ? 'border-green-100' : 'border-red-100'
          } p-5 flex items-center justify-between`}>
            <div>
              <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
                Team Net {overall.netProfit >= 0 ? 'Profit' : 'Loss'}
              </p>
              <p className={`text-2xl font-bold ${overall.netProfit >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                {overall.netProfit >= 0 ? '+' : ''}{formatPKR(overall.netProfit)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Prize pool ({formatPKR(overall.totalPrizePool)}) − Slot costs ({formatPKR(overall.totalSlotCost)})
              </p>
            </div>
            {overall.netProfit >= 0 ? (
              <TrendingUp className="h-12 w-12 text-green-600 opacity-20" />
            ) : (
              <TrendingDown className="h-12 w-12 text-red-600 opacity-20" />
            )}
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Daily Income Chart */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
          <h2 className="font-semibold text-slate-800 text-sm mb-4">Daily Income (Last 30 Days)</h2>
          {loading ? <LoadingSpinner className="h-48" /> : data?.dailyData?.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={data.dailyData}>
                <defs>
                  <linearGradient id="colorEarnings" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} axisLine={false}
                  tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false}
                  tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
                <Tooltip content={<PKRTooltip />} />
                <Area type="monotone" dataKey="totalOurEarnings" name="Our Earnings"
                  stroke="#2563eb" strokeWidth={2} fill="url(#colorEarnings)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No chart data" message="Sessions will appear here once recorded." />
          )}
        </div>

        {/* Sponsor Bar Chart */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
          <h2 className="font-semibold text-slate-800 text-sm mb-4">Sponsor-wise Earnings</h2>
          {loading ? <LoadingSpinner className="h-48" /> : data?.sponsorBreakdown?.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={data.sponsorBreakdown} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10 }} tickLine={false} axisLine={false}
                  tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
                <YAxis type="category" dataKey="sponsorName" tick={{ fontSize: 10 }} tickLine={false}
                  axisLine={false} width={120} />
                <Tooltip content={<PKRTooltip />} />
                <Bar dataKey="totalOurEarnings" name="Our Earnings" fill="#2563eb" radius={[0, 4, 4, 0]} />
                <Bar dataKey="totalSponsorShare" name="Sponsor Share" fill="#f97316" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No sponsor data" message="Sponsor breakdown will appear after sessions are recorded." />
          )}
        </div>
      </div>

      {/* Team Performance Daily Trend */}
      {!loading && teamPerf?.daily?.length > 0 && (
        <div className="mb-6">
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
            <h2 className="font-semibold text-slate-800 text-sm mb-4">
              Team Performance Trend (Last 30 Days)
            </h2>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={teamPerf.daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} tickLine={false} axisLine={false}
                  tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false}
                  tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
                <Tooltip content={<PKRTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="netProfit" name="Net Profit" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="totalOurEarnings" name="Our Earnings" stroke="#2563eb" strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="totalSlotCost" name="Slot Cost" stroke="#ef4444" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          
          {/* Performance Days Breakdown */}
          <div className="grid sm:grid-cols-3 gap-4 mt-4">
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-100 rounded-xl p-4">
              <p className="text-xs font-semibold text-green-800 uppercase tracking-wide mb-2">Good Days</p>
              <p className="text-2xl font-bold text-green-700">
                {teamPerf.daily.filter(d => d.performance === 'good').length}
              </p>
              <p className="text-xs text-green-600 mt-1">Profitable with wins</p>
            </div>
            <div className="bg-gradient-to-br from-slate-50 to-gray-50 border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-2">Neutral Days</p>
              <p className="text-2xl font-bold text-slate-700">
                {teamPerf.daily.filter(d => d.performance === 'neutral').length}
              </p>
              <p className="text-xs text-slate-500 mt-1">Break-even performance</p>
            </div>
            <div className="bg-gradient-to-br from-red-50 to-orange-50 border border-red-100 rounded-xl p-4">
              <p className="text-xs font-semibold text-red-800 uppercase tracking-wide mb-2">Bad Days</p>
              <p className="text-2xl font-bold text-red-700">
                {teamPerf.daily.filter(d => d.performance === 'bad').length}
              </p>
              <p className="text-xs text-red-600 mt-1">Loss-making sessions</p>
            </div>
          </div>
        </div>
      )}

      {/* Recent Sessions */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800 text-sm">Recent Sessions</h2>
          <Link to="/sessions" className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium">
            View all <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
        {loading ? (
          <LoadingSpinner className="py-10" />
        ) : !data?.recentSessions?.length ? (
          <EmptyState
            title="No sessions yet"
            message="Start by adding your first session."
            action={<Link to="/sessions/add" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">Add Session</Link>}
          />
        ) : (
          <>
            {/* Mobile: card list */}
            <div className="sm:hidden divide-y divide-slate-50">
              {data.recentSessions.map((s) => (
                <div key={s._id} className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500">{formatDate(s.sessionDate)} · #{s.sessionNumber}</span>
                    <span className="text-xs font-semibold text-green-600">{formatPKR(s.ourEarnings)}</span>
                  </div>
                  <p className="text-sm font-medium text-slate-800">{s.sponsor?.name || '—'}</p>
                  <div className="flex gap-3 text-xs text-slate-500">
                    <span>Gross: <span className="text-slate-700 font-medium">{formatPKR(s.grossIncome)}</span></span>
                    <span>Sponsor: <span className="text-orange-600 font-medium">{formatPKR(s.sponsorShare)}</span></span>
                  </div>
                </div>
              ))}
            </div>
            {/* Desktop: table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    {['Date','#','Sponsor','Gross Income','Sponsor Share','Our Earnings'].map((h) => (
                      <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.recentSessions.map((s) => (
                    <tr key={s._id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3 text-slate-700 whitespace-nowrap">{formatDate(s.sessionDate)}</td>
                      <td className="px-5 py-3 text-slate-500">{s.sessionNumber}</td>
                      <td className="px-5 py-3 text-slate-700 font-medium">{s.sponsor?.name || '—'}</td>
                      <td className="px-5 py-3 text-slate-700">{formatPKR(s.grossIncome)}</td>
                      <td className="px-5 py-3 text-orange-600">{formatPKR(s.sponsorShare)}</td>
                      <td className="px-5 py-3 text-green-600 font-semibold">{formatPKR(s.ourEarnings)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}
