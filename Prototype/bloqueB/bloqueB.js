/*
 * Bloque B · Lisandro · Publicaciones (Nueva publicación + Mis publicaciones)
 * Requerimientos: RF-07, RF-08, RF-09, RF-10, RF-11, RF-22, RF-46, RN-03, RN-07, RN-17
 *
 * Qué hace:
 *  - Nueva publicación: crea un ítem en DEUNA_STATE.publicaciones con estado "en_revision".
 *  - Mis publicaciones: lista las del usuario activo y permite editar, pausar,
 *    reanudar o repetir (crear una nueva igual).
 *  - Editar o pausar cancela las ofertas pendientes de esa publicación (RF-22).
 *
 * Contrato con el resto del equipo (DEUNA_STATE):
 *  publicaciones[i] = { id, autorId, tipo: "ofrecido"|"solicitado", titulo, descripcion,
 *    precio, categoria, adultos, modalidad: "presencial"|"remota", ubicacion,
 *    distanciaKm, disponibilidad, duracionHoras,
 *    estado: "en_revision"|"publicada"|"pausada"|"cerrada"|"rechazada" }
 *  ofertas[i].estado usado acá: "pendiente" -> "cancelada".
 *
 * Prefijo obligatorio: bloqueB_. Estado compartido único: DEUNA_STATE.
 * Después de cada cambio: saveState(); renderAllBlocks();
 */

const bloqueB_CATEGORIAS = [
  "Compañía", "Comidas y Retos", "Fiestas y Eventos",
  "Mandados y Traslados", "Creatividad y Foto", "Otros"
];
const bloqueB_CATEGORIA_ADULTOS = "Adultos (+18)";
const bloqueB_DISPONIBILIDADES = [
  "Lunes a viernes por la tarde", "Fines de semana", "Horario comercial", "Inmediata / a coordinar"
];
const bloqueB_DURACIONES = [1, 2, 3, 4, 6, 8];
const bloqueB_TASA_COMISION = 0.2;

const bloqueB_TEMPLATE_HTML = `
<section class="bloqueB_root flex flex-col gap-3" aria-label="Publicaciones DeUnaAPP">
  <div>
    <p class="text-xs font-bold uppercase tracking-wider text-primary">Bloque B · Lisandro</p>
    <h2 class="text-lg font-bold mt-1">Publicaciones</h2>
  </div>
  <div class="flex gap-1 rounded-xl bg-surface-container p-1" role="tablist" aria-label="Publicaciones">
    <button type="button" id="bloqueB_tabNueva" data-bloque-b-action="tab" data-bloque-b-tab="nueva"
      class="flex-1 h-9 rounded-lg text-xs font-bold">Nueva publicación</button>
    <button type="button" id="bloqueB_tabMias" data-bloque-b-action="tab" data-bloque-b-tab="mias"
      class="flex-1 h-9 rounded-lg text-xs font-bold">Mis publicaciones</button>
  </div>
  <div id="bloqueB_panel" class="flex flex-col gap-3"></div>
</section>`;

function bloqueB_borradorVacio() {
  return {
    tipo: "ofrecido", titulo: "", categoria: bloqueB_CATEGORIAS[0], descripcion: "",
    modalidad: "presencial", precio: "", ubicacion: "",
    disponibilidad: bloqueB_DISPONIBILIDADES[1], duracionHoras: "2"
  };
}

let bloqueB_ui = { tab: "nueva", editId: null, draft: bloqueB_borradorVacio(), errores: [] };

/* ---------- utilidades ---------- */

function bloqueB_esc(texto) {
  return String(texto == null ? "" : texto).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

function bloqueB_money(valor) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency", currency: "ARS", maximumFractionDigits: 0
  }).format(Number(valor) || 0);
}

function bloqueB_usuario() {
  return (DEUNA_STATE.usuarios || {})[DEUNA_STATE.currentRole] || null;
}

function bloqueB_esAdmin() {
  return DEUNA_STATE.currentRole === "administrador";
}

/* RN-03 / RF-21: solo las cuentas verificadas publican. */
function bloqueB_puedePublicar() {
  const u = bloqueB_usuario();
  return !!u && !bloqueB_esAdmin() && u.estado === "verificada";
}

function bloqueB_ofertasDe(pubId, estado) {
  return (DEUNA_STATE.ofertas || []).filter((o) => o.pubId === pubId && o.estado === estado);
}

function bloqueB_tieneOfertaAceptada(pub) {
  return bloqueB_ofertasDe(pub.id, "aceptada").length > 0;
}

/* RN-07: solo se edita o pausa mientras no haya una oferta aceptada. */
function bloqueB_puedeEditar(pub) {
  return pub.estado !== "cerrada" && !bloqueB_tieneOfertaAceptada(pub);
}

function bloqueB_notify(titulo, detalle, tipo, destinoUsuarioId) {
  if (!Array.isArray(DEUNA_STATE.notificaciones)) DEUNA_STATE.notificaciones = [];
  const destino = typeof deunaRolDeUsuarioId === "function" ? deunaRolDeUsuarioId(destinoUsuarioId) : "";
  if (!destino) return;
  DEUNA_STATE.notificaciones.unshift({
    id: "nB" + Date.now() + Math.floor(Math.random() * 1000),
    tipo: tipo || "publicacion", titulo: titulo, detalle: detalle, leida: false, hora: "Ahora", destino: destino
  });
}

function bloqueB_commit() {
  saveState();
  renderAllBlocks();
}

/* Distancia de ejemplo estable (el prototipo no tiene GPS real). */
function bloqueB_distanciaSimulada(texto) {
  let suma = 0;
  for (const ch of String(texto || "")) suma += ch.charCodeAt(0);
  return Math.round(((suma % 80) / 10 + 1) * 10) / 10;
}

/* RF-22: al editar o pausar, las ofertas pendientes se cancelan. */
function bloqueB_cancelarOfertasPendientes(pub, motivo) {
  const pendientes = bloqueB_ofertasDe(pub.id, "pendiente");
  pendientes.forEach((o) => {
    o.estado = "cancelada";
    bloqueB_notify(
      "Oferta cancelada",
      "La publicación \"" + pub.titulo + "\" fue " + motivo + " y tu oferta pendiente se canceló.",
      "oferta",
      o.deUsuarioId
    );
  });
  return pendientes.length;
}

function bloqueB_validar(d) {
  const errores = [];
  if (String(d.titulo).trim().length < 5) errores.push("El título debe tener al menos 5 caracteres.");
  if (String(d.descripcion).trim().length < 10) errores.push("La descripción debe tener al menos 10 caracteres.");
  const precio = Number(d.precio);
  if (!(precio > 0)) errores.push("Ingresá un precio o presupuesto mayor a cero.");
  if (d.modalidad === "presencial" && String(d.ubicacion).trim() === "") {
    errores.push("Indicá una ubicación aproximada (barrio o zona).");
  }
  if (d.categoria === bloqueB_CATEGORIA_ADULTOS && !bloqueB_puedePublicar()) {
    errores.push("La categoría Adultos (+18) es solo para usuarios verificados.");
  }
  return errores;
}

/* ---------- acciones ---------- */

function bloqueB_guardar() {
  if (!bloqueB_puedePublicar()) {
    showToast("Tu cuenta tiene que estar verificada para publicar");
    return;
  }
  const d = bloqueB_ui.draft;
  const errores = bloqueB_validar(d);
  if (errores.length) {
    bloqueB_ui.errores = errores;
    bloqueB_render();
    return;
  }
  bloqueB_ui.errores = [];
  const u = bloqueB_usuario();
  const remota = d.modalidad === "remota";
  const datos = {
    tipo: d.tipo,
    titulo: String(d.titulo).trim(),
    descripcion: String(d.descripcion).trim(),
    precio: Math.round(Number(d.precio)),
    categoria: d.categoria,
    adultos: d.categoria === bloqueB_CATEGORIA_ADULTOS,
    modalidad: d.modalidad,
    ubicacion: remota ? "Remoto (online)" : String(d.ubicacion).trim(),
    distanciaKm: remota ? 0 : bloqueB_distanciaSimulada(d.ubicacion),
    disponibilidad: d.disponibilidad,
    duracionHoras: Number(d.duracionHoras) || 1
  };

  if (bloqueB_ui.editId) {
    const pub = (DEUNA_STATE.publicaciones || []).find((p) => p.id === bloqueB_ui.editId);
    if (!pub || !bloqueB_puedeEditar(pub)) {
      showToast("Esta publicación ya no se puede editar");
      return;
    }
    const canceladas = bloqueB_cancelarOfertasPendientes(pub, "editada");
    Object.assign(pub, datos, { estado: "en_revision" });
    bloqueB_notify(
      "Publicación editada",
      "\"" + pub.titulo + "\" volvió a revisión (plazo máx. 24 h)." +
        (canceladas ? " Se cancelaron " + canceladas + " oferta(s) pendiente(s)." : ""),
      "publicacion",
      u.id
    );
    showToast("Cambios guardados: vuelve a revisión" + (canceladas ? " y se cancelaron " + canceladas + " oferta(s)" : ""));
  } else {
    DEUNA_STATE.publicaciones.unshift(Object.assign(
      { id: "pub" + Date.now(), autorId: u.id }, datos, { estado: "en_revision" }
    ));
    bloqueB_notify(
      "Publicación enviada a revisión",
      "\"" + datos.titulo + "\" será revisada por el administrador (plazo máx. 24 h)." +
        (datos.adultos ? " Las publicaciones de Adultos (+18) tienen revisión obligatoria." : ""),
      "publicacion",
      u.id
    );
    showToast("Publicación enviada a revisión (máx. 24 h)");
  }

  bloqueB_ui.draft = bloqueB_borradorVacio();
  bloqueB_ui.editId = null;
  bloqueB_ui.tab = "mias";
  bloqueB_commit();
}

function bloqueB_buscar(id) {
  return (DEUNA_STATE.publicaciones || []).find((p) => p.id === id) || null;
}

function bloqueB_borradorDesde(pub) {
  return {
    tipo: pub.tipo, titulo: pub.titulo, categoria: pub.categoria, descripcion: pub.descripcion,
    modalidad: pub.modalidad, precio: String(pub.precio),
    ubicacion: pub.modalidad === "remota" ? "" : (pub.ubicacion || ""),
    disponibilidad: pub.disponibilidad || bloqueB_DISPONIBILIDADES[0],
    duracionHoras: String(pub.duracionHoras || 2)
  };
}

function bloqueB_editar(id) {
  const pub = bloqueB_buscar(id);
  if (!pub || !bloqueB_puedeEditar(pub)) {
    showToast("Esta publicación ya no se puede editar");
    return;
  }
  bloqueB_ui.draft = bloqueB_borradorDesde(pub);
  bloqueB_ui.editId = id;
  bloqueB_ui.errores = [];
  bloqueB_ui.tab = "nueva";
  bloqueB_render();
}

function bloqueB_pausar(id) {
  const pub = bloqueB_buscar(id);
  if (!pub || pub.estado !== "publicada" || !bloqueB_puedeEditar(pub)) {
    showToast("Solo se pueden pausar publicaciones publicadas sin oferta aceptada");
    return;
  }
  const pendientes = bloqueB_ofertasDe(pub.id, "pendiente").length;
  if (pendientes > 0 && typeof window.confirm === "function" &&
      !window.confirm("Al pausar se cancelan " + pendientes + " oferta(s) pendiente(s). ¿Continuar?")) {
    return;
  }
  const canceladas = bloqueB_cancelarOfertasPendientes(pub, "pausada");
  pub.estado = "pausada";
  showToast("Publicación pausada" + (canceladas ? ": se cancelaron " + canceladas + " oferta(s)" : ""));
  bloqueB_commit();
}

function bloqueB_reanudar(id) {
  const pub = bloqueB_buscar(id);
  if (!pub || pub.estado !== "pausada") return;
  /* RN-03 / RF-21: una cuenta suspendida o no verificada no puede volver a publicar. */
  if (!bloqueB_puedePublicar()) {
    showToast("Tu cuenta tiene que estar verificada para reanudar la publicación");
    return;
  }
  const u = bloqueB_usuario();
  if (!u || pub.autorId !== u.id) return;
  pub.estado = "publicada";
  showToast("Publicación reanudada");
  bloqueB_commit();
}

/* RF-10: para servicios repetibles se crea una publicación nueva. */
function bloqueB_repetir(id) {
  const pub = bloqueB_buscar(id);
  if (!pub) return;
  bloqueB_ui.draft = bloqueB_borradorDesde(pub);
  bloqueB_ui.editId = null;
  bloqueB_ui.errores = [];
  bloqueB_ui.tab = "nueva";
  showToast("Revisá los datos y enviá la nueva publicación");
  bloqueB_render();
}

/* ---------- HTML de cada panel ---------- */

const bloqueB_ESTADOS = {
  en_revision: { texto: "En revisión (plazo 24 h)", clase: "bg-amber-100 text-amber-800" },
  publicada: { texto: "Publicada", clase: "bg-emerald-100 text-emerald-800" },
  pausada: { texto: "Pausada", clase: "bg-surface-container-high text-on-surface-variant" },
  cerrada: { texto: "Cerrada (oferta aceptada)", clase: "bg-primary-fixed text-on-primary-fixed-variant" },
  rechazada: { texto: "Rechazada", clase: "bg-error-container text-on-error-container" }
};

function bloqueB_desgloseHTML(precio, tipo) {
  const monto = Math.round(Number(precio)) || 0;
  const oferente = Math.round(monto * (1 - bloqueB_TASA_COMISION));
  const comision = monto - oferente;
  const quien = tipo === "solicitado"
    ? "Pagás " + bloqueB_money(monto) + " al aceptar una oferta. "
    : "El solicitante paga " + bloqueB_money(monto) + ". ";
  return quien + "El oferente recibe <strong>" + bloqueB_money(oferente) + "</strong> (80%) y DeUnaAPP retiene " +
    bloqueB_money(comision) + " (20%).";
}

function bloqueB_campoSegmentado(accion, actual, opciones) {
  return `<div class="flex gap-1 rounded-xl bg-surface-container p-1">` + opciones.map((o) => {
    const activo = actual === o.valor;
    return `<button type="button" data-bloque-b-action="${accion}" data-bloque-b-valor="${o.valor}"
      class="flex-1 h-10 rounded-lg text-xs font-bold ${activo ? "bg-primary text-on-primary" : "text-on-surface-variant"}">${o.texto}</button>`;
  }).join("") + `</div>`;
}

function bloqueB_formHTML() {
  const d = bloqueB_ui.draft;
  const editando = !!bloqueB_ui.editId;
  const verificada = bloqueB_puedePublicar();
  const pub = editando ? bloqueB_buscar(bloqueB_ui.editId) : null;
  const pendientes = pub ? bloqueB_ofertasDe(pub.id, "pendiente").length : 0;

  const categorias = bloqueB_CATEGORIAS.concat(verificada ? [bloqueB_CATEGORIA_ADULTOS] : []);
  const opcionesCategoria = categorias.map((c) =>
    `<option value="${bloqueB_esc(c)}" ${c === d.categoria ? "selected" : ""}>${bloqueB_esc(c)}</option>`).join("");
  const opcionesDisp = bloqueB_DISPONIBILIDADES.map((x) =>
    `<option ${x === d.disponibilidad ? "selected" : ""}>${bloqueB_esc(x)}</option>`).join("");
  const opcionesDur = bloqueB_DURACIONES.map((h) =>
    `<option value="${h}" ${String(h) === String(d.duracionHoras) ? "selected" : ""}>${h} ${h === 1 ? "hora" : "horas"}</option>`).join("");

  const aviso = !verificada
    ? `<div id="bloqueB_aviso-cuenta" class="rounded-xl bg-amber-100 text-amber-900 p-3 text-xs">
         ${bloqueB_esAdmin()
           ? "Estás con el rol Administrador. Cambiá a Solicitante u Oferente para publicar."
           : "Tu cuenta todavía no está verificada. Podés explorar, pero no publicar hasta que el administrador apruebe tu DNI."}
       </div>` : "";
  const avisoEdicion = editando
    ? `<div id="bloqueB_aviso-edicion" class="rounded-xl bg-secondary-fixed text-on-secondary-fixed p-3 text-xs">
         <strong>Estás editando una publicación.</strong> Al guardar, vuelve a revisión del administrador (máx. 24 h)${
           pendientes ? ` y se cancelan ${pendientes} oferta(s) pendiente(s)` : ""}.
       </div>` : "";
  const errores = bloqueB_ui.errores.length
    ? `<div id="bloqueB_errores" class="rounded-xl bg-error-container text-on-error-container p-3 text-xs">
         <ul class="list-disc pl-4">${bloqueB_ui.errores.map((e) => `<li>${bloqueB_esc(e)}</li>`).join("")}</ul>
       </div>` : "";
  const adultosNota = d.categoria === bloqueB_CATEGORIA_ADULTOS
    ? `<p class="text-xs text-secondary mt-1">Categoría restringida: visible solo para usuarios verificados y con revisión previa obligatoria del administrador.</p>` : "";

  const campo = "w-full rounded-xl bg-surface-container-low border border-outline-variant/60 px-3 py-2 text-sm";
  return `
  <form id="bloqueB_form" class="flex flex-col gap-3" onsubmit="return false">
    ${aviso}${avisoEdicion}${errores}
    <fieldset class="flex flex-col gap-3" ${verificada ? "" : "disabled style=\"opacity:.55\""}>
      <div>
        <label class="text-xs font-bold">¿Qué querés hacer?</label>
        <div class="mt-1">${bloqueB_campoSegmentado("tipo", d.tipo, [
          { valor: "ofrecido", texto: "Ofrezco un servicio" }, { valor: "solicitado", texto: "Necesito un servicio" }])}</div>
      </div>
      <div>
        <label class="text-xs font-bold" for="bloqueB_titulo">Título</label>
        <input id="bloqueB_titulo" data-bloque-b-field="titulo" class="${campo} mt-1" maxlength="80"
          placeholder="Ej: Acompañante para ir al cine" value="${bloqueB_esc(d.titulo)}" />
      </div>
      <div>
        <label class="text-xs font-bold" for="bloqueB_categoria">Categoría</label>
        <select id="bloqueB_categoria" data-bloque-b-field="categoria" class="${campo} mt-1">${opcionesCategoria}</select>
        ${adultosNota}
      </div>
      <div>
        <label class="text-xs font-bold" for="bloqueB_descripcion">Descripción breve</label>
        <textarea id="bloqueB_descripcion" data-bloque-b-field="descripcion" rows="3" class="${campo} mt-1"
          placeholder="Contá qué incluye, tu experiencia o qué necesitás.">${bloqueB_esc(d.descripcion)}</textarea>
      </div>
      <div>
        <label class="text-xs font-bold">Modalidad</label>
        <div class="mt-1">${bloqueB_campoSegmentado("modalidad", d.modalidad, [
          { valor: "presencial", texto: "Presencial" }, { valor: "remota", texto: "Remoto" }])}</div>
      </div>
      ${d.modalidad === "presencial" ? `
      <div>
        <label class="text-xs font-bold" for="bloqueB_ubicacion">Ubicación aproximada</label>
        <input id="bloqueB_ubicacion" data-bloque-b-field="ubicacion" class="${campo} mt-1"
          placeholder="Ej: Godoy Cruz, Mendoza" value="${bloqueB_esc(d.ubicacion)}" />
        <p class="text-[11px] text-on-surface-variant mt-1">Se muestra solo una distancia aproximada, nunca la dirección exacta.</p>
      </div>` : `<p class="text-xs text-on-surface-variant">Los servicios remotos se muestran a todos, sin importar el radio de búsqueda.</p>`}
      <div>
        <label class="text-xs font-bold" for="bloqueB_precio">${d.tipo === "solicitado" ? "Presupuesto" : "Precio"} (ARS)</label>
        <input id="bloqueB_precio" data-bloque-b-field="precio" type="number" min="1" step="100" inputmode="numeric"
          class="${campo} mt-1" placeholder="12000" value="${bloqueB_esc(d.precio)}" />
        <p id="bloqueB_desglose" class="text-[11px] text-on-surface-variant mt-1">${bloqueB_desgloseHTML(d.precio, d.tipo)}</p>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="text-xs font-bold" for="bloqueB_disponibilidad">Disponibilidad</label>
          <select id="bloqueB_disponibilidad" data-bloque-b-field="disponibilidad" class="${campo} mt-1">${opcionesDisp}</select>
        </div>
        <div>
          <label class="text-xs font-bold" for="bloqueB_duracion">Duración estimada</label>
          <select id="bloqueB_duracion" data-bloque-b-field="duracionHoras" class="${campo} mt-1">${opcionesDur}</select>
        </div>
      </div>
    </fieldset>
    <div class="flex gap-2">
      ${editando ? `<button type="button" data-bloque-b-action="cancelar-edicion"
        class="h-11 px-4 rounded-xl bg-surface-container text-on-surface text-sm font-bold">Cancelar</button>` : ""}
      <button type="button" id="bloqueB_btnGuardar" data-bloque-b-action="guardar" ${verificada ? "" : "disabled"}
        class="flex-1 h-11 rounded-xl bg-primary text-on-primary text-sm font-bold ${verificada ? "" : "opacity-50"}">
        ${editando ? "Guardar cambios" : "Enviar a revisión"}</button>
    </div>
    <p class="text-[11px] text-on-surface-variant">Toda publicación la revisa el administrador antes de hacerse pública (plazo máximo 24 h).</p>
  </form>`;
}

function bloqueB_tarjetaHTML(p) {
  const estado = bloqueB_ESTADOS[p.estado] || { texto: p.estado, clase: "bg-surface-container text-on-surface-variant" };
  const pendientes = bloqueB_ofertasDe(p.id, "pendiente").length;
  const aceptada = bloqueB_tieneOfertaAceptada(p);
  const editable = bloqueB_puedeEditar(p);

  let acciones = "";
  if (editable) {
    acciones += `<button type="button" data-bloque-b-action="editar" data-bloque-b-id="${bloqueB_esc(p.id)}"
      class="flex-1 h-10 rounded-xl bg-surface-container text-primary text-xs font-bold">Editar</button>`;
    if (p.estado === "publicada") {
      acciones += `<button type="button" data-bloque-b-action="pausar" data-bloque-b-id="${bloqueB_esc(p.id)}"
        class="flex-1 h-10 rounded-xl bg-surface-container text-on-surface text-xs font-bold">Pausar</button>`;
    }
    if (p.estado === "pausada") {
      acciones += `<button type="button" data-bloque-b-action="reanudar" data-bloque-b-id="${bloqueB_esc(p.id)}"
        class="flex-1 h-10 rounded-xl bg-primary text-on-primary text-xs font-bold">Reanudar</button>`;
    }
  } else {
    acciones += `<p class="flex-1 text-[11px] text-on-surface-variant">No se puede editar ni pausar porque ya tiene una oferta aceptada.</p>`;
  }
  acciones += `<button type="button" data-bloque-b-action="repetir" data-bloque-b-id="${bloqueB_esc(p.id)}"
    class="h-10 px-3 rounded-xl bg-surface-container text-on-surface text-xs font-bold">Repetir</button>`;

  return `
  <article class="bloqueB_tarjeta rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-3 flex flex-col gap-2" data-bloque-b-pub="${bloqueB_esc(p.id)}">
    <div class="flex items-start justify-between gap-2">
      <span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${estado.clase}">${estado.texto}</span>
      <span class="text-[11px] font-bold text-on-surface-variant">${p.tipo === "solicitado" ? "Necesito" : "Ofrezco"}</span>
    </div>
    <h3 class="text-sm font-bold leading-snug">${bloqueB_esc(p.titulo)}</h3>
    <p class="text-xs text-on-surface-variant">${bloqueB_esc(p.categoria)} · ${p.modalidad === "remota" ? "Remoto" : "Presencial"} · ${bloqueB_esc(p.ubicacion || "")}</p>
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      <span class="font-bold text-primary">${bloqueB_money(p.precio)}</span>
      <span class="text-on-surface-variant">${p.duracionHoras || 1} h estimadas</span>
      ${p.adultos ? `<span class="bg-secondary-fixed text-on-secondary-fixed text-[10px] font-bold px-1.5 py-0.5 rounded">Adultos (+18)</span>` : ""}
    </div>
    <p class="text-xs text-on-surface-variant">Ofertas pendientes: <strong>${pendientes}</strong>${aceptada ? " · 1 aceptada" : ""}</p>
    <div class="flex gap-2 items-center">${acciones}</div>
  </article>`;
}

function bloqueB_misHTML() {
  if (bloqueB_esAdmin()) {
    return `<div class="rounded-xl bg-surface-container p-4 text-xs">El administrador revisa publicaciones desde el panel Admin. Cambiá a Solicitante u Oferente para ver tus publicaciones.</div>`;
  }
  const u = bloqueB_usuario();
  const mias = (DEUNA_STATE.publicaciones || []).filter((p) => u && p.autorId === u.id);
  if (!mias.length) {
    return `<div id="bloqueB_vacio" class="rounded-xl bg-surface-container p-4 text-xs text-center">
      Todavía no tenés publicaciones.
      <button type="button" data-bloque-b-action="tab" data-bloque-b-tab="nueva" class="block mx-auto mt-2 h-9 px-4 rounded-xl bg-primary text-on-primary font-bold">Crear la primera</button>
    </div>`;
  }
  return `<div class="rounded-xl bg-amber-100 text-amber-900 p-3 text-xs">
      <strong>Ojo:</strong> si editás o pausás una publicación, se cancelan sus ofertas pendientes. Editar la manda de nuevo a revisión.
    </div>` + mias.map(bloqueB_tarjetaHTML).join("");
}

/* ---------- eventos ---------- */

function bloqueB_onClick(ev) {
  const boton = ev.target.closest("[data-bloque-b-action]");
  const root = document.getElementById("bloqueB_publicaciones-root");
  if (!boton || !root || !root.contains(boton)) return;
  const accion = boton.dataset.bloqueBAction;
  const id = boton.dataset.bloqueBId;

  if (accion === "tab") {
    bloqueB_ui.tab = boton.dataset.bloqueBTab || "nueva";
    bloqueB_render();
  } else if (accion === "tipo") {
    bloqueB_ui.draft.tipo = boton.dataset.bloqueBValor;
    bloqueB_render();
  } else if (accion === "modalidad") {
    bloqueB_ui.draft.modalidad = boton.dataset.bloqueBValor;
    bloqueB_render();
  } else if (accion === "guardar") {
    bloqueB_guardar();
  } else if (accion === "cancelar-edicion") {
    bloqueB_ui.draft = bloqueB_borradorVacio();
    bloqueB_ui.editId = null;
    bloqueB_ui.errores = [];
    bloqueB_ui.tab = "mias";
    bloqueB_render();
  } else if (accion === "editar") {
    bloqueB_editar(id);
  } else if (accion === "pausar") {
    bloqueB_pausar(id);
  } else if (accion === "reanudar") {
    bloqueB_reanudar(id);
  } else if (accion === "repetir") {
    bloqueB_repetir(id);
  }
}

/* Guarda lo que se escribe en el borrador sin redibujar (así no se pierde el foco). */
function bloqueB_onInput(ev) {
  const campo = ev.target && ev.target.dataset ? ev.target.dataset.bloqueBField : null;
  if (!campo) return;
  bloqueB_ui.draft[campo] = ev.target.value;
  if (campo === "precio") {
    const el = document.getElementById("bloqueB_desglose");
    if (el) el.innerHTML = bloqueB_desgloseHTML(ev.target.value, bloqueB_ui.draft.tipo);
  }
  if (campo === "categoria") bloqueB_render();
}

/* ---------- render principal ---------- */

function bloqueB_render() {
  const root = document.getElementById("bloqueB_publicaciones-root");
  if (!root) return;

  if (!root.dataset.bloqueBBound) {
    root.addEventListener("click", bloqueB_onClick);
    root.addEventListener("input", bloqueB_onInput);
    root.addEventListener("change", bloqueB_onInput);
    root.dataset.bloqueBBound = "1";
  }

  const plantilla = document.getElementById("bloqueB_template");
  root.innerHTML = plantilla ? plantilla.innerHTML : bloqueB_TEMPLATE_HTML;

  const tab = bloqueB_ui.tab;
  root.querySelectorAll("[data-bloque-b-action='tab']").forEach((boton) => {
    if (!boton.id) return;
    const activo = boton.dataset.bloqueBTab === tab;
    boton.classList.toggle("bg-primary", activo);
    boton.classList.toggle("text-on-primary", activo);
    boton.classList.toggle("text-on-surface-variant", !activo);
  });

  const panel = document.getElementById("bloqueB_panel");
  if (!panel) return;
  panel.innerHTML = tab === "mias" ? bloqueB_misHTML() : bloqueB_formHTML();
}
