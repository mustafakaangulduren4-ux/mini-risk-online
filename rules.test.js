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
