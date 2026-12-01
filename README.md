# 3.5 Plataforma conversacional · Chat

Web estática (HTML5, Bootstrap 5, JS ES Modules) en **MODO DEMO**: sin login, conversaciones ficticias compartidas. Todas las operaciones llegan al Webhook de n8n (`js/config.js` → `WEBHOOK_URL`); el navegador no conoce `X-Lab-Key`, claves MySQL ni OpenAI. Los mensajes del usuario se pintan con `textContent`; las respuestas del asistente se renderizan como **Markdown sanitizado** (`js/markdown.js`: marked + DOMPurify + highlight.js, en `vendor/`, sin CDN): títulos, negritas, cursivas, listas, tablas, citas, enlaces (solo http/https/mailto, `rel="noopener noreferrer nofollow"`) y bloques de código con resaltado y botón Copiar. El HTML crudo se muestra como texto y no se permiten imágenes, scripts, estilos ni formularios. Vale también para el historial guardado.

**Modo claro/oscuro:** botón en la barra superior; respeta la preferencia del sistema y recuerda tu elección (`js/theme.js`).

Flujo: al abrir el Chat ya se puede escribir: no hay formulario ni botón obligatorio; la primera pregunta crea la conversación (el botón "+ Nuevo" del historial solo sirve para empezar otro chat) (n8n deduce el tema con IA y genera el título). Si la pregunta no es de TIC, se muestra un aviso y no se guarda nada.

Ejecutar local: `python -m http.server 8000` y abrir `http://localhost:8000` (no `file://`).
Publicar: *Settings → Pages → Deploy from a branch → main / (root)*. Asegura que el Webhook de n8n permita el origen de tu Pages (CORS, incluido el preflight).
Contrato y arquitectura: ver el README de la raíz del proyecto.
