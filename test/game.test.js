'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),G=require('../game');
function setup(n=2,map='germany'){const a=G.player('A'),b=G.player('B'),r=G.newRoom('TEST',a,map);G.addHuman(r,b);G.setBots(r,n-2);G.begin(r,()=>.5);return {r,a,b};}
const sequence=(...values)=>()=>values.shift()??.5;
function assign(r,a,b){r.territories.forEach(t=>{t.owner=b.id;t.troops=2;});}
test('maps have 16/23 symmetric, connected game territories, all resource and zone definitions valid',()=>{
 for(const [map,number] of [['germany',16],['usa',23]]){
  const def=G.MAPS[map];assert.equal(def.territories.length,number);
  const reached=new Set([0]),queue=[0];for(const i of queue)for(const n of def.territories[i].neighbors)if(!reached.has(n)){reached.add(n);queue.push(n);}assert.equal(reached.size,number);
  for(const t of def.territories){assert.ok(t.paths.length);assert.ok(G.RESOURCES[t.resource]);assert.equal(def.zones.filter(z=>z.territories.includes(t.id)).length,1);for(const x of t.neighbors)assert.ok(def.territories[x].neighbors.includes(t.id));}
  for(let n=2;n<=10;n++){const {r}=setup(n,map),sizes=r.players.map(p=>G.owned(r,p.id).length);assert.ok(Math.min(...sizes)>=1);assert.ok(Math.max(...sizes)-Math.min(...sizes)<=1);assert.ok(r.territories.every(t=>t.troops===2));}
 }
});
test('resource diversity and whole-zone bonus apply next turn; one resource repeated does not compound',()=>{
 const {r,a,b}=setup();assign(r,a,b);const z=G.MAPS.germany.zones.find(z=>z.id==='north');for(const i of z.territories)r.territories[i].owner=a.id;
 const inc=G.income(r,a.id);assert.equal(inc.base,3);assert.equal(inc.zoneBonus,2);assert.equal(inc.resourceBonus,1);assert.equal(inc.total,6);
 const current=r.remaining;r.territories[z.territories[0]].owner=b.id;assert.equal(G.income(r,a.id).zoneBonus,0);assert.equal(r.remaining,current);
 r.phase='fortify';G.advance(r,a.id);r.phase='fortify';G.advance(r,b.id);assert.equal(r.remaining,G.income(r,a.id).total);assert.equal(r.activity.kind,'turn');
});
test('6,5,2 vs 5,4 causes two defender losses, spare die unused, capture only after last defender',()=>{
 const {r,a,b}=setup();assign(r,a,b);const src=r.territories[0],dst=r.territories[src.neighbors[0]];
 src.owner=a.id;src.troops=8;dst.owner=b.id;dst.troops=3;r.phase='attack';
 const result=G.attack(r,a.id,src.id,dst.id,3,sequence(.99,.7,.2,.7,.55));
 assert.deepEqual(result.attackDice,[6,5,2]);assert.deepEqual(result.defenseDice,[5,4]);assert.equal(result.defenderLost,2);assert.equal(result.attackerLost,0);assert.equal(result.pairs.length,2);assert.equal(dst.troops,1);assert.equal(result.captured,false);assert.equal(src.troops,8);assert.equal(r.activity.kind,'attack');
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
 const zone=G.MAPS.germany.zones.find(z=>z.id==='north'),target=zone.territories.find(i=>r.territories[i].neighbors.some(n=>zone.territories.includes(n)));
 for(const i of zone.territories)r.territories[i].owner=a.id;
 r.territories[target].owner=b.id;r.territories[target].troops=1;const src=r.territories[r.territories[target].neighbors.find(i=>zone.territories.includes(i))];src.troops=6;r.phase='attack';r.remaining=0;
 const res=G.attack(r,a.id,src.id,target,3,sequence(.99,.99,.99,0));
 assert.equal(res.captured,true);assert.equal(res.earnedZones[0].id,zone.id);assert.equal(G.income(r,a.id).zoneBonus,2);assert.equal(r.remaining,0);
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
  for(let i=0;i<1800&&r.status==='playing';i++){const seq=r.sequence;G.aiStep(r);assert.equal(r.sequence,seq+1);assert.ok(r.territories.every(t=>Number.isSafeInteger(t.troops)&&t.troops>=1));assert.ok(r.remaining>=0);}
 }
});
