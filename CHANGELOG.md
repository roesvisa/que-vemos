# Historial de cambios

## 1.20.0 — 2026-12-21

Auditoría y mejoras de robustez: guardado de `watchLinks` con reintento optimista y limpieza por ronda, logging de errores de estado de Watchmode, métrica `tiebreak` («Por desempate votado») en `/metricas`, y compresión de `sin-senal.jpg`.

## 1.19.x — 2026-12-21

- **Links directos de streaming con Watchmode + respaldo TMDB** en **Modo Ultra-Ahorro** (caché persistente en la sala, solo anfitrión consulta/comparte, filtro estricto por plataformas elegidas/permitidas, bloqueo de URLs erróneas como Paramount+ hacia Apple TV).
- **`Compartir por WhatsApp`** envía el enlace directo de la película/serie reutilizando el link guardado en la sala.
- **`Elegir esta película/serie`** (1 coincidencia) salta directo a la pantalla final.
- Se retiraron las etiquetas «Joyita» y «Para descubrir» para mantener las tarjetas limpias.

## 1.18.x — 2026-12-21

- Mini-voto de desempate privado (`Al azar` / `Votar` + links discretos, grilla 3 columnas, celebración GPU 100% de acuerdo, aviso «Ganó/Ganaron por mayoría» y prioridad a `Al azar` tras empate).
- Plan B de **mayoría** en grupos de 3+ cuando no hay acuerdo total, con nombres de quienes dijeron que sí y separación entre `Ver más opciones` y `Cambiar preferencias` en *Sin señal*.

## 1.15.3 — 2026-12-21

Rotación híbrida **7+3** en recomendaciones (7 mejores coincidencias + 3 títulos rotados dentro del pool elegible con calidad mínima).

## 1.11.0 — 2026-12-18

Sorteos grupales sincronizados por reloj del servidor, gesto del anfitrión compartido, espera y fundido comunes; se impide confirmar o iniciar otro sorteo mientras el anterior está en curso.

## 1.10.1 — 2026-12-18

Textos de selección de modo: «Solo yo» y «En compañía».

## 1.10.0 — 2026-12-18

Nuevo logotipo SVG y favicon; afiches optimizados según contexto, prioridad de carga, precarga acotada y reducción de renderizados durante votación.

## 1.9.8 — 2026-12-18

Créditos: texto de origen personalizado por el creador.

## 1.9.7 — 2026-12-18

Modal de créditos con autoría de Rodrigo Vilches como Product Designer, desarrollo con Codex y Antigravity y atribución oficial de TMDB.

## 1.9.6 — 2026-12-18

Subtítulo de inicio: Encuentra en segundos una película para ver.

## 1.9.5 — 2026-12-18

Inicio con siete afiches en abanico hasta los bordes, título compacto, subtítulo en segundos y CTA Comenzar.

## 1.9.4 — 2026-12-18

Nuevo subtítulo en inicio: Que elegir una película no tome más tiempo que verla.

## 1.9.3 — 2026-12-18

Iluminación metálica de la moneda dependiente de su ángulo, reflejos especulares, canto estriado y sombra de vuelo más suave, sin modificar la geometría ni los tiempos.

## 1.9.2 — 2026-12-18

Fundido de 280 ms para la portada de fondo antes del lanzamiento de la moneda y al revelar el resultado.

## 1.9.1 — 2026-12-18

Ruleta: 3 segundos de giro rápido, 2 de desaceleración y 1,5 de celebración; se conserva el fundido de 530 ms y la duración de la moneda.

## 1.9.0 — 2026-12-18

Ruleta de afiches recortados sin deformación, miniaturas TMDB optimizadas, aro neón, CTA Girar ruleta y giro reducido a dos tercios. Fundido al detalle tras tres segundos de celebración, también en la moneda.

## 1.8.2 — 2026-12-18

Duración sin valor predeterminado, CTA Guardar selección y fondo de afiche al 28% que sigue cada cara y desaparece durante el lanzamiento.

## 1.8.1 — 2026-12-18

Moneda interactiva con volteo lateral por arrastre o toque, demostración automática tras cinco segundos y títulos asociados a cada cara. Lanzamiento en la mitad del tiempo y proyección estable del canto y las caras.

## 1.8.0 — 2026-12-18

Moneda tridimensional de cara y peso con lanzamiento, perspectiva, frenado y celebración sincronizados con el resultado. Simplificación de textos en años, coincidencias y detalle.

## 1.7.1 — 2026-12-18

Vista previa animada de la cinta de años con dos desplazamientos suaves, revelación de la década vecina y regreso al año seleccionado sin modificarlo.

## 1.7.0 — 2026-12-18

Tres géneros positivos y tres negativos; gesto sutil en la cinta de años; giro multidireccional, 7 segundos de velocidad alta, 4,67 de frenado y 3 de celebración.

## 1.6.0 — 2026-12-18

Diez recomendaciones por ronda, ruleta de siete segundos con frenado final de un tercio del giro y celebración de la opción ganadora. Ficha compacta con sinopsis expandible y botón para repetir el sorteo.

## 1.5.0 — 2026-12-18

Tómbola de películas con sectores y títulos reales, luces, giro por arrastre o botón, puntero fijo, desaceleración de 3,5 segundos y acercamiento al resultado del servidor.

## 1.4.5 — 2026-12-18

Texto de búsqueda de una nueva ronda: Ver otras opciones.

## 1.4.4 — 2026-12-18

Ajustes de texto en coincidencias y confirmación de película; regreso secundario a coincidencias.

## 1.4.3 — 2026-12-18

Carrusel de coincidencias con movimiento orbital continuo, profundidad, sombras y oscurecimiento progresivos, sin flechas ni indicadores visibles.

## 1.4.2 — 2026-12-18

Confirmación de película simplificada, encabezado centrado con regreso a la izquierda y textos adaptados al modo individual o grupal.

## 1.4.1 — 2026-12-18

Carrusel en abanico para las coincidencias, navegación por deslizamiento y controles, y nuevos textos de acciones.

## 1.4.0 — 2026-12-18

Votación con cartas apiladas y salida animada completa, CTA Me interesa, sin acción de abandono. Nuevas rondas de hasta cinco películas, priorizando afinidad de géneros sobre calidad del catálogo.

## 1.3.9 — 2026-12-18

Eliminación de acciones visibles de abandono y CTA principal «¡Veamos las películas!» cuando todos los participantes han confirmado. Se mantiene el avance parcial con confirmación cuando quedan pendientes y se informa a los invitados mientras esperan.

## 1.3.8 — 2026-12-18

Preferencias simplificadas a tres pasos, confirmación directa desde el año de estreno con el botón Finalizar preferencias y eliminación de la pantalla de resumen.

## 1.3.7 — 2026-12-18

Cinta de años deslizable con ajuste al fotograma central, gesto animado, opción Sin preferencia al final y eliminación de flechas, barra y acción de abandono en este paso.

## 1.3.6 — 2026-12-18

Nuevo título de exclusiones y selector de año por décadas con línea de tiempo deslizable, flechas y año destacado. Se conserva la posibilidad de no establecer año mínimo.

## 1.3.5 — 2026-12-18

Selección de géneros compacta en tres columnas, encabezado centrado con regreso a la izquierda, instrucciones breves y centradas, y eliminación de abandonar en los dos selectores de géneros.

## 1.3.4 — 2026-12-18

Preferencias como acción principal de la sala, copia de invitación compacta y secundaria, avance con borde sin fondo.

## 1.3.3 — 2026-12-18

Sala grupal simplificada: invitación compacta con copia directa, duración y contador junto a participantes, acciones contextuales y preferencias.

## 1.3.2 — 2026-12-18

Modo acompañado: nombre y duración en pantallas separadas, nombre centrado y navegación hacia atrás con datos conservados.

## 1.3.1 — 2026-12-18

Títulos principales de pantallas interiores centrados, con tamaño compartido y adaptable. Se conserva el estilo del eslogan de inicio y de los títulos de películas.

## 1.3.0 — 2026-12-18

Selector Solo / Acompañado, duración y nombre condicionales, encabezado centrado y regreso a la izquierda. El modo individual permite completar preferencias, votar y elegir una película sin invitaciones; conserva las reglas del modo grupal.

## 1.2.0 — 2026-12-18

Identidad Nocturno Eléctrico: design tokens, Bricolage Grotesque e Inter, afiches en abanico, tarjetas con SVG y dock de selección, carta de voto a sangre y sinopsis expandible. Las reglas de salas y el backend se mantienen.

## 1.1.0 — 2026-12-18

Nueva identidad: ¿Qué vemos? (antes En común). Nombre, eslogan, metadatos y documentación actualizados. Se mantienen los identificadores internos y la lógica de salas por compatibilidad.

## 1.0.0 — 2026-12-18

Primera versión funcional online: salas de hasta seis participantes, preferencias individuales, búsqueda de películas en TMDB, cartas de votación, coincidencias unánimes, sorteo y confirmación de película. Datos temporales y limpieza automática.
