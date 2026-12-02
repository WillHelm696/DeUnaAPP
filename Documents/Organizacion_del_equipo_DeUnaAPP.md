# Organización del Equipo y Bitácora del Project Leader – DeUnaAPP

**Proyecto:** DeUnaAPP (EGI – Diseño de Software, ITU Mendoza)  
**Project Leader:** Mateo Luján (`mateolujan13@gmail.com`)  
**Fecha de defensa (EGI):** Miércoles 2/12/2026 desde las 14:15  
**Última actualización:** 02/12/2026

---

## 1. Propósito del documento

Este documento consolida la organización del equipo durante la ejecución del proyecto: reparto de tareas, cronograma real de entregas, herramientas utilizadas, decisiones técnicas y de alcance, problemas o desacuerdos resueltos, coordinación del Frente B (Simulador de Abogado) y preparación para la EGI.

---

## 2. Reparto de tareas

| Persona | Rol | Frente A: EGI (DeUnaAPP) | Frente B: Simulador de Abogado |
| :--- | :--- | :--- | :--- |
| **Mateo Luján** | Project Leader | Repositorio GitHub, Documento de organización, validaciones con el cliente, Bloque D (contratación), integración offline, capa de patrones, correcciones H1–H12, punto de control y ensayo | Pedir material al otro equipo, revisar y enviar la devolución |
| **Arianly Vargas** | Analista | User flows (`userflow_1` a `userflow_4` + PDF), journey map, Bloque A (cuenta y verificación DNI), mantenimiento del DR v1.1 | Marcar el SRS del otro equipo (RF-01 a RF-22 y RNF-01 a RNF-08) |
| **Gimena Alarcón** | Tester | Matriz de validación (T1–T10), registro de devoluciones del cliente | Probar el Simulador, confirmar hallazgos y redactar la devolución |
| **William Miranda** | Programador | Pantallas en Stitch por bloque, registro de prompts (`PROMPTS.md`), Bloque E (notificaciones/admin) e indexación inicial de bloques | Apoyo en revisión de hallazgos si había margen |
| **Lisandro Sergio** | Diseño y arquitectura | Diagramas de clases y patrones (`diagrama-1-dominio.mmd`, `diagrama-2-patrones.mmd`), estructura de datos, Bloques B (publicaciones) y C (explorar y ofertas) | Revisión de desglose, alegato y entidades si había margen |

### Cambios de responsable y reasignaciones

| Fecha | Qué cambió | Motivo | Evidencia en repo |
| :--- | :--- | :--- | :--- |
| 28/11 | **Bloque B:** pasó de Gimena a Lisandro | Liberar a Gimena para que se concentre en la matriz de validación y las pruebas del Simulador | Plan v3.1 (`71bad34`) |
| 28/11 | **Reencauzamiento de William:** de armar un prototipo completo en solitario a generar pantallas en Stitch por bloque + Bloque E + indexación | Evitar trabajo duplicado y permitir que los 5 integrantes programen en paralelo sobre una base común | `743a306`, `4ea227f`, `223a2ff`, `38fbe77` |
| 29/11–30/11 | **Integración final, modo offline y patrones:** Mateo asumió la unificación final en `Prototype/index.html`, la capa de patrones y las correcciones H1–H12 | Acelerar el cierre para llegar con el prototipo autocontenido y probado antes del ensayo y la defensa del 2/12 | `32d107d`, `feff359`, `5d4ac0f`, `4e9b7ca` |

---

## 3. Tiempos y entregas reales (evidencia en commits)

| Fecha | Hitos entregados | Responsables | Commits clave |
| :--- | :--- | :--- | :--- |
| **28/11** | Primer prototipo V1, alineación del DR v1.1 al Plan v3.1, eliminación de SRS obsoleto, organización de pantallas Stitch en `Prototype/screens/`, creación de base modular (`Prototype/index.html` + `GUIA-TRABAJO.md`) | William Miranda, Mateo Luján | `743a306`, `ec3304d`, `71bad34`, `606a94d`, `223a2ff`, `38fbe77` |
| **29/11** | Entrega de los 5 bloques funcionales (`bloqueA` a `bloqueE`), diagramas de clases y patrones (`.mmd`), diagramas de user flow (`.png`/`.pdf`), primera integración de bloques A–E y documento de devolución al Simulador | Arianly Vargas, Lisandro Sergio, Mateo Luján, William Miranda, Gimena Alarcón | `2dbfb9a`, `0b983dc`, `69c39b4`, `7674bca`, `6abdc12`, `ef67d35`, `e3793cf`, `9da76d`, `ae167b0`, `32d107d`, `f73cedf` |
| **30/11** | `index.html` único y 100% autocontenido (sin internet), capa de patrones (Observer, Decorator, DI), corrección de hallazgos H1–H12 (Observer sin bucle, modal de reporte global, regla de 3 reportes, reembolso parcial, +24h, swipe RF-14, accesibilidad), ampliación de semilla de datos (`v3`) y actualización de `EXPLICACION-DEL-CODIGO.md` | Mateo Luján | `feff359`, `5d4ac0f`, `63f4894`, `2670c85`, `48e2db7`, `4e9b7ca`, `7d3f46d`, `262e3ab`, `bd47d2d` |
| **01/12** | Envío al equipo cliente, recepción de devolución escrita (4 ajustes puntuales + 3 mejoras futuras) y armado de la Matriz de validación (25 ítems RF/RNF) | Mateo Luján, Gimena Alarcón | Validación externa + matriz |
| **02/12** | Actualización del Documento de organización e implementación de los 4 ajustes del cliente (plazo 72 h en reclamos, liberación +48 h según fin de servicio, aviso de imágenes simuladas en chat y vista previa SVG demostrativa de DNI en Admin) | Mateo Luján | Implementado antes de la defensa |

---

## 4. Herramientas

| Herramienta | Para qué se usó | Quién la usa |
| :--- | :--- | :--- |
| **GitHub** (`WillHelm696/DeUnaAPP`) | Repositorio compartido, control de versiones, PRs y trazabilidad | Todo el equipo |
| **Stitch** | Diseño de pantallas UI de referencia y exportación de código base | William |
| **HTML, CSS (Tailwind compilado) y JavaScript** | Prototipo 100% front-end autocontenido en un único `Prototype/index.html` sin dependencias externas ni servidor | Todo el equipo (por bloques, unificado en `index.html`) |
| **Documento de Requerimientos v1.1** | Base de requerimientos funcionales/no funcionales y matriz de validación | Todo el equipo |
| **Mermaid (`.mmd`) y diagramas PNG/PDF** | Modelado de dominio, patrones de diseño y user flows | Lisandro (clases), Arianly (user flows) |
| **Simulador de Abogado (Vercel)** | Evaluación cruzada del prototipo del otro equipo (Frente B) | Gimena, Arianly |
| **Navegador offline / Chrome headless** | Verificación de carga sin internet (`0` URLs externas) y flujos | Mateo, Gimena |

---

## 5. Decisiones clave

| Fecha | Decisión | Quién | Qué cambia / Impacto |
| :--- | :--- | :--- | :--- |
| 28/11 | Penalización por repetir excusa en el Simulador: `-1` desde la 2.ª repetición, con tope | Mateo | Respuesta oficial a la pregunta 1 del otro equipo |
| 28/11 | El absurdo del caso solo resta si supera la tolerancia a la ironía del juez | Mateo | Respuesta oficial a la pregunta 2 del otro equipo |
| 28/11 | Bloque B pasa a Lisandro | Mateo | Lisandro queda a cargo de Bloques B y C |
| 28/11 | Se aprueban las 7 decisiones de trabajo de la sección 10 del DR | Mateo | Rigen para todo el prototipo |
| 28/11 | `RF-46` (Adultos +18): visible solo para cuentas verificadas y con revisión previa | Mateo / Arianly | Queda reflejado en DR v1.1 y en los filtros de Explorar |
| 28/11 | Ambos proyectos son prototipos solo front, sin base de datos real | Mateo | Chat pasa de WebSockets a simulado y todo persiste en `localStorage` |
| 28/11 | La devolución al Simulador no tiene fecha límite propia | Mateo | Se ejecuta sin bloquear el Frente A |
| 28/11 | Trabajo paralelo mediante módulos por bloque (`bloqueA`..`bloqueE`) y estado compartido `DEUNA_STATE` | Mateo | Evita conflictos de merge y permite ensamblar un único `index.html` (`223a2ff`, `38fbe77`) |
| 30/11 | Compilar CSS e incrustar fuentes `Plus Jakarta Sans` y `Material Symbols` en Base64 dentro de `index.html` | Mateo | Garantiza funcionamiento 100% offline para la defensa (`feff359`) |
| 30/11 | Incorporar capa de dominio explícita (Observer, Decorator, Inyección de Dependencias) alineada a `diagrama-2-patrones.mmd` | Mateo | El código refleja fielmente el diagrama de clases y patrones (`5d4ac0f`, `4e9b7ca`) |

---

## 6. Cambios entre versiones del plan

| Versión | Qué cambió | Por qué |
| :--- | :--- | :--- |
| **v1.0 → v1.1** | Plan "por etapas, sin fechas", con 6 entregables y el prototipo repartido en bloques A–E | Dejar claro qué hace cada integrante y cuándo está terminado |
| **v1.1 → v2.0** | Se sumó fecha fija de EGI (miércoles 2/12, 14:15), el Frente B (Simulador) y calendario por día | Con 4 días disponibles, trabajar "por etapas" sin fechas no alcanzaba |
| **v2.0 → v3.0** | Se cerraron decisiones abiertas (penalización, absurdo, Bloque B, sección 10 del DR, RF-46) | Evitar bloqueos por definiciones pendientes |
| **v3.0 → v3.1** | Prototipo solo front con datos de ejemplo (`localStorage`), chat simulado, base técnica y guía por persona | Alinear el alcance real a HTML/CSS/JS sin backend ni base de datos |
| **v3.1 → Cierre EGI (30/11)** | Plan de cierre focalizado en hallazgos H1–H12, unificación offline y entrega de documentación | Resolver bugs críticos detectados tras la integración de los 5 bloques |

---

## 7. Problemas, desacuerdos y riesgos

### Problemas y desacuerdos resueltos

| Fecha | Qué pasó | Quiénes | Qué se discutió | Qué se decidió |
| :--- | :--- | :--- | :--- | :--- |
| **28/11** | William entendió que en lugar de hacer los mockups en Stitch debía construir un prototipo completo por su cuenta (`Primer Prototipo V1`, `743a306`) | William, Mateo y equipo | El equipo necesitaba pantallas de referencia y una base modular donde los 5 pudieran desarrollar sus bloques en paralelo sin pisarse | Se reemplazó el `index.html` previo (`4ea227f`) por un shell común con `DEUNA_STATE` y `GUIA-TRABAJO.md` (`223a2ff`, `38fbe77`). William quedó con las pantallas en Stitch, Bloque E y la indexación inicial |
| **29/11** | Al integrar los 5 bloques surgieron brechas de flujo (ej. poder cancelar o abrir chat sin haber pagado en Bloque D) | Mateo, equipo | Se revisó consistencia contra los user flows y reglas de negocio (`RN-24`) | Se bloqueó cancelar/chat sin pago previo y se unificó la resolución de reclamos (`02085e`, `32d107d`) |
| **30/11** | Al incorporar Observer e integrar todo en un `index.html` autocontenido, `RegistroAuditoria.actualizar()` re-emitía el mismo evento generando recursión infinita (impedía enviar ofertas), además de fallos en +24h, modal de reporte oculto y reembolso parcial | Mateo | Se auditó el archivo integrado frente a los diagramas de clases, user flows y DR v1.1 | Se aplicó el paquete de correcciones H1–H12 (`4e9b7ca`) dejando el prototipo funcional offline y con swipe (`RF-14`) |

### Riesgos monitoreados

| Riesgo | Mitigación definida | Estado / Qué pasó |
| :--- | :--- | :--- |
| **Prototipo solo front (datos en navegador)** | Llevar `Prototype/index.html` local + copia en GitHub + botón *"Reiniciar datos de ejemplo"* | Resuelto: persistencia versionada (`v3`) con `try/catch` ante almacenamiento bloqueado, semilla completa (8 usuarios, 12 publicaciones, 5 ofertas, 3 contrataciones, reclamo, reportes) y botón de reinicio en Panel Demo |
| **Un solo HTML entre 5 personas** | Desarrollo separado en `bloqueA`–`bloqueE` y ensamblado único | Resuelto: todos los bloques fueron integrados en `Prototype/index.html` (`32d107d`, `feff359`) |
| **Carga de Lisandro (Bloques B y C + diagramas)** | Monitorear en punto de control | Cumplido: entregó diagramas de clases/patrones (`6abdc12`, `ef67d35`) y Bloques B y C (`e3793cf`, `9da76d`) el 29/11 |
| **Pagos reales con Mercado Pago (`RF-26`)** | Simular pasarela en el MVP mediante patrón Inyección de Dependencias (`PasarelaPago` → `PasarelaSimulada`) | Declarado como etapa posterior en DR y diagrama de patrones |
| **Categoría Adultos (+18) (`RF-46`)** | Restringida a usuarios verificados y con revisión previa del admin | Implementado en Bloque B, Explorar (Bloque C) y cola de Admin (Bloque E) |

---

## 8. Validaciones con el cliente

| Ronda | Fecha | Versión mostrada | Devoluciones principales | Cambios pedidos | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | 01/12/2026 | `Prototype/index.html` (con correcciones H1–H12 y semilla `v3`, commit `262e3ab`) | Conformidad general con el avance; priorizan claridad de simulaciones y deciden dejar fotografías en publicaciones (`RF-07`), medios de pago guardados (`RF-06`) y módulo financiero del admin como **mejoras futuras** | 1. **Reclamos (`RF-41`, Bloque E):** indicar plazo máximo de resolución de `72 h`.<br>2. **Liberación 48 h (`RF-28`, Bloque D):** revisar que considere cuándo terminó cada servicio o aclarar que es simulación general.<br>3. **Imágenes en chat (`RF-23`, Bloque D):** aclarar que el envío de imágenes es simulado.<br>4. **Verificación DNI (`RF-38`, Bloque E):** mostrar imágenes de ejemplo antes de aprobar/rechazar o aclarar que es vista demostrativa. | **Implementado (02/12)** |

---

## 9. Frente B: Simulador de Abogado

| Actividad | Fecha | Estado |
| :--- | :--- | :--- |
| Respuesta a las dos preguntas del otro equipo (penalización y absurdo) | 28/11/2026 | **Completado** |
| Pruebas del Simulador y registro de hallazgos (`simulador-devolucion`) | 29/11/2026 | **Completado** (`f73cedf`) |
| Envío de la devolución al otro equipo | 29–30/11/2026 | **Enviada** |

---

## 10. Cierre, recortes y preparación para la EGI

- **Punto de control del lunes 30/11:**
  - **Listo y verificado:** Prototipo unificado en `Prototype/index.html` funcionando 100% sin internet, flujos completos de los 5 bloques, capa de patrones (Observer, Decorator, DI), swipe en Explorar (`RF-14`), correcciones H1–H12, semilla completa `v3` para probar todas las funcionalidades/colas admin y documentación técnica (`Prototype/EXPLICACION-DEL-CODIGO.md`) actualizada.
  - **Recortado / declarado como alcance futuro:**
    - Integración real con Mercado Pago (`RF-26`, reemplazada por `PasarelaSimulada`).
    - GPS real en dispositivo (`RF-33`, reemplazada por ubicación simulada).
    - Backend Node/Express + PostgreSQL y flujo React/Flux de etapas posteriores (documentados en `diagrama-2-patrones.mmd`).
- **Versión congelada y ensayo:**
  - Pendiente de cerrar feedback de Ronda 1 con el cliente y ejecutar el ensayo general completo (T1–T10) previo a la defensa del miércoles 2/12 a las 14:15.
- **Checklist de material para la EGI:**
  - [x] Prototipo en un único HTML autocontenido (`Prototype/index.html`), sin internet (`0` URLs externas)
  - [x] Registro de prompts (`PROMPTS.md`)
  - [x] User flows (`Documents/diagramas_user_flow/`)
  - [x] Diagrama de clases y patrones (`Documents/diagramas_clases/`)
  - [x] Documento de organización del equipo (`Documents/Organizacion_del_equipo_DeUnaAPP.md`)
  - [x] Documento de requerimientos consolidado v1.1 (`Documents/`)
  - [x] Confirmar devolución escrita del cliente (`01/12/2026`) y matriz de validación (`25` ítems RF/RNF)
  - [x] Aplicar los 4 ajustes puntuales del cliente en `Prototype/index.html`, verificar sin internet y dejar versión lista para defensa (`14:15`)
