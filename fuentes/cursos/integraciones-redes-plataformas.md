> Curso nuevo — BORRADOR 4 dic 2026. Nivel intermedio: se asume que el estudiante ya programa lo básico y ya hizo el curso de integraciones con Mercado Pago y Mercado Libre. Rutas y conceptos verificados en la documentación pública (developers.pinterest.com, AliExpress Open Platform, Meta Graph API, X API v2) y, para Routicket, solo lo documentado en el workspace. Nunca credenciales reales: solo marcadores (TU_ACCESS_TOKEN) y variables de entorno. No publicado.

# Integraciones con redes sociales y plataformas
## Programación intermedia: publica y lee datos con las APIs de Pinterest, AliExpress, Facebook, X y Routicket.

**Para quién:** programadores que ya integraron una API (como Mercado Pago o Mercado Libre) y quieren automatizar publicaciones, catálogos y ventas en redes y plataformas.
**Cómo usarlo:** un módulo por plataforma, en el orden que quieras: cada módulo es independiente. Cada lección trae su explicación corta, un ejemplo corto con marcadores (nunca claves reales) y un ejercicio.
**Regla del curso:** solo lo verificado en la documentación pública de cada plataforma. Si un endpoint o un dato no está verificado, se dice en general o se marca pendiente. Las claves y tokens siempre van como TU_ACCESS_TOKEN y en variables de entorno.

---

## Módulo 1 — Pinterest

**Objetivo:** publicar pines y tableros con la API de Pinterest v5 y entender sus dos niveles de acceso.

### 1.1 Para qué sirve la API de Pinterest
La API de Pinterest sirve para crear tableros y pines desde tu app, leer tus tableros y tus pines, y subir archivos. También tiene una parte de publicidad (campañas, audiencias, catálogos), pero este curso se queda con lo orgánico: publicar contenido y organizarlo en tableros. Todo vive en la misma base: https://api.pinterest.com/v5.
**Ejercicio:** escribe en una línea qué publicarías con la API de Pinterest: pines de tus productos en un tablero (5 minutos).

### 1.2 Acceso Trial y acceso Standard
Pinterest tiene dos niveles de acceso. En Trial puedes probar desde el primer día, pero con límites: unas 1,000 peticiones al día por app, y lo que creas solo lo ves tú. Para que lo que publiques lo vea cualquiera necesitas el acceso Standard: Pinterest te pide un video de tu app funcionando, con el flujo de inicio de sesión, y revisa tu caso de uso. Los tokens de prueba duran 24 horas y sirven para probar, no para dejar nada funcionando.
**Ejercicio:** anota la diferencia en una línea: en Trial solo lo ves tú; en Standard lo ve cualquiera (5 minutos).

### 1.3 OAuth 2.0 y scopes
Pinterest usa OAuth 2.0 con código de autorización: el usuario aprueba en Pinterest, vuelve a tu app con un código y tu servidor lo cambia por un token. Los permisos se piden por scopes: boards:read y boards:write para tableros, pins:read y pins:write para pines, user_accounts:read para tu cuenta. Pide solo los scopes que necesitas: si solo vas a publicar, no pidas leer más de lo necesario.
**Ejercicio:** escribe los 4 scopes para publicar pines: boards:read, boards:write, pins:read y pins:write (5 minutos).

### 1.4 Crea un tablero y un pin
Primero creas el tablero con un POST a /v5/boards y te devuelve su board_id. Después creas el pin con un POST a /v5/pins con ese board_id, un título, una descripción y la URL de la imagen. Para video son más pasos: primero registras la subida con POST /v5/media, subes el archivo, esperas a que diga succeeded y recién ahí creas el pin con ese video. Todo con tu token en la cabecera: Authorization: Bearer TU_ACCESS_TOKEN.
**Ejercicio:** escribe los 2 pasos en orden: crear el tablero y luego crear el pin con su board_id (10 minutos).

---

## Módulo 2 — AliExpress

**Objetivo:** usar AliExpress Open Platform para buscar productos y trabajar con dropshipping y afiliados.

### 2.1 Qué es AliExpress Open Platform
AliExpress Open Platform es la vía oficial para que tu app trabaje con AliExpress: buscar productos, trabajar con dropshipping y con el programa de afiliados. No es una API pública sin registro: primero te registras como desarrollador, te aprueban y creas una aplicación. Sin esa aprobación no hay claves y no hay llamadas.
**Ejercicio:** escribe en una línea qué harías con esta API: buscar productos para tu tienda (5 minutos).

### 2.2 Crea tu app: App Key y App Secret
En la consola de Open Platform creas una aplicación y eliges su tipo: Dropshipping, Afiliados, o desarrollador comercial, según lo que vas a hacer. Al crearla te dan una App Key (se puede mostrar) y un App Secret (va en variable de entorno, nunca en el código). Una app nueva puede tardar unos días en que la revisen antes de que sus claves funcionen.
**Ejercicio:** anota las 2 claves que te da tu app: App Key y App Secret, y dónde va cada una (5 minutos).

### 2.3 La puerta de enlace y las peticiones firmadas
Las llamadas a AliExpress van a una puerta de enlace: https://gw.api.taobao.com/router/rest. Cada petición se firma con tu App Secret: la firma comprueba que la llamada viene de tu app y no de otra. Si la firma está mal, la puerta la rechaza. Por eso el Secret nunca sale de tu servidor: sin él no hay firma y sin firma no hay respuesta.
**Ejercicio:** escribe en una línea la regla: cada petición va firmada con tu App Secret desde tu servidor (5 minutos).

### 2.4 Qué puedes hacer: buscar productos, pedidos y afiliados
Con la API puedes buscar productos para tu tienda, trabajar pedidos de dropshipping y, como afiliado, generar enlaces con tu Tracking ID para ganar comisión por las ventas que refieras. Qué puedes hacer exactamente depende del tipo de tu app y de los permisos que te aprobaron: una app de afiliados no hace lo mismo que una app de vendedor. Antes de programar, revisa en tu consola qué grupos de APIs tiene tu app.
**Ejercicio:** escribe en una línea qué grupo de APIs revisarías primero según tu app: dropshipping o afiliados (5 minutos).

---

## Módulo 3 — Facebook: la Graph API de Meta

**Objetivo:** publicar en tu página de Facebook y leer comentarios y métricas con la Graph API de Meta.

### 3.1 Qué es la Graph API
La Graph API es la API oficial de Meta para Facebook e Instagram: con ella publicas contenido, lees comentarios y sacas métricas. Todo vive en graph.facebook.com, con la versión en la URL (por ejemplo, v18.0). Instagram se maneja con la Instagram Graph API, que vive sobre la misma infraestructura y solo funciona con cuentas Business o Creator conectadas a una página de Facebook.
**Ejercicio:** escribe en una línea qué harías con la Graph API: publicar en tu página y leer comentarios (5 minutos).

### 3.2 Tu app y tus permisos
Primero creas tu app en developers.facebook.com. Después pides los permisos que necesitas: pages_manage_posts para publicar en la página, pages_read_engagement para leer métricas y comentarios, pages_show_list para ver tus páginas. Publicar solo funciona en páginas, no en perfiles personales. Los permisos se aprueban en la revisión de tu app: pide solo los que vas a usar.
**Ejercicio:** anota los 3 permisos para publicar y leer tu página: pages_manage_posts, pages_read_engagement y pages_show_list (5 minutos).

### 3.3 Publica en tu página
Publicar texto es un POST a /{page-id}/feed con el mensaje y tu token de página. Una foto va a /{page-id}/photos con la URL de la imagen, y un video a /{page-id}/videos con la URL del archivo. El token que usas es el de la página, que sacas de /me/accounts con tu token de usuario: no uses el token de usuario para publicar, porque publica como tú y no como la página.
**Ejercicio:** escribe en una línea qué endpoint usarías para un post de texto y cuál para una foto: /feed y /photos (10 minutos).

### 3.4 Lee comentarios y programa publicaciones
Para leer y responder comentarios usas /{post-id}/comments, y para las métricas /{page-id}/insights. Para programar una publicación mandas el mismo POST a /feed con scheduled_publish_time (la fecha en tiempo Unix) y published en falso: la publicación queda programada y sale sola en esa fecha. Si el token caduca (error 190) o falta un permiso (error 200), la API te lo dice en la respuesta: léela antes de reintentar.
**Ejercicio:** anota qué dos campos agregas para programar un post: scheduled_publish_time y published en falso (5 minutos).

---

## Módulo 4 — X (Twitter)

**Objetivo:** publicar y leer con la API v2 de X, entendiendo sus dos modos de autenticación y sus límites.

### 4.1 Qué es la API v2
La API v2 de X vive en api.twitter.com/2 y es la forma oficial de publicar, responder, buscar y leer desde tu app. Todo lo que haces por API pasa por ahí: no hay otra puerta. La documentación oficial está en developer.x.com. Desde 2026 la API es de pago por uso: cada llamada descuenta créditos, así que antes de programar revisa en la consola cuánto cuesta cada operación.
**Ejercicio:** escribe en una línea qué harías con la API v2: publicar posts y leer menciones (5 minutos).

### 4.2 Dos modos: Bearer de app y OAuth 2.0 con PKCE
Hay dos modos y no hacen lo mismo. El Bearer Token de tu app solo lee datos públicos: no puede publicar, porque no hay un usuario en cuyo nombre hacerlo. Para publicar necesitas OAuth 2.0 con código de autorización y PKCE, en nombre de un usuario, con los scopes tweet.write, tweet.read y users.read (y offline.access si quieres que tu app siga publicando después sin que el usuario vuelva a entrar). Las claves van en variables de entorno, como siempre.
**Ejercicio:** anota qué modo publica y cuál solo lee: OAuth 2.0 con PKCE publica; el Bearer de app solo lee (5 minutos).

### 4.3 Publica un post
Publicar es un POST a https://api.twitter.com/2/tweets con tu token de usuario y un cuerpo en JSON con el texto: {"text": "Hola desde mi app"}. La respuesta te da el id del post. También puedes responder a un post (con reply), hacer hilos (respondiéndote a ti mismo) y subir medios primero para adjuntarlos. Un post con enlace cuesta más créditos que uno sin enlace: revisa la consola antes de automatizar.
**Ejercicio:** escribe el JSON mínimo para publicar un post: {"text": "Hola desde mi app"} (5 minutos).

### 4.4 Límites y pago por uso
Aunque pagues por cada llamada, hay límites de frecuencia: para publicar, del orden de 100 por usuario cada 15 minutos y 10,000 por app cada 24 horas. Cada respuesta trae cabeceras con lo que te queda: x-rate-limit-remaining te dice cuántas llamadas te quedan y x-rate-limit-reset cuándo se recarga. Si te pasas, la API te devuelve un error de límite: espera, no reintentes en bucle.
**Ejercicio:** anota qué dos cabeceras mirarías si te da error de límite: x-rate-limit-remaining y x-rate-limit-reset (5 minutos).

---

## Módulo 5 — Routicket

**Objetivo:** usar lo que Routicket ya tiene documentado: entrar con Routicket, leer perfil y saldo, y consultar productos, cupones y mapa.

### 5.1 Qué se puede hacer con la API de Routicket
Routicket tiene varias piezas documentadas que tu app puede usar: entrar con Routicket (OAuth), leer el perfil y el saldo de un usuario, consultar el catálogo de productos y juegos, consultar cupones y alimentar el mapa. No todo está en una sola API pública con referencia completa como las de Meta o X: varias rutas viven en el servidor y en la app. Este módulo usa solo lo documentado; lo que no está verificado se marca pendiente, no se inventa.
**Ejercicio:** escribe en una línea qué pieza usarías primero: entrar con Routicket, el saldo o los productos (5 minutos).

### 5.2 Entra con Routicket: OAuth 2.0 + PKCE
Entrar con Routicket es OAuth 2.0 con código de autorización y PKCE: tu app manda al usuario a routicket.com/oauth/authorize.php, el usuario aprueba y tu servidor cambia el código por un token. Los permisos se piden por scopes: perfil, correo y wallet. Tu app se registra antes y recibe un client_id; el secreto va en una variable de entorno, nunca en el código. Cuando el usuario vuelve, tu app guarda el token y lo usa para leer sus datos.
**Ejercicio:** escribe el flujo en 3 pasos: mandar a authorize, cambiar el código por token, usar el token (10 minutos).

### 5.3 Lee perfil y saldo
Para saber quién es el usuario y cuánto tiene, la vía documentada es la del wallet de juegos: una ruta con token Bearer e idempotencia, que es la forma sana de leer el saldo porque no acredita nada sin autenticar. Otras rutas viejas leen lo mismo por separado, por eso los números no siempre coinciden: usa una sola vía para el saldo y no mezcles varias. Lo que esa ruta devuelve exactamente (campos y formato) se verifica en la documentación del proyecto: pendiente de confirmar en el código.
**Ejercicio:** anota la regla en una línea: una sola vía para leer el saldo, con token Bearer (5 minutos).

### 5.4 Productos, cupones y mapa
El catálogo de productos y juegos se consulta por la API de productos (el lobby muestra más de 200 juegos entre propios y arcade). Los cupones se consultan por la ruta de cupones del servidor, y el mapa se alimenta con su propio feed. Estas rutas existen y se usan en la app y en la web; sus parámetros exactos y sus respuestas no están todos documentados en un solo lugar, así que antes de usar una, verifícala en el código del proyecto o en las notas del equipo: pendiente de confirmar. Nunca adivines una ruta: una ruta adivinada devuelve un error o, peor, nada.
**Ejercicio:** anota qué harías antes de usar una ruta de Routicket: verificarla en la documentación o en el código del proyecto (5 minutos).

---

## Cierre — Cinco plataformas, un mismo patrón

Pinterest, AliExpress, Facebook, X y Routicket se ven distintas, pero el patrón es el mismo: te registras, creas una app, pides los permisos justos, guardas tus claves en variables de entorno, pruebas en modo de pruebas y lees los errores antes de reintentar. Cambia la base de la URL y los nombres de los permisos; lo demás se repite.

Lo que sigue es elegir una plataforma y hacer el flujo completo de punta a punta: una publicación, un producto o una lectura que funcione de verdad. Cuando ese flujo ande, agrega la siguiente.
