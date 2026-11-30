import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, Pencil, Trash2, PlusCircle,
  ChevronLeft, ChevronRight, ChevronDown, ChevronUp,
  Building2, Trophy,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import PageHeader from '../components/common/PageHeader';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { useToast } from '../components/common/Toast';
import { getSessions, deleteSession } from '../services/sessionService';
import { getSponsors } from '../services/sponsorService';
import { formatPKR, formatDate } from '../utils/format';

const positionLabel = (pos) => {
  if (!pos) return null;
  const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };
  return `${medals[pos] || ''}${pos}${pos === 1 ? 'st' : pos === 2 ? 'nd' : pos === 3 ? 'rd' : 'th'}`;
};

// Expandable detail row shown when a row is expanded
function SessionDetailRow({ session }) {
  const hasSlot   = session.slotOrganisation || session.slotCost > 0;
  const hasResult = session.finishPosition || session.prizePool > 0;
  if (!hasSlot && !hasResult && !session.notes) return null;

  return (
    <tr className="bg-slate-50 border-b border-slate-100">
      <td colSpan={10} className="px-4 py-3">
        <div className="grid sm:grid-cols-3 gap-4 text-sm">
          {/* Slot info */}
          <div className="flex items-start gap-2">
            <Building2 className="h-4 w-4 text-purple-500 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Slot Purchase</p>
              {hasSlot ? (
                <>
                  {session.slotOrganisation && (
                    <p className="text-slate-700 font-medium">{session.slotOrganisation}</p>
                  )}
                  {session.slotCost > 0 && (
                    <p className="text-red-600 font-medium">{formatPKR(session.slotCost)}</p>
                  )}
                </>
              ) : (
                <p className="text-slate-400 italic">Not recorded</p>
              )}
            </div>
          </div>

          {/* Result */}
          <div className="flex items-start gap-2">
            <Trophy className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Tournament Result</p>
              {hasResult ? (
                <>
                  {session.finishPosition && (
                    <p className="text-amber-700 font-semibold text-base">{positionLabel(session.finishPosition)}</p>
                  )}
                  {session.prizePool > 0 && (
                    <p className="text-green-600 font-medium">{formatPKR(session.prizePool)} prize</p>
                  )}
                </>
              ) : (
                <p className="text-slate-400 italic">Not recorded</p>
              )}
            </div>
          </div>

          {/* Notes */}
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">Notes</p>
            <p className="text-slate-600">{session.notes || <span className="italic text-slate-400">None</span>}</p>
          </div>
        </div>

        {/* Net profit line if slot/prize data exists */}
        {(hasSlot || hasResult) && (
          <div className="mt-3 pt-3 border-t border-slate-200 flex items-center gap-6 text-sm flex-wrap">
            <span className="text-slate-500">
              Sponsor earnings: <strong className="text-green-600">{formatPKR(session.ourEarnings)}</strong>
            </span>
            {session.prizePool > 0 && (
              <span className="text-slate-500">
                Prize pool: <strong className="text-green-600">+{formatPKR(session.prizePool)}</strong>
              </span>
            )}
            {session.slotCost > 0 && (
              <span className="text-slate-500">
                Slot cost: <strong className="text-red-600">−{formatPKR(session.slotCost)}</strong>
              </span>
            )}
            <span className="text-slate-500">
              Net profit:{' '}
              <strong className={
                (session.ourEarnings + (session.prizePool || 0) - (session.slotCost || 0)) >= 0
                  ? 'text-green-700' : 'text-red-600'
              }>
                {formatPKR(session.ourEarnings + (session.prizePool || 0) - (session.slotCost || 0))}
              </strong>
            </span>
          </div>
        )}
      </td>
    </tr>
  );
}

export default function Sessions() {
  const navigate = useNavigate();
  const toast    = useToast();

  const [sessions, setSessions]       = useState([]);
  const [sponsors, setSponsors]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [pagination, setPagination]   = useState({ total: 0, page: 1, pages: 1 });
  const [deleteId, setDeleteId]       = useState(null);
  const [deleting, setDeleting]       = useState(false);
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
      params.page      = filters.page;
      params.limit     = filters.limit;
      params.sortBy    = filters.sortBy;
      params.sortOrder = filters.sortOrder;
      const data = await getSessions(params);
      setSessions(data.sessions);
      setPagination(data.pagination);
    } catch {
      toast('Failed to load sessions.', 'error');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  const handleFilterChange = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value, page: 1 }));
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await deleteSession(deleteId);
      toast('Session deleted.', 'success');
      setDeleteId(null);
      fetchSessions();
    } catch (e) {
      toast(e.response?.data?.message || 'Failed to delete session.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const toggleRow = (id) => setExpandedRow((prev) => (prev === id ? null : id));

  const currentYear = new Date().getFullYear();
  const years  = Array.from({ length: 5 }, (_, i) => currentYear - i);
  const months = [
    { v: 1, l: 'January' }, { v: 2, l: 'February' }, { v: 3, l: 'March' },
    { v: 4, l: 'April' }, { v: 5, l: 'May' }, { v: 6, l: 'June' },
    { v: 7, l: 'July' }, { v: 8, l: 'August' }, { v: 9, l: 'September' },
    { v: 10, l: 'October' }, { v: 11, l: 'November' }, { v: 12, l: 'December' },
  ];

  return (
    <AppLayout>
      <PageHeader
        title="Session History"
        subtitle={`${pagination.total} session${pagination.total !== 1 ? 's' : ''} total`}
      >
        <Link
          to="/sessions/add"
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <PlusCircle className="h-4 w-4" /> Add Session
        </Link>
      </PageHeader>

      {/* ── Filters ── */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text" placeholder="Search sponsor, org, notes…"
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              className="pl-9 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={filters.sponsor} onChange={(e) => handleFilterChange('sponsor', e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Sponsors</option>
            {sponsors.map((sp) => <option key={sp._id} value={sp._id}>{sp.name}</option>)}
          </select>
          <select
            value={filters.month} onChange={(e) => handleFilterChange('month', e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Months</option>
            {months.map((m) => <option key={m.v} value={m.v}>{m.l}</option>)}
          </select>
          <select
            value={filters.year} onChange={(e) => handleFilterChange('year', e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Years</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3">
          <input
            type="date" value={filters.startDate}
            onChange={(e) => handleFilterChange('startDate', e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="date" value={filters.endDate}
            onChange={(e) => handleFilterChange('endDate', e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={`${filters.sortBy}-${filters.sortOrder}`}
            onChange={(e) => {
              const [by, order] = e.target.value.split('-');
              setFilters((f) => ({ ...f, sortBy: by, sortOrder: order, page: 1 }));
            }}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="sessionDate-desc">Date (Newest)</option>
            <option value="sessionDate-asc">Date (Oldest)</option>
            <option value="grossIncome-desc">Income (High→Low)</option>
            <option value="grossIncome-asc">Income (Low→High)</option>
            <option value="prizePool-desc">Prize (High→Low)</option>
            <option value="slotCost-desc">Slot Cost (High→Low)</option>
          </select>
          <button
            onClick={() => setFilters({ search:'', sponsor:'', startDate:'', endDate:'', month:'', year:'', page:1, limit:20, sortBy:'sessionDate', sortOrder:'desc' })}
            className="px-3 py-2 text-sm text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <LoadingSpinner className="py-16" />
        ) : sessions.length === 0 ? (
          <EmptyState
            title="No sessions found"
            message="Try adjusting your filters or add a new session."
            action={
              <Link to="/sessions/add" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
                Add Session
              </Link>
            }
          />
        ) : (
          <>
            {/* Mobile: card list */}
            <div className="sm:hidden divide-y divide-slate-100">
              {sessions.map((s) => {
                const isExpanded = expandedRow === s._id;
                return (
                  <div key={s._id} className="p-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <p className="text-xs text-slate-500">{formatDate(s.sessionDate)} · #{s.sessionNumber}</p>
                        <p className="font-semibold text-slate-800 text-sm mt-0.5">{s.sponsor?.name || '—'}</p>
                      </div>
                      <span className="text-sm font-bold text-green-600 shrink-0">{formatPKR(s.ourEarnings)}</span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 mb-3">
                      <span>Gross: <span className="font-medium text-slate-700">{formatPKR(s.grossIncome)}</span></span>
                      {s.finishPosition && (
                        <span className={s.finishPosition <= 3 ? 'text-amber-600 font-semibold' : ''}>
                          {positionLabel(s.finishPosition)}
                        </span>
                      )}
                      {s.slotOrganisation && (
                        <span className="text-purple-600">{s.slotOrganisation}</span>
                      )}
                      {s.slotCost > 0 && (
                        <span className="text-red-600">Slot: {formatPKR(s.slotCost)}</span>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex gap-2">
                        <button
                          onClick={() => navigate(`/sessions/edit/${s._id}`)}
                          className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-blue-600 bg-blue-50 rounded-lg font-medium"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button
                          onClick={() => setDeleteId(s._id)}
                          className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-red-600 bg-red-50 rounded-lg font-medium"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </div>
                      {(s.slotOrganisation || s.slotCost > 0 || s.finishPosition || s.prizePool > 0 || s.notes) && (
                        <button
                          onClick={() => toggleRow(s._id)}
                          className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700"
                        >
                          {isExpanded ? <><ChevronUp className="h-3.5 w-3.5" /> Less</> : <><ChevronDown className="h-3.5 w-3.5" /> More</>}
                        </button>
                      )}
                    </div>
                    {isExpanded && (
                      <div className="mt-3 pt-3 border-t border-slate-100 space-y-2 text-xs">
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
                    {[
                      'Date', '#', 'Sponsor', 'Slot From', 'Slot Cost',
                      'Position', 'Prize Won', 'Gross Income', 'Our Earnings', 'Actions',
                    ].map((h) => (
                      <th
                        key={h}
                        className="text-left px-3 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((s) => {
                    const isExpanded = expandedRow === s._id;
                    const hasExtra   = s.slotOrganisation || s.slotCost > 0 || s.finishPosition || s.prizePool > 0 || s.notes;
                    return [
                      <tr
                        key={s._id}
                        className={`border-b border-slate-50 transition-colors ${isExpanded ? 'bg-blue-50/40' : 'hover:bg-slate-50'}`}
                      >
                        {/* Expand toggle */}
                        <td className="px-2 py-3">
                          <button
                            onClick={() => toggleRow(s._id)}
                            title={isExpanded ? 'Collapse' : 'Expand details'}
                            className="p-1 text-slate-300 hover:text-slate-600 transition-colors rounded"
                          >
                            {isExpanded
                              ? <ChevronUp className="h-3.5 w-3.5" />
                              : <ChevronDown className={`h-3.5 w-3.5 ${hasExtra ? 'text-blue-400' : ''}`} />
                            }
                          </button>
                        </td>

                        <td className="px-3 py-3 text-slate-700 whitespace-nowrap">{formatDate(s.sessionDate)}</td>
                        <td className="px-3 py-3 text-slate-500">{s.sessionNumber}</td>
                        <td className="px-3 py-3 font-medium text-slate-800 whitespace-nowrap">{s.sponsor?.name || '—'}</td>

                        <td className="px-3 py-3">
                          {s.slotOrganisation ? (
                            <span className="inline-flex items-center gap-1 text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap">
                              <Building2 className="h-3 w-3" />
                              {s.slotOrganisation}
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>

                        <td className="px-3 py-3">
                          {s.slotCost > 0
                            ? <span className="text-red-600 font-medium">{formatPKR(s.slotCost)}</span>
                            : <span className="text-slate-300">—</span>
                          }
                        </td>

                        <td className="px-3 py-3">
                          {s.finishPosition ? (
                            <span className={`font-semibold whitespace-nowrap ${s.finishPosition <= 3 ? 'text-amber-600' : 'text-slate-600'}`}>
                              {positionLabel(s.finishPosition)}
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>

                        <td className="px-3 py-3">
                          {s.prizePool > 0
                            ? <span className="text-green-600 font-medium">{formatPKR(s.prizePool)}</span>
                            : <span className="text-slate-300">—</span>
                          }
                        </td>

                        <td className="px-3 py-3 text-slate-700 whitespace-nowrap">{formatPKR(s.grossIncome)}</td>
                        <td className="px-3 py-3 text-green-600 font-semibold whitespace-nowrap">{formatPKR(s.ourEarnings)}</td>

                        <td className="px-3 py-3">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => navigate(`/sessions/edit/${s._id}`)}
                              className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                              title="Edit"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => setDeleteId(s._id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>,

                      isExpanded && <SessionDetailRow key={`${s._id}-detail`} session={s} />,
                    ];
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* ── Pagination ── */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-between mt-4 px-1">
          <p className="text-sm text-slate-500">
            Page {pagination.page} of {pagination.pages} · {pagination.total} sessions
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => handleFilterChange('page', pagination.page - 1)}
              disabled={pagination.page === 1}
              className="p-2 border border-slate-300 rounded-lg disabled:opacity-40 hover:bg-slate-50 transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => handleFilterChange('page', pagination.page + 1)}
              disabled={pagination.page === pagination.pages}
              className="p-2 border border-slate-300 rounded-lg disabled:opacity-40 hover:bg-slate-50 transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete Session"
        message="This will permanently delete this session. All dashboard totals and reports will update automatically."
        confirmLabel={deleting ? 'Deleting…' : 'Delete'}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </AppLayout>
  );
}
