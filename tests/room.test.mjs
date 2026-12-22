import assert from 'node:assert/strict';
import {handler,catalog,rank,watchLinks} from '../supabase/functions/room/index.js';
const rooms=new Map();
globalThis.Deno={env:{get:n=>n==='SUPABASE_URL'?'https://db.example':n==='SUPABASE_SERVICE_ROLE_KEY'?'secret':undefined}};
globalThis.fetch=async (url,req)=>{
 const u=new URL(url);assert.equal(u.hostname,'db.example');
 const id=u.searchParams.get('id')?.slice(3);const version=Number(u.searchParams.get('version')?.slice(3));
 if(req.method==='GET')return Response.json(rooms.has(id)?[structuredClone(rooms.get(id))]:[]);
 const body=JSON.parse(req.body);
 if(req.method==='POST'){const row={...body,version:1,expires_at:new Date(Date.now()+3600000).toISOString()};rooms.set(body.id,row);return Response.json([row])}
 if(req.method==='PATCH'){const row=rooms.get(id);if(row.version!==version)return Response.json([]);Object.assign(row,body);return Response.json([row])}
 throw Error('bad method');
};
const room=crypto.randomUUID(),host='a'.repeat(64),guest='b'.repeat(64),pending='c'.repeat(64);
async function req(action,token,payload={},status=200){const r=await handler(new Request('https://api.example',{method:'POST',body:JSON.stringify({action,token,room,...payload})}));const body=await r.json();assert.equal(r.status,status,JSON.stringify(body));return body}
const prefs={want:['Acción','Aventura','Comedia'],avoid:['Terror','Documental','Bélica'],year:1980};
await req('create',host,{name:'Rodrigo',duration:'120'});await req('join',guest,{name:'Mariel'});await req('join',pending,{name:'Pendiente'});
await req('confirm',host,{prefs:{...prefs,want:[...prefs.want,'Romance']}},400);await req('confirm',host,{prefs:{...prefs,want:[]}},400);await req('confirm',host,{prefs:{...prefs,avoid:['Terror','Documental','Bélica','Crimen']}},400);await req('confirm',host,{prefs});await req('confirm',host,{prefs},409);
await req('confirm',guest,{prefs:{...prefs,want:['Comedia','Romance','Fantasía'],avoid:['Terror','Crimen','Ciencia ficción']}});
await req('advance',guest,{},403);let s=await req('advance',host);assert.equal(s.people.length,2);assert.ok(s.movies.length>2&&s.movies.length<=10);assert.equal(s.source,'demo');
await req('state',pending,{},403);await req('join','d'.repeat(64),{name:'Otro'},409);assert.ok(!JSON.stringify(s).includes('key'));
const movies=s.movies;for(const movie of movies)await req('vote',host,{movie:movie.id,yes:true});s=await req('state',guest);assert.deepEqual(s.me.votes,{});assert.deepEqual(s.matches,[]);
for(const [i,movie] of movies.entries())s=await req('vote',guest,{movie:movie.id,yes:i%2===0});
assert.equal(s.phase,'results');assert.equal(s.matches.length,Math.ceil(movies.length/2));await req('draw',guest,{},403);const first=await req('draw',host,{direction:-1,angle:42});assert.equal(first.chosen,null);assert.equal(first.draw.direction,-1);assert.equal(first.draw.angle,42);assert.ok(first.draw.startAt>first.draw.serverNow);
const remote=await req('state',guest);assert.equal(remote.chosen,null);assert.deepEqual({...remote.draw,serverNow:0},{...first.draw,serverNow:0});
await req('draw',host,{},409);await req('final',host,{},409);await req('choose',host,{movie:movies[0].id},409);
const actualNow=Date.now;let now=first.draw.revealAt-1;Date.now=()=>now;
try{
 assert.equal((await req('state',guest)).chosen,null);
 now++;const ended=await req('state',guest);assert.equal(ended.draw,null);assert.equal(ended.chosen.id,first.matches[first.draw.index].id);
 const second=await req('draw',host);assert.equal(second.chosen,null);assert.notEqual(second.draw.id,first.draw.id);assert.notEqual(second.matches[second.draw.index].id,ended.chosen.id);
 now=second.draw.revealAt;s=await req('final',host);
}finally{Date.now=actualNow}assert.equal(s.phase,'final');assert.equal((await req('state',guest)).chosen.id,s.chosen.id);
await req('close',host);await req('state',guest,{},404);
console.log('PASS: sala, exclusión, confirmaciones, privacidad, votos, sorteo y cierre (BD simulada).');

// El modo individual no admite invitados y genera películas al confirmar.
const soloRoom=crypto.randomUUID(),soloToken='e'.repeat(64);
async function soloReq(action,payload={},status=200,token=soloToken){
 const r=await handler(new Request('https://api.example',{method:'POST',body:JSON.stringify({action,token,room:soloRoom,...payload})}));
 const body=await r.json();assert.equal(r.status,status,JSON.stringify(body));return body;
}
s=await soloReq('create',{name:'Tú',duration:'120',mode:'solo'});
assert.equal(s.mode,'solo');assert.equal(s.people.length,1);
await soloReq('join',{name:'Otro'},403,guest);
s=await soloReq('confirm',{prefs});assert.equal(s.phase,'voting');assert.ok(s.movies.length>0&&s.movies.length<=10);assert.ok(s.movies.every(m=>m.minutes<=120));
const soloMovies=s.movies;for(const [i,m] of soloMovies.entries())s=await soloReq('vote',{movie:m.id,yes:i===0});
assert.equal(s.phase,'results');assert.equal(s.matches.length,1);
s=await soloReq('choose',{movie:s.matches[0].id});assert.equal(s.chosen.id,soloMovies[0].id);
s=await soloReq('final');assert.equal(s.phase,'final');
await soloReq('close');await soloReq('state',{},404);
const groupRoom=crypto.randomUUID();
await req('create',host,{room:groupRoom,name:'Anfitrión',duration:'120',mode:'group'});
await req('confirm',host,{room:groupRoom,prefs});
await req('advance',host,{room:groupRoom},400);
await req('close',host,{room:groupRoom});
console.log('PASS: modo individual, privacidad de sesión, recomendaciones, selección y mínimo grupal.');

// Mock live-catalog discovery: verify date format, strict exclusions, ranking, and round size.
const classPrefs={want:['Acción','Aventura','Comedia'],avoid:['Terror','Documental','Bélica'],year:1980};
const selection={people:[{prefs:classPrefs}],duration:'120',seen:[]};
const genreGroups=[[28],[28,12],[28,12,35],[28,12,35,10749],[35,10749],[28,12,35],[28,12,35,10749],[28,27],[28,12,35],[28,12,35,10749],[12,35,10749],[28,12,10749],[28,12,35],[28,12,35]];
const genreMap={28:'Acción',12:'Aventura',35:'Comedia',10749:'Romance',27:'Terror'};
const originalFetch=globalThis.fetch;
globalThis.fetch=async url=>{
 const u=new URL(url);
 if(u.pathname.endsWith('/discover/movie')){
  assert.match(u.searchParams.get('primary_release_date.lte'),/^\d{4}-\d{2}-\d{2}$/);
  return Response.json({total_pages:1,results:genreGroups.map((genre_ids,i)=>({id:i+1,title:'Película '+i,release_date:'2000-01-01',genre_ids,vote_average:i===0?10:1,vote_count:1000}))});
 }
 const id=Number(u.pathname.split('/').at(-1));
 return Response.json({runtime:100,genres:genreGroups[id-1].map(id=>({id}))});
};
try{
 const result=await catalog(selection,'mock-token');
 assert.equal(result.movies.length,10);
 assert.equal(new Set(result.movies.map(m=>m.id)).size,10);
 assert.ok(result.movies.every(m=>!m.genres.includes('Terror')));
 assert.deepEqual(result.movies.map(m=>rank(m,selection)),result.movies.map(m=>rank(m,selection)).sort((a,b)=>b-a));
 const expectedCore=[3,4,6,7,9,10,13];
 for(const id of expectedCore)assert.ok(result.movies.some(m=>m.id===id),'falta core '+id);
}finally{globalThis.fetch=originalFetch}
console.log('PASS: catálogo TMDB simulado, híbrido 7+3, orden de afinidad y sin exclusiones.');

// Hybrid rotation test with larger pool: top 7 stay stable, remaining 3 rotate from discovery pool.
const bigPool=Array.from({length:30},(_,i)=>({id:i+1,title:'Película '+(i+1),release_date:'2005-01-01',genre_ids:i<7?[28,12,35]:[28,12],vote_average:i<7?9:7,vote_count:1000}));
globalThis.fetch=async url=>{
 const u=new URL(url);
 if(u.pathname.endsWith('/discover/movie'))return Response.json({total_pages:1,results:bigPool});
 const id=Number(u.pathname.split('/').at(-1));
 return Response.json({runtime:100,genres:bigPool[id-1].genre_ids.map(id=>({id}))});
};
try{
 const discSets=new Set();
 for(let run=0;run<12;run++){
  const res=await catalog(selection,'mock-token');
  assert.equal(res.movies.length,10);
  const coreIds=res.movies.filter(m=>m.id<=7).map(m=>m.id).sort((a,b)=>a-b);
  assert.deepEqual(coreIds,[1,2,3,4,5,6,7]);
  discSets.add(res.movies.filter(m=>m.id>7).map(m=>m.id).sort((a,b)=>a-b).join(','));
 }
 assert.ok(discSets.size>1,'las 3 sugerencias rotadas deberían variar entre salas');
}finally{globalThis.fetch=originalFetch}
console.log('PASS: rotación híbrida 7+3 mantiene las 7 mejores y varía las 3 de descubrimiento.');

// watchLinks test: merges Watchmode direct links with TMDB logos, filters to selected/allowed platforms, rejects MovistarTV and wrong-host Paramount+ URLs.
globalThis.fetch=async url=>{
 const u=new URL(url);
 if(u.hostname==='api.themoviedb.org'&&u.pathname.endsWith('/watch/providers')){
  return Response.json({results:{CL:{link:'https://www.themoviedb.org/movie/550/watch?locale=CL',flatrate:[{provider_name:'MovistarTV',logo_path:'/movistar.png'},{provider_name:'Disney Plus',logo_path:'/disney.png'},{provider_name:'Netflix',logo_path:'/netflix.png'},{provider_name:'Paramount+ Amazon Channel',logo_path:'/paramount.png'}]}}});
 }
 if(u.hostname==='api.watchmode.com'&&u.pathname.endsWith('/search/')){
  return Response.json({title_results:[{id:999}]});
 }
 if(u.hostname==='api.watchmode.com'&&u.pathname.endsWith('/sources/')){
  return Response.json([
   {type:'sub',name:'Netflix',web_url:'https://www.netflix.com/title/26004747'},
   {type:'sub',name:'Disney+',web_url:'javascript:alert(1)'},
   {type:'sub',name:'Paramount+',web_url:'https://tv.apple.com/cl/show/bad-match'},
   {type:'sub',name:'Paramount+ Amazon Channel',web_url:'https://www.primevideo.com/detail/paramount-ok'},
   {type:'sub',name:'MovistarTV',web_url:'https://tv.movistar.cl/movie/550'},
   {type:'rent',name:'Apple TV',web_url:'https://tv.apple.com/cl/movie/fight-club'}
  ]);
 }
 throw Error('unexpected url '+url);
};
try{
 const wlState={chosen:{id:550,mediaType:'movie'},mediaType:'movie',watchRegion:'CL',providers:['netflix']};
 const withWm=await watchLinks(wlState,'mock-tmdb','mock-wm');
 assert.equal(withWm.hasDirect,true);
 assert.equal(withWm.directChecked,true);
 assert.equal(withWm.chosenId,'550');
 assert.equal(withWm.providers.length,1);
 assert.equal(withWm.providers[0].key,'netflix');
 assert.equal(withWm.providers[0].direct,true);
 assert.equal(withWm.providers[0].url,'https://www.netflix.com/title/26004747');
 assert.equal(withWm.providers[0].logo,'https://image.tmdb.org/t/p/w92/netflix.png');
 // All platforms: excludes MovistarTV, cleans Paramount+ and rejects tv.apple.com link for Paramount+
 const allState={chosen:{id:550,mediaType:'movie'},mediaType:'movie',watchRegion:'CL',providers:['all']};
 const allWm=await watchLinks(allState,'mock-tmdb','mock-wm');
 assert.ok(!allWm.providers.some(p=>p.name.toLowerCase().includes('movistar')));
 const pPlus=allWm.providers.find(p=>p.key==='paramount');
 assert.ok(pPlus);
 assert.equal(pPlus.name,'Paramount+');
 assert.equal(pPlus.url,'https://www.primevideo.com/detail/paramount-ok');
 // Ultra-saving: when room already has watchLinks persisted, zero network calls are made.
 const cachedFetch=globalThis.fetch;
 globalThis.fetch=async()=>{throw Error('no debería llamar a red si ya está guardado en la sala')};
 try{
  const reused=await watchLinks({...wlState,watchLinks:withWm},'mock-tmdb','mock-wm');
  assert.deepEqual(reused,withWm);
 }finally{globalThis.fetch=cachedFetch}
 const withoutWm=await watchLinks(wlState,'mock-tmdb',undefined);
 assert.equal(withoutWm.hasDirect,false);
 assert.equal(withoutWm.fallbackUrl,'https://www.themoviedb.org/movie/550/watch?locale=CL');
 assert.equal(withoutWm.providers.length,1);
}finally{globalThis.fetch=originalFetch}
console.log('PASS: watchLinks combina Watchmode + logos TMDB, filtra plataformas y bloquea links erróneos.');

// Tiebreak mini-vote test: unique winner, tie narrowing, privacy, and host-only start/cancel.
const tbRoom=crypto.randomUUID(),tbHost='1'.repeat(64),tbGuest='2'.repeat(64);
globalThis.fetch=async (url,req)=>{
 const u=new URL(url);assert.equal(u.hostname,'db.example');
 const id=u.searchParams.get('id')?.slice(3);const version=Number(u.searchParams.get('version')?.slice(3));
 if(req.method==='GET')return Response.json(rooms.has(id)?[structuredClone(rooms.get(id))]:[]);
 const body=JSON.parse(req.body);
 if(req.method==='POST'){const row={...body,version:1,expires_at:new Date(Date.now()+3600000).toISOString()};rooms.set(body.id,row);return Response.json([row])}
 if(req.method==='PATCH'){const row=rooms.get(id);if(row.version!==version)return Response.json([]);Object.assign(row,body);return Response.json([row])}
 throw Error('bad method');
};
async function tbReq(action,token,payload={},status=200){const r=await handler(new Request('https://api.example',{method:'POST',body:JSON.stringify({action,token,room:tbRoom,...payload})}));const body=await r.json();assert.equal(r.status,status,JSON.stringify(body));return body}
await tbReq('create',tbHost,{name:'A',duration:'120',mode:'group'});
await tbReq('join',tbGuest,{name:'B'});
await tbReq('confirm',tbHost,{prefs});
await tbReq('confirm',tbGuest,{prefs});
let tbS=await tbReq('advance',tbHost);
for(const m of tbS.movies)await tbReq('vote',tbHost,{movie:m.id,yes:true});
for(const m of tbS.movies)tbS=await tbReq('vote',tbGuest,{movie:m.id,yes:true});
assert.equal(tbS.phase,'results');assert.ok(tbS.matches.length>=3);
// Guest cannot start tiebreak
await tbReq('tiebreak_start',tbGuest,{},403);
// Host starts tiebreak, then cancels
tbS=await tbReq('tiebreak_start',tbHost);assert.equal(tbS.tiebreak.active,true);
tbS=await tbReq('tiebreak_cancel',tbHost);assert.equal(tbS.tiebreak,null);
// Tie scenario: host picks match[0], guest picks match[1] -> narrows to 2 finalists
tbS=await tbReq('tiebreak_start',tbHost);
const m0=tbS.matches[0].id,m1=tbS.matches[1].id;
await tbReq('tiebreak_vote',tbHost,{movie:m0});
const gView=await tbReq('state',tbGuest);
assert.equal(gView.tiebreak.votedCount,1);assert.equal(gView.tiebreak.myVote,null);
tbS=await tbReq('tiebreak_vote',tbGuest,{movie:m1});
assert.equal(tbS.tiebreak.active,false);assert.equal(tbS.tiebreak.tied,true);assert.equal(tbS.matches.length,2);
assert.equal(tbS.chosen,null);
// With 2 matches left, tiebreak can still run again (and UI promotes Al azar as primary)
tbS=await tbReq('tiebreak_start',tbHost);
assert.equal(tbS.tiebreak.active,true);
await tbReq('tiebreak_cancel',tbHost);
await tbReq('close',tbHost);
// Unique winner scenario
const tbRoom2=crypto.randomUUID();
async function tbReq2(action,token,payload={},status=200){const r=await handler(new Request('https://api.example',{method:'POST',body:JSON.stringify({action,token,room:tbRoom2,...payload})}));const body=await r.json();assert.equal(r.status,status,JSON.stringify(body));return body}
await tbReq2('create',tbHost,{name:'A',duration:'120',mode:'group'});
await tbReq2('join',tbGuest,{name:'B'});
await tbReq2('confirm',tbHost,{prefs});
await tbReq2('confirm',tbGuest,{prefs});
let tbS2=await tbReq2('advance',tbHost);
for(const m of tbS2.movies)await tbReq2('vote',tbHost,{movie:m.id,yes:true});
for(const m of tbS2.movies)tbS2=await tbReq2('vote',tbGuest,{movie:m.id,yes:true});
tbS2=await tbReq2('tiebreak_start',tbHost);
const winId=tbS2.matches[0].id;
await tbReq2('tiebreak_vote',tbHost,{movie:winId});
tbS2=await tbReq2('tiebreak_vote',tbGuest,{movie:winId});
assert.equal(tbS2.tiebreak.active,false);assert.equal(tbS2.tiebreak.tied,false);assert.equal(tbS2.tiebreak.unanimous,true);assert.equal(tbS2.tiebreak.winnerVotes,2);assert.equal(tbS2.tiebreak.winnerTotal,2);assert.equal(tbS2.chosen.id,winId);assert.equal(tbS2.phase,'final');
await tbReq2('close',tbHost);
console.log('PASS: desempate votando (privacidad, cancelar, empate a 2 y ganador único).');

// Majority fallback test (group of 3, no 100% match -> 2 of 3 majority available -> use_majority enables tiebreak/draw).
const mjRoom=crypto.randomUUID(),mjH='3'.repeat(64),mjG1='4'.repeat(64),mjG2='5'.repeat(64);
async function mjReq(action,token,payload={},status=200){const r=await handler(new Request('https://api.example',{method:'POST',body:JSON.stringify({action,token,room:mjRoom,...payload})}));const body=await r.json();assert.equal(r.status,status,JSON.stringify(body));return body}
await mjReq('create',mjH,{name:'H',duration:'120',mode:'group'});
await mjReq('join',mjG1,{name:'G1'});
await mjReq('join',mjG2,{name:'G2'});
await mjReq('confirm',mjH,{prefs});
await mjReq('confirm',mjG1,{prefs});
await mjReq('confirm',mjG2,{prefs});
let mjS=await mjReq('advance',mjH);
// First 3 movies get 2 of 3 yes votes (no 3/3 match); rest get 0 yes votes.
for(const [i,m] of mjS.movies.entries()){
 await mjReq('vote',mjH,{movie:m.id,yes:i<3});
 await mjReq('vote',mjG1,{movie:m.id,yes:i<3});
 mjS=await mjReq('vote',mjG2,{movie:m.id,yes:false});
}
assert.equal(mjS.phase,'results');assert.equal(mjS.matches.length,0);
assert.deepEqual(mjS.majority,{count:2,total:3,optionsCount:3});
await mjReq('use_majority',mjG1,{},403);
mjS=await mjReq('use_majority',mjH);
assert.equal(mjS.matches.length,3);
assert.deepEqual(mjS.majorityUsed,{count:2,total:3});
assert.equal(mjS.majority,null);
// Can seamlessly start tiebreak on the 3 majority options
mjS=await mjReq('tiebreak_start',mjH);
assert.equal(mjS.tiebreak.active,true);
await mjReq('close',mjH);
console.log('PASS: mayoría en grupos de 3+ (sin 100% -> 2 de 3 -> uso por anfitrión y conexión con desempate).');
