import React, { useState } from 'react';
import { Globe, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { useClinic } from '../../store/ClinicContext';
import { formatINR, rupeesToPaise } from '../../utils/clinicLogic';
import type { RateCardItem } from '../../types';

export const EditorDashboard: React.FC = () => {
  const {
    state,
    updateSiteContent,
    publishSiteContent,
    saveRateCardItem,
    deleteRateCardItem,
    navigateTo,
    pushToast,
  } = useClinic();

  const [tab, setTab] = useState<'content' | 'rate-card'>('content');
  const [newItem, setNewItem] = useState({
    category: 'Consultation' as RateCardItem['category'],
    nameEn: '',
    nameHi: '',
    nameMr: '',
    descEn: '',
    descHi: '',
    descMr: '',
    feeRupees: '800',
    durationLabel: '15 min',
  });

  const handleAddRate = (e: React.FormEvent) => {
    e.preventDefault();
    const paise = rupeesToPaise(newItem.feeRupees);
    if (!newItem.nameEn.trim() || !Number.isFinite(paise) || paise <= 0) {
      pushToast('Complete English service name and fee', undefined, 'error');
      return;
    }
    saveRateCardItem({
      category: newItem.category,
      name: {
        en: newItem.nameEn.trim(),
        hi: newItem.nameHi.trim() || newItem.nameEn.trim(),
        mr: newItem.nameMr.trim() || newItem.nameEn.trim(),
      },
      description: {
        en: newItem.descEn.trim() || 'Outpatient service',
        hi: newItem.descHi.trim() || newItem.descEn.trim() || 'ओपीडी सेवा',
        mr: newItem.descMr.trim() || newItem.descEn.trim() || 'ओपीडी सेवा',
      },
      feePaise: paise,
      durationLabel: newItem.durationLabel,
      status: 'Draft',
    });
    setNewItem({ category: 'Consultation', nameEn: '', nameHi: '', nameMr: '', descEn: '', descHi: '', descMr: '', feeRupees: '800', durationLabel: '15 min' });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-5 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <p className="text-xs font-mono text-teal-700 dark:text-teal-400">
              Content Editor Demo · Status: {state.siteContent.draftStatus}
            </p>
            <h1 className="text-2xl font-display font-bold text-slate-900 dark:text-white mt-0.5">
              Website & Multilingual Rate Card Studio
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigateTo('public', tab === 'rate-card' ? 'rate-card' : 'home')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Globe className="h-3.5 w-3.5" /> Preview Website
            </button>
            <button
              type="button"
              onClick={publishSiteContent}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Publish Drafts
            </button>
          </div>
        </header>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setTab('content')}
            className={`px-4 py-2 rounded-md text-xs font-semibold ${
              tab === 'content' ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Website Copy Drafts
          </button>
          <button
            type="button"
            onClick={() => setTab('rate-card')}
            className={`px-4 py-2 rounded-md text-xs font-semibold ${
              tab === 'rate-card' ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-400 shadow-xs' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Rate Card (EN / HI / MR)
          </button>
        </div>

        {tab === 'content' && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div>
              <label htmlFor="ed-hero" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Homepage Headline
              </label>
              <input
                id="ed-hero"
                type="text"
                value={state.siteContent.heroTitle}
                onChange={(e) => updateSiteContent({ heroTitle: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ed-sub" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Homepage Supporting Summary
              </label>
              <textarea
                id="ed-sub"
                rows={3}
                value={state.siteContent.heroSubtitle}
                onChange={(e) => updateSiteContent({ heroSubtitle: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ed-about-h" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                About Section Heading
              </label>
              <input
                id="ed-about-h"
                type="text"
                value={state.siteContent.aboutHeading}
                onChange={(e) => updateSiteContent({ aboutHeading: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ed-about-b" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                About Section Description
              </label>
              <textarea
                id="ed-about-b"
                rows={4}
                value={state.siteContent.aboutBody}
                onChange={(e) => updateSiteContent({ aboutBody: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        )}

        {tab === 'rate-card' && (
          <div className="space-y-6">
            <form onSubmit={handleAddRate} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <h2 className="text-sm font-display font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Plus className="h-4 w-4 text-teal-700" /> Add Rate Card Entry (Multilingual)
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input placeholder="English Service Name" value={newItem.nameEn} onChange={(e) => setNewItem((s) => ({ ...s, nameEn: e.target.value }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs" />
                <input placeholder="हिन्दी नाम" value={newItem.nameHi} onChange={(e) => setNewItem((s) => ({ ...s, nameHi: e.target.value }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs" />
                <input placeholder="मराठी नाव" value={newItem.nameMr} onChange={(e) => setNewItem((s) => ({ ...s, nameMr: e.target.value }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs" />
                <select value={newItem.category} onChange={(e) => setNewItem((s) => ({ ...s, category: e.target.value as RateCardItem['category'] }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs">
                  <option value="Consultation">Consultation</option>
                  <option value="Diagnostics">Diagnostics</option>
                  <option value="Procedures">Procedures</option>
                  <option value="Packages">Packages</option>
                </select>
                <input type="number" min="1" placeholder="Fee (₹)" value={newItem.feeRupees} onChange={(e) => setNewItem((s) => ({ ...s, feeRupees: e.target.value }))} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono" />
                <button type="submit" className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800">
                  Save as Draft
                </button>
              </div>
            </form>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-left text-slate-600 dark:text-slate-400">
                  <tr>
                    <th className="py-3 px-4 font-semibold">English</th>
                    <th className="py-3 px-4 font-semibold">हिन्दी</th>
                    <th className="py-3 px-4 font-semibold">मराठी</th>
                    <th className="py-3 px-4 font-semibold text-right">Fee</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 text-right">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.rateCard.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 px-4 font-semibold">{r.name.en}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{r.name.hi}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{r.name.mr}</td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">{formatINR(r.feePaise)}</td>
                      <td className="py-3 px-4">{r.status}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => deleteRateCardItem(r.id)}
                          aria-label={`Delete ${r.name.en}`}
                          className="text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
