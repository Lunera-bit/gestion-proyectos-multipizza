import admin from 'firebase-admin'
import { readFileSync } from 'node:fs'

const serviceAccount = JSON.parse(readFileSync('serviceAccount.json', 'utf8'))

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: process.env.VITE_FIREBASE_PROJECT_ID || 'multipizza-1',
})

const db = admin.firestore()
const codigos = ['MP-004', 'MP-005']

const pedidos = await db.collection('pedidos').where('codigo', 'in', codigos).get()
const ids = pedidos.docs.map((doc) => doc.id)

if (ids.length === 0) {
  console.log('No había pedidos QA para limpiar.')
  process.exit(0)
}

const movimientos = await db.collection('movimientos').where('pedidoId', 'in', ids).get()
const batch = db.batch()

for (const doc of [...pedidos.docs, ...movimientos.docs]) {
  batch.delete(doc.ref)
}

for (const doc of movimientos.docs) {
  const data = doc.data()
  const cantidad = Number(data.cantidad) || 0
  if (data.loteId) {
    batch.update(db.collection('lotes').doc(data.loteId), {
      cantidadDisponible: admin.firestore.FieldValue.increment(cantidad),
    })
  }
  batch.update(db.collection('insumos').doc(data.insumoId), {
    stockActual: admin.firestore.FieldValue.increment(cantidad),
  })
}

await batch.commit()
console.log(
  `Limpiado: ${pedidos.size} pedidos y ${movimientos.size} movimientos; stock restaurado.`
)
