const $=id=>document.getElementById(id),panel=$('panel'),board=$('board'),colors=['#57bbd6','#ec7963','#e6bb56','#88ce8d','#b39de4','#ed99c5'],regions=['#77c7ba','#b3b2df','#ebc477','#d999a8','#b9cf84','#eca580','#e6d997','#85bfd9','#78bf9b']
let s=null,me=0,a=-1,b=-1,online=false,auth={},version='',busy=false,timer,flash,roster=[],focusG=-1
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const dot=c=>'<i style="background:'+c+'"></i>'
const unitsURL='units.webp'

const defs=`<defs>
<image id="sheet" href="${unitsURL}" width="2172" height="724"/>
<g id="inf"><svg x="-17" y="-65" width="34" height="66" viewBox="110 0 342 724"><use href="#sheet"/></svg></g>
<g id="horse"><svg x="-30" y="-66" width="60" height="67" viewBox="598 0 637 724"><use href="#sheet"/></svg></g>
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
 let T=targets(),polys='',edge='',figs='',base=''
 for(let d of M){
 let i=d.id,c=s?colors[s.o[i]]:regions[d.g],sel=a===i||b===i,h=T.includes(i),dim=focusG>=0?d.g!==focusG:a>=0&&s.phase&&!sel&&!h
 let pts=d.p.map(([x,y])=>[x,y*.87]).join(' ')
 base+='<polygon points="'+pts+'"/>'
 polys+=`<polygon data-i="${i}" points="${pts}" fill="${dim?'#0d1a21':c}" fill-opacity="${dim?.68:1}" stroke="#302824" stroke-width="3.5"/><polygon pointer-events="none" points="${pts}" fill="none" stroke="${dim?'#444':c}" stroke-width="1.6"/>`
 for(let j=0;j<d.p.length;j++){
 let u=d.p[j],v=d.p[(j+1)%d.p.length]
 if(sides.get(v+"|"+u)!==d.g)edge+='M'+u[0]+' '+u[1]*.87+'L'+v[0]+' '+v[1]*.87
 }
 if(sel||h)figs+=`<polygon points="${pts}" fill="#fff5af" fill-opacity=".15" stroke="${sel?'white':'#ffdf68'}" stroke-width="${sel?5:3}"/>`
 let n=s?s.t[i]:[2,4,7][i%3],unit=n<4?'inf':n<7?'horse':'gun',scale=Math.max(.5,Math.min(1.13,d.r/36))
 let x=d.x,y=d.y*.87
 figs+=`<g transform="translate(${x} ${y})" opacity="${dim?.48:1}">
 <g transform="translate(0 6) scale(${scale})">
 <ellipse rx="22" ry="7" fill="#171309" opacity=".28"/>
 <use class="mini" href="#${unit}"/>
 </g>
 ${s?`<rect x="-18" y="3" width="36" height="24" rx="8" fill="${c}" stroke="#161b20" stroke-width="2.5"/><text y="21" font-size="${n>=1000?11:18}" ${n>=100?'textLength="30" lengthAdjust="spacingAndGlyphs"':''} font-weight="800" fill="#0d1921">${n}</text>`:''}
 <text class="place" y="${s?39:21}" font-family="Georgia" fill="#ffefd7" stroke="#111918" stroke-width="3" paint-order="stroke" font-size="11">${d.name}</text>
 </g>`
 }
 board.innerHTML=defs+`<g transform="translate(75 15)" stroke-linejoin="round" text-anchor="middle"><g fill="#e2d4ab" opacity=".65" font-family="Georgia" letter-spacing="5"><text x="130" y="85">KUZEY DENİZİ</text><text x="780" y="37">BALTIK</text><g transform="translate(875 735)"><circle r="54" fill="none" stroke="#ddcb99"/><circle r="45" fill="none" stroke="#ddcb99" stroke-dasharray="2 5"/><text y="-65">K</text>${[0,90,180,270].map(t=>'<path transform="rotate('+t+')" d="M0 -58L11 0H-11Z M0 -43L0 0H7Z" fill-rule="evenodd"/>').join('')}</g></g>
 <path d="M218 144Q237 95 305 63" fill="none" stroke="#fff4ce" stroke-width="4" stroke-dasharray="5 7"/>
 <g pointer-events="none" fill="#654830" stroke="#33291e" stroke-width="6" transform="translate(0 11)">${base}</g><g pointer-events="none" fill="#f0d8a1" stroke="#d4ae70" stroke-width="6" transform="translate(0 5)">${base}</g>
 <g fill="#d5bf98" pointer-events="none">${base}</g>
 ${polys}<g pointer-events="none"><path d="${edge}" stroke="#302923" stroke-width="5"/><path d="${edge}" stroke="#ffe1a3" stroke-width="1.9"/>${figs}</g></g>`
}

function toast(msg){$('toast').hidden=false;$('toast').textContent=msg;clearTimeout(flash);flash=setTimeout(()=>$('toast').hidden=true,3400)}
function home(){
 panel.innerHTML=`<div class="entry"><small>TAKTİK STRATEJİ　 /　 0.7</small><h1>Ren Seferi</h1><p>9 bölge, 47 şehir. Haritayı sürükle, tekerlekle yaklaş.</p></div>
 <small class="label">KOMUTAN ADI</small><input id="nick" maxlength="16" placeholder="Komutan">
 <div class="row"><select id="bots">${[1,2,3,4,5].map(i=>'<option value="'+i+'" '+(i===2?'selected':'')+'>'+i+' bot</option>').join('')}</select><button class="gold" onclick="solo()">Tek başına oyna</button></div>
 <hr>${location.protocol==='file:'?'<p>Çevrim içi oyun için sunucu adresinden aç.</p>':`<button class="wide" onclick="connect('create')">Çevrim içi oda kur</button><div class="row"><input id="code" maxlength="6" placeholder="Oda kodu"><button onclick="connect('join')">Katıl</button></div>`}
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
function solo(){s=init([{name:$('nick').value.trim()||'Komutan'},...['Otto','Fritz','Klara','Bruno','Ida'].slice(0,+$('bots').value).map(name=>({name,bot:true}))]);resetView();render()}
function connect(op){request({op,name:$('nick').value,code:$('code').value.trim().toUpperCase(),bots:+$('bots').value})}
async function request(m){
 if(busy){if(m.op!=='poll')setTimeout(()=>request(m),100);return}
 busy=true
 try{
 let res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...auth,...m,version}),signal:AbortSignal.timeout(6000)})
 let data=await res.json()
 if(data.error){if(m.op==='grant')$('grantError').textContent=data.error;else toast(data.error);if(m.op==='poll'){online=false;sessionStorage.removeItem('ren');if(!s)home()}return}
 if(data.same)return
 online=true;auth={code:data.code,key:data.key};sessionStorage.ren=JSON.stringify(auth);version=data.version;me=data.me;roster=data.players
 $('room').textContent='ODA　'+auth.code;$('exitBtn').hidden=false
 if(data.s){if(m.op==='grant')$('grantBox').close();s=data.s;if(m.op!=='auto')a=b=-1;dispatchEventStep()}
 else lobby(m.bots??+($('bots')?.value||0))
 }catch{if(m.op==='grant')$('grantError').textContent='Bağlantı kesildi. Tekrar vermeden önce günlüğü kontrol et.';else toast('Sunucuya ulaşılamadı. Bağlantını kontrol et.')}finally{busy=false}
}
setInterval(()=>{if(online&&!locked)request({op:'poll'})},800)
function leave(){if(confirm('Oyundan çıkılsın mı?')){sessionStorage.removeItem('ren');location.reload()}}
function lobby(n){
 panel.innerHTML=`<small>ODA KODUN</small><h1>${auth.code}</h1><p>Arkadaşına site adresini ve bu kodu gönder.</p><hr>${roster.map((p,i)=>'<p>'+dot(colors[i])+esc(p.name)+(me===i?' (sen)':'')+'</p>').join('')}${me?'<p>Oda sahibinin başlatması bekleniyor…</p>':`<div class="row"><select id="bots">${Array.from({length:7-roster.length},(_,i)=>'<option value="'+i+'" '+(i===Math.min(n,6-roster.length)?'selected':'')+'>'+i+' bot</option>').join('')}</select><button class="gold" onclick="request({op:'start',bots:+$('bots').value})">Başlat</button></div>`}`
}
function setList(){
 return kinds.map((kind,k)=>{
 let count=countCards(s,me,k),ok=count>=3
 return `<button title="${s.cards[me].filter(c=>c.k===k).map(c=>M[c.city].name).join(', ')||'Her fetihte %25 kart şansı'}" class="${ok?'gold':''}" ${!ok||me!==s.turn||s.phase?'disabled':''} onclick="act('card',${k})">${kind}<br>${count} / 3<br>${ok?'Kullan ':''}+${rewards[k]}</button>`
 }).join('')
}
let reportTimer,awardTimer,shown=0
function who(i){
 let q=s.players[i]
 return `<b style="color:${colors[i]}">${dot(colors[i])}${i+1}. ${esc(q.name)}${q.bot?' · Bot':i===me?' · Sen':''}</b>`
}
function status(message=''){
 let p=s.turn,bar=$('statusBar'),won=s.win!=null
 bar.hidden=false
 bar.style.setProperty('--current',colors[p])
 bar.innerHTML=`<div class="turnTitle"><span>${won?'KAZANAN':p===me?'SIRA SENDE':'SIRA'}</span> ${who(p)} <span class="phaseNow">Tur ${s.round} · ${won?'Oyun bitti':phases[s.phase]}</span></div><div id="detail">${message||(won?'Tüm şehirler ele geçirildi.':p===me?['Takviye yapacağın şehri seç.','Saldırmak için kendi şehrini ve hedefini seç.','Askerlerini taşı veya turu bitir.'][s.phase]:['Takviye yapıyor','Saldırı aşamasında','Sevkiyat yapıyor'][s.phase])}</div>`
 if(previousTurn!==p){
 bar.animate([{backgroundColor:colors[p]+'80'},{backgroundColor:'#0b2027'}],{duration:1300})
 previousTurn=p
 }
}
function dispatchEventStep(){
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
function battle(e){
 clearTimeout(timer);clearTimeout(reportTimer);$('report').hidden=true;$('tip').textContent=''
 locked=true;shown=s.rev
 let result=s,i=e.a,j=e.b,p=e.p,old=e.defender
 s={...result,cards:result.cards.map((cards,k)=>k===p&&e.card!=null?cards.slice(0,-1):cards),o:[...result.o],t:[...result.t],win:null,roll:null,log:result.log.slice(1)}
 s.o[j]=old;s.t[i]=e.before[0];s.t[j]=e.before[1]
 a=b=-1
 let saved=view.slice()
 if([i,j].some(k=>{let x=M[k].x+75,y=M[k].y*.87+15;return x<view[0]+30||x>view[0]+view[2]-30||y<view[1]+40||y>view[1]+view[3]-30}))resetView()
 render();spotlight(i,j);mark(i,'#fff');mark(j,'#ffdc59')
 status(`<b>${M[i].name} → ${M[j].name}</b> · ${e.n} asker saldırıyor · Savunan ${who(old)}`)
 march(e);cue('dice');setTimeout(()=>cue('gun'),1250)
 setTimeout(()=>{
 s=result;render()
 spotlight(i,j);let shape=mark(j,'#ffe7a3')
 if(e.won)shape.animate([{fill:colors[old]},{fill:colors[p]}],{duration:1700,easing:'ease-in-out',fill:'forwards'})
 status(e.won?`<b>${M[j].name} el değiştirdi</b>　${who(old)} → ${who(p)} · ${s.t[j]} asker`:`<b>${M[j].name} savunuldu</b> · Kayıp　${who(p)} −${s.roll.loss[0]}　${who(old)} −${s.roll.loss[1]}`)
 document.querySelector('.dice')?.animate([{opacity:.15},{opacity:1}],{duration:400,iterations:2})
 },1650)
 setTimeout(()=>{
 locked=false
 if(saved[2]!==view[2]){view=saved;setView()}
 const message=$('detail').innerHTML
 render();status(message)
 if(e.card!=null&&p===me)reward(e)
 },4300)
}
function reward(e){
 let {p,b:j}=e
 if(e.card!=null&&p===me){
 let k=e.card,num=countCards(s,p,k)
 clearTimeout(awardTimer)
 awardTimer=setTimeout(()=>{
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
 if(op==='grant'){
 desc=who(p)+' · '+M[i].name+' +'+n+' asker';cue('move');mark(i,'#ffed91')
 }else if(op==='move'){desc=M[i].name+' → '+M[j].name+' · '+n+' asker';cue('move')}
 else if(op==='add'){desc=M[i].name+' · +'+n+' asker';cue('move')}
 else if(op==='card'){desc=kinds[i]+' seti · +'+rewards[i]+' asker';cue('card')}
 else {desc=phases[s.phase];if(!s.phase)cue('move')}
 if(op!=='next')status(desc)
}
function march(m){
 if(!['hit','move'].includes(m.op))return
 let u=M[m.a],v=M[m.b],dx=v.x-u.x,dy=(v.y-u.y)*.87
 let svg=document.createElementNS('http://www.w3.org/2000/svg','g')
 svg.setAttribute('pointer-events','none')
 svg.innerHTML=`<g transform="translate(${75+u.x} ${15+u.y*.87})"><path d="M0 0 L${dx} ${dy}" stroke="#342319" stroke-width="9"/><path d="M0 0 L${dx} ${dy}" stroke="#fff6b3" stroke-width="5" stroke-dasharray="7 6"/><g><animateTransform attributeName="transform" type="translate" from="0 0" to="${dx} ${dy}" dur="1.5s" begin="indefinite" fill="freeze"/><use href="#${m.n<4?'inf':m.n<7?'horse':'gun'}" color="${colors[m.p]}"/></g></g>`
 board.appendChild(svg);svg.querySelector('animateTransform').beginElement();setTimeout(()=>svg.remove(),1550)
}
function act(op,idx){if(locked)return;
 let m={op,a:idx??a,b,n:+$('qty')?.value,mode:+$('mode')?.value,rev:s.rev}
 if(online)return request(m)
 if(play(s,m)){a=b=-1;dispatchEventStep()}else toast('Bu hamle yapılamıyor.')
}
function pick(i){if(locked)return;
 focusG=-1
 if(!s){highlight(M[i].g);return}
 if(s.turn!==me||s.win!=null)return paint()
 if(targets().includes(i))b=i
 else if(s.o[i]===me){a=a===i?-1:i;b=-1}
 else return toast('Önce kendi şehrini, sonra işaretli bir hedefi seç.')
 render()
}
function action(){
 if(locked)return '<div class="action"><b>'+M[s.event.a].name+' → '+M[s.event.b].name+'</b><p>'+(s.roll?(s.event.won?'Şehir ele geçirildi':'Savunma sürdü'):'Saldırı sürüyor…')+'</p></div>'
 if(s.win!=null)return '<h2>'+esc(s.players[s.win].name)+' kazandı!</h2><button onclick="leave()">Ana menü</button>'
 if(s.turn!==me)return '<p>'+esc(s.players[s.turn].name)+' hamlesini yapıyor…</p>'
 let f=s.phase,max=f?(a<0?0:s.t[a]-1):s.pool
 let h=!f?'Takviye için kendi şehrini seç.':a<0?'En az 2 askerin olan bir şehir seç.':!max?'Bu şehirde bir asker kalmalı.':!targets().length?'Uygun hedef yok. Başka bir şehir seç.':f===1?'Komşu düşman şehrini seç.':'Bağlantılı bir şehrine gönder. İstediğin kadar tekrarla.'
 let ready=a>=0&&max>0&&(!f||b>=0)
 return `<div class="action">${a>=0?`<div class="unitDetail"><svg viewBox="-42 -72 84 84"><use href="#${s.t[a]<4?'inf':s.t[a]<7?'horse':'gun'}"/></svg><div><small>${R[M[a].g].name} +${R[M[a].g].bonus}</small><br>${s.t[a]} asker · ${kinds[s.t[a]<4?0:s.t[a]<7?1:2]}</div></div>`:''}${f===0?'<b class="pill">'+s.pool+' asker kaldı</b>':''}
 ${a>=0?'<h2 style="font-size:20px">'+M[a].name+(b>=0?' → '+M[b].name:'')+'</h2>':''}
 ${ready?`<div class="row"><span>Asker sayısı</span><b id="num">${max}</b></div><input id="qty" type="range" min="1" max="${max}" value="${max}" oninput="$('num').textContent=this.value">
 ${f===1?'<select id="mode"><option value="0">Otomatik savaş</option><option value="3">Tek atış · en çok 3 zar</option><option value="2">Tek atış · en çok 2 zar</option><option value="1">Tek atış · 1 zar</option></select>':''}
 <button class="wide gold" style="margin-top:10px" onclick="act('${['add','hit','move'][f]}')">${['Yerleştir','Saldır','Gönder'][f]}</button>`:'<p>'+(!f&&!max?'Tüm askerler yerleşti.':h)+'</p>'}</div>
 <button class="wide ${!s.pool&&!ready?'gold':''}" ${s.pool?'disabled':''} onclick="act('next')">${['Saldırıya geç','Sevkiyata geç','Turu bitir'][f]}　→</button>`
}
function grantPreview(){
 const city=$('cityChoice').value,player=Number($('recipient').value),n=$('amount').valueAsNumber
 const valid=city!==''&&s.o[+city]===player&&s.win==null
 $('total').textContent=!valid?'Şehir el değiştirdi. Başka şehir seç.':locked?'Savaşın sonuçlanması bekleniyor…':M[+city].name+' · '+s.t[city]+(Number.isSafeInteger(n)&&n>0?' → '+(s.t[city]+n):'')+' asker'
 $('give').disabled=!valid||locked||!Number.isSafeInteger(n)||n<=0||!Number.isSafeInteger(s.t.reduce((v,t)=>v+t,n))
}
function cities(){
 const choice=$('cityChoice'),prev=choice.value
 choice.replaceChildren(...own(s,+$('recipient').value).sort((x,y)=>x.name.localeCompare(y.name,'de')).map(d=>new Option(d.name+' ('+s.t[d.id]+')',d.id)))
 if(prev!==''&&s.o[+prev]===+$('recipient').value)choice.value=prev
 grantPreview()
}
function openGrant(){
 if(me!==0||locked||s.win!=null)return
 clearTimeout(timer)
 $('grantError').textContent='';$('amount').value=''
 $('recipient').replaceChildren(...s.players.map((q,i)=>new Option((i+1)+'. '+q.name+(i===me?' (sen)':q.bot?' (bot)':''),i)).filter(opt=>s.o.includes(+opt.value)))
 $('recipient').value=String(a>=0?s.o[a]:s.o.includes(me)?me:s.turn)
 $('cityChoice').replaceChildren()
 cities()
 if(a>=0)$('cityChoice').value=a
 grantPreview();$('grantBox').showModal();$('amount').focus()
}
$('recipient').onchange=cities
$('cityChoice').onchange=$('amount').oninput=()=>{$('grantError').textContent='';grantPreview()}
$('grantBox').onclose=()=>{if(!online&&s.players[s.turn].bot&&!timerPending())render()}
function timerPending(){return locked||s.win!=null}
$('grantForm').onsubmit=async e=>{
 e.preventDefault()
 if(locked||me!==0||$('give').disabled)return
 let m={op:'grant',player:+$('recipient').value,city:+$('cityChoice').value,n:$('amount').valueAsNumber,rev:s.rev}
 if(online){
 if(busy){$('grantError').textContent='Oyun güncelleniyor. Tekrar dene.';return}
 $('give').disabled=true
 await request(m)
 if($('grantBox').open)grantPreview()
 }else if(grant(s,me,m)){
 $('grantBox').close();a=b=-1;dispatchEventStep()
 }
}
function render(){
 if($('grantBox').open)grantPreview()

 clearTimeout(timer);focusG=-1;$('exitBtn').hidden=false;paint();status()
 let p=s.turn,r=s.roll,open=$('bonus')?.open??true
 let faces=z=>z.map(n=>'⚀⚁⚂⚃⚄⚅'[n-1]).join('')
 panel.innerHTML=`<small>TUR ${s.round}　 /　 ${online?'ODA '+auth.code:'TEK OYUNCU'}</small>
 ${!me&&s.win==null?`<button id="grantBtn" style="float:right;margin-top:6px" onclick="openGrant()" ${locked?'disabled':''}>+ Asker ver</button>`:''}
 <h2>${dot(colors[p])}${p===me?'Sıra sende':esc(s.players[p].name)}</h2>
 <div class="tabs">${phases.map((v,i)=>'<span class="'+(s.phase===i?'on':'')+'">'+v+'</span>').join('')}</div>${action()}
 ${r?`<div class="action"><small>${M[r.a].name} → ${M[r.b].name}</small><div class="row dice"><span style="color:#ffaf89">${faces(r.x)}</span><span style="color:#9ed9ff">${faces(r.y)}</span></div><div class="muted">${r.count} atış · Kayıp −${r.loss[0]} / −${r.loss[1]}</div></div>`:''}
 ${s.log.length?'<p class="muted">'+esc(s.log[0])+'</p>':''}
 <hr><small>ORDULAR　 /　 ŞEHİR · ASKER</small>
 ${s.players.map((q,i)=>`<div class="row ${p===i?'currentPlayer':''}" style="--owner:${colors[i]};opacity:${s.o.includes(i)?1:.45}"><span>${dot(colors[i])}${i+1}. ${esc(q.name)}${i===me?' (sen)':q.bot?' · Bot':''}</span><b>${own(s,i).length}　${own(s,i).reduce((n,d)=>n+s.t[d.id],0)}</b></div>`).join('')}
 <div class="sets">${setList()}</div>
 <details id="bonus" ${open?'open':''}><summary>Şu anki gelir +${income(s,me)} asker</summary>
 <p class="muted">Şehirler +${Math.max(3,Math.floor(own(s,me).length/3))} · Tam bölgeler +${income(s,me)-Math.max(3,Math.floor(own(s,me).length/3))}</p>${bonusList()}</details>
 <details><summary>Sefer günlüğü</summary>${s.log.map(l=>'<p class="muted">'+esc(l)+'</p>').join('')}</details>
 ${online&&!me&&p&&!s.players[p].bot?'<button onclick="request({op:&#39;auto&#39;,i:s.turn})">Kopan oyuncuyu bota devret</button>':''}`
 if(!locked&&!online&&s.win==null&&s.players[p].bot)timer=setTimeout(()=>{bot(s);dispatchEventStep()},s.event?.op==='hit'?1100:1950)
}
home()
if(location.protocol!=='file:'&&sessionStorage.ren){auth=JSON.parse(sessionStorage.ren);request({op:'poll'})}

