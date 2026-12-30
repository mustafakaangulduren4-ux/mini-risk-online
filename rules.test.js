const test=require('node:test'),assert=require('node:assert/strict')
const {init,play,bot,M,R,connected,draw,fight,income}=require('./public/rules')
test('Haritanın tümüne ulaşılır',()=>{
 let s=init([{},{}]);s.o.fill(0)
 assert.equal(connected(s,0).length,M.length-1)
 for(let d of M)for(let j of d.n)assert(M[j].n.includes(d.id))
})
test('Birden fazla sevkiyat, gelen askeri tekrar gönderme ve turu elle bitirme',()=>{
 let s=init([{},{}]);s.phase=2;s.pool=0
 s.o.fill(1);s.o[0]=s.o[1]=s.o[2]=0
 s.t.splice(0,3,3,5,1)
 const send=(a,b,n)=>play(s,{op:'move',a,b,n})
 assert(send(0,1,1));assert(send(0,2,1));assert(!send(0,1,1))
 assert.deepEqual(s.t.slice(0,3),[1,6,2]);assert(send(1,2,5))
 assert.deepEqual(s.t.slice(0,3),[1,1,7]);assert.equal(s.turn,0)
 assert(play(s,{op:'next'}));assert.equal(s.turn,1)
})
test('Zar eşitliği ve kart eşikleri',()=>{
 assert.deepEqual(fight([6,4,3],[6,1]),[1,1])
 assert.equal(draw(()=>.25),-1)
 for(let i=0;i<3;i++){let n=[.24999,(i+.5)/3];assert.equal(draw(()=>n.shift()),i)}
})
test('Tam bölge bonusu ve kartın tek kullanımı',()=>{
 let s=init([{},{}]);s.o.fill(1);for(let i of R[0].ids)s.o[i]=0
 assert.equal(income(s,0),3+R[0].bonus)
 for(let k=0;k<3;k++){
 let n=s.pool
 s.cards[0]=[{k:0},{k:1},{k:2},{k}]
 assert(!play(s,{op:'card',a:k}))
 s.cards[0].push({k})
 s.phase=1;assert(!play(s,{op:'card',a:k}));s.phase=0
 assert(play(s,{op:'card',a:k}));assert.equal(s.pool,n+[4,6,8][k]);assert.equal(s.cards[0].length,2)
 assert(!play(s,{op:'card',a:k}))
 }
})
test('Bölge tamamlanmadan şehir fethinde kart gelir',()=>{
 let s=init([{},{}]);s.o.fill(1);s.o[0]=0;s.phase=1;s.pool=0;s.t[0]=2;s.t[1]=1
 let r=Math.random,seq=[.99,.01,.24,.85]
 try{
 Math.random=()=>seq.shift()
 assert(play(s,{op:'hit',a:0,b:1,n:1,mode:1}))
 assert.deepEqual(s.cards[0],[{k:2,g:0,city:1}]);assert.equal(s.o[2],1)
 }finally{Math.random=r}
})
test('2–6 oyuncu, eşit güç ve bot turları',()=>{
 for(let n=2;n<=6;n++){
 let s=init(Array.from({length:n},()=>({name:'Bot'})))
 for(let p=0;p<n;p++)assert.equal(s.t.reduce((a,t,i)=>a+(s.o[i]===p?t:0),0),Math.ceil(2*M.length/n))
 for(let i=0;i<500&&s.win==null;i++){assert(bot(s));assert(s.t.every(t=>t>=1))}
 }
})
test('Asker verme yetkisi, hedef ve miktar denetimi',()=>{
 const {grant}=require('./public/rules')
 let s=init([{},{}]),city=s.o.indexOf(1),n=s.t[city],pool=s.pool,m={player:1,city,n:125}
 s.turn=1
 assert(!grant(s,1,m))
 assert(!grant(s,0,{...m,player:0}))
 for(let bad of [0,-1,1.5,'2',Infinity,Number.MAX_SAFE_INTEGER])assert(!grant(s,0,{...m,n:bad}))
 assert(grant(s,0,m));assert.equal(s.t[city],n+125);assert.equal(s.pool,pool);assert.equal(s.turn,1)
 assert.equal(s.event.op,'grant')
 s.win=1;assert(!grant(s,0,m))
})
test('Bot hedefinde kaybedilen saldırı, fetih ve otomatik savaş tek çekiliş verir',()=>{
 for(const win of [true,false])for(const isBot of [true,false]){
  let s=init([{}, {bot:isBot}])
  s.o[0]=0;s.o[1]=1;s.t[0]=2;s.t[1]=1;s.phase=1;s.pool=0
  let seq=win?[.99,0]:[0,.99]
  if(win||isBot)seq.push(.2499,.55)
  let old=Math.random
  try{
   Math.random=()=>{assert(seq.length>0);return seq.shift()}
   assert(play(s,{op:'hit',a:0,b:1,n:1,mode:0}))
   assert.equal(seq.length,0);assert.equal(s.cards[0].length,win||isBot?1:0)
   assert.equal(s.o[1],win?0:1)
  }finally{Math.random=old}
 }
})
test('Kolay bot iki kişilik oyunda sekizinci saldırıdan sonra sevkiyata geçer',()=>{
 for(let level=0;level<3;level++){
  let s=init([{bot:true},{}],level)
  s.phase=1;s.pool=0;s.attacks=8;s.o.fill(1);s.o[0]=0;s.t.fill(1);s.t[0]=12
  assert(bot(s));assert.equal(s.event.op,level===0?'next':'hit')
 }
})
test('Üç zorlukta geçerli hamleler ve en az bir asker',()=>{
 for(let level=0;level<3;level++){
  let s=init([{bot:true},{bot:true},{bot:true}],level)
  for(let i=0;i<500&&s.win==null;i++){assert(bot(s));assert(s.t.every(x=>x>0))}
 }
})
test('60 saniye üç aşamaya ortaktır ve erken tur bitirme korunur',()=>{
 const {expireTurn}=require('./public/rules')
 let s=init([{},{}]),d=s.deadline
 assert(d-Date.now()>59000)
 assert(play(s,{op:'add',a:s.o.indexOf(0),n:s.pool}))
 for(let i=1;i<=2;i++){
 if(i===2)assert(play(s,{op:'next'}))
 assert.equal(s.phase,i)
 assert.equal(s.deadline,d);assert(!expireTurn(s,d-1))
 }
 assert(play(s,{op:'next'}));assert.equal(s.turn,1);assert.equal(s.phase,0)
})
test('Süre dolunca elenmiş oyuncu atlanır, takviye devretmez, kartlar kalır',()=>{
 const {expireTurn}=require('./public/rules')
 for(let phase=0;phase<3;phase++){
 let s=init([{},{},{bot:true}]),d=s.deadline
 s.o=s.o.map(i=>i===1?0:i);s.phase=phase;s.pool=phase?0:86;s.cards[0].push({k:1})
 assert(expireTurn(s,d));assert.equal(s.turn,2);assert.equal(s.phase,0);assert.equal(s.pool,income(s,2))
 assert.equal(s.deadline,d+60000);assert.equal(s.cards[0].length,1);assert(!expireTurn(s,d+1))
 assert(expireTurn(s,d+60000));assert.equal(s.round,2)
 s.win=0;assert(!expireTurn(s,s.deadline))
 }
})
test('Asker silme yalnızca oda sahibine açık, son asker korunur',()=>{
 const {grant}=require('./public/rules')
 let s=init([{}, {bot:true}]),city=s.o.indexOf(1),m={player:1,city,remove:true,n:4}
 s.t[city]=5;s.turn=1
 let pool=s.pool,deadline=s.deadline
 assert(!grant(s,1,m))
 for(let n of [-1,0,1.1,5,6])assert(!grant(s,0,{...m,n}))
 assert(!grant(s,0,{...m,player:0}))
 assert(grant(s,0,m));assert.equal(s.t[city],1);assert.equal(s.event.n,-4)
 assert(!grant(s,0,{...m,n:1}));assert.equal(s.pool,pool);assert.equal(s.deadline,deadline);assert.equal(s.turn,1)
})
test('Otomatik savaşta beraberlik savunmacıya gider',()=>{
 const {conquestChance}=require('./public/rules')
 assert.equal(conquestChance(1,1),15/36)
 assert(Math.abs(conquestChance(2,1)-.754244)<.000001)
 assert(conquestChance(4,2)>.70)
 assert(conquestChance(1200,12000)<.01)
})
function scenario(level,ids){
 const s=init([{bot:true},{}],level)
 s.o.fill(1);s.t.fill(1);ids.forEach(i=>s.o[i]=0)
 s.phase=1;s.pool=0
 return s
}
test('Hiçbir bot 2 askerli şehirden tek savunmacıya saldırmaz',()=>{
 for(const l of [0,1,2]){
  const s=scenario(l,[0]);s.t[0]=2
  assert(bot(s));assert.equal(s.event.op,'next')
 }
})
test('Normal bot eşit güçteki hedeflerden bölgeyi tamamlayanı seçer',()=>{
 const s=scenario(1,[0,2,5]);s.t[0]=5
 assert(bot(s));assert.equal(s.event.b,1)
})
test('Zor bot bonus sınırını güçlendirir ve saldırırken yedek bırakır',()=>{
 const s=scenario(2,[0,1,2,5])
 s.phase=0;s.pool=6;s.t[17]=5
 assert(bot(s));assert.equal(s.event.a,0);assert.equal(s.t[0],4)
 const q=scenario(2,[0,1,2,5]);q.t[2]=10;q.t[5]=2;q.t[3]=1
 q.o[5]=1;q.t[5]=7
 assert(bot(q));assert.equal(q.event.op,'hit');assert(q.t[2]>=3)
})
test('4 + 4 takviye yalnızca son yerleştirmede saldırı aşamasını başlatır',()=>{
 const s=init([{},{}]),a=s.o.indexOf(0),b=s.o.lastIndexOf(0),t=s.t.slice(),deadline=s.deadline
 s.pool=8
 assert(play(s,{op:'add',a,n:4}))
 assert.equal(s.phase,0);assert.equal(s.pool,4)
 assert(!play(s,{op:'next'}));assert(!play(s,{op:'add',a:b,n:5}))
 assert(play(s,{op:'add',a:b,n:4}))
 assert.equal(s.phase,1);assert.equal(s.pool,0);assert.equal(s.turn,0)
 assert.equal(s.attacks,0);assert.equal(s.deadline,deadline)
 t[a]+=4;t[b]+=4;assert.deepEqual(s.t,t)
})
test('Çekilen oyuncu tüm şehirlerini seçtiği orduya bırakır ve sıradan çıkar',()=>{
 const s=init([{},{},{}]),o=s.o.slice(),t=s.t.slice()
 s.cards[0]=[{k:1}]
 for(const b of [0,3,-1,'1',null])assert(!play(s,{op:'surrender',b}))
 assert(play(s,{op:'surrender',b:2}))
 assert.deepEqual(s.o,o.map(i=>i===0?2:i));assert.deepEqual(s.t,t)
 assert.equal(s.cards[0].length,0);assert.equal(s.turn,1);assert.equal(s.pool,income(s,1))
 assert(!play(s,{op:'surrender',b:0}))
 assert(play(s,{op:'surrender',b:2}));assert.equal(s.win,2);assert.equal(s.turn,2)
 assert(!play(s,{op:'surrender',b:1}))
})
const {peace,standings,expireTurn:expirePeace,grant:tryGrant}=require('./public/rules')
test('Barış sadece iki aktif ordu arasında ve karşılıklı onayla yapılır',()=>{
 const s=init([{},{},{}])
 assert(!peace(s,0,'offer'));s.o=s.o.map(i=>i===2?1:i)
 assert(!peace(s,1,'offer'));assert(peace(s,0,'offer'))
 assert(!peace(s,2,'accept'));assert(!peace(s,0,'accept'))
 assert(!play(s,{op:'add',a:s.o.indexOf(0),n:1}))
 assert(!tryGrant(s,0,{city:s.o.indexOf(0),player:0,n:2}))
 assert(peace(s,1,'accept'));assert.equal(s.win,1);assert(s.settled)
})
test('Barış reddedilirse, geri çekilirse veya süre dolarsa maç sürer',()=>{
 for(let c of ['cancel','reject','timeout']){
 const s=init([{},{}]);assert(peace(s,0,'offer'))
 if(c==='timeout')assert(expirePeace(s,s.deadline))
 else assert(peace(s,c==='cancel'?0:1,c))
 assert(!s.pendingPeace);assert(!peace(s,1,'accept'));assert(s.win==null)
 assert.equal(s.turn,c==='timeout'?1:0)
 }
})
test('Eşit puanda şehir sayısı, farklı puanda toplam pay belirler',()=>{
 const s=init([{},{}]);s.o=M.map((d,i)=>+(i>=24));s.t.fill(1)
 // 24 cities against 23, troops 46 against 48.
 s.t[0]=23;s.t[46]=26
 assert.equal(standings(s)[0].score,50);assert.equal(standings(s)[0].id,0)
 s.t[46]++;assert.equal(standings(s)[0].id,1)
})
