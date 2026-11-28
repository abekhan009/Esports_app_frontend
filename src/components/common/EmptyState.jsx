import { Inbox } from 'lucide-react';

export default function EmptyState({ title = 'No data found', message = '', action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <Inbox className="h-12 w-12 text-slate-300 mb-4" />
      <h3 className="text-base font-semibold text-slate-700">{title}</h3>
      {message && <p className="mt-1 text-sm text-slate-500 max-w-sm">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
