/* =============================================================================
   BLOQUE A · Cuenta y verificación (Arianly)
   Pantallas: 01 Registro/Login · 02 Carga de DNI y estado · 03 Perfil único · 04 Medio de cobro
   Requerimientos: RF-01 a RF-06, RF-30, RF-44, RF-45 · RN-01 a RN-04, RN-14 · RNF-02 a RNF-04, RNF-15

   Cómo se integra (lo hace William al ensamblar):
   - Pegar este archivo en el <script> final de index.html, reemplazando la función vacía bloqueA_render().
   - Todo lo que se pinta va dentro de #bloqueA_cuenta-root.
   - Todas las funciones y constantes empiezan con bloqueA_ / BLOQUEA_ (regla de prefijos).
   - No crea su propio localStorage: lee y escribe DEUNA_STATE y llama a saveState(); renderAllBlocks();

   Campos que este bloque agrega a DEUNA_STATE.usuarios[rol] (los demás bloques pueden leerlos):
     estado        "pendiente" | "verificada" | "rechazada" | "suspendida"   (RF-04)
     completados   número de servicios completados                           (RF-30, lo suma el Bloque D)
     medioCobro    texto con el CBU / alias / cuenta de MP ("" si no tiene)  (RF-06, RN-14)
     cobro         { metodo, cbu, alias, cuenta, titular, cuil }             (detalle del medio de cobro)
     dni           { enviado, enviadoEn }  -> NUNCA se guarda la foto        (RF-45)
     motivoRechazo, auditoria { por, fecha }
     terminos      { mayor18, acepto, accesoChats, fecha }                   (RF-44)
     compartir     { nombre, bio, foto, zona }                               (RF-05)
   ============================================================================= */

const BLOQUEA_ROOT_ID = "bloqueA_cuenta-root";
/* Muestra, en la pantalla de DNI, botones para simular la decisión del administrador.
   Poner en false cuando el panel de DNI del Bloque E (William) ya funcione. */
const BLOQUEA_MODO_PRUEBA = false;
const BLOQUEA_COMISION = 0.2; // RN-12: 80% oferente / 20% plataforma
const BLOQUEA_ZONAS = [
  "Capital, Mendoza", "Godoy Cruz, Mendoza", "Guaymallén, Mendoza", "Las Heras, Mendoza",
  "Maipú, Mendoza", "Luján de Cuyo, Mendoza", "Lavalle, Mendoza"
];

/* Datos de ejemplo que se completan solo si faltan (no pisan lo que ya exista) */
const BLOQUEA_SEMILLAS = {
  solicitante: {
    email: "lucia@ejemplo.com", alias: "lucia_mza", zona: "Godoy Cruz, Mendoza", miembroDesde: "Hace 8 meses",
    bio: "Diseñadora gráfica y apasionada por la fotografía de eventos y vinos en Mendoza. Responsable, puntual y con movilidad propia para traslados y mandados urgentes.",
    cuil: "27-39182471-4"
  },
  oferente: {
    email: "tomas@ejemplo.com", alias: "tomas_mza", zona: "Guaymallén, Mendoza", miembroDesde: "Hace 5 meses",
    bio: "Acompañante de cine y probador de comidas raras. Puntual, con buena onda y mucho aguante para el picante.",
    cuil: "20-33445566-7"
  },
  administrador: { email: "admin@deunaapp.com", alias: "admin_deuna", zona: "Mendoza", miembroDesde: "Desde el inicio", bio: "", cuil: "" },
  cuenta_nueva: { email: "", alias: "", zona: "Capital, Mendoza", miembroDesde: "", bio: "", cuil: "" }
};

const BLOQUEA_ESTADOS = {
  pendiente:  { label: "Pendiente",     icon: "hourglass_empty", pill: "bg-primary text-on-primary shadow-md ring-2 ring-primary-fixed" },
  verificada: { label: "Verificada ✓",  icon: "verified",        pill: "bg-tertiary-container text-on-tertiary shadow-md ring-2 ring-tertiary-fixed" },
  rechazada:  { label: "Rechazada ✕",   icon: "error",           pill: "bg-secondary text-on-secondary shadow-md ring-2 ring-secondary-fixed" },
  suspendida: { label: "Suspendida ⊘",  icon: "block",           pill: "bg-inverse-surface text-inverse-on-surface shadow-md ring-2 ring-outline-variant" }
};

/* Estado de la interfaz (solo en memoria: no se guarda, así las fotos del DNI nunca se persisten) */
const bloqueA_ui = {
  pantalla: null,      // "auth" | "perfil" | "dni" | "cobro" | "admin"
  tab: null,           // "login" | "register"
  vista: "propia",     // "propia" | "publica" (vista previa del perfil)
  modal: null,         // "terminos" | "privacidad" | "guia" | "faq" | "editar" | "seguridad"
  verClave: false,
  form: {},
  errores: {},
  fotos: { frente: null, dorso: null },
  lastRole: null,
  probando: false
};

/* ------------------------------- Utilidades ------------------------------- */
const bloqueA_esc = (s) => String(s == null ? "" : s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const bloqueA_ic = (n, s = 20, c = "") => `<span class="material-symbols-outlined text-[${s}px] ${c}" aria-hidden="true">${n}</span>`;
const bloqueA_icF = (n, s = 20, c = "") => `<span class="material-symbols-outlined bloqueA-fill text-[${s}px] ${c}" aria-hidden="true">${n}</span>`;
const bloqueA_money = (n) => "$" + Number(n).toLocaleString("es-AR");
const bloqueA_pad = (n) => String(n).padStart(2, "0");
function bloqueA_ahora() {
  const d = new Date();
  return `${bloqueA_pad(d.getDate())}/${bloqueA_pad(d.getMonth() + 1)}/${d.getFullYear()} ${bloqueA_pad(d.getHours())}:${bloqueA_pad(d.getMinutes())}`;
}
/* Hash simple solo para no guardar la clave en texto plano en el navegador (es una demo, no es seguridad real) */
function bloqueA_hash(s) {
  let h = 5381;
  const t = "deuna::" + s;
  for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0;
  return "h" + (h >>> 0).toString(36);
}
function bloqueA_toast(msg) { if (typeof showToast === "function") showToast(msg); }
function bloqueA_user() { return DEUNA_STATE.usuarios[DEUNA_STATE.currentRole]; }
function bloqueA_enmascarar(txt) {
  const t = String(txt || "");
  return /^\d{22}$/.test(t) ? "•••• " + t.slice(-4) : t.length > 6 ? t.slice(0, 3) + "•••" + t.slice(-3) : t;
}
function bloqueA_nombreDesde(ident) {
  const base = ident.split("@")[0].replace(/[._-]+/g, " ").trim();
  return base.split(" ").filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join(" ") || "Usuario nuevo";
}
function bloqueA_iniciales(nombre) {
  return String(nombre || "?").split(" ").filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
}
function bloqueA_inferirCobro(txt, titular, cuil) {
  const t = String(txt || "").trim();
  const base = { metodo: "cbu", cbu: "", alias: "", cuenta: "", titular, cuil: cuil || "" };
  if (!t) return base;
  if (/^\d{22}$/.test(t)) base.cbu = t;
  else if (/mp$/i.test(t) || /mercado/i.test(t)) { base.metodo = "mp"; base.cuenta = t; }
  else { base.metodo = "alias"; base.alias = t; }
  return base;
}

/* Completa datos faltantes de cada usuario (migración suave, sin pisar nada) */
function bloqueA_ensure() {
  Object.keys(DEUNA_STATE.usuarios).forEach((rol) => {
    const u = DEUNA_STATE.usuarios[rol];
    const s = BLOQUEA_SEMILLAS[rol] || {};
    if (u.registrado === undefined) u.registrado = rol !== "cuenta_nueva";
    if (u.sesionIniciada === undefined) u.sesionIniciada = u.registrado;
    if (rol === "cuenta_nueva" && !u.registrado && u.email === undefined) { u.mayor18 = false; u.nombre = "Cuenta nueva"; }
    if (u.email === undefined) u.email = s.email || "";
    if (u.alias === undefined) u.alias = s.alias || "";
    if (u.claveHash === undefined && u.registrado) u.claveHash = bloqueA_hash("demo1234");
    if (u.zona === undefined) u.zona = s.zona || "Mendoza";
    if (u.bio === undefined) u.bio = s.bio || "";
    if (u.miembroDesde === undefined) u.miembroDesde = s.miembroDesde || "";
    if (!u.compartir) u.compartir = { nombre: true, bio: true, foto: true, zona: true };
    if (u.foto === undefined) u.foto = "";
    if (!u.modoOperacion) u.modoOperacion = rol === "solicitante" ? "solicitante" : "oferente";
    if (!u.dni) u.dni = { enviado: false, enviadoEn: "" };
    if (u.motivoRechazo === undefined) u.motivoRechazo = "";
    if (!u.terminos) u.terminos = u.registrado ? { mayor18: true, acepto: true, accesoChats: true, fecha: "al registrarte" } : null;
    if (!u.cobro) u.cobro = bloqueA_inferirCobro(u.medioCobro, u.nombre, s.cuil);
    if (u.medioCobro === undefined) u.medioCobro = "";
    if (typeof u.completados !== "number") u.completados = 0;
  });
}

/* -------------------- API pública para el panel de admin (Bloque E) -------------------- */
/* Aprueba, rechaza o suspende una cuenta. Elimina las fotos del DNI (RF-45), guarda auditoría,
   avisa al usuario y registra la acción en historialAdmin (RNF-14).
   Uso: bloqueA_aplicarEstado("cuenta_nueva", "rechazada", "La foto del dorso tiene reflejos") */
function bloqueA_aplicarEstado(rol, estado, motivo, admin) {
  const u = DEUNA_STATE.usuarios[rol];
  if (!u || !BLOQUEA_ESTADOS[estado]) return false;
  bloqueA_ensure();
  const fecha = bloqueA_ahora();
  u.estado = estado;
  if (estado === "verificada" || estado === "rechazada") u.dni = { enviado: false, enviadoEn: "" };
  u.motivoRechazo = estado === "verificada" ? "" : (motivo || "");
  u.auditoria = { por: admin || "Administrador único", fecha };
  const cfg = {
    verificada: ["Cuenta verificada", "Tu DNI fue aprobado y las fotos se eliminaron", "Aprobación DNI"],
    rechazada:  ["Verificación rechazada", motivo || "Volvé a cargar las fotos del DNI", "Rechazo DNI"],
    suspendida: ["Cuenta suspendida", motivo || "Tu cuenta fue suspendida por el administrador", "Suspensión de cuenta"],
    pendiente:  ["Verificación en revisión", "Tu cuenta volvió a pendiente", "Cuenta a pendiente"]
  }[estado];
  const id = Date.now().toString(36);
  DEUNA_STATE.notificaciones.unshift({ id: "n" + id, tipo: "verificacion", titulo: cfg[0], detalle: cfg[1], leida: false, hora: "Ahora", destino: rol });
  if (Array.isArray(DEUNA_STATE.historialAdmin)) {
    DEUNA_STATE.historialAdmin.unshift({ id: "h" + id, accion: cfg[2], objetivo: u.nombre, motivo: motivo || "—", fecha });
  }
  saveState();
  renderAllBlocks();
  return true;
}

/* ------------------------------- Render principal ------------------------------- */
function bloqueA_necesitaAuth(u) { return u.registrado === false || u.sesionIniciada === false; }

function bloqueA_sincronizarRol() {
  const rol = DEUNA_STATE.currentRole;
  if (bloqueA_ui.lastRole === null) { bloqueA_ui.lastRole = rol; return; }
  if (bloqueA_ui.lastRole === rol) return;
  bloqueA_ui.lastRole = rol;
  Object.assign(bloqueA_ui, { pantalla: null, tab: null, vista: "propia", modal: null, form: {}, errores: {} });
  bloqueA_liberarFotos();
  const u = bloqueA_user();
  if (u.registrado !== false && u.sesionIniciada === false) u.sesionIniciada = true; // elegir usuario en el selector = entrar como ese usuario
  if (bloqueA_necesitaAuth(u) && DEUNA_STATE.currentView !== "perfil-admin" && typeof navigateTo === "function") {
    setTimeout(() => navigateTo("perfil-admin"), 0);
  }
}

function bloqueA_render() {
  const root = document.getElementById(BLOQUEA_ROOT_ID);
  if (!root || typeof DEUNA_STATE === "undefined") return;
  bloqueA_ensure();
  bloqueA_sincronizarRol();
  bloqueA_bind(root);
  const u = bloqueA_user();
  let p = bloqueA_ui.pantalla;
  if (DEUNA_STATE.currentRole === "administrador" && !bloqueA_necesitaAuth(u)) p = "admin";
  else if (bloqueA_necesitaAuth(u)) p = "auth";
  else if (!p || p === "auth" || p === "admin") p = "perfil";
  bloqueA_ui.pantalla = p;
  const vistas = { auth: bloqueA_htmlAuth, perfil: bloqueA_htmlPerfil, dni: bloqueA_htmlDni, cobro: bloqueA_htmlCobro, admin: bloqueA_htmlAdmin };
  root.innerHTML = `<div class="flex flex-col w-full pb-4">${vistas[p](u)}</div>${bloqueA_htmlModal(u)}`;
}

function bloqueA_ir(pantalla) {
  bloqueA_ui.pantalla = pantalla;
  bloqueA_ui.errores = {};
  bloqueA_ui.modal = null;
  if (pantalla === "cobro") {
    const u = bloqueA_user();
    bloqueA_ui.form = { metodo: u.cobro.metodo, cbu: u.cobro.cbu, alias: u.cobro.alias, cuenta: u.cobro.cuenta, cuil: u.cobro.cuil };
  } else { bloqueA_ui.form = {}; }
  bloqueA_render();
  window.scrollTo(0, 0);
}

/* ------------------------------- Pantalla 01: Registro / Login ------------------------------- */
function bloqueA_err(campo) {
  const m = bloqueA_ui.errores[campo];
  return m ? `<p class="text-[11px] leading-[14px] font-semibold text-error flex items-center gap-1 px-1" role="alert">${bloqueA_ic("error", 14)}${bloqueA_esc(m)}</p>` : "";
}
function bloqueA_campo(o) {
  const v = bloqueA_ui.form[o.f] || "";
  const tipo = o.password && !bloqueA_ui.verClave ? "password" : "text";
  const bad = bloqueA_ui.errores[o.f] ? 'aria-invalid="true"' : "";
  return `
  <div class="flex flex-col gap-1.5">
    <label class="bloqueA-lmd text-on-surface flex items-center gap-1" for="bloqueA_${o.f}"><span>${o.label}</span><span class="text-secondary font-bold">*</span></label>
    <div class="relative flex items-center">
      ${bloqueA_ic(o.icon, 20, "text-outline absolute left-3 pointer-events-none")}
      <input id="bloqueA_${o.f}" data-f="${o.f}" type="${tipo}" value="${bloqueA_esc(v)}" placeholder="${bloqueA_esc(o.ph)}" autocomplete="${o.ac || "off"}" ${bad}
        class="bloqueA-input w-full h-12 pl-10 ${o.password && o.eye ? "pr-11" : "pr-4"} rounded-xl bg-surface-container-lowest text-on-surface placeholder:text-outline bloqueA-bmd shadow-sm focus:outline-none focus:bg-surface-container-low transition-colors" />
      ${o.password && o.eye ? `<button type="button" data-a="verClave" aria-label="Mostrar u ocultar contraseña" class="absolute right-3 text-outline hover:text-on-surface p-1 flex items-center justify-center">${bloqueA_ic(bloqueA_ui.verClave ? "visibility_off" : "visibility", 20)}</button>` : ""}
    </div>
    ${o.hint ? `<div class="flex items-center gap-1 px-1">${bloqueA_ic("info", 14, "text-tertiary")}<span class="bloqueA-lsm text-on-surface-variant !font-semibold">${o.hint}</span></div>` : ""}
    ${bloqueA_err(o.f)}
  </div>`;
}
function bloqueA_check(f, html, sub) {
  const on = bloqueA_ui.form[f] ? "checked" : "";
  return `
  <div>
    <label class="bloqueA-chk flex items-start gap-3 cursor-pointer select-none">
      <span class="relative shrink-0 mt-0.5 w-5 h-5">
        <input type="checkbox" id="bloqueA_${f}" data-f="${f}" ${on} />
        <span class="box">${bloqueA_ic("check", 16, "text-on-primary")}</span>
      </span>
      <span class="flex flex-col"><span class="bloqueA-bsm text-on-surface">${html}</span>${sub ? `<span class="bloqueA-lsm text-secondary !font-semibold">${sub}</span>` : ""}</span>
    </label>
    ${bloqueA_err(f)}
  </div>`;
}

function bloqueA_htmlAuth(u) {
  const tab = bloqueA_ui.tab || (u.registrado === false ? "register" : "login");
  const reg = tab === "register";
  const tabOn = "bg-primary text-on-primary shadow-sm";
  const tabOff = "text-on-surface-variant hover:text-on-surface";
  return `
  <div class="relative overflow-hidden rounded-xl bg-surface-container-low p-4 shadow-sm mb-4">
    <div class="absolute -right-6 -bottom-6 w-28 h-28 rounded-full bg-primary-fixed opacity-40 blur-xl pointer-events-none"></div>
    <div class="relative z-10 flex flex-col gap-1">
      <div class="inline-flex items-center gap-1.5 self-start px-2.5 py-0.5 rounded-full bg-surface-container-highest text-tertiary">
        ${bloqueA_ic("local_florist", 14)}<span class="bloqueA-lsm">Pedí, conectá y acordá en Mendoza</span>
      </div>
      <h1 class="bloqueA-hmd text-on-surface mt-1">Tu comunidad de favores y servicios de confianza</h1>
      <p class="bloqueA-bsm text-on-surface-variant">Conectate al instante con vecinos y profesionales verificados de Godoy Cruz, Capital, Guaymallén y alrededores.</p>
    </div>
  </div>

  <div class="p-1 rounded-full bg-surface-container flex items-center justify-between mb-6 shadow-inner" role="tablist">
    <button type="button" role="tab" aria-selected="${!reg}" data-a="tab" data-t="login" class="flex-1 py-2 rounded-full bloqueA-llg transition-all flex items-center justify-center gap-1.5 ${reg ? tabOff : tabOn}">${bloqueA_ic("login", 18)}Iniciar sesión</button>
    <button type="button" role="tab" aria-selected="${reg}" data-a="tab" data-t="register" class="flex-1 py-2 rounded-full bloqueA-llg transition-all flex items-center justify-center gap-1.5 ${reg ? tabOn : tabOff}">${bloqueA_ic("person_add", 18)}Crear cuenta</button>
  </div>

  <form data-a-submit="${reg ? "registrar" : "ingresar"}" novalidate class="flex flex-col gap-4">
    ${bloqueA_campo({ f: "ident", label: "Email o Nombre de Usuario", icon: "alternate_email", ph: "ej. lucia@ejemplo.com", ac: "username" })}
    ${bloqueA_campo({ f: "clave", label: "Contraseña", icon: "lock", ph: reg ? "Mínimo 8 caracteres" : "Tu contraseña", password: true, eye: true, ac: reg ? "new-password" : "current-password",
      hint: reg ? "Debe incluir letras, números y al menos 8 caracteres" : "" })}
    ${reg ? bloqueA_campo({ f: "clave2", label: "Repetir contraseña", icon: "lock_reset", ph: "••••••••", password: true, ac: "new-password" }) : ""}
    ${bloqueA_err("general")}

    ${reg ? `
    <div class="flex flex-col gap-3 pt-1">
      ${bloqueA_check("edad", "Declaro ser mayor de 18 años", "Requisito legal obligatorio")}
      ${bloqueA_check("tyc", `Acepto los <button type="button" data-a="modal" data-m="terminos" class="text-primary underline font-medium">Términos y Condiciones</button> y <button type="button" data-a="modal" data-m="privacidad" class="text-primary underline font-medium">Políticas de Privacidad</button>`)}
    </div>
    <div class="rounded-xl bg-surface-container-low p-3.5 shadow-sm flex items-start gap-3">
      <div class="w-8 h-8 rounded-full bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center shrink-0 mt-0.5">${bloqueA_ic("verified_user", 18)}</div>
      <div class="flex flex-col gap-0.5">
        <span class="bloqueA-lmd text-tertiary !font-bold">Nota de privacidad y seguridad</span>
        <p class="bloqueA-bsm text-on-surface-variant leading-relaxed">DeUnaAPP protege tu privacidad. El administrador único <strong class="text-on-surface font-semibold">no lee tus conversaciones privadas</strong>; únicamente accederá al chat en caso de que una de las partes abra un reclamo formal en mediación por garantía retenida.</p>
      </div>
    </div>` : `
    <div class="rounded-xl bg-surface-container-low p-3.5 shadow-sm flex items-start gap-3">
      <div class="w-8 h-8 rounded-full bg-primary-fixed text-primary flex items-center justify-center shrink-0 mt-0.5">${bloqueA_ic("science", 18)}</div>
      <div class="flex flex-col gap-0.5">
        <span class="bloqueA-lmd text-primary !font-bold">Usuarios de demo</span>
        <p class="bloqueA-bsm text-on-surface-variant leading-relaxed">Clave <strong class="text-on-surface">demo1234</strong> · lucia@ejemplo.com (solicitante), tomas@ejemplo.com (oferente), admin@deunaapp.com (administrador).</p>
      </div>
    </div>`}

    <button type="submit" class="w-full h-[52px] px-6 rounded-full bg-primary text-on-primary shadow-md hover:bg-primary-container active:scale-[0.98] transition-all flex items-center justify-center gap-2 bloqueA-llg tracking-wide mt-1">
      <span>${reg ? "Crear mi cuenta" : "Ingresar"}</span>${bloqueA_ic("arrow_forward", 20)}
    </button>
  </form>

  <div class="flex flex-col gap-4 mt-6">
    <div class="flex items-center gap-3">
      <div class="flex-1 h-px bg-surface-container-highest"></div>
      <span class="bloqueA-lsm text-outline uppercase tracking-wider">o continuá con</span>
      <div class="flex-1 h-px bg-surface-container-highest"></div>
    </div>
    <div class="grid grid-cols-2 gap-2">
      <button type="button" data-a="social" data-p="Google" class="h-12 px-4 rounded-xl bg-surface-container-lowest text-on-surface shadow-sm hover:bg-surface-container-low active:scale-95 transition-all flex items-center justify-center gap-2 bloqueA-lmd">
        <svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/></svg>
        <span>Google</span>
      </button>
      <button type="button" data-a="social" data-p="Apple" class="h-12 px-4 rounded-xl bg-surface-container-lowest text-on-surface shadow-sm hover:bg-surface-container-low active:scale-95 transition-all flex items-center justify-center gap-2 bloqueA-lmd">
        <svg class="w-5 h-5 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.75 1.04-1.8 1.01-2.87-.96.04-2.15.64-2.84 1.44-.56.64-.99 1.72-.86 2.76 1.07.08 2.18-.55 2.69-1.33z"/></svg>
        <span>Apple</span>
      </button>
    </div>
    <div class="flex items-center justify-center gap-1.5 text-center mt-1">
      <span class="bloqueA-bsm text-on-surface-variant">${reg ? "¿Ya tenés una cuenta?" : "¿Todavía no tenés cuenta?"}</span>
      <button type="button" data-a="tab" data-t="${reg ? "login" : "register"}" class="bloqueA-llg text-primary underline !font-bold">${reg ? "Iniciar sesión" : "Crear cuenta"}</button>
    </div>
  </div>

  <div class="mt-6 rounded-xl bg-surface-container-lowest p-4 shadow-sm flex items-center gap-3">
    <div class="w-10 h-10 rounded-full bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center shrink-0">${bloqueA_ic("shield_with_heart", 22)}</div>
    <div class="flex flex-col">
      <span class="bloqueA-lmd text-on-surface !font-bold">Garantía de custodia de fondos</span>
      <span class="bloqueA-bsm text-on-surface-variant leading-snug">Protección comunitaria y pagos retenidos hasta tu conformidad en Mendoza.</span>
    </div>
  </div>`;
}

function bloqueA_validarIdent(ident) {
  if (ident.includes("@")) return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(ident) ? "" : "Ingresá un email válido";
  return /^[a-zA-Z0-9._]{3,20}$/.test(ident) ? "" : "El usuario debe tener entre 3 y 20 letras, números, puntos o guiones bajos";
}
function bloqueA_buscarUsuario(ident) {
  const k = ident.trim().toLowerCase();
  return Object.keys(DEUNA_STATE.usuarios).find((rol) => {
    const u = DEUNA_STATE.usuarios[rol];
    return u.registrado && ((u.email && u.email.toLowerCase() === k) || (u.alias && u.alias.toLowerCase() === k));
  });
}

function bloqueA_registrar(esSocial, proveedor) {
  const f = bloqueA_ui.form;
  const e = {};
  let ident = (f.ident || "").trim();
  if (esSocial) {
    ident = proveedor.toLowerCase() + ".demo" + (Date.now() % 1000) + "@ejemplo.com";
  } else {
    const ei = !ident ? "Ingresá tu email o nombre de usuario" : bloqueA_validarIdent(ident);
    if (ei) e.ident = ei;
    else if (bloqueA_buscarUsuario(ident)) e.ident = "Ese email o usuario ya está registrado. Iniciá sesión.";
    const c = f.clave || "";
    if (c.length < 8 || !/[A-Za-z]/.test(c) || !/\d/.test(c)) e.clave = "La contraseña debe tener al menos 8 caracteres, con letras y números";
    if (!e.clave && c !== (f.clave2 || "")) e.clave2 = "Las contraseñas no coinciden";
  }
  if (!f.edad) e.edad = "Tenés que declarar que sos mayor de 18 años para continuar";
  if (!f.tyc) e.tyc = "Tenés que aceptar los Términos y Condiciones y las Políticas de Privacidad";
  bloqueA_ui.errores = e;
  if (Object.keys(e).length) { bloqueA_render(); return; }

  const alias = ident.includes("@") ? ident.split("@")[0].replace(/[^a-zA-Z0-9._]/g, "") : ident;
  const claveHash = esSocial ? bloqueA_hash(Math.random().toString(36)) : bloqueA_hash(f.clave);
  DEUNA_STATE.usuarios.cuenta_nueva = Object.assign({}, DEUNA_STATE.usuarios.cuenta_nueva, {
    nombre: bloqueA_nombreDesde(ident), email: ident.includes("@") ? ident : "", alias, claveHash,
    estado: "pendiente", mayor18: true, registrado: true, sesionIniciada: true, completados: 0, medioCobro: "",
    registradoEn: new Date().toISOString(), miembroDesde: "Se unió hoy", bio: "", foto: "",
    zona: "Capital, Mendoza", modoOperacion: "solicitante", motivoRechazo: "", auditoria: null,
    dni: { enviado: false, enviadoEn: "" },
    terminos: { mayor18: true, acepto: true, accesoChats: true, fecha: bloqueA_ahora() },   // RF-44
    compartir: { nombre: true, bio: true, foto: true, zona: true },
    cobro: { metodo: "cbu", cbu: "", alias: "", cuenta: "", titular: bloqueA_nombreDesde(ident), cuil: "" }
  });
  DEUNA_STATE.currentRole = "cuenta_nueva";
  bloqueA_ui.lastRole = "cuenta_nueva";
  Object.assign(bloqueA_ui, { form: {}, errores: {}, tab: null, pantalla: "dni", vista: "propia" });
  saveState();
  renderAllBlocks();
  window.scrollTo(0, 0);
  bloqueA_toast("Cuenta creada. Ahora cargá las fotos de tu DNI");
}

function bloqueA_ingresar() {
  const f = bloqueA_ui.form;
  const e = {};
  if (!(f.ident || "").trim()) e.ident = "Ingresá tu email o nombre de usuario";
  if (!f.clave) e.clave = "Ingresá tu contraseña";
  if (Object.keys(e).length) { bloqueA_ui.errores = e; bloqueA_render(); return; }
  const rol = bloqueA_buscarUsuario(f.ident);
  if (!rol || DEUNA_STATE.usuarios[rol].claveHash !== bloqueA_hash(f.clave)) {
    bloqueA_ui.errores = { general: "Email, usuario o contraseña incorrectos" };
    bloqueA_render();
    return;
  }
  DEUNA_STATE.usuarios[rol].sesionIniciada = true;
  DEUNA_STATE.currentRole = rol;
  Object.assign(bloqueA_ui, { lastRole: rol, form: {}, errores: {}, tab: null, pantalla: null, vista: "propia" });
  saveState();
  renderAllBlocks();
  window.scrollTo(0, 0);
  bloqueA_toast("Sesión iniciada: " + DEUNA_STATE.usuarios[rol].nombre);
}

/* ------------------------------- Pantalla 02: Carga de DNI y estado ------------------------------- */
function bloqueA_liberarFotos() {
  ["frente", "dorso"].forEach((l) => {
    const f = bloqueA_ui.fotos[l];
    if (f && f.url) { try { URL.revokeObjectURL(f.url); } catch (e) { /* nada */ } }
    bloqueA_ui.fotos[l] = null;
  });
}
function bloqueA_volverPerfil() {
  return `<a href="#" data-a="ir" data-p="perfil" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-high/60 text-primary bloqueA-lmd hover:bg-surface-container-highest transition-colors active:scale-95">${bloqueA_ic("arrow_back", 18)}<span>Volver a Mi Perfil</span></a>`;
}
function bloqueA_zonaFoto(lado, u, enfasis) {
  const foto = bloqueA_ui.fotos[lado];
  const nombre = lado === "frente" ? "frente" : "dorso";
  const tono = enfasis ? "bg-error-container/30 hover:bg-error-container/50" : "bg-surface-container-low hover:bg-surface-container";
  const circ = enfasis ? "bg-secondary-container text-on-secondary-container" : "bg-primary-fixed text-primary";
  const txt = enfasis ? "text-secondary !font-bold" : "text-primary";
  const icono = lado === "frente" ? "add_a_photo" : "camera_enhance";
  const ayuda = lado === "frente" ? "JPG o PNG hasta 10MB" : "Evitá reflejos directos en el código PDF417";
  const contenido = foto
    ? `<img src="${foto.url}" alt="Vista previa de la foto del ${nombre}" class="absolute inset-0 w-full h-full object-cover" />
       <span class="relative z-10 mt-auto mb-2 px-2.5 py-1 rounded-full bg-inverse-surface/80 text-inverse-on-surface bloqueA-lsm flex items-center gap-1">${bloqueA_ic("check_circle", 14)}${bloqueA_esc(foto.nombre)}</span>`
    : `<div class="w-12 h-12 rounded-full ${circ} flex items-center justify-center mb-2 shadow-sm group-active:scale-95 transition-transform">${bloqueA_ic(icono, 26)}</div>
       <span class="bloqueA-lmd ${txt} text-center">Tocar para subir foto nítida del ${nombre}</span>
       <span class="bloqueA-bsm text-on-surface-variant text-center mt-0.5">${ayuda}</span>`;
  return `
    <label class="group cursor-pointer flex flex-col items-center justify-center p-6 rounded-xl ${tono} transition-colors relative overflow-hidden min-h-[148px]">
      <input type="file" accept="image/png, image/jpeg" data-a-file="${lado}" aria-label="Cargar foto del ${nombre} del documento" class="sr-only" />
      ${contenido}
    </label>
    ${bloqueA_err(lado)}`;
}

function bloqueA_htmlDni(u) {
  const est = u.estado;
  const rech = est === "rechazada";
  const puedeCargar = (est === "pendiente" && !u.dni.enviado) || rech;
  const pills = Object.keys(BLOQUEA_ESTADOS).map((k) => {
    const m = BLOQUEA_ESTADOS[k];
    const on = k === est;
    return `<div class="flex items-center gap-1.5 ${on ? "px-3.5 " + m.pill : "px-3 bg-surface-container-high text-on-surface-variant opacity-70"} py-1.5 rounded-full shrink-0" ${on ? 'aria-current="true"' : ""}>
      ${on ? bloqueA_icF(m.icon, 16) : bloqueA_ic(m.icon, 16)}<span class="bloqueA-lmd ${on ? "!font-bold" : ""}">${m.label}</span></div>`;
  }).join("");

  let alerta = "";
  const aud = u.auditoria ? `<div class="flex items-center gap-2 pt-2 px-3 py-2 rounded-lg bg-secondary-fixed/40 text-on-secondary-fixed-variant">${bloqueA_ic("verified_user", 18)}<span class="bloqueA-lsm">Auditado el ${bloqueA_esc(u.auditoria.fecha)} por ${bloqueA_esc(u.auditoria.por)}</span></div>` : "";
  if (rech) {
    alerta = `
    <div class="bg-error-container text-on-error-container rounded-xl p-4 shadow-sm flex flex-col gap-2 relative overflow-hidden">
      <div class="flex items-start gap-2">
        <div class="w-10 h-10 rounded-full bg-secondary text-on-secondary flex items-center justify-center shrink-0 shadow-sm mt-0.5">${bloqueA_ic("report", 22)}</div>
        <div class="flex flex-col gap-1 min-w-0">
          <div class="flex items-center justify-between gap-1 flex-wrap">
            <span class="bloqueA-hsm text-on-error-container">Estado: Verificación Rechazada</span>
            <span class="bloqueA-lsm px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed">Acción requerida</span>
          </div>
          <p class="bloqueA-bsm text-on-error-container mt-1"><strong class="bloqueA-llg block">Motivo del rechazo:</strong>${bloqueA_esc(u.motivoRechazo || "No se pudo comprobar tu identidad con las fotos enviadas.")} Por favor cargá fotos nítidas, con luz natural y sin flash.</p>
        </div>
      </div>${aud}
    </div>`;
  } else if (est === "pendiente") {
    alerta = `
    <div class="bg-primary-fixed text-on-primary-fixed rounded-xl p-4 shadow-sm flex items-start gap-3">
      <div class="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 mt-0.5">${bloqueA_ic(u.dni.enviado ? "hourglass_top" : "upload_file", 22)}</div>
      <div class="flex flex-col gap-1 min-w-0">
        <span class="bloqueA-hsm">${u.dni.enviado ? "Estamos revisando tu DNI" : "Falta cargar tus fotos"}</span>
        <p class="bloqueA-bsm">${u.dni.enviado
          ? `Recibimos tus fotos el ${bloqueA_esc(u.dni.enviadoEn)}. El administrador responde en un plazo máximo de 24 horas. Mientras tanto podés explorar, pero no publicar, mandar ofertas ni aceptar contrataciones.`
          : "Subí el frente y el dorso de tu DNI para verificar que sos mayor de 18 años. Hasta entonces podés explorar, pero no publicar, mandar ofertas ni aceptar contrataciones."}</p>
      </div>
    </div>`;
  } else if (est === "verificada") {
    alerta = `
    <div class="bg-tertiary-fixed text-on-tertiary-fixed rounded-xl p-4 shadow-sm flex flex-col gap-2">
      <div class="flex items-start gap-3">
        <div class="w-10 h-10 rounded-full bg-tertiary-container text-on-tertiary flex items-center justify-center shrink-0 mt-0.5">${bloqueA_icF("verified", 22)}</div>
        <div class="flex flex-col gap-1 min-w-0"><span class="bloqueA-hsm">Identidad verificada</span>
          <p class="bloqueA-bsm">Ya podés publicar, mandar ofertas y aceptar contrataciones. Las fotos de tu DNI se eliminaron y solo conservamos el estado de verificación.</p></div>
      </div>${u.auditoria ? `<div class="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-container-lowest/60">${bloqueA_ic("verified_user", 18)}<span class="bloqueA-lsm">Auditado el ${bloqueA_esc(u.auditoria.fecha)} por ${bloqueA_esc(u.auditoria.por)}</span></div>` : ""}
    </div>`;
  } else {
    alerta = `
    <div class="bg-error-container text-on-error-container rounded-xl p-4 shadow-sm flex flex-col gap-2">
      <div class="flex items-start gap-3">
        <div class="w-10 h-10 rounded-full bg-secondary text-on-secondary flex items-center justify-center shrink-0 mt-0.5">${bloqueA_ic("block", 22)}</div>
        <div class="flex flex-col gap-1 min-w-0"><span class="bloqueA-hsm">Cuenta suspendida</span>
          <p class="bloqueA-bsm">Tu cuenta no está habilitada para operar${u.motivoRechazo ? ": " + bloqueA_esc(u.motivoRechazo) : "."} Si creés que es un error, contactá a soporte.</p></div>
      </div>${aud}
    </div>`;
  }

  const completo = bloqueA_ui.fotos.frente && bloqueA_ui.fotos.dorso;
  const carga = puedeCargar ? `
    <div class="flex flex-col gap-4">
      <div class="flex items-center justify-between">
        <h2 class="bloqueA-hsm text-on-surface">${rech ? "Subí tus fotos actualizadas" : "Subí las fotos de tu DNI"}</h2>
        <span class="bloqueA-lsm text-tertiary !font-bold">2 archivos requeridos</span>
      </div>
      <div class="bg-surface-container-lowest rounded-xl shadow-md p-4 flex flex-col gap-2">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-1">${bloqueA_ic("badge", 20, "text-primary")}<span class="bloqueA-llg text-on-surface">Foto del Frente del DNI</span></div>
          <span class="bloqueA-lsm px-2.5 py-0.5 rounded-full bg-surface-container text-tertiary text-center">Sin flash · Bordes visibles</span>
        </div>
        ${bloqueA_zonaFoto("frente", u, false)}
        <div class="flex items-center justify-between gap-1 pt-1">
          <div class="flex items-center gap-2 text-on-surface-variant">${bloqueA_ic(rech ? "delete_forever" : "lock", 16)}<span class="bloqueA-lsm">${rech ? "Las fotos anteriores se eliminaron por seguridad" : "La foto no se guarda: solo se usa para la revisión"}</span></div>
          ${bloqueA_ui.fotos.frente ? `<button type="button" data-a="quitarFoto" data-l="frente" class="bloqueA-lsm text-secondary hover:underline">Reemplazar</button>` : ""}
        </div>
      </div>
      <div class="bg-surface-container-lowest rounded-xl shadow-md p-4 flex flex-col gap-2">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-1">${bloqueA_ic("qr_code_scanner", 20, "text-secondary")}<span class="bloqueA-llg text-on-surface">Foto del Dorso del DNI</span></div>
          <span class="bloqueA-lsm px-2.5 py-0.5 rounded-full ${rech ? "bg-error-container text-on-error-container !font-bold" : "bg-surface-container text-tertiary"} text-center">Código de barras legible</span>
        </div>
        ${bloqueA_zonaFoto("dorso", u, rech)}
        <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-surface-container-low text-on-surface-variant">
          <div class="flex items-center gap-2">${bloqueA_ic("wb_incandescent", 16, "text-secondary")}<span class="bloqueA-lsm">Consejo: apoyalo en una mesa mate y apagá la luz flash del celular.</span></div>
          ${bloqueA_ui.fotos.dorso ? `<button type="button" data-a="quitarFoto" data-l="dorso" class="bloqueA-lsm text-secondary hover:underline shrink-0">Reemplazar</button>` : ""}
        </div>
      </div>
    </div>
    <div class="flex flex-col gap-1 mt-2">
      <button type="button" data-a="enviarDni" class="w-full py-3.5 px-6 rounded-xl bg-primary text-on-primary bloqueA-llg shadow-lg active:scale-[0.98] transition-all flex items-center justify-center gap-2 ${completo ? "" : "opacity-60"}" ${completo ? "" : 'aria-disabled="true"'}>
        ${bloqueA_ic("upload_file", 20)}<span>${rech ? "Volver a cargar fotos del DNI" : "Enviar fotos para verificación"}</span>
      </button>
      ${bloqueA_err("general")}
      <div class="flex items-center justify-between gap-1 pt-1">
        <button type="button" data-a="modal" data-m="guia" class="flex-1 py-2.5 px-3 rounded-lg bg-surface-container-low text-primary bloqueA-lmd hover:bg-surface-container transition-colors flex items-center justify-center gap-1.5">${bloqueA_ic("lightbulb", 16)}<span>Guía de captura</span></button>
        <button type="button" data-a="soporte" class="flex-1 py-2.5 px-3 rounded-lg bg-surface-container-low text-on-surface-variant bloqueA-lmd hover:bg-surface-container transition-colors flex items-center justify-center gap-1.5 ml-1">${bloqueA_ic("support_agent", 16)}<span>Contactar soporte</span></button>
      </div>
    </div>` : "";

  const prueba = BLOQUEA_MODO_PRUEBA && est === "pendiente" && u.dni.enviado ? `
    <div class="rounded-xl border-2 border-dashed border-outline-variant p-4 flex flex-col gap-2">
      <span class="bloqueA-llg text-on-surface flex items-center gap-1.5">${bloqueA_ic("science", 18, "text-primary")}Solo demo: simular la revisión del administrador</span>
      <p class="bloqueA-bsm text-on-surface-variant">Usa la misma lógica que el panel de DNI del administrador. Se elimina cuando el Bloque E esté ensamblado.</p>
      <div class="grid grid-cols-3 gap-2">
        <button type="button" data-a="demoEstado" data-e="verificada" class="py-2 rounded-lg bg-tertiary-container text-on-tertiary bloqueA-lmd">Aprobar</button>
        <button type="button" data-a="demoEstado" data-e="rechazada" class="py-2 rounded-lg bg-secondary text-on-secondary bloqueA-lmd">Rechazar</button>
        <button type="button" data-a="demoEstado" data-e="suspendida" class="py-2 rounded-lg bg-inverse-surface text-inverse-on-surface bloqueA-lmd">Suspender</button>
      </div>
    </div>` : "";

  return `
  <div class="flex flex-col gap-4">
    <div class="flex items-center justify-between">${bloqueA_volverPerfil()}<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container text-on-surface-variant bloqueA-lsm"><span class="w-1.5 h-1.5 rounded-full bg-secondary-container"></span>Mendoza Segura</span></div>
    <div class="flex flex-col gap-1">
      <div class="flex items-center gap-1"><div class="w-2.5 h-2.5 rounded-full bg-secondary"></div><span class="bloqueA-lsm uppercase tracking-wider text-secondary">Seguridad y Comunidad</span></div>
      <h1 class="bloqueA-hxl text-on-surface">Verificación de Identidad (DNI)</h1>
      <p class="bloqueA-bmd text-on-surface-variant">Validación requerida para publicar favores y acordar tratos de forma segura en Mendoza.</p>
    </div>
    <div class="flex flex-col gap-1">
      <span class="bloqueA-lsm text-on-surface-variant uppercase tracking-wider">Estados del trámite</span>
      <div class="flex items-center gap-2 overflow-x-auto pb-1 bloqueA-noscroll">${pills}</div>
    </div>
    ${alerta}
    <div class="bg-surface-container-low rounded-xl p-3 flex items-center gap-2 text-on-surface-variant shadow-sm">
      <div class="w-8 h-8 rounded-full bg-surface-container-highest text-primary flex items-center justify-center shrink-0">${bloqueA_ic("visibility", 18)}</div>
      <p class="bloqueA-bsm min-w-0"><span class="bloqueA-lmd text-on-surface">Sin biometría invasiva:</span> Solo requerimos fotos legibles de tu documento físico nacional. No te pediremos selfies ni escaneo facial.</p>
    </div>
    ${carga}
    ${prueba}
    <div class="bg-surface-container rounded-xl p-4 flex gap-2 items-start text-on-surface-variant shadow-sm mt-1">
      <div class="w-8 h-8 rounded-full bg-surface-container-highest text-tertiary flex items-center justify-center shrink-0 mt-0.5">${bloqueA_icF("security", 20)}</div>
      <div class="flex flex-col gap-1 min-w-0">
        <div class="flex items-center gap-1.5 flex-wrap"><span class="bloqueA-lmd text-tertiary uppercase tracking-wider !font-bold">Protección de Datos Personales</span><span class="bloqueA-lsm px-1.5 py-0.5 rounded bg-tertiary-fixed text-on-tertiary-fixed">Ley 25.326</span></div>
        <p class="bloqueA-bsm text-on-surface-variant leading-relaxed">Las imágenes enviadas se usan exclusivamente para validar tu identidad y se eliminan de inmediato, una vez que el Administrador único aprueba o rechaza la verificación. Solo se conserva el estado de la verificación.</p>
      </div>
    </div>
  </div>`;
}

function bloqueA_cargarFoto(lado, file) {
  if (!file) return;
  const okTipo = /^image\/(png|jpeg)$/.test(file.type);
  if (!okTipo || file.size > 10 * 1024 * 1024) {
    bloqueA_ui.errores[lado] = !okTipo ? "El archivo debe ser JPG o PNG" : "La foto supera los 10 MB";
    bloqueA_render();
    return;
  }
  const previa = bloqueA_ui.fotos[lado];
  if (previa && previa.url) URL.revokeObjectURL(previa.url);
  bloqueA_ui.fotos[lado] = { url: URL.createObjectURL(file), nombre: file.name };
  delete bloqueA_ui.errores[lado];
  delete bloqueA_ui.errores.general;
  bloqueA_render();
}
function bloqueA_enviarDni() {
  const u = bloqueA_user();
  if (u.estado === "suspendida") return;
  if (!bloqueA_ui.fotos.frente || !bloqueA_ui.fotos.dorso) {
    bloqueA_ui.errores = {};
    if (!bloqueA_ui.fotos.frente) bloqueA_ui.errores.frente = "Falta la foto del frente";
    if (!bloqueA_ui.fotos.dorso) bloqueA_ui.errores.dorso = "Falta la foto del dorso";
    bloqueA_ui.errores.general = "Cargá las dos fotos para enviar la verificación";
    bloqueA_render();
    return;
  }
  bloqueA_liberarFotos(); // RF-45: la foto no se guarda en ningún lado
  u.estado = "pendiente";                       // DNI rechazado + nueva carga => vuelve a pendiente
  u.dni = { enviado: true, enviadoEn: bloqueA_ahora() };
  u.motivoRechazo = "";
  u.auditoria = null;
  DEUNA_STATE.notificaciones.unshift({ id: "n" + Date.now().toString(36), tipo: "verificacion", titulo: "DNI pendiente de revisión", detalle: u.nombre + " envió las fotos de su DNI", leida: false, hora: "Ahora", destino: "administrador" });
  bloqueA_ui.errores = {};
  saveState();
  renderAllBlocks();
  window.scrollTo(0, 0);
  bloqueA_toast("Fotos enviadas. El administrador responde en hasta 24 h");
}

/* ------------------------------- Pantalla 03: Perfil único ------------------------------- */
function bloqueA_chipEstado(est) {
  const m = {
    verificada: ["shield_person", "Identidad verificada", "bg-surface-container text-tertiary"],
    pendiente:  ["hourglass_empty", "Verificación pendiente", "bg-primary-fixed text-on-primary-fixed"],
    rechazada:  ["error", "Verificación rechazada", "bg-error-container text-on-error-container"],
    suspendida: ["block", "Cuenta suspendida", "bg-inverse-surface text-inverse-on-surface"]
  }[est];
  return `<div class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${m[2]} bloqueA-lsm !font-bold">${bloqueA_ic(m[0], 14)}<span>${m[1]}</span></div>`;
}
function bloqueA_publicacionesPropias(u) {
  return (DEUNA_STATE.publicaciones || []).filter((p) => p.autorId === u.id && p.estado === "publicada");
}
function bloqueA_resumenCobro(u) {
  const c = u.cobro;
  if (!u.medioCobro) return { chip: "Sin configurar", chipCls: "bg-error-container text-on-error-container", sub: "Necesitás un medio de cobro para recibir tu 80%" };
  const nom = { cbu: "CBU vinculado", alias: "Alias vinculado", mp: "Mercado Pago vinculado" }[c.metodo];
  return { chip: nom, chipCls: "bg-surface-container text-tertiary", sub: bloqueA_enmascarar(u.medioCobro) + " · dato privado" };
}

function bloqueA_atajo(icono, icoCls, titulo, chip, chipCls, sub, accion, extra) {
  return `
  <a href="#" data-a="${accion}" ${extra || ""} class="bg-surface-container-lowest hover:bg-surface-container-low active:scale-[0.99] transition-all rounded-2xl p-4 flex items-center justify-between shadow-sm">
    <div class="flex items-center gap-4 min-w-0">
      <div class="w-10 h-10 rounded-xl ${icoCls} flex items-center justify-center shrink-0">${bloqueA_ic(icono, 22)}</div>
      <div class="min-w-0">
        <div class="flex items-center gap-2 flex-wrap"><span class="bloqueA-llg !font-bold text-on-surface">${titulo}</span>${chip ? `<span class="px-2 py-0.5 rounded-full ${chipCls} bloqueA-lsm !font-semibold">${chip}</span>` : ""}</div>
        <p class="bloqueA-bsm text-on-surface-variant">${sub}</p>
      </div>
    </div>${bloqueA_ic("chevron_right", 20, "text-outline shrink-0 ml-2")}
  </a>`;
}

function bloqueA_htmlPerfil(u) {
  const pub = bloqueA_ui.vista === "publica";
  const cmp = u.compartir;
  const verNombre = !pub || cmp.nombre;
  const nombreMostrado = verNombre ? u.nombre : "@" + u.alias;
  const mostrarFoto = u.foto && (!pub || cmp.foto);
  const avatar = mostrarFoto
    ? `<img src="${u.foto}" alt="Foto de perfil de ${bloqueA_esc(u.nombre)}" class="w-full h-full object-cover" />`
    : `<div class="w-full h-full bg-gradient-to-br from-primary to-secondary-container flex items-center justify-center text-on-primary bloqueA-hlg !font-extrabold">${bloqueA_esc(bloqueA_iniciales(u.nombre))}</div>`;
  const publicadas = bloqueA_publicacionesPropias(u);
  const cob = bloqueA_resumenCobro(u);
  const miembro = u.registradoEn ? "Se unió hoy" : u.miembroDesde;
  const estTxt = { verificada: ["Validado ✓", "DNI aprobado · fotos eliminadas"], pendiente: ["Pendiente", u.dni.enviado ? "Revisión en curso (hasta 24 h)" : "Falta cargar las fotos del DNI"], rechazada: ["Rechazada", "Volvé a cargar las fotos"], suspendida: ["Suspendida", "Cuenta no habilitada para operar"] }[u.estado];
  const esOfe = u.modoOperacion === "oferente";

  const aviso = !pub && u.estado !== "verificada" ? `
    <div class="${u.estado === "pendiente" ? "bg-primary-fixed text-on-primary-fixed" : "bg-error-container text-on-error-container"} rounded-2xl p-4 mb-4 flex items-start gap-3 shadow-sm">
      <div class="w-9 h-9 rounded-xl bg-surface-container-lowest/60 flex items-center justify-center shrink-0">${bloqueA_ic(u.estado === "pendiente" ? "hourglass_empty" : u.estado === "rechazada" ? "error" : "block", 20)}</div>
      <div class="flex-1 min-w-0">
        <span class="bloqueA-llg !font-bold block">${{ pendiente: "Cuenta pendiente de verificación", rechazada: "Verificación rechazada", suspendida: "Cuenta suspendida" }[u.estado]}</span>
        <p class="bloqueA-bsm mt-0.5">${u.estado === "suspendida" ? "No podés operar. Contactá a soporte." : "Podés explorar, pero para publicar, mandar ofertas o aceptar contrataciones necesitás verificar tu DNI."}</p>
        ${u.estado !== "suspendida" ? `<button type="button" data-a="ir" data-p="dni" class="mt-2 px-3 py-1.5 rounded-full bg-primary text-on-primary bloqueA-lmd inline-flex items-center gap-1">${bloqueA_ic("badge", 16)}${u.estado === "rechazada" ? "Volver a cargar el DNI" : u.dni.enviado ? "Ver estado" : "Cargar mi DNI"}</button>` : ""}
      </div>
    </div>` : "";

  const modoCard = !pub ? `
    <div class="bg-surface-container-lowest rounded-2xl p-4 mb-4 shadow-sm flex flex-col gap-2">
      <div class="flex items-center justify-between">
        <span class="bloqueA-lsm text-outline uppercase tracking-wider !font-bold">Modo de Operación Actual</span>
        <span class="bloqueA-lsm text-tertiary-container bg-surface-container-high px-2 py-0.5 rounded-full flex items-center gap-1"><span class="w-1.5 h-1.5 rounded-full bg-tertiary-container"></span> En vivo</span>
      </div>
      <div class="grid grid-cols-2 gap-2 bg-surface-container-low p-1 rounded-xl" role="group" aria-label="Modo de operación">
        <button type="button" data-a="modo" data-m="oferente" aria-pressed="${esOfe}" class="py-2.5 px-3 rounded-lg bloqueA-lmd flex items-center justify-center gap-1.5 transition-all ${esOfe ? "bg-surface-container-lowest text-primary shadow-sm !font-bold" : "text-on-surface-variant hover:text-on-surface"}">${bloqueA_ic("handyman", 18, esOfe ? "text-primary" : "")}<span>Oferente</span></button>
        <button type="button" data-a="modo" data-m="solicitante" aria-pressed="${!esOfe}" class="py-2.5 px-3 rounded-lg bloqueA-lmd flex items-center justify-center gap-1.5 transition-all ${!esOfe ? "bg-surface-container-lowest text-primary shadow-sm !font-bold" : "text-on-surface-variant hover:text-on-surface"}">${bloqueA_ic("shopping_bag", 18, !esOfe ? "text-primary" : "")}<span>Solicitante</span></button>
      </div>
      <p class="bloqueA-bsm text-outline flex items-center gap-1.5 pt-0.5">${bloqueA_ic("swap_horiz", 16, "text-tertiary")}<span>${esOfe ? "Como oferente prestás servicios y cobrás el 80% del monto acordado." : "Como solicitante pedís servicios y pagás el monto acordado."} Es la misma cuenta y el mismo perfil.</span></p>
      ${esOfe && !u.medioCobro ? `<button type="button" data-a="ir" data-p="cobro" class="self-start px-3 py-1.5 rounded-full bg-error-container text-on-error-container bloqueA-lmd flex items-center gap-1">${bloqueA_ic("account_balance_wallet", 16)}Configurar medio de cobro</button>` : ""}
    </div>` : "";

  const stats = `
    <div class="grid grid-cols-3 gap-2.5 mb-4">
      <div class="bg-surface-container-lowest rounded-2xl p-2 py-3 flex flex-col items-center text-center shadow-sm">
        <div class="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-1.5">${bloqueA_ic("verified", 18)}</div>
        <span class="bloqueA-hlg !font-extrabold text-on-surface" id="bloqueA_completados">${u.completados}</span>
        <span class="bloqueA-lsm text-on-surface-variant mt-0.5 leading-tight !font-semibold">Servicios completados</span>
      </div>
      <div class="bg-surface-container-lowest rounded-2xl p-2 py-3 flex flex-col items-center text-center shadow-sm">
        <div class="w-8 h-8 rounded-full bg-secondary-container/10 text-secondary-container flex items-center justify-center mb-1.5">${bloqueA_ic("campaign", 18)}</div>
        <span class="bloqueA-hlg !font-extrabold text-on-surface">${publicadas.length}</span>
        <span class="bloqueA-lsm text-on-surface-variant mt-0.5 leading-tight !font-semibold">Publicaciones activas</span>
      </div>
      <div class="bg-surface-container-lowest rounded-2xl p-2 py-3 flex flex-col items-center text-center shadow-sm">
        <div class="w-8 h-8 rounded-full bg-tertiary-container/10 text-tertiary-container flex items-center justify-center mb-1.5">${bloqueA_ic(BLOQUEA_ESTADOS[u.estado].icon, 18)}</div>
        <span class="bloqueA-hsm !font-extrabold text-tertiary capitalize mt-1">${u.estado}</span>
        <span class="bloqueA-lsm text-on-surface-variant mt-0.5 leading-tight !font-semibold">Verificación</span>
      </div>
    </div>`;

  const tags = [];
  if (!pub || cmp.zona) tags.push(`🍷 ${bloqueA_esc(u.zona.split(",")[0])}`);
  if (u.estado === "verificada") tags.push("🔞 Mayor de 18 verificado");
  tags.push(esOfe ? "🛠️ Ofrece servicios" : "🙋 Pide servicios");

  const serviciosPub = pub ? `
    <div class="flex flex-col gap-2 mb-4">
      <div class="flex items-center justify-between px-1">
        <span class="bloqueA-lsm uppercase !font-bold text-outline">Servicios activos de ${bloqueA_esc(nombreMostrado.split(" ")[0])}</span>
        <span class="bloqueA-lsm text-secondary-container !font-semibold">${publicadas.length} disponible${publicadas.length === 1 ? "" : "s"}</span>
      </div>
      ${publicadas.length ? publicadas.filter((p) => !p.adultos).map((p) => `
      <div class="bg-surface-container-lowest rounded-2xl p-4 shadow-sm flex flex-col gap-1">
        <div class="flex items-start justify-between gap-2">
          <div><span class="px-2 py-0.5 rounded-md bg-primary/10 text-primary bloqueA-lsm !font-bold">${bloqueA_esc(p.categoria)}</span>
            <h3 class="bloqueA-hsm text-on-surface mt-1">${bloqueA_esc(p.titulo)}</h3></div>
          <span class="bloqueA-hsm text-tertiary shrink-0">${bloqueA_money(p.precio)}</span>
        </div>
        <p class="bloqueA-bsm text-on-surface-variant">${bloqueA_esc(p.descripcion)}</p>
        <div class="flex items-center justify-between pt-2">
          <span class="bloqueA-lsm text-outline flex items-center gap-1">${bloqueA_ic("schedule", 16)}${bloqueA_esc(p.disponibilidad)}</span>
          <button type="button" data-a="soloVista" class="px-4 py-2 rounded-xl bg-primary text-on-primary bloqueA-lsm flex items-center gap-1 active:scale-95 transition-transform"><span>Pedir DeUna</span>${bloqueA_ic("bolt", 16)}</button>
        </div>
      </div>`).join("") : `<div class="bg-surface-container-lowest rounded-2xl p-4 shadow-sm bloqueA-bsm text-on-surface-variant">Todavía no hay servicios publicados.</div>`}
    </div>` : "";

  const atajos = !pub ? `
    <div class="flex flex-col gap-1">
      <span class="bloqueA-lsm uppercase !font-bold text-outline px-1 mb-1">Ajustes &amp; Gestión de Cuenta</span>
      ${bloqueA_atajo("account_balance_wallet", "bg-primary/10 text-primary", "Medios de Cobro &amp; Pago", cob.chip, cob.chipCls, cob.sub, "ir", 'data-p="cobro"')}
      ${bloqueA_atajo("campaign", "bg-secondary-container/10 text-secondary-container", "Mis Publicaciones", publicadas.length + " activa" + (publicadas.length === 1 ? "" : "s"), "bg-secondary-container/15 text-secondary-container", publicadas.length ? bloqueA_esc(publicadas.map((p) => p.titulo).join(" · ")) : "Todavía no publicaste nada", "nav", 'data-v="publicar"')}
      ${bloqueA_atajo("history", "bg-surface-container-high text-on-surface-variant", "Historial de Tratos y DeUnas", "", "", u.completados + " servicio" + (u.completados === 1 ? "" : "s") + " completado" + (u.completados === 1 ? "" : "s") + " · comprobantes", "nav", 'data-v="ofertas"')}
      ${bloqueA_atajo("badge", "bg-tertiary-container/10 text-tertiary-container", "Verificación de Identidad", estTxt[0], "bg-surface-container text-tertiary", estTxt[1], "ir", 'data-p="dni"')}
      ${bloqueA_atajo("security", "bg-surface-container-high text-on-surface-variant", "Seguridad y Privacidad", "", "", "Contraseña y términos aceptados", "modal", 'data-m="seguridad"')}
    </div>` : "";

  return `
  <div class="flex items-center justify-between p-1.5 bg-surface-container rounded-2xl mb-4 shadow-sm" role="tablist">
    <button type="button" role="tab" aria-selected="${!pub}" data-a="vista" data-v="propia" class="flex-1 py-2 px-3 rounded-xl bloqueA-lmd flex items-center justify-center gap-1.5 transition-all ${!pub ? "bg-surface-container-lowest text-primary shadow-sm" : "text-on-surface-variant hover:text-on-surface"}">${bloqueA_ic("edit_note", 18)}<span>Mi perfil (Editar)</span></button>
    <button type="button" role="tab" aria-selected="${pub}" data-a="vista" data-v="publica" class="flex-1 py-2 px-3 rounded-xl bloqueA-lmd flex items-center justify-center gap-1.5 transition-all ${pub ? "bg-surface-container-lowest text-primary shadow-sm" : "text-on-surface-variant hover:text-on-surface"}">${bloqueA_ic("visibility", 18)}<span>Vista pública previa</span></button>
  </div>

  <div class="bg-surface-container-low rounded-2xl py-2 px-4 mb-4 flex items-center gap-2 shadow-sm">
    <div class="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">${bloqueA_ic("cached", 18, "text-primary")}</div>
    <div class="min-w-0 flex-1">
      <div class="flex items-center gap-1.5"><span class="bloqueA-lsm uppercase tracking-wider text-primary !font-bold">Perfil Único &amp; Flexible</span><span class="inline-flex w-1.5 h-1.5 rounded-full bg-secondary-container"></span></div>
      <p class="bloqueA-bsm text-on-surface-variant">Una sola cuenta para ofrecer servicios y pedir favores en Mendoza.</p>
    </div>
  </div>

  ${aviso}
  ${modoCard}

  <div class="bg-surface-container-lowest rounded-2xl p-4 shadow-sm flex flex-col gap-4 mb-4 relative overflow-hidden">
    <div class="absolute -top-16 -right-16 w-36 h-36 bg-gradient-to-br from-primary/10 via-secondary-container/5 to-transparent rounded-full blur-2xl pointer-events-none"></div>
    <div class="flex items-start gap-4 relative">
      <div class="relative shrink-0">
        <div class="w-20 h-20 rounded-2xl overflow-hidden shadow-md shadow-primary/10">${avatar}</div>
        ${!pub ? `<button type="button" data-a="fotoPerfil" aria-label="Cambiar foto de perfil" class="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-md active:scale-90 transition-transform">${bloqueA_ic("photo_camera", 15)}</button>
        <input type="file" id="bloqueA_foto-perfil" data-a-file="perfil" accept="image/png, image/jpeg" class="sr-only" tabindex="-1" aria-hidden="true" />` : ""}
      </div>
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-1.5 flex-wrap mb-0.5">
          <h1 class="bloqueA-hmd text-on-surface truncate">${bloqueA_esc(nombreMostrado)}</h1>
          ${u.estado === "verificada" ? bloqueA_icF("verified", 20, "text-tertiary-container") : ""}
        </div>
        <span class="bloqueA-lmd text-outline block mb-2">@${bloqueA_esc(u.alias)}</span>
        ${bloqueA_chipEstado(u.estado)}
      </div>
    </div>
    <div class="flex items-center gap-3 text-on-surface-variant bloqueA-bsm pt-1 flex-wrap">
      ${!pub || cmp.zona ? `<div class="flex items-center gap-1">${bloqueA_ic("location_on", 16, "text-secondary-container")}<span>${bloqueA_esc(u.zona)}</span></div><span class="text-outline-variant">•</span>` : ""}
      <div class="flex items-center gap-1">${bloqueA_ic("calendar_today", 16, "text-outline")}<span>${bloqueA_esc(miembro)}</span></div>
    </div>
    ${!pub || (cmp.bio && u.bio) ? `
    <div class="bg-surface-container-low rounded-xl p-2 px-3 flex flex-col gap-1.5">
      <div class="flex items-center justify-between">
        <span class="bloqueA-lsm uppercase !font-bold text-outline">Presentación</span>
        ${!pub ? `<button type="button" data-a="editar" class="bloqueA-lsm text-primary !font-bold flex items-center gap-0.5 hover:underline">${bloqueA_ic("edit", 14)}<span>Editar bio</span></button>` : ""}
      </div>
      <p class="bloqueA-bmd text-on-surface leading-relaxed">${u.bio ? bloqueA_esc(u.bio) : '<span class="text-outline">Contá en pocas palabras quién sos y qué servicios te gustan.</span>'}</p>
    </div>` : ""}
    <div class="flex items-center gap-1.5 flex-wrap">${tags.map((t) => `<span class="px-2.5 py-1 rounded-lg bg-surface-container text-on-surface-variant bloqueA-lsm !font-semibold">${t}</span>`).join("")}</div>
  </div>

  ${stats}

  ${pub ? `
  <div class="bg-secondary-container/10 rounded-2xl py-2 px-4 mb-4 flex items-center gap-2">
    ${bloqueA_ic("preview", 22, "text-secondary-container")}
    <div class="min-w-0 flex-1"><span class="bloqueA-lsm !font-bold text-secondary">Estás viendo tu perfil público</span>
      <p class="bloqueA-bsm text-on-surface-variant">Así te ven los demás usuarios. Solo se muestra lo que decidiste compartir.</p></div>
    <button type="button" data-a="editar" class="shrink-0 px-3 py-1.5 rounded-full bg-surface-container-lowest text-primary bloqueA-lsm">Elegir qué mostrar</button>
  </div>` : ""}

  <div class="bg-surface-container-low rounded-2xl p-4 mb-4 shadow-sm flex items-start gap-2">
    <div class="w-9 h-9 rounded-xl bg-surface-container-highest flex items-center justify-center shrink-0 text-primary">${bloqueA_ic("lock", 20)}</div>
    <div class="flex-1 min-w-0">
      <h2 class="bloqueA-llg !font-bold text-on-surface mb-1">Privacidad blindada en Mendoza</h2>
      <p class="bloqueA-bsm text-on-surface-variant leading-relaxed">Tu número de DNI, las fotos de tus documentos y tus datos de cobro <strong class="text-on-surface font-semibold">NUNCA</strong> son visibles para otros usuarios. Solo se muestra tu estado de verificación, tus servicios completados y lo que decidas compartir.</p>
    </div>
  </div>

  ${serviciosPub}
  ${atajos}

  ${!pub ? `
  <div class="pt-6 pb-2 flex flex-col items-center gap-2">
    <button type="button" data-a="logout" class="bloqueA-lmd text-secondary !font-bold flex items-center gap-1 hover:opacity-80 transition-opacity">${bloqueA_ic("logout", 18)}<span>Cerrar sesión en este teléfono</span></button>
    <span class="bloqueA-lsm text-outline">DeUna Mendoza · prototipo EGI (datos de ejemplo)</span>
  </div>` : ""}`;
}

function bloqueA_htmlAdmin(u) {
  return `
  <div class="bg-surface-container-lowest rounded-2xl p-4 shadow-sm flex items-center gap-4">
    <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-secondary-container flex items-center justify-center text-on-primary">${bloqueA_icF("admin_panel_settings", 32)}</div>
    <div class="min-w-0">
      <h1 class="bloqueA-hmd text-on-surface">Administrador único</h1>
      <span class="bloqueA-lmd text-outline block mb-1">@${bloqueA_esc(u.alias)}</span>
      <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-fixed text-on-primary-fixed bloqueA-lsm !font-bold">${bloqueA_ic("shield_person", 14)}Verifica DNI, publicaciones y reclamos</span>
    </div>
  </div>
  <p class="bloqueA-bsm text-on-surface-variant px-1 mt-3">Durante el MVP hay un único administrador. Sus acciones quedan registradas en el historial del panel.</p>
  <div class="pt-6 pb-2 flex flex-col items-center gap-2">
    <button type="button" data-a="logout" class="bloqueA-lmd text-secondary !font-bold flex items-center gap-1">${bloqueA_ic("logout", 18)}<span>Cerrar sesión</span></button>
  </div>`;
}

/* ------------------------------- Pantalla 04: Medio de cobro ------------------------------- */
const BLOQUEA_METODOS = [
  { k: "cbu", icon: "account_balance", nombre: "CBU / CVU", sub: "Recomendado", subCls: "text-primary", icoCls: "bg-primary-fixed text-primary" },
  { k: "alias", icon: "alternate_email", nombre: "Alias", sub: "Bancario", subCls: "text-outline", icoCls: "bg-surface-container text-on-surface-variant" },
  { k: "mp", icon: "payments", nombre: "Mercado Pago", sub: "Cuenta propia", subCls: "text-outline", icoCls: "bg-surface-container text-tertiary-container" }
];
function bloqueA_cbuInfo(v) {
  const n = (v || "").replace(/\D/g, "");
  const ok = n.length === 22;
  const esCvu = ok && n.startsWith("000000");
  return { n, ok, msg: ok ? (esCvu ? "CVU válido detectado (billetera virtual)" : "CBU válido detectado (22 dígitos)") : n.length ? `Faltan ${22 - n.length} dígitos` : "" };
}

function bloqueA_htmlCobro(u) {
  const f = bloqueA_ui.form;
  const metodo = f.metodo || "cbu";
  const ejemplo = 10000;
  const com = ejemplo * BLOQUEA_COMISION;
  const bloqueado = u.estado === "suspendida";
  const botones = BLOQUEA_METODOS.map((m) => {
    const on = m.k === metodo;
    return `<button type="button" data-a="metodo" data-m="${m.k}" aria-pressed="${on}" class="flex flex-col items-center justify-between p-3 rounded-xl ${on ? "bg-surface-container-lowest shadow-md shadow-primary/5" : "bg-surface-container-low opacity-85 hover:opacity-100"} transition-all text-center relative active:scale-95">
      ${on ? `<div class="absolute top-2 right-2 w-4 h-4 rounded-full bg-primary flex items-center justify-center">${bloqueA_ic("check", 12, "text-on-primary")}</div>` : ""}
      <div class="w-10 h-10 rounded-xl ${m.icoCls} flex items-center justify-center mb-2 mt-1">${bloqueA_ic(m.icon, 22)}</div>
      <span class="bloqueA-lmd text-on-surface !font-bold leading-tight">${m.nombre}</span>
      <span class="text-[10px] ${m.subCls} font-semibold mt-0.5">${m.sub}</span></button>`;
  }).join("");

  const inputBase = "w-full h-12 rounded-lg bg-surface-container-low text-on-surface bloqueA-bmd focus:outline-none focus:bg-surface-container-lowest shadow-sm transition-all";
  const info = bloqueA_cbuInfo(f.cbu);
  let principal = "";
  if (metodo === "cbu") {
    principal = `
    <div class="flex flex-col gap-1.5">
      <div class="flex items-center justify-between">
        <label class="bloqueA-lmd text-on-surface !font-bold" for="bloqueA_cbu">CBU o CVU (22 dígitos) <span class="text-secondary">*</span></label>
        <span class="text-[11px] text-outline" id="bloqueA_cbu-count">${info.n.length}/22</span>
      </div>
      <div class="relative">
        <input id="bloqueA_cbu" data-f="cbu" inputmode="numeric" maxlength="22" type="text" value="${bloqueA_esc(info.n)}" placeholder="22 dígitos" ${bloqueA_ui.errores.cbu ? 'aria-invalid="true"' : ""} class="${inputBase} pl-3.5 pr-10 tracking-wider font-semibold" ${bloqueado ? "disabled" : ""} />
        <div id="bloqueA_cbu-ok" class="absolute right-3 top-1/2 -translate-y-1/2 text-tertiary-container flex items-center ${info.ok ? "" : "hidden"}">${bloqueA_ic("check_circle", 20)}</div>
      </div>
      <div class="flex items-center gap-1.5 mt-0.5 ${info.msg ? "" : "hidden"}" id="bloqueA_cbu-pill-wrap">
        <span id="bloqueA_cbu-pill" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-md ${info.ok ? "bg-surface-container-high text-tertiary" : "bg-error-container text-on-error-container"} text-[11px] font-bold">${bloqueA_ic(info.ok ? "done_all" : "info", 14)}<span>${info.msg}</span></span>
      </div>
      ${bloqueA_err("cbu")}
    </div>
    <div class="flex flex-col gap-1.5">
      <div class="flex items-center justify-between">
        <label class="bloqueA-lmd text-on-surface !font-bold" for="bloqueA_alias">Alias alternativo de respaldo <span class="text-outline font-normal">(Opcional)</span></label>
        <span class="text-[11px] text-outline">Letras, números y puntos</span>
      </div>
      <input id="bloqueA_alias" data-f="alias" type="text" value="${bloqueA_esc(f.alias || "")}" placeholder="ej: lucia.diseno.mza" ${bloqueA_ui.errores.alias ? 'aria-invalid="true"' : ""} class="${inputBase} px-3.5" ${bloqueado ? "disabled" : ""} />
      <p class="text-[11px] text-on-surface-variant">Sirve como respaldo ante contingencias bancarias en Mendoza.</p>
      ${bloqueA_err("alias")}
    </div>`;
  } else if (metodo === "alias") {
    principal = `
    <div class="flex flex-col gap-1.5">
      <div class="flex items-center justify-between">
        <label class="bloqueA-lmd text-on-surface !font-bold" for="bloqueA_alias">Alias bancario <span class="text-secondary">*</span></label>
        <span class="text-[11px] text-outline">6 a 20 caracteres · letras, números, puntos y guiones</span>
      </div>
      <input id="bloqueA_alias" data-f="alias" type="text" value="${bloqueA_esc(f.alias || "")}" placeholder="ej: lucia.diseno.mza" ${bloqueA_ui.errores.alias ? 'aria-invalid="true"' : ""} class="${inputBase} px-3.5 font-semibold" ${bloqueado ? "disabled" : ""} />
      ${bloqueA_err("alias")}
    </div>`;
  } else {
    principal = `
    <div class="flex flex-col gap-1.5">
      <div class="flex items-center justify-between">
        <label class="bloqueA-lmd text-on-surface !font-bold" for="bloqueA_cuenta">Usuario, alias o CVU de Mercado Pago <span class="text-secondary">*</span></label>
      </div>
      <input id="bloqueA_cuenta" data-f="cuenta" type="text" value="${bloqueA_esc(f.cuenta || "")}" placeholder="ej: lucia.mza.mp" ${bloqueA_ui.errores.cuenta ? 'aria-invalid="true"' : ""} class="${inputBase} px-3.5 font-semibold" ${bloqueado ? "disabled" : ""} />
      <p class="text-[11px] text-on-surface-variant">Tiene que ser una cuenta a tu nombre.</p>
      ${bloqueA_err("cuenta")}
    </div>`;
  }

  const verificada = u.estado === "verificada";
  return `
  <div class="flex items-center justify-between mb-4">
    ${bloqueA_volverPerfil()}
    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container text-on-surface-variant bloqueA-lsm"><span class="w-1.5 h-1.5 rounded-full bg-secondary-container"></span>Mendoza Segura</span>
  </div>
  <div class="mb-5">
    <h1 class="bloqueA-hlg text-on-surface !font-extrabold tracking-tight">Medio de Cobro y Transferencias</h1>
    <p class="bloqueA-bmd text-on-surface-variant mt-1">Configurá dónde recibirás el dinero de tus servicios prestados en Mendoza de forma directa y garantizada.</p>
  </div>

  <div class="relative overflow-hidden rounded-xl bg-gradient-to-br from-surface-container to-surface-variant p-4 shadow-sm mb-6">
    <div class="flex items-start gap-3.5">
      <div class="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shrink-0 shadow-sm text-on-primary">${bloqueA_ic("verified_user", 22)}</div>
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-1.5 mb-1 flex-wrap"><span class="bloqueA-llg text-primary !font-bold">Aviso de Privacidad y Custodia</span><span class="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-bold">100% BLINDADO</span></div>
        <p class="bloqueA-bsm text-on-surface leading-snug">Tus datos bancarios y de billeteras virtuales son <strong>100% privados y confidenciales</strong>. Nunca serán compartidos con solicitantes ni terceros. Se utilizan única y exclusivamente por el sistema de <strong>DeUnaAPP</strong> para transferirte el <strong>80% neto</strong> de cada servicio, una vez que ambas partes confirman o, si no hay reclamo, pasadas 48 horas del horario previsto.</p>
        <div class="mt-2.5 pt-2 flex items-center gap-1.5 text-on-surface-variant bloqueA-lsm">${bloqueA_ic("lock", 15, "text-tertiary-container")}<span>El 20% restante es la comisión de la plataforma.</span></div>
      </div>
    </div>
  </div>

  ${bloqueado ? `<div class="rounded-xl bg-error-container text-on-error-container p-3 mb-5 bloqueA-bsm flex items-center gap-2">${bloqueA_ic("block", 18)}Tu cuenta está suspendida: no podés modificar el medio de cobro.</div>` : ""}

  <form data-a-submit="guardarCobro" novalidate>
    <div class="mb-5">
      <span class="block bloqueA-llg text-on-surface !font-bold mb-2.5" id="bloqueA_metodo-label">Seleccioná tu método de cobro principal</span>
      <div class="grid grid-cols-3 gap-2" role="group" aria-labelledby="bloqueA_metodo-label">${botones}</div>
    </div>

    <div class="rounded-xl bg-surface-container-lowest p-4 shadow-sm mb-6 flex flex-col gap-4">
      <div class="flex items-center justify-between pb-1 gap-2">
        <div class="flex items-center gap-2">${bloqueA_ic("credit_card", 20, "text-primary")}<span class="bloqueA-llg text-on-surface !font-bold">Datos de Transferencia Inmediata</span></div>
        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container text-tertiary text-[11px] font-semibold shrink-0">${bloqueA_ic("bolt", 13)} SIPAP / COELSA</span>
      </div>
      ${principal}
      <div class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between">
          <label class="bloqueA-lmd text-on-surface !font-bold" for="bloqueA_titular">Nombre y Apellido del Titular <span class="text-secondary">*</span></label>
          <span class="inline-flex items-center gap-0.5 ${verificada ? "text-primary" : "text-outline"} text-[11px] font-bold">${bloqueA_ic(verificada ? "verified" : "hourglass_empty", 13)} ${verificada ? "Validado" : "Se valida con tu DNI"}</span>
        </div>
        <input id="bloqueA_titular" type="text" readonly value="${bloqueA_esc(u.nombre)}" class="w-full h-12 px-3.5 rounded-lg bg-surface-container-high/60 text-on-surface bloqueA-bmd font-semibold select-none cursor-not-allowed" />
        <div class="flex items-start gap-1 text-on-surface-variant">${bloqueA_ic("info", 14, "text-outline mt-0.5")}<span class="text-[11px] leading-tight">Debe coincidir exactamente con el titular del DNI verificado en tu perfil de DeUnaAPP.</span></div>
      </div>
      <div class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between">
          <label class="bloqueA-lmd text-on-surface !font-bold" for="bloqueA_cuil">CUIL / CUIT del Titular <span class="text-secondary">*</span></label>
          <span class="text-[11px] text-outline font-semibold">11 dígitos</span>
        </div>
        <input id="bloqueA_cuil" data-f="cuil" inputmode="numeric" maxlength="13" type="text" value="${bloqueA_esc(f.cuil || "")}" placeholder="ej: 27-12345678-9" ${bloqueA_ui.errores.cuil ? 'aria-invalid="true"' : ""} class="${inputBase} px-3.5 font-semibold tracking-wider" ${bloqueado ? "disabled" : ""} />
        ${bloqueA_err("cuil")}
      </div>
    </div>

    <div class="rounded-xl bg-surface-container-low p-4 shadow-sm mb-6">
      <div class="flex items-center justify-between mb-3 gap-2">
        <div class="flex items-center gap-1.5">${bloqueA_ic("analytics", 20, "text-primary")}<h2 class="bloqueA-llg text-on-surface !font-bold">¿Cómo se calculan tus liquidaciones?</h2></div>
        <span class="px-2 py-0.5 rounded bg-surface-container-highest text-on-surface-variant text-[11px] font-semibold shrink-0">Ejemplo ${bloqueA_money(ejemplo)}</span>
      </div>
      <div class="flex flex-col gap-2.5">
        <div class="flex items-center justify-between bloqueA-bsm">
          <div class="flex items-center gap-2"><span class="w-2 h-2 rounded-full bg-primary-container"></span><span class="text-on-surface font-medium">Monto acordado en DeUnaAPP</span></div>
          <div class="text-right"><span class="font-bold text-on-surface">100%</span><span class="text-on-surface-variant text-[11px] block">(${bloqueA_money(ejemplo)} en custodia)</span></div>
        </div>
        <div class="flex items-center justify-between bloqueA-bsm">
          <div class="flex items-center gap-2"><span class="w-2 h-2 rounded-full bg-secondary-container"></span><span class="text-on-surface font-medium">Comisión de la plataforma</span></div>
          <div class="text-right"><span class="font-bold text-secondary-container">-${BLOQUEA_COMISION * 100}%</span><span class="text-on-surface-variant text-[11px] block">(-${bloqueA_money(com)} custodia y mediación)</span></div>
        </div>
        <div class="w-full h-px bg-surface-container-highest my-1"></div>
        <div class="flex items-center justify-between p-2.5 rounded-lg bg-surface-container-lowest shadow-sm">
          <div><span class="bloqueA-llg text-tertiary-container !font-extrabold block">Acreditación neta en tu cuenta</span><span class="text-[11px] text-on-surface-variant">Limpio, sin comisiones extras</span></div>
          <div class="text-right"><span class="bloqueA-hsm text-tertiary !font-extrabold tracking-tight">${100 - BLOQUEA_COMISION * 100}% NETO</span><span class="bloqueA-lmd text-on-surface !font-bold block">${bloqueA_money(ejemplo - com)}</span></div>
        </div>
        <div class="flex items-center gap-2 pt-1 text-on-surface-variant bloqueA-lsm">${bloqueA_ic("schedule", 16, "text-primary")}<span><strong>Cuándo se libera:</strong> automáticamente cuando ambas partes confirman el servicio, o a las 48 h del horario previsto si no hay reclamo.</span></div>
      </div>
    </div>

    <div class="flex flex-col gap-3">
      <button type="submit" class="w-full h-14 rounded-xl bg-primary text-on-primary bloqueA-llg !font-bold shadow-lg shadow-primary/25 hover:bg-primary-container active:scale-[0.98] transition-all flex items-center justify-center gap-2 ${bloqueado ? "opacity-50 pointer-events-none" : ""}">${bloqueA_ic("save", 20)}<span>Guardar medio de cobro</span></button>
      <button type="button" data-a="probarCobro" id="bloqueA_probar" class="w-full h-12 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface bloqueA-lmd !font-semibold active:scale-[0.98] transition-all flex items-center justify-center gap-2 ${bloqueado ? "opacity-50 pointer-events-none" : ""}">${bloqueA_ic("send_money", 18, "text-secondary-container")}<span>Testear transferencia de prueba ($ 1)</span></button>
      <div class="text-center pt-2"><button type="button" data-a="modal" data-m="faq" class="inline-flex items-start gap-1.5 text-primary hover:text-primary-container bloqueA-lmd !font-bold transition-colors text-left">${bloqueA_ic("help_outline", 16, "mt-0.5")}<span>¿Tenés dudas sobre retenciones o facturación? Ver preguntas frecuentes</span></button></div>
    </div>
  </form>`;
}

function bloqueA_validarCobro(f) {
  const e = {};
  const metodo = f.metodo || "cbu";
  const reAlias = /^[a-zA-Z0-9.\-]{6,20}$/;
  if (metodo === "cbu") {
    if (!/^\d{22}$/.test((f.cbu || "").trim())) e.cbu = "El CBU o CVU debe tener exactamente 22 dígitos";
    if ((f.alias || "").trim() && !reAlias.test(f.alias.trim())) e.alias = "El alias debe tener entre 6 y 20 caracteres: letras, números, puntos y guiones";
  } else if (metodo === "alias") {
    if (!(f.alias || "").trim()) e.alias = "Ingresá tu alias bancario";
    else if (!reAlias.test(f.alias.trim())) e.alias = "El alias debe tener entre 6 y 20 caracteres: letras, números, puntos y guiones";
  } else {
    if (!(f.cuenta || "").trim()) e.cuenta = "Ingresá tu usuario, alias o CVU de Mercado Pago";
    else if (!/^[\w.\-@]{6,60}$/.test(f.cuenta.trim())) e.cuenta = "Usá entre 6 y 60 caracteres, sin espacios";
  }
  if (!/^\d{2}-?\d{8}-?\d$/.test((f.cuil || "").trim())) e.cuil = "Ingresá un CUIL/CUIT válido de 11 dígitos";
  return e;
}
function bloqueA_normalizarCuil(c) { const d = c.replace(/\D/g, ""); return d.slice(0, 2) + "-" + d.slice(2, 10) + "-" + d.slice(10); }

function bloqueA_guardarCobro() {
  const u = bloqueA_user();
  if (u.estado === "suspendida") return;
  const f = bloqueA_ui.form;
  const e = bloqueA_validarCobro(f);
  bloqueA_ui.errores = e;
  if (Object.keys(e).length) { bloqueA_render(); bloqueA_toast("Revisá los datos del medio de cobro"); return; }
  const metodo = f.metodo || "cbu";
  u.cobro = { metodo, cbu: metodo === "cbu" ? f.cbu.trim() : "", alias: metodo !== "mp" ? (f.alias || "").trim() : "", cuenta: metodo === "mp" ? f.cuenta.trim() : "", titular: u.nombre, cuil: bloqueA_normalizarCuil(f.cuil) };
  u.medioCobro = metodo === "cbu" ? u.cobro.cbu : metodo === "alias" ? u.cobro.alias : u.cobro.cuenta; // RF-06 / RN-14
  f.cuil = u.cobro.cuil;
  saveState();
  renderAllBlocks();
  bloqueA_toast("Medio de cobro validado y guardado con éxito");
}

function bloqueA_probarCobro() {
  const f = bloqueA_ui.form;
  const e = bloqueA_validarCobro(f);
  bloqueA_ui.errores = e;
  if (Object.keys(e).length) { bloqueA_render(); bloqueA_toast("Completá los datos antes de probar la transferencia"); return; }
  if (bloqueA_ui.probando) return;
  bloqueA_ui.probando = true;
  const btn = document.getElementById("bloqueA_probar");
  if (btn) btn.querySelector("span:last-child").textContent = "Enviando $ 1 de prueba…";
  const destino = (f.metodo === "cbu" ? f.cbu : f.metodo === "alias" ? f.alias : f.cuenta).trim();
  setTimeout(() => {
    bloqueA_ui.probando = false;
    bloqueA_toast("Transferencia de prueba de $ 1 acreditada en " + bloqueA_enmascarar(destino) + " (simulada)");
    const b = document.getElementById("bloqueA_probar");
    if (b) b.querySelector("span:last-child").textContent = "Testear transferencia de prueba ($ 1)";
  }, 1300);
}

/* ------------------------------- Modales ------------------------------- */
function bloqueA_htmlModal(u) {
  const m = bloqueA_ui.modal;
  if (!m) return "";
  const f = bloqueA_ui.form;
  const sec = (t, x) => `<div><h3 class="bloqueA-llg !font-bold text-on-surface mb-1">${t}</h3><p class="bloqueA-bsm text-on-surface-variant leading-relaxed">${x}</p></div>`;
  const C = {
    terminos: ["Términos y Condiciones", [
      sec("1. Edad mínima", "Solo pueden usar DeUnaAPP personas mayores de 18 años. Lo declarás al registrarte y lo verificamos con tu DNI."),
      sec("2. Verificación de identidad", "Para publicar, mandar ofertas o aceptar contrataciones tu cuenta debe estar verificada. Las fotos del DNI se eliminan apenas el administrador aprueba o rechaza la verificación."),
      sec("3. Pagos y comisión", "Pagás al aceptarse la oferta y el dinero queda retenido. Al confirmar ambas partes, el oferente recibe el 80% y la plataforma retiene el 20%."),
      sec("4. Reclamos y chats", "El administrador no lee tus conversaciones. Solo accede a los mensajes de una contratación cuando una de las partes abre un reclamo y es necesario para resolverlo. Al aceptar estos términos lo autorizás."),
      sec("5. Contenido prohibido", "Están prohibidos los servicios que impliquen violencia, daños, robo, explotación, actividades ilegales o cualquier situación sin consentimiento. Los servicios para adultos son una categoría restringida: solo para usuarios verificados y con revisión previa."),
      sec("6. Datos personales", "Tus datos se tratan conforme a la Ley 25.326 de Protección de Datos Personales.")
    ]],
    privacidad: ["Políticas de Privacidad", [
      sec("Qué datos usamos", "Email o usuario, nombre, descripción y foto que decidas compartir, tu zona aproximada y tus datos de cobro."),
      sec("Fotos del DNI", "Solo las ve el administrador, solo para verificar tu edad y se eliminan de inmediato. Nunca se muestran a otros usuarios."),
      sec("Datos de cobro", "Tu CBU, alias o cuenta de Mercado Pago son privados y se usan solo para transferirte tu parte."),
      sec("Ubicación", "Los demás ven solo una distancia aproximada. La ubicación en tiempo real se comparte únicamente durante un encuentro y con tu autorización.")
    ]],
    guia: ["Guía de captura", [
      sec("Luz natural", "Fotografiá el DNI cerca de una ventana. Evitá el flash: genera reflejos sobre el código de barras."),
      sec("Superficie mate", "Apoyalo en una mesa lisa y oscura, sin brillos, con los cuatro bordes visibles."),
      sec("Texto legible", "Tiene que poder leerse el nombre, el número y la fecha de nacimiento. No hace falta selfie."),
      sec("Dorso", "El código PDF417 del dorso debe verse completo y sin reflejos.")
    ]],
    faq: ["Preguntas frecuentes", [
      sec("¿Cuánto cobro?", "El 80% del monto acordado. El 20% es la comisión de la plataforma."),
      sec("¿Cuándo me transfieren?", "Cuando ambas partes confirman el servicio. Si una no confirma y no hay reclamo, se libera automáticamente a las 48 h del horario previsto."),
      sec("¿Qué pasa si hay un reclamo?", "Interviene el administrador. Puede aprobar un reembolso total o parcial, y devuelve la comisión correspondiente."),
      sec("¿Mis datos de cobro son públicos?", "No. Solo los usa el sistema para pagarte.")
    ]]
  };
  let titulo, cuerpo;
  if (C[m]) { titulo = C[m][0]; cuerpo = `<div class="flex flex-col gap-4">${C[m][1].join("")}</div>`; }
  else if (m === "editar") {
    const c = u.compartir;
    const sw = (k, l, on) => `<label class="bloqueA-chk flex items-center gap-3 cursor-pointer select-none py-1"><span class="relative shrink-0 w-5 h-5"><input type="checkbox" data-f="${k}" ${on ? "checked" : ""} /><span class="box">${bloqueA_ic("check", 16, "text-on-primary")}</span></span><span class="bloqueA-bsm text-on-surface">${l}</span></label>`;
    titulo = "Editar perfil";
    cuerpo = `
    <form data-a-submit="guardarPerfil" novalidate class="flex flex-col gap-4">
      <div class="flex flex-col gap-1.5"><label class="bloqueA-lmd text-on-surface" for="bloqueA_e_nombre">Nombre (según tu DNI)</label>
        <input id="bloqueA_e_nombre" type="text" readonly value="${bloqueA_esc(u.nombre)}" class="w-full h-12 px-3.5 rounded-lg bg-surface-container-high/60 bloqueA-bmd font-semibold cursor-not-allowed" /></div>
      <div class="flex flex-col gap-1.5"><label class="bloqueA-lmd text-on-surface" for="bloqueA_e_bio">Presentación <span class="text-outline font-normal">(máx. 280)</span></label>
        <textarea id="bloqueA_e_bio" data-f="e_bio" rows="4" maxlength="280" class="w-full p-3.5 rounded-lg bg-surface-container-low bloqueA-bmd focus:outline-none focus:bg-surface-container-lowest shadow-sm">${bloqueA_esc(f.e_bio != null ? f.e_bio : u.bio)}</textarea>${bloqueA_err("e_bio")}</div>
      <div class="flex flex-col gap-1.5"><label class="bloqueA-lmd text-on-surface" for="bloqueA_e_zona">Zona</label>
        <select id="bloqueA_e_zona" data-f="e_zona" class="w-full h-12 px-3 rounded-lg bg-surface-container-low bloqueA-bmd focus:outline-none">${BLOQUEA_ZONAS.map((z) => `<option value="${z}" ${(f.e_zona || u.zona) === z ? "selected" : ""}>${z}</option>`).join("")}</select></div>
      <div class="rounded-xl bg-surface-container-low p-3"><span class="bloqueA-llg !font-bold text-on-surface block mb-1">Qué mostrar en tu perfil público</span>
        ${sw("c_nombre", "Mi nombre (si no, se muestra solo mi usuario)", f.c_nombre != null ? f.c_nombre : c.nombre)}
        ${sw("c_foto", "Mi foto", f.c_foto != null ? f.c_foto : c.foto)}
        ${sw("c_bio", "Mi presentación", f.c_bio != null ? f.c_bio : c.bio)}
        ${sw("c_zona", "Mi zona", f.c_zona != null ? f.c_zona : c.zona)}
        <p class="bloqueA-lsm text-outline mt-1">El estado de verificación y los servicios completados siempre se muestran.</p></div>
      <button type="submit" class="w-full h-12 rounded-xl bg-primary text-on-primary bloqueA-llg shadow-md flex items-center justify-center gap-2">${bloqueA_ic("save", 20)}Guardar cambios</button>
    </form>`;
  } else if (m === "seguridad") {
    titulo = "Seguridad y Privacidad";
    const t = u.terminos;
    cuerpo = `
    <div class="flex flex-col gap-4">
      <div class="rounded-xl bg-surface-container-low p-3 flex flex-col gap-1.5">
        <span class="bloqueA-llg !font-bold text-on-surface">Declaraciones aceptadas</span>
        <span class="bloqueA-bsm text-on-surface-variant flex items-center gap-1.5">${bloqueA_ic(t && t.mayor18 ? "check_circle" : "cancel", 16, "text-tertiary-container")}Soy mayor de 18 años</span>
        <span class="bloqueA-bsm text-on-surface-variant flex items-center gap-1.5">${bloqueA_ic(t && t.acepto ? "check_circle" : "cancel", 16, "text-tertiary-container")}Términos, políticas y acceso del administrador al chat solo en reclamos</span>
        <span class="bloqueA-lsm text-outline">Aceptado: ${bloqueA_esc(t ? t.fecha : "—")}</span>
      </div>
      <form data-a-submit="cambiarClave" novalidate class="flex flex-col gap-3">
        <span class="bloqueA-llg !font-bold text-on-surface">Cambiar contraseña</span>
        ${["clave_actual:Contraseña actual", "clave_nueva:Contraseña nueva", "clave_nueva2:Repetir contraseña nueva"].map((x) => { const [k, l] = x.split(":"); return `<div class="flex flex-col gap-1"><label class="bloqueA-lmd text-on-surface" for="bloqueA_${k}">${l}</label><input id="bloqueA_${k}" data-f="${k}" type="password" value="${bloqueA_esc(f[k] || "")}" class="w-full h-12 px-3.5 rounded-lg bg-surface-container-low bloqueA-bmd focus:outline-none focus:bg-surface-container-lowest shadow-sm" autocomplete="off" />${bloqueA_err(k)}</div>`; }).join("")}
        <button type="submit" class="w-full h-12 rounded-xl bg-primary text-on-primary bloqueA-llg shadow-md">Actualizar contraseña</button>
      </form>
    </div>`;
  }
  return `
  <div data-a-backdrop class="fixed inset-0 z-[60] flex items-end justify-center bg-on-background/40 backdrop-blur-sm p-0">
    <div role="dialog" aria-modal="true" aria-label="${bloqueA_esc(titulo)}" class="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-t-3xl bg-surface p-5 shadow-xl">
      <div class="flex items-center justify-between mb-4">
        <h2 class="bloqueA-hmd text-on-surface">${titulo}</h2>
        <button type="button" data-a="cerrarModal" aria-label="Cerrar" class="w-9 h-9 rounded-full flex items-center justify-center hover:bg-surface-container-low">${bloqueA_ic("close", 20)}</button>
      </div>${cuerpo}
    </div>
  </div>`;
}

/* ------------------------------- Eventos (delegados en el root) ------------------------------- */
function bloqueA_leerForm(root) {
  root.querySelectorAll("[data-f]").forEach((el) => { bloqueA_ui.form[el.dataset.f] = el.type === "checkbox" ? el.checked : el.value; });
}

const bloqueA_acciones = {
  tab(el) { bloqueA_ui.tab = el.dataset.t; bloqueA_ui.errores = {}; bloqueA_ui.form = { ident: bloqueA_ui.form.ident || "" }; bloqueA_render(); },
  verClave(el, root) {
    bloqueA_ui.verClave = !bloqueA_ui.verClave;
    root.querySelectorAll('input[data-f="clave"]').forEach((i) => { i.type = bloqueA_ui.verClave ? "text" : "password"; });
    const ic = el.querySelector(".material-symbols-outlined");
    if (ic) ic.textContent = bloqueA_ui.verClave ? "visibility_off" : "visibility";
  },
  modal(el) { bloqueA_ui.modal = el.dataset.m; bloqueA_ui.errores = {}; if (el.dataset.m === "seguridad") bloqueA_ui.form = {}; bloqueA_render(); },
  editar() { const u = bloqueA_user(); bloqueA_ui.form = { e_bio: u.bio, e_zona: u.zona, c_nombre: u.compartir.nombre, c_foto: u.compartir.foto, c_bio: u.compartir.bio, c_zona: u.compartir.zona }; bloqueA_ui.modal = "editar"; bloqueA_render(); },
  cerrarModal() { bloqueA_ui.modal = null; bloqueA_ui.errores = {}; bloqueA_render(); },
  ir(el) { bloqueA_ir(el.dataset.p); },
  nav(el) { if (typeof navigateTo === "function") navigateTo(el.dataset.v); },
  vista(el) { bloqueA_ui.vista = el.dataset.v; bloqueA_render(); },
  modo(el) { const u = bloqueA_user(); u.modoOperacion = el.dataset.m; saveState(); renderAllBlocks(); bloqueA_toast("Modo de operación: " + (el.dataset.m === "oferente" ? "Oferente" : "Solicitante")); },
  metodo(el) { bloqueA_ui.form.metodo = el.dataset.m; bloqueA_ui.errores = {}; bloqueA_render(); },
  quitarFoto(el) { const l = el.dataset.l; const f = bloqueA_ui.fotos[l]; if (f) URL.revokeObjectURL(f.url); bloqueA_ui.fotos[l] = null; bloqueA_render(); const i = document.querySelector(`#${BLOQUEA_ROOT_ID} input[data-a-file="${l}"]`); if (i) i.click(); },
  enviarDni() { bloqueA_enviarDni(); },
  soporte() { bloqueA_toast("Soporte: escribinos a soporte@deunaapp.com (simulado en el prototipo)"); },
  soloVista() { bloqueA_toast("Vista previa: así lo verá quien visite tu perfil"); },
  demoEstado(el) {
    const e = el.dataset.e;
    bloqueA_aplicarEstado(DEUNA_STATE.currentRole, e, e === "rechazada" ? "La foto del dorso presenta reflejo de luz sobre el código de barras y dificulta la lectura automática." : e === "suspendida" ? "Cuenta suspendida por el administrador." : "");
  },
  fotoPerfil() { const i = document.getElementById("bloqueA_foto-perfil"); if (i) i.click(); },
  probarCobro() { bloqueA_leerForm(document.getElementById(BLOQUEA_ROOT_ID)); bloqueA_probarCobro(); },
  social(el) {
    if ((bloqueA_ui.tab || (bloqueA_user().registrado === false ? "register" : "login")) === "register") bloqueA_registrar(true, el.dataset.p);
    else bloqueA_toast("Acceso con " + el.dataset.p + " simulado: en el prototipo ingresá con email y contraseña");
  },
  logout() {
    const u = bloqueA_user();
    u.sesionIniciada = false;
    Object.assign(bloqueA_ui, { pantalla: null, tab: "login", form: {}, errores: {}, vista: "propia" });
    saveState(); renderAllBlocks(); window.scrollTo(0, 0);
    bloqueA_toast("Sesión cerrada");
  }
};

function bloqueA_onClick(e) {
  const root = e.currentTarget;
  const bd = e.target.closest("[data-a-backdrop]");
  if (bd && e.target === bd) { bloqueA_acciones.cerrarModal(); return; }
  const el = e.target.closest("[data-a]");
  if (!el || !root.contains(el)) return;
  const fn = bloqueA_acciones[el.dataset.a];
  if (fn) { e.preventDefault(); fn(el, root); }
}

function bloqueA_onSubmit(e) {
  e.preventDefault();
  const root = e.currentTarget;
  bloqueA_leerForm(root);
  const a = e.target.dataset.aSubmit;
  if (a === "registrar") bloqueA_registrar(false);
  else if (a === "ingresar") bloqueA_ingresar();
  else if (a === "guardarCobro") bloqueA_guardarCobro();
  else if (a === "guardarPerfil") bloqueA_guardarPerfil();
  else if (a === "cambiarClave") bloqueA_cambiarClave();
}

function bloqueA_onInput(e) {
  const el = e.target;
  if (!el.dataset || !el.dataset.f) return;
  if (el.dataset.f === "cbu") {
    const limpio = el.value.replace(/\D/g, "").slice(0, 22);
    if (limpio !== el.value) el.value = limpio;
    bloqueA_ui.form.cbu = limpio;
    bloqueA_actualizarCbu(limpio);
    return;
  }
  bloqueA_ui.form[el.dataset.f] = el.type === "checkbox" ? el.checked : el.value;
}
function bloqueA_onChange(e) {
  const el = e.target;
  if (el.dataset && el.dataset.aFile) {
    const file = el.files && el.files[0];
    if (el.dataset.aFile === "perfil") bloqueA_cargarFotoPerfil(file);
    else bloqueA_cargarFoto(el.dataset.aFile, file);
    return;
  }
  if (el.dataset && el.dataset.f) bloqueA_ui.form[el.dataset.f] = el.type === "checkbox" ? el.checked : el.value;
}

function bloqueA_actualizarCbu(n) {
  const info = bloqueA_cbuInfo(n);
  const q = (id) => document.getElementById(id);
  if (q("bloqueA_cbu-count")) q("bloqueA_cbu-count").textContent = info.n.length + "/22";
  if (q("bloqueA_cbu-ok")) q("bloqueA_cbu-ok").classList.toggle("hidden", !info.ok);
  const wrap = q("bloqueA_cbu-pill-wrap");
  if (wrap) {
    wrap.classList.toggle("hidden", !info.msg);
    const pill = q("bloqueA_cbu-pill");
    pill.className = "inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold " + (info.ok ? "bg-surface-container-high text-tertiary" : "bg-error-container text-on-error-container");
    pill.innerHTML = bloqueA_ic(info.ok ? "done_all" : "info", 14) + "<span>" + bloqueA_esc(info.msg) + "</span>";
  }
}

function bloqueA_bind(root) {
  if (root.dataset.bloqueaBound) return;
  root.dataset.bloqueaBound = "1";
  root.addEventListener("click", bloqueA_onClick);
  root.addEventListener("submit", bloqueA_onSubmit);
  root.addEventListener("input", bloqueA_onInput);
  root.addEventListener("change", bloqueA_onChange);
}

/* Escape cierra el modal. Se enlaza una sola vez, fuera de bloqueA_bind. */
function bloqueA_onKeydown(ev) {
  if (ev.key === "Escape" && bloqueA_ui.modal) { bloqueA_ui.modal = null; bloqueA_render(); }
}
document.addEventListener("keydown", bloqueA_onKeydown);

/* ------------------------------- Guardados de perfil ------------------------------- */
function bloqueA_guardarPerfil() {
  const u = bloqueA_user();
  const f = bloqueA_ui.form;
  const bio = (f.e_bio || "").trim();
  if (bio.length > 280) { bloqueA_ui.errores = { e_bio: "La presentación no puede superar los 280 caracteres" }; bloqueA_render(); return; }
  u.bio = bio;
  u.zona = f.e_zona || u.zona;
  u.compartir = { nombre: !!f.c_nombre, foto: !!f.c_foto, bio: !!f.c_bio, zona: !!f.c_zona };
  bloqueA_ui.modal = null;
  bloqueA_ui.errores = {};
  saveState();
  renderAllBlocks();
  bloqueA_toast("Perfil actualizado");
}
function bloqueA_cambiarClave() {
  const u = bloqueA_user();
  const f = bloqueA_ui.form;
  const e = {};
  if (bloqueA_hash(f.clave_actual || "") !== u.claveHash) e.clave_actual = "La contraseña actual no es correcta";
  const n = f.clave_nueva || "";
  if (n.length < 8 || !/[A-Za-z]/.test(n) || !/\d/.test(n)) e.clave_nueva = "Al menos 8 caracteres, con letras y números";
  else if (n !== (f.clave_nueva2 || "")) e.clave_nueva2 = "Las contraseñas no coinciden";
  bloqueA_ui.errores = e;
  if (Object.keys(e).length) { bloqueA_render(); return; }
  u.claveHash = bloqueA_hash(n);
  bloqueA_ui.modal = null; bloqueA_ui.form = {};
  saveState();
  renderAllBlocks();
  bloqueA_toast("Contraseña actualizada");
}
/* La foto de perfil se reduce a 192 px para que entre en el estado del navegador (RF-05) */
function bloqueA_cargarFotoPerfil(file) {
  if (!file) return;
  if (!/^image\/(png|jpeg)$/.test(file.type) || file.size > 10 * 1024 * 1024) { bloqueA_toast("La foto debe ser JPG o PNG de hasta 10 MB"); return; }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const lado = 192;
    const c = document.createElement("canvas");
    c.width = lado; c.height = lado;
    const s = Math.min(img.width, img.height);
    c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, lado, lado);
    bloqueA_user().foto = c.toDataURL("image/jpeg", 0.8);
    URL.revokeObjectURL(url);
    saveState(); renderAllBlocks();
    bloqueA_toast("Foto de perfil actualizada");
  };
  img.onerror = () => { URL.revokeObjectURL(url); bloqueA_toast("No pudimos leer esa imagen"); };
  img.src = url;
}
