import assert from 'node:assert/strict';
import {handler} from '../supabase/functions/room/index.js';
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
const prefs={want:['Acción','Aventura','Comedia','Romance'],avoid:['Terror','Documental','Bélica'],year:1980};
await req('create',host,{name:'Rodrigo',duration:'120'});await req('join',guest,{name:'Mariel'});await req('join',pending,{name:'Pendiente'});
await req('confirm',host,{prefs});await req('confirm',host,{prefs},409);
await req('confirm',guest,{prefs:{...prefs,want:['Comedia','Romance','Fantasía','Aventura'],avoid:['Terror','Crimen','Ciencia ficción']}});
await req('advance',guest,{},403);let s=await req('advance',host);assert.equal(s.people.length,2);assert.ok(s.movies.length>2);assert.equal(s.source,'demo');
await req('state',pending,{},403);await req('join','d'.repeat(64),{name:'Otro'},409);assert.ok(!JSON.stringify(s).includes('key'));
const movies=s.movies;for(const movie of movies)await req('vote',host,{movie:movie.id,yes:true});s=await req('state',guest);assert.deepEqual(s.me.votes,{});assert.deepEqual(s.matches,[]);
for(const [i,movie] of movies.entries())s=await req('vote',guest,{movie:movie.id,yes:i%2===0});
assert.equal(s.phase,'results');assert.equal(s.matches.length,Math.ceil(movies.length/2));await req('draw',guest,{},403);const first=await req('draw',host);const second=await req('draw',host);assert.notEqual(first.chosen.id,second.chosen.id);s=await req('final',host);assert.equal(s.phase,'final');assert.equal((await req('state',guest)).chosen.id,s.chosen.id);
await req('close',host);await req('state',guest,{},404);
console.log('PASS: sala, exclusión, confirmaciones, privacidad, votos, sorteo y cierre (BD simulada).');
