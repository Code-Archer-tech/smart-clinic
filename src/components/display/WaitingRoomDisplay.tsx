import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Megaphone,
} from 'lucide-react';
import { useClinic } from '../../store/ClinicContext';
import { formatISTClock, getDoctorQueueSnapshot, getTodayIST } from '../../utils/clinicLogic';
import type { LanguageCode } from '../../types';
import { BrandLogo } from '../shared/BrandLogo';

export const WaitingRoomDisplay: React.FC = () => {
  const {
    state,
    navigateTo,
    announcementEnabled,
    setAnnouncementEnabled,
    announcementLang,
    setAnnouncementLang,
    announceToken,
    lastAnnouncement,
  } = useClinic();

  const [clock, setClock] = useState(() => formatISTClock());
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setClock(formatISTClock()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const today = getTodayIST();
  const activeDoctors = state.doctors.filter((d) =>
    state.tokens.some((t) => t.doctorId === d.id && t.date === today)
  );
  const displayDoctors = activeDoctors.length > 0 ? activeDoctors : state.doctors.slice(0, 6);

  return (
    <div className="min-h-screen bg-[#071322] text-white flex flex-col justify-between">
      {/* Header */}
      <header className="border-b border-slate-800 px-6 lg:px-10 py-5 flex flex-wrap items-center justify-between gap-4 bg-[#0b192c]">
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => navigateTo('landing')}
            aria-label="Exit waiting room display"
            className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <BrandLogo variant="clinic" clinicName={state.settings.clinicName} size="lg" inverted />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <p className="font-mono text-sm lg:text-base text-emerald-300 tabular-nums mr-2">
            {clock}
          </p>

          <div className="flex items-center gap-1 bg-slate-900 border border-slate-700 rounded-lg p-1" role="tablist" aria-label="Voice announcement language">
            {([
              { id: 'en', label: 'EN' },
              { id: 'hi', label: 'हिन्दी' },
              { id: 'mr', label: 'मराठी' },
            ] as { id: LanguageCode; label: string }[]).map((l) => (
              <button
                key={l.id}
                type="button"
                role="tab"
                aria-selected={announcementLang === l.id}
                onClick={() => setAnnouncementLang(l.id)}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                  announcementLang === l.id
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAnnouncementEnabled(!announcementEnabled)}
            aria-label={announcementEnabled ? 'Mute voice announcements' : 'Enable voice announcements'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              announcementEnabled
                ? 'border-emerald-500/50 bg-emerald-950/60 text-emerald-300'
                : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
          >
            {announcementEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            {announcementEnabled ? 'Audio On' : 'Muted'}
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            Fullscreen
          </button>
        </div>
      </header>

      {/* Main Queue Board */}
      <main className="flex-1 p-6 lg:p-10">
        {lastAnnouncement && (
          <div className="mb-8 rounded-2xl border border-emerald-500/50 bg-emerald-950/50 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Megaphone className="h-7 w-7 text-emerald-400 shrink-0" />
              <p className="text-lg lg:text-2xl font-display font-semibold text-white">
                Token <span className="font-mono text-emerald-300">{lastAnnouncement.tokenLabel}</span> — Please proceed to{' '}
                <span className="text-emerald-300">{lastAnnouncement.room}</span> ({lastAnnouncement.doctorName})
              </p>
            </div>
            <button
              type="button"
              onClick={() => announceToken(lastAnnouncement.tokenLabel, lastAnnouncement.room, lastAnnouncement.doctorName, announcementLang)}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              Replay Announcement
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {displayDoctors.map((doc) => {
            const snap = getDoctorQueueSnapshot(state.tokens, doc.id, today, doc.avgConsultMinutes);
            const activeToken = snap.nowServing || snap.calledNext;
            return (
              <section
                key={doc.id}
                className="rounded-2xl border border-slate-700/80 bg-[#0d1f35] p-6 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-teal-400">{doc.department}</p>
                    <h2 className="text-xl font-display font-bold text-white truncate mt-0.5">
                      {doc.name}
                    </h2>
                  </div>
                  <span className="font-mono text-sm font-semibold text-slate-300 whitespace-nowrap shrink-0">
                    {doc.room}
                  </span>
                </div>

                <div className="my-6 text-center">
                  <p className="text-xs font-medium text-slate-400 uppercase tracking-widest">
                    Now Serving
                  </p>
                  <p className="mt-2 font-mono text-7xl font-bold text-emerald-400 tabular-nums leading-none">
                    {activeToken ? activeToken.tokenLabel : '—'}
                  </p>
                  <p className="mt-2 text-xs text-slate-400">
                    {snap.nowServing ? 'In Consultation' : snap.calledNext ? 'Called — Please Enter' : 'Standing By'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-800 text-center">
                  <div>
                    <p className="text-xs text-slate-400">Next Token</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-amber-300 tabular-nums">
                      {snap.nextWaiting && snap.nextWaiting.id !== activeToken?.id
                        ? snap.nextWaiting.tokenLabel
                        : snap.dayTokens.find((t) => t.status === 'Waiting')?.tokenLabel || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Waiting</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
                      {snap.waitingCount}
                    </p>
                  </div>
                </div>

                <div className="mt-4 h-9">
                  {activeToken ? (
                    <button
                      type="button"
                      onClick={() => announceToken(activeToken.tokenLabel, doc.room, doc.name, announcementLang)}
                      className="w-full h-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                      Announce Token {activeToken.tokenLabel} ({announcementLang.toUpperCase()})
                    </button>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center rounded-lg border border-slate-800/80 text-xs text-slate-500">
                      Waiting for next call
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </main>

      <footer className="border-t border-slate-800 bg-[#0b192c] px-6 lg:px-10 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>DEMO MODE — Waiting room display updates live across open tabs. No patient names are shown publicly.</span>
        <span>Powered by {state.settings.developedBy}</span>
      </footer>
    </div>
  );
};
