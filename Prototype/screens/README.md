# Pantallas exportadas de Stitch — DeUnaAPP

Pantallas organizadas por módulo/bloque según el **Plan de trabajo v3.1** y el **Documento de Requerimientos consolidado v1.1**. Cada carpeta contiene `code.html` y su vista previa `screen.png`.

El sistema visual común generado por Stitch está documentado en [DESIGN.md](DESIGN.md).

## Estructura por módulo

### Base (Prompt Maestro)
| Carpeta | Pantalla | Descripción |
|---|---|---|
| `00-base/explorar-base` | Explorar (Base) | Pantalla inicial generada con el Prompt Maestro (shell, barra superior con selector de rol/demo y barra inferior de 5 pestañas) |

### Bloque A — Cuenta y verificación (Arianly · Secc. 3.1)
| Carpeta | Pantalla | Requerimientos |
|---|---|---|
| `bloque-a-cuenta/01-registro-y-login` | Registro e inicio de sesión | RF-01, RF-44, RNF-15 |
| `bloque-a-cuenta/02-carga-dni-y-estado` | Carga de DNI y estado de verificación | RF-03, RF-04, RF-45 |
| `bloque-a-cuenta/03-perfil-unico` | Perfil único (propio y público) | RF-02, RF-05, RF-30, RN-02, RN-04 |
| `bloque-a-cuenta/04-medio-de-cobro` | Configuración de medio de cobro | RF-06, RN-14, RNF-04 |

### Bloque B — Publicaciones (Lisandro · Secc. 3.2)
| Carpeta | Pantalla | Requerimientos |
|---|---|---|
| `bloque-b-publicaciones/01-nueva-publicacion` | Formulario de nueva publicación | RF-07, RF-11, RF-46, RN-17 |
| `bloque-b-publicaciones/02-mis-publicaciones` | Mis publicaciones (editar / pausar) | RF-08, RF-09, RF-10, RF-22, RN-07 |

*(La cola de revisión de publicaciones del administrador `RF-08, RF-39` se encuentra integrada en `bloque-e-seguridad-admin/04-admin-publicaciones` junto al resto de las pestañas de administración).*

### Bloque C — Exploración y ofertas (Lisandro · Secc. 3.3, 3.4 y 3.7)
| Carpeta | Pantalla | Requerimientos |
|---|---|---|
| `bloque-c-exploracion-ofertas/01-explorar-mazo` | Mazo de tarjetas y filtros | RF-12, RF-13, RF-14, RF-33, RF-34, RF-47 |
| `bloque-c-exploracion-ofertas/02-explorar-estado-vacio` | Estado vacío de exploración | RF-15 |
| `bloque-c-exploracion-ofertas/03-mandar-oferta` | Mandar oferta | RF-17, RF-18, RF-20, RN-09 |
| `bloque-c-exploracion-ofertas/04-bandeja-ofertas` | Bandeja de ofertas (recibidas y enviadas) | RF-19, RF-20, RF-21, RN-08 |

### Bloque D — Contratación (Mateo · Secc. 3.5, 3.6 y 3.7)
| Carpeta | Pantalla | Requerimientos |
|---|---|---|
| `bloque-d-contratacion/01-pasarela-pago-simulado` | Pago simulado y custodia (80/20) | RF-24, RF-25, RF-26, RN-11, RN-12, RN-24 |
| `bloque-d-contratacion/02-comprobante-digital` | Comprobante digital de operación | RF-27, RNF-12 |
| `bloque-d-contratacion/03-chat-y-encuentro` | Chat de contratación y ubicación en tiempo real | RF-23, RF-35, RF-36, RN-21 |
| `bloque-d-contratacion/04-cierre-y-reembolso` | Confirmación, cancelación y reembolso | RF-28, RF-29, RF-30, RF-31, RF-32, RN-10, RN-13 |

### Bloque E — Seguridad y administración (William · Secc. 3.8 y 3.9)
| Carpeta | Pantalla | Requerimientos |
|---|---|---|
| `bloque-e-seguridad-admin/01-notificaciones` | Centro de notificaciones | RF-37 |
| `bloque-e-seguridad-admin/02-reportar-y-bloquear` | Reportar y bloquear usuario | RF-16, RN-18, RN-23 |
| `bloque-e-seguridad-admin/03-admin-dni` | Admin: Verificación de DNI | RF-03, RF-04, RF-38, RF-45, RNF-02, RNF-03 |
| `bloque-e-seguridad-admin/04-admin-publicaciones` | Admin: Revisión de publicaciones *(Bloque B)* | RF-08, RF-39, RF-46, RN-06 |
| `bloque-e-seguridad-admin/05-admin-reportes` | Admin: Reportes (3+) y suspensión | RF-40, RN-18 |
| `bloque-e-seguridad-admin/06-admin-reclamos-reembolsos` | Admin: Reclamos y reembolsos | RF-31, RF-32, RF-41, RN-10, RN-19 |
| `bloque-e-seguridad-admin/07-admin-historial` | Admin: Historial de auditoría | RF-43, RNF-14 |
