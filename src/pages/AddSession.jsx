import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Save, ArrowLeft, Calculator, Building2, Trophy, TrendingUp } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import PageHeader from '../components/common/PageHeader';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useToast } from '../components/common/Toast';
import { getSponsors } from '../services/sponsorService';
import { createSession, updateSession, getSessionById, getNextSessionNumber } from '../services/sessionService';
import { getSettings } from '../services/reportService';
import { formatPKR, previewCalculation, todayKarachi, formatDateInput } from '../utils/format';

const POSITIONS = [
  { v: 1,  l: '🥇 1st Place'  },
  { v: 2,  l: '🥈 2nd Place'  },
  { v: 3,  l: '🥉 3rd Place'  },
  { v: 4,  l: '4th Place'    },
  { v: 5,  l: '5th Place'    },
  { v: 6,  l: '6th Place'    },
  { v: 7,  l: '7th Place'    },
  { v: 8,  l: '8th Place'    },
  { v: 9,  l: '9th Place'    },
  { v: 10, l: '10th Place'   },
  { v: 12, l: '12th Place'   },
  { v: 16, l: '16th Place'   },
  { v: 20, l: '20th Place'   },
  { v: 25, l: '25th Place'   },
  { v: 32, l: '32nd Place'   },
];

const posLabel = (pos) => {
  if (!pos) return '—';
  const found = POSITIONS.find((p) => p.v === parseInt(pos));
  return found ? found.l : `${pos}th Place`;
};

const SectionHeader = ({ icon: Icon, title, subtitle, color = 'blue' }) => {
  const palette = {
    blue:   'bg-blue-50   text-blue-700   border-blue-100',
    purple: 'bg-purple-50 text-purple-700 border-purple-100',
    amber:  'bg-amber-50  text-amber-700  border-amber-100',
  };
  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-lg border ${palette[color]} mb-4`}>
      <Icon className="h-4 w-4 shrink-0" />
      <div>
        <p className="font-semibold text-sm">{title}</p>
        {subtitle && <p className="text-xs opacity-80 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
};

const Field = ({ label, hint, required, children }) => (
  <div>
    <label className="block text-sm font-medium text-slate-700 mb-1.5">
      {label}
      {required
        ? <span className="text-red-500 ml-0.5">*</span>
        : <span className="text-slate-400 font-normal text-xs ml-1">(optional)</span>
      }
    </label>
    {children}
    {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
  </div>
);

export default function AddSession() {
  const { id }   = useParams();
  const isEdit   = Boolean(id);
  const navigate = useNavigate();
  const toast    = useToast();
  const submitRef = useRef(false);

  const [sponsors, setSponsors]           = useState([]);
  const [defaultIncome, setDefaultIncome] = useState(1000);
  const [loading, setLoading]             = useState(true);
  const [saving, setSaving]               = useState(false);

  const [form, setForm] = useState({
    sessionDate:      todayKarachi(),
    sessionNumber:    1,
    sponsor:          '',
    // Prize pool and gross income are the SAME value —
    // prize pool won in the tournament IS the gross income recorded.
    prizePool:        1000,
    // Slot purchase
    slotOrganisation: '',
    slotCost:         '',
    // Tournament result
    finishPosition:   '',
    // Notes
    notes:            '',
  });

  const [preview, setPreview] = useState({
    sponsorPct: 0, ourPct: 100, sponsorShare: 0, ourEarnings: 0,
  });

  // ── Init ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const [sps, settings] = await Promise.all([
          getSponsors('active'),
          getSettings(),
        ]);
        setSponsors(sps);
        const defIncome = settings?.defaultSessionIncome ?? 1000;
        setDefaultIncome(defIncome);

        if (isEdit) {
          const session = await getSessionById(id);
          // grossIncome and prizePool are the same value
          const incomeVal = session.grossIncome ?? session.prizePool ?? 0;
          setForm({
            sessionDate:      formatDateInput(session.sessionDate),
            sessionNumber:    session.sessionNumber,
            sponsor:          session.sponsor?._id || session.sponsor,
            prizePool:        incomeVal,
            slotOrganisation: session.slotOrganisation || '',
            slotCost:         session.slotCost > 0 ? session.slotCost : '',
            finishPosition:   session.finishPosition ?? '',
            notes:            session.notes || '',
          });
          setPreview({
            sponsorPct: session.sponsorPercentageSnapshot,
            ourPct:     session.ourPercentageSnapshot,
            ...previewCalculation(incomeVal, session.sponsorPercentageSnapshot),
          });
        } else {
          setForm((f) => ({ ...f, prizePool: defIncome }));
          if (sps.length > 0) {
            const first = sps[0];
            setForm((f) => ({ ...f, sponsor: first._id }));
            setPreview({
              sponsorPct: first.sponsorPercentage,
              ourPct:     first.ourPercentage,
              ...previewCalculation(defIncome, first.sponsorPercentage),
            });
          }
          const nextNum = await getNextSessionNumber(todayKarachi());
          setForm((f) => ({ ...f, sessionNumber: nextNum }));
        }
      } catch {
        toast('Failed to load form data.', 'error');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [id]);

  // ── Live income preview — recalculate whenever sponsor or prize pool changes
  useEffect(() => {
    const sp = sponsors.find((s) => s._id === form.sponsor);
    if (!sp) return;
    // When editing keep the original snapshot percentage for preview
    const pct = isEdit ? preview.sponsorPct : sp.sponsorPercentage;
    setPreview({
      sponsorPct: isEdit ? preview.sponsorPct : sp.sponsorPercentage,
      ourPct:     isEdit ? preview.ourPct     : sp.ourPercentage,
      ...previewCalculation(form.prizePool, pct),
    });
  }, [form.sponsor, form.prizePool, sponsors]);

  // ── Auto session number on date change ───────────────────────────────────
  useEffect(() => {
    if (isEdit) return;
    getNextSessionNumber(form.sessionDate)
      .then((n) => setForm((f) => ({ ...f, sessionNumber: n })))
      .catch(() => {});
  }, [form.sessionDate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitRef.current) return;
    submitRef.current = true;
    setSaving(true);

    try {
      const incomeVal = parseFloat(form.prizePool) || 0;

      const payload = {
        // Basic
        sessionDate:      form.sessionDate,
        sessionNumber:    parseInt(form.sessionNumber),
        sponsor:          form.sponsor,
        // Prize pool = gross income — same value sent as both fields
        grossIncome:      incomeVal,
        prizePool:        incomeVal,
        // Slot purchase
        slotOrganisation: form.slotOrganisation.trim(),
        slotCost:         form.slotCost !== '' ? parseFloat(form.slotCost) : 0,
        // Tournament result
        finishPosition:   form.finishPosition !== '' ? parseInt(form.finishPosition) : null,
        // Notes
        notes:            form.notes,
      };

      if (isEdit) {
        await updateSession(id, payload);
        toast('Session updated successfully.', 'success');
        navigate('/sessions');
      } else {
        await createSession(payload);
        toast('Session saved successfully.', 'success');
        // Reset for next entry — keep date, sponsor, increment session number
        const nextNum = await getNextSessionNumber(form.sessionDate);
        setForm((f) => ({
          ...f,
          sessionNumber:    nextNum,
          prizePool:        defaultIncome,
          slotOrganisation: '',
          slotCost:         '',
          finishPosition:   '',
          notes:            '',
        }));
        navigate('/sessions');
      }
    } catch (err) {
      toast(err.response?.data?.message || 'Failed to save session.', 'error');
    } finally {
      setSaving(false);
      submitRef.current = false;
    }
  };

  if (loading) return <AppLayout><LoadingSpinner className="mt-20" size="lg" /></AppLayout>;

  const selectedSponsor = sponsors.find((s) => s._id === form.sponsor);
  const slotCostNum     = parseFloat(form.slotCost) || 0;
  const netProfit       = (preview.ourEarnings || 0) - slotCostNum;

  return (
    <AppLayout>
      <PageHeader
        title={isEdit ? 'Edit Session' : 'Add Session'}
        subtitle={isEdit ? 'Update session details' : 'Record a new esports session'}
      >
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 px-3 py-2 text-sm text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
      </PageHeader>

      <div className="grid lg:grid-cols-3 gap-6">

        {/* ── FORM ─────────────────────────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-5">

            {/* ── SECTION 1: Session Details ──────────────────────────── */}
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
              <SectionHeader
                icon={TrendingUp}
                title="Session Details"
                subtitle="Date, session number and sponsor"
                color="blue"
              />
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Session Date" required>
                  <input
                    type="date" name="sessionDate" value={form.sessionDate}
                    onChange={handleChange} required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </Field>
                <Field label="Session Number" required hint="Auto-suggested for the selected date">
                  <input
                    type="number" name="sessionNumber" value={form.sessionNumber}
                    onChange={handleChange} min="1" required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </Field>
              </div>
              <div className="mt-4">
                <Field label="Sponsor" required>
                  <select
                    name="sponsor" value={form.sponsor}
                    onChange={handleChange} required
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">— Select Sponsor —</option>
                    {sponsors.map((sp) => (
                      <option key={sp._id} value={sp._id}>
                        {sp.name} ({sp.sponsorPercentage}% commission)
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </div>

            {/* ── SECTION 2: Slot Purchase ────────────────────────────── */}
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
              <SectionHeader
                icon={Building2}
                title="Slot Purchase"
                subtitle="Organisation you bought the tournament slot from, and how much it cost"
                color="purple"
              />
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Organisation Name" hint="Who sold you the slot">
                  <input
                    type="text" name="slotOrganisation" value={form.slotOrganisation}
                    onChange={handleChange} maxLength={150}
                    placeholder="e.g. ESL, PUBG Corp, Garena…"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </Field>
                <Field label="Slot Cost (PKR)" hint="Amount paid to buy this tournament slot">
                  <input
                    type="number" name="slotCost" value={form.slotCost}
                    onChange={handleChange} min="0" step="0.01"
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </Field>
              </div>
            </div>

            {/* ── SECTION 3: Tournament Result ────────────────────────── */}
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
              <SectionHeader
                icon={Trophy}
                title="Tournament Result"
                subtitle="Finishing position and prize pool — prize pool is also your gross income"
                color="amber"
              />
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Finishing Position" hint="Where you placed in this tournament">
                  <select
                    name="finishPosition" value={form.finishPosition}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="">— Select Position —</option>
                    {POSITIONS.map((p) => (
                      <option key={p.v} value={p.v}>{p.l}</option>
                    ))}
                  </select>
                </Field>

                {/* Prize Pool = Gross Income — single unified field */}
                <Field
                  label="Prize Pool / Gross Income (PKR)"
                  required
                  hint="Prize money won — this is also the gross income used for sponsor calculations"
                >
                  <input
                    type="number" name="prizePool" value={form.prizePool}
                    onChange={handleChange} min="0" step="0.01" required
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-amber-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 bg-amber-50/30"
                  />
                </Field>
              </div>

              {/* Visual link explaining the relationship */}
              <div className="mt-3 flex items-center gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                <Trophy className="h-3.5 w-3.5 shrink-0" />
                Prize Pool entered above = Gross Income used for sponsor commission calculation.
                {form.prizePool > 0 && selectedSponsor && (
                  <span className="ml-auto font-medium whitespace-nowrap">
                    {formatPKR(form.prizePool)} gross
                  </span>
                )}
              </div>
            </div>

            {/* ── SECTION 4: Notes ────────────────────────────────────── */}
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
              <Field label="Notes">
                <textarea
                  name="notes" value={form.notes} onChange={handleChange}
                  rows={3} maxLength={500}
                  placeholder="Any additional notes about this session…"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </Field>
            </div>

            {/* ── ACTIONS ─────────────────────────────────────────────── */}
            <div className="flex gap-3">
              <button
                type="submit" disabled={saving || !form.sponsor}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium rounded-lg transition-colors"
              >
                {saving
                  ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  : <Save className="h-4 w-4" />
                }
                {saving ? 'Saving…' : isEdit ? 'Update Session' : 'Save Session'}
              </button>
              <button
                type="button" onClick={() => navigate(-1)}
                className="px-4 py-2.5 text-sm text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>

        {/* ── SUMMARY PANEL ────────────────────────────────────────────── */}
        <div className="space-y-4">

          {/* Income breakdown */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-3">
              <Calculator className="h-4 w-4 text-blue-600" />
              <h3 className="font-semibold text-slate-800 text-sm">Income Breakdown</h3>
            </div>
            <p className="text-xs text-slate-400 mb-3">Preview — backend calculates final values.</p>

            {selectedSponsor ? (
              <div className="space-y-0 text-sm">
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Sponsor</span>
                  <span className="font-medium text-slate-800 text-right truncate max-w-[140px]">{selectedSponsor.name}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Prize Pool / Gross</span>
                  <span className="font-medium text-slate-800">{formatPKR(form.prizePool || 0)}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">Sponsor {preview.sponsorPct}%</span>
                  <span className="font-medium text-orange-600">− {formatPKR(preview.sponsorShare)}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="font-medium text-green-800">Our Earnings</span>
                  <span className="font-bold text-green-700">{formatPKR(preview.ourEarnings)}</span>
                </div>
                {slotCostNum > 0 && (
                  <div className="flex justify-between py-2 border-b border-slate-100">
                    <span className="text-slate-500">Slot Cost</span>
                    <span className="font-medium text-red-600">− {formatPKR(slotCostNum)}</span>
                  </div>
                )}
                {slotCostNum > 0 && (
                  <div className="flex justify-between py-2 bg-slate-50 rounded-lg px-2 mt-1">
                    <span className="font-semibold text-slate-700">Net Profit</span>
                    <span className={`font-bold text-base ${netProfit >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                      {formatPKR(netProfit)}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-400 text-center py-4">Select a sponsor to see breakdown.</p>
            )}
          </div>

          {/* Slot / Position summary */}
          {(form.slotOrganisation || form.slotCost || form.finishPosition) && (
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5 space-y-3 text-sm">
              <h3 className="font-semibold text-slate-800 text-sm">Session Info</h3>
              {form.slotOrganisation && (
                <div className="flex items-center gap-2 text-slate-600">
                  <Building2 className="h-4 w-4 text-purple-500 shrink-0" />
                  <span>Slot from <strong className="text-slate-800">{form.slotOrganisation}</strong></span>
                </div>
              )}
              {form.slotCost !== '' && (
                <div className="flex items-center gap-2 text-slate-600">
                  <span className="h-4 w-4 text-center text-xs text-red-500 font-bold shrink-0">₨</span>
                  <span>Slot cost: <strong className="text-red-600">{formatPKR(parseFloat(form.slotCost) || 0)}</strong></span>
                </div>
              )}
              {form.finishPosition && (
                <div className="flex items-center gap-2 text-slate-600">
                  <Trophy className="h-4 w-4 text-amber-500 shrink-0" />
                  <span>Finished: <strong className="text-amber-700">{posLabel(form.finishPosition)}</strong></span>
                </div>
              )}
            </div>
          )}

          {!isEdit && (
            <div className="bg-blue-50 rounded-xl border border-blue-100 p-4 text-xs text-blue-700 leading-relaxed">
              <strong>Note:</strong> Prize Pool and Gross Income are the same value — the prize money you win is what gets split between you and the sponsor.
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
