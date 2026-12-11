import type { EstadoPedido, Role } from '../types'

export const ROLES: Record<Role, string> = {
  admin: 'Administrador',
  almacen: 'Almacén',
  caja: 'Caja',
}

export const PERMISOS: Record<Role, string[]> = {
  admin: ['dashboard', 'inventario', 'vencimientos', 'pedidos', 'reportes', 'usuarios'],
  almacen: ['dashboard', 'inventario', 'vencimientos', 'reportes'],
  caja: ['dashboard', 'pedidos'],
}

export const ESTADOS_PEDIDO: EstadoPedido[] = ['pendiente', 'preparacion', 'completado', 'cancelado']

export const ETIQUETAS_ESTADO_PEDIDO: Record<EstadoPedido, string> = {
  pendiente: 'Pendiente',
  preparacion: 'En preparación',
  completado: 'Completado',
  cancelado: 'Cancelado',
}

export const CLASES_ESTADO_PEDIDO: Record<EstadoPedido, string> = {
  pendiente: 'bg-amber-100 text-amber-800 ring-amber-200',
  preparacion: 'bg-sky-100 text-sky-800 ring-sky-200',
  completado: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  cancelado: 'bg-rose-100 text-rose-800 ring-rose-200',
}

export const DIAS_ALERTA_DEFAULT = 3
export const CODIGO_PEDIDO_PREFIJO = 'MP'
