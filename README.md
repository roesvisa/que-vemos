# ¿Qué vemos?

**v1.11.0** · Aplicación web para elegir una película a solas, en pareja o en grupo.

**Menos decidir, más ver.**

Cuando nadie logra ponerse de acuerdo sobre qué ver, Qué vemos combina preferencias individuales, propone películas y permite votar en privado. Las coincidencias pertenecen a todo el grupo; cuando hay más de una opción, el azar puede decidir.

**[Probar la aplicación online](https://que-vemos-peliculas.vercel.app/)**

## Funcionalidades

- Modo individual sin nombre ni invitación; las recomendaciones aparecen al confirmar preferencias.
- Salas temporales de 2 a 6 personas mediante invitación, sin registro.
- Preferencias privadas: tres géneros de interés, tres exclusiones, año mínimo y duración común.
- Respuestas inmutables tras confirmar. El anfitrión puede continuar con quienes hayan terminado.
- Películas procedentes de TMDB, filtradas por las condiciones del grupo y ordenadas por afinidad.
- Votación individual mediante cartas y gestos o botones. Resultados cuando todos terminan.
- Elección directa o al azar: moneda (2) o ruleta (3 o más).
- Salas que caducan seis horas después de crearse; limpieza programada cada 15 minutos.

## Rutas

| Ruta | Vista |
|---|---|
| `/` | Inicio y creación de sala o sesión individual |
| `/sala/:id` | Sala de espera, invitación y unión |
| `/preferencias/:id` | Selección de preferencias individuales |
| `/votacion/:id` | Votación privada y estado sin coincidencias |
| `/resultados/:id` | Coincidencias, moneda, ruleta y película elegida |

Las rutas validan la fase real de la sala en el servidor y redirigen automáticamente si no corresponden al estado actual (soportando atrás, adelante y recarga del navegador). Los enlaces de invitación antiguos (`/?room=:id`) siguen funcionando y redirigen a `/sala/:id`.

## Arquitectura

| Capa | Tecnología |
|---|---|
| Interfaz | HTML, CSS y JavaScript sin dependencias |
| API de salas | Supabase Edge Functions |
| Persistencia | Supabase PostgreSQL, datos temporales |
| Catálogo | The Movie Database (TMDB) |
| Publicación | Vercel |

La función Edge valida los permisos de cada participante y realiza todas las operaciones contra la base de datos. Los votos y las preferencias de otras personas no se incluyen en las respuestas públicas del servicio. El navegador consulta el estado de la sala periódicamente. En modo acompañado, el sorteo tiene una línea temporal compartida por el servidor: todos los participantes reproducen la misma animación y la ficha se habilita al terminar.

## Instalación con tu propio proyecto

1. Crea un proyecto de [Supabase](https://supabase.com/) y ejecuta el SQL de `supabase/migrations/20261218000000_movie_rooms.sql` en el SQL Editor. La migración crea la tabla con RLS, restringe el acceso directo y configura la limpieza con pg_cron. Ejecútala una sola vez.
2. Crea y despliega una Edge Function llamada `room` con el contenido de `supabase/functions/room/index.js`. Desactiva la verificación JWT del gateway para esta función: el código autentica las acciones con credenciales temporales de sala.
3. Solicita un token de lectura API de [TMDB](https://www.themoviedb.org/settings/api) para tu propio uso autorizado. En Edge Function Secrets de Supabase, guarda el token con el nombre `TMDB_READ_TOKEN`. No lo incluyas en el frontend. Si no lo configuras, la app utiliza un pequeño catálogo de demostración.
4. Para ejecutar la interfaz localmente, copia `public/config.example.js` a `public/config.js` y reemplaza la URL por la de tu proyecto. Sirve la carpeta `public` mediante un servidor HTTP local o HTTPS (por ejemplo, `python3 -m http.server 8000 --directory public`). Abre http://localhost:8000.
5. Para publicar en Vercel, importa el repositorio y agrega la variable de entorno `PUBLIC_SUPABASE_URL` con la URL pública de tu proyecto. El comando de compilación genera `dist` con la configuración correspondiente.

No compartas la clave de servicio de Supabase ni los tokens de TMDB. La función recibe sus credenciales de servicio del entorno de Supabase. La instancia de demostración y tus propias instalaciones se mantienen separadas.

## Pruebas

Desde el directorio del repositorio, con Node.js 22 o posterior:

```sh
npm test
```

La prueba automatizada cubre creación de sala, exclusión de participantes pendientes, confirmación de preferencias, privacidad de votos, coincidencias, sorteo y cierre, usando una base de datos simulada.

Desde la versión 1.4.0 cada nueva ronda contiene como máximo cinco películas, ordenadas por afinidad.

En una versión anterior también se verificó manualmente un flujo online con dos sesiones independientes y el catálogo real de TMDB: diez películas, votos privados, cinco coincidencias y elección final sincronizada.

## Estado

MVP funcional, optimizado para móviles. Este proyecto no reproduce películas ni garantiza disponibilidad en plataformas. Las mejoras futuras pueden incluir diseño y animaciones, recomendaciones y nuevos filtros.

## Créditos

Este producto utiliza la API de TMDB pero no está respaldado ni certificado por TMDB. Los datos y afiches corresponden a sus respectivas fuentes y titulares; el código del proyecto no concede derechos sobre esos contenidos. Consulta las [condiciones de uso de TMDB](https://www.themoviedb.org/api-terms-of-use).
