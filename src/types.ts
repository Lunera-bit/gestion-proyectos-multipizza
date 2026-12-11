import type { Timestamp } from 'firebase/firestore'

export type Role = 'admin' | 'almacen' | 'caja'
export type EstadoPedido = 'pendiente' | 'preparacion' | 'completado' | 'cancelado'
export type TipoMovimiento = 'entrada' | 'salida' | 'merma'
export type EstadoLote = 'vigente' | 'proximo' | 'vencido'

export interface Insumo {
  id: string
  nombre: string
  categoria: string
  unidad: string
  stockActual: number
  stockMinimo: number
  precioUnitario: number
  proveedor: string
  activo: boolean
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

export interface Lote {
  id: string
  insumoId: string
  cantidadInicial: number
  cantidadDisponible: number
  fechaIngreso: Timestamp
  fechaVencimiento: Timestamp
  costoUnitario: number
  activo: boolean
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

export interface Movimiento {
  id: string
  tipo: TipoMovimiento
  insumoId: string
  loteId?: string
  pedidoId?: string
  cantidad: number
  motivo: string
  fecha: Timestamp
  usuarioId?: string
  usuarioNombre?: string
  createdAt?: Timestamp
}

export interface IngredienteReceta {
  insumoId: string
  cantidad: number
}

export interface Producto {
  id: string
  nombre: string
  descripcion: string
  precio: number
  ingredientes: IngredienteReceta[]
  activo: boolean
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

export interface ItemPedido {
  productoId: string
  nombre: string
  cantidad: number
  precioUnitario: number
  subtotal: number
  ingredientes: Array<IngredienteReceta & { cantidadTotal?: number }>
}

export interface Pedido {
  id: string
  codigo: string
  cliente: string
  tipo: 'mostrador' | 'delivery' | 'mesa'
  estado: EstadoPedido
  items: ItemPedido[]
  total: number
  notas: string
  fechaCreacion: Timestamp
  fechaActualizacion: Timestamp
  usuarioId?: string
  usuarioNombre?: string
  createdAt?: Timestamp
}

export interface UsuarioApp {
  uid: string
  nombre: string
  email: string
  rol: Role
  activo: boolean
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

export interface ConfigAlertas {
  diasAlerta: number
  activo: boolean
  updatedAt?: Timestamp
}

export interface InsumoConEstado extends Insumo {
  estadoStock: 'normal' | 'bajo' | 'sin-stock'
  lotes?: Lote[]
}

export interface LoteConEstado extends Lote {
  estado: EstadoLote
  diasParaVencer: number
  nombreInsumo?: string
  ordenPeps?: number
}
