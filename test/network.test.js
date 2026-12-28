'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {io:connect}=require('socket.io-client'),{createServer}=require('../server');
function ask(s,event,data={}){return new Promise((resolve,reject)=>s.timeout(2500).emit(event,data,(err,res)=>err?reject(err):resolve(res)));}
function waitFor(fn,timeout=5000){return new Promise((resolve,reject)=>{const start=Date.now();const t=setInterval(()=>{if(fn()){clearInterval(t);resolve();}else if(Date.now()-start>timeout){clearInterval(t);reject(Error('Timed out'));}},20);});}
test('two independent clients, bot lobby, authorization, synchronized turns, reconnect',async t=>{
 const {server,io,rooms}=createServer({botDelay:20,rng:()=>.3});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port;
 const clients=[];
 t.after(async()=>{clients.forEach(s=>s.disconnect());await new Promise(resolve=>io.close(resolve));});
 async function client(){const s=connect(url,{forceNew:true,reconnection:false});clients.push(s);await new Promise((resolve,reject)=>{s.on('connect',resolve);s.on('connect_error',reject);});return s;}
 const a=await client(),b=await client();let v1,v2;
 a.on('room-update',v=>v1=v);b.on('room-update',v=>v2=v);
 const host=await ask(a,'create-room',{name:'A'});assert.ok(host.ok);
 assert.equal((await ask(a,'set-ai-count',{count:2})).ok,true);
 const joined=await ask(b,'join-room',{code:host.code,name:'B'});assert.ok(joined.ok);
 assert.equal((await ask(b,'set-ai-count',{count:0})).ok,false);
 await waitFor(()=>v1?.players.length===4&&v2?.players.length===4);
 assert.equal(JSON.stringify(v1),JSON.stringify(v2));assert.ok(v1.players.every(p=>!('token' in p)));
 assert.equal((await ask(a,'set-ai-count',{count:1})).ok,true);
 assert.equal((await ask(a,'start-game')).ok,true);
 await waitFor(()=>v1?.phase==='reinforce'&&v2?.phase==='reinforce');
 const own=v1.territories.find(p=>p.owner===host.playerId);
 assert.equal((await ask(b,'reinforce',{territoryId:own.id,count:1})).ok,false);
 assert.equal((await ask(a,'reinforce',{territoryId:own.id,count:v1.remaining})).ok,true);
 assert.equal((await ask(a,'end-phase')).ok,true);assert.equal((await ask(a,'end-phase')).ok,true);
 await waitFor(()=>v2?.players[v2.turn].id===joined.playerId);
 const bOwn=v2.territories.find(p=>p.owner===joined.playerId);
 assert.equal((await ask(b,'reinforce',{territoryId:bOwn.id,count:v2.remaining})).ok,true);
 assert.equal((await ask(b,'end-phase')).ok,true);assert.equal((await ask(b,'end-phase')).ok,true);
 await waitFor(()=>v1?.round>=2&&v1.players[v1.turn].id===host.playerId);
 b.disconnect();await waitFor(()=>!v1.players.find(p=>p.id===joined.playerId).connected);
 const c=await client();let v3;c.on('room-update',v=>v3=v);
 assert.equal((await ask(c,'resume-room',{...joined,token:'wrong'})).ok,false);
 assert.equal((await ask(c,'resume-room',joined)).ok,true);
 await waitFor(()=>v3?.players.find(p=>p.id===joined.playerId).connected);
 assert.equal(JSON.stringify(v1),JSON.stringify(v3));
 assert.equal(rooms.size,1);
});
test('10 actual client connections can join and receive the same game state',async t=>{
 const {server,io}=createServer({rng:()=>.6});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port;
 const clients=[],views=[];
 t.after(async()=>{clients.forEach(s=>s.disconnect());await new Promise(resolve=>io.close(resolve));});
 for(let i=0;i<11;i++){
  const s=connect(url,{forceNew:true,reconnection:false});clients.push(s);
  s.on('room-update',v=>views[i]=v);
  await new Promise((resolve,reject)=>{s.on('connect',resolve);s.on('connect_error',reject);});
 }
 const host=await ask(clients[0],'create-room',{name:'Host'});
 assert.ok(host.ok);
 for(let i=1;i<10;i++)assert.ok((await ask(clients[i],'join-room',{code:host.code,name:'P'+i})).ok);
 assert.equal((await ask(clients[10],'join-room',{code:host.code,name:'Extra'})).ok,false);
 assert.ok((await ask(clients[0],'start-game')).ok);
 await waitFor(()=>Array.from({length:10},(_,i)=>views[i]?.status==='playing').every(Boolean));
 const target=JSON.stringify(views[0]);
 assert.ok(views.slice(0,10).every(v=>JSON.stringify(v)===target));
 assert.ok(views[0].players.every(p=>p.territoryCount===3));
});
