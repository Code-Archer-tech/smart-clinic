import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ShieldCheck, Calendar, Clock, AlertCircle, RefreshCw } from 'lucide-react';
import { useClinic } from '../../store/ClinicContext';
import {
  DEMO_OTP_CODE,
  OTP_EXPIRY_MS,
  OTP_RESEND_COOLDOWN_SEC,
  formatINR,
  getAvailableSlotsForDoctor,
  getTodayIST,
  verifyDemoOtp,
} from '../../utils/clinicLogic';
import type { Appointment } from '../../types';

interface OnlineBookingModuleProps {
  preselectedDoctorId?: string;
}

export const OnlineBookingModule: React.FC<OnlineBookingModuleProps> = ({
  preselectedDoctorId,
}) => {
  const { state, registerPatient, createAppointment, navigateTo, setActivePatientId } = useClinic();
  const today = getTodayIST();

  const [patientName, setPatientName] = useState('');
  const [age, setAge] = useState('32');
  const [gender, setGender] = useState<'Female' | 'Male' | 'Other'>('Female');
  const [mobile, setMobile] = useState('');
  const [doctorId, setDoctorId] = useState(preselectedDoctorId || state.doctors[0]?.id || '');
  const [date, setDate] = useState(today);
  const [timeSlot, setTimeSlot] = useState('');
  const [reason, setReason] = useState('');
  const [consent, setConsent] = useState(false);

  // OTP Simulation state
  const [otpIssuedAt, setOtpIssuedAt] = useState<number | undefined>();
  const [otpInput, setOtpInput] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpError, setOtpError] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [expirySecLeft, setExpirySecLeft] = useState(0);

  const [formError, setFormError] = useState('');
  const [confirmed, setConfirmed] = useState<Appointment | null>(null);

  useEffect(() => {
    if (preselectedDoctorId) setDoctorId(preselectedDoctorId);
  }, [preselectedDoctorId]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCooldown((c) => (c > 0 ? c - 1 : 0));
      if (otpIssuedAt && !otpVerified) {
        const left = Math.max(0, Math.ceil((OTP_EXPIRY_MS - (Date.now() - otpIssuedAt)) / 1000));
        setExpirySecLeft(left);
      } else {
        setExpirySecLeft(0);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [otpIssuedAt, otpVerified]);

  const selectedDoctor = state.doctors.find((d) => d.id === doctorId);

  const slotInfo = useMemo(() => {
    if (!selectedDoctor) return { slots: [], unavailableReason: 'Select a doctor' };
    return getAvailableSlotsForDoctor(
      selectedDoctor,
      date,
      state.settings.slotDurationMinutes,
      state.appointments,
      state.leaves,
      state.holidays
    );
  }, [selectedDoctor, date, state.settings.slotDurationMinutes, state.appointments, state.leaves, state.holidays]);

  const handleSendOtp = () => {
    setOtpError('');
    setFormError('');
    const digits = mobile.replace(/\D/g, '');
    if (digits.length < 10) {
      setOtpError('Enter a fictional 10-digit mobile number (e.g. 9820012345).');
      return;
    }
    const now = Date.now();
    setOtpIssuedAt(now);
    setOtpVerified(false);
    setOtpInput('');
    setCooldown(OTP_RESEND_COOLDOWN_SEC);
    setExpirySecLeft(Math.ceil(OTP_EXPIRY_MS / 1000));
  };

  const handleVerifyOtp = () => {
    setOtpError('');
    const res = verifyDemoOtp(otpInput, otpIssuedAt, Date.now());
    if (!res.valid) {
      setOtpError(res.error || 'Invalid OTP');
      return;
    }
    setOtpVerified(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!patientName.trim()) {
      setFormError('Enter patient full name.');
      return;
    }
    if (!otpVerified) {
      setFormError('Verify your mobile number with the demo OTP (123456) before booking.');
      return;
    }
    if (!doctorId) {
      setFormError('Select a doctor.');
      return;
    }
    if (!timeSlot) {
      setFormError('Select an available consultation time slot.');
      return;
    }
    if (!consent) {
      setFormError('Please check the consent box to proceed with the simulated booking.');
      return;
    }

    const cleanMobile = mobile.replace(/\D/g, '').slice(-10);
    // Find exact matching patient by name+mobile or register a new family/patient record
    const existing = state.patients.find(
      (p) => p.mobile === cleanMobile && p.fullName.toLowerCase() === patientName.trim().toLowerCase()
    );
    const patient =
      existing ||
      registerPatient({
        fullName: patientName.trim(),
        age: Math.max(1, Number(age) || 30),
        gender,
        mobile: cleanMobile,
        relationLabel: 'Online Booking',
      });

    const res = createAppointment({
      patientId: patient.id,
      doctorId,
      date,
      timeSlot,
      reason: reason.trim() || 'Online OPD appointment',
      source: 'Online',
      otpVerified: true,
    });

    if (!res.ok || !res.appointment) {
      setFormError(res.error || 'Could not confirm booking.');
      return;
    }

    setActivePatientId(patient.id);
    setConfirmed(res.appointment);
  };

  if (confirmed) {
    const doc = state.doctors.find((d) => d.id === confirmed.doctorId);
    return (
      <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-white dark:bg-slate-900 p-8 max-w-2xl mx-auto">
        <div className="flex items-center gap-3 text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-7 w-7 shrink-0" />
          <h3 className="text-xl font-display font-bold">Appointment Confirmed (Demo)</h3>
        </div>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Your simulated appointment has been saved locally in this demo session. No real SMS was sent.
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-5 text-sm">
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Appointment Reference</dt>
            <dd className="font-mono font-bold text-teal-700 dark:text-teal-400 text-base mt-0.5">
              {confirmed.reference}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">OTP Status</dt>
            <dd className="font-medium text-emerald-700 dark:text-emerald-400 mt-0.5">Verified (Simulated)</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Consultant</dt>
            <dd className="font-semibold text-slate-900 dark:text-white mt-0.5">{doc?.name}</dd>
            <dd className="text-xs text-slate-500 dark:text-slate-400">{doc?.department} · {doc?.room}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Schedule (IST)</dt>
            <dd className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">
              {confirmed.date} · {confirmed.timeSlot}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigateTo('public', 'tracking')}
            className="rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Track Appointment
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirmed(null);
              setPatientName('');
              setMobile('');
              setOtpInput('');
              setOtpVerified(false);
              setOtpIssuedAt(undefined);
              setTimeSlot('');
              setReason('');
              setConsent(false);
            }}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Book Another Appointment
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 max-w-3xl mx-auto"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h3 className="text-xl font-display font-bold text-slate-900 dark:text-white">
            Online Appointment Booking
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Use fictional details only. Mobile verification uses simulated Demo OTP — no real SMS is sent.
          </p>
        </div>
        <span className="font-mono text-xs text-teal-700 dark:text-teal-400 whitespace-nowrap">
          IST Clinic Timezone
        </span>
      </div>

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label htmlFor="bk-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Patient Full Name (Fictional)
          </label>
          <input
            id="bk-name"
            type="text"
            value={patientName}
            onChange={(e) => setPatientName(e.target.value)}
            placeholder="e.g. Rohan Joshi"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        <div>
          <label htmlFor="bk-age" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Age
          </label>
          <input
            id="bk-age"
            type="number"
            min={1}
            max={120}
            value={age}
            onChange={(e) => setAge(e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        <div>
          <label htmlFor="bk-gender" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Gender
          </label>
          <select
            id="bk-gender"
            value={gender}
            onChange={(e) => setGender(e.target.value as 'Female' | 'Male' | 'Other')}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            <option value="Female">Female</option>
            <option value="Male">Male</option>
            <option value="Other">Other</option>
          </select>
        </div>

        {/* Simulated OTP Verification Block */}
        <div className="sm:col-span-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="bk-mobile" className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              Simulated Mobile OTP Verification
            </label>
            {otpVerified ? (
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Mobile Verified
              </span>
            ) : (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Required before booking
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="bk-mobile"
              type="tel"
              value={mobile}
              onChange={(e) => {
                setMobile(e.target.value);
                if (otpVerified) setOtpVerified(false);
              }}
              placeholder="Fictional 10-digit mobile (e.g. 9820012345)"
              className="flex-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <button
              type="button"
              onClick={handleSendOtp}
              disabled={cooldown > 0}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 dark:bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              {cooldown > 0 ? `Resend in ${cooldown}s` : otpIssuedAt ? 'Resend OTP' : 'Send OTP'}
            </button>
          </div>

          {otpIssuedAt && !otpVerified && (
            <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-700">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono font-semibold text-teal-800 dark:text-teal-300">
                  Demo OTP: {DEMO_OTP_CODE}
                </span>
                <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {expirySecLeft > 0 ? `Expires in ${expirySecLeft}s` : 'OTP Expired'}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <label htmlFor="bk-otp" className="sr-only">Enter 6-digit demo OTP</label>
                <input
                  id="bk-otp"
                  type="text"
                  maxLength={6}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm font-mono tracking-widest text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
                <button
                  type="button"
                  onClick={handleVerifyOtp}
                  className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap shrink-0"
                >
                  Verify OTP
                </button>
              </div>
            </div>
          )}

          {otpError && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400" role="alert">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {otpError}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="bk-doctor" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Doctor Preference
          </label>
          <select
            id="bk-doctor"
            value={doctorId}
            onChange={(e) => {
              setDoctorId(e.target.value);
              setTimeSlot('');
            }}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
          >
            {state.doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} — {d.department} ({formatINR(d.feePaise)}){!d.available ? ' [Unavailable]' : ''}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="bk-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Appointment Date (IST)
          </label>
          <input
            id="bk-date"
            type="date"
            min={today}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setTimeSlot('');
            }}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        {/* Available Time Slots */}
        <div className="sm:col-span-2">
          <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            Available Consultation Time Slots (IST)
          </p>
          {slotInfo.unavailableReason ? (
            <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0" />
              {slotInfo.unavailableReason} Try selecting another date or doctor.
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {slotInfo.slots.map((s) => (
                <button
                  key={s.time}
                  type="button"
                  disabled={s.booked}
                  onClick={() => setTimeSlot(s.time)}
                  className={`rounded-lg border px-2 py-2 text-xs font-mono tabular-nums transition-colors ${
                    s.booked
                      ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/50 text-slate-400 line-through cursor-not-allowed'
                      : timeSlot === s.time
                      ? 'border-teal-700 bg-teal-700 text-white font-semibold'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:border-teal-600'
                  }`}
                >
                  {s.time}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="bk-reason" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Reason for Consultation (Optional)
          </label>
          <input
            id="bk-reason"
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Brief non-sensitive reason (e.g. Routine checkup)"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            <span>
              I understand this is a product demonstration using fictional data stored only in this browser. No real SMS, booking, or clinical record is created.
            </span>
          </label>
        </div>
      </div>

      {formError && (
        <p className="mt-4 flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400" role="alert">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {formError}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-slate-200 dark:border-slate-800">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          {selectedDoctor && (
            <span>
              Estimated OPD fee:{' '}
              <strong className="font-mono text-slate-900 dark:text-white">
                {formatINR(selectedDoctor.feePaise)}
              </strong>{' '}
              (pay at clinic reception)
            </span>
          )}
        </div>
        <button
          type="submit"
          className="rounded-lg bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap"
        >
          Confirm Demo Appointment
        </button>
      </div>
    </form>
  );
};
