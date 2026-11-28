import React, { useId, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Eye,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { AlertBanner } from '../components/ui/AlertBanner';
import { InitialsAvatar } from '../components/ui/InitialsAvatar';
import { Modal } from '../components/ui/Modal';
import { SortableHeader, type SortDirection } from '../components/ui/SortableHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/TableSkeleton';
import { useFitLink } from '../store/FitLinkContext';
import type { Member, MembershipPlan, MembershipStatus } from '../types/fitlink';

interface MembersViewProps {
  onValidateFolioInCaja?: (folio: string) => void;
}

const STATUS_FILTERS: ('Todos' | MembershipStatus)[] = [
  'Todos',
  'Activa',
  'Pago pendiente',
  'Vencida',
];

const PAYMENT_METHOD_OPTIONS = [
  'Efectivo (Caja)',
  'Tarjeta de crédito / débito',
  'Transferencia SPEI',
];

type MemberSortField = 'name' | 'plan' | 'status';

const esCollator = new Intl.Collator('es-MX', { numeric: true, sensitivity: 'base' });

const ES_MONTHS_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

function computeExpiresAt(plan: MembershipPlan): string {
  if (plan.type === 'Pase de día') {
    return 'Hoy · 22:00 h';
  }
  const target = new Date(Date.now() + plan.durationDays * 24 * 60 * 60 * 1000);
  const day = target.getDate();
  const month = ES_MONTHS_SHORT[target.getMonth()] ?? 'ene';
  const year = target.getFullYear();
  return `${day} ${month} ${year}`;
}

function formatMembershipStatusLabel(status: MembershipStatus): string {
  return status === 'Pago pendiente' ? 'Pago pendiente' : status;
}

export function MembersView({ onValidateFolioInCaja }: MembersViewProps = {}) {
  const {
    plans,
    members,
    payments,
    addPlan,
    updatePlan,
    togglePlanActive,
    addMember,
    updateMember,
    deleteMember,
    cancelMemberSubscription,
  } = useFitLink();

  const [statusFilter, setStatusFilter] = useState<'Todos' | MembershipStatus>('Todos');
  const [query, setQuery] = useState('');
  const [sortField, setSortField] = useState<MemberSortField>('name');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [sortAnnouncement, setSortAnnouncement] = useState('');
  const tableCaptionId = useId();

  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<MembershipPlan | null>(null);
  const [deactivatingPlan, setDeactivatingPlan] = useState<MembershipPlan | null>(null);
  const [planForm, setPlanForm] = useState({
    name: '',
    type: 'Membresía' as 'Membresía' | 'Pase de día',
    priceMxn: 699,
    durationDays: 30,
    description: '',
  });
  const [planErrors, setPlanErrors] = useState<{
    name?: string;
    priceMxn?: string;
    durationDays?: string;
    description?: string;
  }>({});

  const planNameRef = useRef<HTMLInputElement>(null);
  const planPriceRef = useRef<HTMLInputElement>(null);
  const planDaysRef = useRef<HTMLInputElement>(null);
  const planDescRef = useRef<HTMLTextAreaElement>(null);

  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [memberForm, setMemberForm] = useState({
    name: '',
    email: '',
    phone: '',
    planId: plans[1]?.id ?? 'plan-mensual',
    paymentMethod: 'Efectivo (Caja)',
    autoRenew: false,
    status: 'Activa' as MembershipStatus,
  });
  const [memberErrors, setMemberErrors] = useState<{
    name?: string;
    email?: string;
    phone?: string;
  }>({});

  const memberNameRef = useRef<HTMLInputElement>(null);
  const memberEmailRef = useRef<HTMLInputElement>(null);
  const memberPhoneRef = useRef<HTMLInputElement>(null);

  const [detailMemberId, setDetailMemberId] = useState<string | null>(null);
  const [deletingMember, setDeletingMember] = useState<Member | null>(null);
  const [cancelingSubMember, setCancelingSubMember] = useState<Member | null>(null);

  const detailMember = members.find((m) => m.id === detailMemberId) ?? null;

  const paymentMethodChoices = useMemo(() => {
    if (
      editingMember &&
      memberForm.paymentMethod &&
      !PAYMENT_METHOD_OPTIONS.includes(memberForm.paymentMethod)
    ) {
      return [memberForm.paymentMethod, ...PAYMENT_METHOD_OPTIONS];
    }
    return PAYMENT_METHOD_OPTIONS;
  }, [editingMember, memberForm.paymentMethod]);

  const handleSort = (field: MemberSortField) => {
    const nextDir: SortDirection =
      sortField === field ? (sortDir === 'asc' ? 'desc' : 'asc') : 'asc';
    setSortField(field);
    setSortDir(nextDir);
    const labelMap: Record<MemberSortField, string> = {
      name: 'Miembro',
      plan: 'Plan',
      status: 'Estado',
    };
    setSortAnnouncement(
      `Tabla de miembros ordenada por ${labelMap[field]} en orden ${nextDir === 'asc' ? 'ascendente' : 'descendente'}.`
    );
  };

  const filteredMembers = useMemo(() => {
    const filtered = members.filter((m) => {
      const matchStatus = statusFilter === 'Todos' || m.status === statusFilter;
      const matchQuery =
        !query.trim() ||
        m.name.toLowerCase().includes(query.toLowerCase()) ||
        m.email.toLowerCase().includes(query.toLowerCase()) ||
        m.planName.toLowerCase().includes(query.toLowerCase());
      return matchStatus && matchQuery;
    });

    return filtered.sort((a, b) => {
      const mult = sortDir === 'asc' ? 1 : -1;
      if (sortField === 'name') return esCollator.compare(a.name, b.name) * mult;
      if (sortField === 'plan') return (a.planPriceMxn - b.planPriceMxn) * mult;
      return esCollator.compare(a.status, b.status) * mult;
    });
  }, [members, statusFilter, query, sortField, sortDir]);

  const openNewPlan = () => {
    setEditingPlan(null);
    setPlanErrors({});
    setPlanForm({
      name: '',
      type: 'Membresía',
      priceMxn: 499,
      durationDays: 30,
      description: 'Acceso completo a clases grupales durante el periodo.',
    });
    setPlanModalOpen(true);
  };

  const openEditPlan = (plan: MembershipPlan) => {
    setEditingPlan(plan);
    setPlanErrors({});
    setPlanForm({
      name: plan.name,
      type: plan.type,
      priceMxn: plan.priceMxn,
      durationDays: plan.durationDays,
      description: plan.description,
    });
    setPlanModalOpen(true);
  };

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: typeof planErrors = {};
    if (!planForm.name.trim()) {
      errors.name = 'Ingresa un nombre para el plan.';
    }
    if (!Number.isFinite(Number(planForm.priceMxn)) || Number(planForm.priceMxn) < 1) {
      errors.priceMxn = 'El precio debe ser mayor a $0 MXN.';
    }
    if (!Number.isFinite(Number(planForm.durationDays)) || Number(planForm.durationDays) < 1) {
      errors.durationDays = 'La vigencia debe ser de al menos 1 día.';
    }
    if (!planForm.description.trim()) {
      errors.description = 'Agrega una descripción breve del plan.';
    }

    if (Object.keys(errors).length > 0) {
      setPlanErrors(errors);
      if (errors.name) planNameRef.current?.focus();
      else if (errors.priceMxn) planPriceRef.current?.focus();
      else if (errors.durationDays) planDaysRef.current?.focus();
      else if (errors.description) planDescRef.current?.focus();
      return;
    }

    setPlanErrors({});
    const payload = {
      name: planForm.name.trim(),
      type: planForm.type,
      priceMxn: Number(planForm.priceMxn),
      durationDays: Number(planForm.durationDays),
      description: planForm.description.trim(),
      active: editingPlan ? editingPlan.active : true,
    };
    if (editingPlan) {
      updatePlan(editingPlan.id, payload);
    } else {
      addPlan(payload);
    }
    setPlanModalOpen(false);
  };

  const openNewMember = () => {
    setEditingMember(null);
    setMemberErrors({});
    setMemberForm({
      name: '',
      email: '',
      phone: '+52 653 ',
      planId: plans[1]?.id ?? plans[0]?.id ?? 'plan-mensual',
      paymentMethod: 'Efectivo (Caja)',
      autoRenew: false,
      status: 'Activa',
    });
    setMemberModalOpen(true);
  };

  const openEditMember = (member: Member) => {
    setEditingMember(member);
    setMemberErrors({});
    setMemberForm({
      name: member.name,
      email: member.email,
      phone: member.phone,
      planId: member.planId,
      paymentMethod: member.paymentMethod,
      autoRenew: member.autoRenew,
      status: member.status,
    });
    setMemberModalOpen(true);
  };

  const handleSaveMember = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: typeof memberErrors = {};
    if (!memberForm.name.trim()) {
      errors.name = 'Ingresa el nombre completo del miembro.';
    }
    const emailVal = memberForm.email.trim();
    if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      errors.email = 'Ingresa un correo electrónico válido.';
    }
    if (memberForm.phone.trim().length < 8) {
      errors.phone = 'Ingresa un teléfono de contacto válido.';
    }

    if (Object.keys(errors).length > 0) {
      setMemberErrors(errors);
      if (errors.name) memberNameRef.current?.focus();
      else if (errors.email) memberEmailRef.current?.focus();
      else if (errors.phone) memberPhoneRef.current?.focus();
      return;
    }

    setMemberErrors({});
    const chosenPlan = plans.find((p) => p.id === memberForm.planId) ?? plans[0];
    const nextExpiresAt =
      editingMember && editingMember.planId === chosenPlan.id
        ? editingMember.expiresAt
        : computeExpiresAt(chosenPlan);

    const payload = {
      name: memberForm.name.trim(),
      email: emailVal,
      phone: memberForm.phone.trim(),
      planId: chosenPlan.id,
      planName: chosenPlan.name,
      planPriceMxn: chosenPlan.priceMxn,
      expiresAt: nextExpiresAt,
      paymentMethod: memberForm.paymentMethod,
      autoRenew: memberForm.autoRenew,
      status: memberForm.status,
    };
    if (editingMember) {
      updateMember(editingMember.id, payload);
    } else {
      addMember(payload);
    }
    setMemberModalOpen(false);
  };

  const memberPayments = detailMember
    ? payments.filter((p) =>
        p.memberId
          ? p.memberId === detailMember.id
          : p.memberName.trim().toLowerCase() === detailMember.name.trim().toLowerCase()
      )
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#D5DCF0] pb-4 sm:flex-row sm:items-center">
        <h1 className="font-display text-[28px] leading-tight font-semibold tracking-tight text-[#0B1026]">
          Miembros y planes
        </h1>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openNewPlan}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border border-[#2447FF] bg-white px-4 py-2 font-display text-sm font-semibold text-[#2447FF] hover:bg-[#EEF2FF]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            Nuevo plan
          </button>
          <button
            type="button"
            onClick={openNewMember}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md bg-[#FFD60A] px-5 py-2 font-display text-sm font-bold text-[#0B1026] hover:bg-[#F2C900]"
          >
            <UserPlus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            Nuevo miembro
          </button>
        </div>
      </div>

      <section aria-label="Planes de membresía" className="fit-kpi-strip">
        <div className="grid grid-cols-1 divide-y divide-[#D5DCF0] md:grid-cols-3 md:divide-x md:divide-y-0">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`flex flex-col justify-between p-5 ${!plan.active ? 'opacity-65' : ''}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-semibold text-[#0B1026]">
                    {plan.name}
                  </h2>
                  <StatusBadge tone={plan.active ? 'success' : 'neutral'}>
                    {plan.active ? `${plan.activeSubscribers} activos` : 'Inactivo'}
                  </StatusBadge>
                </div>

                <p className="mt-2.5 font-display text-[36px] leading-none font-bold text-[#2447FF] tabular-nums">
                  ${plan.priceMxn.toLocaleString('es-MX')}{' '}
                  <span className="text-sm font-semibold text-[#4E597B]">MXN</span>
                </p>

                <p className="mt-2 text-xs text-[#4E597B]">
                  {plan.durationDays} {plan.durationDays === 1 ? 'día' : 'días'} ·{' '}
                  {plan.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#E8EDF8] pt-3">
                <button
                  type="button"
                  onClick={() => openEditPlan(plan)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border border-[#D5DCF0] bg-white px-3.5 text-xs font-semibold text-[#0B1026] hover:border-[#2447FF] hover:text-[#2447FF]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (plan.active) {
                      setDeactivatingPlan(plan);
                    } else {
                      togglePlanActive(plan.id);
                    }
                  }}
                  title={plan.active ? 'Desactivar plan' : 'Activar plan'}
                  aria-label={plan.active ? `Desactivar ${plan.name}` : `Activar ${plan.name}`}
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md border border-[#D5DCF0] bg-white text-[#4E597B] hover:border-[#2447FF] hover:text-[#2447FF]"
                >
                  <Power className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="fit-sheet">
        <div role="status" aria-live="polite" className="sr-only">
          {sortAnnouncement}
        </div>

        <div className="flex flex-col justify-between gap-3 border-b border-[#D5DCF0] px-5 py-3.5 lg:flex-row lg:items-center">
          <h2 id={tableCaptionId} className="font-display text-base font-semibold text-[#0B1026]">
            Miembros ({filteredMembers.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex flex-wrap items-center gap-1">
              {STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  type="button"
                  aria-pressed={statusFilter === st}
                  onClick={() => setStatusFilter(st)}
                  className={`min-h-[44px] cursor-pointer rounded-md px-3 text-xs font-semibold ${
                    statusFilter === st
                      ? 'bg-[#2447FF] text-white'
                      : 'text-[#4E597B] hover:bg-[#F3F5FF] hover:text-[#0B1026]'
                  }`}
                >
                  {st === 'Todos' ? 'Todos' : formatMembershipStatusLabel(st)}
                </button>
              ))}
            </div>

            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4E597B]"
                aria-hidden="true"
              />
              <input
                name="memberSearch"
                type="search"
                autoComplete="off"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar miembro…"
                aria-label="Buscar miembro"
                className="min-h-[44px] w-full rounded-md border border-[#C6D0EB] bg-white py-2 pr-3 pl-9 text-sm text-[#0B1026] placeholder:text-[#4E597B] outline-none focus:border-[#2447FF]"
              />
            </div>
          </div>
        </div>

        {filteredMembers.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No encontramos miembros con este criterio"
              description="Ajusta el estado de membresía o limpia el término de búsqueda."
              onReset={() => {
                setStatusFilter('Todos');
                setQuery('');
              }}
            />
          </div>
        ) : (
          <div
            role="region"
            aria-labelledby={tableCaptionId}
            className="table-wrapper rounded-none border-0"
          >
            <table className="fit-table">
              <caption className="sr-only">
                Lista de miembros registrados, plan contratado, vencimiento y estado de membresía
              </caption>
              <thead>
                <tr className="text-left">
                  <SortableHeader
                    label="Miembro"
                    field="name"
                    activeField={sortField}
                    direction={sortDir}
                    onSort={handleSort}
                    className="pr-4"
                  />
                  <SortableHeader
                    label="Plan"
                    field="plan"
                    activeField={sortField}
                    direction={sortDir}
                    onSort={handleSort}
                    className="px-4"
                  />
                  <th scope="col" className="px-4">
                    Vencimiento
                  </th>
                  <th scope="col" className="px-4">
                    Método
                  </th>
                  <SortableHeader
                    label="Estado"
                    field="status"
                    activeField={sortField}
                    direction={sortDir}
                    onSort={handleSort}
                    className="px-4"
                  />
                  <th scope="col" className="pl-4 text-right">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredMembers.map((m) => (
                  <tr key={m.id}>
                    <th scope="row" className="pr-4 text-left font-normal">
                      <div className="flex items-center gap-2.5">
                        <InitialsAvatar name={m.name} size="sm" />
                        <div>
                          <span className="font-medium text-[#0B1026]">{m.name}</span>
                          <span className="block text-xs text-[#4E597B]">{m.email}</span>
                        </div>
                      </div>
                    </th>
                    <td className="px-4 whitespace-nowrap">
                      <span className="font-medium text-[#0B1026]">{m.planName}</span>{' '}
                      <span className="text-xs text-[#4E597B] tabular-nums">
                        · ${m.planPriceMxn.toLocaleString('es-MX')}
                      </span>
                    </td>
                    <td className="px-4 whitespace-nowrap text-[#4E597B]">{m.expiresAt}</td>
                    <td className="px-4 whitespace-nowrap text-[#4E597B]">{m.paymentMethod}</td>
                    <td className="px-4">
                      {m.status === 'Activa' ? (
                        <StatusBadge tone="success">Activa</StatusBadge>
                      ) : m.status === 'Pago pendiente' ? (
                        <StatusBadge tone="warning">Pago pendiente</StatusBadge>
                      ) : (
                        <StatusBadge tone="danger">Vencida</StatusBadge>
                      )}
                    </td>
                    <td className="pl-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailMemberId(m.id)}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border border-[#2447FF]/30 bg-[#EEF2FF] px-3 py-1.5 text-xs font-semibold text-[#2447FF] hover:bg-[#2447FF] hover:text-white"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Detalle
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditMember(m)}
                          aria-label={`Editar ${m.name}`}
                          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md border border-[#D5DCF0] bg-white text-[#4E597B] hover:border-[#2447FF] hover:text-[#2447FF]"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingMember(m)}
                          aria-label={`Dar de baja a ${m.name}`}
                          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md border border-[#D63B3B]/30 bg-[#FDECEC] text-[#A62424] hover:bg-[#D63B3B] hover:text-white"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={planModalOpen}
        onClose={() => setPlanModalOpen(false)}
        title={editingPlan ? `Editar ${editingPlan.name}` : 'Nuevo plan'}
      >
        <form onSubmit={handleSavePlan} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="plan-name" className="block text-xs font-semibold text-[#0B1026]">
                Nombre del plan
              </label>
              <input
                ref={planNameRef}
                id="plan-name"
                name="planName"
                type="text"
                required
                autoComplete="off"
                aria-invalid={Boolean(planErrors.name)}
                aria-describedby={planErrors.name ? 'plan-name-error' : undefined}
                value={planForm.name}
                onChange={(e) => {
                  setPlanForm({ ...planForm, name: e.target.value });
                  if (planErrors.name) setPlanErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="Ej. Plan Trimestral…"
                className="fit-field mt-1.5"
              />
              {planErrors.name && (
                <p id="plan-name-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                  {planErrors.name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="plan-type" className="block text-xs font-semibold text-[#0B1026]">
                Tipo
              </label>
              <select
                id="plan-type"
                name="planType"
                value={planForm.type}
                onChange={(e) =>
                  setPlanForm({
                    ...planForm,
                    type: e.target.value as 'Membresía' | 'Pase de día',
                    durationDays: e.target.value === 'Pase de día' ? 1 : planForm.durationDays,
                  })
                }
                className="fit-field mt-1.5"
              >
                <option value="Membresía">Membresía</option>
                <option value="Pase de día">Pase de día</option>
              </select>
            </div>

            <div>
              <label htmlFor="plan-price" className="block text-xs font-semibold text-[#0B1026]">
                Precio (MXN)
              </label>
              <input
                ref={planPriceRef}
                id="plan-price"
                name="priceMxn"
                type="number"
                min={1}
                required
                autoComplete="off"
                aria-invalid={Boolean(planErrors.priceMxn)}
                aria-describedby={planErrors.priceMxn ? 'plan-price-error' : undefined}
                value={planForm.priceMxn}
                onChange={(e) => {
                  setPlanForm({ ...planForm, priceMxn: Number(e.target.value) });
                  if (planErrors.priceMxn)
                    setPlanErrors((prev) => ({ ...prev, priceMxn: undefined }));
                }}
                className="fit-field mt-1.5 tabular-nums"
              />
              {planErrors.priceMxn && (
                <p id="plan-price-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                  {planErrors.priceMxn}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="plan-days" className="block text-xs font-semibold text-[#0B1026]">
                Vigencia (días)
              </label>
              <input
                ref={planDaysRef}
                id="plan-days"
                name="durationDays"
                type="number"
                min={1}
                required
                autoComplete="off"
                aria-invalid={Boolean(planErrors.durationDays)}
                aria-describedby={planErrors.durationDays ? 'plan-days-error' : undefined}
                value={planForm.durationDays}
                onChange={(e) => {
                  setPlanForm({ ...planForm, durationDays: Number(e.target.value) });
                  if (planErrors.durationDays)
                    setPlanErrors((prev) => ({ ...prev, durationDays: undefined }));
                }}
                className="fit-field mt-1.5 tabular-nums"
              />
              {planErrors.durationDays && (
                <p id="plan-days-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                  {planErrors.durationDays}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="plan-desc" className="block text-xs font-semibold text-[#0B1026]">
                Descripción
              </label>
              <textarea
                ref={planDescRef}
                id="plan-desc"
                name="description"
                rows={2}
                required
                autoComplete="off"
                aria-invalid={Boolean(planErrors.description)}
                aria-describedby={planErrors.description ? 'plan-desc-error' : undefined}
                value={planForm.description}
                onChange={(e) => {
                  setPlanForm({ ...planForm, description: e.target.value });
                  if (planErrors.description)
                    setPlanErrors((prev) => ({ ...prev, description: undefined }));
                }}
                className="fit-field mt-1.5 py-2.5"
              />
              {planErrors.description && (
                <p id="plan-desc-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                  {planErrors.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3">
            <button
              type="button"
              onClick={() => setPlanModalOpen(false)}
              className="min-h-[44px] cursor-pointer rounded-md border border-[#2447FF] bg-white px-4 py-2 text-sm font-semibold text-[#2447FF] hover:bg-[#EEF2FF]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-[#FFD60A] px-5 py-2 font-display text-sm font-bold text-[#0B1026] hover:bg-[#F2C900]"
            >
              {editingPlan ? 'Guardar plan' : 'Crear plan'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deactivatingPlan)}
        onClose={() => setDeactivatingPlan(null)}
        title="¿Desactivar este plan?"
        subtitle="Dejará de estar disponible para nuevas altas, sin afectar a los socios actuales."
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeactivatingPlan(null)}
              className="min-h-[44px] cursor-pointer rounded-md border border-[#2447FF] bg-white px-4 py-2 text-sm font-semibold text-[#2447FF] hover:bg-[#EEF2FF]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                if (deactivatingPlan) togglePlanActive(deactivatingPlan.id);
                setDeactivatingPlan(null);
              }}
              className="min-h-[44px] cursor-pointer rounded-md bg-[#D63B3B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#D63B3B]/90"
            >
              Desactivar plan
            </button>
          </>
        }
      >
        {deactivatingPlan && (
          <AlertBanner
            tone="warning"
            title={deactivatingPlan.name}
            description={`Tiene ${deactivatingPlan.activeSubscribers} socios activos ($${deactivatingPlan.priceMxn.toLocaleString('es-MX')} MXN). Podrás reactivarlo en cualquier momento.`}
          />
        )}
      </Modal>

      <Modal
        open={memberModalOpen}
        onClose={() => setMemberModalOpen(false)}
        title={editingMember ? 'Editar miembro' : 'Nuevo miembro'}
      >
        <form onSubmit={handleSaveMember} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="mem-name" className="block text-xs font-semibold text-[#0B1026]">
                Nombre completo
              </label>
              <input
                ref={memberNameRef}
                id="mem-name"
                name="memberName"
                type="text"
                required
                autoComplete="off"
                aria-invalid={Boolean(memberErrors.name)}
                aria-describedby={memberErrors.name ? 'mem-name-error' : undefined}
                value={memberForm.name}
                onChange={(e) => {
                  setMemberForm({ ...memberForm, name: e.target.value });
                  if (memberErrors.name) setMemberErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="Ej. María Elena Ramos…"
                className="fit-field mt-1.5"
              />
              {memberErrors.name && (
                <p id="mem-name-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                  {memberErrors.name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="mem-email" className="block text-xs font-semibold text-[#0B1026]">
                Correo electrónico
              </label>
              <input
                ref={memberEmailRef}
                id="mem-email"
                name="memberEmail"
                type="email"
                required
                autoComplete="off"
                spellCheck={false}
                aria-invalid={Boolean(memberErrors.email)}
                aria-describedby={memberErrors.email ? 'mem-email-error' : undefined}
                value={memberForm.email}
                onChange={(e) => {
                  setMemberForm({ ...memberForm, email: e.target.value });
                  if (memberErrors.email)
                    setMemberErrors((prev) => ({ ...prev, email: undefined }));
                }}
                placeholder="socio@correo.com…"
                className="fit-field mt-1.5"
              />
              {memberErrors.email && (
                <p id="mem-email-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                  {memberErrors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="mem-phone" className="block text-xs font-semibold text-[#0B1026]">
                Teléfono
              </label>
              <input
                ref={memberPhoneRef}
                id="mem-phone"
                name="memberPhone"
                type="tel"
                required
                autoComplete="off"
                aria-invalid={Boolean(memberErrors.phone)}
                aria-describedby={memberErrors.phone ? 'mem-phone-error' : undefined}
                value={memberForm.phone}
                onChange={(e) => {
                  setMemberForm({ ...memberForm, phone: e.target.value });
                  if (memberErrors.phone)
                    setMemberErrors((prev) => ({ ...prev, phone: undefined }));
                }}
                placeholder="+52 653 123 4567…"
                className="fit-field mt-1.5"
              />
              {memberErrors.phone && (
                <p id="mem-phone-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                  {memberErrors.phone}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="mem-plan" className="block text-xs font-semibold text-[#0B1026]">
                Plan
              </label>
              <select
                id="mem-plan"
                name="planId"
                value={memberForm.planId}
                onChange={(e) => setMemberForm({ ...memberForm, planId: e.target.value })}
                className="fit-field mt-1.5"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (${p.priceMxn} MXN)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="mem-status" className="block text-xs font-semibold text-[#0B1026]">
                Estado
              </label>
              <select
                id="mem-status"
                name="status"
                value={memberForm.status}
                onChange={(e) =>
                  setMemberForm({ ...memberForm, status: e.target.value as MembershipStatus })
                }
                className="fit-field mt-1.5"
              >
                <option value="Activa">Activa</option>
                <option value="Pago pendiente">Pago pendiente</option>
                <option value="Vencida">Vencida</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="mem-payment-method"
                className="block text-xs font-semibold text-[#0B1026]"
              >
                Método de pago
              </label>
              <select
                id="mem-payment-method"
                name="paymentMethod"
                value={memberForm.paymentMethod}
                onChange={(e) =>
                  setMemberForm({ ...memberForm, paymentMethod: e.target.value })
                }
                className="fit-field mt-1.5"
              >
                {paymentMethodChoices.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <label
                htmlFor="mem-auto-renew"
                className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 rounded-md border border-[#C6D0EB] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B1026]"
              >
                <span>Renovación automática</span>
                <input
                  id="mem-auto-renew"
                  name="autoRenew"
                  type="checkbox"
                  checked={memberForm.autoRenew}
                  onChange={(e) =>
                    setMemberForm({ ...memberForm, autoRenew: e.target.checked })
                  }
                  className="h-5 w-5 cursor-pointer accent-[#2447FF]"
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3">
            <button
              type="button"
              onClick={() => setMemberModalOpen(false)}
              className="min-h-[44px] cursor-pointer rounded-md border border-[#2447FF] bg-white px-4 py-2 text-sm font-semibold text-[#2447FF] hover:bg-[#EEF2FF]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-[#FFD60A] px-5 py-2 font-display text-sm font-bold text-[#0B1026] hover:bg-[#F2C900]"
            >
              {editingMember ? 'Guardar cambios' : 'Registrar socio'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detailMember)}
        onClose={() => setDetailMemberId(null)}
        variant="drawer"
        title={detailMember?.name ?? 'Detalle del miembro'}
        subtitle={detailMember ? `${detailMember.email} · ${detailMember.phone}` : undefined}
      >
        {detailMember && (
          <div className="space-y-5">
            <div className="fit-counter-console p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-white/80">Membresía actual</span>
                <StatusBadge
                  tone={
                    detailMember.status === 'Activa'
                      ? 'success'
                      : detailMember.status === 'Pago pendiente'
                        ? 'warning'
                        : 'danger'
                  }
                >
                  {formatMembershipStatusLabel(detailMember.status)}
                </StatusBadge>
              </div>
              <p className="mt-2 font-display text-xl font-bold text-white">
                {detailMember.planName}
              </p>
              <p className="mt-1 text-sm font-semibold text-[#F3F5FF] tabular-nums">
                ${detailMember.planPriceMxn.toLocaleString('es-MX')} MXN · {detailMember.expiresAt}
              </p>
              <p className="mt-2 text-xs text-white/80">
                {detailMember.paymentMethod} ·{' '}
                {detailMember.autoRenew ? 'Renovación automática' : 'Sin renovación automática'}
              </p>

              {detailMember.autoRenew && (
                <button
                  type="button"
                  onClick={() => setCancelingSubMember(detailMember)}
                  className="mt-4 min-h-[44px] cursor-pointer rounded-md bg-[#D63B3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D63B3B]/90"
                >
                  Cancelar suscripción
                </button>
              )}
            </div>

            {detailMember.status === 'Pago pendiente' && (
              <AlertBanner
                tone="warning"
                title="Periodo de gracia de 3 días"
                description="El sistema reintenta el cobro automático una vez al día durante 3 días antes de marcar la membresía como vencida."
              />
            )}

            <div>
              <h3 className="font-display text-sm font-semibold text-[#0B1026]">
                Asistencia reciente
              </h3>
              <div className="mt-2 divide-y divide-[#E8EDF8] rounded-md border border-[#D5DCF0]">
                {detailMember.attendanceHistory.length === 0 ? (
                  <p className="p-4 text-xs text-[#4E597B]">Sin asistencias registradas.</p>
                ) : (
                  detailMember.attendanceHistory.map((h) => (
                    <div key={h.id} className="flex items-center justify-between px-4 py-3 text-sm">
                      <div>
                        <p className="font-medium text-[#0B1026]">{h.className}</p>
                        <p className="text-xs text-[#4E597B]">{h.date}</p>
                      </div>
                      <StatusBadge
                        tone={
                          h.status === 'Asistió'
                            ? 'success'
                            : h.status === 'Faltó'
                              ? 'danger'
                              : 'neutral'
                        }
                      >
                        {h.status}
                      </StatusBadge>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-[#0B1026]">Pagos</h3>
              <div className="mt-2 divide-y divide-[#E8EDF8] rounded-md border border-[#D5DCF0]">
                {memberPayments.length === 0 ? (
                  <p className="p-4 text-xs text-[#4E597B]">Sin pagos registrados.</p>
                ) : (
                  memberPayments.map((p) => {
                    const isPendingCash =
                      p.method === 'Efectivo (Caja)' && p.status === 'Pendiente';
                    return (
                      <div
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                      >
                        <div>
                          <p className="font-medium text-[#0B1026]">
                            <span
                              translate="no"
                              className="font-sans text-xs font-semibold tracking-wider text-[#2447FF] uppercase tabular-nums"
                            >
                              {p.folio}
                            </span>{' '}
                            · {p.concept}
                          </p>
                          <p className="text-xs text-[#4E597B]">
                            {p.method} · {p.createdAt}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex flex-col items-end gap-1">
                            <p className="text-xs font-semibold text-[#0B1026] tabular-nums">
                              ${p.amountMxn.toLocaleString('es-MX')} MXN
                            </p>
                            <StatusBadge
                              tone={
                                p.status === 'Pagado'
                                  ? 'success'
                                  : p.status === 'Pendiente'
                                    ? 'warning'
                                    : p.status === 'Reembolsado'
                                      ? 'info'
                                      : 'danger'
                              }
                            >
                              {p.status}
                            </StatusBadge>
                          </div>

                          {isPendingCash && onValidateFolioInCaja && (
                            <button
                              type="button"
                              onClick={() => {
                                setDetailMemberId(null);
                                onValidateFolioInCaja(p.folio);
                              }}
                              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-md border border-[#2447FF] bg-[#EEF2FF] px-3 text-xs font-semibold text-[#2447FF] hover:bg-[#2447FF] hover:text-white"
                            >
                              Validar en caja
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(cancelingSubMember)}
        onClose={() => setCancelingSubMember(null)}
        title="¿Cancelar renovación automática?"
        subtitle="El socio conservará acceso hasta terminar el periodo pagado, pero no se volverá a cobrar."
        footer={
          <>
            <button
              type="button"
              onClick={() => setCancelingSubMember(null)}
              className="min-h-[44px] cursor-pointer rounded-md border border-[#2447FF] bg-white px-4 py-2 text-sm font-semibold text-[#2447FF] hover:bg-[#EEF2FF]"
            >
              Mantener activa
            </button>
            <button
              type="button"
              onClick={() => {
                if (cancelingSubMember) cancelMemberSubscription(cancelingSubMember.id);
                setCancelingSubMember(null);
              }}
              className="min-h-[44px] cursor-pointer rounded-md bg-[#D63B3B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#D63B3B]/90"
            >
              Confirmar cancelación
            </button>
          </>
        }
      >
        {cancelingSubMember && (
          <AlertBanner
            tone="danger"
            title={cancelingSubMember.name}
            description={`${cancelingSubMember.planName} · Vigencia actual hasta ${cancelingSubMember.expiresAt}`}
          />
        )}
      </Modal>

      <Modal
        open={Boolean(deletingMember)}
        onClose={() => setDeletingMember(null)}
        title="¿Dar de baja a este miembro?"
        subtitle="El socio saldrá del padrón activo y perderá acceso a nuevas reservas."
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeletingMember(null)}
              className="min-h-[44px] cursor-pointer rounded-md border border-[#2447FF] bg-white px-4 py-2 text-sm font-semibold text-[#2447FF] hover:bg-[#EEF2FF]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                if (deletingMember) deleteMember(deletingMember.id);
                setDeletingMember(null);
              }}
              className="min-h-[44px] cursor-pointer rounded-md bg-[#D63B3B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#D63B3B]/90"
            >
              Confirmar baja
            </button>
          </>
        }
      >
        {deletingMember && (
          <AlertBanner
            tone="danger"
            title={deletingMember.name}
            description={`${deletingMember.email} · ${deletingMember.planName}`}
          />
        )}
      </Modal>
    </div>
  );
}
