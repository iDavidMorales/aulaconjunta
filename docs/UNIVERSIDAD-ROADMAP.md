# Aula Conjunta — hoja de ruta para la Universidad en línea de Routicket

## Estado de esta entrega
- Se conserva el catálogo y los 13 cursos HTML existentes.
- Se actualiza la portada con navegación responsive, buscador y filtros accesibles.
- Se aclara qué funciones están activas y cuáles todavía no existen.
- No se habilitan registros, pagos, certificados ni promesas académicas ficticias.
- Esta rama es una preparación; no se fusiona ni publica a producción sin aprobación.

## Visión del producto
Aula Conjunta debe evolucionar de un catálogo estático a un campus virtual modular, integrado al ecosistema Routicket y útil para estudiantes, docentes, creadores, emprendedores y negocios.

## Etapas recomendadas
### Etapa 1 — Fundamentos académicos
1. Inventario de cursos, módulos y lecciones con identificadores estables.
2. Ficha académica por curso: objetivo, público, requisitos, duración estimada, autor/docente, temario y estado editorial.
3. Taxonomía de áreas, niveles y rutas formativas.
4. Revisión pedagógica: objetivos medibles, ejercicios, recursos y criterios de finalización.
5. Auditoría de enlaces, navegación, accesibilidad, móvil y metadatos.

### Etapa 2 — Identidad y campus
1. Integración con el mecanismo de identidad de Routicket; no crear contraseñas paralelas.
2. Roles separados: estudiante, docente, editor, coordinador y administrador.
3. Perfil del estudiante, inscripción y panel de cursos.
4. Guardado de avance por lección, reanudación y registro de actividad.
5. Controles de privacidad y autorización en servidor para cada recurso privado.

### Etapa 3 — Enseñanza y evaluación
1. Lecciones con texto, video, archivos y recursos descargables.
2. Actividades, cuestionarios y evaluaciones con criterios transparentes.
3. Entregas de estudiantes, retroalimentación y rúbricas.
4. Aulas/grupos, avisos y comunicación con docentes.
5. Panel docente para administrar contenido y revisar entregas.

### Etapa 4 — Operación y sostenibilidad
1. Cursos gratuitos y de pago con precios, políticas y condiciones visibles.
2. Integración de cobros a través de los flujos aprobados de Routicket.
3. Reembolsos, comprobantes y conciliación; nunca confiar en el retorno del navegador como prueba de pago.
4. Constancias o certificados solo con reglas verificables, folio y mecanismo de validación.
5. Reportes académicos y operativos con acceso por rol.

### Etapa 5 — Universidad y comunidad
1. Programas y diplomados con mapa curricular, carga horaria y evaluación.
2. Convocatorias, docentes invitados y calendario académico.
3. Biblioteca y repositorio de materiales con licencias y atribución.
4. Comunidad de aprendizaje y proyectos aplicados a la Riviera Maya.
5. Evaluación institucional y mejora continua.

## Arquitectura objetivo
- **Frontend:** mantener el sitio estático actual como catálogo público mientras se migra gradualmente a una aplicación de campus.
- **Identidad:** reutilizar el hub de autenticación de Routicket; evitar bases de usuarios duplicadas.
- **Contenido:** catálogo estructurado en JSON versionado en GitHub al inicio, con validación de esquema; migrar a API/CMS cuando el flujo editorial lo requiera.
- **Progreso y evaluaciones:** API de servidor con persistencia transaccional. No almacenar datos académicos sensibles en archivos públicos o en el navegador como fuente de verdad.
- **Pagos:** proveedor aprobado por Routicket, verificación de webhooks y estados idempotentes.
- **Archivos:** almacenamiento privado para entregas y documentos personales; URLs firmadas y permisos.
- **Observabilidad:** logs sin datos personales innecesarios, monitoreo de errores y respaldos.

## Reglas de lanzamiento
- No afirmar que Aula Conjunta es una universidad con reconocimiento oficial, RVOE o acreditación hasta contar con autorización documental aplicable.
- No emitir certificados que aparenten reconocimiento oficial. Diferenciar claramente constancias de participación de títulos o grados.
- Publicar políticas de privacidad, términos, contacto, condiciones de pago y política de cancelación antes de abrir inscripciones.
- Probar roles, aislamiento de datos, recuperación de cuenta, accesibilidad y experiencia móvil.
- Mantener producción intacta hasta aprobar el Preview y validar el flujo completo.

## Criterios de aceptación de la etapa actual
- Los 13 enlaces de cursos existentes se mantienen.
- La búsqueda y los filtros funcionan en móvil y escritorio.
- La portada es navegable con teclado y respeta la preferencia de movimiento reducido del usuario.
- La metadata social y el idioma español están definidos.
- La interfaz no presenta registro, progreso, pago o certificación como funciones ya disponibles.
