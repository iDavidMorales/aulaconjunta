> Copiado de Routicket (routicket.com/curso/3) — 4 dic 2026. Las lecciones se desarrollaron con contenido general el 4 dic 2026 para subir la dificultad y alargar el taller. Sigue sin publicarse.

# Producción musical con FL Studio desde 0
## Aprende producción musical desde 0.

**Para quién:** personas que quieren aprender producción musical desde cero con FL Studio 20.
**Cómo usarlo:** una lección a la vez, en orden. Las lecciones se desarrollan de lo básico a lo avanzado.
**Regla del curso:** contenido general y ficticio; nada de datos reales de negocios.

---

## Módulo 1 — FL Studio desde 0

**Objetivo:** empezar desde cero con FL Studio 20: su filosofía de trabajo y su flujo para crear música.

### 1.1 FL Studio 20 - Primeros pasos
En este curso muestro como usar FL Studio 20 empezando desde cero. Aqui hablo sobre la filosofia de trabajo del programa y cual es su flujo de trabajo para crear musica.

**La filosofía de FL Studio.** FL Studio piensa en patrones: en vez de una línea de tiempo larga, trabajas con piezas cortas (patrones) que luego ordenas. El flujo completo es: 1) eliges sonidos en el Channel Rack; 2) dibujas un patrón de ritmo o melodía; 3) colocas ese patrón en la Playlist; 4) repites y combinas patrones hasta tener el tema; 5) mezclas en el Mixer y exportas. Esa es toda la filosofía: piezas pequeñas que se combinan.

**Las ventanas que vas a usar.** Las cinco ventanas clave son: el Channel Rack (tus sonidos e instrumentos), el Piano Roll (donde dibujas las melodías), la Playlist (donde ordenas los patrones en el tiempo), el Mixer (donde ajustas volumen y efectos) y el Browser (tus archivos, sonidos y presets). Puedes abrirlas y cerrarlas con las teclas F5 a F9 y con el menú View. Al principio trabaja con dos ventanas a la vez como máximo: Channel Rack y Playlist.

**Tu primer patrón en 5 pasos.** 1) Abre un proyecto vacío. 2) En el Channel Rack, haz clic en los pasos del secuenciador para dibujar un ritmo con el bombo (kick) en los pasos 1, 5, 9 y 13. 3) Añade un hi-hat en los pasos impares. 4) Pulsa play: ya suena un ritmo. 5) Guarda el proyecto con un nombre claro, por ejemplo "mi-primer-ritmo-01".

**Ejemplo ficticio.** Una tienda de ropa ficticia quiere música para un video corto. Con el flujo de FL Studio, haces un patrón de ritmo de 4 compases, un patrón de bajo de 4 compases y un patrón de melodía de 4 compases; luego los colocas en la Playlist en el orden: ritmo solo, ritmo con bajo, todo junto. En una tarde tienes la música del video.

**Caso de práctica.** Abre FL Studio, crea un proyecto vacío y dibuja un patrón de bombo y hi-hat de 1 compás. Duplícalo a 4 compases en la Playlist, guarda el proyecto y expórtalo como MP3 para escucharlo fuera del programa.

**Errores comunes.** 1) No guardar nunca: FL Studio no guarda solo; guarda cada 10 minutos con Ctrl+S. 2) Abrir las cinco ventanas a la vez el primer día: aprende una ventana por lección. 3) Poner todos los sonidos en el mismo patrón: un patrón por idea (ritmo, bajo, melodía) es más fácil de ordenar después.

### 1.2 Channel Rack Basico
El Channel Rack es la lista de todos los sonidos e instrumentos de tu proyecto: cada fila es un canal con un sonido (un bombo, una caja, un sintetizador, un sample). Arriba de cada canal está su nombre y su color; a la izquierda, el botón de mute/solo; a la derecha, el número de pista del Mixer a la que va ese sonido. Para añadir un sonido: clic derecho en un espacio vacío del rack y elige un instrumento o un sample del menú, o arrastra un sample desde el Browser directamente al rack.

**El secuenciador por pasos.** Cada canal tiene una fila de botones (steps) que representan las subdivisiones de un compás: normalmente 16 pasos, uno por cada semicorchea. Haz clic en un paso para activar ese golpe. El bombo en los pasos 1, 5, 9 y 13 da el pulso de cuatro tiempos; la caja suele ir en los pasos 5 y 13; el hi-hat puede ir en todos los pasos impares o en los 16 para un ritmo más cerrado. Pulsa play y el patrón se repite en bucle: escucha, cambia un paso y vuelve a escuchar.

**Controles por canal.** Cada canal tiene su propio volumen, su panorama (izquierda/derecha) y su afinación (pitch). Haz clic en el nombre del canal para abrir sus ajustes: ahí puedes cambiar el volumen del sonido, su panorama y, en los samples, el punto de inicio y el modo de reproducción. El botón de grabación por pasos (step recording) te deja tocar el ritmo con el teclado y que los pasos se vayan marcando solos.

**Ejemplo ficticio.** La taquería ficticia quiere un ritmo alegre para su anuncio. En el Channel Rack pones un bombo en 1, 5, 9, 13; una caja en 5 y 13; un hi-hat en todos los impares; y unas palmas en 5 y 13. Con 4 canales tienes el ritmo completo del anuncio.

**Caso de práctica.** Crea un proyecto con 4 canales: bombo, caja, hi-hat y palmas. Dibuja un patrón de 1 compás, ajústalo hasta que suene bien en bucle y luego duplica el patrón con una variación: quita el hi-hat del último compás. Guarda el proyecto.

**Errores comunes.** 1) Activar pasos al azar sin escuchar: cada cambio, escúchalo en bucle antes de seguir. 2) Todos los sonidos al mismo volumen: el bombo manda, el hi-hat acompaña; baja los volúmenes de lo secundario. 3) Un solo canal para todo el ritmo: si el bombo y la caja comparten canal, no puedes ajustarles el volumen por separado.

### 1.3 Channel Rack Intermedio
Cuando el ritmo básico ya suena, el Channel Rack tiene más herramientas: las capas (layers), los grupos por color, los patrones por canal y la edición de velocidad. Una capa (Layer) agrupa varios canales para que suenen con una sola nota: por ejemplo, dos bombos distintos que suenan a la vez cuando tocas una nota. Para crearla: añade un canal Layer, elige los canales hijos y a partir de ahí controlas el grupo entero desde la capa.

**Velocidad y humanización.** Cada paso del secuenciador no solo se activa o se desactiva: también tiene velocidad (qué tan fuerte suena ese golpe). Haz clic derecho en un paso para cambiar su velocidad o abre el editor gráfico (Graph Editor) para dibujar la velocidad de todos los pasos como una curva. Un hi-hat con velocidades distintas en cada golpe suena humano; uno con todos los golpes iguales suena a máquina. Lo mismo con el desplazamiento (shift): mover un golpe un poco antes o después del tiempo exacto da sensación de swing.

**Patrones por canal y colores.** Organiza el rack por colores: ritmo en un color, bajo en otro, melodía en otro. Usa el menú de cada canal para renombrarlo con nombres claros ("Bombo principal", "Hi-hat cerrado") y asignarle su pista del Mixer desde el principio. Un rack ordenado se mezcla en minutos; uno desordenado se mezcla en horas.

**Ejemplo ficticio.** El negocio de tours genérico tiene un ritmo con bombo, caja y dos hi-hats. Agrupas los dos hi-hats en una capa para controlarlos juntos, dibujas velocidades distintas en cada golpe de hi-hat y desplazas ligeramente la caja para darle swing. El ritmo suena vivo sin añadir ningún sonido nuevo.

**Caso de práctica.** Toma el ritmo de la lección anterior y mejóralo: crea una capa con dos sonidos de bombo, dibuja velocidades distintas en el hi-hat con el Graph Editor, renombra todos los canales y asígnales colores. Compara el antes y el después en bucle.

**Errores comunes.** 1) Velocidad igual en todo: el ritmo suena robótico. 2) Capas sin ecualizar: dos bombos apilados sin recortar frecuencias se embarran. 3) No renombrar canales: con 20 canales llamados "Kick 1", "Kick 2", "Kick 3", encontrar algo es imposible.

### 1.4 Piano Roll Basico
El Piano Roll es la ventana donde dibujas melodías y acordes: a la izquierda un teclado vertical con las notas, arriba la regla de compases y en el centro una cuadrícula donde cada rectángulo es una nota. Haz doble clic en la cuadrícula para crear una nota; arrastra sus bordes para alargarla o acortarla; muévela arriba o abajo para cambiar su altura. El botón de snap (imán) decide si las notas se ajustan a la cuadrícula o se colocan libres: al principio, déjalo activado.

**Acordes y escalas.** Para hacer un acorde, dibuja tres notas a la vez: la raíz, la tercera y la quinta (por ejemplo, Do - Mi - Sol es un acorde de Do mayor). FL Studio puede mostrarte la escala en el Piano Roll (menú: View > Scale highlighting) para que solo dibujes notas que pertenecen a esa escala. Empieza con la escala de Do mayor o La menor: todas las teclas blancas. Una melodía de 4 compases con notas de la escala y un acorde por compás ya es una base completa.

**Herramientas básicas.** Las herramientas que más usarás: el lápiz (dibujar notas), la goma (borrar), el selector (mover varias notas a la vez) y el cuchillo (cortar una nota larga en dos). Con Ctrl+C y Ctrl+V copias notas entre patrones. El botón de reproducción en bucle del Piano Roll te deja escuchar solo el patrón que estás editando, sin el resto del tema.

**Ejemplo ficticio.** Para el jingle de la taquería ficticia, abres el Piano Roll del canal de piano y dibujas la progresión Do - Fa - Sol - Do (un acorde por compás). Sobre eso dibujas una melodía de 4 notas por compás con las teclas blancas. En 15 minutos tienes la melodía del anuncio.

**Caso de práctica.** Crea un patrón de 4 compases en el Piano Roll: un acorde por compás (Do mayor, La menor, Fa mayor, Sol mayor) y una melodía de 4 notas por compás usando solo teclas blancas. Escucha el patrón en bucle, corrige las notas que suenen mal y guarda el proyecto.

**Errores comunes.** 1) Dibujar notas fuera de la escala: una nota que no pertenece suena a error, no a creatividad, hasta que sepas por qué la pones. 2) Notas que se pisan: si una nota empieza antes de que termine la anterior en la misma altura, suena raro. 3) Melodías sin silencios: deja al menos un espacio por compás para que la melodía respire.

### 1.5 Playlist Basico
La Playlist es la línea de tiempo donde ordenas tus patrones para construir el tema: cada fila es una pista (una para el ritmo, una para el bajo, una para la melodía) y cada bloque es un patrón colocado en un momento. Arrastra un patrón desde el selector de patrones a la Playlist y colócalo donde quieras; arrastra sus bordes para repetirlo o recortarlo. El modo Song (botón junto al play) reproduce la Playlist completa; el modo Pattern reproduce solo el patrón seleccionado.

**De patrones a tema.** La forma más simple de armar un tema es: 1) crea un patrón de ritmo, uno de bajo y uno de melodía; 2) en la Playlist, coloca primero el ritmo solo durante 4 compases; 3) añade el bajo en los siguientes 4; 4) añade la melodía en los siguientes 4; 5) repite el bloque completo con una variación al final. Ya tienes una estructura de intro, desarrollo y cierre. Usa el zoom (Ctrl + rueda del ratón) para moverte por la línea de tiempo y la herramienta de selección para mover bloques enteros.

**Clips de audio y automatización.** La Playlist también acepta clips de audio directamente (arrastra un archivo de audio a una pista) y clips de automatización: haz clic derecho en un control (por ejemplo, el volumen de un canal) y elige "Create automation clip" para dibujar cómo cambia ese control en el tiempo. La automatización en la Playlist es la misma idea que en el Channel Rack, pero a escala de todo el tema.

**Ejemplo ficticio.** La tienda de ropa ficticia necesita música de 1 minuto para su video. En la Playlist colocas: ritmo solo (0:00-0:15), ritmo con bajo (0:15-0:30), todo junto (0:30-0:45) y todo junto con la melodía una octava más alta (0:45-1:00). El video tiene un cambio de imagen en cada bloque.

**Caso de práctica.** Toma los patrones de ritmo, bajo y melodía que ya tienes y ordénalos en la Playlist en un tema de al menos 32 compases con tres partes claras (intro, desarrollo, cierre). Añade un clip de automatización que suba el volumen general en la parte final. Reproduce el tema completo en modo Song.

**Errores comunes.** 1) Trabajar siempre en modo Pattern: si no cambias a modo Song, nunca escuchas el tema completo. 2) Un solo patrón repetido 3 minutos: sin secciones, el tema aburre. 3) Patrones colocados sin alinear a la cuadrícula: si un bloque empieza a mitad de compás, el ritmo se descuadra.

### 1.6 Mixer Basico
El Mixer es donde cada sonido tiene su pista con volumen, panorama y efectos. Cada canal del Channel Rack se envía a una pista del Mixer (por defecto, la pista 1 es el master). Para asignar: selecciona el canal en el Channel Rack y pulsa Ctrl+L, o elige el número de pista en el menú del canal. La regla es una pista por sonido importante: bombo, caja, hi-hat, bajo, melodía y voz, cada uno en su pista.

**Volumen, panorama y envíos.** Cada pista tiene un fader de volumen y un control de panorama (izquierda/derecha). Empieza la mezcla con todos los faders abajo y súbelos en orden de importancia: primero el bombo, luego el bajo, luego lo demás. El panorama sirve para dar espacio: el hi-hat un poco a la derecha, una melodía secundaria un poco a la izquierda, el bombo y el bajo siempre al centro. Los envíos (sends) mandan parte del sonido a un efecto compartido, como un reverb en la pista de envío: así varias pistas comparten el mismo reverb sin cargar un efecto por pista.

**Tu primer efecto: el ecualizador.** En una pista del Mixer, haz clic en un slot de efectos y añade un ecualizador (Fruity Parametric EQ 2). Con él recortas lo que sobra: quita los graves de todo lo que no sea bombo ni bajo, y quita los agudos de lo que no los necesita. Un ecualizador por pista, con un solo recorte cada uno, ya limpia mucho la mezcla.

**Ejemplo ficticio.** El negocio de tours genérico tiene un tema donde el bajo tapa al bombo. En el Mixer, el bombo va a la pista 1 y el bajo a la pista 2; recortas los agudos del bajo y los graves del resto; subes el bombo un poco y bajas el bajo un poco. Sin añadir nada, el tema suena claro.

**Caso de práctica.** Asigna cada canal de tu proyecto a su propia pista del Mixer (bombo, caja, hi-hat, bajo, melodía). Ajusta volúmenes en orden de importancia, pon el hi-hat ligeramente a la derecha y añade un ecualizador en el bajo recortando los agudos. Guarda el proyecto como "mezcla-01".

**Errores comunes.** 1) Todo en la pista master: sin pistas separadas no puedes mezclar nada. 2) Todos los faders a tope: si el master se pone en rojo, baja las pistas, no subas el master. 3) Efectos en todas las pistas a la vez: un efecto por pista, escucha qué cambia antes de añadir otro.

### 1.7 Guardar y Exportar
Guardar el proyecto es distinto de exportar el audio. Guardar (Ctrl+S) guarda el archivo .flp con todos tus patrones, canales y ajustes: es tu trabajo en curso y lo puedes seguir editando. Exportar (File > Export) crea un archivo de audio (WAV o MP3) que cualquiera puede escuchar: es el resultado final. Guarda el proyecto primero y exporta después, siempre.

**Buenas prácticas de guardado.** 1) Guarda con un nombre claro y una versión ("tema-tienda-ropa-v01.flp", "v02"...): así puedes volver atrás si un cambio sale mal. 2) Usa "Save as" para cada versión nueva, no sobrescribas la única copia. 3) Activa el autoguardado (Options > File settings > Autosave) para que FL Studio guarde solo cada cierto tiempo. 4) Guarda también los samples que uses en la carpeta del proyecto ("Export > Zipped loop package" crea un .zip con el proyecto y todos sus archivos).

**Ajustes de exportación.** En File > Export > Wave file o MP3 file: elige WAV (44.1 kHz, 24 bits) para calidad máxima y archivo maestro, y MP3 a 320 kbps para compartir rápido. Revisa antes de exportar: que el modo Song esté activado, que no haya pistas en solo o en mute por accidente, que el master no llegue al rojo y que el rango de exportación sea el tema completo, no un loop.

**Ejemplo ficticio.** La taquería ficticia necesita el jingle en WAV para el video y en MP3 para mandarlo por mensaje. Guardas el proyecto como "jingle-taqueria-v01.flp", exportas el WAV y luego el MP3, ambos desde el mismo proyecto sin tocar nada entre medias.

**Caso de práctica.** Termina un proyecto corto (mínimo 30 segundos), guárdalo con versión (v01), expórtalo en WAV y en MP3, y escucha ambos archivos fuera de FL Studio. Comprueba: ¿se escucha el tema completo? ¿Hay un clic al final? ¿El volumen es parejo?

**Errores comunes.** 1) Exportar sin guardar el proyecto: si el audio sale mal, no tienes cómo corregirlo. 2) Exportar en modo Pattern: solo sale el patrón seleccionado, no el tema. 3) Guardar siempre sobre el mismo archivo: un mal cambio borra la versión buena; usa versiones.

### 1.8 Audio y Project Settings
Los ajustes de audio deciden cómo suena y qué tan bien responde FL Studio. Lo principal está en Options > Audio settings: el dispositivo de salida (tu interfaz de audio o la salida del sistema) y el tamaño del búfer (buffer length). Un búfer pequeño (256 o 512 samples) da poca latencia (el sonido responde rápido al tocar) pero exige más al procesador; un búfer grande (1024 o 2048) da más latencia pero el proyecto corre sin cortes. Para componer, usa un búfer pequeño; para mezclar un proyecto grande, usa uno grande.

**Project settings: tempo, compás y tono.** En Options > Project general settings defines el tempo (BPM), el compás y la afinación de referencia. El tempo se cambia también desde el control principal de la barra superior: escribe el número o arrastra. Elige el tempo antes de grabar nada: cambiar el tempo después descuadra los patrones grabados en audio. El metrónomo (botón en la barra superior) te ayuda a tocar a tiempo mientras grabas.

**Latencia y cortes.** Si el audio se corta o suena con chasquidos, las causas más comunes son: búfer demasiado pequeño para el proyecto, demasiados efectos activos a la vez, o el modo de la tarjeta de sonido incorrecto. Sube el búfer un paso, congela o desactiva efectos que no estés usando, y cierra otros programas que usen audio. La latencia se mide en milisegundos: por debajo de 20 ms se siente inmediata; por encima de 50 ms se nota el retraso al tocar.

**Ejemplo ficticio.** El negocio de tours genérico graba una locución en FL Studio y escucha su voz con retraso en los audífonos. Baja el búfer a 256 samples y el retraso desaparece; al mezclar el proyecto grande, lo sube a 1024 para que no se corte.

**Caso de práctica.** Abre los ajustes de audio, anota tu búfer actual y tu latencia. Prueba un búfer más pequeño tocando un instrumento en vivo y luego uno más grande con el proyecto completo sonando. Fija el tempo de tu proyecto en 100 BPM, activa el metrónomo y graba un patrón de 4 compases siguiéndolo.

**Errores comunes.** 1) Búfer muy pequeño en un proyecto grande: cortes y chasquidos. 2) Cambiar el tempo después de grabar audio: los clips se descuadran. 3) Grabar sin metrónomo: el ritmo queda a pulso libre y luego no encaja con nada.

### 1.9 Sampler
El Sampler (Fruity Sampler) es el canal que reproduce un archivo de audio: un golpe de bombo, una nota de piano grabada, un efecto de sonido. Arrastra un archivo de audio desde el Browser al Channel Rack y FL Studio crea un canal Sampler con ese sonido. Desde ahí puedes: cambiar el volumen y el panorama, afinar el sonido (pitch), recortar el inicio y el final, y elegir si el sonido suena una sola vez o en bucle.

**Envolventes y puntos de loop.** En la ventana del canal Sampler, la envolvente de volumen (envelope) decide cómo suena el sonido en el tiempo: ataque rápido para un golpe seco, liberación larga para un sonido que se apaga despacio. El punto de loop marca una zona del sonido que se repite: útil para alargar un pad o una nota sostenida a partir de un sample corto. La afinación por semitonos te deja subir o bajar el sonido para que encaje en la tonalidad de tu tema.

**Dónde conseguir y organizar samples.** Crea carpetas por tipo en el Browser: bombos, cajas, hi-hats, efectos, voces. Cuando descargues samples nuevos, guárdalos ahí y no en el escritorio: un proyecto que no encuentra sus samples suena vacío. Nombra los samples con criterio ("bombo-profundo-01.wav") y borra los que no usas para no acumular cientos de archivos iguales.

**Ejemplo ficticio.** La tienda de ropa ficticia tiene el sonido de una puerta al abrirse grabado con el teléfono. Lo arrastras al Sampler, recortas el inicio, lo afinas un poco y lo usas como efecto de transición entre secciones del tema del video. Un sonido cotidiano se vuelve parte de la música.

**Caso de práctica.** Busca o graba 3 sonidos cotidianos con tu teléfono (una palmada, un golpe en una mesa, una puerta). Arrástralos al Channel Rack como Samplers, recorta cada uno, afínalos para que no choquen y crea un patrón de ritmo de 2 compases solo con esos 3 sonidos.

**Errores comunes.** 1) Samples sin recortar: un segundo de silencio al inicio arruina el ritmo. 2) Samples desafinados con el tema: afina siempre que el sample tenga tono (voces, notas, pads). 3) Mil samples sin organizar: sin carpetas, pierdes más tiempo buscando que produciendo.

### 1.10 Audio Clips
Un Audio Clip es un archivo de audio colocado directamente en la Playlist: una voz grabada, una guitarra, un loop descargado. A diferencia de un patrón del Channel Rack, el clip de audio suena tal cual está grabado, en su posición exacta de la línea de tiempo. Arrastra el archivo a una pista de la Playlist y ajústalo: mueve sus bordes para recortar, haz doble clic para abrir sus ajustes (volumen, panorama, estiramiento de tiempo).

**Estirar y alinear audio.** Si el clip no está al tempo del proyecto, FL Studio puede estirarlo (time stretching): en los ajustes del clip, activa el estiramiento y elige el modo según el sonido (para voz y melodía, un modo tonal; para ritmo, un modo de rebanado o "slice"). El estiramiento cambia la duración sin cambiar el tono, dentro de un rango: estirar demasiado (por ejemplo, de 80 a 140 BPM) degrada el sonido. Para alinear, usa la cuadrícula: el inicio del clip debe caer en un tiempo exacto.

**Grabar audio en la Playlist.** Para grabar una voz o un instrumento: crea una pista de audio en la Playlist, elige la entrada en el Mixer, activa la grabación (el botón rojo), pulsa play y toca o habla. FL Studio graba el audio en un clip en esa pista. Graba varias tomas en pistas distintas y quédate con la mejor: es más fácil que regrabar todo.

**Ejemplo ficticio.** El locutor del negocio de tours genérico grabó el anuncio en su teléfono. Arrastras ese audio como Audio Clip a la Playlist, lo estiras al tempo del proyecto (100 BPM) y lo colocas en el estribillo. La voz queda a tiempo con la música sin regrabar nada.

**Caso de práctica.** Graba tu voz leyendo 2 frases con el teléfono, pásala a la computadora y colócala como Audio Clip en la Playlist sobre tu tema. Alíneala a la cuadrícula, ajústala al tempo con estiramiento si hace falta y recorta los silencios del inicio y el final. Exporta 20 segundos.

**Errores comunes.** 1) Clip fuera de la cuadrícula: el audio entra a destiempo y todo suena descuadrado. 2) Estirar demasiado: el audio suena metálico o robotizado. 3) Grabar con el monitoreo duplicado: si escuchas tu voz dos veces (directa y por el programa), baja el monitoreo del programa.

### 1.11 Anatomía del prompt
Un prompt es el texto que le escribes a una herramienta de IA para que genere algo: una melodía, una letra, una idea de arreglo, una portada. Su anatomía tiene 4 partes: 1) el rol ("actúa como un productor musical"); 2) la tarea ("escribe una letra de 4 versos"); 3) el contexto ("para el anuncio de una tienda de ropa ficticia, tono alegre"); 4) el formato ("devuélvelo en 4 líneas, sin explicaciones"). Un prompt sin contexto da respuestas genéricas; un prompt con las 4 partes da respuestas útiles.

**Cómo pedir música con IA.** Para ideas musicales, describe lo que quieres en términos que la herramienta entienda: tempo ("a 100 BPM"), escala o tono ("en La menor"), instrumentos ("con piano y bajo"), emoción ("tranquilo, para un video") y referencias de género ("estilo pop suave"). Después de la primera respuesta, afina con un segundo mensaje: "haz la melodía más corta", "cambia el último verso", "dame otra opción más alegre". La IA no reemplaza tu oído: tú decides qué sirve y qué no.

**Del prompt al proyecto.** El resultado de la IA es un punto de partida, no el tema final: una letra generada se canta y se corrige; una idea de acordes se pasa al Piano Roll y se ajusta; una melodía generada se toca de nuevo con tus sonidos. La regla práctica es: la IA propone, tú produces. Guarda los prompts que te funcionen en un documento: un buen prompt se reutiliza.

**Ejemplo ficticio.** Para el jingle de la taquería ficticia, el prompt es: "Actúa como letrista. Escribe un estribillo de 4 versos para el anuncio de una taquería ficticia, tono alegre, menciona el sabor y la familia, en español, sin explicaciones". La respuesta te da 4 versos; eliges los 2 mejores, los cantas sobre tu melodía y corriges lo que no encaje.

**Caso de práctica.** Escribe 3 prompts con las 4 partes (rol, tarea, contexto, formato): uno para una letra, uno para una idea de acordes y uno para un nombre de tema. Ejecuta el de la letra, toma el resultado, elige los mejores 4 versos y adáptalos a una melodía de 4 compases en el Piano Roll. Guarda los 3 prompts en un documento.

**Errores comunes.** 1) Prompts de una palabra ("hazme música"): sin contexto, la respuesta es genérica. 2) Aceptar la primera respuesta sin afinar: el segundo y tercer mensaje son los que dan el resultado bueno. 3) Usar el resultado tal cual sin tocarlo: la IA propone, tú produces; el tema final es tuyo.

---

## Cierre — FL Studio desde 0

Las 11 lecciones ya están desarrolladas: del flujo de trabajo y el Channel Rack al Piano Roll, la Playlist, el Mixer, la exportación, el audio y el uso de prompts de IA. La siguiente práctica es producir un tema completo de 1 minuto aplicando una técnica de cada lección, en orden.
