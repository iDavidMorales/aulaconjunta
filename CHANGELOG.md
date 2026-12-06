# Cambios recientes

### 2026-12-06 — Checkout individual de Aula con Wallet Routicket
- Endpoint de Routicket publicado en `/plugins/bank2/user/aula_course_purchase.php`; lint remoto y `OPTIONS` 204 confirmados. Cobra $10 MXN por curso, valida OAuth Wallet, serializa cargos por usuario y evita duplicados por curso.
- Aula guarda el acceso en el almacén privado y entrega el HTML tras validar una cookie firmada. El checkout está conectado en GitHub; falta confirmar el despliegue automático de Vercel.
- No se hizo un cargo real: este entorno no tiene acceso a la sesión OAuth del usuario. Para probarlo, iniciar sesión en Aula y confirmar una sola compra de demo.

### 2026-12-06 — Wallet visible en sidebar y CTA de compra en tarjetas
- El saldo de Routicket aparece arriba del sidebar, sincronizado con el chip del encabezado; el control de ojo permite ocultarlo y recordar la preferencia. Sin sesión ofrece conectar Wallet.
- Las diez tarjetas piloto ofrecen compra individual por $10 MXN con Wallet; el checkout quedó publicado en GitHub y el endpoint de Routicket está activo.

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
