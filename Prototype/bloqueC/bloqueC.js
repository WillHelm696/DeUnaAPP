/*
 * Bloque C · Lisandro · Exploración y ofertas
 * Requerimientos: RF-12 a RF-15, RF-17 a RF-22, RF-47, RN-08, RN-09, RN-23
 *
 * Qué hace:
 *  - Explorar (#bloqueC_explorar-root): mazo de tarjetas con filtros (tipo, categoría,
 *    radio, solo remotos), descartar, "Me interesa", estado vacío y "Mandar oferta".
 *  - Ofertas (#bloqueC_bandejas-root): bandeja de recibidas y enviadas. Al aceptar una oferta:
 *    se rechazan las demás, se cierra la publicación y se crea la contratación con
 *    estadoPago "pendiente" para que el Bloque D (Mateo) muestre el pago.
 *
 * Contrato con DEUNA_STATE:
 *  ofertas[i] = { id, pubId, deUsuarioId, monto, mensaje, fechaTentativa, horasRestantes,
 *                 estado: "pendiente"|"aceptada"|"rechazada"|"cancelada"|"vencida" }
 *  contrataciones[i] (lo mínimo que pide el Bloque D) = { id: "cont_" + ofertaId, ofertaId,
 *                 publicacionId, titulo, solicitanteId, oferenteId, monto, fechaTentativa,
 *                 duracionHoras, ubicacion, estadoPago: "pendiente" }
 *  mazo[usuarioId] = { descartadas: [pubId], interes: [pubId] }   (lo crea este bloque)
 *  bloqueos: se leen de forma tolerante (ver bloqueC_estanBloqueados) para ocultar publicaciones.
 *
 * Prefijo obligatorio: bloqueC_. Estado compartido único: DEUNA_STATE.
 * Después de cada cambio: saveState(); renderAllBlocks();
 */

const bloqueC_RADIOS = [2, 5, 10, 20, 50];

const bloqueC_TEMPLATE_EXPLORAR = `
<section class="bloqueC_root flex flex-col gap-3" aria-label="Explorar servicios">
  <div>
    <p class="text-xs font-bold uppercase tracking-wider text-primary">Bloque C · Lisandro</p>
    <h2 class="text-lg font-bold mt-1">Explorar servicios</h2>
  </div>
  <div id="bloqueC_filtros" class="flex flex-col gap-2"></div>
  <div id="bloqueC_panel" class="flex flex-col gap-3"></div>
</section>`;

const bloqueC_TEMPLATE_BANDEJAS = `
<section class="bloqueC_root flex flex-col gap-3" aria-label="Bandeja de ofertas">
  <div>
    <p class="text-xs font-bold uppercase tracking-wider text-primary">Bloque C · Lisandro</p>
    <h2 class="text-lg font-bold mt-1">Bandeja de ofertas</h2>
  </div>
  <div class="flex gap-1 rounded-xl bg-surface-container p-1" role="tablist" aria-label="Ofertas">
    <button type="button" id="bloqueC_tabRecibidas" data-bloque-c-action="bandeja" data-bloque-c-valor="recibidas"
      class="flex-1 h-9 rounded-lg text-xs font-bold">Recibidas</button>
    <button type="button" id="bloqueC_tabEnviadas" data-bloque-c-action="bandeja" data-bloque-c-valor="enviadas"
      class="flex-1 h-9 rounded-lg text-xs font-bold">Enviadas</button>
  </div>
  <div id="bloqueC_bandeja" class="flex flex-col gap-3"></div>
</section>`;

let bloqueC_ui = {
  filtros: { tipo: "todos", categoria: "todas", radio: 10, soloRemotos: false },
  ofertaPubId: null,
  draft: { monto: "", fecha: "", mensaje: "" },
  errores: [],
  bandeja: "recibidas"
};

/* ---------- utilidades ---------- */

function bloqueC_esc(texto) {
  return String(texto == null ? "" : texto).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

function bloqueC_money(valor) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency", currency: "ARS", maximumFractionDigits: 0
  }).format(Number(valor) || 0);
}

function bloqueC_usuario() {
  return (DEUNA_STATE.usuarios || {})[DEUNA_STATE.currentRole] || null;
}

function bloqueC_esAdmin() {
  return DEUNA_STATE.currentRole === "administrador";
}

function bloqueC_usuarioPorId(id) {
  return Object.values(DEUNA_STATE.usuarios || {}).find((u) => u.id === id) || null;
}

function bloqueC_nombre(id) {
  const u = bloqueC_usuarioPorId(id);
  return u ? u.nombre : "Usuario";
}

/* RF-21: solo los usuarios verificados envían ofertas y aceptan contrataciones. */
function bloqueC_puedeOperar() {
  const u = bloqueC_usuario();
  return !!u && !bloqueC_esAdmin() && u.estado === "verificada";
}

function bloqueC_mazoDe(usuario) {
  if (!DEUNA_STATE.mazo || typeof DEUNA_STATE.mazo !== "object") DEUNA_STATE.mazo = {};
  if (!DEUNA_STATE.mazo[usuario.id]) DEUNA_STATE.mazo[usuario.id] = { descartadas: [], interes: [] };
  return DEUNA_STATE.mazo[usuario.id];
}

/* RN-23: si dos usuarios se bloquean, dejan de ver las publicaciones del otro (en ambos sentidos).
 * Bloque E guarda { usuarioId: bloqueado, bloqueadoPorId: bloqueador, activo }. */
function bloqueC_estanBloqueados(aId, bId) {
  return (DEUNA_STATE.bloqueos || []).some((b) => {
    if (b.activo === false) return false;
    const x = b.bloqueadorId || b.bloqueadoPorId || b.porId || b.de || b.autorId;
    const y = b.bloqueadoId || b.a || b.objetivoId || b.hacia || b.usuarioId;
    return (x === aId && y === bId) || (x === bId && y === aId);
  });
}

/* RF-40 / RN-18: las cuentas suspendidas o eliminadas no muestran publicaciones. */
function bloqueC_autorVisible(p) {
  const autor = bloqueC_usuarioPorId(p.autorId);
  return !!autor && autor.estado !== "suspendida" && autor.estado !== "eliminada";
}

function bloqueC_notify(titulo, detalle, tipo, destinoUsuarioId) {
  if (!Array.isArray(DEUNA_STATE.notificaciones)) DEUNA_STATE.notificaciones = [];
  const destino = typeof deunaRolDeUsuarioId === "function" ? deunaRolDeUsuarioId(destinoUsuarioId) : "";
  if (!destino) return;
  DEUNA_STATE.notificaciones.unshift({
    id: "nC" + Date.now() + Math.floor(Math.random() * 1000),
    tipo: tipo || "oferta", titulo: titulo, detalle: detalle, leida: false, hora: "Ahora", destino: destino
  });
}

function bloqueC_commit() {
  saveState();
  renderAllBlocks();
}

function bloqueC_buscarPub(id) {
  return (DEUNA_STATE.publicaciones || []).find((p) => p.id === id) || null;
}

function bloqueC_fechaPorDefecto() {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  const pad = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T20:00";
}

/* ---------- mazo ---------- */

function bloqueC_tienePendiente(pubId, usuarioId) {
  return (DEUNA_STATE.ofertas || []).some(
    (o) => o.pubId === pubId && o.deUsuarioId === usuarioId && o.estado === "pendiente"
  );
}

/* Publicaciones que el usuario activo puede ver en el mazo, con los filtros aplicados. */
function bloqueC_mazo(ignorarFiltros) {
  const u = bloqueC_usuario();
  if (!u || bloqueC_esAdmin()) return [];
  const m = bloqueC_mazoDe(u);
  const f = bloqueC_ui.filtros;
  return (DEUNA_STATE.publicaciones || []).filter((p) => {
    if (p.estado !== "publicada" || p.autorId === u.id) return false;
    if (!bloqueC_autorVisible(p)) return false;
    if (m.descartadas.includes(p.id) || m.interes.includes(p.id)) return false;
    if (bloqueC_tienePendiente(p.id, u.id)) return false;
    if (bloqueC_estanBloqueados(u.id, p.autorId)) return false;
    if (p.adultos && u.estado !== "verificada") return false; /* RF-46 */
    if (ignorarFiltros) return true;
    if (f.tipo !== "todos" && p.tipo !== f.tipo) return false;
    if (f.categoria !== "todas" && p.categoria !== f.categoria) return false;
    if (f.soloRemotos) return p.modalidad === "remota";
    /* RF-47: las remotas se muestran siempre, sin importar el radio. */
    return p.modalidad === "remota" || Number(p.distanciaKm) <= Number(f.radio);
  });
}

function bloqueC_categorias() {
  const u = bloqueC_usuario();
  const set = [];
  (DEUNA_STATE.publicaciones || []).forEach((p) => {
    if (p.estado !== "publicada") return;
    if (!bloqueC_autorVisible(p)) return;
    if (p.adultos && (!u || u.estado !== "verificada")) return;
    if (!set.includes(p.categoria)) set.push(p.categoria);
  });
  return set;
}

/* ---------- acciones del mazo ---------- */

function bloqueC_descartar(id) {
  const u = bloqueC_usuario();
  if (!u) return;
  const m = bloqueC_mazoDe(u);
  if (!m.descartadas.includes(id)) m.descartadas.push(id);
  bloqueC_commit(); /* RF-14: deslizar a la izquierda descarta */
}

function bloqueC_interes(id) {
  const u = bloqueC_usuario();
  if (!u) return;
  const m = bloqueC_mazoDe(u);
  if (!m.interes.includes(id)) m.interes.push(id);
  showToast("Guardada en \"Con interés\" (sin enviar oferta)");
  bloqueC_commit(); /* RF-14: deslizar a la derecha marca interés */
}

function bloqueC_quitarInteres(id) {
  const u = bloqueC_usuario();
  if (!u) return;
  const m = bloqueC_mazoDe(u);
  m.interes = m.interes.filter((x) => x !== id);
  bloqueC_commit();
}

function bloqueC_ampliarRadio() {
  const actual = Number(bloqueC_ui.filtros.radio);
  const siguiente = bloqueC_RADIOS.find((r) => r > actual);
  if (siguiente) {
    bloqueC_ui.filtros.radio = siguiente;
    showToast("Radio ampliado a " + siguiente + " km");
  } else {
    showToast("Ya estás en el radio máximo");
  }
  bloqueC_render();
}

function bloqueC_reiniciarDescartes() {
  const u = bloqueC_usuario();
  if (!u) return;
  bloqueC_mazoDe(u).descartadas = [];
  showToast("Volviste a ver las publicaciones descartadas");
  bloqueC_commit();
}

function bloqueC_reportar(pubId) {
  const pub = bloqueC_buscarPub(pubId);
  if (!pub) return;
  if (typeof bloqueE_abrirReporte === "function") {
    bloqueE_abrirReporte({ pubId: pub.id, usuarioId: pub.autorId });
  } else {
    showToast("Reportar y bloquear se habilita con el Bloque E");
  }
}

/* ---------- mandar oferta ---------- */

function bloqueC_abrirOferta(pubId) {
  const pub = bloqueC_buscarPub(pubId);
  if (!pub) return;
  if (!bloqueC_puedeOperar()) {
    showToast("Tu cuenta tiene que estar verificada para mandar ofertas");
    return;
  }
  bloqueC_ui.ofertaPubId = pubId;
  bloqueC_ui.draft = { monto: String(pub.precio), fecha: bloqueC_fechaPorDefecto(), mensaje: "" };
  bloqueC_ui.errores = [];
  bloqueC_render();
}

function bloqueC_enviarOferta() {
  const u = bloqueC_usuario();
  const pub = bloqueC_buscarPub(bloqueC_ui.ofertaPubId);
  const d = bloqueC_ui.draft;
  if (!pub || pub.estado !== "publicada") {
    showToast("Esa publicación ya no está disponible");
    bloqueC_ui.ofertaPubId = null;
    bloqueC_render();
    return;
  }
  const errores = [];
  if (!bloqueC_puedeOperar()) errores.push("Tu cuenta tiene que estar verificada para mandar ofertas.");
  if (pub.autorId === (u && u.id)) errores.push("No podés mandar una oferta a tu propia publicación.");
  if (u && bloqueC_tienePendiente(pub.id, u.id)) errores.push("Ya tenés una oferta pendiente en esta publicación.");
  if (!(Number(d.monto) > 0)) errores.push("Ingresá un monto mayor a cero.");
  if (!d.fecha) errores.push("Elegí una fecha y hora tentativa.");
  if (String(d.mensaje).length > 280) errores.push("El mensaje puede tener hasta 280 caracteres.");
  if (errores.length) {
    bloqueC_ui.errores = errores;
    bloqueC_render();
    return;
  }

  const monto = Math.round(Number(d.monto));
  DEUNA_STATE.ofertas.unshift({
    id: "of" + Date.now(),
    pubId: pub.id,
    deUsuarioId: u.id,
    monto: monto,
    mensaje: String(d.mensaje).trim(),
    fechaTentativa: String(d.fecha).replace("T", " "),
    horasRestantes: 72,
    estado: "pendiente"
  });
  bloqueC_notify(
    "Nueva oferta recibida",
    bloqueC_nombre(u.id).split(" ")[0] + " ofertó " + bloqueC_money(monto) + " por " + pub.titulo,
    "oferta",
    pub.autorId
  );
  bloqueC_ui.ofertaPubId = null;
  bloqueC_ui.errores = [];
  bloqueC_ui.bandeja = "enviadas";
  showToast("Oferta enviada. Vence si no responden en 72 h");
  bloqueC_commit();
}

/* ---------- bandeja: aceptar y rechazar ---------- */

function bloqueC_buscarOferta(id) {
  return (DEUNA_STATE.ofertas || []).find((o) => o.id === id) || null;
}

function bloqueC_aceptar(ofertaId) {
  const o = bloqueC_buscarOferta(ofertaId);
  const pub = o ? bloqueC_buscarPub(o.pubId) : null;
  const u = bloqueC_usuario();
  if (!o || !pub || !u || o.estado !== "pendiente" || pub.autorId !== u.id) {
    showToast("Esa oferta ya no se puede aceptar");
    return;
  }
  if (!bloqueC_puedeOperar()) {
    showToast("Tu cuenta tiene que estar verificada para aceptar");
    return;
  }
  const otras = (DEUNA_STATE.ofertas || []).filter(
    (x) => x.pubId === pub.id && x.estado === "pendiente" && x.id !== o.id
  );
  if (otras.length && typeof window.confirm === "function" &&
      !window.confirm("Al aceptar, se rechazan las otras " + otras.length + " oferta(s) y la publicación se cierra. ¿Continuar?")) {
    return;
  }

  o.estado = "aceptada";
  otras.forEach((x) => {
    x.estado = "rechazada"; /* RF-19 / RN-08 */
    bloqueC_notify("Oferta rechazada", "La publicación \"" + pub.titulo + "\" aceptó otra oferta.", "oferta", x.deUsuarioId);
  });
  pub.estado = "cerrada"; /* RF-10 */

  /* Quien ofrece el servicio es el oferente; quien lo recibe y paga es el solicitante. */
  const autorOfrece = pub.tipo === "ofrecido";
  const solicitanteId = autorOfrece ? o.deUsuarioId : pub.autorId;
  const oferenteId = autorOfrece ? pub.autorId : o.deUsuarioId;
  if (!(DEUNA_STATE.contrataciones || []).some((c) => c.ofertaId === o.id)) {
    DEUNA_STATE.contrataciones.push({
      id: "cont_" + o.id,
      ofertaId: o.id,
      publicacionId: pub.id,
      titulo: pub.titulo,
      solicitanteId: solicitanteId,
      oferenteId: oferenteId,
      monto: o.monto,
      fechaTentativa: o.fechaTentativa,
      duracionHoras: pub.duracionHoras,
      ubicacion: pub.ubicacion,
      estadoPago: "pendiente"
    });
  }
  bloqueC_notify(
    "Oferta aceptada",
    "Aceptaron tu oferta de " + bloqueC_money(o.monto) + " por " + pub.titulo + ". Falta el pago para abrir el chat.",
    "oferta",
    o.deUsuarioId
  );
  showToast("Oferta aceptada: falta el pago para habilitar el chat");
  bloqueC_commit();
}

function bloqueC_rechazar(ofertaId) {
  const o = bloqueC_buscarOferta(ofertaId);
  const pub = o ? bloqueC_buscarPub(o.pubId) : null;
  const u = bloqueC_usuario();
  if (!o || !pub || !u || o.estado !== "pendiente" || pub.autorId !== u.id) {
    showToast("Esa oferta ya no se puede rechazar");
    return;
  }
  o.estado = "rechazada";
  bloqueC_notify("Oferta rechazada", "Rechazaron tu oferta por \"" + pub.titulo + "\".", "oferta", o.deUsuarioId);
  showToast("Oferta rechazada");
  bloqueC_commit();
}

function bloqueC_irAContratacion() {
  const el = document.getElementById("bloqueD_contratacion-root");
  if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ---------- HTML: explorar ---------- */

function bloqueC_segmentado(accion, actual, opciones) {
  return `<div class="flex gap-1 rounded-xl bg-surface-container p-1">` + opciones.map((o) =>
    `<button type="button" data-bloque-c-action="${accion}" data-bloque-c-valor="${o.valor}"
      class="flex-1 h-9 rounded-lg text-xs font-bold ${actual === o.valor ? "bg-primary text-on-primary" : "text-on-surface-variant"}">${o.texto}</button>`
  ).join("") + `</div>`;
}

function bloqueC_filtrosHTML() {
  const f = bloqueC_ui.filtros;
  const campo = "w-full rounded-xl bg-surface-container-low border border-outline-variant/60 px-2 py-2 text-xs";
  const cats = ['<option value="todas">Todas las categorías</option>'].concat(
    bloqueC_categorias().map((c) =>
      `<option value="${bloqueC_esc(c)}" ${f.categoria === c ? "selected" : ""}>${bloqueC_esc(c)}</option>`)
  ).join("");
  const radios = bloqueC_RADIOS.map((r) =>
    `<option value="${r}" ${Number(f.radio) === r ? "selected" : ""}>Radio ${r} km</option>`).join("");
  return bloqueC_segmentado("tipo", f.tipo, [
      { valor: "todos", texto: "Todos" }, { valor: "ofrecido", texto: "Ofrecidos" }, { valor: "solicitado", texto: "Solicitados" }
    ]) + `
    <div class="grid grid-cols-2 gap-2">
      <select id="bloqueC_filtroCategoria" data-bloque-c-filtro="categoria" class="${campo}" aria-label="Categoría">${cats}</select>
      <select id="bloqueC_filtroRadio" data-bloque-c-filtro="radio" class="${campo}" aria-label="Radio de búsqueda">${radios}</select>
    </div>
    <label class="flex items-center gap-2 text-xs font-semibold">
      <input id="bloqueC_filtroRemotos" type="checkbox" data-bloque-c-filtro="soloRemotos" ${f.soloRemotos ? "checked" : ""} />
      Solo servicios remotos
    </label>`;
}

function bloqueC_tarjetaHTML(p, posicion, total) {
  const autor = bloqueC_usuarioPorId(p.autorId);
  const remota = p.modalidad === "remota";
  return `
  <article id="bloqueC_tarjeta" data-bloque-c-pub="${bloqueC_esc(p.id)}"
    class="rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-4 flex flex-col gap-2 shadow-sm">
    <div class="flex items-center justify-between gap-2">
      <span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${p.tipo === "solicitado" ? "bg-secondary-fixed text-on-secondary-fixed" : "bg-primary-fixed text-on-primary-fixed-variant"}">
        ${p.tipo === "solicitado" ? "Solicitado" : "Ofrecido"}</span>
      <span class="text-[11px] text-on-surface-variant">${posicion} de ${total}</span>
    </div>
    <h3 class="text-base font-bold leading-snug">${bloqueC_esc(p.titulo)}</h3>
    <p class="text-xs text-on-surface-variant">${bloqueC_esc(p.descripcion)}</p>
    <div class="flex flex-wrap gap-x-3 gap-y-1 text-xs">
      <span>${bloqueC_esc(p.categoria)}</span>
      <span>${remota ? "Remoto (se ve en todo el radio)" : "Presencial · " + bloqueC_esc(p.ubicacion || "") + " · ~" + Number(p.distanciaKm).toFixed(1) + " km"}</span>
      <span>${bloqueC_esc(p.disponibilidad || "")}</span>
      <span>${p.duracionHoras || 1} h estimadas</span>
      ${p.adultos ? `<span class="bg-secondary-fixed text-on-secondary-fixed text-[10px] font-bold px-1.5 py-0.5 rounded">Adultos (+18)</span>` : ""}
    </div>
    <div class="flex items-center justify-between">
      <div>
        <p class="text-[11px] text-on-surface-variant">${p.tipo === "solicitado" ? "Presupuesto" : "Precio"}</p>
        <p class="text-lg font-extrabold text-primary">${bloqueC_money(p.precio)}</p>
      </div>
      <div class="text-right text-xs">
        <p class="font-bold">${bloqueC_esc(autor ? autor.nombre : "Usuario")}</p>
        <p class="text-on-surface-variant">${autor && autor.estado === "verificada" ? "Verificado · " : ""}${autor ? autor.completados : 0} servicios completados</p>
      </div>
    </div>
    <div class="grid grid-cols-3 gap-2 mt-1">
      <button type="button" id="bloqueC_btnDescartar" data-bloque-c-action="descartar" data-bloque-c-id="${bloqueC_esc(p.id)}"
        class="h-11 rounded-xl bg-surface-container text-on-surface text-xs font-bold">Paso</button>
      <button type="button" id="bloqueC_btnInteres" data-bloque-c-action="interes" data-bloque-c-id="${bloqueC_esc(p.id)}"
        class="h-11 rounded-xl bg-surface-container text-primary text-xs font-bold">Me interesa</button>
      <button type="button" id="bloqueC_btnOferta" data-bloque-c-action="oferta" data-bloque-c-id="${bloqueC_esc(p.id)}"
        class="h-11 rounded-xl bg-primary text-on-primary text-xs font-bold">Mandar oferta</button>
    </div>
    <button type="button" data-bloque-c-action="reportar" data-bloque-c-id="${bloqueC_esc(p.id)}"
      class="self-start text-[11px] text-on-surface-variant underline">Reportar o bloquear</button>
  </article>`;
}

function bloqueC_vacioHTML() {
  const f = bloqueC_ui.filtros;
  const hayMas = bloqueC_RADIOS.some((r) => r > Number(f.radio));
  const u = bloqueC_usuario();
  const descartadas = u ? bloqueC_mazoDe(u).descartadas.length : 0;
  return `
  <div id="bloqueC_vacio" class="rounded-2xl bg-surface-container p-5 text-center flex flex-col gap-2">
    <p class="text-sm font-bold">No quedan publicaciones en tu radio</p>
    <p class="text-xs text-on-surface-variant">Probá ampliar el radio, cambiar los filtros o volver más tarde.</p>
    <div class="flex flex-col gap-2 mt-1">
      ${hayMas ? `<button type="button" id="bloqueC_btnAmpliar" data-bloque-c-action="ampliar-radio"
        class="h-10 rounded-xl bg-primary text-on-primary text-xs font-bold">Ampliar el radio (actual: ${Number(f.radio)} km)</button>` : ""}
      ${descartadas ? `<button type="button" id="bloqueC_btnReiniciar" data-bloque-c-action="reiniciar-descartes"
        class="h-10 rounded-xl bg-surface-container-high text-on-surface text-xs font-bold">Volver a ver las descartadas (${descartadas})</button>` : ""}
    </div>
  </div>`;
}

function bloqueC_interesHTML() {
  const u = bloqueC_usuario();
  if (!u) return "";
  const ids = bloqueC_mazoDe(u).interes;
  const pubs = ids.map(bloqueC_buscarPub).filter((p) => p && p.estado === "publicada" && bloqueC_autorVisible(p));
  if (!pubs.length) return "";
  return `<div id="bloqueC_interes" class="flex flex-col gap-2">
    <p class="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Con interés (${pubs.length})</p>` +
    pubs.map((p) => `
    <div class="rounded-xl bg-surface-container-lowest border border-outline-variant/40 p-3 flex items-center justify-between gap-2">
      <div class="min-w-0">
        <p class="text-xs font-bold truncate">${bloqueC_esc(p.titulo)}</p>
        <p class="text-[11px] text-on-surface-variant">${bloqueC_money(p.precio)}</p>
      </div>
      <div class="flex gap-1 shrink-0">
        <button type="button" data-bloque-c-action="quitar-interes" data-bloque-c-id="${bloqueC_esc(p.id)}"
          class="h-9 px-2 rounded-lg bg-surface-container text-xs font-bold">Quitar</button>
        <button type="button" data-bloque-c-action="oferta" data-bloque-c-id="${bloqueC_esc(p.id)}"
          class="h-9 px-3 rounded-lg bg-primary text-on-primary text-xs font-bold">Mandar oferta</button>
      </div>
    </div>`).join("") + `</div>`;
}

function bloqueC_ofertaFormHTML() {
  const pub = bloqueC_buscarPub(bloqueC_ui.ofertaPubId);
  if (!pub) return "";
  const d = bloqueC_ui.draft;
  const autor = bloqueC_usuarioPorId(pub.autorId);
  const campo = "w-full rounded-xl bg-surface-container-low border border-outline-variant/60 px-3 py-2 text-sm";
  const errores = bloqueC_ui.errores.length
    ? `<div id="bloqueC_errores" class="rounded-xl bg-error-container text-on-error-container p-3 text-xs">
        <ul class="list-disc pl-4">${bloqueC_ui.errores.map((e) => `<li>${bloqueC_esc(e)}</li>`).join("")}</ul></div>` : "";
  return `
  <form id="bloqueC_ofertaForm" class="flex flex-col gap-3" onsubmit="return false">
    <button type="button" data-bloque-c-action="volver-oferta" class="self-start text-xs font-bold text-primary">← Volver a la publicación</button>
    <div class="rounded-xl bg-surface-container p-3">
      <p class="text-[11px] font-bold uppercase text-on-surface-variant">Estás ofertando por</p>
      <p class="text-sm font-bold">${bloqueC_esc(pub.titulo)}</p>
      <p class="text-xs text-on-surface-variant">${bloqueC_esc(autor ? autor.nombre : "Usuario")} · precio publicado ${bloqueC_money(pub.precio)}</p>
    </div>
    ${errores}
    <div>
      <label class="text-xs font-bold" for="bloqueC_monto">Monto de tu oferta (ARS)</label>
      <input id="bloqueC_monto" data-bloque-c-campo="monto" type="number" min="1" step="100" inputmode="numeric"
        class="${campo} mt-1" value="${bloqueC_esc(d.monto)}" />
      <p id="bloqueC_desglose" class="text-[11px] text-on-surface-variant mt-1">${bloqueC_desgloseHTML(d.monto)}</p>
    </div>
    <div>
      <label class="text-xs font-bold" for="bloqueC_fecha">Fecha y hora tentativa</label>
      <input id="bloqueC_fecha" data-bloque-c-campo="fecha" type="datetime-local" class="${campo} mt-1" value="${bloqueC_esc(d.fecha)}" />
    </div>
    <div>
      <label class="text-xs font-bold" for="bloqueC_mensaje">Mensaje (opcional)</label>
      <textarea id="bloqueC_mensaje" data-bloque-c-campo="mensaje" rows="3" maxlength="280" class="${campo} mt-1"
        placeholder="Contale por qué te interesa y cómo lo imaginás.">${bloqueC_esc(d.mensaje)}</textarea>
    </div>
    <p class="text-[11px] text-on-surface-variant">No se cobra nada ahora: el pago se hace cuando acepten tu oferta y queda retenido hasta que ambos confirmen. Si no responden, vence a las 72 h.</p>
    <button type="button" id="bloqueC_btnEnviarOferta" data-bloque-c-action="enviar-oferta"
      class="h-11 rounded-xl bg-primary text-on-primary text-sm font-bold">Mandar oferta</button>
  </form>`;
}

function bloqueC_desgloseHTML(monto) {
  const total = Math.round(Number(monto)) || 0;
  const oferente = Math.round(total * 0.8);
  return "Si la aceptan: el oferente recibe <strong>" + bloqueC_money(oferente) + "</strong> (80%) y DeUnaAPP retiene " +
    bloqueC_money(total - oferente) + " (20%).";
}

function bloqueC_explorarPanelHTML() {
  const u = bloqueC_usuario();
  if (bloqueC_esAdmin()) {
    return `<div class="rounded-xl bg-surface-container p-4 text-xs">Estás con el rol Administrador. Cambiá a Solicitante u Oferente para explorar el mazo.</div>`;
  }
  const aviso = u && u.estado !== "verificada"
    ? `<div id="bloqueC_aviso-cuenta" class="rounded-xl bg-amber-100 text-amber-900 p-3 text-xs">Podés explorar, pero para mandar ofertas tu cuenta tiene que estar verificada.</div>` : "";
  const mazo = bloqueC_mazo(false);
  const deck = mazo.length ? bloqueC_tarjetaHTML(mazo[0], 1, mazo.length) : bloqueC_vacioHTML();
  return aviso + deck + bloqueC_interesHTML();
}

/* ---------- HTML: bandejas ---------- */

const bloqueC_ESTADOS_OFERTA = {
  pendiente: { texto: "Pendiente", clase: "bg-amber-100 text-amber-800" },
  aceptada: { texto: "Aceptada", clase: "bg-emerald-100 text-emerald-800" },
  rechazada: { texto: "Rechazada", clase: "bg-error-container text-on-error-container" },
  cancelada: { texto: "Cancelada (la publicación cambió)", clase: "bg-surface-container-high text-on-surface-variant" },
  vencida: { texto: "Vencida (72 h sin respuesta)", clase: "bg-surface-container-high text-on-surface-variant" }
};

function bloqueC_ofertaCardHTML(o, vista) {
  const pub = bloqueC_buscarPub(o.pubId);
  const est = bloqueC_ESTADOS_OFERTA[o.estado] || { texto: o.estado, clase: "bg-surface-container text-on-surface-variant" };
  const otraPersona = vista === "recibidas" ? bloqueC_usuarioPorId(o.deUsuarioId) : (pub ? bloqueC_usuarioPorId(pub.autorId) : null);
  const etiqueta = vista === "recibidas" ? "Oferta de" : "Publicación de";
  let acciones = "";
  if (o.estado === "pendiente" && vista === "recibidas") {
    acciones = `<div class="grid grid-cols-2 gap-2">
      <button type="button" data-bloque-c-action="rechazar" data-bloque-c-id="${bloqueC_esc(o.id)}"
        class="h-10 rounded-xl bg-surface-container text-on-surface text-xs font-bold">Rechazar</button>
      <button type="button" data-bloque-c-action="aceptar" data-bloque-c-id="${bloqueC_esc(o.id)}"
        class="h-10 rounded-xl bg-primary text-on-primary text-xs font-bold">Aceptar</button></div>`;
  } else if (o.estado === "pendiente") {
    acciones = `<p class="text-[11px] text-on-surface-variant">Esperando respuesta. Vence en ${Number(o.horasRestantes) || 72} h si no responden.</p>`;
  } else if (o.estado === "aceptada") {
    acciones = `<button type="button" data-bloque-c-action="ir-contratacion"
      class="h-10 rounded-xl bg-primary text-on-primary text-xs font-bold">Seguir con el pago (Contratación)</button>`;
  }
  return `
  <article class="bloqueC_oferta rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-3 flex flex-col gap-2" data-bloque-c-oferta="${bloqueC_esc(o.id)}">
    <div class="flex items-start justify-between gap-2">
      <p class="text-sm font-bold leading-snug">${bloqueC_esc(pub ? pub.titulo : "Publicación eliminada")}</p>
      <span class="text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${est.clase}">${est.texto}</span>
    </div>
    <p class="text-xs text-on-surface-variant">${etiqueta} <strong>${bloqueC_esc(otraPersona ? otraPersona.nombre : "Usuario")}</strong>${
      otraPersona && otraPersona.estado === "verificada" ? " · Verificado" : ""}${
      vista === "recibidas" && otraPersona ? " · " + otraPersona.completados + " servicios completados" : ""}</p>
    <div class="flex flex-wrap items-center gap-x-3 text-xs">
      <span class="font-extrabold text-primary text-base">${bloqueC_money(o.monto)}</span>
      ${pub && Number(pub.precio) !== Number(o.monto) ? `<span class="text-on-surface-variant">publicado: ${bloqueC_money(pub.precio)}</span>` : ""}
      <span>${bloqueC_esc(o.fechaTentativa || "")}</span>
    </div>
    ${o.mensaje ? `<p class="text-xs bg-surface-container rounded-lg p-2">"${bloqueC_esc(o.mensaje)}"</p>` : ""}
    ${acciones}
  </article>`;
}

function bloqueC_bandejaHTML() {
  if (bloqueC_esAdmin()) {
    return `<div class="rounded-xl bg-surface-container p-4 text-xs">El administrador no manda ni recibe ofertas. Cambiá a Solicitante u Oferente.</div>`;
  }
  const u = bloqueC_usuario();
  const vista = bloqueC_ui.bandeja;
  const ofertas = (DEUNA_STATE.ofertas || []).slice().reverse().filter((o) => {
    if (!u) return false;
    if (vista === "enviadas") return o.deUsuarioId === u.id;
    const pub = bloqueC_buscarPub(o.pubId);
    return !!pub && pub.autorId === u.id;
  });
  const aviso = vista === "recibidas"
    ? `<div class="rounded-xl bg-amber-100 text-amber-900 p-3 text-xs"><strong>Regla de cierre:</strong> al aceptar una oferta se rechazan las demás y la publicación se cierra.</div>` : "";
  if (!ofertas.length) {
    return aviso + `<div id="bloqueC_bandejaVacia" class="rounded-xl bg-surface-container p-4 text-xs text-center">${
      vista === "recibidas" ? "Todavía no recibiste ofertas." : "Todavía no mandaste ofertas."}</div>`;
  }
  return aviso + ofertas.map((o) => bloqueC_ofertaCardHTML(o, vista)).join("");
}

/* ---------- eventos ---------- */

function bloqueC_onClick(ev) {
  const boton = ev.target.closest("[data-bloque-c-action]");
  if (!boton) return;
  const dentro = ["bloqueC_explorar-root", "bloqueC_bandejas-root"].some((id) => {
    const r = document.getElementById(id);
    return r && r.contains(boton);
  });
  if (!dentro) return;
  const accion = boton.dataset.bloqueCAction;
  const id = boton.dataset.bloqueCId;
  const valor = boton.dataset.bloqueCValor;

  if (accion === "tipo") { bloqueC_ui.filtros.tipo = valor; bloqueC_render(); }
  else if (accion === "descartar") bloqueC_descartar(id);
  else if (accion === "interes") bloqueC_interes(id);
  else if (accion === "quitar-interes") bloqueC_quitarInteres(id);
  else if (accion === "oferta") bloqueC_abrirOferta(id);
  else if (accion === "volver-oferta") { bloqueC_ui.ofertaPubId = null; bloqueC_ui.errores = []; bloqueC_render(); }
  else if (accion === "enviar-oferta") bloqueC_enviarOferta();
  else if (accion === "ampliar-radio") bloqueC_ampliarRadio();
  else if (accion === "reiniciar-descartes") bloqueC_reiniciarDescartes();
  else if (accion === "reportar") bloqueC_reportar(id);
  else if (accion === "bandeja") { bloqueC_ui.bandeja = valor; bloqueC_render(); }
  else if (accion === "aceptar") bloqueC_aceptar(id);
  else if (accion === "rechazar") bloqueC_rechazar(id);
  else if (accion === "ir-contratacion") bloqueC_irAContratacion();
}

function bloqueC_onInput(ev) {
  const t = ev.target;
  if (!t || !t.dataset) return;
  if (t.dataset.bloqueCCampo) {
    bloqueC_ui.draft[t.dataset.bloqueCCampo] = t.value;
    if (t.dataset.bloqueCCampo === "monto") {
      const el = document.getElementById("bloqueC_desglose");
      if (el) el.innerHTML = bloqueC_desgloseHTML(t.value);
    }
    return;
  }
  if (t.dataset.bloqueCFiltro && ev.type === "change") {
    const nombre = t.dataset.bloqueCFiltro;
    bloqueC_ui.filtros[nombre] = t.type === "checkbox" ? t.checked : t.value;
    bloqueC_render();
  }
}

/* ---------- render principal ---------- */

function bloqueC_enlazar(root) {
  if (root.dataset.bloqueCBound) return;
  root.addEventListener("click", bloqueC_onClick);
  root.addEventListener("input", bloqueC_onInput);
  root.addEventListener("change", bloqueC_onInput);
  root.dataset.bloqueCBound = "1";
}

function bloqueC_renderExplorar() {
  const root = document.getElementById("bloqueC_explorar-root");
  if (!root) return;
  bloqueC_enlazar(root);
  const plantilla = document.getElementById("bloqueC_template_explorar");
  root.innerHTML = plantilla ? plantilla.innerHTML : bloqueC_TEMPLATE_EXPLORAR;
  const filtros = document.getElementById("bloqueC_filtros");
  const panel = document.getElementById("bloqueC_panel");
  if (!panel) return;
  if (bloqueC_ui.ofertaPubId) {
    if (filtros) filtros.innerHTML = "";
    panel.innerHTML = bloqueC_ofertaFormHTML();
    return;
  }
  if (filtros) filtros.innerHTML = bloqueC_esAdmin() ? "" : bloqueC_filtrosHTML();
  panel.innerHTML = bloqueC_explorarPanelHTML();
}

function bloqueC_renderBandejas() {
  const root = document.getElementById("bloqueC_bandejas-root");
  if (!root) return;
  bloqueC_enlazar(root);
  const plantilla = document.getElementById("bloqueC_template_bandejas");
  root.innerHTML = plantilla ? plantilla.innerHTML : bloqueC_TEMPLATE_BANDEJAS;

  const recibidasPend = (DEUNA_STATE.ofertas || []).filter((o) => {
    const u = bloqueC_usuario();
    const pub = bloqueC_buscarPub(o.pubId);
    return u && pub && pub.autorId === u.id && o.estado === "pendiente";
  }).length;
  const tabR = document.getElementById("bloqueC_tabRecibidas");
  if (tabR) tabR.textContent = "Recibidas" + (recibidasPend ? " (" + recibidasPend + ")" : "");

  root.querySelectorAll("[data-bloque-c-action='bandeja']").forEach((boton) => {
    const activo = boton.dataset.bloqueCValor === bloqueC_ui.bandeja;
    boton.classList.toggle("bg-primary", activo);
    boton.classList.toggle("text-on-primary", activo);
    boton.classList.toggle("text-on-surface-variant", !activo);
  });
  const panel = document.getElementById("bloqueC_bandeja");
  if (panel) panel.innerHTML = bloqueC_bandejaHTML();
}

function bloqueC_render() {
  bloqueC_renderExplorar();
  bloqueC_renderBandejas();
}
