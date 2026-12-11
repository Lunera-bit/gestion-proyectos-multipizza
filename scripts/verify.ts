import admin from 'firebase-admin'
import { readFileSync } from 'node:fs'

const serviceAccount = JSON.parse(readFileSync('serviceAccount.json', 'utf8'))

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: process.env.VITE_FIREBASE_PROJECT_ID || 'multipizza-1',
})

const db = admin.firestore()
const auth = admin.auth()

const collections = ['usuarios', 'insumos', 'lotes', 'movimientos', 'productos', 'pedidos', 'configAlertas']

console.log('Documentos por colección:')
for (const name of collections) {
  const snap = await db.collection(name).get()
  console.log(`  ${name.padEnd(15)} ${snap.size}`)
}

console.log('\nUsuarios demo y claims:')
for (const email of ['admin@multipizza.local', 'almacen@multipizza.local', 'caja@multipizza.local']) {
  const user = await auth.getUserByEmail(email)
  console.log(`  ${email.padEnd(28)} role=${user.customClaims?.role ?? 'SIN ROLE'}`)
}
