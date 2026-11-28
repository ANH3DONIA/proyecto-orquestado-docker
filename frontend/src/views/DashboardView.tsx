import { useId, useMemo, useState } from 'react';
import { ArrowUpRight, QrCode } from 'lucide-react';
import { InitialsAvatar } from '../components/ui/InitialsAvatar';
import { SortableHeader, type SortDirection } from '../components/ui/SortableHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { MONTHLY_MEMBER_FLOW, WEEKLY_OCCUPANCY } from '../data/seedData';
import { useFitLink } from '../store/FitLinkContext';
import type { DayOfWeek, GymClass, NavSection } from '../types/fitlink';

interface DashboardViewProps {
  onNavigate: (section: NavSection) => void;
  onOpenAttendance?: (classId: string) => void;
  onOpenClassesByDay?: (day: DayOfWeek) => void;
  onOpenCaja?: () => void;
}

type UpcomingSortField = 'schedule' | 'trainer' | 'occupancy';

const DAY_INDEX_MAP: DayOfWeek[] = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const esCollator = new Intl.Collator('es-MX', { numeric: true, sensitivity: 'base' });

const DAY_FULL_NAME: Record<string, string> = {
  Lun: 'Lunes',
  Mar: 'Martes',
  Mié: 'Miércoles',
  Jue: 'Jueves',
  Vie: 'Viernes',
  Sáb: 'Sábado',
  Dom: 'Domingo',
};

function getUpcomingOffsetMinutes(cls: GymClass, todayIdx: number): number {
  const clsDayIdx = DAY_INDEX_MAP.indexOf(cls.day);
  const dayDelta = (clsDayIdx - todayIdx + 7) % 7;
  const [hh, mm] = cls.startTime.split(':').map((n) => Number(n) || 0);
  return dayDelta * 1440 + hh * 60 + mm;
}

export function DashboardView({
  onNavigate,
  onOpenAttendance,
  onOpenClassesByDay,
  onOpenCaja,
}: DashboardViewProps) {
  const { classes, plans, payments } = useFitLink();

  const [upSortField, setUpSortField] = useState<UpcomingSortField>('schedule');
  const [upSortDir, setUpSortDir] = useState<SortDirection>('asc');
  const [upSortAnnouncement, setUpSortAnnouncement] = useState('');

  const upcomingHeadingId = useId();

  const activeMembersCount = useMemo(
    () => plans.reduce((sum, p) => sum + p.activeSubscribers, 0),
    [plans]
  );

  const pendingCashPayments = useMemo(
    () => payments.filter((p) => p.method === 'Efectivo (Caja)' && p.status === 'Pendiente'),
    [payments]
  );

  const totalSeats = classes.reduce((acc, c) => acc + c.capacity, 0);
  const totalReserved = classes.reduce((acc, c) => acc + c.attendees.length, 0);
  const occupancyPct = totalSeats > 0 ? Math.round((totalReserved / totalSeats) * 100) : 0;

  const latestFlow = MONTHLY_MEMBER_FLOW[MONTHLY_MEMBER_FLOW.length - 1];
  const latestNetGrowth = latestFlow.altas - latestFlow.bajas;

  const todayIdx = new Date().getDay();
  const todayDay = DAY_INDEX_MAP[todayIdx];
  const todayClasses = useMemo(
    () => classes.filter((c) => c.day === todayDay),
    [classes, todayDay]
  );

  const peakDay = useMemo(
    () =>
      WEEKLY_OCCUPANCY.reduce(
        (best, item) => (item.percent > best.percent ? item : best),
        WEEKLY_OCCUPANCY[0]
      ),
    []
  );

  const handleUpcomingSort = (field: UpcomingSortField) => {
    const nextDir: SortDirection =
      upSortField === field ? (upSortDir === 'asc' ? 'desc' : 'asc') : 'asc';
    setUpSortField(field);
    setUpSortDir(nextDir);
    const fieldLabel =
      field === 'schedule' ? 'horario próximo' : field === 'trainer' ? 'entrenador' : 'ocupación';
    setUpSortAnnouncement(
      `Próximas clases ordenadas por ${fieldLabel} de forma ${nextDir === 'asc' ? 'ascendente' : 'descendente'}.`
    );
  };

  const sortedUpcoming = useMemo(() => {
    const ordered = [...classes].sort((a, b) => {
      const mult = upSortDir === 'asc' ? 1 : -1;
      if (upSortField === 'schedule') {
        return (getUpcomingOffsetMinutes(a, todayIdx) - getUpcomingOffsetMinutes(b, todayIdx)) * mult;
      }
      if (upSortField === 'trainer') {
        return esCollator.compare(a.trainerName, b.trainerName) * mult;
      }
      return (a.attendees.length / a.capacity - b.attendees.length / b.capacity) * mult;
    });
    return ordered.slice(0, 6);
  }, [classes, upSortField, upSortDir, todayIdx]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#D5DCF0] pb-4 sm:flex-row sm:items-center">
        <h1 className="font-display text-[28px] leading-tight font-semibold tracking-tight text-[#0B1026]">
          Resumen del gimnasio
        </h1>
      </div>

      <section aria-label="Indicadores operativos" className="fit-kpi-strip">
        <div className="grid grid-cols-1 divide-y divide-[#D5DCF0] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          <div className="p-5">
            <p className="text-xs font-medium text-[#4E597B]">Miembros activos</p>
            <p className="mt-2 font-display text-[40px] leading-none font-bold tracking-tight text-[#2447FF] tabular-nums">
              {activeMembersCount.toLocaleString('es-MX')}
            </p>
            <p className="mt-2 text-xs text-[#4E597B]">
              +{latestNetGrowth} neto en {latestFlow.month}
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-[#4E597B]">Clases programadas</p>
            <p className="mt-2 font-display text-[40px] leading-none font-bold tracking-tight text-[#0B1026] tabular-nums">
              {classes.length}
            </p>
            <p className="mt-2 text-xs text-[#4E597B]">
              {todayClasses.length} {todayClasses.length === 1 ? 'programada' : 'programadas'} hoy (
              {todayDay})
            </p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-[#4E597B]">Ocupación actual</p>
            <p className="mt-2 font-display text-[40px] leading-none font-bold tracking-tight text-[#0B1026] tabular-nums">
              {occupancyPct}%
            </p>
            <p className="mt-2 text-xs text-[#4E597B] tabular-nums">
              {totalReserved} de {totalSeats} lugares reservados
            </p>
          </div>

          <button
            type="button"
            onClick={() => (onOpenCaja ? onOpenCaja() : onNavigate('pagos'))}
            className="flex cursor-pointer flex-col justify-between p-5 text-left hover:bg-[#F3F5FF]"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#4E597B]">Fichas por validar</span>
                {pendingCashPayments.length > 0 && (
                  <StatusBadge tone="magenta">En caja</StatusBadge>
                )}
              </div>
              <p className="mt-2 font-display text-[40px] leading-none font-bold tracking-tight text-[#0B1026] tabular-nums">
                {pendingCashPayments.length}
              </p>
            </div>
            <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#2447FF]">
              Abrir validador en caja
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </p>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="fit-sheet flex flex-col xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5DCF0] px-5 py-3">
            <h2
              id={upcomingHeadingId}
              className="font-display text-base font-semibold text-[#0B1026]"
            >
              Próximas clases
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('clases')}
              className="inline-flex min-h-[44px] cursor-pointer items-center rounded-md px-3 text-xs font-semibold text-[#2447FF] hover:bg-[#EEF2FF]"
            >
              Ver todas las clases
            </button>
          </div>

          <div role="status" aria-live="polite" className="sr-only">
            {upSortAnnouncement}
          </div>

          <div
            role="region"
            aria-labelledby={upcomingHeadingId}
            className="table-wrapper rounded-none border-0"
          >
            <table className="fit-table">
              <caption className="sr-only">Próximas clases programadas en el gimnasio</caption>
              <thead>
                <tr className="text-left">
                  <SortableHeader
                    label="Horario y clase"
                    field="schedule"
                    activeField={upSortField}
                    direction={upSortDir}
                    onSort={handleUpcomingSort}
                    className="pr-4"
                  />
                  <SortableHeader
                    label="Entrenador"
                    field="trainer"
                    activeField={upSortField}
                    direction={upSortDir}
                    onSort={handleUpcomingSort}
                    className="px-4"
                  />
                  <SortableHeader
                    label="Cupo"
                    field="occupancy"
                    activeField={upSortField}
                    direction={upSortDir}
                    onSort={handleUpcomingSort}
                    className="px-4"
                  />
                  <th scope="col" className="px-4">
                    Estado
                  </th>
                  <th scope="col" className="pl-4 text-right">
                    Acción
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedUpcoming.map((c) => {
                  const spotsLeft = Math.max(0, c.capacity - c.attendees.length);
                  const ratio = Math.min(1, c.attendees.length / c.capacity);
                  const isUrgent = spotsLeft <= 2;
                  const isFull = spotsLeft === 0;
                  const isToday = c.day === todayDay;
                  return (
                    <tr key={c.id}>
                      <th scope="row" className="pr-4 text-left font-normal">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-semibold text-[#0B1026]">
                            {c.name}
                          </span>
                          {isToday && <StatusBadge tone="brand">Hoy</StatusBadge>}
                        </div>
                        <span className="block text-xs text-[#4E597B] tabular-nums">
                          {c.day} {c.startTime} · {c.room}
                        </span>
                      </th>
                      <td className="px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <InitialsAvatar name={c.trainerName} size="sm" />
                          <span className="text-sm text-[#0B1026]">{c.trainerName}</span>
                        </div>
                      </td>
                      <td className="px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 overflow-hidden rounded-xs bg-[#E8EDF8]">
                            <div
                              className={`h-full w-full origin-left ${
                                isUrgent ? 'bg-[#F0239A]' : 'bg-[#2447FF]'
                              }`}
                              style={{ transform: `scaleX(${ratio})` }}
                            />
                          </div>
                          <span className="text-xs font-semibold text-[#0B1026] tabular-nums">
                            {c.attendees.length} / {c.capacity}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 whitespace-nowrap">
                        {isFull ? (
                          <StatusBadge tone="danger">Cupo lleno</StatusBadge>
                        ) : isUrgent ? (
                          <StatusBadge tone="warning">Casi llena</StatusBadge>
                        ) : (
                          <StatusBadge tone="success">Disponible</StatusBadge>
                        )}
                      </td>
                      <td className="pl-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenAttendance ? onOpenAttendance(c.id) : onNavigate('clases')
                          }
                          className="min-h-[44px] cursor-pointer rounded-md border border-[#2447FF]/30 bg-[#EEF2FF] px-3 py-2 text-xs font-semibold text-[#2447FF] hover:bg-[#2447FF] hover:text-white"
                        >
                          Pasar asistencia
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="fit-sheet flex flex-col justify-between p-5 xl:col-span-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B1026]">
              Ocupación semanal (%)
            </h2>

            <div className="mt-2 flex items-center gap-4 text-xs text-[#4E597B]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#2447FF]" aria-hidden="true" />
                Diaria
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#FFD60A]" aria-hidden="true" />
                Pico ({peakDay.day})
              </span>
            </div>

            <div className="mt-6 flex gap-2.5">
              <div
                aria-hidden="true"
                className="mt-6 flex h-44 shrink-0 flex-col justify-between text-right text-xs text-[#4E597B] tabular-nums"
              >
                <span className="-translate-y-1.5">100%</span>
                <span className="-translate-y-1.5">50%</span>
                <span>0%</span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="grid grid-cols-7 gap-2 text-center">
                  {WEEKLY_OCCUPANCY.map((item) => (
                    <span
                      key={`lbl-${item.day}`}
                      className="font-display text-[11px] leading-6 font-bold text-[#0B1026] tabular-nums"
                    >
                      {item.percent}%
                    </span>
                  ))}
                </div>

                <div className="relative grid h-44 grid-cols-7 items-end gap-2 border-b border-[#D5DCF0]">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-[#E8EDF8]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-[#E8EDF8]"
                  />

                  {WEEKLY_OCCUPANCY.map((item) => (
                    <button
                      key={item.day}
                      type="button"
                      onClick={() =>
                        onOpenClassesByDay
                          ? onOpenClassesByDay(item.day as DayOfWeek)
                          : onNavigate('clases')
                      }
                      aria-label={`Ver clases de ${DAY_FULL_NAME[item.day] ?? item.day}: ${item.percent}% de ocupación (${item.classes} clases)`}
                      title={`${DAY_FULL_NAME[item.day] ?? item.day}: ${item.percent}% · Ver clases`}
                      className="group relative flex h-full w-full cursor-pointer items-end justify-center rounded-xs"
                    >
                      <span
                        className={`block w-full max-w-[36px] rounded-t-[3px] transition-colors duration-150 ease-out ${
                          item.isPeak
                            ? 'bg-[#FFD60A] group-hover:bg-[#F2C900]'
                            : 'bg-[#2447FF] group-hover:bg-[#162DB8]'
                        }`}
                        style={{ height: `${item.percent}%` }}
                      />
                    </button>
                  ))}
                </div>

                <div className="mt-2 grid grid-cols-7 gap-2 text-center text-xs font-medium text-[#0B1026]">
                  {WEEKLY_OCCUPANCY.map((item) => (
                    <span key={item.day}>{item.day}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[#D5DCF0] pt-3.5 text-xs text-[#4E597B]">
            <span>Mayor demanda semanal</span>
            <span className="font-semibold text-[#0B1026] tabular-nums">
              {DAY_FULL_NAME[peakDay.day] ?? peakDay.day} · {peakDay.percent}%
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
