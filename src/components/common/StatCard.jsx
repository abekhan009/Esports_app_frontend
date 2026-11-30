import LoadingSpinner from './LoadingSpinner';

export default function StatCard({ title, value, subtitle, icon: Icon, color = 'blue', loading = false }) {
  const colors = {
    blue:   'bg-blue-50   text-blue-600   border-blue-100',
    green:  'bg-green-50  text-green-600  border-green-100',
    orange: 'bg-orange-50 text-orange-600 border-orange-100',
    purple: 'bg-purple-50 text-purple-600 border-purple-100',
    red:    'bg-red-50    text-red-600    border-red-100',
    teal:   'bg-teal-50   text-teal-600   border-teal-100',
  };
  const cls = colors[color] || colors.blue;
  return (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 sm:p-5 flex items-start gap-3 sm:gap-4">
      {Icon && (
        <div className={`p-2 sm:p-2.5 rounded-lg border ${cls} shrink-0`}>
          <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide leading-tight">{title}</p>
        {loading ? (
          <LoadingSpinner size="sm" className="mt-2 justify-start" />
        ) : (
          <p className="mt-1 text-base sm:text-xl font-bold text-slate-800 break-words">{value}</p>
        )}
        {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
      </div>
    </div>
  );
}
