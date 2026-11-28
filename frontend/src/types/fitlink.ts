export type NavSection =
  | 'resumen'
  | 'clases'
  | 'miembros'
  | 'entrenadores'
  | 'pagos'
  | 'ingresos'
  | 'gimnasio';

export type ReservationStatus = 'Confirmada' | 'Cancelada' | 'Asistió' | 'Faltó';

export type PaymentStatus =
  | 'Pendiente'
  | 'Pagado'
  | 'Fallido'
  | 'Vencido'
  | 'Reembolsado';

export type MembershipStatus = 'Activa' | 'Pago pendiente' | 'Vencida';

export type SessionRequestStatus =
  | 'Pendiente'
  | 'Aceptada'
  | 'Confirmada'
  | 'Rechazada'
  | 'Cancelada'
  | 'Expirada';

export type ClassCategory = 'Spinning' | 'Yoga' | 'HIIT' | 'Boxeo' | 'Pilates';

export type DayOfWeek = 'Lun' | 'Mar' | 'Mié' | 'Jue' | 'Vie' | 'Sáb' | 'Dom';

export interface ClassAttendee {
  id: string;
  memberId: string;
  memberName: string;
  reservedAt: string;
  status: ReservationStatus;
}

export interface GymClass {
  id: string;
  name: string;
  category: ClassCategory;
  trainerId: string;
  trainerName: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  room: string;
  capacity: number;
  attendees: ClassAttendee[];
  cancelledCount: number;
}

export interface MembershipPlan {
  id: string;
  name: string;
  type: 'Membresía' | 'Pase de día';
  priceMxn: number;
  durationDays: number;
  description: string;
  active: boolean;
  activeSubscribers: number;
}

export interface MemberAttendanceRecord {
  id: string;
  className: string;
  date: string;
  status: ReservationStatus;
}

export interface Member {
  id: string;
  name: string;
  email: string;
  phone: string;
  planId: string;
  planName: string;
  planPriceMxn: number;
  expiresAt: string;
  paymentMethod: string;
  autoRenew: boolean;
  status: MembershipStatus;
  joinedAt: string;
  attendanceHistory: MemberAttendanceRecord[];
}

export interface TrainerAvailability {
  id: string;
  days: string;
  hours: string;
  blocked?: boolean;
}

export interface TrainerSession {
  id: string;
  memberName: string;
  date: string;
  time: string;
  service: string;
  grossMxn: number;
  netMxn: number;
  status: SessionRequestStatus;
}

export interface TrainerTransfer {
  id: string;
  date: string;
  concept: string;
  grossMxn: number;
  commissionMxn: number;
  netMxn: number;
  status: 'Transferido' | 'Revertido';
}

export interface Trainer {
  id: string;
  name: string;
  email: string;
  phone: string;
  specialty: string;
  bio: string;
  services: string[];
  rateMxn: number;
  accountStatus: 'Activo' | 'Invitación pendiente (48 h)' | 'Inactivo';
  payoutConnected: boolean;
  invitedAt?: string;
  availability: TrainerAvailability[];
  sessions: TrainerSession[];
  transfers: TrainerTransfer[];
}

export interface PaymentRecord {
  id: string;
  folio: string;
  memberId?: string;
  memberName: string;
  concept: string;
  method: 'Efectivo (Caja)' | 'Tarjeta · Mensual' | 'Tarjeta · 24 h' | 'Tarjeta · Sesión' | 'Reembolso tarjeta';
  amountMxn: number;
  status: PaymentStatus;
  createdAt: string;
  expiresAt?: string;
  trainerNetMxn?: number;
  gymCommissionMxn?: number;
  validatedBy?: string;
  validatedAt?: string;
}

export interface GymScheduleDay {
  day: string;
  open: boolean;
  openTime: string;
  closeTime: string;
}

export interface GymConfig {
  name: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  commissionPercent: number;
  schedule: GymScheduleDay[];
}

export interface AdminUser {
  name: string;
  email: string;
  role: 'Administrador';
}

export interface ToastItem {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  description?: string;
  dedupeKey?: string;
}
