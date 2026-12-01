import { CONFIG } from "./config.js";

export class ApiError extends Error {
  constructor(mensaje, { estado = 0, codigo = "", timeout = false } = {}) {
    super(mensaje);
    Object.assign(this, { estado, codigo, timeout });
  }
}

const MENSAJES = {
  400: "Revisa los datos e inténtalo de nuevo.",
  401: "El servicio no está autorizado en este momento.",
  404: "No se encontró lo solicitado.",
  409: "Esa solicitud ya se había enviado con otro contenido.",
  429: "Hay demasiadas consultas. Espera un momento.",
  502: "El asistente no respondió correctamente. Inténtalo de nuevo.",
  504: "El servicio tardó demasiado. Inténtalo de nuevo.",
};

// Todas las operaciones del Chat pasan por el Webhook de n8n (sin X-Lab-Key ni JWT).
async function llamar(payload) {
  if (!CONFIG.WEBHOOK_URL) throw new ApiError("La URL del Webhook aún no está configurada.");
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), CONFIG.TIMEOUT_MS);
  let resp;
  try {
    resp = await fetch(CONFIG.WEBHOOK_URL, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (e) {
    if (e.name === "AbortError") throw new ApiError("La consulta tardó demasiado.", { timeout: true });
    throw new ApiError("No se pudo conectar con el servicio (red o permisos de origen).", { timeout: true });
  } finally {
    clearTimeout(t);
  }
  let json = null;
  try { json = await resp.json(); } catch { /* cuerpo no JSON */ }
  if (!resp.ok || !json || json.ok === false) {
    const msg = json?.error?.message || MENSAJES[resp.status] || "No se pudo completar la operación.";
    throw new ApiError(msg, { estado: resp.status, codigo: json?.error?.code || "" });
  }
  return json;
}

// Tema y título automáticos: n8n clasifica la primera pregunta y rechaza lo que no sea de TIC (estado "fuera_de_tema").
export const crearConversacion = (pregunta) => llamar({ accion: "crear_conversacion", pregunta });
export const listarConversaciones = (limit = 50, offset = 0) => llamar({ accion: "listar_conversaciones", limit, offset });
export const obtenerMensajes = (conversation_id, limit = 100, offset = 0) =>
  llamar({ accion: "obtener_mensajes", conversation_id, limit, offset });
export const enviarMensaje = (conversation_id, request_id, pregunta, integracion) =>
  llamar({ accion: "enviar_mensaje", conversation_id, request_id, pregunta, integracion });
export const consultarEstado = (conversation_id, request_id) =>
  llamar({ accion: "consultar_estado", conversation_id, request_id });
