# Cambios recientes

### 2026-12-06 — Checkout individual de Aula con Wallet Routicket
- Endpoint de Routicket publicado en `/plugins/bank2/user/aula_course_purchase.php`; lint remoto y `OPTIONS` 204 confirmados. Cobra $10 MXN por curso, valida OAuth Wallet, serializa cargos por usuario y evita duplicados por curso.
<<<<<<< HEAD
- Aula guarda el acceso en el almacén privado y entrega el HTML tras validar una cookie firmada. El código del sitio sigue pendiente de publicar porque `main` local y GitHub divergieron.
- No se hizo un cargo real: este entorno no tiene la sesión OAuth del usuario. Para probarlo, iniciar sesión en Aula y confirmar una sola compra de demo.

### 2026-12-06 — Aula Premium: checkout Wallet y acceso protegido (local)
- Se conectó una membresía de catálogo completo a $250 MXN por 30 días: ver saldo, agregar saldo SPEI, volver a validar/actualizar, comprar con OAuth Wallet y regresar al curso solicitado.
- Los depósitos MXN verificados se abonan al ledger MXN; la consulta de fondeos usa `limit`/`marker=fid`. Se añadió compra Routicket idempotente, con cargo y abono al user 31 en una transacción.
- Se firma una cookie HttpOnly de membresía y Routing Middleware protege rutas de cursos, exámenes y fuentes Markdown; Aula Premium y Routicket Pro habilitan acceso. Las notas y CTAs de precio piloto por curso fueron sustituidos.
- Cambios locales, no publicados ni verificados con un pago real. Primero desplegar el endpoint Routicket; luego Vercel y prueba controlada de pago/idempotencia.
=======
- Aula guarda el acceso en el almacén privado y entrega el HTML tras validar una cookie firmada. El sitio se publicó en GitHub tras unir los commits divergentes; queda confirmar el despliegue automático de Vercel.
- No se hizo un cargo real: este entorno no tiene acceso a la sesión OAuth del usuario. Para probarlo, iniciar sesión en Aula y confirmar una sola compra de demo.
>>>>>>> de4e9509e6c5b625169bd4634538a8521ff88721

### 2026-12-06 — Wallet visible en sidebar y CTA de compra en tarjetas
- El saldo de Routicket aparece arriba del sidebar, sincronizado con el chip del encabezado; el control de ojo permite ocultarlo y recordar la preferencia. Sin sesión ofrece conectar Wallet.
- Las diez tarjetas piloto y las páginas de curso quedan preparadas para el checkout de $10 MXN; el código de compra está conectado localmente y espera publicarse junto con el API de Aula.

### 2026-12-06 — Wallet y precios piloto de cursos
- Corregido el lector de saldo: Routicket publica el endpoint OAuth en `/oauth/wallet.php` y devuelve el saldo como `wallet.MXN`; la ruta anterior `/plugins/bank2/api/wallet_me.php` responde 404.
- Diez cursos existentes muestran el precio piloto de $10 MXN: De cero a vender, Tu asistente de IA de 0 a 100, Automatización con tu asistente de IA, Marketing en redes sociales, Campañas publicitarias, Ventas por WhatsApp y compraventa, Negocios locales, Contabilidad básica, Excel e Integraciones con Mercado Pago y Mercado Libre.
- El cobro no está activo: Routicket sí tiene `/bank2/curso_buy.php` para cursos de `cursosx`, con sesión web y matrícula, pero no para los slugs estáticos de este sitio. Revisión de producción: solo siete cursos publicados pertenecen a la cuenta dueña; otros listados son de terceros. El contenido de Aula sigue abierto, así que el catálogo avisa y no intenta descontar saldo.

### 2026-12-05 — OAuth y portada en producción
- Confirmado el enlace de acceso desplegado; Routicket valida app, scopes y callback, y responde con redirección a `/login/v2/`. El proxy de token de Vercel reenvía un POST ficticio hasta OAuth y devuelve el rechazo PKCE esperado.
- La portada ahora organiza los cursos y temas de “Lo nuevo” en grids adaptables; suma más de 30 ajustes de jerarquía, espacios, lectura, estados, interacción, accesibilidad y respuesta móvil.

### 2026-12-05 — Acceso Routicket OAuth más confiable
- El acceso ahora navega a una página mínima propia que inicia PKCE S256 y `state`, independientemente del JavaScript general de Aula Conjunta.
- Se conserva el callback y el intercambio de token actuales. Falta desplegar y verificar el flujo completo en producción; desde este entorno la consulta al endpoint Routicket expiró por timeout.
