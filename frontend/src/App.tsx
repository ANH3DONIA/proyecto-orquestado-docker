import { useCallback, useEffect, useState } from 'react';
import { LoginView } from './components/auth/LoginView';
import { Topbar } from './components/layout/Topbar';
import { AlertBanner } from './components/ui/AlertBanner';
import { Modal } from './components/ui/Modal';
import { ToastStack } from './components/ui/ToastStack';
import { FitLinkProvider, useFitLink } from './store/FitLinkContext';
import type { DayOfWeek, NavSection } from './types/fitlink';
import { ClassesView } from './views/ClassesView';
import { DashboardView } from './views/DashboardView';
import { GymConfigView } from './views/GymConfigView';
import { MembersView } from './views/MembersView';
import { PaymentsView } from './views/PaymentsView';
import { RevenueView } from './views/RevenueView';
import { TrainersView } from './views/TrainersView';

const VALID_SECTIONS: readonly NavSection[] = [
  'resumen',
  'clases',
  'miembros',
  'entrenadores',
  'pagos',
  'ingresos',
  'gimnasio',
];

function getSectionFromHash(): NavSection {
  if (typeof window === 'undefined') return 'resumen';
  const raw = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  return VALID_SECTIONS.includes(raw as NavSection) ? (raw as NavSection) : 'resumen';
}

function AdminShell() {
  const { admin } = useFitLink();
  const [activeSection, setActiveSection] = useState<NavSection>(getSectionFromHash);
  const [pendingAttendanceClassId, setPendingAttendanceClassId] = useState<string | null>(null);
  const [pendingClassesDay, setPendingClassesDay] = useState<DayOfWeek | null>(null);
  const [pendingCajaRequest, setPendingCajaRequest] = useState<{
    folio?: string;
    focusInput: boolean;
  } | null>(null);
  const [gymConfigDirty, setGymConfigDirty] = useState(false);
  const [blockedNavTarget, setBlockedNavTarget] = useState<NavSection | null>(null);

  const commitSection = useCallback((nextSection: NavSection) => {
    setActiveSection(nextSection);
    if (typeof window !== 'undefined') {
      const targetHash = `#${nextSection}`;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    }
  }, []);

  const handleSelectSection = useCallback(
    (nextSection: NavSection) => {
      if (nextSection === activeSection) return;
      if (activeSection === 'gimnasio' && gymConfigDirty) {
        setBlockedNavTarget(nextSection);
        return;
      }
      commitSection(nextSection);
    },
    [activeSection, gymConfigDirty, commitSection]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleHashChange = () => {
      const next = getSectionFromHash();
      if (activeSection === 'gimnasio' && gymConfigDirty && next !== 'gimnasio') {
        window.location.hash = '#gimnasio';
        setBlockedNavTarget(next);
        return;
      }
      setActiveSection(next);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [activeSection, gymConfigDirty]);

  const handleOpenAttendance = useCallback(
    (classId: string) => {
      setPendingAttendanceClassId(classId);
      handleSelectSection('clases');
    },
    [handleSelectSection]
  );

  const handleOpenClassesByDay = useCallback(
    (day: DayOfWeek) => {
      setPendingClassesDay(day);
      handleSelectSection('clases');
    },
    [handleSelectSection]
  );

  const handleOpenCaja = useCallback(
    (folio?: string) => {
      setPendingCajaRequest({ folio, focusInput: true });
      handleSelectSection('pagos');
    },
    [handleSelectSection]
  );

  const handleClearInitialAttendanceClass = useCallback(() => {
    setPendingAttendanceClassId(null);
  }, []);

  const handleClearInitialClassesDay = useCallback(() => {
    setPendingClassesDay(null);
  }, []);

  const handleClearCajaRequest = useCallback(() => {
    setPendingCajaRequest(null);
  }, []);

  if (!admin) {
    return (
      <>
        <LoginView />
        <ToastStack />
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F3F5FF]">
      <a
        href="#main-content"
        className="visually-hidden fixed top-2 left-4 z-50 rounded-md bg-[#2447FF] px-4 py-2.5 text-xs font-semibold text-white shadow-md"
      >
        Saltar al contenido principal
      </a>

      <Topbar active={activeSection} onSelect={handleSelectSection} />

      <main id="main-content" tabIndex={-1} className="flex-1 px-5 py-6 outline-none lg:px-8 lg:py-7">
        <div className="mx-auto max-w-[1360px]">
          {activeSection === 'resumen' && (
            <DashboardView
              onNavigate={handleSelectSection}
              onOpenAttendance={handleOpenAttendance}
              onOpenClassesByDay={handleOpenClassesByDay}
              onOpenCaja={() => handleOpenCaja()}
            />
          )}
          {activeSection === 'clases' && (
            <ClassesView
              initialAttendanceClassId={pendingAttendanceClassId}
              onClearInitialAttendanceClass={handleClearInitialAttendanceClass}
              initialDay={pendingClassesDay}
              onClearInitialDay={handleClearInitialClassesDay}
            />
          )}
          {activeSection === 'miembros' && (
            <MembersView onValidateFolioInCaja={(folio) => handleOpenCaja(folio)} />
          )}
          {activeSection === 'entrenadores' && <TrainersView />}
          {activeSection === 'pagos' && (
            <PaymentsView
              initialRequest={pendingCajaRequest}
              onClearInitialRequest={handleClearCajaRequest}
            />
          )}
          {activeSection === 'ingresos' && <RevenueView />}
          {activeSection === 'gimnasio' && (
            <GymConfigView onDirtyChange={setGymConfigDirty} />
          )}
        </div>
      </main>

      <Modal
        open={Boolean(blockedNavTarget)}
        onClose={() => setBlockedNavTarget(null)}
        title="Tienes cambios sin guardar"
        subtitle="Si sales de Gimnasio ahora, perderás las modificaciones hechas a los datos u horarios."
        footer={
          <>
            <button
              type="button"
              onClick={() => setBlockedNavTarget(null)}
              className="min-h-[44px] cursor-pointer rounded-md border border-[#2447FF] bg-white px-4 py-2 text-sm font-semibold text-[#2447FF] hover:bg-[#EEF2FF]"
            >
              Seguir editando
            </button>
            <button
              type="button"
              onClick={() => {
                const next = blockedNavTarget;
                setGymConfigDirty(false);
                setBlockedNavTarget(null);
                if (next) commitSection(next);
              }}
              className="min-h-[44px] cursor-pointer rounded-md bg-[#D63B3B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#D63B3B]/90"
            >
              Descartar cambios
            </button>
          </>
        }
      >
        <AlertBanner
          tone="warning"
          title="Configuración pendiente de guardar"
          description="Haz clic en «Guardar cambios» en la esquina superior derecha si deseas conservar tus ajustes antes de cambiar de sección."
        />
      </Modal>

      <ToastStack />
    </div>
  );
}

export default function App() {
  return (
    <FitLinkProvider>
      <AdminShell />
    </FitLinkProvider>
  );
}
