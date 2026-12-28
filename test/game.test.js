'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),G=require('../game');
function setup(n=2){const a=G.player('A'),b=G.player('B'),r=G.newRoom('TEST',a);G.addHuman(r,b);G.setBots(r,n-2);G.begin(r,()=>.5);return {r,a,b};}
function sequence(...values){return ()=>values.shift()??.5;}
test('map adjacency, fair initial distribution, player capacity and reinforcements',()=>{
 for(let n=2;n<=10;n++){
  const {r,a}=setup(n);
  assert.equal(r.territories.length,30);
  const sizes=r.players.map(p=>G.owned(r,p.id).length);
  assert.ok(Math.max(...sizes)-Math.min(...sizes)<=1);
  for(const t of r.territories)for(const x of t.neighbors)assert.ok(r.territories[x].neighbors.includes(t.id));
  assert.equal(r.remaining,Math.max(3,Math.floor(G.owned(r,a.id).length/3)));
  assert.ok(r.territories.every(t=>t.troops===2));
 }
});
test('invalid moves and phases rejected; reinforce then attack; tie favors defender',()=>{
 const {r,a,b}=setup(); const src=G.owned(r,a.id)[0];
 assert.throws(()=>G.reinforce(r,b.id,src.id,1),/sıra/);
 assert.throws(()=>G.advance(r,a.id),/takviye/);
 assert.throws(()=>G.reinforce(r,a.id,src.id,1.5),/sayı/);
 const count=r.remaining;G.reinforce(r,a.id,src.id,count);
 assert.equal(r.phase,'attack');assert.equal(src.troops,2+count);
 const d=r.territories[src.neighbors[0]];d.owner=b.id;d.troops=2;
 const before=src.troops;
 G.attack(r,a.id,src.id,d.id,1,()=>.5);
 assert.equal(src.troops,before-1);assert.equal(d.troops,2);
});
test('attack subtracts only casualties, conquest transfers selected soldiers, winner recorded',()=>{
 const {r,a,b}=setup();r.territories.forEach(t=>{t.owner=a.id;t.troops=2;});
 const src=r.territories[0],dst=r.territories[1];src.troops=8;dst.owner=b.id;dst.troops=1;r.phase='attack';
 assert.throws(()=>G.attack(r,a.id,0,1,4));
 assert.throws(()=>G.attack(r,a.id,0,7,1));
 const result=G.attack(r,a.id,0,1,3,sequence(.99,.99,.99,0));
 assert.equal(result.attackerLost,0);assert.equal(result.defenderLost,1);assert.equal(src.troops,5);assert.equal(dst.troops,3);
 assert.equal(dst.owner,a.id);assert.equal(r.status,'finished');assert.equal(r.winner,a.id);
});
test('fortification across own chain once per turn and eliminated player skipped',()=>{
 const {r,a,b}=setup(3);const c=r.players[2];
 r.territories.forEach(t=>{t.owner=t.id<=2?a.id:c.id;t.troops=2;});
 r.territories[0].troops=5;r.phase='fortify';
 G.move(r,a.id,0,2,3);assert.equal(r.territories[0].troops,2);assert.equal(r.territories[2].troops,5);
 assert.throws(()=>G.move(r,a.id,0,1,1),/hakkını/);
 G.advance(r,a.id);assert.equal(r.players[r.turn].id,c.id);assert.equal(r.phase,'reinforce');assert.ok(r.remaining>=3);
});
test('bot count adjustable including zero and nine; AI obeys troop invariant',()=>{
 const a=G.player('A'),r=G.newRoom('TEST',a);
 G.setBots(r,9);assert.equal(r.players.length,10);G.setBots(r,0);assert.equal(r.players.length,1);
 G.setBots(r,3);G.begin(r);
 for(let i=0;i<1000&&r.status==='playing';i++){
  G.aiStep(r);assert.ok(r.territories.every(t=>Number.isSafeInteger(t.troops)&&t.troops>=1));
  assert.ok(r.remaining>=0);
 }
});
