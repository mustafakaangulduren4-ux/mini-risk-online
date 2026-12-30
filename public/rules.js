if(typeof module!=="undefined")var {M,R}=require("./map")
const kinds=['Piyade','Süvari','Topçu'],phases=['Takviye','Saldırı','Sevkiyat']
R.forEach((r,j)=>r.ids=M.filter(d=>d.g===j).map(d=>d.id))
const rewards=[4,6,8]
function countCards(s,p,k){return s.cards[p].filter(c=>c.k===k).length}
function own(s,p){return M.filter(d=>s.o[d.id]===p)}
function full(s,g,p){return R[g].ids.every(i=>s.o[i]===p)}
function income(s,p){return Math.max(3,Math.floor(own(s,p).length/3))+R.reduce((n,r,g)=>n+(full(s,g,p)?r.bonus:0),0)}
function connected(s,a){
 let set=new Set([a])
 for(let i of set)for(let j of M[i].n)if(s.o[j]===s.o[a])set.add(j)
 return [...set].slice(1)
}
const levels=['Kolay','Normal','Zor']
const TURN_MS=60000
function advanceTurn(s,now){
 s.pendingPeace=false;s.offered=false
 do{s.turn=(s.turn+1)%s.players.length;if(!s.turn)s.round++}while(!s.o.includes(s.turn))
 s.attacks=0;s.guarded=false;s.moved=false;s.phase=0;s.pool=income(s,s.turn);s.roll=null
 s.deadline=now+TURN_MS
}
function expireTurn(s,now=Date.now()){
 if(!s||s.win!=null||now<s.deadline)return false
 let p=s.turn
 s.log.unshift(s.players[p].name+' · Süre doldu'+(s.pool?' · '+s.pool+' takviye kullanılmadı':''))
 s.log.length=Math.min(s.log.length,6)
 advanceTurn(s,now)
 s.event={op:'timeout',p};s.rev++
 return true
}
function init(players,level=1){
 let s={players,level:Number.isInteger(level)&&levels[level]?level:1,attacks:0,o:[],t:[],turn:0,round:1,phase:0,log:[],cards:players.map(()=>[]),rev:1}
 let ids=M.map(d=>d.id)
 for(let i=ids.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}
 ids.forEach((a,k)=>{s.o[a]=k%players.length;s.t[a]=1})
 players.forEach((_,p)=>{
 let list=own(s,p),extra=Math.ceil(2*M.length/players.length)-list.length
 for(let i=0;i<extra;i++)s.t[list[Math.floor(Math.random()*list.length)].id]++
 })
 s.pool=income(s,0);s.deadline=Date.now()+TURN_MS;return s
}
function dice(n){return Array.from({length:n},()=>1+Math.floor(Math.random()*6)).sort((a,b)=>b-a)}
function fight(x,y){
 let loss=[0,0]
 for(let i=0;i<Math.min(x.length,y.length);i++)loss[+(x[i]>y[i])]++
 return loss
}
function draw(rand=Math.random){return rand()<.25?Math.floor(rand()*3):-1}
function grant(s,host,{player,city,n,remove=false}){
 if(host!==0||!s||s.pendingPeace||s.win!=null||!Number.isInteger(player)||!s.players[player]||
    !Number.isInteger(city)||s.o[city]!==player||!Number.isSafeInteger(n)||n<1||
    typeof remove!=='boolean'||(remove?n>=s.t[city]:!Number.isSafeInteger(s.t.reduce((sum,v)=>sum+v,n))))return false
 if(remove)n=-n
 s.t[city]+=n
 s.event={op:'grant',p:player,a:city,n}
 s.log.unshift('Oda sahibi · '+s.players[player].name+' · '+M[city].name+(n>0?' +':' ')+n+' asker')
 s.log.length=Math.min(s.log.length,6)
 s.rev++
 return true
}
function standings(s){
 const cities=s.o.length,total=s.t.reduce((a,b)=>a+b,0)
 // Compare integer numerators to avoid rounding the two shares before ranking.
 return [...new Set(s.o)].map(id=>{
  const list=own(s,id),army=list.reduce((n,d)=>n+s.t[d.id],0)
  const weight=BigInt(list.length)*BigInt(total)+BigInt(army)*BigInt(cities)
  return {id,cities:list.length,army,weight,score:50*(list.length/cities+army/total)}
 }).sort((a,b)=>a.weight===b.weight?b.cities-a.cities:a.weight>b.weight?-1:1)
}
function peace(s,actor,choice){
 if(!s||s.win!=null||!s.o.includes(actor)||s.players[actor].bot||new Set(s.o).size!==2)return false
 const from=s.turn,to=s.o.find(i=>i!==from),rank=standings(s)
 if(choice==='offer'){
  if(actor!==from||s.pendingPeace||s.offered)return false
  s.pendingPeace=true;s.offered=true
  if(s.players[to].bot)choice=rank[0].id===to||rank[1].score<=35?'accept':'reject'
 }else if(!s.pendingPeace||!(actor===to&&['accept','reject'].includes(choice)||actor===from&&choice==='cancel'))return false
 if(choice!=='offer')s.pendingPeace=false
 if(choice==='accept'){
  s.win=rank[0].id;s.turn=s.win;s.settled=true;s.pool=0;s.roll=null
 }
 const msg={offer:'Barış teklif etti',cancel:'Teklifi geri çekti',accept:'Barışı kabul etti',reject:'Barışı reddetti'}
 const p=choice==='offer'||choice==='cancel'?from:to
 s.log.unshift(s.players[p].name+' · '+msg[choice]);s.log.length=Math.min(6,s.log.length)
 s.event={op:'peace',p,choice};s.rev++
 return true
}
function play(s,m){
 if(s.pendingPeace)return false
 let {op,a,b,n,mode}=m,p=s.turn,t=s.t,o=s.o,f=s.phase
 if(s.win!=null)return false
 let event={op,a,b,n,p}
 let valid=i=>Number.isInteger(i)&&o[i]===p,amt=Number.isInteger(n)&&n>0
 let note=x=>{s.log.unshift(s.players[p].name+' · '+x);s.log.length=Math.min(s.log.length,6)}
 if(op==='surrender'){
  if(s.players[p].bot||!Number.isInteger(b)||b===p||!s.players[b]||!o.includes(b)||!o.includes(p))return false
  const lands=own(s,p)
  for(const city of lands)o[city.id]=b
  s.players[p].withdrawn=true
  s.cards[p]=[]
  s.pool=0;s.roll=null
  event.n=lands.length
  note('Çekildi · '+event.n+' şehir → '+s.players[b].name)
  if(o.every(i=>i===b)){s.win=b;s.turn=b}
  else advanceTurn(s,Date.now())
 }else if(op==='next'){
 if(s.pool)return false
 if(f<2)s.phase++
 else{
 advanceTurn(s,Date.now())
 }
 }else if(op==='card'&&!f&&Number.isInteger(a)&&a>=0&&a<3&&countCards(s,p,a)>=3){
 let remaining=3
 s.cards[p]=s.cards[p].filter(c=>c.k!==a||remaining--<=0)
 s.pool+=rewards[a];note('3 '+kinds[a]+' kartı +'+rewards[a])
 }else if(valid(a)&&amt){
 if(op==='add'&&!f&&n<=s.pool){
  s.pool-=n;t[a]+=n
  if(s.pool===0)s.phase=1
 }
 else if(op==='move'&&f===2&&valid(b)&&n<t[a]&&connected(s,a).includes(b)){
 s.moved=true;t[a]-=n;t[b]+=n;note(M[a].name+' → '+M[b].name+' +'+n)
 }else if(op==='hit'&&f===1&&M[a].n.includes(b)&&!valid(b)&&n<t[a]){
 event.mode=mode;event.defender=o[b];event.before=[t[a],t[b]];let left=n,def=t[b],count=0
 do{
 let x=dice(Math.min(left,[1,2,3].includes(mode)?mode:3)),y=dice(Math.min(2,t[b]))
 let [u,v]=fight(x,y);left-=u;t[a]-=u;t[b]-=v
 s.roll={x,y,a,b,count:++count,loss:[n-left,def-t[b]]}
 }while(mode===0&&left&&t[b])
 s.attacks++
 let g=M[b].g,msg=M[b].name+' · kayıp '+(n-left)+' / '+(def-t[b])
 if(!t[b]){
 o[b]=p;t[b]=left;t[a]-=left
 msg=M[b].name+' alındı'
 if(full(s,g,p))msg+=' · '+R[g].name+' tamamlandı! +'+R[g].bonus
 event.won=true
 if(o.every(v=>v===p))s.win=p
 }
 // A whole automatic battle and a single manual attack each count once.
 if(event.won||(!s.players[p].bot&&s.players[event.defender].bot)){
 event.drawn=true
 let k=draw()
 if(k>=0){s.cards[p].push({g,k,city:b});event.card=k;msg+=' · '+kinds[k]+' kartı'}
 else if(!s.players[p].bot)msg+=' · Kart çıkmadı'
 }
 note(msg)
 }else return false
 }else return false
 s.event=event;s.rev++;return true
}
// Full-battle win probability. Each row counts equally likely dice outcomes
// by attacker losses (0, 1, 2). Ties go to the defender, just as in fight().
const outcomes=[null,[null,[15,21],[55,161]],[null,[125,91],[295,420,581]],[null,[855,441],[2890,2611,2275]]]
const chances=Array.from({length:121},()=>[])
function conquestChance(a,d){
 if(!d)return 1
 if(!a)return 0
 // Bound cache and recursion for unusually large host grants.
 if(a>120||d>120){
  const scale=120/Math.max(a,d)
  return conquestChance(Math.floor(a*scale),Math.min(120,Math.ceil(d*scale)))
 }
 if(chances[a][d]!=null)return chances[a][d]
 const counts=outcomes[Math.min(3,a)][Math.min(2,d)]
 let sum=0,total=0
 counts.forEach((v,i)=>{sum+=v*conquestChance(a-i,d-(counts.length-1-i));total+=v})
 return chances[a][d]=sum/total
}
function bot(s){
 const p=s.turn,t=s.t,o=s.o,L=own(s,p),easy=s.level===0,hard=s.level===2
 const edges=L.flatMap(d=>d.n.filter(b=>o[b]!==p).map(b=>({a:d.id,b})))
 const front=[...new Set(edges.map(e=>e.a))]
 const missing=R.map(r=>r.ids.filter(i=>o[i]!==p).length)
 const danger=(i,except)=>Math.max(0,...M[i].n.filter(j=>j!==except&&o[j]!==p).map(j=>t[j]-1))
 const bonus=i=>missing[M[i].g]===0?R[M[i].g].bonus:0
 function plan({a,b}){
  const g=M[b].g,finish=missing[g]===1,cut=hard&&full(s,g,o[b])
  const threat=hard?danger(a,b):0
  const keep=threat?Math.max(1,bonus(a)?threat:Math.ceil(threat*.35)):1
  const n=Math.max(0,t[a]+s.pool-keep)
  const chance=conquestChance(n,t[b])
  const threshold=easy ? .70 : (finish||cut) ? .64 : .70
  let score=chance*9-Math.min(6,t[b]*.45)
  if(finish)score+=5+R[g].bonus
  if(!easy){
   score+=3*(1-missing[g]/R[g].ids.length)
   if(hard){
    if(cut)score+=4+R[g].bonus
    if(!o.some((v,i)=>i!==b&&v===o[b]))score+=7
    score+=Math.min(3,M[b].n.filter(i=>o[i]!==p&&t[i]===1).length)*.65
    if(danger(b)>n-t[b]&&!finish&&!cut)score-=3
   }
  }
  return {a,b,n,chance,score,safe:chance>=threshold}
 }
 const ranked=edges.map(plan).sort((x,y)=>Number(y.safe)-Number(x.safe)||y.score-x.score)
 const safe=ranked.filter(e=>e.safe)
 const pick=list=>list[Math.floor(Math.random()*list.length)]
 const need=i=>danger(i)-t[i]+(bonus(i)?4+bonus(i):0)
 if(!s.phase){
  const set=rewards.findIndex((_,k)=>countCards(s,p,k)>=3)
  if(set>=0)return play(s,{op:'card',a:set})
  if(s.pool){
   if(hard&&!s.guarded){
    const border=front.filter(i=>bonus(i)&&danger(i)>t[i]).sort((a,b)=>need(b)-need(a))[0]
    if(border!=null){
     s.guarded=true
     return play(s,{op:'add',a:border,n:Math.min(s.pool,danger(border)-t[border])})
    }
   }
   const target=ranked[0]
   return play(s,{op:'add',a:target.a,n:s.pool})
  }
 }else if(s.phase===1){
  const easyLimit=s.players.length===2?8:4
  if(easy&&(s.attacks>=easyLimit||(s.attacks>=1&&Math.random()>=.96)))return play(s,{op:'next'})
  const e=easy && Math.random()<.08 ? pick(safe) : safe[0]
  if(e)return play(s,{op:'hit',a:e.a,b:e.b,n:e.n,mode:0})
 }else if(!s.moved){
  let best
  for(const {id:a} of L){
   if(t[a]<=1||front.includes(a))continue
   const reach=connected(s,a)
   for(const b of front){
    if(!reach.includes(b))continue
    const score=hard?need(b)+Math.min(t[a],6)*.5:ranked.find(e=>e.a===b).score
    if(!best||score>best.score)best={a,b,score}
   }
  }
  if(best)return play(s,{op:'move',a:best.a,b:best.b,n:t[best.a]-1})
 }
 return play(s,{op:'next'})
}
if(typeof module!=='undefined')module.exports={peace,standings,conquestChance,expireTurn,grant,init,play,bot,M,R,connected,draw,fight,income}

