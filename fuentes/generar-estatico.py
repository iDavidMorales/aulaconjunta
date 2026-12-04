#!/usr/bin/env python3
"""Genera el sitio ESTÁTICO de Aula Conjunta para Vercel, desde los .md.

Por qué estático: el repo iDavidMorales/aulaconjunta está vacío y la app
actual es PHP + MySQL atada al servidor de Routicket (curso/ en rtk-so).
Vercel no corre PHP de forma oficial. Los 13 cursos de Aula Conjunta, en
cambio, son contenido fijo: sus .md son la fuente de verdad y este script
los convierte en HTML sin base de datos ni backend propio; el acceso usa OAuth Routicket.

Capa interactiva: cada curso lleva barra de progreso y botones
"Marcar como terminada" por lección; app.js es la fuente de la capa OAuth,
sincronización de avance por correo, evaluaciones y reanudación;
cada página lleva metadata Open Graph + Twitter Card; cada curso
lleva su sección "Cuándo te sirve" (versión generalizada, Apéndice A del
reporte de cursos-generalizados) y hasta 2 fotos de apoyo de Unsplash,
verificadas con HTTP 200.

Actividades estilo Duolingo (4 dic 2026): 12 por curso, 5 tipos (opción
múltiple, verdadero/falso, completar, ordenar pasos, relacionar términos),
con respuesta inmediata, explicación corta, 10 puntos por actividad y racha
de la sesión. Datos en actividades.py; contenido solo de las lecciones,
con ejemplos GENERALES y ficticios (preferencia de Kali 4 dic 2026): nada
de nombres, precios ni datos reales de sus negocios.

Diseño tipo app móvil (4 dic 2026): primero para celular, columna centrada
con ancho de app en escritorio, barra superior con nombre y usuario, barra
inferior de navegación (Inicio, Cursos, Mi progreso, Blog), camino de
lecciones estilo Duolingo (hecha / actual / bloqueada), iconos Font Awesome
(CDN gratuito, sin emojis en la interfaz) y sidebar fijo en PC (pantalla
ancha) con el menú y el avance general. Botones para copiar el contenido
del curso o de la lección y para copiar/compartir su enlace (WhatsApp,
Facebook, Telegram): la URL canónica del curso es BASE_URL/<slug>.

Uso:
    python3 generar-estatico.py
    # escribe index.html + <slug>.html + progreso.html + app.js en ./sitio/

Fuentes:
    ~/workspace/cursos-aula-conjunta/<slug>.md   (12 cursos)
    ~/workspace/curso-muse-0-a-100/curso.md      (curso destacado)
    El parseo se reutiliza de generar-datos.py (misma fuente, mismo texto).

Reglas (igual que el PHP): no se inventa nada. Sin precios (sale
"Precio por confirmar"). Una lección sin texto ni ejercicio sale marcada
"Pendiente de desarrollar" y NO tiene actividades. Los 10 cursos de
Routicket que viven en la base de datos NO se copian: el índice enlaza
a routicket.com/curso/.
"""
import html
import importlib.util
import json
import os
import sys
import urllib.parse

BASE = os.path.dirname(os.path.abspath(__file__))
SRC_DIR = os.path.expanduser("~/workspace/cursos-aula-conjunta")
MUSE_MD = os.path.expanduser("~/workspace/curso-muse-0-a-100/curso.md")
OUT_DIR = os.path.join(BASE, "sitio")

# 25 cursos genéricos (slug, archivo .md) + el destacado aparte.
CURSOS = [
    ("marketing-redes-sociales", "marketing-redes-sociales.md"),
    ("campanas-publicitarias", "campanas-publicitarias.md"),
    ("videos-y-reels", "videos-y-reels.md"),
    ("el-viaje-crear-una-serie", "el-viaje-crear-una-serie.md"),
    ("el-viaje-caso-real", "el-viaje-caso-real.md"),
    ("dropshipping-desde-cero", "dropshipping-desde-cero.md"),
    ("automatizacion-con-muse", "automatizacion-con-muse.md"),
    ("musica-urbana-tu-campana", "musica-urbana-tu-campana.md"),
    ("ventas-whatsapp-marketplace", "ventas-whatsapp-marketplace.md"),
    ("boletin-y-noticias-diarias", "boletin-y-noticias-diarias.md"),
    ("routicket-para-negocios", "routicket-para-negocios.md"),
    ("de-cero-a-vender", "de-cero-a-vender.md"),
    ("ingles-desde-cero", "ingles-desde-cero.md"),
    ("tarjetas-credito-debito", "tarjetas-credito-debito.md"),
    ("integraciones-mercado-pago-libre", "integraciones-mercado-pago-libre.md"),
    ("integraciones-redes-plataformas", "integraciones-redes-plataformas.md"),
    ("taller-digital", "taller-digital.md"),
    ("punto-de-venta", "punto-de-venta.md"),
    ("libros-kindle", "libros-kindle.md"),
    ("ia-creativa", "ia-creativa.md"),
    ("curso-de-routicket", "curso-de-routicket.md"),
    ("redes-sociales-2-0", "redes-sociales-2-0.md"),
    ("ableton-desde-cero", "ableton-desde-cero.md"),
    ("produccion-fl-studio", "produccion-fl-studio.md"),
    ("corte-de-cabello", "corte-de-cabello.md"),
]
DESTACADO = ("muse-de-0-a-100", MUSE_MD)

# Foto por curso (slug -> URL externa o ruta local dentro de sitio/).
# Externas: Unsplash (images.unsplash.com), ya usadas en el workspace y
# verificadas con curl (HTTP 200, image/jpeg) el 4 dic 2026.
# Locales: generadas para Aula Conjunta, en sitio/img/<slug>.webp.
IMAGENES = {
    "muse-de-0-a-100": "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=80",
    "marketing-redes-sociales": "img/marketing-redes-sociales.webp",
    "campanas-publicitarias": "img/campanas-publicitarias.webp",
    "videos-y-reels": "img/videos-y-reels.webp",
    "el-viaje-crear-una-serie": "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1200&q=80",
    "el-viaje-caso-real": "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1200&q=80",
    "dropshipping-desde-cero": "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80",
    "automatizacion-con-muse": "img/automatizacion-con-muse.webp",
    "musica-urbana-tu-campana": "img/musica-urbana-tu-campana.webp",
    "ventas-whatsapp-marketplace": "img/ventas-whatsapp-marketplace.webp",
    "boletin-y-noticias-diarias": "img/boletin-y-noticias-diarias.webp",
    "routicket-para-negocios": "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1200&q=80",
    "de-cero-a-vender": "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1200&q=80",
    "ingles-desde-cero": "img/ingles-desde-cero.webp",
    "tarjetas-credito-debito": "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1200&q=80",
    "integraciones-mercado-pago-libre": "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80",
    "integraciones-redes-plataformas": "https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=1200&q=80",
    "taller-digital": "https://images.unsplash.com/photo-1522542550221-31fd19575a2d?auto=format&fit=crop&w=1200&q=80",
    "punto-de-venta": "https://images.unsplash.com/photo-1556740738-b6a63e27c4df?auto=format&fit=crop&w=1200&q=80",
    "libros-kindle": "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=1200&q=80",
    "ia-creativa": "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=1200&q=80",
    "curso-de-routicket": "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1200&q=80",
    "redes-sociales-2-0": "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=1200&q=80",
    "ableton-desde-cero": "https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?auto=format&fit=crop&w=1200&q=80",
    "produccion-fl-studio": "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1200&q=80",
    "corte-de-cabello": "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1200&q=80",
}

# URL base pública del sitio (para Open Graph / Twitter Card / enlaces).
BASE_URL = "https://aulaconjunta.vercel.app"

# "Cuándo te sirve este curso" (slug -> texto). Versión GENERALIZADA
# (Apéndice A de cursos-generalizados/REPORTE.md, 4 dic 2026): ejemplos
# ficticios y neutros, sin nombrar el trabajo real de Kali. Los 2 últimos
# ya eran generales y se conservan tal cual.
CUANDO_TE_SIRVE = {
    "muse-de-0-a-100": "Te sirve si ya tienes un negocio andando y poco tiempo, y quieres que tu asistente de IA trabaje por ti: hablarle por voz, publicar en redes, automatizar rutinas y conectar tus apps, con ejercicios cortos y ejemplos ficticios.",
    "marketing-redes-sociales": "Te sirve si ya publicas en redes y quieres dejar de hacerlo a mano, con un sistema de rotación de enlaces y temas que se puede probar con cualquier negocio.",
    "campanas-publicitarias": "Te sirve si quieres armar una campaña y no un post suelto: piezas con textos, fotos y videos, con precios, aprobaciones y límites claros antes de publicar.",
    "videos-y-reels": "Te sirve si quieres video todos los días sin vivir con la cámara prendida: videos cortos con música, clips y un sistema de rotación.",
    "el-viaje-crear-una-serie": "Te sirve si quieres hacer una serie y no un video suelto: de la idea y el guion al rodaje, con ejemplos ficticios de una serie corta.",
    "el-viaje-caso-real": "Te sirve si quieres hacer una serie y no un video suelto, aprendiendo del proceso real de El Viaje: de la idea y el guion con tus palabras exactas al rodaje, con Innovision y su equipo.",
    "dropshipping-desde-cero": "Te sirve si quieres vender en línea sin comprar inventario primero: tu tienda, productos elegidos por vistas, precios y envíos claros.",
    "automatizacion-con-muse": "Te sirve si ya trabajas con tu asistente de IA y quieres que las cosas pasen solas todos los días: tus notas, rutinas, bandeja y calendarización, sin pagar nada.",
    "musica-urbana-tu-campana": "Te sirve si eres músico o creador y quieres mover tu música en redes: una campaña de 8 semanas, clips, estrenos y una serie de música urbana, con ejemplos ficticios.",
    "ventas-whatsapp-marketplace": "Te sirve si vendes por mensaje y quieres responder rápido, formal y sin perder clientes: con un texto estándar y el precio confirmado.",
    "boletin-y-noticias-diarias": "Te sirve si quieres mantener informada a tu comunidad todos los días, sin inventar noticias: tu boletín y su cápsula de video con 3 notas reales del día.",
    "routicket-para-negocios": "Te sirve si quieres entender cómo funciona un directorio local para negocios: menús digitales, reservas y mapa, con una plataforma ficticia de ejemplo.",
    "de-cero-a-vender": "Te sirve si empiezas desde cero y quieres aprender poco a poco, a tu ritmo, usando la tecnología para vender. No necesitas saber nada de tecnología para empezar: cada módulo terminado es un logro marcado.",
    "ingles-desde-cero": "Te sirve si empiezas desde cero y quieres aprender inglés poco a poco, practicando las 4 cosas: leer, escribir, escuchar y hablar, con frases que sí vas a usar. No necesitas saber nada de inglés para empezar.",
    "tarjetas-credito-debito": "Te sirve si ya tienes o vas a tener una tarjeta y quieres usarla sin sustos: entender débito y crédito, fechas de corte y de pago, pagar el total y cuidarte de fraudes.",
    "integraciones-mercado-pago-libre": "Te sirve si ya programas lo básico y quieres cobrar con Mercado Pago y vender en Mercado Libre desde tu app: APIs, tokens, webhooks y modo de pruebas.",
    "integraciones-redes-plataformas": "Te sirve si ya integraste una API y quieres publicar y leer datos en Pinterest, AliExpress, Facebook, X y Routicket, con sus permisos y sus límites.",
    "taller-digital": "Te sirve si quieres tener tu propio sitio web y tu tienda en línea, apoyado con Routicket: las bases, el registro, el catálogo y el hosting.",
    "punto-de-venta": "Te sirve si usas o vas a usar el sistema punto de venta: conocer el programa, dar de alta productos, ver precios, reportes y pedidos.",
    "libros-kindle": "Te sirve si quieres crear un libro digital y venderlo en Amazon Kindle, desde cero.",
    "ia-creativa": "Te sirve si quieres iniciarte en la IA creativa: crear escenas cinematográficas, corregir tus fotografías y trabajar el diseño gráfico.",
    "curso-de-routicket": "Te sirve si quieres aprender a usar Routicket como un profesional: tu cuenta, tu código QR, tu tienda y tus cursos, paso a paso.",
    "redes-sociales-2-0": "Te sirve si ya publicas en redes y quieres manejar la publicidad para concretar ventas, empezando por Facebook.",
    "ableton-desde-cero": "Te sirve si quieres aprender producción musical desde cero con Ableton Live: 10 clases, de la interfase a crear melodías.",
    "produccion-fl-studio": "Te sirve si quieres aprender producción musical desde cero con FL Studio 20: su filosofía de trabajo y su flujo para crear música.",
    "corte-de-cabello": "Te sirve si quieres aprender el corte básico de cabello desde cero. Sus lecciones se van abriendo con el curso.",
}

# Videos de YouTube del canal de Kali (UC2g1J8BXkbNE2DZrlyHF6HA), verificados
# por ID y título con vidIQ + oEmbed el 4 dic 2026. "leccion": número de la
# lección donde se incrusta el video; None = sección "Videos de YouTube" de
# la página del curso. Solo videos reales de su canal; nada inventado.
# "nota": etiqueta opcional (por ejemplo, "Beat de ejemplo" en los cursos
# de producción, donde el video es un beat para escuchar, no un tutorial).
VIDEOS = {
    "videos-y-reels": [
        {"id": "okqdOJrgdQ8", "titulo": "😂🤣 Vende o Muere 15 — Kali Morales | Meme #Shorts", "leccion": "1.1"},
        {"id": "WGxiQgtMIBc", "titulo": "😂🤣 Vende o Muere 14 — Kali Morales | Meme #Shorts", "leccion": "1.1"},
        {"id": "ZLb-cXemxOw", "titulo": "😂🤣 Vende o Muere 13 — Kali Morales | Meme #Shorts", "leccion": "1.1"},
        {"id": "cKK1y_fBRpI", "titulo": "Fiesta Loca — Kali Morales | Cápsula de entretenimiento #Shorts", "leccion": "3.1"},
    ],
    "musica-urbana-tu-campana": [
        {"id": "DKdb47ROAvg", "titulo": "Aprendí - kali Morales [REGGAE] [VIDEO OFICIAL] [SUBTITULADO]", "leccion": "1.1"},
        {"id": "OVvdvhicF4g", "titulo": "Kali Morales - Fekas (Video Oficial) SD", "leccion": "2.1"},
        {"id": "u7yp7wzvGDE", "titulo": "TODO POR MI MADRE", "leccion": "2.1"},
        {"id": "vWJPPlfZDQE", "titulo": "Cenicienta 👑 | Kali Morales", "leccion": "2.1"},
        {"id": "yelEhSRknzs", "titulo": "NO SE HAN DADO CUENTA - KALI MORALES", "leccion": "2.2"},
        {"id": "HRvdoHvUNGs", "titulo": "Vengo por lo que merezco 🔥 Rap en la azotea | Kali Morales", "leccion": "2.2"},
        {"id": "O7emjxJMGKI", "titulo": "Mi mente levita | Kali Morales • Prod. Adan Hendrix", "leccion": "2.2"},
        {"id": "KPvqFlP3VqU", "titulo": "LA COLMENA X KALI MORALES X MC RANECK AKA MC RANA", "leccion": "4.3"},
    ],
    "el-viaje-crear-una-serie": [
        {"id": "OGKV79ielyk", "titulo": "El viaje - piloto - Kali morales", "leccion": "1.1"},
        {"id": "jNcBRGLbYQQ", "titulo": "El Viaje - Video 3 Capitulo 1 #miniseries kali morales", "leccion": "5.1"},
        {"id": "w95oqxwAWvc", "titulo": "Capitulo 4", "leccion": "5.1"},
        {"id": "FrhLZ6VAdQk", "titulo": "El Viaje — Capítulo 4 · Clip 1 de 20", "leccion": "5.1"},
        {"id": "6M_cGxNppfo", "titulo": "El Viaje — Capítulo 4 · Clip 12 de 20", "leccion": "5.1"},
        {"id": "Oq6Ro1OhPf0", "titulo": "El Viaje — Capítulo 4 · Clip 14 de 20", "leccion": "5.1"},
    ],
    "el-viaje-caso-real": [
        {"id": "OGKV79ielyk", "titulo": "El viaje - piloto - Kali morales", "leccion": "1.1"},
        {"id": "w95oqxwAWvc", "titulo": "Capitulo 4", "leccion": "5.1"},
        {"id": "6M_cGxNppfo", "titulo": "El Viaje — Capítulo 4 · Clip 12 de 20", "leccion": "5.1"},
        {"id": "Oq6Ro1OhPf0", "titulo": "El Viaje — Capítulo 4 · Clip 14 de 20", "leccion": "5.1"},
    ],
    "ableton-desde-cero": [
        {"id": "1r2HTX1D2oo", "titulo": "FANTASY 2-Gm-123bpm-439hz", "leccion": None, "nota": "Beat de ejemplo"},
        {"id": "TOt5UXcxwjY", "titulo": "modo legendario instrumental", "leccion": None, "nota": "Beat de ejemplo"},
    ],
    "produccion-fl-studio": [
        {"id": "ReBarFz8csg", "titulo": "El padrino km Instrumental", "leccion": None, "nota": "Beat de ejemplo"},
        {"id": "-GWZ4H-jMik", "titulo": "pa decir que se corono instrumental", "leccion": None, "nota": "Beat de ejemplo"},
    ],
}

# Fotos de apoyo por curso (hasta 2 por página, además de la principal).
# Todas Unsplash, verificadas con curl -I (HTTP 200) el 4 dic 2026.
def _u(pid):
    return f"https://images.unsplash.com/photo-{pid}?auto=format&fit=crop&w=1200&q=80"

FOTOS_APOYO = {
    "muse-de-0-a-100": [_u("1620712943543-bcc4688e7485"), _u("1485827404703-89b55fcc595e")],
    "marketing-redes-sociales": [_u("1611926653458-09294b3142bf"), _u("1460925895917-afdab827c52f")],
    "campanas-publicitarias": [_u("1552664730-d307ca884978"), _u("1533750349088-cd871a92f312")],
    "videos-y-reels": [_u("1574717024653-61fd2cf4d44d"), _u("1492691527719-9d1e07e534b4")],
    "el-viaje-crear-una-serie": [_u("1478720568477-152d9b164e26"), _u("1489599849927-2ee91cede3ba")],
    "el-viaje-caso-real": [_u("1478720568477-152d9b164e26"), _u("1489599849927-2ee91cede3ba")],
    "dropshipping-desde-cero": [_u("1472851294608-062f824d29cc"), _u("1556740738-b6a63e27c4df")],
    "automatizacion-con-muse": [_u("1518186285589-2f7649de83e0"), _u("1551288049-bebda4e38f71")],
    "musica-urbana-tu-campana": [_u("1493225457124-a3eb161ffa5f"), _u("1470225620780-dba8ba36b745")],
    "ventas-whatsapp-marketplace": [_u("1512428559087-560fa5ceab42"), _u("1607083206869-4c7672e72a8a")],
    "boletin-y-noticias-diarias": [_u("1504711434969-e33886168f5c"), _u("1495020689067-958852a7765e")],
    "routicket-para-negocios": [_u("1555396273-367ea4eb4db5"), _u("1517248135467-4c7edcad34c4")],
    "de-cero-a-vender": [_u("1521791136064-7986c2920216"), _u("1556742049-0cfed4f6a45d")],
    "ingles-desde-cero": [_u("1503676260728-1c00da094a0b"), _u("1522202176988-66273c2fd55f")],
    "tarjetas-credito-debito": [_u("1556740738-b6a63e27c4df"), _u("1554224155-6726b3ff858f")],
    "integraciones-mercado-pago-libre": [_u("1461749280684-dccba630e2f6"), _u("1517180102446-f3ece451e9d8")],
    "integraciones-redes-plataformas": [_u("1611162617213-7d7a39e9b1d7"), _u("1519389950473-47ba0277781c")],
    "taller-digital": [_u("1559028012-481c04fa702d"), _u("1547658719-da2b51169166")],
    "punto-de-venta": [_u("1556742049-0cfed4f6a45d"), _u("1554224155-6726b3ff858f")],
    "libros-kindle": [_u("1544716278-ca5e3f4abd8c"), _u("1481627834876-b7833e8f5570")],
    "ia-creativa": [_u("1677442136019-21780ecad995"), _u("1485827404703-89b55fcc595e")],
    "curso-de-routicket": [_u("1460925895917-afdab827c52f"), _u("1521791136064-7986c2920216")],
    "redes-sociales-2-0": [_u("1611926653458-09294b3142bf"), _u("1460925895917-afdab827c52f")],
    "ableton-desde-cero": [_u("1511379938547-c1f69419868d"), _u("1507838153414-b4b713384a76")],
    "produccion-fl-studio": [_u("1470225620780-dba8ba36b745"), _u("1493225457124-a3eb161ffa5f")],
    "corte-de-cabello": [_u("1585747860715-2ba37e788b70"), _u("1599351431202-1e0f0137899a")],
}

# Categorías del sidebar (nombre, icono Font Awesome) y curso -> categoría.
# El sidebar las muestra como acordeón, colapsado por defecto; la categoría
# del curso que se está viendo se abre sola.
CATEGORIAS = [
    ("Aprende con IA", "fa-robot"),
    ("Para empezar", "fa-flag"),
    ("Marketing y ventas", "fa-bullhorn"),
    ("Contenido y video", "fa-video"),
    ("Negocios y dinero", "fa-wallet"),
    ("Música", "fa-music"),
    ("Programación e integraciones", "fa-code"),
    ("Oficios y libros", "fa-scissors"),
]
CATEGORIA_DE_CURSO = {
    "muse-de-0-a-100": "Aprende con IA",
    "automatizacion-con-muse": "Aprende con IA",
    "ia-creativa": "Aprende con IA",
    "de-cero-a-vender": "Para empezar",
    "ingles-desde-cero": "Para empezar",
    "taller-digital": "Para empezar",
    "marketing-redes-sociales": "Marketing y ventas",
    "campanas-publicitarias": "Marketing y ventas",
    "ventas-whatsapp-marketplace": "Marketing y ventas",
    "dropshipping-desde-cero": "Marketing y ventas",
    "redes-sociales-2-0": "Marketing y ventas",
    "videos-y-reels": "Contenido y video",
    "musica-urbana-tu-campana": "Contenido y video",
    "el-viaje-crear-una-serie": "Contenido y video",
    "el-viaje-caso-real": "Contenido y video",
    "boletin-y-noticias-diarias": "Contenido y video",
    "routicket-para-negocios": "Negocios y dinero",
    "tarjetas-credito-debito": "Negocios y dinero",
    "punto-de-venta": "Negocios y dinero",
    "curso-de-routicket": "Negocios y dinero",
    "ableton-desde-cero": "Música",
    "produccion-fl-studio": "Música",
    "integraciones-mercado-pago-libre": "Programación e integraciones",
    "integraciones-redes-plataformas": "Programación e integraciones",
    "corte-de-cabello": "Oficios y libros",
    "libros-kindle": "Oficios y libros",
}

# Temas del blog educativo (plan-contenido-blog.md). Los 3 primeros tienen
# borrador listo en blog-borradores/; los demás, próximamente.
TEMAS_BLOG = [
    ("Sitio web vs catálogo digital: cuál te conviene", "borrador"),
    ("Cómo levantar una página web", "borrador"),
    ("Dominio: qué es y para qué sirve", "borrador"),
    ("Hosting: dónde vive tu página", "borrador"),
    ("Menús digitales", "proximamente"),
    ("Qué se cobra y qué se paga", "proximamente"),
    ("Qué es una API", "proximamente"),
    ("Cómo usar los servicios de Routicket", "proximamente"),
    ("Por qué tu catálogo propio importa para vender por WhatsApp y redes", "proximamente"),
    ("Por qué poner tus productos en redes y etiquetarlos en las fotos", "proximamente"),
    ("Cómo empezar a hacer clips", "proximamente"),
    ("Cómo usar la IA y los agentes para generar fotos, memes, animaciones y GIFs", "proximamente"),
    ("Configurar la metadata para que tus enlaces muestren tarjetas al compartirse", "proximamente"),
    ("Publicidad: Google Ads, TikTok Ads, YouTube Ads y Facebook Ads", "proximamente"),
]


def load_parse():
    """Reutiliza parse() de generar-datos.py sin copiar su lógica."""
    spec = importlib.util.spec_from_file_location(
        "generar_datos", os.path.join(SRC_DIR, "generar-datos.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.parse


def load_actividades():
    """Actividades Duolingo por curso, desde actividades.py."""
    spec = importlib.util.spec_from_file_location(
        "actividades", os.path.join(BASE, "actividades.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.ACTIVIDADES


def esc(s):
    return html.escape(s or "")


def paras(text):
    """Texto con párrafos separados por línea en blanco -> <p>."""
    out = []
    for p in (text or "").split("\n\n"):
        p = p.strip()
        if p:
            out.append(f"<p>{esc(p)}</p>")
    return "\n".join(out)


def video_fig(v, clase="video"):
    """Figura con iframe de YouTube (carga diferida, youtube-nocookie)."""
    vid = esc(v["id"])
    titulo = esc(v["titulo"])
    nota = (f' <span class="video-nota">{esc(v["nota"])}</span>'
            if v.get("nota") else "")
    return (f'<figure class="{clase}"><iframe src="https://www.youtube-nocookie.com/embed/{vid}" '
            f'title="{titulo}" loading="lazy" '
            'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" '
            'referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>'
            f"<figcaption>{titulo}{nota}</figcaption></figure>")


# CSS: diseño tipo app móvil (mobile-first). Columna centrada con ancho de
# app; en PC (min-width 1024px) aparece el sidebar fijo a la izquierda y
# se esconde la barra inferior. Iconos con Font Awesome (sin emojis).
CSS = """
:root{--verde:#97CA3F;--verde-oscuro:#5B7A1E;--azul:#121F3D;--fondo:#F7F5F0;--borde:#E3E0D8;--texto:#121F3D;--muted:#3C4A63;--rojo:#C0392B;--naranja:#E67E22}
*{box-sizing:border-box}
body{font-family:Roboto,Arial,sans-serif;background:var(--fondo);color:var(--texto);margin:0;font-size:16px;line-height:1.5}
a{color:var(--verde-oscuro)}
.app-topbar{position:sticky;top:0;z-index:50;background:var(--azul);color:#fff;padding:10px 16px;display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.app-topbar .brand{color:#fff;text-decoration:none;font-size:20px;font-weight:700;display:flex;align-items:center;gap:8px}
.app-topbar .brand small{display:block;font-size:12px;color:var(--verde);font-weight:400;line-height:1}
.area-usuario{margin-left:auto;display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:14px}
.area-usuario input{border-radius:8px;border:1px solid var(--verde);padding:9px 10px;font-size:14px;max-width:150px}
.area-usuario button{background:var(--verde);color:var(--azul);font-weight:700;border:0;border-radius:8px;padding:9px 14px;cursor:pointer;min-height:40px}
.area-usuario .link-routicket{color:var(--verde);font-weight:700;text-decoration:none}
.sidebar{display:none}
@media(min-width:1024px){
  body{padding-left:260px}
  .sidebar{display:block;position:fixed;left:0;top:0;bottom:0;width:260px;background:#fff;border-right:1px solid var(--borde);padding:20px 16px;overflow-y:auto;z-index:40}
  .sidebar .brand{color:var(--azul);text-decoration:none;font-size:20px;font-weight:700;display:flex;align-items:center;gap:8px}
  .sidebar .brand small{display:block;font-size:12px;color:var(--verde-oscuro);font-weight:400;line-height:1}
  .sidebar nav{margin-top:20px}
  .sidebar nav a{display:flex;align-items:center;gap:10px;padding:12px 10px;border-radius:10px;color:var(--texto);text-decoration:none;font-weight:700}
  .sidebar nav a i{width:22px;text-align:center;color:var(--verde-oscuro)}
  .sidebar nav a:hover,.sidebar nav a.activo{background:#F2F7E6}
  .sidebar nav .sub{display:block;padding:8px 10px 8px 42px;font-size:14px;font-weight:400;border-radius:8px}
  .sidebar .progreso-general{margin-top:24px;border-top:1px solid var(--borde);padding-top:16px}
}
main{max-width:560px;margin:0 auto;padding:20px 16px 110px}
@media(min-width:1024px){main{max-width:640px;padding-bottom:60px}}
.hero h1{font-size:30px;margin:6px 0;line-height:1.2}
.eyebrow{color:var(--verde-oscuro);font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:13px}
.chips span{display:inline-block;background:#E8EEF7;border-radius:20px;padding:4px 12px;margin:0 6px 6px 0;font-size:13px}
.card{background:#fff;border:1px solid var(--borde);border-radius:16px;padding:20px;margin:16px 0}
.card h2{margin:0 0 6px;font-size:20px}
.card h2 a{color:var(--azul);text-decoration:none}
.card p{color:var(--muted)}
.card-img{display:block;width:100%;height:200px;object-fit:cover;border-radius:12px;margin-bottom:12px}
.hero-img{display:block;width:100%;max-height:360px;object-fit:cover;border-radius:16px;margin:12px 0}
.btn{display:inline-flex;align-items:center;gap:8px;background:var(--verde);color:var(--azul);font-weight:700;border-radius:12px;padding:12px 18px;text-decoration:none;min-height:48px;border:0;cursor:pointer;font-size:16px}
.btn-ghost{display:inline-flex;align-items:center;gap:8px;border:2px solid var(--azul);color:var(--azul);border-radius:12px;padding:12px 18px;text-decoration:none;min-height:48px;font-weight:700;font-size:16px}
.btn-leccion{margin-top:12px;background:#fff;border:2px solid var(--verde);color:var(--azul);font-weight:700;border-radius:10px;padding:12px 16px;cursor:pointer;font-size:15px;min-height:48px}
.btn-leccion.hecha{background:var(--verde)}
.btn-copiar{background:#fff;border:2px solid var(--azul);color:var(--azul);font-weight:700;border-radius:10px;padding:10px 14px;cursor:pointer;font-size:14px;min-height:44px}
.btn-copiar.copiado{background:#EAF6D8;border-color:var(--verde-oscuro);color:var(--verde-oscuro)}
.compartir{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0}
.compartir a.btn-red{display:inline-flex;align-items:center;gap:8px;border-radius:10px;padding:10px 14px;color:#fff;text-decoration:none;font-weight:700;font-size:14px;min-height:44px}
.btn-red.wa{background:#25D366}.btn-red.fb{background:#1877F2}.btn-red.tg{background:#229ED9}
details{background:#fff;border:1px solid var(--borde);border-radius:14px;padding:14px 16px;margin:12px 0}
details summary{cursor:pointer;font-weight:700;list-style:none}
details summary::-webkit-details-marker{display:none}
.leccion{border-top:1px solid #EEE;padding:10px 0}
.leccion h4{margin:0 0 4px}
.pendiente{color:#8A6D00;background:#FFF4CC;border-radius:6px;padding:2px 8px;font-size:12px}
.ejercicio{background:#FFF8E1;border-left:4px solid #FFB800;padding:10px 14px;border-radius:0 8px 8px 0}
.nota{background:#EEF4FF;border:1px solid #CDD9F2;border-radius:12px;padding:14px 16px}
footer{color:#6B7686;font-size:13px;text-align:center;padding:24px 16px 110px}
@media(min-width:1024px){footer{padding-bottom:24px}}
.progreso{margin:16px 0}
.barra{background:var(--borde);border-radius:10px;height:16px;overflow:hidden}
.relleno{background:var(--verde);height:100%;width:0%;transition:width .3s}
.progreso-texto{font-size:14px;color:var(--muted);margin:6px 0 0}
.galeria{display:flex;gap:12px;flex-wrap:wrap;margin:16px 0}
.foto-apoyo{flex:1 1 300px;max-width:calc(50% - 6px);height:180px;object-fit:cover;border-radius:12px}
@media(max-width:640px){.foto-apoyo{max-width:100%}}
/* Videos de YouTube */
.videos-curso{display:grid;gap:16px;margin:16px 0}
.video{margin:0}
.video iframe{width:100%;aspect-ratio:16/9;border:0;border-radius:12px;background:#000}
.video figcaption{font-size:14px;color:var(--muted);margin-top:6px}
.video-leccion{margin:14px 0 4px}
.video-leccion iframe{width:100%;aspect-ratio:16/9;border:0;border-radius:12px;background:#000}
.video-leccion figcaption{font-size:14px;color:var(--muted);margin-top:6px}
.video-nota{color:var(--verde-oscuro);font-weight:700}
.mini-progreso{background:var(--borde);border-radius:8px;height:10px;overflow:hidden;margin:10px 0 4px}
.mini-relleno{background:var(--verde);height:100%;width:0%}
.mini-texto{font-size:13px;color:var(--muted);margin:0 0 6px}
.cuando{background:#F2F7E6;border-color:#CFE3A8}
/* Camino de lecciones estilo Duolingo */
.camino{position:relative}
.camino::before{content:"";position:absolute;left:27px;top:28px;bottom:28px;width:4px;background:var(--borde);border-radius:2px}
.camino details{position:relative;margin-left:68px}
.camino details summary .nodo{position:absolute;left:-68px;top:6px;width:56px;height:56px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:22px;background:var(--borde);color:#8A94A6;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.15)}
.camino details.hecha summary .nodo{background:var(--verde);color:var(--azul)}
.camino details.actual summary .nodo{background:#fff;color:var(--verde-oscuro);border:3px solid var(--verde);animation:pulso 1.6s infinite}
.camino details.bloqueada{opacity:.75}
@keyframes pulso{0%{box-shadow:0 0 0 0 rgba(151,202,63,.5)}70%{box-shadow:0 0 0 10px rgba(151,202,63,0)}100%{box-shadow:0 0 0 0 rgba(151,202,63,0)}}
/* Actividades */
.actividad{background:#fff;border:2px solid var(--borde);border-radius:16px;padding:18px;margin:14px 0}
.actividad.completada{border-color:var(--verde)}
.actividad .tipo{display:inline-flex;align-items:center;gap:6px;background:#E8EEF7;border-radius:20px;padding:4px 12px;font-size:13px;font-weight:700;margin-bottom:8px}
.actividad .nivel{display:inline-flex;align-items:center;gap:6px;border-radius:20px;padding:4px 12px;font-size:13px;font-weight:700;margin:0 0 8px 8px}
.actividad .nivel-basico{background:#EAF6D8;color:var(--verde-oscuro)}
.actividad .nivel-intermedio{background:#FDEBD0;color:#935116}
.actividad .nivel-avanzado{background:#FDECEA;color:var(--rojo)}
.actividad .nivel-reto{background:#121F3D;color:#fff}
.actividad h3{margin:4px 0 12px;font-size:17px}
.actividad .opciones{display:grid;gap:10px}
.actividad .opciones button,.actividad .btn-actividad{text-align:left;background:#fff;border:2px solid var(--borde);border-radius:12px;padding:14px 16px;cursor:pointer;font-size:16px;min-height:48px;color:var(--texto)}
.actividad .opciones button:hover{border-color:var(--verde)}
.actividad .opciones button.bien,.actividad .btn-actividad.bien{background:#EAF6D8;border-color:var(--verde-oscuro)}
.actividad .opciones button.mal,.actividad .btn-actividad.mal{background:#FDECEA;border-color:var(--rojo)}
.actividad .opciones button:disabled,.actividad .btn-actividad:disabled{opacity:.85;cursor:default}
.actividad .feedback{margin-top:12px;font-weight:700;display:none}
.actividad .feedback.bien{display:block;color:var(--verde-oscuro)}
.actividad .feedback.mal{display:block;color:var(--rojo)}
.actividad .feedback .explicacion{display:block;font-weight:400;color:var(--muted);margin-top:4px}
.actividad .hueco{display:inline-block;min-width:90px;border-bottom:2px dashed var(--verde-oscuro);text-align:center;font-weight:700}
.actividad .pares{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.actividad .pares button{text-align:left;background:#fff;border:2px solid var(--borde);border-radius:12px;padding:12px 14px;cursor:pointer;font-size:15px;min-height:48px}
.actividad .pares button.sel{border-color:var(--azul);background:#EEF4FF}
.actividad .pares button.bien{background:#EAF6D8;border-color:var(--verde-oscuro)}
.actividad .pasos-respuesta{margin:12px 0;padding:10px;border:2px dashed var(--borde);border-radius:12px;min-height:52px}
.actividad .pasos-respuesta .paso{display:block;background:#F2F7E6;border-radius:8px;padding:8px 12px;margin:4px 0}
.puntos-chip{display:inline-flex;align-items:center;gap:6px;background:#FFF4CC;border-radius:20px;padding:6px 14px;font-weight:700;font-size:14px}
.racha-chip{display:inline-flex;align-items:center;gap:6px;background:#FDEBD0;border-radius:20px;padding:6px 14px;font-weight:700;font-size:14px;color:#935116}
/* Barra inferior de navegación (solo móvil) */
.nav-inferior{position:fixed;left:0;right:0;bottom:0;background:#fff;border-top:1px solid var(--borde);display:flex;z-index:50}
.nav-inferior a{flex:1;text-align:center;padding:10px 4px 12px;font-size:12px;color:var(--muted);text-decoration:none}
.nav-inferior a i{display:block;font-size:22px;margin-bottom:3px}
.nav-inferior a.activo{color:var(--verde-oscuro);font-weight:700}
@media(min-width:1024px){.nav-inferior{display:none}}
/* Lo nuevo (blog) */
.tema-blog{display:flex;align-items:center;gap:10px;padding:12px 0;border-top:1px solid #EEE}
.tema-blog:first-of-type{border-top:0}
.tema-blog i{color:var(--verde-oscuro)}
.chip-estado{margin-left:auto;font-size:12px;font-weight:700;border-radius:20px;padding:4px 12px;white-space:nowrap}
.chip-estado.borrador{background:#EAF6D8;color:var(--verde-oscuro)}
.chip-estado.proximamente{background:#E8EEF7;color:var(--muted)}
.fila-progreso{display:flex;align-items:center;gap:12px;padding:14px 0;border-top:1px solid #EEE}
.fila-progreso:first-of-type{border-top:0}
.fila-progreso .barra{flex:1}
.fila-progreso .pct{font-weight:700;min-width:48px;text-align:right}
/* Sidebar desplegable por categorías (acordeón) */
.cat{margin:2px 0}
.cat-btn{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:none;border:0;padding:12px 10px;border-radius:10px;font-weight:700;font-size:15px;color:var(--texto);cursor:pointer;font-family:inherit;transition:background .15s}
.cat-btn:hover{background:#F2F7E6}
.cat-btn>i:first-child{width:22px;text-align:center;color:var(--verde-oscuro)}
.cat-btn .chev{margin-left:auto;font-size:12px;color:var(--muted);transition:transform .25s}
.cat.abierta .cat-btn .chev{transform:rotate(180deg)}
.cat-cursos a.sub{display:block;padding:8px 10px 8px 42px;font-size:14px;font-weight:400;border-radius:8px;color:var(--texto);text-decoration:none;transition:background .15s}
.cat-cursos a.sub:hover{background:#F2F7E6}
.cat-cursos a.sub.activo{background:#F2F7E6;font-weight:700}
.sidebar nav a{transition:background .15s}
/* Efectos estilo plataforma (Platzi): transiciones, hover, animaciones */
html{scroll-behavior:smooth}
::selection{background:var(--verde);color:var(--azul)}
@keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
main .hero,main .card{animation:fadeUp .4s ease both}
.card{overflow:hidden;transition:transform .2s,box-shadow .2s}
.card:hover{transform:translateY(-3px);box-shadow:0 8px 24px rgba(18,31,61,.12)}
.card-img{transition:transform .3s}
.card:hover .card-img{transform:scale(1.03)}
.btn,.btn-ghost,.btn-leccion,.btn-copiar,.actividad .opciones button,.actividad .btn-actividad{transition:transform .15s,box-shadow .15s,background .15s,border-color .15s}
.btn:hover,.btn-ghost:hover,.btn-leccion:hover,.btn-copiar:hover{transform:translateY(-1px);box-shadow:0 4px 12px rgba(18,31,61,.15)}
.btn:active,.btn-ghost:active,.btn-leccion:active,.btn-copiar:active{transform:translateY(0) scale(.98)}
.btn:focus-visible,.btn-ghost:focus-visible,.btn-leccion:focus-visible,.btn-copiar:focus-visible,.cat-btn:focus-visible{outline:3px solid var(--verde);outline-offset:2px}
.relleno,.mini-relleno{background:linear-gradient(90deg,var(--verde),#6FA32B);transition:width .5s ease}
@keyframes sacudir{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
@keyframes pop{0%{transform:scale(.96)}60%{transform:scale(1.02)}100%{transform:scale(1)}}
.actividad .opciones button.mal,.actividad .btn-actividad.mal{animation:sacudir .3s}
.actividad .opciones button.bien,.actividad .btn-actividad.bien{animation:pop .3s}
.camino details summary .nodo{transition:background .3s,transform .3s,border-color .3s}
.camino details:hover summary .nodo{transform:scale(1.08)}
.tema-blog{transition:background .15s;border-radius:10px;padding-left:8px;padding-right:8px}
.tema-blog:hover{background:#F2F7E6}
"""

# JS de la capa interactiva (se escribe como sitio/app.js). Sin dependencias.
# OAuth Routicket autentica el perfil; "ac-progreso" y "ac-puntos" siguen locales.
# {id-paso: true} (lecciones "slug-1.2" y actividades "slug-act-a1") y
# "ac-puntos" {slug: puntos}. Sin servidor: todo vive en el navegador.
APP_JS = """
"use strict";
/* Funciones puras: se pueden probar en Node (module.exports al final). */
function mezclar(arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
/* Mezcla las opciones de una actividad y marca cuál es la correcta.
   La correcta cambia de posición en cada carga: no hay patrón fijo
   (antes casi siempre caía en la primera opción). No modifica el
   arreglo original. Devuelve [{texto, correcta}]. */
function ordenOpciones(opciones, correcta) {
  var idx = mezclar(opciones.map(function (_, i) { return i; }));
  return idx.map(function (i) {
    return { texto: opciones[i], correcta: i === correcta };
  });
}
function verificarOrden(sel, correcta) {
  if (!sel || sel.length !== correcta.length) return false;
  for (var i = 0; i < sel.length; i++) { if (sel[i] !== correcta[i]) return false; }
  return true;
}
function calcularPorcentaje(hechas, total) {
  return total > 0 ? Math.round((hechas / total) * 100) : 0;
}
var PUNTOS_POR_ACTIVIDAD = 10;

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    mezclar: mezclar,
    ordenOpciones: ordenOpciones,
    verificarOrden: verificarOrden,
    calcularPorcentaje: calcularPorcentaje,
    PUNTOS_POR_ACTIVIDAD: PUNTOS_POR_ACTIVIDAD
  };
}

if (typeof document !== "undefined") {
(function () {
  var LS_USUARIO = "ac-usuario";
  var LS_PROGRESO = "ac-progreso";
  var LS_PUNTOS = "ac-puntos";

  function leer(clave) {
    try {
      var v = window.localStorage.getItem(clave);
      return v ? JSON.parse(v) : null;
    } catch (e) { return null; }
  }
  function guardar(clave, valor) {
    try { window.localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) {}
  }
  function borrar(clave) {
    try { window.localStorage.removeItem(clave); } catch (e) {}
  }

  /* OAuth PKCE: la sesión del proveedor vive solo en la pestaña actual. */
  var form = document.getElementById("form-usuario");
  var saludo = document.getElementById("saludo-usuario");
  var salir = document.getElementById("boton-salir");
  function pintarUsuario() {
    var u = leer(LS_USUARIO);
    if (!form || !saludo || !salir) return;
    form.hidden = true;
    if (u && u.nombre && u.proveedor === "routicket") {
      saludo.hidden = false;
      salir.hidden = false;
      saludo.textContent = "Hola, " + u.nombre;
    } else {
      saludo.hidden = true;
      salir.hidden = true;
    }
  }
  if (salir) {
    salir.addEventListener("click", function () {
      sessionStorage.removeItem("ac-oauth-tokens");
      borrar(LS_USUARIO);
      pintarUsuario();
      var link = document.querySelector(".link-routicket");
      if (link) link.hidden = false;
    });
  }
  pintarUsuario();
  var loginLink = document.querySelector(".link-routicket");
  if (loginLink) loginLink.addEventListener("click", function (event) {
    event.preventDefault();
    if (loginLink.getAttribute("aria-busy") === "true") return;
    loginLink.setAttribute("aria-busy", "true");
    loginLink.textContent = "Conectando con Routicket…";
    window.startRouticketLogin().catch(function (error) {
      loginLink.removeAttribute("aria-busy"); loginLink.textContent = "Entrar con Routicket";
      window.alert(error && error.message ? error.message : "No se pudo iniciar sesión con Routicket.");
    });
  });
  function mostrarSesion(user) {
    if (!user || !user.id) return;
    var name = user.nombre || user.usuario || user.email || "usuario";
    guardar(LS_USUARIO, { nombre: name, correo: user.email || "", proveedor: "routicket" });
    pintarUsuario(); if (loginLink) loginLink.hidden = true;
  }
  function pedirUsuario(accessToken) {
    return fetch("/oauth/userinfo.php", { headers: { Authorization: "Bearer " + accessToken, Accept: "application/json" }, cache: "no-store" })
      .then(function (response) { return response.json().then(function (data) {
        if (!response.ok || !data.ok) throw new Error("La sesión de Routicket venció.");
        mostrarSesion(data.user); return data.user;
      }); });
  }
  function cargarSesion() {
    var raw = sessionStorage.getItem("ac-oauth-tokens"); if (!raw) return;
    var tokens; try { tokens = JSON.parse(raw); } catch (_) { sessionStorage.removeItem("ac-oauth-tokens"); return; }
    if (!tokens || !tokens.access_token) return;
    var ready = Number(tokens.expires_at) < Date.now() + 30000 && tokens.refresh_token
      ? fetch("/oauth/token.php", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ grant_type: "refresh_token", client_id: "rtk_60a42bedb5fd0081c46bdafb8cbd6bdf", refresh_token: tokens.refresh_token }) })
        .then(function (response) { return response.json(); }).then(function (data) {
          if (!data.access_token) throw new Error("La sesión de Routicket venció.");
          tokens = Object.assign({}, tokens, data, { expires_at: Date.now() + Number(data.expires_in || 0) * 1000 });
          sessionStorage.setItem("ac-oauth-tokens", JSON.stringify(tokens));
        }) : Promise.resolve();
    ready.then(function () { return pedirUsuario(tokens.access_token); }).catch(function () {
      sessionStorage.removeItem("ac-oauth-tokens"); borrar(LS_USUARIO); pintarUsuario();
    });
  }
  cargarSesion();
  var callback = new URLSearchParams(window.location.search);
  var authCode = callback.get("code"), authError = callback.get("error");
  if (authCode || authError || callback.has("state")) {
    var returnedState = callback.get("state"), expectedState = sessionStorage.getItem("ac-oauth-state");
    var verifier = sessionStorage.getItem("ac-oauth-verifier"), createdAt = Number(sessionStorage.getItem("ac-oauth-created"));
    sessionStorage.removeItem("ac-oauth-state"); sessionStorage.removeItem("ac-oauth-verifier"); sessionStorage.removeItem("ac-oauth-created");
    history.replaceState(null, "", window.location.pathname + window.location.hash);
    if (authError) window.alert("Routicket canceló el acceso. Puedes intentarlo de nuevo.");
    else if (!authCode || !expectedState || returnedState !== expectedState || !verifier || !createdAt || Date.now() - createdAt > 300000)
      window.alert("La solicitud de acceso venció o no coincide. Inicia sesión de nuevo.");
    else fetch("/oauth/token.php", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "authorization_code", client_id: "rtk_60a42bedb5fd0081c46bdafb8cbd6bdf", code: authCode,
        redirect_uri: "https://aulaconjunta.vercel.app/", code_verifier: verifier })
    }).then(function (response) { return response.json().then(function (data) {
      if (!response.ok || !data.access_token) throw new Error(data.error || "No se pudo completar el acceso.");
      var tokens = Object.assign({}, data, { expires_at: Date.now() + Number(data.expires_in || 0) * 1000 });
      sessionStorage.setItem("ac-oauth-tokens", JSON.stringify(tokens)); return pedirUsuario(tokens.access_token);
    }); }).catch(function (error) { window.alert(error.message || "No se pudo completar el acceso con Routicket."); });
  }
  window.startRouticketLogin = async function () {
    var bytes = new Uint8Array(64); crypto.getRandomValues(bytes);
    var verifier = Array.from(bytes, function (value) { return value.toString(16).padStart(2, "0"); }).join("");
    var stateBytes = new Uint8Array(32); crypto.getRandomValues(stateBytes);
    var stateValue = Array.from(stateBytes, function (value) { return value.toString(16).padStart(2, "0"); }).join("");
    var digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    var challenge = btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(digest)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    sessionStorage.setItem("ac-oauth-verifier", verifier); sessionStorage.setItem("ac-oauth-state", stateValue);
    sessionStorage.setItem("ac-oauth-created", String(Date.now()));
    var params = new URLSearchParams({ client_id: "rtk_60a42bedb5fd0081c46bdafb8cbd6bdf", redirect_uri: "https://aulaconjunta.vercel.app/",
      response_type: "code", scope: "profile email", code_challenge: challenge, code_challenge_method: "S256", state: stateValue });
    window.location.assign("https://routicket.com/oauth/authorize.php?" + params.toString());
  };

  /* Progreso: lecciones + actividades cuentan como pasos. */
  function progreso() { return leer(LS_PROGRESO) || {}; }
  function puntos() { return leer(LS_PUNTOS) || {}; }
  function contarHechas(curso) {
    var p = progreso();
    var n = 0;
    for (var k in p) { if (p[k] && k.indexOf(curso + "-") === 0) n++; }
    return n;
  }
  function contarActividadesHechas(curso) {
    var p = progreso();
    var n = 0;
    for (var k in p) { if (p[k] && k.indexOf(curso + "-act-") === 0) n++; }
    return n;
  }
  function puntosDe(curso) { return (puntos()[curso] || 0); }

  /* Barra del curso + botones "Marcar como terminada". */
  var barra = document.getElementById("progreso-curso");
  var cursoActual = barra ? barra.getAttribute("data-curso") : null;
  var totalActual = barra ? (parseInt(barra.getAttribute("data-total"), 10) || 0) : 0;
  function pintarBarraCurso() {
    if (!barra) return;
    var n = contarHechas(cursoActual);
    var pct = calcularPorcentaje(n, totalActual);
    var relleno = barra.querySelector(".relleno");
    var texto = barra.querySelector(".progreso-texto");
    if (relleno) relleno.style.width = pct + "%";
    if (texto) texto.textContent = n + " de " + totalActual + " pasos terminados (" + pct + "%) · " + puntosDe(cursoActual) + " puntos";
  }
  function pintarBoton(b) {
    var hecho = !!progreso()[b.getAttribute("data-leccion")];
    b.textContent = hecho ? "Terminada — tocar para desmarcar" : "Marcar como terminada";
    b.classList.toggle("hecha", hecho);
  }
  if (barra) {
    document.querySelectorAll(".btn-leccion").forEach(function (b) {
      pintarBoton(b);
      b.addEventListener("click", function () {
        var p = progreso();
        var id = b.getAttribute("data-leccion");
        if (p[id]) { delete p[id]; } else { p[id] = true; }
        guardar(LS_PROGRESO, p);
        pintarBoton(b);
        pintarBarraCurso();
        pintarCamino();
      });
    });
    pintarBarraCurso();
  }

  /* Mini progreso en las tarjetas del índice. */
  document.querySelectorAll(".mini-progreso").forEach(function (el) {
    var c = el.getAttribute("data-curso");
    var t = parseInt(el.getAttribute("data-total"), 10) || 0;
    var n = contarHechas(c);
    var pct = calcularPorcentaje(n, t);
    var r = el.querySelector(".mini-relleno");
    if (r) r.style.width = pct + "%";
    var tx = el.parentElement.querySelector(".mini-texto");
    if (tx) {
      tx.textContent = n > 0
        ? ("Tu avance: " + n + " de " + t + " pasos (" + pct + "%)")
        : "Aún no empezado";
    }
  });

  /* Camino de lecciones: hecha / actual / bloqueada. La bloqueada es
     solo visual: leer sigue abierto para poder repasar cualquier lección. */
  function pintarCamino() {
    var pasos = document.querySelectorAll(".camino details");
    if (!pasos.length) return;
    var p = progreso();
    var ids = [];
    pasos.forEach(function (d) { ids.push(d.getAttribute("data-leccion")); });
    var primero = -1;
    for (var i = 0; i < ids.length; i++) { if (!p[ids[i]]) { primero = i; break; } }
    pasos.forEach(function (d, i) {
      var icono = d.querySelector(".nodo i");
      var hecho = !!p[ids[i]];
      var estado = hecho ? "hecha" : (i === primero ? "actual" : "bloqueada");
      d.classList.remove("hecha", "actual", "bloqueada");
      d.classList.add(estado);
      if (icono) icono.className = estado === "hecha" ? "fa-solid fa-check" : (estado === "actual" ? "fa-solid fa-play" : "fa-solid fa-lock");
    });
  }
  pintarCamino();

  /* Actividades estilo Duolingo. */
  var contAct = document.getElementById("actividades");
  var datosActEl = document.getElementById("datos-actividades");
  if (contAct && datosActEl) {
    var slugAct = contAct.getAttribute("data-curso");
    var acts = [];
    try { acts = JSON.parse(datosActEl.textContent); } catch (e) { acts = []; }
    var racha = 0;
    var primerIntento = {};
    var puntosEl = document.getElementById("puntos-curso");
    var rachaEl = document.getElementById("racha-curso");
    var hechosActEl = document.getElementById("hechos-actividades");
    function pintarPuntos() {
      if (puntosEl) puntosEl.textContent = puntosDe(slugAct) + " puntos";
      if (rachaEl) rachaEl.textContent = "Racha: " + racha;
      if (hechosActEl) hechosActEl.textContent = contarActividadesHechas(slugAct) + " de " + acts.length + " actividades";
    }
    function completarActividad(id, aciertoPrimerIntento) {
      var p = progreso();
      var clave = slugAct + "-act-" + id;
      var nuevo = !p[clave];
      if (nuevo) {
        p[clave] = true;
        guardar(LS_PROGRESO, p);
        var pts = puntos();
        pts[slugAct] = (pts[slugAct] || 0) + PUNTOS_POR_ACTIVIDAD;
        guardar(LS_PUNTOS, pts);
      }
      if (aciertoPrimerIntento) { racha += 1; } else { racha = 0; }
      pintarPuntos();
      pintarBarraCurso();
      return nuevo;
    }
    function feedback(card, bien, titulo, explicacion) {
      var f = card.querySelector(".feedback");
      if (!f) return;
      f.className = "feedback " + (bien ? "bien" : "mal");
      f.textContent = titulo;
      if (explicacion) {
        var e = document.createElement("span");
        e.className = "explicacion";
        e.textContent = explicacion;
        f.appendChild(e);
      }
    }
    function crearTarjeta(act) {
      var card = document.createElement("div");
      card.className = "actividad";
      card.id = "act-" + act.id;
      var tipoNombres = { opcion: "Opción múltiple", vf: "Verdadero o falso", completar: "Completa la palabra", ordenar: "Ordena los pasos", relacionar: "Relaciona" };
      var tipoIconos = { opcion: "fa-list-check", vf: "fa-circle-check", completar: "fa-pen", ordenar: "fa-list-ol", relacionar: "fa-link" };
      var tipo = document.createElement("span");
      tipo.className = "tipo";
      var icono = document.createElement("i");
      icono.className = "fa-solid " + (tipoIconos[act.tipo] || "fa-question");
      tipo.appendChild(icono);
      tipo.appendChild(document.createTextNode(" " + (tipoNombres[act.tipo] || act.tipo)));
      card.appendChild(tipo);
      /* Nivel de la actividad (solo si el dato lo trae): Básico,
         Intermedio, Avanzado o Reto. Las actividades viejas, sin nivel,
         no muestran chip. */
      var nivelNombres = { basico: "Básico", intermedio: "Intermedio", avanzado: "Avanzado", reto: "Reto" };
      if (act.nivel && nivelNombres[act.nivel]) {
        var chipNivel = document.createElement("span");
        chipNivel.className = "nivel nivel-" + act.nivel;
        chipNivel.textContent = nivelNombres[act.nivel];
        card.appendChild(chipNivel);
      }
      var h = document.createElement("h3");
      h.textContent = act.pregunta;
      card.appendChild(h);
      var fb = document.createElement("div");
      fb.className = "feedback";
      if (act.tipo === "opcion" || act.tipo === "vf") {
        var textos = act.tipo === "opcion" ? act.opciones : ["Verdadero", "Falso"];
        var correcta = act.tipo === "opcion" ? act.correcta : (act.correcta ? 0 : 1);
        /* La correcta se mezcla en cada carga: no siempre es la primera. */
        var opciones = ordenOpciones(textos, correcta);
        var caja = document.createElement("div");
        caja.className = "opciones";
        var botones = [];
        opciones.forEach(function (op) {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = op.texto;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            if (op.correcta) {
              b.classList.add("bien");
              botones.forEach(function (x) { x.disabled = true; });
              var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
              card.classList.add("completada");
              feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
            } else {
              primerIntento[act.id] = false;
              b.classList.add("mal");
              b.disabled = true;
              feedback(card, false, "No es esa. Inténtalo de nuevo.", null);
            }
          });
          botones.push(b);
          caja.appendChild(b);
        });
        card.appendChild(caja);
      } else if (act.tipo === "completar") {
        var partes = act.pregunta.split("___");
        var frase = document.createElement("p");
        frase.appendChild(document.createTextNode(partes[0] || ""));
        var hueco = document.createElement("span");
        hueco.className = "hueco";
        hueco.textContent = "___";
        frase.appendChild(hueco);
        frase.appendChild(document.createTextNode(partes[1] || ""));
        card.appendChild(frase);
        var cajaC = document.createElement("div");
        cajaC.className = "opciones";
        var botonesC = [];
        /* La palabra correcta también se mezcla en cada carga. */
        var opcionesC = ordenOpciones(act.opciones, act.correcta);
        opcionesC.forEach(function (op) {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = op.texto;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            if (op.correcta) {
              hueco.textContent = op.texto;
              b.classList.add("bien");
              botonesC.forEach(function (x) { x.disabled = true; });
              var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
              card.classList.add("completada");
              feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
            } else {
              primerIntento[act.id] = false;
              b.classList.add("mal");
              b.disabled = true;
              feedback(card, false, "Esa palabra no encaja. Prueba otra.", null);
            }
          });
          botonesC.push(b);
          cajaC.appendChild(b);
        });
        card.appendChild(cajaC);
      } else if (act.tipo === "ordenar") {
        var orden = mezclar(act.pasos);
        var respuesta = [];
        var area = document.createElement("div");
        area.className = "pasos-respuesta";
        area.textContent = "Toca los pasos en el orden correcto:";
        var pool = document.createElement("div");
        pool.className = "opciones";
        orden.forEach(function (paso) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "btn-actividad";
          b.textContent = paso;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            b.disabled = true;
            respuesta.push(paso);
            var s = document.createElement("span");
            s.className = "paso";
            s.textContent = respuesta.length + ". " + paso;
            area.appendChild(s);
          });
          pool.appendChild(b);
        });
        card.appendChild(pool);
        card.appendChild(area);
        var btnQuitar = document.createElement("button");
        btnQuitar.type = "button";
        btnQuitar.className = "btn-actividad";
        btnQuitar.textContent = "Quitar último";
        btnQuitar.addEventListener("click", function () {
          var ultimo = respuesta.pop();
          if (ultimo === undefined) return;
          var hijos = area.querySelectorAll(".paso");
          if (hijos.length) area.removeChild(hijos[hijos.length - 1]);
          pool.querySelectorAll("button").forEach(function (b) {
            if (b.textContent === ultimo && b.disabled) b.disabled = false;
          });
        });
        card.appendChild(btnQuitar);
        var btnComprobar = document.createElement("button");
        btnComprobar.type = "button";
        btnComprobar.className = "btn-actividad";
        btnComprobar.textContent = "Comprobar orden";
        btnComprobar.addEventListener("click", function () {
          if (respuesta.length !== act.pasos.length) {
            feedback(card, false, "Toca todos los pasos en orden y luego comprueba.", null);
            return;
          }
          if (verificarOrden(respuesta, act.pasos)) {
            var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
            card.classList.add("completada");
            feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
          } else {
            primerIntento[act.id] = false;
            feedback(card, false, "Ese no es el orden. El orden correcto es: " + act.pasos.join(" → "), act.explicacion);
            respuesta = [];
            var hijos2 = area.querySelectorAll(".paso");
            for (var i = hijos2.length - 1; i >= 0; i--) area.removeChild(hijos2[i]);
            pool.querySelectorAll("button").forEach(function (b) { b.disabled = false; });
          }
        });
        card.appendChild(btnComprobar);
      } else if (act.tipo === "relacionar") {
        var terminos = act.pares.map(function (p) { return p[0]; });
        var significados = mezclar(act.pares.map(function (p) { return p[1]; }));
        var pares = document.createElement("div");
        pares.className = "pares";
        var colT = document.createElement("div");
        colT.className = "opciones";
        var colS = document.createElement("div");
        colS.className = "opciones";
        var selT = null, selS = null, hechosPares = 0;
        function botonPar(texto, lado) {
          var b = document.createElement("button");
          b.type = "button";
          b.textContent = texto;
          b.addEventListener("click", function () {
            if (b.disabled) return;
            if (lado === "t") { if (selT) selT.classList.remove("sel"); selT = b; b.classList.add("sel"); }
            else { if (selS) selS.classList.remove("sel"); selS = b; b.classList.add("sel"); }
            if (selT && selS) {
              var esPar = false;
              for (var i = 0; i < act.pares.length; i++) {
                if (act.pares[i][0] === selT.textContent && act.pares[i][1] === selS.textContent) esPar = true;
              }
              if (esPar) {
                selT.classList.remove("sel"); selS.classList.remove("sel");
                selT.classList.add("bien"); selS.classList.add("bien");
                selT.disabled = true; selS.disabled = true;
                selT = null; selS = null;
                hechosPares++;
                if (hechosPares === act.pares.length) {
                  var nuevo = completarActividad(act.id, primerIntento[act.id] !== false);
                  card.classList.add("completada");
                  feedback(card, true, nuevo ? "¡Correcto! +10 puntos" : "¡Correcto!", act.explicacion);
                }
              } else {
                primerIntento[act.id] = false;
                var bt = selT, bs = selS;
                bt.classList.add("mal"); bs.classList.add("mal");
                selT = null; selS = null;
                setTimeout(function () { bt.classList.remove("mal"); bs.classList.remove("mal"); }, 600);
                feedback(card, false, "Esa pareja no va junta. Prueba otra combinación.", null);
              }
            }
          });
          return b;
        }
        terminos.forEach(function (t) { colT.appendChild(botonPar(t, "t")); });
        significados.forEach(function (s) { colS.appendChild(botonPar(s, "s")); });
        pares.appendChild(colT);
        pares.appendChild(colS);
        card.appendChild(pares);
      }
      card.appendChild(fb);
      if (progreso()[slugAct + "-act-" + act.id]) card.classList.add("completada");
      return card;
    }
    acts.forEach(function (act) { contAct.appendChild(crearTarjeta(act)); });
    pintarPuntos();
  }

  /* Copiar al portapapeles (API moderna con alternativa). */
  function copiarTexto(texto, boton) {
    function listo() {
      var original = boton.innerHTML;
      boton.innerHTML = '<i class="fa-solid fa-check"></i> ¡Copiado!';
      boton.classList.add("copiado");
      setTimeout(function () { boton.innerHTML = original; boton.classList.remove("copiado"); }, 2000);
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = texto;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      listo();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(listo, fallback);
    } else { fallback(); }
  }
  document.querySelectorAll("[data-copy-url]").forEach(function (b) {
    b.addEventListener("click", function () { copiarTexto(b.getAttribute("data-copy-url"), b); });
  });
  document.querySelectorAll("[data-copy-text]").forEach(function (b) {
    b.addEventListener("click", function () { copiarTexto(b.getAttribute("data-copy-text"), b); });
  });
  var btnCopiarCurso = document.getElementById("btn-copiar-curso");
  if (btnCopiarCurso) {
    btnCopiarCurso.addEventListener("click", function () {
      var titulo = "";
      var h1 = document.querySelector("h1");
      if (h1) titulo = h1.textContent;
      var partes = [];
      document.querySelectorAll(".leccion-texto").forEach(function (el) {
        partes.push(el.innerText || el.textContent);
      });
      copiarTexto(titulo + "\\n\\n" + partes.join("\\n\\n"), btnCopiarCurso);
    });
  }

  /* Avance general (sidebar) y página Mi progreso. */
  var datosCursosEl = document.getElementById("datos-cursos");
  if (datosCursosEl) {
    var dc = [];
    try { dc = JSON.parse(datosCursosEl.textContent); } catch (e) { dc = []; }
    var tot = 0, hec = 0, ptsTot = 0;
    dc.forEach(function (c) { tot += c.total; hec += contarHechas(c.slug); ptsTot += puntosDe(c.slug); });
    var sb = document.getElementById("progreso-general");
    if (sb) {
      var pctG = calcularPorcentaje(hec, tot);
      var rG = sb.querySelector(".relleno");
      if (rG) rG.style.width = pctG + "%";
      var tG = sb.querySelector(".progreso-texto");
      if (tG) tG.textContent = hec + " de " + tot + " pasos (" + pctG + "%) · " + ptsTot + " puntos";
    }
    var pg = document.getElementById("pagina-progreso");
    if (pg) {
      var resumen = document.getElementById("resumen-progreso");
      if (resumen) resumen.textContent = "Llevas " + hec + " de " + tot + " pasos en " + dc.length + " cursos (" + calcularPorcentaje(hec, tot) + "%) y " + ptsTot + " puntos.";
      var lista = document.getElementById("lista-progreso");
      if (lista) {
        dc.forEach(function (c) {
          var n = contarHechas(c.slug);
          var pctC = calcularPorcentaje(n, c.total);
          var fila = document.createElement("div");
          fila.className = "fila-progreso";
          var a = document.createElement("a");
          a.href = c.slug + ".html";
          a.textContent = c.titulo;
          fila.appendChild(a);
          var bar = document.createElement("div");
          bar.className = "barra";
          var rel = document.createElement("div");
          rel.className = "relleno";
          rel.style.width = pctC + "%";
          bar.appendChild(rel);
          fila.appendChild(bar);
          var pc = document.createElement("span");
          pc.className = "pct";
          pc.textContent = pctC + "%";
          fila.appendChild(pc);
          lista.appendChild(fila);
        });
      }
    }
  }

  /* Barra inferior / sidebar: marca la sección activa. */
  var ruta = "";
  if (window.location && window.location.pathname) ruta = window.location.pathname;
  var hash = "";
  if (window.location && window.location.hash) hash = window.location.hash;
  var pagina = "cursos";
  if (ruta.indexOf("estudio") !== -1) pagina = "estudio";
  else if (ruta.indexOf("progreso") !== -1) pagina = "progreso";
  else if (ruta.indexOf("index.html") !== -1 || ruta === "/" || ruta === "") pagina = (hash === "#lo-nuevo" ? "blog" : "inicio");
  document.querySelectorAll("[data-nav]").forEach(function (a) {
    if (a.getAttribute("data-nav") === pagina) a.classList.add("activo");
  });

  /* Sidebar: acordeón de categorías. */
  document.querySelectorAll(".cat-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var cat = btn.parentElement;
      var lista = cat.querySelector(".cat-cursos");
      var abierta = cat.classList.toggle("abierta");
      btn.setAttribute("aria-expanded", abierta ? "true" : "false");
      if (lista) lista.hidden = !abierta;
    });
  });
})();
}
/* Carga la capa común del campus en todas las páginas generadas. */
if (typeof document !== "undefined" && !document.querySelector("[data-ac-campus-loader]")) {
  var campusScript = document.createElement("script");
  campusScript.src = "/campus.js";
  campusScript.setAttribute("data-ac-campus-loader", "true");
  document.head.appendChild(campusScript);
}

"""

def og_image_abs(slug):
    """URL absoluta de la imagen OG del curso, en JPG 1200x630.

    Locales: las 8 fotos .webp se convirtieron a JPG (sitio/img/<slug>.jpg)
    porque WhatsApp/Facebook no muestran webp de forma fiable en la tarjeta.
    Unsplash: se pide el recorte 1200x630 (w=1200&h=630&fit=crop).
    La foto que se ve en la página sigue siendo la original (webp o Unsplash).
    """
    img = IMAGENES.get(slug, "")
    if img.startswith("img/"):
        return BASE_URL + "/" + img[:-5] + ".jpg"
    if "images.unsplash.com" in img:
        if "w=1200" in img:
            return img.replace("w=1200", "w=1200&h=630", 1)
        sep = "&" if "?" in img else "?"
        return img + sep + "auto=format&fit=crop&w=1200&h=630&q=80"
    return img


def contar_curso(c):
    nm = len(c["modulos"])
    nl = sum(len(m["lecciones"]) for m in c["modulos"])
    np_ = sum(1 for m in c["modulos"] for les in m["lecciones"]
              if les["texto"] == "" and les["ejercicio"] == "")
    return nm, nl, np_


def page(title, body, description="", image_abs="", url_abs="",
         datos_cursos=None, cursos_nav=None, curso_actual=""):
    # El índice se llama "Aula Conjunta": sin duplicar el nombre.
    full_title = title if title == "Aula Conjunta" else f"{title} | Aula Conjunta"
    meta = f"""
<meta property="og:title" content="{esc(full_title)} | Routicket">
<meta property="og:description" content="{esc(description)}">
<meta property="og:image" content="{esc(image_abs)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:url" content="{esc(url_abs)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Aula Conjunta">
<meta property="og:locale" content="es_MX">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(full_title)} | Routicket">
<meta name="twitter:description" content="{esc(description)}">
<meta name="twitter:image" content="{esc(image_abs)}">
<meta name="twitter:image:alt" content="{esc(title)}">
"""
    subcursos = ""
    if cursos_nav:
        por_cat = {}
        for slug_c, tit_c in cursos_nav:
            cat = CATEGORIA_DE_CURSO.get(slug_c, "Otros")
            por_cat.setdefault(cat, []).append((slug_c, tit_c))
        bloques = []
        for cat, icono in CATEGORIAS:
            cursos_cat = por_cat.get(cat, [])
            if not cursos_cat:
                continue
            abierta = any(s == curso_actual for s, _ in cursos_cat)
            links = "".join(
                f'<a class="sub{" activo" if s == curso_actual else ""}" href="{s}.html">{esc(t)}</a>'
                for s, t in cursos_cat)
            bloques.append(
                f'<div class="cat{" abierta" if abierta else ""}">'
                f'<button class="cat-btn" type="button" aria-expanded="{"true" if abierta else "false"}">'
                f'<i class="fa-solid {icono}"></i> {esc(cat)}'
                f'<i class="fa-solid fa-chevron-down chev"></i></button>'
                f'<div class="cat-cursos"{"" if abierta else " hidden"}>{links}</div></div>')
        subcursos = "".join(bloques) + '<a class="sub" href="https://routicket.com/curso/disponibles.php">Cursos de Routicket</a>'
    datos_json = ""
    if datos_cursos is not None:
        datos_json = ('<script type="application/json" id="datos-cursos">'
                      + json.dumps(datos_cursos, ensure_ascii=False)
                      + "</script>")
    return f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(full_title)} | Routicket</title>{meta}
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Roboto:400,700&display=swap">
<style>{CSS}</style>
</head>
<body>
<header class="app-topbar">
  <a class="brand" href="index.html"><i class="fa-solid fa-graduation-cap"></i> Aula Conjunta<small>Routicket</small></a>
  <div class="area-usuario" id="area-usuario">
    <form id="form-usuario" hidden>
      <input type="text" id="campo-nombre" placeholder="Tu nombre" autocomplete="name" required>
      <input type="email" id="campo-correo" placeholder="Tu correo" autocomplete="email" required>
      <button type="submit">Entrar / Registrarme</button>
    </form>
    <span id="saludo-usuario" hidden></span>
    <button id="boton-salir" type="button" hidden>Salir</button>
    <a class="link-routicket" href="https://routicket.com/oauth/authorize.php">Entrar con Routicket</a>
  </div>
</header>
<aside class="sidebar">
  <a class="brand" href="index.html"><i class="fa-solid fa-graduation-cap"></i> Aula Conjunta<small>Routicket</small></a>
  <nav>
    <a data-nav="inicio" href="index.html"><i class="fa-solid fa-house"></i> Inicio</a>
    <a data-nav="cursos" href="index.html#catalogo"><i class="fa-solid fa-book-open"></i> Cursos</a>
    {subcursos}
    <a data-nav="progreso" href="progreso.html"><i class="fa-solid fa-chart-line"></i> Mi progreso</a>
    <a data-nav="blog" href="index.html#lo-nuevo"><i class="fa-solid fa-newspaper"></i> Blog</a>
  </nav>
  <div class="progreso-general" id="progreso-general">
    <strong><i class="fa-solid fa-chart-line"></i> Tu avance general</strong>
    <div class="barra" style="margin-top:8px"><div class="relleno" style="width:0%"></div></div>
    <p class="progreso-texto">Aún no empezado</p>
  </div>
</aside>
<main>
{body}
</main>
<nav class="nav-inferior">
  <a data-nav="inicio" href="index.html"><i class="fa-solid fa-house"></i> Inicio</a>
  <a data-nav="cursos" href="index.html#catalogo"><i class="fa-solid fa-book-open"></i> Cursos</a>
  <a data-nav="progreso" href="progreso.html"><i class="fa-solid fa-chart-line"></i> Mi progreso</a>
  <a data-nav="blog" href="index.html#lo-nuevo"><i class="fa-solid fa-newspaper"></i> Blog</a>
</nav>
<footer>Aula Conjunta · Routicket — Esta versión guarda tu avance en este navegador. Exporta un respaldo para cambiar de dispositivo.</footer>
{datos_json}
<script src="app.js" defer></script>
</body>
</html>
"""


def render_curso(slug, c, actividades, cursos_nav, datos_cursos):
    nm, n_les, n_pend = contar_curso(c)
    n_act = len(actividades)
    total = n_les + n_act
    url_curso = f"{BASE_URL}/{slug}"
    texto_share = urllib.parse.quote_plus(f"{c['titulo']} — Aula Conjunta")
    url_q = urllib.parse.quote(url_curso, safe="")
    wa = f"https://wa.me/?text={texto_share}%20{url_q}"
    fb = f"https://www.facebook.com/sharer/sharer.php?u={url_q}"
    tg = f"https://t.me/share/url?url={url_q}&text={texto_share}"
    parts = []
    parts.append('<p><a href="index.html">&larr; Aula Conjunta</a></p>')
    parts.append(f'<div class="hero"><p class="eyebrow">Aula Conjunta</p>'
                 f"<h1>{esc(c['titulo'])}</h1><p>{esc(c['subtitulo'])}</p></div>")
    if IMAGENES.get(slug):
        parts.append(f'<img class="hero-img" src="{esc(IMAGENES[slug])}" '
                     f'alt="{esc(c["titulo"])}" loading="lazy">')
    parts.append('<p class="chips">'
                 f"<span>{nm} módulos</span><span>{n_les} lecciones</span>"
                 f"<span>{n_act} actividades</span>"
                 + (f"<span>{n_pend} pendientes de desarrollar</span>" if n_pend else "")
                 + "<span>Precio por confirmar</span></p>")
    parts.append('<div class="compartir">'
                 '<button class="btn-copiar" type="button" id="btn-copiar-curso">'
                 '<i class="fa-solid fa-copy"></i> Copiar contenido</button>'
                 f'<button class="btn-copiar" type="button" data-copy-url="{esc(url_curso)}">'
                 '<i class="fa-solid fa-link"></i> Copiar enlace</button>'
                 f'<a class="btn-red wa" href="{wa}" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> WhatsApp</a>'
                 f'<a class="btn-red fb" href="{fb}" target="_blank" rel="noopener"><i class="fa-brands fa-facebook"></i> Facebook</a>'
                 f'<a class="btn-red tg" href="{tg}" target="_blank" rel="noopener"><i class="fa-brands fa-telegram"></i> Telegram</a>'
                 "</div>")
    parts.append(f'<div class="progreso" id="progreso-curso" data-curso="{slug}" data-total="{total}">'
                 f'<div class="barra"><div class="relleno" style="width:0%"></div></div>'
                 f'<p class="progreso-texto">0 de {total} pasos terminados (0%) · 0 puntos</p></div>')
    if CUANDO_TE_SIRVE.get(slug):
        parts.append(f'<div class="card cuando"><h2>Cuándo te sirve este curso</h2>'
                     f"<p>{esc(CUANDO_TE_SIRVE[slug])}</p></div>")
    apoyo = FOTOS_APOYO.get(slug, [])
    if apoyo:
        imgs = "".join(f'<img class="foto-apoyo" src="{esc(u)}" alt="" loading="lazy">'
                       for u in apoyo)
        parts.append(f'<div class="galeria">{imgs}</div>')
    vids_curso = [v for v in VIDEOS.get(slug, []) if not v.get("leccion")]
    if vids_curso:
        items = "".join(video_fig(v) for v in vids_curso)
        parts.append('<section class="card videos-curso"><h2><i class="fa-brands fa-youtube"></i> Videos de YouTube</h2>'
                     "<p>Videos del canal de Kali Morales que acompañan este curso.</p>"
                     + items + "</section>")
    for key, label in (("para_quien", "Para quién"),
                       ("como_usarlo", "Cómo usarlo"),
                       ("regla", "Regla del curso")):
        if c.get(key):
            parts.append(f'<div class="card"><h2>{label}</h2><p>{esc(c[key])}</p></div>')
    parts.append('<div class="nota"><strong>Tu avance se guarda en este navegador '
                 "y se marca lección por lección. Cuando llegue el acceso con "
                 "Routicket, tu avance se guardará en tu cuenta.</strong></div>")
    for m in c["modulos"]:
        parts.append(f'<h2 id="modulo-{m["numero"]}">Módulo {m["numero"]} — '
                     f"{esc(m['titulo'])}</h2>")
        if m.get("objetivo"):
            parts.append(f"<p><strong>Objetivo:</strong> {esc(m['objetivo'])}</p>")
        parts.append('<div class="camino">')
        for les in m["lecciones"]:
            pendiente = les["texto"] == "" and les["ejercicio"] == ""
            if pendiente:
                texto_copiar = f"{les['num']} {les['titulo']}\nPendiente de desarrollar."
            else:
                texto_copiar = f"{les['num']} {les['titulo']}\n{les['texto']}"
                if les["ejercicio"]:
                    texto_copiar += f"\nEjercicio: {les['ejercicio']}"
            lid = f"{slug}-{les['num']}"
            inner = [f'<summary><span class="nodo"><i class="fa-solid fa-lock"></i></span>'
                     f'<span class="n">{esc(les["num"])}</span> '
                     f"{esc(les['titulo'])}"
                     + (' <span class="pendiente">Pendiente de desarrollar</span>'
                        if pendiente else "") + "</summary>"]
            if pendiente:
                inner.append('<div class="leccion-texto"><p>Esta lección está pendiente '
                             "de desarrollar: su texto se escribe después, con el "
                             "trabajo real.</p></div>")
            else:
                inner.append('<div class="leccion-texto">'
                             + paras(les["texto"])
                             + (f'<div class="ejercicio"><strong>Ejercicio:</strong> '
                                f"{esc(les['ejercicio'])}</div>" if les["ejercicio"] else "")
                             + "</div>")
            if not pendiente:
                for v in VIDEOS.get(slug, []):
                    if v.get("leccion") == les["num"]:
                        inner.append(video_fig(v, clase="video-leccion"))
            inner.append(f'<button class="btn-copiar" type="button" data-copy-text="{html.escape(texto_copiar, quote=True)}">'
                         f'<i class="fa-solid fa-copy"></i> Copiar contenido</button>')
            inner.append(f'<button class="btn-leccion" type="button" data-curso="{slug}" '
                         f'data-leccion="{lid}">Marcar como terminada</button>')
            parts.append(f'<details data-leccion="{lid}">\n' + "\n".join(inner) + "\n</details>")
        parts.append("</div>")
    if n_act:
        acts_json = json.dumps(actividades, ensure_ascii=False)
        parts.append('<section class="card" id="seccion-actividades">'
                     '<h2><i class="fa-solid fa-gamepad"></i> Practica lo aprendido</h2>'
                     "<p>Responde después de leer: cada actividad bien hecha suma 10 puntos "
                     "y avanza tu progreso. "
                     '<span class="puntos-chip"><i class="fa-solid fa-star"></i> '
                     '<span id="puntos-curso">0 puntos</span></span> '
                     '<span class="racha-chip"><i class="fa-solid fa-fire"></i> '
                     '<span id="racha-curso">Racha: 0</span></span></p>'
                     f'<p id="hechos-actividades">0 de {n_act} actividades</p>'
                     f'<div id="actividades" data-curso="{slug}"></div>'
                     '<script type="application/json" id="datos-actividades">'
                     + acts_json + "</script></section>")
    else:
        parts.append('<section class="card"><h2><i class="fa-solid fa-gamepad"></i> '
                     "Practica lo aprendido</h2>"
                     "<p>Las actividades de este curso se preparan.</p></section>")
    if c.get("cierre_titulo"):
        parts.append(f"<h2>{esc(c['cierre_titulo'])}</h2>")
    for p in c.get("cierre", []):
        parts.append(f"<p>{esc(p)}</p>")
    parts.append('<p><a class="btn" href="index.html">&larr; Volver al catálogo</a> '
                 '<a class="btn-ghost" href="https://routicket.com">Ir a Routicket</a></p>')
    return page(c["titulo"], "\n".join(parts),
                description=c["subtitulo"], image_abs=og_image_abs(slug),
                url_abs=url_curso, datos_cursos=datos_cursos,
                cursos_nav=cursos_nav, curso_actual=slug)


def render_progreso(datos_cursos, cursos_nav):
    body = (
        '<div class="hero"><p class="eyebrow">Aula Conjunta</p>'
        "<h1><i class=\"fa-solid fa-chart-line\"></i> Mi progreso</h1>"
        "<p>Todo tu avance en un solo lugar: lecciones terminadas, actividades "
        "completadas y puntos por curso. Se guarda en este navegador.</p></div>"
        '<div id="pagina-progreso"><div class="card">'
        '<p id="resumen-progreso">Activa JavaScript para ver tu progreso.</p>'
        '<div id="lista-progreso"></div>'
        "</div></div>"
        '<p><a class="btn" href="index.html">&larr; Volver al catálogo</a></p>'
    )
    return page("Mi progreso", body,
                description="Tu avance en Aula Conjunta: lecciones, actividades y puntos por curso.",
                image_abs=f"{BASE_URL}/img/marketing-redes-sociales.jpg",
                url_abs=f"{BASE_URL}/progreso",
                datos_cursos=datos_cursos, cursos_nav=cursos_nav)



def render_estudio(datos_cursos, cursos_nav):
    body = (
        '<div class="hero"><p class="eyebrow">Aula Conjunta · Campus Routicket</p>'
        '<h1><i class="fa-solid fa-graduation-cap"></i> Mi espacio de estudio</h1>'
        '<p>Tu centro personal para continuar cursos, organizar tareas, tomar apuntes y concentrarte.</p></div>'
        '<div id="campus-dashboard" class="campus-dashboard"><p>Preparando tu espacio de estudio…</p></div>'
    )
    return page("Mi estudio", body,
                description="Tu espacio de estudio de Aula Conjunta: progreso, planificación, notas y sesiones de concentración.",
                image_abs=f"{BASE_URL}/img/marketing-redes-sociales.jpg",
                url_abs=f"{BASE_URL}/estudio",
                datos_cursos=datos_cursos, cursos_nav=cursos_nav)


def main():
    parse = load_parse()
    actividades = load_actividades()
    os.makedirs(OUT_DIR, exist_ok=True)
    # Parsear todos los cursos primero (para la navegación y los datos).
    cursos = []
    total_mod = total_les = total_act = total_pend = 0
    slug, md = DESTACADO
    c = parse(md)
    nm, nl, np_ = contar_curso(c)
    na = len(actividades.get(slug, []))
    cursos.append((slug, c, True, nm, nl, np_, na))
    total_mod += nm; total_les += nl; total_pend += np_; total_act += na
    for slug, md_name in CURSOS:
        c = parse(os.path.join(SRC_DIR, md_name))
        nm, nl, np_ = contar_curso(c)
        na = len(actividades.get(slug, []))
        cursos.append((slug, c, False, nm, nl, np_, na))
        total_mod += nm; total_les += nl; total_pend += np_; total_act += na
    datos_cursos = [{"slug": s, "titulo": c["titulo"], "lecciones": nl,
                     "actividades": na, "total": nl + na}
                    for s, c, _, _, nl, _, na in cursos]
    cursos_nav = [(s, c["titulo"]) for s, c, _, _, _, _, _ in cursos]
    # Páginas de curso.
    for slug, c, _, _, _, _, _ in cursos:
        html_c = render_curso(slug, c, actividades.get(slug, []),
                              cursos_nav, datos_cursos)
        open(os.path.join(OUT_DIR, f"{slug}.html"), "w", encoding="utf-8").write(html_c)
    # Índice.
    cards = []
    for slug, c, destacado, nm, nl, np_, na in cursos:
        tag = " · Curso destacado" if destacado else ""
        img = (f'<img class="card-img" src="{esc(IMAGENES[slug])}" '
               f'alt="{esc(c["titulo"])}" loading="lazy">') if IMAGENES.get(slug) else ""
        cards.append(
            f'<div class="card">{img}<h2><a href="{slug}.html">{esc(c["titulo"])}</a>{tag}</h2>'
            f"<p>{esc(c['subtitulo'])}</p>"
            f'<p class="chips"><span>{nm} módulos</span><span>{nl} lecciones</span><span>{na} actividades</span>{"" if not np_ else f"<span>{np_} pendientes</span>"}<span>Precio por confirmar</span></p>'
            f'<div class="mini-progreso" data-curso="{slug}" data-total="{nl + na}"><div class="mini-relleno" style="width:0%"></div></div><p class="mini-texto"></p>'
            f'<p><a class="btn" href="{slug}.html">Ver curso</a></p></div>')
    temas = []
    for titulo, estado in TEMAS_BLOG:
        chip = "Borrador listo" if estado == "borrador" else "Próximamente"
        temas.append(f'<div class="tema-blog"><i class="fa-solid fa-newspaper"></i>'
                     f"<span>{esc(titulo)}</span>"
                     f'<span class="chip-estado {estado}">{chip}</span></div>')
    body = (
        '<div class="hero"><p class="eyebrow">Aula Conjunta · Routicket</p>'
        "<h1>Aula Conjunta</h1>"
        "<p>El aula virtual de la comunidad: cursos para aprender y enseñar, "
        "Explora, estudia y organiza tu aprendizaje. Tu avance se guarda en este navegador; la sincronización de cuentas llegará con la integración académica de Routicket.</p></div>"
        f'<p class="chips"><span>{len(cursos)} cursos</span>'
        f"<span>{total_mod} módulos</span><span>{total_les} lecciones</span>"
        f"<span>{total_act} actividades</span>"
        + (f"<span>{total_pend} pendientes de desarrollar</span>" if total_pend else "") + "</p>"
        + '<div id="catalogo">\n' + "\n".join(cards) + "\n</div>"
        + '<div class="card" id="lo-nuevo"><h2><i class="fa-solid fa-newspaper"></i> Lo nuevo</h2>'
        "<p>El blog educativo de Aula Conjunta: lo más nuevo e importante que "
        "se está haciendo, explicado en sencillo. Los borradores listos se "
        "publican cuando Kali los aprueba.</p>"
        + "\n".join(temas) + "</div>"
        + '<div class="card"><h2>Cursos de Routicket</h2>'
        "<p>9 cursos publicados en Routicket ya están aquí para estudiarlos "
        "(Taller Digital, Punto de Venta, Kindle, Corte de cabello, IA Creativa, "
        "Redes Sociales 2.0, Curso de Routicket, Ableton y FL Studio), sin precio: "
        "el precio se confirma antes de publicarlo. Los talleres con fecha y pago "
        "siguen en Routicket.</p>"
        '<p><a class="btn" href="https://routicket.com/curso/disponibles.php">Ver cursos de Routicket</a></p></div>'
    )
    open(os.path.join(OUT_DIR, "index.html"), "w", encoding="utf-8").write(
        page("Aula Conjunta", body,
             description="El aula virtual de la comunidad: cursos para aprender y enseñar, con tu avance marcado lección por lección.",
             image_abs=f"{BASE_URL}/img/marketing-redes-sociales.jpg",
             url_abs=f"{BASE_URL}/",
             datos_cursos=datos_cursos, cursos_nav=cursos_nav))
    open(os.path.join(OUT_DIR, "progreso.html"), "w", encoding="utf-8").write(
        render_progreso(datos_cursos, cursos_nav))
    open(os.path.join(OUT_DIR, "estudio.html"), "w", encoding="utf-8").write(
        render_estudio(datos_cursos, cursos_nav))
    # Usa la capa interactiva canónica del proyecto, para que regenerar cursos
    # no reemplace OAuth PKCE ni la sincronización actual por la versión antigua.
    canonical_app = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "app.js"))
    with open(canonical_app, encoding="utf-8") as app_file:
        current_app_js = app_file.read()
    open(os.path.join(OUT_DIR, "app.js"), "w", encoding="utf-8").write(current_app_js)
    total_vid = sum(len(v) for v in VIDEOS.values())
    print(f"OK: {len(cursos)} cursos, {total_mod} módulos, {total_les} lecciones "
          f"({total_pend} pendientes), {total_act} actividades, {total_vid} videos -> {OUT_DIR}")


if __name__ == "__main__":
    main()
