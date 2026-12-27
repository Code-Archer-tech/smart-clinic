import React from 'react';
import { ClinicProvider, useClinic } from './store/ClinicContext';
import { DemoTopBar } from './components/shared/DemoTopBar';
import { ToastContainer } from './components/shared/ToastContainer';
import { GuidedTourOverlay } from './components/shared/GuidedTourOverlay';
import { PrintPreviewModal } from './components/shared/PrintPreviewModal';
import { WelcomeLanding } from './components/landing/WelcomeLanding';
import { PublicWebsite } from './components/public/PublicWebsite';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { ReceptionDashboard } from './components/reception/ReceptionDashboard';
import { DoctorDashboard } from './components/doctor/DoctorDashboard';
import { EditorDashboard } from './components/editor/EditorDashboard';
import { PatientPortal } from './components/patient/PatientPortal';
import { WaitingRoomDisplay } from './components/display/WaitingRoomDisplay';

const AppShell: React.FC = () => {
  const { view } = useClinic();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="no-print">
        <DemoTopBar />
        {view === 'landing' && <WelcomeLanding />}
        {view === 'public' && <PublicWebsite />}
        {view === 'admin' && <AdminDashboard />}
        {view === 'reception' && <ReceptionDashboard />}
        {view === 'doctor' && <DoctorDashboard />}
        {view === 'editor' && <EditorDashboard />}
        {view === 'patient' && <PatientPortal />}
        {view === 'display' && <WaitingRoomDisplay />}
      </div>

      <PrintPreviewModal />
      <GuidedTourOverlay />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <ClinicProvider>
      <AppShell />
    </ClinicProvider>
  );
}
