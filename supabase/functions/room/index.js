const genres = {Acción:28,Aventura:12,Animación:16,Comedia:35,Crimen:80,Documental:99,Drama:18,Fantasía:14,Historia:36,Terror:27,Música:10402,Misterio:9648,Romance:10749,'Ciencia ficción':878,Suspenso:53,Bélica:10752,Western:37,Familia:10751};
const genreNames=Object.fromEntries(Object.entries(genres).map(([k,v])=>[v,k]));
const fallback = [
[1,'La princesa prometida',1987,98,['Aventura','Fantasía','Comedia','Romance'],'Una aventura de espadachines, amistad y romance.','https://movingstory-prod.imgix.net/mx/posters/the-princess-bride-f73d00b2.jpg'],
[2,'La ciudad perdida',2022,112,['Acción','Aventura','Comedia'],'Una escritora y su modelo terminan en una expedición inesperada.','https://image.tmdb.org/t/p/w500/neMZH82Stu91d3iqvLdNQoqWUE5.jpg'],
[3,'Paddington 2',2017,104,['Comedia','Aventura','Familia'],'Un oso busca el regalo perfecto para su tía.','https://image.tmdb.org/t/p/w500/1OJ9vkD5xPt3skC6KguyXAgagRZ.jpg'],
[4,'Shrek',2001,90,['Animación','Comedia','Fantasía','Aventura','Familia'],'Un ogro emprende un viaje para rescatar a una princesa.','https://image.tmdb.org/t/p/w500/iB64vpL3dIObOtMZgX3RqdVdQDc.jpg'],
[5,'Jumanji: En la selva',2017,119,['Aventura','Acción','Comedia','Fantasía'],'Cuatro adolescentes deben sobrevivir a un videojuego.','https://image.tmdb.org/t/p/w500/pSgXKPU5h6U89ipF7HBYajvYt7j.jpg'],
[6,'Noche en el museo',2006,108,['Acción','Aventura','Comedia','Familia','Fantasía'],'Un guardia descubre que las exhibiciones cobran vida.','https://image.tmdb.org/t/p/w500/NUbCSwy2EQo1SQuL3br2Ei4tW3.jpg'],
[7,'Los Croods',2013,98,['Animación','Aventura','Comedia','Familia','Fantasía'],'Una familia prehistórica emprende una aventura.','https://image.tmdb.org/t/p/w500/27zvjVOtOi8EPg6Oqg6Hh0UVJYp.jpg'],
[8,'La máscara',1994,101,['Comedia','Romance','Crimen','Fantasía'],'Un empleado encuentra una máscara que transforma su vida.','https://image.tmdb.org/t/p/w500/xbbXp9px4o8Oe7IbGd0yIbla8mZ.jpg'],
[9,'La propuesta',2009,108,['Comedia','Romance','Drama'],'Una editora y su asistente fingen un compromiso.','https://image.tmdb.org/t/p/w500/aEqtJDj8MvSDQwz72FhfbTrhhV9.jpg'],
[10,'Escuela de rock',2003,109,['Comedia','Música','Familia'],'Un músico descubre el talento musical de sus alumnos.','https://image.tmdb.org/t/p/w500/zXLXaepIBvFVLU25DH3wv4IPSbe.jpg'],
[11,'The Fall Guy',2024,126,['Acción','Comedia','Romance'],'Un especialista vuelve al rodaje y se enfrenta a un misterio.','https://i0.wp.com/thefutureoftheforce.com/wp-content/uploads/2024/03/The-Fall-Guy-UK-Poster.jpg?resize=640%2C800&ssl=1'],
[12,'La La Land',2016,128,['Romance','Música','Drama','Comedia'],'Dos artistas persiguen sus sueños mientras se enamoran.','https://image.tmdb.org/t/p/w500/uDO8zWDhfWwoFdKS4fzkUJt0Rf0.jpg'],
[13,'Indiana Jones y los cazadores del arca perdida',1981,115,['Acción','Aventura'],'Un arqueólogo busca una reliquia legendaria.','https://image.tmdb.org/t/p/w500/ceG9VzoRAVGwivFU403Wc3AHRys.jpg']
].map(([id,title,year,minutes,genres,synopsis,image])=>({id:'demo-'+id,title,year,minutes,genres,synopsis,image,quality:0}));
const err=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
const validName=n=>typeof n==='string'&&n.trim().length>0&&n.trim().length<=24;
const validToken=t=>typeof t==='string'&&/^[a-f0-9]{64}$/.test(t);
const uuid=t=>typeof t==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t);
async function hash(t){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t))),x=>x.toString(16).padStart(2,'0')).join('')}
function person(name,key){return {id:crypto.randomUUID(),name:name.trim(),key,prefs:null,votes:{}}}
const docSubgenres={Historia:'history',Naturaleza:'nature','Crimen real':'true crime',Ciencia:'science',Espacio:'space',Música:'music',Deportes:'sports',Comida:'food',Sociedad:'society',Arte:'art'};
const realitySubgenres={Cocina:'cooking',Moda:'fashion',Competencia:'competition',Citas:'dating',Supervivencia:'survival',Hogar:'renovation',Viajes:'travel',Música:'music'};
const isTvFormat=t=>t==='tv'||t==='reality';
const isSpecialtyFormat=t=>t==='doc'||t==='reality';
const specialtyMap=t=>t==='doc'?docSubgenres:t==='reality'?realitySubgenres:null;
function validPrefs(p,wantLimit=3,mediaType='movie'){
 if(!p||!Array.isArray(p.want)||!Array.isArray(p.avoid))return false;
 if(p.want.length<1||p.want.length>wantLimit||new Set(p.want).size!==p.want.length)return false;
 if(p.avoid.length>3||new Set(p.avoid).size!==p.avoid.length)return false;
 const sm=specialtyMap(mediaType);
 const validGenre=sm?(g=>Object.hasOwn(sm,g)):(g=>Object.hasOwn(genres,g)||Object.hasOwn(tvGenreIds,g));
 if(![...p.want,...p.avoid].every(validGenre))return false;
 if(p.want.some(g=>p.avoid.includes(g)))return false;
 return Number.isInteger(p.year)&&(p.year===0||(p.year>=1940&&p.year<=2020&&p.year%10===0));
}
const tvGenreIds={Acción:10759,Aventura:10759,Animación:16,Comedia:35,Crimen:80,Documental:99,Drama:18,Fantasía:10765,Misterio:9648,'Ciencia ficción':10765,Bélica:10768,Western:37,Familia:10751,Reality:10764};
const tvGenreNames={10759:['Acción','Aventura'],16:['Animación'],35:['Comedia'],80:['Crimen'],99:['Documental'],18:['Drama'],10765:['Fantasía','Ciencia ficción'],9648:['Misterio'],10768:['Bélica'],37:['Western'],10751:['Familia'],10764:['Reality']};
const mapTvGenres=ids=>[...new Set((ids||[]).flatMap(id=>tvGenreNames[id]||[]))];
const kwCache=new Map();
async function resolveKeywordIds(terms,token){
 const ids=[];
 await Promise.all([...new Set(terms)].map(async term=>{
  const key=term.toLowerCase();
  if(kwCache.has(key)){ids.push(...kwCache.get(key));return}
  try{
   const data=await tmdb('search/keyword',{query:term,page:1},token);
   const found=(data.results||[]).slice(0,3).map(k=>k.id).filter(Boolean);
   kwCache.set(key,found);
   ids.push(...found);
  }catch{}
 }));
 return [...new Set(ids)];
}
function eligible(m,s){
 const isTv=isTvFormat(s.mediaType);
 const seasonsOk=!isTv||!s.maxSeasons||(m.seasons>0&&m.seasons<=s.maxSeasons);
 const yearOk=m.year>=Math.max(...s.people.map(p=>p.prefs.year));
 const durOk=isTv||s.duration==='any'||(m.minutes>0&&(s.duration==='long'?m.minutes>120:m.minutes<=Number(s.duration)));
 if(isSpecialtyFormat(s.mediaType))return yearOk&&durOk&&seasonsOk;
 return yearOk&&durOk&&seasonsOk&&!s.people.some(p=>m.genres.some(g=>p.prefs.avoid.includes(g)))&&s.people.every(p=>p.prefs.want.some(g=>m.genres.includes(g)));
}
const ROUND_SIZE=10,CORE_SIZE=7;
function rank(m,s){const counts=s.people.map(p=>p.prefs.want.filter(g=>m.genres.includes(g)).length);return counts.reduce((a,b)=>a+b,0)+2*Math.min(...counts)+Math.max(0,Math.min(10,m.quality||0))*.01}
function shuffle(list){const a=[...list];for(let i=a.length-1;i>0;i--){const j=uniform(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function pickHybrid(coreEligible,discEligible,s){
 const seen=new Set();
 const unique=arr=>arr.filter(m=>{if(seen.has(m.id))return false;seen.add(m.id);return true});
 const core=unique([...coreEligible].sort((a,b)=>rank(b,s)-rank(a,s)));
 const disc=unique(shuffle(discEligible));
 const chosenCore=core.slice(0,CORE_SIZE);
 const chosenDisc=disc.slice(0,Math.max(0,ROUND_SIZE-chosenCore.length)).map(m=>({...m,discovery:true}));
 const out=[...chosenCore,...chosenDisc];
 if(out.length<ROUND_SIZE)out.push(...core.slice(CORE_SIZE,CORE_SIZE+(ROUND_SIZE-out.length)));
 return out.sort((a,b)=>rank(b,s)-rank(a,s));
}
async function tmdb(path,params,token){const url=new URL('https://api.themoviedb.org/3/'+path);for(const [k,v] of Object.entries(params))url.searchParams.set(k,String(v));const res=await fetch(url,{headers:{Authorization:'Bearer '+token,accept:'application/json'},signal:AbortSignal.timeout(10000)});if(!res.ok)err('No pudimos consultar el catálogo de películas. Intenta más tarde.',502);return res.json()}
const watchProviders={netflix:'8',prime:'119|9',disney:'337',max:'1899|384',apple:'350',paramount:'531',crunchyroll:'283'};
function normalizeProviders(list){
 if(!Array.isArray(list)||!list.length)return ['all'];
 const valid=[...new Set(list.filter(x=>typeof x==='string'&&Object.hasOwn(watchProviders,x)))];
 if(!valid.length||valid.length===Object.keys(watchProviders).length)return ['all'];
 return valid;
}
function providerIds(list){
 const norm=normalizeProviders(list);
 if(norm[0]==='all')return '';
 return [...new Set(norm.flatMap(k=>watchProviders[k].split('|')))].join('|');
}
async function catalog(s,token){if(!token){const all=fallback.filter(m=>!s.seen.includes(m.id)&&eligible(m,s)).sort((a,b)=>rank(b,s)-rank(a,s));return {source:'demo',movies:pickHybrid(all.slice(0,CORE_SIZE),all.slice(CORE_SIZE),s)}}
 const isTv=isTvFormat(s.mediaType);
 const isSpec=isSpecialtyFormat(s.mediaType);
 const sm=specialtyMap(s.mediaType);
 const wanted=[...new Set(s.people.flatMap(p=>p.prefs.want))],excluded=[...new Set(s.people.flatMap(p=>p.prefs.avoid))];
 const allowed=wanted.filter(g=>!excluded.includes(g));
 if(s.people.some(p=>!p.prefs.want.some(g=>allowed.includes(g))))return {source:'tmdb',movies:[]};
 const gMap=isTv?tvGenreIds:genres;
 const minYear=Math.max(1,...s.people.map(p=>p.prefs.year)).toString().padStart(4,'0')+'-01-01',maxDate=new Date().toISOString().slice(0,10);
 const base={language:'es-MX',include_adult:false,sort_by:'popularity.desc','vote_count.gte':isSpec?10:(isTv?20:30)};
 if(isSpec){
  base.with_genres=s.mediaType==='reality'?'10764':'99';
  const kwTerms=allowed.map(g=>sm[g]).filter(Boolean);
  const exTerms=excluded.map(g=>sm[g]).filter(Boolean);
  const [kwIds,exKwIds]=await Promise.all([resolveKeywordIds(kwTerms,token),exTerms.length?resolveKeywordIds(exTerms,token):Promise.resolve([])]);
  if(kwIds.length)base.with_keywords=kwIds.join('|');
  const cleanEx=exKwIds.filter(id=>!kwIds.includes(id));
  if(cleanEx.length)base.without_keywords=cleanEx.join('|');
 }else{
  const allowedIds=[...new Set(allowed.map(g=>gMap[g]).filter(Boolean))];
  const excludedIds=[...new Set(excluded.map(g=>gMap[g]).filter(Boolean))].filter(id=>!allowedIds.includes(id));
  base.without_genres=excludedIds.join(',');
  if(allowedIds.length)base.with_genres=allowedIds.join('|');
 }
 if(isTv){base['first_air_date.gte']=minYear;base['first_air_date.lte']=maxDate}
 else{base['primary_release_date.gte']=minYear;base['primary_release_date.lte']=maxDate;if(s.duration==='long')base['with_runtime.gte']=121;else if(s.duration!=='any')base['with_runtime.lte']=s.duration}
 const pIds=providerIds(s.providers);if(pIds){base.with_watch_providers=pIds;base.watch_region=cleanCountry(s.watchRegion)||'CL';base.with_watch_monetization_types='flatrate'}
 const scan=async params=>{
  const out=new Map();
  for(let page=1;page<=8;page++){
   const data=await tmdb(isTv?'discover/tv':'discover/movie',{...params,page},token);
   for(const m of data.results||[]){
    if(s.seen.includes(m.id))continue;
    const g=isTv?mapTvGenres(m.genre_ids):(m.genre_ids||[]).map(id=>genreNames[id]).filter(Boolean);
    const ok=isSpec?true:(s.people.every(p=>p.prefs.want.some(x=>g.includes(x)))&&!g.some(x=>excluded.includes(x)));
    if(ok)out.set(m.id,{id:m.id,mediaType:isTv?'tv':'movie',title:isTv?(m.name||m.original_name):m.title,year:Number((isTv?m.first_air_date:m.release_date)?.slice(0,4)),genres:g,synopsis:m.overview||'Sin sinopsis disponible.',image:m.poster_path?'https://image.tmdb.org/t/p/w500'+m.poster_path:'',rating:m.vote_average>0?Number(m.vote_average.toFixed(1)):null,quality:(m.vote_average||0)*Math.min(1,Math.log10(1+(m.vote_count||0))/3)});
   }
   if(page>=data.total_pages||out.size>=45)break;
  }
  return out;
 };
 const results=await scan(base);
 // Soft fallback for specialty formats (Documentary / Reality) if keywords are too narrow for the chosen platform.
 if(isSpec&&results.size<5&&base.with_keywords){
  const relaxed={...base};delete relaxed.with_keywords;delete relaxed.without_keywords;
  const extra=await scan(relaxed);
  for(const [k,v] of extra)if(!results.has(k))results.set(k,v);
 }
 const sorted=[...results.values()].sort((a,b)=>rank(b,s)-rank(a,s));
 const coreLimit=isTv&&s.maxSeasons?18:12;
 const discLimit=isTv&&s.maxSeasons?18:12;
 const coreCand=sorted.slice(0,coreLimit);
 const discCand=shuffle(sorted.slice(coreLimit)).slice(0,discLimit);
 const hasNonLatin=s=>/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(String(s||''));
 const trCache=new Map();
 async function translateEnToEs(key,text){
  const clean=String(text||'').trim().slice(0,480);
  if(!clean)return '';
  if(trCache.has(key))return trCache.get(key);
  try{
   const u='https://api.mymemory.translated.net/get?q='+encodeURIComponent(clean)+'&langpair=en|es';
   const r=await fetch(u,{signal:AbortSignal.timeout(2500)});
   if(!r.ok)return clean;
   const d=await r.json();
   const out=String(d?.responseData?.translatedText||'').trim();
   if(!out||/MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(out))return clean;
   if(trCache.size>500)trCache.clear();
   trCache.set(key,out);
   return out;
  }catch{return clean}
 }
 const pickTrailer=videos=>{
  const list=Array.isArray(videos?.results)?videos.results:[];
  const valid=list.filter(v=>v?.site==='YouTube'&&typeof v?.key==='string'&&/^[A-Za-z0-9_-]{6,20}$/.test(v.key));
  if(!valid.length)return null;
  const langScore=v=>{const l=String(v.iso_639_1||'').toLowerCase();const c=String(v.iso_3166_1||'').toUpperCase();if(l==='es'&&['MX','CL','US','419'].includes(c))return 6;if(l==='es')return 5;if(l==='en')return 2;return 0};
  const typeScore=v=>v.type==='Trailer'?6:v.type==='Teaser'?3:0;
  const score=v=>typeScore(v)+langScore(v)+(v.official?2:0);
  valid.sort((a,b)=>score(b)-score(a));
  return valid[0].key;
 };
 const fetchDetail=async m=>{
  const path=(isTv?'tv/':'movie/')+m.id;
  const d=await tmdb(path,{language:'es-MX',append_to_response:'videos',include_video_language:'es,es-MX,es-ES,en,null'},token);
  let title=isTv?(d.name||d.original_name||m.title):(d.title||m.title);
  let overview=String(d.overview||'').trim();
  let trailer=pickTrailer(d.videos);
  let usedEnOverview=false;
  for(const lang of ['es-ES','en-US']){
   if(overview&&!hasNonLatin(title)&&trailer)break;
   const fb=await tmdb(path,{language:lang,append_to_response:'videos'},token).catch(()=>null);
   if(!fb)continue;
   const fbTitle=isTv?(fb.name||fb.original_name||''):(fb.title||'');
   const fbOver=String(fb.overview||'').trim();
   if(hasNonLatin(title)&&fbTitle&&!hasNonLatin(fbTitle))title=fbTitle;
   if(!overview&&fbOver){overview=fbOver;if(lang==='en-US')usedEnOverview=true}
   if(!trailer)trailer=pickTrailer(fb.videos);
  }
  if(overview&&usedEnOverview)overview=await translateEnToEs(path,overview);
  const synopsis=overview||'Sin sinopsis disponible.';
  if(isTv)return {...m,title,synopsis,trailer:trailer||null,minutes:0,seasons:d.number_of_seasons||0,episodes:d.number_of_episodes||0,status:d.status||'',inProduction:!!d.in_production,genres:mapTvGenres((d.genres||[]).map(g=>g.id))};
  return {...m,title,synopsis,trailer:trailer||null,minutes:d.runtime||0,genres:(d.genres||[]).map(g=>genreNames[g.id]).filter(Boolean)};
 };
 const fetchBatch=async(cands,target)=>{const out=[];for(let i=0;i<cands.length&&out.length<target;i+=5){const batch=await Promise.all(cands.slice(i,i+5).map(fetchDetail));out.push(...batch.filter(m=>eligible(m,s)))}return out};
 const coreDetails=await fetchBatch(coreCand,ROUND_SIZE);
 const discTarget=Math.max(0,ROUND_SIZE-Math.min(coreDetails.length,CORE_SIZE));
 const discDetails=discTarget&&discCand.length?await fetchBatch(discCand,discTarget):[];
 return {source:'tmdb',movies:pickHybrid(coreDetails,discDetails,s)}
}
function allVoted(s,p){return s.movies.length>0&&s.movies.every(m=>Object.hasOwn(p.votes,String(m.id)))}
function matches(s){return s.movies.filter(m=>s.people.every(p=>p.votes[m.id]===true))}
const minimumPeople=s=>s.mode==='solo'?1:2;
function finalize(s){if(s.people.length<minimumPeople(s)){s.phase='insufficient';return}if(s.people.every(p=>allVoted(s,p))){s.phase='results';s.matches=matches(s);if(!s.matches.length&&s.mode!=='solo')s.emptyCount=(s.emptyCount||0)+1}}
// One server-clock event per group draw; the ordinary result stays hidden until the reveal.
const activeDraw=(s,now=Date.now())=>s.phase==='results'&&s.draw&&now<s.draw.revealAt?s.draw:null;
function resolveTiebreak(s){
 if(!s.tiebreak?.active)return;
 if(!s.people.every(p=>Object.hasOwn(s.tiebreak.votes,p.id)))return;
 const counts=new Map();
 for(const m of s.matches)counts.set(String(m.id),0);
 for(const p of s.people){const id=String(s.tiebreak.votes[p.id]);if(counts.has(id))counts.set(id,counts.get(id)+1)}
 const max=Math.max(0,...counts.values());
 const winners=s.matches.filter(m=>(counts.get(String(m.id))||0)===max);
 if(winners.length===1){
  const unanimous=max===s.people.length;
  s.chosen=winners[0];s.draw=null;s.lastPickSource='tiebreak';
  s.tiebreak={active:false,tied:false,count:1,unanimous,winnerVotes:max,winnerTotal:s.people.length};
  if(unanimous){
   s.phase='final';
   trackEvent({session_id:sid(s),event_type:'movie_final',mode:s.mode,duration:s.duration,people_count:s.people.length,round_num:s.round,picked_via:'tiebreak'},s);
  }
 }else{
  s.matches=winners;s.chosen=null;s.draw=null;
  s.tiebreak={active:false,tied:true,count:winners.length};
 }
}
function computeMajority(s){
 if(s.mode!=='group'||s.people.length<3||!s.movies.length)return null;
 const minNeed=Math.max(2,Math.ceil(s.people.length/2));
 let best=0;const counts=new Map();
 for(const m of s.movies){
  const c=s.people.reduce((n,p)=>n+(p.votes[String(m.id)]===true?1:0),0);
  counts.set(String(m.id),c);
  if(c>=minNeed&&c<s.people.length&&c>best)best=c;
 }
 if(!best)return null;
 const movies=s.movies.filter(m=>counts.get(String(m.id))===best);
 return movies.length?{count:best,total:s.people.length,movies}:null;
}
const wantLimitFor=s=>(s.emptyCount||0)>=1?5:3;
function view(s,p,id,expires){const now=Date.now(),draw=activeDraw(s,now);const tb=s.tiebreak?{active:!!s.tiebreak.active,tied:!!s.tiebreak.tied,unanimous:!!s.tiebreak.unanimous,winnerVotes:s.tiebreak.winnerVotes||0,winnerTotal:s.tiebreak.winnerTotal||0,count:s.tiebreak.count||0,votedCount:s.tiebreak.votes?s.people.filter(q=>Object.hasOwn(s.tiebreak.votes,q.id)).length:0,totalCount:s.people.length,myVote:s.tiebreak.votes?(s.tiebreak.votes[p.id]??null):null}:null;const maj=s.phase==='results'&&!s.matches.length?computeMajority(s):null;const matchNames=s.phase==='results'&&s.majorityUsed?Object.fromEntries(s.matches.map(m=>[String(m.id),s.people.filter(q=>q.votes[String(m.id)]===true).map(q=>q.name)])):null;return {id,expires,phase:s.phase,mode:s.mode==='solo'?'solo':'group',mediaType:['tv','doc','reality'].includes(s.mediaType)?s.mediaType:'movie',maxSeasons:s.maxSeasons||0,isTest:!!s.isTest,duration:s.duration,providers:normalizeProviders(s.providers),source:s.source,round:s.round,emptyCount:s.emptyCount||0,wantLimit:wantLimitFor(s),genreSeed:s.genreSeed||0,people:s.people.map(q=>({id:q.id,name:q.name,confirmed:!!q.prefs,voted:allVoted(s,q),host:q.id===s.host})),me:{id:p.id,host:p.id===s.host,confirmed:!!p.prefs,prefs:p.prefs||null,votes:p.votes},movies:s.phase==='voting'?s.movies:[],matches:['results','final'].includes(s.phase)?s.matches:[],chosen:draw?null:s.chosen||null,draw:draw?{...draw,serverNow:now}:null,tiebreak:tb,majority:maj?{count:maj.count,total:maj.total,optionsCount:maj.movies.length}:null,majorityUsed:s.majorityUsed||null,matchNames,watchLinks:s.phase==='final'&&s.watchLinks?.chosenId===String(s.chosen?.id)?s.watchLinks:null}}
function uniform(n){const a=new Uint32Array(1),max=Math.floor(2**32/n)*n;do{crypto.getRandomValues(a)}while(a[0]>=max);return a[0]%n}
const MAX_ROUNDS=10,CATALOG_COOLDOWN_MS=3000,MAX_BODY_BYTES=8000;
const DEFAULT_ORIGINS=['https://que-vemos-peliculas.vercel.app','https://en-comun-peliculas.vercel.app','https://que-vemos-roesvisa.vercel.app','http://localhost:3000','http://127.0.0.1:3000'];
function allowedOrigins(){const raw=Deno.env.get('ALLOWED_ORIGIN');return raw?raw.split(',').map(x=>x.trim()).filter(Boolean):DEFAULT_ORIGINS}
function corsHeaders(req){const origin=req?.headers?.get('origin'),list=allowedOrigins(),allow=origin&&list.includes(origin)?origin:list[0];return {'Access-Control-Allow-Origin':allow,'Vary':'Origin','Access-Control-Allow-Headers':'content-type, apikey, authorization','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Cache-Control':'no-store'}}
function response(data,status=200,req=null){return new Response(JSON.stringify(data),{status,headers:corsHeaders(req)})}
const rateBuckets=new Map();
function checkRateLimit(req,action){
 const ip=(req.headers.get('cf-connecting-ip')||req.headers.get('x-forwarded-for')||'local').split(',')[0].trim();
 const bucket=action==='create'||action==='join'?'entry':action==='advance'||action==='again'?'catalog':'api';
 const limit=bucket==='entry'?20:bucket==='catalog'?10:180,windowMs=60000,now=Date.now(),key=bucket+':'+ip;
 if(rateBuckets.size>2000){for(const [k,v] of rateBuckets)if(now>v.resetAt)rateBuckets.delete(k)}
 let entry=rateBuckets.get(key);
 if(!entry||now>entry.resetAt){entry={count:0,resetAt:now+windowMs};rateBuckets.set(key,entry)}
 entry.count++;
 if(entry.count>limit)err('Demasiadas solicitudes. Intenta nuevamente en un momento.',429);
}
function safeEqual(a,b){if(typeof a!=='string'||typeof b!=='string')return false;const enc=new TextEncoder(),x=enc.encode(a),y=enc.encode(b);if(x.length!==y.length)return false;let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0}
async function trackEvent(event,roomState=null){
 try{
  if(roomState?.isTest)return;
  const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!url||!key||url==='https://db.example')return;
  await fetch(url+'/rest/v1/analytics_events',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(event),signal:AbortSignal.timeout(4000)});
 }catch(e){console.error('analytics error',e?.name)}
}
const cleanCountry=v=>{const s=String(v||'').trim().toUpperCase();return /^[A-Z]{2}$/.test(s)?s:null};
const cleanCity=v=>{const s=String(v||'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,60);return s||null};
function extractGeo(req,body){
 const country=cleanCountry(body?.geo?.country)||cleanCountry(req.headers.get('cf-ipcountry'))||cleanCountry(req.headers.get('x-vercel-ip-country'));
 let rawCity=body?.geo?.city||req.headers.get('cf-ipcity')||req.headers.get('x-vercel-ip-city')||'';
 try{if(rawCity&&!body?.geo?.city)rawCity=decodeURIComponent(rawCity)}catch{}
 return {country,city:cleanCity(rawCity)};
}
const sid=s=>{if(s.isTest)return null;if(!s.analyticsSessionId)s.analyticsSessionId=crypto.randomUUID();return s.analyticsSessionId};
async function netHash(roomId,req){
 const ip=(req.headers.get('cf-connecting-ip')||req.headers.get('x-forwarded-for')||'').split(',')[0].trim();
 if(!ip)return null;
 return (await hash(roomId+':'+ip)).slice(0,16);
}
function computeProximity(s){
 if(s.mode!=='group'||s.people.length<2)return null;
 const nets=s.people.map(p=>p.net).filter(Boolean);
 if(nets.length<2)return null;
 const hashes=new Set(nets.map(n=>n.h).filter(Boolean));
 if(hashes.size===1&&nets.every(n=>n.h))return 'same_network';
 const countries=new Set(nets.map(n=>n.c).filter(Boolean));
 const cities=new Set(nets.map(n=>n.city).filter(Boolean));
 if(countries.size>1)return 'different_country';
 if(cities.size>1)return 'different_city';
 if(hashes.size>1)return 'same_city';
 return null;
}
async function fetchWatchmodeQuota(){
 const apiKey=Deno.env.get('WATCHMODE_API_KEY');
 if(!apiKey)return {configured:false};
 try{
  const r=await fetch('https://api.watchmode.com/v1/status/',{headers:{'X-API-Key':apiKey},signal:AbortSignal.timeout(5000)});
  if(!r.ok){console.error('watchmode status endpoint',r.status);return {configured:true,error:'HTTP '+r.status}}
  const d=await r.json();
  const quota=Number(d?.quota),used=Number(d?.quotaUsed);
  if(!Number.isFinite(quota)||!Number.isFinite(used))return {configured:true,error:'Respuesta inválida'};
  return {configured:true,quota,used,remaining:Math.max(0,quota-used)};
 }catch(e){console.error('watchmode status fail',e?.name);return {configured:true,error:'Sin conexión'}}
}
async function adminMetrics(range='all'){
 const {url,key}=dbConfig();
 const [r,watchmode]=await Promise.all([
  fetch(url+'/rest/v1/analytics_events?select=session_id,event_type,mode,duration,people_count,want,avoid,year_min,round_num,matches_count,draw_kind,picked_via,country,city,metadata,created_at&order=created_at.desc&limit=5000',{headers:{apikey:key,Authorization:'Bearer '+key},signal:AbortSignal.timeout(8000)}),
  fetchWatchmodeQuota()
 ]);
 if(!r.ok){console.error('metrics status',r.status);err('No pudimos leer las métricas. ¿Ya ejecutaste la migración de analytics_events?',503)}
 const allRows=await r.json();
 const now=Date.now(),day=86400000,week=7*day;
 const rangeMs=range==='today'?day:range==='7d'?week:range==='30d'?30*day:null;
 const rows=rangeMs?allRows.filter(e=>now-Date.parse(e.created_at)<=rangeMs):allRows;
 const totals={rooms:0,solo:0,group:0,prefsConfirmed:0,roundsStarted:0,roundsEmpty:0,voteNoMatch:0,roundsResults:0,moviesChosen:0,finalSolo:0,finalGroup:0,distinctSessions:0,last24h:0,last7d:0};
 const sessions=new Map();
 const durations={90:0,120:0,long:0,any:0},draws={coin:0,wheel:0},pickedVia={direct:0,coin:0,wheel:0,tiebreak:0},want={},avoid={},years={},locationCounts={},platformsSelected={},platformsOpened={},proximityCounts={same_network:0,same_city:0,different_city:0,different_country:0},waSessions=new Set(),sourceCounts={},campaignCounts={},mediaTypeCounts={movie:0,tv:0,doc:0,reality:0};
 let waTotal=0,landings=0,starts=0,returningRooms=0,newRooms=0;
 const provLabel=k=>k==='all'?'Todas':k==='tmdb_fallback'?'TMDB / JustWatch':(PROVIDER_LABELS[k]||k);
 const hourCounts=Array(24).fill(0),dayLabels=['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'],dayCounts=Array(7).fill(0);
 const hourFmt=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Santiago',hour:'2-digit',hour12:false});
 const dayFmt=new Intl.DateTimeFormat('en-US',{timeZone:'America/Santiago',weekday:'short'});
 const dayMap={Mon:0,Tue:1,Wed:2,Thu:3,Fri:4,Sat:5,Sun:6};
 for(const g of new Set([...Object.keys(genres),...Object.keys(tvGenreIds),...Object.keys(docSubgenres),...Object.keys(realitySubgenres)])){want[g]=0;avoid[g]=0}
 let peopleGroupSum=0,peopleGroupCount=0,matchesSum=0,matchesCount=0;
 const ensureSession=id=>{
  if(!sessions.has(id))sessions.set(id,{mode:null,maxPeople:0,createdAt:null,finalAt:null,finalRound:null,stages:new Set(),emptyAts:[],roundStartedAts:[],matchedAts:[]});
  return sessions.get(id);
 };
 for(const e of rows){
  const t=Date.parse(e.created_at);
  if(e.session_id){
   const se=ensureSession(e.session_id);
   if(e.mode&&!se.mode)se.mode=e.mode;
   if(Number.isFinite(e.people_count)&&e.people_count>se.maxPeople)se.maxPeople=e.people_count;
   se.stages.add(e.event_type);
   if(e.event_type==='room_created'&&(se.createdAt===null||t<se.createdAt))se.createdAt=t;
   if(e.event_type==='movie_final'&&(se.finalAt===null||t<se.finalAt)){se.finalAt=t;se.finalRound=e.round_num||1}
   if(e.event_type==='round_empty'||(e.event_type==='round_results'&&e.matches_count===0))se.emptyAts.push(t);
   if(e.event_type==='round_started')se.roundStartedAts.push(t);
   if(e.event_type==='round_results'&&e.matches_count>0)se.matchedAts.push(t);
  }
  if(e.event_type==='room_created'){
   totals.rooms++;
   if(e.mode==='solo')totals.solo++;else totals.group++;
   if(e.duration&&Object.hasOwn(durations,e.duration))durations[e.duration]++;
   if(now-t<=day)totals.last24h++;
   if(now-t<=week)totals.last7d++;
   if(Number.isFinite(t)){
    const d=new Date(t);
    const hr=Number(hourFmt.format(d))%24;
    if(hr>=0&&hr<24)hourCounts[hr]++;
    const dk=dayMap[dayFmt.format(d)];
    if(dk!==undefined)dayCounts[dk]++;
   }
   const loc=e.city&&e.country?e.city+', '+e.country:e.city||e.country||'Sin dato';
   locationCounts[loc]=(locationCounts[loc]||0)+1;
   const md=e.metadata||{};
   if(['movie','tv','doc','reality'].includes(md.media_type))mediaTypeCounts[md.media_type]++;
   if(md.returning===true)returningRooms++;else if(md.returning===false)newRooms++;
   const src=cleanLabel(md.utm_source)||cleanLabel(md.referrer)||'Directo';
   sourceCounts[src]=(sourceCounts[src]||0)+1;
   const camp=cleanLabel(md.utm_campaign);
   if(camp)campaignCounts[camp]=(campaignCounts[camp]||0)+1;
  }else if(e.event_type==='landing_view'){
   landings++;
  }else if(e.event_type==='start_clicked'){
   starts++;
  }else if(e.event_type==='prefs_confirmed'){
   totals.prefsConfirmed++;
   for(const g of e.want||[])if(Object.hasOwn(want,g))want[g]++;
   for(const g of e.avoid||[])if(Object.hasOwn(avoid,g))avoid[g]++;
   const y=e.year_min===0?'Sin preferencia':String(e.year_min??'Sin preferencia');
   years[y]=(years[y]||0)+1;
  }else if(e.event_type==='round_started'){
   totals.roundsStarted++;
   if(e.mode==='group'&&Number.isFinite(e.people_count)){peopleGroupSum+=e.people_count;peopleGroupCount++}
  }else if(e.event_type==='round_empty'){
   totals.roundsEmpty++;
   if(e.mode==='group'&&Number.isFinite(e.people_count)){peopleGroupSum+=e.people_count;peopleGroupCount++}
  }else if(e.event_type==='round_results'){
   totals.roundsResults++;
   if(e.matches_count===0)totals.voteNoMatch++;
   if(Number.isFinite(e.matches_count)){matchesSum+=e.matches_count;matchesCount++}
  }else if(e.event_type==='draw_used'){
   if(e.draw_kind==='coin'||e.draw_kind==='wheel')draws[e.draw_kind]++;
  }else if(e.event_type==='movie_final'){
   totals.moviesChosen++;
   if(e.mode==='solo')totals.finalSolo++;else totals.finalGroup++;
   const via=e.picked_via==='coin'||e.picked_via==='wheel'||e.picked_via==='tiebreak'?e.picked_via:'direct';
   pickedVia[via]++;
  }else if(e.event_type==='platforms_selected'){
   const list=Array.isArray(e.metadata?.providers)?e.metadata.providers:(e.want||[]);
   for(const k of list){const lbl=provLabel(k);platformsSelected[lbl]=(platformsSelected[lbl]||0)+1}
  }else if(e.event_type==='platform_opened'){
   const pv=e.metadata?.provider||e.draw_kind;
   if(pv){const lbl=provLabel(pv);platformsOpened[lbl]=(platformsOpened[lbl]||0)+1}
  }else if(e.event_type==='whatsapp_shared'){
   waTotal++;
   if(e.session_id)waSessions.add(e.session_id);
  }else if(e.event_type==='room_proximity'){
   const px=e.metadata?.proximity;
   if(px&&Object.hasOwn(proximityCounts,px))proximityCounts[px]++;
  }
 }
 totals.distinctSessions=sessions.size;
 const stageCount=sType=>{let c=0;for(const se of sessions.values())if(se.stages.has(sType))c++;return c};
 const fCreated=stageCount('room_created')||totals.distinctSessions||0;
 const funnel=[
  {key:'created',label:'Sala creada',count:fCreated},
  {key:'prefs',label:'Preferencias enviadas',count:stageCount('prefs_confirmed')},
  {key:'voting',label:'Votación iniciada',count:stageCount('round_started')},
  {key:'results',label:'Votación completada',count:stageCount('round_results')},
  {key:'final',label:'Película elegida',count:stageCount('movie_final')}
 ].map(f=>({...f,pct:fCreated?Math.round((f.count/fCreated)*100):0}));
 const segAcc={solo:{label:'Solo',sessions:0,converted:0,times:[],rounds:[]},pair:{label:'Pareja (2)',sessions:0,converted:0,times:[],rounds:[]},group:{label:'Grupo (3+)',sessions:0,converted:0,times:[],rounds:[]}};
 const allTimes=[];
 for(const se of sessions.values()){
  const bucket=se.mode==='solo'?'solo':se.maxPeople>=3?'group':se.maxPeople===2?'pair':null;
  const converted=se.stages.has('movie_final');
  let secs=null;
  if(converted&&se.createdAt!==null&&se.finalAt!==null&&se.finalAt>=se.createdAt&&se.finalAt-se.createdAt<6*3600*1000){
   secs=Math.round((se.finalAt-se.createdAt)/1000);
   allTimes.push(secs);
  }
  if(bucket){
   const a=segAcc[bucket];
   a.sessions++;
   if(converted){a.converted++;if(se.finalRound)a.rounds.push(se.finalRound)}
   if(secs!==null)a.times.push(secs);
  }
 }
 const avg=arr=>arr.length?Math.round(arr.reduce((x,y)=>x+y,0)/arr.length):null;
 const median=arr=>{if(!arr.length)return null;const s=[...arr].sort((a,b)=>a-b),m=Math.floor(s.length/2);return s.length%2?s[m]:Math.round((s[m-1]+s[m])/2)};
 const segments=Object.values(segAcc).map(a=>({
  label:a.label,
  sessions:a.sessions,
  converted:a.converted,
  successRate:a.sessions?Math.round((a.converted/a.sessions)*100):0,
  avgSeconds:avg(a.times),
  avgRounds:a.rounds.length?Number((a.rounds.reduce((x,y)=>x+y,0)/a.rounds.length).toFixed(1)):null
 }));
 const totalRoundsAttempted=totals.roundsStarted+totals.roundsEmpty;
 const noMatchTotal=totals.roundsEmpty+totals.voteNoMatch;
 const recovery={affected:0,retried:0,recovered:0,repeated:0,abandoned:0,recoveryRate:0};
 for(const se of sessions.values()){
  if(!se.emptyAts.length)continue;
  recovery.affected++;
  const firstEmpty=Math.min(...se.emptyAts);
  if(se.emptyAts.length>=2)recovery.repeated++;
  const retried=se.roundStartedAts.some(ts=>ts>firstEmpty);
  const recovered=(se.finalAt!==null&&se.finalAt>firstEmpty)||se.matchedAts.some(ts=>ts>firstEmpty);
  if(retried)recovery.retried++;
  if(recovered)recovery.recovered++;
  if(!retried&&!recovered)recovery.abandoned++;
 }
 recovery.recoveryRate=recovery.affected?Math.round((recovery.recovered/recovery.affected)*100):0;
 const sortDesc=obj=>Object.entries(obj).map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'es'));
 const wantSorted=sortDesc(want);
 return {
  sampleSize:rows.length,
  generatedAt:new Date().toISOString(),
  totals:{...totals,avgPeopleGroup:peopleGroupCount?Number((peopleGroupSum/peopleGroupCount).toFixed(2)):0,avgMatches:matchesCount?Number((matchesSum/matchesCount).toFixed(2)):0,globalSuccessRate:fCreated?Math.round((stageCount('movie_final')/fCreated)*100):0},
  timeToMovie:{avgSeconds:avg(allTimes),medianSeconds:median(allTimes),samples:allTimes.length},
  noMatch:{catalogEmpty:totals.roundsEmpty,voteNoMatch:totals.voteNoMatch,total:noMatchTotal,rate:totalRoundsAttempted?Math.round((noMatchTotal/totalRoundsAttempted)*100):0},
  recovery,
  peakHours:hourCounts.map((count,h)=>({hour:String(h).padStart(2,'0'),count})),
  peakDays:dayLabels.map((name,i)=>({name,count:dayCounts[i]})),
  locations:sortDesc(locationCounts).slice(0,10),
  funnel,
  segments,
  pickedVia,
  durations:Object.entries(durations).map(([key,count])=>({key,count})),
  want:wantSorted,
  avoid:sortDesc(avoid),
  years:Object.entries(years).map(([label,count])=>({label,count})).sort((a,b)=>b.count-a.count),
  draws,
  platformsSelected:sortDesc(platformsSelected),
  platformsOpened:sortDesc(platformsOpened),
  whatsappShares:{total:waTotal,uniqueSessions:waSessions.size},
  proximity:proximityCounts,
  acquisition:{landings,starts,rooms:totals.rooms,landingToRoomPct:landings?Math.round((totals.rooms/landings)*100):0,returningRooms,newRooms},
  sources:sortDesc(sourceCounts).slice(0,8),
  campaigns:sortDesc(campaignCounts).slice(0,8),
  mediaTypes:[{name:'Película',count:mediaTypeCounts.movie},{name:'Serie',count:mediaTypeCounts.tv},{name:'Documental',count:mediaTypeCounts.doc},{name:'Reality',count:mediaTypeCounts.reality}],
  range,
  watchmode
 };
}
async function adminResetMetrics(){
 const {url,key}=dbConfig();
 const r=await fetch(url+'/rest/v1/analytics_events?id=gt.0',{method:'DELETE',headers:{apikey:key,Authorization:'Bearer '+key,Prefer:'return=minimal'},signal:AbortSignal.timeout(8000)});
 if(!r.ok){console.error('metrics reset status',r.status);err('No pudimos reiniciar las métricas.',503)}
 return {reset:true};
}
function resetRound(s,fromEmpty=false){s.phase='preferences';s.movies=[];s.matches=[];s.chosen=null;s.draw=null;s.tiebreak=null;s.majorityUsed=null;s.watchLinks=null;s.seen=[];s.last=null;s.round++;if(fromEmpty){s.genreSeed=(s.genreSeed||0)+1}else{s.emptyCount=0;s.genreSeed=0}for(const p of s.people){p.prefs=null;p.votes={}}}
async function mutate(s,p,a,b,token){const host=p.id===s.host;if(activeDraw(s)&&a!=='close'&&!(a==='leave'&&host))err('El sorteo está en curso.',409);if(a==='confirm'){if(s.phase!=='preferences'||p.prefs)err('Las respuestas ya están cerradas.',409);const wl=wantLimitFor(s);if(!validPrefs(b.prefs,wl,s.mediaType))err('Selecciona entre 1 y '+wl+' categorías de interés, hasta 3 exclusiones y un año.');p.prefs=b.prefs;trackEvent({session_id:sid(s),event_type:'prefs_confirmed',mode:s.mode,duration:s.duration,want:b.prefs.want,avoid:b.prefs.avoid,year_min:b.prefs.year,round_num:s.round},s);if(s.mode==='solo')await mutate(s,p,'advance',{},token)}
 else if(a==='advance'||a==='again'){if(!host)err('Solo el anfitrión puede continuar.',403);if(a==='advance'){if(s.phase!=='preferences'||!p.prefs)err('Confirma tus respuestas primero.');const confirmed=s.people.filter(q=>q.prefs);if(confirmed.length<minimumPeople(s))err('Se necesitan al menos dos participantes confirmados.');s.people=confirmed;const prox=computeProximity(s);if(prox)trackEvent({session_id:sid(s),event_type:'room_proximity',mode:s.mode,people_count:s.people.length,metadata:{proximity:prox}},s)}else{if(s.phase!=='results'&&s.phase!=='empty')err('No puedes comenzar otra ronda ahora.',409);if(s.lastCatalogAt&&Date.now()-s.lastCatalogAt<CATALOG_COOLDOWN_MS)err('Espera unos segundos antes de buscar otra ronda.',429)}if(s.round>=MAX_ROUNDS)err('Se alcanzó el límite de rondas para esta sala.',429);s.round++;s.lastCatalogAt=Date.now();const found=await catalog(s,token);s.source=found.source;s.movies=found.movies;s.seen.push(...s.movies.map(m=>m.id));s.matches=[];s.chosen=null;s.draw=null;s.tiebreak=null;s.majorityUsed=null;s.watchLinks=null;s.last=null;for(const q of s.people)q.votes={};if(s.movies.length){s.phase='voting';trackEvent({session_id:sid(s),event_type:'round_started',mode:s.mode,duration:s.duration,people_count:s.people.length,round_num:s.round},s)}else{s.phase='empty';s.emptyCount=(s.emptyCount||0)+1;trackEvent({session_id:sid(s),event_type:'round_empty',mode:s.mode,duration:s.duration,people_count:s.people.length,round_num:s.round},s)}}
 else if(a==='vote'){if(s.phase!=='voting'||typeof b.yes!=='boolean'||!s.movies.some(m=>String(m.id)===String(b.movie)))err('Voto inválido.',409);if(Object.hasOwn(p.votes,String(b.movie))){if(p.votes[b.movie]===b.yes)return;err('Este voto ya fue emitido.',409)}p.votes[b.movie]=b.yes;finalize(s);if(s.phase==='results')trackEvent({session_id:sid(s),event_type:'round_results',mode:s.mode,duration:s.duration,people_count:s.people.length,round_num:s.round,matches_count:s.matches.length},s)}
 else if(a==='leave'){if(host){s.phase='closed';s.people=[];return} s.people=s.people.filter(q=>q.id!==p.id);if(s.phase==='voting')finalize(s);else if(s.phase==='results'){if(s.people.length<minimumPeople(s))s.phase='insufficient';else if(s.tiebreak?.active){delete s.tiebreak.votes[p.id];resolveTiebreak(s)}else{s.matches=matches(s);s.chosen=null;s.draw=null;s.tiebreak=null;s.majorityUsed=null;s.watchLinks=null;s.last=null}}}
 else if(a==='use_majority'){if(!host||s.phase!=='results'||s.mode!=='group'||s.people.length<3||s.matches.length)err('No hay opciones de mayoría disponibles.',403);const maj=computeMajority(s);if(!maj)err('No hay opciones de mayoría disponibles.',409);s.matches=maj.movies;s.chosen=null;s.draw=null;s.tiebreak=null;s.majorityUsed={count:maj.count,total:maj.total}}
 else if(a==='tiebreak_start'){if(!host||s.phase!=='results'||s.mode!=='group'||s.matches.length<2)err('No se puede iniciar el desempate ahora.',403);s.chosen=null;s.draw=null;s.tiebreak={active:true,tied:false,votes:{}}}
 else if(a==='tiebreak_vote'){if(s.phase!=='results'||!s.tiebreak?.active||!s.matches.some(m=>String(m.id)===String(b.movie)))err('Voto de desempate inválido.',409);const mid=String(b.movie);if(Object.hasOwn(s.tiebreak.votes,p.id)){if(s.tiebreak.votes[p.id]===mid)return;err('Ya votaste en este desempate.',409)}s.tiebreak.votes[p.id]=mid;resolveTiebreak(s)}
 else if(a==='tiebreak_cancel'){if(!host||s.phase!=='results'||!s.tiebreak?.active)err('Acción no disponible.',403);s.tiebreak=null}
 else if(a==='new_preferences'){if(!host||!['results','empty','insufficient'].includes(s.phase))err('Acción no disponible.',403);resetRound(s,s.phase==='empty'||(s.phase==='results'&&!s.matches.length))}
 else if(a==='draw'||a==='choose'){if(!host||s.phase!=='results')err('Solo el anfitrión puede elegir.',403);s.tiebreak=null;if(a==='choose'){const m=s.matches.find(m=>String(m.id)===String(b.movie));if(!m)err('Película no disponible.');s.chosen=m;s.draw=null;s.lastPickSource='direct'}else{if(s.matches.length<2)err('Se requieren al menos dos opciones.');const pool=s.matches.filter(m=>m.id!==s.last);s.chosen=pool[uniform(pool.length)];s.last=s.chosen.id;const drawKind=s.matches.length===2?'coin':'wheel';s.lastPickSource=drawKind;trackEvent({session_id:sid(s),event_type:'draw_used',mode:s.mode,matches_count:s.matches.length,draw_kind:drawKind},s);
   if(s.mode!=='solo'){
    const kind=drawKind,startAt=Date.now()+2200;
    const duration=kind==='coin'?17500/3:5000,pause=kind==='coin'?3000:1500;
    const angle=Number.isFinite(b.angle)?((b.angle%360)+360)%360:0;
    s.draw={id:crypto.randomUUID(),kind,startAt,stopAt:startAt+duration,revealAt:startAt+duration+pause+230,index:s.matches.findIndex(m=>m.id===s.chosen.id),direction:b.direction===-1?-1:1,angle,side:b.side===1?1:0};
   }
  }}
 else if(a==='final'){if(!host||s.phase!=='results')err('Elige una película primero.',403);s.tiebreak=null;if(b.movie!==undefined){const m=s.matches.find(x=>String(x.id)===String(b.movie));if(!m)err('Película no disponible.');s.chosen=m;s.draw=null;s.lastPickSource='direct'}if(!s.chosen)err('Elige una película primero.',403);s.phase='final';trackEvent({session_id:sid(s),event_type:'movie_final',mode:s.mode,duration:s.duration,people_count:s.people.length,round_num:s.round,picked_via:s.lastPickSource||'direct'},s)}
 else if(a==='close'){if(!host)err('Solo el anfitrión puede cerrar la sala.',403);s.phase='closed';s.people=[]}
 else err('Acción desconocida.');
}
function dbConfig(){const url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');if(!url||!key)err('Servicio no configurado.',503);return {url,key}}
async function db(method,query,body){const {url,key}=dbConfig();const r=await fetch(url+'/rest/v1/movie_rooms'+query,{method,headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:'return=representation'},body:body?JSON.stringify(body):undefined});if(!r.ok){console.error('database status',r.status);err('Error de almacenamiento. Intenta nuevamente.',503)}return method==='DELETE'?null:await r.json()}
const watchCache=new Map();
const WATCH_CACHE_TTL=24*60*60*1000;
const safeHttps=u=>{try{const p=new URL(String(u||''));return p.protocol==='https:'?p.href:null}catch{return null}};
const ALLOWED_PROVIDER_KEYS=new Set(Object.keys(watchProviders));
const PROVIDER_LABELS={netflix:'Netflix',prime:'Prime Video',disney:'Disney+',max:'Max',apple:'Apple TV+',paramount:'Paramount+',crunchyroll:'Crunchyroll'};
function providerKey(name){
 const n=String(name||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
 if(n.includes('paramount'))return n.includes('apple')?null:'paramount';
 if(n.includes('crunchyroll'))return 'crunchyroll';
 if(n.includes('disney'))return 'disney';
 if(n.includes('netflix'))return 'netflix';
 if(n==='max'||n.includes('hbo max')||n.startsWith('max '))return (n.includes('apple')||n.includes('amazon')||n.includes('channel'))?null:'max';
 if(n.includes('apple tv'))return n.includes('channel')?null:'apple';
 if(n.includes('prime video')||n==='amazon prime'||n==='prime')return n.includes('channel')?null:'prime';
 return null;
}
function isValidProviderUrl(key,url){
 try{
  const h=new URL(url).hostname.toLowerCase();
  if(key==='paramount')return !h.includes('apple.com');
  if(key==='netflix')return h.includes('netflix.com');
  if(key==='disney')return h.includes('disneyplus.com');
  if(key==='crunchyroll')return h.includes('crunchyroll.com');
  if(key==='prime')return h.includes('primevideo.com')||h.includes('amazon.');
  if(key==='apple')return h.includes('tv.apple.com');
  if(key==='max')return h.includes('max.com')||h.includes('hbomax.com');
  return true;
 }catch{return false}
}
function filterAllowedProviders(list,roomProviders){
 const norm=normalizeProviders(roomProviders);
 if(norm[0]==='all')return list.filter(p=>ALLOWED_PROVIDER_KEYS.has(p.key));
 const selected=new Set(norm);
 return list.filter(p=>selected.has(p.key));
}
async function fetchWatchmodeSources(isTv,tmdbId,region,apiKey){
 if(!apiKey)return [];
 try{
  const field=isTv?'tmdb_tv_id':'tmdb_movie_id';
  const wmHeaders={'X-API-Key':apiKey};
  const sUrl='https://api.watchmode.com/v1/search/?search_field='+field+'&search_value='+encodeURIComponent(String(tmdbId));
  const sr=await fetch(sUrl,{headers:wmHeaders,signal:AbortSignal.timeout(7000)});
  if(!sr.ok){console.error('watchmode search status',sr.status);return []}
  const sData=await sr.json();
  const wmId=sData?.title_results?.[0]?.id;
  if(!wmId)return [];
  const srcUrl='https://api.watchmode.com/v1/title/'+encodeURIComponent(String(wmId))+'/sources/?regions='+encodeURIComponent(region);
  const r=await fetch(srcUrl,{headers:wmHeaders,signal:AbortSignal.timeout(7000)});
  if(!r.ok){console.error('watchmode sources status',r.status);return []}
  const list=await r.json();
  if(!Array.isArray(list))return [];
  const byKey=new Map();
  for(const item of list){
   if(item?.type!=='sub')continue;
   const url=safeHttps(item.web_url);
   if(!url)continue;
   const k=providerKey(item.name);
   if(!k||!ALLOWED_PROVIDER_KEYS.has(k)||!isValidProviderUrl(k,url))continue;
   const isDirectHost=new URL(url).hostname.toLowerCase().includes(k==='max'?'max.com':k);
   const prev=byKey.get(k);
   if(!prev||(isDirectHost&&!prev.isDirectHost)){
    byKey.set(k,{key:k,name:PROVIDER_LABELS[k]||String(item.name||'').trim(),url,isDirectHost});
   }
  }
  return [...byKey.values()].map(({key,name,url})=>({key,name,url}));
 }catch(e){console.error('watchmode error',e?.name);return []}
}
async function resolveWatchProviders(s,tmdbToken){
 const m=s.chosen;
 if(!m)return {chosenId:null,region:cleanCountry(s.watchRegion)||'CL',providers:[],fallbackUrl:null,hasDirect:false,directChecked:false,source:'none'};
 const isTv=(m.mediaType||s.mediaType)==='tv';
 const region=cleanCountry(s.watchRegion)||'CL';
 const numericId=Number(m.id);
 if(!Number.isInteger(numericId)||numericId<=0||!tmdbToken)return {chosenId:String(m.id),region,providers:[],fallbackUrl:null,hasDirect:false,directChecked:true,source:'demo'};
 const tmdbRes=await tmdb((isTv?'tv/':'movie/')+numericId+'/watch/providers',{},tmdbToken).catch(()=>null);
 const reg=tmdbRes?.results?.[region]||null;
 const fallbackUrl=safeHttps(reg?.link);
 const providers=[];const used=new Set();
 for(const p of reg?.flatrate||[]){
  const k=providerKey(p.provider_name);
  if(!k||!ALLOWED_PROVIDER_KEYS.has(k)||used.has(k))continue;
  used.add(k);
  providers.push({key:k,name:PROVIDER_LABELS[k]||p.provider_name,logo:p.logo_path?'https://image.tmdb.org/t/p/w92'+p.logo_path:null,url:null,direct:false});
 }
 const filtered=filterAllowedProviders(providers,s.providers);
 return {chosenId:String(m.id),region,providers:filtered.slice(0,5),fallbackUrl,hasDirect:false,directChecked:false,source:filtered.length||fallbackUrl?'tmdb':'none'};
}
async function watchLinks(s,tmdbToken,watchmodeKey){
 const m=s.chosen;
 if(!m)return {chosenId:null,region:cleanCountry(s.watchRegion)||'CL',providers:[],fallbackUrl:null,hasDirect:false,directChecked:true,source:'none'};
 if(s.watchLinks?.chosenId===String(m.id)&&s.watchLinks.directChecked)return s.watchLinks;
 const isTv=(m.mediaType||s.mediaType)==='tv';
 const region=cleanCountry(s.watchRegion)||'CL';
 const numericId=Number(m.id);
 if(!Number.isInteger(numericId)||numericId<=0||!tmdbToken)return {chosenId:String(m.id),region,providers:[],fallbackUrl:null,hasDirect:false,directChecked:true,source:'demo'};
 const cacheKey=(isTv?'tv':'movie')+':'+numericId+':'+region+':'+(watchmodeKey?'wm2':'tm2');
 const hit=watchCache.get(cacheKey);
 let base;
 if(hit&&Date.now()-hit.at<WATCH_CACHE_TTL){
  base=hit.data;
 }else{
  const [tmdbRes,wmSources]=await Promise.all([
   tmdb((isTv?'tv/':'movie/')+numericId+'/watch/providers',{},tmdbToken).catch(()=>null),
   fetchWatchmodeSources(isTv,numericId,region,watchmodeKey)
  ]);
  const reg=tmdbRes?.results?.[region]||null;
  const fallbackUrl=safeHttps(reg?.link);
  const wmByKey=new Map(wmSources.map(x=>[x.key,x]));
  const providers=[];const used=new Set();
  for(const p of reg?.flatrate||[]){
   const k=providerKey(p.provider_name);
   if(!k||!ALLOWED_PROVIDER_KEYS.has(k)||used.has(k))continue;
   used.add(k);
   const wm=wmByKey.get(k);
   providers.push({key:k,name:PROVIDER_LABELS[k]||p.provider_name,logo:p.logo_path?'https://image.tmdb.org/t/p/w92'+p.logo_path:null,url:wm?.url||null,direct:!!wm?.url});
  }
  for(const wm of wmSources){
   if(used.has(wm.key)||!ALLOWED_PROVIDER_KEYS.has(wm.key))continue;
   used.add(wm.key);
   providers.push({key:wm.key,name:PROVIDER_LABELS[wm.key]||wm.name,logo:null,url:wm.url,direct:true});
  }
  const hasDirect=providers.some(p=>p.direct);
  base={chosenId:String(m.id),region,providers,fallbackUrl,hasDirect,directChecked:true,source:hasDirect?'watchmode':providers.length||fallbackUrl?'tmdb':'none'};
  if(watchCache.size>500){for(const [k,v] of watchCache)if(Date.now()-v.at>=WATCH_CACHE_TTL)watchCache.delete(k)}
  watchCache.set(cacheKey,{at:Date.now(),data:base});
 }
 const filtered=filterAllowedProviders(base.providers,s.providers);
 const sorted=[...filtered].sort((a,b)=>(b.direct?1:0)-(a.direct?1:0));
 const hasDirect=sorted.some(p=>p.direct);
 return {...base,chosenId:String(m.id),providers:sorted.slice(0,5),hasDirect,source:hasDirect?'watchmode':sorted.length||base.fallbackUrl?'tmdb':'none'};
}
const cleanLabel=v=>{const s=String(v||'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,48);return s||null};
function cleanAttribution(raw){
 if(!raw||typeof raw!=='object')return {};
 return {
  utm_source:cleanLabel(raw.utm_source),
  utm_medium:cleanLabel(raw.utm_medium),
  utm_campaign:cleanLabel(raw.utm_campaign),
  referrer:cleanLabel(raw.referrer),
  returning:typeof raw.returning==='boolean'?raw.returning:null
 };
}
async function handler(req){const origin=req.headers.get('origin');if(origin&&!allowedOrigins().includes(origin))return response({error:'Origen no autorizado.'},403,req);if(req.method==='OPTIONS')return new Response(null,{headers:corsHeaders(req)});if(req.method!=='POST')return response({error:'Método no permitido'},405,req);try{const contentLength=Number(req.headers.get('content-length'));if(Number.isFinite(contentLength)&&contentLength>MAX_BODY_BYTES)err('Solicitud demasiado grande.',413);const text=await req.text();if(new TextEncoder().encode(text).length>MAX_BODY_BYTES)err('Solicitud demasiado grande.',413);const b=JSON.parse(text),a=b.action;checkRateLimit(req,a);
 if(a==='admin_metrics'){const expected=Deno.env.get('ADMIN_METRICS_KEY');if(!expected)err('Clave de administrador no configurada.',503);if(!safeEqual(b.adminKey,expected))err('Clave incorrecta.',401);const rg=['today','7d','30d','all'].includes(b.range)?b.range:'all';return response(await adminMetrics(rg),200,req)}
 if(a==='admin_reset_metrics'){const expected=Deno.env.get('ADMIN_METRICS_KEY');if(!expected)err('Clave de administrador no configurada.',503);if(!safeEqual(b.adminKey,expected))err('Clave incorrecta.',401);return response(await adminResetMetrics(),200,req)}
 if(a==='track_landing'||a==='track_start'){if(b.isTest===true)return response({ok:true},200,req);const attr=cleanAttribution(b.attribution);trackEvent({event_type:a==='track_landing'?'landing_view':'start_clicked',metadata:attr});return response({ok:true},200,req)}
 if(!validToken(b.token))err('Sesión no válida.',401);const key=await hash(b.token),tmdbToken=Deno.env.get('TMDB_READ_TOKEN');
 if(a==='create'){if(!validName(b.name)||!['90','120','long','any'].includes(b.duration)||!uuid(b.room))err('Datos de sala inválidos.');const mediaType=['tv','doc','reality'].includes(b.mediaType)?b.mediaType:'movie',rawMaxSeasons=Number(b.maxSeasons),maxSeasons=isTvFormat(mediaType)&&Number.isInteger(rawMaxSeasons)&&rawMaxSeasons>=1&&rawMaxSeasons<=9?rawMaxSeasons:0;
const p=person(b.name,key),isTest=b.isTest===true,geo=extractGeo(req,b),attr=cleanAttribution(b.attribution);p.net={h:await netHash(b.room,req),c:geo.country,city:geo.city};const s={mode:b.mode==='solo'?'solo':'group',mediaType,maxSeasons,isTest,analyticsSessionId:isTest?null:crypto.randomUUID(),host:p.id,people:[p],phase:'preferences',duration:isTvFormat(mediaType)?'any':b.duration,providers:normalizeProviders(b.providers),watchRegion:geo.country||'CL',source:tmdbToken?'tmdb':'demo',round:0,movies:[],seen:[],matches:[],chosen:null};const existing=await db('GET','?id=eq.'+b.room+'&select=*');if(existing.length){const d=existing[0],member=d.data.people.find(q=>q.key===key);if(member&&Date.parse(d.expires_at)>Date.now())return response(view(d.data,member,d.id,d.expires_at),200,req);err('Sala no disponible.',409)}const rows=await db('POST','',{id:b.room,data:s});trackEvent({session_id:s.analyticsSessionId,event_type:'room_created',mode:s.mode,duration:s.duration,country:geo.country,city:geo.city,metadata:{media_type:s.mediaType,...attr}},s);trackEvent({session_id:s.analyticsSessionId,event_type:'platforms_selected',mode:s.mode,metadata:{providers:s.providers,media_type:s.mediaType}},s);return response(view(s,p,b.room,rows[0].expires_at),200,req)}
 if(!uuid(b.room))err('Invitación no válida.',404);
 for(let attempt=0;attempt<4;attempt++){const rows=await db('GET','?id=eq.'+b.room+'&select=*');const row=rows[0];if(!row||Date.parse(row.expires_at)<=Date.now())err('La sala ha caducado o fue cerrada.',404);const s=row.data;let p=s.people.find(q=>q.key===key);
 if(a==='join'){if(p)return response(view(s,p,row.id,row.expires_at),200,req);if(s.mode==='solo')err('Esta sesión es individual.',403);if(s.phase!=='preferences'||s.round!==0)err('La sala ya comenzó.',409);if(s.people.length>=6)err('La sala está completa.',409);if(!validName(b.name))err('Ingresa un nombre.');p=person(b.name,key);const jGeo=extractGeo(req,b);p.net={h:await netHash(row.id,req),c:jGeo.country,city:jGeo.city};s.people.push(p)}
 else {if(!p)err('Ya no participas en esta sala.',403);if(a==='state')return response(view(s,p,row.id,row.expires_at),200,req);if(a==='track_platform'){if(s.phase==='final'){const pv=typeof b.provider==='string'&&(ALLOWED_PROVIDER_KEYS.has(b.provider)||b.provider==='tmdb_fallback')?b.provider:null;if(pv)trackEvent({session_id:sid(s),event_type:'platform_opened',mode:s.mode,metadata:{provider:pv}},s)}return response({ok:true},200,req)}if(a==='track_share'){if(s.phase==='final'){const pv=typeof b.provider==='string'&&(ALLOWED_PROVIDER_KEYS.has(b.provider)||b.provider==='tmdb_fallback')?b.provider:null;trackEvent({session_id:sid(s),event_type:'whatsapp_shared',mode:s.mode,metadata:{provider:pv}},s)}return response({ok:true},200,req)}if(a==='watch_providers'||a==='watch_links'){if(s.watchLinks?.chosenId===String(s.chosen?.id))return response(s.watchLinks,200,req);const wp=await resolveWatchProviders(s,tmdbToken);s.watchLinks=wp;const saved=await db('PATCH','?id=eq.'+row.id+'&version=eq.'+row.version,{version:row.version+1,data:s});if(saved.length)return response(wp,200,req);continue}if(a==='watch_direct'){if(p.id!==s.host)err('Solo el anfitrión puede obtener el enlace directo.',403);if(s.phase!=='final'||!s.chosen)err('No hay película elegida.',409);if(s.watchLinks?.chosenId===String(s.chosen.id)&&s.watchLinks.directChecked)return response(s.watchLinks,200,req);const wl=await watchLinks(s,tmdbToken,Deno.env.get('WATCHMODE_API_KEY'));s.watchLinks=wl;const saved=await db('PATCH','?id=eq.'+row.id+'&version=eq.'+row.version,{version:row.version+1,data:s});if(saved.length)return response(wl,200,req);continue}await mutate(s,p,a,b,tmdbToken)}
 if(s.phase==='closed'){const out=await db('PATCH','?id=eq.'+row.id+'&version=eq.'+row.version,{data:s,version:row.version+1,expires_at:new Date().toISOString()});if(out.length)return response({closed:true},200,req);continue}
 const out=await db('PATCH','?id=eq.'+row.id+'&version=eq.'+row.version,{version:row.version+1,data:s});if(out.length){if(a==='leave')return response({left:true},200,req);return response(view(s,p,row.id,row.expires_at),200,req)}}
 err('La sala cambió mientras respondías. Intenta nuevamente.',409)
 }catch(e){if(!e.status)console.error('request failure',e.name);return response({error:e.status?e.message:'No pudimos completar la solicitud.'},e.status||400,req)}}
if(typeof Deno!=='undefined')Deno.serve(handler);
export {eligible,rank,validPrefs,catalog,mutate,view,handler,watchLinks};
