'use strict';
const $=id=>document.getElementById(id),{maps:MAPS,resources:RES}=window.MAP_DATA;
const socket=io(),STORAGE='kusak-hakimiyeti-v43',difficultyNames={easy:'Kolay',medium:'Orta',hard:'Zor'},phaseNames={reinforce:'Takviye',attack:'Saldırı',fortify:'Asker taşıma',finished:'Maç bitti'};
let attackType="quick",room=null,queued=null,session=null,selection=[],inspected=null,zoneFocus=null,online=false,busy=false,limit=0,noticeTimer,deadline=0,unlockTimer,lastSeq=0,anim=null,animTimers=[],rollTimer=null,renderedMap=null,nodes=[],arrowLayer=null,floatLayer=null,zoneNodes=[],lastOccupation='',zoom=1,activityKey='',soundOn=true,audio=null;
try{session=JSON.parse(sessionStorage.getItem(STORAGE)||'null');soundOn=localStorage.getItem('kusak-hakimiyeti-sound')!=='off';}catch{}
const urlCode=new URL(location.href).searchParams.get('oda');if(urlCode)$('code').value=urlCode.toUpperCase().slice(0,6);
function remember(data){session=data;try{data?sessionStorage.setItem(STORAGE,JSON.stringify(data)):sessionStorage.removeItem(STORAGE);}catch{}}
function showNotice(text){$('notice').textContent=text;$('notice').hidden=!text;clearTimeout(noticeTimer);if(text)noticeTimer=setTimeout(()=>$('notice').hidden=true,5500);}
function connection(state){$('connection').className='connection '+state;$('connection').replaceChildren(document.createElement('i'),document.createTextNode(state==='online'?' Sunucuya bağlı':state==='offline'?' Bağlantı kesildi':' Bağlanılıyor'));}
function refreshSound(){$('sound').textContent=soundOn?'🔊 Ses açık':'🔇 Ses kapalı';$('sound').setAttribute('aria-pressed',String(soundOn));}
function unlockSound(){if(!soundOn)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}}
document.addEventListener('pointerdown',unlockSound,{passive:true});document.addEventListener('keydown',unlockSound);
$('sound').onclick=()=>{soundOn=!soundOn;try{localStorage.setItem('kusak-hakimiyeti-sound',soundOn?'on':'off');}catch{}refreshSound();if(soundOn){unlockSound();playSound('turn');}};
function tone(freq,start=.0,duration=.09,amp=.04,type='sine'){if(!soundOn||!audio||audio.state!=='running')return;try{const t=audio.currentTime+start,o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(amp,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+duration+.01);}catch{}}
function impact(){if(!soundOn||!audio||audio.state!=='running')return;try{const t=audio.currentTime,b=audio.createBuffer(1,Math.floor(audio.sampleRate*.44),audio.sampleRate),out=b.getChannelData(0);for(let i=0;i<out.length;i++)out[i]=(Math.random()*2-1)*Math.exp(-i/(out.length*.19));const src=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();src.buffer=b;f.type='lowpass';f.frequency.setValueAtTime(1200,t);f.frequency.exponentialRampToValueAtTime(95,t+.38);g.gain.value=.40;src.connect(f);f.connect(g);g.connect(audio.destination);src.start();tone(63,0,.38,.085,'triangle');}catch{}} 
function playSound(kind){if(kind==='roll'){for(let i=0;i<7;i++)tone(140+Math.random()*420,i*.095,.045,.025,'triangle');}
 else if(kind==='turn'){tone(540,0,.11);tone(780,.13,.13);}else if(kind==='capture'){impact();tone(660,.32,.1,.055,'triangle');}else if(kind==='zone'){tone(523,0,.15,.06);tone(659,.16,.15,.06);tone(784,.32,.26,.07);tone(1046,.49,.28,.035);}else if(kind==='move'||kind==='occupy'){tone(380,0,.08);tone(540,.09,.08);}else tone(kind==='attack'?230:620,0,.1,.035,'triangle');}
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
 if(changed){$('devFeedback').textContent='';$('devInput').value='';clearAnim();lastSeq=0;inspected=null;zoneFocus=null;renderedMap=null;zoom=1;}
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
 clearAnim();const stage=action.kind==='attack'||action.kind==='reinforce'||action.kind==='move'||action.kind==='occupy'?'before':'result';
 anim={action,prior,stage,started:performance.now()};
 if(action.kind==='attack'){playSound('roll');rollTimer=setInterval(()=>{document.querySelectorAll('.die.rolling').forEach(d=>d.textContent=diceFace(1+Math.floor(Math.random()*6)));},85);}
 else if(action.kind==='turn')playSound('turn');
 else if(action.kind==='phase')playSound('move');
 const revealDelay=Math.max(80,Math.min(ms-120,Math.round(ms*(action.kind==='attack'?.43:.38))));
 if(stage==='before')animTimers.push(setTimeout(()=>{
  if(!anim||anim.action.id!==action.id)return;anim.stage='result';clearInterval(rollTimer);rollTimer=null;activityKey='';playSound(action.kind==='attack'?(action.captured?'capture':'attack'):action.kind);if(action.earnedZones?.length)animTimers.push(setTimeout(()=>playSound('zone'),550));render();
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
$('animationPace').onchange=()=>send('set-rules',{pace:$('animationPace').value});
$('focusSelect').onchange=()=>{zoneFocus=$('focusSelect').value||null;setZoom(1);render();};$('focusReset').onclick=()=>{zoneFocus=null;setZoom(1);render();};
$('extraTroops').oninput=()=>renderAction();$('occupy').onclick=()=>send('occupy',{count:Number($('extraTroops').value)});
$('devMode').onchange=()=>send('set-dev-mode',{enabled:$('devMode').checked});
function runDev(command){
 if(!room?.devMode||room.hostId!==me()||room.status!=='playing')return showNotice('Bu komut yalnızca test odasının sahibine açık.');
 if(!command.trim())return;
 send('dev-command',{command,territoryId:inspected},res=>{$('devFeedback').textContent=res.message||'Komut uygulandı.';$('devInput').value='';});
}
$('devForm').onsubmit=e=>{e.preventDefault();runDev($('devInput').value);};
document.querySelectorAll('[data-dev]').forEach(b=>b.onclick=()=>runDev(b.dataset.dev));
$('devPause').onclick=()=>runDev(room.botsPaused?'/aktifbot':'/pasifbot');
function renderDev(){
 const host=room.hostId===me(),panel=room.devMode&&host&&room.status==='playing';
 $('devBanner').hidden=!room.devMode;
 $('devBanner').textContent='GELİŞTİRİCİ MODU AÇIK · Yalnızca oda sahibi test komutlarını kullanabilir.'+(room.botsPaused?' · Botlar duraklatıldı.':'');
 $('devPanel').hidden=!panel;
 if(!panel)return;
 const t=terr(inspected),p=t?owner(t.owner):null;
 $('devTarget').textContent=t?t.name+' · '+(p?.name||'Tarafsız')+' · '+t.troops+' asker':'Haritadan bir bölge seç';
 const disabled=!online||busy||locked();
 $('devInput').disabled=$('devRun').disabled=disabled;
 document.querySelectorAll('[data-dev]').forEach(b=>{b.disabled=disabled||(b.dataset.dev==='/asker 100'&&(!t||t.owner!==me()))||(b.dataset.dev==='/fethet'&&(!t||t.owner===me()));});
 $('devPause').disabled=!online||busy;$('devPause').textContent=room.botsPaused?'Botları başlat':'Botları durdur';
}
$('start').onclick=()=>send('start-game');$('returnLobby').onclick=()=>send('return-lobby');
$('clear').onclick=()=>{selection=[];render();};
$('minus').onclick=()=>{$('count').value=Math.max(1,amount()-1);renderAction();};
$('plus').onclick=()=>{$('count').value=Math.min(limit,amount()+1);renderAction();};
$('count').oninput=()=>renderAction();$('count').onblur=()=>{if(limit)$('count').value=Math.max(1,Math.min(limit,Math.floor(amount())||1));renderAction();};
$('quickType').onclick=()=>{attackType='quick';renderAction();};$('manualType').onclick=()=>{attackType='manual';renderAction();};
document.querySelectorAll('[data-dice]').forEach(b=>b.onclick=()=>{$('count').value=b.dataset.dice;renderAction();});
$('act').onclick=()=>{
 const [from,to]=selection,count=amount();
 if(room.phase==='reinforce')send('reinforce',{territoryId:from,count});
 if(room.phase==='attack')attackType==='quick'?send('quick-attack',{from,to}):send('attack',{from,to,count});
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
 if(!canAct()||room.occupation||room.phase==='fortify'&&room.moved){render();return;}
 const a=terr(selection[0]),devInspect=room.devMode&&room.hostId===me();
 if(room.phase==='reinforce'){
  if(t.owner!==me()){if(!devInspect)showNotice('Takviyeyi kendi bölgene koymalısın.');render();return;}selection=[id];
 }else if(!a){
  if(t.owner!==me()||t.troops<2){if(!devInspect)showNotice('Önce en az 2 askeri olan kendi bölgeni seç.');render();return;}selection=[id];
 }else if(a.id===id)selection=[];
 else if(validTarget(id))selection=[a.id,id];
 else if(t.owner===me()&&t.troops>=2)selection=[id];
 else{if(!devInspect)showNotice(room.phase==='attack'?'Saldırı için komşu düşman bölgesi seç.':'Kendi toprakların üzerinden bağlı hedef seç.');render();return;}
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
 const summary=$('openingSummary'),plan=room.startBalance;summary.hidden=!plan;summary.replaceChildren();
 if(plan){summary.append(elem('strong','','Eşit başlangıç · her oyuncu'),elem('div','opening-stats',plan.perPlayer+' bölge · '+plan.troops+' asker · ilk sıra +'+plan.opening+' takviye'),elem('p','hint',plan.neutral+' tarafsız bölge (her biri '+plan.neutralTroops+' asker). İlk oyuncu kurayla seçilir. Ekonomi ikinci sıradan itibaren topraklarına göre hesaplanır.'));}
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
 if(!lobby&&source.neutralCount>0){const row=elem('div','player neutral-player');row.style.setProperty('--p','#8996a3');const info=elem('div','p-info');info.append(elem('div','p-name','Tarafsız bölgeler'),elem('div','p-sub',source.neutralCount+' bölge · sıra kullanmaz'));row.append(elem('span','dot'),info);box.append(row);}
}
function buildMap(){
 const map=mapDef(),svg=svgEl('svg',{viewBox:map.viewBox,role:'group','aria-label':map.name+' oyun haritası'});
 const defs=svgEl('defs');for(const [id,c] of [['mapArrow','#fff3d2'],['moveArrow','#a4ffcf']]){const marker=svgEl('marker',{id,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:5,markerHeight:5,orient:'auto-start-reverse'});marker.append(svgEl('path',{d:'M0 0 L10 5 L0 10 Z',fill:c}));defs.append(marker);}svg.append(defs);
 const shapes=svgEl('g'),labels=svgEl('g'),borders=svgEl('g',{class:'zone-boundaries','aria-hidden':'true'}),routes=svgEl('g',{class:'map-routes','aria-hidden':'true'});arrowLayer=svgEl('g',{'aria-hidden':'true'});floatLayer=svgEl('g',{'aria-hidden':'true'});
 nodes=[];zoneNodes=[];
 for(const z of map.zones){const g=svgEl('g',{class:'zone-boundary','data-zone':z.id});for(const d of z.paths)g.append(svgEl('path',{d}));borders.append(g);zoneNodes.push({def:z,shape:g});}
 for(const link of map.links||[]){const a=map.territories[link.from].anchor,b=map.territories[link.to].anchor;routes.append(svgEl('path',{d:`M${a[0]},${a[1]} L${b[0]},${b[1]}`,class:'route-line'}));}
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
  label.addEventListener('click',()=>selectTerritory(t.id));nodes[t.id]={shape,label,title,num,badge,rect:badge.querySelector('rect'),def:t,w,h};
 }
 svg.append(routes,shapes,borders,labels,arrowLayer,floatLayer);
 $('map').className='geo-map '+map.id;$('map').replaceChildren(svg);renderedMap=map.id;setZoom(zoom);
 $('focusSelect').replaceChildren(new Option('Tüm harita',''));$('inspectSelect').replaceChildren(new Option('Bölge seç…',''));for(const z of map.zones){$('focusSelect').add(new Option(z.name,z.id));const group=elem('optgroup');group.label=z.name;for(const i of z.territories){const t=map.territories[i];group.append(new Option(t.name,String(t.id)));}$('inspectSelect').append(group);}
 $('resourceLegend').replaceChildren(...Object.values(RES).map(res=>resourcePill(res)));
}
function blendHex(hex){const x=hex.replace('#',''),base=[23,41,61];return '#'+[0,2,4].map((i,j)=>Math.round(parseInt(x.slice(i,i+2),16)*.66+base[j]*.34).toString(16).padStart(2,'0')).join('');}
function resourcePill(res){const e=elem('span','resource-pill');e.style.setProperty('--res',res.color);e.append(elem('b','',res.symbol),document.createTextNode(res.name));return e;}
function renderBoard(){
 if(renderedMap!==room.mapId||!nodes.length)buildMap();
 const map=mapDef(),source=presented(),a=anim?.action,stage=anim?.stage,zf=map.zones.find(z=>z.id===zoneFocus),svg=$('map').querySelector('svg');
 $('focusSelect').value=zoneFocus||'';$('focusReset').disabled=!zf;svg.classList.toggle('overview',!zf);$('map').classList.toggle('focused',!!zf);
 const nearby=new Set(zf?zf.territories.flatMap(id=>[id,...map.territories[id].neighbors]):map.territories.map(t=>t.id));
 const eventIds=a?[a.from,a.to].filter(id=>Number.isInteger(id)):[],track=zf&&eventIds.some(id=>!nearby.has(id));
 if(track){const locs=eventIds.map(id=>map.territories[id].bounds),x=Math.min(...locs.map(b=>b[0][0])),y=Math.min(...locs.map(b=>b[0][1])),x2=Math.max(...locs.map(b=>b[1][0])),y2=Math.max(...locs.map(b=>b[1][1])),cx=(x+x2)/2,cy=(y+y2)/2,w=Math.max(140,(x2-x)*1.7),h=Math.max(140,(y2-y)*1.7);svg.setAttribute('viewBox',`${cx-w/2} ${cy-h/2} ${w} ${h}`);eventIds.forEach(id=>nearby.add(id));}
 else if(zf){const [[x,y],[x2,y2]]=zf.bounds,cx=(x+x2)/2,cy=(y+y2)/2,w=Math.max(115,(x2-x)*1.85),h=Math.max(110,(y2-y)*1.85);svg.setAttribute('viewBox',`${cx-w/2} ${cy-h/2} ${w} ${h}`);}else svg.setAttribute('viewBox',map.viewBox);
 for(const {def:z,shape} of zoneNodes){const keeper=source.players.find(p=>z.territories.every(id=>terr(id,source).owner===p.id));shape.setAttribute('class','zone-boundary'+(keeper?' complete':'')+(zoneFocus===z.id?' focused':'')+(stage==='result'&&a?.earnedZones?.some(x=>x.id===z.id)?' newly-complete':''));shape.style.setProperty('--zone-owner',keeper?.color||'#060a0e');}
 const compact=true;
 const placed=[];
 for(const t of source.territories){
  const n=nodes[t.id],p=owner(t.owner,source),c=p?.color||'#8b98a7',z=map.zones.find(x=>x.id===t.zone),events=[];
  if(a){if(a.from===t.id&&stage==='before')events.push('event-source');if(a.to===t.id&&stage==='before')events.push(a.kind==='attack'?'event-target':'event-source');
   if(a.to===t.id&&stage==='result')events.push(a.captured?'event-capture':a.kind==='attack'?'event-target':'event-gain');if(a.from===t.id&&stage==='result'&&['move','occupy'].includes(a.kind))events.push('event-source');}
  const classes=[t.owner===me()?'own':'',t.owner===null?'neutral':'',selection.includes(t.id)?'selected':'',mine()&&validTarget(t.id)?'targetable':'',...events].filter(Boolean).join(' ');
  n.shape.setAttribute('class','geo-territory '+classes);n.label.setAttribute('class','map-label '+classes);
  for(const node of [n.shape,n.label]){node.style.setProperty('--color',c);node.style.setProperty('--fill',blendHex(c));node.style.setProperty('--resource',RES[t.resource].color);node.style.setProperty('--zone',z.color);}
  n.label.classList.toggle('compact-label',compact);
  const important=selection.includes(t.id)||events.length>0||inspected===t.id, [lx,ly]=n.def.label,spacing=map.id==='usa'?31:32;
  const overlap=!zf&&!important&&placed.some(([x,y])=>Math.abs(x-lx)<spacing&&Math.abs(y-ly)<spacing);
  n.label.style.display=(!nearby.has(t.id)&&!important)||overlap?'none':'';if(!overlap)placed.push([lx,ly]);
  const w=compact?(zf?(t.troops>99?27:21):(t.troops>99?44:32)):n.w,h=compact?(zf?19:28):n.h;n.rect.setAttribute('x',-w/2);n.rect.setAttribute('y',-h/2);n.rect.setAttribute('width',w);n.rect.setAttribute('height',h);n.num.setAttribute('x',compact?0:-9);n.num.setAttribute('y',compact?(zf?5:8):14);
  n.num.textContent=t.troops;n.title.textContent=t.name+' · '+(p?.name||'Tarafsız')+' · '+t.troops+' asker · '+RES[t.resource].name+' · '+z.name;
  n.shape.setAttribute('aria-label',n.title.textContent);n.shape.setAttribute('aria-pressed',String(selection.includes(t.id)));
 }
 const arrowKey=a?.id+':'+stage;
 if(arrowLayer.dataset.key!==arrowKey){
  arrowLayer.dataset.key=arrowKey;arrowLayer.replaceChildren();floatLayer.replaceChildren();
  if(a&&a.from!==undefined&&a.to!==undefined){
   const [x1,y1]=map.territories[a.from].anchor,[x2,y2]=map.territories[a.to].anchor,mx=(x1+x2)/2,my=(y1+y2)/2,delta=Math.min(25,Math.hypot(x2-x1,y2-y1)*.15);
   arrowLayer.append(svgEl('path',{d:`M${x1},${y1} Q${mx},${my-delta} ${x2},${y2}`,class:'map-arrow'+(['move','occupy'].includes(a.kind)?' move':''),'marker-end':['move','occupy'].includes(a.kind)?'url(#moveArrow)':'url(#mapArrow)'}));
  }
  if(a&&stage==='result'){
   const float=(id,text,loss=false)=>{if(id===undefined||!text)return;const [x,y]=map.territories[id].label;floatLayer.append(svgEl('text',{x,y:y-20,'text-anchor':'middle',class:'float-count'+(loss?' loss':'')},text));};
   if(a.kind==='reinforce'||(a.kind==='dev'&&a.to!==undefined))float(a.to,'+'+a.count);
   if(['move','occupy'].includes(a.kind)&&a.count){float(a.from,'−'+a.count,true);float(a.to,'+'+a.count);}
   if(a.kind==='attack'){if(a.attackerLost)float(a.from,'−'+a.attackerLost,true);if(a.captured)float(a.to,'+'+a.moved);else if(a.defenderLost)float(a.to,'−'+a.defenderLost,true);}
  }
 }
 $('boardTitle').textContent=map.name;$('boardSubtitle').textContent=track?'Hamle yapılan bölgeye geçici yakınlaşma':zf?zf.name+' · '+zf.territories.length+' alt bölge':map.subtitle;
 $('inspectSelect').value=inspected===null?'':String(inspected);renderInspect();
}
function renderInspect(){
 const box=$('inspect'),source=presented(),t=terr(inspected,source);box.replaceChildren();
 if(!t){box.append(elem('span','hint','Bir bölgenin ayrıntılarını görmek için haritada bölgeye tıkla.'));return;}
 const p=owner(t.owner,source),z=mapDef().zones.find(x=>x.id===t.zone);
 const dot=elem('span','dot');dot.style.setProperty('--p',p?.color||'#78899b');
 box.append(dot,elem('b','',t.name),elem('span','detail',(p?.name||'Tarafsız')+' · '+t.troops+' asker'),resourcePill(RES[t.resource]),elem('span','detail',z.name+' · tamamı +'+z.bonus+' asker'));const def=mapDef().territories[t.id];box.append(elem('p','resource-reason',def.resourceReason||''));if(def.districts?.length){const d=elem('details','district-details');d.append(elem('summary','',def.districts.length+' yerel idari birim'),elem('p','',def.districts.join(' · ')));box.append(d);}const zoom=elem('button','secondary compact','Kuşağa yakınlaş');zoom.onclick=()=>{zoneFocus=z.id;setZoom(1);render();};box.append(zoom);
}
function renderZones(source){
 const box=$('zones'),scroll=box.scrollTop;box.replaceChildren();const p=owner(me(),source);
 for(const z of mapDef().zones){
  const count=z.territories.filter(id=>terr(id,source).owner===me()).length,all=z.territories.length,complete=count===all;
  const keeper=source.players.find(p=>z.territories.every(i=>terr(i,source).owner===p.id));
  const row=elem('button','zone'+(zoneFocus===z.id?' selected':'')+(complete?' complete':''));row.style.setProperty('--z',keeper?.color||z.color);
  const top=elem('div','zone-head');top.append(elem('span','',z.name),elem('span','','+'+z.bonus));
  const meta=elem('div','zone-meta');meta.append(elem('span','',count+'/'+all+' sende'),elem('span','',keeper?(keeper.id===me()?'Tamamlandı':keeper.name):'Bölünmüş'));
  const track=elem('div','zone-track'),bar=elem('i');bar.style.width=(count/all*100)+'%';track.append(bar);row.append(top,meta,track);
  row.onclick=()=>{zoneFocus=zoneFocus===z.id?null:z.id;setZoom(1);render();};box.append(row);
 }
 box.scrollTop=scroll;const box2=$('myEconomy');box2.replaceChildren();if(p){box2.append(elem('div','muted','SONRAKİ TUR TAHMİNİ'),elem('b','', '+'+p.income.total+' asker'),elem('div','hint',p.income.resources.length+'/6 farklı kaynak · +'+p.income.resourceBonus+' asker'));const line=elem('div','resource-legend');for(const k of p.income.resources)line.append(resourcePill(RES[k]));box2.append(line);}
}
function renderAction(){
 if(!room||room.status==='lobby')return;
 const phase=room.phase,shown=presented().phase,a=terr(selection[0]),b=terr(selection[1]),turn=mine(),lock=locked(),quick=phase==='attack'&&attackType==='quick';
 $('actionTitle').textContent=({reinforce:'Asker yerleştir',attack:'Saldırı',fortify:'Asker taşı',finished:'Maç bitti'})[shown]||phaseNames[phase];
 $('actionBadge').textContent=lock?'Hamle gösteriliyor':turn?'Sıra sende':room.status==='finished'?'Bitti':'Bekleniyor';
 $('instructions').textContent=room.status==='finished'?'Kazanan belli oldu.':lock?'Hamlenin animasyonu gösteriliyor.':!turn?'Diğer oyuncunun hamlesi bekleniyor.':phase==='reinforce'?'Kendi bölgeni seç ve kalan '+room.remaining+' askeri yerleştir.':phase==='attack'?'Kendi bölgeni, ardından komşu düşmanı seç. Seri saldırı ile savaşı çöz veya tek zar turu seç.':room.moved?'Taşıma hakkını kullandın. Turu bitirebilirsin.':'Kendi bölgelerinden bağlı bir hedef seç.';
 $('selectionBox').hidden=phase==='finished';$('source').textContent=a?a.name+' · '+a.troops+' asker':'Seçilmedi';$('target').textContent=b?b.name+' · '+b.troops+' asker':'Seçilmedi';
 $('sourceResource').textContent=a?RES[a.resource].name+' · '+mapDef().zones.find(z=>z.id===a.zone).name:'';
 $('targetResource').textContent=b?(b.owner===null?'Tarafsız · ':'')+RES[b.resource].name+' · '+mapDef().zones.find(z=>z.id===b.zone).name:'';
 $('targetRow').hidden=phase==='reinforce'||phase==='finished';$('countRow').hidden=phase==='finished'||quick;$('countLabel').textContent=phase==='attack'?'Saldırı zarı (1–3)':'Asker sayısı';
 limit=Math.max(0,maxAmount());$('count').max=String(Math.max(1,limit));if(amount()>limit&&limit>0)$('count').value=String(limit);
 $('limit').textContent=limit?('En fazla '+limit+(phase==='attack'?' zar. Kaynakta en az 1 asker kalır.':' asker.')):'Önce geçerli bölge seç.';
 $('count').disabled=!canAct()||limit===0;$('minus').disabled=$('count').disabled||amount()<=1;$('plus').disabled=$('count').disabled||amount()>=limit;
 $('attackTypes').hidden=phase!=='attack';for(const [id,type] of [['quickType','quick'],['manualType','manual']]){$(id).classList.toggle('selected',attackType===type);$(id).setAttribute('aria-pressed',String(attackType===type));$(id).disabled=!canAct();}
 $('diceChoices').hidden=phase!=='attack'||quick;document.querySelectorAll('[data-dice]').forEach(d=>{const n=Number(d.dataset.dice);d.disabled=!canAct()||n>limit;d.classList.toggle('selected',n===amount()&&limit>0);});
 $('act').textContent=phase==='reinforce'?'Asker yerleştir':phase==='attack'?(quick?'Seri saldırı başlat':'Tek zar turu · saldır'):'Asker taşı';$('act').hidden=phase==='finished';$('act').disabled=!canAct()||limit<1||(!quick&&(!Number.isSafeInteger(amount())||amount()<1||amount()>limit));
 $('next').hidden=phase==='reinforce'||phase==='finished';$('next').textContent=phase==='attack'?'Saldırı aşamasını bitir':'Turu bitir';$('next').disabled=!canAct();
 $('clear').hidden=phase==='finished';$('clear').disabled=!canAct()||selection.length===0;$('battleHelp').hidden=phase!=='attack';
 const occ=room.occupation,ownOcc=occ?.playerId===me();
 $('occupationPanel').hidden=!ownOcc||lock;$('oddsPanel').hidden=!(phase==='attack'&&a&&b&&limit>0&&!occ&&turn&&!lock);
 if(ownOcc){const key=occ.from+':'+occ.to+':'+room.sequence;if(lastOccupation!==key){lastOccupation=key;$('extraTroops').value='0';}$('extraTroops').max=String(occ.maxExtra);$('occupationText').textContent=terr(occ.to).name+' bölgesine '+occ.minMoved+' asker yerleşti. '+occ.maxExtra+' ek askere kadar gönderebilirsin; en az 1 asker kaynakta kalır.';$('occupy').disabled=!canAct()||!Number.isInteger(Number($('extraTroops').value))||Number($('extraTroops').value)<0||Number($('extraTroops').value)>occ.maxExtra;for(const id of ['selectionBox','countRow','attackTypes','act','next','clear'])$(id).hidden=true;if(!lock)$('instructions').textContent='Fethettiğin bölgeye asker yerleşimini onayla.';}else lastOccupation='';
 if(!$('oddsPanel').hidden){
  const first=quick?Math.min(3,a.troops-1):Math.max(1,Math.min(limit,Math.floor(amount())||1)),dd=COMBAT.defenderDice('classic',first,b.troops),prob=COMBAT.conquestOdds(a.troops,b.troops,'classic',first).probability;
  $('oddsValue').textContent=prob===null?'Çok büyük ordu':prob>=.9995?'%99,9+':prob<.001?'%0,1 altı':'%'+(prob*100).toLocaleString('tr-TR',{maximumFractionDigits:1});
  $('oddsBar').style.width=prob===null?'0%':(prob*100)+'%';
  $('oddsDetail').textContent=quick?(a.troops-1)+' saldırı askeri · '+b.troops+' savunma askeri. Bölgenin tamamını ele geçirme olasılığı.':'İlk tur '+first+' saldırı / '+dd+' savunma zarı. Ardından azami zarla savaşa devam edilirse fetih ihtimali.';
 }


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
 if(a.kind==='dev'){title.textContent='Geliştirici komutu';box.append(elem('div','bonus-banner',a.message));}
 else if(a.kind==='turn'){title.textContent=(a.income.opening?'Eşit açılış · ':'Sıra değişti · ')+phaseNames[a.nextPhase];box.append(elem('div','activity-text',`+${a.income.total} takviye: temel ${a.income.base} + kaynak ${a.income.resourceBonus} + kuşak ${a.income.zoneBonus}`));}
 else if(a.kind==='reinforce'){title.textContent=(stage==='before'?'Asker yerleştiriyor':'Takviye tamamlandı')+' · '+name(a.to);box.append(elem('div','activity-text',`+${a.count} asker`+(stage==='result'?` · ${a.before} → ${a.after} asker · kalan ${a.remaining}`:'')));if(stage==='result'&&a.nextPhase==='attack')box.append(elem('div','bonus-banner','Saldırı aşaması başladı.'));}
 else if(a.kind==='move'||a.kind==='occupy'){title.textContent=(stage==='before'?'Asker taşıyor':'Asker taşıdı')+' · '+name(a.from)+' → '+name(a.to);box.append(elem('div','activity-text',a.count===0?'Fetih yerleşimi onaylandı.':a.count+' asker'+(stage==='result'?' hedefe ulaştı.':' yolda…')));}
 else if(a.kind==='phase'){title.textContent=phaseNames[a.nextPhase]+' aşamasına geçti';box.append(elem('div','activity-text','İstersen bir kez asker taşı veya turu bitir.'));}
 else if(a.kind==='attack'){
  title.textContent=name(a.from)+' → '+name(a.to)+(rolling?(a.quick?' · Savaş sürüyor…':' · Zarlar atılıyor…'):'');
  if(a.quick)box.append(elem('div','activity-text',rolling?'Seri saldırı · '+(a.before.from-1)+' saldırı askeri / '+a.before.to+' savunma askeri':'Seri saldırı · '+a.rounds+' zar turu · son atış aşağıda'));
  const dice=elem('div','dice-result'),atk=rolling&&a.quick?Array(Math.min(3,a.before.from-1)).fill(1):a.attackDice,def=rolling&&a.quick?Array(Math.min(2,a.before.to)).fill(1):a.defenseDice;
  dice.append(diceTeam('Saldıran · '+a.actorName,atk,false,rolling),diceTeam('Savunan · '+a.defenderName,def,true,rolling));box.append(dice);
  if(!rolling){
   const result=elem('div','outcome'+(a.captured?' capture':''));result.append(elem('strong','',a.captured?'Bölge ele geçirildi!':a.truncated?'Saldırı durduruldu.':a.quick?'Saldırı başarısız.':'Bölge henüz alınmadı.'),elem('span','','Toplam kayıp: saldıran −'+a.attackerLost+' · savunan −'+a.defenderLost),elem('span','',a.captured?a.moved+' asker yerleşti.':a.defendersRemaining+' savunma askeri kaldı.'));box.append(result);
   if(a.captured){box.append(elem('div','activity-text','Kazanılan kaynak: '+RES[a.resource].name+(a.eliminated?' · '+a.defenderName+' elendi.':'')));for(const z of a.earnedZones)box.append(elem('div','bonus-banner','★ KUŞAK TAMAMLANDI · '+z.name+' · sonraki tur +'+z.bonus+' asker!'));for(const z of a.lostZones)box.append(elem('div','activity-text',a.defenderName+' '+z.name+' bonusunu kaybetti.'));}
  }
 }
 if(live){const progress=elem('div','progress'),bar=elem('i');bar.style.setProperty('--duration',Math.max(100,deadline-performance.now())+'ms');progress.append(bar);box.append(progress);}
}
function render(){
 $('landing').hidden=!!room;$('room').hidden=!room;$('create').disabled=!online||busy||!!session;$('join').disabled=!online||busy||!!session;renderLanding();
 if(!room)return;
 renderDev();$('roomCode').textContent=room.code;$('leave').disabled=!online||busy;$('lobby').hidden=room.status!=='lobby';$('play').hidden=room.status==='lobby';
 if(room.status==='lobby'){
  renderLobbyMaps();renderPlayers('lobbyPlayers',true);
  const humans=room.players.filter(p=>!p.isAI),bots=room.players.length-humans.length,host=room.hostId===me();
  $('capacity').textContent=room.players.length+'/10 oyuncu';$('hostSettings').hidden=!host;$('waiting').hidden=host;
  $('botCount').replaceChildren();for(let i=0;i<=10-humans.length;i++)$('botCount').add(new Option(String(i),String(i),false,i===bots));
  $('devMode').checked=!!room.devMode;$('devMode').disabled=!online||busy||!host;$('animationPace').value=room.pace;$('animationPace').disabled=!online||busy;$('battleRuleHint').textContent=COMBAT.MODES[room.mode].description;$('difficulty').value=room.botDifficulty;$('difficultyHint').textContent={easy:'Daha az saldırır, fırsatları bazen kaçırır.',medium:'Avantajlı saldırıları değerlendirir, kaynaklara önem verir.',hard:'Kuşakları tamamlamaya, bonusları bozmaya ve güçlü cephe kurmaya odaklanır.'}[room.botDifficulty];
  $('difficulty').disabled=$('botCount').disabled=!online||busy;$('start').disabled=!online||busy||room.players.length<2||humans.some(p=>!p.connected);
  $('lobbyInfo').textContent=room.players.length<2?'Başlamak için bir arkadaş veya bot ekle.':humans.some(p=>!p.connected)?'Çevrim dışı oyuncunun dönmesini bekle veya çıkar.':'Maç başlamaya hazır.';$('lobbyInfo').textContent+=' '+COMBAT.MODES[room.mode].name+' · '+(room.pace==='detailed'?'Ayrıntılı animasyon':'Normal animasyon')+'.';return;
 }
 const source=presented(),p=source.players[source.turn],inc=source.income||{base:0,resourceBonus:0,zoneBonus:0,total:0};
 $('round').textContent='TUR '+source.round;$('turnDot').style.background=p?.color||'#7abaff';$('turnName').textContent=source.status==='finished'?'Oyun tamamlandı':p.name+(p.id===me()?' (Sen)':'');$('turnHint').textContent=source.status==='finished'?'':locked()?'Hamle gösteriliyor…':mine()?'Sıra sende':p.isAI||!p.connected?(room.botsPaused?'Botlar duraklatıldı.':'Yapay zekâ oynuyor…'):'Oyuncunun hamlesi bekleniyor.';
 const phases=['reinforce','attack','fortify'],index=phases.indexOf(source.phase);phases.forEach((phase,i)=>{const e=$('phase'+(i+1));e.classList.toggle('active',source.phase===phase);e.classList.toggle('passed',index>i);});
 $('incomeBasis').textContent=inc.opening?'EŞİT AÇILIŞ TAKVİYESİ':'BU TURUN TAKVİYESİ';$('resourceIncomeLabel').textContent=inc.opening?'Açılış bonusu':'Kaynak çeşitliliği';$('devIncomePart').hidden=!inc.devBonus;$('devIncome').textContent='+'+(inc.devBonus||0);$('incomeTotal').textContent='+'+inc.total;$('baseIncome').textContent='+'+inc.base;$('resourceIncome').textContent='+'+inc.resourceBonus;$('zoneIncome').textContent='+'+inc.zoneBonus;$('remainingIncome').textContent=source.remaining;
 $('winner').hidden=source.status!=='finished';$('winnerName').textContent=room.winner?(owner(room.winner)?.name||'Oyuncu')+' kazandı!':'';$('returnLobby').hidden=room.hostId!==me();$('returnLobby').disabled=!online||busy||locked();
 $('playerCount').textContent=source.players.filter(x=>x.territoryCount>0).length+'/'+source.players.length;renderPlayers('gamePlayers',false,source);renderBoard();renderZones(source);renderAction();renderActivity();
 $('log').replaceChildren(...source.log.slice().reverse().map(line=>elem('div','',line)));
}
render();
