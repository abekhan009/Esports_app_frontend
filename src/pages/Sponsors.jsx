import { useState, useEffect } from 'react';
import { PlusCircle, Pencil, ToggleLeft, ToggleRight, X, Check, TrendingUp, TrendingDown } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import PageHeader from '../components/common/PageHeader';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { useToast } from '../components/common/Toast';
import { getSponsors, createSponsor, updateSponsor, updateSponsorStatus } from '../services/sponsorService';
import { getSponsorProfitLoss } from '../services/reportService';
import { formatPKR } from '../utils/format';

const EMPTY_FORM = { name: '', sponsorPercentage: '' };

export default function Sponsors() {
  const toast = useToast();
  const [sponsors, setSponsors] = useState([]);
  const [profitLoss, setProfitLoss] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState(null); // null | 'add' | 'edit'
  const [editSponsor, setEditSponsor] = useState(null);
  const [form, setForm]         = useState(EMPTY_FORM);
  const [saving, setSaving]     = useState(false);
  const [toggleConfirm, setToggleConfirm] = useState(null);

  const load = async () => {
    setLoading(true);
    try { 
      const [spData, plData] = await Promise.all([
        getSponsors('all'),
        getSponsorProfitLoss({}),
      ]);
      setSponsors(spData);
      setProfitLoss(plData.profitLoss || []);
    }
    catch { toast('Failed to load sponsors.', 'error'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openAdd = () => { setForm(EMPTY_FORM); setEditSponsor(null); setModal('add'); };
  const openEdit = (sp) => { setForm({ name: sp.name, sponsorPercentage: sp.sponsorPercentage }); setEditSponsor(sp); setModal('edit'); };
  const closeModal = () => { setModal(null); setEditSponsor(null); setForm(EMPTY_FORM); };

  const handleSave = async () => {
    if (!form.name.trim()) { toast('Sponsor name is required.', 'error'); return; }
    const pct = parseFloat(form.sponsorPercentage);
    if (isNaN(pct) || pct < 0 || pct > 100) { toast('Commission must be 0–100.', 'error'); return; }
    setSaving(true);
    try {
      if (modal === 'add') {
        await createSponsor({ name: form.name.trim(), sponsorPercentage: pct });
        toast('Sponsor created.', 'success');
      } else {
        await updateSponsor(editSponsor._id, { name: form.name.trim(), sponsorPercentage: pct });
        toast('Sponsor updated. New percentage applies to future sessions only.', 'success');
      }
      closeModal();
      load();
    } catch (e) {
      toast(e.response?.data?.message || 'Failed to save sponsor.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!toggleConfirm) return;
    const newStatus = toggleConfirm.status === 'active' ? 'inactive' : 'active';
    try {
      await updateSponsorStatus(toggleConfirm._id, newStatus);
      toast(`Sponsor ${newStatus === 'active' ? 'activated' : 'deactivated'}.`, 'success');
      setToggleConfirm(null);
      load();
    } catch (e) {
      toast('Failed to update status.', 'error');
    }
  };

  const ourPct = form.sponsorPercentage !== '' ? (100 - parseFloat(form.sponsorPercentage || 0)).toFixed(2) : '';

  return (
    <AppLayout>
      <PageHeader title="Sponsor Management" subtitle="Manage sponsors and commission percentages">
        <button
          onClick={openAdd}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <PlusCircle className="h-4 w-4" /> Add Sponsor
        </button>
      </PageHeader>

      {loading ? (
        <LoadingSpinner className="mt-20" size="lg" />
      ) : sponsors.length === 0 ? (
        <EmptyState title="No sponsors found" action={<button onClick={openAdd} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">Add Sponsor</button>} />
      ) : (
        <div className="grid gap-4">
          {sponsors.map((sp) => {
            const plData = profitLoss.find(p => p.sponsorId === sp._id) || {};
            const isProfit = (plData.profitLoss || 0) >= 0;
            
            return (
              <div key={sp._id} className={`bg-white rounded-xl border shadow-sm p-5 ${sp.status === 'inactive' ? 'border-slate-200 opacity-70' : 'border-slate-100'}`}>
                <div className="flex flex-wrap items-start gap-4 justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div>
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
                  <div className="flex items-center gap-2">
                    <button onClick={() => openEdit(sp)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Edit">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setToggleConfirm(sp)}
                      className={`p-2 rounded-lg transition-colors ${sp.status === 'active' ? 'text-slate-400 hover:text-orange-600 hover:bg-orange-50' : 'text-slate-400 hover:text-green-600 hover:bg-green-50'}`}
                      title={sp.status === 'active' ? 'Deactivate' : 'Activate'}
                    >
                      {sp.status === 'active' ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
                    </button>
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

                {/* Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Total Sessions',  value: sp.totalSessions, plain: true },
                    { label: 'Gross Income',    value: formatPKR(sp.totalGrossIncome || 0) },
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

      {/* Add/Edit Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={closeModal} />
          <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-semibold text-slate-900 text-lg">{modal === 'add' ? 'Add Sponsor' : 'Edit Sponsor'}</h2>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Sponsor Name *</label>
                <input
                  type="text" value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Codex Esports"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Sponsor Commission % *</label>
                <input
                  type="number" value={form.sponsorPercentage}
                  onChange={(e) => setForm({ ...form, sponsorPercentage: e.target.value })}
                  min="0" max="100" step="0.01"
                  placeholder="e.g. 40"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              {form.sponsorPercentage !== '' && (
                <div className="flex gap-3 text-sm bg-slate-50 rounded-lg p-3">
                  <div className="flex-1 text-center">
                    <p className="text-xs text-slate-500">Sponsor gets</p>
                    <p className="font-bold text-orange-600 text-base">{parseFloat(form.sponsorPercentage || 0).toFixed(2)}%</p>
                  </div>
                  <div className="w-px bg-slate-200" />
                  <div className="flex-1 text-center">
                    <p className="text-xs text-slate-500">We get</p>
                    <p className="font-bold text-green-600 text-base">{ourPct}%</p>
                  </div>
                </div>
              )}
              {modal === 'edit' && (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
                  Changing the percentage only affects new sessions. Historical session records remain unchanged.
                </p>
              )}
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={handleSave} disabled={saving}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium rounded-lg transition-colors"
              >
                {saving ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <Check className="h-4 w-4" />}
                {saving ? 'Saving…' : 'Save'}
              </button>
              <button onClick={closeModal} className="px-4 py-2 text-sm text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">Cancel</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toggleConfirm)}
        title={toggleConfirm?.status === 'active' ? 'Deactivate Sponsor' : 'Activate Sponsor'}
        message={
          toggleConfirm?.status === 'active'
            ? `Deactivating "${toggleConfirm?.name}" will prevent new sessions from using it. Historical records remain unchanged.`
            : `Activate "${toggleConfirm?.name}" to allow new sessions to use it.`
        }
        confirmLabel={toggleConfirm?.status === 'active' ? 'Deactivate' : 'Activate'}
        danger={toggleConfirm?.status === 'active'}
        onConfirm={handleToggleStatus}
        onCancel={() => setToggleConfirm(null)}
      />
    </AppLayout>
  );
}
