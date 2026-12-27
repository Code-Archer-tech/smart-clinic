import React, { useState } from 'react';
import {
  Sun,
  Moon,
  RotateCcw,
  Compass,
  Globe,
  Monitor,
  ChevronDown,
  Home,
} from 'lucide-react';
import { useClinic } from '../../store/ClinicContext';
import type { DemoRole } from '../../types';
import { ConfirmDialog } from './ConfirmDialog';

const ROLE_OPTIONS: { role: DemoRole; label: string }[] = [
  { role: 'admin', label: 'Administrator' },
  { role: 'receptionist', label: 'Receptionist' },
  { role: 'doctor', label: 'Doctor' },
  { role: 'editor', label: 'Content Editor' },
  { role: 'patient', label: 'Patient' },
  { role: 'display', label: 'TV Display' },
];

export const DemoTopBar: React.FC = () => {
  const {
    view,
    role,
    darkMode,
    toggleDarkMode,
    enterDemoRole,
    navigateTo,
    resetDemoData,
    startTour,
  } = useClinic();
  const [confirmReset, setConfirmReset] = useState(false);

  // Waiting room display runs fullscreen without demo chrome
  if (view === 'display') return null;

  return (
    <>
      <div className="no-print sticky top-0 z-50 border-b border-slate-200 dark:border-slate-800 bg-slate-900 text-slate-100">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-1.5 text-xs">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono font-semibold tracking-wide text-emerald-300 whitespace-nowrap shrink-0">
              DEMO MODE · Synthetic Data
            </span>
            <span className="hidden lg:inline text-slate-400 whitespace-nowrap">
              Nexus Polyclinic · Synthetic demonstration data only
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('landing')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Demo Home</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('public', 'home')}
              className="hidden md:inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clinic Website</span>
            </button>

            <button
              type="button"
              onClick={() => enterDemoRole('display')}
              className="hidden xl:inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
              <span>TV Screen</span>
            </button>

            <div className="relative">
              <label htmlFor="demo-role-switcher" className="sr-only">
                Switch demo role
              </label>
              <select
                id="demo-role-switcher"
                value={view === 'public' || view === 'landing' ? '' : role || ''}
                onChange={(e) => {
                  const val = e.target.value as DemoRole;
                  if (val) enterDemoRole(val);
                }}
                className="appearance-none rounded-md border border-slate-700 bg-slate-800 pl-2.5 pr-7 py-1 text-xs font-medium text-white hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer"
              >
                <option value="" disabled>
                  Switch Role…
                </option>
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt.role} value={opt.role}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none h-3 w-3 text-slate-300 absolute right-2 top-1/2 -translate-y-1/2" aria-hidden="true" />
            </div>

            <button
              type="button"
              onClick={startTour}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-2.5 py-1 font-medium text-white hover:bg-teal-600 transition-colors whitespace-nowrap shrink-0"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Start Guided Demo</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              aria-label="Reset Demo Data"
              title="Reset Demo Data"
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">Reset</span>
            </button>

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center rounded-md border border-slate-700 p-1 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors shrink-0"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset all demo data?"
        description="This restores all synthetic patients, appointments, tokens, consultations, invoices, payments, refunds, and clinic settings back to the default demo snapshot."
        confirmLabel="Reset Demo Data"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemoData();
          setConfirmReset(false);
        }}
      />
    </>
  );
};
