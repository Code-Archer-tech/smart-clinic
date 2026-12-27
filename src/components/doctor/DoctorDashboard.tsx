import React, { useMemo, useState } from 'react';
import {
  Play,
  CheckCircle2,
  Printer,
  Plus,
  Trash2,
  Stethoscope,
  Calendar,
  History,
  FileText,
} from 'lucide-react';
import { useClinic } from '../../store/ClinicContext';
import { getTodayIST } from '../../utils/clinicLogic';
import type { PrescriptionMedicine } from '../../types';
import { DoctorAvatar } from '../shared/DoctorAvatar';

export const DoctorDashboard: React.FC = () => {
  const {
    state,
    activeDoctorId,
    setActiveDoctorId,
    updateTokenStatus,
    saveConsultation,
    openPrint,
    pushToast,
  } = useClinic();

  const today = getTodayIST();
  const doctor = state.doctors.find((d) => d.id === activeDoctorId) || state.doctors[0];

  // Strictly scoped to this doctor's own queue & patients
  const myTokens = useMemo(
    () =>
      state.tokens
        .filter((t) => t.doctorId === doctor.id && t.date === today)
        .sort((a, b) => a.tokenNumber - b.tokenNumber),
    [state.tokens, doctor.id, today]
  );

  const myAppointments = useMemo(
    () => state.appointments.filter((a) => a.doctorId === doctor.id && a.date === today),
    [state.appointments, doctor.id, today]
  );

  const activeToken =
    myTokens.find((t) => t.status === 'Consulting') ||
    myTokens.find((t) => t.status === 'Called') ||
    myTokens.find((t) => t.status === 'Waiting') ||
    myTokens[0];

  const [selectedTokenId, setSelectedTokenId] = useState<string>(activeToken?.id || '');
  const currentToken = myTokens.find((t) => t.id === selectedTokenId) || activeToken;
  const currentPatient = currentToken
    ? state.patients.find((p) => p.id === currentToken.patientId)
    : undefined;

  // Clinical form (explicitly clinician-entered, no automated medical suggestions)
  const [bp, setBp] = useState('');
  const [pulse, setPulse] = useState('');
  const [temp, setTemp] = useState('');
  const [weight, setWeight] = useState('');
  const [clinicianNotes, setClinicianNotes] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [investigations, setInvestigations] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpAdvice, setFollowUpAdvice] = useState('');
  const [medicines, setMedicines] = useState<PrescriptionMedicine[]>([]);
  const [docTab, setDocTab] = useState<'queue' | 'schedule' | 'history'>('queue');

  const patientHistory = useMemo(() => {
    if (!currentPatient) return [];
    return state.consultations.filter((c) => c.patientId === currentPatient.id);
  }, [state.consultations, currentPatient]);

  const addMedicineRow = () => {
    setMedicines((prev) => [
      ...prev,
      {
        id: `med-${Date.now()}-${prev.length}`,
        name: '',
        strength: '',
        dosage: '',
        frequency: '',
        duration: '',
        instructions: '',
      },
    ]);
  };

  const resetForm = () => {
    setBp('');
    setPulse('');
    setTemp('');
    setWeight('');
    setClinicianNotes('');
    setDiagnosis('');
    setInvestigations('');
    setFollowUpDate('');
    setFollowUpAdvice('');
    setMedicines([]);
  };

  const handleSaveConsultation = (complete: boolean) => {
    if (!currentPatient || !currentToken) {
      pushToast('Select a patient from your queue', undefined, 'error');
      return;
    }
    const cleanedMeds = medicines.filter((m) => m.name.trim().length > 0);
    const saved = saveConsultation({
      patientId: currentPatient.id,
      doctorId: doctor.id,
      appointmentId: currentToken.appointmentId,
      tokenId: currentToken.id,
      date: today,
      reason: currentToken.reason,
      clinicianNotes: clinicianNotes.trim(),
      diagnosis: diagnosis.trim(),
      vitals: { bp, pulse, temp, weight },
      medicines: cleanedMeds,
      investigations: investigations.trim(),
      followUpDate: followUpDate || undefined,
      followUpAdvice: followUpAdvice.trim(),
      completeToken: complete,
    });
    openPrint({
      type: 'opd-prescription',
      consultationId: saved.id,
      patientId: currentPatient.id,
      doctorId: doctor.id,
      tokenId: currentToken.id,
      appointmentId: currentToken.appointmentId,
    });
    if (complete) resetForm();
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-5 lg:p-8">
      <div className="mx-auto max-w-[1440px] space-y-6">
        {/* Header */}
        <header className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <DoctorAvatar doctor={doctor} size="lg" />
            <div>
              <p className="text-xs font-mono text-teal-700 dark:text-teal-400">
                Doctor Clinical Workspace · Assigned Patients Only
              </p>
              <h1 className="text-xl font-display font-bold text-slate-900 dark:text-white">
                {doctor.name}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {doctor.department} · {doctor.room} · {doctor.registrationNumber}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="doc-switch" className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Preview Doctor:
            </label>
            <select
              id="doc-switch"
              value={activeDoctorId}
              onChange={(e) => {
                setActiveDoctorId(e.target.value);
                setSelectedTokenId('');
              }}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-medium"
            >
              {state.doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.department})
                </option>
              ))}
            </select>
          </div>
        </header>

        {/* Sub-nav */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg w-fit">
          {([
            { id: 'queue', label: `Patient Queue (${myTokens.length})`, icon: Stethoscope },
            { id: 'schedule', label: `Today’s Schedule (${myAppointments.length})`, icon: Calendar },
            { id: 'history', label: 'Visit History', icon: History },
          ] as const).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setDocTab(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                docTab === id
                  ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {docTab === 'queue' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Left Queue Column */}
            <section className="xl:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden h-fit">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-sm font-display font-bold text-slate-900 dark:text-white">
                  Assigned Queue · {today}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Showing only patients assigned to {doctor.name}.
                </p>
              </div>
              {myTokens.length === 0 ? (
                <p className="p-6 text-xs text-slate-500 text-center">
                  No patients in your queue yet today.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {myTokens.map((t) => {
                    const pat = state.patients.find((p) => p.id === t.patientId);
                    const selected = currentToken?.id === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTokenId(t.id)}
                        className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                          selected
                            ? 'bg-teal-50 dark:bg-teal-950/60'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-teal-700 dark:text-teal-400">
                              #{t.tokenLabel}
                            </span>
                            <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                              {pat?.fullName}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 truncate mt-0.5">{t.reason}</p>
                        </div>
                        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 shrink-0">
                          {t.status}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Right Clinical Workspace */}
            <section className="xl:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              {!currentToken || !currentPatient ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Select a patient from your queue to start consultation.
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                    <div>
                      <p className="font-mono text-xs text-teal-700 dark:text-teal-400">
                        Token #{currentToken.tokenLabel} · {currentPatient.uhid}
                      </p>
                      <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white mt-0.5">
                        {currentPatient.fullName}
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 tabular-nums">
                        {currentPatient.age} yrs · {currentPatient.gender} · Blood Group: {currentPatient.bloodGroup || '—'} · Reason: {currentToken.reason}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {currentToken.status !== 'Consulting' && currentToken.status !== 'Completed' && (
                        <button
                          type="button"
                          onClick={() => updateTokenStatus(currentToken.id, 'Consulting')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                        >
                          <Play className="h-3.5 w-3.5" /> Start Consultation
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          openPrint({
                            type: 'opd-prescription',
                            patientId: currentPatient.id,
                            doctorId: doctor.id,
                            tokenId: currentToken.id,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Printer className="h-3.5 w-3.5" /> Blank A4 Rx
                      </button>
                    </div>
                  </div>

                  {/* Vitals */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label htmlFor="v-bp" className="block text-[11px] text-slate-500 mb-1">BP (mmHg)</label>
                      <input id="v-bp" value={bp} onChange={(e) => setBp(e.target.value)} placeholder="e.g. 120/80" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono" />
                    </div>
                    <div>
                      <label htmlFor="v-pulse" className="block text-[11px] text-slate-500 mb-1">Pulse (bpm)</label>
                      <input id="v-pulse" value={pulse} onChange={(e) => setPulse(e.target.value)} placeholder="e.g. 72" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono" />
                    </div>
                    <div>
                      <label htmlFor="v-temp" className="block text-[11px] text-slate-500 mb-1">Temp (°F)</label>
                      <input id="v-temp" value={temp} onChange={(e) => setTemp(e.target.value)} placeholder="e.g. 98.6" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono" />
                    </div>
                    <div>
                      <label htmlFor="v-wt" className="block text-[11px] text-slate-500 mb-1">Weight (kg)</label>
                      <input id="v-wt" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="e.g. 68" className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono" />
                    </div>
                  </div>

                  {/* Clinician Notes & Diagnosis */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="cl-notes" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Clinician-Entered Notes
                      </label>
                      <textarea
                        id="cl-notes"
                        rows={3}
                        value={clinicianNotes}
                        onChange={(e) => setClinicianNotes(e.target.value)}
                        placeholder="Entered manually by the treating doctor…"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label htmlFor="cl-dx" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Diagnosis (Doctor Entered)
                      </label>
                      <textarea
                        id="cl-dx"
                        rows={3}
                        value={diagnosis}
                        onChange={(e) => setDiagnosis(e.target.value)}
                        placeholder="No auto-diagnosis. Enter clinical findings manually…"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  {/* Prescription Builder */}
                  <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <FileText className="h-4 w-4 text-teal-700 dark:text-teal-400" />
                          Prescription Builder (Manual Entry Only)
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Leave blank if writing by hand on the printed A4 OPD letterhead.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={addMedicineRow}
                        className="inline-flex items-center gap-1 rounded-lg border border-teal-700/40 px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/50"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Row
                      </button>
                    </div>

                    {medicines.map((m, idx) => (
                      <div key={m.id} className="grid grid-cols-2 sm:grid-cols-6 gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3">
                        <input
                          type="text"
                          placeholder="Medicine name"
                          aria-label={`Medicine ${idx + 1} name`}
                          value={m.name}
                          onChange={(e) => setMedicines((prev) => prev.map((x) => (x.id === m.id ? { ...x, name: e.target.value } : x)))}
                          className="col-span-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Strength"
                          value={m.strength}
                          onChange={(e) => setMedicines((prev) => prev.map((x) => (x.id === m.id ? { ...x, strength: e.target.value } : x)))}
                          className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Dosage"
                          value={m.dosage}
                          onChange={(e) => setMedicines((prev) => prev.map((x) => (x.id === m.id ? { ...x, dosage: e.target.value } : x)))}
                          className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Frequency"
                          value={m.frequency}
                          onChange={(e) => setMedicines((prev) => prev.map((x) => (x.id === m.id ? { ...x, frequency: e.target.value } : x)))}
                          className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs"
                        />
                        <div className="flex gap-1">
                          <input
                            type="text"
                            placeholder="Duration"
                            value={m.duration}
                            onChange={(e) => setMedicines((prev) => prev.map((x) => (x.id === m.id ? { ...x, duration: e.target.value } : x)))}
                            className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => setMedicines((prev) => prev.filter((x) => x.id !== m.id))}
                            aria-label="Remove medicine row"
                            className="text-slate-400 hover:text-red-600 px-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <input
                          type="text"
                          placeholder="Instructions (e.g. Demo entry only)"
                          value={m.instructions}
                          onChange={(e) => setMedicines((prev) => prev.map((x) => (x.id === m.id ? { ...x, instructions: e.target.value } : x)))}
                          className="col-span-2 sm:col-span-6 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="md:col-span-2">
                      <label htmlFor="cl-inv" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Investigations
                      </label>
                      <input
                        id="cl-inv"
                        type="text"
                        value={investigations}
                        onChange={(e) => setInvestigations(e.target.value)}
                        placeholder="Optional clinician-entered tests"
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label htmlFor="cl-fu" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Follow-Up Date
                      </label>
                      <input
                        id="cl-fu"
                        type="date"
                        min={today}
                        value={followUpDate}
                        onChange={(e) => setFollowUpDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="cl-adv" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Follow-Up Advice
                    </label>
                    <input
                      id="cl-adv"
                      type="text"
                      value={followUpAdvice}
                      onChange={(e) => setFollowUpAdvice(e.target.value)}
                      placeholder="General instructions entered by doctor"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => handleSaveConsultation(false)}
                      className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      Save & Print Rx
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveConsultation(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Complete Consultation & Print
                    </button>
                  </div>
                </>
              )}
            </section>
          </div>
        )}

        {docTab === 'schedule' && (
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-left text-slate-600 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4 font-semibold">Ref</th>
                  <th className="py-3 px-4 font-semibold">Slot (IST)</th>
                  <th className="py-3 px-4 font-semibold">Patient</th>
                  <th className="py-3 px-4 font-semibold">Reason</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {myAppointments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-500">
                      No scheduled appointments for {doctor.name} today.
                    </td>
                  </tr>
                ) : (
                  myAppointments.map((a) => {
                    const p = state.patients.find((x) => x.id === a.patientId);
                    return (
                      <tr key={a.id}>
                        <td className="py-3 px-4 font-mono font-semibold text-teal-700 dark:text-teal-400">{a.reference}</td>
                        <td className="py-3 px-4 font-mono tabular-nums">{a.timeSlot}</td>
                        <td className="py-3 px-4 font-medium">{p?.fullName}</td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{a.reason}</td>
                        <td className="py-3 px-4 font-semibold">{a.status}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </section>
        )}

        {docTab === 'history' && (
          <section className="space-y-3">
            {patientHistory.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
                No prior demo consultation records for {currentPatient?.fullName || 'this patient'}.
              </div>
            ) : (
              patientHistory.map((c) => (
                <div key={c.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 text-xs">
                    <p className="font-mono text-teal-700 dark:text-teal-400 font-semibold">{c.date}</p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{c.diagnosis || c.reason}</p>
                    <p className="text-slate-600 dark:text-slate-400">{c.clinicianNotes}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openPrint({ type: 'opd-prescription', consultationId: c.id })}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold whitespace-nowrap hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Print Rx
                  </button>
                </div>
              ))
            )}
          </section>
        )}
      </div>
    </div>
  );
};
