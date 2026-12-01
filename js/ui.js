import { renderizarMarkdown } from "./markdown.js";
const $ = (id) => document.getElementById(id);
const ETIQUETA_ROL = { user: "Tú", assistant: "Asistente" };

// Fechas del backend: ISO UTC (…Z). Se muestran en la hora local del navegador.
export function horaLocal(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" });
}

export function renderLista(convs, actualId, onSelect) {
  const ul = $("lista");
  ul.replaceChildren();
  $("lista-vacia").classList.toggle("d-none", convs.length > 0);
  for (const c of convs) {
    const li = document.createElement("li");
    li.className = "list-group-item";
    const b = document.createElement("button");
    b.type = "button";
    b.className = "conv-btn";
    if (c.id === actualId) b.setAttribute("aria-current", "true");
    const t = document.createElement("strong");
    t.textContent = c.titulo; // textContent: nunca HTML
    const s = document.createElement("small");
    s.textContent = `${c.tema} · ${c.total_mensajes} mensajes · ${horaLocal(c.actualizada_en)}`;
    b.append(t, s);
    b.addEventListener("click", () => onSelect(c));
    li.append(b);
    ul.append(li);
  }
}

export function setListaCargando(on) { $("lista-cargando").classList.toggle("d-none", !on); }

export function encabezado(conv) {
  $("chat-titulo").textContent = conv ? conv.titulo : "Selecciona o inicia una conversación";
  $("chat-tema").textContent = conv ? `Tema: ${conv.tema}` : "";
  const hay = Boolean(conv);
  $("entrada").disabled = !hay;
  $("btn-enviar").disabled = !hay;
}

// Conversación nueva: aún no existe en RDS; se crea con la primera pregunta (tema y título automáticos).
export function modoNueva() {
  $("chat-titulo").textContent = "Nueva conversación";
  $("chat-tema").textContent = "Escribe y envía: la conversación, su título y su tema se crean automáticamente.";
  $("entrada").disabled = false;
  $("btn-enviar").disabled = false;
  const p = document.createElement("p");
  p.id = "mensajes-vacio";
  p.className = "text-muted mb-0";
  p.textContent = "Escribe tu primera pregunta sobre TIC (IA, redes, programación, bases de datos o IoT).";
  $("mensajes").replaceChildren(p);
}

// Aviso del sistema (p. ej. pregunta fuera de tema): no se guarda en la base de datos.
export function agregarAviso(texto) {
  $("mensajes-vacio")?.remove();
  const d = document.createElement("div");
  d.className = "burbuja aviso";
  d.append(document.createTextNode(texto));
  const meta = document.createElement("span");
  meta.className = "meta";
  meta.textContent = "Aviso · no se guardó";
  d.append(meta);
  $("mensajes").append(d);
  $("mensajes").scrollTop = $("mensajes").scrollHeight;
}

export function limpiarMensajes() {
  $("mensajes").replaceChildren();
  $("mensajes-vacio")?.remove();
}

export function agregarMensaje(rol, texto, iso) {
  $("mensajes-vacio")?.remove();
  const d = document.createElement("div");
  d.className = `burbuja ${rol}`;
  if (rol === "assistant") {
    // Respuestas del asistente: Markdown sanitizado (marked + DOMPurify), también para el historial guardado.
    const md = document.createElement("div");
    md.className = "md";
    try { renderizarMarkdown(texto, md); } catch { md.textContent = texto; }
    d.append(md);
  } else {
    d.append(document.createTextNode(texto)); // mensajes del usuario: texto plano, jamás innerHTML
  }
  const meta = document.createElement("span");
  meta.className = "meta";
  meta.textContent = `${ETIQUETA_ROL[rol] || rol}${iso ? " · " + horaLocal(iso) : ""}`;
  d.append(meta);
  $("mensajes").append(d);
  $("mensajes").scrollTop = $("mensajes").scrollHeight;
}

export function mostrarVacio() {
  const p = document.createElement("p");
  p.id = "mensajes-vacio";
  p.className = "text-muted mb-0";
  p.textContent = "Esta conversación aún no tiene mensajes. Escribe tu primera pregunta.";
  $("mensajes").replaceChildren(p);
}

export function setCargando(on, texto = "Consultando al asistente…") {
  $("estado-carga").classList.toggle("d-none", !on);
  $("estado-carga").classList.toggle("d-flex", on);
  $("estado-texto").textContent = texto;
  $("btn-enviar").setAttribute("aria-busy", String(on));
}

export function bloquearEnvio(on) { $("btn-enviar").disabled = on; $("btn-nueva").disabled = on; }
export function entradaHabilitada(on) { $("entrada").disabled = !on; $("btn-enviar").disabled = !on; }

export function mostrarError(mensaje, reintentable = false) {
  $("mensaje-error").textContent = mensaje;
  $("btn-reintentar").classList.toggle("d-none", !reintentable);
  $("area-error").classList.remove("d-none");
}
export function ocultarError() { $("area-error").classList.add("d-none"); }

export function actualizarContador() { $("contador").textContent = String($("entrada").value.length); }
export function leerIntegracion() { return document.querySelector('input[name="integracion"]:checked')?.value ?? ""; }
