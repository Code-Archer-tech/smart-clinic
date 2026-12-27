import React, { useMemo, useState } from 'react';
import {
  UserPlus,
  Search,
  CalendarPlus,
  ListOrdered,
  ReceiptIndianRupee,
  Printer,
  Volume2,
  Play,
  CheckCircle2,
  SkipForward,
  RotateCcw,
  XCircle,
  Users,
  Plus,
  Trash2,
} from 'lucide-react';
import { useClinic } from '../../store/ClinicContext';
import {
  calculateInvoiceSummary,
  formatINR,
  getAvailableSlotsForDoctor,
  getDoctorQueueSnapshot,
  getTodayIST,
  rupeesToPaise,
} from '../../utils/clinicLogic';
import type { PaymentMode, QueueToken } from '../../types';
import { BrandLogo } from '../shared/BrandLogo';

const TABS = [
  { id: 'journey', label: 'Patient Journey', icon: CalendarPlus },
  { id: 'patients', label: 'Patients & Families', icon: Users },
  { id: 'queue', label: 'Live Token Queue', icon: ListOrdered },
  { id: 'billing', label: 'Billing & Payments', icon: ReceiptIndianRupee },
] as const;

export const ReceptionDashboard: React.FC = () => {
  const {
    state,
    subTab,
    setSubTab,
    registerPatient,
    createAppointment,
    generateToken,
    updateTokenStatus,
    callNextForDoctor,
    createInvoice,
    recordPayment,
    openPrint,
    announceToken,
    pushToast,
  } = useClinic();

  const activeTab = ['journey', 'patients', 'queue', 'billing'].includes(subTab) ? subTab : 'journey';
  const today = getTodayIST();

  // Patient Search & Selection
  const [patientQuery, setPatientQuery] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string>(state.patients[0]?.id || '');

  // New Patient Registration
  const [newPat, setNewPat] = useState({
    fullName: '',
    age: '30',
    gender: 'Female' as 'Female' | 'Male' | 'Other',
    mobile: '',
    relationLabel: 'Primary',
    bloodGroup: 'O+',
  });

  // Journey State
  const [journeyDept, setJourneyDept] = useState<string>('All');
  const [journeyDoctorId, setJourneyDoctorId] = useState<string>(state.doctors[0]?.id || '');
  const [journeyDate, setJourneyDate] = useState<string>(today);
  const [journeySlot, setJourneySlot] = useState<string>('');
  const [journeyReason, setJourneyReason] = useState<string>('');
  const [journeyType, setJourneyType] = useState<'Walk-In' | 'Appointment'>('Walk-In');
  const [lastIssuedToken, setLastIssuedToken] = useState<QueueToken | null>(null);
  const [lastCreatedAptId, setLastCreatedAptId] = useState<string | undefined>();

  // Queue filter
  const [queueDoctorId, setQueueDoctorId] = useState<string>('doc-1');

  // Billing state
  const [billingPatientId, setBillingPatientId] = useState<string>(state.patients[0]?.id || '');
  const [billingDoctorId, setBillingDoctorId] = useState<string>('doc-1');
  const [draftItems, setDraftItems] = useState<
    { description: string; category: 'Consultation' | 'Diagnostic' | 'Procedure' | 'Service'; quantity: number; rateRupees: string }[]
  >([{ description: 'Specialist OPD Consultation', category: 'Consultation', quantity: 1, rateRupees: '1200' }]);
  const [payInvoiceId, setPayInvoiceId] = useState<string>('');
  const [payAmountRupees, setPayAmountRupees] = useState<string>('');
  const [payMode, setPayMode] = useState<PaymentMode>('UPI');
  const [payRef, setPayRef] = useState<string>('');
  const [billingFilter, setBillingFilter] = useState<'All' | 'Outstanding' | 'Paid'>('All');

  const filteredPatients = useMemo(() => {
    const q = patientQuery.trim().toLowerCase();
    if (!q) return state.patients.slice(0, 25);
    return state.patients.filter(
      (p) =>
        p.uhid.toLowerCase().includes(q) ||
        p.fullName.toLowerCase().includes(q) ||
        p.mobile.includes(q)
    );
  }, [state.patients, patientQuery]);

  const selectedPatient = state.patients.find((p) => p.id === selectedPatientId);
  const journeyDoctors = useMemo(
    () => state.doctors.filter((d) => journeyDept === 'All' || d.department === journeyDept),
    [state.doctors, journeyDept]
  );
  const selectedJourneyDoc = state.doctors.find((d) => d.id === journeyDoctorId) || state.doctors[0];

  const slotInfo = useMemo(() => {
    if (!selectedJourneyDoc) return { slots: [] };
    return getAvailableSlotsForDoctor(
      selectedJourneyDoc,
      journeyDate,
      state.settings.slotDurationMinutes,
      state.appointments,
      state.leaves,
      state.holidays
    );
  }, [selectedJourneyDoc, journeyDate, state.settings.slotDurationMinutes, state.appointments, state.leaves, state.holidays]);

  // Queue snapshot
  const queueDoc = state.doctors.find((d) => d.id === queueDoctorId) || state.doctors[0];
  const queueSnap = useMemo(
    () => getDoctorQueueSnapshot(state.tokens, queueDoc.id, today, queueDoc.avgConsultMinutes),
    [state.tokens, queueDoc.id, queueDoc.avgConsultMinutes, today]
  );

  // Shared mobile families count helper
  const mobileGroups = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of state.patients) {
      counts.set(p.mobile, (counts.get(p.mobile) || 0) + 1);
    }
    return counts;
  }, [state.patients]);

  // Invoices with live summary
  const invoicesWithSummary = useMemo(() => {
    return state.invoices
      .map((inv) => ({
        inv,
        summary: calculateInvoiceSummary(inv, state.payments, state.refunds, state.creditNotes),
        patient: state.patients.find((p) => p.id === inv.patientId),
        doctor: state.doctors.find((d) => d.id === inv.doctorId),
      }))
      .filter((row) => {
        if (billingFilter === 'Outstanding') return row.summary.outstandingPaise > 0;
        if (billingFilter === 'Paid') return row.summary.status === 'Paid';
        return true;
      });
  }, [state.invoices, state.payments, state.refunds, state.creditNotes, state.patients, state.doctors, billingFilter]);

  const handleRegisterPatient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPat.fullName.trim()) {
      pushToast('Patient name required', 'Enter full name to generate UHID.', 'error');
      return;
    }
    const cleanMob = newPat.mobile.replace(/\D/g, '');
    if (cleanMob.length < 10) {
      pushToast('Valid demo mobile required', 'Enter a fictional 10-digit number.', 'error');
      return;
    }
    const created = registerPatient({
      fullName: newPat.fullName.trim(),
      age: Math.max(1, Number(newPat.age) || 30),
      gender: newPat.gender,
      mobile: cleanMob.slice(-10),
      relationLabel: newPat.relationLabel,
      bloodGroup: newPat.bloodGroup,
    });
    setSelectedPatientId(created.id);
    setBillingPatientId(created.id);
    setNewPat({ fullName: '', age: '30', gender: 'Female', mobile: cleanMob.slice(-10), relationLabel: 'Family Member', bloodGroup: 'O+' });
  };

  const handleCompleteJourneyCheckIn = () => {
    if (!selectedPatient) {
      pushToast('Select a patient first', undefined, 'error');
      return;
    }
    if (!selectedJourneyDoc || !selectedJourneyDoc.available) {
      pushToast('Doctor unavailable', 'Choose an available consultant.', 'error');
      return;
    }
    let aptId: string | undefined;
    if (journeyType === 'Appointment') {
      if (!journeySlot) {
        pushToast('Select a time slot', 'Pick an open IST slot before confirming.', 'error');
        return;
      }
      const res = createAppointment({
        patientId: selectedPatient.id,
        doctorId: selectedJourneyDoc.id,
        date: journeyDate,
        timeSlot: journeySlot,
        reason: journeyReason || 'Reception-scheduled consultation',
        source: 'Reception',
      });
      if (!res.ok || !res.appointment) {
        pushToast('Slot conflict', res.error, 'error');
        return;
      }
      aptId = res.appointment.id;
      setLastCreatedAptId(aptId);
    }

    const token = generateToken(
      selectedPatient.id,
      selectedJourneyDoc.id,
      journeyReason || 'OPD Consultation',
      aptId
    );
    setLastIssuedToken(token);
    setQueueDoctorId(selectedJourneyDoc.id);
    setBillingPatientId(selectedPatient.id);
    setBillingDoctorId(selectedJourneyDoc.id);
    setDraftItems([
      {
        description: `${selectedJourneyDoc.department} Consultation (${selectedJourneyDoc.name})`,
        category: 'Consultation',
        quantity: 1,
        rateRupees: String(selectedJourneyDoc.feePaise / 100),
      },
    ]);
  };

  const handleCreateInvoice = () => {
    if (!billingPatientId) {
      pushToast('Select a patient for billing', undefined, 'error');
      return;
    }
    const items = draftItems
      .filter((i) => i.description.trim() && rupeesToPaise(i.rateRupees) > 0)
      .map((i) => ({
        description: i.description.trim(),
        category: i.category,
        quantity: Math.max(1, i.quantity),
        ratePaise: rupeesToPaise(i.rateRupees),
      }));
    if (items.length === 0) {
      pushToast('Add at least one valid line item', undefined, 'error');
      return;
    }
    const inv = createInvoice({
      patientId: billingPatientId,
      doctorId: billingDoctorId,
      items,
    });
    const total = items.reduce((s, x) => s + x.quantity * x.ratePaise, 0);
    setPayInvoiceId(inv.id);
    setPayAmountRupees(String(total / 100));
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payInvoiceId) {
      pushToast('Select an invoice', undefined, 'error');
      return;
    }
    const paise = rupeesToPaise(payAmountRupees);
    const res = recordPayment({
      invoiceId: payInvoiceId,
      amountPaise: paise,
      mode: payMode,
      reference: payRef,
    });
    if (!res.ok || !res.payment) {
      pushToast('Payment blocked', res.error, 'error');
      return;
    }
    setPayRef('');
    setPayAmountRupees('');
    openPrint({
      type: 'payment-receipt',
      invoiceId: payInvoiceId,
      paymentId: res.payment.id,
    });
  };

  const todayApptCount = state.appointments.filter((a) => a.date === today && a.status !== 'Cancelled').length;
  const activeTokensCount = state.tokens.filter((t) => t.date === today && ['Waiting', 'Called', 'Consulting'].includes(t.status)).length;
  const totalOutstandingPaise = state.invoices.reduce(
    (s, inv) => s + calculateInvoiceSummary(inv, state.payments, state.refunds, state.creditNotes).outstandingPaise,
    0
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 shrink-0 lg:sticky lg:top-[38px] lg:h-[calc(100vh-38px)] lg:overflow-y-auto border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col gap-5">
        <div className="px-2 pt-1">
          <BrandLogo variant="clinic" clinicName={state.settings.clinicName} size="sm" />
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            Reception Desk · Front Office
          </p>
        </div>

        <nav className="flex lg:flex-col gap-1 overflow-x-auto" aria-label="Reception desk sections">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === id
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="hidden lg:block mt-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3.5 text-xs space-y-2">
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Today’s Bookings</span>
            <span className="font-mono font-bold tabular-nums">{todayApptCount}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Active Queue</span>
            <span className="font-mono font-bold text-teal-700 dark:text-teal-400 tabular-nums">{activeTokensCount}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Outstanding</span>
            <span className="font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums">
              {formatINR(totalOutstandingPaise)}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 lg:p-8 max-w-[1400px] w-full space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <p className="text-xs font-mono text-teal-700 dark:text-teal-400">
              Receptionist Demo · Priya Menon
            </p>
            <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
              {TABS.find((t) => t.id === activeTab)?.label}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => openPrint({ type: 'opd-prescription', patientId: selectedPatient?.id, doctorId: selectedJourneyDoc?.id, tokenId: lastIssuedToken?.id })}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Printer className="h-4 w-4 text-teal-700 dark:text-teal-400" />
            Print A4 OPD Sheet
          </button>
        </div>

        {/* 1. UNIFIED PATIENT JOURNEY */}
        {activeTab === 'journey' && (
          <div className="space-y-6">
            {/* Step Ribbon */}
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="text-teal-700 dark:text-teal-400 font-semibold">1. Select / Register Patient</span>
              <span>→</span>
              <span className="text-teal-700 dark:text-teal-400 font-semibold">2. Doctor & Slot</span>
              <span>→</span>
              <span className={lastIssuedToken ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : ''}>3. Token Generated</span>
              <span>→</span>
              <span>4. Print OPD Rx</span>
              <span>→</span>
              <span>5. Billing & Payment</span>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              {/* Left: Patient Search */}
              <section className="xl:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <h2 className="text-base font-display font-bold text-slate-900 dark:text-white">
                  1. Find Existing Patient
                </h2>
                <div className="relative">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    type="text"
                    aria-label="Search patient by UHID, name, or mobile"
                    value={patientQuery}
                    onChange={(e) => setPatientQuery(e.target.value)}
                    placeholder="Search UHID, name, or mobile (e.g. 9820011223)"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-3 py-2 text-sm"
                  />
                </div>
                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                  {filteredPatients.map((p) => {
                    const familySize = mobileGroups.get(p.mobile) || 1;
                    const active = p.id === selectedPatientId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSelectedPatientId(p.id);
                          setBillingPatientId(p.id);
                        }}
                        className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                          active
                            ? 'bg-teal-50 dark:bg-teal-950/60'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {p.fullName}
                          </p>
                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                            {p.uhid} · {p.mobile}
                          </p>
                        </div>
                        <div className="text-right shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                          <p>{p.age}/{p.gender[0]}</p>
                          {familySize > 1 && (
                            <p className="text-teal-700 dark:text-teal-400 font-medium">{p.relationLabel || 'Family'}</p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setSubTab('patients')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Register New Patient or Family Member
                </button>
              </section>

              {/* Right: Doctor Selection & Token Check-In */}
              <section className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-display font-bold text-slate-900 dark:text-white">
                    2. Assign Doctor & Issue Token
                  </h2>
                  <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                    {(['Walk-In', 'Appointment'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setJourneyType(t)}
                        className={`px-3 py-1 rounded-md text-xs font-semibold ${
                          journeyType === t
                            ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {selectedPatient && (
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Selected: <strong className="text-slate-900 dark:text-white">{selectedPatient.fullName}</strong>{' '}
                      <span className="font-mono text-slate-500">({selectedPatient.uhid})</span>
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                      {selectedPatient.age} yrs · {selectedPatient.gender} · {selectedPatient.mobile}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="jr-dept" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Speciality
                    </label>
                    <select
                      id="jr-dept"
                      value={journeyDept}
                      onChange={(e) => {
                        setJourneyDept(e.target.value);
                        const match = state.doctors.find((d) => e.target.value === 'All' || d.department === e.target.value);
                        if (match) setJourneyDoctorId(match.id);
                      }}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      <option value="All">All Specialities</option>
                      {Array.from(new Set(state.doctors.map((d) => d.department))).map((dep) => (
                        <option key={dep} value={dep}>{dep}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="jr-doc" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Doctor
                    </label>
                    <select
                      id="jr-doc"
                      value={journeyDoctorId}
                      onChange={(e) => {
                        setJourneyDoctorId(e.target.value);
                        setJourneySlot('');
                      }}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      {journeyDoctors.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({formatINR(d.feePaise)}){!d.available ? ' [Unavailable]' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {journeyType === 'Appointment' && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <label htmlFor="jr-date" className="text-xs font-medium text-slate-600 dark:text-slate-400">Date (IST)</label>
                      <input
                        id="jr-date"
                        type="date"
                        min={today}
                        value={journeyDate}
                        onChange={(e) => setJourneyDate(e.target.value)}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-mono"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {slotInfo.slots.slice(0, 12).map((s) => (
                        <button
                          key={s.time}
                          type="button"
                          disabled={s.booked}
                          onClick={() => setJourneySlot(s.time)}
                          className={`rounded-md border px-2.5 py-1 text-xs font-mono ${
                            s.booked
                              ? 'border-slate-200 dark:border-slate-800 text-slate-400 line-through'
                              : journeySlot === s.time
                              ? 'border-teal-700 bg-teal-700 text-white'
                              : 'border-slate-300 dark:border-slate-700 hover:border-teal-600'
                          }`}
                        >
                          {s.time}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="jr-reason" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Patient-Reported Reason for Consultation
                  </label>
                  <input
                    id="jr-reason"
                    type="text"
                    value={journeyReason}
                    onChange={(e) => setJourneyReason(e.target.value)}
                    placeholder="e.g. Follow-up blood pressure check"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleCompleteJourneyCheckIn}
                    className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                  >
                    {journeyType === 'Appointment' ? 'Confirm & Generate Token' : 'Check In Walk-In & Generate Token'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubTab('billing')}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    Proceed to Billing →
                  </button>
                </div>

                {lastIssuedToken && (
                  <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                        Token Issued · {lastIssuedToken.room}
                      </p>
                      <p className="font-mono text-2xl font-bold text-emerald-900 dark:text-emerald-200">
                        #{lastIssuedToken.tokenLabel}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          openPrint({
                            type: 'token-receipt',
                            tokenId: lastIssuedToken.id,
                            patientId: lastIssuedToken.patientId,
                            doctorId: lastIssuedToken.doctorId,
                            appointmentId: lastCreatedAptId,
                          })
                        }
                        className="rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100"
                      >
                        Print Token Receipt
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openPrint({
                            type: 'opd-prescription',
                            tokenId: lastIssuedToken.id,
                            patientId: lastIssuedToken.patientId,
                            doctorId: lastIssuedToken.doctorId,
                            appointmentId: lastCreatedAptId,
                          })
                        }
                        className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                      >
                        Print A4 OPD Sheet
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {/* 2. PATIENT REGISTRATION & FAMILY SUPPORT */}
        {activeTab === 'patients' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <form
              onSubmit={handleRegisterPatient}
              className="xl:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 h-fit"
            >
              <div>
                <h2 className="text-base font-display font-bold text-slate-900 dark:text-white">
                  Register Patient (Unique UHID)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Multiple family members may share one mobile number while receiving separate UHIDs.
                </p>
              </div>
              <div>
                <label htmlFor="rp-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Full Name</label>
                <input
                  id="rp-name"
                  type="text"
                  value={newPat.fullName}
                  onChange={(e) => setNewPat((s) => ({ ...s, fullName: e.target.value }))}
                  placeholder="e.g. Meera Kadam"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rp-age" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Age</label>
                  <input
                    id="rp-age"
                    type="number"
                    min={1}
                    max={120}
                    value={newPat.age}
                    onChange={(e) => setNewPat((s) => ({ ...s, age: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="rp-gender" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Gender</label>
                  <select
                    id="rp-gender"
                    value={newPat.gender}
                    onChange={(e) => setNewPat((s) => ({ ...s, gender: e.target.value as 'Female' | 'Male' | 'Other' }))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="rp-mobile" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Demo Mobile Number</label>
                <input
                  id="rp-mobile"
                  type="tel"
                  value={newPat.mobile}
                  onChange={(e) => setNewPat((s) => ({ ...s, mobile: e.target.value }))}
                  placeholder="9820011223 (shared family ok)"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="rp-rel" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Family Relation</label>
                  <select
                    id="rp-rel"
                    value={newPat.relationLabel}
                    onChange={(e) => setNewPat((s) => ({ ...s, relationLabel: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  >
                    <option value="Primary">Primary</option>
                    <option value="Spouse">Spouse</option>
                    <option value="Child">Child</option>
                    <option value="Parent">Parent</option>
                    <option value="Family Member">Family Member</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="rp-bg" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Blood Group</label>
                  <select
                    id="rp-bg"
                    value={newPat.bloodGroup}
                    onChange={(e) => setNewPat((s) => ({ ...s, bloodGroup: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                  >
                    {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
              >
                Register & Generate UHID
              </button>
            </form>

            <section className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-display font-bold text-slate-900 dark:text-white">
                  Registered Patients ({state.patients.length})
                </h2>
                <input
                  type="text"
                  aria-label="Filter patient directory"
                  value={patientQuery}
                  onChange={(e) => setPatientQuery(e.target.value)}
                  placeholder="Search UHID, name, mobile…"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs"
                />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-left text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">UHID</th>
                      <th className="py-2.5 px-3 font-semibold">Patient</th>
                      <th className="py-2.5 px-3 font-semibold">Mobile</th>
                      <th className="py-2.5 px-3 font-semibold">Family</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredPatients.map((p) => {
                      const shared = (mobileGroups.get(p.mobile) || 1) > 1;
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-2.5 px-3 font-mono font-medium text-teal-700 dark:text-teal-400 whitespace-nowrap">
                            {p.uhid}
                          </td>
                          <td className="py-2.5 px-3">
                            <p className="font-semibold text-slate-900 dark:text-white">{p.fullName}</p>
                            <p className="text-slate-500 tabular-nums">{p.age} yrs · {p.gender}</p>
                          </td>
                          <td className="py-2.5 px-3 font-mono tabular-nums">{p.mobile}</td>
                          <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                            {p.relationLabel || 'Primary'}{shared ? ' (Shared #)' : ''}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedPatientId(p.id);
                                setSubTab('journey');
                              }}
                              className="text-teal-700 dark:text-teal-400 font-semibold hover:underline"
                            >
                              Check In
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* 3. LIVE TOKEN QUEUE */}
        {activeTab === 'queue' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <label htmlFor="q-doc" className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Doctor Queue:
                </label>
                <select
                  id="q-doc"
                  value={queueDoctorId}
                  onChange={(e) => setQueueDoctorId(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-medium"
                >
                  {state.doctors.map((d) => {
                    const count = state.tokens.filter((t) => t.doctorId === d.id && t.date === today && t.status === 'Waiting').length;
                    return (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.room}) — {count} waiting
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => callNextForDoctor(queueDoc.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
                >
                  <Volume2 className="h-4 w-4" />
                  Call Next Patient
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const p = selectedPatient || state.patients[0];
                    if (p) generateToken(p.id, queueDoc.id, 'Walk-in OPD visit');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  Quick Token
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/50 p-4">
                <p className="text-xs text-teal-800 dark:text-teal-300">Currently Consulting</p>
                <p className="mt-1 font-mono text-3xl font-bold text-teal-900 dark:text-teal-100 tabular-nums">
                  {queueSnap.nowServing?.tokenLabel || '—'}
                </p>
              </div>
              <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4">
                <p className="text-xs text-amber-800 dark:text-amber-300">Called Next</p>
                <p className="mt-1 font-mono text-3xl font-bold text-amber-900 dark:text-amber-100 tabular-nums">
                  {queueSnap.calledNext?.tokenLabel || '—'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <p className="text-xs text-slate-500">Waiting</p>
                <p className="mt-1 font-mono text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {queueSnap.waitingCount}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <p className="text-xs text-slate-500">Completed Today</p>
                <p className="mt-1 font-mono text-3xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {queueSnap.completedCount}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
              {queueSnap.dayTokens.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">
                  No tokens generated for {queueDoc.name} today.
                </p>
              ) : (
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-left text-slate-600 dark:text-slate-400">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Token</th>
                      <th className="py-3 px-4 font-semibold">Patient</th>
                      <th className="py-3 px-4 font-semibold">Reason</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {queueSnap.dayTokens.map((t) => {
                      const pat = state.patients.find((p) => p.id === t.patientId);
                      return (
                        <tr key={t.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                          <td className="py-3 px-4 font-mono text-sm font-bold text-teal-700 dark:text-teal-400 tabular-nums">
                            #{t.tokenLabel}
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900 dark:text-white">{pat?.fullName || 'Patient'}</p>
                            <p className="font-mono text-[11px] text-slate-500">{pat?.uhid}</p>
                          </td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-300 max-w-xs truncate">{t.reason}</td>
                          <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200">{t.status}</td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              {t.status === 'Waiting' && (
                                <button
                                  type="button"
                                  onClick={() => updateTokenStatus(t.id, 'Called')}
                                  className="inline-flex items-center gap-1 rounded border border-amber-300 dark:border-amber-700 px-2 py-1 text-[11px] font-medium text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                                >
                                  <Volume2 className="h-3 w-3" /> Call
                                </button>
                              )}
                              {(t.status === 'Waiting' || t.status === 'Called') && (
                                <button
                                  type="button"
                                  onClick={() => updateTokenStatus(t.id, 'Consulting')}
                                  className="inline-flex items-center gap-1 rounded bg-teal-700 px-2 py-1 text-[11px] font-medium text-white hover:bg-teal-800"
                                >
                                  <Play className="h-3 w-3" /> Start
                                </button>
                              )}
                              {t.status === 'Consulting' && (
                                <button
                                  type="button"
                                  onClick={() => updateTokenStatus(t.id, 'Completed')}
                                  className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-emerald-700"
                                >
                                  <CheckCircle2 className="h-3 w-3" /> Complete
                                </button>
                              )}
                              {(t.status === 'Waiting' || t.status === 'Called') && (
                                <button
                                  type="button"
                                  onClick={() => updateTokenStatus(t.id, 'Skipped')}
                                  aria-label={`Skip token ${t.tokenLabel}`}
                                  className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] hover:bg-slate-100 dark:hover:bg-slate-800"
                                >
                                  <SkipForward className="h-3 w-3" /> Skip
                                </button>
                              )}
                              {t.status === 'Skipped' && (
                                <button
                                  type="button"
                                  onClick={() => updateTokenStatus(t.id, 'Waiting')}
                                  className="inline-flex items-center gap-1 rounded border border-teal-300 px-2 py-1 text-[11px] text-teal-700 dark:text-teal-400"
                                >
                                  <RotateCcw className="h-3 w-3" /> Requeue
                                </button>
                              )}
                              {t.status === 'Called' && (
                                <button
                                  type="button"
                                  onClick={() => announceToken(t.tokenLabel, t.room, queueDoc.name)}
                                  className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px]"
                                  title="Repeat voice announcement"
                                >
                                  <Volume2 className="h-3 w-3" /> Announce
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  openPrint({
                                    type: 'opd-prescription',
                                    tokenId: t.id,
                                    patientId: t.patientId,
                                    doctorId: t.doctorId,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px]"
                              >
                                <Printer className="h-3 w-3" /> Rx
                              </button>
                              {t.status !== 'Completed' && t.status !== 'Cancelled' && (
                                <button
                                  type="button"
                                  onClick={() => updateTokenStatus(t.id, 'Cancelled')}
                                  aria-label={`Cancel token ${t.tokenLabel}`}
                                  className="inline-flex items-center gap-1 rounded border border-red-200 dark:border-red-900 px-2 py-1 text-[11px] text-red-600 dark:text-red-400"
                                >
                                  <XCircle className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* 4. BILLING & PAYMENTS */}
        {activeTab === 'billing' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              {/* Create Invoice */}
              <section className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                <h2 className="text-base font-display font-bold text-slate-900 dark:text-white">
                  Generate Itemised Invoice (INR)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="bl-pat" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Patient</label>
                    <select
                      id="bl-pat"
                      value={billingPatientId}
                      onChange={(e) => setBillingPatientId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      {state.patients.slice(0, 40).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.fullName} ({p.uhid})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="bl-doc" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Doctor</label>
                    <select
                      id="bl-doc"
                      value={billingDoctorId}
                      onChange={(e) => {
                        setBillingDoctorId(e.target.value);
                        const d = state.doctors.find((x) => x.id === e.target.value);
                        if (d) {
                          setDraftItems((prev) => [
                            { ...prev[0], description: `${d.department} Consultation (${d.name})`, rateRupees: String(d.feePaise / 100) },
                            ...prev.slice(1),
                          ]);
                        }
                      }}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      {state.doctors.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({formatINR(d.feePaise)})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  {draftItems.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        aria-label={`Item ${idx + 1} description`}
                        value={item.description}
                        onChange={(e) =>
                          setDraftItems((prev) => prev.map((r, i) => (i === idx ? { ...r, description: e.target.value } : r)))
                        }
                        placeholder="Service description"
                        className="col-span-6 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs"
                      />
                      <input
                        type="number"
                        min={1}
                        aria-label={`Item ${idx + 1} quantity`}
                        value={item.quantity}
                        onChange={(e) =>
                          setDraftItems((prev) => prev.map((r, i) => (i === idx ? { ...r, quantity: Number(e.target.value) || 1 } : r)))
                        }
                        className="col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-2 text-xs font-mono tabular-nums"
                      />
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        aria-label={`Item ${idx + 1} rate in rupees`}
                        value={item.rateRupees}
                        onChange={(e) =>
                          setDraftItems((prev) => prev.map((r, i) => (i === idx ? { ...r, rateRupees: e.target.value } : r)))
                        }
                        placeholder="₹"
                        className="col-span-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-2 text-xs font-mono tabular-nums"
                      />
                      <button
                        type="button"
                        disabled={draftItems.length === 1}
                        onClick={() => setDraftItems((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Remove line item"
                        className="col-span-1 text-slate-400 hover:text-red-600 disabled:opacity-30 flex justify-center"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setDraftItems((prev) => [
                        ...prev,
                        { description: '12-Lead Digital ECG', category: 'Diagnostic', quantity: 1, rateRupees: '450' },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Service / Diagnostic Charge
                  </button>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-sm font-semibold">
                    Total:{' '}
                    <span className="font-mono text-teal-700 dark:text-teal-400 tabular-nums">
                      {formatINR(
                        draftItems.reduce((s, i) => {
                          const p = rupeesToPaise(i.rateRupees);
                          return s + (Number.isFinite(p) ? p : 0) * Math.max(1, i.quantity);
                        }, 0)
                      )}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={handleCreateInvoice}
                    className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    Generate Invoice
                  </button>
                </div>
              </section>

              {/* Record Payment */}
              <form
                onSubmit={handleRecordPayment}
                className="xl:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
              >
                <h2 className="text-base font-display font-bold text-slate-900 dark:text-white">
                  Record Simulated Payment
                </h2>
                <div>
                  <label htmlFor="py-inv" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Select Invoice
                  </label>
                  <select
                    id="py-inv"
                    value={payInvoiceId}
                    onChange={(e) => {
                      setPayInvoiceId(e.target.value);
                      const row = invoicesWithSummary.find((x) => x.inv.id === e.target.value);
                      if (row) setPayAmountRupees(String(row.summary.outstandingPaise / 100));
                    }}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono"
                  >
                    <option value="">Choose invoice with balance…</option>
                    {invoicesWithSummary
                      .filter((r) => r.summary.outstandingPaise > 0)
                      .map((r) => (
                        <option key={r.inv.id} value={r.inv.id}>
                          {r.inv.invoiceNumber} — {r.patient?.fullName} (Due {formatINR(r.summary.outstandingPaise)})
                        </option>
                      ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="py-amt" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Amount (₹) — Partial OK
                    </label>
                    <input
                      id="py-amt"
                      type="number"
                      min="1"
                      step="0.01"
                      value={payAmountRupees}
                      onChange={(e) => setPayAmountRupees(e.target.value)}
                      placeholder="e.g. 500"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="py-mode" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Payment Mode
                    </label>
                    <select
                      id="py-mode"
                      value={payMode}
                      onChange={(e) => setPayMode(e.target.value as PaymentMode)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                    >
                      {(['UPI', 'Cash', 'Debit Card', 'Credit Card', 'Bank Transfer'] as PaymentMode[]).map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="py-ref" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Reference (Optional)
                  </label>
                  <input
                    id="py-ref"
                    type="text"
                    value={payRef}
                    onChange={(e) => setPayRef(e.target.value)}
                    placeholder="Auto-generated if blank"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Record Payment & Print Receipt
                </button>
                <p className="text-[11px] text-slate-500">
                  All payments are simulations stored locally in integer paise. Overpayments are blocked.
                </p>
              </form>
            </div>

            {/* Invoices List */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-display font-bold text-slate-900 dark:text-white">
                  Recent Invoices ({invoicesWithSummary.length})
                </h2>
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {(['All', 'Outstanding', 'Paid'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setBillingFilter(f)}
                      className={`px-3 py-1 rounded-md text-xs font-semibold ${
                        billingFilter === f
                          ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-left text-slate-600 dark:text-slate-400">
                    <tr>
                      <th className="py-2.5 px-4 font-semibold">Invoice #</th>
                      <th className="py-2.5 px-4 font-semibold">Patient</th>
                      <th className="py-2.5 px-4 font-semibold">Status</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Total</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Net Paid</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Balance</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {invoicesWithSummary.slice(0, 20).map(({ inv, summary, patient }) => {
                      const lastPay = state.payments.find((p) => p.invoiceId === inv.id);
                      return (
                        <tr key={inv.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                          <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 dark:text-white">{inv.invoiceNumber}</td>
                          <td className="py-2.5 px-4">{patient?.fullName}</td>
                          <td className="py-2.5 px-4 font-medium">{summary.status}</td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums">{formatINR(summary.subtotalPaise)}</td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                            {formatINR(summary.netPaidPaise)}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-400">
                            {formatINR(summary.outstandingPaise)}
                          </td>
                          <td className="py-2.5 px-4 text-right space-x-2 whitespace-nowrap">
                            {summary.outstandingPaise > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPayInvoiceId(inv.id);
                                  setPayAmountRupees(String(summary.outstandingPaise / 100));
                                }}
                                className="text-teal-700 dark:text-teal-400 font-semibold hover:underline"
                              >
                                Collect
                              </button>
                            )}
                            {lastPay && (
                              <button
                                type="button"
                                onClick={() => openPrint({ type: 'payment-receipt', invoiceId: inv.id, paymentId: lastPay.id })}
                                className="text-slate-600 dark:text-slate-300 hover:underline"
                              >
                                Receipt
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
};
