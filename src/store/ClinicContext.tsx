import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppView,
  Appointment,
  AppointmentStatus,
  AuditLog,
  BackupRecord,
  ClinicHoliday,
  ClinicSettings,
  ClinicState,
  ConsultationRecord,
  CreditNote,
  DemoRole,
  Doctor,
  DoctorLeave,
  Invoice,
  InvoiceLineItem,
  LanguageCode,
  Patient,
  PaymentMode,
  PaymentRecord,
  PrintPayload,
  QueueToken,
  RateCardItem,
  RefundRecord,
  SiteContent,
  StaffMember,
  ToastMessage,
  TokenStatus,
} from '../types';
import { createSeedState } from '../data/seedData';
import {
  calculateInvoiceSummary,
  formatINR,
  formatTokenLabel,
  generateAppointmentRef,
  generateDocNumber,
  generateUHID,
  getAnnouncementText,
  getNextTokenNumber,
  getTodayIST,
  validateCreditNote,
  validatePayment,
  validateRefund,
} from '../utils/clinicLogic';

const STORAGE_KEY = 'deepoffduty_demo_state_v1';
const THEME_KEY = 'deepoffduty_demo_theme_v1';
const CHANNEL_NAME = 'deepoffduty_demo_sync_v1';

const ROLE_LABELS: Record<DemoRole, string> = {
  admin: 'Dr. Kavita Rao (Admin)',
  receptionist: 'Priya Menon (Reception)',
  doctor: 'Dr. Rajesh Kulkarni',
  editor: 'Nandini Kulkarni (Editor)',
  patient: 'Suresh Kadam (Patient)',
  display: 'Waiting Room Screen',
};

interface ClinicContextValue {
  state: ClinicState;
  view: AppView;
  subTab: string;
  role: DemoRole | null;
  activeDoctorId: string;
  activePatientId: string;
  darkMode: boolean;
  toasts: ToastMessage[];
  printPayload: PrintPayload | null;
  tourActive: boolean;
  tourStep: number;
  announcementEnabled: boolean;
  announcementLang: LanguageCode;
  lastAnnouncement: { tokenLabel: string; room: string; doctorName: string; timestamp: number } | null;

  // Navigation & shell controls
  navigateTo: (view: AppView, subTab?: string) => void;
  enterDemoRole: (role: DemoRole, subTab?: string) => void;
  setSubTab: (tab: string) => void;
  setActiveDoctorId: (id: string) => void;
  setActivePatientId: (id: string) => void;
  toggleDarkMode: () => void;
  resetDemoData: () => void;

  // Notifications & print
  pushToast: (title: string, description?: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  openPrint: (payload: PrintPayload) => void;
  closePrint: () => void;

  // Guided Tour
  startTour: () => void;
  goToTourStep: (step: number) => void;
  stopTour: () => void;

  // Voice announcement controls
  setAnnouncementEnabled: (enabled: boolean) => void;
  setAnnouncementLang: (lang: LanguageCode) => void;
  announceToken: (tokenLabel: string, room: string, doctorName: string, langOverride?: LanguageCode) => void;

  // Mutations
  registerPatient: (data: Omit<Patient, 'id' | 'uhid' | 'registrationDate'>) => Patient;
  updatePatient: (id: string, patch: Partial<Patient>) => void;

  createAppointment: (data: {
    patientId: string;
    doctorId: string;
    date: string;
    timeSlot: string;
    reason: string;
    source: Appointment['source'];
    otpVerified?: boolean;
    status?: AppointmentStatus;
  }) => { ok: boolean; appointment?: Appointment; error?: string };
  updateAppointmentStatus: (id: string, status: AppointmentStatus) => void;
  rescheduleAppointment: (id: string, newDate: string, newTimeSlot: string) => { ok: boolean; error?: string };

  generateToken: (patientId: string, doctorId: string, reason: string, appointmentId?: string) => QueueToken;
  updateTokenStatus: (tokenId: string, nextStatus: TokenStatus) => void;
  callNextForDoctor: (doctorId: string) => QueueToken | null;

  saveConsultation: (data: Omit<ConsultationRecord, 'id' | 'createdAt'> & { completeToken?: boolean }) => ConsultationRecord;

  createInvoice: (data: {
    patientId: string;
    doctorId: string;
    appointmentId?: string;
    items: Omit<InvoiceLineItem, 'id'>[];
    notes?: string;
  }) => Invoice;
  recordPayment: (data: {
    invoiceId: string;
    amountPaise: number;
    mode: PaymentMode;
    reference?: string;
  }) => { ok: boolean; payment?: PaymentRecord; error?: string };
  processRefund: (data: {
    invoiceId: string;
    paymentId: string;
    amountPaise: number;
    reason: string;
    idempotencyKey: string;
  }) => { ok: boolean; refund?: RefundRecord; error?: string };
  issueCreditNote: (data: {
    invoiceId: string;
    amountPaise: number;
    reason: string;
  }) => { ok: boolean; creditNote?: CreditNote; error?: string };

  // Admin CRUD
  saveDoctor: (doctor: Omit<Doctor, 'id'> & { id?: string }) => void;
  toggleDoctorAvailability: (doctorId: string) => void;
  addDoctorLeave: (leave: Omit<DoctorLeave, 'id'>) => void;
  removeDoctorLeave: (id: string) => void;
  addHoliday: (holiday: Omit<ClinicHoliday, 'id'>) => void;
  removeHoliday: (id: string) => void;
  saveStaff: (member: Omit<StaffMember, 'id'> & { id?: string }) => void;
  toggleStaffActive: (id: string) => void;
  saveRateCardItem: (item: Omit<RateCardItem, 'id'> & { id?: string }) => void;
  deleteRateCardItem: (id: string) => void;
  updateClinicSettings: (patch: Partial<ClinicSettings>) => void;
  updateSiteContent: (patch: Partial<SiteContent>) => void;
  publishSiteContent: () => void;
  simulateBackup: () => BackupRecord;
  simulateRestore: (backupId: string) => void;
}

const ClinicContext = createContext<ClinicContextValue | null>(null);

function loadInitialState(): ClinicState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ClinicState;
      if (parsed && Array.isArray(parsed.doctors) && Array.isArray(parsed.patients)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to clean seed
  }
  return createSeedState();
}

export const ClinicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialView: AppView = (() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'admin';
      const v = params.get('view') as AppView | null;
      if (v && ['landing', 'public', 'admin', 'reception', 'doctor', 'editor', 'patient', 'display'].includes(v)) {
        return v;
      }
    } catch {
      // ignore
    }
    return 'landing';
  })();

  const defaultTabForView = (v: AppView): string => {
    if (v === 'public') return 'home';
    if (v === 'admin') return 'overview';
    if (v === 'reception') return 'journey';
    if (v === 'doctor') return 'queue';
    if (v === 'editor') return 'content';
    if (v === 'patient') return 'tracking';
    return 'overview';
  };

  const defaultRoleForView = (v: AppView): DemoRole | null => {
    if (v === 'admin') return 'admin';
    if (v === 'reception') return 'receptionist';
    if (v === 'doctor') return 'doctor';
    if (v === 'editor') return 'editor';
    if (v === 'patient') return 'patient';
    if (v === 'display') return 'display';
    return null;
  };

  const [state, setState] = useState<ClinicState>(loadInitialState);
  const [view, setView] = useState<AppView>(initialView);
  const [subTab, setSubTab] = useState<string>(() => defaultTabForView(initialView));
  const [role, setRole] = useState<DemoRole | null>(() => defaultRoleForView(initialView));
  const [activeDoctorId, setActiveDoctorId] = useState<string>('doc-1');
  const [activePatientId, setActivePatientId] = useState<string>('pat-15');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [printPayload, setPrintPayload] = useState<PrintPayload | null>(null);
  const [tourActive, setTourActive] = useState<boolean>(false);
  const [tourStep, setTourStep] = useState<number>(1);
  const [announcementEnabled, setAnnouncementEnabled] = useState<boolean>(true);
  const [announcementLang, setAnnouncementLang] = useState<LanguageCode>('en');
  const [lastAnnouncement, setLastAnnouncement] = useState<{
    tokenLabel: string;
    room: string;
    doctorName: string;
    timestamp: number;
  } | null>(null);

  const channelRef = useRef<BroadcastChannel | null>(null);
  const suppressBroadcastRef = useRef(false);

  // Sync Tailwind dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage quota errors
    }
  }, [darkMode]);

  // Persist to localStorage & broadcast cross-tab updates (keeps Waiting Room TV synced!)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
    if (!suppressBroadcastRef.current && channelRef.current) {
      channelRef.current.postMessage({ type: 'STATE_SYNC', state });
    }
    suppressBroadcastRef.current = false;
  }, [state]);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(CHANNEL_NAME);
    channelRef.current = ch;
    ch.onmessage = (ev) => {
      if (ev.data?.type === 'STATE_SYNC' && ev.data.state) {
        suppressBroadcastRef.current = true;
        setState(ev.data.state);
      } else if (ev.data?.type === 'ANNOUNCE' && ev.data.payload) {
        setLastAnnouncement(ev.data.payload);
      }
    };
    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, []);

  const pushToast = useCallback((title: string, description?: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const appendAudit = (
    prev: ClinicState,
    entry: Omit<AuditLog, 'id' | 'timestamp'>
  ): AuditLog[] => [
    {
      ...entry,
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: new Date().toISOString(),
    },
    ...prev.auditLogs.slice(0, 149),
  ];

  const announceToken = useCallback(
    (tokenLabel: string, room: string, doctorName: string, langOverride?: LanguageCode) => {
      const payload = { tokenLabel, room, doctorName, timestamp: Date.now() };
      setLastAnnouncement(payload);
      if (channelRef.current) {
        channelRef.current.postMessage({ type: 'ANNOUNCE', payload });
      }
      if (!announcementEnabled && !langOverride) return;
      const lang = langOverride || announcementLang;
      const text = getAnnouncementText(lang, tokenLabel, room, doctorName);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(text);
          utter.lang = lang === 'hi' ? 'hi-IN' : lang === 'mr' ? 'mr-IN' : 'en-IN';
          utter.rate = 0.92;
          window.speechSynthesis.speak(utter);
        } catch {
          // Speech synthesis unsupported or blocked
        }
      }
    },
    [announcementEnabled, announcementLang]
  );

  const navigateTo = useCallback((nextView: AppView, nextSubTab?: string) => {
    setView(nextView);
    if (nextSubTab) setSubTab(nextSubTab);
    else if (nextView === 'public') setSubTab('home');
    else if (nextView === 'admin') setSubTab('overview');
    else if (nextView === 'reception') setSubTab('journey');
    else if (nextView === 'doctor') setSubTab('queue');
    else if (nextView === 'editor') setSubTab('content');
    else if (nextView === 'patient') setSubTab('tracking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const enterDemoRole = useCallback(
    (nextRole: DemoRole, nextSubTab?: string) => {
      setRole(nextRole);
      const map: Record<DemoRole, { view: AppView; tab: string }> = {
        admin: { view: 'admin', tab: 'overview' },
        receptionist: { view: 'reception', tab: 'journey' },
        doctor: { view: 'doctor', tab: 'queue' },
        editor: { view: 'editor', tab: 'content' },
        patient: { view: 'patient', tab: 'tracking' },
        display: { view: 'display', tab: 'tv' },
      };
      const target = map[nextRole];
      setView(target.view);
      setSubTab(nextSubTab || target.tab);
      pushToast(`Entered ${nextRole.charAt(0).toUpperCase() + nextRole.slice(1)} Demo`, `Simulated session · Synthetic data only`, 'info');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [pushToast]
  );

  const toggleDarkMode = useCallback(() => setDarkMode((d) => !d), []);

  const resetDemoData = useCallback(() => {
    const fresh = createSeedState();
    setState(fresh);
    setActiveDoctorId('doc-1');
    setActivePatientId('pat-15');
    setPrintPayload(null);
    pushToast('Demo data reset', 'Restored all synthetic clinic records to initial state.', 'success');
  }, [pushToast]);

  // Tour controls
  const startTour = useCallback(() => {
    setTourActive(true);
    setTourStep(1);
    setView('public');
    setSubTab('home');
  }, []);

  const goToTourStep = useCallback((step: number) => {
    setTourStep(Math.max(1, Math.min(14, step)));
  }, []);

  const stopTour = useCallback(() => setTourActive(false), []);

  // Mutations
  const registerPatient = useCallback(
    (data: Omit<Patient, 'id' | 'uhid' | 'registrationDate'>): Patient => {
      const today = getTodayIST();
      let created!: Patient;
      setState((prev) => {
        created = {
          ...data,
          id: `pat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          uhid: generateUHID(prev.patients.length),
          registrationDate: today,
        };
        return {
          ...prev,
          patients: [created, ...prev.patients],
          auditLogs: appendAudit(prev, {
            category: 'Appointment',
            actorRole: role || 'receptionist',
            actorName: ROLE_LABELS[role || 'receptionist'],
            action: 'Patient registered',
            entityRef: created.uhid,
            details: `${created.fullName} (${created.relationLabel || 'Primary'})`,
          }),
        };
      });
      pushToast('Patient registered', `${data.fullName} · ${created?.uhid || 'New UHID'}`, 'success');
      return created;
    },
    [pushToast, role]
  );

  const updatePatient = useCallback((id: string, patch: Partial<Patient>) => {
    setState((prev) => ({
      ...prev,
      patients: prev.patients.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, []);

  const createAppointment: ClinicContextValue['createAppointment'] = useCallback(
    (data) => {
      const conflict = state.appointments.find(
        (a) =>
          a.doctorId === data.doctorId &&
          a.date === data.date &&
          a.timeSlot === data.timeSlot &&
          a.status !== 'Cancelled'
      );
      if (conflict) {
        return { ok: false, error: `Time slot ${data.timeSlot} IST is already booked for this doctor.` };
      }
      const doc = state.doctors.find((d) => d.id === data.doctorId);
      if (!doc || !doc.available) {
        return { ok: false, error: 'Selected doctor is currently unavailable.' };
      }
      const leave = state.leaves.find((l) => l.doctorId === data.doctorId && l.date === data.date);
      if (leave) {
        return { ok: false, error: `Doctor is unavailable on ${data.date} (${leave.reason}).` };
      }
      const holiday = state.holidays.find((h) => h.date === data.date);
      if (holiday) {
        return { ok: false, error: `Clinic is closed on ${data.date} (${holiday.title}).` };
      }

      const apt: Appointment = {
        id: `apt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        reference: generateAppointmentRef(state.appointments.length),
        patientId: data.patientId,
        doctorId: data.doctorId,
        department: doc.department,
        date: data.date,
        timeSlot: data.timeSlot,
        source: data.source,
        reason: data.reason.trim() || 'General outpatient consultation',
        status: data.status || 'Confirmed',
        otpVerified: Boolean(data.otpVerified),
        createdAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        appointments: [apt, ...prev.appointments],
        auditLogs: appendAudit(prev, {
          category: 'Appointment',
          actorRole: role || (data.source === 'Online' ? 'patient' : 'receptionist'),
          actorName: ROLE_LABELS[role || (data.source === 'Online' ? 'patient' : 'receptionist')],
          action: 'Appointment confirmed',
          entityRef: apt.reference,
          details: `${doc.name} · ${apt.date} ${apt.timeSlot} IST (${apt.source})`,
        }),
      }));

      pushToast('Appointment confirmed', `${apt.reference} · ${apt.date} at ${apt.timeSlot} IST`, 'success');
      return { ok: true, appointment: apt };
    },
    [pushToast, role, state.appointments, state.doctors, state.holidays, state.leaves]
  );

  const updateAppointmentStatus = useCallback(
    (id: string, status: AppointmentStatus) => {
      setState((prev) => {
        const apt = prev.appointments.find((a) => a.id === id);
        return {
          ...prev,
          appointments: prev.appointments.map((a) => (a.id === id ? { ...a, status } : a)),
          auditLogs: apt
            ? appendAudit(prev, {
                category: 'Appointment',
                actorRole: role || 'receptionist',
                actorName: ROLE_LABELS[role || 'receptionist'],
                action: `Appointment ${status.toLowerCase()}`,
                entityRef: apt.reference,
                details: `Status changed from ${apt.status} to ${status}`,
              })
            : prev.auditLogs,
        };
      });
      pushToast(`Appointment ${status}`, undefined, status === 'Cancelled' ? 'warning' : 'success');
    },
    [pushToast, role]
  );

  const rescheduleAppointment: ClinicContextValue['rescheduleAppointment'] = useCallback(
    (id, newDate, newTimeSlot) => {
      const target = state.appointments.find((a) => a.id === id);
      if (!target) return { ok: false, error: 'Appointment not found.' };
      const conflict = state.appointments.find(
        (a) =>
          a.id !== id &&
          a.doctorId === target.doctorId &&
          a.date === newDate &&
          a.timeSlot === newTimeSlot &&
          a.status !== 'Cancelled'
      );
      if (conflict) {
        return { ok: false, error: `Slot ${newTimeSlot} IST on ${newDate} is already booked.` };
      }
      setState((prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) =>
          a.id === id ? { ...a, date: newDate, timeSlot: newTimeSlot, status: 'Rescheduled' } : a
        ),
        auditLogs: appendAudit(prev, {
          category: 'Appointment',
          actorRole: role || 'patient',
          actorName: ROLE_LABELS[role || 'patient'],
          action: 'Appointment rescheduled',
          entityRef: target.reference,
          details: `Moved to ${newDate} at ${newTimeSlot} IST`,
        }),
      }));
      pushToast('Appointment rescheduled', `${target.reference} → ${newDate} · ${newTimeSlot} IST`, 'success');
      return { ok: true };
    },
    [pushToast, role, state.appointments]
  );

  const generateToken = useCallback(
    (patientId: string, doctorId: string, reason: string, appointmentId?: string): QueueToken => {
      const today = getTodayIST();
      const doc = state.doctors.find((d) => d.id === doctorId);
      const nextNum = getNextTokenNumber(state.tokens, doctorId, today);
      const token: QueueToken = {
        id: `tok-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        tokenNumber: nextNum,
        tokenLabel: formatTokenLabel(nextNum),
        doctorId,
        patientId,
        appointmentId,
        date: today,
        room: doc?.room || 'Room 101',
        status: 'Waiting',
        reason: reason.trim() || 'OPD Consultation',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        tokens: [...prev.tokens, token],
        appointments: appointmentId
          ? prev.appointments.map((a) => (a.id === appointmentId ? { ...a, status: 'Checked In' } : a))
          : prev.appointments,
        auditLogs: appendAudit(prev, {
          category: 'Token',
          actorRole: role || 'receptionist',
          actorName: ROLE_LABELS[role || 'receptionist'],
          action: 'Token generated',
          entityRef: `Token ${token.tokenLabel}`,
          details: `${doc?.name || 'Doctor'} · ${token.room}`,
        }),
      }));
      pushToast(`Token ${token.tokenLabel} issued`, `${doc?.name || ''} · ${token.room}`, 'success');
      return token;
    },
    [pushToast, role, state.doctors, state.tokens]
  );

  const updateTokenStatus = useCallback(
    (tokenId: string, nextStatus: TokenStatus) => {
      const target = state.tokens.find((t) => t.id === tokenId);
      if (!target) return;
      const doc = state.doctors.find((d) => d.id === target.doctorId);
      const nowIso = new Date().toISOString();

      setState((prev) => ({
        ...prev,
        tokens: prev.tokens.map((t) => {
          if (t.id === tokenId) {
            return {
              ...t,
              status: nextStatus,
              updatedAt: nowIso,
              calledAt: nextStatus === 'Called' ? nowIso : t.calledAt,
              startedAt: nextStatus === 'Consulting' ? nowIso : t.startedAt,
              completedAt: nextStatus === 'Completed' ? nowIso : t.completedAt,
            };
          }
          // Ensure only one Consulting token per doctor per day
          if (
            nextStatus === 'Consulting' &&
            t.doctorId === target.doctorId &&
            t.date === target.date &&
            t.status === 'Consulting'
          ) {
            return { ...t, status: 'Completed', updatedAt: nowIso, completedAt: nowIso };
          }
          return t;
        }),
        appointments: target.appointmentId
          ? prev.appointments.map((a) => {
              if (a.id !== target.appointmentId) return a;
              if (nextStatus === 'Consulting') return { ...a, status: 'In Consultation' };
              if (nextStatus === 'Completed') return { ...a, status: 'Completed' };
              if (nextStatus === 'Cancelled') return { ...a, status: 'Cancelled' };
              return a;
            })
          : prev.appointments,
        auditLogs: appendAudit(prev, {
          category: 'Token',
          actorRole: role || 'receptionist',
          actorName: ROLE_LABELS[role || 'receptionist'],
          action: `Token ${nextStatus}`,
          entityRef: `Token ${target.tokenLabel}`,
          details: `${doc?.name || ''} · ${target.room}`,
        }),
      }));

      if (nextStatus === 'Called' && doc) {
        announceToken(target.tokenLabel, target.room, doc.name);
      }
      pushToast(`Token ${target.tokenLabel}: ${nextStatus}`, doc?.name, nextStatus === 'Cancelled' ? 'warning' : 'success');
    },
    [announceToken, pushToast, role, state.doctors, state.tokens]
  );

  const callNextForDoctor = useCallback(
    (doctorId: string): QueueToken | null => {
      const today = getTodayIST();
      const waiting = state.tokens
        .filter((t) => t.doctorId === doctorId && t.date === today && t.status === 'Waiting')
        .sort((a, b) => a.tokenNumber - b.tokenNumber);
      const next = waiting[0];
      if (!next) {
        pushToast('Queue empty', 'No waiting patients for this doctor.', 'info');
        return null;
      }
      updateTokenStatus(next.id, 'Called');
      return next;
    },
    [pushToast, state.tokens, updateTokenStatus]
  );

  const saveConsultation: ClinicContextValue['saveConsultation'] = useCallback(
    (data) => {
      const { completeToken, ...rest } = data;
      const rec: ConsultationRecord = {
        ...rest,
        id: `con-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        consultations: [rec, ...prev.consultations],
        tokens:
          completeToken && rec.tokenId
            ? prev.tokens.map((t) =>
                t.id === rec.tokenId
                  ? { ...t, status: 'Completed', updatedAt: new Date().toISOString(), completedAt: new Date().toISOString() }
                  : t
              )
            : prev.tokens,
        appointments:
          completeToken && rec.appointmentId
            ? prev.appointments.map((a) => (a.id === rec.appointmentId ? { ...a, status: 'Completed' } : a))
            : prev.appointments,
        auditLogs: appendAudit(prev, {
          category: 'Clinical',
          actorRole: 'doctor',
          actorName: ROLE_LABELS.doctor,
          action: completeToken ? 'Consultation completed' : 'Consultation saved',
          entityRef: rec.patientId,
          details: rec.diagnosis ? `Diagnosis entered by clinician` : 'Notes saved',
        }),
      }));
      pushToast(completeToken ? 'Consultation completed' : 'Notes saved', 'Ready to print A4 prescription letterhead.', 'success');
      return rec;
    },
    [pushToast]
  );

  const createInvoice: ClinicContextValue['createInvoice'] = useCallback(
    (data) => {
      const inv: Invoice = {
        id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        invoiceNumber: generateDocNumber('INV', state.invoices.length),
        patientId: data.patientId,
        doctorId: data.doctorId,
        appointmentId: data.appointmentId,
        date: getTodayIST(),
        items: data.items.map((item, idx) => ({
          ...item,
          id: `li-${Date.now()}-${idx}`,
          quantity: Math.max(1, Math.round(item.quantity)),
          ratePaise: Math.max(0, Math.round(item.ratePaise)),
        })),
        status: 'Unpaid',
        notes: data.notes,
        createdAt: new Date().toISOString(),
      };
      const total = inv.items.reduce((s, i) => s + i.quantity * i.ratePaise, 0);
      setState((prev) => ({
        ...prev,
        invoices: [inv, ...prev.invoices],
        auditLogs: appendAudit(prev, {
          category: 'Billing',
          actorRole: role || 'receptionist',
          actorName: ROLE_LABELS[role || 'receptionist'],
          action: 'Invoice created',
          entityRef: inv.invoiceNumber,
          details: `Total ${formatINR(total)} · ${inv.items.length} line item(s)`,
        }),
      }));
      pushToast(`Invoice ${inv.invoiceNumber} created`, `Amount due: ${formatINR(total)}`, 'success');
      return inv;
    },
    [pushToast, role, state.invoices.length]
  );

  const recordPayment: ClinicContextValue['recordPayment'] = useCallback(
    (data) => {
      const inv = state.invoices.find((i) => i.id === data.invoiceId);
      if (!inv) return { ok: false, error: 'Invoice not found.' };
      const summary = calculateInvoiceSummary(inv, state.payments, state.refunds, state.creditNotes);
      const check = validatePayment(data.amountPaise, summary.outstandingPaise);
      if (!check.valid) return { ok: false, error: check.error };

      const pay: PaymentRecord = {
        id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        receiptNumber: generateDocNumber('RCPT', state.payments.length),
        invoiceId: inv.id,
        patientId: inv.patientId,
        amountPaise: data.amountPaise,
        mode: data.mode,
        reference:
          data.reference?.trim() ||
          `${data.mode === 'UPI' ? 'UPI' : data.mode === 'Cash' ? 'CSH' : 'TXN'}-${Date.now().toString().slice(-6)}`,
        date: getTodayIST(),
        recordedBy: ROLE_LABELS[role || 'receptionist'],
        createdAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        payments: [pay, ...prev.payments],
        auditLogs: appendAudit(prev, {
          category: 'Billing',
          actorRole: role || 'receptionist',
          actorName: ROLE_LABELS[role || 'receptionist'],
          action: 'Payment recorded (simulated)',
          entityRef: pay.receiptNumber,
          details: `${formatINR(pay.amountPaise)} via ${pay.mode} for ${inv.invoiceNumber}`,
        }),
      }));
      pushToast('Payment recorded', `${pay.receiptNumber} · ${formatINR(pay.amountPaise)} (${pay.mode})`, 'success');
      return { ok: true, payment: pay };
    },
    [pushToast, role, state.creditNotes, state.invoices, state.payments, state.refunds]
  );

  const processRefund: ClinicContextValue['processRefund'] = useCallback(
    (data) => {
      if (role !== 'admin') {
        return { ok: false, error: 'Refunds can only be processed by a Clinic Administrator.' };
      }
      const inv = state.invoices.find((i) => i.id === data.invoiceId);
      const pay = state.payments.find((p) => p.id === data.paymentId);
      if (!inv || !pay) return { ok: false, error: 'Invoice or original payment not found.' };
      const check = validateRefund(pay, data.amountPaise, state.refunds, data.reason, data.idempotencyKey);
      if (!check.valid) return { ok: false, error: check.error };

      const refund: RefundRecord = {
        id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        voucherNumber: generateDocNumber('REF', state.refunds.length),
        invoiceId: inv.id,
        paymentId: pay.id,
        patientId: inv.patientId,
        amountPaise: data.amountPaise,
        reason: data.reason.trim(),
        originalPaymentRef: pay.reference,
        date: getTodayIST(),
        processedBy: ROLE_LABELS.admin,
        idempotencyKey: data.idempotencyKey,
        createdAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        refunds: [refund, ...prev.refunds],
        auditLogs: appendAudit(prev, {
          category: 'Refund',
          actorRole: 'admin',
          actorName: ROLE_LABELS.admin,
          action: 'Refund processed (simulated)',
          entityRef: refund.voucherNumber,
          details: `${formatINR(refund.amountPaise)} against ${pay.receiptNumber} (${refund.reason})`,
        }),
      }));
      pushToast('Refund voucher issued', `${refund.voucherNumber} · ${formatINR(refund.amountPaise)}`, 'success');
      return { ok: true, refund };
    },
    [pushToast, role, state.invoices, state.payments, state.refunds]
  );

  const issueCreditNote: ClinicContextValue['issueCreditNote'] = useCallback(
    (data) => {
      if (role !== 'admin') {
        return { ok: false, error: 'Credit adjustments require Administrator role.' };
      }
      const inv = state.invoices.find((i) => i.id === data.invoiceId);
      if (!inv) return { ok: false, error: 'Invoice not found.' };
      const subtotal = inv.items.reduce((s, x) => s + x.quantity * x.ratePaise, 0);
      const check = validateCreditNote(subtotal, state.creditNotes, inv.id, data.amountPaise, data.reason);
      if (!check.valid) return { ok: false, error: check.error };

      const creditNote: CreditNote = {
        id: `crn-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        creditNoteNumber: generateDocNumber('CRN', state.creditNotes.length),
        invoiceId: inv.id,
        patientId: inv.patientId,
        amountPaise: data.amountPaise,
        reason: data.reason.trim(),
        date: getTodayIST(),
        issuedBy: ROLE_LABELS.admin,
        createdAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        creditNotes: [creditNote, ...prev.creditNotes],
        auditLogs: appendAudit(prev, {
          category: 'Refund',
          actorRole: 'admin',
          actorName: ROLE_LABELS.admin,
          action: 'Credit note issued',
          entityRef: creditNote.creditNoteNumber,
          details: `${formatINR(creditNote.amountPaise)} credit on ${inv.invoiceNumber} (${creditNote.reason})`,
        }),
      }));
      pushToast('Credit note issued', `${creditNote.creditNoteNumber} · ${formatINR(creditNote.amountPaise)}`, 'success');
      return { ok: true, creditNote };
    },
    [pushToast, role, state.creditNotes, state.invoices]
  );

  // Admin CRUD
  const saveDoctor = useCallback(
    (doctor: Omit<Doctor, 'id'> & { id?: string }) => {
      setState((prev) => {
        const isEdit = Boolean(doctor.id);
        const doc: Doctor = isEdit
          ? { ...(doctor as Doctor) }
          : { ...doctor, id: `doc-${Date.now()}` };
        return {
          ...prev,
          doctors: isEdit ? prev.doctors.map((d) => (d.id === doc.id ? doc : d)) : [doc, ...prev.doctors],
          auditLogs: appendAudit(prev, {
            category: 'Staff',
            actorRole: role || 'admin',
            actorName: ROLE_LABELS[role || 'admin'],
            action: isEdit ? 'Doctor updated' : 'Doctor added',
            entityRef: doc.registrationNumber,
            details: `${doc.name} · ${doc.department} · ${formatINR(doc.feePaise)}`,
          }),
        };
      });
      pushToast(doctor.id ? 'Doctor profile updated' : 'Doctor added', doctor.name, 'success');
    },
    [pushToast, role]
  );

  const toggleDoctorAvailability = useCallback((doctorId: string) => {
    setState((prev) => ({
      ...prev,
      doctors: prev.doctors.map((d) => (d.id === doctorId ? { ...d, available: !d.available } : d)),
    }));
  }, []);

  const addDoctorLeave = useCallback(
    (leave: Omit<DoctorLeave, 'id'>) => {
      setState((prev) => ({
        ...prev,
        leaves: [{ ...leave, id: `lv-${Date.now()}` }, ...prev.leaves],
        auditLogs: appendAudit(prev, {
          category: 'Staff',
          actorRole: 'admin',
          actorName: ROLE_LABELS.admin,
          action: 'Doctor leave recorded',
          entityRef: leave.date,
          details: `${leave.type}: ${leave.reason}`,
        }),
      }));
      pushToast('Leave scheduled', `${leave.date} · ${leave.type}`, 'info');
    },
    [pushToast]
  );

  const removeDoctorLeave = useCallback((id: string) => {
    setState((prev) => ({ ...prev, leaves: prev.leaves.filter((l) => l.id !== id) }));
  }, []);

  const addHoliday = useCallback(
    (holiday: Omit<ClinicHoliday, 'id'>) => {
      setState((prev) => ({
        ...prev,
        holidays: [{ ...holiday, id: `hol-${Date.now()}` }, ...prev.holidays],
      }));
      pushToast('Holiday added', `${holiday.title} · ${holiday.date}`, 'info');
    },
    [pushToast]
  );

  const removeHoliday = useCallback((id: string) => {
    setState((prev) => ({ ...prev, holidays: prev.holidays.filter((h) => h.id !== id) }));
  }, []);

  const saveStaff = useCallback(
    (member: Omit<StaffMember, 'id'> & { id?: string }) => {
      setState((prev) => {
        const isEdit = Boolean(member.id);
        const rec: StaffMember = isEdit ? (member as StaffMember) : { ...member, id: `st-${Date.now()}` };
        return {
          ...prev,
          staff: isEdit ? prev.staff.map((s) => (s.id === rec.id ? rec : s)) : [rec, ...prev.staff],
          auditLogs: appendAudit(prev, {
            category: 'Staff',
            actorRole: 'admin',
            actorName: ROLE_LABELS.admin,
            action: isEdit ? 'Staff updated' : 'Staff added',
            entityRef: rec.name,
            details: `${rec.role} · ${rec.department}`,
          }),
        };
      });
      pushToast(member.id ? 'Staff updated' : 'Staff member added', member.name, 'success');
    },
    [pushToast]
  );

  const toggleStaffActive = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => (s.id === id ? { ...s, active: !s.active } : s)),
    }));
  }, []);

  const saveRateCardItem = useCallback(
    (item: Omit<RateCardItem, 'id'> & { id?: string }) => {
      setState((prev) => {
        const isEdit = Boolean(item.id);
        const rec: RateCardItem = isEdit ? (item as RateCardItem) : { ...item, id: `rc-${Date.now()}` };
        return {
          ...prev,
          rateCard: isEdit ? prev.rateCard.map((r) => (r.id === rec.id ? rec : r)) : [rec, ...prev.rateCard],
          auditLogs: appendAudit(prev, {
            category: 'Content',
            actorRole: role || 'editor',
            actorName: ROLE_LABELS[role || 'editor'],
            action: isEdit ? 'Rate card updated' : 'Rate card item added',
            entityRef: rec.name.en,
            details: `${formatINR(rec.feePaise)} (${rec.status})`,
          }),
        };
      });
      pushToast('Rate card saved', item.name.en, 'success');
    },
    [pushToast, role]
  );

  const deleteRateCardItem = useCallback((id: string) => {
    setState((prev) => ({ ...prev, rateCard: prev.rateCard.filter((r) => r.id !== id) }));
  }, []);

  const updateClinicSettings = useCallback(
    (patch: Partial<ClinicSettings>) => {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
        auditLogs: appendAudit(prev, {
          category: 'Staff',
          actorRole: 'admin',
          actorName: ROLE_LABELS.admin,
          action: 'Clinic settings updated',
          entityRef: prev.settings.clinicName,
          details: 'Settings updated in demo session',
        }),
      }));
      pushToast('Clinic settings saved', undefined, 'success');
    },
    [pushToast]
  );

  const updateSiteContent = useCallback((patch: Partial<SiteContent>) => {
    setState((prev) => ({
      ...prev,
      siteContent: {
        ...prev.siteContent,
        ...patch,
        draftStatus: 'Draft Changes',
        lastUpdated: new Date().toISOString(),
      },
    }));
  }, []);

  const publishSiteContent = useCallback(() => {
    setState((prev) => ({
      ...prev,
      siteContent: { ...prev.siteContent, draftStatus: 'Published', lastUpdated: new Date().toISOString() },
      rateCard: prev.rateCard.map((r) => ({ ...r, status: 'Published' })),
      auditLogs: appendAudit(prev, {
        category: 'Content',
        actorRole: role || 'editor',
        actorName: ROLE_LABELS[role || 'editor'],
        action: 'Website & rate card published',
        entityRef: prev.settings.clinicName,
        details: 'Drafts published to public demo website',
      }),
    }));
    pushToast('Changes published', 'Public clinic website now shows updated content and rates.', 'success');
  }, [pushToast, role]);

  const simulateBackup = useCallback((): BackupRecord => {
    const rec: BackupRecord = {
      id: `bkp-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'Manual',
      sizeLabel: `${(4.2 + state.patients.length * 0.01).toFixed(1)} MB`,
      integrity: 'Verified',
      encrypted: true,
      recordsCount:
        state.patients.length + state.appointments.length + state.invoices.length + state.tokens.length + state.payments.length,
      checksum: `SHA256:${Math.random().toString(16).slice(2, 6)}…${Math.random().toString(16).slice(2, 6)} (Simulated)`,
    };
    setState((prev) => ({
      ...prev,
      backups: [rec, ...prev.backups],
      lastBackupDate: rec.timestamp,
      auditLogs: appendAudit(prev, {
        category: 'Backup',
        actorRole: 'admin',
        actorName: ROLE_LABELS.admin,
        action: 'Manual backup simulated',
        entityRef: rec.id,
        details: `${rec.recordsCount} synthetic records · ${rec.sizeLabel}`,
      }),
    }));
    pushToast('Backup simulation complete', `${rec.recordsCount} records verified (simulated local snapshot).`, 'success');
    return rec;
  }, [pushToast, state.appointments.length, state.invoices.length, state.patients.length, state.payments.length, state.tokens.length]);

  const simulateRestore = useCallback(
    (backupId: string) => {
      const bkp = state.backups.find((b) => b.id === backupId);
      if (!bkp) return;
      setState((prev) => ({
        ...prev,
        auditLogs: appendAudit(prev, {
          category: 'Backup',
          actorRole: 'admin',
          actorName: ROLE_LABELS.admin,
          action: 'Restore drill simulated',
          entityRef: backupId,
          details: `Verified simulated recovery from ${bkp.type.toLowerCase()} snapshot (${bkp.recordsCount} records)`,
        }),
      }));
      pushToast('Restore simulation verified', 'No production data altered — dry-run recovery check passed.', 'success');
    },
    [pushToast, state.backups]
  );

  const value = useMemo<ClinicContextValue>(
    () => ({
      state,
      view,
      subTab,
      role,
      activeDoctorId,
      activePatientId,
      darkMode,
      toasts,
      printPayload,
      tourActive,
      tourStep,
      announcementEnabled,
      announcementLang,
      lastAnnouncement,
      navigateTo,
      enterDemoRole,
      setSubTab,
      setActiveDoctorId,
      setActivePatientId,
      toggleDarkMode,
      resetDemoData,
      pushToast,
      dismissToast,
      openPrint: setPrintPayload,
      closePrint: () => setPrintPayload(null),
      startTour,
      goToTourStep,
      stopTour,
      setAnnouncementEnabled,
      setAnnouncementLang,
      announceToken,
      registerPatient,
      updatePatient,
      createAppointment,
      updateAppointmentStatus,
      rescheduleAppointment,
      generateToken,
      updateTokenStatus,
      callNextForDoctor,
      saveConsultation,
      createInvoice,
      recordPayment,
      processRefund,
      issueCreditNote,
      saveDoctor,
      toggleDoctorAvailability,
      addDoctorLeave,
      removeDoctorLeave,
      addHoliday,
      removeHoliday,
      saveStaff,
      toggleStaffActive,
      saveRateCardItem,
      deleteRateCardItem,
      updateClinicSettings,
      updateSiteContent,
      publishSiteContent,
      simulateBackup,
      simulateRestore,
    }),
    [
      state,
      view,
      subTab,
      role,
      activeDoctorId,
      activePatientId,
      darkMode,
      toasts,
      printPayload,
      tourActive,
      tourStep,
      announcementEnabled,
      announcementLang,
      lastAnnouncement,
      navigateTo,
      enterDemoRole,
      toggleDarkMode,
      resetDemoData,
      pushToast,
      dismissToast,
      startTour,
      goToTourStep,
      stopTour,
      announceToken,
      registerPatient,
      updatePatient,
      createAppointment,
      updateAppointmentStatus,
      rescheduleAppointment,
      generateToken,
      updateTokenStatus,
      callNextForDoctor,
      saveConsultation,
      createInvoice,
      recordPayment,
      processRefund,
      issueCreditNote,
      saveDoctor,
      toggleDoctorAvailability,
      addDoctorLeave,
      removeDoctorLeave,
      addHoliday,
      removeHoliday,
      saveStaff,
      toggleStaffActive,
      saveRateCardItem,
      deleteRateCardItem,
      updateClinicSettings,
      updateSiteContent,
      publishSiteContent,
      simulateBackup,
      simulateRestore,
    ]
  );

  return <ClinicContext.Provider value={value}>{children}</ClinicContext.Provider>;
};

export function useClinic() {
  const ctx = useContext(ClinicContext);
  if (!ctx) throw new Error('useClinic must be used within ClinicProvider');
  return ctx;
}
