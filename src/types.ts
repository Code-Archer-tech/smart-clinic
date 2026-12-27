export type AppView =
  | 'landing'
  | 'public'
  | 'admin'
  | 'reception'
  | 'doctor'
  | 'editor'
  | 'patient'
  | 'display';

export type DemoRole =
  | 'admin'
  | 'receptionist'
  | 'doctor'
  | 'editor'
  | 'patient'
  | 'display';

export type LanguageCode = 'en' | 'hi' | 'mr';

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export type ShiftType = 'Morning' | 'Afternoon' | 'Evening';

export interface DoctorShift {
  day: DayOfWeek;
  shift: ShiftType;
  start: string; // HH:mm IST
  end: string;   // HH:mm IST
  maxSlots: number;
}

export interface Doctor {
  id: string;
  name: string;
  department: string;
  qualifications: string;
  specialisation: string;
  registrationNumber: string; // Demo only
  room: string;
  feePaise: number; // Integer paise
  followUpFeePaise: number;
  avgConsultMinutes: number;
  available: boolean;
  experienceYears: number;
  languages: string[];
  portraitUrl?: string;
  avatarAccent: string;
  bio: string;
  schedule: DoctorShift[];
}

export interface DoctorLeave {
  id: string;
  doctorId: string;
  date: string; // YYYY-MM-DD
  reason: string;
  type: 'Planned Leave' | 'Emergency Unavailable' | 'Conference';
}

export interface ClinicHoliday {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
}

export interface Patient {
  id: string;
  uhid: string;
  fullName: string;
  age: number;
  gender: 'Female' | 'Male' | 'Other';
  mobile: string; // Fictional demo mobile (can be shared across family members)
  relationLabel?: string; // e.g., Primary, Spouse, Child, Parent
  bloodGroup?: string;
  address?: string;
  registrationDate: string; // YYYY-MM-DD
  allergiesNote?: string;
}

export type AppointmentStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Checked In'
  | 'In Consultation'
  | 'Completed'
  | 'Cancelled'
  | 'Rescheduled';

export interface Appointment {
  id: string;
  reference: string; // e.g. NXP-2026-1042
  patientId: string;
  doctorId: string;
  department: string;
  date: string; // YYYY-MM-DD IST
  timeSlot: string; // e.g. "10:30"
  source: 'Online' | 'Walk-In' | 'Reception';
  reason: string;
  status: AppointmentStatus;
  otpVerified: boolean;
  createdAt: string;
}

export type TokenStatus =
  | 'Waiting'
  | 'Called'
  | 'Consulting'
  | 'Completed'
  | 'Skipped'
  | 'Cancelled';

export interface QueueToken {
  id: string;
  tokenNumber: number; // Independent daily sequence per doctor
  tokenLabel: string; // e.g. "004"
  doctorId: string;
  patientId: string;
  appointmentId?: string;
  date: string; // YYYY-MM-DD IST
  room: string;
  status: TokenStatus;
  reason: string;
  createdAt: string;
  updatedAt: string;
  calledAt?: string;
  startedAt?: string;
  completedAt?: string;
}

export interface PrescriptionMedicine {
  id: string;
  name: string;
  strength: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

export interface ConsultationRecord {
  id: string;
  patientId: string;
  doctorId: string;
  appointmentId?: string;
  tokenId?: string;
  date: string;
  reason: string;
  clinicianNotes: string;
  diagnosis: string;
  vitals?: {
    bp?: string;
    pulse?: string;
    temp?: string;
    weight?: string;
  };
  medicines: PrescriptionMedicine[];
  investigations: string;
  followUpDate?: string;
  followUpAdvice: string;
  createdAt: string;
}

export type PaymentMode =
  | 'Cash'
  | 'UPI'
  | 'Debit Card'
  | 'Credit Card'
  | 'Bank Transfer';

export type InvoiceStatus =
  | 'Unpaid'
  | 'Partially Paid'
  | 'Paid'
  | 'Credited'
  | 'Refunded';

export interface InvoiceLineItem {
  id: string;
  description: string;
  category: 'Consultation' | 'Procedure' | 'Diagnostic' | 'Follow-Up' | 'Service';
  quantity: number;
  ratePaise: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string; // e.g. INV-2026-0041
  patientId: string;
  doctorId: string;
  appointmentId?: string;
  date: string;
  items: InvoiceLineItem[];
  status: InvoiceStatus;
  notes?: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  receiptNumber: string; // e.g. RCPT-2026-0088
  invoiceId: string;
  patientId: string;
  amountPaise: number;
  mode: PaymentMode;
  reference: string;
  date: string;
  recordedBy: string;
  createdAt: string;
}

export interface RefundRecord {
  id: string;
  voucherNumber: string; // e.g. REF-2026-0005
  invoiceId: string;
  paymentId: string;
  patientId: string;
  amountPaise: number;
  reason: string;
  originalPaymentRef: string;
  date: string;
  processedBy: string;
  idempotencyKey: string;
  createdAt: string;
}

export interface CreditNote {
  id: string;
  creditNoteNumber: string; // e.g. CRN-2026-0003
  invoiceId: string;
  patientId: string;
  amountPaise: number;
  reason: string;
  date: string;
  issuedBy: string;
  createdAt: string;
}

export interface RateCardItem {
  id: string;
  category: 'Consultation' | 'Diagnostics' | 'Procedures' | 'Packages';
  name: Record<LanguageCode, string>;
  description: Record<LanguageCode, string>;
  feePaise: number;
  durationLabel: string;
  status: 'Published' | 'Draft';
}

export interface StaffMember {
  id: string;
  name: string;
  role: 'Administrator' | 'Receptionist' | 'Doctor' | 'Content Editor' | 'Nurse' | 'Billing Executive';
  department: string;
  email: string;
  phone: string;
  shift: ShiftType;
  active: boolean;
  joinedDate: string;
}

export interface AuditLog {
  id: string;
  category: 'Staff' | 'Appointment' | 'Billing' | 'Refund' | 'Token' | 'Content' | 'Backup' | 'Clinical';
  actorRole: DemoRole | 'System';
  actorName: string;
  action: string;
  entityRef: string;
  details: string;
  timestamp: string;
}

export interface BackupRecord {
  id: string;
  timestamp: string;
  type: 'Scheduled' | 'Manual';
  sizeLabel: string;
  integrity: 'Verified' | 'Warning';
  encrypted: boolean;
  recordsCount: number;
  checksum: string;
}

export interface ClinicSettings {
  clinicName: string;
  tagline: string;
  developedBy: string;
  registrationInfo: string;
  address: string;
  city: string;
  phone: string;
  emergencyPhone: string;
  email: string;
  gstDemoNo: string;
  currency: 'INR';
  timezone: 'Asia/Kolkata';
  openingHours: {
    days: string;
    morning: string;
    evening: string;
  }[];
  slotDurationMinutes: number;
  enableAutoAnnouncements: boolean;
  defaultAnnouncementLang: LanguageCode;
  tokenPrefixEnabled: boolean;
}

export interface SiteContent {
  heroTitle: string;
  heroSubtitle: string;
  aboutHeading: string;
  aboutBody: string;
  patientInfoHeading: string;
  patientInfoItems: { title: string; detail: string }[];
  services: { id: string; title: string; department: string; description: string }[];
  contactNote: string;
  draftStatus: 'Published' | 'Draft Changes';
  lastUpdated: string;
}

export interface DailyStatPoint {
  date: string; // YYYY-MM-DD
  label: string; // e.g. "12 Dec"
  appointments: number;
  consultations: number;
  cancelled: number;
  revenuePaise: number;
  refundsPaise: number;
  newPatients: number;
}

export interface ClinicState {
  doctors: Doctor[];
  leaves: DoctorLeave[];
  holidays: ClinicHoliday[];
  patients: Patient[];
  appointments: Appointment[];
  tokens: QueueToken[];
  consultations: ConsultationRecord[];
  invoices: Invoice[];
  payments: PaymentRecord[];
  refunds: RefundRecord[];
  creditNotes: CreditNote[];
  rateCard: RateCardItem[];
  staff: StaffMember[];
  auditLogs: AuditLog[];
  backups: BackupRecord[];
  settings: ClinicSettings;
  siteContent: SiteContent;
  dailyStats: DailyStatPoint[];
  lastBackupDate: string;
  demoOtpIssuedAt?: number;
}

export type PrintDocumentType =
  | 'opd-prescription'
  | 'token-receipt'
  | 'consultation-slip'
  | 'payment-receipt'
  | 'refund-voucher'
  | 'credit-note';

export interface PrintPayload {
  type: PrintDocumentType;
  patientId?: string;
  doctorId?: string;
  appointmentId?: string;
  tokenId?: string;
  consultationId?: string;
  invoiceId?: string;
  paymentId?: string;
  refundId?: string;
  creditNoteId?: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'error' | 'info' | 'warning';
}

export interface TourStep {
  step: number;
  title: string;
  description: string;
  targetView: AppView;
  targetSubTab?: string;
  ctaLabel: string;
}
