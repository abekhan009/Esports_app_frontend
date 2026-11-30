import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import AppLayout from '../../components/layout/AppLayout';
import PageHeader from '../../components/common/PageHeader';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { getSponsors } from '../../services/sponsorService';
import { getSponsorProfitLoss } from '../../services/reportService';
import { formatPKR } from '../../utils/format';

export default function ViewerSponsors() {
  const [sponsors, setSponsors] = useState([]);
  const [profitLoss, setProfitLoss] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    Promise.all([getSponsors('all'), getSponsorProfitLoss({})])
      .then(([spData, plData]) => {
        setSponsors(spData);
        setProfitLoss(plData.profitLoss || []);
      })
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
          {sponsors.map((sp) => {
            const plData = profitLoss.find(p => p.sponsorId === sp._id) || {};
            const isProfit = (plData.profitLoss || 0) >= 0;
            
            return (
              <div
                key={sp._id}
                className={`bg-white rounded-xl border shadow-sm p-5 ${sp.status === 'inactive' ? 'border-slate-200 opacity-70' : 'border-slate-100'}`}
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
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

                {/* Profit/Loss Section - Prominent Display */}
                {plData.totalInvestment !== undefined && (
                  <div className={`mb-4 p-4 rounded-lg border-2 ${
                    isProfit 
                      ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200' 
                      : 'bg-gradient-to-r from-red-50 to-orange-50 border-red-200'
                  }`}>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        {isProfit ? (
                          <TrendingUp className="h-5 w-5 text-green-600" />
                        ) : (
                          <TrendingDown className="h-5 w-5 text-red-600" />
                        )}
                        <h4 className={`font-bold text-sm ${isProfit ? 'text-green-800' : 'text-red-800'}`}>
                          {isProfit ? 'IN PROFIT' : 'IN LOSS'}
                        </h4>
                      </div>
                      <span className={`text-xs px-3 py-1 rounded-full font-semibold ${
                        isProfit ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        ROI: {plData.roi >= 0 ? '+' : ''}{plData.roi}%
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3 mb-2">
                      <div>
                        <p className="text-xs text-slate-600 mb-1">Total Invested (Slot Costs)</p>
                        <p className="text-lg font-bold text-red-700">{formatPKR(plData.totalInvestment || 0)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-600 mb-1">Total Returns ({sp.sponsorPercentage}% Commission)</p>
                        <p className="text-lg font-bold text-green-700">{formatPKR(plData.totalReturns || 0)}</p>
                      </div>
                    </div>
                    
                    <div className={`pt-3 border-t ${isProfit ? 'border-green-200' : 'border-red-200'}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-700">Net {isProfit ? 'Profit' : 'Loss'}:</span>
                        <span className={`text-xl font-bold ${isProfit ? 'text-green-700' : 'text-red-700'}`}>
                          {isProfit ? '+' : ''}{formatPKR(plData.profitLoss || 0)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Sponsor paid {formatPKR(plData.totalInvestment || 0)} for slots and received {formatPKR(plData.totalReturns || 0)} back as their {sp.sponsorPercentage}% commission
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Total Sessions',  value: sp.totalSessions  ?? 0,                  plain: true },
                    { label: 'Gross Income',    value: formatPKR(sp.totalGrossIncome  || 0) },
                    { label: 'Sponsor Commission',   value: formatPKR(sp.totalSponsorShare || 0), color: 'text-orange-600' },
                    { label: 'Our Earnings',    value: formatPKR(sp.totalOurEarnings  || 0), color: 'text-green-600' },
                  ].map((item) => (
                    <div key={item.label} className="bg-slate-50 rounded-lg p-3">
                      <p className="text-xs text-slate-500 mb-0.5">{item.label}</p>
                      <p className={`font-semibold text-sm ${item.color || 'text-slate-800'}`}>{item.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AppLayout>
  );
}
