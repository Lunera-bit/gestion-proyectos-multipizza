import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { addDoc, collection, doc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { toast } from 'sonner'
import Modal from '../../components/Modal'
import { db } from '../../firebase/config'
import type { Insumo } from '../../types'

const schema = z.object({
  nombre: z.string().min(3, 'Mínimo 3 caracteres'),
  categoria: z.string().min(2, 'Indica una categoría'),
  unidad: z.string().min(1, 'Indica la unidad'),
  stockMinimo: z.string().refine((v) => Number(v) >= 0, 'Debe ser 0 o mayor'),
  precioUnitario: z.string().refine((v) => Number(v) >= 0, 'Debe ser 0 o mayor'),
  proveedor: z.string().min(2, 'Indica el proveedor'),
})

type FormValues = z.infer<typeof schema>

const vacio: FormValues = {
  nombre: '',
  categoria: '',
  unidad: 'kg',
  stockMinimo: '0',
  precioUnitario: '0',
  proveedor: '',
}

type Props = {
  open: boolean
  onClose: () => void
  insumo?: Insumo | null
}

export default function InsumoModal({ open, onClose, insumo }: Props) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: vacio })

  useEffect(() => {
    if (open) {
      reset(
        insumo
          ? {
              nombre: insumo.nombre,
              categoria: insumo.categoria,
              unidad: insumo.unidad,
              stockMinimo: String(insumo.stockMinimo),
              precioUnitario: String(insumo.precioUnitario),
              proveedor: insumo.proveedor,
            }
          : vacio
      )
    }
  }, [open, insumo, reset])

  async function onSubmit(values: FormValues) {
    const data = {
      nombre: values.nombre.trim(),
      categoria: values.categoria.trim(),
      unidad: values.unidad.trim(),
      stockMinimo: Number(values.stockMinimo),
      precioUnitario: Number(values.precioUnitario),
      proveedor: values.proveedor.trim(),
      updatedAt: serverTimestamp(),
    }

    try {
      if (insumo) {
        await updateDoc(doc(db, 'insumos', insumo.id), data)
        toast.success('Insumo actualizado')
      } else {
        await addDoc(collection(db, 'insumos'), {
          ...data,
          stockActual: 0,
          activo: true,
          createdAt: serverTimestamp(),
        })
        toast.success('Insumo registrado')
      }
      onClose()
    } catch {
      toast.error('No se pudo guardar el insumo')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={insumo ? 'Editar insumo' : 'Nuevo insumo'}
      description="Los campos marcados son obligatorios."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label" htmlFor="nombre">Nombre del insumo</label>
          <input id="nombre" className="input" placeholder="Ej. Queso mozzarella" {...register('nombre')} />
          {errors.nombre && <p className="mt-1 text-xs text-rose-600">{errors.nombre.message}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="categoria">Categoría</label>
            <input id="categoria" className="input" placeholder="Lácteos" {...register('categoria')} />
            {errors.categoria && <p className="mt-1 text-xs text-rose-600">{errors.categoria.message}</p>}
          </div>
          <div>
            <label className="label" htmlFor="unidad">Unidad</label>
            <select id="unidad" className="input" {...register('unidad')}>
              <option value="kg">kg</option>
              <option value="g">g</option>
              <option value="L">L</option>
              <option value="ml">ml</option>
              <option value="und">und</option>
            </select>
            {errors.unidad && <p className="mt-1 text-xs text-rose-600">{errors.unidad.message}</p>}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="stockMinimo">Stock mínimo</label>
            <input id="stockMinimo" type="number" step="0.01" className="input" {...register('stockMinimo')} />
            {errors.stockMinimo && <p className="mt-1 text-xs text-rose-600">{errors.stockMinimo.message}</p>}
          </div>
          <div>
            <label className="label" htmlFor="precioUnitario">Precio unitario (S/)</label>
            <input id="precioUnitario" type="number" step="0.01" className="input" {...register('precioUnitario')} />
            {errors.precioUnitario && <p className="mt-1 text-xs text-rose-600">{errors.precioUnitario.message}</p>}
          </div>
        </div>

        <div>
          <label className="label" htmlFor="proveedor">Proveedor</label>
          <input id="proveedor" className="input" placeholder="Distribuidora…" {...register('proveedor')} />
          {errors.proveedor && <p className="mt-1 text-xs text-rose-600">{errors.proveedor.message}</p>}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Guardando…' : insumo ? 'Guardar cambios' : 'Registrar insumo'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
