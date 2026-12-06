# Aula Conjunta · Routicket

Campus de cursos y aprendizaje. El inicio de sesión usa OAuth 2.0 con PKCE de Routicket. La callback registrada debe permanecer exactamente en `https://aulaconjunta.vercel.app/`; el `client_secret` nunca se envía al navegador.

## Datos de alumnos y sincronización

- El avance, puntos, evaluaciones de actividades y último paso se sincronizan después de iniciar sesión.
- La identidad y clave del registro es el correo de Routicket normalizado a minúsculas. El servidor vuelve a consultar `userinfo` con el access token y no confía en un correo enviado por el navegador.
- El avance local se separa por correo en cada navegador. El servidor mantiene el registro canónico como JSON cifrado en el repositorio privado `aulaconjunta-data`, fuera del repositorio público del sitio.
- El registro admite hasta 200 alumnos. La portada muestra los lugares disponibles; el servidor rechaza nuevas cuentas al llenarse el cupo.
- `panel.html` permite consultar perfiles, avances y evaluaciones con una sesión administrativa HttpOnly. Configura la contraseña como variable de entorno; no se guarda en el repositorio.
- Las evaluaciones registradas son los intentos/completados de las actividades que ya existen en los cursos; todavía no hay exámenes formales separados.
- Los alumnos pueden activar recordatorios desde **Mi estudio → Preferencias**. En el plan Hobby, Vercel ejecuta el Cron una vez al día a las 09:00 UTC; revisa inactividad de 24 horas y envía avisos pendientes con enlace al último paso.
- El panel puede enviar bajo demanda un resumen por correo. Falta definir un destinatario y una periodicidad antes de automatizar esos reportes.
- El chat general es para alumnos registrados y las salas por curso requieren Routicket Pro activo. Ably distribuye mensajes al instante; el servidor verifica OAuth y permisos, limita cada token a una sala y publica los mensajes. El historial persistente requiere activar “Persist all messages” para `aula-conjunta-chat-*` en las reglas de canales de Ably.
- La app solicita el scope OAuth `wallet` y muestra el saldo Routicket de solo lectura mediante `GET https://routicket.com/oauth/wallet.php` (`wallet.MXN`). Routicket tiene una compra existente con Wallet para cursos de su base `cursosx` (`/bank2/curso_buy.php`), pero usa sesión web y matrícula de esa base; no compra los cursos estáticos de este sitio.
- La compra de los cursos estáticos no está habilitada: no hay un endpoint OAuth de débito idempotente para ellos y su contenido se publica como HTML abierto. El precio piloto no se cobra hasta conectar un acceso protegido real.
- Diez cursos muestran un precio piloto de $10 MXN. El aviso del catálogo aclara que no se descuenta saldo mientras el cobro y el acceso protegido no estén conectados.
- Routicket Pro se verifica del lado servidor mediante el estado de suscripción de Routicket. Se conserva separado del precio informativo de Aula Conjunta.
- Las páginas de curso todavía son HTML público estático. La insignia y las salas reconocen Routicket Pro, pero proteger el contenido de las lecciones requiere moverlo a almacenamiento privado y servirlo después de validar la suscripción.

## Configuración requerida en Vercel

1. Configura `GITHUB_DATA_TOKEN` (token fine-grained con Contents read/write limitado a `aulaconjunta-data`), `GITHUB_DATA_REPO=iDavidMorales/aulaconjunta-data` y `GITHUB_DATA_BRANCH=main`. El token se utiliza solo en el servidor. Los datos personales se cifran con AES-256-GCM antes de guardarse en GitHub; configura también `GITHUB_DATA_ENCRYPTION_KEY` con una clave Base64 de 32 bytes. Las escrituras usan SHA para detectar conflictos.
2. Configura estas variables de entorno en Production (y Preview si corresponde):
   - `AULACONJUNTA_PANEL_PASSWORD`: contraseña administrativa fuerte.
   - `AULACONJUNTA_PANEL_SESSION_SECRET`: secreto aleatorio largo para firmar la sesión del panel.
   - `CRON_SECRET`: secreto aleatorio para autenticar el Cron de recordatorios.
   - `RESEND_API_KEY`: clave de envío de Resend.
   - `AULACONJUNTA_FROM_EMAIL`: remitente validado en Resend.
   - `ABLY_API_KEY`: llave privada Ably con permisos de publicación, historial y emisión de tokens; nunca se envía al navegador.
3. En Ably, activa “Persist all messages” para el namespace `aula-conjunta-chat-*` si quieres historial durable.
4. Despliega para habilitar `/api/aula-conjunta` y el Cron diario definido en `vercel.json`.

El backend usa una función de Vercel para acceder al repositorio privado de GitHub, verificar sesiones Routicket y enviar correos. Los datos se escriben en el repositorio privado; nunca deben copiarse al repositorio público. La API puede responder temporalmente con 503 si GitHub limita solicitudes o el token carece de permisos.

## Desarrollo local

Sirve la carpeta raíz con un servidor estático para revisar la interfaz. Las funciones de API, la sincronización privada, OAuth, Wallet, Routicket Pro, Ably y correo requieren el despliegue y las variables indicadas arriba.

El contenido se genera desde fuentes Markdown mediante `fuentes/generar-estatico.py`. La capa compartida de interfaz está en `campus.js` y `campus.css`; las páginas del panel y comunidad usan `panel.*` y `comunidad.*`.
