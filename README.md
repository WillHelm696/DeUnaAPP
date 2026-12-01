# DeUnaAPP - Prototipo HTML

Base ejecutable creada para reducir el retraso del equipo. El prototipo es responsive, funciona con un único archivo y usa datos simulados, sin necesitar instalar dependencias.

## Ejecutar

```bash
python3 -m http.server 4173
```

Abrir `http://localhost:4173` en el navegador. También puede abrirse `index.html` directamente.

## Recorrido de demo recomendado

1. Explorar el mazo y usar los botones de interés o descarte.
2. Publicar un servicio y ver que pasa a revisión.
3. Abrir `Ofertas`, aceptar una oferta y entrar al chat.
4. Abrir el pago simulado desde el perfil/contratación y confirmar el servicio.
5. Mostrar el comprobante y la división 80% / 20%.
6. Entrar a `Admin` para aprobar/rechazar verificaciones y publicaciones.

## Guías y pantallas

- Guía de trabajo y ensamblado por integrante: [Prototype/GUIA-TRABAJO.md](Prototype/GUIA-TRABAJO.md)
- Índice de pantallas exportadas de Stitch: [Prototype/screens/README.md](Prototype/screens/README.md)
- Registro de prompts: [PROMPTS.md](PROMPTS.md)
- Organización del equipo y bitácora: [Documents/Organizacion_del_equipo_DeUnaAPP.md](Documents/Organizacion_del_equipo_DeUnaAPP.md)

## Reparto según Plan v3.1

- **Arianly (Bloque A):** registro, DNI, perfil único y medio de cobro.
- **Lisandro (Bloques B y C):** nueva publicación, mis publicaciones, exploración, filtros y ofertas.
- **Mateo (Bloque D):** pago simulado (80/20), comprobante, chat, cancelación, reembolso y ubicación.
- **William (Bloque E + ensamblado):** notificaciones, reportes, bloqueos, panel admin y ensamblado final en `Prototype/index.html`.
- **Gimena (Validación):** matriz de validación y recorrido completo de punta a punta.

No eliminar los IDs/estados de esta entrega. Mantener el único `index.html` como requisito de presentación.
