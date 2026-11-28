import type {
  GymClass,
  GymConfig,
  Member,
  MembershipPlan,
  PaymentRecord,
  Trainer,
} from '../types/fitlink';

const MONTHS_ES = [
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
] as const;

export function formatDateEsMx(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS_ES[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

export function formatShortDateEsMx(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS_ES[date.getMonth()];
  return `${day} ${month}`;
}

export function relativeDateEsMx(offsetDays: number, baseDate: Date = new Date()): string {
  const target = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + offsetDays
  );
  return formatDateEsMx(target);
}

export function relativeShortDateEsMx(offsetDays: number, baseDate: Date = new Date()): string {
  const target = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + offsetDays
  );
  return formatShortDateEsMx(target);
}

function getRecentMonthsFlow(): Array<{ month: string; altas: number; bajas: number }> {
  const baseFlows = [
    { altas: 34, bajas: 12 },
    { altas: 41, bajas: 15 },
    { altas: 38, bajas: 14 },
    { altas: 46, bajas: 18 },
    { altas: 52, bajas: 16 },
  ];
  const now = new Date();
  return baseFlows.map((flow, idx) => {
    const offset = idx - (baseFlows.length - 1);
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const rawMonth = MONTHS_ES[d.getMonth()];
    const month = rawMonth.charAt(0).toUpperCase() + rawMonth.slice(1);
    return { month, ...flow };
  });
}

export const INITIAL_PLANS: MembershipPlan[] = [
  {
    id: 'plan-dia',
    name: 'Pase de Día',
    type: 'Pase de día',
    priceMxn: 120,
    durationDays: 1,
    description: 'Vigencia 24 h · Acceso a clases grupales del día',
    active: true,
    activeSubscribers: 48,
  },
  {
    id: 'plan-mensual',
    name: 'Plan Mensual',
    type: 'Membresía',
    priceMxn: 699,
    durationDays: 30,
    description: 'Renovación automática con tarjeta · 3 días de gracia',
    active: true,
    activeSubscribers: 860,
  },
  {
    id: 'plan-anual',
    name: 'Plan Anual',
    type: 'Membresía',
    priceMxn: 6490,
    durationDays: 365,
    description: 'Ahorro de 2 meses · Acceso total ilimitado',
    active: true,
    activeSubscribers: 340,
  },
];

export const INITIAL_TRAINERS: Trainer[] = [
  {
    id: 'tr-1',
    name: 'Coach Marco Ruiz',
    email: 'marco.ruiz@fitlinkgym.mx',
    phone: '+52 653 512 4410',
    specialty: 'Spinning y Fuerza Funcional',
    bio: 'Entrenador certificado con 7 años de experiencia en ciclismo indoor de alta intensidad y preparación física.',
    services: ['Sesión de Fuerza 1-a-1 (60 min)', 'Evaluación de rendimiento', 'Plan de resistencia'],
    rateMxn: 300,
    accountStatus: 'Activo',
    payoutConnected: true,
    availability: [
      { id: 'av-1', days: 'Lunes y Miércoles', hours: '08:00 – 12:00' },
      { id: 'av-2', days: 'Viernes', hours: '08:00 – 12:00' },
    ],
    sessions: [
      {
        id: 'ses-1',
        memberName: 'Ana Sofía López',
        date: 'Hoy',
        time: '16:00 – 17:00',
        service: 'Sesión de Fuerza 1-a-1',
        grossMxn: 300,
        netMxn: 270,
        status: 'Confirmada',
      },
      {
        id: 'ses-2',
        memberName: 'Roberto Díaz',
        date: 'Viernes',
        time: '09:00 – 10:00',
        service: 'Sesión de Fuerza 1-a-1',
        grossMxn: 300,
        netMxn: 270,
        status: 'Pendiente',
      },
      {
        id: 'ses-3',
        memberName: 'Fernanda Gómez',
        date: 'Sábado',
        time: '11:00 – 12:00',
        service: 'Evaluación de rendimiento',
        grossMxn: 300,
        netMxn: 270,
        status: 'Aceptada',
      },
    ],
    transfers: [
      {
        id: 'trf-1',
        date: relativeDateEsMx(0),
        concept: 'Sesión 1-a-1 · Diego Hernández',
        grossMxn: 300,
        commissionMxn: 30,
        netMxn: 270,
        status: 'Transferido',
      },
      {
        id: 'trf-2',
        date: relativeDateEsMx(-1),
        concept: 'Sesión 1-a-1 · Ana Sofía López',
        grossMxn: 300,
        commissionMxn: 30,
        netMxn: 270,
        status: 'Transferido',
      },
      {
        id: 'trf-3',
        date: relativeDateEsMx(-2),
        concept: 'Cancelación ≥12 h · Lucía Morales',
        grossMxn: 300,
        commissionMxn: 30,
        netMxn: 270,
        status: 'Revertido',
      },
    ],
  },
  {
    id: 'tr-2',
    name: 'Coach Sofía Castro',
    email: 'sofia.castro@fitlinkgym.mx',
    phone: '+52 653 518 9023',
    specialty: 'Yoga Flow y Pilates Core',
    bio: 'Instructora de Vinyasa Yoga y control postural enfocada en movilidad articular y recuperación activa.',
    services: ['Yoga personalizado (60 min)', 'Pilates terapéutico', 'Movilidad y flexibilidad'],
    rateMxn: 350,
    accountStatus: 'Activo',
    payoutConnected: true,
    availability: [
      { id: 'av-3', days: 'Martes y Jueves', hours: '09:00 – 13:00' },
      { id: 'av-4', days: 'Sábado', hours: '10:00 – 14:00' },
    ],
    sessions: [
      {
        id: 'ses-4',
        memberName: 'Carlos Mendoza',
        date: 'Mañana',
        time: '11:00 – 12:00',
        service: 'Movilidad y flexibilidad',
        grossMxn: 350,
        netMxn: 315,
        status: 'Confirmada',
      },
    ],
    transfers: [
      {
        id: 'trf-4',
        date: relativeDateEsMx(-1),
        concept: 'Sesión 1-a-1 · Carlos Mendoza',
        grossMxn: 350,
        commissionMxn: 35,
        netMxn: 315,
        status: 'Transferido',
      },
    ],
  },
  {
    id: 'tr-3',
    name: 'Coach Luis Vega',
    email: 'luis.vega@fitlinkgym.mx',
    phone: '+52 653 504 7781',
    specialty: 'HIIT y Acondicionamiento',
    bio: 'Especialista en entrenamiento metabólico por intervalos y circuito funcional de alto gasto calórico.',
    services: ['Entrenamiento HIIT 1-a-1', 'Preparación física general'],
    rateMxn: 280,
    accountStatus: 'Activo',
    payoutConnected: false,
    availability: [],
    sessions: [],
    transfers: [],
  },
  {
    id: 'tr-4',
    name: 'Valeria Núñez',
    email: 'valeria.nunez@correo.com',
    phone: '+52 653 522 1190',
    specialty: 'Boxeo Fitness',
    bio: 'Invitación enviada pendiente de activación de cuenta.',
    services: ['Boxeo técnico 1-a-1'],
    rateMxn: 320,
    accountStatus: 'Invitación pendiente (48 h)',
    payoutConnected: false,
    invitedAt: 'Hoy · 14:20',
    availability: [],
    sessions: [],
    transfers: [],
  },
];

const SAMPLE_NAMES = [
  'Ana Sofía López',
  'Carlos Mendoza',
  'Diego Hernández',
  'Fernanda Gómez',
  'Roberto Díaz',
  'Lucía Morales',
  'Valeria Paredes',
  'Mateo Salazar',
  'Camila Torres',
  'Sebastián Ruiz',
  'Mariana Castillo',
  'Alejandro Vega',
  'Paola Navarro',
  'Emiliano Cruz',
  'Sofía Beltrán',
  'Daniela Ortiz',
];

function makeAttendees(
  prefix: string,
  count: number,
  mode: 'completed' | 'upcoming' = 'upcoming',
  absentEvery = 5
) {
  return Array.from({ length: count }, (_, idx) => ({
    id: `${prefix}-${idx + 1}`,
    memberId: `mem-${idx + 1}`,
    memberName: SAMPLE_NAMES[idx % SAMPLE_NAMES.length],
    reservedAt: `${String(8 + (idx % 9)).padStart(2, '0')}:${String((idx * 13) % 60).padStart(2, '0')}`,
    status: (
      mode === 'upcoming'
        ? 'Confirmada'
        : idx > 0 && idx % absentEvery === 0
          ? 'Faltó'
          : 'Asistió'
    ) as 'Asistió' | 'Faltó' | 'Confirmada',
  }));
}

export const INITIAL_CLASSES: GymClass[] = [
  {
    id: 'cls-1',
    name: 'Spinning Power',
    category: 'Spinning',
    trainerId: 'tr-1',
    trainerName: 'Coach Marco Ruiz',
    day: 'Vie',
    startTime: '18:00',
    endTime: '18:45',
    room: 'Sala B',
    capacity: 16,
    cancelledCount: 2,
    attendees: makeAttendees('att-spin', 14, 'upcoming'),
  },
  {
    id: 'cls-2',
    name: 'Yoga Flow',
    category: 'Yoga',
    trainerId: 'tr-2',
    trainerName: 'Coach Sofía Castro',
    day: 'Vie',
    startTime: '19:30',
    endTime: '20:30',
    room: 'Estudio 1',
    capacity: 15,
    cancelledCount: 1,
    attendees: makeAttendees('att-yoga', 10, 'upcoming'),
  },
  {
    id: 'cls-3',
    name: 'HIIT Funcional',
    category: 'HIIT',
    trainerId: 'tr-3',
    trainerName: 'Coach Luis Vega',
    day: 'Jue',
    startTime: '20:30',
    endTime: '21:20',
    room: 'Sala A',
    capacity: 16,
    cancelledCount: 0,
    attendees: makeAttendees('att-hiit', 16, 'upcoming'),
  },
  {
    id: 'cls-4',
    name: 'Boxeo Fitness',
    category: 'Boxeo',
    trainerId: 'tr-1',
    trainerName: 'Coach Marco Ruiz',
    day: 'Lun',
    startTime: '07:00',
    endTime: '08:00',
    room: 'Zona Ring',
    capacity: 16,
    cancelledCount: 1,
    attendees: makeAttendees('att-box', 12, 'completed', 5),
  },
  {
    id: 'cls-5',
    name: 'Pilates Core',
    category: 'Pilates',
    trainerId: 'tr-2',
    trainerName: 'Coach Sofía Castro',
    day: 'Mié',
    startTime: '09:00',
    endTime: '09:50',
    room: 'Estudio 1',
    capacity: 15,
    cancelledCount: 2,
    attendees: makeAttendees('att-pil', 13, 'upcoming'),
  },
  {
    id: 'cls-6',
    name: 'Spinning Resistencia',
    category: 'Spinning',
    trainerId: 'tr-1',
    trainerName: 'Coach Marco Ruiz',
    day: 'Mar',
    startTime: '18:00',
    endTime: '18:50',
    room: 'Sala B',
    capacity: 16,
    cancelledCount: 1,
    attendees: makeAttendees('att-spr', 9, 'completed', 5),
  },
  {
    id: 'cls-7',
    name: 'Yoga Restaurativo',
    category: 'Yoga',
    trainerId: 'tr-2',
    trainerName: 'Coach Sofía Castro',
    day: 'Sáb',
    startTime: '10:00',
    endTime: '11:00',
    room: 'Estudio 1',
    capacity: 15,
    cancelledCount: 0,
    attendees: makeAttendees('att-ygr', 11, 'upcoming'),
  },
];

export const INITIAL_MEMBERS: Member[] = [
  {
    id: 'mem-1',
    name: 'Ana Sofía López',
    email: 'ana.lopez@correo.com',
    phone: '+52 653 123 4567',
    planId: 'plan-mensual',
    planName: 'Plan Mensual',
    planPriceMxn: 699,
    expiresAt: relativeDateEsMx(30),
    paymentMethod: 'Tarjeta •••• 4242',
    autoRenew: true,
    status: 'Activa',
    joinedAt: relativeDateEsMx(-240),
    attendanceHistory: [
      { id: 'h-1', className: 'Spinning Power · 18:00', date: relativeDateEsMx(0), status: 'Asistió' },
      { id: 'h-2', className: 'Pilates Core · 09:00', date: relativeDateEsMx(-2), status: 'Asistió' },
      { id: 'h-3', className: 'Yoga Flow · 19:30', date: relativeDateEsMx(-5), status: 'Cancelada' },
    ],
  },
  {
    id: 'mem-2',
    name: 'Carlos Mendoza',
    email: 'carlos.mendoza@correo.com',
    phone: '+52 653 234 8819',
    planId: 'plan-anual',
    planName: 'Plan Anual',
    planPriceMxn: 6490,
    expiresAt: relativeDateEsMx(270),
    paymentMethod: 'Efectivo (Caja)',
    autoRenew: false,
    status: 'Activa',
    joinedAt: relativeDateEsMx(-95),
    attendanceHistory: [
      { id: 'h-4', className: 'Spinning Power · 18:00', date: relativeDateEsMx(0), status: 'Asistió' },
      { id: 'h-5', className: 'Boxeo Fitness · 07:00', date: relativeDateEsMx(-4), status: 'Asistió' },
    ],
  },
  {
    id: 'mem-3',
    name: 'Diego Hernández',
    email: 'diego.hernandez@correo.com',
    phone: '+52 653 311 0945',
    planId: 'plan-mensual',
    planName: 'Plan Mensual',
    planPriceMxn: 699,
    expiresAt: 'Reintento de cobro (Día 2/3)',
    paymentMethod: 'Tarjeta •••• 1098',
    autoRenew: true,
    status: 'Pago pendiente',
    joinedAt: relativeDateEsMx(-190),
    attendanceHistory: [
      { id: 'h-6', className: 'Spinning Power · 18:00', date: relativeDateEsMx(0), status: 'Faltó' },
      { id: 'h-7', className: 'HIIT Funcional · 20:30', date: relativeDateEsMx(-1), status: 'Asistió' },
    ],
  },
  {
    id: 'mem-4',
    name: 'Fernanda Gómez',
    email: 'fernanda.gomez@correo.com',
    phone: '+52 653 409 3312',
    planId: 'plan-dia',
    planName: 'Pase de Día',
    planPriceMxn: 120,
    expiresAt: 'Hoy · 22:00 h',
    paymentMethod: 'Tarjeta •••• 8831',
    autoRenew: false,
    status: 'Activa',
    joinedAt: relativeDateEsMx(0),
    attendanceHistory: [
      { id: 'h-8', className: 'Spinning Power · 18:00', date: relativeDateEsMx(0), status: 'Asistió' },
    ],
  },
  {
    id: 'mem-5',
    name: 'Roberto Díaz',
    email: 'roberto.diaz@correo.com',
    phone: '+52 653 589 2201',
    planId: 'plan-mensual',
    planName: 'Plan Mensual',
    planPriceMxn: 699,
    expiresAt: `Venció ${relativeDateEsMx(-2)}`,
    paymentMethod: 'Efectivo (Caja)',
    autoRenew: false,
    status: 'Vencida',
    joinedAt: relativeDateEsMx(-32),
    attendanceHistory: [
      { id: 'h-9', className: 'Boxeo Fitness · 07:00', date: relativeDateEsMx(-4), status: 'Asistió' },
    ],
  },
  {
    id: 'mem-6',
    name: 'Lucía Morales',
    email: 'lucia.morales@correo.com',
    phone: '+52 653 670 1124',
    planId: 'plan-mensual',
    planName: 'Plan Mensual',
    planPriceMxn: 699,
    expiresAt: relativeDateEsMx(38),
    paymentMethod: 'Tarjeta •••• 5510',
    autoRenew: true,
    status: 'Activa',
    joinedAt: relativeDateEsMx(-52),
    attendanceHistory: [
      { id: 'h-10', className: 'Pilates Core · 09:00', date: relativeDateEsMx(-2), status: 'Asistió' },
    ],
  },
];

export const INITIAL_PAYMENTS: PaymentRecord[] = [
  {
    id: 'pay-1',
    folio: 'FL-849201',
    memberId: 'mem-5',
    memberName: 'Roberto Díaz',
    concept: 'Plan Mensual',
    method: 'Efectivo (Caja)',
    amountMxn: 699,
    status: 'Pendiente',
    createdAt: `${relativeDateEsMx(0)} · 10:15`,
    expiresAt: `Vigente 48 h (hasta ${relativeShortDateEsMx(2)} · 10:15)`,
  },
  {
    id: 'pay-2',
    folio: 'FL-849205',
    memberId: 'mem-1',
    memberName: 'Ana Sofía López',
    concept: 'Pase de Día (invitado)',
    method: 'Efectivo (Caja)',
    amountMxn: 120,
    status: 'Pendiente',
    createdAt: `${relativeDateEsMx(0)} · 13:40`,
    expiresAt: `Vigente 48 h (hasta ${relativeShortDateEsMx(2)} · 13:40)`,
  },
  {
    id: 'pay-3',
    folio: '#PG-4821',
    memberId: 'mem-3',
    memberName: 'Diego Hernández',
    concept: 'Sesión 1-a-1 · Marco Ruiz',
    method: 'Tarjeta · Sesión',
    amountMxn: 300,
    status: 'Pagado',
    createdAt: `${relativeDateEsMx(0)} · 09:50`,
    trainerNetMxn: 270,
    gymCommissionMxn: 30,
  },
  {
    id: 'pay-4',
    folio: '#PG-4820',
    memberId: 'mem-3',
    memberName: 'Diego Hernández',
    concept: 'Renovación mensual',
    method: 'Tarjeta · Mensual',
    amountMxn: 699,
    status: 'Fallido',
    createdAt: `${relativeDateEsMx(-1)} · 08:00`,
  },
  {
    id: 'pay-5',
    folio: '#PG-4819',
    memberId: 'mem-6',
    memberName: 'Lucía Morales',
    concept: 'Cancelación sesión ≥12 h',
    method: 'Reembolso tarjeta',
    amountMxn: 300,
    status: 'Reembolsado',
    createdAt: `${relativeDateEsMx(-2)} · 16:30`,
  },
  {
    id: 'pay-6',
    folio: '#PG-4818',
    memberId: 'mem-4',
    memberName: 'Fernanda Gómez',
    concept: 'Pase de Día',
    method: 'Tarjeta · 24 h',
    amountMxn: 120,
    status: 'Pagado',
    createdAt: `${relativeDateEsMx(0)} · 08:25`,
  },
  {
    id: 'pay-7',
    folio: 'FL-849188',
    memberId: 'mem-2',
    memberName: 'Carlos Mendoza',
    concept: 'Plan Anual',
    method: 'Efectivo (Caja)',
    amountMxn: 6490,
    status: 'Pagado',
    createdAt: `${relativeDateEsMx(-95)} · 11:10`,
    validatedBy: 'Luis López',
    validatedAt: `${relativeDateEsMx(-95)} · 11:22`,
  },
  {
    id: 'pay-8',
    folio: 'FL-849172',
    memberId: 'mem-ext-1',
    memberName: 'Miguel Torres',
    concept: 'Plan Mensual',
    method: 'Efectivo (Caja)',
    amountMxn: 699,
    status: 'Vencido',
    createdAt: `${relativeDateEsMx(-4)} · 09:00`,
    expiresAt: 'Venció tras 48 h sin pago',
  },
];

export const INITIAL_GYM_CONFIG: GymConfig = {
  name: 'FitLink Gym',
  address: 'Av. Obregón #210, Col. Comercial',
  city: 'San Luis Río Colorado, Sonora',
  phone: '+52 653 534 1900',
  email: 'contacto@fitlinkgym.mx',
  commissionPercent: 10,
  schedule: [
    { day: 'Lunes', open: true, openTime: '06:00', closeTime: '22:00' },
    { day: 'Martes', open: true, openTime: '06:00', closeTime: '22:00' },
    { day: 'Miércoles', open: true, openTime: '06:00', closeTime: '22:00' },
    { day: 'Jueves', open: true, openTime: '06:00', closeTime: '22:00' },
    { day: 'Viernes', open: true, openTime: '06:00', closeTime: '22:00' },
    { day: 'Sábado', open: true, openTime: '07:00', closeTime: '19:00' },
    { day: 'Domingo', open: false, openTime: '08:00', closeTime: '14:00' },
  ],
};

export const WEEKLY_OCCUPANCY = [
  { day: 'Lun', percent: 62, classes: 11 },
  { day: 'Mar', percent: 78, classes: 13 },
  { day: 'Mié', percent: 71, classes: 12 },
  { day: 'Jue', percent: 86, classes: 14 },
  { day: 'Vie', percent: 94, classes: 14, isPeak: true },
  { day: 'Sáb', percent: 81, classes: 10 },
  { day: 'Dom', percent: 48, classes: 6 },
];

export const MONTHLY_MEMBER_FLOW = getRecentMonthsFlow();
