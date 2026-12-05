# Aula Conjunta · Routicket

Campus de cursos y aprendizaje. El inicio de sesión usa OAuth 2.0 con PKCE de Routicket. La callback registrada debe permanecer exactamente en `https://aulaconjunta.vercel.app/`; el `client_secret` nunca se envía al navegador.

## Datos de alumnos y sincronización

- El avance, puntos, evaluaciones de actividades y último paso se sincronizan después de iniciar sesión.
- La identidad y clave del registro es el correo de Routicket normalizado a minúsculas. El servidor vuelve a consultar `userinfo` con el access token y no confía en un correo enviado por el navegador.
- El avance local se separa por correo en cada navegador. El servidor mantiene el registro canónico en un único JSON privado de Vercel Blob (`aula-conjunta/alumnos.json`).
- El registro admite hasta 200 alumnos. La portada muestra los lugares disponibles; el servidor rechaza nuevas cuentas al llenarse el cupo.
- `panel.html` permite consultar perfiles, avances y evaluaciones con una sesión administrativa HttpOnly. Configura la contraseña como variable de entorno; no se guarda en el repositorio.
- Las evaluaciones registradas son los intentos/completados de las actividades que ya existen en los cursos; todavía no hay exámenes formales separados.
- Los alumnos pueden activar recordatorios desde **Mi estudio → Preferencias**. En el plan Hobby, Vercel ejecuta el Cron una vez al día a las 09:00 UTC; revisa inactividad de 24 horas y envía avisos pendientes con enlace al último paso.
- El panel puede enviar bajo demanda un resumen por correo. Falta definir un destinatario y una periodicidad antes de automatizar esos reportes.
- El chat requiere iniciar sesión y tener un registro de alumno; conserva hasta 1,000 mensajes recientes por categoría durante 30 días.

## Configuración requerida en Vercel

1. Conecta una tienda de Vercel Blob **privada** al proyecto. La API guarda allí el JSON con escrituras condicionales para reducir conflictos de sincronización.
2. Configura estas variables de entorno en Production (y Preview si corresponde):
   - `AULACONJUNTA_PANEL_PASSWORD`: contraseña administrativa fuerte.
   - `AULACONJUNTA_PANEL_SESSION_SECRET`: secreto aleatorio largo para firmar la sesión del panel.
   - `CRON_SECRET`: secreto aleatorio para autenticar el Cron de recordatorios.
   - `RESEND_API_KEY`: clave de envío de Resend.
   - `AULACONJUNTA_FROM_EMAIL`: remitente validado en Resend.
3. Despliega para habilitar `/api/aula-conjunta` y el Cron diario definido en `vercel.json`.

El backend requiere una función de Vercel para proteger el Blob, verificar sesiones Routicket y enviar correos. Es una sola función de API; los archivos estáticos siguen sirviéndose directamente.

## Desarrollo local

Sirve la carpeta raíz con un servidor estático para revisar la interfaz. Las funciones de API, el Blob, OAuth y el correo requieren el despliegue y las variables indicadas arriba.

El contenido se genera desde fuentes Markdown mediante `fuentes/generar-estatico.py`. La capa compartida de interfaz está en `campus.js` y `campus.css`; las páginas del panel y comunidad usan `panel.*` y `comunidad.*`.
