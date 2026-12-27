import React from 'react';
import { X, ChevronLeft, ChevronRight, RotateCcw, ArrowUpRight } from 'lucide-react';
import { TOUR_STEPS } from '../../data/seedData';
import { useClinic } from '../../store/ClinicContext';

export const GuidedTourOverlay: React.FC = () => {
  const { tourActive, tourStep, goToTourStep, stopTour, navigateTo, startTour } = useClinic();
  if (!tourActive) return null;

  const current = TOUR_STEPS[tourStep - 1] || TOUR_STEPS[0];
  const progressPct = Math.round((tourStep / TOUR_STEPS.length) * 100);

  const handleGo = (stepIndex: number) => {
    const next = TOUR_STEPS[stepIndex - 1];
    if (!next) return;
    goToTourStep(stepIndex);
    navigateTo(next.targetView, next.targetSubTab);
  };

  return (
    <aside
      className="no-print fixed bottom-4 left-4 right-4 sm:right-auto sm:w-[420px] z-[80] rounded-xl border border-teal-700/30 dark:border-teal-500/40 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      aria-label="Guided product demonstration tour"
    >
      <div className="h-1 bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full bg-teal-600 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-mono font-medium text-teal-700 dark:text-teal-400">
              Guided Demo · Step {current.step} of {TOUR_STEPS.length}
            </p>
            <h3 className="mt-0.5 text-base font-display font-semibold text-slate-900 dark:text-white">
              {current.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={stopTour}
            aria-label="Close guided tour"
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {current.description}
        </p>

        <div className="mt-3.5 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={tourStep <= 1}
              onClick={() => handleGo(tourStep - 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Back
            </button>
            <button
              type="button"
              onClick={() => navigateTo(current.targetView, current.targetSubTab)}
              className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800 whitespace-nowrap"
            >
              {current.ctaLabel}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {tourStep < TOUR_STEPS.length ? (
              <button
                type="button"
                onClick={() => handleGo(tourStep + 1)}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 dark:bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-white dark:text-slate-900 hover:opacity-90 whitespace-nowrap"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  startTour();
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restart
              </button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};
