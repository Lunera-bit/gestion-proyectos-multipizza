import admin from 'firebase-admin'
import { readFileSync } from 'node:fs'

const serviceAccount = JSON.parse(readFileSync('serviceAccount.json', 'utf8'))

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: process.env.VITE_FIREBASE_PROJECT_ID || 'multipizza-1',
})

const db = admin.firestore()
const nombreQA = 'Insumo Prueba QA'

const insumos = await db.collection('insumos').where('nombre', '==', nombreQA).get()
const ids = insumos.docs.map((doc) => doc.id)

if (ids.length === 0) {
  console.log('No había datos QA para limpiar.')
  process.exit(0)
}

const lotes = await db.collection('lotes').where('insumoId', 'in', ids).get()
const movimientos = await db.collection('movimientos').where('insumoId', 'in', ids).get()

const batch = db.batch()
for (const doc of [...insumos.docs, ...lotes.docs, ...movimientos.docs]) {
  batch.delete(doc.ref)
}
await batch.commit()

console.log(`Limpiado: ${insumos.size} insumo, ${lotes.size} lotes, ${movimientos.size} movimientos.`)
