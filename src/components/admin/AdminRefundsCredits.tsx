import React, { useMemo, useState } from 'react';
import { Printer, Search, AlertCircle } from 'lucide-react';
import { useClinic } from '../../store/ClinicContext';
import { calculateInvoiceSummary, formatINR, rupeesToPaise } from '../../utils/clinicLogic';

export const AdminRefundsCredits: React.FC = () => {
  const { state, processRefund, issueCreditNote, openPrint } = useClinic();
  const [query, setQuery] = useState('');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>(state.invoices[0]?.id || '');
  const [selectedPaymentId, setSelectedPaymentId] = useState<string>('');
  const [refundRupees, setRefundRupees] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundError, setRefundError] = useState('');

  const [creditRupees, setCreditRupees] = useState('');
  const [creditReason, setCreditReason] = useState('');
  const [creditError, setCreditError] = useState('');

  const totals = useMemo(() => {
    const grossCollection = state.payments.reduce((s, p) => s + p.amountPaise, 0);
    const totalRefunded = state.refunds.reduce((s, r) => s + r.amountPaise, 0);
    const totalCredits = state.creditNotes.reduce((s, c) => s + c.amountPaise, 0);
    const outstanding = state.invoices.reduce(
      (s, inv) => s + calculateInvoiceSummary(inv, state.payments, state.refunds, state.creditNotes).outstandingPaise,
      0
    );
    return {
      grossCollection,
      totalRefunded,
      netCollection: Math.max(0, grossCollection - totalRefunded),
      totalCredits,
      outstanding,
    };
  }, [state.payments, state.refunds, state.creditNotes, state.invoices]);

  const filteredInvoices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.invoices.filter((inv) => {
      if (!q) return true;
      const pat = state.patients.find((p) => p.id === inv.patientId);
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        pat?.fullName.toLowerCase().includes(q) ||
        pat?.uhid.toLowerCase().includes(q)
      );
    });
  }, [state.invoices, state.patients, query]);

  const activeInvoice = state.invoices.find((i) => i.id === selectedInvoiceId);
  const activePayments = activeInvoice ? state.payments.filter((p) => p.invoiceId === activeInvoice.id) : [];
  const activeSummary = activeInvoice
    ? calculateInvoiceSummary(activeInvoice, state.payments, state.refunds, state.creditNotes)
    : null;

  const handleRefundSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRefundError('');
    if (!activeInvoice) return;
    const payId = selectedPaymentId || activePayments[0]?.id;
    const paise = rupeesToPaise(refundRupees);
    const key = `ref-${activeInvoice.id}-${payId}-${paise}-${refundReason.trim().toLowerCase()}`;
    const res = processRefund({
      invoiceId: activeInvoice.id,
      paymentId: payId || '',
      amountPaise: paise,
      reason: refundReason,
      idempotencyKey: key,
    });
    if (!res.ok || !res.refund) {
      setRefundError(res.error || 'Refund rejected');
      return;
    }
    setRefundRupees('');
    setRefundReason('');
    openPrint({ type: 'refund-voucher', refundId: res.refund.id, invoiceId: activeInvoice.id });
  };

  const handleCreditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCreditError('');
    if (!activeInvoice) return;
    const paise = rupeesToPaise(creditRupees);
    const res = issueCreditNote({
      invoiceId: activeInvoice.id,
      amountPaise: paise,
      reason: creditReason,
    });
    if (!res.ok || !res.creditNote) {
      setCreditError(res.error || 'Credit adjustment rejected');
      return;
    }
    setCreditRupees('');
    setCreditReason('');
    openPrint({ type: 'credit-note', creditNoteId: res.creditNote.id, invoiceId: activeInvoice.id });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/40 px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300">
        <strong>Administrator-Only Module:</strong> Refunds record simulated money returned; Credit Adjustments reduce the invoice charge. Zero real bank transactions occur.
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: 'Gross Collection', value: formatINR(totals.grossCollection), tone: 'text-slate-900 dark:text-white' },
          { label: 'Refunded Amount', value: formatINR(totals.totalRefunded), tone: 'text-red-700 dark:text-red-400' },
          { label: 'Net Collection', value: formatINR(totals.netCollection), tone: 'text-emerald-700 dark:text-emerald-400' },
          { label: 'Credit Adjustments', value: formatINR(totals.totalCredits), tone: 'text-teal-700 dark:text-teal-400' },
          { label: 'Outstanding', value: formatINR(totals.outstanding), tone: 'text-amber-700 dark:text-amber-400' },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <p className="text-xs text-slate-500">{k.label}</p>
            <p className={`mt-1 font-mono text-lg font-bold tabular-nums ${k.tone}`}>{k.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Invoice Search */}
        <section className="xl:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search invoice for refund or credit"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search invoice #, patient name, or UHID…"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-3 py-2 text-xs"
            />
          </div>
          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {filteredInvoices.map((inv) => {
              const pat = state.patients.find((p) => p.id === inv.patientId);
              const s = calculateInvoiceSummary(inv, state.payments, state.refunds, state.creditNotes);
              return (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => {
                    setSelectedInvoiceId(inv.id);
                    setSelectedPaymentId('');
                    setRefundError('');
                    setCreditError('');
                  }}
                  className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-2 text-xs ${
                    inv.id === selectedInvoiceId ? 'bg-teal-50 dark:bg-teal-950/60' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div>
                    <p className="font-mono font-bold text-slate-900 dark:text-white">{inv.invoiceNumber}</p>
                    <p className="text-slate-500">{pat?.fullName} · {s.status}</p>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <p className="font-semibold">{formatINR(s.subtotalPaise)}</p>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400">Paid {formatINR(s.grossPaidPaise)}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Actions */}
        <div className="xl:col-span-7 space-y-5">
          {activeInvoice && activeSummary && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-xs grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div><span className="text-slate-500 block">Invoice</span><strong className="font-mono">{activeInvoice.invoiceNumber}</strong></div>
              <div><span className="text-slate-500 block">Original Charge</span><strong className="font-mono tabular-nums">{formatINR(activeSummary.subtotalPaise)}</strong></div>
              <div><span className="text-slate-500 block">Net Paid</span><strong className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">{formatINR(activeSummary.netPaidPaise)}</strong></div>
              <div><span className="text-slate-500 block">Balance Due</span><strong className="font-mono tabular-nums text-amber-700 dark:text-amber-400">{formatINR(activeSummary.outstandingPaise)}</strong></div>
            </div>
          )}

          {/* Refund Form */}
          <form onSubmit={handleRefundSubmit} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white">
              Process Full or Partial Refund (Simulated)
            </h3>
            {activePayments.length === 0 ? (
              <p className="text-xs text-slate-500">No payments recorded for this invoice — refunds cannot be issued.</p>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Original Payment</label>
                    <select
                      value={selectedPaymentId || activePayments[0]?.id || ''}
                      onChange={(e) => setSelectedPaymentId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono"
                    >
                      {activePayments.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.receiptNumber} · {formatINR(p.amountPaise)} ({p.mode})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Refund Amount (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={refundRupees}
                      onChange={(e) => setRefundRupees(e.target.value)}
                      placeholder="Enter amount ≤ payment"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono"
                    />
                  </div>
                </div>
                <input
                  type="text"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="Required reason for refund (logged in audit history)"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
                />
                {refundError && (
                  <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1.5" role="alert">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {refundError}
                  </p>
                )}
                <button type="submit" className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700">
                  Issue Refund Voucher
                </button>
              </>
            )}
          </form>

          {/* Credit Adjustment Form */}
          <form onSubmit={handleCreditSubmit} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white">
              Issue Credit Note Adjustment
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="number"
                step="0.01"
                value={creditRupees}
                onChange={(e) => setCreditRupees(e.target.value)}
                placeholder="Credit amount (₹)"
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono"
              />
              <input
                type="text"
                value={creditReason}
                onChange={(e) => setCreditReason(e.target.value)}
                placeholder="Reason (e.g. Concession)"
                className="sm:col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
              />
            </div>
            {creditError && (
              <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1.5" role="alert">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {creditError}
              </p>
            )}
            <button type="submit" className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800">
              Issue Credit Note
            </button>
          </form>
        </div>
      </div>

      {/* Voucher History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white">
            Refund History ({state.refunds.length})
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {state.refunds.map((r) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="font-mono font-bold">{r.voucherNumber} · {formatINR(r.amountPaise)}</p>
                  <p className="text-slate-500">{r.reason}</p>
                </div>
                <button
                  type="button"
                  onClick={() => openPrint({ type: 'refund-voucher', refundId: r.id, invoiceId: r.invoiceId })}
                  className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400 font-semibold hover:underline"
                >
                  <Printer className="h-3.5 w-3.5" /> Print
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white">
            Credit Notes ({state.creditNotes.length})
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {state.creditNotes.map((c) => (
              <div key={c.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="font-mono font-bold">{c.creditNoteNumber} · {formatINR(c.amountPaise)}</p>
                  <p className="text-slate-500">{c.reason}</p>
                </div>
                <button
                  type="button"
                  onClick={() => openPrint({ type: 'credit-note', creditNoteId: c.id, invoiceId: c.invoiceId })}
                  className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400 font-semibold hover:underline"
                >
                  <Printer className="h-3.5 w-3.5" /> Print
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
