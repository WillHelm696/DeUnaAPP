/*
 * Bloque E · William · Seguridad, notificaciones y administración.
 * Estado compartido: DEUNA_STATE.
 */

const BLOQUEE_TAB_INICIAL = "dni";
let bloqueE_ui = { filtro: "todas", tab: BLOQUEE_TAB_INICIAL, reportModal: false, reportTargetId: "" };

function bloqueE_esc(v) {
  return String(v == null ? "" : v).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

function bloqueE_ahora() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + d.getFullYear() +
    " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
}

function bloqueE_ensure() {
  if (!Array.isArray(DEUNA_STATE.notificaciones)) DEUNA_STATE.notificaciones = [];
  if (!Array.isArray(DEUNA_STATE.reportes)) DEUNA_STATE.reportes = [];
  if (!Array.isArray(DEUNA_STATE.bloqueos)) DEUNA_STATE.bloqueos = [];
  if (!Array.isArray(DEUNA_STATE.reclamos)) DEUNA_STATE.reclamos = [];
  if (!Array.isArray(DEUNA_STATE.historialAdmin)) DEUNA_STATE.historialAdmin = [];
  Object.values(DEUNA_STATE.usuarios || {}).forEach((u) => {
    if (!u.dni) u.dni = { enviado: false, enviadoEn: "" };
  });
}

function bloqueE_commit(msg) {
  saveState();
  renderAllBlocks();
  if (msg) showToast(msg);
}

function bloqueE_usuarioPorId(id) {
  return Object.values(DEUNA_STATE.usuarios || {}).find((u) => u.id === id) || null;
}

function bloqueE_registrarHistorial(accion, objetivo, motivo) {
  DEUNA_STATE.historialAdmin.unshift({
    id: "hE" + Date.now(),
    accion,
    objetivo,
    motivo: motivo || "—",
    fecha: bloqueE_ahora()
  });
}

/* ----------------------------- Notificaciones ----------------------------- */

function bloqueE_categoria(n) {
  const tipo = String(n.tipo || "").toLowerCase();
  if (tipo.includes("oferta")) return "ofertas";
  if (tipo.includes("mensaje") || tipo.includes("chat")) return "mensajes";
  if (["pagos", "servicio", "reclamo", "reembolso", "verificacion", "publicacion"].includes(tipo)) return "pagos";
  return "pagos";
}

function bloqueE_icono(n) {
  return {
    oferta: "local_offer", mensaje: "chat_bubble", chat: "chat_bubble",
    pagos: "payments", servicio: "payments", reclamo: "gavel",
    reembolso: "currency_exchange", verificacion: "verified_user",
    publicacion: "article"
  }[n.tipo] || "notifications";
}

function bloqueE_notificacionesVisibles() {
  return DEUNA_STATE.notificaciones.filter((n) => {
    if (!n.destino) return true;
    return n.destino === DEUNA_STATE.currentRole;
  });
}

function bloqueE_marcarLeida(id) {
  const n = DEUNA_STATE.notificaciones.find((x) => x.id === id);
  if (n) n.leida = true;
  bloqueE_commit();
}

function bloqueE_marcarTodas() {
  bloqueE_notificacionesVisibles().forEach((n) => { n.leida = true; });
  bloqueE_commit("Todas las notificaciones quedaron marcadas como leídas");
}

function bloqueE_filtrar(filtro) {
  bloqueE_ui.filtro = filtro;
  bloqueE_render();
}

function bloqueE_notificacionesHTML() {
  const visibles = bloqueE_notificacionesVisibles();
  const lista = bloqueE_ui.filtro === "todas"
    ? visibles
    : visibles.filter((n) => {
        const c = bloqueE_categoria(n);
        return c === bloqueE_ui.filtro;
      });
  const noLeidas = visibles.filter((n) => !n.leida).length;
  const filtros = [
    ["todas", "Todas"], ["ofertas", "Ofertas"], ["mensajes", "Mensajes"], ["pagos", "Servicio/Pagos"]
  ];
  const chips = filtros.map(([valor, texto]) =>
    `<button type="button" onclick="bloqueE_filtrar('${valor}')"
      class="shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold ${bloqueE_ui.filtro === valor ? "bg-primary text-on-primary" : "bg-surface-container-lowest text-on-surface-variant border border-outline-variant/40"}">${texto}</button>`
  ).join("");

  const tarjetas = lista.map((n) => `
    <article class="rounded-xl ${n.leida ? "bg-surface-container-low" : "bg-surface-container-lowest"} p-3 flex items-start gap-3 border border-outline-variant/40 cursor-pointer"
      onclick="bloqueE_marcarLeida('${bloqueE_esc(n.id)}')">
      <div class="w-10 h-10 rounded-xl ${n.leida ? "bg-surface-container" : "bg-primary-fixed"} text-primary flex items-center justify-center shrink-0">
        <span class="material-symbols-outlined text-[20px]">${bloqueE_icono(n)}</span>
      </div>
      <div class="flex-1 min-w-0">
        <div class="flex justify-between gap-2">
          <p class="text-sm font-bold">${bloqueE_esc(n.titulo)}</p>
          ${n.leida ? "" : '<span class="shrink-0 px-2 py-0.5 rounded-full bg-secondary text-on-secondary text-[10px] font-bold">Nueva</span>'}
        </div>
        <p class="text-xs text-on-surface-variant mt-1 leading-relaxed">${bloqueE_esc(n.detalle)}</p>
        <p class="text-[10px] text-outline mt-1">${bloqueE_esc(n.hora || "")}</p>
      </div>
    </article>`).join("");

  return `
  <section class="flex flex-col gap-3">
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-2"><h2 class="text-lg font-bold">Notificaciones</h2>
        ${noLeidas ? '<span class="px-2 py-0.5 rounded-full bg-secondary text-on-secondary text-[10px] font-bold">' + noLeidas + "</span>" : ""}
      </div>
      <div class="flex gap-1">
        <button type="button" onclick="bloqueE_abrirReporte()" class="h-8 px-2.5 rounded-full bg-error-container text-on-error-container text-xs font-bold flex items-center gap-1">
          <span class="material-symbols-outlined text-[15px]">report</span>Reportar
        </button>
        <button type="button" onclick="bloqueE_marcarTodas()" class="h-8 px-2.5 rounded-full bg-surface-container text-primary text-xs font-bold flex items-center gap-1">
          <span class="material-symbols-outlined text-[16px]">done_all</span>Leídas
        </button>
      </div>
    </div>
    <div class="rounded-xl bg-surface-container-low px-3 py-2 text-xs text-on-surface-variant">
      Los avisos se muestran únicamente dentro de la aplicación.
    </div>
    <div class="flex gap-1 overflow-x-auto pb-1">${chips}</div>
    <div class="flex flex-col gap-2">${tarjetas || `
      <div class="rounded-xl border border-dashed border-outline-variant p-5 text-center">
        <span class="material-symbols-outlined text-3xl text-primary">notifications_off</span>
        <p class="text-sm font-bold mt-1">Sin avisos por acá</p>
        <p class="text-xs text-on-surface-variant mt-1">Cuando tengas novedades en esta categoría aparecerán aquí.</p>
      </div>`}</div>
  </section>`;
}

/* ---------------------------- Reportar y bloquear ---------------------------- */

function bloqueE_abrirReporte(id) {
  /* Acepta un id escalar o el objeto { pubId, usuarioId } que arma el Bloque C. */
  let targetId = id;
  if (id && typeof id === "object") {
    targetId = id.usuarioId || id.autorId || id.pubId || "";
  }
  bloqueE_ui.reportModal = true;
  bloqueE_ui.reportTargetId = targetId || "";
  bloqueE_render();
}

function bloqueE_cerrarReporte() {
  bloqueE_ui.reportModal = false;
  bloqueE_render();
}

function bloqueE_reportar() {
  const motivo = document.getElementById("bloqueE_reportMotivo")?.value || "";
  const comentario = document.getElementById("bloqueE_reportComentario")?.value.trim() || "";
  const targetId = document.getElementById("bloqueE_reportTarget")?.value || bloqueE_ui.reportTargetId;
  if (!motivo || !targetId) {
    showToast("Completá el motivo y elegí una cuenta");
    return;
  }
  const rolActual = DEUNA_STATE.currentRole;
  const uActual = DEUNA_STATE.usuarios[rolActual];
  if (uActual && uActual.id === targetId) {
    showToast("No podés reportar tu propia cuenta");
    return;
  }
  if (!Array.isArray(DEUNA_STATE.reportes)) DEUNA_STATE.reportes = [];
  DEUNA_STATE.reportes.push({
    id: "rep" + Date.now(),
    objetivoId: targetId,
    reportanteId: uActual ? uActual.id : "",
    motivo,
    comentario,
    fecha: bloqueE_ahora(),
    estado: "abierto"
  });

  const reportes = DEUNA_STATE.reportes.filter((r) => r.objetivoId === targetId && r.estado === "abierto");
  const distintos = new Set(reportes.map((r) => r.reportanteId)).size;
  if (distintos >= 3) {
    DEUNA_STATE.notificaciones.unshift({
      id: "nE" + Date.now(), tipo: "reclamo", titulo: "Cuenta con 3+ reportes",
      detalle: "La cuenta " + (bloqueE_usuarioPorId(targetId)?.nombre || targetId) + " superó el umbral de reportes distintos.", leida: false, hora: "Ahora", destino: "administrador"
    });
  }
  bloqueE_ui.reportModal = false;
  bloqueE_commit("Reporte enviado al administrador");
}

function bloqueE_bloquear(targetId) {
  const actual = DEUNA_STATE.usuarios[DEUNA_STATE.currentRole];
  if (!actual || actual.id === targetId) return;
  const yaBloqueado = (DEUNA_STATE.bloqueos || []).some((b) =>
    b.activo && b.usuarioId === targetId && b.bloqueadoPorId === actual.id);
  if (!yaBloqueado) {
    DEUNA_STATE.bloqueos.push({
      id: "bloq" + Date.now(), usuarioId: targetId, bloqueadoPorId: actual.id,
      activo: true, motivo: "Bloqueo manual", fecha: bloqueE_ahora()
    });
  }
  bloqueE_ui.reportModal = false;
  const destinoBloqueado = Object.keys(DEUNA_STATE.usuarios || {}).find((rol) => DEUNA_STATE.usuarios[rol].id === targetId);
  if (destinoBloqueado) {
    DEUNA_STATE.notificaciones.unshift({
      id: "nEB" + Date.now(), tipo: "bloqueo",
      titulo: "Cuenta bloqueada", detalle: "Alguien te bloqueó en DeUnaAPP.", leida: false, hora: "Ahora", destino: destinoBloqueado
    });
  }
  bloqueE_commit("Cuenta bloqueada: dejará de verse en publicaciones");
}

function bloqueE_modalReporteHTML() {
  if (!bloqueE_ui.reportModal) return "";
  const opciones = Object.entries(DEUNA_STATE.usuarios).map(([rol, u]) =>
    `<option value="${bloqueE_esc(u.id)}" ${bloqueE_ui.reportTargetId === u.id ? "selected" : ""}>
      ${bloqueE_esc(u.nombre)} (${rol})
    </option>`).join("");
  return `
  <div class="fixed inset-0 z-[60] bg-on-background/40 flex items-end justify-center p-4"
    onclick="if(event.target===this) bloqueE_cerrarReporte()">
    <div class="w-full max-w-sm rounded-2xl bg-surface-container-lowest p-4 flex flex-col gap-3">
      <div class="flex items-center justify-between"><h3 class="text-base font-bold">Reportar o bloquear</h3>
        <button type="button" onclick="bloqueE_cerrarReporte()" class="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center">
          <span class="material-symbols-outlined text-[18px]">close</span>
        </button>
      </div>
      <label class="text-xs font-bold" for="bloqueE_reportTarget">Cuenta</label>
      <select id="bloqueE_reportTarget" class="h-11 rounded-xl bg-surface-container-low px-3 text-sm">${opciones}</select>
      <label class="text-xs font-bold" for="bloqueE_reportMotivo">Motivo</label>
      <select id="bloqueE_reportMotivo" class="h-11 rounded-xl bg-surface-container-low px-3 text-sm">
        <option value="">Elegí un motivo</option>
        <option>Contenido prohibido</option><option>Estafa</option>
        <option>Incumplimiento</option><option>Otro</option>
      </select>
      <label class="text-xs font-bold" for="bloqueE_reportComentario">Comentario corto</label>
      <textarea id="bloqueE_reportComentario" rows="3" maxlength="300"
        class="rounded-xl bg-surface-container-low px-3 py-2 text-sm" placeholder="Contanos qué pasó"></textarea>
      <p class="text-[11px] text-on-surface-variant">Con 3 reportes de usuarios distintos, la cuenta pasa a revisión del administrador.</p>
      <button type="button" onclick="bloqueE_reportar()"
        class="h-11 rounded-xl bg-secondary-container text-on-secondary-container text-sm font-bold">Enviar reporte</button>
      <button type="button" onclick="bloqueE_bloquear(document.getElementById('bloqueE_reportTarget').value)"
        class="h-11 rounded-xl bg-surface-container text-on-surface text-sm font-bold">Bloquear cuenta</button>
      <p class="text-[10px] text-on-surface-variant">Ambas cuentas dejan de verse entre sí. Una contratación en curso no se cancela automáticamente.</p>
    </div>
  </div>`;
}

/* ----------------------------- Panel administrador ----------------------------- */

function bloqueE_cambiarTab(tab) {
  bloqueE_ui.tab = tab;
  bloqueE_render();
}

function bloqueE_aprobarDni(rol) {
  if (typeof bloqueA_aplicarEstado === "function") {
    bloqueA_aplicarEstado(rol, "verificada", "", "Administrador único");
  } else {
    const u = DEUNA_STATE.usuarios[rol];
    u.estado = "verificada";
    u.dni = { enviado: false, enviadoEn: "" };
    bloqueE_registrarHistorial("Aprobación DNI", u.nombre, "Documento mayor de 18 años");
    bloqueE_commit("DNI aprobado");
  }
}

function bloqueE_rechazarDni(rol) {
  const motivo = window.prompt("Motivo del rechazo")?.trim();
  if (!motivo) return;
  if (typeof bloqueA_aplicarEstado === "function") {
    bloqueA_aplicarEstado(rol, "rechazada", motivo, "Administrador único");
  } else {
    const u = DEUNA_STATE.usuarios[rol];
    u.estado = "rechazada";
    u.dni = { enviado: false, enviadoEn: "" };
    u.motivoRechazo = motivo;
    bloqueE_registrarHistorial("Rechazo DNI", u.nombre, motivo);
    bloqueE_commit("DNI rechazado");
  }
}

function bloqueE_resolverPublicacion(id, accion) {
  const pub = (DEUNA_STATE.publicaciones || []).find((p) => p.id === id);
  if (!pub) return;
  const motivo = accion === "aprobar"
    ? "Cumple las reglas de publicación"
    : (window.prompt("Motivo del rechazo")?.trim() || "");
  if (accion === "rechazar" && !motivo) return;
  if (accion === "aprobar") pub.estado = "publicada";
  else pub.estado = "rechazada";
  const autor = DEUNA_STATE.usuarios && Object.values(DEUNA_STATE.usuarios).find((u) => u.id === pub.autorId);
  bloqueE_registrarHistorial(
    accion === "aprobar" ? "Aprobación publicación" : "Rechazo publicación",
    pub.titulo,
    motivo || "—"
  );
  if (Array.isArray(DEUNA_STATE.notificaciones)) {
    DEUNA_STATE.notificaciones.unshift({
      id: "nEP" + Date.now(), tipo: "publicacion",
      titulo: accion === "aprobar" ? "Publicación aprobada" : "Publicación rechazada",
      detalle: "\"" + pub.titulo + "\": " + motivo,
      leida: false, hora: "Ahora",
      destino: autor ? (typeof deunaRolDeUsuarioId === "function" ? deunaRolDeUsuarioId(autor.id) : "") : ""
    });
  }
  bloqueE_commit(accion === "aprobar" ? "Publicación aprobada" : "Publicación rechazada");
}

function bloqueE_dniHTML() {
  const filas = Object.entries(DEUNA_STATE.usuarios).filter(([, u]) =>
    u.estado === "pendiente" && u.dni && u.dni.enviado === true
  );
  if (!filas.length) {
    return `<div class="rounded-xl border border-dashed border-outline-variant p-5 text-center text-xs text-on-surface-variant">
      No hay DNI pendientes en la cola.</div>`;
  }
  return filas.map(([rol, u]) => `
    <article class="rounded-xl bg-surface-container-lowest border border-outline-variant/40 p-3 flex flex-col gap-3">
      <div class="flex justify-between gap-2"><div><p class="text-sm font-bold">${bloqueE_esc(u.nombre)}</p>
        <p class="text-xs text-on-surface-variant">Mayor de 18 · Enviado ${bloqueE_esc(u.dni.enviadoEn || "hoy")}</p></div>
        <span class="h-fit px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed text-[10px] font-bold">Pendiente</span></div>
      <div class="grid grid-cols-2 gap-2">
        <div class="h-24 rounded-xl bg-surface-container flex flex-col items-center justify-center text-on-surface-variant">
          <span class="material-symbols-outlined text-3xl">badge</span><span class="text-[10px] font-bold mt-1">Frente DNI</span>
        </div>
        <div class="h-24 rounded-xl bg-surface-container flex flex-col items-center justify-center text-on-surface-variant">
          <span class="material-symbols-outlined text-3xl">badge</span><span class="text-[10px] font-bold mt-1">Dorso DNI</span>
        </div>
      </div>
      <p class="text-[11px] text-error font-semibold">Las fotos se eliminan apenas se aprueba o rechaza la cuenta.</p>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick="bloqueE_aprobarDni('${rol}')"
          class="h-10 rounded-xl bg-tertiary-container text-on-tertiary text-xs font-bold">Aprobar</button>
        <button type="button" onclick="bloqueE_rechazarDni('${rol}')"
          class="h-10 rounded-xl bg-error-container text-on-error-container text-xs font-bold">Rechazar</button>
      </div>
    </article>`).join("");
}

function bloqueE_publicacionesHTML() {
  const pubs = (DEUNA_STATE.publicaciones || []).filter((p) => p.estado === "en_revision");
  if (!pubs.length) return '<div class="rounded-xl border border-dashed border-outline-variant p-5 text-center text-xs text-on-surface-variant">No hay publicaciones en revisión.</div>';
  return pubs.map((p) => `
    <article class="rounded-xl border border-outline-variant/40 p-3 flex flex-col gap-2">
      <div class="flex justify-between gap-2"><div><p class="text-sm font-bold">${bloqueE_esc(p.titulo)}</p>
        <p class="text-xs text-on-surface-variant">${bloqueE_esc(p.categoria)} · ${bloqueE_esc(p.modalidad)}</p></div>
        ${p.adultos ? '<span class="h-fit px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed text-[10px] font-bold">Adultos (+18)</span>' : ""}</div>
      <p class="text-xs leading-relaxed">${bloqueE_esc(p.descripcion)}</p>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick="bloqueE_resolverPublicacion('${bloqueE_esc(p.id)}','aprobar')" class="h-10 rounded-xl bg-primary text-on-primary text-xs font-bold">Aprobar</button>
        <button type="button" onclick="bloqueE_resolverPublicacion('${bloqueE_esc(p.id)}','rechazar')" class="h-10 rounded-xl bg-error-container text-on-error-container text-xs font-bold">Rechazar</button>
      </div>
    </article>`).join("");
}

function bloqueE_reportesHTML() {
  const agrupados = {};
  (DEUNA_STATE.reportes || []).forEach((r) => {
    if (r.estado !== "abierto") return;
    if (!agrupados[r.objetivoId]) agrupados[r.objetivoId] = [];
    agrupados[r.objetivoId].push(r);
  });
  const filas = Object.entries(agrupados).filter(([, rs]) => new Set(rs.map((r) => r.reportanteId)).size >= 3);
  if (!filas.length) return '<div class="rounded-xl border border-dashed border-outline-variant p-5 text-center text-xs text-on-surface-variant">No hay cuentas con 3 reportes distintos.</div>';
  return filas.map(([id, rs]) => {
    const u = bloqueE_usuarioPorId(id);
    const distintos = new Set(rs.map((r) => r.reportanteId)).size;
    return `<article class="rounded-xl border border-outline-variant/40 p-3 flex flex-col gap-2">
      <p class="text-sm font-bold">${bloqueE_esc(u?.nombre || id)} · ${distintos} reportes distintos</p>
      <p class="text-xs text-on-surface-variant">${bloqueE_esc([...new Set(rs.map((r) => r.motivo))].join(", "))}</p>
      <div class="grid grid-cols-3 gap-1.5">
        <button type="button" onclick="bloqueE_desestimar('${bloqueE_esc(id)}')" class="h-9 rounded-lg bg-surface-container text-xs font-bold">Desestimar</button>
        <button type="button" onclick="bloqueE_suspender('${bloqueE_esc(id)}')" class="h-9 rounded-lg bg-amber-100 text-amber-900 text-xs font-bold">Suspender</button>
        <button type="button" onclick="bloqueE_eliminarCuenta('${bloqueE_esc(id)}')" class="h-9 rounded-lg bg-error-container text-on-error-container text-xs font-bold">Eliminar</button>
      </div>
    </article>`;
  }).join("");
}

function bloqueE_desestimar(id) {
  (DEUNA_STATE.reportes || []).forEach((r) => { if (r.objetivoId === id && r.estado === "abierto") r.estado = "desestimado"; });
  bloqueE_registrarHistorial("Desestimación de reportes", bloqueE_usuarioPorId(id)?.nombre || id, "Sin evidencia suficiente");
  bloqueE_commit("Reportes desestimados");
}

function bloqueE_suspender(id) {
  const u = bloqueE_usuarioPorId(id);
  if (u) u.estado = "suspendida";
  bloqueE_registrarHistorial("Suspensión de cuenta", u?.nombre || id, "Reincidencia reportada");
  const destino = Object.keys(DEUNA_STATE.usuarios || {}).find((rol) => DEUNA_STATE.usuarios[rol].id === id);
  DEUNA_STATE.notificaciones.unshift({
    id: "nES" + Date.now(), tipo: "suspension",
    titulo: "Cuenta suspendida", detalle: "Tu cuenta fue suspendida por el administrador.", leida: false, hora: "Ahora", destino: destino || ""
  });
  bloqueE_commit("Cuenta suspendida");
}

function bloqueE_eliminarCuenta(id) {
  if (!window.confirm("¿Eliminar esta cuenta del prototipo?")) return;
  const entrada = Object.entries(DEUNA_STATE.usuarios).find(([, u]) => u.id === id);
  const destino = entrada ? entrada[0] : "";
  if (entrada) entrada[1].estado = "eliminada";
  bloqueE_registrarHistorial("Eliminación de cuenta", entrada?.[1]?.nombre || id, "Decisión administrativa");
  DEUNA_STATE.notificaciones.unshift({
    id: "nEE" + Date.now(), tipo: "suspension",
    titulo: "Cuenta eliminada", detalle: "Tu cuenta fue eliminada por el administrador.", leida: false, hora: "Ahora", destino: destino || ""
  });
  bloqueE_commit("Cuenta eliminada");
}

function bloqueE_resolverReclamo(id, resolucion) {
  const reclamo = (DEUNA_STATE.reclamos || []).find((r) => r.id === id);
  if (!reclamo) return;
  const montoInput = document.getElementById("bloqueE_monto_" + id)?.value;
  const motivo = document.getElementById("bloqueE_motivo_" + id)?.value.trim();
  if (!motivo) { showToast("El motivo administrativo es obligatorio"); return; }
  if (resolucion === "parcial" && (!(Number(montoInput) > 0))) { showToast("Indicá el monto del reembolso parcial"); return; }
  reclamo.estado = resolucion === "rechazo" ? "rechazado" : "resuelto";
  reclamo.resolucion = resolucion;
  reclamo.motivoAdmin = motivo;
  if (resolucion === "parcial") reclamo.montoReembolsado = Number(montoInput);
  else delete reclamo.montoReembolsado;

  const contratacion = (DEUNA_STATE.contrataciones || []).find((c) => c.reclamoId === id);
  if (contratacion) contratacion.conReclamo = false;
  bloqueE_registrarHistorial(
    resolucion === "rechazo" ? "Rechazo de reclamo" : "Resolución de reclamo",
    reclamo.titulo || reclamo.id,
    motivo
  );
  DEUNA_STATE.notificaciones.unshift({
    id: "nER" + Date.now(), tipo: "reclamo",
    titulo: "Reclamo " + (resolucion === "rechazo" ? "rechazado" : "resuelto"),
    detalle: motivo, leida: false, hora: "Ahora", destino: reclamo.destino || (typeof deunaRolDeUsuarioId === "function" ? deunaRolDeUsuarioId(reclamo.usuarioId) : "")
  });
  bloqueE_commit("Reclamo actualizado");
}

function bloqueE_reclamosHTML() {
  const abiertos = (DEUNA_STATE.reclamos || []).filter((r) => r.estado === "abierto");
  if (!abiertos.length) return '<div class="rounded-xl border border-dashed border-outline-variant p-5 text-center text-xs text-on-surface-variant">No hay reclamos abiertos.</div>';
  return abiertos.map((r) => `
    <article class="rounded-xl border border-outline-variant/40 p-3 flex flex-col gap-3">
      <div><p class="text-sm font-bold">${bloqueE_esc(r.titulo || "Reclamo " + r.id)}</p>
        <p class="text-xs text-on-surface-variant">${bloqueE_esc(r.motivo || "")}</p></div>
      ${r.chat && r.chat.length ? `<details class="rounded-xl bg-surface-container-low p-3">
        <summary class="text-xs font-bold cursor-pointer">Ver mensajes del chat del reclamo</summary>
        <div class="mt-2 flex flex-col gap-1">${r.chat.map((m) => `<p class="text-xs"><strong>${bloqueE_esc(m.de)}:</strong> ${bloqueE_esc(m.texto)}</p>`).join("")}</div>
      </details>` : '<p class="text-[11px] text-on-surface-variant">Acceso al chat habilitado solo por este reclamo y los términos aceptados.</p>'}
      <label class="text-xs font-bold" for="bloqueE_monto_${bloqueE_esc(r.id)}">Monto parcial (opcional)</label>
      <input id="bloqueE_monto_${bloqueE_esc(r.id)}" type="number" min="1" class="h-10 rounded-xl bg-surface-container-low px-3 text-sm"
        placeholder="Monto en pesos" />
      <label class="text-xs font-bold" for="bloqueE_motivo_${bloqueE_esc(r.id)}">Motivo administrativo</label>
      <textarea id="bloqueE_motivo_${bloqueE_esc(r.id)}" rows="2" class="rounded-xl bg-surface-container-low px-3 py-2 text-sm"
        placeholder="Explicá la resolución"></textarea>
      <div class="grid grid-cols-3 gap-1.5">
        <button type="button" onclick="bloqueE_resolverReclamo('${bloqueE_esc(r.id)}','total')" class="h-9 rounded-lg bg-primary text-on-primary text-[10px] font-bold">100% + comisión</button>
        <button type="button" onclick="bloqueE_resolverReclamo('${bloqueE_esc(r.id)}','parcial')" class="h-9 rounded-lg bg-secondary-container text-on-secondary-container text-[10px] font-bold">Parcial</button>
        <button type="button" onclick="bloqueE_resolverReclamo('${bloqueE_esc(r.id)}','rechazo')" class="h-9 rounded-lg bg-surface-container text-[10px] font-bold">Rechazar</button>
      </div>
    </article>`).join("");
}

function bloqueE_historialHTML() {
  if (!DEUNA_STATE.historialAdmin.length) return '<div class="rounded-xl border border-dashed border-outline-variant p-5 text-center text-xs text-on-surface-variant">No hay acciones registradas.</div>';
  return DEUNA_STATE.historialAdmin.map((h) => `
    <article class="rounded-xl border border-outline-variant/40 p-3 flex gap-3">
      <div class="w-9 h-9 rounded-full bg-primary-fixed text-primary flex items-center justify-center shrink-0">
        <span class="material-symbols-outlined text-[18px]">history</span>
      </div>
      <div><p class="text-sm font-bold">${bloqueE_esc(h.accion)}</p>
        <p class="text-xs text-on-surface-variant">${bloqueE_esc(h.objetivo)} · ${bloqueE_esc(h.fecha)}</p>
        <p class="text-xs mt-1">${bloqueE_esc(h.motivo)}</p></div>
    </article>`).join("");
}

function bloqueE_adminHTML() {
  const tabs = [
    ["dni", "DNI"], ["publicaciones", "Publicaciones"], ["reportes", "Reportes 3+"],
    ["reclamos", "Reclamos"], ["historial", "Historial"]
  ];
  const tabHtml = tabs.map(([id, texto]) =>
    `<button type="button" onclick="bloqueE_cambiarTab('${id}')"
      class="shrink-0 px-3 py-2 rounded-lg text-xs font-bold ${bloqueE_ui.tab === id ? "bg-primary text-on-primary" : "bg-surface-container text-on-surface"}">${texto}</button>`
  ).join("");
  const panel = {
    dni: bloqueE_dniHTML(),
    publicaciones: bloqueE_publicacionesHTML(),
    reportes: bloqueE_reportesHTML(),
    reclamos: bloqueE_reclamosHTML(),
    historial: bloqueE_historialHTML()
  }[bloqueE_ui.tab];
  return `
  <section class="flex flex-col gap-3">
    <div><p class="text-xs font-bold uppercase tracking-wider text-tertiary-container">Administrador único</p>
      <h2 class="text-lg font-bold mt-1">Panel de administración</h2></div>
    <div class="flex gap-1 overflow-x-auto pb-1">${tabHtml}</div>
    <div class="flex flex-col gap-2">${panel}</div>
  </section>`;
}

function bloqueE_render() {
  bloqueE_ensure();
  const notifRoot = document.getElementById("bloqueE_notificaciones-root");
  if (notifRoot) notifRoot.innerHTML = bloqueE_notificacionesHTML() + bloqueE_modalReporteHTML();

  const adminRoot = document.getElementById("bloqueE_admin-root");
  if (adminRoot) {
    adminRoot.innerHTML = DEUNA_STATE.currentRole === "administrador"
      ? bloqueE_adminHTML()
      : '<p class="text-xs text-on-surface-variant">El panel administrativo solo está disponible con el rol Administrador.</p>';
  }
}
