> Curso nuevo — BORRADOR 4 dic 2026. Nivel intermedio: se asume que el estudiante ya programa lo básico. Rutas y conceptos verificados en la documentación pública de developers.mercadopago.com y developers.mercadolibre.com. Nunca credenciales reales: los tokens van como marcadores (TU_ACCESS_TOKEN, TEST-...) y en variables de entorno, nunca en el código. No publicado.

# Integraciones con Mercado Pago y Mercado Libre
## Programación intermedia: conecta tu app para cobrar con Mercado Pago y vender en Mercado Libre, con APIs, tokens y webhooks.

**Para quién:** programadores que ya hacen lo básico (variables, funciones, peticiones HTTP) y quieren integrar pagos y ventas en su propia app.
**Cómo usarlo:** un módulo a la vez, en orden. Cada lección trae su explicación corta, un ejemplo corto de código con marcadores (nunca claves reales) y un ejercicio. Lo único que no se salta es el módulo 2, porque ahí está la regla de oro: las claves nunca van en el código.
**Regla del curso:** solo lo verificado en la documentación pública. Si un endpoint o un dato no está verificado, se dice en general o se marca pendiente. Las claves y tokens siempre van como TU_ACCESS_TOKEN o TEST-... y en variables de entorno.

---

## Módulo 1 — Qué es una API

**Objetivo:** entender qué es una API, cómo se habla con ella y cómo se lee lo que responde.

### 1.1 Una API es un mesero
Una API es el mesero entre tu app y el sistema de otro: tú pides, la API lleva el pedido a la cocina (el servidor) y te trae la respuesta. Tu app nunca toca la cocina directamente: solo habla con el mesero, con reglas claras. Mercado Pago y Mercado Libre son cocinas; sus APIs son sus meseros.
**Ejercicio:** escribe en una línea qué le pedirías a la API de Mercado Pago y qué a la de Mercado Libre (5 minutos).

### 1.2 Petición y respuesta
Toda llamada a una API tiene lo mismo: un método (GET para leer, POST para crear), una URL (la dirección del recurso), unas cabeceras (donde va tu token) y a veces un cuerpo en JSON (los datos que mandas). La respuesta trae un código de estado y un cuerpo en JSON con el resultado o el error.
**Ejercicio:** escribe una petición inventada en una línea: método, URL y qué esperas de vuelta (5 minutos).

### 1.3 JSON: el idioma de las APIs
JSON es el formato en que hablan casi todas las APIs: llaves con valores, entre llaves y corchetes. Por ejemplo, {"title": "Playera", "price": 390} dice que algo se llama Playera y cuesta 390. Tu código lo convierte de texto a objeto y de objeto a texto; eso es todo lo que necesitas para leer y mandar datos.
**Ejercicio:** escribe en JSON un producto inventado: título, precio y cantidad (5 minutos).

### 1.4 Códigos de estado: 200, 400, 401, 404, 500
El código de estado te dice qué pasó: 200 es que salió bien; 400 es que tu petición trae algo mal; 401 es que tu token no sirve o falta; 404 es que ese recurso no existe; 500 es que falló el servidor de ellos. Antes de leer el cuerpo, mira el código: te dice dónde buscar el problema.
**Ejercicio:** anota qué harías con un 401 y qué con un 500, en una línea cada uno (5 minutos).

---

## Módulo 2 — Tu entorno seguro

**Objetivo:** guardar tus claves como se debe y probar sin tocar dinero real.

### 2.1 Variables de entorno
Las claves van en variables de entorno: un archivo o una configuración fuera de tu código que tu programa lee al arrancar. Por ejemplo, en tu código escribes process.env.MP_ACCESS_TOKEN y el valor real vive en tu servidor, no en tu archivo. Así tu código se puede compartir sin regalar tus claves.
**Ejercicio:** escribe en una línea dónde guardarías tu access token: en el código o en una variable de entorno (5 minutos).

### 2.2 Modo de pruebas vs producción
Casi todas las plataformas tienen modo de pruebas: con tokens de prueba (en Mercado Pago empiezan con TEST-) haces pagos de mentiras, sin dinero real. Prueba todo en modo de pruebas y solo cuando funcione, cambia al token de producción. Nunca pruebes con dinero real.
**Ejercicio:** anota la regla en una línea: primero pruebas con TEST-, producción solo cuando todo funcione (5 minutos).

### 2.3 Nunca expongas tus claves
Una clave en tu código es una clave regalada: cualquiera que vea el código la tiene. Peor aún en el frontend: todo lo que mandas al navegador lo ve cualquiera. Las llamadas con token se hacen desde tu servidor, nunca desde el navegador del cliente. Si una clave se filtra, se revoca y se genera otra.
**Ejercicio:** escribe qué harías si tu access token aparece en un repositorio público: revocarlo y generar otro (5 minutos).

### 2.4 Usuarios de prueba
Para probar sin cuentas reales, las plataformas te dejan crear usuarios de prueba: cuentas falsas con dinero falso. En Mercado Libre puedes crear un usuario de prueba desde la API; en Mercado Pago usas tus credenciales de prueba. Prueba con ellos: compra, vende y cobra sin tocar cuentas de verdad.
**Ejercicio:** anota en una línea para qué sirve un usuario de prueba (5 minutos).

---

## Módulo 3 — Mercado Pago paso a paso

**Objetivo:** cobrar con Mercado Pago: crear una preferencia de pago y confirmar el pago en tu servidor.

### 3.1 Crea tu cuenta de desarrollador
Todo empieza en developers.mercadopago.com: ahí creas tu cuenta de desarrollador y tu aplicación. De tu aplicación salen tus credenciales: una pública (para el frontend) y un access token (para tu servidor). La pública se puede ver; el access token, nunca.
**Ejercicio:** abre developers.mercadopago.com y anota dónde se crea una aplicación (5 minutos).

### 3.2 Tu access token de prueba
En modo de pruebas tu access token empieza con TEST-. Con ese token haces llamadas de mentiras: creas preferencias y pagos que no mueven dinero real. Guárdalo en una variable de entorno, por ejemplo MP_ACCESS_TOKEN, y úsalo en la cabecera de tus llamadas: Authorization: Bearer TU_ACCESS_TOKEN.
**Ejercicio:** escribe la cabecera de autenticación con un marcador: Authorization: Bearer TU_ACCESS_TOKEN (5 minutos).

### 3.3 Crea una preferencia de pago
Para cobrar, primero creas una preferencia de pago: le dices a Mercado Pago qué vendes y cuánto cuesta. Es un POST a https://api.mercadopago.com/checkout/preferences con tu access token y un cuerpo en JSON con los items (título, cantidad, precio), las back_urls (a dónde vuelve el comprador si paga, si falla o si queda pendiente) y la notification_url (a dónde te avisa Mercado Pago cuando el pago cambia). La respuesta te da un id y un link de pago: ese link es lo que le muestras al comprador.
**Ejercicio:** escribe en JSON una preferencia inventada: un item con título, cantidad 1 y precio 390 (10 minutos).

### 3.4 Confirma el pago en tu servidor
Que el comprador vuelva a tu página no prueba que pagó: la confirmación real es consultar el pago en la API. Cuando te llegue el aviso, consulta el pago por su id y revisa su estado: aprobado, pendiente o rechazado. Solo cuando la API te diga aprobado y el monto y la moneda coincidan con tu pedido, marca la venta como pagada en tu sistema.
**Ejercicio:** escribe los 3 estados de un pago: aprobado, pendiente y rechazado, y qué harías con cada uno (5 minutos).

---

## Módulo 4 — Webhooks y notificaciones

**Objetivo:** recibir avisos automáticos cuando un pago cambia y procesarlos sin errores ni duplicados.

### 4.1 Qué es un webhook
Un webhook es una URL tuya a la que la plataforma le avisa cuando algo pasa: un pago aprobado, un pago rechazado. En vez de que tú preguntes cada rato, ellos te avisan. Tú solo tienes que tener esa URL lista, pública y siempre respondiendo.
**Ejercicio:** escribe en una línea qué es un webhook: una URL tuya donde te avisan cuando algo cambia (5 minutos).

### 4.2 Tu notification_url
Cuando creas la preferencia le pasas tu notification_url: ahí te llegará el aviso con el id del pago. Tu endpoint recibe el aviso, consulta el pago en la API y actualiza tu pedido. La URL tiene que ser pública (no localhost) y usar HTTPS.
**Ejercicio:** anota tu notification_url inventada: https://tudominio.com/webhooks/mercadopago (5 minutos).

### 4.3 Verifica la firma
No todo lo que llega a tu webhook es de verdad: cualquiera podría mandar un aviso falso. Por eso Mercado Pago firma sus avisos con un secreto que solo tú y ellos conocen. Tu endpoint verifica esa firma antes de creer el aviso; si no coincide, lo ignora. El secreto va en una variable de entorno, como todo lo demás.
**Ejercicio:** escribe en una línea la regla: sin firma válida, el aviso se ignora (5 minutos).

### 4.4 Responde rápido y no proceses dos veces
Tu webhook debe responder rápido (un 200) aunque todavía no hayas terminado de procesar: si tardas, la plataforma reintenta y te llega el aviso otra vez. Y como puede llegar dos veces, tu código debe ser idempotente: procesar el mismo pago dos veces tiene que dar el mismo resultado que una sola vez. Guarda el id del pago ya procesado y si vuelve, no lo cobres dos veces.
**Ejercicio:** anota en una línea qué es idempotente: procesar dos veces da el mismo resultado que una (5 minutos).

---

## Módulo 5 — Mercado Libre paso a paso

**Objetivo:** vender en Mercado Libre desde tu app: autorizar, publicar un artículo y consultar una venta.

### 5.1 Crea tu app
Todo empieza en developers.mercadolibre.com: ahí creas tu aplicación en el Application Manager. Al crearla obtienes un app ID y un secret key: el ID se puede mostrar, el secret va en variable de entorno. Tu app pide permisos según lo que va a hacer: publicar, leer ventas, leer envíos.
**Ejercicio:** abre developers.mercadolibre.com y anota dónde se crea una aplicación (5 minutos).

### 5.2 Autorización OAuth 2.0
Mercado Libre usa OAuth 2.0: el vendedor entra a Mercado Libre, aprueba tu app y tu servidor recibe un código que cambia por un access token. Ese token dura unas 6 horas; con el refresh token pides uno nuevo sin que el vendedor vuelva a entrar. Guarda los dos en tu servidor, nunca en el frontend, y renuévalos antes de que caduquen.
**Ejercicio:** escribe el flujo en 3 pasos: el vendedor aprueba, tu servidor cambia el código por token, y renueva con el refresh token (10 minutos).

### 5.3 Publica un artículo
Publicar es un POST a https://api.mercadolibre.com/items con tu access token y un cuerpo en JSON: título, precio, cantidad disponible, categoría y atributos. Antes de publicar necesitas la categoría correcta: se consulta en la API por el sitio (por ejemplo, el sitio de México). La respuesta te da el id del artículo: guárdalo, porque con ese id lo actualizas, lo pausas o lo republicas después.
**Ejercicio:** escribe en JSON un artículo inventado: título, precio 390, cantidad 1 y categoría por consultar (10 minutos).

### 5.4 Consulta una venta
Cuando alguien compra, Mercado Libre crea una orden. Para saber qué se vendió, consultas las órdenes de tu cuenta y lees sus datos: qué artículo, cuántas unidades, a qué precio y en qué estado está el pago y el envío. En modo de pruebas usas usuarios de prueba para simular compras sin dinero real. Como siempre: la orden de la API manda, no lo que te diga un mensaje o un correo.
**Ejercicio:** anota en una línea qué consultarías primero de una venta: la orden en la API (5 minutos).

---

## Cierre — De la primera llamada a tu primera venta

Ya sabes cómo habla una API, cómo guardar tus claves sin regalarlas, cómo cobrar con Mercado Pago creando una preferencia y confirmando el pago en tu servidor, cómo recibir avisos con webhooks sin duplicar, y cómo publicar y vender en Mercado Libre con OAuth 2.0. Todo con tokens de prueba y sin tocar dinero real.

Lo que sigue es practicar en modo de pruebas: crea una preferencia, paga con un usuario de prueba, recibe el webhook y publica un artículo de prueba. Cuando todo eso funcione de punta a punta, recién ahí piensas en producción.
