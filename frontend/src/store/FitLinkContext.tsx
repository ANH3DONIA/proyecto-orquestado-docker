import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  INITIAL_CLASSES,
  INITIAL_GYM_CONFIG,
  INITIAL_MEMBERS,
  INITIAL_PAYMENTS,
  INITIAL_PLANS,
  INITIAL_TRAINERS,
  relativeDateEsMx,
} from '../data/seedData';
import type {
  AdminUser,
  GymClass,
  GymConfig,
  Member,
  MembershipPlan,
  PaymentRecord,
  ReservationStatus,
  ToastItem,
  Trainer,
} from '../types/fitlink';

const STORAGE_KEY = 'fitlink_admin_state_v4';
const MAX_VISIBLE_TOASTS = 3;

interface PersistedState {
  admin: AdminUser | null;
  classes: GymClass[];
  plans: MembershipPlan[];
  members: Member[];
  trainers: Trainer[];
  payments: PaymentRecord[];
  gymConfig: GymConfig;
}

interface FitLinkContextValue extends PersistedState {
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  login: (email: string) => void;
  logout: () => void;
  resetDemoData: () => void;

  addClass: (cls: Omit<GymClass, 'id' | 'attendees' | 'cancelledCount'>) => void;
  updateClass: (id: string, cls: Partial<GymClass>) => void;
  deleteClass: (id: string) => void;
  updateAttendance: (
    classId: string,
    attendeeUpdates: Record<string, ReservationStatus>,
    options?: { silent?: boolean }
  ) => void;

  addPlan: (plan: Omit<MembershipPlan, 'id' | 'activeSubscribers'>) => void;
  updatePlan: (id: string, plan: Partial<MembershipPlan>) => void;
  togglePlanActive: (id: string) => void;

  addMember: (member: Omit<Member, 'id' | 'attendanceHistory' | 'joinedAt'>) => void;
  updateMember: (id: string, member: Partial<Member>) => void;
  deleteMember: (id: string) => void;
  cancelMemberSubscription: (id: string) => void;

  inviteTrainer: (data: { name: string; email: string; specialty: string; rateMxn: number }) => void;
  updateTrainer: (id: string, data: Partial<Trainer>) => void;
  deactivateTrainer: (id: string) => void;
  reactivateTrainer: (id: string) => void;

  validateCashVoucher: (folio: string) => { ok: boolean; message: string };
  updateCommissionPercent: (percent: number) => void;

  updateGymConfig: (config: GymConfig) => void;
}

const FitLinkContext = createContext<FitLinkContextValue | null>(null);

function loadInitialState(): PersistedState {
  const fallback: PersistedState = {
    admin: null,
    classes: INITIAL_CLASSES,
    plans: INITIAL_PLANS,
    members: INITIAL_MEMBERS,
    trainers: INITIAL_TRAINERS,
    payments: INITIAL_PAYMENTS,
    gymConfig: INITIAL_GYM_CONFIG,
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      admin: parsed.admin === undefined ? null : parsed.admin,
      classes: parsed.classes ?? fallback.classes,
      plans: parsed.plans ?? fallback.plans,
      members: parsed.members ?? fallback.members,
      trainers: parsed.trainers ?? fallback.trainers,
      payments: parsed.payments ?? fallback.payments,
      gymConfig: parsed.gymConfig ?? fallback.gymConfig,
    };
  } catch {
    return fallback;
  }
}

function nowFormatted(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `Hoy · ${hh}:${mm}`;
}

export function FitLinkProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastTimersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
    }
  }, [state]);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const clearToastTimer = (id: string) => {
    const timerId = toastTimersRef.current.get(id);
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
      toastTimersRef.current.delete(id);
    }
  };

  const dismissToast = (id: string) => {
    clearToastTimer(id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const pushToast = (toast: Omit<ToastItem, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => {
      let filtered = prev;
      if (toast.dedupeKey) {
        filtered = prev.filter((t) => {
          if (t.dedupeKey === toast.dedupeKey) {
            clearToastTimer(t.id);
            return false;
          }
          return true;
        });
      }
      const next = [...filtered, { ...toast, id }];
      if (next.length > MAX_VISIBLE_TOASTS) {
        const overflow = next.slice(0, next.length - MAX_VISIBLE_TOASTS);
        overflow.forEach((item) => clearToastTimer(item.id));
        return next.slice(-MAX_VISIBLE_TOASTS);
      }
      return next;
    });

    const timerId = window.setTimeout(() => {
      toastTimersRef.current.delete(id);
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
    toastTimersRef.current.set(id, timerId);
  };

  const login = (email: string) => {
    const adminName = email.toLowerCase().includes('angel') ? 'Ángel Arellano' : 'Luis López';
    setState((prev) => ({
      ...prev,
      admin: { name: adminName, email, role: 'Administrador' },
    }));
    pushToast({
      type: 'success',
      title: 'Sesión iniciada',
      description: `Bienvenido al panel de FitLink, ${adminName}.`,
    });
  };

  const logout = () => {
    setState((prev) => ({ ...prev, admin: null }));
    pushToast({
      type: 'info',
      title: 'Sesión cerrada',
      description: 'Tu sesión de administrador se cerró correctamente.',
    });
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState((prev) => ({
      admin: prev.admin,
      classes: INITIAL_CLASSES,
      plans: INITIAL_PLANS,
      members: INITIAL_MEMBERS,
      trainers: INITIAL_TRAINERS,
      payments: INITIAL_PAYMENTS,
      gymConfig: INITIAL_GYM_CONFIG,
    }));
    pushToast({
      type: 'info',
      title: 'Datos restaurados',
      description: 'Se restablecieron los datos de ejemplo del gimnasio.',
      dedupeKey: 'reset-demo',
    });
  };

  const addClass: FitLinkContextValue['addClass'] = (cls) => {
    const newClass: GymClass = {
      ...cls,
      id: `cls-${Date.now()}`,
      attendees: [],
      cancelledCount: 0,
    };
    setState((prev) => ({ ...prev, classes: [newClass, ...prev.classes] }));
    pushToast({
      type: 'success',
      title: 'Clase programada',
      description: `${cls.name} (${cls.day} ${cls.startTime}) quedó registrada en el calendario.`,
    });
  };

  const updateClass: FitLinkContextValue['updateClass'] = (id, patch) => {
    setState((prev) => ({
      ...prev,
      classes: prev.classes.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
    pushToast({
      type: 'success',
      title: 'Clase actualizada',
      description: 'Los cambios de horario, entrenador y cupo fueron guardados.',
    });
  };

  const deleteClass: FitLinkContextValue['deleteClass'] = (id) => {
    const target = state.classes.find((c) => c.id === id);
    setState((prev) => ({
      ...prev,
      classes: prev.classes.filter((c) => c.id !== id),
    }));
    pushToast({
      type: 'warning',
      title: 'Clase eliminada',
      description: target ? `Se eliminó "${target.name}" del calendario.` : undefined,
    });
  };

  const updateAttendance: FitLinkContextValue['updateAttendance'] = (
    classId,
    attendeeUpdates,
    options
  ) => {
    setState((prev) => ({
      ...prev,
      classes: prev.classes.map((c) => {
        if (c.id !== classId) return c;
        return {
          ...c,
          attendees: c.attendees.map((a) =>
            attendeeUpdates[a.id] ? { ...a, status: attendeeUpdates[a.id] } : a
          ),
        };
      }),
    }));
    if (!options?.silent) {
      pushToast({
        type: 'success',
        title: 'Asistencia guardada',
        description: 'Se actualizó el registro de asistencia de la clase.',
        dedupeKey: 'attendance',
      });
    }
  };

  const addPlan: FitLinkContextValue['addPlan'] = (plan) => {
    const created: MembershipPlan = {
      ...plan,
      id: `plan-${Date.now()}`,
      activeSubscribers: 0,
    };
    setState((prev) => ({ ...prev, plans: [...prev.plans, created] }));
    pushToast({
      type: 'success',
      title: 'Plan creado',
      description: `${plan.name} ($${plan.priceMxn.toLocaleString('es-MX')} MXN) ya está disponible.`,
    });
  };

  const updatePlan: FitLinkContextValue['updatePlan'] = (id, patch) => {
    setState((prev) => ({
      ...prev,
      plans: prev.plans.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      members: prev.members.map((m) =>
        m.planId === id
          ? {
              ...m,
              planName: patch.name !== undefined ? patch.name : m.planName,
              planPriceMxn: patch.priceMxn !== undefined ? patch.priceMxn : m.planPriceMxn,
            }
          : m
      ),
    }));
    pushToast({
      type: 'success',
      title: 'Plan actualizado',
      description: 'El precio y vigencia del plan fueron actualizados.',
    });
  };

  const togglePlanActive: FitLinkContextValue['togglePlanActive'] = (id) => {
    const target = state.plans.find((p) => p.id === id);
    setState((prev) => ({
      ...prev,
      plans: prev.plans.map((p) => (p.id === id ? { ...p, active: !p.active } : p)),
    }));
    if (target) {
      pushToast({
        type: 'info',
        title: target.active ? 'Plan desactivado' : 'Plan activado',
        description: `"${target.name}" ahora está ${target.active ? 'inactivo para nuevas compras' : 'disponible para contratación'}.`,
      });
    }
  };

  const addMember: FitLinkContextValue['addMember'] = (member) => {
    const created: Member = {
      ...member,
      id: `mem-${Date.now()}`,
      joinedAt: 'Hoy',
      attendanceHistory: [],
    };
    setState((prev) => ({
      ...prev,
      members: [created, ...prev.members],
      plans:
        member.status === 'Activa'
          ? prev.plans.map((p) =>
              p.id === member.planId ? { ...p, activeSubscribers: p.activeSubscribers + 1 } : p
            )
          : prev.plans,
    }));
    pushToast({
      type: 'success',
      title: 'Miembro dado de alta',
      description: `${member.name} fue agregado al padrón con ${member.planName}.`,
    });
  };

  const updateMember: FitLinkContextValue['updateMember'] = (id, patch) => {
    setState((prev) => {
      const existing = prev.members.find((m) => m.id === id);
      if (!existing) return prev;

      const wasActive = existing.status === 'Activa';
      const nextStatus = patch.status ?? existing.status;
      const isActive = nextStatus === 'Activa';
      const oldPlanId = existing.planId;
      const nextPlanId = patch.planId ?? existing.planId;

      const plans = prev.plans.map((p) => {
        let delta = 0;
        if (wasActive && p.id === oldPlanId && (!isActive || nextPlanId !== oldPlanId)) {
          delta -= 1;
        }
        if (isActive && p.id === nextPlanId && (!wasActive || nextPlanId !== oldPlanId)) {
          delta += 1;
        }
        return delta === 0
          ? p
          : { ...p, activeSubscribers: Math.max(0, p.activeSubscribers + delta) };
      });

      return {
        ...prev,
        plans,
        members: prev.members.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      };
    });
    pushToast({
      type: 'success',
      title: 'Datos de miembro actualizados',
      description: 'La información del socio se guardó correctamente.',
    });
  };

  const deleteMember: FitLinkContextValue['deleteMember'] = (id) => {
    const target = state.members.find((m) => m.id === id);
    setState((prev) => {
      const existing = prev.members.find((m) => m.id === id);
      return {
        ...prev,
        members: prev.members.filter((m) => m.id !== id),
        plans:
          existing && existing.status === 'Activa'
            ? prev.plans.map((p) =>
                p.id === existing.planId
                  ? { ...p, activeSubscribers: Math.max(0, p.activeSubscribers - 1) }
                  : p
              )
            : prev.plans,
      };
    });
    pushToast({
      type: 'warning',
      title: 'Miembro dado de baja',
      description: target ? `${target.name} fue retirado del padrón activo.` : undefined,
    });
  };

  const cancelMemberSubscription: FitLinkContextValue['cancelMemberSubscription'] = (id) => {
    const target = state.members.find((m) => m.id === id);
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === id
          ? {
              ...m,
              autoRenew: false,
            }
          : m
      ),
    }));
    pushToast({
      type: 'info',
      title: 'Renovación automática cancelada',
      description: target
        ? `${target.name} conserva su acceso hasta concluir el periodo pagado.`
        : undefined,
    });
  };

  const inviteTrainer: FitLinkContextValue['inviteTrainer'] = ({
    name,
    email,
    specialty,
    rateMxn,
  }) => {
    const invited: Trainer = {
      id: `tr-${Date.now()}`,
      name,
      email,
      phone: 'Pendiente de registro',
      specialty,
      bio: 'Invitación enviada por correo. El entrenador activará su cuenta y definirá su contraseña en las próximas 48 horas.',
      services: ['Sesión personalizada 1-a-1'],
      rateMxn,
      accountStatus: 'Invitación pendiente (48 h)',
      payoutConnected: false,
      invitedAt: nowFormatted(),
      availability: [],
      sessions: [],
      transfers: [],
    };
    setState((prev) => ({ ...prev, trainers: [invited, ...prev.trainers] }));
    pushToast({
      type: 'success',
      title: 'Invitación enviada',
      description: `Se envió el enlace de activación (vigente 48 h) a ${email}.`,
    });
  };

  const updateTrainer: FitLinkContextValue['updateTrainer'] = (id, data) => {
    setState((prev) => ({
      ...prev,
      trainers: prev.trainers.map((t) => (t.id === id ? { ...t, ...data } : t)),
      classes:
        data.name !== undefined
          ? prev.classes.map((c) => (c.trainerId === id ? { ...c, trainerName: data.name! } : c))
          : prev.classes,
    }));
    pushToast({
      type: 'success',
      title: 'Entrenador actualizado',
      description: 'Los datos y tarifa del entrenador fueron actualizados.',
    });
  };

  const deactivateTrainer: FitLinkContextValue['deactivateTrainer'] = (id) => {
    const target = state.trainers.find((t) => t.id === id);
    setState((prev) => ({
      ...prev,
      trainers: prev.trainers.map((t) =>
        t.id === id ? { ...t, accountStatus: 'Inactivo' } : t
      ),
    }));
    pushToast({
      type: 'warning',
      title: 'Entrenador dado de baja',
      description: target ? `${target.name} quedó en estado inactivo.` : undefined,
    });
  };

  const reactivateTrainer: FitLinkContextValue['reactivateTrainer'] = (id) => {
    const target = state.trainers.find((t) => t.id === id);
    setState((prev) => ({
      ...prev,
      trainers: prev.trainers.map((t) =>
        t.id === id ? { ...t, accountStatus: 'Activo' } : t
      ),
    }));
    pushToast({
      type: 'success',
      title: 'Entrenador reactivado',
      description: target ? `${target.name} volvió al estado activo.` : undefined,
    });
  };

  const validateCashVoucher: FitLinkContextValue['validateCashVoucher'] = (rawFolio) => {
    const code = rawFolio.trim().toUpperCase();
    if (!code) {
      return { ok: false, message: 'Ingresa un código de ficha para validar.' };
    }
    const payment = state.payments.find((p) => p.folio.toUpperCase() === code);
    if (!payment) {
      pushToast({
        type: 'error',
        title: 'Ficha no encontrada',
        description: `No existe ninguna ficha registrada con el código ${code}.`,
      });
      return { ok: false, message: `No se encontró la ficha ${code}.` };
    }
    if (payment.method !== 'Efectivo (Caja)') {
      pushToast({
        type: 'error',
        title: 'Pago con tarjeta no validable en caja',
        description: `El folio ${code} corresponde a ${payment.method} y no se confirma en caja.`,
      });
      return {
        ok: false,
        message: `El folio ${code} es un pago con tarjeta (${payment.method}) y no puede validarse en caja.`,
      };
    }
    if (payment.status === 'Pagado') {
      pushToast({
        type: 'info',
        title: 'Ficha ya validada',
        description: `El código ${code} ya fue confirmado anteriormente.`,
      });
      return { ok: false, message: `La ficha ${code} ya fue pagada.` };
    }
    if (payment.status === 'Vencido') {
      pushToast({
        type: 'error',
        title: 'Ficha vencida',
        description: `La ficha ${code} superó el límite de 48 horas y no puede validarse.`,
      });
      return { ok: false, message: `La ficha ${code} venció después de 48 horas.` };
    }
    if (payment.status !== 'Pendiente') {
      pushToast({
        type: 'error',
        title: 'Ficha no elegible',
        description: `La ficha ${code} tiene estado "${payment.status}" y no puede confirmarse.`,
      });
      return {
        ok: false,
        message: `La ficha ${code} tiene estado "${payment.status}" y no puede validarse.`,
      };
    }

    const validator = state.admin?.name ?? 'Administrador';
    const timestamp = nowFormatted();

    setState((prev) => {
      const conceptLower = payment.concept.toLowerCase();
      const matchedPlan = prev.plans.find((pl) => conceptLower.includes(pl.name.toLowerCase()));
      const targetMember = payment.memberId
        ? prev.members.find((m) => m.id === payment.memberId)
        : undefined;
      const effectivePlan =
        matchedPlan ??
        (targetMember ? prev.plans.find((pl) => pl.id === targetMember.planId) : undefined);
      const durationDays = effectivePlan?.durationDays ?? (conceptLower.includes('día') ? 1 : 30);
      const computedExpiresAt =
        durationDays <= 1 ? 'Hoy · 22:00 h' : relativeDateEsMx(durationDays);

      const shouldIncrementSubscriber =
        targetMember !== undefined && targetMember.status !== 'Activa' && effectivePlan !== undefined;

      return {
        ...prev,
        payments: prev.payments.map((p) =>
          p.id === payment.id
            ? {
                ...p,
                status: 'Pagado',
                validatedBy: validator,
                validatedAt: timestamp,
              }
            : p
        ),
        plans: shouldIncrementSubscriber
          ? prev.plans.map((pl) =>
              pl.id === effectivePlan.id
                ? { ...pl, activeSubscribers: pl.activeSubscribers + 1 }
                : pl
            )
          : prev.plans,
        members: payment.memberId
          ? prev.members.map((m) =>
              m.id === payment.memberId
                ? {
                    ...m,
                    status: 'Activa',
                    expiresAt: computedExpiresAt,
                  }
                : m
            )
          : prev.members,
      };
    });

    pushToast({
      type: 'success',
      title: `Pago ${code} confirmado en caja`,
      description: `${payment.memberName} · $${payment.amountMxn.toLocaleString('es-MX')} MXN activado y registrado en bitácora por ${validator}.`,
    });
    return { ok: true, message: `Ficha ${code} validada con éxito.` };
  };

  const updateCommissionPercent: FitLinkContextValue['updateCommissionPercent'] = (percent) => {
    setState((prev) => ({
      ...prev,
      gymConfig: { ...prev.gymConfig, commissionPercent: percent },
    }));
    pushToast({
      type: 'success',
      title: 'Comisión actualizada',
      description: `La retención automática del gimnasio en sesiones 1-a-1 ahora es de ${percent} %.`,
    });
  };

  const updateGymConfig: FitLinkContextValue['updateGymConfig'] = (config) => {
    setState((prev) => ({ ...prev, gymConfig: config }));
    pushToast({
      type: 'success',
      title: 'Configuración guardada',
      description: 'Los datos y horarios de atención de FitLink Gym se actualizaron.',
    });
  };

  const value = useMemo<FitLinkContextValue>(
    () => ({
      ...state,
      toasts,
      pushToast,
      dismissToast,
      login,
      logout,
      resetDemoData,
      addClass,
      updateClass,
      deleteClass,
      updateAttendance,
      addPlan,
      updatePlan,
      togglePlanActive,
      addMember,
      updateMember,
      deleteMember,
      cancelMemberSubscription,
      inviteTrainer,
      updateTrainer,
      deactivateTrainer,
      reactivateTrainer,
      validateCashVoucher,
      updateCommissionPercent,
      updateGymConfig,
    }),
    [state, toasts]
  );

  return <FitLinkContext.Provider value={value}>{children}</FitLinkContext.Provider>;
}

export function useFitLink() {
  const ctx = useContext(FitLinkContext);
  if (!ctx) throw new Error('useFitLink must be used within FitLinkProvider');
  return ctx;
}
