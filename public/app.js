const $=id=>document.getElementById(id),panel=$('panel'),board=$('board'),colors=['#73b4ca','#de8877','#e5bf71','#91c79c','#b3a3d9','#df96ba'],regions=['#77c7ba','#b3b2df','#ebc477','#d999a8','#b9cf84','#eca580','#e6d997','#85bfd9','#78bf9b']
let s=null,me=0,a=-1,b=-1,online=false,auth={},version='',busy=false,timer,flash,roster=[],focusG=-1
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const dot=c=>'<i style="background:'+c+'"></i>'
const unitsURL='units.webp'

function toggleUnits(){
 let hide=board.classList.toggle('numbers')
 $('simple').textContent=hide?'Askerleri göster':'Sadece sayılar'
 $('simple').setAttribute('aria-pressed',String(hide))
}
board.onpointerleave=()=>$('tip').textContent=''
const defs=`<defs>
<linearGradient id="paper" x2=".3" y2="1"><stop stop-color="#fff5d8" stop-opacity=".24"/><stop offset=".58" stop-color="#fff5d8" stop-opacity=".03"/><stop offset="1" stop-color="#664326" stop-opacity=".17"/></linearGradient>
<pattern id="fiber" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7L7 0" stroke="#3e362e" opacity=".045" stroke-width=".9"/></pattern>
<radialGradient id="shadow"><stop stop-color="#091516" stop-opacity=".52"/><stop offset="1" stop-color="#091516" stop-opacity="0"/></radialGradient>

<image id="sheet" href="${unitsURL}" width="2172" height="724"/>
<!-- Sprite-space joints. The hand, guard, grip and blade never move relative to the cuff. -->
<clipPath id="coat"><path d="M120 718V540L204 474L202 419L218 365L235 325L222 295L181 294L177 270L145 255V32H337L339 244L348 281L341 310L341 377L334 458L362 570L449 680V718Z"/></clipPath>
<clipPath id="mount"><path d="M598 724V300L853 285L842 236L850 202L837 172L866 166L866 99L904 43H1235V724Z"/></clipPath>
<clipPath id="grip"><path d="M724 175V0H970V18L899 42L844 91L815 112L831 161L840 171Q838 201 810 197L787 165L777 131L767 130L758 173Z"/></clipPath>
<clipPath id="sleeve"><path d="M174 349Q189 293 221 256Q241 243 255 268L255 293L213 369Q185 379 174 349Z"/></clipPath>
<clipPath id="riderArm"><path d="M725 166V0H970V18L899 42L840 98L817 111L843 172L859 168Q887 180 888 198L869 225L846 226L823 208L788 161L777 131L768 128L760 171Z"/></clipPath>
<g id="footBody"><use href="#sheet" clip-path="url(#coat)"/></g>
<g id="riderBody"><use href="#sheet" clip-path="url(#mount)"/></g>
<!-- The knuckle ridge follows the hilt. Thumb and fingertips wrap behind it. -->
<radialGradient id="kidLeather" cx=".43" cy=".27" r=".75">
<stop stop-color="#f3e3c7"/><stop offset=".32" stop-color="#dfc5a1"/><stop offset=".67" stop-color="#b09271"/><stop offset=".87" stop-color="#79543b"/><stop offset="1" stop-color="#422818"/>
</radialGradient>
<linearGradient id="cuffEdge" x1="0" y1="0" x2=".9" y2=".4">
<stop stop-color="#59301e"/><stop offset=".5" stop-color="#b79676"/><stop offset=".95" stop-color="#ffeace"/>
</linearGradient>
<g id="closedGrip" transform="translate(740 55) scale(.16666667)" stroke-linejoin="round" stroke-linecap="round">
<path fill="url(#kidLeather)" stroke="#492c1b" stroke-width="5" d="M235 408Q247 383 229 355L189 324Q165 305 176 284Q182 270 196 266Q192 245 222 233Q225 207 257 202Q267 174 291 175Q309 173 319 193L331 212Q381 224 391 270Q397 294 377 329Q369 347 380 368Q326 428 235 425Z"/>
<path fill="#68462d" opacity=".53" d="M178 285Q184 313 242 340L281 385Q294 396 320 389L253 418Q249 367 209 343Q168 314 178 285"/>
<path fill="#fff5df" opacity=".42" d="M262 206Q274 171 301 185L320 211L362 249Q332 227 307 221L293 207Q276 202 262 206"/>
<path fill="none" stroke="#ffefd3" stroke-width="9" opacity=".66" d="M181 291Q185 278 199 277M202 256Q210 241 224 242M231 224Q240 210 259 213M274 191Q284 181 297 187"/>
<path fill="none" stroke="#714f35" stroke-width="6" opacity=".66" d="M196 267Q213 263 229 279M223 233Q240 230 253 246M257 203Q272 202 283 218"/>
<path fill="none" stroke="#815b3f" stroke-width="5" opacity=".47" d="M235 287Q274 310 302 361M260 256Q299 288 326 344M287 229Q330 265 352 325"/>
<path fill="none" stroke="#fff3de" stroke-width="6" opacity=".48" d="M230 290Q267 319 286 351M254 259Q289 290 309 330M282 233Q318 268 335 308M367 243Q390 274 376 310"/>
<path fill="none" stroke="#583321" stroke-width="5" opacity=".68" d="M248 387Q281 400 311 381M330 364L371 337M355 362L370 353"/>
<path fill="url(#cuffEdge)" stroke="#5e3822" stroke-width="4" d="M231 402Q288 424 377 350L385 368Q316 439 233 427Z"/>
<path fill="none" stroke="#fff1d9" stroke-width="5" d="M261 412Q317 409 373 363"/>
</g>
<g id="swordSleeve"><use href="#sheet" clip-path="url(#grip)"/><use href="#closedGrip"/></g>
<g id="upperArm"><use href="#sheet" clip-path="url(#sleeve)"/></g>
<clipPath id="epaulet"><path d="M800 180Q805 148 839 166L859 168Q887 180 888 198L869 225L846 226L823 208Z"/></clipPath><g id="mountedGrip"><use href="#sheet" clip-path="url(#riderArm)"/></g>
<g id="inf" transform="scale(.0928) translate(-277 -702)"><use href="#footBody"/><use href="#upperArm"/><use href="#swordSleeve" transform="translate(201 350) rotate(111) scale(-1.13 1.13) translate(-820 -179)"/></g>
<g id="horse" transform="scale(.09254) translate(-916.5 -713)"><use href="#riderBody"/><use href="#mountedGrip"/></g>
<g id="gun"><svg x="-35" y="-60" width="70" height="61" viewBox="1366 0 806 724"><use href="#sheet"/></svg></g>
</defs>`
let view=[0,0,1100,910],drag
function setView(){board.setAttribute('viewBox',view.join(' '));board.classList.toggle('closeup',view[2]<610)}
function resetView(){view=[0,0,1100,910];setView()}
function point(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse())}
function zoomBy(k,q){let [x,y,w,h]=view;q=q||{x:x+w/2,y:y+h/2};k=Math.min(w/210,Math.max(w/1100,k));view=[q.x+(x-q.x)/k,q.y+(y-q.y)/k,w/k,h/k];setView()}
board.onwheel=e=>{e.preventDefault();zoomBy(e.deltaY>0?.85:1.18,point(e))}
board.onpointerdown=e=>{drag={q:point(e),i:e.target.dataset.i,x:e.clientX,y:e.clientY};board.setPointerCapture(e.pointerId)}
board.onpointermove=e=>{
 if(drag){let q=point(e);view[0]+=drag.q.x-q.x;view[1]+=drag.q.y-q.y;setView();return}
 let d=M[e.target.dataset.i];$('tip').textContent=d?d.name+' · '+R[d.g].name+' +'+R[d.g].bonus+(s?' · '+s.players[s.o[d.id]].name+' ('+s.t[d.id]+')':''):''
}
board.onpointerup=e=>{if(drag&&drag.i!=null&&Math.hypot(drag.x-e.clientX,drag.y-e.clientY)<6)pick(+drag.i);drag=null}
board.onpointercancel=()=>drag=null
function targets(){return a<0||!s?[]:s.phase===1?M[a].n.filter(i=>s.o[i]!==me):s.phase===2?connected(s,a):[]}
const sides=new Map()
for(let d of M)for(let j=0;j<d.p.length;j++){
 let u=d.p[j],v=d.p[(j+1)%d.p.length]
 sides.set(u+'|'+v,d.g)
}
let locked=false,previousTurn=-1
function paint(){
 let T=targets(),polys='',edge='',figs='',badges='',base=''
 for(let d of M){
 let i=d.id,c=s?colors[s.o[i]]:regions[d.g],sel=a===i||b===i,h=T.includes(i),dim=focusG>=0?d.g!==focusG:a>=0&&s.phase&&!sel&&!h
 let pts=d.p.map(([x,y])=>[x,y*.87]).join(' ')
 base+='<polygon points="'+pts+'"/>'
 polys+=`<polygon data-i="${i}" points="${pts}" fill="${dim?'#0d1a21':c}" fill-opacity="${dim?.68:1}" stroke="#3b3830" stroke-width="1.7"/><g pointer-events="none"><polygon points="${pts}" fill="url(#paper)"/><polygon points="${pts}" fill="url(#fiber)"/></g>`
 for(let j=0;j<d.p.length;j++){
 let u=d.p[j],v=d.p[(j+1)%d.p.length]
 if(sides.get(v+"|"+u)!==d.g)edge+='M'+u[0]+' '+u[1]*.87+'L'+v[0]+' '+v[1]*.87
 }
 if(sel||h)figs+=`<polygon points="${pts}" fill="#fff5af" fill-opacity=".15" stroke="${sel?'white':'#ffdf68'}" stroke-width="${sel?5:3}"/>`
 let n=s?s.t[i]:[2,4,7][i%3],unit=n<4?'inf':n<7?'horse':'gun',scale=Math.max(.5,Math.min(1.03,d.r/38))
 let x=d.x,y=d.y*.87
 figs+=`<g transform="translate(${x} ${y})" opacity="${dim?.48:1}">
 <g class="standing" data-piece="${i}" transform="translate(0 6) scale(${scale}) scale(${locked&&i===s.event?.a&&s.event.before?.[0]>=7&&M[s.event.b].x<d.x?-1:1} 1)">
 <ellipse rx="26" ry="8" fill="url(#shadow)"/>
 <use class="mini" href="#${unit}"/>
 </g>
 </g>`
 badges+=`<g transform="translate(${x} ${y})" opacity="${dim?.55:1}">
 ${s?`<g class="counter"><rect x="-18" y="3" width="36" height="25" rx="12" fill="#142731" stroke="${c}" stroke-width="2"/><text y="22" font-size="${n>=1000?11:18}" ${n>=100?'textLength="30" lengthAdjust="spacingAndGlyphs"':''} font-weight="700" fill="#fff7e5">${n}</text></g>`:''}
 <text class="place" y="${s?39:21}" font-family="Georgia" fill="#ffefd7" stroke="#111918" stroke-width="3" paint-order="stroke" font-size="11">${d.name}</text>
 </g>`
 }
 board.innerHTML=defs+`<g transform="translate(75 15)" stroke-linejoin="round" text-anchor="middle"><g fill="none" stroke="#b0d1ce" opacity=".21" stroke-width="1.35">${[[130,105],[779,59],[99,763],[853,592]].map(([x,y])=>`<path transform="translate(${x-36} ${y})" d="M0 0q6 6 12 0t12 0t12 0t12 0t12 0t12 0M12 8q6 6 12 0t12 0t12 0t12 0"/>`).join('')}</g><g fill="#ead5ad" opacity=".68" font-family="Georgia" letter-spacing="5"><text x="130" y="85">KUZEY DENİZİ</text><text x="780" y="37">BALTIK</text><g transform="translate(875 735)"><circle r="54" fill="none" stroke="#ddcb99"/><circle r="45" fill="none" stroke="#ddcb99" stroke-dasharray="2 5"/><text y="-65">K</text>${[0,90,180,270].map(t=>'<path transform="rotate('+t+')" d="M0 -58L11 0H-11Z M0 -43L0 0H7Z" fill-rule="evenodd"/>').join('')}</g></g>
 <path d="M218 144Q237 95 305 63" fill="none" stroke="#fff4ce" stroke-width="4" stroke-dasharray="5 7"/>
 <g pointer-events="none" fill="#654830" stroke="#33291e" stroke-width="6" transform="translate(0 11)">${base}</g><g pointer-events="none" fill="#f0d8a1" stroke="#d4ae70" stroke-width="6" transform="translate(0 5)">${base}</g>
 <g fill="#d5bf98" pointer-events="none">${base}</g>
 ${polys}<g pointer-events="none"><path d="${edge}" stroke="#443c2d" stroke-width="5.5"/><path d="${edge}" stroke="#f9e5b7" stroke-width="2.1"/>${figs}${badges}</g></g>`
}

function toast(msg){$('toast').hidden=false;$('toast').textContent=msg;clearTimeout(flash);flash=setTimeout(()=>$('toast').hidden=true,3400)}
let preferredLevel=1
const levelInfo=['Güvenli hedefler seçer. Bazen erken durur.','Bölge tamamlamaya odaklanır, riskli savaşlardan kaçınır.','Tehlikedeki sınırları korur ve rakiplerin bölge bonuslarını kesmeye çalışır.']
function difficulty(){
 return `<div class="levelBox"><label for="difficulty">Bot zorluğu</label><select id="difficulty" onchange="preferredLevel=+this.value;$('levelInfo').textContent=levelInfo[preferredLevel]">${levels.map((name,i)=>'<option value="'+i+'" '+(preferredLevel===i?'selected':'')+'>'+name+'</option>').join('')}</select><div id="levelInfo" class="muted">${levelInfo[preferredLevel]}</div></div>`
}
let localMatch=false
function localGame(){
 localMatch=true
 const names=Array.from({length:+$('localCount').value},(_,i)=>({name:(!i&&$('nick').value.trim())||'Oyuncu '+(i+1)}))
 s=init(names);me=s.turn;resetView();render()
}
function home(){
 panel.innerHTML=`<div class="entry"><small>ALMANYA　 /　 0.21</small><h1>Ren Seferi</h1><p>9 bölge ve 47 şehir. Tüm şehirleri ele geçirerek seferi kazan.</p></div>
 <small class="label">KOMUTAN ADI</small><input id="nick" maxlength="16" placeholder="Komutan">
 ${difficulty()}<div class="row"><select id="bots">${[1,2,3,4,5].map(i=>'<option value="'+i+'" '+(i===2?'selected':'')+'>'+i+' bot</option>').join('')}</select><button class="gold" onclick="solo()">Tek başına oyna</button></div>
 <hr>${location.protocol==='file:'?'<p>Çevrim içi oyun için sunucu adresinden aç.</p>':`<button class="wide" onclick="connect('create')">Çevrim içi oda kur</button><div class="row"><input id="code" maxlength="6" placeholder="Oda kodu"><button onclick="connect('join')">Katıl</button></div>`}
 <details><summary>Aynı cihazda oyna · Botsuz</summary><div class="row"><select aria-label="Oyuncu sayısı" id="localCount">${[2,3,4,5,6].map(n=>'<option value="'+n+'">'+n+' oyuncu</option>').join('')}</select><button onclick="localGame()">Başlat</button></div></details>
 <hr><small>BÖLGE BONUSLARI</small>${bonusList()}`
 paint()
}
function bonusList(){return R.map((r,g)=>`<div class="row muted" style="cursor:pointer" onclick="highlight(${g})"><span>${s&&full(s,g,me)?'✓ ':dot(regions[g])}${r.name}</span><span>${s?r.ids.filter(i=>s.o[i]===me).length+'/':''}${r.ids.length} şehir　<b class="pill">+${r.bonus}</b></span></div>`).join('')}
function showRegions(){
 let panel=$('regionsPanel')
 panel.innerHTML='<button style="float:right" onclick="regionsPanel.close()">Kapat</button><h2>Bölgeler</h2><p>Haritada görmek için bir bölge seç.</p>'+bonusList()+(s?'<hr><b>Şehirler +'+Math.max(3,Math.floor(own(s,me).length/3))+' · Toplam +'+income(s,me)+'</b>':'')
 panel.showModal()
}
function highlight(g){if(locked)return;$('regionsPanel').close();focusG=focusG===g?-1:g;paint()}
function solo(){s=init([{name:$('nick').value.trim()||'Komutan'},...['Otto','Fritz','Klara','Bruno','Ida'].slice(0,+$('bots').value).map(name=>({name,bot:true}))],preferredLevel);resetView();render()}
function connect(op){request({op,name:$('nick').value,code:$('code').value.trim().toUpperCase(),bots:0})}
let offset=0,waitingClock=false,combatResult=null,animationId=0
function clearTurnUI(){
 clearTimeout(timer);clearTimeout(awardTimer);animationId++
 combatResult=null;locked=false;a=b=-1
 for(let id of ['prize','grantBox','retreat'])if($(id).open)$(id).close()
}
function updateClock(){
 if(!s||s.win!=null||combatResult?.win!=null)return
 let now=Date.now()+(online?offset:0)
 let ms=Math.max(0,s.deadline-now)
 let counter=$('countdown');if($('peaceClock'))$('peaceClock').textContent=Math.ceil(ms/1000)+' sn'
 if(counter){
 let seconds=Math.ceil(ms/1000)
 counter.textContent=seconds===60?'01:00':'00:'+String(seconds).padStart(2,'0')
 counter.classList.toggle('urgent',seconds<=10)
 $('statusBar').style.setProperty('--remaining',Math.min(100,100*ms/TURN_MS)+'%')
 }
}
function checkTime(){
 const state=combatResult||s
 if(!state||state.win!=null)return false
 const now=Date.now()+(online?offset:0)
 if(now<state.deadline)return false
 if(online){
 if(!busy&&!waitingClock){
 waitingClock=true
 request({op:'poll'}).finally(()=>{setTimeout(()=>waitingClock=false,200)})
 }
 }else if(expireTurn(state,now)){
 clearTurnUI();s=state;dispatchEventStep()
 }
 return true
}
setInterval(()=>{updateClock();checkTime()},100)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkTime()})
async function request(m){
 if(busy){if(m.op!=='poll')setTimeout(()=>request(m),100);return}
 busy=true
 try{
 let res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...auth,...m,version}),signal:AbortSignal.timeout(6000)})
 let data=await res.json()
 if(data.now)offset=data.now-Date.now()
 if(data.error){if(m.op==='grant')$('grantError').textContent=data.error;else toast(data.error);if(m.op==='poll'){online=false;sessionStorage.removeItem('ren');if(!s)home()}return}
 if(data.same)return
 online=true;auth={code:data.code,key:data.key};sessionStorage.ren=JSON.stringify(auth);version=data.version;me=data.me;roster=data.players
 $('room').textContent='ODA　'+auth.code;$('exitBtn').hidden=false
 if(data.s){if(s&&(data.s.turn!==s.turn||data.s.round!==s.round))clearTurnUI();if(m.op==='grant')$('grantBox').close();s=data.s;if(m.op!=='auto')a=b=-1;dispatchEventStep()}
 else lobby(m.bots??+($('bots')?.value||0))
 }catch{if(m.op==='grant')$('grantError').textContent='Bağlantı kesildi. Tekrar vermeden önce günlüğü kontrol et.';else toast('Sunucuya ulaşılamadı. Bağlantını kontrol et.')}finally{busy=false}
}
setInterval(()=>{if(online&&!locked)request({op:'poll'})},800)
function leave(){if(confirm('Oyundan çıkılsın mı?')){sessionStorage.removeItem('ren');location.reload()}}
function lobbyOptions(){
 const n=+$('bots').value,waiting=n===0&&roster.length<2
 panel.querySelector('.levelBox').style.display=n?'grid':'none'
 $('startMatch').disabled=waiting
 $('roomNote').textContent=waiting?'Botsuz başlamak için bir arkadaşının katılmasını bekle.':n?'Toplam '+(n+roster.length)+' oyuncu':'Yalnızca odadaki oyuncular katılacak.'
}
function lobby(n){
 panel.innerHTML=`<small>ODA KODUN</small><h1>${auth.code}</h1><p>Arkadaşına site adresini ve bu kodu gönder.</p><hr>${roster.map((p,i)=>'<p>'+dot(colors[i])+esc(p.name)+(me===i?' (sen)':'')+'</p>').join('')}${me?'<p>Oda sahibinin başlatması bekleniyor…</p>':`${difficulty()}<div class="row"><select id="bots" aria-label="Bot sayısı" onchange="lobbyOptions()">${Array.from({length:7-roster.length},(_,i)=>'<option value="'+i+'" '+(i===Math.min(n,6-roster.length)?'selected':'')+'>'+(i?i+' bot':'Botsuz')+'</option>').join('')}</select><button id="startMatch" class="gold" onclick="request({op:'start',level:preferredLevel,bots:+$('bots').value})">Başlat</button></div><p id="roomNote" class="muted"></p>`}`
 if(!me)lobbyOptions()
}
function setList(){
 return kinds.map((kind,k)=>{
 let count=countCards(s,me,k),ok=count>=3
 return `<button title="${s.cards[me].filter(c=>c.k===k).map(c=>M[c.city].name).join(', ')||'Botlara karşı her saldırıda, diğer oyunculara karşı fetihte %25 kart şansı'}" class="${ok?'gold':''}" ${!ok||me!==s.turn||s.phase?'disabled':''} onclick="act('card',${k})"><svg viewBox="-42 -70 84 80" aria-hidden="true"><use href="#${['inf','horse','gun'][k]}"/></svg><b>${kind}</b><span class="steps">${[1,2,3].map(v=>'<em class="'+(count>=v?'got':'')+'"></em>').join('')}</span><span>${count}/3 · ${ok&&(me===s.turn&&!s.phase)?'Kullan ':''}+${rewards[k]}</span></button>`
 }).join('')
}
let reportTimer,awardTimer,shown=0
function who(i){
 let q=s.players[i]
 return `<b style="color:${colors[i]}">${dot(colors[i])}${i+1}. ${esc(q.name)}${q.bot?' · '+levels[s.level]+' bot':i===me?' · Sen':''}</b>`
}
let noticeTimer
try{$('turnSound').value=localStorage.getItem('ren-turnSound')||'all'}catch{}
$('turnSound').onchange=()=>{
 try{localStorage.setItem('ren-turnSound',$('turnSound').value)}catch{}
 if($('turnSound').value!=='off')cue('turn')
}
function announceTurn(p){
 const notice=$('turnNotice'),personal=p===me,setting=$('turnSound').value
 clearTimeout(noticeTimer)
 notice.style.setProperty('--player',colors[p])
 notice.innerHTML='<small>'+(s.event?.op==='timeout'?'SÜRE DOLDU':'SIRA DEĞİŞTİ')+'</small><div>'+(personal?'Sıra sende!':'Sıra '+(p+1)+'. oyuncuda')+'</div><b>'+esc(s.players[p].name)+(s.players[p].bot?' · Bot':'')+'</b>'
 notice.hidden=false
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 notice.getAnimations().forEach(a=>a.cancel())
 notice.animate([{opacity:0,transform:'translate(-50%,-10px)'},{opacity:1,transform:'translate(-50%,0)',offset:.13},{opacity:1,offset:.82},{opacity:0}],1700)
 }
 if(setting==='all'||(personal&&setting==='mine'))cue('turn')
 noticeTimer=setTimeout(()=>notice.hidden=true,1700)
}
function status(message=''){
 let p=s.turn,bar=$('statusBar'),won=s.win!=null
 bar.hidden=false;$('simple').hidden=false
 bar.style.setProperty('--current',colors[p])
 bar.innerHTML=`<div class="turnTitle"><span>${won?'KAZANAN':p===me?'SIRA SENDE':'SIRA'}</span> ${who(p)} ${won?'':'<span id="countdown" role="timer" aria-live="off" title="Kalan tur süresi"></span>'}<span class="phaseNow">Tur ${s.round} · ${won?'Oyun bitti':phases[s.phase]}</span></div><div id="detail">${message||(won?(s.settled?'Barış anlaşması imzalandı.':'Tüm şehirler ele geçirildi.'):p===me?['Bu tur +'+income(s,me)+' asker · '+own(s,me).length+' şehir','Komşu düşman şehirlerine saldırabilirsin.','Turu bitirene kadar asker taşıyabilirsin.'][s.phase]:['Takviye yapıyor','Saldırı aşamasında','Sevkiyat yapıyor'][s.phase])}</div>`
 updateClock()
 document.title=won?'Sefer bitti · Ren Seferi':(p===me?'Sıra sende!':s.players[p].name+' oynuyor')+' · Ren Seferi'
 if(won)$('turnNotice').hidden=true
 if(previousTurn!==p){
 if(previousTurn>=0&&!won)announceTurn(p)
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)bar.animate([{backgroundColor:colors[p]+'33'},{backgroundColor:'#0b2027'}],{duration:950})
 previousTurn=p
 }
}
function dispatchEventStep(){
 if(localMatch)me=s.turn
 if($('treaty').open)$('treaty').close()
 if($('retreat').open)$('retreat').close()
 const e=s.event
 if(e?.op==='hit'&&e.before&&shown!==s.rev){battle(e);return}
 render();present()
}
function spotlight(i,j){
 for(const poly of board.querySelectorAll('[data-i]')){
 if(+poly.dataset.i!==i&&+poly.dataset.i!==j)poly.style.filter='brightness(.64)'
 }
}
function mark(i,c){
 let shape=board.querySelector('[data-i="'+i+'"]')
 let outline=shape.cloneNode()
 outline.removeAttribute('data-i')
 outline.setAttribute('fill','none');outline.setAttribute('pointer-events','none')
 outline.setAttribute('stroke',c);outline.setAttribute('stroke-width','4')
 shape.parentNode.appendChild(outline)
 outline.animate([{strokeWidth:'3px'},{strokeWidth:'9px'},{strokeWidth:'3px'}],{duration:850,iterations:2})
 return shape
}
function cannon(e){
 const source=M[e.a],dest=M[e.b],left=dest.x<source.x?-1:1
 const size=Math.max(.5,Math.min(1.03,source.r/36))
 const x=75+source.x+left*30*size,y=21+source.y*.87-34*size
 const dx=75+dest.x-x,dy=dest.y*.87+6-y
 const g=document.createElementNS('http://www.w3.org/2000/svg','g')
 g.setAttribute('transform','translate('+x+' '+y+')')
 g.setAttribute('pointer-events','none');g.id='cannonShot'
 g.innerHTML='<circle r="10" fill="#fff3b5" stroke="#f7ad57" stroke-width="4"/><circle r="5" fill="#26232a" stroke="#d6b17a" stroke-width="1.2"/><g transform="translate('+dx+' '+dy+')"><circle r="15" fill="#f9ac4c" stroke="#fff0b3" stroke-width="3"/></g>'
 board.append(g)
 const [flash,ball,impact]=g.children
 const anim=(el,keys,ms,delay=0)=>el.animate(keys,{duration:ms,delay,fill:'both'})
 anim(flash,[{opacity:0,transform:'scale(.2)'},{opacity:.95,transform:'scale(1.25)'},{opacity:0,transform:'scale(1.65)'}],160)
 const path=Array.from({length:21},(_,i)=>{
 let t=i/20
 return {transform:'translate('+dx*t+'px,'+(dy*t-105*t*(1-t))+'px)',opacity:i===20?0:1}
 })
 anim(ball,path,320,35)
 anim(impact.firstChild,[{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'scale(1.1)'},{opacity:0,transform:'scale(1.8)'}],210,340)
 for(let i=0;i<10;i++){
 const atTarget=i>=4,puff=document.createElementNS(g.namespaceURI,'circle')
 puff.setAttribute('r',5+i%4);puff.setAttribute('fill',i%2?'#f0e8d5':'#665d53')
 ;(atTarget?impact:g).append(puff)
 const drift=(atTarget?0:left*8)+Math.cos(i*2.4)*19
 anim(puff,[{opacity:.02,transform:'scale(.4)'},{opacity:.7,offset:.22},{opacity:0,transform:'translate('+drift+'px,'+(-14-i%4*6)+'px) scale(1.9)'}],385,atTarget?355:40)
 }
 const barrel=board.querySelector('[data-piece="'+e.a+'"] .mini')
 if(barrel)anim(barrel,[{transform:'translateX(0)'},{transform:'translateX('+(-left*6)+'px)'},{transform:'translateX(0)'}],245)
 cue('gun')
}

// The arm, hinged wrist and blade rotate independently of the uniform and mount.
function slash(e,duration){
 const rider=e.before[0]>=4,from=M[e.a],to=M[e.b],dir=to.x<from.x?-1:1
 const x=from.x+75,y=from.y*.87+21,dx=to.x-from.x,dy=.87*(to.y-from.y)
 const slash=document.createElementNS('http://www.w3.org/2000/svg','g')
 slash.id=rider?'horseStrike':'footStrike'
 slash.setAttribute('pointer-events','none')
 const reach=Math.min(Math.abs(dx)*.62,rider?49:42)
 const destX=dx-dir*reach,destY=dy+(rider?19:14)
 const rig=rider
 ? `<g transform="scale(.09254) translate(-916.5 -713)"><use href="#riderBody"/><g class="arm"><use href="#sheet" clip-path="url(#epaulet)"/><g class="elbow"><use href="#sheet" clip-path="url(#grip)"/></g></g></g>`
 : `<g transform="scale(.0928) translate(-277 -702)"><use href="#footBody"/><g class="arm"><use href="#upperArm"/><g transform="translate(201 350)"><g class="elbow"><use href="#swordSleeve" transform="scale(-1.13 1.13) translate(-820 -179)"/></g></g></g></g>`
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 slash.innerHTML=`<g transform="translate(${x} ${y})">
 <path d="M0 0 L${dx} ${dy}" stroke="#ffdf57" stroke-width="1.8" stroke-linecap="round"/>
 <g class="charge">
 <ellipse rx="${rider?35:21}" ry="7" fill="url(#shadow)"/>
 <g transform="scale(${dir} 1)">
 <g class="body">${rig}</g>
 <path class="trail" d="${rider?'M-2 -82 Q29 -80 28 -39':'M23 -58 Q39 -50 37 -29'}" fill="none" stroke="#ffdf57" stroke-width="1.3" stroke-linecap="round" opacity="0"/>
 </g></g>
 <g transform="translate(${dx} ${dy-25})"><g class="impact" opacity="0">
 ${Array.from({length:7},(_,k)=>`<path transform="rotate(${k*51})" d="M0 -4 L2 -23 L-2 -12Z" fill="#ffefa6"/>`).join('')}
 </g></g></g>`
 board.appendChild(slash)
 const find=c=>slash.querySelector('.'+c)
 const charge=find('charge'),arm=find('arm'),elbow=find('elbow'),body=find('body'),trail=find('trail'),impact=find('impact')
 const original=board.querySelector('[data-piece="'+e.a+'"]')
 if(original)original.style.opacity='.22'
 const clamp=v=>Math.max(0,Math.min(1,v))
 const ease=v=>v*v*(3-2*v)
 const start=performance.now()
 function frame(now){
  if(!slash.isConnected)return
  const t=clamp((now-start)/duration),advance=ease(clamp(t/.62)),swing=ease(clamp((t-.4)/.36)),recover=ease(clamp((t-.78)/.22))
  const bounce=reduced?0:Math.abs(Math.sin(t*Math.PI*(rider?3:2)))*(rider?7:3)*(1-t)
  const tx=destX*advance+(e.won?dir*reach*.43:-dir*8)*recover
  charge.setAttribute('transform',`translate(${tx} ${destY*advance-bounce}) scale(${rider?1.25:1.33})`)
  body.setAttribute('transform','rotate('+(-8+14*swing-5*recover)+')')
  const lift=ease(clamp(t/.4))
  arm.setAttribute('transform',rider
   ? 'rotate('+(-12*lift+176*swing-164*recover)+' 859 201)'
   : 'rotate('+(-54*lift-41*swing+95*recover)+' 234 271)')
  if(rider)elbow.setAttribute('transform','rotate('+(-75*(swing-recover))+' 820 179)')
  else elbow.setAttribute('transform','rotate('+(111+22*lift+111*swing-133*recover)+')')
  trail.setAttribute('opacity',reduced?0:Math.max(0,1-Math.abs(t-.64)*6)*.88)
  const hit=clamp((t-.62)/.36)
  impact.setAttribute('transform','scale('+(.4+hit)+')')
  impact.setAttribute('opacity',reduced?0:Math.sin(hit*Math.PI))
  if(t<1)requestAnimationFrame(frame)
 }
 frame(start)
}

function battle(e){
 clearTimeout(timer);clearTimeout(reportTimer);$('report').hidden=true;$('tip').textContent=''
 locked=true;shown=s.rev;combatResult=s;const ticket=++animationId
 let result=s,i=e.a,j=e.b,p=e.p,old=e.defender
 const artillery=e.before[0]>=7,botTurn=s.players[p].bot
 const reveal=artillery?760:e.before[0]>=4?700:620,finish=botTurn?2250:reveal+(e.won?610:370)
 s={...result,cards:result.cards.map((cards,k)=>k===p&&e.card!=null?cards.slice(0,-1):cards),o:[...result.o],t:[...result.t],win:null,roll:null,log:result.log.slice(1)}
 s.o[j]=old;s.t[i]=e.before[0];s.t[j]=e.before[1]
 a=b=-1
 let saved=view.slice()
 if([i,j].some(k=>{let x=M[k].x+75,y=M[k].y*.87+15;return x<view[0]+30||x>view[0]+view[2]-30||y<view[1]+40||y>view[1]+view[3]-30}))resetView()
 render();spotlight(i,j);mark(i,'#fff');mark(j,'#ffdc59')
 status(`<b>${M[i].name} → ${M[j].name}</b> · ${e.n} asker saldırıyor · Savunan ${who(old)}`)
 if(artillery)cannon(e);else{slash(e,reveal);cue('dice')}
 setTimeout(()=>{
 if(ticket!==animationId||checkTime())return
 s=result;render()
 spotlight(i,j);let shape=mark(j,'#ffe7a3')
 if(e.won)shape.animate([{fill:colors[old]},{fill:colors[p]}],{duration:botTurn?1050:540,easing:'ease-in-out',fill:'forwards'})
 status(e.won?`<b>${M[j].name} el değiştirdi</b>　${who(old)} → ${who(p)} · ${s.t[j]} asker`:`<b>${M[j].name} savunuldu</b> · Kayıp　${who(p)} −${s.roll.loss[0]}　${who(old)} −${s.roll.loss[1]}`)
 if(e.drawn&&p===me)$('detail').append(e.card==null?' · Kart çıkmadı':' · '+kinds[e.card]+' kartı kazandın')
 document.querySelector('.dice')?.animate([{opacity:.15},{opacity:1}],{duration:170,iterations:2})
 },reveal)
 setTimeout(()=>{
 if(ticket!==animationId||checkTime())return
 combatResult=null;locked=false
 if(saved[2]!==view[2]){view=saved;setView()}
 const message=$('detail').innerHTML
 const repeat=p===me&&!e.won&&s.t[i]>1&&s.win==null
 if(repeat){a=i;b=j}
 render();status(message)
 if(repeat){
 const qty=$('qty');qty.value=Math.min(e.n,s.t[i]-1);$('num').textContent=qty.value
 $('mode').value=String(e.mode??0)
 panel.querySelector('.action .gold').textContent='Tekrar saldır'
 }
 if(s.win==null&&e.card!=null&&p===me)reward(e)
 },finish)
}
function reward(e){
 let {p,b:j}=e
 if(e.card!=null&&p===me){
 let k=e.card,num=countCards(s,p,k)
 clearTimeout(awardTimer)
 awardTimer=setTimeout(()=>{
 if(checkTime()||s.event!==e)return
 let prize=$('prize')
 prize.innerHTML=`<small>✦　KART KAZANDIN　✦</small><h2>${M[j].name}</h2>
 <svg viewBox="-42 -74 84 86" style="width:150px;height:150px"><circle cy="-28" r="39" fill="#ead099"/><use href="#${['inf','horse','gun'][k]}" color="${colors[me]}"/></svg>
 <h2>${kinds[k]}</h2><b>${num} / 3 · +${rewards[k]} asker</b><p>${num>=3?'Set hazır! Takviyede kullan.':'Set için '+(3-num)+' kart kaldı.'}</p><button class="gold wide" onclick="this.closest('dialog').close()">Devam et</button>`
 if(!prize.open)prize.showModal()
 cue('card')
 },50)
 }
 }
function present(){
 let e=s.event
 if(!e||shown===s.rev)return
 shown=s.rev
 let {op,p,a:i,b:j,n}=e
 let desc=''
 if(op==='hit')return
 march(e)
 if(op==='peace'){desc=esc(s.log[0])}
 else if(op==='surrender'){desc=esc(s.players[p].name)+' çekildi · '+n+' şehir → '+esc(s.players[j].name)}
 else if(op==='timeout'){desc=who(p)+' için süre doldu. Yeni sıra · '+who(s.turn)}
 else if(op==='grant'){
 desc=who(p)+' · '+M[i].name+(n>0?' +':' ')+n+' asker';cue('move');mark(i,n>0?'#ffed91':'#ff876e')
 }else if(op==='move'){desc=M[i].name+' → '+M[j].name+' · '+n+' asker';cue('move')}
 else if(op==='add'){desc=M[i].name+' · +'+n+' asker';cue('move')}
 else if(op==='card'){desc=kinds[i]+' seti · +'+rewards[i]+' asker';cue('card')}
 else {desc=phases[s.phase]}
 if(op!=='next')status(desc)
}
function march(m){
 if(!['hit','move'].includes(m.op))return
 let u=M[m.a],v=M[m.b],dx=v.x-u.x,dy=(v.y-u.y)*.87
 let svg=document.createElementNS('http://www.w3.org/2000/svg','g')
 svg.setAttribute('pointer-events','none')
 svg.innerHTML=`<g transform="translate(${75+u.x} ${15+u.y*.87})"><path d="M0 0 L${dx} ${dy}" stroke="#ffdf57" stroke-width="1.8" stroke-linecap="round"/><g><animateTransform attributeName="transform" type="translate" from="0 0" to="${dx} ${dy}" dur="${m.op==='hit'?'0.44s':'1.5s'}" begin="indefinite" fill="freeze"/><use href="#${m.n<4?'inf':m.n<7?'horse':'gun'}" color="${colors[m.p]}"/></g></g>`
 board.appendChild(svg);svg.querySelector('animateTransform').beginElement();setTimeout(()=>svg.remove(),m.op==='hit'?470:1550)
}
function act(op,idx){if(locked||checkTime())return;
 let m={op,a:idx??a,b,n:+$('qty')?.value,mode:+$('mode')?.value,rev:s.rev}
 if(online)return request(m)
 if(play(s,m)){a=b=-1;dispatchEventStep()}else toast('Bu hamle yapılamıyor.')
}
function pick(i){if(locked||checkTime())return;
 focusG=-1
 if(!s){highlight(M[i].g);return}
 if(s.turn!==me||s.win!=null)return paint()
 if(targets().includes(i))b=i
 else if(s.o[i]===me){a=a===i?-1:i;b=-1}
 else return toast('Önce kendi şehrini, sonra işaretli bir hedefi seç.')
 render()
}
function offerRetreat(){
 if(locked||checkTime()||s.turn!==me||s.win!=null||!s.o.includes(me))return
 const pick=$('successor')
 pick.replaceChildren(new Option('Oyuncu seç',''),...s.players.flatMap((q,i)=>i===me||!s.o.includes(i)?[]:[new Option((i+1)+'. '+q.name+(q.bot?' (Bot)':''),i)]))
 const cities=own(s,me),troops=cities.reduce((n,d)=>n+s.t[d.id],0)
 pick.onchange=()=>{
  const empty=pick.value===''
  $('confirmRetreat').disabled=empty
  $('handoff').textContent=empty?'Tüm şehirlerin ve bu şehirlerdeki askerlerin devredilecek.':cities.length+' şehir ve '+troops+' asker → '+pick.selectedOptions[0].text+(pick.options.length===2?' · Bu oyuncu maçı kazanacak.':'')
 }
 pick.onchange()
 $('retreat').showModal()
}
$('withdrawForm').onsubmit=e=>{
 e.preventDefault()
 if(locked||checkTime()||s.turn!==me||!$('successor').value)return
 const m={op:'surrender',b:Number($('successor').value),rev:s.rev}
 $('retreat').close()
 if(online)return request(m)
 if(play(s,m)){clearTurnUI();dispatchEventStep()}
}
function action(){
 if(locked)return '<div class="action"><b>'+M[s.event.a].name+' → '+M[s.event.b].name+'</b><p>'+(s.roll?(s.event.won?'Şehir ele geçirildi':'Savunma sürdü'):'Saldırı sürüyor…')+'</p></div>'
 if(s.win!=null)return '<h2>'+esc(s.players[s.win].name)+' kazandı!</h2><button onclick="leave()">Ana menü</button>'
 if(s.players[me].withdrawn)return '<p>Seferden çekildin. Maçı izleyebilirsin.</p>'
 if(s.turn!==me)return '<p>'+esc(s.players[s.turn].name)+' hamlesini yapıyor…</p>'
 let f=s.phase,max=f?(a<0?0:s.t[a]-1):s.pool
 let h=!f?'Takviye için kendi şehrini seç.':a<0?'En az 2 askerin olan bir şehir seç.':!max?'Bu şehirde bir asker kalmalı.':!targets().length?'Uygun hedef yok. Başka bir şehir seç.':f===1?'Komşu düşman şehrini seç.':'Bağlantılı bir şehrine gönder. İstediğin kadar tekrarla.'
 let ready=a>=0&&max>0&&(!f||b>=0)
 return `<div class="action">${a>=0?`<div class="unitDetail"><svg viewBox="-42 -72 84 84"><use href="#${s.t[a]<4?'inf':s.t[a]<7?'horse':'gun'}"/></svg><div><small>${R[M[a].g].name} +${R[M[a].g].bonus}</small><br>${s.t[a]} asker · ${kinds[s.t[a]<4?0:s.t[a]<7?1:2]}</div></div>`:''}${f===0?'<b class="pill">'+s.pool+' asker kaldı</b>':''}
 ${a>=0?'<h2 style="font-size:20px">'+M[a].name+(b>=0?' → '+M[b].name:'')+'</h2>':''}
 ${ready?`<div class="row"><span>Asker sayısı</span><b id="num">${max}</b></div><input id="qty" type="range" min="1" max="${max}" value="${max}" oninput="$('num').textContent=this.value">
 ${f===1?'<select id="mode"><option value="0">Otomatik savaş</option><option value="3">Tek atış · en çok 3 zar</option><option value="2">Tek atış · en çok 2 zar</option><option value="1">Tek atış · 1 zar</option></select>':''}
 <button class="wide gold" style="margin-top:10px" onclick="act('${['add','hit','move'][f]}')">${['Yerleştir','Saldır','Gönder'][f]}</button>`:'<p>'+(!f&&!max?'Tüm askerler yerleşti.':h)+'</p>'}</div>
 ${!f?'<p class="muted">Son takviyeyi yerleştirince saldırı aşaması başlar.</p>':`<button class="wide ${!ready?'gold':''}" onclick="act('next')">${f===1?'Sevkiyata geç':'Turu bitir'}　→</button>`}`
}
let removing=false
function setOperation(del){
 removing=del
 $('addTroops').setAttribute('aria-pressed',String(!del))
 $('takeTroops').setAttribute('aria-pressed',String(del))
 $('opHelp').textContent=del?'Askerler seçilen şehirden silinir. Şehirde en az 1 asker kalır.':'Seçilen şehre ek asker gelir. Tur takviyesinden düşmez.'
 $('give').textContent=del?'Asker sil':'Asker ver'
 $('give').className=del?'removeConfirm':'gold'
 $('grantError').textContent='';$('amount').value=''
 grantPreview()
}
function grantPreview(){
 const city=$('cityChoice').value,player=Number($('recipient').value),n=$('amount').valueAsNumber
 const valid=city!==''&&s.o[+city]===player&&s.win==null
 const total=s.t[city],limit=removing?total-1:Number.MAX_SAFE_INTEGER-s.t.reduce((v,t)=>v+t,0)
 const ok=Number.isSafeInteger(n)&&n>0&&n<=limit
 $('amount').max=String(limit)
 $('total').textContent=!valid?'Şehir el değiştirdi. Başka şehir seç.':locked?'Savaşın sonuçlanması bekleniyor…':removing&&!limit?'Son asker silinemez. Başka bir şehir seç.':M[+city].name+' · '+total+(ok?' → '+(total+(removing?-n:n)):'')+' asker'+(removing?' · En fazla '+limit+' silinebilir':'')
 $('give').disabled=!valid||locked||!ok
}
function cities(){
 const choice=$('cityChoice'),prev=choice.value
 choice.replaceChildren(...own(s,+$('recipient').value).sort((x,y)=>x.name.localeCompare(y.name,'de')).map(d=>new Option(d.name+' ('+s.t[d.id]+')',d.id)))
 if(prev!==''&&s.o[+prev]===+$('recipient').value)choice.value=prev
 grantPreview()
}
function openGrant(){
 if(me!==0||locked||s.win!=null||checkTime())return
 clearTimeout(timer)
 $('grantError').textContent='';$('amount').value=''
 $('recipient').replaceChildren(...s.players.map((q,i)=>new Option((i+1)+'. '+q.name+(i===me?' (sen)':q.bot?' (bot)':''),i)).filter(opt=>s.o.includes(+opt.value)))
 $('recipient').value=String(a>=0?s.o[a]:s.o.includes(me)?me:s.turn)
 $('cityChoice').replaceChildren()
 cities()
 if(a>=0)$('cityChoice').value=a
 setOperation(false);$('grantBox').showModal();$('amount').focus()
}
$('recipient').onchange=cities
$('cityChoice').onchange=$('amount').oninput=()=>{$('grantError').textContent='';grantPreview()}
$('grantBox').onclose=()=>{if(!online&&s.players[s.turn].bot&&!timerPending())render()}
function timerPending(){return locked||s.win!=null}
$('grantForm').onsubmit=async e=>{
 e.preventDefault()
 if(locked||me!==0||$('give').disabled||checkTime())return
 let m={op:'grant',remove:removing,player:+$('recipient').value,city:+$('cityChoice').value,n:$('amount').valueAsNumber,rev:s.rev}
 if(online){
 if(busy){$('grantError').textContent='Oyun güncelleniyor. Tekrar dene.';return}
 $('give').disabled=true
 await request(m)
 if($('grantBox').open)grantPreview()
 }else if(grant(s,me,m)){
 $('grantBox').close();a=b=-1;dispatchEventStep()
 }
}
let victoryShown=false
function peaceScores(){
 return standings(s).map(r=>`<div class="treatyRow"><span>${who(r.id)}<br>${r.cities} şehir · ${r.army} asker</span><strong>${r.score.toFixed(2).replace('.',',')}</strong></div>`).join('')
}
function peaceDialog(){
 if(locked||s.win!=null||new Set(s.o).size!==2||!s.o.includes(me)||checkTime())return
 const dlg=$('treaty'),waiting=s.pendingPeace&&me===s.turn&&!localMatch
 const rank=standings(s),other=s.o.find(i=>i!==s.turn)
 const title=!s.pendingPeace?'Barış teklif et':waiting?'Yanıt bekleniyor':s.players[other].name+', barışı kabul ediyor musun?'
 const button=(id,label)=>`<button id="${id}" onclick="peaceAction('${id}')" class="${['offer','accept'].includes(id)?'gold':''}">${label}</button>`
 dlg.innerHTML=`<small>SON İKİ ORDU</small><h2 id="peaceTitle">${esc(title)}</h2>
 <p>${s.pendingPeace?who(s.turn)+' barış teklif etti.':'Rakibin kabul ederse maç sona erer.'}</p>
 ${peaceScores()}<p>Şehir payı %50 · Asker payı %50<br>Kesin puan eşitse şehir sayısı belirler.</p>
 <p>Barışta kazanan · ${who(rank[0].id)}</p>
 <p class="muted">Tur süresi devam ediyor. <span id="peaceClock"></span></p>
 <div class="victoryActions">${!s.pendingPeace?'<button onclick="this.closest(\'dialog\').close()">Vazgeç</button>'+button('offer','Teklifi gönder'):waiting?button('cancel','Teklifi geri çek'):button('reject','Reddet')+button('accept','Kabul et')}</div>`
 dlg.oncancel=e=>{if(s.pendingPeace)e.preventDefault()}
 if(!dlg.open)dlg.showModal()
 updateClock()
}
function peaceAction(choice){
 if(checkTime()||locked)return
 if(online)return request({op:'peace',choice,rev:s.rev})
 const actor=localMatch&&s.pendingPeace?s.o.find(i=>i!==s.turn):me
 if(peace(s,actor,choice)){a=b=-1;dispatchEventStep()}
}
function showVictory(){
 if(victoryShown||locked||s.win==null)return
 victoryShown=true
 clearTimeout(awardTimer)
 for(const dlg of document.querySelectorAll('dialog[open]'))dlg.close()
 const winner=s.players[s.win]
 $('champion').textContent=winner.name+(winner.bot?' (Bot)':'')+' kazandı!'
 $('champion').style.color=colors[s.win]
 $('summaryText').textContent=s.round+'. tur · '+M.length+' şehrin tamamı fethedildi.'
 if(s.settled){
 $('summaryText').textContent=s.round+'. tur · Barış anlaşması'
 $('summaryText').insertAdjacentHTML('afterend',peaceScores())
 }
 $('victory').showModal()
 cue('victory')
}
function render(){
 if($('grantBox').open)grantPreview()

 clearTimeout(timer);focusG=-1;$('exitBtn').hidden=false;paint();status()
 let p=s.turn,r=s.roll,open=$('bonus')?.open??false
 let faces=z=>z.map(n=>'⚀⚁⚂⚃⚄⚅'[n-1]).join('')
 panel.innerHTML=`<div class="playerHead"><div><small>${online?'ODA '+auth.code:localMatch?'AYNI CİHAZ':'TEK OYUNCU'}</small><h2>${dot(colors[me])}${esc(s.players[me].name)}</h2></div>
 ${!me&&s.win==null?`<button id="grantBtn" onclick="openGrant()" ${locked?'disabled':''}>Asker yönet</button>`:''}</div>
 <div class="tabs">${phases.map((v,i)=>'<span class="'+(s.phase===i?'on':'')+'">'+v+'</span>').join('')}</div>${action()}
 ${r?`<div class="action"><small>${M[r.a].name} → ${M[r.b].name}</small><div class="row dice"><span style="color:#ffaf89">${faces(r.x)}</span><span style="color:#9ed9ff">${faces(r.y)}</span></div><div class="muted">${r.count} atış · Kayıp −${r.loss[0]} / −${r.loss[1]}</div></div>`:''}
 ${s.log.length?'<p class="muted">'+esc(s.log[0])+'</p>':''}
 <div class="rank heading"><span>ORDULAR</span><span>ŞEHİR</span><span>ASKER</span></div>
 ${s.players.map((q,i)=>`<div class="rank ${p===i?'activeRank':''}" style="--owner:${colors[i]};opacity:${s.o.includes(i)?1:.48}"><span>${dot(colors[i])}${i+1}. ${esc(q.name)}${q.withdrawn?' · Çekildi':i===me?' (sen)':q.bot?' · '+levels[s.level]+' bot':''}</span><b>${own(s,i).length}</b><b>${own(s,i).reduce((n,d)=>n+s.t[d.id],0)}</b></div>`).join('')}
 ${!locked&&s.win==null&&s.o.includes(me)&&new Set(s.o).size===2&&p===me&&!s.offered?'<button id="propose" class="wide" onclick="peaceDialog()">Barış teklif et</button>':''}
 ${s.win==null&&s.o.includes(me)?`<button id="whiteFlag" class="wide" onclick="offerRetreat()" ${p!==me||locked?'disabled':''}><svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 19V2" stroke="white" stroke-width="2"/><path d="M4 2Q8 0 12 2T19 2V12Q16 14 12 12T4 12Z" fill="#fff"/></svg> ${p===me?'Beyaz bayrak · Çekil':'Sıranda çekilebilirsin'}</button>`:''}
 <div ${s.o.includes(me)?'':'hidden'}><div class="cardsTitle"><small>KARTLARIM</small><span>3 aynı kartla takviye</span></div>
 <div class="sets">${setList()}</div>
 <details id="bonus" ${open?'open':''}><summary>Şu anki gelir +${income(s,me)} asker</summary>
 <p class="muted">Şehirler +${Math.max(3,Math.floor(own(s,me).length/3))} · Tam bölgeler +${income(s,me)-Math.max(3,Math.floor(own(s,me).length/3))}</p>${bonusList()}</details>
 </div><details><summary>Sefer günlüğü</summary>${s.log.map(l=>'<p class="muted">'+esc(l)+'</p>').join('')}</details>
 ${online&&!me&&p&&!s.players[p].bot?'<button onclick="request({op:&#39;auto&#39;,i:s.turn})">Kopan oyuncuyu bota devret</button>':''}`
 if(s.win!=null)showVictory()
 else if(s.pendingPeace&&s.o.includes(me))peaceDialog()
 if(!locked&&!online&&s.win==null&&s.players[p].bot)timer=setTimeout(()=>{if(!checkTime()){bot(s);dispatchEventStep()}},s.event?.op==='hit'?1100:1950)
}
home()
if(location.protocol!=='file:'&&sessionStorage.ren){auth=JSON.parse(sessionStorage.ren);request({op:'poll'})}

