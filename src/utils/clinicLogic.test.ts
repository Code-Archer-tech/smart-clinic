import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_OTP_CODE,
  OTP_EXPIRY_MS,
  buildCsvContent,
  calculateInvoiceSummary,
  formatINR,
  formatTokenLabel,
  getAnnouncementText,
  getAvailableSlotsForDoctor,
  getDoctorQueueSnapshot,
  getNextTokenNumber,
  rupeesToPaise,
  validateCreditNote,
  validatePayment,
  validateRefund,
  verifyDemoOtp,
} from './clinicLogic';
import type { CreditNote, Doctor, Invoice, PaymentRecord, QueueToken, RefundRecord } from '../types';

test('formatINR formats integer paise accurately in Indian Rupees', () => {
  assert.equal(formatINR(80000), '₹800');
  assert.equal(formatINR(80050), '₹800.50');
  assert.equal(formatINR(12500000, false), '₹1,25,000');
  assert.equal(rupeesToPaise('1250.75'), 125075);
});

test('invoice summary handles partial payments, credits, and refunds in integer paise', () => {
  const invoice: Invoice = {
    id: 'inv-1',
    invoiceNumber: 'INV-2026-0001',
    patientId: 'p-1',
    doctorId: 'd-1',
    date: '2026-12-26',
    status: 'Unpaid',
    createdAt: '2026-12-26T09:00:00Z',
    items: [
      { id: 'i1', description: 'Consultation', category: 'Consultation', quantity: 1, ratePaise: 100000 },
      { id: 'i2', description: 'ECG', category: 'Diagnostic', quantity: 1, ratePaise: 50000 },
    ],
  };

  // Unpaid
  const s0 = calculateInvoiceSummary(invoice, [], [], []);
  assert.equal(s0.subtotalPaise, 150000);
  assert.equal(s0.outstandingPaise, 150000);
  assert.equal(s0.status, 'Unpaid');

  // Partial payment
  const payments: PaymentRecord[] = [
    {
      id: 'pay-1',
      receiptNumber: 'RCPT-0001',
      invoiceId: 'inv-1',
      patientId: 'p-1',
      amountPaise: 60000,
      mode: 'UPI',
      reference: 'UPI-123',
      date: '2026-12-26',
      recordedBy: 'Reception',
      createdAt: '2026-12-26T09:10:00Z',
    },
  ];
  const s1 = calculateInvoiceSummary(invoice, payments, [], []);
  assert.equal(s1.grossPaidPaise, 60000);
  assert.equal(s1.outstandingPaise, 90000);
  assert.equal(s1.status, 'Partially Paid');

  // Credit note reduces invoice charge
  const credits: CreditNote[] = [
    {
      id: 'cr-1',
      creditNoteNumber: 'CRN-0001',
      invoiceId: 'inv-1',
      patientId: 'p-1',
      amountPaise: 30000,
      reason: 'Senior concession',
      date: '2026-12-26',
      issuedBy: 'Admin',
      createdAt: '2026-12-26T09:20:00Z',
    },
  ];
  const s2 = calculateInvoiceSummary(invoice, payments, [], credits);
  assert.equal(s2.adjustedTotalPaise, 120000);
  assert.equal(s2.outstandingPaise, 60000);

  // Full refund of payment marks Refunded
  const refunds: RefundRecord[] = [
    {
      id: 'ref-1',
      voucherNumber: 'REF-0001',
      invoiceId: 'inv-1',
      paymentId: 'pay-1',
      patientId: 'p-1',
      amountPaise: 60000,
      reason: 'Cancelled by patient',
      originalPaymentRef: 'UPI-123',
      date: '2026-12-26',
      processedBy: 'Admin',
      idempotencyKey: 'key-1',
      createdAt: '2026-12-26T09:30:00Z',
    },
  ];
  const s3 = calculateInvoiceSummary(invoice, payments, refunds, []);
  assert.equal(s3.netPaidPaise, 0);
  assert.equal(s3.refundedPaise, 60000);
  assert.equal(s3.status, 'Refunded');
});

test('validatePayment, validateRefund, and validateCreditNote enforce financial guardrails', () => {
  assert.equal(validatePayment(0, 50000).valid, false);
  assert.equal(validatePayment(-100, 50000).valid, false);
  assert.equal(validatePayment(60000, 50000).valid, false);
  assert.equal(validatePayment(50000, 50000).valid, true);

  const payment: PaymentRecord = {
    id: 'pay-1',
    receiptNumber: 'RCPT-1',
    invoiceId: 'inv-1',
    patientId: 'p-1',
    amountPaise: 50000,
    mode: 'Cash',
    reference: 'CSH-1',
    date: '2026-12-26',
    recordedBy: 'Reception',
    createdAt: '2026-12-26T09:00:00Z',
  };
  const existingRefund: RefundRecord = {
    id: 'ref-1',
    voucherNumber: 'REF-1',
    invoiceId: 'inv-1',
    paymentId: 'pay-1',
    patientId: 'p-1',
    amountPaise: 20000,
    reason: 'Partial adjustment',
    originalPaymentRef: 'CSH-1',
    date: '2026-12-26',
    processedBy: 'Admin',
    idempotencyKey: 'dup-key',
    createdAt: '2026-12-26T09:05:00Z',
  };
  // Refund exceeding remaining balance blocked
  assert.equal(validateRefund(payment, 35000, [existingRefund], 'Too much', 'k2').valid, false);
  // Duplicate idempotency key blocked
  assert.equal(validateRefund(payment, 10000, [existingRefund], 'Dup', 'dup-key').valid, false);
  // Empty reason blocked
  assert.equal(validateRefund(payment, 10000, [existingRefund], '  ', 'k3').valid, false);
  // Exact remaining balance allowed
  assert.equal(validateRefund(payment, 30000, [existingRefund], 'Remaining', 'k4').valid, true);

  assert.equal(validateCreditNote(50000, [], 'inv-1', 60000, 'Over').valid, false);
  assert.equal(validateCreditNote(50000, [], 'inv-1', 25000, 'Valid').valid, true);
});

test('queue engine calculates independent sequences, patients ahead, and ETA', () => {
  const tokens: QueueToken[] = [
    { id: 't1', tokenNumber: 1, tokenLabel: '001', doctorId: 'd1', patientId: 'p1', date: '2026-12-26', room: 'Room 1', status: 'Completed', reason: 'Fever', createdAt: '', updatedAt: '' },
    { id: 't2', tokenNumber: 2, tokenLabel: '002', doctorId: 'd1', patientId: 'p2', date: '2026-12-26', room: 'Room 1', status: 'Consulting', reason: 'Checkup', createdAt: '', updatedAt: '' },
    { id: 't3', tokenNumber: 3, tokenLabel: '003', doctorId: 'd1', patientId: 'p3', date: '2026-12-26', room: 'Room 1', status: 'Called', reason: 'Review', createdAt: '', updatedAt: '' },
    { id: 't4', tokenNumber: 4, tokenLabel: '004', doctorId: 'd1', patientId: 'p4', date: '2026-12-26', room: 'Room 1', status: 'Waiting', reason: 'Cold', createdAt: '', updatedAt: '' },
    { id: 't5', tokenNumber: 5, tokenLabel: '005', doctorId: 'd1', patientId: 'p5', date: '2026-12-26', room: 'Room 1', status: 'Waiting', reason: 'Followup', createdAt: '', updatedAt: '' },
  ];

  assert.equal(getNextTokenNumber(tokens, 'd1', '2026-12-26'), 6);
  assert.equal(getNextTokenNumber(tokens, 'd2', '2026-12-26'), 1);
  assert.equal(formatTokenLabel(5), '005');

  const snap = getDoctorQueueSnapshot(tokens, 'd1', '2026-12-26', 10, 't5');
  assert.equal(snap.nowServing?.tokenLabel, '002');
  assert.equal(snap.calledNext?.tokenLabel, '003');
  assert.equal(snap.waitingCount, 2);
  // t5 has t4 waiting + t3 called + t2 consulting = 3 ahead
  assert.equal(snap.patientsAhead, 3);
  assert.equal(snap.estimatedWaitMinutes, 30);
});

test('OTP verification enforces demo code, expiry, and malformed inputs', () => {
  const issued = 1_000_000;
  assert.equal(verifyDemoOtp(DEMO_OTP_CODE, issued, issued + 10_000).valid, true);
  assert.equal(verifyDemoOtp('654321', issued, issued + 10_000).valid, false);
  assert.equal(verifyDemoOtp(DEMO_OTP_CODE, issued, issued + OTP_EXPIRY_MS + 1).valid, false);
  assert.equal(verifyDemoOtp('12ab', issued, issued + 1000).valid, false);
});

test('slot availability blocks holidays, leaves, and duplicate confirmed slots', () => {
  const doc: Doctor = {
    id: 'd1',
    name: 'Dr. Test',
    department: 'General Medicine',
    qualifications: 'MBBS',
    specialisation: 'Physician',
    registrationNumber: 'DEMO-01',
    room: 'Room 1',
    feePaise: 50000,
    followUpFeePaise: 30000,
    avgConsultMinutes: 15,
    available: true,
    experienceYears: 10,
    languages: ['English'],
    avatarAccent: '#0f766e',
    bio: '',
    schedule: [{ day: 'Sat', shift: 'Morning', start: '09:00', end: '10:00', maxSlots: 4 }],
  };
  // 2026-12-26 is Saturday
  const normal = getAvailableSlotsForDoctor(
    doc,
    '2026-12-26',
    15,
    [{ id: 'a1', reference: 'R1', patientId: 'p1', doctorId: 'd1', department: 'General Medicine', date: '2026-12-26', timeSlot: '09:15', source: 'Online', reason: 'Fever', status: 'Confirmed', otpVerified: true, createdAt: '' }],
    [],
    []
  );
  assert.equal(normal.slots.length, 4);
  assert.equal(normal.slots.find((s) => s.time === '09:15')?.booked, true);
  assert.equal(normal.slots.find((s) => s.time === '09:00')?.booked, false);

  const onHoliday = getAvailableSlotsForDoctor(doc, '2026-12-26', 15, [], [], [{ id: 'h1', date: '2026-12-26', title: 'Holiday' }]);
  assert.equal(onHoliday.slots.length, 0);
  assert.ok(onHoliday.unavailableReason?.includes('Holiday'));

  const onLeave = getAvailableSlotsForDoctor(doc, '2026-12-26', 15, [], [{ id: 'l1', doctorId: 'd1', date: '2026-12-26', reason: 'Conference', type: 'Planned Leave' }], []);
  assert.equal(onLeave.slots.length, 0);
});

test('announcements and CSV export generate valid outputs', () => {
  assert.ok(getAnnouncementText('en', '005', 'Room 2').includes('005'));
  assert.ok(getAnnouncementText('hi', '005', 'Room 2').includes('टोकन'));
  assert.ok(getAnnouncementText('mr', '005', 'Room 2').includes('क्रमांक'));
  const csv = buildCsvContent(['Name', 'Note'], [['Asha', 'Fever, cough']]);
  assert.equal(csv, 'Name,Note\nAsha,"Fever, cough"');
});
