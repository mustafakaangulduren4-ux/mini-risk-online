'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {io:connect}=require('socket.io-client'),{createServer}=require('../server');
const ask=(s,event,data={})=>new Promise((resolve,reject)=>s.timeout(2500).emit(event,data,(err,res)=>err?reject(err):resolve(res)));
function waitFor(fn,timeout=7000){return new Promise((resolve,reject)=>{const start=Date.now();const t=setInterval(()=>{if(fn()){clearInterval(t);resolve();}else if(Date.now()-start>timeout){clearInterval(t);reject(Error('Timed out'));}},10);});}
async function setup(t,opts={}){
 const kit=createServer(opts),{server,io}=kit;await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port,clients=[];
 t.after(async()=>{clients.forEach(s=>s.disconnect());await new Promise(resolve=>io.close(resolve));});
 async function client(){const s=connect(url,{forceNew:true,reconnection:false});clients.push(s);await new Promise((resolve,reject)=>{s.on('connect',resolve);s.on('connect_error',reject);});return s;}
 return {...kit,client};
}
test('host-only settings, synchronized animation, lock rejection, bot sequence and reconnect',async t=>{
 const {client}=await setup(t,{botDelay:15,paceScale:.025,rng:()=>.3});
 const a=await client(),b=await client();let v1,v2;const seen=[];
 a.on('room-update',v=>{if(v.activity&&!seen.some(e=>e.id===v.activity.id))seen.push(v.activity);v1=v;});b.on('room-update',v=>v2=v);
 const host=await ask(a,'create-room',{name:'A',mapId:'germany'});assert.ok(host.ok);
 assert.ok((await ask(a,'set-map',{mapId:'usa'})).ok);assert.equal((await ask(a,'set-rules',{mode:'matched'})).ok,false);assert.ok((await ask(a,'set-rules',{mode:'classic',pace:'normal'})).ok);assert.ok((await ask(a,'set-ai-count',{count:2})).ok);
 const joined=await ask(b,'join-room',{code:host.code,name:'B'});assert.ok(joined.ok);
 assert.equal((await ask(b,'set-rules',{mode:'matched'})).ok,false);assert.equal((await ask(b,'set-map',{mapId:'germany'})).ok,false);
 assert.equal((await ask(b,'set-difficulty',{difficulty:'hard'})).ok,false);
 assert.ok((await ask(a,'set-ai-count',{count:1})).ok);assert.ok((await ask(a,'set-difficulty',{difficulty:'hard'})).ok);
 await waitFor(()=>v1?.players.length===3&&v2?.players.length===3&&v1?.players[2].difficulty==='hard');assert.equal(v2.mapId,'usa');assert.equal(v2.mode,'classic');
 assert.ok((await ask(a,'start-game')).ok);await waitFor(()=>v1?.status==='playing'&&v2?.status==='playing');
 assert.equal(v1.territories.length,111);assert.ok(v1.players.every(p=>!('token' in p)));
 const own=v1.territories.find(p=>p.owner===host.playerId);
 assert.equal((await ask(a,'reinforce',{territoryId:own.id,count:1})).ok,false);
 await waitFor(()=>v1.busyMs===0);
 assert.equal((await ask(b,'reinforce',{territoryId:own.id,count:1})).ok,false);
 assert.ok((await ask(a,'reinforce',{territoryId:own.id,count:v1.remaining})).ok);await waitFor(()=>v1.phase==='attack'&&v1.busyMs===0);
 assert.ok((await ask(a,'end-phase')).ok);await waitFor(()=>v1.phase==='fortify'&&v1.busyMs===0);
 assert.ok((await ask(a,'end-phase')).ok);await waitFor(()=>v1.players[v1.turn].id===joined.playerId&&v1.busyMs===0);
 const bOwn=v2.territories.find(p=>p.owner===joined.playerId);assert.ok((await ask(b,'reinforce',{territoryId:bOwn.id,count:v2.remaining})).ok);
 await waitFor(()=>v2.phase==='attack'&&v2.busyMs===0);assert.ok((await ask(b,'end-phase')).ok);
 await waitFor(()=>v2.phase==='fortify'&&v2.busyMs===0);assert.ok((await ask(b,'end-phase')).ok);
 await waitFor(()=>v1.round>=2&&v1.players[v1.turn].id===host.playerId&&v1.busyMs===0);
 assert.ok(seen.some(e=>e.isBot&&e.kind==='reinforce'));assert.ok(seen.some(e=>e.isBot&&e.kind==='attack'));assert.ok(seen.some(e=>e.isBot&&e.kind==='phase'));
 b.disconnect();await waitFor(()=>!v1.players.find(p=>p.id===joined.playerId).connected);
 const c=await client();let v3;c.on('room-update',v=>v3=v);
 assert.equal((await ask(c,'resume-room',{...joined,token:'wrong'})).ok,false);assert.ok((await ask(c,'resume-room',joined)).ok);
 await waitFor(()=>v3?.players.find(p=>p.id===joined.playerId).connected);assert.equal(JSON.stringify(v1),JSON.stringify(v3));
});
test('10 distinct connections on USA map, extra client rejected',async t=>{
 const {client}=await setup(t,{paceScale:0,rng:()=>.6});const cs=[],views=[];
 for(let i=0;i<11;i++){const s=await client();cs.push(s);s.on('room-update',v=>views[i]=v);}
 const host=await ask(cs[0],'create-room',{name:'Host',mapId:'usa'});assert.ok(host.ok);
 for(let i=1;i<10;i++)assert.ok((await ask(cs[i],'join-room',{code:host.code,name:'P'+i})).ok);
 assert.equal((await ask(cs[10],'join-room',{code:host.code,name:'Extra'})).ok,false);assert.ok((await ask(cs[0],'start-game')).ok);
 await waitFor(()=>Array.from({length:10},(_,i)=>views[i]?.status==='playing').every(Boolean));assert.ok(views.slice(0,10).every(v=>JSON.stringify(v)===JSON.stringify(views[0])));assert.equal(views[0].territories.length,111);assert.ok(views[0].players.every(p=>p.territoryCount===3&&p.troops===6));assert.equal(views[0].neutralCount,81);
});

test('quick attack is server-authoritative, synchronized, and locked during animation',async t=>{
 let rolls=[];const {client}=await setup(t,{paceScale:.03,rng:()=>rolls.shift()??.3});const a=await client(),b=await client();let va,vb;a.on('room-update',r=>va=r);b.on('room-update',r=>vb=r);
 const host=await ask(a,'create-room',{name:'A',mapId:'europe'});assert.ok(host.ok);const joined=await ask(b,'join-room',{code:host.code,name:'B'});assert.ok(joined.ok);assert.ok((await ask(a,'start-game')).ok);
 await waitFor(()=>va?.status==='playing'&&va.busyMs===0);
 const src=va.territories.find(x=>x.owner===host.playerId&&x.neighbors.some(n=>va.territories[n].owner!==host.playerId)),dst=va.territories[src.neighbors.find(n=>va.territories[n].owner!==host.playerId)];
 assert.ok((await ask(a,'reinforce',{territoryId:src.id,count:va.remaining})).ok);
 await waitFor(()=>va.phase==='attack'&&va.busyMs===0);
 assert.equal((await ask(b,'quick-attack',{from:src.id,to:dst.id})).ok,false);
 rolls=[.99,.99,.99,0,0];assert.ok((await ask(a,'quick-attack',{from:src.id,to:dst.id})).ok);
 await waitFor(()=>va?.activity?.quick&&vb?.activity?.quick);assert.equal(va.activity.captured,true);assert.equal(va.activity.defenderLost,2);assert.equal(va.activity.rounds,1);assert.equal(va.territories[dst.id].owner,host.playerId);assert.deepEqual(va.activity,vb.activity);
 assert.equal((await ask(a,'end-phase')).ok,false);
 await waitFor(()=>va.busyMs===0);if(va.occupation)assert.ok((await ask(a,'occupy',{count:0})).ok);
});

test('developer mode authorizes only the host and synchronizes audited commands',async t=>{
 const {client,rooms}=await setup(t,{paceScale:.02,rng:()=>.2});
 const a=await client(),b=await client();let va,vb;a.on('room-update',r=>va=r);b.on('room-update',r=>vb=r);
 const h=await ask(a,'create-room',{name:'Host'}),j=await ask(b,'join-room',{code:h.code,name:'Guest'});assert.ok(h.ok&&j.ok);
 assert.equal((await ask(b,'set-dev-mode',{enabled:true})).ok,false);
 assert.equal((await ask(a,'dev-command',{command:'/asker 100',territoryId:0})).ok,false);
 assert.ok((await ask(a,'set-dev-mode',{enabled:true})).ok);await waitFor(()=>va?.devMode&&vb?.devMode);
 assert.ok((await ask(a,'start-game')).ok);await waitFor(()=>va?.status==='playing'&&va.busyMs===0);
 assert.equal((await ask(a,'set-dev-mode',{enabled:false})).ok,false);
 const own=va.territories.find(x=>x.owner===h.playerId),old=own.troops,enemy=va.territories.find(x=>x.owner!==h.playerId);
 assert.equal((await ask(b,'dev-command',{command:'/asker 100',territoryId:own.id,playerId:h.playerId})).ok,false);
 assert.equal((await ask(b,'dev-command',{command:'/pasifbot'})).ok,false);
 assert.equal((await ask(a,'dev-command',{command:'/asker 1001',territoryId:own.id})).ok,false);
 assert.equal((await ask(a,'dev-command',{command:'/asker 100',territoryId:enemy.id})).ok,false);
 assert.ok((await ask(a,'dev-command',{command:'/asker 100',territoryId:own.id})).ok);
 await waitFor(()=>va.territories[own.id].troops===old+100&&vb.territories[own.id].troops===old+100&&va.busyMs===0);
 assert.ok(vb.log.some(x=>x.includes('[TEST] Host')));
 assert.ok((await ask(a,'dev-command',{command:'/fethet 10',territoryId:enemy.id})).ok);await waitFor(()=>vb.territories[enemy.id].owner===h.playerId&&va.busyMs===0);
 assert.equal(vb.territories[enemy.id].troops,10);
 a.disconnect();await waitFor(()=>vb.hostId===j.playerId);
 const c=await client();assert.ok((await ask(c,'resume-room',h)).ok);
 assert.equal((await ask(c,'dev-command',{command:'/asker 1',territoryId:own.id})).ok,false);
 const bOwn=vb.territories.find(x=>x.owner===j.playerId);assert.ok((await ask(b,'dev-command',{command:'/asker 1',territoryId:bOwn.id})).ok);
 assert.equal(rooms.get(h.code).hostId,j.playerId);
});
test('normal matches reject even host developer commands and late mode activation',async t=>{
 const {client}=await setup(t,{paceScale:0,rng:()=>.2});const a=await client(),b=await client();let v;a.on('room-update',r=>v=r);
 const h=await ask(a,'create-room',{name:'Host'});assert.ok((await ask(b,'join-room',{code:h.code,name:'Guest'})).ok);assert.ok((await ask(a,'start-game')).ok);await waitFor(()=>v?.status==='playing');
 assert.equal(v.devMode,false);assert.equal((await ask(a,'set-dev-mode',{enabled:true})).ok,false);const own=v.territories.find(x=>x.owner===h.playerId);
 assert.equal((await ask(a,'dev-command',{command:'/asker 100',territoryId:own.id})).ok,false);
 assert.equal((await ask(a,'dev-command',{command:'/pasifbot'})).ok,false);assert.equal(v.botsPaused,false);
});
test('pause command stops scheduled bot actions, resume allows them',async t=>{
 const {client}=await setup(t,{paceScale:.04,botDelay:100,rng:()=>.2});const a=await client();let v;a.on('room-update',r=>v=r);
 const h=await ask(a,'create-room',{name:'Host'});assert.ok((await ask(a,'set-ai-count',{count:1})).ok);assert.ok((await ask(a,'set-dev-mode',{enabled:true})).ok);assert.ok((await ask(a,'start-game')).ok);
 assert.ok((await ask(a,'dev-command',{command:'/pasifbot'})).ok);await waitFor(()=>v?.botsPaused&&v.busyMs===0);if(!v.players[v.turn].isAI){assert.ok((await ask(a,'dev-command',{command:'/turbitir'})).ok);await waitFor(()=>v.players[v.turn].isAI&&v.busyMs===0);}
 const seq=v.sequence;await new Promise(r=>setTimeout(r,350));assert.equal(v.sequence,seq);
 assert.ok((await ask(a,'dev-command',{command:'/aktifbot'})).ok);await waitFor(()=>v.sequence>seq);
});
