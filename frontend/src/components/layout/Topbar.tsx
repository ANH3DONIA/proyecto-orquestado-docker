import React, { useEffect, useRef, useState } from 'react';
import { LogOut, Menu, RotateCcw } from 'lucide-react';
import { useFitLink } from '../../store/FitLinkContext';
import type { NavSection } from '../../types/fitlink';
import { AlertBanner } from '../ui/AlertBanner';
import { InitialsAvatar } from '../ui/InitialsAvatar';
import { Modal } from '../ui/Modal';

interface TopbarProps {
  active: NavSection;
  onSelect: (section: NavSection) => void;
}

const DESK_NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'resumen', label: 'Resumen' },
  { id: 'clases', label: 'Clases' },
  { id: 'pagos', label: 'Caja y pagos' },
];

const ADMIN_NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'miembros', label: 'Miembros' },
  { id: 'entrenadores', label: 'Entrenadores' },
  { id: 'ingresos', label: 'Ingresos' },
  { id: 'gimnasio', label: 'Gimnasio' },
];

export function Topbar({ active, onSelect }: TopbarProps) {
  const { admin, logout, payments, gymConfig, resetDemoData } = useFitLink();
  const pendingCashCount = payments.filter(
    (p) => p.method === 'Efectivo (Caja)' && p.status === 'Pendiente'
  ).length;
  const adminName = admin?.name ?? 'Luis López';

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const menuListRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const header = headerRef.current;
    const inner = innerRef.current;
    const list = menuListRef.current;
    if (!header || !inner || !list) return;

    let lastHeaderWidth = header.clientWidth;

    const syncLayout = (forceMeasure = false) => {
      const currentWidth = header.clientWidth;
      const wasWide = header.classList.contains('is-wide');

      if (!forceMeasure && !wasWide && currentWidth <= lastHeaderWidth) {
        lastHeaderWidth = currentWidth;
        return;
      }
      lastHeaderWidth = currentWidth;

      const wasOpen = !wasWide && list.matches(':popover-open');

      header.classList.add('is-measuring');
      header.classList.add('is-wide');
      list.removeAttribute('popover');

      const fitsInline = inner.scrollWidth <= inner.clientWidth + 1;

      if (fitsInline) {
        header.classList.add('is-wide');
        list.removeAttribute('popover');
      } else {
        header.classList.remove('is-wide');
        list.setAttribute('popover', 'auto');
        if (wasOpen) {
          try {
            list.showPopover();
          } catch {
          }
        }
      }

      requestAnimationFrame(() => {
        header.classList.remove('is-measuring');
      });
    };

    syncLayout(true);

    const observer = new ResizeObserver(() => {
      syncLayout(false);
    });
    observer.observe(header);
    observer.observe(list);

    return () => {
      observer.disconnect();
    };
  }, [pendingCashCount, gymConfig.name, adminName]);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, id: NavSection) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onSelect(id);
    const list = menuListRef.current;
    if (list && list.hasAttribute('popover')) {
      try {
        if (list.matches(':popover-open')) {
          list.hidePopover();
        }
      } catch {
      }
    }
  };

  const renderNavLink = (item: { id: NavSection; label: string }) => {
    const isActive = active === item.id;
    const showBadge = item.id === 'pagos' && pendingCashCount > 0;

    return (
      <li key={item.id} className="flex items-stretch">
        <a
          href={`#${item.id}`}
          onClick={(e) => handleLinkClick(e, item.id)}
          aria-current={isActive ? 'page' : undefined}
          className="fit-nav-item"
        >
          <span>{item.label}</span>
          {showBadge && (
            <span
              aria-label={`${pendingCashCount} pendientes`}
              className="rounded border border-[#F0239A]/75 bg-[#0B1026] px-1.5 py-0.5 text-[11px] leading-none font-bold text-[#F0239A] tabular-nums"
            >
              {pendingCashCount}
            </span>
          )}
        </a>
      </li>
    );
  };

  return (
    <>
      <header ref={headerRef} className="fit-navbar">
        <div ref={innerRef} className="fit-navbar-inner">
          <div className="flex items-center gap-3">
            <a
              href="#resumen"
              onClick={(e) => handleLinkClick(e, 'resumen')}
              aria-label="Ir al resumen operativo"
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-left"
            >
              <img
                src="/assets/logo/fitlink-logo-amarillo.png"
                alt="FitLink"
                width={116}
                height={24}
                className="h-6 w-auto object-contain select-none"
              />
            </a>
            <span aria-hidden="true" className="hidden h-4 w-px bg-white/20 xl:inline-block" />
            <span translate="no" className="hidden text-xs font-medium text-white/75 xl:inline">
              {gymConfig.name}
            </span>
          </div>

          <nav aria-label="Navegación principal" className="flex items-center">
            <button
              type="button"
              className="fit-menu-button inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md border border-white/20 bg-white/8 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15"
              {...({
                popovertarget: 'fitlink-nav-menu',
                popovertargetaction: 'toggle',
              } as Record<string, string>)}
              aria-controls="fitlink-nav-menu"
            >
              <Menu className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Menú</span>
            </button>

            <ul
              ref={menuListRef}
              id="fitlink-nav-menu"
              className="fit-nav-list"
              {...({ popover: 'auto' } as Record<string, string>)}
            >
              {DESK_NAV_ITEMS.map(renderNavLink)}
              <li role="presentation" aria-hidden="true" className="fit-nav-divider" />
              {ADMIN_NAV_ITEMS.map(renderNavLink)}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              aria-label="Restaurar datos de demostración"
              title="Restaurar datos de demostración"
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-md border border-white/16 bg-white/6 px-2.5 py-2 text-xs font-medium text-white/85 hover:border-white/30 hover:bg-white/12 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span className="hidden xl:inline">Restaurar</span>
            </button>

            <span aria-hidden="true" className="hidden h-5 w-px bg-white/15 sm:inline-block" />

            <div className="hidden items-center gap-2 sm:flex">
              <InitialsAvatar name={adminName} size="sm" className="ring-white/20" />
              <span className="hidden text-xs font-medium text-white/90 lg:inline">
                {adminName}
              </span>
            </div>

            <button
              type="button"
              onClick={logout}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md text-white/78 hover:bg-[#D63B3B] hover:text-white"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <Modal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="¿Restaurar datos de demostración?"
        subtitle="Se restablecerán las clases, asistencias, socios, entrenadores y fichas de caja al estado inicial."
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="min-h-[44px] cursor-pointer rounded-md border border-[#2447FF] bg-white px-4 py-2 text-sm font-semibold text-[#2447FF] hover:bg-[#EEF2FF]"
            >
              Conservar cambios
            </button>
            <button
              type="button"
              onClick={() => {
                resetDemoData();
                setConfirmResetOpen(false);
              }}
              className="min-h-[44px] cursor-pointer rounded-md bg-[#D63B3B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#D63B3B]/90"
            >
              Sí, restaurar datos
            </button>
          </>
        }
      >
        <AlertBanner
          tone="warning"
          title="Acción irreversible en esta sesión"
          description="Cualquier alta, cobro en caja o cambio de configuración guardado en el navegador volverá a los valores semilla de FitLink Gym."
        />
      </Modal>
    </>
  );
}
