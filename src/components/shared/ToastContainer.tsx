import React from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { useClinic } from '../../store/ClinicContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useClinic();
  if (toasts.length === 0) return null;

  return (
    <div
      className="no-print fixed bottom-4 right-4 z-[90] flex flex-col gap-2.5 max-w-sm w-full px-4 sm:px-0 pointer-events-none"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const Icon =
          t.tone === 'success'
            ? CheckCircle2
            : t.tone === 'error'
            ? AlertCircle
            : t.tone === 'warning'
            ? AlertTriangle
            : Info;
        const accent =
          t.tone === 'success'
            ? 'text-emerald-600 dark:text-emerald-400'
            : t.tone === 'error'
            ? 'text-red-600 dark:text-red-400'
            : t.tone === 'warning'
            ? 'text-amber-600 dark:text-amber-400'
            : 'text-teal-700 dark:text-teal-400';

        return (
          <div
            key={t.id}
            className="pointer-events-auto flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 shadow-lg transition-transform duration-200"
          >
            <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${accent}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                {t.title}
              </p>
              {t.description && (
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                  {t.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
