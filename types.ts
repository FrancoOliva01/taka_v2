
export enum Priority {
  URGENTE = 'Urgente',
  ALTA = 'Alta',
  MEDIA = 'Media',
  BAJA = 'Baja'
}

export enum Status {
  PENDIENTE_INGRESO = 'Pendiente de Ingreso',
  INGRESADO = 'Ingresado',
  ABIERTA = 'Abierta',
  EN_PROCESO = 'En proceso',
  ESPERA_REPUESTO = 'Esperando repuesto',
  TERMINADA = 'Terminada'
}

export enum UserRole {
  ADMIN = 'ADMIN',
  SUPERVISOR = 'SUPERVISOR',
  MECANICO = 'MECANICO'
}

export interface User {
  id: string;
  nombre: string;
  rol: UserRole;
  password?: string; // PIN o contraseña
  activo?: boolean; // Soft delete status
}

export interface OT {
  id_ot: string;
  cliente: string;
  vehiculo: string;
  patente: string;
  trabajo: string;
  prioridad: Priority;
  estado: Status;
  mecanico_asignado: string | string[]; // Puede venir como string separado por comas desde Sheets o como Array
  fecha_inicio: string;
  fecha_fin?: string;
  observaciones?: string;
}

export interface Avance {
  id_ot: string;
  horas: number;
  trabajo_realizado: string;
  repuestos: string;
  observaciones: string;
  nuevo_estado: Status;
}
