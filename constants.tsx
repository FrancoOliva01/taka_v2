
import { Priority, Status, UserRole, User, OT } from './types';

export const USERS: User[] = [
  { id: '1', nombre: 'Admin Jorge', rol: UserRole.ADMIN, password: '1234' },
  { id: '7', nombre: 'Roberto Supervisor', rol: UserRole.SUPERVISOR, password: '2020' },
  { id: '2', nombre: 'Juan Mecánico', rol: UserRole.MECANICO, password: '0000' },
  { id: '3', nombre: 'Pedro Mecánico', rol: UserRole.MECANICO, password: '0000' },
  { id: '4', nombre: 'Carlos', rol: UserRole.MECANICO, password: '0000' },
  { id: '5', nombre: 'Seba', rol: UserRole.MECANICO, password: '0000' },
  { id: '6', nombre: 'Héctor', rol: UserRole.MECANICO, password: '0000' },
];

export const VEHICLE_TYPES = [
  'Camión',
  'Acoplado',
  'Semirremolque',
  'Maquina agricola',
  'Otro'
];

export const COMMON_JOBS = [
  'Reparar paquete de elastico',
  'Cambiar bujes de tensor y alinear',
  'Reparar guardabarro',
  'Cambiar/Reparar balancin',
  'Cambiar/Reparar freno',
  'Soldar chasis',
  'Soldaduras varias',
  'Cambiar/Reparar aro giratorio',
  'Cambiar/Reparar lanza',
  'Cambiar/Reparar bujes y pernos de lanza',
  'Reparar paragolpe',
  'Reparar paquete de enganche (cajas/paquete/gancho)',
  'Cambiar ojal de lanza',
  'Cambiar bujes y pernos de elastico',
  'Otro'
];

export const MOCK_OTS: OT[] = [];

export const PRIORITY_COLORS = {
  [Priority.URGENTE]: 'bg-red-100 text-red-700 border-red-200',
  [Priority.ALTA]: 'bg-orange-100 text-orange-700 border-orange-200',
  [Priority.MEDIA]: 'bg-blue-100 text-blue-700 border-blue-200',
  [Priority.BAJA]: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const STATUS_COLORS = {
  [Status.PENDIENTE_INGRESO]: 'bg-purple-100 text-purple-700 border-purple-200',
  [Status.INGRESADO]: 'bg-slate-200 text-slate-800 border-slate-300',
  [Status.ABIERTA]: 'bg-blue-200 text-blue-900 border-blue-300',
  [Status.EN_PROCESO]: 'bg-yellow-200 text-yellow-900 border-yellow-300',
  [Status.ESPERA_REPUESTO]: 'bg-orange-200 text-orange-900 border-orange-300',
  [Status.TERMINADA]: 'bg-green-200 text-green-900 border-green-300',
};
