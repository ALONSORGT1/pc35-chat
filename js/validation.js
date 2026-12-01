import { CONFIG } from "./config.js";

// Catálogo homologado (IDs del script 02_datos_prueba.sql).
export const TEMAS = [
  { id: 1, clave: "ia", nombre: "Inteligencia artificial" },
  { id: 2, clave: "redes", nombre: "Redes" },
  { id: 3, clave: "programacion", nombre: "Programación" },
  { id: 4, clave: "bases_datos", nombre: "Bases de datos" },
  { id: 5, clave: "iot", nombre: "Internet de las cosas" },
];
export const INTEGRACIONES = ["nativo", "http"];

export function normalizar(texto) {
  return String(texto ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
}

export function validarPregunta({ pregunta, integracion }) {
  const p = normalizar(pregunta);
  let error = "";
  if (!p) error = "Escribe tu pregunta.";
  else if (p.length > CONFIG.MAX_PREGUNTA) error = `La pregunta no puede superar ${CONFIG.MAX_PREGUNTA} caracteres.`;
  else if (!INTEGRACIONES.includes(integracion)) error = "Selecciona una integración válida.";
  return { valido: !error, error, pregunta: p };
}
