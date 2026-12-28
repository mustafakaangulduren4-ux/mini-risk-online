'use strict';
const $=id=>document.getElementById(id),{maps:MAPS,resources:RES}=window.MAP_DATA;
const socket=io(),STORAGE='mini-risk-session-v30',difficultyNames={easy:'Kolay',medium:'Orta',hard:'Zor'},phaseNames={reinforce:'Takviye',attack:'Saldırı',fortify:'Asker taşıma',finished:'Maç bitti'};
let room=null,queued=null,session=null,selection=[],inspected=null,zoneFocus=null,online=false,busy=false,limit=0,noticeTimer,deadline=0,unlockTimer,lastSeq=0,anim=null,animTimers=[],rollTimer=null,renderedMap=null,nodes=[],arrowLayer=null,floatLayer=null,zoom=1,activityKey='',soundOn=true,audio=null;
try{session=JSON.parse(sessionStorage.getItem(STORAGE)||'null');soundOn=localStorage.getItem('mini-risk-sound')!=='off';}catch{}
const urlCode=new URL(location.href).searchParams.get('oda');if(urlCode)$('code').value=urlCode.toUpperCase().slice(0,6);
function remember(data){session=data;try{data?sessionStorage.setItem(STORAGE,JSON.stringify(data)):sessionStorage.removeItem(STORAGE);}catch{}}
function showNotice(text){$('notice').textContent=text;$('notice').hidden=!text;clearTimeout(noticeTimer);if(text)noticeTimer=setTimeout(()=>$('notice').hidden=true,5500);}
function connection(state){$('connection').className='connection '+state;$('connection').replaceChildren(document.createElement('i'),document.createTextNode(state==='online'?' Sunucuya bağlı':state==='offline'?' Bağlantı kesildi':' Bağlanılıyor'));}
function refreshSound(){$('sound').textContent=soundOn?'🔊 Ses açık':'🔇 Ses kapalı';$('sound').setAttribute('aria-pressed',String(soundOn));}
function unlockSound(){if(!soundOn)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}}
document.addEventListener('pointerdown',unlockSound,{passive:true});document.addEventListener('keydown',unlockSound);
$('sound').onclick=()=>{soundOn=!soundOn;try{localStorage.setItem('mini-risk-sound',soundOn?'on':'off');}catch{}refreshSound();if(soundOn){unlockSound();playSound('turn');}};
function tone(freq,start=.0,duration=.09,amp=.04,type='sine'){if(!soundOn||!audio||audio.state!=='running')return;try{const t=audio.currentTime+start,o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(amp,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+duration+.01);}catch{}}
function playSound(kind){if(kind==='roll'){for(let i=0;i<7;i++)tone(140+Math.random()*420,i*.095,.045,.025,'triangle');}
 else if(kind==='turn'){tone(540,0,.11);tone(780,.13,.13);}else if(kind==='capture'){tone(440,0,.09);tone(660,.10,.10);tone(880,.21,.13);}else if(kind==='move'){tone(380,0,.08);tone(540,.09,.08);}else tone(kind==='attack'?230:620,0,.1,.035,'triangle');}
refreshSound();
function send(event,data={},onSuccess){
 if(!socket.connected){showNotice('Sunucuya bağlantı yok.');return;}
 if(busy)return;
 busy=true;render();
 socket.timeout(7000).emit(event,data,(err,res)=>{
  busy=false;if(err||!res?.ok){showNotice(err?'Sunucudan yanıt alınamadı.':res?.error||'İşlem başarısız.');render();return;}
  if(onSuccess)onSuccess(res);render();
 });
}
function setSession(res){remember({code:res.code,playerId:res.playerId,token:res.token});if(queued?.code===session.code){const next=queued;queued=null;receive(next);}selection=[];}
function clearAnim(){animTimers.forEach(clearTimeout);animTimers=[];clearInterval(rollTimer);rollTimer=null;anim=null;activityKey='';}
function clearSession(){remember(null);room=null;queued=null;selection=[];inspected=null;zoneFocus=null;lastSeq=0;deadline=0;clearAnim();clearTimeout(unlockTimer);renderedMap=null;render();}
socket.on('connect',()=>{
 online=true;connection('online');
 if(session){busy=true;socket.timeout(7000).emit('resume-room',session,(err,res)=>{busy=false;if(err)showNotice('Oturum doğrulanamadı. Sayfayı yenileyebilirsin.');else if(!res?.ok){clearSession();showNotice('Eski oda artık yok. Yeni bir oda kurabilirsin.');}else setSession(res);render();});}
 else render();
});
socket.on('disconnect',()=>{online=false;busy=false;connection('offline');render();});
socket.on('connect_error',()=>{online=false;connection('offline');render();});
socket.on('session-replaced',()=>{clearSession();showNotice('Bu oyuncu oturumu başka bir sekmede açıldı.');});
socket.on('room-update',r=>{if(!session||session.code!==r.code){queued=r;return;}receive(r);});
function receive(r){
 const prior=room,changed=!prior||prior.code!==r.code||prior.mapId!==r.mapId;
 deadline=performance.now()+r.busyMs;clearTimeout(unlockTimer);
 if(r.busyMs>0)unlockTimer=setTimeout(render,r.busyMs+50);
 if(changed){clearAnim();lastSeq=0;inspected=null;zoneFocus=null;renderedMap=null;zoom=1;}
 if(!prior||prior.phase!==r.phase||prior.turn!==r.turn||prior.round!==r.round||prior.status!==r.status||changed)selection=[];
 room=r;
 if(selection.length){const a=terr(selection[0]),b=terr(selection[1]);if(a?.owner!==me()||(r.phase!=='reinforce'&&a.troops<=1))selection=[];else if(r.phase==='attack'&&b?.owner===me())selection=[a.id];}
 if(r.status==='lobby'){clearAnim();lastSeq=r.sequence;activityKey='';}
 else if(r.activity&&r.sequence>lastSeq){
  lastSeq=r.sequence;
  if(prior&&prior.code===r.code&&r.busyMs>0)startAnim(r.activity,prior,r.busyMs);else{clearAnim();activityKey='';}
 }
 if(anim&&r.sequence!==anim.action.id)clearAnim();
 render();
}
function startAnim(action,prior,ms){
 clearAnim();const stage=action.kind==='attack'||action.kind==='reinforce'||action.kind==='move'?'before':'result';
 anim={action,prior,stage,started:performance.now()};
 if(action.kind==='attack'){playSound('roll');rollTimer=setInterval(()=>{document.querySelectorAll('.die.rolling').forEach(d=>d.textContent=diceFace(1+Math.floor(Math.random()*6)));},85);}
 else if(action.kind==='turn')playSound('turn');
 else if(action.kind==='phase')playSound('move');
 const revealDelay=Math.max(80,Math.min(ms-120,Math.round(ms*(action.kind==='attack'?.43:.38))));
 if(stage==='before')animTimers.push(setTimeout(()=>{
  if(!anim||anim.action.id!==action.id)return;anim.stage='result';clearInterval(rollTimer);rollTimer=null;activityKey='';playSound(action.kind==='attack'?(action.captured?'capture':'attack'):action.kind);render();
 },revealDelay));
 animTimers.push(setTimeout(()=>{if(anim?.action.id===action.id){clearAnim();render();}},ms+35));
}
function locked(){return !!anim||performance.now()<deadline-10;}
function presented(){return anim?.stage==='before'&&anim.prior?.status==='playing'?anim.prior:room;}
function me(){return session?.playerId;}
function mine(){return room?.status==='playing'&&room.players[room.turn]?.id===me();}
function canAct(){return online&&!busy&&!locked()&&mine();}
function terr(id,source=room){return source?.territories[id];}
function owner(id,source=room){return source?.players.find(p=>p.id===id);}
function mapDef(){return MAPS[room?.mapId||$('createMap').value];}
function amount(){return Number($('count').value);}
$('create').onclick=()=>send('create-room',{name:$('name').value,mapId:$('createMap').value},setSession);
$('join').onclick=()=>send('join-room',{name:$('name').value,code:$('code').value},setSession);
$('code').onkeydown=e=>{if(e.key==='Enter')$('join').click();};
$('createMap').onchange=()=>renderLanding();
$('leave').onclick=()=>{if(room?.status==='playing'&&!confirm('Ayrılırsan bot senin yerine geçecek. Emin misin?'))return;send('leave-room',{},clearSession);};
$('copy').onclick=async()=>{const link=new URL(location.origin);link.searchParams.set('oda',room.code);try{await navigator.clipboard.writeText(link.href);showNotice('Davet bağlantısı kopyalandı.');}catch{prompt('Arkadaşına gönder:',link.href);}};
$('botCount').onchange=()=>send('set-ai-count',{count:Number($('botCount').value)});
$('difficulty').onchange=()=>send('set-difficulty',{difficulty:$('difficulty').value});
$('start').onclick=()=>send('start-game');$('returnLobby').onclick=()=>send('return-lobby');
$('clear').onclick=()=>{selection=[];render();};
$('minus').onclick=()=>{$('count').value=Math.max(1,amount()-1);renderAction();};
$('plus').onclick=()=>{$('count').value=Math.min(limit,amount()+1);renderAction();};
$('count').oninput=()=>renderAction();$('count').onblur=()=>{if(limit)$('count').value=Math.max(1,Math.min(limit,Math.floor(amount())||1));renderAction();};
document.querySelectorAll('[data-dice]').forEach(b=>b.onclick=()=>{$('count').value=b.dataset.dice;renderAction();});
$('act').onclick=()=>{
 const [from,to]=selection,count=amount();
 if(room.phase==='reinforce')send('reinforce',{territoryId:from,count});
 if(room.phase==='attack')send('attack',{from,to,count});
 if(room.phase==='fortify')send('move-troops',{from,to,count});
};
$('next').onclick=()=>send('end-phase');
$('inspectSelect').onchange=()=>{if($('inspectSelect').value!=='')selectTerritory(Number($('inspectSelect').value));};
$('zoomIn').onclick=()=>setZoom(Math.min(2.5,zoom+.25));$('zoomOut').onclick=()=>setZoom(Math.max(1,zoom-.25));$('zoomReset').onclick=()=>setZoom(1);
function setZoom(n){zoom=n;$('map').style.width=n===1?'':(n*100)+'%';$('map').classList.toggle('zoomed',n>1);$('zoomReset').textContent=Math.round(n*100)+'%';if(n===1){$('mapFrame').scrollTo(0,0);} $('zoomOut').disabled=n<=1;$('zoomIn').disabled=n>=2.5;}
function pathOwned(from,to){
 if(from===to||terr(from)?.owner!==me()||terr(to)?.owner!==me())return false;
 const q=[from],seen=new Set(q);for(const t of q)for(const n of terr(t).neighbors){if(seen.has(n)||terr(n).owner!==me())continue;if(n===to)return true;seen.add(n);q.push(n);}return false;
}
function validTarget(id){const a=terr(selection[0]),b=terr(id);if(!a||!b||a.id===b.id)return false;if(room.phase==='attack')return b.owner!==me()&&a.neighbors.includes(b.id);if(room.phase==='fortify')return pathOwned(a.id,b.id);return false;}
function selectTerritory(id){
 const t=terr(id);if(!t)return;inspected=id;
 if(!canAct()||room.phase==='fortify'&&room.moved){render();return;}
 const a=terr(selection[0]);
 if(room.phase==='reinforce'){
  if(t.owner!==me()){showNotice('Takviyeyi kendi bölgene koymalısın.');render();return;}selection=[id];
 }else if(!a){
  if(t.owner!==me()||t.troops<2){showNotice('Önce en az 2 askeri olan kendi bölgeni seç.');render();return;}selection=[id];
 }else if(a.id===id)selection=[];
 else if(validTarget(id))selection=[a.id,id];
 else if(t.owner===me()&&t.troops>=2)selection=[id];
 else{showNotice(room.phase==='attack'?'Saldırı için komşu düşman bölgesi seç.':'Kendi toprakların üzerinden bağlı hedef seç.');render();return;}
 $('count').value=String(maxAmount()||1);render();
}
function maxAmount(){
 const a=terr(selection[0]),b=terr(selection[1]);if(!mine()||!a||a.owner!==me())return 0;
 if(room.phase==='reinforce')return room.remaining;
 if(room.phase==='attack'&&b&&validTarget(b.id))return Math.min(3,a.troops-1);
 if(room.phase==='fortify'&&!room.moved&&b&&validTarget(b.id))return a.troops-1;
 return 0;
}
function elem(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
const NS='http://www.w3.org/2000/svg';
function svgEl(tag,attrs={},text){const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(text!==undefined)el.textContent=text;return el;}
function preview(map){
 const svg=svgEl('svg',{viewBox:map.viewBox,role:'img','aria-label':map.name,class:'map-preview'});
 for(const t of map.territories){const c=map.zones.find(z=>z.id===t.zone).color;for(const d of t.paths)svg.append(svgEl('path',{d,fill:c,stroke:'#132435','stroke-width':1.4,'stroke-linejoin':'round','vector-effect':'non-scaling-stroke'}));}
 return svg;
}
let landingMapId=null;
function renderLanding(){const id=$('createMap').value;if(landingMapId===id)return;landingMapId=id;$('landingMap').replaceChildren(preview(MAPS[id]));}
function renderLobbyMaps(){
 const box=$('mapChoices');box.replaceChildren();const host=room.hostId===me();
 for(const map of Object.values(MAPS)){
  const b=elem('button','map-choice'+(room.mapId===map.id?' selected':''));b.disabled=!host||busy||!online;b.setAttribute('aria-pressed',String(room.mapId===map.id));b.append(preview(map),elem('strong','',map.name),elem('small','',map.subtitle));
  b.onclick=()=>send('set-map',{mapId:map.id});box.append(b);
 }
 $('mapTitle').textContent=mapDef().subtitle;
}
function renderPlayers(id,lobby=false,source=room){
 const box=$(id);box.replaceChildren();
 for(const p of source.players){
  const row=elem('div','player'+(source.status==='playing'&&source.players[source.turn]?.id===p.id?' active':'')+(!lobby&&p.territoryCount===0?' eliminated':''));
  row.style.setProperty('--p',p.color);const dot=elem('span','dot'),info=elem('div','p-info');
  const name=elem('div','p-name',p.name+(p.id===me()?' (Sen)':''));
  const labels=[p.id===source.hostId?'Oda sahibi':'',p.isAI?'Bot · '+difficultyNames[p.difficulty]:!p.connected?'Çevrim dışı · bot devralır':''].filter(Boolean);
  if(!lobby)labels.push(p.territoryCount===0?'Elendi':p.territoryCount+' bölge · '+p.troops+' asker');
  info.append(name,elem('div','p-sub',labels.join(' · ')||'İnsan oyuncu'));row.append(dot,info);
  if(!lobby&&p.territoryCount>0){const b=elem('span','p-income','+'+p.income.total);b.title='Sonraki tur tahmini takviye';row.append(b);}
  if(lobby&&source.hostId===me()&&p.isAI){
   const sel=elem('select','per-bot');sel.setAttribute('aria-label',p.name+' zorluğu');
   for(const [value,text] of Object.entries(difficultyNames))sel.add(new Option(text,value,false,value===p.difficulty));
   sel.disabled=!online||busy;sel.onchange=()=>send('set-difficulty',{difficulty:sel.value,playerId:p.id});row.append(sel);
  }
  if(lobby&&source.hostId===me()&&!p.isAI&&!p.connected){const kick=elem('button','secondary kick','Çıkar');kick.disabled=busy||!online;kick.onclick=()=>send('kick-offline',{playerId:p.id});row.append(kick);}
  box.append(row);
 }
}
function buildMap(){
 const map=mapDef(),svg=svgEl('svg',{viewBox:map.viewBox,role:'group','aria-label':map.name+' oyun haritası'});
 const defs=svgEl('defs');for(const [id,c] of [['mapArrow','#fff3d2'],['moveArrow','#a4ffcf']]){const marker=svgEl('marker',{id,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:5,markerHeight:5,orient:'auto-start-reverse'});marker.append(svgEl('path',{d:'M0 0 L10 5 L0 10 Z',fill:c}));defs.append(marker);}svg.append(defs);
 const shapes=svgEl('g'),labels=svgEl('g');arrowLayer=svgEl('g',{'aria-hidden':'true'});floatLayer=svgEl('g',{'aria-hidden':'true'});
 nodes=[];
 for(const t of map.territories){
  const shape=svgEl('g',{class:'geo-territory',role:'button',tabindex:0,'data-region':t.id});
  const title=svgEl('title');shape.append(title);for(const d of t.paths)shape.append(svgEl('path',{d,class:'map-shape'}));for(const d of t.internalPaths||[])shape.append(svgEl('path',{d,class:'map-internal'}));shapes.append(shape);
  shape.addEventListener('click',()=>selectTerritory(t.id));shape.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectTerritory(t.id);}});
  const label=svgEl('g',{class:'map-label','data-label':t.id});
  const [x,y]=t.label,[ax,ay]=t.anchor,w=map.id==='usa'?62:54,h=map.id==='usa'?42:39;
  if(Math.abs(ax-x)+Math.abs(ay-y)>2)label.append(svgEl('line',{x1:ax,y1:ay,x2:x,y2:y}));
  const badge=svgEl('g',{transform:'translate('+x+' '+y+')'});badge.append(svgEl('rect',{x:-w/2,y:-h/2,width:w,height:h}));
  badge.append(svgEl('text',{x:0,y:-7,'text-anchor':'middle',class:'abbr'},t.short));
  const num=svgEl('text',{x:-9,y:14,'text-anchor':'middle',class:'number'},'0');badge.append(num,svgEl('text',{x:w/2-6,y:12,'text-anchor':'end',class:'resource'},RES[t.resource].symbol));label.append(badge);labels.append(label);
  label.addEventListener('click',()=>selectTerritory(t.id));nodes[t.id]={shape,label,title,num,def:t};
 }
 svg.append(shapes,labels,arrowLayer,floatLayer);
 $('map').className='geo-map '+map.id;$('map').replaceChildren(svg);renderedMap=map.id;setZoom(zoom);
 $('inspectSelect').replaceChildren(new Option('Bölge seç…',''));for(const t of map.territories)$('inspectSelect').add(new Option(t.name,String(t.id)));
 $('resourceLegend').replaceChildren(...Object.values(RES).map(res=>resourcePill(res)));
}
function blendHex(hex){const x=hex.replace('#',''),base=[23,41,61];return '#'+[0,2,4].map((i,j)=>Math.round(parseInt(x.slice(i,i+2),16)*.66+base[j]*.34).toString(16).padStart(2,'0')).join('');}
function resourcePill(res){const e=elem('span','resource-pill');e.style.setProperty('--res',res.color);e.append(elem('b','',res.symbol),document.createTextNode(res.name));return e;}
function renderBoard(){
 if(renderedMap!==room.mapId||!nodes.length)buildMap();
 const map=mapDef(),source=presented(),a=anim?.action,stage=anim?.stage;
 for(const t of source.territories){
  const n=nodes[t.id],p=owner(t.owner,source),c=p?.color||'#65798a',z=map.zones.find(x=>x.id===t.zone),events=[];
  if(a){if(a.from===t.id&&stage==='before')events.push('event-source');if(a.to===t.id&&stage==='before')events.push(a.kind==='attack'?'event-target':'event-source');
   if(a.to===t.id&&stage==='result')events.push(a.captured?'event-capture':a.kind==='attack'?'event-target':'event-gain');if(a.from===t.id&&stage==='result'&&a.kind==='move')events.push('event-source');}
  const classes=[t.owner===me()?'own':'',selection.includes(t.id)?'selected':'',mine()&&validTarget(t.id)?'targetable':'',zoneFocus===t.zone?'zone-focus':'',...events].filter(Boolean).join(' ');
  n.shape.setAttribute('class','geo-territory '+classes);n.label.setAttribute('class','map-label '+classes);
  for(const node of [n.shape,n.label]){node.style.setProperty('--color',c);node.style.setProperty('--fill',blendHex(c));node.style.setProperty('--resource',RES[t.resource].color);node.style.setProperty('--zone',z.color);}
  n.num.textContent=t.troops;n.title.textContent=t.name+' · '+(p?.name||'—')+' · '+t.troops+' asker · '+RES[t.resource].name+' · '+z.name;
  n.shape.setAttribute('aria-label',n.title.textContent);n.shape.setAttribute('aria-pressed',String(selection.includes(t.id)));
 }
 const arrowKey=a?.id+':'+stage;
 if(arrowLayer.dataset.key!==arrowKey){
  arrowLayer.dataset.key=arrowKey;arrowLayer.replaceChildren();floatLayer.replaceChildren();
  if(a&&a.from!==undefined&&a.to!==undefined){
   const [x1,y1]=map.territories[a.from].anchor,[x2,y2]=map.territories[a.to].anchor,mx=(x1+x2)/2,my=(y1+y2)/2,delta=Math.min(25,Math.hypot(x2-x1,y2-y1)*.15);
   arrowLayer.append(svgEl('path',{d:`M${x1},${y1} Q${mx},${my-delta} ${x2},${y2}`,class:'map-arrow'+(a.kind==='move'?' move':''),'marker-end':a.kind==='move'?'url(#moveArrow)':'url(#mapArrow)'}));
  }
  if(a&&stage==='result'){
   const float=(id,text,loss=false)=>{if(id===undefined||!text)return;const [x,y]=map.territories[id].label;floatLayer.append(svgEl('text',{x,y:y-20,'text-anchor':'middle',class:'float-count'+(loss?' loss':'')},text));};
   if(a.kind==='reinforce')float(a.to,'+'+a.count);
   if(a.kind==='move'){float(a.from,'−'+a.count,true);float(a.to,'+'+a.count);}
   if(a.kind==='attack'){if(a.attackerLost)float(a.from,'−'+a.attackerLost,true);if(a.captured)float(a.to,'+'+a.moved);else if(a.defenderLost)float(a.to,'−'+a.defenderLost,true);}
  }
 }
 $('boardTitle').textContent=map.name;$('boardSubtitle').textContent=map.subtitle;
 $('inspectSelect').value=inspected===null?'':String(inspected);renderInspect();
}
function renderInspect(){
 const box=$('inspect'),source=presented(),t=terr(inspected,source);box.replaceChildren();
 if(!t){box.append(elem('span','hint','Bir bölgenin ayrıntılarını görmek için haritada bölgeye tıkla.'));return;}
 const p=owner(t.owner,source),z=mapDef().zones.find(x=>x.id===t.zone);
 const dot=elem('span','dot');dot.style.setProperty('--p',p?.color||'#78899b');
 box.append(dot,elem('b','',t.name),elem('span','detail',(p?.name||'—')+' · '+t.troops+' asker'),resourcePill(RES[t.resource]),elem('span','detail',z.name+' · tamamı +'+z.bonus+' asker'));
}
function renderZones(source){
 const box=$('zones');box.replaceChildren();const p=owner(me(),source);
 for(const z of mapDef().zones){
  const count=z.territories.filter(id=>terr(id,source).owner===me()).length,all=z.territories.length,complete=count===all;
  const keeper=source.players.find(p=>z.territories.every(i=>terr(i,source).owner===p.id));
  const row=elem('button','zone'+(zoneFocus===z.id?' selected':'')+(complete?' complete':''));row.style.setProperty('--z',z.color);
  const top=elem('div','zone-head');top.append(elem('span','',z.name),elem('span','','+'+z.bonus));
  const meta=elem('div','zone-meta');meta.append(elem('span','',count+'/'+all+' sende'),elem('span','',keeper?(keeper.id===me()?'Tamamlandı':keeper.name):'Bölünmüş'));
  const track=elem('div','zone-track'),bar=elem('i');bar.style.width=(count/all*100)+'%';track.append(bar);row.append(top,meta,track);
  row.onclick=()=>{zoneFocus=zoneFocus===z.id?null:z.id;renderBoard();renderZones(source);};box.append(row);
 }
 const box2=$('myEconomy');box2.replaceChildren();if(p){box2.append(elem('div','muted','SONRAKİ TUR TAHMİNİ'),elem('b','', '+'+p.income.total+' asker'),elem('div','hint',p.income.resources.length+'/6 farklı kaynak · +'+p.income.resourceBonus+' asker'));const line=elem('div','resource-legend');for(const k of p.income.resources)line.append(resourcePill(RES[k]));box2.append(line);}
}
function renderAction(){
 if(!room||room.status==='lobby')return;
 const phase=room.phase,shown=presented().phase,a=terr(selection[0]),b=terr(selection[1]),turn=mine(),lock=locked();
 $('actionTitle').textContent=({reinforce:'Asker yerleştir',attack:'Saldırı',fortify:'Asker taşı',finished:'Maç bitti'})[shown]||phaseNames[phase];
 $('actionBadge').textContent=lock?'Hamle gösteriliyor':turn?'Sıra sende':room.status==='finished'?'Bitti':'Bekleniyor';
 $('instructions').textContent=room.status==='finished'?'Kazanan belli oldu.':lock?'Hamlenin animasyonu gösteriliyor.':!turn?'Diğer oyuncunun hamlesi bekleniyor.':phase==='reinforce'?'Kendi bölgeni seç ve kalan '+room.remaining+' askeri yerleştir.':phase==='attack'?'Kendi bölgeni, ardından komşu düşmanı seç. Kaç zar atacağını belirle.':room.moved?'Taşıma hakkını kullandın. Turu bitirebilirsin.':'Kendi bölgelerinden bağlı bir hedef seç.';
 $('selectionBox').hidden=phase==='finished';$('source').textContent=a?a.name+' · '+a.troops+' asker':'Seçilmedi';$('target').textContent=b?b.name+' · '+b.troops+' asker':'Seçilmedi';
 $('sourceResource').textContent=a?RES[a.resource].name+' · '+mapDef().zones.find(z=>z.id===a.zone).name:'';
 $('targetResource').textContent=b?RES[b.resource].name+' · '+mapDef().zones.find(z=>z.id===b.zone).name:'';
 $('targetRow').hidden=phase==='reinforce'||phase==='finished';$('countRow').hidden=phase==='finished';$('countLabel').textContent=phase==='attack'?'Saldırı zarı (1–3)':'Asker sayısı';
 limit=Math.max(0,maxAmount());$('count').max=String(Math.max(1,limit));if(amount()>limit&&limit>0)$('count').value=String(limit);
 $('limit').textContent=limit?('En fazla '+limit+(phase==='attack'?' zar. Kaynakta en az 1 asker kalır.':' asker.')):'Önce geçerli bölge seç.';
 $('count').disabled=!canAct()||limit===0;$('minus').disabled=$('count').disabled||amount()<=1;$('plus').disabled=$('count').disabled||amount()>=limit;
 $('diceChoices').hidden=phase!=='attack';document.querySelectorAll('[data-dice]').forEach(d=>{const n=Number(d.dataset.dice);d.disabled=!canAct()||n>limit;d.classList.toggle('selected',n===amount()&&limit>0);});
 $('act').textContent=phase==='reinforce'?'Asker yerleştir':phase==='attack'?'Saldır · zar at':'Asker taşı';$('act').hidden=phase==='finished';$('act').disabled=!canAct()||limit<1||!Number.isSafeInteger(amount())||amount()<1||amount()>limit;
 $('next').hidden=phase==='reinforce'||phase==='finished';$('next').textContent=phase==='attack'?'Saldırı aşamasını bitir':'Turu bitir';$('next').disabled=!canAct();
 $('clear').hidden=phase==='finished';$('clear').disabled=!canAct()||selection.length===0;$('battleHelp').hidden=phase!=='attack';
}
function diceFace(n){return ['','⚀','⚁','⚂','⚃','⚄','⚅'][n];}
function diceTeam(label,values,def,rolling){
 const team=elem('div','dice-team'),head=elem('div','team-label');head.append(elem('span','',label),elem('span','',values.length+' zar'));team.append(head);
 const line=elem('div','dice-line');for(const num of values){const d=elem('div','die'+(def?' def':'')+(rolling?' rolling':''),diceFace(rolling?1+Math.floor(Math.random()*6):num));d.title=rolling?'Zar atılıyor':String(num);d.setAttribute('aria-label',rolling?'Zar atılıyor':'Zar '+num);line.append(d);}team.append(line);return team;
}
function renderActivity(){
 const a=room.activity,live=!!anim,rolling=live&&anim.stage==='before'&&a?.kind==='attack',stage=live?anim.stage:'result',key=(a?.id||0)+':'+stage+':'+live+':'+room.status;
 if(activityKey===key)return;activityKey=key;const box=$('activity');box.replaceChildren();box.className='activity'+(a?' activity-'+a.kind:'')+(live?' live':'');
 if(!a){box.append(elem('div','activity-title','Maç başladı'));return;}
 box.style.setProperty('--actor',a.actorColor);const top=elem('div','activity-top'),actor=elem('span','actor-chip');actor.append(elem('i'),document.createTextNode(a.actorName+(a.isBot?' · Bot':'')));top.append(actor);
 const title=elem('span','activity-title');top.append(title);box.append(top);const name=id=>terr(id)?.name||'—';
 if(a.kind==='turn'){title.textContent='Sıra değişti · '+phaseNames[a.nextPhase];box.append(elem('div','activity-text',`+${a.income.total} takviye: temel ${a.income.base} + kaynak ${a.income.resourceBonus} + kuşak ${a.income.zoneBonus}`));}
 else if(a.kind==='reinforce'){title.textContent=(stage==='before'?'Asker yerleştiriyor':'Takviye tamamlandı')+' · '+name(a.to);box.append(elem('div','activity-text',`+${a.count} asker`+(stage==='result'?` · ${a.before} → ${a.after} asker · kalan ${a.remaining}`:'')));if(stage==='result'&&a.nextPhase==='attack')box.append(elem('div','bonus-banner','Saldırı aşaması başladı.'));}
 else if(a.kind==='move'){title.textContent=(stage==='before'?'Asker taşıyor':'Asker taşıdı')+' · '+name(a.from)+' → '+name(a.to);box.append(elem('div','activity-text',a.count+' asker'+(stage==='result'?' hedefe ulaştı.':' yolda…')));}
 else if(a.kind==='phase'){title.textContent=phaseNames[a.nextPhase]+' aşamasına geçti';box.append(elem('div','activity-text','İstersen bir kez asker taşı veya turu bitir.'));}
 else if(a.kind==='attack'){
  title.textContent=name(a.from)+' → '+name(a.to)+(rolling?' · Zarlar atılıyor…':'');
  const dice=elem('div','dice-result');dice.append(diceTeam('Saldıran · '+a.actorName,a.attackDice,false,rolling),diceTeam('Savunan · '+a.defenderName,a.defenseDice,true,rolling));box.append(dice);
  if(!rolling){
   const pairs=elem('div','pair-list');
   for(const p of a.pairs)pairs.append(elem('span','pair '+(p.winner==='attacker'?'win':'lose'),p.attacker+(p.winner==='attacker'?' > ':p.attacker===p.defender?' = ':' < ')+p.defender+' → '+(p.winner==='attacker'?'Savunan −1':'Saldıran −1')));
   if(a.attackDice.length>a.pairs.length)pairs.append(elem('span','pair',a.attackDice.slice(a.pairs.length).join(', ')+' eşleşmedi'));
   if(a.defenseDice.length>a.pairs.length)pairs.append(elem('span','pair',a.defenseDice.slice(a.pairs.length).join(', ')+' savunma zarı eşleşmedi'));box.append(pairs);
   const result=elem('div','outcome'+(a.captured?' capture':''));result.append(elem('strong','',a.captured?'Bölge ele geçirildi!':'Bölge henüz alınmadı.'),elem('span','',`Saldıran −${a.attackerLost} · savunan −${a.defenderLost}`),elem('span','',a.captured?a.moved+' asker yerleşti.':a.defendersRemaining+' savunma askeri kaldı.'));box.append(result);
   if(a.captured){box.append(elem('div','activity-text','Kazanılan kaynak: '+RES[a.resource].name+(a.eliminated?' · '+a.defenderName+' elendi.':'')));for(const z of a.earnedZones)box.append(elem('div','bonus-banner',z.name+' tamamlandı · sonraki tur +'+z.bonus+' asker!'));for(const z of a.lostZones)box.append(elem('div','activity-text',a.defenderName+' '+z.name+' bonusunu kaybetti.'));}
  }
 }
 if(live){const progress=elem('div','progress'),bar=elem('i');bar.style.setProperty('--duration',Math.max(100,deadline-performance.now())+'ms');progress.append(bar);box.append(progress);}
}
function render(){
 $('landing').hidden=!!room;$('room').hidden=!room;$('create').disabled=!online||busy||!!session;$('join').disabled=!online||busy||!!session;renderLanding();
 if(!room)return;
 $('roomCode').textContent=room.code;$('leave').disabled=!online||busy;$('lobby').hidden=room.status!=='lobby';$('play').hidden=room.status==='lobby';
 if(room.status==='lobby'){
  renderLobbyMaps();renderPlayers('lobbyPlayers',true);
  const humans=room.players.filter(p=>!p.isAI),bots=room.players.length-humans.length,host=room.hostId===me();
  $('capacity').textContent=room.players.length+'/10 oyuncu';$('hostSettings').hidden=!host;$('waiting').hidden=host;
  $('botCount').replaceChildren();for(let i=0;i<=10-humans.length;i++)$('botCount').add(new Option(String(i),String(i),false,i===bots));
  $('difficulty').value=room.botDifficulty;$('difficultyHint').textContent={easy:'Daha az saldırır, fırsatları bazen kaçırır.',medium:'Avantajlı saldırıları değerlendirir, kaynaklara önem verir.',hard:'Kuşakları tamamlamaya, bonusları bozmaya ve güçlü cephe kurmaya odaklanır.'}[room.botDifficulty];
  $('difficulty').disabled=$('botCount').disabled=!online||busy;$('start').disabled=!online||busy||room.players.length<2||humans.some(p=>!p.connected);
  $('lobbyInfo').textContent=room.players.length<2?'Başlamak için bir arkadaş veya bot ekle.':humans.some(p=>!p.connected)?'Çevrim dışı oyuncunun dönmesini bekle veya çıkar.':'Maç başlamaya hazır.';return;
 }
 const source=presented(),p=source.players[source.turn],inc=source.income||{base:0,resourceBonus:0,zoneBonus:0,total:0};
 $('round').textContent='TUR '+source.round;$('turnDot').style.background=p?.color||'#7abaff';$('turnName').textContent=source.status==='finished'?'Oyun tamamlandı':p.name+(p.id===me()?' (Sen)':'');$('turnHint').textContent=source.status==='finished'?'':locked()?'Hamle gösteriliyor…':mine()?'Sıra sende':p.isAI||!p.connected?'Yapay zekâ oynuyor…':'Oyuncunun hamlesi bekleniyor.';
 const phases=['reinforce','attack','fortify'],index=phases.indexOf(source.phase);phases.forEach((phase,i)=>{const e=$('phase'+(i+1));e.classList.toggle('active',source.phase===phase);e.classList.toggle('passed',index>i);});
 $('incomeTotal').textContent='+'+inc.total;$('baseIncome').textContent='+'+inc.base;$('resourceIncome').textContent='+'+inc.resourceBonus;$('zoneIncome').textContent='+'+inc.zoneBonus;$('remainingIncome').textContent=source.remaining;
 $('winner').hidden=source.status!=='finished';$('winnerName').textContent=room.winner?(owner(room.winner)?.name||'Oyuncu')+' kazandı!':'';$('returnLobby').hidden=room.hostId!==me();$('returnLobby').disabled=!online||busy||locked();
 $('playerCount').textContent=source.players.filter(x=>x.territoryCount>0).length+'/'+source.players.length;renderPlayers('gamePlayers',false,source);renderBoard();renderZones(source);renderAction();renderActivity();
 $('log').replaceChildren(...source.log.slice().reverse().map(line=>elem('div','',line)));
}
render();
