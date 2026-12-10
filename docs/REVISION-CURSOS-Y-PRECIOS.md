# Auditoría de cursos y propuesta comercial — Aula Conjunta

**Fecha:** 9 de diciembre de 2026  
**Proyecto:** `iDavidMorales/aulaconjunta`  
**Estado:** revisión de catálogo y propuesta; no modifica precios publicados.

## Resumen del catálogo

La portada del catálogo contiene 47 cursos:

- **36 gratuitos**.
- **10 cursos piloto a $10 MXN**, compra única.
- **1 curso incluido en Aula Premium**.

El catálogo tiene imágenes para las tarjetas, avance por curso y acceso a compra piloto. El precio del piloto también está fijado en el servidor: la API de Aula Conjunta comprueba que la confirmación de Routicket sea exactamente de **$10 MXN**. Por tanto, no se deben publicar precios distintos hasta adaptar y probar el endpoint de compra de Routicket y el historial de pedidos.

## Cursos piloto actualmente a $10 MXN

| Curso | Contenido visible | Siguiente mejora comercial |
|---|---:|---|
| De cero a vender con tu negocio | 12 módulos · 61 lecciones · 20 actividades | Proyecto final de negocio, plantillas descargables y caso guiado de primera venta. |
| Tu asistente de IA de 0 a 100 | 10 módulos · 46 lecciones · 20 actividades | Rutas por nivel, ejemplos de trabajo y checklist de prompts reutilizables. |
| Automatización con tu asistente de IA | 5 módulos · 20 lecciones · 17 actividades | Convertir ejemplos ficticios en una práctica reproducible; documentar permisos, límites y verificación de cada automatización. |
| Marketing en redes sociales | 6 módulos · 24 lecciones · 17 actividades | Calendario de contenido editable, briefing por red y un caso de campaña con métricas. |
| Campañas publicitarias | 5 módulos · 20 lecciones · 17 actividades | Plantilla de campaña, presupuesto, objetivo, criterios de aprobación y lectura de resultados. |
| Ventas por WhatsApp y compraventa | 5 módulos · 20 lecciones · 17 actividades | Biblioteca de respuestas, guiones de seguimiento y ejercicios con objeciones reales anonimizadas. |
| Negocios locales: menús, reservas y mapa | 5 módulos · 20 lecciones · 17 actividades | Sustituir ejemplos ficticios de “Guía Local” por capturas y procesos actuales de Routicket. |
| Contabilidad básica para empezar un negocio | 4 módulos · 20 lecciones · 12 actividades | Incluir un caso numérico completo, plantillas descargables y conciliación de ingresos/gastos. |
| Excel desde cero | 4 módulos · 20 lecciones · 12 actividades | Archivos de práctica por módulo y un proyecto final con tablas, fórmulas y gráficos. |
| Integraciones con Mercado Pago y Mercado Libre | 5 módulos · 20 lecciones · 20 actividades | Probar cada integración en sandbox, con ejemplos seguros de tokens, webhooks y errores frecuentes. |

## Propuesta de precios para una segunda etapa

Estos son **precios recomendados para evaluar**, no precios activados ni importes que el checkout pueda cobrar hoy.

| Línea de curso | Precio objetivo después de completar mejoras |
|---|---:|
| De cero a vender con tu negocio | $79–$99 MXN |
| Tu asistente de IA de 0 a 100 | $79–$99 MXN |
| Integraciones Mercado Pago / Mercado Libre | $59–$79 MXN |
| Marketing en redes sociales y Campañas publicitarias | $39–$49 MXN cada uno |
| Automatización con Muse y Negocios locales con Routicket | $39–$49 MXN cada uno |
| Ventas por WhatsApp y compraventa | $29–$39 MXN |
| Excel y Contabilidad básica | $29–$39 MXN cada uno |

**Recomendación operativa:** mantener el precio piloto de $10 MXN mientras se completan los materiales y se valida la compra de extremo a extremo. El crédito promocional de $200 MXN puede cubrir hasta 20 compras de cursos elegibles a ese precio; no es saldo de la Wallet, no es dinero retirable y no paga Aula Premium.

Para activar cualquier precio superior, actualizar primero el catálogo, la lista de precios del servidor, la validación de la respuesta de Routicket y el historial de compras. No basta con cambiar el texto de una tarjeta.

## Cursos gratuitos que conviene completar con actividades

Siete cursos muestran cero actividades en el catálogo, aunque tienen lecciones:

- Wix desde cero — 20 lecciones.
- WordPress desde cero — 25 lecciones.
- Plugins de WordPress — 20 lecciones.
- El plugin de Routicket para WordPress — 20 lecciones.
- HTML desde cero — 21 lecciones.
- CSS desde cero — 21 lecciones.
- JavaScript desde cero — 21 lecciones.

Conviene agregar a cada uno mini-retos, comprobaciones cortas y un ejercicio práctico por módulo. Mientras tanto, las lecciones terminadas ya pueden sumar puntos de aprendizaje, incluso si el curso aún no tiene cuestionarios.

## Recompensas de aprendizaje

La mecánica propuesta en Aula Conjunta es:

- **5 puntos** por cada lección terminada por primera vez.
- **10 puntos** por cada actividad completada por primera vez.
- Los puntos representan avance educativo y nivel dentro del aula; **no equivalen a pesos ni a saldo retirable**.
- Los cursos gratuitos también permiten progresar y ganar puntos.
- El crédito promocional de bienvenida de **$200 MXN** es un beneficio separado y se aplica primero a las compras piloto elegibles.

El sistema debe seguir evitando premios duplicados al repetir una lección o actividad. La recompensa por lección se registra por cuenta en el almacenamiento local y se sincroniza el total de puntos con el registro del estudiante.

## Orden sugerido de mejora editorial

1. **De cero a vender:** convertirlo en la ruta principal de la escuela y sumar entregables por módulo.
2. **Muse de 0 a 100:** diferenciar niveles y añadir prácticas que el alumno pueda reutilizar.
3. **Marketing y campañas:** actualizar ejemplos y añadir plantillas de trabajo.
4. **Automatización con Muse:** revisar cada práctica con una automatización real, mostrando permisos, límites y comprobación del resultado.
5. **Routicket para negocios:** reemplazar ejemplos ficticios por el flujo vigente de Routicket, con capturas y datos de demostración.
6. **Integraciones:** comprobar cada API en entorno de pruebas y documentar manejo seguro de credenciales.
7. **Cursos gratuitos de programación y WordPress:** añadir retos y ejercicios autocorregibles para que todos los alumnos puedan completar actividades.

**Decisión pendiente del creador:** autorizar la nueva tabla de precios y el trabajo de actualización del endpoint de compra antes de cobrar más de $10 MXN por los cursos piloto.
