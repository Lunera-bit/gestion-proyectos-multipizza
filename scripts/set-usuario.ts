import admin from 'firebase-admin'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const roles = ['admin', 'almacen', 'caja'] as const
type Role = (typeof roles)[number]

const [email, rolArg, estadoArg] = process.argv.slice(2)

if (!email || !roles.includes(rolArg as Role) || (estadoArg && !['activo', 'inactivo'].includes(estadoArg))) {
  console.error('Uso: npm run set-usuario -- <email> <admin|almacen|caja> [activo|inactivo]')
  console.error('Ejemplo: npm run set-usuario -- caja@multipizza.local almacen activo')
  process.exit(1)
}

const serviceAccountPath = path.resolve(process.cwd(), 'serviceAccount.json')
if (!existsSync(serviceAccountPath)) {
  throw new Error('No se encontró serviceAccount.json en la raíz del proyecto.')
}

const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'))
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: process.env.VITE_FIREBASE_PROJECT_ID || 'multipizza-1',
})

const db = admin.firestore()
const auth = admin.auth()

const rol = rolArg as Role
const activo = estadoArg ? estadoArg === 'activo' : true

const usuario = await auth.getUserByEmail(email)

// Los custom claims solo se pueden cambiar desde el SDK de Admin (nunca desde el navegador).
await auth.setCustomUserClaims(usuario.uid, { ...(usuario.customClaims || {}), role: rol })
await auth.updateUser(usuario.uid, { disabled: !activo })

await db.collection('usuarios').doc(usuario.uid).set(
  {
    uid: usuario.uid,
    nombre: usuario.displayName || email,
    email,
    rol,
    activo,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  },
  { merge: true }
)

console.log(`✓ ${email} → rol=${rol}, estado=${activo ? 'activo' : 'inactivo'}`)
console.log('  El usuario debe cerrar sesión y volver a ingresar para refrescar sus permisos.')
