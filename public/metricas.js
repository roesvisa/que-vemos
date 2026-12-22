const API = window.EN_COMUN_SUPABASE_URL ? window.EN_COMUN_SUPABASE_URL.replace(/\/$/, '') + '/functions/v1/room' : '';
const root = document.querySelector('#metrics-app');
const KEY_STORE = 'que-vemos:admin-key';
const HIDDEN_STORE = 'que-vemos:metrics-hidden-v2';
const DEFAULT_HIDDEN = ['leastWant'];
const durLabels = { 90: 'Hasta 1 h 30', 120: 'Hasta 2 h', long: 'Más de 2 h', any: 'Sin preferencia' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const SECTION_DEFS = [
  { id: 'watchmode', title: 'Créditos Watchmode', what: 'Saldo mensual en tiempo real consultado directo a Watchmode (/v1/status/, sin descontar créditos).', use: 'Te avisa cuánto cupo te queda para enlaces directos de streaming antes de llegar al límite gratuito.' },
  { id: 'acquisition', title: 'Adquisición y recurrencia', what: 'Visitas a portada, clics en «Comenzar», salas creadas, conversión visita→sala y usuarios recurrentes (ID anónimo local sin PII).', use: 'Mide si tus publicaciones traen gente y si vuelven una segunda noche.' },
  { id: 'sources', title: 'Canales (UTM / Referrer)', what: 'De dónde llegan los usuarios que crean una sala (parámetro utm_source o dominio de referencia).', use: 'Muestra qué canal (TikTok, Instagram, WhatsApp, Reddit) genera salas reales.' },
  { id: 'mediaTypes', title: 'Formato elegido', what: 'Proporción de salas creadas para elegir Película, Serie, Documental o Reality.', use: 'Te indica qué formato tiene más demanda en tu audiencia.' },
  { id: 'kpis', title: 'Resumen KPI', what: 'Foto general: éxito global, tiempo hasta elegir, rondas sin coincidencias y actividad reciente.', use: 'Te dice de un vistazo si la app se usa y si cumple su promesa de decidir rápido.' },
  { id: 'funnel', title: 'Embudo de conversión (%)', what: 'Porcentaje de sesiones que avanzan en cada etapa, desde crear la sala hasta confirmar la película.', use: 'Muestra el paso exacto donde más usuarios abandonan para priorizar mejoras.' },
  { id: 'segments', title: 'Solo / Pareja / Grupo', what: 'Compara sesiones, tasa de éxito, tiempo medio y rondas promedio según tamaño del grupo.', use: 'Responde si las parejas (2) se ponen de acuerdo más rápido que los grupos (3+).' },
  { id: 'pickedVia', title: 'Cómo confirmaron', what: 'Cuenta si la película final salió por elección directa, desempate votado, moneda o ruleta.', use: 'Indica si el desempate votado y el azar ayudan a cerrar decisiones o si prefieren elegir a mano.' },
  { id: 'noMatch', title: 'Sin opciones (detalle)', what: 'Separa las rondas sin acuerdo al votar de las búsquedas donde TMDB devolvió 0 resultados.', use: 'Te ayuda a saber si el problema es falta de catálogo o diferencias de gusto.' },
  { id: 'recovery', title: 'Recuperación tras Sin señal', what: 'Sigue a las sesiones que cayeron en «SIN SEÑAL»: cuántas reintentaron con 5 categorías, cuántas lograron coincidencias o confirmaron, cuántas cayeron 2+ veces y cuántas abandonaron.', use: 'Valida si el reintento lúdico de 5 categorías realmente rescata salas que iban a abandonar.' },
  { id: 'peakHours', title: 'Horarios pico (Chile)', what: 'Distribución de salas creadas por hora del día en horario America/Santiago (00 a 23 h).', use: 'Te indica a qué hora se usa más la app para publicar novedades o hacer pruebas sin molestar.' },
  { id: 'peakDays', title: 'Días más activos', what: 'Cantidad de salas creadas según el día de la semana (Lun–Dom).', use: 'Ej.: confirma si el uso fuerte se concentra en viernes y sábado.' },
  { id: 'locations', title: 'Ciudad y país aproximado', what: 'Ubicación aproximada inferida desde cabeceras de red al crear la sala, sin GPS ni guardar la IP.', use: 'Te muestra en qué ciudades o países tiene más movimiento tu app.' },
  { id: 'proximity', title: '¿Juntos o a distancia?', what: 'Compara si los miembros de una sala grupal comparten la misma red (hash temporal por sala) o están en distintas redes, ciudades o países. Nunca guarda la IP.', use: 'Te dice si la gente usa la app junta en el sillón o cada uno desde su casa (nota: Wi-Fi + 4G en casa se cuenta como «Distinta red · misma ciudad»). ' },
  { id: 'mode', title: 'Modo de uso', what: 'Compara cuántas salas se crean para ver solo versus en compañía.', use: 'Ej.: si la mayoría usa «En compañía», prioriza mejoras en invitaciones y sorteos.' },
  { id: 'final', title: 'Botón final pulsado', what: 'Cuenta cuántas veces se confirmó una película con «¡Veremos esta!» (grupo) o «¡Veré esta!» (solo).', use: 'Sirve para comparar conversiones finales entre ambos modos.' },
  { id: 'platformsSelected', title: 'Plataformas elegidas (formulario)', what: 'Qué plataformas de streaming marcan los usuarios al iniciar (o «Todas»).', use: 'Muestra qué catálogos usa más tu audiencia para priorizar filtros e integraciones.' },
  { id: 'platformsOpened', title: 'Plataformas abiertas (final)', what: 'Cuántas veces el anfitrión presionó «Ver en [Plataforma]» o «Dónde verla» en la pantalla final.', use: 'Indica qué plataformas convierten realmente en reproducción y dónde conviene cuidar créditos de Watchmode.' },
  { id: 'whatsappShares', title: 'Compartido por WhatsApp', what: 'Total de veces que se pulsó «Compartir por WhatsApp» en la pantalla final y cuántas sesiones distintas lo hicieron.', use: 'Mide cuánto se comparte el resultado final fuera de la app (boca a boca).' },
  { id: 'draw', title: 'Sorteo usado', what: 'Muestra cuántas veces usaron la moneda (2 coincidencias) frente a la ruleta (3 o más).', use: 'Te indica qué mecánica de azar se activa más en las partidas.' },
  { id: 'duration', title: 'Duración preferida', what: 'Tiempo máximo de película que eligen al crear la sala.', use: 'Ej.: si casi todos eligen «Hasta 2 h», puedes destacar esa opción por defecto.' },
  { id: 'topWant', title: 'Categorías más usadas', what: 'Las 6 categorías que más eligen en «¿Qué te gustaría ver?».', use: 'Muestra qué gustos dominan para inspirar portada y mejoras.' },
  { id: 'topAvoid', title: 'Categorías más evitadas', what: 'Las 6 categorías que más descartan en «¿Qué no te gustaría ver?».', use: 'Confirma qué exclusiones son más valiosas para tu audiencia.' },
  { id: 'years', title: 'Año mínimo preferido', what: 'Década mínima de estreno más seleccionada (o «Sin preferencia»).', use: 'Muestra qué tan antiguas suelen aceptar las recomendaciones.' },
  { id: 'leastWant', title: 'Categorías menos usadas', what: 'Las 6 categorías menos elegidas en «¿Qué te gustaría ver?» (oculta por defecto hasta tener más datos).', use: 'Con 50–100+ sesiones ayuda a detectar géneros con poco interés.' }
];

let settingsOpen = false;
let currentRange = 'all';
let openInfo = new Set();
let lastData = null;

function fmtTime(secs) {
  if (secs === null || secs === undefined || !Number.isFinite(secs)) return '—';
  const m = Math.floor(secs / 60), s = secs % 60;
  return m + ':' + String(s).padStart(2, '0');
}
function getHidden() {
  try {
    const raw = localStorage.getItem(HIDDEN_STORE);
    return raw ? new Set(JSON.parse(raw)) : new Set(DEFAULT_HIDDEN);
  } catch { return new Set(DEFAULT_HIDDEN); }
}
function saveHidden(set) {
  localStorage.setItem(HIDDEN_STORE, JSON.stringify([...set]));
}

function bars(items, cls = '', labelKey = 'name') {
  if (!items.length) return '<p class="tiny">Sin datos aún.</p>';
  const max = Math.max(1, ...items.map(i => i.count));
  return items.map(i => {
    const pct = i.count ? Math.round((i.count / max) * 100) : 0;
    return '<div class="bar-row"><span>' + esc(i[labelKey]) + '</span><div class="bar-track"><div class="bar-fill ' + cls + '" style="width:' + pct + '%"></div></div><span class="bar-count">' + i.count + '</span></div>';
  }).join('');
}

function funnelBars(items) {
  if (!items?.length) return '<p class="tiny">Sin datos aún.</p>';
  return items.map(i =>
    '<div class="bar-row funnel-row"><span>' + esc(i.label) + '</span><div class="bar-track"><div class="bar-fill" style="width:' + i.pct + '%"></div></div><span class="bar-count">' + i.count + ' (' + i.pct + '%)</span></div>'
  ).join('');
}

function segmentsTable(items) {
  if (!items?.length) return '<p class="tiny">Sin datos aún.</p>';
  return '<table class="seg-table"><thead><tr><th>Grupo</th><th>Sesiones</th><th>Éxito</th><th>Tiempo</th><th>Rondas</th></tr></thead><tbody>' +
    items.map(s => '<tr><td>' + esc(s.label) + '</td><td>' + s.sessions + '</td><td>' + s.successRate + '%</td><td>' + fmtTime(s.avgSeconds) + '</td><td>' + (s.avgRounds ?? '—') + '</td></tr>').join('') +
    '</tbody></table>';
}
function hourChart(items) {
  if (!items?.length) return '<p class="tiny">Sin datos aún.</p>';
  const max = Math.max(1, ...items.map(i => i.count));
  return '<div class="hour-chart" role="img" aria-label="Salas por hora del día">' +
    items.map(i => {
      const pct = i.count ? Math.max(6, Math.round((i.count / max) * 100)) : 0;
      return '<div class="hour-col" title="' + i.hour + ':00 — ' + i.count + ' salas"><div class="hour-bar ' + (i.count ? '' : 'empty') + '" style="height:' + pct + '%"></div></div>';
    }).join('') +
    '</div><div class="hour-legend"><span>00h</span><span>06h</span><span>12h</span><span>18h</span><span>23h</span></div>';
}

function infoBtn(id) {
  const expanded = openInfo.has(id);
  return '<button type="button" class="info-btn" data-info="' + id + '" aria-expanded="' + expanded + '" aria-label="Información sobre ' + esc(SECTION_DEFS.find(s => s.id === id)?.title || id) + '">i</button>';
}
function infoBox(def) {
  if (!openInfo.has(def.id)) return '';
  return '<div class="info-box"><b>Qué es:</b> ' + esc(def.what) + '<br><b>Para qué sirve:</b> ' + esc(def.use) + '</div>';
}
function kpiCard(id, label, value, valCls, what, use) {
  const expanded = openInfo.has(id);
  const info = expanded ? '<div class="info-box"><b>Qué es:</b> ' + esc(what) + '<br><b>Para qué sirve:</b> ' + esc(use) + '</div>' : '';
  return '<div class="kpi"><div class="kpi-top"><small>' + esc(label) + '</small><button type="button" class="info-btn" data-info="' + id + '" aria-expanded="' + expanded + '" aria-label="Información sobre ' + esc(label) + '">i</button></div><strong class="' + valCls + '">' + value + '</strong>' + info + '</div>';
}
function sectionCard(id, body) {
  const def = SECTION_DEFS.find(s => s.id === id);
  return '<section class="metrics-section"><div class="section-head-row"><h2>' + esc(def.title) + '</h2>' + infoBtn(id) + '</div>' + infoBox(def) + body + '</section>';
}

function renderLogin(error = '') {
  root.innerHTML =
    '<header class="metrics-head"><div class="logo"><i><img class="brand-mark" src="/logo.svg" alt=""></i> Qué vemos</div><a href="/">← Volver a la app</a></header>' +
    '<section class="box login-box">' +
    '<h1>Métricas</h1>' +
    '<p>Acceso privado de administración. Datos 100% anónimos: no se guardan nombres ni tokens.</p>' +
    (error ? '<div class="error" role="alert">' + esc(error) + '</div>' : '') +
    '<form id="login-form">' +
    '<label class="field">Clave de administrador<input id="admin-key" type="password" autocomplete="current-password" placeholder="Ingresa tu clave" required></label>' +
    '<button type="submit" class="primary">Ver métricas</button>' +
    '</form></section>';
  root.querySelector('#login-form').addEventListener('submit', e => {
    e.preventDefault();
    const key = root.querySelector('#admin-key').value.trim();
    if (!key) return;
    loadMetrics(key);
  });
}

function renderDashboard(data, key) {
  lastData = data;
  const hidden = getHidden();
  const t = data.totals;
  const tm = data.timeToMovie || {};
  const nm = data.noMatch || { catalogEmpty: t.roundsEmpty, voteNoMatch: 0, total: t.roundsEmpty, rate: 0 };
  const pv = data.pickedVia || { direct: 0, coin: 0, wheel: 0, tiebreak: 0 };
  const topWant = data.want.slice(0, 6);
  const leastWant = [...data.want].sort((a, b) => a.count - b.count || a.name.localeCompare(b.name, 'es')).slice(0, 6);
  const topAvoid = data.avoid.slice(0, 6);
  const modeBars = [{ name: 'En compañía', count: t.group }, { name: 'Solo', count: t.solo }];
  const drawBars = [{ name: 'Ruleta (3+)', count: data.draws.wheel }, { name: 'Moneda (2)', count: data.draws.coin }];
  const finalBars = [{ name: '¡Veremos esta!', count: t.finalGroup || 0 }, { name: '¡Veré esta!', count: t.finalSolo || 0 }];
  const wa = data.whatsappShares || { total: 0, uniqueSessions: 0 };
  const waBars = [{ name: 'Total de envíos', count: wa.total || 0 }, { name: 'Sesiones que compartieron', count: wa.uniqueSessions || 0 }];
  const pickedViaBars = [{ name: 'Directo del carrusel', count: pv.direct || 0 }, { name: 'Por desempate votado', count: pv.tiebreak || 0 }, { name: 'Por ruleta', count: pv.wheel || 0 }, { name: 'Por moneda', count: pv.coin || 0 }];
  const noMatchBars = [{ name: 'Sin acuerdo al votar', count: nm.voteNoMatch || 0 }, { name: 'Sin catálogo TMDB', count: nm.catalogEmpty || 0 }];
  const rec = data.recovery || { affected: 0, retried: 0, recovered: 0, repeated: 0, abandoned: 0, recoveryRate: 0 };
  const recoveryBars = [
    { name: 'Vieron Sin señal', count: rec.affected },
    { name: 'Reintentaron (5 cat.)', count: rec.retried },
    { name: 'Se recuperaron (' + rec.recoveryRate + '%)', count: rec.recovered },
    { name: 'Cayeron 2+ veces', count: rec.repeated },
    { name: 'Abandonaron', count: rec.abandoned }
  ];
  const px = data.proximity || { same_network: 0, same_city: 0, different_city: 0, different_country: 0 };
  const proximityBars = [
    { name: 'Misma red (juntos)', count: px.same_network || 0 },
    { name: 'Distinta red · misma ciudad', count: px.same_city || 0 },
    { name: 'Distinta ciudad', count: px.different_city || 0 },
    { name: 'Distinto país', count: px.different_country || 0 }
  ];
  const durItems = data.durations.map(d => ({ name: durLabels[d.key] || d.key, count: d.count }));
  const updated = new Date(data.generatedAt).toLocaleString('es-CL');

  const acq = data.acquisition || { landings: 0, starts: 0, rooms: 0, landingToRoomPct: 0, returningRooms: 0, newRooms: 0 };
  const acqBars = [
    { name: 'Visitas portada', count: acq.landings || 0 },
    { name: 'Clic en Comenzar', count: acq.starts || 0 },
    { name: 'Salas creadas (' + (acq.landingToRoomPct || 0) + '%)', count: acq.rooms || 0 },
    { name: 'Primera visita', count: acq.newRooms || 0 },
    { name: 'Recurrentes', count: acq.returningRooms || 0 }
  ];
  const sectionHtml = {
    acquisition: sectionCard('acquisition', bars(acqBars, '')),
    sources: sectionCard('sources', bars(data.sources || [], 'cyan')),
    mediaTypes: sectionCard('mediaTypes', bars(data.mediaTypes || [], '')),
    funnel: sectionCard('funnel', funnelBars(data.funnel)),
    segments: sectionCard('segments', segmentsTable(data.segments)),
    pickedVia: sectionCard('pickedVia', bars(pickedViaBars, '')),
    noMatch: sectionCard('noMatch', bars(noMatchBars, 'pink')),
    recovery: sectionCard('recovery', bars(recoveryBars, '')),
    peakHours: sectionCard('peakHours', hourChart(data.peakHours)).replace('<section class="metrics-section">', '<section class="metrics-section span-full">'),
    peakDays: sectionCard('peakDays', bars(data.peakDays || [], 'cyan')),
    locations: sectionCard('locations', bars(data.locations || [], '')),
    proximity: sectionCard('proximity', bars(proximityBars, 'cyan')),
    mode: sectionCard('mode', bars(modeBars, 'cyan')),
    final: sectionCard('final', bars(finalBars, '')),
    platformsSelected: sectionCard('platformsSelected', bars(data.platformsSelected || [], 'cyan')),
    platformsOpened: sectionCard('platformsOpened', bars(data.platformsOpened || [], '')),
    whatsappShares: sectionCard('whatsappShares', bars(waBars, '')),
    draw: sectionCard('draw', bars(drawBars, '')),
    duration: sectionCard('duration', bars(durItems, 'cyan')),
    topWant: sectionCard('topWant', bars(topWant, '')),
    topAvoid: sectionCard('topAvoid', bars(topAvoid, 'pink')),
    years: sectionCard('years', bars(data.years, '', 'label')),
    leastWant: sectionCard('leastWant', bars(leastWant, 'cyan'))
  };

  const settingsPanel = settingsOpen
    ? '<section class="settings-panel" aria-label="Configurar métricas visibles"><h2>Mostrar / ocultar métricas</h2><div class="settings-chips">' +
      SECTION_DEFS.map(s => '<label class="setting-chip"><input type="checkbox" data-toggle="' + s.id + '" ' + (!hidden.has(s.id) ? 'checked' : '') + '>' + esc(s.title) + '</label>').join('') +
      '</div></section>'
    : '';

  const wm = data.watchmode;
  const wmDef = SECTION_DEFS.find(s => s.id === 'watchmode');
  let wmBody = '<p class="tiny" style="margin:6px 0 0">WATCHMODE_API_KEY no configurada en Supabase.</p>';
  if (wm?.configured && wm.error) {
    wmBody = '<p class="tiny" style="margin:6px 0 0">No se pudo consultar Watchmode (' + esc(wm.error) + ').</p>';
  } else if (wm?.configured && Number.isFinite(wm.remaining)) {
    const pctLeft = wm.quota > 0 ? Math.round((wm.remaining / wm.quota) * 100) : 0;
    const pctUsed = wm.quota > 0 ? Math.min(100, Math.round((wm.used / wm.quota) * 100)) : 0;
    const low = pctLeft <= 20;
    wmBody =
      '<div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:6px 0 10px">' +
      '<div><strong style="font-size:32px;line-height:1;color:' + (low ? '#FF2E93' : '#D4FF00') + '">' + wm.remaining.toLocaleString('es-CL') + '</strong> <span class="tiny">créditos disponibles</span></div>' +
      '<span class="tiny">' + wm.used.toLocaleString('es-CL') + ' usados de ' + wm.quota.toLocaleString('es-CL') + ' (' + pctLeft + '% libre)</span>' +
      '</div>' +
      '<div class="bar-track" style="height:10px"><div class="bar-fill ' + (low ? 'pink' : '') + '" style="width:' + pctUsed + '%"></div></div>';
  }
  const wmHtml = !hidden.has('watchmode')
    ? '<section class="metrics-section" style="margin-bottom:18px"><div class="section-head-row"><h2>Créditos Watchmode</h2>' + infoBtn('watchmode') + '</div>' + infoBox(wmDef) + wmBody + '</section>'
    : '';

  const kpiDef = SECTION_DEFS.find(s => s.id === 'kpis');
  const kpiHtml = !hidden.has('kpis')
    ? '<div class="kpi-header"><span>Resumen general</span>' + infoBtn('kpis') + '</div>' + infoBox(kpiDef) +
      '<div class="metrics-grid">' +
      kpiCard('kpi-success', 'Éxito global', (t.globalSuccessRate ?? 0) + '%', '', 'Porcentaje de sesiones que llegan a confirmar película.', 'Mide si la app cumple su objetivo principal.') +
      kpiCard('kpi-time', 'Tiempo medio', fmtTime(tm.avgSeconds), '', 'Tiempo promedio desde crear la sala hasta pulsar el botón final.', 'Valida tu promesa de decidir rápido (< 3 min).') +
      kpiCard('kpi-median', 'Mediana tiempo', fmtTime(tm.medianSeconds), 'white', 'Tiempo típico sin dejarse afectar por sesiones muy largas.', 'Más fiable que el promedio cuando alguien deja la sala abierta.') +
      kpiCard('kpi-nomatch-rate', 'Sin opciones', nm.rate + '%', 'pink', 'Porcentaje de rondas sin acuerdo al votar o sin catálogo.', 'Si supera 30%, conviene revisar filtros o reintentos.') +
      kpiCard('kpi-rooms', 'Salas creadas', t.rooms, 'white', 'Total de sesiones iniciadas (solas o en grupo).', 'Mide el volumen total acumulado desde el último reseteo.') +
      kpiCard('kpi-24h', 'Últimas 24 h', t.last24h, 'white', 'Salas creadas en el último día.', 'Sirve para ver si hubo actividad hoy o tras compartir la app.') +
      kpiCard('kpi-people', 'Prom. personas', t.avgPeopleGroup, '', 'Tamaño medio de los grupos al empezar una ronda.', 'Ej.: si ronda 2, casi siempre se usa en pareja.') +
      kpiCard('kpi-matches', 'Prom. coincidencias', t.avgMatches, 'white', 'Promedio de películas con «sí» de todos por ronda.', 'Si es 0–1 casi siempre, indica filtros demasiado estrictos.') +
      '</div>'
    : '';

  const visibleCharts = SECTION_DEFS.filter(s => s.id !== 'kpis' && s.id !== 'watchmode' && !hidden.has(s.id)).map(s => sectionHtml[s.id]).join('');

  const rangeBar = '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:-4px 0 14px" role="group" aria-label="Rango de fechas">' +
    [['today', 'Hoy'], ['7d', '7 días'], ['30d', '30 días'], ['all', 'Todo']].map(([val, lbl]) =>
      '<button type="button" data-range="' + val + '" class="' + (currentRange === val ? 'primary' : 'secondary') + '" style="width:auto;min-height:36px;padding:6px 14px;font-size:13px">' + lbl + '</button>'
    ).join('') + '</div>';

  root.innerHTML =
    '<header class="metrics-head">' +
    '<div class="logo"><i><img class="brand-mark" src="/logo.svg" alt=""></i> Métricas</div>' +
    '<div class="metrics-actions">' +
    '<a class="secondary" href="/?prueba=1" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;justify-content:center;text-decoration:none;min-height:38px;padding:7px 13px;width:auto;font-size:13px;border-color:#00D4DE;color:#00D4DE">Probar app</a>' +
    '<button type="button" class="secondary" id="settings-btn">' + (settingsOpen ? 'Cerrar vista' : 'Configurar') + '</button>' +
    '<button type="button" class="secondary" id="refresh-btn">Actualizar</button>' +
    '<button type="button" class="btn-danger" id="reset-btn">Resetear</button>' +
    '<button type="button" class="ghost" id="logout-btn">Salir</button>' +
    '</div>' +
    '</header>' +
    '<p class="tiny" style="margin:-10px 0 12px">Actualizado: ' + esc(updated) + ' · Eventos: ' + data.sampleSize + ' · Sesiones únicas: ' + (t.distinctSessions || 0) + '</p>' +
    rangeBar +
    settingsPanel +
    wmHtml +
    kpiHtml +
    (visibleCharts ? '<div class="sections-grid">' + visibleCharts + '</div>' : '<p class="tiny">Todas las secciones están ocultas. Ábrelas desde «Configurar».</p>');

  root.querySelectorAll('[data-range]').forEach(btn => {
    btn.addEventListener('click', () => {
      currentRange = btn.dataset.range;
      loadMetrics(key);
    });
  });
  root.querySelector('#settings-btn').addEventListener('click', () => {
    settingsOpen = !settingsOpen;
    renderDashboard(lastData, key);
  });
  root.querySelector('#refresh-btn').addEventListener('click', () => loadMetrics(key));
  root.querySelector('#reset-btn').addEventListener('click', () => resetMetrics(key));
  root.querySelector('#logout-btn').addEventListener('click', () => {
    sessionStorage.removeItem(KEY_STORE);
    renderLogin();
  });
  root.querySelectorAll('[data-info]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.info;
      if (openInfo.has(id)) openInfo.delete(id);
      else openInfo.add(id);
      renderDashboard(lastData, key);
    });
  });
  root.querySelectorAll('[data-toggle]').forEach(input => {
    input.addEventListener('change', () => {
      const id = input.dataset.toggle;
      const next = getHidden();
      if (input.checked) next.delete(id);
      else next.add(id);
      saveHidden(next);
      renderDashboard(lastData, key);
    });
  });
}

async function resetMetrics(key) {
  if (!confirm('¿Seguro que quieres borrar todas las métricas registradas? Esta acción no se puede deshacer.')) return;
  root.innerHTML = '<div class="box login-box"><p style="margin:0;text-align:center">Reseteando métricas…</p></div>';
  try {
    const r = await fetch(API, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'admin_reset_metrics', adminKey: key })
    });
    const data = await r.json();
    if (!r.ok) {
      renderLogin(data.error || 'No se pudieron resetear las métricas.');
      return;
    }
    loadMetrics(key);
  } catch {
    renderLogin('Error de conexión con Supabase.');
  }
}

async function loadMetrics(key) {
  root.innerHTML = '<div class="box login-box"><p style="margin:0;text-align:center">Cargando métricas…</p></div>';
  try {
    const r = await fetch(API, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'admin_metrics', adminKey: key, range: currentRange })
    });
    const data = await r.json();
    if (!r.ok) {
      sessionStorage.removeItem(KEY_STORE);
      renderLogin(data.error || 'No se pudieron cargar las métricas.');
      return;
    }
    sessionStorage.setItem(KEY_STORE, key);
    renderDashboard(data, key);
  } catch {
    renderLogin('Error de conexión con Supabase.');
  }
}

const savedKey = sessionStorage.getItem(KEY_STORE);
if (savedKey) loadMetrics(savedKey);
else renderLogin();

// Allow click-and-drag vertical scrolling with a mouse without affecting touch, wheel, or controls.
(function initMouseDragScroll() {
  let active = false, dragged = false, startY = 0, startScroll = 0, pointerId = null;
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    if (e.target.closest('button,a,input,label,select,textarea,table')) return;
    active = true; dragged = false; pointerId = e.pointerId;
    startY = e.clientY; startScroll = window.scrollY;
  });
  document.addEventListener('pointermove', e => {
    if (!active || e.pointerId !== pointerId) return;
    const dy = e.clientY - startY;
    if (!dragged && Math.abs(dy) > 5) {
      dragged = true;
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'grabbing';
    }
    if (dragged) {
      window.scrollTo({ top: startScroll - dy, behavior: 'instant' });
    }
  });
  function stop(e) {
    if (!active || (e && e.pointerId !== pointerId)) return;
    active = false; pointerId = null;
    if (dragged) {
      dragged = false;
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    }
  }
  document.addEventListener('pointerup', stop);
  document.addEventListener('pointercancel', stop);
  window.addEventListener('blur', stop);
})();
