import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Phone,
  Mail,
  Search,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { useClinic } from '../../store/ClinicContext';
import { DEPARTMENTS, HERO_CLINIC_IMAGE, CONSULTATION_ROOM_IMAGE } from '../../data/seedData';
import type { LanguageCode } from '../../types';
import { formatINR } from '../../utils/clinicLogic';
import { BrandLogo } from '../shared/BrandLogo';
import { DoctorAvatar } from '../shared/DoctorAvatar';
import { OnlineBookingModule } from './OnlineBookingModule';
import { LiveTokenTracker } from './LiveTokenTracker';

const RATE_CARD_HEADERS: Record<LanguageCode, { title: string; service: string; category: string; duration: string; fee: string; note: string }> = {
  en: {
    title: 'Clinic Rate Card (English)',
    service: 'Consultation / Service',
    category: 'Category',
    duration: 'Duration',
    fee: 'Fee (INR)',
    note: 'Indicative demonstration rates in Indian Rupees.',
  },
  hi: {
    title: 'क्लिनिक दर सूची (हिन्दी)',
    service: 'परामर्श / सेवा',
    category: 'श्रेणी',
    duration: 'अवधि',
    fee: 'शुल्क (₹)',
    note: 'भारतीय रुपये में सांकेतिक डेमो दरें।',
  },
  mr: {
    title: 'क्लिनिक दरपत्रक (मराठी)',
    service: 'सल्लामसलत / सेवा',
    category: 'प्रकार',
    duration: 'कालावधी',
    fee: 'शुल्क (₹)',
    note: 'भारतीय रुपयातील प्रातिनिधिक डेमो दर.',
  },
};

export const PublicWebsite: React.FC = () => {
  const { state, subTab, setSubTab, enterDemoRole, updateAppointmentStatus, pushToast } = useClinic();
  const [selectedDept, setSelectedDept] = useState<string>('All');
  const [doctorSearch, setDoctorSearch] = useState('');
  const [bookingDoctorId, setBookingDoctorId] = useState<string | undefined>();
  const [rateLang, setRateLang] = useState<LanguageCode>('en');
  const [rateCategory, setRateCategory] = useState<string>('All');
  const [trackRef, setTrackRef] = useState('NXP-APT-1004');
  const [contactMsg, setContactMsg] = useState({ name: '', phone: '', message: '' });
  const [contactSent, setContactSent] = useState(false);

  const filteredDoctors = useMemo(() => {
    return state.doctors.filter((d) => {
      const deptOk = selectedDept === 'All' || d.department === selectedDept;
      const q = doctorSearch.trim().toLowerCase();
      const qOk =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.department.toLowerCase().includes(q) ||
        d.specialisation.toLowerCase().includes(q);
      return deptOk && qOk;
    });
  }, [state.doctors, selectedDept, doctorSearch]);

  const publishedRates = useMemo(() => {
    return state.rateCard.filter(
      (r) => r.status === 'Published' && (rateCategory === 'All' || r.category === rateCategory)
    );
  }, [state.rateCard, rateCategory]);

  const trackedAppointment = useMemo(() => {
    const clean = trackRef.trim().toUpperCase();
    if (!clean) return null;
    return state.appointments.find((a) => a.reference.toUpperCase() === clean) || null;
  }, [state.appointments, trackRef]);

  const navItems = [
    { id: 'home', label: 'Home' },
    { id: 'about', label: 'About' },
    { id: 'doctors', label: 'Doctors' },
    { id: 'specialities', label: 'Specialities' },
    { id: 'services', label: 'Services' },
    { id: 'rate-card', label: 'Rate Card' },
    { id: 'hours', label: 'Hours' },
    { id: 'tracking', label: 'Track Token' },
    { id: 'patient-info', label: 'Patient Info' },
    { id: 'contact', label: 'Contact' },
  ];

  const validTabs = ['home', 'about', 'doctors', 'specialities', 'services', 'rate-card', 'hours', 'booking', 'tracking', 'patient-info', 'contact'];
  const activeTab = validTabs.includes(subTab) ? subTab : 'home';

  const bookWithDoctor = (id: string) => {
    setBookingDoctorId(id);
    setSubTab('booking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Clean 3-zone top bar */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <button
            type="button"
            onClick={() => setSubTab('home')}
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-md"
          >
            <BrandLogo variant="clinic" clinicName={state.settings.clinicName} />
          </button>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300" aria-label="Clinic website navigation">
            {['home', 'doctors', 'specialities', 'rate-card', 'tracking'].map((id) => {
              const label = navItems.find((n) => n.id === id)?.label || id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSubTab(id)}
                  className={`transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === id
                      ? 'text-teal-700 dark:text-teal-400 font-semibold underline underline-offset-8'
                      : 'hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setSubTab('booking')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
          >
            Book Appointment
          </button>
        </div>

        {/* Full section sub-nav strip */}
        <div className="border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/80 dark:bg-slate-900/50">
          <div className="mx-auto max-w-7xl px-6 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubTab(item.id)}
                className={`py-1 px-2 rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-6 py-10">
        {activeTab === 'home' && (
          <div className="space-y-16">
            {/* Hero */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-mono text-teal-700 dark:text-teal-400">
                  {state.settings.tagline} · Pune (IST)
                </p>
                <h1
                  className="mt-3 font-display font-bold tracking-tight text-slate-900 dark:text-white leading-[1.1]"
                  style={{ fontSize: 'clamp(2rem, 3.6vw, 3.25rem)', textWrap: 'balance' }}
                >
                  {state.siteContent.heroTitle}
                </h1>
                <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                  {state.siteContent.heroSubtitle}
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setSubTab('booking')}
                    className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                  >
                    Book Online Appointment
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubTab('tracking')}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    Track Live Token
                  </button>
                </div>
              </div>
              <div className="lg:col-span-6">
                <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
                  <img
                    src={HERO_CLINIC_IMAGE}
                    alt={`${state.settings.clinicName} reception lounge`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </section>

            {/* Quick Clinic Info Strip */}
            <section className="grid grid-cols-1 md:grid-cols-3 border-y border-slate-200 dark:border-slate-800 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800">
              <div className="py-5 md:pr-6">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Opening Hours (IST)</p>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                  {state.settings.openingHours[0]?.morning}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Evening: {state.settings.openingHours[0]?.evening}
                </p>
              </div>
              <div className="py-5 md:px-6">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Appointments & Enquiries</p>
                <p className="mt-1 text-sm font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                  {state.settings.phone}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">{state.settings.email}</p>
              </div>
              <div className="py-5 md:pl-6">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Clinic Location</p>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{state.settings.address}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400">{state.settings.city}</p>
              </div>
            </section>

            {/* Featured Doctors */}
            <section>
              <div className="flex items-end justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
                    Lead Consultants
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                    {state.doctors.length} experienced specialists across 12 clinical departments.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSubTab('doctors')}
                  className="text-sm font-semibold text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
                >
                  View all {state.doctors.length} doctors →
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                {state.doctors.slice(0, 4).map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-3">
                        <DoctorAvatar doctor={doc} size="lg" />
                        <div className="min-w-0">
                          <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white truncate">
                            {doc.name}
                          </h3>
                          <p className="text-xs font-medium text-teal-700 dark:text-teal-400">{doc.department}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            {doc.experienceYears} yrs exp · {doc.room}
                          </p>
                        </div>
                      </div>
                      <p className="mt-3 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {doc.qualifications}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                        {formatINR(doc.feePaise)}
                      </span>
                      <button
                        type="button"
                        onClick={() => bookWithDoctor(doc.id)}
                        className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                      >
                        Book
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Specialities Preview */}
            <section>
              <div className="flex items-end justify-between gap-4 mb-6">
                <h2 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
                  Medical Specialities
                </h2>
                <button
                  type="button"
                  onClick={() => setSubTab('rate-card')}
                  className="text-sm font-semibold text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
                >
                  View multilingual rate card →
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {DEPARTMENTS.map((dept) => {
                  const count = state.doctors.filter((d) => d.department === dept).length;
                  return (
                    <button
                      key={dept}
                      type="button"
                      onClick={() => {
                        setSelectedDept(dept);
                        setSubTab('doctors');
                      }}
                      className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 p-4 hover:border-teal-600 transition-colors"
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{dept}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                        {count} {count === 1 ? 'consultant' : 'consultants'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'about' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6">
              <p className="text-xs font-mono text-teal-700 dark:text-teal-400">About {state.settings.clinicName}</p>
              <h2 className="mt-2 text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
                {state.siteContent.aboutHeading}
              </h2>
              <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {state.siteContent.aboutBody}
              </p>
              <div className="mt-6 grid grid-cols-2 gap-4 pt-6 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <p className="font-mono text-2xl font-bold text-teal-700 dark:text-teal-400">12</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">Outpatient departments</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-teal-700 dark:text-teal-400">{state.doctors.length}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">Specialist physicians</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-teal-700 dark:text-teal-400">3</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">Rate card languages (EN/HI/MR)</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-teal-700 dark:text-teal-400">IST</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">Real-time queue scheduling</p>
                </div>
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
                <img
                  src={CONSULTATION_ROOM_IMAGE}
                  alt="Nexus Polyclinic consultation suite"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'doctors' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
                  Our Doctors
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Fictional doctor profiles with demo registration numbers and weekly OPD schedules.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <div className="relative">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    type="text"
                    value={doctorSearch}
                    onChange={(e) => setDoctorSearch(e.target.value)}
                    placeholder="Search doctor or speciality…"
                    aria-label="Search doctor or speciality"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <select
                  aria-label="Filter by department"
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  <option value="All">All Departments</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>

            {filteredDoctors.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-sm text-slate-500">
                No doctors match your search filter. Clear the filter to view all consultants.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredDoctors.map((doc) => {
                  const shiftsSummary = Array.from(new Set(doc.schedule.map((s) => `${s.shift} (${s.start}–${s.end})`))).join(' · ');
                  return (
                    <article
                      key={doc.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-start gap-4">
                        <DoctorAvatar doctor={doc} size="xl" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                              {doc.name}
                            </h3>
                            <span
                              className={`text-xs font-medium ${
                                doc.available ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {doc.available ? 'Available' : 'On Leave'}
                            </span>
                          </div>
                          <p className="text-sm font-medium text-teal-700 dark:text-teal-400">{doc.department}</p>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{doc.qualifications}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono">
                            {doc.registrationNumber} · {doc.room}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-2">{doc.bio}</p>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          <p className="font-medium text-slate-700 dark:text-slate-300">Schedule (IST)</p>
                          <p className="mt-0.5 tabular-nums">{shiftsSummary}</p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums">
                            {formatINR(doc.feePaise)}
                          </span>
                          <button
                            type="button"
                            onClick={() => bookWithDoctor(doc.id)}
                            className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                          >
                            Book Appointment
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'specialities' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
                Medical Specialities
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Twelve outpatient departments coordinated under one integrated queue and billing platform.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {DEPARTMENTS.map((dept, idx) => {
                const deptDocs = state.doctors.filter((d) => d.department === dept);
                return (
                  <div
                    key={dept}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between"
                  >
                    <div>
                      <p className="font-mono text-xs text-teal-700 dark:text-teal-400">
                        {String(idx + 1).padStart(2, '0')}
                      </p>
                      <h3 className="mt-1 text-lg font-display font-bold text-slate-900 dark:text-white">
                        {dept}
                      </h3>
                      <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {deptDocs.length > 0
                          ? `Consultants: ${deptDocs.map((d) => d.name).join(', ')}`
                          : 'Outpatient department available via appointment.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDept(dept);
                        setSubTab('doctors');
                      }}
                      className="mt-4 text-left text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
                    >
                      View specialists →
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'services' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
                Outpatient Services
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                From preventive checkups to in-clinic diagnostics and follow-up clinics.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {state.siteContent.services.map((srv, idx) => (
                <div
                  key={srv.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6"
                >
                  <p className="font-mono text-xs text-teal-700 dark:text-teal-400">
                    {String(idx + 1).padStart(2, '0')} · {srv.department}
                  </p>
                  <h3 className="mt-2 text-lg font-display font-bold text-slate-900 dark:text-white">
                    {srv.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {srv.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'rate-card' && (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
                  {RATE_CARD_HEADERS[rateLang].title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  {RATE_CARD_HEADERS[rateLang].note}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800" role="tablist" aria-label="Rate card language">
                  {([
                    { id: 'en', label: 'English' },
                    { id: 'hi', label: 'हिन्दी' },
                    { id: 'mr', label: 'मराठी' },
                  ] as const).map((lang) => (
                    <button
                      key={lang.id}
                      type="button"
                      role="tab"
                      aria-selected={rateLang === lang.id}
                      onClick={() => setRateLang(lang.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                        rateLang === lang.id
                          ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
                <select
                  aria-label="Filter rate card category"
                  value={rateCategory}
                  onChange={(e) => setRateCategory(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-medium"
                >
                  <option value="All">All Categories</option>
                  <option value="Consultation">Consultation</option>
                  <option value="Diagnostics">Diagnostics</option>
                  <option value="Procedures">Procedures</option>
                  <option value="Packages">Packages</option>
                </select>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-left text-xs text-slate-600 dark:text-slate-400">
                  <tr>
                    <th className="py-3 px-4 font-semibold">{RATE_CARD_HEADERS[rateLang].service}</th>
                    <th className="py-3 px-4 font-semibold">{RATE_CARD_HEADERS[rateLang].category}</th>
                    <th className="py-3 px-4 font-semibold">{RATE_CARD_HEADERS[rateLang].duration}</th>
                    <th className="py-3 px-4 font-semibold text-right">{RATE_CARD_HEADERS[rateLang].fee}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {publishedRates.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900 dark:text-white">{item.name[rateLang]}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.description[rateLang]}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">{item.category}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 tabular-nums">{item.durationLabel}</td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-teal-700 dark:text-teal-400 tabular-nums">
                        {formatINR(item.feePaise)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'hours' && (
          <div className="max-w-3xl space-y-6">
            <div>
              <h2 className="text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
                Clinic Opening Hours
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                All timings follow Indian Standard Time (IST · Asia/Kolkata).
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
              {state.settings.openingHours.map((oh) => (
                <div key={oh.days} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Clock className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                    <span className="font-semibold text-slate-900 dark:text-white">{oh.days}</span>
                  </div>
                  <div className="text-xs sm:text-right font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                    <p>Morning: {oh.morning}</p>
                    <p className="mt-0.5">Evening: {oh.evening}</p>
                  </div>
                </div>
              ))}
            </div>
            {state.holidays.length > 0 && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                  Upcoming Clinic Holidays
                </h3>
                <ul className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {state.holidays.map((h) => (
                    <li key={h.id} className="flex justify-between font-mono">
                      <span>{h.title}</span>
                      <span>{h.date}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {activeTab === 'booking' && <OnlineBookingModule preselectedDoctorId={bookingDoctorId} />}

        {activeTab === 'tracking' && (
          <div className="space-y-10">
            {/* Appointment Tracking lookup */}
            <div className="max-w-3xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                Appointment Tracking
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Look up by booking reference (e.g. <span className="font-mono">NXP-APT-1004</span> or your newly booked reference).
              </p>
              <div className="mt-4 flex gap-2">
                <input
                  type="text"
                  aria-label="Appointment reference number"
                  value={trackRef}
                  onChange={(e) => setTrackRef(e.target.value)}
                  placeholder="Enter NXP-APT-XXXX"
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm font-mono"
                />
              </div>
              {trackedAppointment ? (
                <div className="mt-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm">
                  <div>
                    <p className="font-mono font-bold text-teal-700 dark:text-teal-400">{trackedAppointment.reference}</p>
                    <p className="font-medium text-slate-900 dark:text-white mt-0.5">
                      {state.doctors.find((d) => d.id === trackedAppointment.doctorId)?.name} · {trackedAppointment.department}
                    </p>
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {trackedAppointment.date} at {trackedAppointment.timeSlot} IST · Status: {trackedAppointment.status}
                    </p>
                  </div>
                  {trackedAppointment.status !== 'Cancelled' && trackedAppointment.status !== 'Completed' && (
                    <button
                      type="button"
                      onClick={() => updateAppointmentStatus(trackedAppointment.id, 'Cancelled')}
                      className="rounded-lg border border-red-300 dark:border-red-800 px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 whitespace-nowrap"
                    >
                      Cancel Appointment
                    </button>
                  )}
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  No appointment found matching “{trackRef}”.
                </p>
              )}
            </div>

            <LiveTokenTracker />
          </div>
        )}

        {activeTab === 'patient-info' && (
          <div className="max-w-4xl space-y-6">
            <h2 className="text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
              {state.siteContent.patientInfoHeading}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {state.siteContent.patientInfoItems.map((item) => (
                <div key={item.title} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                  <h3 className="text-base font-display font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'contact' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className="space-y-4">
              <h2 className="text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
                Contact {state.settings.clinicName}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {state.siteContent.contactNote}
              </p>
              <div className="space-y-3 pt-2 text-sm">
                <p className="flex items-start gap-2.5 text-slate-700 dark:text-slate-300">
                  <MapPin className="h-4 w-4 text-teal-700 dark:text-teal-400 mt-1 shrink-0" />
                  <span>{state.settings.address}, {state.settings.city}</span>
                </p>
                <p className="flex items-center gap-2.5 font-mono text-slate-700 dark:text-slate-300">
                  <Phone className="h-4 w-4 text-teal-700 dark:text-teal-400 shrink-0" />
                  <span>{state.settings.phone}</span>
                </p>
                <p className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                  <Mail className="h-4 w-4 text-teal-700 dark:text-teal-400 shrink-0" />
                  <span>{state.settings.email}</span>
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              {contactSent ? (
                <div className="py-8 text-center">
                  <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
                  <h3 className="mt-3 text-lg font-display font-bold text-slate-900 dark:text-white">
                    Demo Enquiry Recorded
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    No remote email was sent in this demonstration environment.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setContactSent(false);
                      setContactMsg({ name: '', phone: '', message: '' });
                    }}
                    className="mt-4 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Send Another Enquiry
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!contactMsg.name.trim() || !contactMsg.message.trim()) {
                      pushToast('Complete required fields', 'Enter your name and enquiry message.', 'error');
                      return;
                    }
                    setContactSent(true);
                    pushToast('Enquiry submitted (demo)', 'Simulated message recorded locally.', 'success');
                  }}
                  className="space-y-4"
                >
                  <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">Send an Enquiry</h3>
                  <div>
                    <label htmlFor="ct-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Name</label>
                    <input
                      id="ct-name"
                      type="text"
                      value={contactMsg.name}
                      onChange={(e) => setContactMsg((s) => ({ ...s, name: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="ct-phone" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Demo Phone</label>
                    <input
                      id="ct-phone"
                      type="tel"
                      value={contactMsg.phone}
                      onChange={(e) => setContactMsg((s) => ({ ...s, phone: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor="ct-msg" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Message</label>
                    <textarea
                      id="ct-msg"
                      rows={4}
                      value={contactMsg.message}
                      onChange={(e) => setContactMsg((s) => ({ ...s, message: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                  >
                    Submit Demo Enquiry
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 py-8 mt-10">
        <div className="mx-auto max-w-7xl px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-slate-800 dark:text-slate-200">{state.settings.clinicName}</span>
            <span>·</span>
            <span>Developed by {state.settings.developedBy}</span>
            <span>·</span>
            <button
              type="button"
              onClick={() => enterDemoRole('admin')}
              className="text-teal-700 dark:text-teal-400 hover:underline font-medium"
            >
              Staff Demo Login
            </button>
          </div>
          <p>Fictional demonstration clinic. Not valid for real medical advice or bookings.</p>
        </div>
      </footer>
    </div>
  );
};
