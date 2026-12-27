import React from 'react';
import { X, Printer, Info } from 'lucide-react';
import { useClinic } from '../../store/ClinicContext';
import { calculateInvoiceSummary, formatINR, getTodayIST } from '../../utils/clinicLogic';
import { BrandLogo } from './BrandLogo';

const DOC_TITLES: Record<string, string> = {
  'opd-prescription': 'A4 OPD Prescription Letterhead',
  'token-receipt': 'Consultation Token Receipt',
  'consultation-slip': 'OPD Consultation Slip',
  'payment-receipt': 'Payment Receipt',
  'refund-voucher': 'Refund Voucher',
  'credit-note': 'Credit Note',
};

export const PrintPreviewModal: React.FC = () => {
  const { printPayload, closePrint, state } = useClinic();
  if (!printPayload) return null;

  const { settings } = state;
  const patient = printPayload.patientId
    ? state.patients.find((p) => p.id === printPayload.patientId)
    : undefined;
  const doctor = printPayload.doctorId
    ? state.doctors.find((d) => d.id === printPayload.doctorId)
    : undefined;
  const appointment = printPayload.appointmentId
    ? state.appointments.find((a) => a.id === printPayload.appointmentId)
    : undefined;
  const token = printPayload.tokenId
    ? state.tokens.find((t) => t.id === printPayload.tokenId)
    : undefined;
  const consultation = printPayload.consultationId
    ? state.consultations.find((c) => c.id === printPayload.consultationId)
    : undefined;
  const invoice = printPayload.invoiceId
    ? state.invoices.find((i) => i.id === printPayload.invoiceId)
    : undefined;
  const payment = printPayload.paymentId
    ? state.payments.find((p) => p.id === printPayload.paymentId)
    : undefined;
  const refund = printPayload.refundId
    ? state.refunds.find((r) => r.id === printPayload.refundId)
    : undefined;
  const creditNote = printPayload.creditNoteId
    ? state.creditNotes.find((c) => c.id === printPayload.creditNoteId)
    : undefined;

  const resolvedPatient =
    patient ||
    (consultation && state.patients.find((p) => p.id === consultation.patientId)) ||
    (token && state.patients.find((p) => p.id === token.patientId)) ||
    (invoice && state.patients.find((p) => p.id === invoice.patientId)) ||
    (payment && state.patients.find((p) => p.id === payment.patientId)) ||
    (refund && state.patients.find((p) => p.id === refund.patientId)) ||
    (creditNote && state.patients.find((p) => p.id === creditNote.patientId));

  const resolvedDoctor =
    doctor ||
    (consultation && state.doctors.find((d) => d.id === consultation.doctorId)) ||
    (token && state.doctors.find((d) => d.id === token.doctorId)) ||
    (invoice && state.doctors.find((d) => d.id === invoice.doctorId));

  const isCompact =
    printPayload.type === 'token-receipt' || printPayload.type === 'payment-receipt';

  const summary = invoice
    ? calculateInvoiceSummary(invoice, state.payments, state.refunds, state.creditNotes)
    : null;

  return (
    <div
      className="fixed inset-0 z-[110] flex flex-col bg-slate-900/75 backdrop-blur-xs overflow-y-auto print-only-container"
      role="dialog"
      aria-modal="true"
      aria-label={DOC_TITLES[printPayload.type] || 'Print Preview'}
    >
      {/* Preview Toolbar — hidden when printing */}
      <div className="no-print sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 bg-slate-900 text-white px-5 py-3 border-b border-slate-700">
        <div className="min-w-0">
          <h2 className="text-sm font-display font-semibold truncate">
            {DOC_TITLES[printPayload.type] || 'Printable Document'}
          </h2>
          <p className="text-xs text-slate-400">
            Clean A4 formatting · Navigation, buttons, and URLs are automatically hidden on print.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-500 whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            Print / Save as PDF
          </button>
          <button
            type="button"
            onClick={closePrint}
            aria-label="Close print preview"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
          >
            <X className="h-4 w-4" />
            Close
          </button>
        </div>
      </div>

      {/* Browser header/footer guidance */}
      <div className="no-print mx-auto mt-4 w-full max-w-[210mm] px-4 sm:px-0">
        <div className="flex items-start gap-2.5 rounded-lg border border-teal-400/30 bg-slate-800/90 px-3.5 py-2.5 text-xs text-slate-200">
          <Info className="h-4 w-4 text-teal-400 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            To avoid browser-added URLs or timestamps at the top/bottom of your PDF: in the print dialog open{' '}
            <strong className="text-white">More settings</strong> and uncheck{' '}
            <strong className="text-white">Headers and footers</strong>. Set Paper size to{' '}
            <strong className="text-white">A4</strong>.
          </p>
        </div>
      </div>

      {/* Printable Sheet */}
      <div className="flex-1 flex justify-center p-4 sm:p-8 print:p-0">
        <article
          className={`print-sheet bg-white text-slate-900 shadow-2xl border border-slate-200 print:border-none print:shadow-none ${
            isCompact ? 'print-sheet-compact w-full max-w-[130mm] min-h-0 p-6 sm:p-8' : 'w-full max-w-[210mm] min-h-[297mm] p-8 sm:p-10'
          } flex flex-col justify-between`}
        >
          <div>
            {/* Demo Watermark Banner */}
            <div className="mb-4 rounded border border-amber-300 bg-amber-50 px-3 py-1.5 text-center text-[11px] font-mono font-semibold tracking-wider text-amber-900 uppercase">
              DEMO - NOT VALID FOR CLINICAL USE
            </div>

            {/* Letterhead Header */}
            <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-teal-800 pb-4">
              <div>
                <BrandLogo variant="clinic" clinicName={settings.clinicName} size="md" />
                <p className="mt-1.5 text-xs text-slate-600">{settings.address}</p>
                <p className="text-xs text-slate-600">{settings.city}</p>
                <p className="mt-1 text-xs text-slate-700 font-mono tabular-nums">
                  Ph: {settings.phone} · Email: {settings.email}
                </p>
                <p className="text-[11px] text-slate-500 font-mono mt-0.5">{settings.registrationInfo}</p>
              </div>
              {resolvedDoctor && (
                <div className="sm:text-right shrink-0">
                  <p className="text-base font-display font-bold text-slate-900">{resolvedDoctor.name}</p>
                  <p className="text-xs font-medium text-teal-800">{resolvedDoctor.department}</p>
                  <p className="text-xs text-slate-600">{resolvedDoctor.qualifications}</p>
                  <p className="text-xs text-slate-600">{resolvedDoctor.specialisation}</p>
                  <p className="text-[11px] font-mono text-slate-500 mt-1">
                    Reg No: {resolvedDoctor.registrationNumber}
                  </p>
                </div>
              )}
            </header>

            {/* Patient Strip */}
            {resolvedPatient && (
              <section className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 text-xs">
                <div>
                  <span className="text-slate-500 block">Patient Name</span>
                  <strong className="text-slate-900">{resolvedPatient.fullName}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">UHID</span>
                  <strong className="font-mono text-slate-900">{resolvedPatient.uhid}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Age / Gender</span>
                  <strong className="text-slate-900 tabular-nums">
                    {resolvedPatient.age} yrs / {resolvedPatient.gender}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Date</span>
                  <strong className="font-mono text-slate-900 tabular-nums">
                    {consultation?.date || token?.date || appointment?.date || invoice?.date || payment?.date || refund?.date || creditNote?.date || getTodayIST()}
                  </strong>
                </div>
                {(appointment?.reference || token?.tokenLabel) && (
                  <>
                    <div>
                      <span className="text-slate-500 block">Appointment Ref</span>
                      <strong className="font-mono text-slate-900">
                        {appointment?.reference || 'Walk-In'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Consultation Token</span>
                      <strong className="font-mono text-teal-800 text-sm">
                        {token ? `#${token.tokenLabel} (${token.room})` : '—'}
                      </strong>
                    </div>
                  </>
                )}
              </section>
            )}

            {/* Document Body Variants */}
            {(printPayload.type === 'opd-prescription' || printPayload.type === 'consultation-slip') && (
              <div className="mt-5">
                <div className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs">
                  <span className="text-slate-500">Patient-Reported Reason for Consultation: </span>
                  <span className="font-medium text-slate-900">
                    {consultation?.reason || token?.reason || appointment?.reason || '_______________________________'}
                  </span>
                </div>

                {consultation?.vitals && (
                  <div className="mt-3 flex flex-wrap gap-6 text-xs text-slate-700 border-b border-slate-200 pb-2.5">
                    <span>BP: <strong className="font-mono">{consultation.vitals.bp || '____'}</strong></span>
                    <span>Pulse: <strong className="font-mono">{consultation.vitals.pulse || '____'}</strong></span>
                    <span>Temp: <strong className="font-mono">{consultation.vitals.temp || '____'}</strong></span>
                    <span>Weight: <strong className="font-mono">{consultation.vitals.weight || '____'}</strong></span>
                  </div>
                )}

                {consultation?.diagnosis && (
                  <div className="mt-3 text-xs">
                    <span className="text-slate-500">Clinician-Entered Diagnosis: </span>
                    <strong className="text-slate-900">{consultation.diagnosis}</strong>
                  </div>
                )}

                {consultation?.clinicianNotes && (
                  <div className="mt-2 text-xs text-slate-700">
                    <span className="text-slate-500">Clinical Notes: </span>
                    {consultation.clinicianNotes}
                  </div>
                )}

                {/* Large Blank Rx Writing Area */}
                <div className="mt-5 flex-1">
                  <div className="flex items-baseline gap-2 mb-3">
                    <span className="font-serif text-3xl font-bold text-teal-900 leading-none">Rx</span>
                    <span className="text-xs text-slate-400">
                      (Handwritten / clinician-entered prescription area)
                    </span>
                  </div>

                  {consultation && consultation.medicines.length > 0 ? (
                    <table className="w-full text-xs border-collapse mb-6">
                      <thead>
                        <tr className="border-y border-slate-300 text-left text-slate-600">
                          <th className="py-2 pr-2 font-semibold">Medicine</th>
                          <th className="py-2 pr-2 font-semibold">Strength</th>
                          <th className="py-2 pr-2 font-semibold">Dosage</th>
                          <th className="py-2 pr-2 font-semibold">Frequency</th>
                          <th className="py-2 pr-2 font-semibold">Duration</th>
                          <th className="py-2 font-semibold">Instructions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {consultation.medicines.map((m) => (
                          <tr key={m.id} className="border-b border-slate-200">
                            <td className="py-2 pr-2 font-medium text-slate-900">{m.name}</td>
                            <td className="py-2 pr-2 font-mono">{m.strength}</td>
                            <td className="py-2 pr-2">{m.dosage}</td>
                            <td className="py-2 pr-2">{m.frequency}</td>
                            <td className="py-2 pr-2">{m.duration}</td>
                            <td className="py-2 text-slate-600">{m.instructions}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : null}

                  {/* Generous open ruled/blank space covering most of the A4 page */}
                  <div
                    className={`w-full rounded border border-dashed border-slate-300 ${
                      printPayload.type === 'opd-prescription' ? 'min-h-[125mm]' : 'min-h-[85mm]'
                    } p-4 flex flex-col justify-end`}
                  >
                    {consultation?.investigations && (
                      <div className="pt-3 border-t border-slate-200 text-xs">
                        <span className="font-semibold text-slate-700">Investigations Advised: </span>
                        <span>{consultation.investigations}</span>
                      </div>
                    )}
                    {consultation?.followUpAdvice && (
                      <div className="mt-1.5 text-xs">
                        <span className="font-semibold text-slate-700">Advice: </span>
                        <span>{consultation.followUpAdvice}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {printPayload.type === 'token-receipt' && token && (
              <div className="mt-6 text-center py-6 border-y border-dashed border-slate-300">
                <p className="text-xs font-medium text-slate-500">Queue Consultation Token</p>
                <p className="mt-2 font-mono text-6xl font-bold text-teal-800 tabular-nums">
                  {token.tokenLabel}
                </p>
                <p className="mt-3 text-sm font-semibold text-slate-900">
                  {resolvedDoctor?.name} · {token.room}
                </p>
                <p className="text-xs text-slate-600 mt-1">{resolvedDoctor?.department}</p>
                <p className="text-xs text-slate-500 mt-4">
                  Please wait in the lounge and watch the TV display for your token announcement.
                </p>
              </div>
            )}

            {printPayload.type === 'payment-receipt' && payment && invoice && (
              <div className="mt-5">
                <div className="flex items-center justify-between text-xs mb-3">
                  <div>
                    <span className="text-slate-500">Receipt No: </span>
                    <strong className="font-mono text-slate-900">{payment.receiptNumber}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Invoice: </span>
                    <strong className="font-mono text-slate-900">{invoice.invoiceNumber}</strong>
                  </div>
                </div>

                <table className="w-full text-xs border-collapse border-t border-b border-slate-300">
                  <thead>
                    <tr className="text-left text-slate-600 border-b border-slate-200">
                      <th className="py-2 font-semibold">Item</th>
                      <th className="py-2 text-right font-semibold">Qty</th>
                      <th className="py-2 text-right font-semibold">Rate</th>
                      <th className="py-2 text-right font-semibold">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.items.map((item) => (
                      <tr key={item.id} className="border-b border-slate-100">
                        <td className="py-2 pr-2">{item.description}</td>
                        <td className="py-2 text-right font-mono tabular-nums">{item.quantity}</td>
                        <td className="py-2 text-right font-mono tabular-nums">{formatINR(item.ratePaise)}</td>
                        <td className="py-2 text-right font-mono tabular-nums">
                          {formatINR(item.quantity * item.ratePaise)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="mt-4 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Invoice Subtotal</span>
                    <span className="font-mono tabular-nums">{formatINR(summary?.subtotalPaise || 0)}</span>
                  </div>
                  {(summary?.creditPaise || 0) > 0 && (
                    <div className="flex justify-between text-teal-800">
                      <span>Credit Adjustments</span>
                      <span className="font-mono tabular-nums">-{formatINR(summary?.creditPaise || 0)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-bold text-slate-900 border-t border-slate-200 pt-2">
                    <span>This Payment ({payment.mode})</span>
                    <span className="font-mono tabular-nums">{formatINR(payment.amountPaise)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Payment Reference</span>
                    <span className="font-mono">{payment.reference}</span>
                  </div>
                  <div className="flex justify-between text-slate-700 font-medium">
                    <span>Remaining Balance</span>
                    <span className="font-mono tabular-nums">{formatINR(summary?.outstandingPaise || 0)}</span>
                  </div>
                </div>
                <p className="mt-4 text-[11px] text-slate-500">
                  Simulated receipt — no real financial transaction occurred. GST Demo: {settings.gstDemoNo}.
                </p>
              </div>
            )}

            {printPayload.type === 'refund-voucher' && refund && (
              <div className="mt-6 rounded-lg border border-slate-300 p-5 space-y-3 text-sm">
                <div className="flex justify-between border-b border-slate-200 pb-3">
                  <div>
                    <p className="text-xs text-slate-500">Refund Voucher Number</p>
                    <p className="font-mono font-bold text-slate-900">{refund.voucherNumber}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Refunded Amount (Simulated)</p>
                    <p className="font-mono text-xl font-bold text-red-700 tabular-nums">
                      {formatINR(refund.amountPaise)}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block">Original Payment Reference</span>
                    <strong className="font-mono">{refund.originalPaymentRef}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Invoice Reference</span>
                    <strong className="font-mono">{invoice?.invoiceNumber || refund.invoiceId}</strong>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-500 block">Reason for Refund</span>
                    <strong>{refund.reason}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Authorised By</span>
                    <strong>{refund.processedBy}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Refund Date</span>
                    <strong className="font-mono">{refund.date}</strong>
                  </div>
                </div>
              </div>
            )}

            {printPayload.type === 'credit-note' && creditNote && (
              <div className="mt-6 rounded-lg border border-slate-300 p-5 space-y-3 text-sm">
                <div className="flex justify-between border-b border-slate-200 pb-3">
                  <div>
                    <p className="text-xs text-slate-500">Credit Note Number</p>
                    <p className="font-mono font-bold text-slate-900">{creditNote.creditNoteNumber}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Credit Adjustment</p>
                    <p className="font-mono text-xl font-bold text-teal-800 tabular-nums">
                      {formatINR(creditNote.amountPaise)}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block">Invoice Reference</span>
                    <strong className="font-mono">{invoice?.invoiceNumber || creditNote.invoiceId}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Date</span>
                    <strong className="font-mono">{creditNote.date}</strong>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-500 block">Adjustment Reason</span>
                    <strong>{creditNote.reason}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Issued By</span>
                    <strong>{creditNote.issuedBy}</strong>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <footer className="mt-8 pt-4 border-t border-slate-300 flex flex-col sm:flex-row sm:items-end justify-between gap-6 text-xs">
            <div>
              {(printPayload.type === 'opd-prescription' || printPayload.type === 'consultation-slip') && (
                <p className="text-slate-700">
                  Next Follow-Up Date:{' '}
                  <strong className="font-mono">
                    {consultation?.followUpDate || '__________________'}
                  </strong>
                </p>
              )}
              <p className="text-[10px] text-slate-500 mt-2">
                DEMO - NOT VALID FOR CLINICAL USE · Generated by {settings.developedBy} for {settings.clinicName}
              </p>
            </div>
            <div className="flex items-end gap-8 shrink-0">
              <div className="text-center">
                <div className="h-10 w-24 border border-dashed border-slate-300 rounded flex items-center justify-center text-[10px] text-slate-400">
                  Demo Stamp
                </div>
                <p className="mt-1 text-[10px] text-slate-500">Clinic Stamp</p>
              </div>
              <div className="text-center">
                <div className="h-10 w-32 border-b border-slate-500" />
                <p className="mt-1 text-[10px] text-slate-600 font-medium">
                  {resolvedDoctor ? resolvedDoctor.name : 'Authorised Signatory'}
                </p>
              </div>
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
};
