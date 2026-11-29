# Registro de prompts — DeUnaAPP

Registro de los prompts usados en Stitch para armar las pantallas del prototipo, junto con lo que hubo que ir ajustando en cada versión.

## Historial de versiones

| Versión | Etapa | Bloque / Pantallas | Qué salió mal | Ajuste realizado | Estado |
|---|---|---|---|---|---|
| v1.0 | Base en Stitch | Prompt Maestro (Shell + Explorar) | Pendiente de prueba | — | Listo para usar |
| v1.1 | Bloque E (3 envíos) | Notificaciones, Reportar/Bloquear y Panel Admin completo | Pendiente de prueba | — | Listo para usar |
| v1.2 | Bloque A (2 envíos) | Registro/Login, DNI, Perfil único y Medio de cobro | Pendiente de prueba | — | Listo para usar |
| v1.3 | Bloque B (1 envío) | Nueva publicación y Mis publicaciones | Pendiente de prueba | — | Listo para usar |
| v1.4 | Bloque C (2 envíos) | Mazo de tarjetas, Filtros, Estado vacío y Ofertas | Pendiente de prueba | — | Listo para usar |
| v1.5 | Bloque D (2 envíos) | Pago simulado 80/20, Comprobante, Chat, Ubicación y Reembolso | Pendiente de prueba | — | Listo para usar |

---

## Prompts usados en Stitch

### 1. Base del proyecto (Prompt Maestro)

> Armame una app web pensada primero para celular (390x844, pero que se adapte bien a compu) llamada DeUnaAPP, con el slogan "Pedí, conectá y acordá". Es para Mendoza, Argentina, para conectar gente que ofrece o busca cualquier tipo de servicio (desde cosas comunes hasta cosas bizarras, siempre con consentimiento), explorando con tarjetas tipo Tinder.
>
> Elegí vos los colores y la tipografía que mejor queden con esa onda cercana y dinámica, pero que sea súper fácil de usar y se entiendan bien los estados (pendiente, aprobado, retenido, rechazado). Todo el texto tiene que estar en español argentino y los precios en pesos (por ejemplo "$ 15.000"). Usá ejemplos reales como "Acompañante para ir al cine ($ 12.000)", "Probador de comidas raras ($ 18.000)" y "Organizador de fiestas sorpresa ($ 45.000)".
>
> Dejame fija arriba una barra finita con el nombre DeUnaAPP, la ubicación ("Mendoza · 10 km"), un selector rápido para cambiar de usuario/rol y probar todo (Solicitante, Oferente, Administrador y Cuenta nueva sin verificar) y un botón "Demo" que abra un panelcito con botones para avanzar +72h (vencer ofertas), +48h (liberar pagos) y reiniciar los datos. Abajo dejame una barra fija con 5 pestañas: Explorar, Publicar, Ofertas, Notificaciones (con globito de no leídas) y Perfil / Admin.
>
> Para arrancar, haceme solo la pantalla de Explorar con esas dos barras completas así fijamos el diseño base.

---

### 2. Bloque E — Seguridad, Notificaciones y Administración

**Envío E1 (Notificaciones + Reportar/Bloquear):**
> Siguiendo el mismo diseño y las mismas barras de DeUnaAPP, haceme estas 2 pantallas:
>
> Primero, un Centro de Notificaciones dentro de la app (aclarando en algún lado que no mandamos push, WhatsApp ni mail), con filtros arriba para ver Todas, Ofertas, Mensajes o Servicio/Pagos. Que muestre avisos como oferta nueva, oferta aceptada o rechazada, mensaje nuevo, pago liberado y si te aprobaron el DNI, con un botón para marcar todo como leído.
>
> Segundo, una pantalla o modal para Reportar y Bloquear a alguien: que tenga para elegir el motivo (contenido prohibido, estafa, incumplimiento, otro), escribir un comentario corto y una nota que avise que con 3 reportes de gente distinta le llega al administrador. Abajo poné el botón para bloquear al usuario, aclarando que dejan de ver sus publicaciones entre sí pero que si tienen una contratación en curso no se cancela sola.

**Envío E2 (Admin: DNI, Publicaciones y Reportes):**
> Con el mismo estilo y barras de DeUnaAPP, haceme el Panel de Administración (aclarando arriba que es un administrador único) con 5 pestañas arriba y sus contadores: DNI (2), Publicaciones (3), Reportes 3+ (1), Reclamos (2) e Historial.
>
> Mostrame las primeras 3 pestañas: en DNI, tarjetas con la persona pendiente, la confirmación de que es mayor de 18, la fecha (plazo 24h), una vista previa simulada del frente y dorso del DNI que solo ve el admin, botones para Aprobar o Rechazar con motivo, y un aviso bien claro de que apenas se aprueba o rechaza las fotos del DNI se borran al instante. En Publicaciones, la cola de revisión previa (24h) marcando bien si alguna es de la categoría "Adultos (+18)" con botones Aprobar y Rechazar. En Reportes 3+, la lista de cuentas con 3 o más reportes de distintos usuarios, sus motivos y botones para desestimar, suspender temporalmente o eliminar la cuenta.

**Envío E3 (Admin: Reclamos/Reembolsos e Historial):**
> Usando el mismo Panel de Administración de DeUnaAPP con sus 5 pestañas arriba, haceme las vistas de las últimas 2 pestañas:
>
> En Reclamos y Reembolsos, los casos dentro del plazo de 72h con la plata retenida en pesos, el resumen del servicio, un botón o desplegable que diga "Ver mensajes del chat del reclamo" (con el aviso de que se accede por los términos y condiciones para poder resolverlo) y las opciones para resolver: devolver el 100% más la comisión, hacer un reembolso parcial poniendo el monto en pesos y el motivo obligatorio, o rechazar el reclamo y liberar la plata al oferente.
>
> En Historial, un registro ordenado por fecha y hora de todo lo que fue haciendo el administrador (qué aprobó, qué rechazó, a quién suspendió, qué reembolsó y por qué).

---

### 3. Bloque A — Cuenta, Verificación y Perfil

**Envío A1 (Registro/Login + DNI):**
> Siguiendo el diseño y las barras de DeUnaAPP, haceme 2 pantallas:
>
> Una para Iniciar sesión y Crear cuenta con usuario/email, contraseña, un tilde obligatorio de "Declaro ser mayor de 18 años" y otro para aceptar Términos y Condiciones (aclarando que el administrador puede entrar al chat si hay un reclamo).
>
> Otra para la Carga de DNI y estado de verificación: que muestre bien grande el estado de la cuenta (Pendiente de verificación, Verificada, Rechazada o Suspendida) y dos espacios para subir foto de frente y dorso del DNI, sin pedir selfie. Si figura como Rechazada, que muestre por qué la rechazaron y un botón para volver a subir las fotos.

**Envío A2 (Perfil único + Medio de cobro):**
> Con el mismo diseño y barras de DeUnaAPP, haceme 2 pantallas:
>
> El Perfil único (propio y cómo lo ven los demás): una sola cuenta donde podés alternar entre Oferente y Solicitante, con foto, nombre, descripción corta editable, la insignia de verificado y el contador de servicios completados. Aclarando que el DNI jamás se muestra en el perfil público.
>
> Y la pantalla privada de Medio de cobro, para que el oferente cargue su CBU, Alias o cuenta de Mercado Pago, con un cartelito de que esos datos son privados y se usan solo para transferirle su 80%.

---

### 4. Bloque B — Publicaciones

**Envío B1 (Nueva publicación + Mis publicaciones):**
> Siguiendo el mismo estilo y barras de DeUnaAPP, haceme 2 pantallas:
>
> Un formulario de Nueva publicación donde elegís si "Ofrezco un servicio" o "Necesito un servicio", cargás foto, título, descripción corta, precio o presupuesto en pesos, categoría (incluyendo "Adultos (+18)" marcada como restringida para verificados), si es Presencial o Remoto, zona aproximada, disponibilidad horaria y cuánto dura aproximadamente el servicio. Que tenga un botón para mandar a revisión aclarando que tarda como máximo 24 horas.
>
> Y la pantalla de Mis publicaciones con el listado de lo que subiste y su estado (En revisión, Publicada, Pausada, Cerrada), con botones para Editar y Pausar avisando que si editás o pausás se cancelan las ofertas que estaban pendientes.

---

### 5. Bloque C — Exploración y Ofertas

**Envío C1 (Mazo de tarjetas + Estado vacío):**
> Con el mismo diseño y barras de DeUnaAPP, haceme 2 vistas de Exploración:
>
> La principal con filtros arriba (Todos / Ofrecidos / Solicitados, categoría, ubicación por GPS o manual y radio en km aclarando que los remotos se ven siempre sin importar la distancia). En el medio la tarjeta grande centrada en el servicio con foto, título ("Acompañante para ir al cine"), precio ("$ 12.000"), si es presencial o remoto, distancia aproximada ("a ~3 km"), link al perfil y menú para reportar o bloquear. Abajo los botones de Descartar, Interés y "Mandar oferta".
>
> Y otra vista para el Estado vacío cuando no quedan servicios cerca dentro del radio, con un mensaje copado y un botón directo para ampliar el radio de búsqueda.

**Envío C2 (Mandar oferta + Bandejas):**
> Siguiendo el estilo y barras de DeUnaAPP, haceme 2 pantallas:
>
> Un modal o pantalla para Mandar oferta donde se ve el resumen del servicio, podés dejar el precio publicado o proponer otro monto en pesos, escribir un mensaje y elegir una fecha tentativa. Aclarando que si no te responden en 72 horas la oferta vence.
>
> Y la pantalla de Ofertas con 2 pestañas: "Recibidas" (mostrando quién oferta, el monto, mensaje, fecha tentativa, cuánto falta para que venza en 72h y botones Aceptar o Rechazar, avisando que si aceptás una se rechazan todas las demás y se cierra la publicación) y "Enviadas" (con el estado de cada una: Pendiente, Aceptada, Rechazada, Vencida o Cancelada).

---

### 6. Bloque D — Contratación, Chat, Pago y Encuentro

**Envío D1 (Pago simulado + Comprobante):**
> Con el mismo estilo y barras de DeUnaAPP, haceme 2 pantallas:
>
> La pantalla de Pago simulado que aparece ni bien aceptás la oferta (antes de que se abra el chat), explicando que la plata queda retenida hasta que los dos confirmen que el servicio se hizo. Mostrá bien claro el desglose en pesos: total acordado, 80% para el oferente y 20% de comisión para DeUnaAPP, con una tarjeta de prueba y el botón para confirmar el pago.
>
> Y la pantalla del Comprobante digital con el número de operación, fecha, monto, el detalle 80/20 y el estado del pago (Pendiente, Retenido, Liberado o Reembolsado), más un botón para pasar directo al chat.

**Envío D2 (Chat + Encuentro + Cierre y Reembolso):**
> Siguiendo el estilo y barras de DeUnaAPP, haceme 2 pantallas:
>
> El Chat de la contratación, con un cartelito arriba recomendando hacer los encuentros presenciales en lugares públicos, un botón para compartir la ubicación en tiempo real (solo si el usuario lo autoriza durante el encuentro), el botón principal de "Confirmar servicio" y el chat para mandar texto y fotos de ejemplo.
>
> Y la pantalla o sección de Cierre y Reembolso, donde se vea la doble confirmación ("Tu confirmación" y "Confirmación de la otra parte") aclarando que con las dos se libera el 80% y suma un servicio completado, o que a las 48h del horario previsto se libera solo si no hay reclamo. Sumale el botón para "Cancelar contratación" (con reembolso total automático si cancelan los dos antes del servicio) y la opción de "Solicitar reembolso" hasta 48h después del horario previsto.
