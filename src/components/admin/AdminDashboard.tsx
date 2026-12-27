import React, { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Stethoscope,
  Users,
  UserRound,
  CalendarClock,
  ReceiptIndianRupee,
  RotateCcw,
  BarChart3,
  ShieldAlert,
  DatabaseBackup,
  Settings,
  IndianRupee,
  Printer,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useClinic } from '../../store/ClinicContext';
import { calculateInvoiceSummary, formatINR, getTodayIST, rupeesToPaise } from '../../utils/clinicLogic';
import { DEPARTMENTS } from '../../data/seedData';
import type { DoctorLeave, ShiftType, StaffMember } from '../../types';
import { BrandLogo } from '../shared/BrandLogo';
import { DoctorAvatar } from '../shared/DoctorAvatar';
import { AdminRefundsCredits } from './AdminRefundsCredits';
import { AdminReports } from './AdminReports';

const ADMIN_NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'doctors', label: 'Doctors & Fees', icon: Stethoscope },
  { id: 'schedules', label: 'Schedules & Leaves', icon: CalendarClock },
  { id: 'staff', label: 'Staff & Roles', icon: Users },
  { id: 'patients', label: 'Patients', icon: UserRound },
  { id: 'appointments', label: 'Appointments', icon: CalendarClock },
  { id: 'billing', label: 'Billing & Invoices', icon: ReceiptIndianRupee },
  { id: 'refunds', label: 'Refunds & Credits', icon: RotateCcw },
  { id: 'rate-card', label: 'Rate Card', icon: IndianRupee },
  { id: 'reports', label: 'Reports & Exports', icon: BarChart3 },
  { id: 'audit', label: 'Audit History', icon: ShieldAlert },
  { id: 'backups', label: 'Backup Simulation', icon: DatabaseBackup },
  { id: 'settings', label: 'Clinic Settings', icon: Settings },
] as const;

const PIE_COLORS = ['#0f766e', '#059669', '#1e3a5f', '#0d9488', '#64748b'];

export const AdminDashboard: React.FC = () => {
  const {
    state,
    subTab,
    setSubTab,
    toggleDoctorAvailability,
    saveDoctor,
    addDoctorLeave,
    removeDoctorLeave,
    addHoliday,
    removeHoliday,
    saveStaff,
    toggleStaffActive,
    updateAppointmentStatus,
    updateClinicSettings,
    simulateBackup,
    simulateRestore,
    openPrint,
    pushToast,
  } = useClinic();

  const activeTab = ADMIN_NAV.some((n) => n.id === subTab) ? subTab : 'overview';
  const today = getTodayIST();

  // Filter states
  const [auditCat, setAuditCat] = useState<string>('All');
  const [patientSearch, setPatientSearch] = useState('');
  const [aptFilter, setAptFilter] = useState('All');

  // Inline quick add states
  const [newLeave, setNewLeave] = useState({ doctorId: 'doc-1', date: today, type: 'Planned Leave' as DoctorLeave['type'], reason: '' });
  const [newHoliday, setNewHoliday] = useState({ date: '', title: '' });
  const [newStaff, setNewStaff] = useState({ name: '', role: 'Receptionist' as StaffMember['role'], department: 'Front Desk', email: '', phone: '', shift: 'Morning' as ShiftType });
  const [feeEdits, setFeeEdits] = useState<Record<string, string>>({});

  // KPI metrics
  const kpis = useMemo(() => {
    const todayApts = state.appointments.filter((a) => a.date === today);
    const completedToday = state.tokens.filter((t) => t.date === today && t.status === 'Completed').length;
    const waitingNow = state.tokens.filter((t) => t.date === today && (t.status === 'Waiting' || t.status === 'Called')).length;
    const consultingNow = state.tokens.filter((t) => t.date === today && t.status === 'Consulting').length;
    const activeDocs = state.doctors.filter((d) => d.available).length;
    const cancelledToday = todayApts.filter((a) => a.status === 'Cancelled').length;
    const todayRevenue = state.payments.filter((p) => p.date === today).reduce((s, p) => s + p.amountPaise, 0);
    const totalRefunds = state.refunds.reduce((s, r) => s + r.amountPaise, 0);
    const outstanding = state.invoices.reduce(
      (s, inv) => s + calculateInvoiceSummary(inv, state.payments, state.refunds, state.creditNotes).outstandingPaise,
      0
    );
    return {
      todayApts: todayApts.length,
      totalPatients: state.patients.length,
      completedToday,
      activeDocs,
      waitingNow,
      consultingNow,
      todayRevenue,
      outstanding,
      totalRefunds,
      cancelledToday,
    };
  }, [state, today]);

  const paymentMethodData = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of state.payments) {
      map.set(p.mode, (map.get(p.mode) || 0) + Math.round(p.amountPaise / 100));
    }
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [state.payments]);

  const doctorStatsData = useMemo(() => {
    return state.doctors.slice(0, 8).map((d) => ({
      name: d.name.replace(/^Dr\.\s+/, '').split(' ')[0],
      appointments: state.appointments.filter((a) => a.doctorId === d.id).length,
      tokens: state.tokens.filter((t) => t.doctorId === d.id).length,
    }));
  }, [state.doctors, state.appointments, state.tokens]);

  const filteredPatients = useMemo(() => {
    const q = patientSearch.trim().toLowerCase();
    return state.patients
      .filter((p) => !q || p.fullName.toLowerCase().includes(q) || p.uhid.toLowerCase().includes(q) || p.mobile.includes(q))
      .slice(0, 40);
  }, [state.patients, patientSearch]);

  const filteredAudit = useMemo(
    () => state.auditLogs.filter((l) => auditCat === 'All' || l.category === auditCat),
    [state.auditLogs, auditCat]
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-64 shrink-0 lg:sticky lg:top-[38px] lg:h-[calc(100vh-38px)] lg:overflow-y-auto border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col gap-4">
        <div className="px-2 pt-1">
          <BrandLogo variant="clinic" clinicName={state.settings.clinicName} size="sm" />
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">Administrator Console</p>
        </div>
        <nav className="flex lg:flex-col gap-1 overflow-x-auto" aria-label="Administrator navigation">
          {ADMIN_NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === id
                  ? 'bg-teal-700 text-white font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 lg:p-8 max-w-[1440px] w-full space-y-6 overflow-x-hidden">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <p className="text-xs font-mono text-teal-700 dark:text-teal-400">
              Administrator Demo · Dr. Kavita Rao
            </p>
            <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
              {ADMIN_NAV.find((n) => n.id === activeTab)?.label}
            </h1>
          </div>
          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Clinic Date: {today} IST
          </p>
        </header>

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {[
                { label: "Today's Appointments", value: String(kpis.todayApts) },
                { label: 'Registered Patients', value: String(kpis.totalPatients) },
                { label: 'Completed Today', value: String(kpis.completedToday) },
                { label: 'Active Doctors', value: `${kpis.activeDocs} / ${state.doctors.length}` },
                { label: 'Patients Waiting', value: String(kpis.waitingNow) },
                { label: 'In Consultation', value: String(kpis.consultingNow) },
                { label: "Today's Collection", value: formatINR(kpis.todayRevenue) },
                { label: 'Outstanding Dues', value: formatINR(kpis.outstanding) },
                { label: 'Total Refunds', value: formatINR(kpis.totalRefunds) },
                { label: 'Cancelled Today', value: String(kpis.cancelledToday) },
              ].map((m) => (
                <div key={m.label} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{m.label}</p>
                  <p className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {m.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              {/* 30-day revenue graph */}
              <section className="xl:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <h2 className="text-sm font-display font-bold text-slate-900 dark:text-white mb-4">
                  30-Day Revenue Trend (INR)
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={state.dailyStats.map((d) => ({ ...d, rev: Math.round(d.revenuePaise / 100) }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} interval={4} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 12, color: '#fff' }}
                      />
                      <Area type="monotone" dataKey="rev" name="Revenue (₹)" stroke="#0f766e" fill="#0f766e" fillOpacity={0.14} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </section>

              {/* Payment Method Breakdown */}
              <section className="xl:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <h2 className="text-sm font-display font-bold text-slate-900 dark:text-white mb-4">
                  Payment Method Breakdown (₹)
                </h2>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={paymentMethodData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={76} paddingAngle={2}>
                        {paymentMethodData.map((entry, idx) => (
                          <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 12, color: '#fff' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
                  {paymentMethodData.map((d, i) => (
                    <div key={d.name} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                        <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                        {d.name}
                      </span>
                      <span className="font-mono font-semibold tabular-nums">₹{d.value.toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              {/* Doctor-wise stats */}
              <section className="xl:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <h2 className="text-sm font-display font-bold text-slate-900 dark:text-white mb-4">
                  Doctor-Wise Consultation Volume
                </h2>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={doctorStatsData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 12, color: '#fff' }} />
                      <Bar dataKey="appointments" name="Appointments" fill="#0f766e" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="tokens" name="Today Tokens" fill="#059669" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              {/* Appointment Trend */}
              <section className="xl:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <h2 className="text-sm font-display font-bold text-slate-900 dark:text-white mb-4">
                  Appointment & Consultation Trend (30 Days)
                </h2>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={state.dailyStats}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} interval={5} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 12, color: '#fff' }} />
                      <Area type="monotone" dataKey="appointments" name="Appointments" stroke="#1e3a5f" fill="#1e3a5f" fillOpacity={0.12} strokeWidth={2} />
                      <Area type="monotone" dataKey="consultations" name="Completed" stroke="#059669" fill="#059669" fillOpacity={0.12} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </div>
          </div>
        )}

        {/* DOCTORS & FEES */}
        {activeTab === 'doctors' && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-left text-slate-600 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4 font-semibold">Doctor</th>
                  <th className="py-3 px-4 font-semibold">Department</th>
                  <th className="py-3 px-4 font-semibold">Room</th>
                  <th className="py-3 px-4 font-semibold">Demo Reg #</th>
                  <th className="py-3 px-4 font-semibold">OPD Fee (₹)</th>
                  <th className="py-3 px-4 font-semibold text-right">Availability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.doctors.map((d) => (
                  <tr key={d.id}>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <DoctorAvatar doctor={d} size="sm" />
                        <span className="font-semibold text-slate-900 dark:text-white">{d.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">{d.department}</td>
                    <td className="py-3 px-4 font-mono">{d.room}</td>
                    <td className="py-3 px-4 font-mono text-slate-500">{d.registrationNumber}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          aria-label={`Consultation fee for ${d.name}`}
                          value={feeEdits[d.id] ?? String(d.feePaise / 100)}
                          onChange={(e) => setFeeEdits((prev) => ({ ...prev, [d.id]: e.target.value }))}
                          className="w-24 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 font-mono tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const paise = rupeesToPaise(feeEdits[d.id] ?? String(d.feePaise / 100));
                            if (paise > 0) saveDoctor({ ...d, feePaise: paise });
                          }}
                          className="rounded bg-teal-700 px-2 py-1 text-[11px] font-semibold text-white"
                        >
                          Save
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleDoctorAvailability(d.id)}
                        className={`rounded-md px-3 py-1 text-[11px] font-semibold ${
                          d.available
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                        }`}
                      >
                        {d.available ? 'Active' : 'Unavailable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* SCHEDULES, LEAVES & HOLIDAYS */}
        {activeTab === 'schedules' && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <h2 className="text-sm font-display font-bold text-slate-900 dark:text-white">
                Doctor Leave & Emergency Unavailability
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select value={newLeave.doctorId} onChange={(e) => setNewLeave((s) => ({ ...s, doctorId: e.target.value }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs">
                  {state.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                <input type="date" value={newLeave.date} onChange={(e) => setNewLeave((s) => ({ ...s, date: e.target.value }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono" />
                <select value={newLeave.type} onChange={(e) => setNewLeave((s) => ({ ...s, type: e.target.value as DoctorLeave['type'] }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs">
                  <option>Planned Leave</option>
                  <option>Emergency Unavailable</option>
                  <option>Conference</option>
                </select>
                <input placeholder="Reason" value={newLeave.reason} onChange={(e) => setNewLeave((s) => ({ ...s, reason: e.target.value }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs" />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!newLeave.reason.trim()) {
                    pushToast('Enter leave reason', undefined, 'error');
                    return;
                  }
                  addDoctorLeave(newLeave);
                  setNewLeave((s) => ({ ...s, reason: '' }));
                }}
                className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white"
              >
                Block Doctor Date
              </button>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs pt-2">
                {state.leaves.map((lv) => (
                  <div key={lv.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold">{state.doctors.find((d) => d.id === lv.doctorId)?.name} · <span className="font-mono">{lv.date}</span></p>
                      <p className="text-slate-500">{lv.type}: {lv.reason}</p>
                    </div>
                    <button type="button" onClick={() => removeDoctorLeave(lv.id)} aria-label="Remove leave" className="text-slate-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <h2 className="text-sm font-display font-bold text-slate-900 dark:text-white">
                Clinic Holidays (Blocks All Bookings)
              </h2>
              <div className="flex flex-wrap gap-2">
                <input type="date" value={newHoliday.date} onChange={(e) => setNewHoliday((s) => ({ ...s, date: e.target.value }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono" />
                <input placeholder="Holiday title" value={newHoliday.title} onChange={(e) => setNewHoliday((s) => ({ ...s, title: e.target.value }))} className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs" />
                <button
                  type="button"
                  onClick={() => {
                    if (!newHoliday.date || !newHoliday.title.trim()) return;
                    addHoliday(newHoliday);
                    setNewHoliday({ date: '', title: '' });
                  }}
                  className="rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  Add
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {state.holidays.map((h) => (
                  <div key={h.id} className="py-2 flex items-center justify-between">
                    <span className="font-semibold">{h.title}</span>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-slate-500">{h.date}</span>
                      <button type="button" onClick={() => removeHoliday(h.id)} aria-label="Remove holiday" className="text-slate-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* STAFF */}
        {activeTab === 'staff' && (
          <div className="space-y-5">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid grid-cols-1 sm:grid-cols-6 gap-2.5">
              <input placeholder="Staff full name" value={newStaff.name} onChange={(e) => setNewStaff((s) => ({ ...s, name: e.target.value }))} className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs" />
              <select value={newStaff.role} onChange={(e) => setNewStaff((s) => ({ ...s, role: e.target.value as StaffMember['role'] }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs">
                {(['Administrator', 'Receptionist', 'Doctor', 'Content Editor', 'Nurse', 'Billing Executive'] as const).map((r) => <option key={r}>{r}</option>)}
              </select>
              <select value={newStaff.shift} onChange={(e) => setNewStaff((s) => ({ ...s, shift: e.target.value as ShiftType }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs">
                <option>Morning</option><option>Afternoon</option><option>Evening</option>
              </select>
              <input placeholder="Demo email" value={newStaff.email} onChange={(e) => setNewStaff((s) => ({ ...s, email: e.target.value }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs" />
              <button
                type="button"
                onClick={() => {
                  if (!newStaff.name.trim()) return;
                  saveStaff({ ...newStaff, email: newStaff.email || 'staff@nexuspolyclinic.demo', phone: '9820001999', active: true, joinedDate: today });
                  setNewStaff({ name: '', role: 'Receptionist', department: 'Front Desk', email: '', phone: '', shift: 'Morning' });
                }}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add Staff
              </button>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-left text-slate-600 dark:text-slate-400">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Name</th>
                    <th className="py-3 px-4 font-semibold">Role</th>
                    <th className="py-3 px-4 font-semibold">Shift</th>
                    <th className="py-3 px-4 font-semibold">Demo Email</th>
                    <th className="py-3 px-4 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.staff.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3 px-4 font-semibold">{s.name}</td>
                      <td className="py-3 px-4">{s.role}</td>
                      <td className="py-3 px-4">{s.shift}</td>
                      <td className="py-3 px-4 font-mono text-slate-500">{s.email}</td>
                      <td className="py-3 px-4 text-right">
                        <button type="button" onClick={() => toggleStaffActive(s.id)} className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline">
                          {s.active ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PATIENTS */}
        {activeTab === 'patients' && (
          <div className="space-y-4">
            <input type="text" value={patientSearch} onChange={(e) => setPatientSearch(e.target.value)} placeholder="Search 100 synthetic patients by name, UHID, or mobile…" className="w-full max-w-md rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-xs" />
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-left text-slate-600 dark:text-slate-400">
                  <tr>
                    <th className="py-3 px-4 font-semibold">UHID</th>
                    <th className="py-3 px-4 font-semibold">Name</th>
                    <th className="py-3 px-4 font-semibold">Age / Gender</th>
                    <th className="py-3 px-4 font-semibold">Demo Mobile</th>
                    <th className="py-3 px-4 font-semibold">Registered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredPatients.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 px-4 font-mono text-teal-700 dark:text-teal-400 font-semibold">{p.uhid}</td>
                      <td className="py-2.5 px-4 font-semibold">{p.fullName}</td>
                      <td className="py-2.5 px-4 tabular-nums">{p.age} yrs · {p.gender}</td>
                      <td className="py-2.5 px-4 font-mono">{p.mobile}</td>
                      <td className="py-2.5 px-4 font-mono text-slate-500">{p.registrationDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* APPOINTMENTS */}
        {activeTab === 'appointments' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {['All', 'Confirmed', 'Checked In', 'In Consultation', 'Completed', 'Cancelled'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setAptFilter(st)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    aptFilter === st ? 'bg-teal-700 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-left text-slate-600 dark:text-slate-400">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Ref</th>
                    <th className="py-3 px-4 font-semibold">Date / Slot (IST)</th>
                    <th className="py-3 px-4 font-semibold">Patient</th>
                    <th className="py-3 px-4 font-semibold">Doctor</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.appointments
                    .filter((a) => aptFilter === 'All' || a.status === aptFilter)
                    .slice(0, 35)
                    .map((a) => (
                      <tr key={a.id}>
                        <td className="py-2.5 px-4 font-mono font-bold text-teal-700 dark:text-teal-400">{a.reference}</td>
                        <td className="py-2.5 px-4 font-mono tabular-nums">{a.date} · {a.timeSlot}</td>
                        <td className="py-2.5 px-4">{state.patients.find((p) => p.id === a.patientId)?.fullName}</td>
                        <td className="py-2.5 px-4">{state.doctors.find((d) => d.id === a.doctorId)?.name}</td>
                        <td className="py-2.5 px-4 font-semibold">{a.status}</td>
                        <td className="py-2.5 px-4 text-right">
                          {a.status !== 'Cancelled' && a.status !== 'Completed' && (
                            <button type="button" onClick={() => updateAppointmentStatus(a.id, 'Cancelled')} className="text-red-600 dark:text-red-400 hover:underline font-semibold">
                              Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* BILLING */}
        {activeTab === 'billing' && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-left text-slate-600 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4 font-semibold">Invoice #</th>
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-4 font-semibold">Patient</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Total</th>
                  <th className="py-3 px-4 font-semibold text-right">Net Paid</th>
                  <th className="py-3 px-4 font-semibold text-right">Balance</th>
                  <th className="py-3 px-4 font-semibold text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.invoices.map((inv) => {
                  const s = calculateInvoiceSummary(inv, state.payments, state.refunds, state.creditNotes);
                  const pay = state.payments.find((p) => p.invoiceId === inv.id);
                  return (
                    <tr key={inv.id}>
                      <td className="py-2.5 px-4 font-mono font-bold">{inv.invoiceNumber}</td>
                      <td className="py-2.5 px-4 font-mono">{inv.date}</td>
                      <td className="py-2.5 px-4">{state.patients.find((p) => p.id === inv.patientId)?.fullName}</td>
                      <td className="py-2.5 px-4 font-semibold">{s.status}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">{formatINR(s.subtotalPaise)}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">{formatINR(s.netPaidPaise)}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">{formatINR(s.outstandingPaise)}</td>
                      <td className="py-2.5 px-4 text-right">
                        {pay && (
                          <button type="button" onClick={() => openPrint({ type: 'payment-receipt', invoiceId: inv.id, paymentId: pay.id })} className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400 font-semibold hover:underline">
                            <Printer className="h-3.5 w-3.5" /> Print
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* REFUNDS & CREDITS */}
        {activeTab === 'refunds' && <AdminRefundsCredits />}

        {/* RATE CARD */}
        {activeTab === 'rate-card' && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-left text-slate-600 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4 font-semibold">English</th>
                  <th className="py-3 px-4 font-semibold">हिन्दी</th>
                  <th className="py-3 px-4 font-semibold">मराठी</th>
                  <th className="py-3 px-4 font-semibold text-right">Fee</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.rateCard.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 px-4 font-semibold">{r.name.en}</td>
                    <td className="py-3 px-4">{r.name.hi}</td>
                    <td className="py-3 px-4">{r.name.mr}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold tabular-nums">{formatINR(r.feePaise)}</td>
                    <td className="py-3 px-4">{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* REPORTS */}
        {activeTab === 'reports' && <AdminReports />}

        {/* AUDIT HISTORY */}
        {activeTab === 'audit' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {['All', 'Billing', 'Refund', 'Appointment', 'Token', 'Staff', 'Clinical', 'Content', 'Backup'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setAuditCat(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    auditCat === cat ? 'bg-teal-700 text-white' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
              {filteredAudit.map((l) => (
                <div key={l.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {l.category} · {l.action} <span className="font-mono text-teal-700 dark:text-teal-400">({l.entityRef})</span>
                    </p>
                    <p className="text-slate-500 mt-0.5">{l.actorName} — {l.details}</p>
                  </div>
                  <span className="font-mono text-slate-400 shrink-0 tabular-nums">
                    {new Date(l.timestamp).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* BACKUPS */}
        {activeTab === 'backups' && (
          <div className="space-y-5">
            <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-200">
              <strong>Simulated Data Management:</strong> Encryption labels, backup integrity checks, and restore drills below are product demonstrations using local browser storage — not production cloud security guarantees.
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div>
                <p className="text-xs text-slate-500">Last Backup Snapshot (Simulated)</p>
                <p className="font-mono text-base font-bold text-slate-900 dark:text-white mt-0.5">
                  {new Date(state.lastBackupDate).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
                </p>
                <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1">
                  Scheduled daily backup: Active (Simulated) · Integrity: Verified · Encryption label: AES-256 (Demo)
                </p>
              </div>
              <button type="button" onClick={simulateBackup} className="rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800">
                Run Manual Backup Simulation
              </button>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {state.backups.map((b) => (
                <div key={b.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono font-bold text-slate-900 dark:text-white">
                      {b.id} · {b.type} · {b.sizeLabel} ({b.recordsCount} records)
                    </p>
                    <p className="text-slate-500 font-mono mt-0.5">{b.checksum} · Integrity: {b.integrity}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => simulateRestore(b.id)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Simulate Restore
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CLINIC SETTINGS */}
        {activeTab === 'settings' && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 max-w-3xl space-y-4">
            <h2 className="text-sm font-display font-bold text-slate-900 dark:text-white">
              White-Label Clinic Configuration
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Clinic Name</label>
                <input
                  value={state.settings.clinicName}
                  onChange={(e) => updateClinicSettings({ clinicName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Phone</label>
                <input
                  value={state.settings.phone}
                  onChange={(e) => updateClinicSettings({ phone: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-slate-500 mb-1">Address</label>
                <input
                  value={state.settings.address}
                  onChange={(e) => updateClinicSettings({ address: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Slot Duration (Minutes)</label>
                <select
                  value={state.settings.slotDurationMinutes}
                  onChange={(e) => updateClinicSettings({ slotDurationMinutes: Number(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono"
                >
                  <option value={10}>10 min</option>
                  <option value={15}>15 min</option>
                  <option value={20}>20 min</option>
                  <option value={30}>30 min</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Timezone / Currency</label>
                <input disabled value="Asia/Kolkata (IST) · INR (₹)" className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/50 px-3 py-2 text-sm font-mono text-slate-500" />
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              Changes reflect immediately across the public website, waiting room TV screen, and printed A4 letterheads. Departments configured: {DEPARTMENTS.length}.
            </p>
          </div>
        )}
      </main>
    </div>
  );
};
