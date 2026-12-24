const API = window.EN_COMUN_SUPABASE_URL ? window.EN_COMUN_SUPABASE_URL.replace(/\/$/,'') + '/functions/v1/room' : '';
const genres=['Acción','Aventura','Animación','Comedia','Crimen','Documental','Drama','Fantasía','Historia','Terror','Música','Misterio','Romance','Ciencia ficción','Suspenso','Bélica','Western','Familia'];
const durations={90:'Hasta 1 h 30 min',120:'Hasta 2 horas',long:'Más de 2 horas',any:'Sin preferencia'};
const root=document.querySelector('#app'),modal=document.querySelector('#modal');
let sharedClockOffset=0,sharedDrawId=null,watchState={key:null,loading:false,data:null},celebratedRound=null,celebratedUnanimous=null;
function getAttribution(){
 try{
  const vidKey='que-vemos:vid',utmKey='que-vemos:utm';
  const returning=!!localStorage.getItem(vidKey);
  if(!returning)localStorage.setItem(vidKey,crypto.randomUUID?crypto.randomUUID():String(Date.now()));
  let stored=null;
  try{stored=JSON.parse(sessionStorage.getItem(utmKey)||'null')}catch{}
  if(!stored){
   const qs=new URLSearchParams(location.search);
   let ref='';
   try{if(document.referrer)ref=new URL(document.referrer).hostname.replace(/^www\./,'')}catch{}
   if(ref===location.hostname.replace(/^www\./,''))ref='';
   stored={
    utm_source:(qs.get('utm_source')||'').slice(0,48),
    utm_medium:(qs.get('utm_medium')||'').slice(0,48),
    utm_campaign:(qs.get('utm_campaign')||'').slice(0,48),
    referrer:ref.slice(0,48),
    returning
   };
   sessionStorage.setItem(utmKey,JSON.stringify(stored));
  }
  return stored;
 }catch{return {}}
}
function trackLandingOnce(){
 if(isTestSession()||!API)return;
 try{
  if(sessionStorage.getItem('que-vemos:landed'))return;
  if(parseRoute().section!=='home')return;
  sessionStorage.setItem('que-vemos:landed','1');
  fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'track_landing',isTest:false,attribution:getAttribution()}),keepalive:true}).catch(()=>{});
 }catch{}
}
function startFromHome(){
 if(!isTestSession()&&API){
  fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'track_start',isTest:false,attribution:getAttribution()}),keepalive:true}).catch(()=>{});
 }
 go('create');
}
function unanimousBurstHtml(){
 const sparks=Array.from({length:20},(_,i)=>{
  const angle=Math.round((360/20)*i);
  const dist=78+(i%3)*26;
  const delay=((i%5)*0.07).toFixed(2);
  const dur=(1.05+(i%4)*0.18).toFixed(2);
  return '<span style="--a:'+angle+'deg;--d:'+dist+'px;--dl:'+delay+'s;--du:'+dur+'s"></span>';
 }).join('');
 return '<div class="unanimous-fx" aria-hidden="true"><div class="unanimous-ring"></div><div class="unanimous-sparks">'+sparks+'</div></div>';
}
function matchBurstHtml(){
 return '<div class="match-burst" aria-hidden="true">'+Array.from({length:10},(_,i)=>'<span style="--i:'+i+'"></span>').join('')+'</div>';
}
function safeHttps(u){try{const p=new URL(String(u||''));return p.protocol==='https:'?p.href:''}catch{return ''}}
async function loadWatchLinks(s){
 const m=s?.chosen;if(!m||!roomId||!token||!s.me?.host)return;
 const key=s.id+':'+m.id;
 if(watchState.key===key&&(watchState.loading||watchState.data))return;
 watchState={key,loading:true,data:null};
 try{
  const data=await rpc('watch_providers');
  if(watchState.key!==key)return;
  watchState={key,loading:false,data};
  if(page==='final')render(false);
 }catch{
  if(watchState.key!==key)return;
  watchState={key,loading:false,data:{providers:[],fallbackUrl:null,hasDirect:false,directChecked:false}};
 }
}
function trackMetric(action,data={}){
 if(!API||!roomId||!token||isTestSession())return;
 fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,room:roomId,token,...data}),keepalive:true}).catch(()=>{});
}
async function openDirectWatch(preferredKey=''){
 const s=snapshot,m=s?.chosen;if(!s||!m||!s.me?.host)return;
 const key=s.id+':'+m.id;
 const current=watchState.key===key?watchState.data:null;
 if(current?.directChecked){
  const list=current.providers||[];
  const hit=preferredKey?list.find(p=>p.key===preferredKey&&safeHttps(p.url)):list.find(p=>p.direct&&safeHttps(p.url));
  const target=safeHttps(hit?.url)||safeHttps(current.fallbackUrl);
  if(target){trackMetric('track_platform',{provider:hit?.key||'tmdb_fallback'});window.open(target,'_blank','noopener,noreferrer')}
  return;
 }
 const win=window.open('about:blank','_blank');
 if(win)try{win.opener=null}catch{}
 watchState={...watchState,key,loading:true};
 if(page==='final')render(false);
 try{
  const data=await rpc('watch_direct');
  watchState={key,loading:false,data};
  const list=data.providers||[];
  const hit=preferredKey?list.find(p=>p.key===preferredKey&&safeHttps(p.url)):list.find(p=>p.direct&&safeHttps(p.url));
  const target=safeHttps(hit?.url)||safeHttps(data.fallbackUrl);
  if(target){trackMetric('track_platform',{provider:hit?.key||'tmdb_fallback'});if(win)win.location.href=target;else window.open(target,'_blank','noopener,noreferrer')}
  else if(win)win.close();
 }catch{
  watchState={key,loading:false,data:current||{providers:[],fallbackUrl:null,hasDirect:false}};
  if(win)win.close();
 }
 if(page==='final')render(false);
}
async function shareFinalWhatsapp(s){
 const m=s?.chosen;if(!m||!s.me?.host)return;
 const key=s.id+':'+m.id;
 const current=watchState.key===key?watchState.data:null;
 let data=current;
 if(!data?.directChecked){
  watchState={...watchState,key,loading:true};
  if(page==='final')render(false);
  try{
   data=await rpc('watch_direct');
   watchState={key,loading:false,data};
  }catch{
   watchState={key,loading:false,data:current||{providers:[],fallbackUrl:null,hasDirect:false}};
  }
  if(page==='final')render(false);
 }
 const list=data?.providers||[];
 const hit=list.find(p=>p.direct&&safeHttps(p.url));
 const directUrl=safeHttps(hit?.url)||safeHttps(data?.fallbackUrl);
 const year=m.year?' ('+m.year+')':'';
 const msg=directUrl
  ?(hit?'Hoy vemos *'+m.title+'*'+year+' en '+hit.name+':\n'+directUrl:'Hoy vemos *'+m.title+'*'+year+':\n'+directUrl)
  :'Hoy vemos *'+m.title+'*'+year;
 trackMetric('track_share',{provider:hit?.key||(directUrl?'tmdb_fallback':'')});
 window.open('https://wa.me/?text='+encodeURIComponent(msg),'_blank','noopener,noreferrer');
}
function effectiveWatchData(s){
 const m=s?.chosen;if(!m)return null;
 const key=s.id+':'+m.id;
 if(watchState.key===key&&watchState.data)return watchState.data;
 if(s.watchLinks?.chosenId===String(m.id))return s.watchLinks;
 return null;
}
function watchStripHtml(s){
 const data=effectiveWatchData(s);
 if(!data)return '';
 const allProviders=(data.providers||[]).filter(p=>p&&p.name);
 const primaryProvider=allProviders.find(p=>p.direct&&safeHttps(p.url))||allProviders[0]||null;
 const others=primaryProvider?allProviders.filter(p=>p!==primaryProvider):allProviders;
 const fallback=safeHttps(data.fallbackUrl);
 if(!others.length)return '';
 const chips=others.map(p=>{
  const directUrl=safeHttps(p.url);
  const logo=safeHttps(p.logo);
  const inner=(logo?'<img class="watch-logo" src="'+esc(logo)+'" alt="" loading="lazy">':'')+'<span>'+esc(p.name)+'</span>';
  if(directUrl)return '<a class="watch-chip is-direct" href="'+esc(directUrl)+'" target="_blank" rel="noopener noreferrer" onclick="trackMetric(\'track_platform\',{provider:\''+esc(p.key)+'\'})">'+inner+'</a>';
  if(data.directChecked&&fallback)return '<a class="watch-chip" href="'+esc(fallback)+'" target="_blank" rel="noopener noreferrer" onclick="trackMetric(\'track_platform\',{provider:\'tmdb_fallback\'})">'+inner+'</a>';
  if(s.me?.host)return '<button type="button" class="watch-chip" onclick="openDirectWatch(\''+esc(p.key)+'\')">'+inner+'</button>';
  return fallback?'<a class="watch-chip" href="'+esc(fallback)+'" target="_blank" rel="noopener noreferrer" onclick="trackMetric(\'track_platform\',{provider:\'tmdb_fallback\'})">'+inner+'</a>':'<span class="watch-chip">'+inner+'</span>';
 }).join('');
 return '<div class="watch-strip" aria-label="También en"><span class="watch-label">También en</span><div class="watch-chips">'+chips+'</div></div>';
}
function watchFootHtml(s){
 const m=s?.chosen;if(!m)return btn('Salir','home()');
 const isHost=!!s.me?.host;
 const key=s.id+':'+m.id;
 const data=effectiveWatchData(s);
 const loading=isHost&&watchState.key===key&&watchState.loading;
 const list=data?.providers||[];
 const primary=list.find(p=>p.direct&&safeHttps(p.url))||list[0]||null;
 const fallback=safeHttps(data?.fallbackUrl);
 const waBtn=isHost&&s.mode==='group'?'<button type="button" class="secondary" onclick="shareFinalWhatsapp(snapshot)">Compartir por WhatsApp</button>':'';
 if(primary){
  const logo=safeHttps(primary.logo);
  const directUrl=safeHttps(primary.url);
  const label=loading&&data?'Abriendo…':'Ver en '+esc(primary.name);
  let cta='';
  if(directUrl){
   cta='<a class="btn primary watch-cta" href="'+esc(directUrl)+'" target="_blank" rel="noopener noreferrer" onclick="trackMetric(\'track_platform\',{provider:\''+esc(primary.key)+'\'})">'+(logo?'<img class="watch-cta-logo" src="'+esc(logo)+'" alt="">':'')+'<span>'+label+'</span></a>';
  }else if(isHost){
   cta='<button type="button" class="primary watch-cta-btn" '+(loading?'disabled':'')+' onclick="openDirectWatch(\''+esc(primary.key)+'\')">'+(logo?'<img class="watch-cta-logo" src="'+esc(logo)+'" alt="">':'')+'<span>'+label+'</span></button>';
  }else if(fallback){
   cta='<a class="btn primary watch-cta" href="'+esc(fallback)+'" target="_blank" rel="noopener noreferrer" onclick="trackMetric(\'track_platform\',{provider:\'tmdb_fallback\'})">'+(logo?'<img class="watch-cta-logo" src="'+esc(logo)+'" alt="">':'')+'<span>'+label+'</span></a>';
  }
  return cta+waBtn+btn('Salir','home()',cta||waBtn?'ghost':'primary');
 }
 if(fallback){
  return '<a class="btn primary watch-cta" href="'+esc(fallback)+'" target="_blank" rel="noopener noreferrer" onclick="trackMetric(\'track_platform\',{provider:\'tmdb_fallback\'})"><span>Dónde verla</span></a>'+waBtn+btn('Salir','home()','ghost');
 }
 return waBtn+btn('Salir','home()',waBtn?'ghost':'primary');
}
const ROUTE_PAT=/^\/(sala|preferencias|votacion|resultados)\/([^/]+)\/?$/;
function parseRoute(pathname=location.pathname,search=location.search){
 const m=pathname.match(ROUTE_PAT);
 if(m){let id;try{id=decodeURIComponent(m[2])}catch{id=m[2]}return {section:m[1],roomId:id}}
 const q=new URLSearchParams(search).get('room');
 if(q)return {section:'sala',roomId:q,legacy:true};
 return {section:'home',roomId:null};
}
const platformList=[
 ['all','Todas'],
 ['netflix','Netflix'],
 ['prime','Prime Video'],
 ['disney','Disney+'],
 ['max','Max'],
 ['apple','Apple TV+'],
 ['paramount','Paramount+'],
 ['crunchyroll','Crunchyroll']
];
const platformLabels=Object.fromEntries(platformList);
const specificPlatformKeys=platformList.slice(1).map(([k])=>k);
const tvOnlyGenres=['Acción','Aventura','Animación','Comedia','Crimen','Documental','Drama','Fantasía','Misterio','Ciencia ficción','Bélica','Western','Familia','Reality'];
const docGenres=['Historia','Naturaleza','Crimen real','Ciencia','Espacio','Música','Deportes','Comida','Sociedad','Arte'];
const realityGenres=['Cocina','Moda','Competencia','Citas','Supervivencia','Hogar','Viajes','Música'];
const formatLabels={movie:'Película',tv:'Serie',doc:'Documental',reality:'Reality'};
const isTvLike=t=>t==='tv'||t==='reality';
const tvStatusMap={'Ended':['Finalizada','ended'],'Returning Series':['En emisión','airing'],'Canceled':['Cancelada','canceled'],'In Production':['En producción','airing'],'Planned':['Planeada','airing']};
function statusBadge(m){
 if(m?.mediaType!=='tv'||!m?.status)return '';
 const info=tvStatusMap[m.status];
 if(!info)return '';
 return '<span class="status-badge status-'+info[1]+'">'+info[0]+'</span>';
}
function mediaMeta(m){
 if(m?.mediaType==='tv'){
  const parts=[m.year];
  if(m.seasons>0)parts.push(m.seasons+(m.seasons===1?' temp.':' temps.'));
  return parts.filter(Boolean).join(' · ');
 }
 return m.year+' · '+(m.minutes?m.minutes+' min':'Duración desconocida');
}
function routeForPage(p=page,id=roomId){
 if(!id||['home','create','setupName','setupMedia','setup','setupPlatforms'].includes(p))return '/';
 if(p==='pref')return '/preferencias/'+encodeURIComponent(id);
 if(['vote','voteWait','empty'].includes(p))return '/votacion/'+encodeURIComponent(id);
 if(['matches','random','picked','preview','tiebreak','final'].includes(p))return '/resultados/'+encodeURIComponent(id);
 return '/sala/'+encodeURIComponent(id);
}
const TEST_STORE='que-vemos:test-mode';
const initialParams=new URLSearchParams(location.search);
if(initialParams.get('prueba')==='1')sessionStorage.setItem(TEST_STORE,'1');
let testMode=sessionStorage.getItem(TEST_STORE)==='1';
function isTestSession(){return testMode||!!snapshot?.isTest}
function syncRoute(replace=false){
 const base=routeForPage();
 const target=isTestSession()?base+'?prueba=1':base;
 if(location.pathname+location.search===target)return;
 history[replace?'replaceState':'pushState'](null,'',target);
}
const initialRoute=parseRoute();
let roomId=initialRoute.roomId,token=null,snapshot=null,page=roomId?'join':'home',draft={want:[],avoid:[],year:null},step=0,formName='',watchMode=null,mediaType=null,maxSeasons=10,duration='',selectedProviders=['all'],busy=false,error='',localChoice=null,closed=false,voteAnimating=false,voteDragging=false,revision=0,polling=false,inviteCopied=false,matchIndex=0,pickedFrom='matches';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const makeToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
const storeKey=()=> 'en-comun:'+roomId;
const btn=(label,action,cls='primary',disabled=false)=>'<button class="'+cls+'" '+(disabled||busy?'disabled':'')+' onclick="'+esc(action)+'">'+label+'</button>';
const foot=html=>'<div class="actions">'+html+'</div>';
const head=(title,desc,eyebrow='')=>(eyebrow?'<div class="eyebrow">'+esc(eyebrow)+'</div>':'')+'<h1>'+esc(title)+'</h1>'+(desc?'<p>'+esc(desc)+'</p>':'');
// TMDB's own CDN provides correctly resized variants; leave other image sources alone.
const tmdbImage=(url,size)=>url?.replace(/(https:\/\/image\.tmdb\.org\/t\/p\/)(?:w\d+|original)\//,'$1'+size+'/')||'';
const smallConnection=()=>!!navigator.connection?.saveData||['slow-2g','2g'].includes(navigator.connection?.effectiveType);
const voteImageSize=()=>smallConnection()?'w342':'w500';
const thumbnailSize=()=>smallConnection()?'w185':'w342';
const movieImage=(m,kind='thumb')=>tmdbImage(m?.image,kind==='vote'?voteImageSize():thumbnailSize());
const poster=(m,cls='',kind='thumb',priority='auto')=>{
 const url=kind==='hero'?m.image:movieImage(m,kind);
 const stamp=m?.mediaType==='tv'&&m?.status==='Canceled'?'<span class="canceled-stamp" aria-hidden="true">CANCELADA</span>':'';
 return '<div class="poster '+cls+'"><div class="fallback">'+esc(m.title)+'</div>'+(url?'<img draggable="false" alt="'+esc(m.title)+'" src="'+esc(url)+'" width="342" height="513" decoding="async" fetchpriority="'+priority+'" onerror="this.remove()">':'')+stamp+'</div>';
};
// Retain only a few decoded images, and never speculative-load on a constrained connection.
const warmedPosters=new Map();
function warmPoster(m,kind='thumb'){
 const url=movieImage(m,kind);if(!url||smallConnection()||warmedPosters.has(url))return;
 const img=new Image();img.decoding='async';img.fetchPriority='low';img.onload=()=>{img.decode?.().catch(()=>{})};img.onerror=()=>warmedPosters.delete(url);
 warmedPosters.set(url,img);img.src=url;
 while(warmedPosters.size>4)warmedPosters.delete(warmedPosters.keys().next().value);
}
let imageWarmTimer;
function scheduleVotePreload(){
 clearTimeout(imageWarmTimer);
 if(page!=='vote'||!snapshot||smallConnection())return;
 const pending=snapshot.movies.filter(m=>!Object.hasOwn(snapshot.me.votes,String(m.id)));
 const upcoming=pending[2];if(!upcoming)return;
 imageWarmTimer=setTimeout(()=>{if(page==='vote'&&snapshot?.movies.some(m=>m.id===upcoming.id))warmPoster(upcoming,'vote')},350);
}
// Presentational helpers only: existing room, preference and voting actions remain unchanged.
const lineIcon=(body)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>';
const checkIcon=lineIcon('<path d="M5 12l4 4L19 6"/>');
const crossIcon=lineIcon('<path d="m6 6 12 12M18 6 6 18"/>');
const heartIcon=lineIcon('<path d="M20.8 4.6a5.4 5.4 0 0 0-7.6 0L12 5.8l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 21l8.8-8.8a5.4 5.4 0 0 0 0-7.6Z"/>');
const soloIcon=lineIcon('<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>');
const groupIcon=lineIcon('<circle cx="8" cy="8" r="3.5"/><path d="M1.5 21v-2a6.5 6.5 0 0 1 13 0v2M16 4.5a3.5 3.5 0 0 1 0 7M17 15a6.5 6.5 0 0 1 5.5 6"/>');
const movieIcon=lineIcon('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9h4M17 9h4M3 15h4M17 15h4"/>');
const seriesIcon=lineIcon('<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M8 21h8M12 19v2M9 10l6 2.5L9 15z"/>');
const docIcon=lineIcon('<circle cx="12" cy="12" r="9"/><path d="M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18M3.5 9h17M3.5 15h17"/>');
const realityIcon=lineIcon('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 21h8M12 18v3M9 10l3 2 3-2"/>');
const brandIcon='<img class="brand-mark" src="/logo.svg" width="484" height="391" alt="">';
const genreShapes={
  'Acción':'<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',
  'Aventura':'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6z"/>',
  'Animación':'<path d="m12 3 3 6 6 3-6 3-3 6-3-6-6-3 6-3z"/><circle cx="19" cy="5" r="1"/>',
  'Comedia':'<circle cx="12" cy="12" r="9"/><path d="M8 14c2 3 6 3 8 0M9 9h.01M15 9h.01" stroke-width="2.2"/>',
  'Crimen':'<circle cx="12" cy="12" r="6"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M12 10v4M10 12h4"/>',
  'Documental':'<rect x="3" y="5" width="15" height="14" rx="2"/><path d="m18 10 4-3v10l-4-3M7 9h7M7 13h4"/>',
  'Drama':'<path d="M4 5h16v8c0 4-4 7-8 8-4-1-8-4-8-8zM8 10h.01M16 10h.01M9 16c2-2 4-2 6 0"/>',
  'Fantasía':'<path d="m5 20 12-12M15 3l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM6 4v4M4 6h4M20 15v4M18 17h4"/>',
  'Historia':'<path d="M5 4h14M5 20h14M7 4v4c0 2 2 3 5 4-3 1-5 2-5 4v4M17 4v4c0 2-2 3-5 4 3 1 5 2 5 4v4"/>',
  'Terror':'<path d="M5 13a7 7 0 0 1 14 0v6l-3-2-4 3-4-3-3 2z"/><path d="M9 11h.01M15 11h.01" stroke-width="3"/>',
  'Música':'<path d="M9 18V5l11-2v13M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="16" rx="3" ry="2"/>',
  'Misterio':'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5M9 8a2 2 0 0 1 4 0c0 2-2 2-2 4M11 15h.01"/>',
  'Romance':'<path d="M20.8 4.6a5.4 5.4 0 0 0-7.6 0L12 5.8l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 21l8.8-8.8a5.4 5.4 0 0 0 0-7.6Z"/>',
  'Ciencia ficción':'<circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-32 12 12)"/><path d="M19 3h.01"/>',
  'Suspenso':'<path d="M2 12h4l3-7 3 14 3-10 3 3h4"/>',
  'Bélica':'<path d="M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6zM8 12h8M12 8v8"/>',
  'Western':'<path d="m12 3 2.5 5.5 6 .5-4.5 4 1.5 6-5.5-3-5.5 3 1.5-6L3.5 9l6-.5z"/>',
  'Reality':'<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 21h8M12 18v3M9 10l3 2 3-2"/>',
  'Naturaleza':'<path d="M12 21V9"/><path d="M12 12c0-4 3-7 7-7 0 4-3 7-7 7Z"/><path d="M12 15c0-3.5-2.5-6-6-6 0 3.5 2.5 6 6 6Z"/>',
  'Crimen real':'<circle cx="11" cy="11" r="6"/><path d="m20 20-4.2-4.2M11 8v3l2 1"/>',
  'Ciencia':'<path d="M9 3h6M10 3v6l-4.5 7.5A2 2 0 0 0 7.2 20h9.6a2 2 0 0 0 1.7-3.5L14 9V3"/><path d="M8 15h8"/>',
  'Espacio':'<circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="10" ry="3.5" transform="rotate(-22 12 12)"/>',
  'Deportes':'<circle cx="12" cy="12" r="9"/><path d="m12 7 3.5 2.5-1.3 4h-4.4L8.5 9.5Z"/>',
  'Comida':'<path d="M6 3v7a3 3 0 0 0 6 0V3M9 3v18M18 3v18M18 3c-2 2-3 5-3 8h3"/>',
  'Sociedad':'<circle cx="9" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M3 19c0-3 2.7-5 6-5s6 2 6 5M15 19c.2-2.2 1.8-3.8 4-4"/>',
  'Arte':'<circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1"/><circle cx="13" cy="8.5" r="1"/><circle cx="15.5" cy="12" r="1"/><path d="M12 18a2 2 0 0 1 0-4h2a2 2 0 0 0 0-4"/>',
  'Cocina':'<path d="M6 12a4 4 0 0 1 1-7.8A4.5 4.5 0 0 1 15 4a4 4 0 0 1 3 7.8V19H6Z"/><path d="M6 15h12"/>',
  'Moda':'<path d="M12 4a2 2 0 1 0-2-2"/><path d="M12 6 3 13h18Z"/><path d="M5 13v7h14v-7"/>',
  'Competencia':'<path d="M7 4h10v5a5 5 0 0 1-10 0Z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8"/>',
  'Citas':'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8Z"/>',
  'Supervivencia':'<path d="M12 3 4 19h16Z"/><path d="m12 11-3 8h6Z"/>',
  'Hogar':'<path d="m3 11 9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
  'Viajes':'<circle cx="12" cy="12" r="9"/><path d="m9 15 2-6 6-2-2 6Z"/>',
  'Familia':'<circle cx="8" cy="7" r="3"/><circle cx="17" cy="10" r="2.5"/><path d="M2 20v-2a6 6 0 0 1 12 0v2M15 15a5 5 0 0 1 7 5"/>'
};
function genreGrid(list,items=genres,max=3) {
  return '<div class="genre-grid">'+items.map(g=>{
    const selected=list.includes(g);
    return '<button type="button" class="genre-card '+(selected?'active':'')+'" aria-pressed="'+selected+'" onclick="toggle('+esc(JSON.stringify(g))+')" '+(list.length>=max&&!selected?'disabled':'')+'><span class="genre-icon">'+lineIcon(genreShapes[g])+'</span><span>'+esc(g)+'</span>'+(selected?'<span class="genre-check">'+checkIcon+'</span>':'')+'</button>';
  }).join('')+'</div>';
}
function genreDock(list,max=3,optional=false) {
  const label=optional&&list.length===0?'OMITIR':'LISTO';
  const disabled=!optional&&list.length<1;
  return '<div class="genre-dock"><div class="genre-dock-row"><div><div class="genre-slots" aria-hidden="true">'+Array.from({length:max},(_,i)=>'<i class="'+(i<list.length?'on':'')+'"></i>').join('')+'</div><div class="tiny" aria-live="polite">'+list.length+' de '+max+' seleccionados</div></div>'+btn(label,'next()','primary',disabled)+'</div></div>';
}
const heroMovies=[
 {title:'Paddington 2',image:'https://image.tmdb.org/t/p/w185/1OJ9vkD5xPt3skC6KguyXAgagRZ.jpg'},
 {title:'La La Land',image:'https://image.tmdb.org/t/p/w185/uDO8zWDhfWwoFdKS4fzkUJt0Rf0.jpg'},
 {title:'Spider-Man: Un nuevo universo',image:'https://image.tmdb.org/t/p/w342/xRMZikjAHNFebD1FLRqgDZeGV4a.jpg'},
 {title:'Mad Max: Furia en la carretera',image:'https://image.tmdb.org/t/p/w342/fnY0VRsb31A5RLVCBjuR6EFUlo2.jpg'},
 {title:'Shrek',image:'https://image.tmdb.org/t/p/w342/jTQONM7jt1yv2lL972TtmWO0UIZ.jpg'},
 {title:'Jumanji: En la selva',image:'https://image.tmdb.org/t/p/w185/pSgXKPU5h6U89ipF7HBYajvYt7j.jpg'},
 {title:'Indiana Jones y los cazadores del arca perdida',image:'https://image.tmdb.org/t/p/w185/ceG9VzoRAVGwivFU403Wc3AHRys.jpg'}
];
let lastModalTrigger=null;
function openModal(markup,focusSelector='button,a[href]'){
 if(!lastModalTrigger&&document.activeElement instanceof HTMLElement)lastModalTrigger=document.activeElement;
 modal.innerHTML=markup;
 root.inert=true;
 (modal.querySelector(focusSelector)||modal.querySelector('button,a[href]'))?.focus();
}
function showSynopsis() {
  const m=page==='preview'?localChoice:['picked','final'].includes(page)?snapshot?.chosen:snapshot?.movies.find(x=>!Object.hasOwn(snapshot.me.votes,String(x.id)));
  if(!m||busy||voteAnimating||voteDragging)return;
  openModal('<div class="overlay" onclick="if(event.target===this)closeModal()"><div class="dialog synopsis-dialog" role="dialog" aria-modal="true" aria-labelledby="synopsis-title"><h2 id="synopsis-title">'+esc(m.title)+'</h2><p>'+esc(m.synopsis||'Sinopsis no disponible.')+'</p>'+btn('Cerrar','closeModal()','secondary')+'</div></div>');
}
const trailerPlayIcon='<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12-7.5L7 4.5z"/></svg>';
const trailerRotateIcon='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="10" rx="2"/><path d="M12 3a9 9 0 0 1 8.5 6"/><path d="M20.5 5v4h-4"/></svg>';
const trailerExternalIcon='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5h5v5"/><path d="M19 5l-9 9"/><path d="M19 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4"/></svg>';
const validTrailerKey=k=>typeof k==='string'&&/^[A-Za-z0-9_-]{6,20}$/.test(k);
function showTrailer(){
  const m=page==='preview'?localChoice:['picked','final'].includes(page)?snapshot?.chosen:snapshot?.movies.find(x=>!Object.hasOwn(snapshot.me.votes,String(x.id)));
  if(!m||!validTrailerKey(m.trailer)||busy||voteAnimating||voteDragging)return;
  const key=encodeURIComponent(m.trailer);
  const embedUrl='https://www.youtube-nocookie.com/embed/'+key+'?autoplay=1&rel=0&playsinline=1';
  const ytUrl='https://www.youtube.com/watch?v='+key;
  openModal(
    '<div class="overlay trailer-overlay" onclick="if(event.target===this)closeModal()">'
    +'<div class="dialog trailer-dialog" role="dialog" aria-modal="true" aria-labelledby="trailer-title">'
    +'<div class="trailer-heading">'
    +'<h2 id="trailer-title">'+esc(m.title)+'</h2>'
    +'<div class="trailer-heading-actions">'
    +'<button type="button" class="icon trailer-rotate" aria-label="Pantalla completa y girar en horizontal" title="Girar / pantalla completa" onclick="toggleTrailerRotate()">'+trailerRotateIcon+'</button>'
    +'<button type="button" class="icon trailer-close" aria-label="Cerrar tráiler" onclick="closeModal()">'+crossIcon+'</button>'
    +'</div></div>'
    +'<div class="trailer-frame-wrap">'
    +'<iframe src="'+embedUrl+'" title="Tráiler de '+esc(m.title)+'" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>'
    +'</div>'
    +'<div class="trailer-footer">'
    +'<a class="trailer-yt-link" href="'+ytUrl+'" target="_blank" rel="noopener noreferrer">'+trailerPlayIcon+' Ver en YouTube '+trailerExternalIcon+'</a>'
    +'<button type="button" class="secondary trailer-close-btn" onclick="closeModal()">Cerrar</button>'
    +'</div></div></div>',
    '.trailer-close'
  );
}
async function toggleTrailerRotate(){
  const box=modal.querySelector('.trailer-dialog');
  if(!box)return;
  const isFull=document.fullscreenElement===box||document.fullscreenElement===modal.querySelector('iframe');
  try{
    if(isFull){
      await document.exitFullscreen?.();
      screen.orientation?.unlock?.();
    }else if(box.requestFullscreen){
      await box.requestFullscreen();
      if(screen.orientation?.lock)await screen.orientation.lock('landscape').catch(()=>{});
    }
  }catch{}
}
const invite=()=>location.origin+'/sala/'+encodeURIComponent(roomId)+(isTestSession()?'?prueba=1':'');
function closeModal(){
 try{
  if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
  screen.orientation?.unlock?.();
 }catch{}
 modal.innerHTML='';
 root.inert=false;
 if(lastModalTrigger?.isConnected)lastModalTrigger.focus({preventScroll:true});
 lastModalTrigger=null;
}
function showCredits(){
 openModal('<div class="overlay" onclick="if(event.target===this)closeModal()"><section class="dialog credits-dialog" role="dialog" aria-modal="true" aria-labelledby="credits-title"><div class="credits-heading"><h2 id="credits-title">Créditos</h2><button type="button" class="icon credits-close" aria-label="Cerrar créditos" onclick="closeModal()">'+crossIcon+'</button></div><div class="credits-creator"><div class="logo"><i>'+brandIcon+'</i> Qué vemos</div><h3>Rodrigo Vilches</h3><p class="creator-role">Creador y Product Designer</p><p>Una idea que nació de esas noches con mi esposa Mariel en las que cuesta decidir qué película ver. Diseñada para dedicar menos tiempo a elegir y más a disfrutar, a solas o en compañía.</p><p>Desarrollada con el apoyo de <strong>Codex</strong> y <strong>Antigravity</strong>.</p></div><div class="credits-source"><a href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer"><img src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_square_2-d537fb228cf3ded904ef09b136fe3fec72548ebc1fea3fbbd1ad9e36364db38b.svg" alt="TMDB · The Movie Database" width="80" height="58"></a><p>Información y afiches de películas proporcionados por The Movie Database (TMDB).</p><p class="tmdb-notice" lang="en">This product uses the TMDB API but is not endorsed or certified by TMDB. Streaming availability data provided by JustWatch.</p></div>'+btn('Cerrar','closeModal()','secondary')+'</section></div>','.credits-close');
}
modal.addEventListener('keydown',e=>{
 if(!modal.querySelector('[role="dialog"]'))return;
 if(e.key==='Escape'){e.preventDefault();closeModal();return}
 if(e.key==='Tab'){
  const controls=[...modal.querySelectorAll('button:not(:disabled),a[href]')];
  if(!controls.length)return;
  const first=controls[0],last=controls.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
 }
});
function confirmBox(title,body,action){openModal('<div class="overlay" onclick="if(event.target===this)closeModal()"><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-title"><h2 id="confirm-title">'+esc(title)+'</h2><p>'+esc(body)+'</p><div class="stack">'+btn('Confirmar','closeModal();'+action)+btn('Cancelar','closeModal()','secondary')+'</div></div></div>','.secondary')}
function leave(){confirmBox(snapshot?.mode==='solo'?'¿Abandonar la selección?':snapshot?.me.host?'¿Cerrar la sala?':'¿Abandonar votación?',snapshot?.mode==='solo'?'Tus preferencias y votos dejarán de contar.':snapshot?.me.host?'La sala terminará para todas las personas.':'Tus respuestas y votos dejarán de contar.',"act('leave')")}
function go(p,replace=false){if(voteAnimating&&snapshot?.draw)return;page=p;error='';syncRoute(replace);render(true)}
function chooseWatchMode(mode){
 if(watchMode&&watchMode!==mode){mediaType=null;maxSeasons=10;duration='';selectedProviders=['all'];draft={want:[],avoid:[],year:null};step=0;if(roomId&&token&&snapshot?.mode==='solo'){const pr=roomId,pt=token;sessionStorage.removeItem(storeKey());roomId=null;token=null;snapshot=null;fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'leave',room:pr,token:pt})}).catch(()=>{})}}
 watchMode=mode;
 go(mode==='group'?'setupName':'setupMedia');
}
function confirmName(){if(!formName.trim()||busy)return;formName=formName.trim();go('setupMedia')}
function maxSeasonsLabel(v){return v>=10?'Sin preferencia':v===1?'Solo 1 temporada':'Hasta '+v+' temporadas'}
function chooseMediaType(type){
 const nextTv=isTvLike(type);
 if(mediaType&&mediaType!==type){duration=nextTv?'any':'';maxSeasons=10;draft={want:[],avoid:[],year:null};step=0}
 mediaType=type;
 if(nextTv){duration='any';render(false)}
 else{go('setup')}
}
function updateMaxSeasons(val){
 maxSeasons=Number(val);
 const label=document.querySelector('#seasons-label');
 if(label)label.textContent=maxSeasonsLabel(maxSeasons);
 const slider=document.querySelector('#seasons-slider');
 if(slider)slider.style.setProperty('--pct',Math.round(((maxSeasons-1)/9)*100)+'%');
}
function backToName(){if(busy)return;roomId=null;token=null;go('setupName')}
function backToMode(){if(busy)return;roomId=null;token=null;go('create')}
function home(){sharedDrawId=null;watchState={key:null,loading:false,data:null};celebratedRound=null;celebratedUnanimous=null;matchIndex=0;pickedFrom='matches';inviteCopied=false;watchMode=null;mediaType=null;maxSeasons=10;formName='';duration='';selectedProviders=['all'];if(roomId)sessionStorage.removeItem(storeKey());roomId=null;token=null;snapshot=null;closed=false;localChoice=null;draft={want:[],avoid:[],year:null};step=0;go('home',true)}
function refreshPage(old){if(!snapshot)return;const s=snapshot;if(old&&old.round!==s.round){matchIndex=0;pickedFrom='matches';draft={want:[],avoid:[],year:null};step=0;localChoice=null}if(s.phase==='preferences'){if(s.mode==='solo'&&!s.me.confirmed){if(page!=='pref')step=0;page='pref'}else if(page!=='pref'||s.me.confirmed)page='lobby'}else if(s.phase==='voting'){page=s.people.find(p=>p.id===s.me.id)?.voted?'voteWait':'vote'}else if(s.phase==='results'){if(s.tiebreak?.active){localChoice=null;page='tiebreak';syncRoute(true);return}if(page==='tiebreak'){matchIndex=0;page=s.chosen?'picked':'matches';if(s.chosen)pickedFrom='matches';syncRoute(true);return}if(s.draw){localChoice=null;pickedFrom='random';page='random';syncRoute(true);return}if(page==='preview'&&localChoice&&s.matches.some(m=>String(m.id)===String(localChoice.id))){syncRoute(true);return}if(!['random','picked','matches'].includes(page))page='matches';if(s.chosen&&(!old?.chosen||old.chosen.id!==s.chosen.id))page='picked';if(!s.chosen&&page==='picked')page='matches'}else{localChoice=null;page=s.phase};syncRoute(true)}
async function rpc(action,data={}){if(!API)throw Error('Falta configurar la URL de Supabase en config.js.');const sent=Date.now();const r=await fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,room:roomId,token,...data})});let result;try{result=await r.json()}catch{throw Error('No pudimos conectar con el servicio.')}if(!r.ok){const e=Error(result.error||'No pudimos completar la solicitud.');e.status=r.status;throw e}if(result.draw)sharedClockOffset=result.draw.serverNow-(sent+Date.now())/2;return result}
async function act(action,data={}){
 if(busy)return;revision++;busy=true;error='';if(action!=='vote')render(false);
 try{const old=snapshot;const result=await rpc(action,data);if(result.closed||result.left){home();return}snapshot=result;refreshPage(old);if(action==='create'||action==='join'){sessionStorage.setItem(storeKey(),token);syncRoute(false)}if(action==='draw'&&!result.draw){pickedFrom='random';page='picked';syncRoute(false)}if(action==='choose'){pickedFrom='matches';page='picked';syncRoute(false)}if(action==='confirm'&&result.mode!=='solo'){page='lobby';syncRoute(false)}if(action==='new_preferences'&&result.mode!=='solo'){page='lobby';syncRoute(false)}}
 catch(e){error=e.message;if((e.status===403||e.status===404)&&snapshot&&action!=='create'){closed=true;page='gone';syncRoute(true)}}
 finally{busy=false;render(true)}
}
async function poll(){if(busy||voteAnimating||voteDragging||polling||(!snapshot&&['create','setupMedia','setup','setupPlatforms','setupName'].includes(page))||!token||!roomId||closed)return;polling=true;const priorRevision=revision;try{const previous=snapshot,latest=await rpc('state');if(busy||voteAnimating||voteDragging||priorRevision!==revision)return;if(JSON.stringify(previous)!==JSON.stringify(latest)){const before=page;snapshot=latest;refreshPage(previous);const sameVote=before==='vote'&&page==='vote'&&JSON.stringify(previous?.me.votes)===JSON.stringify(latest.me.votes)&&JSON.stringify(previous?.movies)===JSON.stringify(latest.movies);if(page!=='pref'&&!sameVote)render(false)}}catch(e){if(voteAnimating||voteDragging||priorRevision!==revision)return;if([403,404].includes(e.status)){closed=true;page='gone';error=e.message;syncRoute(true);render(true)}else if(!snapshot){error=e.message;render(false)}}finally{polling=false}}
function chooseDuration(k){if(busy||!Object.hasOwn(durations,k))return;duration=k;go('setupPlatforms')}
function toggleProvider(k){
 if(busy)return;
 if(k==='all'){selectedProviders=['all'];render(false);return}
 let next=selectedProviders.filter(x=>x!=='all');
 if(next.includes(k))next=next.filter(x=>x!==k);
 else next.push(k);
 if(!next.length||next.length===specificPlatformKeys.length)next=['all'];
 selectedProviders=next;
 render(false);
}
async function fetchGeo(){
 if(testMode)return null;
 try{const r=await fetch('/api/geo',{signal:AbortSignal.timeout(1200)});return r.ok?await r.json():null}catch{return null}
}
async function create(){
 if(busy||!mediaType||(mediaType!=='tv'&&!Object.hasOwn(durations,duration))||!watchMode||(watchMode==='group'&&!formName.trim()))return;
 const nextMaxSeasons=mediaType==='tv'&&maxSeasons<10?maxSeasons:0;
 const nextDuration=mediaType==='tv'?'any':duration;
 if(watchMode==='solo'&&snapshot?.mode==='solo'&&snapshot.phase==='preferences'&&!snapshot.me.confirmed){
  const sameMedia=(snapshot.mediaType||'movie')===mediaType;
  const sameDur=snapshot.duration===nextDuration;
  const sameSeasons=(snapshot.maxSeasons||0)===nextMaxSeasons;
  const sameProvs=JSON.stringify(snapshot.providers||['all'])===JSON.stringify(selectedProviders);
  if(sameMedia&&sameDur&&sameSeasons&&sameProvs){step=0;go('pref');return}
  const pr=roomId,pt=token;
  if(pr)sessionStorage.removeItem(storeKey());
  roomId=null;token=null;snapshot=null;
  if(pr&&pt)fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'leave',room:pr,token:pt})}).catch(()=>{});
 }
 roomId=roomId||crypto.randomUUID();token=token||makeToken();
 const geo=await fetchGeo();
 act('create',{name:watchMode==='solo'?'Tú':formName.trim(),duration:nextDuration,mode:watchMode,mediaType,maxSeasons:nextMaxSeasons,providers:selectedProviders,isTest:testMode,geo,attribution:getAttribution()});
}
async function join(){if(!formName.trim())return;token=token||makeToken();const geo=await fetchGeo();act('join',{name:formName,geo})}
function edit(){step=0;go('pref')}
const wantLimit=()=>snapshot?.wantLimit||3;
function orderedGenres(seed=0,base=genres){
 const list=[...base];
 if(!seed)return list;
 let x=seed*2654435761>>>0;
 for(let i=list.length-1;i>0;i--){
  x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;
  const j=x%(i+1);[list[i],list[j]]=[list[j],list[i]];
 }
 return list;
}
function toggle(g){const limit=step===0?wantLimit():3,arr=step===0?draft.want:draft.avoid;if(arr.includes(g))arr.splice(arr.indexOf(g),1);else if(arr.length<limit)arr.push(g);if(step===0)draft.avoid=draft.avoid.filter(x=>!draft.want.includes(x));render(false)}
function next(){const limit=step===0?wantLimit():3;if(busy||step>=2||(step===0&&(draft.want.length<1||draft.want.length>limit))||(step===1&&draft.avoid.length>3))return;step++;render(true)}
function finishPreferences(){if(busy||step!==2)return;if(draft.want.length<1||draft.want.length>wantLimit()){step=0;render(true);return}if(draft.avoid.length>3){step=1;render(true);return}if(draft.year===null)return;act('confirm',{prefs:draft})}
const reelYears=[1940,1950,1960,1970,1980,1990,2000,2010,2020,0];
function yearPicker(){
 if(draft.year===null)draft.year=0;
 return '<section class="year-picker" aria-label="Año mínimo de estreno"><div class="year-film" id="year-reel" role="group" aria-label="Desliza la cinta para seleccionar el año">'+reelYears.map(year=>'<button class="year-frame '+(year===draft.year?'active':'')+'" type="button" data-year="'+year+'" aria-pressed="'+(year===draft.year)+'" aria-label="'+(year?'Desde '+year:'Sin preferencia')+'"><span class="year-perforations" aria-hidden="true"></span><span class="year-readout"><span>'+(year?'Desde':'Cualquier época')+'</span><strong class="'+(year?'':'year-any-text')+'">'+(year||'Sin preferencia')+'</strong></span><span class="year-perforations" aria-hidden="true"></span></button>').join('')+'</div><span class="sr-only" id="year-announcement" aria-live="polite">'+(draft.year?'Desde '+draft.year:'Sin preferencia')+'</span></section>';
}
function initYearReel(){
 const reel=document.querySelector('#year-reel');if(!reel)return;
 const items=[...reel.querySelectorAll('.year-frame')];
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const target=item=>item.offsetLeft-(reel.clientWidth-item.offsetWidth)/2;
 const nearest=()=>items.reduce((a,b)=>Math.abs(target(a)-reel.scrollLeft)<=Math.abs(target(b)-reel.scrollLeft)?a:b);
 function select(item){const year=Number(item.dataset.year);if(draft.year===year)return;draft.year=year;items.forEach(el=>{const on=el===item;el.classList.toggle('active',on);el.setAttribute('aria-pressed',String(on))});document.querySelector('#year-announcement').textContent=year?'Desde '+year:'Sin preferencia'}
 function center(item,animate=true){reel.scrollTo({left:target(item),behavior:animate&&!reduce?'smooth':'instant'});if(!animate||reduce)select(item)}
 let held=false,dragged=false,startX=0,startScroll=0,suppressClick=false;
 center(items.find(el=>Number(el.dataset.year)===draft.year)||items.at(-1),false);
 if(busy){items.forEach(item=>item.disabled=true);reel.style.overflowX='hidden';return}
 // Preview the adjacent decade using the real scroll position: the entire film
 // moves together while the selected year remains unchanged.
 let cueActive=false,cueFrame=0;
 reel.addEventListener('scroll',()=>{if(!cueActive)select(nearest())},{passive:true});
 if(!reduce){
  const original=nearest(),origin=target(original),direction=original===items[0]?1:-1;
  const distance=Math.min(reel.clientWidth*.29,original.offsetWidth*.43);
  const keyframes=[[0,0],[.15,.40],[.30,0],[.50,0],[.72,1],[.79,1],[1,0]];
  const started=performance.now()+350,duration=4700;
  function stopCue(restore=false){
   if(!cueActive)return;
   cancelAnimationFrame(cueFrame);
   if(restore)reel.scrollLeft=origin;
   cueActive=false;reel.classList.remove('year-cue');
  }
  function preview(now){
   if(!reel.isConnected){stopCue();return}
   const t=Math.max(0,Math.min(1,(now-started)/duration));
   let i=1;while(i<keyframes.length-1&&t>keyframes[i][0])i++;
   const [a,x]=keyframes[i-1],[b,y]=keyframes[i],u=(t-a)/(b-a);
   const eased=u*u*(3-2*u);
   reel.scrollLeft=origin+direction*distance*(x+(y-x)*eased);
   if(t<1)cueFrame=requestAnimationFrame(preview);else stopCue(true);
  }
  cueActive=true;reel.classList.add('year-cue');
  for(const event of ['pointerdown','touchstart','wheel','keydown','click'])reel.addEventListener(event,()=>stopCue(),{passive:true,once:true});
  cueFrame=requestAnimationFrame(preview);
 }
 reel.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;held=true;dragged=false;suppressClick=false;startX=e.clientX;startScroll=reel.scrollLeft});
 reel.addEventListener('pointermove',e=>{if(!held)return;const delta=e.clientX-startX;if(!dragged&&Math.abs(delta)>5){dragged=true;reel.classList.add('dragging');reel.setPointerCapture(e.pointerId)}if(dragged){e.preventDefault();reel.scrollLeft=startScroll-delta}});
 function end(e){if(!held)return;held=false;if(dragged){const item=nearest();suppressClick=true;reel.classList.remove('dragging');if(reel.hasPointerCapture(e.pointerId))reel.releasePointerCapture(e.pointerId);center(item);setTimeout(()=>suppressClick=false,0)}dragged=false}
 reel.addEventListener('pointerup',end);reel.addEventListener('pointercancel',end);reel.addEventListener('pointerleave',()=>{if(!dragged)held=false});
 reel.addEventListener('click',e=>{if(suppressClick){e.preventDefault();return}const item=e.target.closest('.year-frame');if(item)center(item)});
 reel.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const i=items.indexOf(nearest());const n=e.key==='Home'?0:e.key==='End'?items.length-1:Math.max(0,Math.min(items.length-1,i+(e.key==='ArrowRight'?1:-1)));items[n].focus({preventScroll:true});center(items[n])});
}
function advance(){const missing=snapshot.people.filter(p=>!p.confirmed);if(missing.length)confirmBox('¿Continuar con quienes terminaron?','Se excluirá a '+missing.map(p=>p.name).join(', ')+'. Sus respuestas no se considerarán.',"act('advance')");else act('advance')}
async function copyInvite(){const url=invite();try{await navigator.clipboard.writeText(url);inviteCopied=true;render(false)}catch{prompt('Copia el enlace de invitación:',url)}}
const copyIcon=lineIcon('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>');
function inviteWhatsapp(){
 const msg='Elijamos qué ver hoy sin perder tiempo:\n'+invite();
 window.open('https://wa.me/?text='+encodeURIComponent(msg),'_blank','noopener,noreferrer');
}
function invitationBlock(){return '<section class="invite-compact" aria-label="Invitación"><div class="invite-copy-text"><b>Invita a alguien</b><div class="invite-url" title="'+esc(invite())+'">'+esc(invite())+'</div></div><div class="invite-btns"><button type="button" class="copy-invite invite-wa" onclick="inviteWhatsapp()" '+(busy?'disabled':'')+' aria-label="Invitar por WhatsApp"><span>WhatsApp</span></button><button class="copy-invite '+(inviteCopied?'copied':'')+'" onclick="copyInvite()" '+(busy?'disabled':'')+' aria-label="'+(inviteCopied?'Copiar enlace nuevamente':'Copiar enlace')+'">'+(inviteCopied?checkIcon+'<span>Copiado</span>':copyIcon+'<span>Copiar enlace</span>')+'</button></div><span class="sr-only" role="status">'+(inviteCopied?'Enlace copiado al portapapeles':'')+'</span></section>'}
function listPeople(voting=false){return snapshot.people.map(p=>'<div class="person"><div class="avatar">'+esc(p.name[0].toUpperCase())+'</div><div><b>'+esc(p.name)+'</b><small>'+(p.host?'Anfitrión':'Invitado')+(p.id===snapshot.me.id?' · Tú':'')+'</small></div><span class="status '+((voting?p.voted:p.confirmed)?'done':'')+'">'+((voting?p.voted:p.confirmed)?'✓ Listo':'Pendiente')+'</span></div>').join('')}
// The posters orbit continuously on a circular base, rather than moving as a strip.
let matchPhase=0,matchFrame=0,matchMoving=false,suppressMatchTapUntil=0;
function fanPose(i,n,phase){
 if(n===1)return {x:0,depth:1,angle:0};
 const theta=(i-phase)*2*Math.PI/n;
 const depth=(1+Math.cos(theta))/2;
 // With two movies, a slight perspective offset keeps the rear poster visible.
 const x=Math.sin(theta)+(n===2?(1-depth)*.82:0);
 return {x,depth,angle:Math.sin(theta)};
}
function matchCarousel(){
 const movies=snapshot.matches,n=movies.length;matchIndex=Math.min(matchIndex,n-1);
 return '<section class="match-carousel" aria-label="Películas favoritas"><div class="match-fan" id="match-fan" role="group" tabindex="0" aria-label="Carrusel de películas. Desliza o usa las flechas del teclado para recorrer las opciones.">'+movies.map((m,i)=>'<button type="button" data-index="'+i+'" class="match-poster" aria-label="'+esc(m.title)+'" onclick="tapMatch('+i+')" '+(busy?'disabled':'')+'>'+poster(m,'','thumb',i===matchIndex?'high':Math.abs(i-matchIndex)>1?'low':'auto')+'</button>').join('')+'</div><div class="match-caption" aria-live="polite"><h2 id="match-title"></h2><p id="match-meta"></p><p id="match-voters" class="match-voters" hidden></p></div></section>';
}
function paintMatchOrbit(fan,phase){
 const cards=fan.querySelectorAll('.match-poster'),n=cards.length;
 cards.forEach((el,i)=>{
   const {x,depth,angle}=fanPose(i,n,phase);
   el.style.setProperty('--orbit-x',x.toFixed(4));
   el.style.setProperty('--depth',depth.toFixed(4));
   el.style.setProperty('--orbit-angle',angle.toFixed(4));
   el.style.zIndex=String(1+Math.round(depth*1000));
 });
}
function updateMatchFan(){
 const fan=document.querySelector('#match-fan'),movies=snapshot.matches,n=movies.length;if(!fan||!n)return;
 const selected=movies[matchIndex];
 paintMatchOrbit(fan,matchIndex);
 fan.querySelectorAll('.match-poster').forEach((el,i)=>{
   const active=i===matchIndex,{depth}=fanPose(i,n,matchIndex);
   const visible=active||n===2||depth>.15;
   el.classList.toggle('current',active);
   el.setAttribute('aria-hidden',String(!visible));
   el.setAttribute('aria-current',String(active));
   el.setAttribute('aria-disabled','false');
   el.tabIndex=visible?0:-1;
 });
 document.querySelector('#match-title').textContent=selected.title;
 const mr=Number(selected.rating);
 document.querySelector('#match-meta').innerHTML=esc(mediaMeta(selected))+(Number.isFinite(mr)&&mr>0?' · <span class="match-rating" aria-label="Puntuación '+mr.toFixed(1)+' de 10">'+mr.toFixed(1)+'</span>':'')+(selected.mediaType==='tv'&&selected.status?' '+statusBadge(selected):'');
 const vEl=document.querySelector('#match-voters');
 if(vEl){const names=snapshot.matchNames?.[String(selected.id)];if(names&&names.length){vEl.textContent='Dijeron que sí: '+names.join(', ');vEl.hidden=false}else{vEl.textContent='';vEl.hidden=true}}
}
function settleMatch(target){
 const fan=document.querySelector('#match-fan'),n=snapshot.matches.length;if(!fan||!n)return;
 cancelAnimationFrame(matchFrame);
 const from=matchPhase,delta=target-from;
 const finish=()=>{
   matchMoving=false;matchIndex=((Math.round(target)%n)+n)%n;matchPhase=matchIndex;
   fan.classList.remove('orbit-moving');updateMatchFan();
 };
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||Math.abs(delta)<.001){finish();return}
 matchMoving=true;fan.classList.add('orbit-moving');const start=performance.now(),duration=280+Math.min(120,Math.abs(delta)*60);
 function frame(now){
   if(!fan.isConnected){matchMoving=false;return}
   const t=Math.min(1,(now-start)/duration),ease=1-Math.pow(1-t,3);
   matchPhase=from+delta*ease;paintMatchOrbit(fan,matchPhase);
   if(t<1)matchFrame=requestAnimationFrame(frame);else finish();
 }
 matchFrame=requestAnimationFrame(frame);
}
function showMatch(i){
 const n=snapshot.matches.length;if(!n||busy||matchMoving)return;
 let delta=((i-matchIndex)%n+n)%n;if(delta>n/2)delta-=n;
 settleMatch(matchIndex+delta);
}
function moveMatch(delta){if(!busy&&!matchMoving)settleMatch(matchIndex+delta)}
function tapMatch(i){if(busy||matchMoving||Date.now()<suppressMatchTapUntil)return;if(i!==matchIndex){showMatch(i);return}const m=snapshot.matches[i];if(!m)return;localChoice=m;pickedFrom='matches';go('preview')}
function closePreview(){localChoice=null;go('matches')}
function initMatchFan(){
 const fan=document.querySelector('#match-fan');if(!fan)return;
 cancelAnimationFrame(matchFrame);matchPhase=matchIndex;matchMoving=false;updateMatchFan();
 let pointer=null,x=0,dx=0,dragging=false,base=matchIndex,travel=1;
 fan.addEventListener('pointerdown',e=>{
   if(busy||matchMoving||pointer!==null||snapshot.matches.length<2||(e.pointerType==='mouse'&&e.button!==0))return;
   pointer=e.pointerId;x=e.clientX;dx=0;dragging=false;base=matchIndex;travel=Math.max(90,fan.clientWidth*.36);
 });
 fan.addEventListener('pointermove',e=>{
   if(e.pointerId!==pointer)return;dx=e.clientX-x;
   if(!dragging&&Math.abs(dx)>5){dragging=true;fan.setPointerCapture(pointer);fan.classList.add('orbit-moving')}
   if(dragging){matchPhase=base-Math.max(-1,Math.min(1,dx/travel));paintMatchOrbit(fan,matchPhase)}
 });
 function end(e,cancel=false){
   if(e.pointerId!==pointer)return;pointer=null;
   if(dragging){
     suppressMatchTapUntil=Date.now()+350;
     const advance=!cancel&&Math.abs(dx)>Math.min(48,travel*.27);
     settleMatch(base+(advance?(dx<0?1:-1):0));
   }dragging=false;
 }
 fan.addEventListener('pointerup',e=>end(e));fan.addEventListener('pointercancel',e=>end(e,true));fan.addEventListener('lostpointercapture',e=>end(e,true));fan.addEventListener('pointerleave',e=>{if(!dragging)end(e,true)});
 fan.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();moveMatch(e.key==='ArrowLeft'?-1:1)}});
}
function ratingBadge(m){
 const r=Number(m?.rating);
 if(!Number.isFinite(r)||r<=0)return '';
 return '<span class="movie-rating" aria-label="Puntuación '+r.toFixed(1)+' de 10">'+r.toFixed(1)+'</span>';
}
function trailerButtonHtml(m,front=true){
 return validTrailerKey(m?.trailer)?(front?'<button type="button" class="trailer-btn" onclick="showTrailer()">'+trailerPlayIcon+' Ver tráiler</button>':'<span class="trailer-btn">'+trailerPlayIcon+' Ver tráiler</span>'):'';
}
// The next card stays mounted while the current card exits and the vote is saved.
function movieCard(m,front=true){
 const canMore=m.synopsis&&m.synopsis!=='Sin sinopsis disponible.'&&m.synopsis.length>75;
 const moreHtml=canMore?(front?'<button type="button" class="read-more" onclick="showSynopsis()">Seguir leyendo</button>':'<span class="read-more">Seguir leyendo</span>'):'';
 const trailerHtml=trailerButtonHtml(m,front);
 const actionsHtml=(moreHtml||trailerHtml)?'<div class="movie-card-actions">'+moreHtml+trailerHtml+'</div>':'';
 return '<div '+(front?'id="movie"':'id="next-movie" aria-hidden="true" inert')+' class="movie-card '+(front?'movie-front':'movie-next')+'">'+(front?'<div class="swipe-stamp stamp-yes" aria-hidden="true">¡ME INTERESA!</div><div class="swipe-stamp stamp-no" aria-hidden="true">PASO</div>':'')+poster(m,'','vote',front?'high':'auto')+'<div class="movie-info"><div class="movie-title-row"><h2>'+esc(m.title)+'</h2>'+ratingBadge(m)+'</div><div class="meta">'+esc(mediaMeta(m))+' '+statusBadge(m)+'</div><div class="pills">'+m.genres.map(g=>'<span class="pill">'+esc(g)+'</span>').join('')+'</div><p>'+esc(m.synopsis)+'</p>'+actionsHtml+'</div></div>';
}
function swipeVisual(card,dx){
 const progress=Math.min(1,Math.abs(dx)/Math.max(card.clientWidth*.7,1));
 card.style.transform='translate3d('+dx+'px,0,0) rotate('+Math.max(-22,Math.min(22,dx/18))+'deg)';
 card.querySelector('.stamp-yes').style.opacity=String(dx>0?Math.min(1,Math.max(0,(dx-18)/70)):0);
 card.querySelector('.stamp-no').style.opacity=String(dx<0?Math.min(1,Math.max(0,(-dx-18)/70)):0);
 card.style.borderColor=dx>18?'rgba(212,255,0,.85)':dx<-18?'rgba(255,46,147,.85)':'';
 const next=document.querySelector('#next-movie');if(next)next.style.transform='translate3d(0,'+(8*(1-progress))+'px,0) scale('+(0.97+0.03*progress)+')';
}
async function vote(yes){
 const m=snapshot.movies.find(m=>!Object.hasOwn(snapshot.me.votes,String(m.id))),card=document.querySelector('#movie');
 if(!m||!card||busy||voteAnimating)return;
 voteDragging=false;voteAnimating=true;revision++;
 document.querySelectorAll('.vote button,.movie-front button').forEach(b=>b.disabled=true);
 const next=document.querySelector('#next-movie');
 const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:320;
 // The destination is beyond either viewport edge, including the rotated card.
 const rect=card.getBoundingClientRect(),distance=window.innerWidth+rect.width+80;
 card.style.transition='transform '+duration+'ms cubic-bezier(.22,.7,.25,1)';
 if(next)next.style.transition='transform '+duration+'ms cubic-bezier(.22,.7,.25,1)';
 // Flush the dragging position before starting the exit transition.
 card.getBoundingClientRect();
 swipeVisual(card,yes?distance:-distance);
 await new Promise(resolve=>{
   if(!duration){resolve();return}
   let timer;const done=e=>{if(e&&(e.target!==card||e.propertyName!=='transform'))return;clearTimeout(timer);card.removeEventListener('transitionend',done);resolve()};
   card.addEventListener('transitionend',done);timer=setTimeout(done,duration+70);
 });
 voteAnimating=false;
 await act('vote',{movie:m.id,yes});
}
function initSwipe(){
 const card=document.querySelector('#movie');if(!card||busy)return;
 let start=0,dx=0,pointer=null;
 const next=document.querySelector('#next-movie');
 function reset(){
   card.style.transition='transform .22s ease-out,border-color .22s ease-out';
   if(next)next.style.transition='transform .22s ease-out';
   swipeVisual(card,0);voteDragging=false;
 }
 card.addEventListener('pointerdown',e=>{
   if(busy||voteAnimating||pointer!==null||e.target.closest('button')||(e.pointerType==='mouse'&&e.button!==0))return;
   pointer=e.pointerId;start=e.clientX;dx=0;voteDragging=true;revision++;card.setPointerCapture(pointer);
   card.style.transition='none';if(next)next.style.transition='none';
 });
 card.addEventListener('pointermove',e=>{if(e.pointerId!==pointer||voteAnimating)return;dx=e.clientX-start;swipeVisual(card,dx)});
 card.addEventListener('pointerup',e=>{
   if(e.pointerId!==pointer)return;pointer=null;voteDragging=false;
   if(Math.abs(dx)>75)vote(dx>0);else reset();
 });
 card.addEventListener('pointercancel',e=>{if(e.pointerId!==pointer)return;pointer=null;reset()});
 card.addEventListener('lostpointercapture',e=>{if(e.pointerId!==pointer)return;pointer=null;reset()});
}
const wheelColors=['#D4FF00','#FF2E93','#7256F5','#00D4DE','#FFB84D','#B4E54B','#F55B68','#7CA5FF','#00C9AC','#F5CC70'];
const mod360=a=>((a%360)+360)%360;
let wheelAngle=0;
function wheelTarget(start,index,count,direction=1){
 const angle=-index*360/count;
 return start+direction*(360*13+mod360(direction*(angle-start)));
}
const WHEEL_FAST=3000,WHEEL_SLOW=2000,WHEEL_TOTAL=WHEEL_FAST+WHEEL_SLOW,WHEEL_PAUSE=1500,COIN_TOSS=17500/3,COIN_PAUSE=3000;
const WHEEL_BRAKE=WHEEL_FAST/WHEEL_TOTAL;
function wheelEase(t){const u=Math.max(0,(t-WHEEL_BRAKE)/(1-WHEEL_BRAKE));return t<=WHEEL_BRAKE?t*1.25:.75+.25*(2*u-u*u)}
// Positive rotation is clockwise in screen coordinates.
function wheelGestureDirection(rx,ry,dx,dy){
 const cross=rx*dy-ry*dx, radial=Math.hypot(rx,ry), motion=Math.hypot(dx,dy);
 if(radial>4&&Math.abs(cross)>radial*motion*.12)return Math.sign(cross);
 if(Math.abs(dy)>=Math.abs(dx))return Math.sign(dy)*(rx<0?-1:1)||1;
 return Math.sign(dx)*(ry>0?-1:1)||1;
}
// Each poster is covered and centered inside a circular, curved segment.
function wheelMarkup(movies){
 const step=360/movies.length,half=(step/2-1.6)*Math.PI/180,outer=194,inner=43,cx=200,cy=200;
 const ox=outer*Math.sin(half),oy=cy-outer*Math.cos(half),ix=inner*Math.sin(half),iy=cy-inner*Math.cos(half);
 const path='M '+(cx-ox)+' '+oy+' A '+outer+' '+outer+' 0 0 1 '+(cx+ox)+' '+oy+' L '+(cx+ix)+' '+iy+' A '+inner+' '+inner+' 0 0 0 '+(cx-ix)+' '+iy+' Z';
 const imageSize=movies.length<=5?'w342':'w185';
 const sectors=movies.map((m,i)=>{
  const art=tmdbImage(m.image,smallConnection()?'w185':imageSize);
  return '<g class="wheel-sector" data-movie-index="'+i+'" transform="rotate('+(i*step)+' 200 200)"><path d="'+path+'" fill="#141B2D"/>'+(art?'<image href="'+esc(art)+'" x="'+(cx-ox)+'" y="'+(cy-outer)+'" width="'+(2*ox)+'" height="'+(iy-cy+outer)+'" preserveAspectRatio="xMidYMid slice" clip-path="url(#wheel-segment-clip)"/>':'')+'<path class="wheel-outline" d="'+path+'" fill="none" stroke="'+wheelColors[i%wheelColors.length]+'" stroke-width="2.5" stroke-linejoin="round"/></g>';
 }).join('');
 const ringPoint=(deg,r=188)=>[200+r*Math.sin(deg*Math.PI/180),200-r*Math.cos(deg*Math.PI/180)].join(' ');
 const lights=Array.from({length:8},(_,i)=>{
  const mid=i*45,color=i%2?'#FF2E93':'#D4FF00';
  return '<g class="wheel-neon" style="--light-color:'+color+';--bulb-delay:'+(-i*.09)+'s"><path d="M '+ringPoint(mid-18)+' A 188 188 0 0 1 '+ringPoint(mid-4)+' M '+ringPoint(mid+4)+' A 188 188 0 0 1 '+ringPoint(mid+18)+'" stroke="'+color+'" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="'+(200+188*Math.sin(mid*Math.PI/180))+'" cy="'+(200-188*Math.cos(mid*Math.PI/180))+'" r="3.7" fill="'+color+'"/></g>';
 }).join('');
 return '<div class="wheel-stage"><div class="wheel-scale"><div class="wheel-shell" role="img" aria-label="Ruleta: '+esc(movies.map(m=>m.title).join('; '))+'"><div class="wheel-disc"><svg class="wheel-art" viewBox="0 0 400 400" aria-hidden="true"><defs><clipPath id="wheel-segment-clip" clipPathUnits="userSpaceOnUse"><path d="'+path+'"/></clipPath></defs>'+sectors+'</svg></div><svg class="wheel-lights" viewBox="0 0 400 400" aria-hidden="true">'+lights+'</svg><div class="wheel-hub" aria-hidden="true">✦</div><div class="wheel-pointer" aria-hidden="true"></div></div></div></div><span class="sr-only" id="wheel-status" role="status"></span>';
}
function initWheel(){
 const shell=document.querySelector('.wheel-shell'),disc=document.querySelector('.wheel-disc');
 if(!shell||!disc)return;
 wheelAngle=0;
 let pointer=null,startX,startY,startAngle,priorX,priorY,travel,pathLength,centerX,centerY,radius;
 function reset(){pointer=null;voteDragging=false;wheelAngle=startAngle;disc.style.transition='transform .25s ease-out';disc.style.transform='rotate('+wheelAngle+'deg)';shell.classList.remove('dragging')}
 shell.addEventListener('pointerdown',e=>{
  if(busy||voteAnimating||!snapshot?.me.host||pointer!==null||(e.pointerType==='mouse'&&e.button!==0))return;
  const rect=shell.getBoundingClientRect();centerX=rect.left+rect.width/2;centerY=rect.top+rect.height/2;radius=rect.width/2;
  pointer=e.pointerId;startX=priorX=e.clientX;startY=priorY=e.clientY;startAngle=wheelAngle;travel=0;pathLength=0;voteDragging=true;revision++;
  disc.style.transition='none';shell.classList.add('dragging');shell.setPointerCapture(pointer);
 });
 function track(e){
  const dx=e.clientX-priorX,dy=e.clientY-priorY,distance=Math.hypot(dx,dy);
  if(!distance)return;
  const rx=priorX-centerX,ry=priorY-centerY,r=Math.hypot(rx,ry);
  const cross=rx*dy-ry*dx;
  const direction=r>radius*.16&&Math.abs(cross)>r*distance*.12?Math.sign(cross):wheelGestureDirection(startX-centerX,startY-centerY,dx,dy);
  travel+=direction*distance/Math.max(radius*.65,r)*180/Math.PI;pathLength+=distance;
  priorX=e.clientX;priorY=e.clientY;wheelAngle=startAngle+travel;disc.style.transform='rotate('+wheelAngle+'deg)';
 }
 shell.addEventListener('pointermove',e=>{if(e.pointerId===pointer)track(e)});
 shell.addEventListener('pointerup',e=>{
  if(e.pointerId!==pointer)return;
  track(e);
  const dx=e.clientX-startX,dy=e.clientY-startY,dist=Math.hypot(dx,dy);
  pointer=null;voteDragging=false;shell.classList.remove('dragging');
  if(dist>=32||(pathLength>=45&&Math.abs(travel)>=20))spinWheel(Math.abs(travel)>8?Math.sign(travel):wheelGestureDirection(startX-centerX,startY-centerY,dx,dy));
  else reset();
 });
 shell.addEventListener('pointercancel',e=>{if(e.pointerId===pointer)reset()});
 shell.addEventListener('lostpointercapture',e=>{if(e.pointerId===pointer)reset()});
}
async function revealDrawResult(result,old,reduced,pause=WHEEL_PAUSE){
 await new Promise(resolve=>setTimeout(resolve,reduced?150:pause));
 if(!reduced)await document.querySelector('#screen').animate([{opacity:1},{opacity:0}],{duration:230,easing:'ease-in-out',fill:'forwards'}).finished;
 snapshot=result;refreshPage(old);pickedFrom='random';page='picked';voteAnimating=false;render(true);
 if(!reduced)document.querySelector('#screen').animate([{opacity:0},{opacity:1}],{duration:300,easing:'ease-out'});
}
async function spinWheel(direction=1){
 const shell=document.querySelector('.wheel-shell'),disc=document.querySelector('.wheel-disc'),scale=document.querySelector('.wheel-scale'),status=document.querySelector('#wheel-status');
 if(busy||voteAnimating||!shell||!snapshot?.me.host)return;
 if(snapshot.mode==='group'){await requestSharedDraw({direction,angle:wheelAngle});return}
 voteAnimating=true;revision++;error='';shell.classList.add('spinning');disc.style.transition='none';
 root.querySelectorAll('button').forEach(b=>b.disabled=true);
 document.querySelector('#draw').textContent='Girando…';status.textContent='Sorteando película';
 const old=snapshot;
 try{
  const result=await rpc('draw'),index=old.matches.findIndex(m=>String(m.id)===String(result.chosen?.id));
  if(index<0)throw Error('No pudimos mostrar el resultado del sorteo.');
  warmPoster(result.chosen);
  const start=wheelAngle,target=wheelTarget(start,index,old.matches.length,direction),reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  await new Promise(resolve=>{
   const begin=performance.now(),duration=reduced?250:WHEEL_TOTAL;
   function frame(now){
    const t=Math.min(1,(now-begin)/duration),zoom=Math.max(0,(t-WHEEL_BRAKE)/(1-WHEEL_BRAKE)),ease=wheelEase(t);
    wheelAngle=start+(target-start)*ease;disc.style.transform='rotate('+wheelAngle+'deg)';scale.style.transform='scale('+(reduced?1:1+.105*zoom*zoom*(3-2*zoom))+')';
    if(t<1)requestAnimationFrame(frame);else resolve();
   }
   requestAnimationFrame(frame);
  });
  disc.querySelectorAll('.wheel-sector')[index]?.classList.add('winning-sector');
  shell.classList.remove('spinning');shell.classList.add('landed');status.textContent='Resultado: '+result.chosen.title;
  await revealDrawResult(result,old,reduced);
 }catch(e){error=e.message;if([403,404].includes(e.status)){closed=true;page='gone'}}
 finally{if(voteAnimating){voteAnimating=false;render(true)}}
}
// Two distinct physical faces: the server selects the movie, and the toss
// lands on its corresponding side (index 0 = cara, index 1 = peso).
const coinProfile='<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="M22 85c1-8 9-13 18-18l1-10c-8-5-12-12-12-23 0-14 10-24 25-24 12 0 21 7 23 18l1 9 8 11c2 3 0 5-4 5h-5l-2 8c-1 5-5 8-11 7l-8-1 1 7 16 11Z"/><path d="M64 37h5" stroke="#afbc37" stroke-width="2.5" stroke-linecap="round"/></svg>';
function coinMarkup(movies){
 const backdrops=movies.map((m,i)=>m.image?'<img class="coin-backdrop" data-side="'+i+'" src="'+esc(movieImage(m))+'" alt="" decoding="async" fetchpriority="'+(i===0?'auto':'low')+'" draggable="false" onerror="this.remove()">':'').join('');
 return '<div class="coin-stage" data-side="0"><div class="coin-backdrops" aria-hidden="true">'+backdrops+'</div><div class="coin-shadow"></div><button type="button" class="coin-flight" aria-label="Voltear moneda: '+esc(movies[0].title)+'" aria-describedby="coin-title"><span class="coin-object" aria-hidden="true" data-side="0"><i class="coin-rim"></i><span class="coin-face coin-heads"><span class="coin-engraving">'+coinProfile+'</span></span><span class="coin-face coin-tails" hidden><span class="coin-engraving"><span>$</span></span></span></span></button></div><div class="center coin-caption"><h2 id="coin-title" aria-live="polite">'+esc(movies[0].title)+'</h2></div>';
}
// Project a solid coin as one rim and one visible face. Keeping the surfaces
// on separate 2D planes avoids overlapping 3D layers and edge-on flicker.
function paintCoin(coin,angle,axis='x',announce=true){
 const radians=angle*Math.PI/180,c=Math.cos(radians),s=Math.sin(radians),side=c>=0?0:1;
 const face=Math.abs(c),rim=Math.min(1,Math.hypot(face,.058*s)),shift=2.9*s*(side===0?1:-1);
 coin.style.setProperty('--face-x',axis==='y'?face:1);coin.style.setProperty('--face-y',axis==='x'?face:1);
 coin.style.setProperty('--rim-x',axis==='y'?rim:1);coin.style.setProperty('--rim-y',axis==='x'?rim:1);
 coin.style.setProperty('--face-dx',axis==='y'?shift+'%':'0%');coin.style.setProperty('--face-dy',axis==='x'?shift+'%':'0%');
 // Fixed key light: the specular band crosses the curved metal as its normal turns.
 // Clamp the highlights at edge-on angles to avoid flashing or changing its silhouette.
 const tilt=s*(side===0?1:-1),glint=Math.pow(Math.max(0,1-Math.abs(tilt-.38)),5)*face;
 const sweep=(tilt*64-10).toFixed(2)+'%';
 coin.style.setProperty('--glint-x',axis==='y'?sweep:'-8%');
 coin.style.setProperty('--glint-y',axis==='x'?sweep:'0%');
 coin.style.setProperty('--face-glint',(.12+.68*glint).toFixed(3));
 coin.style.setProperty('--face-shade',(.24+.26*(1-face)+.13*Math.max(0,-tilt)).toFixed(3));
 coin.style.setProperty('--rim-glint',(.18+.55*Math.pow(Math.abs(s),3)).toFixed(3));

 if(Number(coin.dataset.side)!==side){coin.dataset.side=String(side);coin.querySelector('.coin-heads').hidden=side!==0;coin.querySelector('.coin-tails').hidden=side!==1}
 if(announce){
  const stage=coin.closest('.coin-stage');if(stage&&stage.dataset.side!==String(side))stage.dataset.side=String(side);
  const title=snapshot?.matches[side]?.title||'',caption=document.querySelector('#coin-title');
  if(caption&&caption.textContent!==title)caption.textContent=title;
  coin.closest('button')?.setAttribute('aria-label','Voltear moneda: '+title);
 }
 return side;
}
let stopCoinPreview=null;
function initCoin(){
 const stage=document.querySelector('.coin-stage'),flight=stage?.querySelector('.coin-flight'),coin=stage?.querySelector('.coin-object');
 if(!coin)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let frameId=0,timer,angle=0,pointer=null,startX=0,startAngle=0,dragged=false,suppressClick=false;
 function clearPreview(){clearTimeout(timer);cancelAnimationFrame(frameId);frameId=0}
 function settle(target,ms=360){
  cancelAnimationFrame(frameId);
  const from=angle,begin=performance.now();
  function frame(now){
   if(!coin.isConnected||voteAnimating)return;
   const t=reduced?1:Math.min(1,(now-begin)/ms),e=t*t*(3-2*t);
   angle=from+(target-from)*e;paintCoin(coin,angle,'y');
   if(t<1)frameId=requestAnimationFrame(frame);else{angle=Math.round(target/180)%2*180;paintCoin(coin,angle,'y');frameId=0}
  }
  frameId=requestAnimationFrame(frame);
 }
 function flip(){if(voteAnimating||busy||!coin.isConnected)return;clearPreview();settle(Math.round(angle/180)*180+180)}
 stopCoinPreview=()=>{clearPreview();const side=Number(coin.dataset.side);angle=side*180;paintCoin(coin,angle,'y');return side};
 if(!reduced)timer=setTimeout(()=>{if(coin.isConnected&&!voteAnimating&&!busy&&pointer===null)flip()},5000);
 flight.addEventListener('pointerdown',e=>{
  if(busy||voteAnimating||!snapshot?.me.host||pointer!==null||(e.pointerType==='mouse'&&e.button!==0))return;
  clearPreview();pointer=e.pointerId;startX=e.clientX;startAngle=angle;dragged=false;suppressClick=false;flight.setPointerCapture(pointer);
 });
 flight.addEventListener('pointermove',e=>{
  if(e.pointerId!==pointer)return;
  const dx=e.clientX-startX;
  if(Math.abs(dx)>5){dragged=true;voteDragging=true;flight.classList.add('dragging')}
  if(dragged){e.preventDefault();angle=startAngle+Math.max(-180,Math.min(180,dx/flight.offsetWidth*225));paintCoin(coin,angle,'y')}
 });
 function finish(e,cancel=false){
  if(e.pointerId!==pointer)return;
  pointer=null;voteDragging=false;flight.classList.remove('dragging');
  if(dragged){suppressClick=true;const dx=e.clientX-startX,target=cancel||Math.abs(dx)<24?Math.round(startAngle/180)*180:Math.round(startAngle/180)*180+Math.sign(dx)*180;settle(target);setTimeout(()=>suppressClick=false,0)}
  dragged=false;
 }
 flight.addEventListener('pointerup',e=>finish(e));flight.addEventListener('pointercancel',e=>finish(e,true));flight.addEventListener('lostpointercapture',e=>finish(e,true));
 flight.addEventListener('click',e=>{if(suppressClick){e.preventDefault();return}flip()});
}
async function tossCoin(){
 const stage=document.querySelector('.coin-stage'),flight=stage?.querySelector('.coin-flight'),coin=stage?.querySelector('.coin-object'),shadow=stage?.querySelector('.coin-shadow');
 if(busy||voteAnimating||!coin||!snapshot?.me.host)return;
 if(snapshot.mode==='group'){await requestSharedDraw({side:stopCoinPreview?.()??Number(coin.dataset.side)});return}
 const old=snapshot,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const initialSide=stopCoinPreview?.()??Number(coin.dataset.side);
 voteAnimating=true;revision++;error='';stage.classList.add('tossing');
 root.querySelectorAll('button').forEach(b=>b.disabled=true);
 document.querySelector('#draw').textContent='Lanzando…';
 document.querySelector('#coin-title').textContent='';
 try{
  const [result]=await Promise.all([rpc('draw'),new Promise(resolve=>setTimeout(resolve,reduced?0:280))]),index=old.matches.findIndex(m=>String(m.id)===String(result.chosen?.id));
  if(index<0||index>1)throw Error('No pudimos mostrar el resultado del sorteo.');
  warmPoster(result.chosen);
  const start=initialSide*180,landing=start+360*12+(index===initialSide?0:180),lift=Math.min(112,stage.clientHeight*.29);
  await new Promise(resolve=>{
   const begin=performance.now(),duration=reduced?250:COIN_TOSS;
   function frame(now){
    const t=Math.min(1,(now-begin)/duration);
    // Parabolic arc, receding into depth at its peak, returning to full size.
    const arc=reduced?0:4*t*(1-t),ease=wheelEase(t);
    flight.style.transform='translateY('+(-lift*arc)+'px) scale('+(1-.46*arc)+')';
    paintCoin(coin,reduced?index*180:start+(landing-start)*ease,'x',false);
    shadow.style.transform='translateX(-50%) scale('+(1+.30*arc)+','+(1+.15*arc)+')';
    shadow.style.opacity=String(.55-.35*arc);
    if(t<1)requestAnimationFrame(frame);else resolve();
   }
   requestAnimationFrame(frame);
  });
  paintCoin(coin,index*180,'x');
  stage.classList.remove('tossing');stage.classList.add('coin-landed');
  await revealDrawResult(result,old,reduced,COIN_PAUSE);
 }catch(e){error=e.message;if([403,404].includes(e.status)){closed=true;page='gone'}}
 finally{if(voteAnimating){voteAnimating=false;render(true)}}
}
// Group draws use one server-defined timeline, independent of each device's clock.
// The host controls the gesture; all viewers render the same trajectory and landing.
async function requestSharedDraw(data){
 if(busy||voteAnimating||!snapshot?.me.host)return;
 busy=true;revision++;error='';root.querySelectorAll('button').forEach(b=>b.disabled=true);
 const button=document.querySelector('#draw');if(button)button.textContent='Preparando sorteo…';
 try{const previous=snapshot,result=await rpc('draw',data);snapshot=result;refreshPage(previous);if(!result.draw)page='picked'}
 catch(e){error=e.message;if([403,404].includes(e.status)){closed=true;page='gone'}}
 finally{busy=false;render(true)}
}
async function playSharedDraw(d){
 if(sharedDrawId===d.id&&voteAnimating)return;
 sharedDrawId=d.id;voteAnimating=true;voteDragging=false;revision++;closeModal();
 const old=snapshot,movie=old.matches[d.index],reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const screen=document.querySelector('#screen'),button=document.querySelector('#draw');
 const now=()=>Date.now()+sharedClockOffset;
 root.querySelectorAll('button').forEach(b=>b.disabled=true);
 if(button)button.textContent='Preparando sorteo…';
 warmPoster(movie);
 const shell=document.querySelector('.wheel-shell'),disc=document.querySelector('.wheel-disc'),scale=document.querySelector('.wheel-scale'),status=document.querySelector('#wheel-status');
 const stage=document.querySelector('.coin-stage'),flight=stage?.querySelector('.coin-flight'),coin=stage?.querySelector('.coin-object'),shadow=stage?.querySelector('.coin-shadow');
 const die=document.querySelector('.die');
 const target=d.kind==='wheel'?wheelTarget(d.angle,d.index,old.matches.length,d.direction):0;
 const initial=d.side*180,landing=initial+360*12+(d.index===d.side?0:180);
 const lift=stage?Math.min(112,stage.clientHeight*.29):0;
 if(coin)paintCoin(coin,initial,'y');
 if(disc)disc.style.transform='rotate('+d.angle+'deg)';
 let started=false,landed=false,faded=false;
 try{
 await new Promise(resolve=>{
  function frame(){
   const time=now();
   if(time>=d.startAt&&!started){started=true;if(button)button.textContent=coin?'Lanzando…':'Girando…';shell?.classList.add('spinning');stage?.classList.add('tossing');if(status)status.textContent='Sorteando película';if(coin)document.querySelector('#coin-title').textContent=''}
   if(started&&!landed){
    const t=Math.max(0,Math.min(1,(time-d.startAt)/(d.stopAt-d.startAt))),ease=wheelEase(t);
    if(disc&&!reduced){const zoom=Math.max(0,(t-WHEEL_BRAKE)/(1-WHEEL_BRAKE));disc.style.transform='rotate('+(d.angle+(target-d.angle)*ease)+'deg)';scale.style.transform='scale('+(1+.105*zoom*zoom*(3-2*zoom))+')'}
    if(coin&&!reduced){const arc=4*t*(1-t);flight.style.transform='translateY('+(-lift*arc)+'px) scale('+(1-.46*arc)+')';paintCoin(coin,initial+(landing-initial)*ease,'x',false);shadow.style.transform='translateX(-50%) scale('+(1+.30*arc)+','+(1+.15*arc)+')';shadow.style.opacity=String(.55-.35*arc)}
    if(die&&!reduced){die.textContent=String.fromCodePoint(0x2680+Math.floor(t*18)%6);die.style.transform='rotate('+(t*720)+'deg)'}
    if(t===1){landed=true;
     if(disc){disc.style.transform='rotate('+target+'deg)';disc.querySelectorAll('.wheel-sector')[d.index]?.classList.add('winning-sector');shell.classList.remove('spinning');shell.classList.add('landed');status.textContent='Resultado: '+movie.title}
     if(coin){flight.style.transform='';paintCoin(coin,d.index*180,'x');stage.classList.remove('tossing');stage.classList.add('coin-landed')}
     if(die){die.style.transform='';die.textContent=String.fromCodePoint(0x2680+d.index)}
    }
   }
   if(time>=d.revealAt-230&&!faded){faded=true;if(!reduced)screen.animate([{opacity:1},{opacity:0}],{duration:230,easing:'ease-in-out',fill:'forwards'})}
   if(time>=d.revealAt)resolve();else requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
 });
 // Never switch to the detail from a local timer alone; wait for the server.
 let result=await rpc('state');
 while(result.draw?.id===d.id){await new Promise(r=>setTimeout(r,150));result=await rpc('state')}
 snapshot=result;refreshPage(old);voteAnimating=false;render(true);
 if(!reduced)document.querySelector('#screen').animate([{opacity:0},{opacity:1}],{duration:300,easing:'ease-out'});
 }catch(e){error=e.message;voteAnimating=false;if([403,404].includes(e.status)){closed=true;page='gone'}else{page='loading';snapshot=null}render(true);poll()}
}
function draw(){if(busy||voteAnimating||voteDragging)return;if(document.querySelector('.wheel-disc')){spinWheel();return}if(document.querySelector('.coin-object')){tossCoin();return}if(snapshot?.mode==='group'){requestSharedDraw({});return}voteAnimating=true;document.querySelector('.random-art>div')?.classList.add('spin');document.querySelector('#draw').disabled=true;setTimeout(()=>{voteAnimating=false;act('draw')},700)}
function confirmRestartToMode(){confirmBox('¿Cambiar preferencias?','Se borrará tu selección actual y volverás al inicio para elegir nuevamente.','restartToMode()')}
async function restartToMode(){
 const prevRoom=roomId,prevToken=token;
 sharedDrawId=null;matchIndex=0;pickedFrom='matches';inviteCopied=false;watchMode=null;mediaType=null;maxSeasons=10;formName='';duration='';selectedProviders=['all'];
 if(prevRoom)sessionStorage.removeItem(storeKey());
 roomId=null;token=null;snapshot=null;closed=false;localChoice=null;draft={want:[],avoid:[],year:null};step=0;
 go('create',true);
 if(prevRoom&&prevToken){try{await fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'leave',room:prevRoom,token:prevToken})})}catch{}}
}
function soloNoMatchView(s){
 const p=s.me.prefs||draft;
 const wantPills=(p.want||[]).map(g=>'<span class="pill pill-want">'+esc(g)+'</span>').join('');
 const avoidPills=(p.avoid||[]).length?(p.avoid||[]).map(g=>'<span class="pill pill-avoid">'+esc(g)+'</span>').join(''):'<span class="tiny">Ninguno</span>';
 const yearText=p.year?'Desde '+p.year:'Sin preferencia';
 const durText=durations[s.duration]||'Sin preferencia';
 const provList=(s.providers||['all']).map(k=>platformLabels[k]||k).join(', ');
 const fmtCopy={
  movie:{none:'ninguna',other:'otras películas',pick:'Elegir esta película'},
  tv:{none:'ninguna',other:'otras series',pick:'Elegir esta serie'},
  doc:{none:'ninguno',other:'otros documentales',pick:'Elegir este documental'},
  reality:{none:'ninguno',other:'otros realities',pick:'Elegir este reality'}
 }[s.mediaType]||{none:'ninguna',other:'otras películas',pick:'Elegir esta película'};
 return '<div class="solo-empty-state">'+head('Parece que '+fmtCopy.none+' te convenció','Probaremos con '+fmtCopy.other+' usando tus mismas preferencias.')+
  '<section class="box prefs-summary" aria-label="Preferencias actuales">'+
  '<div class="prefs-summary-row"><div class="tiny">Quiero ver</div><div class="pills">'+wantPills+'</div></div>'+
  '<div class="divider"></div>'+
  '<div class="prefs-summary-row"><div class="tiny">Evitar</div><div class="pills">'+avoidPills+'</div></div>'+
  '<div class="divider"></div>'+
  '<div class="row prefs-meta-row"><span class="tiny">Año: <b>'+esc(yearText)+'</b></span>'+(isTvLike(s.mediaType)?'':'<span class="tiny">Duración: <b>'+esc(durText)+'</b></span>')+'<span class="tiny">Plataformas: <b>'+esc(provList)+'</b></span></div>'+
  '</section></div>'+
  foot(btn(busy?'Buscando '+fmtCopy.other.replace(/^otr[ao]s\s+/,'')+'…':'Buscar '+fmtCopy.other,"act('again')",'primary')+btn('Cambiar preferencias','confirmRestartToMode()','secondary'));
}
function emptyStateView(s){
 const solo=s.mode==='solo',count=s.emptyCount||1,maj=s.majority,canAgain=s.phase==='results';
 const title=count>=2?(solo?'No encontramos opciones todavía… ¿y si probamos de nuevo?':'Parece que hoy no están en sintonía… ¿y si probamos de nuevo?'):(solo?'No encontramos opciones con esa mezcla':'Parece que hoy todos tienen una idea diferente');
 const desc=maj?'No hubo acuerdo total, pero '+maj.count+' de '+maj.total+' coincidieron en '+maj.optionsCount+' '+(maj.optionsCount===1?'opción':'opciones')+'.':(s.me.host?'No hubo coincidencias entre sus preferencias. Intentémoslo una vez más.':'No hubo coincidencias entre sus preferencias. Lo intentaremos una vez más.');
 let actions='<p class="hint">Esperando al anfitrión.</p>';
 if(s.me.host){
  if(maj&&canAgain){
   const majLabel=maj.optionsCount===1?'Ver opción de mayoría':'Ver opciones de mayoría';
   actions=btn(majLabel,"act('use_majority')",'primary')+btn(busy?'Buscando…':'Ver más opciones',"act('again')",'secondary')+btn('Cambiar preferencias',"act('new_preferences')",'ghost');
  }else if(canAgain){
   actions=btn(busy?'Buscando…':'Ver más opciones',"act('again')",'primary')+btn('Cambiar preferencias',"act('new_preferences')",'secondary');
  }else{
   actions=btn('Intentarlo de nuevo',"act('new_preferences')");
  }
 }
 return '<div class="empty-state">'+head(title,desc)+'<img class="empty-tv" src="/sin-senal.jpg" alt="Pantalla de televisor sin señal" width="1024" height="576"></div>'+foot(actions);
}
function render(scroll=false){let html='',s=snapshot;let back=page==='create'?'home()':page==='setupName'?'backToMode()':page==='setupMedia'?(watchMode==='group'?'backToName()':'backToMode()'):page==='setup'?'go("setupMedia")':page==='setupPlatforms'?(isTvLike(mediaType)?'go("setupMedia")':'go("setup")'):page==='pref'?'step>0?(step--,render(true)):(snapshot.mode==="solo"?go("setupPlatforms"):go("lobby"))':page==='random'?(s?.me.host?'go("matches")':''):page==='preview'?'closePreview()':page==='picked'?(s?.me.host?'go(pickedFrom)':''):'';
 root.className='page-'+page+(page==='matches'&&s&&!s.matches.length?(s.mode==='solo'?' page-solo-empty':' page-empty'):'')+(back?' has-back':'')+(page==='pref'&&step<2?' page-genres':'')+(page==='pref'&&step===1?' pref-avoid':'')+(page==='pref'&&step===2?' page-year':'')+(page==='lobby'&&s?.mode!=='solo'?' group-lobby':'');
 root.innerHTML='<header><div class="logo"><i>'+brandIcon+'</i> Qué vemos</div>'+(isTestSession()?'<span class="tag test-tag">Prueba · sin métricas</span>':(s&&s.source==='demo'?'<span class="tag">Catálogo de prueba</span>':''))+(back?'<button class="icon" aria-label="Volver" '+(busy?'disabled':'')+' onclick="'+esc(back)+'">‹</button>':'')+'</header><main id="screen"></main>';
 const errorHtml=error?'<div class="error" role="alert">'+esc(error)+'</div>':'';
 switch(page){
 case 'home':trackLandingOnce();html='<div class="home-hero" aria-hidden="true"><div class="home-fan">'+heroMovies.map((m,i)=>poster(m,'','hero',i===3?'high':Math.abs(i-3)>1?'low':'auto')).join('')+'</div></div><div class="intro"><h1>Que <em>elegir qué ver</em> no tome más tiempo que verlo.</h1><p>Encuentra en segundos una película o serie para ver.</p></div>'+foot(btn('Comenzar','startFromHome()')+'<p class="hint">¿Recibiste una invitación? Abre el enlace que te enviaron.</p>');break;
 case 'create':html='<h1 class="setup-heading">¿Con quién vas a ver hoy?</h1><div class="watch-options">'+[['solo','Solo yo',soloIcon],['group','En compañía',groupIcon]].map(([mode,label,icon])=>'<button class="watch-card '+(watchMode===mode?'active':'')+'" onclick="chooseWatchMode('+esc(JSON.stringify(mode))+')" aria-label="'+label+'"><span class="watch-icon">'+icon+'</span><span>'+label+'</span>'+(watchMode===mode?'<span class="genre-check">'+checkIcon+'</span>':'')+'</button>').join('')+'</div>';break;
 case 'setupName':html='<h1 class="setup-heading"><label for="name">¿Cómo te llamas?</label></h1><form id="nameForm" class="name-form" onsubmit="event.preventDefault();confirmName()"><input id="name" maxlength="24" autocomplete="given-name" enterkeyhint="next" placeholder="Ej. Rodrigo" value="'+esc(formName)+'" oninput="formName=this.value;document.querySelector(\'#nameBtn\').disabled=!this.value.trim()"></form>'+foot('<button id="nameBtn" type="submit" form="nameForm" class="primary" '+(!formName.trim()||busy?'disabled':'')+'>Continuar</button>');break;
 case 'setupMedia':{const solo=watchMode==='solo',pct=Math.round(((maxSeasons-1)/9)*100);const seasonsPanel=isTvLike(mediaType)?'<section class="box seasons-panel" aria-label="Máximo de temporadas"><div class="seasons-title">Máximo de temporadas</div><div class="seasons-value" id="seasons-label" aria-live="polite">'+esc(maxSeasonsLabel(maxSeasons))+'</div><input id="seasons-slider" class="seasons-slider" type="range" min="1" max="10" step="1" value="'+maxSeasons+'" style="--pct:'+pct+'%" oninput="updateMaxSeasons(this.value)" aria-label="Máximo de temporadas"><div class="seasons-ticks" aria-hidden="true"><span>1</span><span>5</span><span>Sin pref.</span></div></section>'+foot(btn('Continuar','go("setupPlatforms")','primary')):'';html='<h1 class="setup-heading">'+(solo?'¿Qué quieres ver hoy?':'¿Qué quieren ver hoy?')+'</h1><div class="watch-options watch-options-grid">'+[['movie','Película',movieIcon],['tv','Serie',seriesIcon],['doc','Documental',docIcon],['reality','Reality',realityIcon]].map(([t,label,icon])=>'<button class="watch-card '+(mediaType===t?'active':'')+'" onclick="chooseMediaType('+esc(JSON.stringify(t))+')" aria-label="'+label+'"><span class="watch-icon">'+icon+'</span><span>'+label+'</span>'+(mediaType===t?'<span class="genre-check">'+checkIcon+'</span>':'')+'</button>').join('')+'</div>'+seasonsPanel;break}
 case 'setup':{const solo=watchMode==='solo';html='<h1 class="setup-heading">'+(solo?'¿Cuánto tiempo tienes para ver la película?':'¿Cuánto tiempo tienen para ver la película?')+'</h1><div class="stack">'+Object.entries(durations).map(([k,v])=>'<button class="option '+(duration===k?'active':'')+'" aria-pressed="'+(duration===k)+'" '+(busy?'disabled':'')+' onclick="chooseDuration(\''+k+'\')">'+v+'<span>'+(duration===k?'✓':'○')+'</span></button>').join('')+'</div>';break}
 case 'setupPlatforms':{const solo=watchMode==='solo';html='<h1 class="setup-heading">'+(solo?'¿Dónde la quieres ver?':'¿Dónde la quieren ver?')+'</h1><div class="platform-grid">'+platformList.map(([k,label])=>{const on=selectedProviders.includes(k);return '<button type="button" class="platform-card '+(on?'active':'')+'" aria-pressed="'+on+'" '+(busy?'disabled':'')+' onclick="toggleProvider(\''+k+'\')"><span>'+esc(label)+'</span>'+(on?'<span class="genre-check">'+checkIcon+'</span>':'')+'</button>'}).join('')+'</div>'+foot('<button id="nameBtn" class="primary" '+(busy?'disabled':'')+' onclick="create()">'+(busy?'Preparando…':(solo?'Continuar':'Crear sala'))+'</button>');break}
 case 'join':html=head('Únete a la sala','Ingresa tu nombre para comenzar.')+'<label class="field">Tu nombre<input id="name" maxlength="24" placeholder="Ej. Rodrigo" value="'+esc(formName)+'" oninput="formName=this.value;document.querySelector(\'#nameBtn\').disabled=!this.value.trim()"></label>'+foot('<button id="nameBtn" class="primary" '+(!formName.trim()||busy?'disabled':'')+' onclick="join()">Unirme a la sala</button>');break;
 case 'lobby':if(s.mode==='solo'){html=head(s.me.confirmed?'Tus preferencias están listas':'Elige tus preferencias','')+foot(btn(s.me.confirmed?'Buscar opciones':'Elegir mis preferencias',s.me.confirmed?'advance()':'edit()'));break}{const canAdvance=s.me.host&&s.me.confirmed&&s.people.filter(p=>p.confirmed).length>=2;const allReady=s.people.every(p=>p.confirmed);const showInvite=s.me.host&&s.round===0;const metaLabel=s.mediaType==='tv'?'Temporadas:':'Duración:';const metaValue=s.mediaType==='tv'?(s.maxSeasons?maxSeasonsLabel(s.maxSeasons):'Sin preferencia'):durations[s.duration];html=(showInvite?invitationBlock():'')+'<section class="box lobby-details"><div class="row lobby-duration"><b>'+metaLabel+'</b><span>'+esc(metaValue)+'</span></div><div class="divider"></div><div class="row lobby-participants"><h2>Participantes:</h2><span class="tag">'+s.people.length+'/6</span></div>'+listPeople()+'</section>'+foot((!s.me.confirmed?btn('Elegir mis preferencias','edit()','primary'):'')+(canAdvance?btn(allReady?(busy?'Buscando opciones…':(s.mediaType==='tv'?'¡Veamos las series!':'¡Veamos las películas!')):'Continuar con quienes terminaron','advance()',allReady?'primary':'secondary outline'):'')+(!s.me.host&&s.me.confirmed?'<p class="hint" role="status">'+(allReady?'¡Todo listo! Esperando que el anfitrión inicie la votación.':'Esperando que los demás terminen sus preferencias.')+'</p>':''));break}
 case 'pref':{const availableGenres=s.mediaType==='tv'?tvOnlyGenres:s.mediaType==='doc'?docGenres:s.mediaType==='reality'?realityGenres:genres,wl=wantLimit(),wlWord=wl===5?'5':'3',hasCrunchy=(s.providers||[]).includes('crunchyroll'),tt=['¿Qué te gustaría ver?','¿Qué no te gustaría ver?','¿Desde qué año?'],dd=['Elige entre 1 y '+wlWord+(s.mediaType==='doc'||s.mediaType==='reality'?' temas.':' géneros.'),'Opcional: elige hasta 3 '+(s.mediaType==='doc'||s.mediaType==='reality'?'temas':'géneros')+' que prefieras evitar.','Elige el año mínimo de estreno.'];if(hasCrunchy)draft.avoid=draft.avoid.filter(g=>g!=='Animación');html=head(tt[step],dd[step]);if(step===0){html+=genreGrid(draft.want,orderedGenres(s.genreSeed||0,availableGenres),wl)+genreDock(draft.want,wl,false)}else if(step===1){const avoidChoices=availableGenres.filter(g=>!draft.want.includes(g)&&!(hasCrunchy&&g==='Animación'));html+=genreGrid(draft.avoid,avoidChoices,3)+genreDock(draft.avoid,3,true)}else{html+=yearPicker()+foot('<p class="hint final-preferences-hint">Después no podrás cambiar tus respuestas.</p>'+btn(busy?(s.mode==='solo'?'Buscando…':'Confirmando…'):'Guardar selección','finishPreferences()','primary',draft.year===null))}break}
 case 'vote':{const pending=s.movies.filter(x=>!Object.hasOwn(s.me.votes,String(x.id))),m=pending[0];if(!m){page='voteWait';render();return}const n=Object.keys(s.me.votes).length;html='<div class="row vote-heading"><span class="eyebrow" style="margin:0">'+(s.mode==='solo'?'Elige tus favoritas':'Vota en privado')+'</span><span class="tiny">'+(n+1)+' de '+s.movies.length+'</span></div><div class="progress vote-progress">'+s.movies.map((_,i)=>'<i class="'+(i<=n?'on':'')+'"></i>').join('')+'</div><div class="movie-deck">'+(pending[1]?movieCard(pending[1],false):'')+movieCard(m)+'</div><div class="vote"><button class="no" aria-label="Paso, no me interesa" '+(busy?'disabled':'')+' onclick="vote(false)">PASO '+crossIcon+'</button><button class="yes" aria-label="Me interesa" '+(busy?'disabled':'')+' onclick="vote(true)">ME INTERESA '+heartIcon+'</button></div>';break}
 case 'voteWait':html=head('¡Listo!','Esperamos los votos de los demás participantes.')+'<div class="box">'+listPeople(true)+'</div>';break;
 case 'matches':{if(!s.matches.length){html=s.mode==='solo'?soloNoMatchView(s):emptyStateView(s);break}const isMaj=!!s.majorityUsed,afterTie=!!s.tiebreak?.tied;const roundKey=s.id+':'+s.round+':full';const celebrate=s.mode==='group'&&!isMaj&&!afterTie&&celebratedRound!==roundKey;if(celebrate)celebratedRound=roundKey;const mTitle=s.mode==='solo'?'Tus favoritas':(isMaj?(s.matches.length===1?'Opción de mayoría':'Opciones de mayoría'):'¡Coincidieron!');const mSub=s.matches.length+' '+(s.matches.length===1?'opción para ver':'opciones para ver');const majPillText=s.matches.length===1?'Ganó por mayoría':'Ganaron por mayoría';const singlePickLabel=s.mediaType==='tv'?'Elegir esta serie':s.mediaType==='doc'?'Elegir este documental':s.mediaType==='reality'?'Elegir este reality':'Elegir esta película';const decisionHtml=(s.mode==='group'&&s.matches.length>=2)?'<div class="matches-decision-row">'+btn('Al azar','go("random")',afterTie?'primary':'secondary')+btn('Votar',"act('tiebreak_start')",afterTie?'secondary':'primary')+'</div>':(s.matches.length>1?'<div class="matches-decision-row">'+btn('Al azar','go("random")','secondary')+btn('Elegir esta',"act('final',{movie:snapshot.matches[matchIndex].id})",'primary')+'</div>':btn(singlePickLabel,"act('final',{movie:snapshot.matches[0].id})"));const extraLinks=(s.mode==='group'&&s.matches.length>=2?'<button type="button" class="link-subtle" '+(busy?'disabled':'')+' onclick="act(\'final\',{movie:snapshot.matches[matchIndex].id})">Elegir esta</button><span aria-hidden="true">·</span>':'')+'<button type="button" class="link-subtle" '+(busy?'disabled':'')+' onclick="act(\'again\')">Ver otras opciones</button><span aria-hidden="true">·</span><button type="button" class="link-subtle" '+(busy?'disabled':'')+' onclick="act(\'new_preferences\')">Cambiar categorías</button>';html='<div class="matches-head'+(celebrate?' is-celebrating':'')+'">'+(celebrate?matchBurstHtml()+'<span class="match-toast" role="status">✦ ¡Hubo match!</span>':(isMaj?'<div class="majority-pill" role="status">'+majPillText+'</div>':''))+head(mTitle,mSub)+'</div>'+(afterTie?'<p class="tiebreak-banner" role="status">¡Hubo empate! Quedaron las '+s.matches.length+' finalistas.</p>':'')+matchCarousel()+foot((s.me.host?decisionHtml+'<div class="matches-links">'+extraLinks+'</div>':'<p class="hint">El anfitrión puede elegir o iniciar otra ronda.</p>'));break}
 case 'tiebreak':{const tb=s.tiebreak||{votedCount:0,totalCount:s.people.length,myVote:null};const voted=tb.myVote!==null;const cards=s.matches.map(m=>{const sel=String(tb.myVote)===String(m.id);return '<button type="button" class="tiebreak-card'+(sel?' is-selected':'')+(voted&&!sel?' is-dimmed':'')+'" data-id="'+esc(String(m.id))+'" '+(voted||busy?'disabled':'')+' onclick="act(\'tiebreak_vote\',{movie:this.dataset.id})">'+poster(m,'tiebreak-poster','thumb','low')+'<div class="tiebreak-info"><div class="tiebreak-title">'+esc(m.title)+'</div><div class="tiebreak-meta">'+esc(mediaMeta(m))+' '+ratingBadge(m)+'</div></div>'+(sel?'<span class="tiebreak-check" aria-label="Tu voto">✓</span>':'')+'</button>'}).join('');html=head(voted?'Voto registrado':'Elige tu favorita',tb.votedCount+' de '+tb.totalCount+' votaron')+'<div class="tiebreak-grid" role="group" aria-label="Desempate">'+cards+'</div>'+foot((voted?'<p class="hint">Esperando a los demás…</p>':'<p class="hint">Tu voto es privado hasta que voten todos.</p>')+(s.me.host?btn('Cancelar desempate',"act('tiebreak_cancel')",'ghost'):''));break}
 case 'random':{const n=s.matches.length,kind=n===2?'coin':'wheel';html=head('Que el azar decida','')+(kind==='coin'?coinMarkup(s.matches):wheelMarkup(s.matches))+(s.me.host?foot('<button id="draw" class="primary" '+(busy?'disabled':'')+' onclick="draw()">'+(kind==='coin'?'Lanzar una moneda':'Girar ruleta')+'</button>'+btn('Ver coincidencias','go("matches")','secondary')):'');break}
 case 'preview':{const m=localChoice;if(!m){page='matches';render();return}const solo=s.mode==='solo';html='<div class="center chosen-movie">'+head(solo?'¿Veo esta?':'¿Vemos esta?','')+poster(m,'result-poster','thumb','high')+'<div class="movie-title-row centered"><h2>'+esc(m.title)+'</h2>'+ratingBadge(m)+'</div><p>'+esc(mediaMeta(m))+' '+statusBadge(m)+'</p>'+(m.genres?.length?'<div class="pills chosen-pills">'+m.genres.map(g=>'<span class="pill">'+esc(g)+'</span>').join('')+'</div>':'')+'<div class="chosen-description"><p class="chosen-synopsis">'+esc(m.synopsis||'Sin sinopsis disponible.')+'</p><div class="movie-card-actions chosen-actions"><button type="button" class="read-more chosen-more" onclick="showSynopsis()">Seguir leyendo</button>'+trailerButtonHtml(m)+'</div></div></div>'+foot((s.me.host?btn(solo?'¡Veré esta!':'¡Veremos esta!',"act('final',{movie:"+JSON.stringify(m.id)+"})"):'<p class="hint">Esperando al anfitrión.</p>')+btn('Volver','closePreview()','secondary'));break}
 case 'picked':{const m=s.chosen;if(!m){page='matches';render();return}const solo=s.mode==='solo',isTv=s.mediaType==='tv';const uKey=s.id+':'+s.round+':'+m.id;const isUnanimous=!solo&&!!s.tiebreak?.unanimous;const isMajorityWin=!solo&&!isUnanimous&&!s.tiebreak?.active&&!s.tiebreak?.tied&&s.tiebreak?.winnerVotes>0;const playFx=isUnanimous&&celebratedUnanimous!==uKey;if(playFx)celebratedUnanimous=uKey;const tbBadge=isUnanimous?'<div class="unanimous-pill" role="status">✦ ¡100% de acuerdo! Todos coincidieron</div>':(isMajorityWin?'<div class="majority-pill" role="status">Ganó por mayoría</div>':'');html='<div class="center chosen-movie'+(isUnanimous?' is-unanimous':'')+(playFx?' play-fx':'')+'">'+tbBadge+head(solo?'¿Veo esta?':'¿Vemos esta?','')+'<div class="picked-poster-wrap">'+(playFx?unanimousBurstHtml():'')+poster(m,'result-poster'+(isUnanimous?' unanimous-poster':''),'thumb','high')+(playFx?'<span class="poster-shimmer" aria-hidden="true"></span>':'')+'</div><div class="movie-title-row centered"><h2>'+esc(m.title)+'</h2>'+ratingBadge(m)+'</div><p>'+esc(mediaMeta(m))+' '+statusBadge(m)+'</p>'+(m.genres?.length?'<div class="pills chosen-pills">'+m.genres.map(g=>'<span class="pill">'+esc(g)+'</span>').join('')+'</div>':'')+'<div class="chosen-description"><p class="chosen-synopsis">'+esc(m.synopsis||'Sin sinopsis disponible.')+'</p><div class="movie-card-actions chosen-actions"><button type="button" class="read-more chosen-more" onclick="showSynopsis()">Seguir leyendo</button>'+trailerButtonHtml(m)+'</div></div></div>'+foot(s.me.host?btn(solo?'¡Veré esta!':'¡Veremos esta!',"act('final')")+btn('Volver','go(pickedFrom)','secondary'):'<p class="hint">Esperando confirmación del anfitrión.</p>'+btn('Ver coincidencias','go("matches")','secondary'));break}
 case 'final':{const m=s.chosen;if(!m){page='matches';render();return}const solo=s.mode==='solo',isUnanimous=!solo&&!!s.tiebreak?.unanimous,uKey=s.id+':'+s.round+':'+m.id,playFx=isUnanimous&&celebratedUnanimous!==uKey;if(playFx)celebratedUnanimous=uKey;const ft=s.mediaType==='tv'?'¡Serie elegida!':s.mediaType==='doc'?'¡Documental elegido!':s.mediaType==='reality'?'¡Reality elegido!':'¡Película elegida!',fsub=s.mediaType==='tv'?(solo?'Que disfrutes la serie.':'Que disfruten la serie.'):s.mediaType==='doc'?(solo?'Que disfrutes el documental.':'Que disfruten el documental.'):s.mediaType==='reality'?(solo?'Que disfrutes el reality.':'Que disfruten el reality.'):(solo?'Que disfrutes la función.':'Que disfruten la función.'),canMore=m.synopsis&&m.synopsis!=='Sin sinopsis disponible.'&&m.synopsis.length>75;html='<div class="final-showcase'+(playFx?' play-fx':'')+'">'+(isUnanimous?'<div class="unanimous-pill" role="status">✦ ¡100% de acuerdo! Todos coincidieron</div>':'')+head(ft,fsub)+'<div class="final-card-stage">'+(playFx?unanimousBurstHtml():'')+'<div class="final-card-aura" aria-hidden="true"></div><div class="movie-card final-movie-card">'+poster(m,'','vote','high')+'<div class="movie-info"><div class="movie-title-row"><h2>'+esc(m.title)+'</h2>'+ratingBadge(m)+'</div><div class="meta">'+esc(mediaMeta(m))+' '+statusBadge(m)+'</div>'+(m.genres?.length?'<div class="pills">'+m.genres.map(g=>'<span class="pill">'+esc(g)+'</span>').join('')+'</div>':'')+'<p>'+esc(m.synopsis||'Sin sinopsis disponible.')+'</p>'+(canMore?'<button class="read-more" onclick="showSynopsis()">Seguir leyendo</button>':'')+'</div></div></div>'+watchStripHtml(s)+'</div>'+foot(watchFootHtml(s));break}
 case 'empty':html=emptyStateView(s);break;
 case 'insufficient':html=head('Falta un participante','Se requieren al menos dos personas para continuar.')+foot((s.me.host?btn('Reiniciar con otras categorías',"act('new_preferences')"):'<p class="hint">Esperando al anfitrión.</p>'));break;
 case 'gone':html=head(s?.mode==='solo'?'Tu selección ya no está disponible':'La sala ya no está disponible',s?.mode==='solo'?'La sesión terminó o expiró.':error||'El anfitrión cerró la sala o expiró.')+foot(btn('Volver al inicio','home()'));break;
 default:html=head('Conectando…','Estamos recuperando tu sesión.')+foot(btn('Volver al inicio','home()','secondary'));break;
 }
 document.querySelector('#screen').innerHTML=errorHtml+html+(['home','join','final','gone'].includes(page)?'<footer class="credits"><button type="button" class="credits-link" onclick="showCredits()">Créditos</button></footer>':'');
 if(page==='pref'&&step===2)initYearReel();
 if(page==='vote')initSwipe();scheduleVotePreload();if(page==='matches')initMatchFan();if(page==='random'){if(s?.draw)playSharedDraw(s.draw);else{initWheel();initCoin()}}if(page==='picked'||page==='preview'||page==='final')updateSynopsisMore();if(page==='final'&&s?.chosen)loadWatchLinks(s);if(scroll){window.scrollTo(0,0);if(!modal.firstChild){const target=document.querySelector('#screen h1');if(target){target.setAttribute('tabindex','-1');target.focus({preventScroll:true})}}}
}
function updateSynopsisMore(){const p=document.querySelector('.chosen-synopsis'),b=document.querySelector('.chosen-more');if(p&&b)b.hidden=p.scrollHeight<=p.clientHeight+1}
window.addEventListener('resize',updateSynopsisMore);
window.addEventListener('popstate',()=>{
 const r=parseRoute();
 if(modal.firstChild)closeModal();
 if(!r.roomId){
  if(snapshot&&['create','setupMedia','setup','setupPlatforms','setupName'].includes(page)){page='home';render(true);return}
  roomId=null;token=null;snapshot=null;closed=false;page='home';render(true);return;
 }
 if(r.roomId!==roomId){
  roomId=r.roomId;token=sessionStorage.getItem(storeKey());snapshot=null;closed=false;
  if(token){page='loading';render(true);poll()}
  else{page='join';syncRoute(true);render(true)}
  return;
 }
 if(!snapshot){
  if(token){page='loading';poll()}else{page='join';syncRoute(true)}
  render(true);return;
 }
 const s=snapshot;
 if(s.phase==='preferences'&&r.section==='sala'&&s.mode!=='solo'){page='lobby';render(true);return}
 if(s.phase==='preferences'&&r.section==='preferencias'&&!s.me.confirmed){page='pref';render(true);return}
 refreshPage(s);
 render(true);
});
if(roomId){
 token=sessionStorage.getItem(storeKey());
 if(initialRoute.legacy)syncRoute(true);
 if(token){page='loading';poll()}
 else{page='join';syncRoute(true)}
}
render();
// Faster room-state polling only while participants are about to receive a draw.
let nextPollAt=0;
setInterval(()=>{const now=Date.now(),fast=snapshot?.mode==='group'&&['matches','picked','random','voteWait'].includes(page);if(now>=nextPollAt){nextPollAt=now+(fast?700:4000);poll()}},250);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){nextPollAt=0;poll()}});

