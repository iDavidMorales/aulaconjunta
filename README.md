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
- El chat general es para alumnos registrados y las salas por curso requieren Aula Premium o Routicket Pro vigente. Ably distribuye mensajes al instante; el servidor verifica OAuth y permisos, limita cada token a una sala y publica los mensajes. El historial persistente requiere activar “Persist all messages” para `aula-conjunta-chat-*` en las reglas de canales de Ably.
- La app solicita el scope OAuth `wallet` y muestra el saldo Routicket de solo lectura mediante `GET https://routicket.com/oauth/wallet.php` (`wallet.MXN`).

## Aula Premium · pago y acceso a cursos

- El plan cuesta **$250 MXN por 30 días** y da acceso al catálogo de Aula Conjunta. No renueva automáticamente. El estado de Routicket Pro también habilita los cursos mientras esté vigente.
- `premium.html` consulta Wallet y permite iniciar sesión, depositar SPEI, validar el fondeo y volver a actualizar el saldo. `plugins/bank2/user/fondos.php` acredita en MXN las entradas de Bitso cuya moneda sea MXN; cripto continúa abonándose como USDC. El reclamo MXN y su registro de fondeo se guardan en una transacción.
- `plugins/bank2/user/aula_premium_purchase.php` valida un token OAuth de Aula con scope `wallet`, bloquea compras simultáneas por usuario, descuenta $250 MXN con una clave idempotente y acredita la cuenta Routicket 31 dentro de la misma transacción. Una compra repetida dentro de los 30 días no cobra de nuevo.
- `api/aula-conjunta.js` registra la membresía en el archivo privado cifrado de alumnos y emite una cookie HttpOnly firmada. `premium-proxy.js` valida la cookie antes de servir páginas de cursos, exámenes y fuentes Markdown; usuarios sin acceso van a `premium.html` y regresan al curso solicitado tras pagar. Los enlaces de cursos y Mi estudio llevan al plan.
- El bono de bienvenida de Aula se mantiene independiente: no se resta de Wallet ni del precio Premium.
- El código está preparado localmente, **aún no publicado**. Publica primero el endpoint PHP de Routicket; después despliega Aula Conjunta para activar el checkout y las reglas de acceso. Antes de anunciar cobros, se requiere probar en producción controlada con una compra autorizada de $250 MXN, verificar el cargo/abono, el acceso en otra ruta y el vencimiento, y comprobar que un segundo envío idempotente no cobre otra vez.

## Configuración requerida en Vercel

1. Configura `GITHUB_DATA_TOKEN` (token fine-grained con Contents read/write limitado a `aulaconjunta-data`), `GITHUB_DATA_REPO=iDavidMorales/aulaconjunta-data` y `GITHUB_DATA_BRANCH=main`. El token se utiliza solo en el servidor. Los datos personales se cifran con AES-256-GCM antes de guardarse en GitHub; configura también `GITHUB_DATA_ENCRYPTION_KEY` con una clave Base64 de 32 bytes. Las escrituras usan SHA para detectar conflictos.
2. Configura estas variables de entorno en Production (y Preview si corresponde):
   - `AULACONJUNTA_PANEL_PASSWORD`: contraseña administrativa fuerte.
   - `AULACONJUNTA_PANEL_SESSION_SECRET`: secreto aleatorio largo para firmar la sesión del panel.
   - `CRON_SECRET`: secreto aleatorio para autenticar el Cron de recordatorios.
   - `RESEND_API_KEY`: clave de envío de Resend.
   - `AULACONJUNTA_FROM_EMAIL`: remitente validado en Resend.
   - `ABLY_API_KEY`: llave privada Ably con permisos de publicación, historial y emisión de tokens; nunca se envía al navegador.
   - `GITHUB_DATA_ENCRYPTION_KEY` también firma las cookies de acceso Premium mediante una clave derivada con contexto separado; debe seguir siendo una clave Base64 de 32 bytes y no puede incluirse en el cliente.
3. En Ably, activa “Persist all messages” para el namespace `aula-conjunta-chat-*` si quieres historial durable.
4. Instala la dependencia `@vercel/functions` del `package.json` y despliega para habilitar `/api/aula-conjunta`, el proxy de rutas Premium y el Cron diario definido en `vercel.json`.

El backend usa una función de Vercel para acceder al repositorio privado de GitHub, verificar sesiones Routicket y enviar correos. Los datos se escriben en el repositorio privado; nunca deben copiarse al repositorio público. La API puede responder temporalmente con 503 si GitHub limita solicitudes o el token carece de permisos.

## Desarrollo local

Sirve la carpeta raíz con un servidor estático para revisar la interfaz. Las funciones de API, la sincronización privada, OAuth, Wallet, Routicket Pro, Ably y correo requieren el despliegue y las variables indicadas arriba.

El contenido se genera desde fuentes Markdown mediante `fuentes/generar-estatico.py`. La capa compartida de interfaz está en `campus.js` y `campus.css`; las páginas del panel y comunidad usan `panel.*` y `comunidad.*`.

## Distribución pública de cursos · RSS & API

El catálogo público se puede consumir desde otros sitios sin exponer cuentas, progreso, compras ni contenido privado de los cursos:

- JSON: `https://aulaconjunta.vercel.app/api/courses-feed?format=json`
- RSS 2.0: `https://aulaconjunta.vercel.app/api/courses-feed?format=rss`

El endpoint lee el bloque `datos-cursos` de la portada publicada, valida los slugs y devuelve título, URL canónica, número de lecciones y actividades. Se actualiza al cambiar el catálogo de la portada; la respuesta se almacena en caché durante 5 minutos y permite consumo cross-origin (CORS). No publica precios porque el catálogo no contiene una fuente de precios fiable y estos deben confirmarse en la ficha del curso. El acceso y la compra siguen validándose dentro de Aula Conjunta.

Ejemplo de consumo desde otra web:

```js
const response = await fetch("https://aulaconjunta.vercel.app/api/courses-feed?format=json");
const catalog = await response.json();

catalog.courses.forEach(course => {
  console.log(course.title, course.url);
});
```

En el Panel administrativo aparece el apartado **Distribución de cursos · RSS & API** con ambos enlaces. La portada anuncia el RSS mediante `rel="alternate"` para facilitar su descubrimiento.
