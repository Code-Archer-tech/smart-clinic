import React, { useMemo, useState } from 'react';
import { Calendar, ReceiptIndianRupee, FileText, Printer } from 'lucide-react';
import { useClinic } from '../../store/ClinicContext';
import { calculateInvoiceSummary, formatINR, getTodayIST } from '../../utils/clinicLogic';
import { LiveTokenTracker } from '../public/LiveTokenTracker';

export const PatientPortal: React.FC = () => {
  const {
    state,
    activePatientId,
    setActivePatientId,
    updateAppointmentStatus,
    rescheduleAppointment,
    openPrint,
    navigateTo,
    pushToast,
  } = useClinic();

  const patient = state.patients.find((p) => p.id === activePatientId) || state.patients[0];
  const [tab, setTab] = useState<'tracking' | 'appointments' | 'receipts'>('tracking');
  const [reschedId, setReschedId] = useState<string | null>(null);
  const [newDate, setNewDate] = useState(getTodayIST());
  const [newSlot, setNewSlot] = useState('11:00');

  const myAppointments = useMemo(
    () => state.appointments.filter((a) => a.patientId === patient.id),
    [state.appointments, patient.id]
  );
  const myInvoices = useMemo(
    () => state.invoices.filter((i) => i.patientId === patient.id),
    [state.invoices, patient.id]
  );
  const myConsultations = useMemo(
    () => state.consultations.filter((c) => c.patientId === patient.id),
    [state.consultations, patient.id]
  );
  const myLatestToken = useMemo(
    () => state.tokens.find((t) => t.patientId === patient.id && t.date === getTodayIST()),
    [state.tokens, patient.id]
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-5 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-teal-700 dark:text-teal-400">
              Patient Portal Demo · {patient.uhid}
            </p>
            <h1 className="text-xl font-display font-bold text-slate-900 dark:text-white mt-0.5">
              Welcome, {patient.fullName}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Privacy-safe view showing only your appointments, tokens, and receipts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Switch demo patient profile"
              value={patient.id}
              onChange={(e) => setActivePatientId(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
            >
              {state.patients.slice(0, 20).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.uhid})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => navigateTo('public', 'booking')}
              className="rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
            >
              Book New Visit
            </button>
          </div>
        </header>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg w-fit">
          {([
            { id: 'tracking', label: 'Live Token Tracker', icon: Calendar },
            { id: 'appointments', label: `My Appointments (${myAppointments.length})`, icon: FileText },
            { id: 'receipts', label: `Receipts & Rx (${myInvoices.length})`, icon: ReceiptIndianRupee },
          ] as const).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold whitespace-nowrap ${
                tab === id
                  ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {tab === 'tracking' && <LiveTokenTracker defaultTokenId={myLatestToken?.id} />}

        {tab === 'appointments' && (
          <div className="space-y-3">
            {myAppointments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
                No appointments found for {patient.fullName}.
              </div>
            ) : (
              myAppointments.map((a) => {
                const doc = state.doctors.find((d) => d.id === a.doctorId);
                return (
                  <div key={a.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">{a.reference} · {a.status}</p>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">{doc?.name} ({a.department})</p>
                        <p className="text-xs font-mono text-slate-500 tabular-nums">{a.date} · {a.timeSlot} IST</p>
                      </div>
                      {a.status !== 'Cancelled' && a.status !== 'Completed' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setReschedId(a.id);
                              setNewDate(a.date);
                              setNewSlot(a.timeSlot);
                            }}
                            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            Reschedule
                          </button>
                          <button
                            type="button"
                            onClick={() => updateAppointmentStatus(a.id, 'Cancelled')}
                            className="rounded-lg border border-red-300 dark:border-red-800 px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-400"
                          >
                            Cancel
                          </button>
                        </div>
                      )}
                    </div>

                    {reschedId === a.id && (
                      <div className="flex flex-wrap items-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-1">New Date</label>
                          <input type="date" min={getTodayIST()} value={newDate} onChange={(e) => setNewDate(e.target.value)} className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs font-mono" />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-1">New Time (IST)</label>
                          <input type="time" value={newSlot} onChange={(e) => setNewSlot(e.target.value)} className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs font-mono" />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const r = rescheduleAppointment(a.id, newDate, newSlot);
                            if (!r.ok) pushToast('Cannot reschedule', r.error, 'error');
                            else setReschedId(null);
                          }}
                          className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Confirm Change
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'receipts' && (
          <div className="space-y-4">
            {myInvoices.map((inv) => {
              const sum = calculateInvoiceSummary(inv, state.payments, state.refunds, state.creditNotes);
              const pay = state.payments.find((p) => p.invoiceId === inv.id);
              return (
                <div key={inv.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs font-bold text-slate-900 dark:text-white">{inv.invoiceNumber}</p>
                    <p className="text-xs text-slate-500 tabular-nums">{inv.date} · {sum.status} · Total {formatINR(sum.subtotalPaise)}</p>
                  </div>
                  {pay && (
                    <button
                      type="button"
                      onClick={() => openPrint({ type: 'payment-receipt', invoiceId: inv.id, paymentId: pay.id })}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold"
                    >
                      <Printer className="h-3.5 w-3.5" /> Receipt
                    </button>
                  )}
                </div>
              );
            })}
            {myConsultations.map((c) => (
              <div key={c.id} className="rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/40 dark:bg-teal-950/30 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-xs font-bold text-teal-800 dark:text-teal-300">OPD Prescription · {c.date}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{c.reason}</p>
                </div>
                <button
                  type="button"
                  onClick={() => openPrint({ type: 'opd-prescription', consultationId: c.id })}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Printer className="h-3.5 w-3.5" /> Print Rx
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
