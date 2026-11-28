import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Pencil,
  QrCode,
  Search,
  X,
} from 'lucide-react';
import { InitialsAvatar } from '../components/ui/InitialsAvatar';
import { SortableHeader, type SortDirection } from '../components/ui/SortableHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/TableSkeleton';
import { useFitLink } from '../store/FitLinkContext';
import type { PaymentRecord, PaymentStatus } from '../types/fitlink';

interface PaymentsViewProps {
  initialRequest?: { folio?: string; focusInput: boolean } | null;
  onClearInitialRequest?: () => void;
}

const STATUS_TABS: ('Todos' | PaymentStatus)[] = [
  'Todos',
  'Pendiente',
  'Pagado',
  'Fallido',
  'Vencido',
  'Reembolsado',
];

type PaymentSortField = 'folio' | 'date' | 'member' | 'amount' | 'status';

const esCollator = new Intl.Collator('es-MX', { numeric: true, sensitivity: 'base' });

const ES_MONTH_INDEX: Record<string, number> = {
  ene: 0,
  feb: 1,
  mar: 2,
  abr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  ago: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dic: 11,
};

function parseEsDateTimestamp(raw: string): number {
  const trimmed = raw.trim().toLowerCase();
  const timeMatch = trimmed.match(/(\d{1,2}):(\d{2})/);
  const hours = timeMatch ? Number(timeMatch[1]) : 0;
  const minutes = timeMatch ? Number(timeMatch[2]) : 0;

  if (trimmed.startsWith('hoy')) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes).getTime();
  }

  const dateMatch = trimmed.match(/(\d{1,2})\s+([a-záéíóú]{3})\.?\s+(\d{4})/);
  if (dateMatch) {
    const day = Number(dateMatch[1]);
    const monthKey = dateMatch[2].slice(0, 3);
    const month = ES_MONTH_INDEX[monthKey] ?? 0;
    const year = Number(dateMatch[3]);
    return new Date(year, month, day, hours, minutes).getTime();
  }

  return 0;
}

function getVoucherBlockReason(voucher: PaymentRecord): string | null {
  if (voucher.method !== 'Efectivo (Caja)') {
    return 'Pago con tarjeta (no validable en caja)';
  }
  if (voucher.status === 'Pagado') {
    return voucher.validatedBy
      ? `Ya validado por ${voucher.validatedBy}${voucher.validatedAt ? ` (${voucher.validatedAt})` : ''}`
      : 'Ya validado';
  }
  if (voucher.status === 'Vencido') {
    return 'Vencido: esta ficha superó la vigencia de 48 horas';
  }
  if (voucher.status !== 'Pendiente') {
    return `No validable en caja (estado: ${voucher.status})`;
  }
  return null;
}

export function PaymentsView({
  initialRequest,
  onClearInitialRequest,
}: PaymentsViewProps = {}) {
  const { payments, gymConfig, validateCashVoucher, updateCommissionPercent } = useFitLink();

  const pendingCashVouchers = useMemo(
    () => payments.filter((p) => p.method === 'Efectivo (Caja)' && p.status === 'Pendiente'),
    [payments]
  );

  const [folioInput, setFolioInput] = useState('');
  const [lastConfirmedReceipt, setLastConfirmedReceipt] = useState<{
    folio: string;
    memberName: string;
    concept: string;
    amountMxn: number;
  } | null>(null);

  const [statusFilter, setStatusFilter] = useState<'Todos' | PaymentStatus>('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<PaymentSortField>('date');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [sortAnnouncement, setSortAnnouncement] = useState('');

  const [editingCommission, setEditingCommission] = useState(false);
  const [commissionDraft, setCommissionDraft] = useState(String(gymConfig.commissionPercent));
  const [commissionError, setCommissionError] = useState('');

  const tableCaptionId = useId();
  const folioInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!initialRequest) return;
    if (initialRequest.folio !== undefined) {
      setFolioInput(initialRequest.folio);
      setLastConfirmedReceipt(null);
    }
    if (initialRequest.focusInput) {
      requestAnimationFrame(() => {
        folioInputRef.current?.focus();
      });
    }
    onClearInitialRequest?.();
  }, [initialRequest, onClearInitialRequest]);

  const normalizedFolio = folioInput.trim().toUpperCase();
  const matchedVoucher = normalizedFolio
    ? payments.find((p) => p.folio.toUpperCase() === normalizedFolio)
    : undefined;

  const canValidateMatched = Boolean(
    matchedVoucher &&
      matchedVoucher.method === 'Efectivo (Caja)' &&
      matchedVoucher.status === 'Pendiente'
  );
  const voucherBlockReason = matchedVoucher ? getVoucherBlockReason(matchedVoucher) : null;

  const handleSort = (field: PaymentSortField) => {
    const nextDir: SortDirection =
      sortField === field ? (sortDir === 'asc' ? 'desc' : 'asc') : 'asc';
    setSortField(field);
    setSortDir(nextDir);
    const labelMap: Record<PaymentSortField, string> = {
      folio: 'Folio',
      date: 'Fecha',
      member: 'Miembro y concepto',
      amount: 'Monto y desglose',
      status: 'Estado',
    };
    setSortAnnouncement(
      `Tabla de pagos ordenada por ${labelMap[field]} en orden ${nextDir === 'asc' ? 'ascendente' : 'descendente'}.`
    );
  };

  const filteredPayments = useMemo(() => {
    const filtered = payments.filter((p) => {
      const matchStatus = statusFilter === 'Todos' || p.status === statusFilter;
      const matchSearch =
        !searchQuery.trim() ||
        p.folio.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.memberName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.concept.toLowerCase().includes(searchQuery.toLowerCase());
      return matchStatus && matchSearch;
    });

    return filtered.sort((a, b) => {
      const mult = sortDir === 'asc' ? 1 : -1;
      if (sortField === 'folio') return esCollator.compare(a.folio, b.folio) * mult;
      if (sortField === 'date') {
        return (parseEsDateTimestamp(a.createdAt) - parseEsDateTimestamp(b.createdAt)) * mult;
      }
      if (sortField === 'member') return esCollator.compare(a.memberName, b.memberName) * mult;
      if (sortField === 'amount') return (a.amountMxn - b.amountMxn) * mult;
      return esCollator.compare(a.status, b.status) * mult;
    });
  }, [payments, statusFilter, searchQuery, sortField, sortDir]);

  const handleValidateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canValidateMatched || !matchedVoucher) return;
    const receiptSnapshot = {
      folio: matchedVoucher.folio,
      memberName: matchedVoucher.memberName,
      concept: matchedVoucher.concept,
      amountMxn: matchedVoucher.amountMxn,
    };
    const res = validateCashVoucher(folioInput);
    if (res.ok) {
      setFolioInput('');
      setLastConfirmedReceipt(receiptSnapshot);
    }
  };

  const handleLoadFolioFromTable = (folio: string) => {
    setLastConfirmedReceipt(null);
    setFolioInput(folio);
    folioInputRef.current?.focus();
    folioInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSaveInlineCommission = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(commissionDraft);
    if (!Number.isFinite(numeric) || numeric < 0 || numeric > 50) {
      setCommissionError('Ingresa un porcentaje entre 0% y 50%.');
      return;
    }
    setCommissionError('');
    updateCommissionPercent(Math.round(numeric));
    setEditingCommission(false);
  };

  const parsedDraft = Number(commissionDraft);
  const livePercent =
    editingCommission && Number.isFinite(parsedDraft)
      ? Math.max(0, Math.min(50, Math.round(parsedDraft)))
      : gymConfig.commissionPercent;
  const trainerSample = Math.round(300 * (1 - livePercent / 100));
  const gymSample = Math.round((300 * livePercent) / 100);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#D5DCF0] pb-4">
        <h1 className="font-display text-[28px] leading-tight font-semibold tracking-tight text-[#0B1026]">
          Caja y pagos
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="fit-counter-console p-5 sm:p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 pb-3.5">
            <h2 className="font-display text-base font-semibold text-white">
              Validar ficha en caja
            </h2>
            <span className="text-xs font-medium text-white/75">Vigencia de ficha: 48 horas</span>
          </div>

          <form
            onSubmit={handleValidateSubmit}
            className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1">
              <QrCode
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#2447FF]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <input
                ref={folioInputRef}
                name="folio"
                type="text"
                spellCheck={false}
                autoComplete="off"
                value={folioInput}
                onChange={(e) => {
                  setFolioInput(e.target.value);
                  if (lastConfirmedReceipt) setLastConfirmedReceipt(null);
                }}
                placeholder="Ej. FL-849201…"
                aria-label="Código de ficha de pago"
                className="min-h-[46px] w-full rounded-md bg-white py-2.5 pr-4 pl-10 font-sans text-base font-semibold tracking-wider text-[#0B1026] uppercase tabular-nums placeholder:text-[#4E597B] placeholder:normal-case outline-none focus:ring-2 focus:ring-[#2447FF]"
              />
            </div>

            <button
              type="submit"
              disabled={!canValidateMatched}
              className="inline-flex min-h-[46px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md bg-[#FFD60A] px-5 py-2.5 font-display text-sm font-bold text-[#0B1026] hover:bg-[#F2C900] disabled:cursor-not-allowed disabled:opacity-55"
            >
              Confirmar pago en caja
            </button>
          </form>

          <div className="mt-4 rounded-md border border-white/14 bg-white/[0.06] px-4 py-3.5">
            {matchedVoucher ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <InitialsAvatar
                      name={matchedVoucher.memberName}
                      size="sm"
                      className="ring-white/20"
                    />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {matchedVoucher.memberName}{' '}
                        <span className="text-xs font-normal text-white/75">
                          · {matchedVoucher.concept}
                        </span>
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/75">
                        <Clock className="h-3.5 w-3.5 text-white/80" aria-hidden="true" />
                        {matchedVoucher.expiresAt ?? `Emitido ${matchedVoucher.createdAt}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-display text-base font-bold text-white tabular-nums">
                      ${matchedVoucher.amountMxn.toLocaleString('es-MX')} MXN
                    </span>
                    <StatusBadge
                      tone={
                        matchedVoucher.status === 'Pagado'
                          ? 'success'
                          : matchedVoucher.status === 'Pendiente'
                            ? 'warning'
                            : matchedVoucher.status === 'Reembolsado'
                              ? 'info'
                              : 'danger'
                      }
                    >
                      {matchedVoucher.status}
                    </StatusBadge>
                  </div>
                </div>

                {voucherBlockReason && (
                  <div
                    role="status"
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-white/15 bg-[#0B1026]/80 px-3 py-2 text-xs text-white"
                  >
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <AlertCircle className="h-4 w-4 shrink-0 text-[#FFD60A]" aria-hidden="true" />
                      {voucherBlockReason}
                    </span>

                    {pendingCashVouchers.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-white/75">Pendientes:</span>
                        {pendingCashVouchers.map((pending) => (
                          <button
                            key={pending.id}
                            type="button"
                            onClick={() => {
                              setFolioInput(pending.folio);
                              folioInputRef.current?.focus();
                            }}
                            className="inline-flex min-h-[44px] cursor-pointer items-center rounded-md border border-white/25 bg-white/10 px-3 font-sans text-xs font-semibold tracking-wider text-white uppercase tabular-nums hover:bg-white/20"
                          >
                            <span translate="no">{pending.folio}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : normalizedFolio ? (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-white">
                    <AlertCircle className="h-4 w-4 shrink-0 text-[#FFD60A]" aria-hidden="true" />
                    El folio{' '}
                    <span
                      translate="no"
                      className="font-sans font-semibold tracking-wider uppercase tabular-nums"
                    >
                      {normalizedFolio}
                    </span>{' '}
                    no existe en el registro.
                  </p>
                  <StatusBadge tone="danger">No encontrado</StatusBadge>
                </div>

                {pendingCashVouchers.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-white/80">
                    <span>Fichas pendientes en caja:</span>
                    {pendingCashVouchers.map((pending) => (
                      <button
                        key={pending.id}
                        type="button"
                        onClick={() => {
                          setFolioInput(pending.folio);
                          folioInputRef.current?.focus();
                        }}
                        className="inline-flex min-h-[44px] cursor-pointer items-center rounded-md border border-white/25 bg-white/10 px-3 font-sans text-xs font-semibold tracking-wider text-white uppercase tabular-nums hover:bg-white/20"
                      >
                        <span translate="no">{pending.folio}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-white/75">
                    No hay fichas en efectivo pendientes por validar.
                  </p>
                )}
              </div>
            ) : lastConfirmedReceipt ? (
              <div className="space-y-2.5" role="status">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-2 text-xs font-semibold text-white">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FFD60A]" aria-hidden="true" />
                    <span>
                      Recibo confirmado:{' '}
                      <span translate="no" className="tracking-wider uppercase tabular-nums">
                        {lastConfirmedReceipt.folio}
                      </span>{' '}
                      · {lastConfirmedReceipt.memberName} ({lastConfirmedReceipt.concept}) · $
                      {lastConfirmedReceipt.amountMxn.toLocaleString('es-MX')} MXN
                    </span>
                  </p>
                  <StatusBadge tone="success">Cobrado</StatusBadge>
                </div>

                {pendingCashVouchers.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-white/12 pt-2.5 text-xs text-white/85">
                    <span>Siguiente ficha pendiente:</span>
                    {pendingCashVouchers.map((pending) => (
                      <button
                        key={pending.id}
                        type="button"
                        onClick={() => {
                          setLastConfirmedReceipt(null);
                          setFolioInput(pending.folio);
                          folioInputRef.current?.focus();
                        }}
                        className="inline-flex min-h-[44px] cursor-pointer items-center rounded-md border border-white/25 bg-white/10 px-3 font-sans text-xs font-semibold tracking-wider text-white uppercase tabular-nums hover:bg-white/20"
                      >
                        <span translate="no">{pending.folio}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : pendingCashVouchers.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 text-xs text-white/85">
                <span>Ingresa el folio del socio o elige una ficha pendiente:</span>
                {pendingCashVouchers.map((pending) => (
                  <button
                    key={pending.id}
                    type="button"
                    onClick={() => {
                      setFolioInput(pending.folio);
                      folioInputRef.current?.focus();
                    }}
                    className="inline-flex min-h-[44px] cursor-pointer items-center rounded-md border border-white/25 bg-white/10 px-3 font-sans text-xs font-semibold tracking-wider text-white uppercase tabular-nums hover:bg-white/20"
                  >
                    <span translate="no">{pending.folio}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-white/80">
                Todas las fichas en efectivo fueron validadas. Escribe un folio para consultar su
                estado.
              </p>
            )}
          </div>
        </section>

        <section className="fit-sheet flex flex-col justify-between p-5 sm:p-6 lg:col-span-4">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-[#4E597B]">Comisión sesiones 1-a-1</p>
                {!editingCommission ? (
                  <p className="mt-2 font-display text-[40px] leading-none font-bold text-[#0B1026] tabular-nums">
                    {gymConfig.commissionPercent}%
                  </p>
                ) : (
                  <form
                    onSubmit={handleSaveInlineCommission}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        e.stopPropagation();
                        setCommissionDraft(String(gymConfig.commissionPercent));
                        setCommissionError('');
                        setEditingCommission(false);
                      }
                    }}
                    className="mt-2 space-y-1.5"
                    noValidate
                  >
                    <div className="flex items-center gap-1.5">
                      <input
                        name="commissionPercent"
                        type="number"
                        min={0}
                        max={50}
                        autoComplete="off"
                        aria-label="Porcentaje de comisión"
                        aria-invalid={Boolean(commissionError)}
                        value={commissionDraft}
                        onChange={(e) => {
                          setCommissionDraft(e.target.value);
                          if (commissionError) setCommissionError('');
                        }}
                        className="min-h-[44px] w-20 rounded-md border border-[#2447FF] bg-white px-2.5 py-1 font-display text-lg font-bold text-[#0B1026] tabular-nums outline-none"
                      />
                      <span className="font-display text-lg font-bold text-[#4E597B]">%</span>
                      <button
                        type="submit"
                        aria-label="Guardar porcentaje"
                        className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md bg-[#2447FF] text-white hover:bg-[#162DB8]"
                      >
                        <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCommissionDraft(String(gymConfig.commissionPercent));
                          setCommissionError('');
                          setEditingCommission(false);
                        }}
                        aria-label="Cancelar edición"
                        className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md border border-[#D5DCF0] bg-white text-[#4E597B] hover:text-[#0B1026]"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    {commissionError && (
                      <p role="alert" className="text-xs font-medium text-[#A62424]">
                        {commissionError}
                      </p>
                    )}
                  </form>
                )}
              </div>

              {!editingCommission && (
                <button
                  type="button"
                  onClick={() => {
                    setCommissionDraft(String(gymConfig.commissionPercent));
                    setCommissionError('');
                    setEditingCommission(true);
                  }}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border border-[#2447FF]/30 bg-[#EEF2FF] px-3 text-xs font-semibold text-[#2447FF] hover:bg-[#2447FF] hover:text-white"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Editar
                </button>
              )}
            </div>

            <p className="mt-2 text-xs text-[#4E597B]">Reparto automático por Stripe Connect</p>
          </div>

          <div className="mt-4 space-y-2 border-t border-[#D5DCF0] pt-4">
            <p className="text-xs font-medium text-[#4E597B]">Ejemplo sobre sesión de $300 MXN</p>
            <div
              className="flex h-2 w-full gap-0.5 overflow-hidden rounded-xs bg-white"
              aria-hidden="true"
            >
              <div
                className="h-full bg-[#1B7F45]"
                style={{ width: `${100 - livePercent}%` }}
              />
              <div
                className="h-full bg-[#2447FF]"
                style={{ width: `${livePercent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="font-semibold text-[#1B7F45]">
                {100 - livePercent}% entrenador (${trainerSample})
              </span>
              <span className="font-semibold text-[#2447FF]">
                {livePercent}% gimnasio (${gymSample})
              </span>
            </div>
          </div>
        </section>
      </div>

      <section className="fit-sheet">
        <div role="status" aria-live="polite" className="sr-only">
          {sortAnnouncement}
        </div>

        <div className="flex flex-col justify-between gap-3 border-b border-[#D5DCF0] px-5 py-3.5 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-1">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab;
              const count =
                tab === 'Todos'
                  ? payments.length
                  : payments.filter((p) => p.status === tab).length;
              return (
                <button
                  key={tab}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(tab)}
                  className={`min-h-[44px] cursor-pointer rounded-md px-3 text-xs font-semibold ${
                    active
                      ? 'bg-[#2447FF] text-white'
                      : 'text-[#4E597B] hover:bg-[#F3F5FF] hover:text-[#0B1026]'
                  }`}
                >
                  {tab} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4E597B]"
              aria-hidden="true"
            />
            <input
              name="paymentSearch"
              type="search"
              autoComplete="off"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar folio o miembro…"
              aria-label="Buscar transacción"
              className="min-h-[44px] w-full rounded-md border border-[#C6D0EB] bg-white py-2 pr-3 pl-9 text-sm text-[#0B1026] placeholder:text-[#4E597B] outline-none focus:border-[#2447FF]"
            />
          </div>
        </div>

        {filteredPayments.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="Sin transacciones para este filtro"
              description="Cambia el estado seleccionado o limpia el campo de búsqueda."
              onReset={() => {
                setStatusFilter('Todos');
                setSearchQuery('');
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
              <caption id={tableCaptionId} className="sr-only">
                Transacciones y fichas de pago en caja ordenables por folio, fecha, miembro, monto y
                estado
              </caption>
              <thead>
                <tr className="text-left">
                  <SortableHeader
                    label="Folio"
                    field="folio"
                    activeField={sortField}
                    direction={sortDir}
                    onSort={handleSort}
                    className="pr-4"
                  />
                  <SortableHeader
                    label="Fecha"
                    field="date"
                    activeField={sortField}
                    direction={sortDir}
                    onSort={handleSort}
                    className="px-4"
                  />
                  <SortableHeader
                    label="Miembro y concepto"
                    field="member"
                    activeField={sortField}
                    direction={sortDir}
                    onSort={handleSort}
                    className="px-4"
                  />
                  <th scope="col" className="px-4">
                    Método
                  </th>
                  <SortableHeader
                    label="Monto y desglose"
                    field="amount"
                    activeField={sortField}
                    direction={sortDir}
                    onSort={handleSort}
                    align="right"
                    className="px-4"
                  />
                  <SortableHeader
                    label="Estado"
                    field="status"
                    activeField={sortField}
                    direction={sortDir}
                    onSort={handleSort}
                    className="pl-4"
                  />
                </tr>
              </thead>
              <tbody>
                {filteredPayments.map((p) => {
                  const isLoadableCash =
                    p.method === 'Efectivo (Caja)' && p.status === 'Pendiente';
                  return (
                    <tr key={p.id}>
                      <th scope="row" className="pr-4 text-left font-normal">
                        <span
                          translate="no"
                          className="font-sans text-xs font-semibold tracking-wider text-[#2447FF] uppercase tabular-nums"
                        >
                          {p.folio}
                        </span>
                      </th>

                      <td className="px-4 text-xs text-[#4E597B] tabular-nums">{p.createdAt}</td>

                      <td className="px-4">
                        <div className="flex items-center gap-2.5">
                          <InitialsAvatar name={p.memberName} size="sm" />
                          <div>
                            <p className="font-medium text-[#0B1026]">{p.memberName}</p>
                            <p className="text-xs text-[#4E597B]">{p.concept}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 text-[#4E597B]">{p.method}</td>

                      <td className="px-4 text-right">
                        <p className="font-semibold text-[#0B1026] tabular-nums">
                          ${p.amountMxn.toLocaleString('es-MX')} MXN
                        </p>
                        {p.trainerNetMxn !== undefined && p.gymCommissionMxn !== undefined && (
                          <p className="text-xs text-[#4E597B] tabular-nums">
                            ${p.trainerNetMxn} entrenador / ${p.gymCommissionMxn} gimnasio
                          </p>
                        )}
                      </td>

                      <td className="pl-4">
                        <div className="flex flex-wrap items-center gap-2">
                          {p.status === 'Pendiente' && (
                            <>
                              <StatusBadge tone="warning">Pendiente</StatusBadge>
                              {isLoadableCash && (
                                <button
                                  type="button"
                                  onClick={() => handleLoadFolioFromTable(p.folio)}
                                  className="min-h-[44px] cursor-pointer rounded-md border border-[#2447FF]/30 bg-[#EEF2FF] px-3 text-xs font-semibold text-[#2447FF] hover:bg-[#2447FF] hover:text-white"
                                >
                                  Cargar
                                </button>
                              )}
                            </>
                          )}
                          {p.status === 'Pagado' && <StatusBadge tone="success">Pagado</StatusBadge>}
                          {p.status === 'Fallido' && <StatusBadge tone="danger">Fallido</StatusBadge>}
                          {p.status === 'Vencido' && <StatusBadge tone="danger">Vencido</StatusBadge>}
                          {p.status === 'Reembolsado' && (
                            <StatusBadge tone="info">Reembolsado</StatusBadge>
                          )}
                        </div>
                        {p.validatedBy && (
                          <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#1B7F45]">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Validó {p.validatedBy} ({p.validatedAt})
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
