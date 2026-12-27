import React, { useMemo, useState } from 'react';
import { Clock, Search, Shield } from 'lucide-react';
import { useClinic } from '../../store/ClinicContext';
import { getDoctorQueueSnapshot, getTodayIST } from '../../utils/clinicLogic';

interface LiveTokenTrackerProps {
  compact?: boolean;
  defaultTokenId?: string;
}

/**
 * Privacy-safe patient live token tracker.
 * Never exposes other patients' names, phone numbers, or medical information.
 */
export const LiveTokenTracker: React.FC<LiveTokenTrackerProps> = ({
  compact = false,
  defaultTokenId,
}) => {
  const { state } = useClinic();
  const today = getTodayIST();

  const todayTokens = useMemo(
    () => state.tokens.filter((t) => t.date === today),
    [state.tokens, today]
  );

  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(
    defaultTokenId
      ? todayTokens.find((t) => t.id === defaultTokenId)?.doctorId || 'doc-1'
      : 'doc-1'
  );
  const [tokenQuery, setTokenQuery] = useState<string>(
    defaultTokenId
      ? todayTokens.find((t) => t.id === defaultTokenId)?.tokenLabel || '004'
      : '004'
  );

  const doctor = state.doctors.find((d) => d.id === selectedDoctorId) || state.doctors[0];

  const matchedToken = useMemo(() => {
    const clean = tokenQuery.replace(/[^0-9]/g, '').padStart(3, '0');
    return todayTokens.find((t) => t.doctorId === doctor.id && t.tokenLabel === clean);
  }, [todayTokens, doctor.id, tokenQuery]);

  const snap = useMemo(
    () =>
      getDoctorQueueSnapshot(
        state.tokens,
        doctor.id,
        today,
        doctor.avgConsultMinutes,
        matchedToken?.id
      ),
    [state.tokens, doctor.id, doctor.avgConsultMinutes, today, matchedToken?.id]
  );

  const updatedLabel = matchedToken?.updatedAt
    ? new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(new Date(matchedToken.updatedAt))
    : 'Just now';

  return (
    <div className={compact ? '' : 'max-w-3xl mx-auto'}>
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
              Live Queue & Token Tracker
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              Privacy-safe view: other patients’ personal details are never displayed publicly.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Last updated: {updatedLabel} IST
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="lt-doctor" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Select Doctor
            </label>
            <select
              id="lt-doctor"
              value={selectedDoctorId}
              onChange={(e) => {
                setSelectedDoctorId(e.target.value);
                const firstActive = todayTokens.find((t) => t.doctorId === e.target.value);
                if (firstActive) setTokenQuery(firstActive.tokenLabel);
              }}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
            >
              {state.doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.department})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="lt-token" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Your Token Number
            </label>
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="lt-token"
                type="text"
                value={tokenQuery}
                onChange={(e) => setTokenQuery(e.target.value)}
                placeholder="e.g. 004"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Status Grid */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800/60 p-4">
            <p className="text-xs text-teal-800 dark:text-teal-300">Now Serving</p>
            <p className="mt-1 font-mono text-3xl font-bold text-teal-900 dark:text-teal-200 tabular-nums">
              {snap.nowServing ? snap.nowServing.tokenLabel : '—'}
            </p>
            <p className="text-[11px] text-teal-700 dark:text-teal-400 mt-1">{doctor.room}</p>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Your Token</p>
            <p className="mt-1 font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
              {matchedToken ? matchedToken.tokenLabel : '—'}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 font-medium">
              {matchedToken ? matchedToken.status : 'Not found today'}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Patients Ahead</p>
            <p className="mt-1 font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
              {matchedToken ? snap.patientsAhead : snap.waitingCount}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              {matchedToken ? 'Before your turn' : 'Total waiting'}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Est. Waiting Time</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums flex items-baseline gap-1">
              <span>{matchedToken ? snap.estimatedWaitMinutes : snap.waitingCount * doctor.avgConsultMinutes}</span>
              <span className="text-xs font-normal text-slate-500">min</span>
            </p>
            <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-1 flex items-center gap-1">
              <Clock className="h-3 w-3 shrink-0" />
              Estimate only
            </p>
          </div>
        </div>

        {/* Anonymised Queue Bar */}
        <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2.5">
            Today’s anonymised sequence for {doctor.name}
          </p>
          {snap.dayTokens.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">No tokens issued for this doctor yet today.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {snap.dayTokens.map((t) => {
                const isMine = matchedToken?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTokenQuery(t.tokenLabel)}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-xs tabular-nums transition-colors ${
                      t.status === 'Consulting'
                        ? 'border-teal-700 bg-teal-700 text-white font-bold'
                        : t.status === 'Called'
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 font-semibold'
                        : isMine
                        ? 'border-slate-900 dark:border-white bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold'
                        : t.status === 'Completed'
                        ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 text-slate-400'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    #{t.tokenLabel} · {t.status}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
