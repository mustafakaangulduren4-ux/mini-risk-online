'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),G=require('../game');
function setup(n=2,map='germany',mode='classic'){const a=G.player('A'),b=G.player('B'),r=G.newRoom('TEST',a,map,mode);G.addHuman(r,b);G.setBots(r,n-2);G.begin(r,()=>.5);r.turn=r.firstSeat=0;r.openingPending=r.players.map(p=>p.id);r.income=G.projectedIncome(r,a.id);r.openingPending=r.openingPending.filter(id=>id!==a.id);r.remaining=r.income.total;return {r,a,b};}
const sequence=(...values)=>()=>values.shift()??.5;
function assign(r,a,b){r.territories.forEach(t=>{t.owner=b.id;t.troops=2;});}
test('maps have 50/111/32 symmetric, connected game territories, all resource and zone definitions valid',()=>{
 for(const [map,number] of [['germany',50],['usa',111],['europe',32]]){
  const def=G.MAPS[map];assert.equal(def.territories.length,number);assert.equal(def.zones.length,{germany:16,usa:50,europe:8}[map]);assert.ok(def.zones.every(z=>z.paths.length&&z.territories.length&&z.bonus>0));
  const reached=new Set([0]),queue=[0];for(const i of queue)for(const n of def.territories[i].neighbors)if(!reached.has(n)){reached.add(n);queue.push(n);}assert.equal(reached.size,number);
  for(const t of def.territories){assert.ok(t.paths.length);assert.ok(G.RESOURCES[t.resource]);assert.equal(def.zones.filter(z=>z.territories.includes(t.id)).length,1);for(const x of t.neighbors)assert.ok(def.territories[x].neighbors.includes(t.id));}
  for(let n=2;n<=10;n++){const {r}=setup(n,map),sizes=r.players.map(p=>G.owned(r,p.id).length);assert.ok(Math.min(...sizes)>=1);assert.equal(Math.max(...sizes),Math.min(...sizes));assert.equal(sizes[0],Math.floor(32/n));assert.ok(r.territories.every(t=>t.troops===2));}
 }
});
test('resource diversity and whole-zone bonus apply next turn; one resource repeated does not compound',()=>{
 const {r,a,b}=setup();assign(r,a,b);const z=G.MAPS.germany.zones.find(z=>z.territories.length>=3);for(const i of z.territories)r.territories[i].owner=a.id;
 const inc=G.income(r,a.id);assert.equal(inc.base,Math.max(3,Math.floor(z.territories.length/3)));assert.equal(inc.zoneBonus,z.bonus);assert.equal(inc.resourceBonus,Math.floor(new Set(z.territories.map(i=>r.territories[i].resource)).size/3));assert.equal(inc.total,inc.base+inc.zoneBonus+inc.resourceBonus);
 const current=r.remaining;r.territories[z.territories[0]].owner=b.id;assert.equal(G.income(r,a.id).zoneBonus,0);assert.equal(r.remaining,current);
 r.phase='fortify';G.advance(r,a.id);r.phase='fortify';G.advance(r,b.id);assert.equal(r.remaining,G.income(r,a.id).total);assert.equal(r.activity.kind,'turn');
});
test('6,5,2 vs 5,4 causes two defender losses, spare die unused, capture only after last defender',()=>{
 const {r,a,b}=setup(2,'germany','classic');assign(r,a,b);const src=r.territories[0],dst=r.territories[src.neighbors[0]];
 src.owner=a.id;src.troops=8;dst.owner=b.id;dst.troops=3;r.phase='attack';
 const result=G.attack(r,a.id,src.id,dst.id,3,sequence(.99,.7,.2,.7,.55));
 assert.deepEqual(result.attackDice,[6,5,2]);assert.deepEqual(result.defenseDice,[5,4]);assert.equal(result.defenderLost,2);assert.equal(result.attackerLost,0);assert.equal(result.rounds,1);assert.equal(dst.troops,1);assert.equal(result.captured,false);assert.equal(src.troops,8);assert.equal(r.activity.kind,'attack');
 const final=G.attack(r,a.id,src.id,dst.id,1,sequence(.99,0));assert.equal(final.captured,true);assert.equal(dst.owner,a.id);assert.equal(dst.troops,1);assert.equal(src.troops,7);assert.equal(final.moved,1);
});
test('ties favor defenders; one, two, three dice allowed; invalid attack rejected',()=>{
 const {r,a,b}=setup();assign(r,a,b);const src=r.territories[0],d=r.territories[src.neighbors[0]];
 src.owner=a.id;src.troops=8;d.troops=5;r.phase='attack';
 assert.throws(()=>G.attack(r,a.id,src.id,d.id,4));assert.throws(()=>G.attack(r,b.id,src.id,d.id,1));assert.throws(()=>G.attack(r,a.id,src.id,src.id,1));
 const before=src.troops;let res=G.attack(r,a.id,src.id,d.id,2,()=>.5);assert.equal(res.attackerLost,2);assert.equal(d.troops,5);assert.equal(src.troops,before-2);
 res=G.attack(r,a.id,src.id,d.id,1,()=>.99);assert.equal(res.attackerLost,1);
});
test('capture completes economic zone and unlocks future bonus while current budget stays zero',()=>{
 const {r,a,b}=setup();assign(r,a,b);
 const zone=G.MAPS.germany.zones.find(z=>z.territories.length>=2&&z.territories.some(i=>r.territories[i].neighbors.some(n=>z.territories.includes(n)))),target=zone.territories.find(i=>r.territories[i].neighbors.some(n=>zone.territories.includes(n)));
 for(const i of zone.territories)r.territories[i].owner=a.id;
 r.territories[target].owner=b.id;r.territories[target].troops=1;const src=r.territories[r.territories[target].neighbors.find(i=>zone.territories.includes(i))];src.troops=6;r.phase='attack';r.remaining=0;
 const res=G.attack(r,a.id,src.id,target,3,sequence(.99,.99,.99,0));
 assert.equal(res.captured,true);assert.equal(res.earnedZones[0].id,zone.id);assert.equal(G.income(r,a.id).zoneBonus,zone.bonus);assert.equal(r.remaining,0);assert.ok(r.occupation);assert.throws(()=>G.advance(r,a.id));assert.throws(()=>G.occupy(r,a.id,99));const extra=r.occupation.maxExtra;G.occupy(r,a.id,extra);assert.equal(src.troops,1);assert.equal(r.occupation,null);assert.equal(r.activity.kind,'occupy');
});
test('reinforce, phase, move and turn each emit separate activity; eliminated players skipped',()=>{
 const {r,a,b}=setup(3);const c=r.players[2];assign(r,a,c);const src=r.territories[0],dst=r.territories[src.neighbors[0]];src.owner=dst.owner=a.id;src.troops=5;
 const n=r.sequence;assert.throws(()=>G.advance(r,a.id));G.reinforce(r,a.id,src.id,r.remaining);assert.equal(r.phase,'attack');assert.equal(r.activity.kind,'reinforce');assert.equal(r.sequence,n+1);
 G.advance(r,a.id);assert.equal(r.activity.kind,'phase');assert.equal(r.phase,'fortify');G.move(r,a.id,src.id,dst.id,2);assert.equal(r.activity.kind,'move');assert.throws(()=>G.move(r,a.id,src.id,dst.id,1));G.advance(r,a.id);
 assert.equal(r.players[r.turn].id,c.id);assert.equal(r.activity.kind,'turn');assert.equal(r.phase,'reinforce');
});
test('win condition and conquest troop invariant',()=>{
 const {r,a,b}=setup();r.territories.forEach(t=>{t.owner=a.id;t.troops=2;});const src=r.territories[0],d=r.territories[src.neighbors[0]];src.troops=8;d.troops=1;d.owner=b.id;r.phase='attack';
 G.attack(r,a.id,src.id,d.id,3,sequence(.99,.99,.99,0));assert.equal(r.status,'finished');assert.equal(r.winner,a.id);assert.equal(src.troops,5);assert.equal(d.troops,3);
});
test('lobby map, zero/nine bots, per-bot difficulty and all AI difficulties preserve rules',()=>{
 for(const difficulty of G.DIFFICULTIES){
  const a=G.player('A'),r=G.newRoom('ROOM',a);G.setMap(r,'usa');G.setDifficulty(r,difficulty);G.setBots(r,9);assert.equal(r.players[9].difficulty,difficulty);G.setBots(r,0);assert.equal(r.players.length,1);G.setBots(r,3);G.setDifficulty(r,'hard',r.players[1].id);assert.equal(r.players[1].difficulty,'hard');G.begin(r);
  assert.throws(()=>G.setDifficulty(r,'easy'));assert.throws(()=>G.setMap(r,'germany'));
  for(let i=0;i<600&&r.status==='playing';i++){const seq=r.sequence;G.aiStep(r);assert.equal(r.sequence,seq+1);assert.ok(r.territories.every(t=>Number.isSafeInteger(t.troops)&&t.troops>=1));assert.ok(r.remaining>=0);}
 }
});

test('classic-only exact dice distributions, and monotonic conquest odds',()=>{
 const C=G.COMBAT;
 for(let a=1;a<=3;a++)for(let d=1;d<=2;d++){const row=C.distribution(a,d);assert.equal(row.reduce((s,x)=>s+x.count,0),6**(a+d));assert.ok(row.every(x=>x.attackerLost+x.defenderLost===Math.min(a,d)));}
 assert.deepEqual(C.distribution(3,2).map(x=>x.count),[2890,2611,2275]);
 assert.deepEqual(C.distribution(1,1).map(x=>x.count),[15,21]);
 assert.equal(C.defenderDice('classic',1,5),2);assert.equal(C.defenderDice('classic',3,1),1);
 assert.throws(()=>C.defenderDice('matched',3,5));assert.throws(()=>C.distribution(3,3));
 assert.ok(Math.abs(C.conquestOdds(11,5).probability-.9162835486754316)<1e-12);
 for(let d=1;d<=9;d++)for(let a=2;a<13;a++)assert.ok(C.conquestOdds(a+1,d).probability>=C.conquestOdds(a,d).probability-1e-12);
 assert.equal(C.conquestOdds(1,5).probability,0);assert.equal(C.conquestOdds(4,0).probability,1);
 const {r}=setup();assert.equal(r.mode,'classic');assert.throws(()=>G.newRoom('CODE',G.player('x'),'germany','matched')); 
});
test('full campaign resolves repeated classic rolls, preserves total troops, and enforces occupation',()=>{
 const {r,a,b}=setup();assign(r,a,b);const src=r.territories[0],dst=r.territories[src.neighbors[0]];src.owner=a.id;src.troops=9;dst.troops=5;r.phase='attack';r.remaining=0;
 // each of the first two rounds: three 6s vs two 1s. Last round: three 6s vs one 1.
 const x=G.quickAttack(r,a.id,src.id,dst.id,sequence(.99,.99,.99,0,0,.99,.99,.99,0,0,.99,.99,.99,0));
 assert.equal(x.rounds,3);assert.equal(x.defenderLost,5);assert.equal(x.attackerLost,0);assert.equal(x.captured,true);assert.equal(x.quick,true);assert.equal(dst.owner,a.id);assert.equal(dst.troops,3);assert.equal(src.troops,6);
 assert.throws(()=>G.quickAttack(r,a.id,src.id,dst.id));G.occupy(r,a.id,r.occupation.maxExtra);assert.equal(src.troops,1);assert.equal(dst.troops,8);
});
test('failed full campaign leaves one garrison and does not transfer defender ownership',()=>{
 const {r,a,b}=setup();assign(r,a,b);const src=r.territories[0],dst=r.territories[src.neighbors[0]];src.owner=a.id;src.troops=9;dst.troops=5;r.phase='attack';
 assert.throws(()=>G.quickAttack(r,b.id,src.id,dst.id));
 const x=G.quickAttack(r,a.id,src.id,dst.id,()=>.5);
 assert.equal(x.captured,false);assert.equal(x.attackerLost,8);assert.equal(x.defenderLost,0);assert.equal(src.troops,1);assert.equal(dst.owner,b.id);assert.equal(dst.troops,5);
});
test('sampled complete battles agree with exact published classic maths',()=>{
 let state=0x913b3827;const rng=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
 const C=G.COMBAT,n=25000;
 for(const source of [3,6,11,16]){
  let wins=0;for(let i=0;i<n;i++)if(C.campaign(source,5,rng).defenderLost===5)wins++;
  assert.ok(Math.abs(wins/n-C.conquestOdds(source,5).probability)<.015,source+' troops');
 }
});
test('all fifty US states, all sixteen German states, real grouped districts and coastal resources',()=>{
 const de=G.MAPS.germany,us=G.MAPS.usa;assert.ok(us.zones.some(z=>z.id==='AK'));assert.ok(us.zones.some(z=>z.id==='HI'));assert.ok(us.zones.some(z=>z.id==='TX'));assert.equal(de.territories.flatMap(t=>t.districts).length,401);assert.ok(us.territories.flatMap(t=>t.districts).length>3000);
 assert.ok(de.territories.every(t=>t.resourceReason&&t.districts.length));assert.ok(us.territories.every(t=>t.resourceReason&&t.districts.length));
});

test('all maps and 2–10 players receive identical regions, army, opening bonus, resource diversity, and no automatic zone conquests',()=>{
 const ranges=[.013,.18,.39,.53,.81,.97];
 for(let n=2;n<=10;n++)for(const seed of ranges){
  let baseline=null;
  for(const map of Object.keys(G.MAPS)){
   const a=G.player('Host'),r=G.newRoom('BAL',a,map);G.setBots(r,n-1);G.begin(r,()=>seed);const p=r.startBalance;
   const stats=r.players.map(player=>({territories:G.owned(r,player.id).length,troops:G.owned(r,player.id).reduce((s,t)=>s+t.troops,0),income:G.income(r,player.id),first:G.projectedIncome(r,player.id)}));
   for(const s of stats){assert.equal(s.territories,p.perPlayer);assert.equal(s.troops,p.troops);assert.equal(s.income.zoneBonus,0);assert.equal(s.income.resourceBonus,p.resourceBonus);assert.equal(s.income.resources.length,p.diversity);assert.equal(s.first.total,p.opening);}
   assert.equal(G.owned(r,null).length,p.neutral);assert.ok(G.owned(r,null).every(t=>t.troops===2));assert.equal(r.remaining,p.opening);
   const shared=[p.perPlayer,p.troops,p.opening,p.diversity];if(baseline)assert.deepEqual(shared,baseline);else baseline=shared;
  }
 }
});
test('neutral capture is valid, grants resources, never eliminates a phantom player, and does not award neutral income',()=>{
 const {r,a,b}=setup();const src=r.territories[0],dst=r.territories[src.neighbors[0]];
 assign(r,a,b);src.owner=a.id;src.troops=9;dst.owner=null;dst.troops=2;r.phase='attack';
 const x=G.quickAttack(r,a.id,src.id,dst.id,sequence(.99,.99,.99,0,0));
 assert.equal(x.captured,true);assert.equal(x.defenderName,'Tarafsız');assert.equal(x.defenderId,null);assert.equal(x.eliminated,false);assert.equal(dst.owner,a.id);assert.equal(G.income(r,null).total,0);assert.equal(r.status,'playing');
});
test('neutral territories must be conquered before game ends',()=>{
 const {r,a,b}=setup();r.territories.forEach(t=>{t.owner=a.id;t.troops=2;});const src=r.territories[0],dst=r.territories[src.neighbors[0]];const neutral=r.territories.find(t=>t.id!==src.id&&t.id!==dst.id);src.troops=8;dst.owner=b.id;neutral.owner=null;r.phase='attack';
 const x=G.quickAttack(r,a.id,src.id,dst.id,sequence(.99,.99,.99,0,0));assert.equal(x.eliminated,true);assert.equal(r.status,'playing');
});
test('first seat varies by seed, and identical opening grant persists until each first turn',()=>{
 const first=new Set();for(let i=1;i<=12;i++)first.add(G.BALANCE.allocate('europe',4,()=>i/13).firstSeat);assert.ok(first.size>=3);
 const a=G.player('Host'),r=G.newRoom('BAL',a);G.setBots(r,3);G.begin(r,()=>.42);const initialSeat=r.firstSeat,grant=r.startBalance.opening;
 for(let i=0;i<4;i++){const id=r.players[r.turn].id;assert.equal(r.remaining,grant);assert.equal(r.income.opening,true);r.phase='fortify';G.advance(r,id);}
 assert.equal(r.turn,initialSeat);assert.equal(r.round,2);assert.equal(r.openingPending.length,0);assert.equal(r.income.opening,undefined);
});
test('developer mode is opt-in, host-only and validated; army changes are server-side',()=>{
 const {r,a,b}=setup();const own=G.owned(r,a.id)[0],enemy=r.territories.find(t=>t.owner!==a.id),before=own.troops;
 assert.equal(r.devMode,false);assert.throws(()=>G.devCommand(r,a.id,'/asker 100',own.id),/kapalı/);assert.throws(()=>G.setDevMode(r,a.id,true),/lobide/);
 r.status='lobby';assert.throws(()=>G.setDevMode(r,b.id,true),/oda sahibi/);assert.throws(()=>G.setDevMode(r,a.id,'true'));G.setDevMode(r,a.id,true);r.status='playing';
 assert.throws(()=>G.devCommand(r,b.id,'/asker 100',own.id),/oda sahibi/);
 for(const command of ['/asker -1','/asker 1001','/asker 1.5','/asker 100 extra','console.log(100)'])assert.throws(()=>G.devCommand(r,a.id,command,own.id));
 assert.throws(()=>G.devCommand(r,a.id,'/asker 100',enemy.id));assert.equal(own.troops,before);
 G.devCommand(r,a.id,'/asker 100',own.id);assert.equal(own.troops,before+100);assert.equal(r.activity.kind,'dev');assert.ok(r.log.at(-1).includes('[TEST]'));
 G.devCommand(r,a.id,'/takviye 25');assert.equal(r.income.devBonus,25);assert.equal(r.remaining,r.income.total);
 G.devCommand(r,a.id,'/fethet 10',enemy.id);assert.equal(enemy.owner,a.id);assert.equal(enemy.troops,10);
 G.devCommand(r,a.id,'/pasifbot');assert.equal(r.botsPaused,true);const seq=r.sequence;G.aiStep(r);assert.equal(r.sequence,seq);
 G.devCommand(r,a.id,'/aktifbot');assert.equal(r.botsPaused,false);
 G.devCommand(r,a.id,'/turbitir');assert.equal(r.players[r.turn].id,b.id);assert.equal(r.phase,'reinforce');
});
test('forced capture of current players final territory advances safely even if neutrals remain',()=>{
 const {r,a,b}=setup();r.devMode=true;const dst=r.territories[0];r.territories.forEach(t=>{t.owner=a.id;t.troops=2;});dst.owner=b.id;r.territories[1].owner=null;r.turn=1;r.phase='attack';
 G.devCommand(r,a.id,'/fethet',dst.id);assert.equal(dst.owner,a.id);assert.equal(r.status,'playing');assert.equal(r.players[r.turn].id,a.id);assert.equal(r.phase,'reinforce');
});
