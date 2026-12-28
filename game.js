'use strict';
const crypto=require('node:crypto');
const {maps:MAPS,resources:RESOURCES}=require('./public/map-data');
const COMBAT=require('./public/combat');
const MAX_PLAYERS=10;
const COLORS=['#36a5ff','#f65b6b','#4ad782','#ffcb52','#ac83ff','#ff73c7','#2bdcdd','#ff923f','#b5f34d','#b9c4df'];
const PHASE={REINFORCE:'reinforce',ATTACK:'attack',FORTIFY:'fortify',FINISHED:'finished'};
const DIFFICULTIES=['easy','medium','hard'];
const TIMES={turn:2450,reinforce:2500,attack:4700,capture:5250,move:2500,occupy:1750,phase:2200};
const PACES={normal:1,detailed:1.3};
function fail(message){throw new Error(message);}
function isInt(n){return Number.isSafeInteger(n);}
function quantity(n){if(!isInt(n)||n<1)fail('Geçerli bir asker sayısı gir.');return n;}
function mapDef(r){return MAPS[r.mapId];}
function makeMap(mapId='germany'){return MAPS[mapId].territories.map(({id,name,short,resource,zone,neighbors})=>({id,name,short,resource,zone,neighbors:[...neighbors],owner:null,troops:0}));}
function player(name,isAI=false,difficulty='medium'){return {id:crypto.randomUUID(),token:crypto.randomBytes(24).toString('hex'),name,isAI,difficulty,connected:!isAI,color:null,socketId:null};}
function newRoom(code,host,mapId='germany',mode='classic'){
 if(!Object.hasOwn(MAPS,mapId))fail('Geçersiz harita.');
 if(!Object.hasOwn(COMBAT.MODES,mode))fail('Geçersiz zar kuralı.');
 host.color=COLORS[0];
 return {code,hostId:host.id,players:[host],mapId,mode,pace:'detailed',botDifficulty:'medium',status:'lobby',turn:0,round:0,phase:null,territories:makeMap(mapId),remaining:0,income:null,moved:false,occupation:null,winner:null,log:[],lastBattle:null,activity:null,sequence:0,lockUntil:0,botAttacks:0};
}
function setMap(r,mapId){if(r.status!=='lobby')fail('Harita yalnızca lobide değiştirilebilir.');if(!Object.hasOwn(MAPS,mapId))fail('Geçersiz harita.');r.mapId=mapId;r.territories=makeMap(mapId);}
function setRules(r,{mode,pace}){if(r.status!=='lobby')fail('Kurallar yalnızca lobide değiştirilebilir.');if(mode!==undefined){if(!Object.hasOwn(COMBAT.MODES,mode))fail('Geçersiz zar kuralı.');}if(pace!==undefined){if(!Object.hasOwn(PACES,pace))fail('Geçersiz animasyon hızı.');}if(mode!==undefined)r.mode=mode;if(pace!==undefined)r.pace=pace;}
function addLog(r,message){r.log.push(message);if(r.log.length>100)r.log.shift();}
function assignColors(r){r.players.forEach((p,i)=>p.color=COLORS[i]);}
function setBots(r,count){
 if(r.status!=='lobby')fail('Oyun başladıktan sonra bot sayısı değiştirilemez.');
 const humans=r.players.filter(p=>!p.isAI);
 if(!isInt(count)||count<0||count>MAX_PLAYERS-humans.length)fail('Toplam oyuncu sayısı en fazla 10 olabilir.');
 const bots=r.players.filter(p=>p.isAI).slice(0,count);
 while(bots.length<count)bots.push(player('Bot '+(bots.length+1),true,r.botDifficulty));
 r.players=[...humans,...bots];assignColors(r);
}
function setDifficulty(r,difficulty,playerId){
 if(r.status!=='lobby')fail('Zorluk yalnızca lobide değiştirilebilir.');
 if(!DIFFICULTIES.includes(difficulty))fail('Geçersiz zorluk.');
 if(playerId){const p=r.players.find(p=>p.id===playerId&&p.isAI);if(!p)fail('Bot bulunamadı.');p.difficulty=difficulty;}
 else{r.botDifficulty=difficulty;r.players.filter(p=>p.isAI).forEach(p=>p.difficulty=difficulty);}
}
function addHuman(r,p){
 if(r.status!=='lobby')fail('Bu maç zaten başlamış.');
 if(r.players.length>=MAX_PLAYERS)fail('Oda dolu.');
 const pos=r.players.findIndex(x=>x.isAI);if(pos===-1)r.players.push(p);else r.players.splice(pos,0,p);assignColors(r);
}
function owned(r,id){return r.territories.filter(t=>t.owner===id);}
function active(r){return r.players[r.turn];}
function get(r,id){if(!isInt(id)||!r.territories[id])fail('Bölge bulunamadı.');return r.territories[id];}
function income(r,id){
 const mine=owned(r,id);
 if(!mine.length)return {base:0,resourceBonus:0,zoneBonus:0,total:0,resources:[],zones:[]};
 const resources=[...new Set(mine.map(t=>t.resource))].sort();
 const zones=mapDef(r).zones.filter(z=>z.territories.every(t=>r.territories[t].owner===id)).map(z=>({id:z.id,name:z.name,bonus:z.bonus}));
 const base=Math.max(3,Math.floor(mine.length/3)),resourceBonus=Math.floor(resources.length/3),zoneBonus=zones.reduce((n,z)=>n+z.bonus,0);
 return {base,resourceBonus,zoneBonus,total:base+resourceBonus+zoneBonus,resources,zones};
}
function enforce(r,id,phase){
 if(r.status!=='playing')fail('Oyun şu anda devam etmiyor.');
 if(active(r)?.id!==id)fail('Şu an sıra sende değil.');
 if(r.phase!==phase)fail('Bu hamle mevcut aşamada yapılamaz.');
}
function shuffle(list,rng){const arr=list.slice();for(let i=arr.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;}
function emitActivity(r,kind,actor,details={}){
 const {duration,...rest}=details; r.activity={id:++r.sequence,kind,actorId:actor.id,actorName:actor.name,actorColor:actor.color,isBot:actor.isAI||!actor.connected,duration:duration||TIMES[kind],...rest};return r.activity;
}
function beginTurn(r,previousId=null){
 const p=active(r);r.phase=PHASE.REINFORCE;r.income=income(r,p.id);r.remaining=r.income.total;r.moved=false;r.occupation=null;r.lastBattle=null;r.botAttacks=0;
 addLog(r,`${p.name} sırası · +${r.remaining} asker (temel ${r.income.base}, kaynak +${r.income.resourceBonus}, kuşak +${r.income.zoneBonus}).`);
 emitActivity(r,'turn',p,{previousId,round:r.round,income:r.income,nextPhase:r.phase});
}
function begin(r,rng=Math.random){
 if(r.status!=='lobby')fail('Oyun zaten başladı.');
 if(r.players.length<2)fail('En az iki oyuncu gerekli.');
 if(r.players.some(p=>!p.isAI&&!p.connected))fail('Bağlantısı kesilen oyuncunun dönmesini bekle veya odadan çıkar.');
 const board=makeMap(r.mapId),shuffled=shuffle(board,rng);
 // Starting regions differ by at most one. Territory assignment is randomized.
 shuffled.forEach((t,i)=>{t.owner=r.players[i%r.players.length].id;t.troops=2;});
 r.territories=board;r.status='playing';r.turn=0;r.round=1;r.log=[];r.winner=null;
 addLog(r,mapDef(r).name+' maçı başladı. Bütün bölgeleri ele geçiren kazanır.');
 beginTurn(r);
}
function checkWinner(r){
 const owners=new Set(r.territories.map(t=>t.owner));
 if(owners.size===1){r.winner=[...owners][0];r.status='finished';r.phase=PHASE.FINISHED;r.remaining=0;r.occupation=null;addLog(r,r.players.find(p=>p.id===r.winner).name+' kazandı!');return true;}return false;
}
function reinforce(r,id,territoryId,count){
 enforce(r,id,PHASE.REINFORCE);const t=get(r,territoryId);quantity(count);
 if(t.owner!==id)fail('Takviyeyi yalnızca kendi bölgene koyabilirsin.');
 if(count>r.remaining)fail('Bu kadar takviye askerin yok.');
 const before=t.troops;t.troops+=count;r.remaining-=count;
 addLog(r,`${active(r).name}: ${t.name} +${count} asker.`);
 if(r.remaining===0)r.phase=PHASE.ATTACK;
 emitActivity(r,'reinforce',active(r),{to:t.id,count,before,after:t.troops,remaining:r.remaining,nextPhase:r.phase});
}
function attack(r,id,from,to,count,rng=Math.random,quick=false){
 enforce(r,id,PHASE.ATTACK);if(r.occupation)fail('Fethedilen bölgeye asker yerleşimini onayla.');const a=get(r,from),d=get(r,to);quantity(count);
 if(a.owner!==id||d.owner===id||!a.neighbors.includes(d.id))fail('Kendi bölgeni ve komşu bir düşman bölgesini seç.');
 if(count>Math.min(3,a.troops-1))fail('1–3 zar seç; kaynakta en az bir asker kalmalı.');
 const defOwner=d.owner,defender=r.players.find(p=>p.id===defOwner),before={from:a.troops,to:d.troops,owner:d.owner},attBefore=income(r,id),defBefore=income(r,defOwner);
 const defenseCount=COMBAT.defenderDice(r.mode,count,d.troops);
 const battle=quick?COMBAT.campaign(a.troops,d.troops,rng):COMBAT.roll(count,defenseCount,rng);
 const {attackDice,defenseDice,attackerLost,defenderLost}=battle;
 const rounds=battle.rounds||1,finalDice=quick?battle.finalDice:count,truncated=!!battle.truncated;
 a.troops-=attackerLost;d.troops-=defenderLost;
 let captured=false,moved=0,eliminated=false,earnedZones=[],lostZones=[],newResources=[];
 addLog(r,`${active(r).name}: ${a.name} → ${d.name} · ${quick?rounds+' zar turu · ':''}kayıp ${attackerLost} / ${defenderLost}.`);
 if(d.troops===0){
  captured=true;moved=Math.min(a.troops-1,Math.max(1,finalDice));a.troops-=moved;d.troops=moved;d.owner=id;
  if(a.troops>1)r.occupation={from,to,minMoved:moved,maxExtra:a.troops-1,playerId:id};
  const attAfter=income(r,id),defAfter=income(r,defOwner);
  earnedZones=attAfter.zones.filter(z=>!attBefore.zones.some(x=>x.id===z.id));lostZones=defBefore.zones.filter(z=>!defAfter.zones.some(x=>x.id===z.id));newResources=attAfter.resources.filter(x=>!attBefore.resources.includes(x));
  addLog(r,`${d.name} fethedildi · ${moved} asker yerleşti · ${RESOURCES[d.resource].name} kaynağı.`);
  for(const z of earnedZones)addLog(r,`${active(r).name} ${z.name} kuşağını tamamladı! Gelecek tur +${z.bonus} asker.`);
  if(!owned(r,defOwner).length){eliminated=true;addLog(r,defender.name+' elendi.');}
 }
 const result={from,to,count,mode:r.mode,quick,rounds,truncated,attackDice,defenseDice,attackerLost,defenderLost,captured,moved,before,after:{from:a.troops,to:d.troops,owner:d.owner},defenderId:defOwner,defenderName:defender.name,defenderColor:defender.color,defendersRemaining:before.to-defenderLost,resource:d.resource,earnedZones,lostZones,newResources,eliminated};
 r.lastBattle=result;checkWinner(r);
 emitActivity(r,'attack',active(r),{...result,duration:captured?(TIMES.capture+(earnedZones.length?1100:0)):TIMES.attack,nextPhase:r.phase});
 return result;
}
function quickAttack(r,id,from,to,rng=Math.random){
 const a=get(r,from);
 return attack(r,id,from,to,Math.min(3,a.troops-1),rng,true);
}
function occupy(r,id,count){
 enforce(r,id,PHASE.ATTACK);const pending=r.occupation;
 if(!pending||pending.playerId!==id)fail('Bekleyen fetih yerleşimi yok.');
 if(!isInt(count)||count<0||count>pending.maxExtra)fail('Geçerli ek asker sayısı seç.');
 const a=get(r,pending.from),b=get(r,pending.to),before={from:a.troops,to:b.troops};
 a.troops-=count;b.troops+=count;r.occupation=null;
 addLog(r,active(r).name+' '+b.name+' bölgesine yerleşimi onayladı'+(count?' · +'+count+' ek asker.':'.'));
 emitActivity(r,'occupy',active(r),{from:a.id,to:b.id,count,before,after:{from:a.troops,to:b.troops},nextPhase:r.phase,duration:count?TIMES.move:TIMES.occupy});
}
function connected(r,id,from,to){
 if(from===to)return false;const a=get(r,from),b=get(r,to);if(a.owner!==id||b.owner!==id)return false;
 const queue=[from],seen=new Set(queue);
 for(const x of queue)for(const n of get(r,x).neighbors){if(seen.has(n)||get(r,n).owner!==id)continue;if(n===to)return true;seen.add(n);queue.push(n);}return false;
}
function move(r,id,from,to,count){
 enforce(r,id,PHASE.FORTIFY);const a=get(r,from),b=get(r,to);quantity(count);
 if(r.moved)fail('Bu turda asker taşıma hakkını kullandın.');
 if(!connected(r,id,from,to))fail('İki bölge kendi toprakların üzerinden bağlı olmalı.');
 if(count>=a.troops)fail('Kaynakta en az bir asker bırakmalısın.');
 const before={from:a.troops,to:b.troops};a.troops-=count;b.troops+=count;r.moved=true;
 addLog(r,`${active(r).name}: ${a.name} → ${b.name}, ${count} asker taşıdı.`);
 emitActivity(r,'move',active(r),{from,to,count,before,after:{from:a.troops,to:b.troops},nextPhase:r.phase});
}
function advance(r,id){
 if(r.status!=='playing'||active(r)?.id!==id)fail('Şu an sıra sende değil.');
 if(r.phase===PHASE.REINFORCE)fail('Önce bütün takviyeleri yerleştir.');
 if(r.phase===PHASE.ATTACK){if(r.occupation)fail('Önce fetih yerleşimini onayla.');r.phase=PHASE.FORTIFY;addLog(r,active(r).name+' saldırıyı bitirdi; asker taşıma aşamasında.');emitActivity(r,'phase',active(r),{nextPhase:r.phase});return;}
 addLog(r,active(r).name+' turunu bitirdi.');if(checkWinner(r))return;
 do{r.turn=(r.turn+1)%r.players.length;if(r.turn===0)r.round++;}while(!owned(r,active(r).id).length);
 beginTurn(r,id);
}
function frontier(r,id,t){return t.neighbors.map(i=>r.territories[i]).filter(n=>n.owner!==id);}
function zoneScore(r,id,t){
 const z=mapDef(r).zones.find(x=>x.id===t.zone),have=z.territories.filter(i=>r.territories[i].owner===id).length;
 const ownRes=owned(r,id).some(x=>x.resource===t.resource),enemyOwn=z.territories.filter(i=>r.territories[i].owner===t.owner).length;
 return (have===z.territories.length-1?3+z.bonus:2*have/z.territories.length)+(!ownRes?1.2:0)+(enemyOwn===z.territories.length?2.8:0);
}
function campaignChance(r,a,d,bonus=0,dice=null){
 const exact=COMBAT.conquestOdds(a.troops+bonus,d.troops,r.mode,dice).probability;
 return exact===null?Math.min(.98,Math.max(.02,(a.troops+bonus-1)/(a.troops+bonus-1+d.troops*1.25))):exact;
}
function aiStep(r,rng=Math.random){
 if(r.status!=='playing')return;
 const p=active(r),id=p.id,mine=owned(r,id),difficulty=p.isAI?p.difficulty:'medium',hard=difficulty==='hard',easy=difficulty==='easy';
 const choices=(a,bonus=0)=>frontier(r,id,a).map(d=>{
  const probability=campaignChance(r,a,d,bonus);
  const score=probability*8+(a.troops+bonus-d.troops)*.08+(hard?zoneScore(r,id,d):easy?0:0.36*zoneScore(r,id,d));
  return {a,d,probability,score};
 });
 if(r.phase===PHASE.REINFORCE){
  const targets=mine.filter(t=>frontier(r,id,t).length),pool=targets.length?targets:mine;
  let target;
  if(easy)target=pool[Math.floor(rng()*pool.length)];
  else target=pool.slice().sort((a,b)=>{const best=t=>Math.max(-100,...choices(t,r.remaining).map(c=>c.score));return best(b)-best(a);})[0];
  reinforce(r,id,target.id,r.remaining);return;
 }
 if(r.phase===PHASE.ATTACK){
  if(r.occupation){
   const a=get(r,r.occupation.from),b=get(r,r.occupation.to),ma=r.occupation.maxExtra,frontA=frontier(r,id,a),frontB=frontier(r,id,b);
   const extra=easy?0:!frontB.length?0:!frontA.length?ma:hard?Math.min(ma,Math.floor(ma*.6)):Math.min(ma,1);
   occupy(r,id,extra);return;
  }
  const cap=easy?2:hard?7:4,threshold=easy?.68:hard?.51:.62;
  const options=mine.flatMap(a=>a.troops>=2?choices(a):[]).filter(({a,probability})=>a.troops>=3&&probability>=threshold).sort((a,b)=>b.score-a.score);
  const probability=easy?.62:hard?1:.9;
  if(r.botAttacks<cap&&options.length&&rng()<probability){
   const {a,d}=easy?options[Math.floor(rng()*options.length)]:options[0];
   const dice=easy?Math.min(Math.max(1,Math.floor(rng()*3)+1),a.troops-1):Math.min(3,a.troops-1);
   r.botAttacks++;if(!easy&&campaignChance(r,a,d)>=.75)quickAttack(r,id,a.id,d.id,rng);else attack(r,id,a.id,d.id,dice,rng);return;
  }
  advance(r,id);return;
 }
 if(r.phase===PHASE.FORTIFY){
  if(!r.moved&&(!easy||rng()>.4)){
   const targets=mine.filter(t=>frontier(r,id,t).length).sort((a,b)=>a.troops-b.troops);
   const donors=mine.filter(t=>t.troops>=3&&!frontier(r,id,t).length).sort((a,b)=>b.troops-a.troops);
   for(const a of donors){const b=targets.find(t=>connected(r,id,a.id,t.id));if(b){move(r,id,a.id,b.id,easy?1:a.troops-1);return;}}
  }
  advance(r,id);
 }
}
function resetLobby(r){
 r.status='lobby';r.phase=null;r.winner=null;r.log=[];r.lastBattle=null;r.activity=null;r.round=0;r.turn=0;r.remaining=0;r.income=null;r.lockUntil=0;r.moved=false;r.occupation=null;r.territories=makeMap(r.mapId);assignColors(r);
}
function view(r){
 return {code:r.code,hostId:r.hostId,mapId:r.mapId,mode:r.mode,pace:r.pace,botDifficulty:r.botDifficulty,status:r.status,turn:r.turn,round:r.round,phase:r.phase,remaining:r.remaining,income:r.income,moved:r.moved,occupation:r.occupation,winner:r.winner,
 players:r.players.map(({id,name,isAI,difficulty,connected,color})=>({id,name,isAI,difficulty,connected,color,territoryCount:owned(r,id).length,troops:owned(r,id).reduce((n,t)=>n+t.troops,0),income:income(r,id)})),
 territories:r.territories,log:r.log.slice(-40),lastBattle:r.lastBattle,activity:r.activity,sequence:r.sequence,busyMs:Math.max(0,r.lockUntil-Date.now())};
}
module.exports={MAPS,RESOURCES,COMBAT,PACES,MAX_PLAYERS,PHASE,DIFFICULTIES,player,newRoom,setMap,setRules,addHuman,setBots,setDifficulty,assignColors,begin,reinforce,attack,quickAttack,occupy,move,advance,aiStep,connected,owned,income,view,resetLobby};
