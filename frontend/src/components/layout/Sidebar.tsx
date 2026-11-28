import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Award,
  Building2,
  CalendarCheck,
  CreditCard,
  LayoutGrid,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  X,
} from 'lucide-react';
import { useFitLink } from '../../store/FitLinkContext';
import type { NavSection } from '../../types/fitlink';
import { InitialsAvatar } from '../ui/InitialsAvatar';

interface SidebarProps {
  active: NavSection;
  onSelect: (section: NavSection) => void;
  mobileOpen: boolean;
  onToggleMobile: () => void;
}

const COLLAPSE_STORAGE_KEY = 'fitlink_sidebar_collapsed_v1';

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'resumen', label: 'Resumen', icon: LayoutGrid },
  { id: 'clases', label: 'Clases y asistencia', icon: CalendarCheck },
  { id: 'miembros', label: 'Miembros y planes', icon: Users },
  { id: 'entrenadores', label: 'Entrenadores', icon: Award },
  { id: 'pagos', label: 'Pagos y caja', icon: CreditCard },
  { id: 'gimnasio', label: 'Gimnasio', icon: Building2 },
];

export function Sidebar({ active, onSelect, mobileOpen, onToggleMobile }: SidebarProps) {
  const { admin, logout, payments } = useFitLink();
  const pendingCashCount = payments.filter((p) => p.status === 'Pendiente').length;
  const adminName = admin?.name ?? 'Luis López';

  const mobileDialogRef = useRef<HTMLDialogElement>(null);
  const mobileOpenRef = useRef(mobileOpen);

  useLayoutEffect(() => {
    mobileOpenRef.current = mobileOpen;
  }, [mobileOpen]);

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COLLAPSE_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_STORAGE_KEY, String(collapsed));
    } catch {
    }
  }, [collapsed]);

  useEffect(() => {
    const dialog = mobileDialogRef.current;
    if (!dialog) return;

    if (mobileOpen && !dialog.open) {
      dialog.showModal();
    } else if (!mobileOpen && dialog.open) {
      dialog.close();
    }
  }, [mobileOpen]);

  useEffect(() => {
    const dialog = mobileDialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      if (mobileOpenRef.current) {
        onToggleMobile();
      }
    };

    dialog.addEventListener('close', handleClose);

    let cleanupFallback: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupFallback?.();
    };
  }, [onToggleMobile]);

  const renderContent = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col border-r border-white/10 bg-[#0B1026] text-white">
      <div
        className={`flex items-center border-b border-white/8 ${
          isCollapsed ? 'flex-col justify-center gap-2 px-2 py-3' : 'h-16 justify-between px-5'
        }`}
      >
        {isCollapsed ? (
          <img
            src="/assets/logo/fitlink-simbolo-blanco.png"
            alt="FitLink"
            className="h-7 w-7 object-contain select-none"
          />
        ) : (
          <img
            src="/assets/logo/fitlink-logo-amarillo.png"
            alt="FitLink"
            className="h-7 w-auto object-contain select-none"
          />
        )}

        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-expanded={!isCollapsed}
          aria-label={isCollapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
          title={isCollapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
          className="hidden h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-white/75 transition duration-200 ease-out hover:bg-white/10 hover:text-white lg:inline-flex"
        >
          {isCollapsed ? (
            <PanelLeftOpen className="h-5 w-5" strokeWidth={1.85} aria-hidden="true" />
          ) : (
            <PanelLeftClose className="h-5 w-5" strokeWidth={1.85} aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={() => mobileDialogRef.current?.close()}
          aria-label="Cerrar menú"
          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl bg-white/8 text-white/80 hover:text-white lg:hidden"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <nav
        aria-label="Navegación principal"
        className={`flex-1 space-y-1.5 py-5 ${isCollapsed ? 'px-2.5' : 'px-3.5'}`}
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          const showBadge = item.id === 'pagos' && pendingCashCount > 0;

          return (
            <div key={item.id} className="group relative">
              <button
                type="button"
                onClick={() => {
                  onSelect(item.id);
                  if (mobileDialogRef.current?.open) {
                    mobileDialogRef.current.close();
                  }
                }}
                aria-current={isActive ? 'page' : undefined}
                aria-label={
                  isCollapsed
                    ? showBadge
                      ? `${item.label} (${pendingCashCount} pendientes)`
                      : item.label
                    : undefined
                }
                className={`peer relative flex min-h-[44px] w-full cursor-pointer items-center rounded-xl text-sm transition duration-200 ease-out ${
                  isCollapsed
                    ? 'justify-center px-0 py-2.5'
                    : 'justify-between px-3.5 py-2.5 text-left'
                } ${
                  isActive
                    ? 'bg-[#2447FF] font-semibold text-white shadow-[0_4px_14px_rgba(36,71,255,0.35)]'
                    : 'font-medium text-white/75 hover:bg-white/[0.07] hover:text-white'
                }`}
              >
                <span className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'}`}>
                  <Icon
                    className={`h-[19px] w-[19px] shrink-0 ${
                      isActive ? 'text-white' : 'text-white/70 group-hover:text-white'
                    }`}
                    strokeWidth={1.85}
                    aria-hidden="true"
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </span>

                {!isCollapsed && showBadge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                      isActive
                        ? 'border border-white/25 bg-[#0B1026] text-white'
                        : 'border border-[#F0239A]/60 bg-[#0B1026] text-[#F0239A]'
                    }`}
                  >
                    {pendingCashCount}
                  </span>
                )}

                {isCollapsed && showBadge && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-2 right-2 h-2 w-2 rounded-full ring-2 ring-[#0B1026] ${
                      isActive ? 'bg-white' : 'bg-[#F0239A]'
                    }`}
                  />
                )}
              </button>

              {isCollapsed && (
                <div
                  role="tooltip"
                  className="pointer-events-none invisible absolute top-1/2 left-full z-50 ml-3 flex -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-lg border border-white/15 bg-[#0B1026] px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition duration-150 ease-out peer-focus-visible:visible peer-focus-visible:opacity-100 group-hover:visible group-hover:opacity-100"
                >
                  <span>{item.label}</span>
                  {showBadge && (
                    <span className="rounded-full border border-[#F0239A]/60 bg-[#0B1026] px-1.5 py-0.5 text-xs font-bold text-[#F0239A] tabular-nums">
                      {pendingCashCount}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/8 p-3">
        {!isCollapsed ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#141C3B] p-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <InitialsAvatar name={adminName} size="sm" className="ring-white/20" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{adminName}</p>
                <p className="truncate text-xs text-white/75">Administrador</p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white/75 transition duration-150 ease-out hover:bg-[#D63B3B] hover:text-white"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div className="group relative">
              <InitialsAvatar name={adminName} size="sm" className="ring-white/20" />
              <div
                role="tooltip"
                className="pointer-events-none invisible absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg border border-white/15 bg-[#0B1026] px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition duration-150 ease-out group-hover:visible group-hover:opacity-100"
              >
                {adminName} · Administrador
              </div>
            </div>

            <div className="group relative">
              <button
                type="button"
                onClick={logout}
                aria-label="Cerrar sesión"
                className="peer inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-white/75 transition duration-150 ease-out hover:bg-[#D63B3B] hover:text-white"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
              <div
                role="tooltip"
                className="pointer-events-none invisible absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg border border-white/15 bg-[#0B1026] px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition duration-150 ease-out peer-focus-visible:visible peer-focus-visible:opacity-100 group-hover:visible group-hover:opacity-100"
              >
                Cerrar sesión
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`relative z-30 hidden shrink-0 transition-[width] duration-200 ease-out lg:block ${
          collapsed ? 'w-[72px]' : 'w-[260px]'
        }`}
      >
        <div className="sticky top-0 z-30 h-screen">{renderContent(collapsed)}</div>
      </aside>

      <dialog
        ref={mobileDialogRef}
        aria-label="Menú de navegación"
        {...({ closedby: 'any' } as Record<string, string>)}
        className="m-0 h-dvh max-h-dvh w-[260px] max-w-[85vw] border-0 bg-[#0B1026] p-0 text-white shadow-2xl backdrop:bg-[#0B1026]/55 backdrop:backdrop-blur-[2px] lg:hidden"
      >
        {renderContent(false)}
      </dialog>
    </>
  );
}
