# Cambios recientes

### 2026-12-06 — Apertura directa del HTML comprado
- La página puente de una compra validada ya no reemplaza el documento con `document.write`. Tras comprobar sesión, propiedad y HTML, navega a la respuesta HTML protegida; esta conserva la ruta pública del curso y resuelve correctamente los recursos relativos.
- Objetivo: evitar el cargador/página en blanco en la ruta dinámica tras una compra. No se hizo un nuevo cargo. Node syntax check y diff-check correctos.

### 2026-12-06 — Historial de compras y reapertura segura de cursos
- El endpoint de acceso devuelve un historial mínimo de compras confirmadas (curso, fecha, precio y referencia), sin exponer datos de otros estudiantes.
- El catálogo añade “Mis compras” con acceso directo a cada curso. Cada apertura renueva la cookie firmada y comprueba que el HTML privado cargue; ante un error deja reintentar sin volver a cobrar.
- Si no se puede verificar el estado de una compra, el CTA ahora reintenta la consulta de acceso y aclara que no hará un cargo.
- Node syntax check y `git diff --check` correctos. Despliegue aún pendiente: Vercel rechazó builds de `main` por límite de 24 horas; pendiente probar el historial y contenido con la sesión del comprador.

### 2026-12-06 — Checkout individual de Aula con Wallet Routicket
- Endpoint de Routicket publicado en `/plugins/bank2/user/aula_course_purchase.php`; lint remoto y `OPTIONS` 204 confirmados. Cobra $10 MXN por curso, valida OAuth Wallet, serializa cargos por usuario y evita duplicados por curso.
- Aula guarda el acceso en el almacén privado y entrega HTML tras validar una cookie firmada. Vercel sirve el checkout y protege la ruta individual; sin cookie responde con redirección al catálogo y la API privada devuelve 403, como se espera.
- El usuario reporta que la pantalla confirmó el pago, pero la vista individual quedó en blanco. Se añadió una verificación previa de acceso y contenido; si falla, la página mostrará un reintento y conservará el estado de compra. No se repitió ningún cargo ni se consultó el ledger.

### 2026-12-06 — Wallet visible en sidebar y CTA de compra en tarjetas
- El saldo de Routicket aparece arriba del sidebar, sincronizado con el chip del encabezado; el control de ojo permite ocultarlo y recordar la preferencia. Sin sesión ofrece conectar Wallet.
- Las diez tarjetas piloto ofrecen compra individual por $10 MXN con Wallet; antes de abrir la página, el sitio vuelve a emitir la cookie de acceso y valida que el HTML privado esté listo.

### 2026-12-06 — Wallet y precios piloto de cursos
- Corregido el lector de saldo: Routicket publica el endpoint OAuth en `/oauth/wallet.php` y devuelve el saldo como `wallet.MXN`; la ruta anterior `/plugins/bank2/api/wallet_me.php` responde 404.
- Diez cursos existentes muestran el precio piloto de $10 MXN: De cero a vender, Tu asistente de IA de 0 a 100, Automatización con tu asistente de IA, Marketing en redes sociales, Campañas publicitarias, Ventas por WhatsApp y compraventa, Negocios locales, Contabilidad básica, Excel e Integraciones con Mercado Pago y Mercado Libre.
- Estado previo a la integración de hoy: el checkout para estos slugs no existía y las páginas eran públicas. Se reemplazó por compras de $10 MXN con Wallet y entrega desde almacenamiento privado tras validar el acceso.

### 2026-12-05 — OAuth y portada en producción
- Confirmado el enlace de acceso desplegado; Routicket valida app, scopes y callback, y responde con redirección a `/login/v2/`. El proxy de token de Vercel reenvía un POST ficticio hasta OAuth y devuelve el rechazo PKCE esperado.
- La portada ahora organiza los cursos y temas de “Lo nuevo” en grids adaptables; suma más de 30 ajustes de jerarquía, espacios, lectura, estados, interacción, accesibilidad y respuesta móvil.

### 2026-12-05 — Acceso Routicket OAuth más confiable
- El acceso ahora navega a una página mínima propia que inicia PKCE S256 y `state`, independientemente del JavaScript general de Aula Conjunta.
- Se conserva el callback y el intercambio de token actuales. Falta desplegar y verificar el flujo completo en producción; desde este entorno la consulta al endpoint Routicket expiró por timeout.
