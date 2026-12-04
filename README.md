# Aula Conjunta · Routicket

Plataforma estática de cursos y aprendizaje de Routicket.

## Ejecución local
1. Sirve la carpeta raíz con cualquier servidor estático.
2. Abre index.html para explorar el catálogo.
3. Ejecuta python fuentes/generar-estatico.py para regenerar las fichas, la portada, el progreso y Mi estudio desde las fuentes Markdown y actividades.

## Espacio del estudiante
- 26 cursos con búsqueda, filtro por área, estado de avance, orden y favoritos.
- estudio.html: panel de estudio, cursos recientes, objetivos semanales, tareas, cuaderno, logros y temporizador Pomodoro.
- progreso.html: resumen del avance por curso.
- campus.js y campus.css: herramientas comunes en todas las páginas.
- PWA instalable y caché de páginas visitadas para disponibilidad básica sin conexión.

## Privacidad y alcance actual
El perfil, progreso, puntos, notas, tareas, favoritos y métricas de estudio se guardan localmente en el navegador. No hay autenticación académica, sincronización entre dispositivos, grupos, cuentas de docentes, entregas ni calificaciones persistentes en servidor. Los estudiantes pueden exportar e importar un respaldo JSON. La integración con el hub de identidad y las APIs de Routicket es una siguiente fase.
