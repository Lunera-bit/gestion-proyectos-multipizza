import { useEffect } from 'react'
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
import { toast } from 'sonner'
import Modal from '../../components/Modal'
import { useAuth } from '../../auth/AuthProvider'
import { db } from '../../firebase/config'
import { fromDateInputValue, toDateInputValue } from '../../lib/format'
import { consumirLotes } from '../../lib/peps'
import type { Insumo, Lote, TipoMovimiento } from '../../types'

const schema = z
  .object({
    tipo: z.enum(['entrada', 'salida', 'merma']),
    insumoId: z.string().min(1, 'Selecciona un insumo'),
    cantidad: z.string().refine((v) => Number(v) > 0, 'Debe ser mayor a 0'),
    motivo: z.string().min(3, 'Mínimo 3 caracteres'),
    fecha: z.string().min(1, 'Selecciona la fecha'),
    fechaVencimiento: z.string(),
    costoUnitario: z.string(),
  })
  .superRefine((data, ctx) => {
    if (data.tipo === 'entrada') {
      if (!data.fechaVencimiento) {
        ctx.addIssue({ code: 'custom', path: ['fechaVencimiento'], message: 'Indica el vencimiento' })
      }
      if (Number(data.costoUnitario) < 0) {
        ctx.addIssue({ code: 'custom', path: ['costoUnitario'], message: 'Debe ser 0 o mayor' })
      }
    }
  })

type FormValues = z.infer<typeof schema>

type Props = {
  open: boolean
  onClose: () => void
  insumos: Insumo[]
  lotes: Lote[]
}

export default function MovimientoModal({ open, onClose, insumos, lotes }: Props) {
  const { user, perfil } = useAuth()
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      tipo: 'entrada',
      insumoId: '',
      cantidad: '1',
      motivo: '',
      fecha: toDateInputValue(new Date()),
      fechaVencimiento: '',
      costoUnitario: '0',
    },
  })

  const tipo = watch('tipo')

  useEffect(() => {
    if (open) {
      reset({
        tipo: 'entrada',
        insumoId: insumos[0]?.id || '',
        cantidad: '1',
        motivo: '',
        fecha: toDateInputValue(new Date()),
        fechaVencimiento: '',
        costoUnitario: '0',
      })
    }
  }, [open, insumos, reset])

  async function onSubmit(values: FormValues) {
    const insumo = insumos.find((i) => i.id === values.insumoId)
    if (!insumo) throw new Error('Selecciona un insumo válido')

    const cantidad = Number(values.cantidad)
    const fecha = Timestamp.fromDate(fromDateInputValue(values.fecha))
    const tipo = values.tipo as TipoMovimiento
    const batch = writeBatch(db)
    const movimientoRef = doc(collection(db, 'movimientos'))
    const usuario = {
      usuarioId: user?.uid || '',
      usuarioNombre: perfil?.nombre || 'Usuario',
    }

    if (tipo === 'entrada') {
      const loteRef = doc(collection(db, 'lotes'))
      batch.set(loteRef, {
        insumoId: insumo.id,
        cantidadInicial: cantidad,
        cantidadDisponible: cantidad,
        fechaIngreso: fecha,
        fechaVencimiento: Timestamp.fromDate(fromDateInputValue(values.fechaVencimiento)),
        costoUnitario: Number(values.costoUnitario),
        activo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
      batch.set(movimientoRef, {
        tipo,
        insumoId: insumo.id,
        loteId: loteRef.id,
        cantidad,
        motivo: values.motivo.trim(),
        fecha,
        ...usuario,
        createdAt: serverTimestamp(),
      })
      batch.update(doc(db, 'insumos', insumo.id), {
        stockActual: increment(cantidad),
        updatedAt: serverTimestamp(),
      })
    } else {
      const lotesDelInsumo = lotes.filter((lote) => lote.insumoId === insumo.id)
      const { asignaciones, faltante } = consumirLotes(
        lotesDelInsumo,
        cantidad,
        tipo === 'merma'
      )

      if (faltante > 0) {
        throw new Error(
          `Stock disponible insuficiente. Faltan ${faltante} ${insumo.unidad}. Registra una entrada primero.`
        )
      }

      for (const asignacion of asignaciones) {
        batch.update(doc(db, 'lotes', asignacion.loteId), {
          cantidadDisponible: increment(-asignacion.cantidad),
          updatedAt: serverTimestamp(),
        })
        const ref = doc(collection(db, 'movimientos'))
        batch.set(ref, {
          tipo,
          insumoId: insumo.id,
          loteId: asignacion.loteId,
          cantidad: asignacion.cantidad,
          motivo: values.motivo.trim(),
          fecha,
          ...usuario,
          createdAt: serverTimestamp(),
        })
      }

      batch.update(doc(db, 'insumos', insumo.id), {
        stockActual: increment(-cantidad),
        updatedAt: serverTimestamp(),
      })
    }

    try {
      await batch.commit()
      toast.success(
        tipo === 'entrada'
          ? 'Entrada registrada y stock actualizado'
          : tipo === 'merma'
            ? 'Merma registrada con PEPS'
            : 'Salida registrada con PEPS'
      )
      onClose()
    } catch (error) {
      toast.error((error as Error).message || 'No se pudo registrar el movimiento')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Registrar movimiento"
      description="Las salidas y mermas consumen lotes con el método PEPS."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label" htmlFor="tipo">Tipo de movimiento</label>
          <select id="tipo" className="input" {...register('tipo')}>
            <option value="entrada">Entrada de insumos</option>
            <option value="salida">Salida / consumo</option>
            <option value="merma">Merma o pérdida</option>
          </select>
        </div>

        <div>
          <label className="label" htmlFor="insumoId">Insumo</label>
          <select id="insumoId" className="input" {...register('insumoId')}>
            {insumos.map((insumo) => (
              <option key={insumo.id} value={insumo.id}>
                {insumo.nombre} — {insumo.stockActual} {insumo.unidad}
              </option>
            ))}
          </select>
          {errors.insumoId && <p className="mt-1 text-xs text-rose-600">{errors.insumoId.message}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="cantidad">Cantidad</label>
            <input id="cantidad" type="number" step="0.01" className="input" {...register('cantidad')} />
            {errors.cantidad && <p className="mt-1 text-xs text-rose-600">{errors.cantidad.message}</p>}
          </div>
          <div>
            <label className="label" htmlFor="fecha">Fecha</label>
            <input id="fecha" type="date" className="input" {...register('fecha')} />
            {errors.fecha && <p className="mt-1 text-xs text-rose-600">{errors.fecha.message}</p>}
          </div>
        </div>

        {tipo === 'entrada' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="fechaVencimiento">Fecha de vencimiento</label>
              <input id="fechaVencimiento" type="date" className="input" {...register('fechaVencimiento')} />
              {errors.fechaVencimiento && (
                <p className="mt-1 text-xs text-rose-600">{errors.fechaVencimiento.message}</p>
              )}
            </div>
            <div>
              <label className="label" htmlFor="costoUnitario">Costo unitario (S/)</label>
              <input id="costoUnitario" type="number" step="0.01" className="input" {...register('costoUnitario')} />
            </div>
          </div>
        )}

        <div>
          <label className="label" htmlFor="motivo">Motivo</label>
          <input
            id="motivo"
            className="input"
            placeholder="Ej. Compra semanal / Consumo por pedido / Insumo vencido"
            {...register('motivo')}
          />
          {errors.motivo && <p className="mt-1 text-xs text-rose-600">{errors.motivo.message}</p>}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Registrando…' : 'Registrar movimiento'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
