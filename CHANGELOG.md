# Cambios recientes

### 2026-12-05 — OAuth y portada en producción
- Confirmado el enlace de acceso desplegado; Routicket valida app, scopes y callback, y responde con redirección a `/login/v2/`. El proxy de token de Vercel reenvía un POST ficticio hasta OAuth y devuelve el rechazo PKCE esperado.
- La portada ahora organiza los cursos y temas de “Lo nuevo” en grids adaptables; suma más de 30 ajustes de jerarquía, espacios, lectura, estados, interacción, accesibilidad y respuesta móvil.

### 2026-12-05 — Acceso Routicket OAuth más confiable
- El acceso ahora navega a una página mínima propia que inicia PKCE S256 y `state`, independientemente del JavaScript general de Aula Conjunta.
- Se conserva el callback y el intercambio de token actuales. Falta desplegar y verificar el flujo completo en producción; desde este entorno la consulta al endpoint Routicket expiró por timeout.
