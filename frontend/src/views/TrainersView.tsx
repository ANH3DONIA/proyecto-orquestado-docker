import React, { useId, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Send,
  UserX,
} from 'lucide-react';
import { AlertBanner } from '../components/ui/AlertBanner';
import { InitialsAvatar } from '../components/ui/InitialsAvatar';
import { Modal } from '../components/ui/Modal';
import { SortableHeader, type SortDirection } from '../components/ui/SortableHeader';
import { StatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/TableSkeleton';
import { useFitLink } from '../store/FitLinkContext';
import type { Trainer } from '../types/fitlink';

type TrainerSortField = 'name' | 'rate' | 'status';

const esCollator = new Intl.Collator('es-MX', { numeric: true, sensitivity: 'base' });

export function TrainersView() {
  const {
    trainers,
    classes,
    gymConfig,
    inviteTrainer,
    updateTrainer,
    deactivateTrainer,
    reactivateTrainer,
    pushToast,
  } = useFitLink();
  const tableCaptionId = useId();

  const [query, setQuery] = useState('');
  const [sortField, setSortField] = useState<TrainerSortField>('name');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [sortAnnouncement, setSortAnnouncement] = useState('');

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({
    name: '',
    email: '',
    specialty: 'Entrenamiento Funcional',
    rateMxn: 300,
  });
  const [inviteErrors, setInviteErrors] = useState<{
    name?: string;
    email?: string;
    specialty?: string;
    rateMxn?: string;
  }>({});

  const inviteNameRef = useRef<HTMLInputElement>(null);
  const inviteEmailRef = useRef<HTMLInputElement>(null);
  const inviteSpecRef = useRef<HTMLInputElement>(null);
  const inviteRateRef = useRef<HTMLInputElement>(null);

  const [editingTrainer, setEditingTrainer] = useState<Trainer | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    phone: '',
    specialty: '',
    rateMxn: 300,
    bio: '',
  });
  const [editErrors, setEditErrors] = useState<{
    name?: string;
    specialty?: string;
    rateMxn?: string;
  }>({});

  const editNameRef = useRef<HTMLInputElement>(null);
  const editSpecRef = useRef<HTMLInputElement>(null);
  const editRateRef = useRef<HTMLInputElement>(null);

  const [selectedTrainerId, setSelectedTrainerId] = useState<string | null>(null);
  const [deactivatingTrainer, setDeactivatingTrainer] = useState<Trainer | null>(null);

  const selectedTrainer = trainers.find((t) => t.id === selectedTrainerId) ?? null;

  const activeCount = trainers.filter((t) => t.accountStatus === 'Activo').length;
  const linkedActiveCount = trainers.filter(
    (t) => t.accountStatus === 'Activo' && t.payoutConnected
  ).length;
  const pendingInvitesCount = trainers.filter((t) =>
    t.accountStatus.includes('Invitación')
  ).length;

  const handleSort = (field: TrainerSortField) => {
    const nextDir: SortDirection =
      sortField === field ? (sortDir === 'asc' ? 'desc' : 'asc') : 'asc';
    setSortField(field);
    setSortDir(nextDir);
    const labelMap: Record<TrainerSortField, string> = {
      name: 'Entrenador',
      rate: 'Especialidad y tarifa',
      status: 'Estado',
    };
    setSortAnnouncement(
      `Directorio de entrenadores ordenado por ${labelMap[field]} en orden ${nextDir === 'asc' ? 'ascendente' : 'descendente'}.`
    );
  };

  const filteredTrainers = useMemo(() => {
    const filtered = trainers.filter(
      (t) =>
        !query.trim() ||
        t.name.toLowerCase().includes(query.toLowerCase()) ||
        t.specialty.toLowerCase().includes(query.toLowerCase()) ||
        t.email.toLowerCase().includes(query.toLowerCase())
    );

    return filtered.sort((a, b) => {
      const mult = sortDir === 'asc' ? 1 : -1;
      if (sortField === 'name') return esCollator.compare(a.name, b.name) * mult;
      if (sortField === 'rate') return (a.rateMxn - b.rateMxn) * mult;
      return esCollator.compare(a.accountStatus, b.accountStatus) * mult;
    });
  }, [trainers, query, sortField, sortDir]);

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: typeof inviteErrors = {};
    if (!inviteForm.name.trim()) {
      errors.name = 'Ingresa el nombre completo del entrenador.';
    }
    const emailVal = inviteForm.email.trim();
    if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      errors.email = 'Ingresa un correo electrónico válido.';
    }
    if (!inviteForm.specialty.trim()) {
      errors.specialty = 'Indica la especialidad principal.';
    }
    if (!Number.isFinite(Number(inviteForm.rateMxn)) || Number(inviteForm.rateMxn) < 50) {
      errors.rateMxn = 'La tarifa mínima por sesión es de $50 MXN.';
    }

    if (Object.keys(errors).length > 0) {
      setInviteErrors(errors);
      if (errors.name) inviteNameRef.current?.focus();
      else if (errors.email) inviteEmailRef.current?.focus();
      else if (errors.specialty) inviteSpecRef.current?.focus();
      else if (errors.rateMxn) inviteRateRef.current?.focus();
      return;
    }

    setInviteErrors({});
    inviteTrainer({
      name: inviteForm.name.trim(),
      email: emailVal,
      specialty: inviteForm.specialty.trim(),
      rateMxn: Number(inviteForm.rateMxn),
    });
    setInviteForm({ name: '', email: '', specialty: 'Entrenamiento Funcional', rateMxn: 300 });
    setInviteOpen(false);
  };

  const openEditModal = (t: Trainer) => {
    setEditingTrainer(t);
    setEditErrors({});
    setEditForm({
      name: t.name,
      phone: t.phone,
      specialty: t.specialty,
      rateMxn: t.rateMxn,
      bio: t.bio,
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTrainer) return;
    const errors: typeof editErrors = {};
    if (!editForm.name.trim()) {
      errors.name = 'Ingresa el nombre del entrenador.';
    }
    if (!editForm.specialty.trim()) {
      errors.specialty = 'Indica la especialidad principal.';
    }
    if (!Number.isFinite(Number(editForm.rateMxn)) || Number(editForm.rateMxn) < 50) {
      errors.rateMxn = 'La tarifa mínima por sesión es de $50 MXN.';
    }

    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      if (errors.name) editNameRef.current?.focus();
      else if (errors.specialty) editSpecRef.current?.focus();
      else if (errors.rateMxn) editRateRef.current?.focus();
      return;
    }

    setEditErrors({});
    updateTrainer(editingTrainer.id, {
      name: editForm.name.trim(),
      phone: editForm.phone.trim(),
      specialty: editForm.specialty.trim(),
      rateMxn: Number(editForm.rateMxn),
      bio: editForm.bio.trim(),
    });
    setEditingTrainer(null);
  };

  const handleResendInvitation = (trainer: Trainer) => {
    pushToast({
      type: 'info',
      title: 'Invitación reenviada',
      description: `Se envió un nuevo enlace de activación a ${trainer.email} (vigencia 48 h).`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#D5DCF0] pb-4 sm:flex-row sm:items-center">
        <h1 className="font-display text-[28px] leading-tight font-semibold tracking-tight text-[#0B1026]">
          Entrenadores
        </h1>

        <button
          type="button"
          onClick={() => {
            setInviteErrors({});
            setInviteOpen(true);
          }}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-md bg-[#FFD60A] px-5 py-2 font-display text-sm font-bold text-[#0B1026] hover:bg-[#F2C900]"
        >
          <Plus className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
          Invitar entrenador
        </button>
      </div>

      <section aria-label="Resumen de entrenadores" className="fit-kpi-strip">
        <div className="grid grid-cols-1 divide-y divide-[#D5DCF0] md:grid-cols-3 md:divide-x md:divide-y-0">
          <div className="p-5">
            <p className="text-xs font-medium text-[#4E597B]">Entrenadores activos</p>
            <p className="mt-2 font-display text-[40px] leading-none font-bold text-[#2447FF] tabular-nums">
              {activeCount}
            </p>
            <p className="mt-2 text-xs text-[#4E597B]">{classes.length} clases asignadas</p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-[#4E597B]">Cuentas vinculadas</p>
            <p className="mt-2 font-display text-[40px] leading-none font-bold text-[#0B1026] tabular-nums">
              {linkedActiveCount} / {activeCount}
            </p>
            <p className="mt-2 text-xs text-[#4E597B]">Activos listos para cobros 1-a-1</p>
          </div>

          <div className="p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#4E597B]">Invitaciones pendientes</p>
              {pendingInvitesCount > 0 && <StatusBadge tone="magenta">Por activar</StatusBadge>}
            </div>
            <p className="mt-2 font-display text-[40px] leading-none font-bold text-[#0B1026] tabular-nums">
              {pendingInvitesCount}
            </p>
            <p className="mt-2 text-xs text-[#4E597B]">Vigencia de enlace: 48 horas</p>
          </div>
        </div>
      </section>

      <section className="fit-sheet">
        <div role="status" aria-live="polite" className="sr-only">
          {sortAnnouncement}
        </div>

        <div className="flex flex-col justify-between gap-3 border-b border-[#D5DCF0] px-5 py-3.5 sm:flex-row sm:items-center">
          <h2 id={tableCaptionId} className="font-display text-base font-semibold text-[#0B1026]">
            Directorio ({filteredTrainers.length})
          </h2>

          <div className="relative sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#4E597B]"
              aria-hidden="true"
            />
            <input
              name="trainerSearch"
              type="search"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar entrenador…"
              aria-label="Buscar entrenador"
              className="min-h-[44px] w-full rounded-md border border-[#C6D0EB] bg-white py-2 pr-3 pl-9 text-sm text-[#0B1026] placeholder:text-[#4E597B] outline-none focus:border-[#2447FF]"
            />
          </div>
        </div>

        {filteredTrainers.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No encontramos entrenadores con este criterio"
              description="Limpia la búsqueda o invita a un nuevo entrenador al equipo."
              onReset={() => setQuery('')}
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
                Directorio de entrenadores, especialidad, tarifa 1-a-1, cuenta de cobros y estado
              </caption>
              <thead>
                <tr className="text-left">
                  <SortableHeader
                    label="Entrenador"
                    field="name"
                    activeField={sortField}
                    direction={sortDir}
                    onSort={handleSort}
                    className="pr-4"
                  />
                  <SortableHeader
                    label="Especialidad y tarifa"
                    field="rate"
                    activeField={sortField}
                    direction={sortDir}
                    onSort={handleSort}
                    className="px-4"
                  />
                  <th scope="col" className="px-4">
                    Cuenta de cobros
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
                {filteredTrainers.map((t) => {
                  const assignedClasses = classes.filter((c) => c.trainerId === t.id).length;
                  const isPendingInvite = t.accountStatus.includes('Invitación');
                  const isInactive = t.accountStatus === 'Inactivo';
                  return (
                    <tr key={t.id}>
                      <th scope="row" className="pr-4 text-left font-normal">
                        <div className="flex items-center gap-2.5">
                          <InitialsAvatar name={t.name} size="sm" />
                          <div>
                            <span className="font-medium text-[#0B1026]">{t.name}</span>
                            <span className="block text-xs text-[#4E597B]">{t.email}</span>
                          </div>
                        </div>
                      </th>
                      <td className="px-4">
                        <p className="text-[#0B1026]">{t.specialty}</p>
                        <p className="text-xs text-[#4E597B] tabular-nums">
                          <span className="font-semibold text-[#0B1026]">${t.rateMxn} MXN</span> /
                          sesión · {assignedClasses} {assignedClasses === 1 ? 'clase' : 'clases'}
                        </p>
                      </td>
                      <td className="px-4">
                        {t.payoutConnected ? (
                          <StatusBadge tone="success">Vinculada</StatusBadge>
                        ) : t.accountStatus === 'Activo' ? (
                          <StatusBadge tone="warning">Pendiente</StatusBadge>
                        ) : (
                          <StatusBadge tone="neutral">Sin vincular</StatusBadge>
                        )}
                      </td>
                      <td className="px-4">
                        {t.accountStatus === 'Activo' ? (
                          <StatusBadge tone="success">Activo</StatusBadge>
                        ) : isPendingInvite ? (
                          <StatusBadge tone="warning">Invitación enviada (48 h)</StatusBadge>
                        ) : (
                          <StatusBadge tone="danger">Inactivo</StatusBadge>
                        )}
                      </td>
                      <td className="pl-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedTrainerId(t.id)}
                            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border border-[#2447FF]/30 bg-[#EEF2FF] px-3 py-1.5 text-xs font-semibold text-[#2447FF] hover:bg-[#2447FF] hover:text-white"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Perfil
                          </button>

                          {isPendingInvite && (
                            <button
                              type="button"
                              onClick={() => handleResendInvitation(t)}
                              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border border-[#D5DCF0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1026] hover:border-[#2447FF] hover:text-[#2447FF]"
                            >
                              <Send className="h-3.5 w-3.5" aria-hidden="true" />
                              Reenviar
                            </button>
                          )}

                          {isInactive && (
                            <button
                              type="button"
                              onClick={() => reactivateTrainer(t.id)}
                              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border border-[#1B7F45]/35 bg-[#E6F6EC] px-3 py-1.5 text-xs font-semibold text-[#1B7F45] hover:bg-[#1B7F45] hover:text-white"
                            >
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              Reactivar
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => openEditModal(t)}
                            aria-label={`Editar a ${t.name}`}
                            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md border border-[#D5DCF0] bg-white text-[#4E597B] hover:border-[#2447FF] hover:text-[#2447FF]"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>

                          {!isInactive && (
                            <button
                              type="button"
                              onClick={() => setDeactivatingTrainer(t)}
                              aria-label={`Dar de baja a ${t.name}`}
                              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-md border border-[#D63B3B]/30 bg-[#FDECEC] text-[#A62424] hover:bg-[#D63B3B] hover:text-white"
                            >
                              <UserX className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invitar entrenador"
        subtitle="Recibirá un correo con enlace de activación válido por 48 horas."
      >
        <form onSubmit={handleInviteSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="tr-name" className="block text-xs font-semibold text-[#0B1026]">
              Nombre completo
            </label>
            <input
              ref={inviteNameRef}
              id="tr-name"
              name="trainerName"
              type="text"
              required
              autoComplete="off"
              aria-invalid={Boolean(inviteErrors.name)}
              aria-describedby={inviteErrors.name ? 'tr-name-error' : undefined}
              value={inviteForm.name}
              onChange={(e) => {
                setInviteForm({ ...inviteForm, name: e.target.value });
                if (inviteErrors.name) setInviteErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="Ej. Daniel Ortiz…"
              className="fit-field mt-1.5"
            />
            {inviteErrors.name && (
              <p id="tr-name-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                {inviteErrors.name}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="tr-email" className="block text-xs font-semibold text-[#0B1026]">
              Correo electrónico
            </label>
            <input
              ref={inviteEmailRef}
              id="tr-email"
              name="trainerEmail"
              type="email"
              required
              autoComplete="off"
              spellCheck={false}
              aria-invalid={Boolean(inviteErrors.email)}
              aria-describedby={inviteErrors.email ? 'tr-email-error' : undefined}
              value={inviteForm.email}
              onChange={(e) => {
                setInviteForm({ ...inviteForm, email: e.target.value });
                if (inviteErrors.email) setInviteErrors((prev) => ({ ...prev, email: undefined }));
              }}
              placeholder="entrenador@fitlinkgym.mx…"
              className="fit-field mt-1.5"
            />
            {inviteErrors.email && (
              <p id="tr-email-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                {inviteErrors.email}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tr-spec" className="block text-xs font-semibold text-[#0B1026]">
                Especialidad
              </label>
              <input
                ref={inviteSpecRef}
                id="tr-spec"
                name="specialty"
                type="text"
                required
                autoComplete="off"
                aria-invalid={Boolean(inviteErrors.specialty)}
                aria-describedby={inviteErrors.specialty ? 'tr-spec-error' : undefined}
                value={inviteForm.specialty}
                onChange={(e) => {
                  setInviteForm({ ...inviteForm, specialty: e.target.value });
                  if (inviteErrors.specialty)
                    setInviteErrors((prev) => ({ ...prev, specialty: undefined }));
                }}
                className="fit-field mt-1.5"
              />
              {inviteErrors.specialty && (
                <p id="tr-spec-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                  {inviteErrors.specialty}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="tr-rate" className="block text-xs font-semibold text-[#0B1026]">
                Tarifa (MXN)
              </label>
              <input
                ref={inviteRateRef}
                id="tr-rate"
                name="rateMxn"
                type="number"
                min={50}
                required
                autoComplete="off"
                aria-invalid={Boolean(inviteErrors.rateMxn)}
                aria-describedby={inviteErrors.rateMxn ? 'tr-rate-error' : undefined}
                value={inviteForm.rateMxn}
                onChange={(e) => {
                  setInviteForm({ ...inviteForm, rateMxn: Number(e.target.value) });
                  if (inviteErrors.rateMxn)
                    setInviteErrors((prev) => ({ ...prev, rateMxn: undefined }));
                }}
                className="fit-field mt-1.5 tabular-nums"
              />
              {inviteErrors.rateMxn && (
                <p id="tr-rate-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                  {inviteErrors.rateMxn}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3">
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="min-h-[44px] cursor-pointer rounded-md border border-[#2447FF] bg-white px-4 py-2 text-sm font-semibold text-[#2447FF] hover:bg-[#EEF2FF]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-[#FFD60A] px-5 py-2 font-display text-sm font-bold text-[#0B1026] hover:bg-[#F2C900]"
            >
              Enviar invitación
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editingTrainer)}
        onClose={() => setEditingTrainer(null)}
        title="Editar entrenador"
      >
        <form onSubmit={handleEditSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ed-tr-name" className="block text-xs font-semibold text-[#0B1026]">
                Nombre
              </label>
              <input
                ref={editNameRef}
                id="ed-tr-name"
                name="trainerName"
                type="text"
                required
                autoComplete="off"
                aria-invalid={Boolean(editErrors.name)}
                aria-describedby={editErrors.name ? 'ed-tr-name-error' : undefined}
                value={editForm.name}
                onChange={(e) => {
                  setEditForm({ ...editForm, name: e.target.value });
                  if (editErrors.name) setEditErrors((prev) => ({ ...prev, name: undefined }));
                }}
                className="fit-field mt-1.5"
              />
              {editErrors.name && (
                <p id="ed-tr-name-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                  {editErrors.name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="ed-tr-phone" className="block text-xs font-semibold text-[#0B1026]">
                Teléfono
              </label>
              <input
                id="ed-tr-phone"
                name="trainerPhone"
                type="tel"
                autoComplete="off"
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                className="fit-field mt-1.5"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ed-tr-spec" className="block text-xs font-semibold text-[#0B1026]">
                Especialidad
              </label>
              <input
                ref={editSpecRef}
                id="ed-tr-spec"
                name="specialty"
                type="text"
                required
                autoComplete="off"
                aria-invalid={Boolean(editErrors.specialty)}
                aria-describedby={editErrors.specialty ? 'ed-tr-spec-error' : undefined}
                value={editForm.specialty}
                onChange={(e) => {
                  setEditForm({ ...editForm, specialty: e.target.value });
                  if (editErrors.specialty)
                    setEditErrors((prev) => ({ ...prev, specialty: undefined }));
                }}
                className="fit-field mt-1.5"
              />
              {editErrors.specialty && (
                <p id="ed-tr-spec-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                  {editErrors.specialty}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="ed-tr-rate" className="block text-xs font-semibold text-[#0B1026]">
                Tarifa 1-a-1 (MXN)
              </label>
              <input
                ref={editRateRef}
                id="ed-tr-rate"
                name="rateMxn"
                type="number"
                min={50}
                required
                autoComplete="off"
                aria-invalid={Boolean(editErrors.rateMxn)}
                aria-describedby={editErrors.rateMxn ? 'ed-tr-rate-error' : undefined}
                value={editForm.rateMxn}
                onChange={(e) => {
                  setEditForm({ ...editForm, rateMxn: Number(e.target.value) });
                  if (editErrors.rateMxn)
                    setEditErrors((prev) => ({ ...prev, rateMxn: undefined }));
                }}
                className="fit-field mt-1.5 tabular-nums"
              />
              {editErrors.rateMxn && (
                <p id="ed-tr-rate-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                  {editErrors.rateMxn}
                </p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="ed-tr-bio" className="block text-xs font-semibold text-[#0B1026]">
              Biografía
            </label>
            <textarea
              id="ed-tr-bio"
              name="bio"
              rows={3}
              autoComplete="off"
              value={editForm.bio}
              onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
              className="fit-field mt-1.5 py-2.5"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3">
            <button
              type="button"
              onClick={() => setEditingTrainer(null)}
              className="min-h-[44px] cursor-pointer rounded-md border border-[#2447FF] bg-white px-4 py-2 text-sm font-semibold text-[#2447FF] hover:bg-[#EEF2FF]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md bg-[#FFD60A] px-5 py-2 font-display text-sm font-bold text-[#0B1026] hover:bg-[#F2C900]"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(selectedTrainer)}
        onClose={() => setSelectedTrainerId(null)}
        variant="drawer"
        title={selectedTrainer?.name ?? 'Perfil'}
        subtitle={
          selectedTrainer ? `${selectedTrainer.specialty} · ${selectedTrainer.email}` : undefined
        }
      >
        {selectedTrainer && (
          <div className="space-y-5">
            <div className="fit-counter-console p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-white/80">Cuenta de cobros</span>
                <StatusBadge tone={selectedTrainer.payoutConnected ? 'success' : 'warning'}>
                  {selectedTrainer.payoutConnected ? 'Vinculada' : 'Pendiente'}
                </StatusBadge>
              </div>
              <p className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
                ${selectedTrainer.rateMxn} MXN{' '}
                <span className="text-xs font-normal text-white/80">/ sesión</span>
              </p>
              <p className="mt-1 text-xs font-medium text-[#F3F5FF] tabular-nums">
                ${Math.round(selectedTrainer.rateMxn * (1 - gymConfig.commissionPercent / 100))}{' '}
                entrenador · $
                {Math.round((selectedTrainer.rateMxn * gymConfig.commissionPercent) / 100)} gimnasio
                ({gymConfig.commissionPercent}%)
              </p>
              <p className="mt-3 text-xs leading-relaxed text-white/85">
                {selectedTrainer.bio}
              </p>
            </div>

            {!selectedTrainer.payoutConnected && (
              <AlertBanner
                tone="info"
                title="Vinculación desde la app del entrenador"
                description="El entrenador conecta su cuenta bancaria en Stripe Connect desde su app móvil; una vez activa, podrá publicar horarios 1-a-1 y recibir el 90% automático."
              />
            )}

            <div>
              <h3 className="font-display text-sm font-semibold text-[#0B1026]">
                Disponibilidad 1-a-1
              </h3>
              {selectedTrainer.availability.length === 0 ? (
                <p className="mt-2 rounded-md border border-[#D5DCF0] bg-[#F7F9FF] p-4 text-xs text-[#4E597B]">
                  {selectedTrainer.payoutConnected
                    ? 'Aún no ha publicado horarios.'
                    : 'Disponible en cuanto complete la vinculación de su cuenta de cobros.'}
                </p>
              ) : (
                <div className="mt-2 space-y-2">
                  {selectedTrainer.availability.map((av) => (
                    <div
                      key={av.id}
                      className="flex items-center justify-between rounded-md border border-[#D5DCF0] bg-[#F7F9FF] px-4 py-3 text-xs"
                    >
                      <span className="flex items-center gap-2 font-semibold text-[#0B1026]">
                        <Clock className="h-3.5 w-3.5 text-[#2447FF]" aria-hidden="true" />
                        {av.days}
                      </span>
                      <span className="font-semibold text-[#2447FF] tabular-nums">{av.hours}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-[#0B1026]">
                Sesiones individuales
              </h3>
              <div className="mt-2 divide-y divide-[#E8EDF8] rounded-md border border-[#D5DCF0]">
                {selectedTrainer.sessions.length === 0 ? (
                  <p className="p-4 text-xs text-[#4E597B]">Sin sesiones registradas.</p>
                ) : (
                  selectedTrainer.sessions.map((ses) => (
                    <div
                      key={ses.id}
                      className="flex items-center justify-between gap-2 px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-[#0B1026]">{ses.memberName}</p>
                        <p className="text-xs text-[#4E597B]">
                          {ses.date} · {ses.time}
                        </p>
                      </div>
                      <StatusBadge
                        tone={
                          ses.status === 'Confirmada'
                            ? 'success'
                            : ses.status === 'Pendiente'
                              ? 'warning'
                              : ses.status === 'Aceptada'
                                ? 'info'
                                : 'danger'
                        }
                      >
                        {ses.status}
                      </StatusBadge>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div>
              <h3 className="font-display text-sm font-semibold text-[#0B1026]">
                Transferencias recibidas
              </h3>
              <div className="mt-2 divide-y divide-[#E8EDF8] rounded-md border border-[#D5DCF0]">
                {selectedTrainer.transfers.length === 0 ? (
                  <p className="p-4 text-xs text-[#4E597B]">Sin transferencias aún.</p>
                ) : (
                  selectedTrainer.transfers.map((trf) => (
                    <div
                      key={trf.id}
                      className="flex items-center justify-between gap-2 px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-[#0B1026]">{trf.concept}</p>
                        <p className="text-xs text-[#4E597B] tabular-nums">
                          {trf.date} · ${trf.grossMxn} (-${trf.commissionMxn} gimnasio)
                        </p>
                      </div>
                      <div className="text-right">
                        <p
                          className={`text-xs font-bold tabular-nums ${
                            trf.status === 'Transferido' ? 'text-[#1B7F45]' : 'text-[#A62424]'
                          }`}
                        >
                          {trf.status === 'Transferido' ? '+' : '-'}${trf.netMxn} MXN
                        </p>
                        <span className="text-xs text-[#4E597B]">{trf.status}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(deactivatingTrainer)}
        onClose={() => setDeactivatingTrainer(null)}
        title="¿Dar de baja al entrenador?"
        subtitle="Pasará a estado inactivo y no podrá recibir nuevas solicitudes."
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeactivatingTrainer(null)}
              className="min-h-[44px] cursor-pointer rounded-md border border-[#2447FF] bg-white px-4 py-2 text-sm font-semibold text-[#2447FF] hover:bg-[#EEF2FF]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                if (deactivatingTrainer) deactivateTrainer(deactivatingTrainer.id);
                setDeactivatingTrainer(null);
              }}
              className="min-h-[44px] cursor-pointer rounded-md bg-[#D63B3B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#D63B3B]/90"
            >
              Confirmar baja
            </button>
          </>
        }
      >
        {deactivatingTrainer && (
          <AlertBanner
            tone="danger"
            title={deactivatingTrainer.name}
            description={`${deactivatingTrainer.specialty} · Podrás reactivarlo desde el directorio cuando sea necesario.`}
          />
        )}
      </Modal>
    </div>
  );
}
