import React from 'react';
import {
  ArrowRight,
  Building2,
  ClipboardList,
  Compass,
  FileEdit,
  Globe,
  Monitor,
  ShieldCheck,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { BrandLogo } from '../shared/BrandLogo';
import { HERO_CLINIC_IMAGE, CONSULTATION_ROOM_IMAGE } from '../../data/seedData';
import { useClinic } from '../../store/ClinicContext';

export const WelcomeLanding: React.FC = () => {
  const { enterDemoRole, navigateTo, startTour, state } = useClinic();

  const roleCards = [
    {
      role: 'admin' as const,
      title: 'Administrator Demo',
      subtitle: 'Analytics, doctors, schedules, billing, refunds, audit logs & backups',
      icon: ShieldCheck,
    },
    {
      role: 'receptionist' as const,
      title: 'Receptionist Demo',
      subtitle: 'Unified patient journey: registration, tokens, A4 slips & payments',
      icon: ClipboardList,
    },
    {
      role: 'doctor' as const,
      title: 'Doctor Demo',
      subtitle: 'Assigned patient queue, clinical notes, diagnosis & prescription builder',
      icon: Stethoscope,
    },
    {
      role: 'patient' as const,
      title: 'Patient Experience',
      subtitle: 'Own appointments, live token tracking, receipts & rescheduling',
      icon: UserCheck,
    },
    {
      role: 'editor' as const,
      title: 'Content Editor Demo',
      subtitle: 'Website copy drafts & multilingual rate card management (EN / HI / MR)',
      icon: FileEdit,
    },
    {
      role: 'display' as const,
      title: 'Live Token Display',
      subtitle: 'Fullscreen waiting room TV board with EN / HI / MR voice announcements',
      icon: Monitor,
    },
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Clean 3-zone top bar contract */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <button
            type="button"
            onClick={() => navigateTo('landing')}
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-md"
          >
            <BrandLogo variant="deepoffduty" size="md" />
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300" aria-label="Primary navigation">
            <button
              type="button"
              onClick={() => navigateTo('public', 'home')}
              className="hover:text-teal-700 dark:hover:text-teal-400 transition-colors whitespace-nowrap shrink-0"
            >
              Clinic Website
            </button>
            <button
              type="button"
              onClick={() => navigateTo('public', 'doctors')}
              className="hover:text-teal-700 dark:hover:text-teal-400 transition-colors whitespace-nowrap shrink-0"
            >
              Doctors
            </button>
            <button
              type="button"
              onClick={() => navigateTo('public', 'rate-card')}
              className="hover:text-teal-700 dark:hover:text-teal-400 transition-colors whitespace-nowrap shrink-0"
            >
              Rate Card
            </button>
            <button
              type="button"
              onClick={() => enterDemoRole('display')}
              className="hover:text-teal-700 dark:hover:text-teal-400 transition-colors whitespace-nowrap shrink-0"
            >
              Token Screen
            </button>
          </nav>

          <button
            type="button"
            onClick={() => navigateTo('public', 'home')}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
          >
            Explore Live Demo
          </button>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section className="mx-auto max-w-7xl px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-mono font-medium text-teal-700 dark:text-teal-400">
                Smart Clinic Management System · Demo Clinic: {state.settings.clinicName}
              </p>

              <h1
                className="mt-4 font-display font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                One Platform. Complete Clinic Management.
              </h1>

              <p className="mt-5 text-base lg:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                Experience a connected healthcare management platform, from patient registration to consultation and billing. Built with synthetic demonstration data so clinic owners, doctors, and reception teams can test every workflow directly.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => enterDemoRole('receptionist', 'journey')}
                  className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Interactive Demo
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={startTour}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Compass className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                  Start Guided Demo
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('public', 'home')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2.5 text-sm font-semibold text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0"
                >
                  <Globe className="h-4 w-4" aria-hidden="true" />
                  Public Clinic Site
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
                <img
                  src={HERO_CLINIC_IMAGE}
                  alt="Nexus Polyclinic modern reception lobby interior"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent p-6 text-white">
                  <p className="text-xs font-mono text-emerald-300">
                    White-Label Clinic Preview · {state.settings.clinicName}
                  </p>
                  <p className="mt-1 text-lg font-display font-semibold">
                    {state.doctors.length} specialists · {state.patients.length} sample patients · Live IST queue sync
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column KPI Summary Row */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border-y border-slate-200 dark:border-slate-800 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
            {[
              { label: 'Synthetic Doctors', value: String(state.doctors.length), detail: '12 clinical departments' },
              { label: 'Registered Patients', value: String(state.patients.length), detail: 'Shared-mobile family support' },
              { label: 'Sample Appointments', value: String(state.appointments.length), detail: 'OTP-verified & walk-in flows' },
              { label: 'Invoices & Refunds', value: String(state.invoices.length), detail: 'Integer-paise INR ledger' },
            ].map((item) => (
              <div key={item.label} className="px-4 py-5 lg:px-6">
                <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
                <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {item.value}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Role Launcher Grid */}
        <section className="bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-800 py-14">
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl lg:text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
                  Launch a Role-Based Demo Workspace
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                  One click enters each workspace with simulated role permissions — no credentials required.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('public', 'booking')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0"
              >
                Try Online OTP Booking (123456)
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {roleCards.map(({ role, title, subtitle, icon: Icon }) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => enterDemoRole(role)}
                  className="group text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-teal-600 dark:hover:border-teal-500 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-teal-700 dark:text-teal-400 flex items-center justify-center group-hover:bg-teal-700 group-hover:text-white transition-colors shrink-0">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-teal-700 dark:group-hover:text-teal-400 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-display font-semibold text-slate-900 dark:text-white">
                    {title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {subtitle}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Secondary Feature Split */}
        <section className="mx-auto max-w-7xl px-6 py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-5">
              <div className="h-full min-h-[260px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
                <img
                  src={CONSULTATION_ROOM_IMAGE}
                  alt="Modern outpatient consultation room"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-7 flex flex-col justify-center">
              <h2 className="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
                Built around real outpatient clinic workflows
              </h2>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 text-sm">
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">01. Family-Ready UHID Records</h3>
                  <p className="mt-1 text-slate-600 dark:text-slate-400 leading-relaxed">
                    Multiple family members share a single mobile number without ever merging their individual patient histories.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">02. Printable A4 OPD Rx</h3>
                  <p className="mt-1 text-slate-600 dark:text-slate-400 leading-relaxed">
                    Clean print stylesheets output clinic letterhead, patient details, and generous blank Rx writing space.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">03. Integer-Paise Billing</h3>
                  <p className="mt-1 text-slate-600 dark:text-slate-400 leading-relaxed">
                    Exact INR arithmetic for consultation fees, partial payments, credit notes, and guarded refund vouchers.
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">04. Live Synced Queue Display</h3>
                  <p className="mt-1 text-slate-600 dark:text-slate-400 leading-relaxed">
                    Every receptionist queue update propagates across the patient tracker and TV screen in real time with voice announcements.
                  </p>
                </div>
              </div>
              <div className="mt-6 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>All data stays locally in your browser session. Zero remote storage or real SMS/payment gateways.</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 py-8">
        <div className="mx-auto max-w-7xl px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <BrandLogo variant="deepoffduty" size="sm" />
            <span>·</span>
            <span>Developed by DeepOffDuty</span>
          </div>
          <p>
            Interactive Product Demonstration. All information is fictional. Not intended for real clinical use.
          </p>
        </div>
      </footer>
    </div>
  );
};
