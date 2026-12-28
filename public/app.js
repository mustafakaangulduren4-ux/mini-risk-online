const $=id=>document.getElementById(id),panel=$('panel'),board=$('board'),colors=['#57bbd6','#ec7963','#e6bb56','#88ce8d','#b39de4','#ed99c5'],regions=['#77c7ba','#b3b2df','#ebc477','#d999a8','#b9cf84','#eca580','#e6d997','#85bfd9','#78bf9b']
let s=null,me=0,a=-1,b=-1,online=false,auth={},version='',busy=false,timer,flash,roster=[],focusG=-1
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const dot=c=>'<i style="background:'+c+'"></i>'
const defs=`<defs>
<linearGradient id="shine" x2=".25" y2="1"><stop stop-color="#fff" stop-opacity=".29"/><stop offset="1" stop-color="#38200c" stop-opacity=".15"/></linearGradient>
<pattern id="grain" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8L8 0" stroke="#39271a" opacity=".06"/></pattern>
<g id="inf" stroke="#19222b" stroke-width="1.7" stroke-linejoin="round"><path fill="#ebe6d4" d="M-6 -15L-7 -2H-2L0 -10 3 -2H8L5 -15Z"/><path d="M-8 -4h6v5h-8zM3 -4h5l3 5H3"/><path fill="currentColor" d="M-6 -28L-10 -22L-7 -18L-7 -12H7L6 -20L10 -21L6 -28Z"/><path d="M-6 -27L5 -15M6 -27L-5 -15" stroke="#fff0c4" stroke-width="2.5"/><circle cy="-32" r="5.4" fill="#ffd098"/><path d="M-6 -34L-7 -43H6L5 -36L9 -34Z" fill="#243344"/><path d="M-6 -38H5" stroke="#eeb951"/><circle cx="-5" cy="-45" r="2.7" fill="#e54e31"/><path d="M7 -10L14 -39" stroke-width="3"/><path d="M14 -39L16 -48" stroke="#fff"/><circle cx="10" cy="-22" r="2.5" fill="#ffc88f"/></g>
<g id="horse" stroke="#302422" stroke-width="2" stroke-linejoin="round"><path fill="#452a22" d="M-13 -21Q-26 -24 -25 -5L-19 -12Z"/><path fill="#ac6037" d="M-15 -19Q-20 -16 -14 -11L-19 0H-14L-7 -10H6L12 0H17L13 -13L18 -24L24 -21L27 -26L18 -36L16 -32L11 -32L5 -21Z"/><path fill="#613a28" d="M-9 -11L-5 0H-1L-3 -12M9 -10L19 -14L21 -6H24L23 -17L12 -19"/><path fill="currentColor" d="M-11 -21L-9 -13H4L7 -21Z"/><use href="#inf" transform="translate(-2 -12) scale(.81)"/><path d="M6 -30L24 -50" stroke="#fff6df" stroke-width="3"/></g>
<g id="gun" stroke="#19232a" stroke-width="2"><path fill="#a26937" d="M-25 -3L13 -21L17 -15L-22 0Z"/><path fill="#444c50" d="M-13 -20L21 -32L25 -22L-9 -12Z"/><path d="M-10 -19L21 -29" stroke="#b2b5ac"/><ellipse cx="23" cy="-27" rx="3" ry="6" fill="#111"/><circle cy="-11" r="12" fill="#cb9249" stroke-width="3"/><path d="M-11 -11H11M0 -22V0M-8 -19L8 -3M-8 -3L8 -19"/><circle cy="-11" r="4" fill="currentColor"/></g></defs>`
let view=[0,0,1100,910],drag
function setView(){board.setAttribute('viewBox',view.join(' '))}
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
function paint(){
 let T=targets(),polys='',edge='',figs='',base=''
 for(let d of M){
 let i=d.id,c=s?colors[s.o[i]]:regions[d.g],sel=a===i||b===i,h=T.includes(i),dim=focusG>=0?d.g!==focusG:a>=0&&s.phase&&!sel&&!h
 let pts=d.p.map(([x,y])=>[x,y*.87]).join(' ')
 base+='<polygon points="'+pts+'"/>'
 polys+=`<g opacity="${dim?.51:1}"><polygon data-i="${i}" points="${pts}" fill="${c}" stroke="#433c32" stroke-width="2"/><polygon pointer-events="none" points="${pts}" fill="url(#shine)"/><polygon pointer-events="none" points="${pts}" fill="url(#grain)"/></g>`
 for(let j=0;j<d.p.length;j++){
 let u=d.p[j],v=d.p[(j+1)%d.p.length]
 if(sides.get(v+"|"+u)!==d.g)edge+='M'+u[0]+' '+u[1]*.87+'L'+v[0]+' '+v[1]*.87
 }
 if(sel||h)figs+=`<polygon points="${pts}" fill="#fff5af" fill-opacity=".15" stroke="${sel?'white':'#ffdf68'}" stroke-width="${sel?5:3}"/>`
 let n=s?s.t[i]:[2,4,7][i%3],unit=n<4?'inf':n<7?'horse':'gun',scale=Math.min(1.15,d.r/32)
 let x=d.x,y=d.y*.87
 figs+=`<g transform="translate(${x} ${y})" opacity="${dim?.55:1}"><g transform="translate(0 3) scale(${scale})"><ellipse rx="22" ry="7" fill="#181919" opacity=".22"/><use href="#${unit}" color="${c}"/></g>${s?`<rect x="-16" y="1" width="32" height="24" rx="9" fill="#14222a" stroke="${c}" stroke-width="2"/><text y="19" font-size="18" font-weight="bold" fill="white">${n}</text>`:''}</g>`
 }
 board.innerHTML=defs+`<g transform="translate(75 15)" stroke-linejoin="round" text-anchor="middle"><g fill="#e2d4ab" opacity=".65" font-family="Georgia" letter-spacing="5"><text x="130" y="85">KUZEY DENİZİ</text><text x="780" y="37">BALTIK</text><g transform="translate(875 735)"><circle r="54" fill="none" stroke="#ddcb99"/><circle r="45" fill="none" stroke="#ddcb99" stroke-dasharray="2 5"/><text y="-65">K</text>${[0,90,180,270].map(t=>'<path transform="rotate('+t+')" d="M0 -58L11 0H-11Z M0 -43L0 0H7Z" fill-rule="evenodd"/>').join('')}</g></g>
 <path d="M218 144Q237 95 305 63" fill="none" stroke="#fff4ce" stroke-width="4" stroke-dasharray="5 7"/>
 <g pointer-events="none" fill="#654830" stroke="#33291e" stroke-width="6" transform="translate(0 11)">${base}</g><g pointer-events="none" fill="#f0d8a1" stroke="#d4ae70" stroke-width="6" transform="translate(0 5)">${base}</g>${polys}<g pointer-events="none"><path d="${edge}" stroke="#302923" stroke-width="6"/><path d="${edge}" stroke="#ffe1a3" stroke-width="2.6"/>${figs}</g></g>`
}

function toast(msg){$('toast').hidden=false;$('toast').textContent=msg;clearTimeout(flash);flash=setTimeout(()=>$('toast').hidden=true,3400)}
function home(){
 panel.innerHTML=`<div class="entry"><small>TAKTİK STRATEJİ　 /　 01</small><h1>Ren Seferi</h1><p>9 bölge, 47 şehir. Ordunu kur ve Almanya’yı tek sancakta birleştir.</p></div>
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
function highlight(g){$('regionsPanel').close();focusG=focusG===g?-1:g;paint()}
function solo(){s=init([{name:$('nick').value.trim()||'Komutan'},...['Otto','Fritz','Klara','Bruno','Ida'].slice(0,+$('bots').value).map(name=>({name,bot:true}))]);resetView();render()}
function connect(op){request({op,name:$('nick').value,code:$('code').value.trim().toUpperCase(),bots:+$('bots').value})}
async function request(m){
 if(busy){if(m.op!=='poll')setTimeout(()=>request(m),100);return}
 busy=true
 try{
 let res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...auth,...m,version}),signal:AbortSignal.timeout(6000)})
 let data=await res.json()
 if(data.error){toast(data.error);if(m.op==='poll'){online=false;sessionStorage.removeItem('ren');if(!s)home()}return}
 if(data.same)return
 online=true;auth={code:data.code,key:data.key};sessionStorage.ren=JSON.stringify(auth);version=data.version;me=data.me;roster=data.players
 $('room').textContent='ODA　'+auth.code;$('exitBtn').hidden=false
 if(data.s){s=data.s;if(m.op!=='auto')a=b=-1;render();present()}
 else lobby(m.bots??+($('bots')?.value||0))
 }catch{toast('Sunucuya ulaşılamadı. Bağlantını kontrol et.')}finally{busy=false}
}
setInterval(()=>{if(online)request({op:'poll'})},800)
function leave(){if(confirm('Oyundan çıkılsın mı?')){sessionStorage.removeItem('ren');location.reload()}}
function lobby(n){
 panel.innerHTML=`<small>ODA KODUN</small><h1>${auth.code}</h1><p>Arkadaşına site adresini ve bu kodu gönder.</p><hr>${roster.map((p,i)=>'<p>'+dot(colors[i])+esc(p.name)+(me===i?' (sen)':'')+'</p>').join('')}${me?'<p>Oda sahibinin başlatması bekleniyor…</p>':`<div class="row"><select id="bots">${Array.from({length:7-roster.length},(_,i)=>'<option value="'+i+'" '+(i===Math.min(n,6-roster.length)?'selected':'')+'>'+i+' bot</option>').join('')}</select><button class="gold" onclick="request({op:'start',bots:+$('bots').value})">Başlat</button></div>`}`
}
function setList(){
 return kinds.map((kind,k)=>{
 let count=countCards(s,me,k),ok=count>=3
 return `<button title="${s.cards[me].filter(c=>c.k===k).map(c=>M[c.city].name).join(', ')||'Her fetihte %20 kart şansı'}" class="${ok?'gold':''}" ${!ok||me!==s.turn||s.phase?'disabled':''} onclick="act('card',${k})">${kind}<br>${count} / 3<br>${ok?'Kullan ':''}+${rewards[k]}</button>`
 }).join('')
}
let reportTimer,awardTimer,shown=0
function present(){
 let e=s.event
 if(!e||shown===s.rev)return
 shown=s.rev
 let {op,p,a:i,b:j,n}=e
 march(e)
 let desc=''
 if(op==='hit'){
 cue('dice');setTimeout(()=>cue('gun'),730)
 desc=M[i].name+' → '+M[j].name
 desc+='<br><b>'+(e.won?'Şehir alındı':'Savunma sürdü')+'</b> · Kayıp −'+s.roll.loss[0]+' / −'+s.roll.loss[1]
 if(e.card!=null&&p===me){
 let k=e.card,num=countCards(s,p,k)
 clearTimeout(awardTimer)
 awardTimer=setTimeout(()=>{
 let prize=$('prize')
 prize.innerHTML=`<small>✦　KART KAZANDIN　✦</small><h2>${M[j].name}</h2>
 <svg viewBox="-40 -68 80 80" style="width:150px;height:150px"><circle cy="-28" r="39" fill="#ead099"/><use href="#${['inf','horse','gun'][k]}" color="${colors[me]}"/></svg>
 <h2>${kinds[k]}</h2><b>${num} / 3 · +${rewards[k]} asker</b><p>${num>=3?'Set hazır! Takviyede kullan.':'Set için '+(3-num)+' kart kaldı.'}</p><button class="gold wide" onclick="this.closest('dialog').close()">Devam et</button>`
 if(!prize.open)prize.showModal()
 cue('card')
 },1200)
 }
 }else if(op==='move'){desc=M[i].name+' → '+M[j].name+' · '+n+' asker';cue('move')}
 else if(op==='add'){desc=M[i].name+' · +'+n+' asker';cue('move')}
 else if(op==='card'){desc=kinds[i]+' seti · +'+rewards[i]+' asker';cue('card')}
 else {desc=phases[s.phase];if(!s.phase)cue('move')}
 let r=$('report');r.innerHTML='<small>'+esc(s.players[op==='next'?s.turn:p].name)+'</small><br>'+desc
 clearTimeout(reportTimer);r.hidden=false
 r.animate([{opacity:0,transform:'translate(-50%,-12px)'},{opacity:1,transform:'translate(-50%,0)'}],320)
 reportTimer=setTimeout(()=>r.hidden=true,op==='hit'?2900:1600)
 if(op==='hit')document.querySelector('.dice')?.animate([{transform:'translateY(-6px)',opacity:.15},{transform:'translateY(0)',opacity:1}],{duration:260,iterations:3})
}
function march(m){
 if(!['hit','move'].includes(m.op))return
 let u=M[m.a],v=M[m.b],dx=v.x-u.x,dy=(v.y-u.y)*.87
 let svg=document.createElementNS('http://www.w3.org/2000/svg','g')
 svg.setAttribute('pointer-events','none')
 svg.innerHTML=`<g transform="translate(${75+u.x} ${15+u.y*.87})"><path d="M0 0 L${dx} ${dy}" stroke="#fff6b3" stroke-width="4" stroke-dasharray="7 6"/><g><animateTransform attributeName="transform" type="translate" from="0 0" to="${dx} ${dy}" dur="1.1s" begin="indefinite" fill="freeze"/><use href="#${m.n<4?'inf':m.n<7?'horse':'gun'}" color="${colors[m.p]}"/></g></g>`
 board.appendChild(svg);svg.querySelector('animateTransform').beginElement();setTimeout(()=>svg.remove(),1150)
}
function act(op,idx){
 let m={op,a:idx??a,b,n:+$('qty')?.value,mode:+$('mode')?.value,rev:s.rev}
 if(online)return request(m)
 if(play(s,m)){a=b=-1;render();present()}else toast('Bu hamle yapılamıyor.')
}
function pick(i){
 focusG=-1
 if(!s){highlight(M[i].g);return}
 if(s.turn!==me||s.win!=null)return paint()
 if(targets().includes(i))b=i
 else if(s.o[i]===me){a=a===i?-1:i;b=-1}
 else return toast('Önce kendi şehrini, sonra işaretli bir hedefi seç.')
 render()
}
function action(){
 if(s.win!=null)return '<h2>'+esc(s.players[s.win].name)+' kazandı!</h2><button onclick="leave()">Ana menü</button>'
 if(s.turn!==me)return '<p>'+esc(s.players[s.turn].name)+' hamlesini yapıyor…</p>'
 let f=s.phase,max=f?(a<0?0:s.t[a]-1):s.pool
 let h=!f?'Takviye için kendi şehrini seç.':a<0?'En az 2 askerin olan bir şehir seç.':!max?'Bu şehirde bir asker kalmalı.':!targets().length?'Uygun hedef yok. Başka bir şehir seç.':f===1?'Komşu düşman şehrini seç.':'Bağlantılı bir şehrine gönder. İstediğin kadar tekrarla.'
 let ready=a>=0&&max>0&&(!f||b>=0)
 return `<div class="action">${f===0?'<b class="pill">'+s.pool+' asker kaldı</b>':''}
 ${a>=0?'<h2 style="font-size:20px">'+M[a].name+(b>=0?' → '+M[b].name:'')+'</h2>':''}
 ${ready?`<div class="row"><span>Asker sayısı</span><b id="num">${max}</b></div><input id="qty" type="range" min="1" max="${max}" value="${max}" oninput="$('num').textContent=this.value">
 ${f===1?'<select id="mode"><option value="0">Otomatik savaş</option><option value="3">Tek atış · en çok 3 zar</option><option value="2">Tek atış · en çok 2 zar</option><option value="1">Tek atış · 1 zar</option></select>':''}
 <button class="wide gold" style="margin-top:10px" onclick="act('${['add','hit','move'][f]}')">${['Yerleştir','Saldır','Gönder'][f]}</button>`:'<p>'+(!f&&!max?'Tüm askerler yerleşti.':h)+'</p>'}</div>
 <button class="wide ${!s.pool&&!ready?'gold':''}" ${s.pool?'disabled':''} onclick="act('next')">${['Saldırıya geç','Sevkiyata geç','Turu bitir'][f]}　→</button>`
}
function render(){
 clearTimeout(timer);focusG=-1;$('exitBtn').hidden=false;paint()
 let p=s.turn,r=s.roll,open=$('bonus')?.open??true
 let faces=z=>z.map(n=>'⚀⚁⚂⚃⚄⚅'[n-1]).join('')
 panel.innerHTML=`<small>TUR ${s.round}　 /　 ${online?'ODA '+auth.code:'TEK OYUNCU'}</small>
 <h2>${dot(colors[p])}${p===me?'Sıra sende':esc(s.players[p].name)}</h2>
 <div class="tabs">${phases.map((v,i)=>'<span class="'+(s.phase===i?'on':'')+'">'+v+'</span>').join('')}</div>${action()}
 ${r?`<div class="action"><small>${M[r.a].name} → ${M[r.b].name}</small><div class="row dice"><span style="color:#ffaf89">${faces(r.x)}</span><span style="color:#9ed9ff">${faces(r.y)}</span></div><div class="muted">${r.count} atış · Kayıp −${r.loss[0]} / −${r.loss[1]}</div></div>`:''}
 ${s.log.length?'<p class="muted">'+esc(s.log[0])+'</p>':''}
 <hr><small>ORDULAR　 /　 ŞEHİR · ASKER</small>
 ${s.players.map((q,i)=>`<div class="row" style="opacity:${s.o.includes(i)?1:.45}"><span>${dot(colors[i])}${esc(q.name)}${i===me?' (sen)':q.bot?' · Bot':''}</span><b>${own(s,i).length}　${own(s,i).reduce((n,d)=>n+s.t[d.id],0)}</b></div>`).join('')}
 <div class="sets">${setList()}</div>
 <details id="bonus" ${open?'open':''}><summary>Şu anki gelir +${income(s,me)} asker</summary>
 <p class="muted">Şehirler +${Math.max(3,Math.floor(own(s,me).length/3))} · Tam bölgeler +${income(s,me)-Math.max(3,Math.floor(own(s,me).length/3))}</p>${bonusList()}</details>
 <details><summary>Sefer günlüğü</summary>${s.log.map(l=>'<p class="muted">'+esc(l)+'</p>').join('')}</details>
 ${online&&!me&&p&&!s.players[p].bot?'<button onclick="request({op:&#39;auto&#39;,i:s.turn})">Kopan oyuncuyu bota devret</button>':''}`
 if(!online&&s.win==null&&s.players[p].bot)timer=setTimeout(()=>{bot(s);render();present()},s.event?.op==='hit'?3400:1950)
}
home()
if(location.protocol!=='file:'&&sessionStorage.ren){auth=JSON.parse(sessionStorage.ren);request({op:'poll'})}

