import type {
  Appointment,
  CreditNote,
  DayOfWeek,
  Doctor,
  DoctorLeave,
  ClinicHoliday,
  Invoice,
  InvoiceStatus,
  PaymentRecord,
  QueueToken,
  RefundRecord,
} from '../types';

export const DEMO_OTP_CODE = '123456';
export const OTP_EXPIRY_MS = 2 * 60 * 1000; // 2 minutes
export const OTP_RESEND_COOLDOWN_SEC = 30;

/**
 * Format integer paise into Indian Rupee display string (e.g. 80000 -> "₹800.00" or "₹800").
 */
export function formatINR(paise: number, showDecimals = false): string {
  const safe = Number.isFinite(paise) ? Math.round(paise) : 0;
  const rupees = safe / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : safe % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

/**
 * Convert user-entered rupees string/number safely into integer paise.
 */
export function rupeesToPaise(input: string | number): number {
  const parsed = typeof input === 'number' ? input : Number(String(input).replace(/[^0-9.-]/g, ''));
  if (!Number.isFinite(parsed)) return NaN;
  return Math.round(parsed * 100);
}

export interface InvoiceFinancialSummary {
  subtotalPaise: number;
  creditPaise: number;
  adjustedTotalPaise: number;
  grossPaidPaise: number;
  refundedPaise: number;
  netPaidPaise: number;
  outstandingPaise: number;
  status: InvoiceStatus;
}

/**
 * Compute authoritative integer-paise financial breakdown for an invoice.
 */
export function calculateInvoiceSummary(
  invoice: Invoice,
  payments: PaymentRecord[],
  refunds: RefundRecord[],
  creditNotes: CreditNote[]
): InvoiceFinancialSummary {
  const subtotalPaise = invoice.items.reduce(
    (sum, item) => sum + Math.round(item.quantity) * Math.round(item.ratePaise),
    0
  );
  const creditPaise = creditNotes
    .filter((c) => c.invoiceId === invoice.id)
    .reduce((sum, c) => sum + Math.round(c.amountPaise), 0);
  const adjustedTotalPaise = Math.max(0, subtotalPaise - creditPaise);

  const grossPaidPaise = payments
    .filter((p) => p.invoiceId === invoice.id)
    .reduce((sum, p) => sum + Math.round(p.amountPaise), 0);

  const refundedPaise = refunds
    .filter((r) => r.invoiceId === invoice.id)
    .reduce((sum, r) => sum + Math.round(r.amountPaise), 0);

  const netPaidPaise = Math.max(0, grossPaidPaise - refundedPaise);
  const outstandingPaise = Math.max(0, adjustedTotalPaise - netPaidPaise);

  let status: InvoiceStatus = 'Unpaid';
  if (grossPaidPaise > 0 && refundedPaise >= grossPaidPaise) {
    status = 'Refunded';
  } else if (creditPaise > 0 && creditPaise >= subtotalPaise) {
    status = 'Credited';
  } else if (creditPaise > 0 && netPaidPaise === 0) {
    status = 'Credited';
  } else if (outstandingPaise === 0 && adjustedTotalPaise > 0) {
    status = 'Paid';
  } else if (netPaidPaise > 0 && outstandingPaise > 0) {
    status = 'Partially Paid';
  } else if (adjustedTotalPaise === 0 && creditPaise > 0) {
    status = 'Credited';
  }

  return {
    subtotalPaise,
    creditPaise,
    adjustedTotalPaise,
    grossPaidPaise,
    refundedPaise,
    netPaidPaise,
    outstandingPaise,
    status,
  };
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validate a simulated payment before recording. Prevents overpayment, zero, negative or invalid amounts.
 */
export function validatePayment(
  amountPaise: number,
  outstandingPaise: number
): ValidationResult {
  if (!Number.isInteger(amountPaise) || Number.isNaN(amountPaise)) {
    return { valid: false, error: 'Enter a valid numeric payment amount.' };
  }
  if (amountPaise <= 0) {
    return { valid: false, error: 'Payment amount must be greater than ₹0.' };
  }
  if (outstandingPaise <= 0) {
    return { valid: false, error: 'This invoice has no remaining balance.' };
  }
  if (amountPaise > outstandingPaise) {
    return {
      valid: false,
      error: `Payment (${formatINR(amountPaise)}) exceeds outstanding balance (${formatINR(outstandingPaise)}).`,
    };
  }
  return { valid: true };
}

/**
 * Validate a simulated refund against the original payment and existing refunds.
 * Blocks refunds exceeding original payment, negative/zero values, and duplicate idempotency keys.
 */
export function validateRefund(
  payment: PaymentRecord | undefined,
  amountPaise: number,
  existingRefunds: RefundRecord[],
  reason: string,
  idempotencyKey?: string
): ValidationResult {
  if (!payment) {
    return { valid: false, error: 'Select an original payment record to refund.' };
  }
  if (!reason.trim()) {
    return { valid: false, error: 'Please enter a reason for the refund.' };
  }
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    return { valid: false, error: 'Refund amount must be a positive amount.' };
  }
  if (idempotencyKey && existingRefunds.some((r) => r.idempotencyKey === idempotencyKey)) {
    return { valid: false, error: 'Duplicate refund submission detected and blocked.' };
  }
  const alreadyRefunded = existingRefunds
    .filter((r) => r.paymentId === payment.id)
    .reduce((sum, r) => sum + r.amountPaise, 0);
  const refundableBalance = Math.max(0, payment.amountPaise - alreadyRefunded);
  if (refundableBalance <= 0) {
    return { valid: false, error: 'This payment has already been fully refunded.' };
  }
  if (amountPaise > refundableBalance) {
    return {
      valid: false,
      error: `Refund (${formatINR(amountPaise)}) exceeds refundable balance (${formatINR(refundableBalance)}).`,
    };
  }
  return { valid: true };
}

/**
 * Validate a credit note adjustment against invoice subtotal minus existing credits.
 */
export function validateCreditNote(
  invoiceSubtotalPaise: number,
  existingCredits: CreditNote[],
  invoiceId: string,
  amountPaise: number,
  reason: string
): ValidationResult {
  if (!reason.trim()) {
    return { valid: false, error: 'Please enter a reason for the credit adjustment.' };
  }
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    return { valid: false, error: 'Credit amount must be greater than ₹0.' };
  }
  const creditedAlready = existingCredits
    .filter((c) => c.invoiceId === invoiceId)
    .reduce((sum, c) => sum + c.amountPaise, 0);
  const maxCredit = Math.max(0, invoiceSubtotalPaise - creditedAlready);
  if (amountPaise > maxCredit) {
    return {
      valid: false,
      error: `Credit (${formatINR(amountPaise)}) exceeds remaining invoice charge (${formatINR(maxCredit)}).`,
    };
  }
  return { valid: true };
}

/**
 * Pad token numbers to 3 digits ("001", "012", etc.).
 */
export function formatTokenLabel(num: number): string {
  return String(num).padStart(3, '0');
}

/**
 * Compute next independent daily token number for a given doctor & date.
 */
export function getNextTokenNumber(
  tokens: QueueToken[],
  doctorId: string,
  date: string
): number {
  const doctorTokens = tokens.filter((t) => t.doctorId === doctorId && t.date === date);
  if (doctorTokens.length === 0) return 1;
  return Math.max(...doctorTokens.map((t) => t.tokenNumber)) + 1;
}

/**
 * Compute privacy-safe queue metrics for a specific doctor and optional tracked token.
 */
export function getDoctorQueueSnapshot(
  tokens: QueueToken[],
  doctorId: string,
  date: string,
  avgConsultMinutes: number,
  trackedTokenId?: string
) {
  const dayTokens = tokens
    .filter((t) => t.doctorId === doctorId && t.date === date)
    .sort((a, b) => a.tokenNumber - b.tokenNumber);

  const nowServing = dayTokens.find((t) => t.status === 'Consulting') || null;
  const calledNext = dayTokens.find((t) => t.status === 'Called') || null;
  const waitingList = dayTokens.filter((t) => t.status === 'Waiting');
  const nextWaiting = calledNext || waitingList[0] || null;
  const completedCount = dayTokens.filter((t) => t.status === 'Completed').length;
  const skippedList = dayTokens.filter((t) => t.status === 'Skipped');

  let patientsAhead = 0;
  let estimatedWaitMinutes = 0;
  const tracked = trackedTokenId ? dayTokens.find((t) => t.id === trackedTokenId) || null : null;

  if (tracked) {
    if (tracked.status === 'Waiting') {
      const aheadWaiting = waitingList.filter((t) => t.tokenNumber < tracked.tokenNumber).length;
      const consultingAhead = nowServing ? 1 : 0;
      const calledAhead = calledNext ? 1 : 0;
      patientsAhead = aheadWaiting + calledAhead + consultingAhead;
      estimatedWaitMinutes = Math.max(0, patientsAhead * Math.max(5, avgConsultMinutes));
    } else if (tracked.status === 'Called') {
      patientsAhead = nowServing ? 1 : 0;
      estimatedWaitMinutes = nowServing ? Math.max(5, Math.round(avgConsultMinutes / 2)) : 0;
    } else {
      patientsAhead = 0;
      estimatedWaitMinutes = 0;
    }
  }

  return {
    dayTokens,
    nowServing,
    calledNext,
    nextWaiting,
    waitingCount: waitingList.length,
    completedCount,
    skippedCount: skippedList.length,
    tracked,
    patientsAhead,
    estimatedWaitMinutes,
  };
}

/**
 * Validate simulated OTP entry with expiry awareness.
 */
export function verifyDemoOtp(
  enteredOtp: string,
  issuedAtMs: number | undefined,
  nowMs: number
): ValidationResult {
  const clean = enteredOtp.trim();
  if (!issuedAtMs) {
    return { valid: false, error: 'Please request a demo OTP first.' };
  }
  if (nowMs - issuedAtMs > OTP_EXPIRY_MS) {
    return { valid: false, error: 'Demo OTP expired. Click Resend OTP to generate a fresh code.' };
  }
  if (!/^\d{6}$/.test(clean)) {
    return { valid: false, error: 'Enter the 6-digit demo OTP.' };
  }
  if (clean !== DEMO_OTP_CODE) {
    return { valid: false, error: 'Incorrect OTP. Use the displayed demo OTP: 123456.' };
  }
  return { valid: true };
}

/**
 * Format today's date in Indian Standard Time (YYYY-MM-DD).
 */
export function getTodayIST(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(now);
}

/**
 * Return formatted IST clock string (e.g. "Mon, 26 Dec 2026 · 09:42:10 AM IST").
 */
export function formatISTClock(now: Date = new Date()): string {
  const datePart = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(now);
  const timePart = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(now);
  return `${datePart} · ${timePart} IST`;
}

export function getDayOfWeekFromISO(dateStr: string): DayOfWeek {
  const days: DayOfWeek[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0));
  return days[dt.getUTCDay()];
}

/**
 * Generate available HH:mm consultation slots for a doctor on a given IST date,
 * checking leaves, holidays, availability, and existing confirmed/active bookings.
 */
export function getAvailableSlotsForDoctor(
  doctor: Doctor,
  date: string,
  slotDurationMinutes: number,
  appointments: Appointment[],
  leaves: DoctorLeave[],
  holidays: ClinicHoliday[],
  ignoreAppointmentId?: string
): { slots: { time: string; booked: boolean; shift: string }[]; unavailableReason?: string } {
  const holiday = holidays.find((h) => h.date === date);
  if (holiday) {
    return { slots: [], unavailableReason: `Clinic closed for ${holiday.title}.` };
  }
  if (!doctor.available) {
    return { slots: [], unavailableReason: `${doctor.name} is currently unavailable.` };
  }
  const leave = leaves.find((l) => l.doctorId === doctor.id && l.date === date);
  if (leave) {
    return { slots: [], unavailableReason: `${doctor.name} is unavailable (${leave.type}: ${leave.reason}).` };
  }

  const dow = getDayOfWeekFromISO(date);
  const matchingShifts = doctor.schedule.filter((s) => s.day === dow);
  if (matchingShifts.length === 0) {
    return { slots: [], unavailableReason: `No OPD schedule on ${dow}.` };
  }

  const step = Math.max(10, slotDurationMinutes || 15);
  const bookedTimes = new Set(
    appointments
      .filter(
        (a) =>
          a.doctorId === doctor.id &&
          a.date === date &&
          a.id !== ignoreAppointmentId &&
          a.status !== 'Cancelled'
      )
      .map((a) => a.timeSlot)
  );

  const slots: { time: string; booked: boolean; shift: string }[] = [];
  for (const sh of matchingShifts) {
    const [shH, shM] = sh.start.split(':').map(Number);
    const [enH, enM] = sh.end.split(':').map(Number);
    let currentMin = shH * 60 + shM;
    const endMin = enH * 60 + enM;
    let count = 0;
    while (currentMin + step <= endMin && count < sh.maxSlots) {
      const hh = String(Math.floor(currentMin / 60)).padStart(2, '0');
      const mm = String(currentMin % 60).padStart(2, '0');
      const timeStr = `${hh}:${mm}`;
      slots.push({
        time: timeStr,
        booked: bookedTimes.has(timeStr),
        shift: sh.shift,
      });
      currentMin += step;
      count++;
    }
  }

  return { slots };
}

/**
 * Generate unique UHID (e.g. "NXP-UHID-0104").
 */
export function generateUHID(existingCount: number): string {
  return `NXP-UHID-${String(existingCount + 1).padStart(4, '0')}`;
}

/**
 * Generate unique Appointment reference (e.g. "NXP-APT-1051").
 */
export function generateAppointmentRef(existingCount: number): string {
  return `NXP-APT-${String(1001 + existingCount)}`;
}

/**
 * Generate sequential document numbers for invoices, receipts, refunds, credit notes.
 */
export function generateDocNumber(prefix: string, existingCount: number): string {
  const year = new Date().getFullYear();
  return `${prefix}-${year}-${String(existingCount + 1).padStart(4, '0')}`;
}

/**
 * Build CSV string with proper escaping.
 */
export function buildCsvContent(headers: string[], rows: (string | number)[][]): string {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  return [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
}

export function triggerFileDownload(content: string | Blob, filename: string, mimeType: string) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Build natural queue announcement in English, Hindi, or Marathi.
 */
export function getAnnouncementText(
  lang: 'en' | 'hi' | 'mr',
  tokenLabel: string,
  room: string,
  doctorName?: string
): string {
  const cleanRoom = room.replace(/^Room\s*/i, '');
  if (lang === 'hi') {
    return `टोकन नंबर ${tokenLabel}, कृपया परामर्श कक्ष ${cleanRoom} में जाएं।${doctorName ? ` ${doctorName}।` : ''}`;
  }
  if (lang === 'mr') {
    return `टोकन क्रमांक ${tokenLabel}, कृपया सल्लामसलत कक्ष ${cleanRoom} मध्ये या.${doctorName ? ` ${doctorName}.` : ''}`;
  }
  return `Token number ${tokenLabel}, please proceed to consultation room ${cleanRoom}.${doctorName ? ` ${doctorName}.` : ''}`;
}
