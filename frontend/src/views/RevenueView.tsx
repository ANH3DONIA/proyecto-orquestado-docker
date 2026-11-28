import { useId, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { SortableHeader, type SortDirection } from '../components/ui/SortableHeader';
import { MONTHLY_MEMBER_FLOW } from '../data/seedData';
import { useFitLink } from '../store/FitLinkContext';

type ReportSortField = 'name' | 'occupancy' | 'attended' | 'absent' | 'cancelled';

const BASE_CARD_MEMBERSHIPS_MXN = 54780;
const BASE_CASH_VOUCHERS_MXN = 17290;
const BASE_HISTORICAL_COMMISSION_MXN = 5810;

const esCollator = new Intl.Collator('es-MX', { numeric: true, sensitivity: 'base' });

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  return `"${str.replace(/"/g, '""')}"`;
}

export function RevenueView() {
  const { classes, payments, gymConfig, pushToast } = useFitLink();

  const [repSortField, setRepSortField] = useState<ReportSortField>('occupancy');
  const [repSortDir, setRepSortDir] = useState<SortDirection>('desc');
  const [repSortAnnouncement, setRepSortAnnouncement] = useState('');

  const reportTableHeadingId = useId();

  const {
    cardMembershipsMxn,
    cashVouchersMxn,
    commissionMxn,
    paidTotalMxn,
    cardSharePct,
    cashSharePct,
  } = useMemo(() => {
    const paidPayments = payments.filter((p) => p.status === 'Pagado');
    const cardMem =
      BASE_CARD_MEMBERSHIPS_MXN +
      paidPayments
        .filter((p) => p.method === 'Tarjeta · Mensual' || p.method === 'Tarjeta · 24 h')
        .reduce((acc, p) => acc + p.amountMxn, 0);
    const cashVouch =
      BASE_CASH_VOUCHERS_MXN +
      paidPayments
        .filter((p) => p.method === 'Efectivo (Caja)')
        .reduce((acc, p) => acc + p.amountMxn, 0);
    const sessionCommissions = paidPayments
      .filter((p) => p.method === 'Tarjeta · Sesión')
      .reduce(
        (acc, p) =>
          acc + (p.gymCommissionMxn ?? Math.round((p.amountMxn * gymConfig.commissionPercent) / 100)),
        0
      );
    const commission = BASE_HISTORICAL_COMMISSION_MXN + sessionCommissions;
    const total = cardMem + cashVouch + commission;
    const cashPct = total > 0 ? Math.round((cashVouch / total) * 100) : 0;
    const cardPct = total > 0 ? 100 - cashPct : 0;

    return {
      cardMembershipsMxn: cardMem,
      cashVouchersMxn: cashVouch,
      commissionMxn: commission,
      paidTotalMxn: total,
      cardSharePct: cardPct,
      cashSharePct: cashPct,
    };
  }, [payments, gymConfig.commissionPercent]);

  const totalMarkedAttended = classes.reduce(
    (acc, c) => acc + c.attendees.filter((a) => a.status === 'Asistió').length,
    0
  );
  const totalMarkedAbsent = classes.reduce(
    (acc, c) => acc + c.attendees.filter((a) => a.status === 'Faltó').length,
    0
  );
  const attendanceRate =
    totalMarkedAttended + totalMarkedAbsent > 0
      ? Math.round((totalMarkedAttended / (totalMarkedAttended + totalMarkedAbsent)) * 100)
      : 91;

  const latestFlow = MONTHLY_MEMBER_FLOW[MONTHLY_MEMBER_FLOW.length - 1];
  const latestNetGrowth = latestFlow.altas - latestFlow.bajas;

  const handleReportSort = (field: ReportSortField) => {
    const nextDir: SortDirection =
      repSortField === field ? (repSortDir === 'asc' ? 'desc' : 'asc') : 'desc';
    setRepSortField(field);
    setRepSortDir(nextDir);
    const labels: Record<ReportSortField, string> = {
      name: 'clase',
      occupancy: 'ocupación',
      attended: 'asistencias',
      absent: 'faltas',
      cancelled: 'cancelaciones',
    };
    setRepSortAnnouncement(
      `Tabla de reportes ordenada por ${labels[field]} de forma ${nextDir === 'asc' ? 'ascendente' : 'descendente'}.`
    );
  };

  const sortedReportClasses = useMemo(() => {
    return [...classes].sort((a, b) => {
      const mult = repSortDir === 'asc' ? 1 : -1;
      if (repSortField === 'name') return esCollator.compare(a.name, b.name) * mult;
      if (repSortField === 'occupancy') {
        return (a.attendees.length / a.capacity - b.attendees.length / b.capacity) * mult;
      }
      if (repSortField === 'attended') {
        const attA = a.attendees.filter((x) => x.status === 'Asistió').length;
        const attB = b.attendees.filter((x) => x.status === 'Asistió').length;
        return (attA - attB) * mult;
      }
      if (repSortField === 'absent') {
        const absA = a.attendees.filter((x) => x.status === 'Faltó').length;
        const absB = b.attendees.filter((x) => x.status === 'Faltó').length;
        return (absA - absB) * mult;
      }
      return (a.cancelledCount - b.cancelledCount) * mult;
    });
  }, [classes, repSortField, repSortDir]);

  const handleExportCsv = () => {
    const summaryHeaders = [
      'Sección',
      'Folio / Rubro',
      'Miembro / Detalle',
      'Método',
      'Estado',
      'Monto MXN',
      'Neto Entrenador MXN',
      'Comisión Gimnasio MXN',
      'Fecha',
    ];

    const summaryRows: Array<Array<string | number>> = [
      ['Corte mensual', 'Membresías tarjeta', 'Mensualidades y pases 24 h', 'Tarjeta', 'Conciliado', cardMembershipsMxn, '', '', latestFlow.month],
      ['Corte mensual', 'Cobros en caja', 'Fichas validadas en ventanilla', 'Efectivo (Caja)', 'Conciliado', cashVouchersMxn, '', '', latestFlow.month],
      ['Corte mensual', 'Comisión sesiones 1-a-1', `Retención vigente ${gymConfig.commissionPercent}%`, 'Stripe Connect', 'Conciliado', commissionMxn, '', commissionMxn, latestFlow.month],
      ['Corte mensual', 'TOTAL INGRESOS MES', `Tarjeta ${cardSharePct}% / Caja ${cashSharePct}%`, 'Todos', 'Conciliado', paidTotalMxn, '', '', latestFlow.month],
    ];

    const paymentRows: Array<Array<string | number>> = payments.map((p) => [
      'Transacción',
      p.folio,
      `${p.memberName} · ${p.concept}`,
      p.method,
      p.status,
      p.amountMxn,
      p.trainerNetMxn ?? '',
      p.gymCommissionMxn ?? '',
      p.createdAt,
    ]);

    const classRows: Array<Array<string | number>> = classes.map((c) => [
      'Ocupación clase',
      c.name,
      `${c.day} ${c.startTime}-${c.endTime} · ${c.trainerName}`,
      `${c.attendees.length}/${c.capacity} inscritos`,
      `${c.cancelledCount} cancelaciones`,
      '',
      '',
      '',
      c.room,
    ]);

    const csv =
      '\uFEFF' +
      [summaryHeaders, ...summaryRows, ...paymentRows, ...classRows]
        .map((r) => r.map(escapeCsvCell).join(','))
        .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fitlink-corte-ingresos.csv';
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      type: 'success',
      title: 'Corte financiero exportado',
      description: 'Descargamos fitlink-corte-ingresos.csv con montos en MXN y bitácora.',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#D5DCF0] pb-4 sm:flex-row sm:items-center">
        <h1 className="font-display text-[28px] leading-tight font-semibold tracking-tight text-[#0B1026]">
          Ingresos y reportes
        </h1>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-md bg-[#FFD60A] px-5 py-2 font-display text-sm font-bold text-[#0B1026] hover:bg-[#F2C900]"
        >
          <Download className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          Exportar corte CSV
        </button>
      </div>

      <section aria-label="Resumen financiero mensual" className="fit-kpi-strip">
        <div className="grid grid-cols-1 divide-y divide-[#D5DCF0] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          <div className="p-5">
            <p className="text-xs font-medium text-[#4E597B]">Ingresos del mes (MXN)</p>
            <p className="mt-2 font-display text-[36px] leading-none font-bold tracking-tight text-[#0B1026] tabular-nums xl:text-[40px]">
              ${paidTotalMxn.toLocaleString('es-MX')}
            </p>
            <p className="mt-2 text-xs text-[#4E597B] tabular-nums">
              Tarjeta {cardSharePct}% · Caja {cashSharePct}%
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-[#4E597B]">Membresías tarjeta</p>
            <p className="mt-2 font-display text-[36px] leading-none font-bold tracking-tight text-[#2447FF] tabular-nums xl:text-[40px]">
              ${cardMembershipsMxn.toLocaleString('es-MX')}
            </p>
            <p className="mt-2 text-xs text-[#4E597B]">Mensualidades y pases 24 h</p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-[#4E597B]">Cobros en caja</p>
            <p className="mt-2 font-display text-[36px] leading-none font-bold tracking-tight text-[#0B1026] tabular-nums xl:text-[40px]">
              ${cashVouchersMxn.toLocaleString('es-MX')}
            </p>
            <p className="mt-2 text-xs text-[#4E597B]">Fichas validadas en efectivo</p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-[#4E597B]">
              Comisión 1-a-1 ({gymConfig.commissionPercent}%)
            </p>
            <p className="mt-2 font-display text-[36px] leading-none font-bold tracking-tight text-[#1B7F45] tabular-nums xl:text-[40px]">
              ${commissionMxn.toLocaleString('es-MX')}
            </p>
            <p className="mt-2 text-xs text-[#4E597B] tabular-nums">
              Asistencia registrada: {attendanceRate}%
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="fit-sheet flex flex-col justify-between p-5 xl:col-span-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[#0B1026]">
                Altas y bajas de miembros
              </h2>
              <span className="text-xs font-semibold text-[#2447FF] tabular-nums">
                +{latestNetGrowth} neto ({latestFlow.month})
              </span>
            </div>

            <div className="mt-2 flex items-center gap-4 text-xs text-[#4E597B]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#2447FF]" aria-hidden="true" />
                Altas
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#F0239A]" aria-hidden="true" />
                Bajas
              </span>
            </div>

            <div className="mt-6 flex gap-3">
              <div
                aria-hidden="true"
                className="mt-6 flex h-44 shrink-0 flex-col justify-between text-right text-xs text-[#4E597B] tabular-nums"
              >
                <span className="-translate-y-1.5">60</span>
                <span className="-translate-y-1.5">30</span>
                <span>0</span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="grid grid-cols-5 gap-2 text-center sm:gap-3">
                  {MONTHLY_MEMBER_FLOW.map((m) => (
                    <span
                      key={`flow-lbl-${m.month}`}
                      className="text-[11px] leading-6 font-semibold text-[#0B1026] tabular-nums"
                    >
                      +{m.altas} / <span className="text-[#4E597B]">-{m.bajas}</span>
                    </span>
                  ))}
                </div>

                <div
                  role="img"
                  aria-label={MONTHLY_MEMBER_FLOW.map(
                    (m) => `${m.month}: ${m.altas} altas y ${m.bajas} bajas`
                  ).join('; ')}
                  className="relative grid h-44 grid-cols-5 items-end gap-2 border-b border-[#D5DCF0] sm:gap-3"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-[#E8EDF8]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-[#E8EDF8]"
                  />

                  {MONTHLY_MEMBER_FLOW.map((m) => (
                    <div key={m.month} className="flex h-full items-end justify-center gap-1.5">
                      <span
                        className="block w-5 rounded-t-[3px] bg-[#2447FF]"
                        style={{ height: `${Math.min(100, Math.round((m.altas / 60) * 100))}%` }}
                      />
                      <span
                        className="block w-4 rounded-t-[3px] bg-[#F0239A]"
                        style={{ height: `${Math.min(100, Math.round((m.bajas / 60) * 100))}%` }}
                      />
                    </div>
                  ))}
                </div>

                <div className="mt-2 grid grid-cols-5 gap-2 text-center text-xs font-medium text-[#0B1026] sm:gap-3">
                  {MONTHLY_MEMBER_FLOW.map((m) => (
                    <span key={m.month}>{m.month}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <dl className="mt-5 divide-y divide-[#E8EDF8] border-t border-[#D5DCF0] pt-3 text-xs">
            <div className="flex items-center justify-between py-2">
              <dt className="text-[#4E597B]">Altas / Bajas ({latestFlow.month})</dt>
              <dd className="font-semibold text-[#0B1026] tabular-nums">
                +{latestFlow.altas} / -{latestFlow.bajas}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="text-[#4E597B]">Cancelaciones a tiempo</dt>
              <dd className="font-semibold text-[#0B1026] tabular-nums">
                {classes.reduce((acc, c) => acc + c.cancelledCount, 0)} reservas
              </dd>
            </div>
          </dl>
        </section>

        <section className="fit-sheet flex flex-col xl:col-span-7">
          <div className="border-b border-[#D5DCF0] px-5 py-3.5">
            <h2
              id={reportTableHeadingId}
              className="font-display text-base font-semibold text-[#0B1026]"
            >
              Asistencia y cancelaciones por clase
            </h2>
          </div>

          <div role="status" aria-live="polite" className="sr-only">
            {repSortAnnouncement}
          </div>

          <div
            role="region"
            aria-labelledby={reportTableHeadingId}
            className="table-wrapper rounded-none border-0"
          >
            <table className="fit-table">
              <caption className="sr-only">
                Resumen de ocupación, asistencias, faltas y cancelaciones por clase
              </caption>
              <thead>
                <tr className="text-left">
                  <SortableHeader
                    label="Clase"
                    field="name"
                    activeField={repSortField}
                    direction={repSortDir}
                    onSort={handleReportSort}
                    className="pr-3"
                  />
                  <SortableHeader
                    label="Ocupación"
                    field="occupancy"
                    activeField={repSortField}
                    direction={repSortDir}
                    onSort={handleReportSort}
                    align="right"
                    className="px-3"
                  />
                  <SortableHeader
                    label="Asistió"
                    field="attended"
                    activeField={repSortField}
                    direction={repSortDir}
                    onSort={handleReportSort}
                    align="right"
                    className="px-3"
                  />
                  <SortableHeader
                    label="Faltó"
                    field="absent"
                    activeField={repSortField}
                    direction={repSortDir}
                    onSort={handleReportSort}
                    align="right"
                    className="px-3"
                  />
                  <SortableHeader
                    label="Canceló"
                    field="cancelled"
                    activeField={repSortField}
                    direction={repSortDir}
                    onSort={handleReportSort}
                    align="right"
                    className="pl-3"
                  />
                </tr>
              </thead>
              <tbody>
                {sortedReportClasses.map((c) => {
                  const attended = c.attendees.filter((a) => a.status === 'Asistió').length;
                  const absent = c.attendees.filter((a) => a.status === 'Faltó').length;
                  const pct = Math.round((c.attendees.length / c.capacity) * 100);
                  return (
                    <tr key={c.id}>
                      <th scope="row" className="pr-3 text-left font-normal">
                        <span className="font-display text-sm font-semibold text-[#0B1026]">
                          {c.name}
                        </span>
                        <span className="block text-xs text-[#4E597B]">
                          {c.day} {c.startTime} · {c.trainerName}
                        </span>
                      </th>
                      <td className="px-3 text-right text-xs font-semibold text-[#2447FF] tabular-nums">
                        {c.attendees.length} / {c.capacity} ({pct}%)
                      </td>
                      <td className="px-3 text-right text-xs font-semibold text-[#1B7F45] tabular-nums">
                        {attended}
                      </td>
                      <td className="px-3 text-right text-xs font-semibold text-[#A62424] tabular-nums">
                        {absent}
                      </td>
                      <td className="pl-3 text-right text-xs text-[#4E597B] tabular-nums">
                        {c.cancelledCount}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
