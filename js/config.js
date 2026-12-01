// Solo datos públicos. NUNCA pongas aquí LAB_API_KEY, claves MySQL ni la API Key de OpenAI.
export const CONFIG = {
  // Production URL del Webhook de n8n (workflow "3.5 Plataforma conversacional - IA").
  WEBHOOK_URL: "https://iteon.app.n8n.cloud/webhook/15f9ba26-afbd-4603-988a-ba537de073a7",
  TIMEOUT_MS: 60000,
  MAX_PREGUNTA: 1000,
  // Tras un timeout se consulta el estado de la MISMA request_id antes de rendirse.
  POLL_INTERVALO_MS: 3000,
  POLL_INTENTOS: 8,
};
