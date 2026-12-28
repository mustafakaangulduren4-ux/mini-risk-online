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
 assert.equal(draw(()=>.5),-1)
 for(let i=0;i<3;i++){let n=[.49,(i+.5)/3];assert.equal(draw(()=>n.shift()),i)}
})
test('Tam bölge bonusu ve kartın tek kullanımı',()=>{
 let s=init([{},{}]);s.o.fill(1);for(let i of R[0].ids)s.o[i]=0
 assert.equal(income(s,0),3+R[0].bonus)
 s.cards[0].push({k:1,g:0});let n=s.pool
 assert(play(s,{op:'card',a:0}));assert.equal(s.pool,n+2);assert(!play(s,{op:'card',a:0}))
})
test('2–6 oyuncu, eşit güç ve bot turları',()=>{
 for(let n=2;n<=6;n++){
 let s=init(Array.from({length:n},()=>({name:'Bot'})))
 for(let p=0;p<n;p++)assert.equal(s.t.reduce((a,t,i)=>a+(s.o[i]===p?t:0),0),4*Math.ceil(M.length/n))
 for(let i=0;i<500&&s.win==null;i++){assert(bot(s));assert(s.t.every(t=>t>=1))}
 }
})
