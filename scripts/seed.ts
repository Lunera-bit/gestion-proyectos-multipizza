import admin from 'firebase-admin'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const serviceAccountPath = path.resolve(process.cwd(), 'serviceAccount.json')

if (!existsSync(serviceAccountPath)) {
  throw new Error(
    'No se encontró serviceAccount.json en la raíz del proyecto. Descarga la clave privada de Firebase (Admin SDK) y guárdala ahí antes de ejecutar npm run seed.'
  )
}

const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'))
const projectId = process.env.VITE_FIREBASE_PROJECT_ID || 'multipizza-1'

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId,
})

const db = admin.firestore()
const auth = admin.auth()

const now = new Date()
const daysFromNow = (days: number) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000)

const demoUsers = [
  { email: 'admin@multipizza.local', password: 'Multipizza2026!', nombre: 'Administrador Multipizza', role: 'admin' },
  { email: 'almacen@multipizza.local', password: 'Multipizza2026!', nombre: 'Encargado de Almacén', role: 'almacen' },
  { email: 'caja@multipizza.local', password: 'Multipizza2026!', nombre: 'Cajero Multipizza', role: 'caja' },
] as const

const uids: Record<string, string> = {}

async function seedUsers() {
  for (const user of demoUsers) {
    let record
    try {
      record = await auth.getUserByEmail(user.email)
    } catch {
      record = await auth.createUser({
        email: user.email,
        password: user.password,
        displayName: user.nombre,
        emailVerified: true,
      })
    }

    await auth.setCustomUserClaims(record.uid, { role: user.role })
    uids[user.role] = record.uid

    await db.collection('usuarios').doc(record.uid).set(
      {
        uid: record.uid,
        nombre: user.nombre,
        email: user.email,
        rol: user.role,
        activo: true,
        createdAt: now,
        updatedAt: now,
      },
      { merge: true }
    )
  }
  console.log('✓ Usuarios demo y claims creados')
}

type InsumoSeed = {
  id: string
  nombre: string
  categoria: string
  unidad: string
  stockMinimo: number
  precioUnitario: number
  proveedor: string
}

const insumos: InsumoSeed[] = [
  { id: 'queso', nombre: 'Queso mozzarella', categoria: 'Lácteos', unidad: 'kg', stockMinimo: 8, precioUnitario: 18.5, proveedor: 'Distribuidora Las Brisas' },
  { id: 'tomate', nombre: 'Tomate italiano', categoria: 'Verduras', unidad: 'kg', stockMinimo: 6, precioUnitario: 7.2, proveedor: 'Mercado Huamantanga' },
  { id: 'harina', nombre: 'Harina de trigo', categoria: 'Granos', unidad: 'kg', stockMinimo: 10, precioUnitario: 4.8, proveedor: 'Molinos del Norte' },
  { id: 'pepperoni', nombre: 'Pepperoni', categoria: 'Embutidos', unidad: 'kg', stockMinimo: 3, precioUnitario: 26.0, proveedor: 'Distribuidora Las Brisas' },
  { id: 'cebolla', nombre: 'Cebolla roja', categoria: 'Verduras', unidad: 'kg', stockMinimo: 4, precioUnitario: 3.9, proveedor: 'Mercado Huamantanga' },
  { id: 'aceitunas', nombre: 'Aceitunas negras', categoria: 'Conservas', unidad: 'kg', stockMinimo: 2, precioUnitario: 15.0, proveedor: 'Edu Stock Perú' },
  { id: 'pollo', nombre: 'Pollo desmechado', categoria: 'Cárnicos', unidad: 'kg', stockMinimo: 3, precioUnitario: 12.5, proveedor: 'Avícola San Carlos' },
  { id: 'champinones', nombre: 'Champiñones', categoria: 'Verduras', unidad: 'kg', stockMinimo: 2, precioUnitario: 11.0, proveedor: 'Mercado Huamantanga' },
  { id: 'aceite', nombre: 'Aceite de oliva', categoria: 'Condimentos', unidad: 'L', stockMinimo: 5, precioUnitario: 22.0, proveedor: 'Edu Stock Perú' },
  { id: 'sal', nombre: 'Sal', categoria: 'Condimentos', unidad: 'kg', stockMinimo: 5, precioUnitario: 2.0, proveedor: 'Edu Stock Perú' },
]

type LoteSeed = {
  id: string
  insumoId: string
  cantidad: number
  fechaIngreso: Date
  fechaVencimiento: Date
  costoUnitario: number
}

const lotes: LoteSeed[] = [
  { id: 'queso-l1', insumoId: 'queso', cantidad: 4, fechaIngreso: daysFromNow(-40), fechaVencimiento: daysFromNow(-2), costoUnitario: 17.0 },
  { id: 'queso-l2', insumoId: 'queso', cantidad: 6, fechaIngreso: daysFromNow(-20), fechaVencimiento: daysFromNow(2), costoUnitario: 18.0 },
  { id: 'queso-l3', insumoId: 'queso', cantidad: 10, fechaIngreso: daysFromNow(-5), fechaVencimiento: daysFromNow(45), costoUnitario: 18.5 },
  { id: 'tomate-l1', insumoId: 'tomate', cantidad: 12, fechaIngreso: daysFromNow(-3), fechaVencimiento: daysFromNow(3), costoUnitario: 7.0 },
  { id: 'harina-l1', insumoId: 'harina', cantidad: 25, fechaIngreso: daysFromNow(-15), fechaVencimiento: daysFromNow(60), costoUnitario: 4.5 },
  { id: 'pepperoni-l1', insumoId: 'pepperoni', cantidad: 8, fechaIngreso: daysFromNow(-8), fechaVencimiento: daysFromNow(15), costoUnitario: 25.0 },
  { id: 'cebolla-l1', insumoId: 'cebolla', cantidad: 9, fechaIngreso: daysFromNow(-4), fechaVencimiento: daysFromNow(6), costoUnitario: 3.7 },
  { id: 'aceitunas-l1', insumoId: 'aceitunas', cantidad: 5, fechaIngreso: daysFromNow(-30), fechaVencimiento: daysFromNow(90), costoUnitario: 14.5 },
  { id: 'pollo-l1', insumoId: 'pollo', cantidad: 7, fechaIngreso: daysFromNow(-2), fechaVencimiento: daysFromNow(2), costoUnitario: 12.0 },
  { id: 'champinones-l1', insumoId: 'champinones', cantidad: 4, fechaIngreso: daysFromNow(-1), fechaVencimiento: daysFromNow(1), costoUnitario: 10.5 },
  { id: 'aceite-l1', insumoId: 'aceite', cantidad: 20, fechaIngreso: daysFromNow(-60), fechaVencimiento: daysFromNow(120), costoUnitario: 21.0 },
  { id: 'sal-l1', insumoId: 'sal', cantidad: 30, fechaIngreso: daysFromNow(-90), fechaVencimiento: daysFromNow(365), costoUnitario: 1.9 },
]

type IngredienteReceta = { insumoId: string; cantidad: number }

type ProductoSeed = {
  id: string
  nombre: string
  descripcion: string
  precio: number
  ingredientes: IngredienteReceta[]
}

const productos: ProductoSeed[] = [
  {
    id: 'margarita',
    nombre: 'Pizza Margarita',
    descripcion: 'Queso mozzarella, tomate italiano, aceite de oliva y sal.',
    precio: 28,
    ingredientes: [
      { insumoId: 'queso', cantidad: 0.15 },
      { insumoId: 'tomate', cantidad: 0.2 },
      { insumoId: 'harina', cantidad: 0.18 },
      { insumoId: 'aceite', cantidad: 0.02 },
      { insumoId: 'sal', cantidad: 0.01 },
    ],
  },
  {
    id: 'pepperoni-pizza',
    nombre: 'Pizza Pepperoni',
    descripcion: 'Queso mozzarella, tomate y pepperoni.',
    precio: 34,
    ingredientes: [
      { insumoId: 'queso', cantidad: 0.15 },
      { insumoId: 'tomate', cantidad: 0.18 },
      { insumoId: 'harina', cantidad: 0.18 },
      { insumoId: 'pepperoni', cantidad: 0.08 },
      { insumoId: 'aceite', cantidad: 0.02 },
      { insumoId: 'sal', cantidad: 0.01 },
    ],
  },
  {
    id: 'cuatro-quesos',
    nombre: 'Pizza Cuatro Quesos',
    descripcion: 'Extra de quesos con base de tomate suave.',
    precio: 38,
    ingredientes: [
      { insumoId: 'queso', cantidad: 0.25 },
      { insumoId: 'harina', cantidad: 0.18 },
      { insumoId: 'aceite', cantidad: 0.02 },
      { insumoId: 'sal', cantidad: 0.01 },
    ],
  },
  {
    id: 'vegetariana',
    nombre: 'Pizza Vegetariana',
    descripcion: 'Tomate, cebolla, champiñones y aceitunas.',
    precio: 32,
    ingredientes: [
      { insumoId: 'queso', cantidad: 0.12 },
      { insumoId: 'tomate', cantidad: 0.2 },
      { insumoId: 'cebolla', cantidad: 0.08 },
      { insumoId: 'champinones', cantidad: 0.08 },
      { insumoId: 'aceitunas', cantidad: 0.05 },
      { insumoId: 'harina', cantidad: 0.18 },
      { insumoId: 'aceite', cantidad: 0.02 },
      { insumoId: 'sal', cantidad: 0.01 },
    ],
  },
]

async function seedInventory() {
  const stockPorInsumo: Record<string, number> = {}

  for (const lote of lotes) {
    stockPorInsumo[lote.insumoId] = (stockPorInsumo[lote.insumoId] || 0) + lote.cantidad

    await db.collection('lotes').doc(lote.id).set({
      ...lote,
      cantidadInicial: lote.cantidad,
      cantidadDisponible: lote.cantidad,
      activo: true,
      createdAt: now,
      updatedAt: now,
    })

    await db.collection('movimientos').doc(`entrada-${lote.id}`).set({
      tipo: 'entrada',
      insumoId: lote.insumoId,
      loteId: lote.id,
      cantidad: lote.cantidad,
      motivo: 'Ingreso inicial de inventario',
      fecha: lote.fechaIngreso,
      usuarioId: uids.almacen,
      usuarioNombre: 'Encargado de Almacén',
      createdAt: now,
    })
  }

  for (const insumo of insumos) {
    await db.collection('insumos').doc(insumo.id).set({
      ...insumo,
      stockActual: stockPorInsumo[insumo.id] || 0,
      activo: true,
      createdAt: now,
      updatedAt: now,
    })
  }

  await db.collection('movimientos').doc('merma-demo-1').set({
    tipo: 'merma',
    insumoId: 'tomate',
    loteId: 'tomate-l1',
    cantidad: 1.5,
    motivo: 'Tomate en mal estado al revisar almacén',
    fecha: daysFromNow(-2),
    usuarioId: uids.almacen,
    usuarioNombre: 'Encargado de Almacén',
    createdAt: now,
  })

  await db.collection('movimientos').doc('merma-demo-2').set({
    tipo: 'merma',
    insumoId: 'queso',
    loteId: 'queso-l1',
    cantidad: 0.8,
    motivo: 'Queso vencido retirado de circulación',
    fecha: daysFromNow(-1),
    usuarioId: uids.almacen,
    usuarioNombre: 'Encargado de Almacén',
    createdAt: now,
  })

  for (const producto of productos) {
    await db.collection('productos').doc(producto.id).set({
      ...producto,
      activo: true,
      createdAt: now,
      updatedAt: now,
    })
  }

  console.log('✓ Insumos, lotes, movimientos y productos sembrados')
}

function itemFromProducto(producto: ProductoSeed, cantidad: number) {
  return {
    productoId: producto.id,
    nombre: producto.nombre,
    cantidad,
    precioUnitario: producto.precio,
    subtotal: Number((producto.precio * cantidad).toFixed(2)),
    ingredientes: producto.ingredientes.map((i) => ({
      ...i,
      cantidadTotal: Number((i.cantidad * cantidad).toFixed(3)),
    })),
  }
}

async function seedPedidos() {
  const margarita = productos[0]
  const pepperoni = productos[1]
  const vegetariana = productos[3]

  const pedidos = [
    {
      id: 'pedido-demo-001',
      codigo: 'MP-001',
      cliente: 'Cliente mostrador',
      tipo: 'mostrador',
      estado: 'pendiente',
      items: [itemFromProducto(margarita, 2), itemFromProducto(pepperoni, 1)],
      total: Number((margarita.precio * 2 + pepperoni.precio).toFixed(2)),
      notas: 'Sin cebolla en la margarita',
      fechaCreacion: daysFromNow(0),
      fechaActualizacion: daysFromNow(0),
      usuarioId: uids.caja,
      usuarioNombre: 'Cajero Multipizza',
    },
    {
      id: 'pedido-demo-002',
      codigo: 'MP-002',
      cliente: 'Señora Rosa',
      tipo: 'delivery',
      estado: 'preparacion',
      items: [itemFromProducto(vegetariana, 1), itemFromProducto(margarita, 1)],
      total: Number((vegetariana.precio + margarita.precio).toFixed(2)),
      notas: 'Entregar en 30 minutos',
      fechaCreacion: daysFromNow(-1),
      fechaActualizacion: daysFromNow(-1),
      usuarioId: uids.caja,
      usuarioNombre: 'Cajero Multipizza',
    },
    {
      id: 'pedido-demo-003',
      codigo: 'MP-003',
      cliente: 'Familia Torres',
      tipo: 'mesa',
      estado: 'completado',
      items: [itemFromProducto(pepperoni, 3)],
      total: Number((pepperoni.precio * 3).toFixed(2)),
      notas: '',
      fechaCreacion: daysFromNow(-2),
      fechaActualizacion: daysFromNow(-2),
      usuarioId: uids.caja,
      usuarioNombre: 'Cajero Multipizza',
    },
  ]

  for (const pedido of pedidos) {
    await db.collection('pedidos').doc(pedido.id).set({
      ...pedido,
      createdAt: now,
    })
  }

  await db.collection('configAlertas').doc('general').set({
    diasAlerta: 3,
    activo: true,
    updatedAt: now,
  })

  console.log('✓ Pedidos de ejemplo y configuración de alertas creados')
}

async function main() {
  console.log(`Usando proyecto: ${projectId}`)
  await seedUsers()
  await seedInventory()
  await seedPedidos()
  console.log('\nSeed completado. Usuarios demo:')
  for (const user of demoUsers) {
    console.log(`  ${user.email} / ${user.password} -> ${user.role}`)
  }
}

main().catch((error) => {
  console.error('Error durante el seed:', error)
  process.exit(1)
})
