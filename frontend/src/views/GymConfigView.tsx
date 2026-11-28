import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Save } from 'lucide-react';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useFitLink } from '../store/FitLinkContext';
import type { GymConfig } from '../types/fitlink';

interface GymConfigViewProps {
  onDirtyChange?: (dirty: boolean) => void;
}

interface GymFormErrors {
  name?: string;
  address?: string;
  city?: string;
  phone?: string;
  email?: string;
  schedule: Record<number, string>;
}

export function GymConfigView({ onDirtyChange }: GymConfigViewProps = {}) {
  const { gymConfig, updateGymConfig } = useFitLink();
  const [draft, setDraft] = useState<GymConfig>(gymConfig);
  const [errors, setErrors] = useState<GymFormErrors>({ schedule: {} });

  const nameRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);
  const cityRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const closeTimeRefs = useRef<Record<number, HTMLInputElement | null>>({});

  useEffect(() => {
    setDraft(gymConfig);
    setErrors({ schedule: {} });
  }, [gymConfig]);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(gymConfig),
    [draft, gymConfig]
  );

  useEffect(() => {
    onDirtyChange?.(isDirty);
    return () => onDirtyChange?.(false);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const handleDayToggle = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      schedule: prev.schedule.map((d, i) => (i === idx ? { ...d, open: !d.open } : d)),
    }));
    setErrors((prev) => {
      if (!prev.schedule[idx]) return prev;
      const nextSchedule = { ...prev.schedule };
      delete nextSchedule[idx];
      return { ...prev, schedule: nextSchedule };
    });
  };

  const handleDayTime = (idx: number, field: 'openTime' | 'closeTime', value: string) => {
    setDraft((prev) => ({
      ...prev,
      schedule: prev.schedule.map((d, i) => (i === idx ? { ...d, [field]: value } : d)),
    }));
    setErrors((prev) => {
      if (!prev.schedule[idx]) return prev;
      const nextSchedule = { ...prev.schedule };
      delete nextSchedule[idx];
      return { ...prev, schedule: nextSchedule };
    });
  };

  const validate = (): GymFormErrors => {
    const next: GymFormErrors = { schedule: {} };
    if (!draft.name.trim()) next.name = 'Ingresa el nombre del gimnasio.';
    if (!draft.address.trim()) next.address = 'Ingresa la dirección del gimnasio.';
    if (!draft.city.trim()) next.city = 'Ingresa la ciudad y el estado.';
    if (!draft.phone.trim()) next.phone = 'Ingresa un teléfono de contacto.';
    if (!draft.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
      next.email = 'Ingresa un correo electrónico válido.';
    }

    draft.schedule.forEach((row, idx) => {
      if (row.open && (!row.openTime || !row.closeTime || row.closeTime <= row.openTime)) {
        next.schedule[idx] = `La hora de cierre de ${row.day} debe ser posterior a la apertura.`;
      }
    });

    return next;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validate();
    setErrors(validation);

    const scheduleErrorIndices = Object.keys(validation.schedule).map(Number);
    const hasErrors =
      Boolean(
        validation.name ||
          validation.address ||
          validation.city ||
          validation.phone ||
          validation.email
      ) || scheduleErrorIndices.length > 0;

    if (hasErrors) {
      if (validation.name) nameRef.current?.focus();
      else if (validation.address) addressRef.current?.focus();
      else if (validation.city) cityRef.current?.focus();
      else if (validation.phone) phoneRef.current?.focus();
      else if (validation.email) emailRef.current?.focus();
      else if (scheduleErrorIndices.length > 0) {
        closeTimeRefs.current[scheduleErrorIndices[0]]?.focus();
      }
      return;
    }

    updateGymConfig({
      ...draft,
      name: draft.name.trim(),
      address: draft.address.trim(),
      city: draft.city.trim(),
      phone: draft.phone.trim(),
      email: draft.email.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#D5DCF0] pb-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-[28px] leading-tight font-semibold tracking-tight text-[#0B1026]">
            Gimnasio
          </h1>
          {isDirty && <StatusBadge tone="warning">Cambios sin guardar</StatusBadge>}
        </div>

        <button
          type="submit"
          disabled={!isDirty}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-md bg-[#FFD60A] px-5 py-2 font-display text-sm font-bold text-[#0B1026] hover:bg-[#F2C900]"
        >
          <Save className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          Guardar cambios
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="fit-sheet xl:col-span-6">
          <div className="border-b border-[#D5DCF0] px-5 py-3.5">
            <h2 className="font-display text-base font-semibold text-[#0B1026]">Datos generales</h2>
          </div>

          <div className="space-y-4 p-5">
            <div>
              <label htmlFor="gym-name" className="block text-xs font-semibold text-[#0B1026]">
                Nombre del gimnasio
              </label>
              <input
                ref={nameRef}
                id="gym-name"
                name="gymName"
                type="text"
                required
                autoComplete="off"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'gym-name-error' : undefined}
                value={draft.name}
                onChange={(e) => {
                  setDraft({ ...draft, name: e.target.value });
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                className="fit-field mt-1.5"
              />
              {errors.name && (
                <p id="gym-name-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="gym-addr" className="block text-xs font-semibold text-[#0B1026]">
                Dirección
              </label>
              <input
                ref={addressRef}
                id="gym-addr"
                name="address"
                type="text"
                required
                autoComplete="off"
                aria-invalid={Boolean(errors.address)}
                aria-describedby={errors.address ? 'gym-addr-error' : undefined}
                value={draft.address}
                onChange={(e) => {
                  setDraft({ ...draft, address: e.target.value });
                  if (errors.address) setErrors((prev) => ({ ...prev, address: undefined }));
                }}
                className="fit-field mt-1.5"
              />
              {errors.address && (
                <p id="gym-addr-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                  {errors.address}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="gym-city" className="block text-xs font-semibold text-[#0B1026]">
                Ciudad y estado
              </label>
              <input
                ref={cityRef}
                id="gym-city"
                name="city"
                type="text"
                required
                autoComplete="off"
                aria-invalid={Boolean(errors.city)}
                aria-describedby={errors.city ? 'gym-city-error' : undefined}
                value={draft.city}
                onChange={(e) => {
                  setDraft({ ...draft, city: e.target.value });
                  if (errors.city) setErrors((prev) => ({ ...prev, city: undefined }));
                }}
                className="fit-field mt-1.5"
              />
              {errors.city && (
                <p id="gym-city-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                  {errors.city}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="gym-phone" className="block text-xs font-semibold text-[#0B1026]">
                  Teléfono
                </label>
                <input
                  ref={phoneRef}
                  id="gym-phone"
                  name="gymPhone"
                  type="tel"
                  autoComplete="off"
                  required
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? 'gym-phone-error' : undefined}
                  value={draft.phone}
                  onChange={(e) => {
                    setDraft({ ...draft, phone: e.target.value });
                    if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                  }}
                  className="fit-field mt-1.5"
                />
                {errors.phone && (
                  <p id="gym-phone-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                    {errors.phone}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="gym-email" className="block text-xs font-semibold text-[#0B1026]">
                  Correo de contacto
                </label>
                <input
                  ref={emailRef}
                  id="gym-email"
                  name="gymEmail"
                  type="email"
                  autoComplete="off"
                  required
                  spellCheck={false}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'gym-email-error' : undefined}
                  value={draft.email}
                  onChange={(e) => {
                    setDraft({ ...draft, email: e.target.value });
                    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  className="fit-field mt-1.5"
                />
                {errors.email && (
                  <p id="gym-email-error" role="alert" className="mt-1 text-xs font-medium text-[#A62424]">
                    {errors.email}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="fit-sheet xl:col-span-6">
          <div className="border-b border-[#D5DCF0] px-5 py-3.5">
            <h2 className="font-display text-base font-semibold text-[#0B1026]">
              Horarios de atención
            </h2>
          </div>

          <div className="divide-y divide-[#E8EDF8] px-5 py-2">
            {draft.schedule.map((row, idx) => {
              const rowError = errors.schedule[idx];
              const rowErrorId = `gym-schedule-error-${idx}`;
              return (
                <div key={row.day} className="py-2">
                  <div className="flex min-h-[48px] flex-wrap items-center justify-between gap-3">
                    <div className="flex w-36 items-center gap-2">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={row.open}
                        aria-label={`${row.day} abierto`}
                        onClick={() => handleDayToggle(idx)}
                        className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-md"
                      >
                        <span
                          className={`relative inline-flex h-5 w-10 items-center rounded-full ${
                            row.open ? 'bg-[#2447FF]' : 'bg-[#0B1026]/25'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 rounded-full bg-white ${
                              row.open ? 'translate-x-5' : 'translate-x-0.5'
                            }`}
                          />
                        </span>
                      </button>
                      <span className="text-sm font-medium text-[#0B1026]">{row.day}</span>
                    </div>

                    {row.open ? (
                      <div className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 text-[#4E597B]" aria-hidden="true" />
                        <input
                          name={`openTime-${idx}`}
                          type="time"
                          autoComplete="off"
                          aria-label={`Apertura ${row.day}`}
                          aria-invalid={Boolean(rowError)}
                          aria-describedby={rowError ? rowErrorId : undefined}
                          value={row.openTime}
                          onChange={(e) => handleDayTime(idx, 'openTime', e.target.value)}
                          className={`min-h-[44px] rounded-md border px-2.5 py-1.5 text-xs font-semibold text-[#0B1026] tabular-nums outline-none ${
                            rowError
                              ? 'border-[#D63B3B] bg-[#FDECEC]'
                              : 'border-[#C6D0EB] bg-white focus:border-[#2447FF]'
                          }`}
                        />
                        <span className="text-xs font-medium text-[#4E597B]">a</span>
                        <input
                          ref={(el) => {
                            closeTimeRefs.current[idx] = el;
                          }}
                          name={`closeTime-${idx}`}
                          type="time"
                          autoComplete="off"
                          aria-label={`Cierre ${row.day}`}
                          aria-invalid={Boolean(rowError)}
                          aria-describedby={rowError ? rowErrorId : undefined}
                          value={row.closeTime}
                          onChange={(e) => handleDayTime(idx, 'closeTime', e.target.value)}
                          className={`min-h-[44px] rounded-md border px-2.5 py-1.5 text-xs font-semibold text-[#0B1026] tabular-nums outline-none ${
                            rowError
                              ? 'border-[#D63B3B] bg-[#FDECEC]'
                              : 'border-[#C6D0EB] bg-white focus:border-[#2447FF]'
                          }`}
                        />
                      </div>
                    ) : (
                      <StatusBadge tone="neutral">Cerrado</StatusBadge>
                    )}
                  </div>

                  {rowError && (
                    <p
                      id={rowErrorId}
                      role="alert"
                      className="mt-1 text-right text-xs font-medium text-[#A62424]"
                    >
                      {rowError}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="fit-sheet">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5DCF0] px-5 py-3.5">
          <h2 className="font-display text-base font-semibold text-[#0B1026]">
            Políticas operativas activas
          </h2>
          <StatusBadge tone="success">Vigentes en app y caja</StatusBadge>
        </div>

        <dl className="grid grid-cols-1 divide-y divide-[#D5DCF0] xl:grid-cols-4 xl:divide-x xl:divide-y-0">
          <div className="p-5">
            <dt className="text-xs font-medium text-[#4E597B]">Cancelación de clase</dt>
            <dd className="mt-1.5 font-display text-xl font-bold text-[#0B1026] tabular-nums">
              2 horas antes
            </dd>
            <p className="mt-1.5 text-xs leading-relaxed text-[#4E597B]">
              Los socios liberan su lugar sin penalización hasta 2 horas antes del inicio.
            </p>
          </div>

          <div className="p-5">
            <dt className="text-xs font-medium text-[#4E597B]">Reembolso sesión 1-a-1</dt>
            <dd className="mt-1.5 font-display text-xl font-bold text-[#1B7F45] tabular-nums">
              12 horas o más
            </dd>
            <p className="mt-1.5 text-xs leading-relaxed text-[#4E597B]">
              Devolución automática a tarjeta al cancelar sesiones personalizadas con anticipación.
            </p>
          </div>

          <div className="p-5">
            <dt className="text-xs font-medium text-[#4E597B]">Vigencia ficha en caja</dt>
            <dd className="mt-1.5 font-display text-xl font-bold text-[#0B1026] tabular-nums">
              48 horas
            </dd>
            <p className="mt-1.5 text-xs leading-relaxed text-[#4E597B]">
              Las fichas de pago en efectivo vencen automáticamente si no se validan en recepción.
            </p>
          </div>

          <div className="p-5">
            <dt className="text-xs font-medium text-[#4E597B]">Comisión sesiones 1-a-1</dt>
            <dd className="mt-1.5 font-display text-xl font-bold text-[#2447FF] tabular-nums">
              {gymConfig.commissionPercent}% retenido
            </dd>
            <p className="mt-1.5 text-xs leading-relaxed text-[#4E597B]">
              Retención automática del gimnasio por sesión personalizada (editable en Caja y pagos).
            </p>
          </div>
        </dl>
      </section>
    </form>
  );
}
