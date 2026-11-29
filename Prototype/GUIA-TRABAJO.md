# Guía de Trabajo y Ensamblado — DeUnaAPP

Guía práctica para que cada integrante desarrolle su bloque por separado usando las pantallas de `Prototype/screens/` y **William** ensamble todo en `Prototype/index.html`.

---

## 1. Regla principal
- **Nadie edita `Prototype/index.html` directo** mientras arma su bloque (solo William lo toca al final para ensamblar).
- Cada integrante toma sus pantallas de `Prototype/screens/`, les agrega la lógica en JS usando el estado compartido `DEUNA_STATE`, y entrega **su carpeta o sus archivos propios** (`bloqueX.html` + `bloqueX.js`).

---

## 2. Reglas comunes para los 4 bloques
Para que al ensamblar no haya conflictos ni errores:

1. **Solo el contenido interno:** de los `code.html` de Stitch se copia únicamente lo que va adentro de `<main>` (tarjetas, formularios, modales). **No** copiar `<head>`, `<header>` ni `<nav>`, porque ya están en `Prototype/index.html`.
2. **Prefijo obligatorio:** todos los `id="..."` y nombres de funciones deben empezar con el nombre del bloque:
   - Arianly: `bloqueA_`
   - Lisandro: `bloqueB_` y `bloqueC_`
   - Mateo: `bloqueD_`
   - William: `bloqueE_`
3. **Estado compartido único (`DEUNA_STATE`):** nadie crea su propio `localStorage`. Todos leen y modifican `DEUNA_STATE` (definido en `Prototype/index.html`) y, cada vez que cambian algo, llaman a:
   ```js
   saveState();
   renderAllBlocks();
   ```
4. **Helpers disponibles en `Prototype/index.html`:**
   - `showToast("Mensaje")` → muestra un aviso rápido arriba.
   - `navigateTo("explorar" | "publicar" | "ofertas" | "notificaciones" | "perfil-admin")` → cambia de pestaña.
   - `DEUNA_STATE.currentRole` → indica qué rol está activo (`"solicitante"`, `"oferente"`, `"administrador"`, `"cuenta_nueva"`).

---

## 3. Qué hace y qué entrega cada integrante

### Arianly — Bloque A (`bloqueA.html` + `bloqueA.js`)
- **Pantallas base:** `Prototype/screens/bloque-a-cuenta/01` a `04`
- **Qué debe funcionar:**
  - Registro / Login validando el tilde de `+18` y Términos y Condiciones.
  - Carga simulada de frente y dorso del DNI (cambia estado a `pendiente`; si está `rechazada`, permite volver a cargar).
  - Perfil único según `DEUNA_STATE.currentRole` (alternancia visual de rol, contador de `completados`, sin mostrar datos del DNI).
  - Guardar CBU / Alias / Mercado Pago en `DEUNA_STATE.usuarios[rol].medioCobro`.
- **Entrega:** `bloqueA_render()` pintando dentro de `#bloqueA_cuenta-root`.

### Lisandro — Bloques B y C (`bloqueB.html` + `bloqueB.js` y `bloqueC.html` + `bloqueC.js`)
- **Pantallas base:**
  - Bloque B: `Prototype/screens/bloque-b-publicaciones/01` y `02`
  - Bloque C: `Prototype/screens/bloque-c-exploracion-ofertas/01` a `04`
- **Qué debe funcionar:**
  - **Bloque B:** crear publicaciones en `DEUNA_STATE.publicaciones` con estado `en_revision` (con `duracionHoras` y categoría `Adultos (+18)` solo si el usuario está verificado). En *Mis publicaciones*, editar o pausar cancelando ofertas pendientes en `DEUNA_STATE.ofertas`.
  - **Bloque C:** filtrar `DEUNA_STATE.publicaciones` (solo `publicada`) por tipo, categoría y radio (mostrando siempre las remotas y ocultando autores bloqueados en `DEUNA_STATE.bloqueos`). Mostrar estado vacío si no hay resultados. Permitir descartar/interés, mandar oferta (crea ítem en `DEUNA_STATE.ofertas`) y en *Bandeja de ofertas* aceptar una oferta (rechaza las demás, cierra la publicación y crea la contratación pendiente de pago para Mateo).
- **Entrega:** `bloqueB_render()` en `#bloqueB_publicaciones-root`, y `bloqueC_render()` en `#bloqueC_explorar-root` + `#bloqueC_bandejas-root`.

### Mateo — Bloque D (`bloqueD.html` + `bloqueD.js`)
- **Pantallas base:** `Prototype/screens/bloque-d-contratacion/01` a `04`
- **Qué debe funcionar:**
  - Al aceptarse una oferta, mostrar la pasarela simulada con el cálculo `80% oferente / 20% plataforma`, pasar el pago a `retenido` en `DEUNA_STATE.contrataciones` y generar el comprobante digital.
  - Habilitar el chat simulado (texto e imagen de ejemplo con respuesta automática) y el botón de compartir ubicación en tiempo real.
  - Doble confirmación del servicio (al confirmar ambas partes, pasa a `liberado` y suma `+1` a `completados` de ambos).
  - Botón de cancelar contratación (reembolso total automático si cancelan ambos antes del servicio) y formulario de solicitar reembolso (agrega caso en `DEUNA_STATE.reclamos`).
- **Entrega:** `bloqueD_render()` pintando dentro de `#bloqueD_contratacion-root`.

---

## 4. Qué hace William — Bloque E + Ensamblado final en `Prototype/index.html`

### Paso 1: Armar el Bloque E (`bloqueE_render()`)
- **Pantallas base:** `Prototype/screens/bloque-e-seguridad-admin/01` a `07`
- **Qué debe funcionar:**
  - **Notificaciones (`#bloqueE_notificaciones-root`):** listar `DEUNA_STATE.notificaciones`, filtrar por tipo y marcar como leídas.
  - **Reportar y Bloquear:** modal reutilizable que guarda en `DEUNA_STATE.reportes` (si un usuario junta 3 reportes de distintos usuarios, notifica al admin) y en `DEUNA_STATE.bloqueos`.
  - **Panel Admin (`#bloqueE_admin-root`, visible solo con rol `administrador`):** 5 pestañas (`DNI`, `Publicaciones`, `Reportes 3+`, `Reclamos`, `Historial`):
    - Aprobar/rechazar DNI (simulando eliminación inmediata de fotos).
    - Aprobar/rechazar publicaciones en revisión.
    - Desestimar, suspender o eliminar cuentas reportadas.
    - Resolver reclamos viendo el chat asociado y aplicando reembolso total, parcial (monto + motivo) o rechazo.
    - Guardar cada acción en `DEUNA_STATE.historialAdmin`.

### Paso 2: Ensamblar todo en `Prototype/index.html`
1. Abrir `Prototype/index.html` (que ya tiene los comentarios guía).
2. Pegar el HTML/plantillas de cada integrante dentro de su contenedor correspondiente (`#bloqueA_cuenta-root`, `#bloqueB_publicaciones-root`, `#bloqueC_explorar-root`, `#bloqueC_bandejas-root`, `#bloqueD_contratacion-root`, `#bloqueE_notificaciones-root`, `#bloqueE_admin-root`).
3. Pegar el JS de cada uno en el `<script>` final, reemplazando las funciones vacías `bloqueA_render()` ... `bloqueE_render()`.
4. Si algún bloque trajo CSS propio, agregarlo arriba en la sección `ESTILOS PROPIOS POR BLOQUE` respetando los prefijos.
5. Verificar que `Prototype/index.html` abre con doble clic sin errores en consola.

---

## 5. Prueba final antes de la EGI (Gimena)
Con `Prototype/index.html` ya ensamblado, Gimena recorre el flujo completo de punta a punta:
1. Cambiar rol arriba a **Cuenta nueva** → registrar/cargar DNI.
2. Cambiar a **Administrador** → aprobar DNI y publicación.
3. Cambiar a **Solicitante** → explorar mazo, mandar oferta y pagar (`80/20`).
4. Cambiar a **Oferente** → aceptar oferta, usar chat simulado y confirmar servicio.
5. Probar el botón **Demo**: `+72 h` (vence oferta), `+48 h` (libera pago) y **Reiniciar datos de ejemplo**.
