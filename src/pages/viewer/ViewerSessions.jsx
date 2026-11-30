import { useState, useEffect, useCallback } from 'react';
import { Search, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Building2, Trophy } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { getSessions } from '../../services/sessionService';
import { getSponsors } from '../../services/sponsorService';
import { formatPKR, formatDate } from '../../utils/format';

const posLabel = (pos) => {
  if (!pos) return null;
  const m = { 1:'🥇', 2:'🥈', 3:'🥉' };
  return `${m[pos]||''}${pos}${pos===1?'st':pos===2?'nd':pos===3?'rd':'th'}`;
};

function DetailRow({ session }) {
  const hasSlot   = session.slotOrganisation || session.slotCost > 0;
  const hasResult = session.finishPosition || session.prizePool > 0;
  if (!hasSlot && !hasResult && !session.notes) return null;
  return (
    <tr className="bg-slate-50 border-b border-slate-100">
      <td colSpan={9} className="px-4 py-3">
        <div className="grid sm:grid-cols-3 gap-4 text-sm">
          <div className="flex items-start gap-2">
            <Building2 className="h-4 w-4 text-purple-500 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Slot Purchase</p>
              {hasSlot ? (
                <>
                  {session.slotOrganisation && <p className="text-slate-700 font-medium">{session.slotOrganisation}</p>}
                  {session.slotCost > 0 && <p className="text-red-600 font-medium">{formatPKR(session.slotCost)}</p>}
                </>
              ) : <p className="text-slate-400 italic">Not recorded</p>}
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Trophy className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Tournament Result</p>
              {hasResult ? (
                <>
                  {session.finishPosition && <p className="text-amber-700 font-semibold text-base">{posLabel(session.finishPosition)}</p>}
                  {session.prizePool > 0 && <p className="text-green-600 font-medium">{formatPKR(session.prizePool)} prize</p>}
                </>
              ) : <p className="text-slate-400 italic">Not recorded</p>}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Notes</p>
            <p className="text-slate-600">{session.notes || <span className="italic text-slate-400">None</span>}</p>
          </div>
        </div>
      </td>
    </tr>
  );
}

export default function ViewerSessions() {
  const [sessions, setSessions]       = useState([]);
  const [sponsors, setSponsors]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [pagination, setPagination]   = useState({ total: 0, page: 1, pages: 1 });
  const [expandedRow, setExpandedRow] = useState(null);

  const [filters, setFilters] = useState({
    search: '', sponsor: '', startDate: '', endDate: '', month: '', year: '',
    page: 1, limit: 20, sortBy: 'sessionDate', sortOrder: 'desc',
  });

  useEffect(() => {
    getSponsors('all').then(setSponsors).catch(() => {});
  }, []);

  const fetchSessions = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.search)    params.search    = filters.search;
      if (filters.sponsor)   params.sponsor   = filters.sponsor;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate)   params.endDate   = filters.endDate;
      if (filters.month)     params.month     = filters.month;
      if (filters.year)      params.year      = filters.year;
      params.page = filters.page; params.limit = filters.limit;
      params.sortBy = filters.sortBy; params.sortOrder = filters.sortOrder;
      const data = await getSessions(params);
      setSessions(data.sessions);
      setPagination(data.pagination);
    } catch {}
    finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  const set = (key, value) => setFilters((f) => ({ ...f, [key]: value, page: 1 }));

  const currentYear = new Date().getFullYear();
  const years  = Array.from({ length: 5 }, (_, i) => currentYear - i);
  const months = [
    {v:1,l:'January'},{v:2,l:'February'},{v:3,l:'March'},{v:4,l:'April'},
    {v:5,l:'May'},{v:6,l:'June'},{v:7,l:'July'},{v:8,l:'August'},
    {v:9,l:'September'},{v:10,l:'October'},{v:11,l:'November'},{v:12,l:'December'},
  ];

  return (
    <AppLayout>
      <PageHeader title="Session History" subtitle={`${pagination.total} session${pagination.total !== 1 ? 's' : ''} total — read-only`} />

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input type="text" placeholder="Search sponsor, org, notes…" value={filters.search}
              onChange={(e) => set('search', e.target.value)}
              className="pl-9 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <select value={filters.sponsor} onChange={(e) => set('sponsor', e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="">All Sponsors</option>
            {sponsors.map((sp) => <option key={sp._id} value={sp._id}>{sp.name}</option>)}
          </select>
          <select value={filters.month} onChange={(e) => set('month', e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="">All Months</option>
            {months.map((m) => <option key={m.v} value={m.v}>{m.l}</option>)}
          </select>
          <select value={filters.year} onChange={(e) => set('year', e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="">All Years</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3">
          <input type="date" value={filters.startDate} onChange={(e) => set('startDate', e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <input type="date" value={filters.endDate} onChange={(e) => set('endDate', e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <select value={`${filters.sortBy}-${filters.sortOrder}`}
            onChange={(e) => { const [by,order] = e.target.value.split('-'); setFilters((f) => ({...f,sortBy:by,sortOrder:order,page:1})); }}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="sessionDate-desc">Date (Newest)</option>
            <option value="sessionDate-asc">Date (Oldest)</option>
            <option value="grossIncome-desc">Income (High→Low)</option>
          </select>
          <button onClick={() => setFilters({ search:'',sponsor:'',startDate:'',endDate:'',month:'',year:'',page:1,limit:20,sortBy:'sessionDate',sortOrder:'desc' })}
            className="px-3 py-2 text-sm text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">
            Clear Filters
          </button>
        </div>
      </div>

      {/* Sessions list */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? <LoadingSpinner className="py-16" /> : sessions.length === 0 ? (
          <EmptyState title="No sessions found" message="Try adjusting your filters." />
        ) : (
          <>
            {/* Mobile: card list */}
            <div className="sm:hidden divide-y divide-slate-100">
              {sessions.map((s) => {
                const isExpanded = expandedRow === s._id;
                const hasExtra = s.slotOrganisation || s.slotCost > 0 || s.finishPosition || s.prizePool > 0 || s.notes;
                return (
                  <div key={s._id} className="p-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <p className="text-xs text-slate-500">{formatDate(s.sessionDate)} · #{s.sessionNumber}</p>
                        <p className="font-semibold text-slate-800 text-sm mt-0.5">{s.sponsor?.name || '—'}</p>
                      </div>
                      <span className="text-sm font-bold text-green-600 shrink-0">{formatPKR(s.ourEarnings)}</span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 mb-2">
                      <span>Gross: <span className="font-medium text-slate-700">{formatPKR(s.grossIncome)}</span></span>
                      {s.finishPosition && (
                        <span className={s.finishPosition <= 3 ? 'text-amber-600 font-semibold' : ''}>
                          {posLabel(s.finishPosition)}
                        </span>
                      )}
                      {s.slotOrganisation && <span className="text-purple-600">{s.slotOrganisation}</span>}
                      {s.slotCost > 0 && <span className="text-red-600">Slot: {formatPKR(s.slotCost)}</span>}
                    </div>
                    {hasExtra && (
                      <button
                        onClick={() => setExpandedRow(isExpanded ? null : s._id)}
                        className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700"
                      >
                        {isExpanded ? <><ChevronUp className="h-3.5 w-3.5" /> Less</> : <><ChevronDown className="h-3.5 w-3.5" /> More details</>}
                      </button>
                    )}
                    {isExpanded && (
                      <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5 text-xs">
                        {s.notes && <p className="text-slate-600"><span className="font-medium">Notes:</span> {s.notes}</p>}
                        {s.prizePool > 0 && <p className="text-green-600">Prize pool: {formatPKR(s.prizePool)}</p>}
                        {s.slotCost > 0 && <p className="text-red-600">Slot cost: −{formatPKR(s.slotCost)}</p>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop: full table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-100 bg-slate-50">
                  <tr>
                    <th className="w-8 px-2 py-3" />
                    {['Date','#','Sponsor','Slot From','Slot Cost','Position','Prize Won','Gross Income','Our Earnings'].map((h) => (
                      <th key={h} className="text-left px-3 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((s) => {
                    const exp = expandedRow === s._id;
                    const hasExtra = s.slotOrganisation || s.slotCost > 0 || s.finishPosition || s.prizePool > 0 || s.notes;
                    return [
                      <tr key={s._id} className={`border-b border-slate-50 transition-colors ${exp ? 'bg-indigo-50/40' : 'hover:bg-slate-50'}`}>
                        <td className="px-2 py-3">
                          <button onClick={() => setExpandedRow(exp ? null : s._id)} className="p-1 text-slate-300 hover:text-slate-600 rounded">
                            {exp ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className={`h-3.5 w-3.5 ${hasExtra ? 'text-indigo-400':''}`} />}
                          </button>
                        </td>
                        <td className="px-3 py-3 text-slate-700 whitespace-nowrap">{formatDate(s.sessionDate)}</td>
                        <td className="px-3 py-3 text-slate-500">{s.sessionNumber}</td>
                        <td className="px-3 py-3 font-medium text-slate-800 whitespace-nowrap">{s.sponsor?.name || '—'}</td>
                        <td className="px-3 py-3">
                          {s.slotOrganisation
                            ? <span className="inline-flex items-center gap-1 text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap"><Building2 className="h-3 w-3" />{s.slotOrganisation}</span>
                            : <span className="text-slate-300">—</span>}
                        </td>
                        <td className="px-3 py-3">{s.slotCost > 0 ? <span className="text-red-600 font-medium">{formatPKR(s.slotCost)}</span> : <span className="text-slate-300">—</span>}</td>
                        <td className="px-3 py-3">
                          {s.finishPosition
                            ? <span className={`font-semibold whitespace-nowrap ${s.finishPosition<=3?'text-amber-600':'text-slate-600'}`}>{posLabel(s.finishPosition)}</span>
                            : <span className="text-slate-300">—</span>}
                        </td>
                        <td className="px-3 py-3">{s.prizePool > 0 ? <span className="text-green-600 font-medium">{formatPKR(s.prizePool)}</span> : <span className="text-slate-300">—</span>}</td>
                        <td className="px-3 py-3 text-slate-700 whitespace-nowrap">{formatPKR(s.grossIncome)}</td>
                        <td className="px-3 py-3 text-green-600 font-semibold whitespace-nowrap">{formatPKR(s.ourEarnings)}</td>
                      </tr>,
                      exp && <DetailRow key={`${s._id}-d`} session={s} />,
                    ];
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {pagination.pages > 1 && (
        <div className="flex items-center justify-between mt-4 px-1">
          <p className="text-sm text-slate-500">Page {pagination.page} of {pagination.pages} · {pagination.total} sessions</p>
          <div className="flex gap-2">
            <button onClick={() => set('page', pagination.page - 1)} disabled={pagination.page === 1}
              className="p-2 border border-slate-300 rounded-lg disabled:opacity-40 hover:bg-slate-50"><ChevronLeft className="h-4 w-4" /></button>
            <button onClick={() => set('page', pagination.page + 1)} disabled={pagination.page === pagination.pages}
              className="p-2 border border-slate-300 rounded-lg disabled:opacity-40 hover:bg-slate-50"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
