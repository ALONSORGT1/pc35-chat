import { CONFIG } from "./config.js";
import { TEMAS, validarPregunta } from "./validation.js";
import * as api from "./api.js";
import * as ui from "./ui.js";

const estado = {
  conversaciones: [],
  actual: null,
  nueva: false, // true: conversación aún no creada; se crea con la primera pregunta
  enCurso: false,
  pendiente: null, // { cid, rid, pregunta, integracion } para reintentar con la MISMA request_id
};
const $ = (id) => document.getElementById(id);
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function refrescarLista() {
  ui.setListaCargando(true);
  try {
    estado.conversaciones = (await api.listarConversaciones()).items || [];
    ui.renderLista(estado.conversaciones, estado.actual?.id, seleccionar);
  } catch (e) {
    ui.mostrarError(e.message);
  } finally {
    ui.setListaCargando(false);
  }
}

async function seleccionar(conv) {
  if (estado.enCurso) return;
  estado.actual = conv;
  estado.nueva = false;
  estado.pendiente = null;
  ui.ocultarError();
  ui.encabezado(conv);
  ui.renderLista(estado.conversaciones, conv.id, seleccionar);
  ui.limpiarMensajes();
  ui.setCargando(true, "Cargando historial…");
  try {
    // Historial persistido en RDS (orden UTC + id; se muestra en hora local).
    let items = [], offset = 0, pagina;
    do {
      pagina = (await api.obtenerMensajes(conv.id, 100, offset)).items || [];
      items = items.concat(pagina);
      offset += pagina.length;
    } while (pagina.length === 100 && offset < 1000);
    if (!items.length) ui.mostrarVacio();
    items.forEach((m) => ui.agregarMensaje(m.rol, m.contenido, m.creado_en));
  } catch (e) {
    ui.mostrarError(e.message);
  } finally {
    ui.setCargando(false);
  }
}

function iniciarNueva() {
  if (estado.enCurso) return;
  estado.actual = null;
  estado.nueva = true;
  estado.pendiente = null;
  ui.ocultarError();
  ui.renderLista(estado.conversaciones, null, seleccionar);
  ui.modoNueva();
  $("entrada").focus();
}

// Tras un timeout NO se reenvía a ciegas: se consulta el estado de la misma request_id.
async function recuperar(cid, rid) {
  for (let i = 0; i < CONFIG.POLL_INTENTOS; i++) {
    await dormir(CONFIG.POLL_INTERVALO_MS);
    try {
      const r = await api.consultarEstado(cid, rid);
      if (r.estado === "completado") return r;
    } catch (e) {
      if (e.estado === 404) return null;
    }
  }
  return null;
}

async function enviar(reintento = false) {
  if (estado.enCurso || (!estado.actual && !estado.nueva)) return;
  let { pendiente } = estado;
  if (!reintento) {
    const v = validarPregunta({ pregunta: $("entrada").value, integracion: ui.leerIntegracion() });
    if (!v.valido) { ui.mostrarError(v.error); $("entrada").focus(); return; }
    pendiente = { cid: estado.actual?.id ?? null, rid: crypto.randomUUID(), pregunta: v.pregunta, integracion: ui.leerIntegracion() };
    estado.pendiente = pendiente;
    ui.agregarMensaje("user", pendiente.pregunta, new Date().toISOString());
    $("entrada").value = "";
    ui.actualizarContador();
  }
  if (!pendiente) return;
  estado.enCurso = true;
  ui.ocultarError();
  ui.bloquearEnvio(true);
  ui.setCargando(true);
  try {
    if (!pendiente.cid) {
      // Primera pregunta: n8n clasifica el tema, genera el título y crea la conversación (o rechaza si no es de TIC).
      ui.setCargando(true, "Analizando tu pregunta…");
      const c = await api.crearConversacion(pendiente.pregunta);
      if (c.estado === "fuera_de_tema") {
        ui.agregarAviso(c.mensaje);
        estado.pendiente = null;
        return;
      }
      pendiente.cid = c.id;
      estado.actual = { id: c.id, titulo: c.titulo, tema: TEMAS.find((t) => t.id === c.tema_id)?.nombre ?? "", total_mensajes: 0 };
      estado.nueva = false;
      ui.encabezado(estado.actual);
      ui.setCargando(true);
    }
    let r;
    try {
      r = await api.enviarMensaje(pendiente.cid, pendiente.rid, pendiente.pregunta, pendiente.integracion);
    } catch (e) {
      if (!e.timeout) throw e;
      ui.setCargando(true, "Recuperando el estado de tu solicitud…");
      r = await recuperar(pendiente.cid, pendiente.rid);
      if (!r) throw new api.ApiError("No se pudo confirmar la respuesta. Pulsa Reintentar.", { timeout: true });
    }
    if (r.estado === "recibido") { // otra ejecución sigue en curso: se espera, sin duplicar costo
      ui.setCargando(true, "La solicitud sigue en proceso…");
      r = await recuperar(pendiente.cid, pendiente.rid);
      if (!r) throw new api.ApiError("La respuesta aún no está lista. Pulsa Reintentar.", { timeout: true });
    }
    if (r.estado === "fuera_de_tema") { // rechazada por el clasificador: no se guardó en RDS
      ui.agregarAviso(r.mensaje);
      estado.pendiente = null;
      return;
    }
    ui.agregarMensaje("assistant", r.respuesta, r.creada_en);
    estado.pendiente = null;
    await refrescarLista();
  } catch (e) {
    ui.mostrarError(e.message || "No se pudo completar la consulta.", Boolean(estado.pendiente) && e.estado !== 400);
  } finally {
    estado.enCurso = false;
    ui.setCargando(false);
    ui.bloquearEnvio(!estado.actual && !estado.nueva);
    $("btn-nueva").disabled = false;
  }
}

$("limite").textContent = String(CONFIG.MAX_PREGUNTA);
$("entrada").addEventListener("input", ui.actualizarContador);
$("entrada").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); enviar(); } });
$("btn-nueva").addEventListener("click", iniciarNueva);
$("form-enviar").addEventListener("submit", (e) => { e.preventDefault(); enviar(); });
$("btn-reintentar").addEventListener("click", () => enviar(true));
$("btn-refrescar").addEventListener("click", refrescarLista);
iniciarNueva(); // se puede escribir de inmediato: la conversación se crea con la primera pregunta
refrescarLista(); // recupera el historial DEMO al recargar, sin login
