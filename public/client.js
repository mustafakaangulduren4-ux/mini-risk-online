'use strict';
const $=id=>document.getElementById(id);
const socket=io();
let room=null,queuedRoom=null,session=null,selection=[],online=false,busy=false,noticeTimer,limit=0;
const STORAGE='mini-risk-session-v21';
try{session=JSON.parse(sessionStorage.getItem(STORAGE)||'null');}catch{}
const urlCode=new URL(location.href).searchParams.get('oda');
if(urlCode)$('code').value=urlCode.toUpperCase().slice(0,6);
function remember(data){session=data;try{if(data)sessionStorage.setItem(STORAGE,JSON.stringify(data));else sessionStorage.removeItem(STORAGE);}catch{}}
function showNotice(text){$('notice').textContent=text;$('notice').hidden=!text;clearTimeout(noticeTimer);if(text)noticeTimer=setTimeout(()=>$('notice').hidden=true,6500);}
function connectStatus(state){$('connection').className='connection '+state;$('connection').replaceChildren(document.createElement('i'),document.createTextNode(state==='online'?' Sunucuya bağlı':state==='offline'?' Bağlantı kesildi':' Bağlanılıyor'));}
function send(event,data={},onSuccess){
 if(!socket.connected){showNotice('Sunucuya bağlantı yok.');return;}
 if(busy)return;
 busy=true;render();
 socket.timeout(7000).emit(event,data,(err,res)=>{
  busy=false;
  if(err||!res?.ok){showNotice(err?'Sunucudan yanıt alınamadı.':res?.error||'İşlem başarısız.');render();return;}
  if(onSuccess)onSuccess(res);
  render();
 });
}
function setSession(res){remember({code:res.code,playerId:res.playerId,token:res.token});if(queuedRoom?.code===session.code){room=queuedRoom;queuedRoom=null;}selection=[];}
function clearSession(){remember(null);room=null;queuedRoom=null;selection=[];render();}
socket.on('connect',()=>{
 online=true;connectStatus('online');
 if(session){
  busy=true;
  socket.timeout(7000).emit('resume-room',session,(err,res)=>{
   busy=false;
   if(err){showNotice('Oturum doğrulanamadı. Sayfayı yenileyebilirsin.');}
   else if(!res?.ok){clearSession();showNotice('Eski oda artık yok. Yeni bir oda kurabilirsin.');}
   else setSession(res);
   render();
  });
 }else render();
});
socket.on('disconnect',()=>{online=false;busy=false;connectStatus('offline');render();});
socket.on('connect_error',()=>{online=false;connectStatus('offline');render();});
socket.on('session-replaced',()=>{clearSession();showNotice('Bu oyuncu oturumu başka bir sekmede açıldı.');});
socket.on('room-update',r=>{
 if(!session||session.code!==r.code){queuedRoom=r;return;}
 const old=room;
 room=r;
 if(!old||old.phase!==r.phase||old.turn!==r.turn||old.round!==r.round||old.status!==r.status)selection=[];
 else if(selection.length){
  const a=r.territories[selection[0]],b=r.territories[selection[1]];
  if(a?.owner!==session.playerId||(r.phase!=='reinforce'&&a.troops<=1))selection=[];
  else if(r.phase==='attack'&&b?.owner===session.playerId)selection=[a.id];
 }
 render();
});
$('create').onclick=()=>send('create-room',{name:$('name').value},setSession);
$('join').onclick=()=>send('join-room',{name:$('name').value,code:$('code').value},setSession);
$('code').addEventListener('keydown',e=>{if(e.key==='Enter')$('join').click();});
$('leave').onclick=()=>{
 if(room?.status==='playing'&&!window.confirm('Ayrılırsan bot senin yerine geçecek. Emin misin?'))return;
 send('leave-room',{},clearSession);
};
$('copy').onclick=async()=>{
 const link=new URL(location.origin);link.searchParams.set('oda',room.code);
 try{await navigator.clipboard.writeText(link.href);showNotice('Davet bağlantısı kopyalandı.');}catch{window.prompt('Arkadaşına gönder:',link.href);}
};
$('botCount').onchange=()=>send('set-ai-count',{count:Number($('botCount').value)});
$('start').onclick=()=>send('start-game');
$('returnLobby').onclick=()=>send('return-lobby');
$('clear').onclick=()=>{selection=[];render();};
$('minus').onclick=()=>{const n=amount();$('count').value=Math.max(1,n-1);renderAction();};
$('plus').onclick=()=>{const n=amount();$('count').value=Math.min(limit,n+1);renderAction();};
$('count').oninput=()=>renderAction();
$('count').onblur=()=>{if(limit)$('count').value=Math.max(1,Math.min(limit,Math.floor(amount())||1));renderAction();};
$('act').onclick=()=>{
 const [from,to]=selection,count=amount();
 if(room.phase==='reinforce')send('reinforce',{territoryId:from,count});
 if(room.phase==='attack')send('attack',{from,to,count});
 if(room.phase==='fortify')send('move-troops',{from,to,count});
};
$('next').onclick=()=>send('end-phase');
function amount(){return Number($('count').value);}
function me(){return session?.playerId;}
function mine(){return room?.status==='playing'&&room.players[room.turn]?.id===me();}
function canAct(){return online&&!busy&&mine();}
function terr(id){return room?.territories[id];}
function owner(id){return room?.players.find(p=>p.id===id);}
function path(from,to){
 if(from===to||terr(from)?.owner!==me()||terr(to)?.owner!==me())return false;
 const q=[from],seen=new Set(q);
 for(const t of q)for(const n of terr(t).neighbors){
  if(seen.has(n)||terr(n).owner!==me())continue;if(n===to)return true;seen.add(n);q.push(n);
 }
 return false;
}
function validTarget(id){
 const a=terr(selection[0]),b=terr(id);if(!a||!b||a.id===b.id)return false;
 if(room.phase==='attack')return b.owner!==me()&&a.neighbors.includes(b.id);
 if(room.phase==='fortify')return path(a.id,b.id);
 return false;
}
function select(id){
 if(!mine()||busy||!online||room.phase==='fortify'&&room.moved)return;
 const t=terr(id),a=terr(selection[0]);
 if(room.phase==='reinforce'){
  if(t.owner!==me()){showNotice('Takviyeyi kendi bölgen üzerine koymalısın.');return;}
  selection=[id];
 }else if(!a){
  if(t.owner!==me()||t.troops<2){showNotice('Önce en az 2 askeri olan kendi bölgenden birini seç.');return;}
  selection=[id];
 }else if(a.id===id){selection=[];}
 else if(validTarget(id)){selection=[a.id,id];}
 else if(t.owner===me()&&t.troops>=2){selection=[id];}
 else {showNotice(room.phase==='attack'?'Saldırı için komşu düşman bölgesi seç.':'Kendi toprakların üzerinden bağlı bir hedef seç.');return;}
 $('count').value=String(maxAmount()||1);render();
}
function maxAmount(){
 const a=terr(selection[0]),b=terr(selection[1]);
 if(!mine()||!a||a.owner!==me())return 0;
 if(room.phase==='reinforce')return room.remaining;
 if(room.phase==='attack'&&b&&validTarget(b.id))return Math.min(3,a.troops-1);
 if(room.phase==='fortify'&&!room.moved&&b&&validTarget(b.id))return a.troops-1;
 return 0;
}
function renderPlayers(id,lobby=false){
 const container=$(id);container.replaceChildren();
 for(const p of room.players){
  const el=document.createElement('div');el.className='player'+(room.status==='playing'&&room.players[room.turn].id===p.id?' active':'')+(!lobby&&p.territoryCount===0?' eliminated':'');
  const dot=document.createElement('span');dot.className='dot';dot.style.setProperty('--p',p.color);
  const info=document.createElement('div');info.className='p-info';
  const name=document.createElement('div');name.className='p-name';name.textContent=p.name+(p.id===me()?' (Sen)':'');
  const sub=document.createElement('div');sub.className='p-sub';
  const label=[p.id===room.hostId?'Oda sahibi':'',p.isAI?'Yapay zekâ':p.connected?'':'Bağlantı yok'].filter(Boolean);
  if(!lobby)label.push(p.territoryCount===0?'Elendi':p.territoryCount+' bölge · '+p.troops+' asker');
  sub.textContent=label.join(' · ')||'İnsan oyuncu';
  info.append(name,sub);el.append(dot,info);
  if(lobby&&!p.isAI&&!p.connected&&room.hostId===me()){
   const kick=document.createElement('button');kick.className='secondary kick';kick.textContent='Çıkar';kick.disabled=busy||!online;kick.onclick=()=>send('kick-offline',{playerId:p.id});el.append(kick);
  }
  container.append(el);
 }
}
function renderBoard(){
 const map=$('map');map.replaceChildren();
 for(const t of room.territories){
  const b=document.createElement('button'),p=owner(t.owner);
  b.className='region'+(t.owner===me()?' own':'')+(selection.includes(t.id)?' selected':'')+(validTarget(t.id)&&mine()?' targetable':'')+(!mine()?' inactive':'');
  b.style.setProperty('--owner',p?.color||'#62778b');
  b.title=t.name+' · '+(p?.name||'—')+' · '+t.troops+' asker';
  b.setAttribute('aria-label',b.title);
  b.setAttribute('aria-pressed',selection.includes(t.id)?'true':'false');
  const n=document.createElement('span');n.className='num';n.textContent=t.troops;
  const name=document.createElement('span');name.className='rname';name.textContent=t.name;
  if(selection.includes(t.id)){
   const pin=document.createElement('span');pin.className='pin';pin.textContent=selection[0]===t.id?'K':'H';b.append(pin);
  }
  b.append(n,name);b.onclick=()=>select(t.id);map.append(b);
 }
}
function renderAction(){
 if(!room||room.status==='lobby')return;
 const phase=room.phase,a=terr(selection[0]),b=terr(selection[1]),myTurn=mine();
 $('actionTitle').textContent=({reinforce:'Asker yerleştir',attack:'Saldırı',fortify:'Asker taşı',finished:'Maç bitti'})[phase];
 $('instructions').textContent=phase==='finished'?'Kazanan belli oldu.':!myTurn?'Diğer oyuncunun hamlesi bekleniyor.':phase==='reinforce'?'Kendi bölgene tıkla ve takviyelerini yerleştir. Kalan: '+room.remaining:phase==='attack'?'Kendi bölgeni, ardından komşu düşman bölgesini seç. Zar sayısını belirle.':room.moved?'Bu tur taşıma hakkını kullandın. Turu bitirebilirsin.':'Kendi kaynak bölgeni ve bağlı kendi hedef bölgene tıkla.';
 $('selectionBox').hidden=phase==='finished';
 $('source').textContent=a?a.name+' · '+a.troops+' asker':'Seçilmedi';
 $('target').textContent=b?b.name+' · '+b.troops+' asker':'Seçilmedi';
 $('targetRow').hidden=phase==='reinforce'||phase==='finished';
 limit=Math.max(0,maxAmount());
 $('countRow').hidden=phase==='finished';
 $('count').max=String(Math.max(1,limit));
 if(amount()>limit&&limit>0)$('count').value=String(limit);
 $('limit').textContent=limit?('En fazla '+limit+(phase==='attack'?' saldırı zarı.':' asker.')):'Önce geçerli bölge seç.';
 $('count').disabled=!canAct()||limit===0;
 $('minus').disabled=$('count').disabled||amount()<=1;
 $('plus').disabled=$('count').disabled||amount()>=limit;
 $('act').textContent=phase==='reinforce'?'Asker yerleştir':phase==='attack'?'Saldır / zar at':'Asker taşı';
 $('act').hidden=phase==='finished';
 $('act').disabled=!canAct()||limit<1||!Number.isSafeInteger(amount())||amount()<1||amount()>limit;
 $('next').hidden=phase==='reinforce'||phase==='finished';
 $('next').textContent=phase==='attack'?'Saldırı aşamasını bitir':'Turu bitir';
 $('next').disabled=!canAct();
 $('clear').hidden=phase==='finished';
 $('clear').disabled=!canAct()||selection.length===0;
}
function renderBattle(){
 const battle=room.lastBattle,el=$('battle');el.hidden=!battle;el.replaceChildren();
 if(!battle)return;
 const heading=document.createElement('b');heading.textContent=terr(battle.from).name+' → '+terr(battle.to).name;el.append(heading);
 for(const [label,values,cls] of [['Saldırı',battle.attackDice,''],['Savunma',battle.defenseDice,'def']]){
  const row=document.createElement('div');row.className='dice-row';row.append(document.createTextNode(label+' '));
  for(const die of values){const d=document.createElement('span');d.className='die '+cls;d.textContent=die;row.append(d);}
  el.append(row);
 }
 const result=document.createElement('div');result.textContent='Kayıp: saldıran '+battle.attackerLost+' / savunan '+battle.defenderLost+(battle.captured?' · Bölge alındı!':'');el.append(result);
}
function render(){
 $('landing').hidden=!!room;$('room').hidden=!room;
 $('create').disabled=!online||busy||!!session;$('join').disabled=!online||busy||!!session;
 if(!room)return;
 $('roomCode').textContent=room.code;$('leave').disabled=!online||busy;
 $('lobby').hidden=room.status!=='lobby';$('play').hidden=room.status==='lobby';
 if(room.status==='lobby'){
  renderPlayers('lobbyPlayers',true);
  const humans=room.players.filter(p=>!p.isAI),bots=room.players.length-humans.length;
  $('capacity').textContent=room.players.length+'/10 oyuncu';
  const host=room.hostId===me();$('hostSettings').hidden=!host;$('waiting').hidden=host;
  $('botCount').replaceChildren();
  for(let i=0;i<=10-humans.length;i++){$('botCount').add(new Option(String(i),String(i),false,i===bots));}
  $('botCount').disabled=!online||busy;
  $('start').disabled=!online||busy||room.players.length<2||humans.some(p=>!p.connected);
  $('lobbyInfo').textContent=room.players.length<2?'Başlamak için en az bir oyuncu veya bot ekle.':humans.some(p=>!p.connected)?'Çevrim dışı oyuncunun dönmesini bekle veya çıkar.':'Maç başlamaya hazır.';
  return;
 }
 $('round').textContent='TUR '+room.round;
 const p=room.players[room.turn];$('turnName').textContent=room.status==='finished'?'Oyun tamamlandı':p.name+(mine()?' (Sen)':'');
 $('turnHint').textContent=room.status==='finished'?'':mine()?'Sıra sende':p.isAI||!p.connected?'Yapay zekâ oynuyor…':'Oyuncunun hamlesi bekleniyor.';
 ['reinforce','attack','fortify'].forEach((phase,i)=>$('phase'+(i+1)).classList.toggle('active',room.phase===phase));
 $('winner').hidden=room.status!=='finished';$('winnerName').textContent=room.winner?(owner(room.winner)?.name||'Oyuncu')+' kazandı!':'';
 $('returnLobby').hidden=room.hostId!==me();$('returnLobby').disabled=!online||busy;
 renderPlayers('gamePlayers');renderBoard();renderAction();renderBattle();
 $('log').replaceChildren(...room.log.slice().reverse().map(line=>{const div=document.createElement('div');div.textContent=line;return div;}));
}
render();
