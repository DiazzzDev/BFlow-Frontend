# Diagnóstico: 404 al volver de Polar

## Qué pasó

Polar completó el cobro y notificó al backend por su webhook. El backend activó la suscripción, pero el navegador volvió a una ruta de éxito que la versión desplegada del frontend no conocía. Por eso se vio la página 404 aunque Pro ya estuviera activo.

## Cómo lo confirmé

- La URL de retorno de la captura es `/billing/success`.
- El frontend usa una reescritura de Vercel que entrega `index.html` para las rutas de la SPA. Si React Router no encuentra una ruta, la aplicación muestra su propio `NotFoundPage`.
- Al comparar las referencias remotas el 9 de diciembre de 2026, `origin/develop` (commit `95de1c2`) sí contenía `billing/success` y su página; `origin/main` (commit `858096d`) no contenía esa ruta.
- La página consulta la suscripción al regresar y espera la confirmación del webhook. Ese flujo está separado del renderizado de la ruta, así que el backend puede activar el plan aunque la página de retorno termine en el 404 del frontend.

## Conclusión

Sí: la ruta ya estaba arreglada en `develop`, pero todavía no estaba en `main`, que era la versión comparada con la que se atendió la URL pública. Al publicar los cambios de frontend en `develop`, la página de éxito queda incluida en esa rama. Si la producción se sirve desde `main`, también habrá que promover el cambio a `main` para que lo reciba el sitio; si producción se despliega desde `develop`, el despliegue de esa rama lo resolverá.

La página de éxito ahora distingue entre confirmación, prueba activa y confirmación pendiente, y muestra el plan y el período. Así el usuario recibe una señal clara cuando el pago y la activación ya se confirmaron.
