import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  Check,
  CheckCheck,
  ClipboardList,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { AlertBanner } from '../components/ui/AlertBanner';
import { InitialsAvatar } from '../components/ui/InitialsAvatar';
import { Modal } from '../components/ui/Modal';
import { SortableHeader, type SortDirection } from '../components/ui/SortableHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/TableSkeleton';
import { useFitLink } from '../store/FitLinkContext';
import type { ClassCategory, DayOfWeek, GymClass, ReservationStatus } from '../types/fitlink';

interface ClassesViewProps {
  initialAttendanceClassId?: string | null;
  onClearInitialAttendanceClass?: () => void;
  initialDay?: DayOfWeek | null;
  onClearInitialDay?: () => void;
}

const CATEGORIES: ('Todas' | ClassCategory)[] = [
  'Todas',
  'Spinning',
  'Yoga',
  'HIIT',
  'Boxeo',
  'Pilates',
];
const DAYS: DayOfWeek[] = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const ATTENDEE_FILTERS: ('Todos' | 'Confirmada' | 'Asistió' | 'Faltó')[] = [
  'Todos',
  'Confirmada',
  'Asistió',
  'Faltó',
];

type ClassSortField = 'schedule' | 'trainer' | 'occupancy' | 'status';

const esCollator = new Intl.Collator('es-MX', { numeric: true, sensitivity: 'base' });

interface ClassFormErrors {
  name?: string;
  room?: string;
  endTime?: string;
  capacity?: string;
}

function getScheduleRank(cls: GymClass): number {
  const dayIdx = DAYS.indexOf(cls.day);
  const [hh, mm] = cls.startTime.split(':').map((n) => Number(n) || 0);
  return dayIdx * 1440 + hh * 60 + mm;
}

export function ClassesView({
  initialAttendanceClassId,
  onClearInitialAttendanceClass,
  initialDay,
  onClearInitialDay,
}: ClassesViewProps = {}) {
  const { classes, trainers, addClass, updateClass, deleteClass, updateAttendance } = useFitLink();
  const [viewMode, setViewMode] = useState<'lista' | 'calendario'>('lista');
  const [selectedDay, setSelectedDay] = useState<'Todos' | DayOfWeek>('Todos');
  const [category, setCategory] = useState<'Todas' | ClassCategory>('Todas');
  const [query, setQuery] = useState('');
  const [sortField, setSortField] = useState<ClassSortField>('schedule');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [sortAnnouncement, setSortAnnouncement] = useState('');

  const tableCaptionId = useId();
  const inlineSavedTimerRef = useRef<number | null>(null);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const roomInputRef = useRef<HTMLInputElement>(null);
  const endTimeInputRef = useRef<HTMLInputElement>(null);
  const capacityInputRef = useRef<HTMLInputElement>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<GymClass | null>(null);
  const [formErrors, setFormErrors] = useState<ClassFormErrors>({});
  const [formState, setFormState] = useState({
    name: '',
    category: 'Spinning' as ClassCategory,
    trainerId: trainers[0]?.id ?? 'tr-1',
    day: 'Vie' as DayOfWeek,
    startTime: '18:00',
    endTime: '18:50',
    room: 'Sala B',
    capacity: 16,
  });

  const [deletingClass, setDeletingClass] = useState<GymClass | null>(null);
  const [attendanceClassId, setAttendanceClassId] = useState<string | null>(null);
  const [attendeeQuery, setAttendeeQuery] = useState('');
  const [attendeeFilter, setAttendeeFilter] = useState<'Todos' | 'Confirmada' | 'Asistió' | 'Faltó'>(
    'Todos'
  );
  const [inlineSaved, setInlineSaved] = useState(false);

  const attendanceClass = classes.find((c) => c.id === attendanceClassId) ?? null;

  useEffect(() => {
    if (initialAttendanceClassId) {
      setAttendanceClassId(initialAttendanceClassId);
      setAttendeeQuery('');
      setAttendeeFilter('Todos');
      setInlineSaved(false);
      onClearInitialAttendanceClass?.();
    }
  }, [initialAttendanceClassId, onClearInitialAttendanceClass]);

  useEffect(() => {
    if (initialDay) {
      setSelectedDay(initialDay);
      onClearInitialDay?.();
    }
  }, [initialDay, onClearInitialDay]);

  useEffect(() => {
    return () => {
      if (inlineSavedTimerRef.current !== null) window.clearTimeout(inlineSavedTimerRef.current);
    };
  }, []);

  const activeTrainers = trainers.filter((t) => t.accountStatus !== 'Inactivo');

  const handleSort = (field: ClassSortField) => {
    const nextDir: SortDirection = sortField === field ? (sortDir === 'asc' ? 'desc' : 'asc') : 'asc';
    setSortField(field);
    setSortDir(nextDir);
    const labels: Record<ClassSortField, string> = {
      schedule: 'horario',
      trainer: 'entrenador',
      occupancy: 'ocupación',
      status: 'estado',
    };
    setSortAnnouncement(
      `Tabla de clases ordenada por ${labels[field]} de forma ${nextDir === 'asc' ? 'ascendente' : 'descendente'}.`
    );
  };

  const filteredClasses = useMemo(() => {
    const filtered = classes.filter((c) => {
      const matchDay = selectedDay === 'Todos' || c.day === selectedDay;
      const matchCategory = category === 'Todas' || c.category === category;
      const matchQuery =
        !query.trim() ||
        c.name.toLowerCase().includes(query.toLowerCase()) ||
        c.trainerName.toLowerCase().includes(query.toLowerCase()) ||
        c.room.toLowerCase().includes(query.toLowerCase());
      return matchDay && matchCategory && matchQuery;
    });

    return filtered.sort((a, b) => {
      const mult = sortDir === 'asc' ? 1 : -1;
      if (sortField === 'schedule') return (getScheduleRank(a) - getScheduleRank(b)) * mult;
      if (sortField === 'trainer') return esCollator.compare(a.trainerName, b.trainerName) * mult;
      if (sortField === 'occupancy') {
        return (a.attendees.length / a.capacity - b.attendees.length / b.capacity) * mult;
      }
      const spotsA = a.capacity - a.attendees.length;
      const spotsB = b.capacity - b.attendees.length;
      return (spotsA - spotsB) * mult;
    });
  }, [classes, selectedDay, category, query, sortField, sortDir]);

  const filteredAttendees = useMemo(() => {
    if (!attendanceClass) return [];
    const q = attendeeQuery.trim().toLowerCase();
    return attendanceClass.attendees.filter((att) => {
      const matchStatus = attendeeFilter === 'Todos' || att.status === attendeeFilter;
      const matchQuery = !q || att.memberName.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [attendanceClass, attendeeQuery, attendeeFilter]);

  const resetFilters = () => {
    setSelectedDay('Todos');
    setCategory('Todas');
    setQuery('');
  };

  const openAttendanceSheet = (classId: string) => {
    setAttendanceClassId(classId);
    setAttendeeQuery('');
    setAttendeeFilter('Todos');
    setInlineSaved(false);
  };

  const openCreateModal = () => {
    setEditingClass(null);
    setFormErrors({});
    setFormState({
      name: '',
      category: 'Spinning',
      trainerId: activeTrainers[0]?.id ?? 'tr-1',
      day: selectedDay === 'Todos' ? 'Vie' : selectedDay,
      startTime: '17:00',
      endTime: '17:50',
      room: 'Sala A',
      capacity: 16,
    });
    setEditorOpen(true);
  };

  const openEditModal = (cls: GymClass) => {
    setEditingClass(cls);
    setFormErrors({});
    setFormState({
      name: cls.name,
      category: cls.category,
      trainerId: cls.trainerId,
      day: cls.day,
      startTime: cls.startTime,
      endTime: cls.endTime,
      room: cls.room,
      capacity: cls.capacity,
    });
    setEditorOpen(true);
  };

  const validateClassForm = (): ClassFormErrors => {
    const errors: ClassFormErrors = {};
    if (!formState.name.trim()) {
      errors.name = 'Ingresa el nombre de la clase.';
    }
    if (!formState.room.trim()) {
      errors.room = 'Especifica la sala o estudio.';
    }
    if (!formState.startTime || !formState.endTime || formState.endTime <= formState.startTime) {
      errors.endTime = 'La hora de término debe ser posterior a la hora de inicio.';
    } else {
      const conflict = classes.find(
        (c) =>
          c.id !== editingClass?.id &&
          c.day === formState.day &&
          formState.startTime < c.endTime &&
          formState.endTime > c.startTime &&
          (c.trainerId === formState.trainerId ||
            c.room.trim().toLowerCase() === formState.room.trim().toLowerCase())
      );
      if (conflict) {
        errors.endTime = `Traslape de horario con «${conflict.name}» (${conflict.startTime}–${conflict.endTime}, ${conflict.room}).`;
      }
    }
    const minCap = editingClass ? Math.max(1, editingClass.attendees.length) : 1;
    if (!Number.isFinite(formState.capacity) || formState.capacity < minCap || formState.capacity > 60) {
      errors.capacity =
        editingClass && editingClass.attendees.length > 0
          ? `El cupo debe estar entre ${editingClass.attendees.length} (inscritos actuales) y 60.`
          : 'El cupo máximo debe estar entre 1 y 60 lugares.';
    }
    return errors;
  };

  const handleSaveClass = (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validateClassForm();
    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      if (errors.name) nameInputRef.current?.focus();
      else if (errors.room) roomInputRef.current?.focus();
      else if (errors.endTime) endTimeInputRef.current?.focus();
      else if (errors.capacity) capacityInputRef.current?.focus();
      return;
    }

    const selectedTrainer = trainers.find((t) => t.id === formState.trainerId);
    const payload = {
      name: formState.name.trim(),
      category: formState.category,
      trainerId: formState.trainerId,
      trainerName: selectedTrainer?.name ?? 'Sin asignar',
      day: formState.day,
      startTime: formState.startTime,
      endTime: formState.endTime,
      room: formState.room.trim(),
      capacity: Number(formState.capacity) || 15,
    };

    if (editingClass) {
      updateClass(editingClass.id, payload);
    } else {
      addClass(payload);
    }
    setEditorOpen(false);
  };

  const triggerInlineSaved = () => {
    setInlineSaved(true);
    if (inlineSavedTimerRef.current !== null) {
      window.clearTimeout(inlineSavedTimerRef.current);
    }
    inlineSavedTimerRef.current = window.setTimeout(() => {
      setInlineSaved(false);
    }, 2400);
  };

  const handleRealtimeToggle = (
    attendeeId: string,
    currentStatus: ReservationStatus,
    targetStatus: ReservationStatus
  ) => {
    if (!attendanceClass) return;
    const nextStatus: ReservationStatus =
      currentStatus === targetStatus ? 'Confirmada' : targetStatus;
    updateAttendance(attendanceClass.id, { [attendeeId]: nextStatus }, { silent: true });
    triggerInlineSaved();
  };

  const handleMarkAllAttended = () => {
    if (!attendanceClass || attendanceClass.attendees.length === 0) return;
    const all: Record<string, ReservationStatus> = {};
    attendanceClass.attendees.forEach((a) => {
      all[a.id] = 'Asistió';
    });
    updateAttendance(attendanceClass.id, all);
    triggerInlineSaved();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#D5DCF0] pb-4 sm:flex-row sm:items-center">
        <h1 className="font-display text-[28px] leading-tight font-semibold tracking-tight text-[#0B1026]">
          Clases y asistencia
        </h1>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-md bg-[#FFD60A] px-5 py-2 font-display text-sm font-bold text-[#0B1026] hover:bg-[#F2C900]"
        >
          <Plus className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
          Nueva clase
        </button>
      </div>

      <section className="fit-sheet">
        <div className="flex flex-col gap-3 border-b border-[#D5DCF0] px-5 py-3.5 xl:flex-row xl:items-center xl:justify-between">
          <div
            role="group"
            aria-label="Filtrar por día"
            className="inline-flex flex-wrap items-center gap-1"
          >
            {(['Todos', ...DAYS] as const).map((day) => {
              const active = selectedDay === day;
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedDay(day)}
                  className={`min-h-[44px] cursor-pointer rounded-md px-3 text-xs font-semibold ${
                    active
                      ? 'bg-[#2447FF] text-white'
                      : 'text-[#4E597B] hover:bg-[#F3F5FF] hover:text-[#0B1026]'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1 sm:w-64 sm:flex-none">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4E597B]"
                strokeWidth={1.85}
                aria-hidden="true"
              />
              <input
                name="classSearch"
                type="search"
                autoComplete="off"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar clase o entrenador…"
                aria-label="Buscar clase o entrenador"
                className="min-h-[44px] w-full rounded-md border border-[#C6D0EB] bg-white py-2 pr-3 pl-9 text-sm text-[#0B1026] placeholder:text-[#4E597B] outline-none focus:border-[#2447FF]"
              />
            </div>

            <select
              name="categoryFilter"
              aria-label="Filtrar por disciplina"
              value={category}
              onChange={(e) => setCategory(e.target.value as 'Todas' | ClassCategory)}
              className="min-h-[44px] cursor-pointer rounded-md border border-[#C6D0EB] bg-white px-3 py-2 text-xs font-semibold text-[#0B1026] outline-none focus:border-[#2447FF]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'Todas' ? 'Todas las disciplinas' : cat}
                </option>
              ))}
            </select>

            <div className="inline-flex overflow-hidden rounded-md border border-[#C6D0EB] bg-white">
              <button
                type="button"
                aria-pressed={viewMode === 'lista'}
                onClick={() => setViewMode('lista')}
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 px-3 text-xs font-semibold ${
                  viewMode === 'lista'
                    ? 'bg-[#2447FF] text-white'
                    : 'text-[#4E597B] hover:bg-[#F3F5FF] hover:text-[#0B1026]'
                }`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                Lista
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'calendario'}
                onClick={() => setViewMode('calendario')}
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 border-l border-[#C6D0EB] px-3 text-xs font-semibold ${
                  viewMode === 'calendario'
                    ? 'bg-[#2447FF] text-white'
                    : 'text-[#4E597B] hover:bg-[#F3F5FF] hover:text-[#0B1026]'
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                Calendario
              </button>
            </div>
          </div>
        </div>

        <div role="status" aria-live="polite" className="sr-only">
          {sortAnnouncement}
        </div>

        {viewMode === 'lista' ? (
          filteredClasses.length === 0 ? (
            <div className="p-5">
              <EmptyState
                title="No encontramos clases con este filtro"
                description="Prueba seleccionando otro día de la semana, disciplina o término de búsqueda."
                onReset={resetFilters}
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
                  Clases grupales programadas
                </caption>
                <thead>
                  <tr className="text-left">
                    <SortableHeader
                      label="Horario y clase"
                      field="schedule"
                      activeField={sortField}
                      direction={sortDir}
                      onSort={handleSort}
                      className="pr-4"
                    />
                    <SortableHeader
                      label="Entrenador"
                      field="trainer"
                      activeField={sortField}
                      direction={sortDir}
                      onSort={handleSort}
                      className="px-4"
                    />
                    <SortableHeader
                      label="Cupo"
                      field="occupancy"
                      activeField={sortField}
                      direction={sortDir}
                      onSort={handleSort}
                      className="px-4"
                    />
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
                  {filteredClasses.map((c) => {
                    const count = c.attendees.length;
                    const ratio = Math.min(1, count / c.capacity);
                    const spotsLeft = Math.max(0, c.capacity - count);
                    const isUrgent = spotsLeft <= 2;
                    const isFull = spotsLeft === 0;

                    return (
                      <tr key={c.id}>
                        <th scope="row" className="pr-4 text-left font-normal">
                          <span className="font-display font-semibold text-[#0B1026]">{c.name}</span>
                          <span className="block text-xs text-[#4E597B] tabular-nums">
                            <span className="font-semibold text-[#2447FF]">{c.day}</span> ·{' '}
                            {c.startTime}–{c.endTime} · {c.room}
                          </span>
                        </th>

                        <td className="px-4">
                          <div className="flex items-center gap-2.5">
                            <InitialsAvatar name={c.trainerName} size="sm" />
                            <span>{c.trainerName}</span>
                          </div>
                        </td>

                        <td className="px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="h-1.5 w-24 overflow-hidden rounded-xs bg-[#E8EDF8]">
                              <div
                                className={`h-full w-full origin-left ${
                                  isUrgent ? 'bg-[#F0239A]' : 'bg-[#2447FF]'
                                }`}
                                style={{ transform: `scaleX(${ratio})` }}
                              />
                            </div>
                            <span className="text-xs font-semibold text-[#0B1026] tabular-nums">
                              {count} / {c.capacity}
                            </span>
                          </div>
                        </td>

                        <td className="px-4">
                          {isFull ? (
                            <StatusBadge tone="danger">Cupo lleno</StatusBadge>
                          ) : isUrgent ? (
                            <StatusBadge tone="warning">
                              {spotsLeft === 1 ? 'Último lugar' : `Quedan ${spotsLeft}`}
                            </StatusBadge>
                          ) : (
                            <StatusBadge tone="success">Disponible</StatusBadge>
                          )}
                        </td>

                        <td className="pl-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openAttendanceSheet(c.id)}
                              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border border-[#2447FF]/30 bg-[#EEF2FF] px-3.5 py-2 text-xs font-semibold text-[#2447FF] hover:bg-[#2447FF] hover:text-white"
                            >
                              <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                              Pasar asistencia
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(c)}
                              aria-label={`Editar ${c.name}`}
                              title="Editar clase"
                              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md border border-[#D5DCF0] bg-white text-[#4E597B] hover:border-[#2447FF] hover:text-[#2447FF]"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingClass(c)}
                              aria-label={`Eliminar ${c.name}`}
                              title="Eliminar clase"
                              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md border border-[#D63B3B]/30 bg-[#FDECEC] text-[#A62424] hover:bg-[#D63B3B] hover:text-white"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
            {DAYS.map((day) => {
              const dayClasses = filteredClasses
                .filter((c) => c.day === day)
                .sort((a, b) => a.startTime.localeCompare(b.startTime));
              return (
                <div
                  key={day}
                  className="flex min-h-[240px] flex-col rounded-md border border-[#D5DCF0] bg-[#F7F9FF] p-3"
                >
                  <div className="mb-2.5 flex items-center justify-between border-b border-[#D5DCF0] pb-2">
                    <span className="font-display text-xs font-semibold text-[#0B1026]">{day}</span>
                    <span className="text-xs font-semibold text-[#2447FF] tabular-nums">
                      {dayClasses.length}
                    </span>
                  </div>
                  <div className="flex-1 space-y-2">
                    {dayClasses.length === 0 ? (
                      <p className="py-6 text-center text-xs text-[#4E597B]">Día libre</p>
                    ) : (
                      dayClasses.map((c) => {
                        const spotsLeft = Math.max(0, c.capacity - c.attendees.length);
                        const isUrgent = spotsLeft <= 2;
                        const ratio = Math.min(1, c.attendees.length / c.capacity);
                        return (
                          <div
                            key={c.id}
                            className="rounded-md border border-[#D5DCF0] bg-white p-3 hover:border-[#2447FF]"
                          >
                            <p className="text-xs font-semibold text-[#2447FF] tabular-nums">
                              {c.startTime}–{c.endTime}
                            </p>
                            <p className="mt-0.5 font-display text-sm font-semibold text-[#0B1026]">
                              {c.name}
                            </p>
                            <p className="mt-0.5 text-xs text-[#4E597B]">{c.trainerName}</p>
                            <div className="mt-2.5 flex items-center gap-2">
                              <div className="h-1.5 flex-1 overflow-hidden rounded-xs bg-[#E8EDF8]">
                                <div
                                  className={`h-full w-full origin-left ${
                                    isUrgent ? 'bg-[#F0239A]' : 'bg-[#2447FF]'
                                  }`}
                                  style={{ transform: `scaleX(${ratio})` }}
                                />
                              </div>
                              <span className="text-xs font-semibold text-[#0B1026] tabular-nums">
                                {c.attendees.length}/{c.capacity}
                              </span>
                            </div>
                            <div className="mt-3 flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openAttendanceSheet(c.id)}
                                className="min-h-[44px] flex-1 cursor-pointer rounded-md bg-[#EEF2FF] px-2.5 py-2 text-xs font-semibold text-[#2447FF] hover:bg-[#2447FF] hover:text-white"
                              >
                                Pasar lista
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(c)}
                                aria-label={`Editar ${c.name}`}
                                title="Editar clase"
                                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#D5DCF0] bg-white text-[#4E597B] hover:border-[#2447FF] hover:text-[#2447FF]"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingClass(c)}
                                aria-label={`Eliminar ${c.name}`}
                                title="Eliminar clase"
                                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#D63B3B]/30 bg-[#FDECEC] text-[#A62424] hover:bg-[#D63B3B] hover:text-white"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingClass ? 'Editar clase' : 'Nueva clase'}
      >
        <form onSubmit={handleSaveClass} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="cls-name" className="block text-xs font-semibold text-[#0B1026]">
                Nombre de la clase
              </label>
              <input
                ref={nameInputRef}
                id="cls-name"
                name="className"
                type="text"
                required
                autoComplete="off"
                aria-invalid={Boolean(formErrors.name)}
                aria-describedby={formErrors.name ? 'cls-name-error' : undefined}
                value={formState.name}
                onChange={(e) => {
                  setFormState({ ...formState, name: e.target.value });
                  if (formErrors.name) setFormErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="Ej. Spinning Power…"
                className="fit-field mt-1.5"
              />
              {formErrors.name && (
                <p id="cls-name-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                  {formErrors.name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="cls-cat" className="block text-xs font-semibold text-[#0B1026]">
                Disciplina
              </label>
              <select
                id="cls-cat"
                name="category"
                value={formState.category}
                onChange={(e) =>
                  setFormState({ ...formState, category: e.target.value as ClassCategory })
                }
                className="fit-field mt-1.5"
              >
                {CATEGORIES.filter((c) => c !== 'Todas').map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cls-trainer" className="block text-xs font-semibold text-[#0B1026]">
                Entrenador
              </label>
              <select
                id="cls-trainer"
                name="trainerId"
                value={formState.trainerId}
                onChange={(e) => setFormState({ ...formState, trainerId: e.target.value })}
                className="fit-field mt-1.5"
              >
                {activeTrainers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cls-day" className="block text-xs font-semibold text-[#0B1026]">
                Día
              </label>
              <select
                id="cls-day"
                name="day"
                value={formState.day}
                onChange={(e) => setFormState({ ...formState, day: e.target.value as DayOfWeek })}
                className="fit-field mt-1.5"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cls-room" className="block text-xs font-semibold text-[#0B1026]">
                Sala
              </label>
              <input
                ref={roomInputRef}
                id="cls-room"
                name="room"
                type="text"
                required
                autoComplete="off"
                aria-invalid={Boolean(formErrors.room)}
                aria-describedby={formErrors.room ? 'cls-room-error' : undefined}
                value={formState.room}
                onChange={(e) => {
                  setFormState({ ...formState, room: e.target.value });
                  if (formErrors.room) setFormErrors((prev) => ({ ...prev, room: undefined }));
                }}
                placeholder="Ej. Sala B…"
                className="fit-field mt-1.5"
              />
              {formErrors.room && (
                <p id="cls-room-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                  {formErrors.room}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="cls-start" className="block text-xs font-semibold text-[#0B1026]">
                Hora inicio
              </label>
              <input
                id="cls-start"
                name="startTime"
                type="time"
                required
                autoComplete="off"
                value={formState.startTime}
                onChange={(e) => {
                  setFormState({ ...formState, startTime: e.target.value });
                  if (formErrors.endTime) setFormErrors((prev) => ({ ...prev, endTime: undefined }));
                }}
                className="fit-field mt-1.5 tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="cls-end" className="block text-xs font-semibold text-[#0B1026]">
                Hora término
              </label>
              <input
                ref={endTimeInputRef}
                id="cls-end"
                name="endTime"
                type="time"
                required
                autoComplete="off"
                aria-invalid={Boolean(formErrors.endTime)}
                aria-describedby={formErrors.endTime ? 'cls-end-error' : undefined}
                value={formState.endTime}
                onChange={(e) => {
                  setFormState({ ...formState, endTime: e.target.value });
                  if (formErrors.endTime) setFormErrors((prev) => ({ ...prev, endTime: undefined }));
                }}
                className="fit-field mt-1.5 tabular-nums"
              />
              {formErrors.endTime && (
                <p id="cls-end-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                  {formErrors.endTime}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="cls-cap" className="block text-xs font-semibold text-[#0B1026]">
                Cupo máximo
                {editingClass && editingClass.attendees.length > 0 && (
                  <span className="ml-1.5 font-normal text-[#4E597B]">
                    (mínimo {editingClass.attendees.length} por reservas activas)
                  </span>
                )}
              </label>
              <input
                ref={capacityInputRef}
                id="cls-cap"
                name="capacity"
                type="number"
                min={editingClass ? Math.max(1, editingClass.attendees.length) : 1}
                max={60}
                required
                autoComplete="off"
                aria-invalid={Boolean(formErrors.capacity)}
                aria-describedby={formErrors.capacity ? 'cls-cap-error' : undefined}
                value={formState.capacity}
                onChange={(e) => {
                  setFormState({ ...formState, capacity: Number(e.target.value) });
                  if (formErrors.capacity) {
                    setFormErrors((prev) => ({ ...prev, capacity: undefined }));
                  }
                }}
                className="fit-field mt-1.5 tabular-nums"
              />
              {formErrors.capacity && (
                <p id="cls-cap-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                  {formErrors.capacity}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="min-h-[44px] cursor-pointer rounded-md border border-[#2447FF] bg-white px-4 py-2 text-sm font-semibold text-[#2447FF] hover:bg-[#EEF2FF]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-[#FFD60A] px-5 py-2 font-display text-sm font-bold text-[#0B1026] hover:bg-[#F2C900]"
            >
              {editingClass ? 'Guardar cambios' : 'Programar clase'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deletingClass)}
        onClose={() => setDeletingClass(null)}
        title="¿Eliminar esta clase?"
        subtitle="Se quitará del calendario semanal y se cancelarán las reservas activas."
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeletingClass(null)}
              className="min-h-[44px] cursor-pointer rounded-md border border-[#2447FF] bg-white px-4 py-2 text-sm font-semibold text-[#2447FF] hover:bg-[#EEF2FF]"
            >
              Conservar clase
            </button>
            <button
              type="button"
              onClick={() => {
                if (deletingClass) deleteClass(deletingClass.id);
                setDeletingClass(null);
              }}
              className="min-h-[44px] cursor-pointer rounded-md bg-[#D63B3B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#D63B3B]/90"
            >
              Sí, eliminar
            </button>
          </>
        }
      >
        {deletingClass && (
          <AlertBanner
            tone="danger"
            title={deletingClass.name}
            description={`${deletingClass.day} · ${deletingClass.startTime}–${deletingClass.endTime} · ${deletingClass.trainerName} (${deletingClass.attendees.length}/${deletingClass.capacity} inscritos)`}
          />
        )}
      </Modal>

      <Modal
        open={Boolean(attendanceClass)}
        onClose={() => setAttendanceClassId(null)}
        variant="drawer"
        title={attendanceClass ? `Lista · ${attendanceClass.name}` : 'Asistencia'}
        subtitle={
          attendanceClass
            ? `${attendanceClass.day} ${attendanceClass.startTime}–${attendanceClass.endTime} · ${attendanceClass.trainerName} · ${attendanceClass.room}`
            : undefined
        }
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <button
              type="button"
              disabled={!attendanceClass || attendanceClass.attendees.length === 0}
              onClick={handleMarkAllAttended}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border border-[#1B7F45]/35 bg-[#E6F6EC] px-3.5 py-2 text-xs font-semibold text-[#1B7F45] hover:bg-[#1B7F45] hover:text-white"
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              Todos asistieron
            </button>
            <button
              type="button"
              onClick={() => setAttendanceClassId(null)}
              className="min-h-[44px] cursor-pointer rounded-md bg-[#2447FF] px-5 py-2 font-display text-sm font-semibold text-white hover:bg-[#162DB8]"
            >
              Cerrar lista
            </button>
          </div>
        }
      >
        {attendanceClass && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 divide-x divide-[#D5DCF0] overflow-hidden rounded-md border border-[#D5DCF0] bg-[#F7F9FF]">
              <div className="p-3 text-center">
                <p className="font-display text-lg font-bold text-[#2447FF] tabular-nums">
                  {attendanceClass.attendees.length}/{attendanceClass.capacity}
                </p>
                <p className="text-xs font-medium text-[#4E597B]">Inscritos</p>
              </div>
              <div className="p-3 text-center">
                <p className="font-display text-lg font-bold text-[#1B7F45] tabular-nums">
                  {attendanceClass.attendees.filter((a) => a.status === 'Asistió').length}
                </p>
                <p className="text-xs font-medium text-[#1B7F45]">Asistió</p>
              </div>
              <div className="p-3 text-center">
                <p className="font-display text-lg font-bold text-[#A62424] tabular-nums">
                  {attendanceClass.attendees.filter((a) => a.status === 'Faltó').length}
                </p>
                <p className="text-xs font-medium text-[#A62424]">Faltó</p>
              </div>
            </div>

            <div
              role="status"
              aria-live="polite"
              className="flex min-h-[20px] items-center justify-between text-xs"
            >
              <span className="text-[#4E597B]">
                Clic nuevamente sobre un estado activo para regresar a Confirmada.
              </span>
              {inlineSaved && (
                <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#1B7F45]">
                  <Check className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
                  Guardado
                </span>
              )}
            </div>

            {attendanceClass.attendees.length > 0 && (
              <div className="space-y-2.5">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4E597B]"
                    strokeWidth={1.85}
                    aria-hidden="true"
                  />
                  <input
                    name="attendeeSearch"
                    type="search"
                    autoComplete="off"
                    value={attendeeQuery}
                    onChange={(e) => setAttendeeQuery(e.target.value)}
                    placeholder="Buscar asistente…"
                    aria-label="Buscar asistente en la lista"
                    className="fit-field pl-9"
                  />
                </div>

                <div
                  role="group"
                  aria-label="Filtrar asistentes por estado"
                  className="flex flex-wrap gap-1.5"
                >
                  {ATTENDEE_FILTERS.map((status) => {
                    const active = attendeeFilter === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setAttendeeFilter(status)}
                        className={`min-h-[44px] cursor-pointer rounded-md px-3 text-xs font-semibold ${
                          active
                            ? 'bg-[#2447FF] text-white'
                            : 'border border-[#D5DCF0] bg-white text-[#4E597B] hover:text-[#0B1026]'
                        }`}
                      >
                        {status}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {attendanceClass.attendees.length === 0 ? (
              <div className="rounded-md border border-[#D5DCF0] bg-[#F7F9FF] p-8 text-center text-sm text-[#4E597B]">
                Aún no hay reservas en esta clase.
              </div>
            ) : filteredAttendees.length === 0 ? (
              <div className="rounded-md border border-[#D5DCF0] bg-[#F7F9FF] p-6 text-center text-sm text-[#4E597B]">
                No hay asistentes que coincidan con el filtro actual.
              </div>
            ) : (
              <div className="divide-y divide-[#E8EDF8] rounded-md border border-[#D5DCF0] bg-white">
                {filteredAttendees.map((att) => (
                  <div
                    key={att.id}
                    className="flex min-h-[56px] items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-[#F3F5FF]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <InitialsAvatar name={att.memberName} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#0B1026]">
                          {att.memberName}
                        </p>
                        <p className="text-xs text-[#4E597B] tabular-nums">
                          Reservó {att.reservedAt} · {att.status}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleRealtimeToggle(att.id, att.status, 'Asistió')}
                        aria-pressed={att.status === 'Asistió'}
                        className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-md border px-3 py-1.5 text-xs font-semibold ${
                          att.status === 'Asistió'
                            ? 'border-[#1B7F45] bg-[#1B7F45] text-white'
                            : 'border-[#D5DCF0] bg-white text-[#0B1026]/80 hover:border-[#1B7F45] hover:text-[#1B7F45]'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
                        Asistió
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRealtimeToggle(att.id, att.status, 'Faltó')}
                        aria-pressed={att.status === 'Faltó'}
                        className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-md border px-3 py-1.5 text-xs font-semibold ${
                          att.status === 'Faltó'
                            ? 'border-[#D63B3B] bg-[#D63B3B] text-white'
                            : 'border-[#D5DCF0] bg-white text-[#0B1026]/80 hover:border-[#D63B3B] hover:text-[#A62424]'
                        }`}
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
                        Faltó
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
