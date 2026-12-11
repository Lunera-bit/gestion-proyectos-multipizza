# Multipizza POS/ERP — MVP

Sistema web de gestión operativa para Multipizza: inventario con PEPS, alertas de vencimiento, pedidos en tiempo real, reportes y control de roles. Conectado directamente al proyecto Firebase **`multipizza-1`**.

## Estado del MVP

Etapas 1–7 completadas y verificadas:

| Etapa | Módulo | Estado |
| --- | --- | --- |
| 1–2 | Arquitectura, Firestore, reglas y datos demo | ✅ |
| 3 | Inventario (CRUD, entradas/salidas/mermas, PEPS) | ✅ |
| 4 | Vencimientos (KPIs, filtros, orden PEPS) | ✅ |
| 5 | Pedidos (creación, descuento atómico de stock, estados) | ✅ |
| 6 | Reportes (filtros, gráficos, exportación CSV) | ✅ |
| 7 | Usuarios y roles (lectura en tiempo real, gestión vía Admin SDK) | ✅ |
| — | Panel con gráficos y evidencia visual | ✅ |

## Stack

React 18 + Vite + TypeScript · Tailwind CSS · Firebase Auth/Firestore SDK · React Router · React Hook Form + Zod · Recharts · Sonner.

## Requisitos

- Node 20+
- Proyecto Firebase `multipizza-1` con **Firestore** y **Authentication** habilitados
- Firebase CLI autenticada para publicar reglas

## Configuración

```powershell
cd D:\Temp
npm install
```

1. Copia `.env.example` a `.env.local` y completa los valores de la configuración web de Firebase (el `projectId` ya es `multipizza-1`).
2. Descarga la clave privada del SDK de Admin (Firebase Console → Configuración del proyecto → Cuentas de servicio) y guárdala como `D:\Temp\serviceAccount.json`. **Este archivo está ignorado por Git y no debe compartirse.**
3. Siembra o reinicia los datos demo:

   ```powershell
   npm run seed
   ```

4. Publica las reglas de seguridad:

   ```powershell
   npx firebase deploy --only firestore:rules --project multipizza-1
   ```

   > No se usa `deploy --force`. Los índices avisados son preexistentes y no bloquean las consultas del MVP.

## Credenciales demo

Contraseña para todas: `Multipizza2026!`

| Correo | Rol | Módulos |
| --- | --- | --- |
| `admin@multipizza.local` | Administrador | Todos |
| `almacen@multipizza.local` | Almacén | Panel, Inventario, Vencimientos, Reportes |
| `caja@multipizza.local` | Caja | Panel, Pedidos |

## Comandos útiles

```powershell
npm run dev                 # Servidor en http://127.0.0.1:5173
npm run build               # tsc --noEmit + build de producción
npm run typecheck           # Solo verificación de tipos
npm run seed                # Reinsertar datos demo (usa Admin SDK)
npm run set-usuario -- <email> <admin|almacen|caja> [activo|inactivo]
npx tsx scripts/verify.ts   # Contar colecciones y mostrar claims
```

Ejemplo de cambio de rol:

```powershell
npm run set-usuario -- caja@multipizza.local almacen activo
```

El script actualiza el **custom claim** en Firebase Auth, el estado `disabled` y el documento `usuarios/{uid}` en la misma ejecución. El usuario debe cerrar sesión y volver a entrar para refrescar permisos. Esto no puede hacerse desde el navegador por seguridad.

## Arquitectura

```text
src/
  firebase/     Configuración de Firebase Auth/Firestore
  auth/         AuthProvider: perfil, claims y permisos (can)
  components/   Layout responsive, ProtectedRoute, Modal
  lib/          peps.ts, format.ts, constants.ts
  modules/
    auth/       LoginPage
    dashboard/  KPIs + gráficos (semáforo, dona, pedidos)
    inventory/  Insumos y movimientos con PEPS
    expiry/     Lotes, estado y días para vencer
    orders/     Pedidos y descuento atómico de stock
    reports/    Filtros, gráficos y CSV
    users/      Usuarios y gestión de accesos
scripts/
  seed.ts               Datos demo + claims
  set-usuario.ts        Cambio de rol/estado (Admin SDK)
  verify.ts             Verificación de colecciones y claims
  cleanup-qa.ts         Limpieza de datos de prueba
  cleanup-pedidos-qa.ts Limpieza de pedidos QA y restauración de stock
```

### Colecciones Firestore

| Colección | Contenido |
| --- | --- |
| `usuarios/{uid}` | Espejo del perfil: `nombre`, `email`, `rol`, `activo` |
| `insumos/{id}` | Stock actual, mínimo, precio, proveedor |
| `lotes/{id}` | Cantidad disponible, ingreso, vencimiento, costo |
| `movimientos/{id}` | Entrada, salida o merma con responsable y fecha |
| `productos/{id}` | Receta (ingredientes y cantidades) y precio |
| `pedidos/{id}` | Items, total, estado, cliente y consumo PEPS |
| `configAlertas/general` | Días de alerta de vencimiento (3 por defecto) |

### PEPS / FIFO

`src/lib/peps.ts` consume primero el lote más antiguo con stock disponible. Cada operación (movimiento o pedido) usa un `writeBatch`: actualiza `cantidadDisponible` de los lotes, crea los movimientos y ajusta `stockActual` del insumo en una sola transacción atómica del lado cliente.

### Roles y reglas

- `admin`: acceso total.
- `almacen`: inventario, vencimientos, reportes y panel.
- `caja`: panel y pedidos; reglas permiten descontar **solo** `stockActual` y `cantidadDisponible` al crear pedidos.
- Las reglas en `firestore.rules` validan los **custom claims**, no los documentos, para que un cambio en Firestore no pueda escalar privilegios.

## Verificación

```powershell
npm run build
npx tsx scripts/verify.ts
```

Consulta el [manual de usuario](MANUAL.md) y la [evidencia visual](EVIDENCE.md) (capturas en `evidence/`).

En navegador se verificó:

- Carga en tiempo real de insumos, lotes, movimientos y pedidos.
- Filtros y KPIs en cada módulo, sin errores en consola.
- Creación de pedidos por `admin` y por `caja` con descuento PEPS; datos QA eliminados y stock restaurado.
- Guardias de ruta: `almacén` no ve Pedidos ni Usuarios; `caja` no ve Inventario ni Usuarios.
- Usuarios preexistentes (`lpalominopi01@ucvvirtual.edu.pe`, `peruanoclips@gmail.com`) se muestran sin alterarlos; el rol externo `delivery` aparece como "sin acceso al panel".

## Despliegue

La app está publicada en Firebase Hosting:

- URL: **https://multipizza-1.web.app**
- Proyecto: `multipizza-1`
- Comando usado: `npx firebase deploy --only hosting --project multipizza-1` (sin `--force`)

Si después de un despliegue aparece una versión anterior, hacer una recarga dura (`Ctrl+F5`) o abrir la URL con un parámetro nuevo; el navegador puede servir el `index.html` cacheado.

## Fuera del alcance

Integraciones de delivery, facturación electrónica, pasarelas de pago y características enterprise.

## Notas

- El bundle de producción avisa de chunks >500 kB por Recharts; es una advertencia, no un error.
- Las capturas requieren que la pestaña del navegador esté enfocada y visible.
