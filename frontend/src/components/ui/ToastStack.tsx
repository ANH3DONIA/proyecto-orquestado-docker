import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useFitLink } from '../../store/FitLinkContext';
import type { ToastItem } from '../../types/fitlink';

const MAX_VISIBLE_TOASTS = 3;

export function ToastStack() {
  const { toasts, dismissToast } = useFitLink();
  const popoverRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [displayedToasts, setDisplayedToasts] = useState<ToastItem[]>([]);
  const lastTopIdRef = useRef<string | null>(null);

  useEffect(() => {
    setDisplayedToasts((prev) => {
      if (isPaused) {
        const merged = [...prev];
        for (const t of toasts) {
          const idx = merged.findIndex((item) => item.id === t.id);
          if (idx === -1) {
            merged.push(t);
          } else {
            merged[idx] = t;
          }
        }
        return merged.slice(-MAX_VISIBLE_TOASTS);
      }
      return toasts.slice(-MAX_VISIBLE_TOASTS);
    });
  }, [toasts, isPaused]);

  useEffect(() => {
    if (isPaused) return;
    const contextIds = new Set(toasts.map((t) => t.id));
    const hasExpiredHeld = displayedToasts.some((t) => !contextIds.has(t.id));
    if (!hasExpiredHeld) return;

    const timer = window.setTimeout(() => {
      setDisplayedToasts((prev) => prev.filter((t) => contextIds.has(t.id)));
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [isPaused, toasts, displayedToasts]);

  useEffect(() => {
    const el = popoverRef.current;
    if (!el) return;

    const supportsPopover =
      typeof el.showPopover === 'function' && typeof el.hidePopover === 'function';
    if (!supportsPopover) return;

    const hasToasts = displayedToasts.length > 0;
    const newestId = hasToasts ? displayedToasts[displayedToasts.length - 1].id : null;

    try {
      const isOpen = el.matches(':popover-open');
      if (hasToasts) {
        if (isOpen && newestId && newestId !== lastTopIdRef.current) {
          el.hidePopover();
          el.showPopover();
        } else if (!isOpen) {
          el.showPopover();
        }
      } else if (isOpen) {
        el.hidePopover();
      }
    } catch {
    }

    lastTopIdRef.current = newestId;
  }, [displayedToasts]);

  const handleDismiss = (id: string) => {
    setDisplayedToasts((prev) => prev.filter((t) => t.id !== id));
    dismissToast(id);
  };

  return (
    <div
      ref={popoverRef}
      popover="manual"
      aria-live="polite"
      aria-atomic="false"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsPaused(false);
        }
      }}
      className="pointer-events-none fixed inset-x-4 top-auto bottom-4 z-[100] m-0 flex max-w-none flex-col gap-2 overflow-visible border-0 bg-transparent p-0 sm:inset-x-auto sm:right-6 sm:bottom-5 sm:w-full sm:max-w-[360px]"
    >
      {displayedToasts.map((t) => {
        const config = {
          success: {
            badge: 'bg-[#E6F6EC] text-[#1B7F45]',
            Icon: CheckCircle2,
          },
          warning: {
            badge: 'bg-[#FFF3E0] text-[#9A5500]',
            Icon: AlertTriangle,
          },
          error: {
            badge: 'bg-[#FDECEC] text-[#A62424]',
            Icon: XCircle,
          },
          info: {
            badge: 'bg-[#E6F5FA] text-[#075E7B]',
            Icon: Info,
          },
        }[t.type];

        const Icon = config.Icon;

        return (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-2.5 rounded-md border border-white/14 bg-[#0B1026] px-3.5 py-2.5 text-white shadow-[0_10px_28px_rgba(11,16,38,0.28)]"
          >
            <span
              className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded ${config.badge}`}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-[13px] leading-snug font-semibold text-white">
                {t.title}
              </p>
              {t.description && (
                <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-white/75">
                  {t.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => handleDismiss(t.id)}
              aria-label="Cerrar aviso"
              className="-my-2 -mr-2 inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-white/65 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
