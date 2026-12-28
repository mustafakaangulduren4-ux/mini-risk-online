'use strict';
const crypto = require('node:crypto');

const COLS = 6, ROWS = 5, MAX_PLAYERS = 10;
const NAMES = [
 'Akburun','Kuzey Geçidi','Bozdağ','Çamlık','Ayaz Ovası','Kuzey Limanı',
 'Yelhisar','Taşova','Gümüştepe','Esenkent','Kızılorman','Fener Burnu',
 'Batı Körfezi','Ardıç','Sarnıç','Merkez Yurt','Kumtepe','Doğu Körfezi',
 'Sisli Vadi','Turna Ovası','Karanlık Geçit','Gökyurt','Doru Tepe','Mercan Kıyısı',
 'Güney Limanı','Çınarlık','Altınova','Rüzgâr Kalesi','Işık Burnu','Deniztaş'
];
const COLORS = ['#61a8fa','#f77b76','#65cda3','#e8b455','#b49af2','#f292c5','#5fc8dc','#ee9a63','#a9d763','#a9b0c5'];
const PHASE = { REINFORCE:'reinforce', ATTACK:'attack', FORTIFY:'fortify', FINISHED:'finished' };
const makeMap = () => NAMES.map((name,id) => {
 const x=id%COLS,y=Math.floor(id/COLS);
 const neighbors=[];
 if(x>0)neighbors.push(id-1); if(x<COLS-1)neighbors.push(id+1);
 if(y>0)neighbors.push(id-COLS); if(y<ROWS-1)neighbors.push(id+COLS);
 return {id,name,x,y,neighbors,owner:null,troops:0};
});
function fail(message){throw new Error(message);}
function isInt(n){return Number.isSafeInteger(n);}
function quantity(n){if(!isInt(n)||n<1)fail('Geçerli bir asker sayısı gir.');return n;}
function player(name,isAI=false){
 return {id:crypto.randomUUID(),token:crypto.randomBytes(24).toString('hex'),name,isAI,connected:!isAI,color:null, socketId:null};
}
function newRoom(code,host){
 host.color=COLORS[0];
 return {code,hostId:host.id,players:[host],status:'lobby',turn:0,round:0,phase:null,territories:makeMap(),remaining:0,moved:false,winner:null,log:[],lastBattle:null};
}
function addLog(r,message){r.log.push(message);if(r.log.length>80)r.log.shift();}
function assignColors(r){r.players.forEach((p,i)=>p.color=COLORS[i]);}
function setBots(r,count){
 if(r.status!=='lobby')fail('Oyun başladıktan sonra bot sayısı değiştirilemez.');
 const humans=r.players.filter(p=>!p.isAI);
 if(!isInt(count)||count<0||count>MAX_PLAYERS-humans.length)fail('Toplam oyuncu sayısı en fazla 10 olabilir.');
 const bots=r.players.filter(p=>p.isAI).slice(0,count);
 while(bots.length<count)bots.push(player('Bot '+(bots.length+1),true));
 r.players=[...humans,...bots];assignColors(r);
}
function addHuman(r,p){
 if(r.status!=='lobby')fail('Bu maç zaten başlamış.');
 if(r.players.length>=MAX_PLAYERS)fail('Oda dolu.');
 const pos=r.players.findIndex(x=>x.isAI);
 if(pos===-1)r.players.push(p);else r.players.splice(pos,0,p);
 assignColors(r);
}
function owned(r,id){return r.territories.filter(t=>t.owner===id);}
function active(r){return r.players[r.turn];}
function get(r,id){if(!isInt(id)||!r.territories[id])fail('Bölge bulunamadı.');return r.territories[id];}
function bonus(r,id){return Math.max(3,Math.floor(owned(r,id).length/3));}
function enforce(r,id,phase){
 if(r.status!=='playing')fail('Oyun şu anda devam etmiyor.');
 if(active(r)?.id!==id)fail('Şu an sıra sende değil.');
 if(r.phase!==phase)fail('Bu hamle mevcut aşamada yapılamaz.');
}
function shuffle(list,rng){
 const arr=list.slice();
 for(let i=arr.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}
 return arr;
}
function beginTurn(r){
 const p=active(r);r.phase=PHASE.REINFORCE;r.remaining=bonus(r,p.id);r.moved=false;r.lastBattle=null;
 addLog(r,`${p.name} sırası · ${r.remaining} takviye askeri.`);
}
function begin(r,rng=Math.random){
 if(r.status!=='lobby')fail('Oyun zaten başladı.');
 if(r.players.length<2)fail('En az iki oyuncu gerekli.');
 if(r.players.some(p=>!p.isAI&&!p.connected))fail('Bağlantısı kesilen oyuncunun dönmesini bekle veya odadan çıkar.');
 // Randomly assign regions evenly; everyone begins with two soldiers per region.
 const board=makeMap(), shuffled=shuffle(board,rng);
 shuffled.forEach((t,i)=>{t.owner=r.players[i%r.players.length].id;t.troops=2;});
 r.territories=board;r.status='playing';r.turn=0;r.round=1;r.log=[];r.winner=null;
 addLog(r,'Maç başladı! Bütün bölgeleri ele geçiren kazanır.');
 beginTurn(r);
}
function checkWinner(r){
 const owners=new Set(r.territories.map(t=>t.owner));
 if(owners.size===1){r.winner=[...owners][0];r.status='finished';r.phase=PHASE.FINISHED;r.remaining=0;addLog(r,r.players.find(p=>p.id===r.winner).name+' kazandı!');return true;}
 return false;
}
function reinforce(r,id,territoryId,count){
 enforce(r,id,PHASE.REINFORCE);const t=get(r,territoryId);quantity(count);
 if(t.owner!==id)fail('Takviyeyi yalnızca kendi bölgene koyabilirsin.');
 if(count>r.remaining)fail('Bu kadar takviye askerin yok.');
 t.troops+=count;r.remaining-=count;
 addLog(r,`${active(r).name}: ${t.name} bölgesine +${count} asker.`);
 if(r.remaining===0)r.phase=PHASE.ATTACK;
}
function attack(r,id,from,to,count,rng=Math.random){
 enforce(r,id,PHASE.ATTACK);const a=get(r,from),d=get(r,to);quantity(count);
 if(a.owner!==id||d.owner===id||!a.neighbors.includes(d.id))fail('Kendi bölgeni ve komşu bir düşman bölgesini seç.');
 if(count>Math.min(3,a.troops-1))fail('1–3 askerle saldırabilirsin; kaynakta en az bir asker kalmalı.');
 const origOwner=d.owner, defCount=Math.min(2,d.troops);
 const roll=n=>Array.from({length:n},()=>1+Math.floor(rng()*6)).sort((x,y)=>y-x);
 const attackDice=roll(count),defenseDice=roll(defCount);
 let attackerLost=0,defenderLost=0;
 for(let i=0;i<Math.min(attackDice.length,defenseDice.length);i++){
  if(attackDice[i]>defenseDice[i])defenderLost++;else attackerLost++;
 }
 a.troops-=attackerLost;d.troops-=defenderLost;
 let captured=false,moved=0;
 addLog(r,`${active(r).name}: ${a.name} → ${d.name} | Zar ${attackDice.join(',')} : ${defenseDice.join(',')} | Kayıp ${attackerLost} : ${defenderLost}`);
 if(d.troops===0){
  captured=true;moved=Math.min(a.troops-1,Math.max(1,count-attackerLost));a.troops-=moved;d.troops=moved;d.owner=id;
  addLog(r,`${d.name} ele geçirildi; ${moved} asker bölgeye geçti.`);
  if(!owned(r,origOwner).length)addLog(r,r.players.find(p=>p.id===origOwner).name+' elendi.');
 }
 r.lastBattle={from,to,attackDice,defenseDice,attackerLost,defenderLost,captured,moved};
 checkWinner(r);return r.lastBattle;
}
function connected(r,id,from,to){
 if(from===to)return false;
 const a=get(r,from),b=get(r,to);
 if(a.owner!==id||b.owner!==id)return false;
 const queue=[from],seen=new Set(queue);
 for(const x of queue){
  for(const n of get(r,x).neighbors){
   if(seen.has(n)||get(r,n).owner!==id)continue;
   if(n===to)return true;
   seen.add(n);queue.push(n);
  }
 }
 return false;
}
function move(r,id,from,to,count){
 enforce(r,id,PHASE.FORTIFY);const a=get(r,from),b=get(r,to);quantity(count);
 if(r.moved)fail('Bu turda asker taşıma hakkını kullandın.');
 if(!connected(r,id,from,to))fail('İki bölge kendi toprakların üzerinden bağlı olmalı.');
 if(count>=a.troops)fail('Kaynakta en az bir asker bırakmalısın.');
 a.troops-=count;b.troops+=count;r.moved=true;
 addLog(r,`${active(r).name}: ${a.name} → ${b.name}, ${count} asker taşıdı.`);
}
function advance(r,id){
 if(r.status!=='playing'||active(r)?.id!==id)fail('Şu an sıra sende değil.');
 if(r.phase===PHASE.REINFORCE)fail('Önce bütün takviyeleri yerleştir.');
 if(r.phase===PHASE.ATTACK){r.phase=PHASE.FORTIFY;return;}
 addLog(r,active(r).name+' turunu bitirdi.');
 if(checkWinner(r))return;
 do {r.turn=(r.turn+1)%r.players.length;if(r.turn===0)r.round++;}while(!owned(r,active(r).id).length);
 beginTurn(r);
}
function frontier(r,id,t){return t.neighbors.map(i=>r.territories[i]).filter(n=>n.owner!==id);}
function aiStep(r,rng=Math.random){
 if(r.status!=='playing')return;
 const id=active(r).id, mine=owned(r,id);
 if(r.phase===PHASE.REINFORCE){
  const targets=mine.filter(t=>frontier(r,id,t).length);
  const target=(targets.length?targets:mine).slice().sort((a,b)=>{
   const score=t=>Math.min(...frontier(r,id,t).map(n=>n.troops),99)-t.troops;
   return score(a)-score(b);
  })[0];
  reinforce(r,id,target.id,r.remaining);return;
 }
 if(r.phase===PHASE.ATTACK){
  // A finite and conservative strategy; no cheating or extra reinforcements.
  const choices=mine.flatMap(a=>a.troops>2?frontier(r,id,a).map(d=>({a,d,score:a.troops-d.troops})):[]).filter(x=>x.score>=2).sort((a,b)=>b.score-a.score);
  if(choices.length&&rng()<0.8){const {a,d}=choices[0];attack(r,id,a.id,d.id,Math.min(3,a.troops-1),rng);return;}
  advance(r,id);return;
 }
 if(r.phase===PHASE.FORTIFY){
  if(!r.moved){
   const targets=mine.filter(t=>frontier(r,id,t).length).sort((a,b)=>a.troops-b.troops);
   const donors=mine.filter(t=>t.troops>=3&&!frontier(r,id,t).length).sort((a,b)=>b.troops-a.troops);
   for(const a of donors){const b=targets.find(t=>connected(r,id,a.id,t.id));if(b){move(r,id,a.id,b.id,a.troops-1);break;}}
  }
  advance(r,id);
 }
}
function view(r){
 return {code:r.code,hostId:r.hostId,status:r.status,turn:r.turn,round:r.round,phase:r.phase,remaining:r.remaining,moved:r.moved,winner:r.winner,
 players:r.players.map(({id,name,isAI,connected,color})=>({id,name,isAI,connected,color,territoryCount:owned(r,id).length,troops:owned(r,id).reduce((n,t)=>n+t.troops,0)})),
 territories:r.territories,log:r.log.slice(-40),lastBattle:r.lastBattle};
}
module.exports={MAX_PLAYERS,COLS,ROWS,PHASE,player,newRoom,addHuman,setBots,assignColors,begin,reinforce,attack,move,advance,aiStep,connected,owned,view};
