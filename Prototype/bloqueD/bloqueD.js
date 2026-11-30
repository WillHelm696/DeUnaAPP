/*
 * Bloque D · Mateo · Contratación
 *
 * Contrato de integración con DEUNA_STATE (Bloque C / William):
 * contrataciones[i] = {
 *   id, ofertaId, publicacionId, titulo, solicitanteId, oferenteId, monto,
 *   comision, montoOferente, estadoPago, estadoServicio,
 *   confirmaciones: { solicitante, oferente },
 *   cancelaciones: { solicitante, oferente },
 *   fechaTentativa, duracionHoras, ubicacion, chat: [],
 *   ubicacionCompartida, conReclamo, reclamoId, comprobante: { numero, fecha }, liquidado
 * }
 * Bloque C solo necesita crear: ofertaId, publicacionId, solicitanteId,
 * oferenteId, monto, fechaTentativa y estadoPago: "pendiente". El resto se
 * normaliza acá.Este renderer también adopta una oferta "aceptada" huérfana
 * para que el recorrido se pueda probar antes del ensamblado final.
 *
 * Prefijo obligatorio: bloqueD_. Estado compartido único: DEUNA_STATE.
 * Después de cada cambio: saveState(); renderAllBlocks();
 */

const bloqueD_TEMPLATE_HTML = `
<section class="bloqueD_root flex flex-col gap-3" aria-label="Contratación DeUnaAPP">
  <div class="flex items-start justify-between gap-2">
    <div>
      <p class="text-xs font-bold uppercase tracking-wider text-secondary">Bloque D · Mateo</p>
      <h2 class="text-lg font-bold mt-1">Contratación</h2>
    </div>
    <button type="button" data-bloque-d-action="volver"
      class="h-8 px-3 rounded-full bg-surface-container text-on-surface text-xs font-semibold flex items-center gap-1 active:scale-95 transition-transform">
      <span class="material-symbols-outlined text-[15px]">arrow_back</span>
      <span>Ofertas</span>
    </button>
  </div>
  <div class="flex gap-1 rounded-xl bg-surface-container p-1" role="tablist" aria-label="Pasos de la contratación">
    <button type="button" id="bloqueD_tabPago" data-bloque-d-action="tab" data-bloque-d-tab="pago" class="flex-1 h-8 rounded-lg text-xs font-bold">Pago</button>
    <button type="button" id="bloqueD_tabComprobante" data-bloque-d-action="tab" data-bloque-d-tab="comprobante" class="flex-1 h-8 rounded-lg text-xs font-bold">Comprobante</button>
    <button type="button" id="bloqueD_tabChat" data-bloque-d-action="tab" data-bloque-d-tab="chat" class="flex-1 h-8 rounded-lg text-xs font-bold">Chat</button>
    <button type="button" id="bloqueD_tabCierre" data-bloque-d-action="tab" data-bloque-d-tab="cierre" class="flex-1 h-8 rounded-lg text-xs font-bold">Cierre</button>
  </div>
  <div id="bloqueD_selector" class="hidden"></div>
  <div id="bloqueD_panel" class="flex flex-col gap-3"></div>
</section>`;

let bloqueD_ui = {
  tab: null,
  contratacionId: null,
  vistos: [],
  metodo: "visa",
  chatDraft: "",
  disputeMotivo: "La otra parte no asistió / No-show",
  disputeDetalle: "",
  disputeArchivo: "",
  disputeAbierto: false,
  esperando: false
};

function bloqueD_money(valor) {
  const n = Number(valor) || 0;
  return new Intl.NumberFormat("es-AR", {
    style: "currency", currency: "ARS", maximumFractionDigits: 0
  }).format(n);
}

function bloqueD_hora() {
  return new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }) + " hs";
}

function bloqueD_fecha() {
  return new Date().toLocaleString("es-AR", { dateStyle: "long", timeStyle: "short" });
}

function bloqueD_esc(texto) {
  return String(texto == null ? "" : texto).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

/* La parte se resuelve por id de usuario, no por el nombre del rol: una cuenta
 * nueva verificada puede ser solicitante u oferente según la publicación. */
function bloqueD_currentParty(contratacion) {
  const usuario = (DEUNA_STATE.usuarios || {})[DEUNA_STATE.currentRole];
  if (!usuario || DEUNA_STATE.currentRole === "administrador") return null;
  if (contratacion) {
    if (usuario.id === contratacion.solicitanteId) return "solicitante";
    if (usuario.id === contratacion.oferenteId) return "oferente";
    return null;
  }
  if (DEUNA_STATE.currentRole === "oferente") return "oferente";
  if (DEUNA_STATE.currentRole === "solicitante" || DEUNA_STATE.currentRole === "cuenta_nueva") return "solicitante";
  return null;
}

function bloqueD_userForParty(contratacion, party) {
  const id = party === "oferente" ? contratacion.oferenteId : contratacion.solicitanteId;
  const usuarios = Object.values(DEUNA_STATE.usuarios || {});
  return usuarios.find((u) => u.id === id) || null;
}

function bloqueD_nombre(contratacion, party, shortName) {
  const user = bloqueD_userForParty(contratacion, party);
  const nombre = user ? user.nombre : (party === "oferente" ? "Tomás Vega" : "Lucía Morales");
  return shortName ? nombre.split(" ")[0] : nombre;
}

function bloqueD_generarNumero(contratacion) {
  const digits = String(contratacion.id || "").replace(/\D/g, "");
  const base = digits ? digits.slice(-5) : String(Date.now()).slice(-5);
  return "#DU-" + base.padStart(5, "0") + "-MZA";
}

function bloqueD_notify(titulo, detalle, tipo, destinos) {
  if (!Array.isArray(DEUNA_STATE.notificaciones)) DEUNA_STATE.notificaciones = [];
  const ids = Array.isArray(destinos) ? destinos : [destinos];
  ids.forEach((usuarioId, indice) => {
    const destino = typeof deunaRolDeUsuarioId === "function" ? deunaRolDeUsuarioId(usuarioId) : "";
    if (!destino) return;
    DEUNA_STATE.notificaciones.unshift({
      id: "nD" + Date.now() + indice,
      tipo: tipo || "servicio",
      titulo: titulo,
      detalle: detalle,
      leida: false,
      hora: "Ahora",
      destino: destino
    });
  });
}

function bloqueD_commit() {
  saveState();
  renderAllBlocks();
}

function bloqueD_normalize(c) {
  if (!c || typeof c !== "object") return null;

  const oferta = (DEUNA_STATE.ofertas || []).find((o) => o.id === (c.ofertaId || c.oferta_id));
  const publicacion = (DEUNA_STATE.publicaciones || []).find((p) => p.id === (c.publicacionId || c.pubId || (oferta && oferta.pubId)));
  const ofertaUserId = oferta ? (oferta.deUsuarioId || oferta.solicitanteId) : "";
  const autorId = publicacion ? publicacion.autorId : "";
  const autorOfrece = !!(publicacion && publicacion.tipo === "ofrecido");

  c.id = c.id || "cont_" + (oferta ? oferta.id : Date.now());
  c.ofertaId = c.ofertaId || (oferta && oferta.id) || "";
  c.publicacionId = c.publicacionId || (publicacion && publicacion.id) || (oferta && oferta.pubId) || "";
  c.titulo = c.titulo || (publicacion && publicacion.titulo) || "Servicio acordado";
  const solicitanteOrigen = publicacion ? (autorOfrece ? ofertaUserId : autorId) : ofertaUserId;
  const oferenteOrigen = publicacion ? (autorOfrece ? autorId : ofertaUserId) : null;
  c.solicitanteId = c.solicitanteId || solicitanteOrigen || (DEUNA_STATE.usuarios.solicitante && DEUNA_STATE.usuarios.solicitante.id) || "";
  c.oferenteId = c.oferenteId || oferenteOrigen || (DEUNA_STATE.usuarios.oferente && DEUNA_STATE.usuarios.oferente.id) || "";

  const monto = Number(c.monto != null ? c.monto : (c.montoAcordado != null ? c.montoAcordado : c.total));
  c.monto = Number.isFinite(monto) && monto > 0 ? monto : (publicacion ? Number(publicacion.precio) || 0 : 0);
  c.comision = Math.round(c.monto * 0.2);
  c.montoOferente = c.monto - c.comision;

  c.estadoPago = ["pendiente", "retenido", "liberado", "reembolsado"].indexOf(c.estadoPago) !== -1
    ? c.estadoPago
    : (c.estadoPago === "pagado" ? "retenido" : "pendiente");
  c.estadoServicio = c.estadoServicio || (c.estadoPago === "liberado" ? "completado" : "pendiente");
  c.fechaTentativa = c.fechaTentativa || (oferta && oferta.fechaTentativa) || "";
  c.duracionHoras = Number(c.duracionHoras || (publicacion && publicacion.duracionHoras) || 2);
  c.ubicacion = c.ubicacion || (publicacion && publicacion.ubicacion) || "Mendoza, Argentina";

  c.confirmaciones = c.confirmaciones || {};
  c.confirmaciones.solicitante = !!c.confirmaciones.solicitante;
  c.confirmaciones.oferente = !!c.confirmaciones.oferente;
  c.cancelaciones = c.cancelaciones || {};
  c.cancelaciones.solicitante = !!c.cancelaciones.solicitante;
  c.cancelaciones.oferente = !!c.cancelaciones.oferente;

  if (!Array.isArray(c.chat)) c.chat = [];
  c.ubicacionCompartida = !!c.ubicacionCompartida;
  c.conReclamo = !!c.conReclamo;
  c.liquidado = !!c.liquidado;
  c.montoReembolsado = Number(c.montoReembolsado) || 0;
  return c;
}

function bloqueD_ensure() {
  let cambio = false;
  if (!Array.isArray(DEUNA_STATE.contrataciones)) {
    DEUNA_STATE.contrataciones = [];
    cambio = true;
  }

  DEUNA_STATE.contrataciones.forEach((c) => {
    const antes = JSON.stringify(c);
    bloqueD_normalize(c);
    bloqueD_syncReclamo(c);
    if (JSON.stringify(c) !== antes) cambio = true;
  });

  (DEUNA_STATE.ofertas || []).forEach((oferta) => {
    if (oferta.estado !== "aceptada") return;
    if (DEUNA_STATE.contrataciones.some((c) => c.ofertaId === oferta.id)) return;

    const publicacion = (DEUNA_STATE.publicaciones || []).find((p) => p.id === oferta.pubId);
    const monto = Number(oferta.monto || (publicacion && publicacion.precio) || 0);
    DEUNA_STATE.contrataciones.push(bloqueD_normalize({
      id: "cont_" + oferta.id,
      ofertaId: oferta.id,
      publicacionId: oferta.pubId || "",
      titulo: (publicacion && publicacion.titulo) || "Servicio acordado",
      solicitanteId: (publicacion && publicacion.tipo === "ofrecido") ? oferta.deUsuarioId : ((publicacion && publicacion.autorId) || oferta.deUsuarioId),
      oferenteId: (publicacion && publicacion.tipo === "ofrecido") ? ((publicacion && publicacion.autorId) || oferta.deUsuarioId) : oferta.deUsuarioId,
      monto: monto,
      fechaTentativa: oferta.fechaTentativa || "",
      duracionHoras: (publicacion && publicacion.duracionHoras) || 2,
      ubicacion: (publicacion && publicacion.ubicacion) || "Mendoza, Argentina",
      estadoPago: "pendiente",
      estadoServicio: "pendiente",
      chat: [{
        de: "sistema",
        texto: "Pago pendiente. Confirmá el pago simulado para habilitar el chat de coordinación.",
        hora: bloqueD_hora(),
        tipo: "sistema"
      }]
    }));
    cambio = true;
  });

  if (cambio) saveState();
}

function bloqueD_active() {
  const lista = DEUNA_STATE.contrataciones || [];
  if (!lista.length) return null;
  if (bloqueD_ui.contratacionId) {
    const elegida = lista.find((c) => c.id === bloqueD_ui.contratacionId);
    if (elegida) return elegida;
  }
  const pendiente = lista.find((c) => c.estadoPago === "pendiente");
  return pendiente || lista[lista.length - 1];
}

function bloqueD_sumarCompletados(c) {
  ["solicitante", "oferente"].forEach((party) => {
    const user = bloqueD_userForParty(c, party);
    if (user) user.completados = (Number(user.completados) || 0) + 1;
  });
}

function bloqueD_settleAutoRelease() {
  const lista = DEUNA_STATE.contrataciones || [];
  let liberados = false;
  lista.forEach((c) => {
    if (c.estadoPago !== "liberado" || c.liquidado || c.conReclamo) return;
    c.liquidado = true;
    bloqueD_sumarCompletados(c);
    liberados = true;
  });
  if (!liberados) return false;
  bloqueD_notify("Pago liberado automáticamente", "Pasaron 48 h sin reclamo: se acreditó el 80% al oferente.", "servicio", lista.filter((c) => c.liquidado).map((c) => c.oferenteId));
  saveState();
  return true;
}

function bloqueD_defaultTab(c) {
  if (!c) return "pago";
  if (c.estadoPago === "pendiente") return "pago";
  return "comprobante";
}

function bloqueD_estadoLabel(estado) {
  return {
    pendiente: "Pendiente",
    retenido: "Retenido",
    liberado: "Liberado",
    reembolsado: "Reembolsado"
  }[estado] || estado;
}

function bloqueD_deadlineReclamo(c) {
  const fecha = new Date(String(c.fechaTentativa || "").replace(" ", "T"));
  if (isNaN(fecha.getTime())) return null;
  return new Date(fecha.getTime() + ((Number(c.duracionHoras) || 2) + 48) * 3600000);
}

// RF-31: el servicio "empieza" a la fecha/hora tentativa acordada.
function bloqueD_servicioIniciado(c) {
  const fecha = new Date(String(c.fechaTentativa || "").replace(" ", "T"));
  return !isNaN(fecha.getTime()) && Date.now() >= fecha.getTime();
}

// RF-23 / RN-24: el chat se habilita recién después del cobro.
function bloqueD_chatHabilitado(c) {
  return !!c && c.estadoPago !== "pendiente";
}

// RF-31: solo se cancela con el pago retenido y antes de que se libere / empiece el servicio.
// Devuelve el motivo por el que NO se puede cancelar, o "" si se puede.
function bloqueD_motivoNoCancelar(c) {
  if (c.estadoPago === "pendiente") return "Todavía no hay pago retenido: no hay nada para reembolsar.";
  if (c.estadoPago === "liberado" || c.estadoPago === "reembolsado" || c.liquidado) return "La contratación ya está cerrada.";
  if (c.conReclamo) return "Hay un reclamo abierto: lo resuelve el administrador.";
  if (bloqueD_servicioIniciado(c)) return "El servicio ya comenzó: solo podés pedir reembolso por reclamo.";
  return "";
}

function bloqueD_reclamoDe(c) {
  if (!c.reclamoId) return null;
  return (DEUNA_STATE.reclamos || []).find((r) => r.id === c.reclamoId) || null;
}

// RF-32 / RF-41: cuando el administrador resuelve el reclamo (total, parcial o rechazo),
// se refleja en la contratación. Contrato con el panel Admin (Bloque E):
// reclamo.estado = "resuelto" | "rechazado"
// reclamo.resolucion = "total" | "parcial" | "rechazo"
// reclamo.montoReembolsado (solo parcial) y reclamo.motivoAdmin
//
// NOTA: bloqueE_resolverReclamo pone conReclamo = false ANTES de que este sync corra,
// por eso la condición también activa si ya hay reclamoId y el reclamo fue resuelto
// pero aún no procesamos la resolución en esta contratación (sin resolucionReclamo).
function bloqueD_syncReclamo(c) {
  // Activar si hay reclamo abierto (conReclamo=true) O si hay reclamoId con resolución
  // pendiente de aplicar en esta contratación (conReclamo ya apagado por bloqueE).
  const r = bloqueD_reclamoDe(c);
  if (!r) return false;
  if (r.estado === "abierto") return false;
  // Si ya lo procesamos antes, no volver a hacerlo
  if (c.resolucionReclamo) return false;
  const res = r.resolucion || (r.estado === "rechazado" ? "rechazo" : (r.estado === "resuelto" ? "total" : ""));
  if (!res) return false;

  c.conReclamo = false;
  c.resolucionReclamo = res;
  c.motivoResolucion = r.motivoAdmin || "";

  if (res === "total") {
    c.montoReembolsado = c.monto;
    c.estadoPago = "reembolsado";
    c.estadoServicio = "cancelado";
    c.liquidado = true;
    // bloqueE ya notifica al reclamante con destino; no duplicar aquí.
  } else if (res === "parcial") {
    const m = Math.min(Math.max(Number(r.montoReembolsado) || 0, 0), c.monto);
    c.montoReembolsado = m;
    c.estadoPago = "reembolsado";
    c.estadoServicio = "completado";
    c.liquidado = true;
    // bloqueE ya notifica al reclamante con destino; no duplicar aquí.
  } else {
    c.montoReembolsado = 0;
    c.estadoPago = "liberado";
    c.estadoServicio = "completado";
    if (!c.liquidado) bloqueD_sumarCompletados(c);
    c.liquidado = true;
    // bloqueE ya notifica al reclamante con destino; no duplicar aquí.
  }
  return true;
}

function bloqueD_resolucionHTML(c) {
  const r = bloqueD_reclamoDe(c);
  const res = c.resolucionReclamo || (r && r.resolucion) || "";
  if (!res) return "";
  const motivo = c.motivoResolucion || (r && r.motivoAdmin) || "";
  const motivoHTML = motivo ? '<span class="block font-normal mt-1">Motivo del administrador: ' + bloqueD_esc(motivo) + "</span>" : "";
  const monto = c.montoReembolsado || (r && Number(r.montoReembolsado)) || 0;
  const texto = res === "parcial"
    ? "Reembolso parcial: se devolvieron " + bloqueD_money(monto) + " de " + bloqueD_money(c.monto) + " al solicitante."
    : res === "total"
      ? "Reclamo resuelto a favor del solicitante: reembolso total de " + bloqueD_money(c.monto) + "."
      : "Reclamo rechazado por el administrador: el pago se liberó al oferente.";
  const clase = res === "rechazo" ? "bg-surface-container-high text-on-surface" : "bg-error-container text-on-error-container";
  return `<div class="rounded-xl ${clase} p-3 text-xs font-bold">${bloqueD_esc(texto)}${motivoHTML}</div>`;
}

function bloqueD_ensureTemplate() {
  const previo = document.getElementById("bloqueD_template");
  if (previo) {
    if (previo.parentNode !== document.body) document.body.appendChild(previo);
    return;
  }
  const plantilla = document.createElement("template");
  plantilla.id = "bloqueD_template";
  plantilla.innerHTML = bloqueD_TEMPLATE_HTML;
  document.body.appendChild(plantilla);
}

function bloqueD_emptyHTML() {
  return `
  <div class="rounded-xl border border-dashed border-outline-variant p-5 text-center flex flex-col items-center gap-2">
    <span class="material-symbols-outlined text-3xl text-primary">handshake</span>
    <h3 class="text-base font-bold">Todavía no hay una contratación</h3>
    <p class="text-xs text-on-surface-variant leading-relaxed">
      Cuando se acepte una oferta, acá vas a ver la pasarela simulada 80/20, el comprobante,
      el chat de coordinación y la gestión de cierre y reembolso.
    </p>
    <button type="button" data-bloque-d-action="volver"
      class="mt-1 h-9 px-4 rounded-full bg-primary text-on-primary text-xs font-bold active:scale-95 transition-transform">
      Ir a Ofertas
    </button>
  </div>`;
}

function bloqueD_fila(label, valor, detalle) {
  return `
  <div class="flex items-start justify-between gap-3 py-2 border-b border-outline-variant/40 last:border-0">
    <div>
      <p class="text-xs font-semibold">${bloqueD_esc(label)}</p>
      ${detalle ? '<p class="text-[11px] text-on-surface-variant">' + bloqueD_esc(detalle) + "</p>" : ""}
    </div>
    <span class="text-sm font-bold whitespace-nowrap">${bloqueD_esc(valor)}</span>
  </div>`;
}

function bloqueD_pagoHTML(c) {
  const party = bloqueD_currentParty(c);
  const otro = bloqueD_nombre(c, party === "oferente" ? "solicitante" : "oferente", true);
  const puedePagar = party === "solicitante";
  const pagado = c.estadoPago !== "pendiente";
  const metodoCard = (id, marca, detalle, saldo, vence, seleccionado) => `
    <button type="button" data-bloque-d-action="metodo" data-bloque-d-metodo="${id}"
      class="w-full text-left rounded-xl border p-3 flex items-center gap-3 ${seleccionado ? "border-primary bg-primary-fixed/40" : "border-outline-variant"}">
      <span class="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center shrink-0">
        <span class="material-symbols-outlined text-[18px] text-primary">credit_card</span>
      </span>
      <span class="flex-1 min-w-0">
        <span class="block text-xs font-bold">${bloqueD_esc(marca)}</span>
        <span class="block text-[11px] text-on-surface-variant">${bloqueD_esc(detalle)} · ${bloqueD_esc(saldo)}</span>
      </span>
      <span class="text-[11px] text-on-surface-variant">${bloqueD_esc(vence)}</span>
      <span class="material-symbols-outlined text-[18px] ${seleccionado ? "text-primary" : "text-outline"}">${seleccionado ? "check_circle" : "radio_button_unchecked"}</span>
    </button>`;

  return `
  <div class="flex flex-col gap-3">
    <div>
      <p class="text-[11px] font-semibold text-primary flex items-center gap-1">
        <span class="material-symbols-outlined text-[14px]">lock</span>
        Paso final para abrir chat · Trato Seguro
      </p>
      <h3 class="text-base font-extrabold mt-1">Abonar en Custodia Segura</h3>
      <p class="text-xs text-on-surface-variant mt-1">
        Activá el compromiso y chateá al instante sin riesgos. La plata queda retenida hasta que ambas partes confirmen el servicio.
      </p>
    </div>

    <div class="rounded-xl bg-surface-container-low p-3 flex flex-col gap-1.5">
      <p class="text-[11px] uppercase tracking-wider font-bold text-on-surface-variant">Trato acordado</p>
      <p class="text-sm font-bold">${bloqueD_esc(c.titulo)}</p>
      <p class="text-xs text-on-surface-variant">Con ${bloqueD_esc(otro)} · ${bloqueD_esc(c.fechaTentativa || "Fecha a coordinar")}</p>
      <p class="text-xs text-on-surface-variant flex items-center gap-1">
        <span class="material-symbols-outlined text-[14px]">location_on</span>${bloqueD_esc(c.ubicacion)}
      </p>
    </div>

    <div class="rounded-xl border border-outline-variant/60 p-3">
      <p class="text-[11px] uppercase tracking-wider font-bold text-on-surface-variant">Protección DeUna Custodia</p>
      <p class="text-xs leading-relaxed mt-1">
        El dinero se abona ahora para habilitar el chat. Los fondos quedan retenidos por DeUnaAPP y
        <strong>NO se liberan al oferente</strong> hasta que ambas partes confirmen el encuentro o servicio.
      </p>
    </div>

    <div>
      <p class="text-xs font-bold mb-1">Desglose transparente · Pesos Argentinos (ARS)</p>
      ${bloqueD_fila("Monto acordado del trato", bloqueD_money(c.monto), "Total acordado en la oferta")}
      ${bloqueD_fila("Acreditación oferente (80%)", bloqueD_money(c.montoOferente), "Se transfiere tras culminar el servicio")}
      ${bloqueD_fila("Comisión DeUna + seguro (20%)", bloqueD_money(c.comision), "Escrow, mediación local y soporte")}
      <div class="flex items-center justify-between pt-2">
        <span class="text-xs font-bold uppercase tracking-wider">Total a pagar hoy</span>
        <span class="text-lg font-extrabold">${bloqueD_money(c.monto)}</span>
      </div>
      <p class="text-[11px] text-on-surface-variant">Sin recargos ni costos ocultos.</p>
    </div>

    <div>
      <p class="text-xs font-bold mb-2">Método de pago · tarjeta simulada</p>
      <div class="flex flex-col gap-2">
        ${metodoCard("visa", "Visa Débito •••• 4242", "Modo Sandbox Activo", "Saldo: $ 50.000 ARS", "08/28", bloqueD_ui.metodo === "visa")}
        ${metodoCard("mastercard", "Mastercard Crédito •••• 8899", "Modo Sandbox Activo", "Saldo: $ 120.000 ARS", "11/27", bloqueD_ui.metodo === "mastercard")}
      </div>
      <p class="text-[11px] text-on-surface-variant mt-2 flex items-center gap-1">
        <span class="material-symbols-outlined text-[14px]">password</span>
        CVV simulado: <strong>123</strong> · auto-completado en Sandbox
      </p>
      ${puedePagar ? "" : `<p class="text-[11px] text-on-surface-variant mt-2">El método de pago lo confirma el solicitante desde su pasarela.</p>`}
    </div>

    ${pagado
      ? '<div class="rounded-xl bg-primary-fixed p-3 text-xs font-semibold text-on-primary-fixed flex items-center gap-2"><span class="material-symbols-outlined text-[18px]">check_circle</span>Pago ya confirmado. Revisá el comprobante.</div>'
      : puedePagar
        ? `<button type="button" data-bloque-d-action="pagar"
            class="w-full h-12 rounded-full bg-primary text-on-primary text-sm font-extrabold flex items-center justify-center gap-2 shadow-md active:scale-95 transition-transform">
            <span class="material-symbols-outlined text-[18px]">bolt</span>
            Confirmar pago simulado (${bloqueD_money(c.monto)})
          </button>`
        : `<div class="rounded-xl bg-surface-container p-3 text-xs font-semibold text-on-surface-variant flex items-center gap-2">
            <span class="material-symbols-outlined text-[18px]">lock</span>
            Esperando que el solicitante confirme el pago simulado para habilitar el chat.
          </div>`}
    <p class="text-[11px] text-on-surface-variant text-center">
      Operación de prueba: al confirmar se emite comprobante y se abre el chat privado.
    </p>
  </div>`;
}

function bloqueD_comprobanteHTML(c) {
  const numero = (c.comprobante && c.comprobante.numero) || bloqueD_generarNumero(c);
  const medio = (c.comprobante && c.comprobante.medio) || "Visa Débito (•••• 4242)";
  const party = bloqueD_currentParty(c);
  const estados = ["pendiente", "retenido", "liberado", "reembolsado"];
  const pasos = estados.map((e) => {
    const activo = e === c.estadoPago;
    return `<div class="flex-1 text-center">
      <div class="h-1.5 rounded-full ${activo ? "bg-primary" : "bg-surface-container-highest"}"></div>
      <p class="text-[10px] mt-1 ${activo ? "font-bold text-primary" : "text-on-surface-variant"}">${bloqueD_estadoLabel(e)}</p>
    </div>`;
  }).join("");
  const otro = bloqueD_nombre(c, party === "oferente" ? "solicitante" : "oferente", true);

  return `
  <div class="flex flex-col gap-3">
    <div class="rounded-xl bg-primary-fixed p-4 text-center">
      <span class="material-symbols-outlined text-3xl text-primary">verified</span>
      <h3 class="text-base font-extrabold mt-1">¡Pago en Custodia Confirmado!</h3>
      <p class="text-xs text-on-primary-fixed mt-1">
        Tu dinero está resguardado. Ya podés coordinar los detalles finales con ${bloqueD_esc(otro)}.
      </p>
      <p class="text-[11px] font-bold mt-2">Estado: ${bloqueD_estadoLabel(c.estadoPago)}</p>
    </div>

    <div>
      <p class="text-[11px] uppercase tracking-wider font-bold text-on-surface-variant">Estado de la garantía</p>
      <div class="flex gap-1 mt-1">${pasos}</div>
    </div>

    <div class="rounded-xl border border-outline-variant/60 p-3">
      <div class="flex items-center justify-between gap-2">
        <div>
          <p class="text-[11px] text-on-surface-variant">Comprobante DeUna SafeDeal™</p>
          <p class="text-base font-extrabold">${bloqueD_esc(numero)}</p>
          <p class="text-[11px] text-on-surface-variant">${bloqueD_esc((c.comprobante && c.comprobante.fecha) || "—")}</p>
        </div>
        <div class="flex gap-1">
          <button type="button" data-bloque-d-action="copiar" title="Copiar número de operación"
            class="w-8 h-8 rounded-full bg-surface-container text-primary flex items-center justify-center active:scale-90">
            <span class="material-symbols-outlined text-[16px]">content_copy</span>
          </button>
          <button type="button" data-bloque-d-action="descargar" title="Descargar comprobante"
            class="w-8 h-8 rounded-full bg-surface-container text-primary flex items-center justify-center active:scale-90">
            <span class="material-symbols-outlined text-[16px]">download</span>
          </button>
        </div>
      </div>
      <div class="mt-2">
        ${bloqueD_fila("Servicio", c.titulo, "Servicio solicitado")}
        ${bloqueD_fila("Contraparte", bloqueD_nombre(c, bloqueD_currentParty() === "oferente" ? "solicitante" : "oferente"), "DNI verificado")}
        ${bloqueD_fila("Fecha tentativa", c.fechaTentativa || "A coordinar", "Horario previsto")}
        ${bloqueD_fila("Punto de encuentro", c.ubicacion, "Ubicación aproximada")}
        ${bloqueD_fila("Custodia oferente (80%)", bloqueD_money(c.montoOferente), "Acreditación tras el servicio")}
        ${bloqueD_fila("Comisión DeUna (20%)", bloqueD_money(c.comision), "Protección y mediación")}
        ${bloqueD_fila("Medio de abono", medio, "Tarjeta de prueba")}
        ${bloqueD_fila("Total abonado", bloqueD_money(c.monto), "Sin recargos")}
        ${c.montoReembolsado > 0 ? bloqueD_fila("Reembolsado", bloqueD_money(c.montoReembolsado), c.montoReembolsado >= c.monto ? "Reembolso total" : "Reembolso parcial") : ""}
      </div>
    </div>

    <div>
      <p class="text-xs font-bold mb-1">¿Cómo sigue la operación?</p>
      <ol class="text-xs text-on-surface-variant leading-relaxed list-decimal pl-5 space-y-1">
        <li>Coordiná horario y punto exacto por el chat.</li>
        <li>Encontrate y completá el servicio en un lugar público.</li>
        <li>Confirmá la conformidad: se libera el 80% al oferente.</li>
      </ol>
    </div>

    <button type="button" data-bloque-d-action="tab" data-bloque-d-tab="chat"
      class="w-full h-11 rounded-xl bg-primary text-on-primary text-sm font-bold flex items-center justify-center gap-2 active:scale-95">
      <span class="material-symbols-outlined text-[18px]">chat</span>
      Ir al chat de coordinación
    </button>
    <p class="text-[11px] text-on-surface-variant text-center">
      Si hay un problema, podés solicitar reembolso desde la pestaña Cierre.
    </p>
  </div>`;
}

function bloqueD_mensajeHTML(m, yo, c) {
  const propio = m.de === yo;
  const sistema = m.de === "sistema";
  if (sistema) {
    return `<div class="self-center max-w-[92%] rounded-xl bg-surface-container px-3 py-2 text-center">
      <p class="text-[11px] text-on-surface-variant leading-relaxed">${bloqueD_esc(m.texto)}</p>
      <p class="text-[10px] text-outline mt-0.5">${bloqueD_esc(m.hora || "")}</p>
    </div>`;
  }
  const contenido = m.tipo === "imagen"
    ? `<div class="rounded-lg bg-gradient-to-br from-primary-container to-secondary-container text-on-primary h-24 w-40 flex flex-col items-center justify-center gap-1">
         <span class="material-symbols-outlined text-2xl">image</span>
         <span class="text-[10px] font-semibold">${bloqueD_esc(m.texto)}</span>
       </div>`
    : `<p class="text-xs leading-relaxed">${bloqueD_esc(m.texto)}</p>`;
  const party = (m.de === "oferente" ? "oferente" : "solicitante");
  const nombreRemitente = bloqueD_nombre(c, party, true);
  return `<div class="flex flex-col ${propio ? "self-end items-end" : "self-start items-start"} max-w-[82%]">
    <div class="rounded-2xl px-3 py-2 ${propio ? "bg-primary-fixed text-on-primary-fixed" : "bg-surface-container"}">
      ${contenido}
    </div>
    <p class="text-[10px] text-outline mt-0.5">
      ${propio ? "Vos" : bloqueD_esc(nombreRemitente)}
      · ${bloqueD_esc(m.hora || "")}
    </p>
  </div>`;
}

function bloqueD_chatHTML(c) {
  const party = bloqueD_currentParty(c) || "solicitante";
  const otro = party === "oferente" ? "solicitante" : "oferente";
  const nombreOtro = bloqueD_nombre(c, otro, true);
  const mensajes = c.chat.map((m) => bloqueD_mensajeHTML(m, party, c)).join("");

  return `
  <div class="flex flex-col gap-3">
    <div class="rounded-xl bg-surface-container-low p-3 flex items-start gap-2">
      <span class="material-symbols-outlined text-[18px] text-primary">shield_with_heart</span>
      <div>
        <p class="text-xs font-bold">Seguridad DeUna · Mendoza</p>
        <p class="text-[11px] text-on-surface-variant leading-relaxed">
          Protocolo activo: encontrense en lugares públicos concurridos. Nunca compartas claves bancarias ni adelantes efectivo fuera de la app.
        </p>
      </div>
    </div>

    <div class="rounded-xl border border-outline-variant/60 p-3 flex flex-col gap-2">
      <div class="flex items-center justify-between gap-2">
        <p class="text-xs font-bold flex items-center gap-1">
          <span class="material-symbols-outlined text-[16px] text-primary">lock</span>
          Fondos en custodia: ${bloqueD_money(c.monto)}
        </p>
        <button type="button" data-bloque-d-action="ubicacion"
          class="h-8 px-2.5 rounded-full ${c.ubicacionCompartida ? "bg-tertiary-container text-on-tertiary-container" : "bg-secondary-container text-on-secondary-container"} text-[11px] font-bold flex items-center gap-1 active:scale-95">
          <span class="material-symbols-outlined text-[14px]">near_me</span>
          ${c.ubicacionCompartida ? "Ubicación activa" : "Compartir ubicación"}
        </button>
      </div>
      <p class="text-[11px] text-on-surface-variant">
        ${c.ubicacionCompartida
          ? "Recorrido simulado activo: Palmares Open Mall · Godoy Cruz. Solo visible para " + bloqueD_esc(nombreOtro) + " durante el encuentro."
          : "Compartir ubicación en tiempo real es opcional y solo se activa si lo autorizás durante el encuentro."}
      </p>
    </div>

    <div class="rounded-xl border border-outline-variant/40 p-3 flex flex-col gap-2 min-h-[260px]">
      <div class="flex items-center justify-between border-b border-outline-variant/40 pb-2">
        <div>
          <p class="text-sm font-bold">${bloqueD_esc(c.titulo)}</p>
          <p class="text-[11px] text-on-surface-variant">${bloqueD_esc(nombreOtro)} · ${bloqueD_esc(c.fechaTentativa || "A coordinar")}</p>
        </div>
        <button type="button" data-bloque-d-action="comprobante"
          class="w-8 h-8 rounded-full bg-surface-container text-primary flex items-center justify-center" title="Ver comprobante">
          <span class="material-symbols-outlined text-[16px]">receipt_long</span>
        </button>
      </div>
      <div class="flex flex-col gap-2 flex-1 py-2">
        ${mensajes}
        ${bloqueD_ui.esperando ? `<div class="self-start text-[11px] text-on-surface-variant">${bloqueD_esc(nombreOtro)} está escribiendo…</div>` : ""}
      </div>
      <div class="flex items-center gap-2 pt-2 border-t border-outline-variant/40">
        <button type="button" data-bloque-d-action="imagen" title="Enviar foto de ejemplo"
          class="w-9 h-9 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center shrink-0 active:scale-90">
          <span class="material-symbols-outlined text-[18px]">photo_camera</span>
        </button>
        <input id="bloqueD_chatInput" type="text" value="${bloqueD_esc(bloqueD_ui.chatDraft)}"
          placeholder="Escribir mensaje para ${bloqueD_esc(nombreOtro)}…"
          class="flex-1 h-9 px-3 rounded-full bg-surface-container-lowest text-xs focus:outline-none focus:ring-1 focus:ring-primary shadow-sm" />
        <button type="button" data-bloque-d-action="mensaje" title="Enviar mensaje"
          class="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 active:scale-90">
          <span class="material-symbols-outlined text-[18px]">send</span>
        </button>
      </div>
    </div>

    <button type="button" data-bloque-d-action="tab" data-bloque-d-tab="cierre"
      class="w-full h-11 rounded-xl bg-primary text-on-primary text-sm font-bold flex items-center justify-center gap-2 active:scale-95">
      <span class="material-symbols-outlined text-[18px]">task_alt</span>
      Confirmar servicio completado
    </button>
    <p class="text-[11px] text-on-surface-variant text-center">
      Chat simulado con respuestas automáticas · Soporte DeUnaAPP Mendoza
    </p>
  </div>`;
}

function bloqueD_cierreHTML(c) {
  const party = bloqueD_currentParty(c);
  const otro = party === "oferente" ? "solicitante" : "oferente";
  const nombreOtro = bloqueD_nombre(c, otro, true);
  const liquidado = c.estadoPago === "liberado" || c.estadoPago === "reembolsado";
  const deadline = bloqueD_deadlineReclamo(c);
  const vencido = deadline && Date.now() > deadline.getTime();
  const puedeReclamar = c.estadoPago === "retenido" && !c.conReclamo && !vencido;
  const motivoNoCancelar = bloqueD_motivoNoCancelar(c);
  const puedeCancelar = !motivoNoCancelar;

  const paso = (target, etiqueta) => {
    const estado = c.confirmaciones[target];
    const esVos = party === target;
    return `<div class="rounded-xl p-3 flex items-center justify-between gap-2 ${estado ? "bg-primary-fixed" : "bg-surface-container-low"}">
      <div class="flex items-center gap-2">
        <span class="material-symbols-outlined text-[20px] ${estado ? "text-primary" : "text-outline"}">${estado ? "check_circle" : "hourglass_top"}</span>
        <div>
          <p class="text-xs font-bold">${bloqueD_esc(etiqueta)}</p>
          <p class="text-[11px] text-on-surface-variant">${estado ? "Confirmado" : "Pendiente de confirmación"}</p>
        </div>
      </div>
      ${esVos && !liquidado && !c.conReclamo
        ? `<button type="button" data-bloque-d-action="confirmar"
            class="px-3 py-1.5 rounded-full ${estado ? "bg-surface-container text-on-surface" : "bg-primary text-on-primary"} text-[11px] font-bold active:scale-95">
            ${estado ? "Revertir" : "Confirmar"}
          </button>`
        : ""}
    </div>`;
  };

  const disputa = bloqueD_ui.disputeAbierto ? `
    <div class="rounded-xl border border-outline-variant/60 p-3 flex flex-col gap-2">
      <p class="text-[11px] text-on-surface-variant leading-relaxed">
        Al abrir el reclamo, los fondos quedan congelados y el administrador único interviene para resolver.
      </p>
      <label class="text-[11px] font-bold" for="bloqueD_disputeMotivo">Motivo del reclamo</label>
      <select id="bloqueD_disputeMotivo"
        class="w-full h-9 px-2 rounded-lg bg-surface-container text-xs focus:outline-none focus:ring-1 focus:ring-primary">
        <option ${bloqueD_ui.disputeMotivo === "La otra parte no asistió / No-show" ? "selected" : ""}>La otra parte no asistió / No-show</option>
        <option ${bloqueD_ui.disputeMotivo === "Servicio no cumplido según lo pactado" ? "selected" : ""}>Servicio no cumplido según lo pactado</option>
        <option ${bloqueD_ui.disputeMotivo === "Problema de conducta o seguridad" ? "selected" : ""}>Problema de conducta o seguridad</option>
        <option ${bloqueD_ui.disputeMotivo === "Otro motivo" ? "selected" : ""}>Otro motivo</option>
      </select>
      <label class="text-[11px] font-bold" for="bloqueD_disputeArchivo">Pruebas o capturas del chat (opcional)</label>
      <input id="bloqueD_disputeArchivo" type="file"
        class="w-full text-[11px] text-on-surface-variant" />
      ${bloqueD_ui.disputeArchivo ? `<p class="text-[11px] text-primary">Archivo: ${bloqueD_esc(bloqueD_ui.disputeArchivo)}</p>` : ""}
      <label class="text-[11px] font-bold" for="bloqueD_disputeDetalle">Detalle breve de lo sucedido</label>
      <textarea id="bloqueD_disputeDetalle" rows="2"
        placeholder="Explicá brevemente qué pasó en el encuentro…"
        class="w-full p-2 rounded-lg bg-surface-container text-xs resize-none focus:outline-none focus:ring-1 focus:ring-primary">${bloqueD_esc(bloqueD_ui.disputeDetalle)}</textarea>
      <button type="button" data-bloque-d-action="reclamo"
        class="w-full h-10 rounded-xl bg-primary text-on-primary text-xs font-bold active:scale-95">
        Enviar solicitud a Mediación DeUna
      </button>
    </div>` : "";

  return `
  <div class="flex flex-col gap-3">
    <div>
      <p class="text-[11px] font-semibold text-primary flex items-center gap-1">
        <span class="material-symbols-outlined text-[14px]">gavel</span>
        Gestión de Cierre & Garantía · #DU-${bloqueD_esc(String(c.id).replace(/\D/g, "").slice(-5) || "94820")}
      </p>
      <h3 class="text-base font-extrabold mt-1">Doble Conformidad DeUna SafeDeal™</h3>
      <p class="text-xs text-on-surface-variant mt-1">
        Con las dos confirmaciones se libera el 80% (${bloqueD_money(c.montoOferente)}) al oferente y suma +1 servicio completado a cada uno.
      </p>
    </div>

    <div class="rounded-xl bg-surface-container-low p-3 flex flex-col gap-1.5">
      <p class="text-sm font-bold">${bloqueD_esc(c.titulo)}</p>
      <p class="text-xs text-on-surface-variant">${bloqueD_esc(bloqueD_nombre(c, otro))} · ${bloqueD_esc(c.fechaTentativa || "A coordinar")}</p>
      <p class="text-xs text-on-surface-variant flex items-center gap-1">
        <span class="material-symbols-outlined text-[14px]">lock</span>${bloqueD_money(c.monto)} en custodia · ${bloqueD_estadoLabel(c.estadoPago)}
      </p>
    </div>

    <div class="flex flex-col gap-2">
      ${paso("solicitante", "Paso 1 · Solicitante")}
      ${paso("oferente", "Paso 2 · " + bloqueD_nombre(c, "oferente", true) + " (Oferente)")}
    </div>

    <p class="text-[11px] text-on-surface-variant leading-relaxed rounded-xl bg-surface-container-low p-3">
      <span class="material-symbols-outlined text-[14px] align-middle">schedule</span>
      Liberación automática a las 48 h del horario previsto de finalización si no hay reclamo abierto.
    </p>

    ${bloqueD_resolucionHTML(c)}
    ${c.estadoPago === "reembolsado" && !c.resolucionReclamo
      ? '<div class="rounded-xl bg-error-container text-on-error-container p-3 text-xs font-bold">Reembolso total aplicado: ambos cancelaron antes del servicio.</div>'
      : c.resolucionReclamo
        ? ""
        : `<button type="button" data-bloque-d-action="cancelar"
          class="w-full h-10 rounded-xl bg-surface-container-high text-on-surface text-xs font-bold flex items-center justify-center gap-2 active:scale-95 ${puedeCancelar ? "" : "opacity-50"}"
          ${puedeCancelar ? "" : "disabled"}>
          <span class="material-symbols-outlined text-[16px]">cancel</span>
          Cancelar contratación (${c.cancelaciones[party || "solicitante"] ? "esperando a la otra parte" : "de común acuerdo"})
        </button>
        ${puedeCancelar ? "" : `<p class="text-[11px] text-on-surface-variant text-center">${bloqueD_esc(motivoNoCancelar)}</p>`}`}

    ${c.conReclamo
      ? `<div class="rounded-xl bg-secondary-fixed p-3 text-xs font-semibold text-on-secondary-fixed flex items-center gap-2">
          <span class="material-symbols-outlined text-[18px]">support_agent</span>
          Reclamo abierto: fondos congelados a la espera del administrador.
        </div>`
      : liquidado
        ? ""
        : `<button type="button" data-bloque-d-action="disputa"
          class="w-full h-10 rounded-xl bg-secondary text-on-secondary text-xs font-bold flex items-center justify-center gap-2 active:scale-95"
          ${puedeReclamar ? "" : "disabled opacity-50"}>
          <span class="material-symbols-outlined text-[16px]">support_agent</span>
          Solicitar reembolso y mediación
        </button>
        <p class="text-[11px] text-on-surface-variant text-center">
          ${vencido ? "Venció el plazo de 48 h posteriores al horario previsto." : "Disponible hasta 48 h después del horario previsto."}
        </p>
        ${disputa}`}
  </div>`;
}

function bloqueD_onClick(event) {
  const boton = event.target.closest("[data-bloque-d-action]");
  if (!boton || !document.getElementById("bloqueD_contratacion-root")?.contains(boton)) return;
  const accion = boton.dataset.bloqueDAction;
  const c = bloqueD_active();

  if (accion === "volver") {
    navigateTo("ofertas");
    return;
  }
  if (accion === "tab") {
    const destino = boton.dataset.bloqueDTab || "pago";
    if (c && destino === "chat" && !bloqueD_chatHabilitado(c)) {
      showToast("El chat se habilita después del pago");
      bloqueD_ui.tab = "pago";
      bloqueD_render();
      return;
    }
    if (c && destino === "comprobante" && c.estadoPago === "pendiente") {
      showToast("El comprobante se genera cuando se confirma el pago");
      bloqueD_ui.tab = "pago";
      bloqueD_render();
      return;
    }
    bloqueD_ui.tab = destino;
    bloqueD_render();
    return;
  }
  if (accion === "comprobante") {
    bloqueD_ui.tab = "comprobante";
    bloqueD_render();
    return;
  }
  if (accion === "metodo") {
    bloqueD_ui.metodo = boton.dataset.bloqueDMetodo || "visa";
    bloqueD_render();
    return;
  }
  if (!c) return;

  if (accion === "pagar") {
    if (bloqueD_currentParty(c) !== "solicitante") {
      showToast("Solo el solicitante puede confirmar el pago simulado");
      return;
    }
    if (c.estadoPago !== "pendiente") return;
    c.estadoPago = "retenido";
    c.estadoServicio = "pendiente";
    c.comprobante = {
      numero: bloqueD_generarNumero(c),
      fecha: bloqueD_fecha(),
      medio: bloqueD_ui.metodo === "mastercard" ? "Mastercard Crédito (•••• 8899)" : "Visa Débito (•••• 4242)"
    };
    c.chat.push({
      de: "sistema",
      texto: "Pago confirmado en custodia por " + bloqueD_money(c.monto) + ". El canal seguro y la ubicación simulada quedaron activados.",
      hora: bloqueD_hora(),
      tipo: "sistema"
    });
    bloqueD_notify("Pago en custodia confirmado", "Se acreditará el 80% cuando ambas partes confirmen el servicio.", "servicio", c.oferenteId);
    bloqueD_ui.tab = "comprobante";
    showToast("Pago simulado confirmado: fondos retenidos");
    bloqueD_commit();
    return;
  }

  if (accion === "copiar") {
    const numero = (c.comprobante && c.comprobante.numero) || bloqueD_generarNumero(c);
    const ok = () => showToast("Número de operación copiado");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(numero).then(ok).catch(() => showToast("Número: " + numero));
    } else {
      showToast("Número: " + numero);
    }
    return;
  }

  if (accion === "descargar") {
    const numero = (c.comprobante && c.comprobante.numero) || bloqueD_generarNumero(c);
    const texto = [
      "DeUnaAPP · Comprobante digital de operación",
      "Número: " + numero,
      "Fecha: " + ((c.comprobante && c.comprobante.fecha) || "—"),
      "Servicio: " + c.titulo,
      "Monto total: " + bloqueD_money(c.monto),
      "Acreditación oferente (80%): " + bloqueD_money(c.montoOferente),
      "Comisión DeUna (20%): " + bloqueD_money(c.comision),
      "Estado: " + bloqueD_estadoLabel(c.estadoPago),
      ...(c.montoReembolsado > 0 ? ["Reembolsado: " + bloqueD_money(c.montoReembolsado)] : []),
      "Medio de abono: " + ((c.comprobante && c.comprobante.medio) || "Tarjeta simulada")
    ].join("\n");
    const url = URL.createObjectURL(new Blob([texto], { type: "text/plain;charset=utf-8" }));
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = "comprobante-" + numero.replace(/[^A-Za-z0-9]/g, "") + ".txt";
    enlace.click();
    URL.revokeObjectURL(url);
    showToast("Comprobante descargado");
    return;
  }

  if ((accion === "mensaje" || accion === "imagen" || accion === "ubicacion") && !bloqueD_chatHabilitado(c)) {
    showToast("El chat se habilita después del pago");
    bloqueD_ui.tab = "pago";
    bloqueD_render();
    return;
  }

  if (accion === "mensaje" || accion === "imagen") {
    const party = bloqueD_currentParty(c) || "solicitante";
    const texto = accion === "imagen"
      ? "Foto de ejemplo del punto de encuentro 📸"
      : String(bloqueD_ui.chatDraft || "").trim();
    if (!texto) {
      showToast("Escribí un mensaje antes de enviar");
      return;
    }
    c.chat.push({ de: party, texto: texto, tipo: accion === "imagen" ? "imagen" : "texto", hora: bloqueD_hora() });
    bloqueD_ui.chatDraft = "";
    bloqueD_ui.esperando = true;
    bloqueD_commit();

    const id = c.id;
    setTimeout(() => {
      const destino = (DEUNA_STATE.contrataciones || []).find((x) => x.id === id);
      if (!destino) return;
      const otro = party === "oferente" ? "solicitante" : "oferente";
      const respuestas = [
        "¡Genial! Nos vemos en el punto acordado. 🍿",
        "Perfecto, ya estoy confirmando la ubicación en tiempo real.",
        "Listo, ¡nos vemos pronto!"
      ];
      destino.chat.push({
        de: otro,
        texto: respuestas[destino.chat.length % respuestas.length],
        tipo: "texto",
        hora: bloqueD_hora()
      });
      bloqueD_ui.esperando = false;
      bloqueD_commit();
    }, 800);
    return;
  }

  if (accion === "ubicacion") {
    c.ubicacionCompartida = !c.ubicacionCompartida;
    c.chat.push({
      de: "sistema",
      texto: c.ubicacionCompartida
        ? "Ubicación en tiempo real compartida: Palmares Open Mall · Godoy Cruz (recorrido simulado, solo durante el encuentro)."
        : "La ubicación en tiempo real se dejó de compartir.",
      hora: bloqueD_hora(),
      tipo: "sistema"
    });
    showToast(c.ubicacionCompartida ? "Ubicación simulada compartida con la contraparte" : "Ubicación desactivada");
    bloqueD_commit();
    return;
  }

  if (accion === "confirmar") {
    const party = bloqueD_currentParty(c);
    if (!party) {
      showToast("Cambiá a Solicitante u Oferente para confirmar");
      return;
    }
    if (c.estadoPago !== "retenido") {
      showToast("Primero confirmá el pago simulado");
      return;
    }
    if (c.conReclamo) {
      showToast("Hay un reclamo abierto: la plata está congelada");
      return;
    }
    c.confirmaciones[party] = !c.confirmaciones[party];
    if (c.confirmaciones.solicitante && c.confirmaciones.oferente && !c.liquidado) {
      c.liquidado = true;
      c.estadoPago = "liberado";
      c.estadoServicio = "completado";
      bloqueD_sumarCompletados(c);
      bloqueD_notify("Servicio completado", "Doble confirmación: se liberó el 80% y sumó +1 para ambos.", "servicio", [c.solicitanteId, c.oferenteId]);
      showToast("Doble confirmación: 80% liberado y +1 completado para ambos");
    } else {
      showToast("Confirmación registrada. Falta la de la otra parte.");
    }
    bloqueD_commit();
    return;
  }

  if (accion === "cancelar") {
    const party = bloqueD_currentParty(c);
    if (!party) {
      showToast("Cambiá a Solicitante u Oferente para cancelar");
      return;
    }
    const motivoNo = bloqueD_motivoNoCancelar(c);
    if (motivoNo) {
      showToast(motivoNo);
      return;
    }
    c.cancelaciones[party] = !c.cancelaciones[party];
    if (c.cancelaciones.solicitante && c.cancelaciones.oferente) {
      c.estadoPago = "reembolsado";
      c.estadoServicio = "cancelado";
      c.montoReembolsado = c.monto;
      c.liquidado = true;
      bloqueD_notify("Reembolso total", "Ambas partes cancelaron antes del servicio: se devolvió el 100%.", "servicio", [c.solicitanteId, c.oferenteId]);
      showToast("Reembolso total automático aplicado");
    } else {
      showToast("Cancelación registrada. Falta la aceptación de la otra parte.");
    }
    bloqueD_commit();
    return;
  }

  if (accion === "disputa") {
    bloqueD_ui.disputeAbierto = !bloqueD_ui.disputeAbierto;
    bloqueD_render();
    return;
  }

  if (accion === "reclamo") {
    if (c.conReclamo) {
      showToast("Ya hay un reclamo abierto para esta contratación");
      return;
    }
    const detail = String(bloqueD_ui.disputeDetalle || "").trim();
    if (!detail) {
      showToast("Explicá brevemente qué pasó");
      return;
    }
    const currentUser = (DEUNA_STATE.usuarios || {})[DEUNA_STATE.currentRole];
    const party = bloqueD_currentParty(c);
    if (!party) {
      showToast("Cambiá a Solicitante u Oferente para reclamar");
      return;
    }
    if (c.estadoPago !== "retenido") {
      showToast("Solo podés reclamar con el pago retenido");
      return;
    }
    const deadlineReclamo = bloqueD_deadlineReclamo(c);
    if (deadlineReclamo && Date.now() > deadlineReclamo.getTime()) {
      showToast("Venció el plazo de reclamo");
      return;
    }
    const reclamo = {
      id: "rec_" + Date.now(),
      contratacionId: c.id,
      // titulo y usuarioId que necesita el panel admin de bloqueE para mostrarlo correctamente
      titulo: c.titulo || "Reclamo de contratación",
      usuarioId: currentUser ? currentUser.id : "",
      destino: DEUNA_STATE.currentRole,
      tipo: "reembolso",
      motivo: bloqueD_ui.disputeMotivo || "Otro motivo",
      detalle: detail,
      monto: c.monto,
      estado: "abierto",
      fecha: bloqueD_fecha(),
      solicitanteId: c.solicitanteId,
      oferenteId: c.oferenteId,
      archivo: bloqueD_ui.disputeArchivo || "",
      // snapshot del chat al momento del reclamo para que el admin pueda revisarlo
      chat: (c.chat || []).filter((m) => m.tipo !== "sistema").slice(-20)
    };
    if (!Array.isArray(DEUNA_STATE.reclamos)) DEUNA_STATE.reclamos = [];
    DEUNA_STATE.reclamos.push(reclamo);
    c.conReclamo = true;
    c.reclamoId = reclamo.id;
    bloqueD_notify("Nuevo reclamo de reembolso", reclamo.motivo + " · " + bloqueD_money(c.monto), "reclamo", currentUser ? currentUser.id : "admin");
    bloqueD_ui.disputeAbierto = false;
    bloqueD_ui.disputeDetalle = "";
    bloqueD_ui.disputeArchivo = "";
    showToast("Solicitud enviada al administrador");
    bloqueD_commit();
  }
}

function bloqueD_onInput(event) {
  const id = event.target.id;
  if (id === "bloqueD_chatInput") bloqueD_ui.chatDraft = event.target.value;
  if (id === "bloqueD_disputeDetalle") bloqueD_ui.disputeDetalle = event.target.value;
  if (id === "bloqueD_disputeArchivo") bloqueD_ui.disputeArchivo = event.target.files && event.target.files[0] ? event.target.files[0].name : "";
}

function bloqueD_onChange(event) {
  if (event.target.id === "bloqueD_disputeMotivo") bloqueD_ui.disputeMotivo = event.target.value;
  if (event.target.id === "bloqueD_disputeArchivo") bloqueD_ui.disputeArchivo = event.target.files && event.target.files[0] ? event.target.files[0].name : "";
  if (event.target.id === "bloqueD_contratoSelect") {
    bloqueD_ui.contratacionId = event.target.value;
    bloqueD_ui.tab = null;
    bloqueD_render();
  }
}

function bloqueD_render() {
  const root = document.getElementById("bloqueD_contratacion-root");
  if (!root) return;

  bloqueD_ensure();
  bloqueD_settleAutoRelease();
  bloqueD_ensureTemplate();

  if (!root.dataset.bloqueDBound) {
    root.addEventListener("click", bloqueD_onClick);
    root.addEventListener("input", bloqueD_onInput);
    root.addEventListener("change", bloqueD_onChange);
    root.dataset.bloqueDBound = "1";
  }

  const lista = DEUNA_STATE.contrataciones || [];
  const nuevos = lista.filter((c) => !bloqueD_ui.vistos.includes(c.id));
  if (nuevos.length) {
    bloqueD_ui.contratacionId = nuevos[nuevos.length - 1].id;
    bloqueD_ui.vistos = bloqueD_ui.vistos.concat(nuevos.map((c) => c.id));
    bloqueD_ui.tab = null;
  }

  const plantilla = document.getElementById("bloqueD_template");
  root.innerHTML = plantilla ? plantilla.innerHTML : bloqueD_TEMPLATE_HTML;

  const c = bloqueD_active();
  const activoSel = (c && c.id) || "";

  const selector = document.getElementById("bloqueD_selector");
  if (selector) {
    if (lista.length > 1) {
      selector.classList.remove("hidden");
      selector.innerHTML = `<div class="flex flex-col gap-1">
        <label class="text-[11px] font-bold text-on-surface-variant" for="bloqueD_contratoSelect">Contratación</label>
        <select id="bloqueD_contratoSelect" class="w-full h-9 rounded-xl bg-surface-container-low px-2 text-xs">
          ${lista.map((x) => `<option value="${bloqueD_esc(x.id)}" ${x.id === activoSel ? "selected" : ""}>${bloqueD_esc(x.titulo)} · ${bloqueD_estadoLabel(x.estadoPago)}</option>`).join("")}
        </select>
      </div>`;
    } else {
      selector.classList.add("hidden");
      selector.innerHTML = "";
    }
  }

  let tab = bloqueD_ui.tab || bloqueD_defaultTab(c);
  if (c && c.estadoPago === "pendiente" && (tab === "chat" || tab === "comprobante")) tab = "pago";
  bloqueD_ui.tab = tab;

  root.querySelectorAll("[data-bloque-d-action='tab']").forEach((boton) => {
    const activo = boton.dataset.bloqueDTab === tab;
    boton.classList.toggle("bg-primary", activo);
    boton.classList.toggle("text-on-primary", activo);
    boton.classList.toggle("text-on-surface-variant", !activo);
  });

  const tabChat = root.querySelector("#bloqueD_tabChat");
  if (tabChat) {
    const bloqueado = !c || !bloqueD_chatHabilitado(c);
    tabChat.classList.toggle("opacity-60", bloqueado);
    tabChat.setAttribute("aria-disabled", bloqueado ? "true" : "false");
    tabChat.innerHTML = bloqueado
      ? '<span class="material-symbols-outlined text-[13px] align-middle">lock</span> Chat'
      : "Chat";
  }

  const panel = document.getElementById("bloqueD_panel");
  if (!panel) return;
  if (!c) panel.innerHTML = bloqueD_emptyHTML();
  else if (tab === "pago") panel.innerHTML = bloqueD_pagoHTML(c);
  else if (tab === "chat") panel.innerHTML = bloqueD_chatHTML(c);
  else if (tab === "cierre") panel.innerHTML = bloqueD_cierreHTML(c);
  else panel.innerHTML = bloqueD_comprobanteHTML(c);
}
