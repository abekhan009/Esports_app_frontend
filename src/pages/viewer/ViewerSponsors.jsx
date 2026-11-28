import { useState, useEffect } from 'react';
import AppLayout from '../../components/layout/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { getSponsors } from '../../services/sponsorService';
import { formatPKR } from '../../utils/format';

export default function ViewerSponsors() {
  const [sponsors, setSponsors] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    getSponsors('all')
      .then(setSponsors)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <AppLayout><LoadingSpinner className="mt-20" size="lg" /></AppLayout>;

  return (
    <AppLayout>
      <PageHeader title="Sponsors" subtitle="Sponsor information and performance — read-only" />

      {sponsors.length === 0 ? (
        <EmptyState title="No sponsors found" />
      ) : (
        <div className="grid gap-4">
          {sponsors.map((sp) => (
            <div
              key={sp._id}
              className={`bg-white rounded-xl border shadow-sm p-5 ${sp.status === 'inactive' ? 'border-slate-200 opacity-70' : 'border-slate-100'}`}
            >
              <div className="flex items-center gap-3 mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{sp.name}</h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${sp.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                      {sp.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Commission: <strong>{sp.sponsorPercentage}%</strong> · Our share: <strong>{sp.ourPercentage}%</strong>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Total Sessions',  value: sp.totalSessions  ?? 0,                  plain: true },
                  { label: 'Gross Income',    value: formatPKR(sp.totalGrossIncome  || 0) },
                  { label: 'Sponsor Share',   value: formatPKR(sp.totalSponsorShare || 0), color: 'text-orange-600' },
                  { label: 'Our Earnings',    value: formatPKR(sp.totalOurEarnings  || 0), color: 'text-green-600' },
                ].map((item) => (
                  <div key={item.label} className="bg-slate-50 rounded-lg p-3">
                    <p className="text-xs text-slate-500 mb-0.5">{item.label}</p>
                    <p className={`font-semibold text-sm ${item.color || 'text-slate-800'}`}>{item.value}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
