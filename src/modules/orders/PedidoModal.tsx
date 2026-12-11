import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  collection,
  doc,
  increment,
  serverTimestamp,
  Timestamp,
  writeBatch,
} from 'firebase/firestore'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import Modal from '../../components/Modal'
import { useAuth } from '../../auth/AuthProvider'
import { db } from '../../firebase/config'
import { formatMoney } from '../../lib/format'
import { consumirLotes } from '../../lib/peps'
import type { Insumo, ItemPedido, Lote, Pedido, Producto } from '../../types'

const schema = z.object({
  cliente: z.string().min(3, 'Indica el cliente o referencia'),
  tipo: z.enum(['mostrador', 'delivery', 'mesa']),
  notas: z.string(),
})

type FormValues = z.infer<typeof schema>
type ItemDraft = { productoId: string; cantidad: number }

type Props = {
  open: boolean
  onClose: () => void
  productos: Producto[]
  insumos: Insumo[]
  lotes: Lote[]
  siguienteCodigo: string
}

export default function PedidoModal({
  open,
  onClose,
  productos,
  insumos,
  lotes,
  siguienteCodigo,
}: Props) {
  const { user, perfil } = useAuth()
  const [items, setItems] = useState<ItemDraft[]>([])
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { cliente: '', tipo: 'mostrador', notas: '' },
  })

  useEffect(() => {
    if (open) {
      reset({ cliente: '', tipo: 'mostrador', notas: '' })
      setItems(productos[0] ? [{ productoId: productos[0].id, cantidad: 1 }] : [])
    }
  }, [open, productos, reset])

  const total = useMemo(
    () =>
      items.reduce((sum, item) => {
        const producto = productos.find((p) => p.id === item.productoId)
        return sum + (producto?.precio || 0) * item.cantidad
      }, 0),
    [items, productos]
  )

  function agregarItem() {
    if (!productos[0]) return
    setItems((prev) => [...prev, { productoId: productos[0].id, cantidad: 1 }])
  }

  function actualizarItem(index: number, cambio: Partial<ItemDraft>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...cambio } : item)))
  }

  async function onSubmit(values: FormValues) {
    if (items.length === 0) {
      toast.error('Agrega al menos un producto al pedido.')
      return
    }

    const itemsPedido: ItemPedido[] = items.map((item) => {
      const producto = productos.find((p) => p.id === item.productoId)
      if (!producto) throw new Error('Selecciona un producto válido.')
      return {
        productoId: producto.id,
        nombre: producto.nombre,
        cantidad: item.cantidad,
        precioUnitario: producto.precio,
        subtotal: Number((producto.precio * item.cantidad).toFixed(2)),
        ingredientes: producto.ingredientes.map((i) => ({
          ...i,
          cantidadTotal: Number((i.cantidad * item.cantidad).toFixed(3)),
        })),
      }
    })

    const requeridos = new Map<string, number>()
    for (const item of itemsPedido) {
      for (const ingrediente of item.ingredientes) {
        requeridos.set(
          ingrediente.insumoId,
          (requeridos.get(ingrediente.insumoId) || 0) + (ingrediente.cantidadTotal || 0)
        )
      }
    }

    const asignaciones: Array<{
      insumoId: string
      loteId: string
      cantidad: number
    }> = []

    for (const [insumoId, cantidad] of requeridos) {
      const insumo = insumos.find((i) => i.id === insumoId)
      if (!insumo) throw new Error(`Falta el insumo ${insumoId} en el inventario.`)
      if (cantidad > insumo.stockActual + 0.0001) {
        throw new Error(`Stock insuficiente de ${insumo.nombre}. Disponible: ${insumo.stockActual} ${insumo.unidad}.`)
      }

      const resultado = consumirLotes(
        lotes.filter((lote) => lote.insumoId === insumoId),
        cantidad
      )
      if (resultado.faltante > 0) {
        throw new Error(
          `No hay lotes vigentes suficientes de ${insumo.nombre}. Faltan ${resultado.faltante} ${insumo.unidad}.`
        )
      }

      for (const asignacion of resultado.asignaciones) {
        asignaciones.push({
          insumoId,
          loteId: asignacion.loteId,
          cantidad: asignacion.cantidad,
        })
      }
    }

    const batch = writeBatch(db)
    const pedidoRef = doc(collection(db, 'pedidos'))
    const ahora = Timestamp.now()
    const usuario = {
      usuarioId: user?.uid || '',
      usuarioNombre: perfil?.nombre || 'Usuario',
    }
    const pedido: Omit<Pedido, 'id'> = {
      codigo: siguienteCodigo,
      cliente: values.cliente.trim(),
      tipo: values.tipo,
      estado: 'pendiente',
      items: itemsPedido,
      total: Number(total.toFixed(2)),
      notas: values.notas.trim(),
      fechaCreacion: ahora,
      fechaActualizacion: ahora,
      ...usuario,
      createdAt: ahora,
    }

    batch.set(pedidoRef, pedido)

    for (const asignacion of asignaciones) {
      batch.update(doc(db, 'lotes', asignacion.loteId), {
        cantidadDisponible: increment(-asignacion.cantidad),
      })
      batch.set(doc(collection(db, 'movimientos')), {
        tipo: 'salida' as const,
        insumoId: asignacion.insumoId,
        loteId: asignacion.loteId,
        pedidoId: pedidoRef.id,
        cantidad: asignacion.cantidad,
        motivo: `Consumo por pedido ${siguienteCodigo}`,
        fecha: ahora,
        ...usuario,
        createdAt: serverTimestamp(),
      })
    }

    for (const [insumoId, cantidad] of requeridos) {
      batch.update(doc(db, 'insumos', insumoId), {
        stockActual: increment(-cantidad),
      })
    }

    try {
      await batch.commit()
      toast.success(`${siguienteCodigo} registrado y stock descontado con PEPS`)
      onClose()
    } catch (error) {
      toast.error((error as Error).message || 'No se pudo registrar el pedido')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nuevo pedido"
      description="El consumo de insumos se calcula con PEPS y se descuenta en la misma operación."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="cliente">Cliente o referencia</label>
            <input id="cliente" className="input" placeholder="Ej. Mesa 4" {...register('cliente')} />
            {errors.cliente && <p className="mt-1 text-xs text-rose-600">{errors.cliente.message}</p>}
          </div>
          <div>
            <label className="label" htmlFor="tipo">Tipo</label>
            <select id="tipo" className="input" {...register('tipo')}>
              <option value="mostrador">Mostrador</option>
              <option value="delivery">Delivery</option>
              <option value="mesa">Mesa</option>
            </select>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-medium text-slate-700">Productos</p>
            <button type="button" className="btn-secondary px-3 py-1.5 text-xs" onClick={agregarItem}>
              <Plus className="h-3.5 w-3.5" /> Agregar
            </button>
          </div>
          <div className="space-y-2">
            {items.map((item, index) => {
              const producto = productos.find((p) => p.id === item.productoId)
              return (
                <div key={index} className="flex gap-2">
                  <select
                    className="input flex-1"
                    value={item.productoId}
                    onChange={(e) => actualizarItem(index, { productoId: e.target.value })}
                  >
                    {productos.map((producto) => (
                      <option key={producto.id} value={producto.id}>
                        {producto.nombre} — {formatMoney(producto.precio)}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    className="input w-20"
                    value={item.cantidad}
                    onChange={(e) => actualizarItem(index, { cantidad: Number(e.target.value) })}
                  />
                  <button
                    type="button"
                    className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    onClick={() => setItems((prev) => prev.filter((_, i) => i !== index))}
                    aria-label="Quitar producto"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  {producto && (
                    <span className="hidden w-20 py-2 text-right text-sm font-medium text-slate-600 sm:block">
                      {formatMoney(producto.precio * item.cantidad)}
                    </span>
                  )}
                </div>
              )
            })}
            {items.length === 0 && (
              <p className="rounded-xl bg-slate-50 p-3 text-center text-xs text-slate-400">
                Agrega al menos un producto.
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="label" htmlFor="notas">Notas</label>
          <input id="notas" className="input" placeholder="Observaciones del pedido" {...register('notas')} />
        </div>

        <div className="flex items-center justify-between rounded-xl bg-orange-50 px-4 py-3">
          <span className="text-sm font-medium text-orange-900">Total</span>
          <span className="text-xl font-bold text-orange-700">{formatMoney(total)}</span>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Registrando…' : 'Registrar pedido'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
