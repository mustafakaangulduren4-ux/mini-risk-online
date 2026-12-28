'use strict';
// Shared opening budget across all three maps. Geographic maps and assets stay intact.
const {maps,resources}=require('./public/map-data');
const RESOURCE_KEYS=Object.keys(resources),resourceIndex=new Map(RESOURCE_KEYS.map((k,i)=>[k,i]));
const COMMON_SIZE=Math.min(...Object.values(maps).map(m=>m.territories.length));
const TROOPS_PER_REGION=2,NEUTRAL_TROOPS=2;
function plan(mapId,players){
 const map=maps[mapId];if(!map||!Number.isInteger(players)||players<2||players>10)return null;
 const perPlayer=Math.floor(COMMON_SIZE/players);
 const diversityCapacity=Math.min(...Object.values(maps).map(m=>{
  const counts=RESOURCE_KEYS.map(k=>m.territories.filter(t=>t.resource===k).length);
  return Math.floor(counts.reduce((sum,c)=>sum+Math.min(c,players),0)/players);
 }));
 const diversity=Math.min(5,perPlayer,diversityCapacity),base=Math.max(3,Math.floor(perPlayer/3)),resourceBonus=Math.floor(diversity/3);
 return {perPlayer,troops:perPlayer*TROOPS_PER_REGION,neutral:map.territories.length-perPlayer*players,neutralTroops:NEUTRAL_TROOPS,diversity,base,resourceBonus,opening:base+resourceBonus};
}
function seeded(rng){
 let s=Math.floor(rng()*4294967296)>>>0;
 return ()=>{s=(s+0x6d2b79f5)>>>0;let t=Math.imul(s^(s>>>15),1|s);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};
}
function shuffled(a,random){const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;}
function allocate(mapId,players,rng=Math.random){
 const map=maps[mapId],p=plan(mapId,players),random=seeded(rng);
 if(!p)throw Error('Geçersiz başlangıç planı');
 const count=map.territories.length,n=players,zoneLists=map.zones.map(z=>z.territories),resourceIds=map.territories.map(t=>resourceIndex.get(t.resource));
 // City-state one-region zones can never be distributed across several players.
 // Reserve them as neutral when the shared opening budget permits.
 const locked=new Set(zoneLists.filter(z=>z.length===1).map(z=>z[0]).slice(0,p.neutral));
 const available=Array.from({length:count},(_,i)=>i).filter(i=>!locked.has(i));
 function cost(owner){
  const masks=Array(n).fill(0),edge=Array(n).fill(0),neutralEdge=Array(n).fill(0),near=Array.from({length:n},()=>new Set());
  for(let i=0;i<count;i++){
   const a=owner[i];if(a<0)continue;masks[a]|=1<<resourceIds[i];
   for(const j of map.territories[i].neighbors){if(owner[j]===a)continue;edge[a]++;if(owner[j]===-1)neutralEdge[a]++;near[a].add(j);}
  }
  const diversity=masks.map(m=>{let x=0;while(m){x+=m&1;m>>=1;}return x;});
  let hard=0;for(const d of diversity)hard+=Math.abs(d-p.diversity)*160+Math.abs(Math.floor(d/3)-p.resourceBonus)*300;
  for(const z of zoneLists)if(owner[z[0]]>=0&&z.every(i=>owner[i]===owner[z[0]]))hard+=1200;
  const mean=a=>a.reduce((s,k)=>s+k,0)/n,variance=a=>{const avg=mean(a);return a.reduce((s,k)=>s+(k-avg)**2,0);};
  return {hard,score:hard+variance(edge)*.055+variance(neutralEdge)*.065+variance(near.map(x=>x.size))*.08};
 }
 let best=null,bestCost=Infinity,bestHard=Infinity;
 for(let attempt=0;attempt<4;attempt++){
  const result=Array(count).fill(-1),slots=shuffled(available,random);
  // Equal counts are maintained by swapping owners, never by moving a territory alone.
  const order=shuffled(Array.from({length:n},(_,i)=>i),random);
  for(let i=0;i<p.perPlayer*n;i++)result[slots[i]]=order[i%n];
  let current=cost(result);
  for(let step=0;step<1800;step++){
   if(current.hard<bestHard||(current.hard===bestHard&&current.score<bestCost)){best=result.slice();bestCost=current.score;bestHard=current.hard;}
   const x=available[Math.floor(random()*available.length)],y=available[Math.floor(random()*available.length)];
   if(x===y||result[x]===result[y])continue;
   [result[x],result[y]]=[result[y],result[x]];
   const next=cost(result),temperature=Math.max(.1,18*(1-step/1800));
   if(next.score<=current.score||random()<Math.exp((current.score-next.score)/temperature))current=next;
   else [result[x],result[y]]=[result[y],result[x]];
  }
  if(current.hard<bestHard||(current.hard===bestHard&&current.score<bestCost)){best=result.slice();bestCost=current.score;bestHard=current.hard;}
  if(bestHard===0&&attempt>=1)break;
 }
 // The numeric opening grant is guaranteed even if a geography cannot fit identical diversity.
 return {plan:p,owners:best,firstSeat:Math.floor(random()*n)};
}
module.exports={plan,allocate,TROOPS_PER_REGION,NEUTRAL_TROOPS,COMMON_SIZE};
