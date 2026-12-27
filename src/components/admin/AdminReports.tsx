import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import * as XLSX from 'xlsx';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useClinic } from '../../store/ClinicContext';
import {
  buildCsvContent,
  calculateInvoiceSummary,
  formatINR,
  triggerFileDownload,
} from '../../utils/clinicLogic';

const REPORT_TYPES = [
  { id: 'daily-collection', label: 'Daily Collection Report' },
  { id: 'monthly-revenue', label: 'Monthly Revenue Report' },
  { id: 'doctor-wise', label: 'Doctor-Wise Patient Report' },
  { id: 'appointments', label: 'Appointment Report' },
  { id: 'patients', label: 'Patient Registration Report' },
  { id: 'outstanding', label: 'Outstanding Payment Report' },
  { id: 'refunds', label: 'Refund Report' },
  { id: 'credits', label: 'Credit Adjustment Report' },
  { id: 'payment-modes', label: 'Payment Method Report' },
] as const;

export const AdminReports: React.FC = () => {
  const { state, pushToast } = useClinic();
  const [reportType, setReportType] = useState<typeof REPORT_TYPES[number]['id']>('daily-collection');
  const [search, setSearch] = useState('');
  const [daysRange, setDaysRange] = useState<number>(30);

  const reportData = useMemo(() => {
    const statsSlice = state.dailyStats.slice(-daysRange);

    if (reportType === 'daily-collection' || reportType === 'monthly-revenue') {
      return {
        headers: ['Date', 'Consultations', 'Appointments', 'Gross Revenue (INR)', 'Refunds (INR)', 'Net (INR)'],
        rows: statsSlice.map((d) => [
          d.date,
          d.consultations,
          d.appointments,
          (d.revenuePaise / 100).toFixed(2),
          (d.refundsPaise / 100).toFixed(2),
          ((d.revenuePaise - d.refundsPaise) / 100).toFixed(2),
        ]),
        chart: statsSlice.map((d) => ({ name: d.label, value: Math.round(d.revenuePaise / 100) })),
        chartLabel: 'Revenue (₹)',
      };
    }

    if (reportType === 'doctor-wise') {
      const rows = state.doctors.map((d) => {
        const apts = state.appointments.filter((a) => a.doctorId === d.id).length;
        const rev = state.invoices
          .filter((i) => i.doctorId === d.id)
          .reduce((s, i) => s + calculateInvoiceSummary(i, state.payments, state.refunds, state.creditNotes).netPaidPaise, 0);
        return [d.name, d.department, apts, formatINR(d.feePaise), (rev / 100).toFixed(2)];
      });
      return {
        headers: ['Doctor', 'Department', 'Appointments', 'OPD Fee', 'Net Revenue (INR)'],
        rows,
        chart: state.doctors.slice(0, 8).map((d) => ({
          name: d.name.replace(/^Dr\.\s+/, '').split(' ')[0],
          value: state.appointments.filter((a) => a.doctorId === d.id).length,
        })),
        chartLabel: 'Appointments',
      };
    }

    if (reportType === 'appointments') {
      return {
        headers: ['Reference', 'Date', 'Time (IST)', 'Patient', 'Doctor', 'Source', 'Status'],
        rows: state.appointments.map((a) => [
          a.reference,
          a.date,
          a.timeSlot,
          state.patients.find((p) => p.id === a.patientId)?.fullName || '',
          state.doctors.find((d) => d.id === a.doctorId)?.name || '',
          a.source,
          a.status,
        ]),
        chart: statsSlice.slice(-14).map((d) => ({ name: d.label, value: d.appointments })),
        chartLabel: 'Appointments',
      };
    }

    if (reportType === 'patients') {
      return {
        headers: ['UHID', 'Name', 'Age', 'Gender', 'Mobile', 'Registered'],
        rows: state.patients.slice(0, 50).map((p) => [p.uhid, p.fullName, p.age, p.gender, p.mobile, p.registrationDate]),
        chart: statsSlice.slice(-14).map((d) => ({ name: d.label, value: d.newPatients })),
        chartLabel: 'New Patients',
      };
    }

    if (reportType === 'outstanding') {
      const list = state.invoices
        .map((inv) => ({ inv, s: calculateInvoiceSummary(inv, state.payments, state.refunds, state.creditNotes) }))
        .filter((x) => x.s.outstandingPaise > 0);
      return {
        headers: ['Invoice #', 'Patient', 'Status', 'Total (INR)', 'Paid (INR)', 'Outstanding (INR)'],
        rows: list.map((x) => [
          x.inv.invoiceNumber,
          state.patients.find((p) => p.id === x.inv.patientId)?.fullName || '',
          x.s.status,
          (x.s.subtotalPaise / 100).toFixed(2),
          (x.s.netPaidPaise / 100).toFixed(2),
          (x.s.outstandingPaise / 100).toFixed(2),
        ]),
        chart: list.slice(0, 10).map((x) => ({ name: x.inv.invoiceNumber.slice(-4), value: Math.round(x.s.outstandingPaise / 100) })),
        chartLabel: 'Balance Due (₹)',
      };
    }

    if (reportType === 'refunds') {
      return {
        headers: ['Voucher #', 'Date', 'Original Ref', 'Reason', 'Refund (INR)'],
        rows: state.refunds.map((r) => [r.voucherNumber, r.date, r.originalPaymentRef, r.reason, (r.amountPaise / 100).toFixed(2)]),
        chart: state.refunds.map((r) => ({ name: r.voucherNumber.slice(-4), value: Math.round(r.amountPaise / 100) })),
        chartLabel: 'Refund (₹)',
      };
    }

    if (reportType === 'credits') {
      return {
        headers: ['Credit Note #', 'Date', 'Invoice', 'Reason', 'Credit (INR)'],
        rows: state.creditNotes.map((c) => [c.creditNoteNumber, c.date, c.invoiceId, c.reason, (c.amountPaise / 100).toFixed(2)]),
        chart: state.creditNotes.map((c) => ({ name: c.creditNoteNumber.slice(-4), value: Math.round(c.amountPaise / 100) })),
        chartLabel: 'Credit (₹)',
      };
    }

    // payment-modes
    const modes = ['UPI', 'Cash', 'Debit Card', 'Credit Card', 'Bank Transfer'] as const;
    const rows = modes.map((mode) => {
      const subset = state.payments.filter((p) => p.mode === mode);
      const sum = subset.reduce((s, p) => s + p.amountPaise, 0);
      return [mode, subset.length, (sum / 100).toFixed(2)];
    });
    return {
      headers: ['Payment Mode', 'Transactions', 'Total Collected (INR)'],
      rows,
      chart: rows.map((r) => ({ name: String(r[0]), value: Number(r[2]) })),
      chartLabel: 'Collected (₹)',
    };
  }, [reportType, daysRange, state]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return reportData.rows;
    return reportData.rows.filter((r) => r.some((cell) => String(cell).toLowerCase().includes(q)));
  }, [reportData.rows, search]);

  const handleExportCsv = () => {
    const csv = buildCsvContent(reportData.headers, filteredRows);
    triggerFileDownload(csv, `deepoffduty-${reportType}.csv`, 'text/csv;charset=utf-8;');
    pushToast('CSV exported', `${filteredRows.length} row(s) downloaded.`, 'success');
  };

  const handleExportExcel = () => {
    try {
      const ws = XLSX.utils.aoa_to_sheet([reportData.headers, ...filteredRows]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Report');
      XLSX.writeFile(wb, `deepoffduty-${reportType}.xlsx`);
      pushToast('Excel exported', `deepoffduty-${reportType}.xlsx downloaded.`, 'success');
    } catch {
      pushToast('Excel export failed', 'Use CSV export as a fallback.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select report type"
            value={reportType}
            onChange={(e) => setReportType(e.target.value as typeof REPORT_TYPES[number]['id'])}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-semibold"
          >
            {REPORT_TYPES.map((rt) => (
              <option key={rt.id} value={rt.id}>{rt.label}</option>
            ))}
          </select>
          <select
            aria-label="Filter date range"
            value={daysRange}
            onChange={(e) => setDaysRange(Number(e.target.value))}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          >
            <option value={7}>Last 7 Days</option>
            <option value={14}>Last 14 Days</option>
            <option value={30}>Last 30 Days</option>
          </select>
          <input
            type="text"
            aria-label="Filter report rows"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter rows…"
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800">
            <Printer className="h-3.5 w-3.5" /> Print
          </button>
          <button type="button" onClick={handleExportCsv} className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800">
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
          <button type="button" onClick={handleExportExcel} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700">
            <FileSpreadsheet className="h-3.5 w-3.5" /> Excel (.xlsx)
          </button>
        </div>
      </div>

      {/* Interactive Chart */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white mb-4">
          {REPORT_TYPES.find((r) => r.id === reportType)?.label} — {reportData.chartLabel}
        </h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={reportData.chart}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#fff',
                }}
              />
              <Bar dataKey="value" fill="#0f766e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Report Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-left text-slate-600 dark:text-slate-400">
            <tr>
              {reportData.headers.map((h) => (
                <th key={h} className="py-3 px-4 font-semibold whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
            {filteredRows.map((row, idx) => (
              <tr key={idx} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                {row.map((cell, ci) => (
                  <td key={ci} className="py-2.5 px-4 whitespace-nowrap">{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
};
