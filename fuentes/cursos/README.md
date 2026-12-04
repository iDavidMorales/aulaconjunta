# Cursos de Aula Conjunta — fuentes .md

Cada archivo `<slug>.md` es la fuente de verdad de un curso de Aula
Conjunta (título, descripción, módulos con objetivo y lecciones
tituladas). El PHP que va al repo se genera con `generar-datos.py`
y vive en `curso/data/curso-<slug>.php` del paquete
`~/workspace/aula-conjunta-pro/`.

Reglas:
- Solo hechos reales del trabajo con tu asistente de IA. Nada inventado.
- Sin precios: los precios los define el creador (pendiente de decisión).
- Una lección sin texto ni ejercicio queda marcada `pendiente` en el
  PHP: su texto se desarrolla después, no se rellena.
- Para regenerar un curso: `python3 generar-datos.py <slug>.md
  ~/workspace/aula-conjunta-pro/curso/data/curso-<slug>.php <slug>
  <slug>.php`

Cursos (12 nuevos + "Tu asistente de IA de 0 a 100", que vive aparte en
`~/workspace/curso-muse-0-a-100/curso.md`):
1. marketing-redes-sociales
2. campanas-publicitarias
3. videos-y-reels
4. el-viaje-crear-una-serie
5. dropshipping-desde-cero
6. automatizacion-con-muse
7. musica-urbana-tu-campana
8. ventas-whatsapp-marketplace
9. boletin-y-noticias-diarias
10. routicket-para-negocios
11. de-cero-a-vender (programa integral, 12 módulos, 61 lecciones; agregado 28 nov 2026)
12. ingles-desde-cero (inglés básico con práctica de leer, escribir, escuchar y hablar; agregado 28 nov 2026)
