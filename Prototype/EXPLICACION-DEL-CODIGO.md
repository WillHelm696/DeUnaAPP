# Explicación del código — DeUnaAPP (prototipo en un solo HTML)

> Este documento explica, de forma clara y para todo el equipo, **qué hace el código** de
> [Prototype/index.html](index.html), **cómo se adapta** a los diagramas de clases/patrones y
> user flows, y **qué datos de ejemplo** trae precargados para probar todas las funcionalidades.

---

## 1. Qué es este archivo

`Prototype/index.html` es el **prototipo funcional completo y autocontenido** del MVP de DeUnaAPP:

- **HTML único** con 5 vistas (`explorar`, `publicar`, `ofertas`, `notificaciones`, `perfil-admin`) y contenedor global de modales (`#bloqueE_modal-root`, `#demo-modal`).
- **CSS compilado inline** (Tailwind + tokens de diseño) y **fuentes embebidas en Base64** (`Plus Jakarta Sans` y `Material Symbols Outlined`), con `0` URLs externas para funcionar **100% sin internet**.
- **Un único `<script>`** con el estado compartido (`DEUNA_STATE`), la capa de dominio/patrones y la lógica modular por bloques (`bloqueA_` a `bloqueE_`).
- Persistencia en `localStorage` bajo la clave versionada `deunaapp_prototype_state_v3` (`STATE_VERSION = 3`) con manejo de errores (`try/catch`) y fusión defensiva con `DEFAULT_STATE`.

---

## 2. Mapa del código (qué hace cada bloque)

### Shell y Panel Demo
- `loadState()`, `saveState()`, `resetDemoData()`: carga/guarda en `localStorage` y reinicia a la semilla `DEFAULT_STATE`.
- `navigateTo(viewId)`, `switchRole(role)`, `vistasPermitidas()`, `updateShellUI()`: navegación entre vistas, visibilidad según rol/verificación, radio dinámico en header (`Mendoza · X km`), etiquetas legibles y contador de avisos sin leer.
- `advanceHours(hours)`:
  - `+72 h`: vence ofertas `pendiente` → `vencida` y notifica.
  - `+24 h`: cancela contrataciones impagas (`estadoPago === "pendiente"`), pasa a `cancelada`, reabre la publicación y notifica a ambas partes.
  - `+48 h`: libera contrataciones `retenido` sin reclamo → `liberado` y suma `+1` completado a ambas partes.
- `simularPagoFalla(true)`: simula tarjeta rechazada para probar reintentos en la pasarela.

### Bloque A — Cuenta y verificación (`bloqueA_*`)
- Registro e inicio de sesión simulados (`cuenta_nueva`).
- Carga de DNI (frente y dorso simulados) → `pendiente` / `rechazada` / `verificada`.
- Al aprobar o rechazar el DNI (`bloqueA_aplicarEstado`), se eliminan las fotos cargadas (`RF-45`, `RNF-03`).
- Perfil único (vista propia editable y vista pública previa) y configuración de medio de cobro.

### Bloque B — Publicaciones (`bloqueB_*`)
- Alta de publicación (`ofrecido` o `solicitado`, `presencial` o `remota`, incluyendo categoría restringida `Adultos (+18)` solo para cuentas verificadas) → entra en `en_revision`.
- Editar (vuelve a `en_revision`) o pausar: cancela ofertas pendientes y notifica (`RF-22`, `RN-07`).
- Reanudar publicación pausada y desglose 80/20 en vivo.

### Bloque C — Exploración y ofertas (`bloqueC_*`)
- Mazo de tarjetas filtrable por tipo, categoría, radio (`5` / `10` / `25` / `50 km`) y solo remotos. Las publicaciones `Adultos (+18)` no se muestran a cuentas sin verificar.
- **Swipe táctil/puntero (`RF-14`):** arrastrar `#bloqueC_tarjeta` más de `80 px` a la derecha marca *Me interesa* y a la izquierda *Paso*, además de los botones dedicados.
- Envío de oferta con validación de fecha (`>= ahora`), tope de monto (`LimiteDeMonto`), ubicación propia en `oferta.ubicacion` (sin pisar la de la publicación) y GPS simulado.
- Bandejas de ofertas *Recibidas* y *Enviadas*, con aceptación (cierra publicación y crea contratación) y rechazo.

### Bloque D — Contratación (`bloqueD_*`)
- Selector múltiple (`#bloqueD_selector`) cuando el usuario tiene más de una contratación.
- Pasarela simulada (Visa `4242` / Mastercard `8899`) con retención en custodia (`80/20`).
- Comprobante digital con formato único (`#DU-00001-MZA`), copia y descarga.
- Chat simulado habilitado solo tras el pago, con envío de texto, imagen de ejemplo y ubicación compartida.
- Cierre con doble conformidad, cancelación de común acuerdo (antes del servicio), apertura de reclamo (congela fondos) y tarjeta **"Resolución del administrador"** con el desglose completo de reembolso total o parcial (`RF-32`).

### Bloque E — Seguridad, notificaciones y administración (`bloqueE_*`)
- Bandeja de avisos con filtros (`Todas`, `Ofertas`, `Mensajes`, `Servicio/Pagos`), `id` único en cada `Notificacion` y marcado individual/masivo como leída.
- Modal global de **Reportar o bloquear** (`#bloqueE_modal-root`) accesible desde *Explorar* y *Avisos*, excluyendo al administrador y a la cuenta propia. Al alcanzar **3 reportes de usuarios distintos** (`RF-40`), notifica al administrador.
- Panel de **Administrador único** con 5 pestañas:
  1. `DNI`: aprobar o rechazar cuentas con DNI enviado.
  2. `Publicaciones`: aprobar o rechazar publicaciones `en_revision` (incluye etiqueta `Adultos (+18)`).
  3. `Reportes 3+`: desestimar, suspender o eliminar cuentas que alcanzaron 3 reportes distintos.
  4. `Reclamos`: revisar motivo y mensajes de chat del reclamo; resolver `100% + comisión`, `Parcial` (validando `0 < monto <= total` y repartiendo el resto 80/20) o `Rechazar`.
  5. `Historial`: registro de auditoría de decisiones administrativas.

---

## 3. Capa de dominio y patrones (fiel a `diagrama-1-dominio.mmd` y `diagrama-2-patrones.mmd`)

1. **Enumeraciones de dominio:** `EstadoCuenta`, `TipoPublicacion`, `EstadoPublicacion`, `EstadoOferta`, `EstadoPago` (incluye `CANCELADA`).
2. **Patrón Observer (`RF-37`, `RNF-14`):**
   - `GestorEventos` (*Subject*) gestiona suscripciones y emite `"NOTIFICACION"` y `"ACCESO_ADMIN"`.
   - `NotificadorEnApp` (*Observer*) actualiza la UI/badge del shell (`updateShellUI()`).
   - `RegistroAuditoria` (*Observer*) registra eventos en su `bitacora` sin re-emitir eventos.
3. **Patrón Decorator (`RF-25`, `RF-42`):**
   - `Cobro` → `CobroBase` → `ComisionPlataforma` (`20%` plataforma / `80%` oferente) y `LimiteDeMonto` (tope máximo de operación aplicado en ofertas).
4. **Patrón Dependency Injection (`RF-26`):**
   - `PasarelaPago` (abstracción) → `PasarelaSimulada` (implementación sandbox) inyectada en `PagoServicio` (`retener` invoca `cobrar`, `liberar` y `reembolsar`).

---

## 4. Datos de ejemplo precargados (`DEFAULT_STATE`)

La semilla está pensada para probar **todas las funcionalidades y roles** desde el primer inicio (y volver a ella con *Demo → Reiniciar datos de ejemplo*):

- **Usuarios (8 en total, 4 seleccionables en el header):**
  - `Lucía Morales` (`solicitante`, verificada, 6 completados), `Tomás Vega` (`oferente`, verificada, 14 completados), `Admin DeUna` (`administrador`), `Camila Ruiz` (`cuenta_nueva`, sin verificar).
  - Usuarios adicionales para colas y terceros: `Marcos Díaz` (verificado, 9 completados), `Sofía Gómez` y `Valentín Herrera` (con DNI enviado en cola Admin), y `Diego Pereyra` (con 3 reportes abiertos en Admin).
- **Publicaciones (12):** servicios ofrecidos y solicitados, presenciales (`1.5 km` a `18.5 km`) y remotos, de todas las categorías incluyendo `Adultos (+18)`, en estados `publicada`, `en_revision`, `pausada`, `rechazada` y `cerrada`.
- **Ofertas (5):** en estados `pendiente` (incluye `of1` de Lucía por `$12.000` para el guion base), `aceptada`, `rechazada` y `vencida`.
- **Contrataciones (3):** una `retenido` con chat activo (`#DU-00001-MZA`), una `retenido` con reclamo abierto (`#DU-00002-MZA`) y una `liberado` completada (`#DU-00003-MZA`).
- **Admin:** 2 DNI pendientes, 2 publicaciones en revisión (una normal y una `+18`), 1 cuenta con `3+` reportes lista (`Diego Pereyra`) + `Tomás Vega` con `2` reportes para disparar el 3.º en vivo, 1 reclamo abierto con mensajes de chat (`rec1`), 6 notificaciones y 3 registros en historial.

---

## 5. Alcance futuro declarado

- Pasarela de pagos real con Mercado Pago (`RF-26` — `PasarelaMercadoPago`).
- Geolocalización GPS real del dispositivo (`RF-33`).
- Backend Node/Express + PostgreSQL y frontend React/Flux para etapa posterior (documentados en `diagrama-2-patrones.mmd`).
