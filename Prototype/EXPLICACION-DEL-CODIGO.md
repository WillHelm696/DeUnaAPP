# Explicación del código — DeUnaAPP (prototipo en un solo HTML)

> Este documento explica, de forma clara y para todo el equipo, **qué hace el código** de
> `Prototype/index.html` y **cómo se adapta** a los diagramas de clases/patrones y a los
> userflows. Es la referencia rápida para entender el comportamiento sin leer todo el archivo.

---

## 1. Qué es este archivo

`Prototype/index.html` es el **prototipo funcional completo** del MVP de DeUnaAPP. Contiene:

- HTML de la app (pantallas con contenedores por bloque).
- CSS (Tailwind inline + tokens).
- **Un único `<script>`** con toda la lógica.

No usa build, ni frameworks, ni backend. Todo vive en un solo archivo, tal como lo pidió la
profesora para la entrega.

---

## 2. Mapa del código (qué hace cada bloque)

### Bloque A — Cuenta y verificación
- Registro / ingreso (simulados).
- Carga de DNI (fotos frente/dorso, simuladas) → estado `pendiente` / `rechazada` / `verificada`.
- Perfil único (propio y público), medio de cobro.
- Estados usan `BLOQUEA_ESTADOS` y mapas de UI (`bloqueA_htmlDni`, `bloqueA_htmlPerfil`).

### Bloque B — Publicaciones
- Crear publicación (con revisión → `en_revision`).
- Editar / pausar / cancelar ofertas pendientes.
- Desglose de reparto 80/20.

### Bloque C — Exploración y ofertas
- Mazo de tarjetas por radio/filtros.
- Interés / descarte / ofertas / bandejas / aceptar o rechazar.
- Ubicación: GPS/manual (simulado) y oferta con ubicación.

### Bloque D — Contratación
- Pasarela de pago (retención, comprobante, liberación 48 h, reembolso, reclamo).
- Chat de contratación.
- Cierre y reembolso.

### Bloque E — Seguridad y administración
- Notificaciones, reportes/bloqueos (3 reportes distintos), DNI admin, publicaciones admin, reclamos, historial admin.

---

## 3. Cómo se organiza la lógica (capa por capa)

1. **Estado**: `DEUNA_STATE` (default + localStorage) — fuente de verdad de la demo.
2. **Capa de dominio**: clases de enumeraciones y entidades (`EstadoCuenta`, `EstadoPublicacion`,
   `Notificacion`, etc.).
3. **Patrones**:
   - **Observer**: `GestorEventos` → notificador + registro de auditoría.
   - **Decorator**: `ComisionPlataforma` envuelve `CobroBase` (80/20).
   - **DI**: `PagoServicio` recibe `PasarlaSimulada`.
4. **Bloques**: funciones `bloqueX_*` que renderizan y mutan el estado.
5. **Shell**: `navigateTo`, `switchRole`, `resetDemoData`, `advanceHours`, `saveState`, `renderAllBlocks`.

---

## 4. Adaptación con los diagramas

### Diagrama de clases → código
- `Usuario`, `Publicacion`, `Oferta`, `Contratacion`, `Pago`, `Notificacion`, `Reporte`, `Bloqueo`, `AccionAdmin` → objetos/entidades dentro de `DEUNA_STATE`.
- Estados (`EstadoCuenta`, `EstadoPublicacion`, `EstadoOferta`, `EstadoPago`) → clases con constantes.

### Diagrama de patrones → código
- **Observer**: notificaciones y auditoría administrativa pasan por `GestorEventos`.
- **Decorator**: comisión 20% calculada con `ComisionPlataforma` sobre `CobroBase`.
- **DI**: pasarela de pago inyectada en `PagoServicio`.

### Userflows → código
- Los flujos del PDF se traducen en las funciones por bloque (cuenta → DNI → publicar → oferta → pagar → chat → confirmar → cierre; admin: DNI → publicaciones → reportes → reclamos → historial).

---

## 5. Bugs y mejoras ya aplicadas (para el equipo mantener)

- Estados (`eliminada`) faltantes agregados en lookups.
- Reembolso parcial: +1 al contador y comisión devuelta.
- Registro de cuenta nueva: id único.
- Notificaciones de reclamo → admin; notificaciones de chat.
- Demo: +24 h (vencer pagos), pago fallido/reintento, ubicación GPS/manual.
- Refactor de patrones (Observer/Decorator/DI) integrado.

---

## 6. Cómo trabajar en este código (equipo)

- Un solo archivo: `Prototype/index.html`.
- Prefijos por integrante: `bloqueA_`, `bloqueB_/bloqueC_`, `bloqueD_`, `bloqueE_`.
- Estado compartido: `DEUNA_STATE` + `saveState()` + `renderAllBlocks()`.
- Al tocar lógica, mantener los patrones (Observer/Decorator/DI) y los estados del diagrama.

---

## 7. Pendientes conocidos (no bloqueantes)

- Fotos en publicaciones (RF-07), GPS real (RF-33), plazos de reglas, swipe gestures, +48 h, admin +72 h.
