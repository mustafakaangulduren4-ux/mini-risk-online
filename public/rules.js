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
function init(players){
 let s={players,o:[],t:[],turn:0,round:1,phase:0,log:[],cards:players.map(()=>[]),rev:1}
 let ids=M.map(d=>d.id)
 for(let i=ids.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}
 ids.forEach((a,k)=>{s.o[a]=k%players.length;s.t[a]=1})
 players.forEach((_,p)=>{
 let list=own(s,p),extra=Math.ceil(2*M.length/players.length)-list.length
 for(let i=0;i<extra;i++)s.t[list[Math.floor(Math.random()*list.length)].id]++
 })
 s.pool=income(s,0);return s
}
function dice(n){return Array.from({length:n},()=>1+Math.floor(Math.random()*6)).sort((a,b)=>b-a)}
function fight(x,y){
 let loss=[0,0]
 for(let i=0;i<Math.min(x.length,y.length);i++)loss[+(x[i]>y[i])]++
 return loss
}
function draw(rand=Math.random){return rand()<.25?Math.floor(rand()*3):-1}
function grant(s,host,{player,city,n}){
 if(host!==0||!s||s.win!=null||!Number.isInteger(player)||!s.players[player]||
    !Number.isInteger(city)||s.o[city]!==player||!Number.isSafeInteger(n)||n<1||
    !Number.isSafeInteger(s.t.reduce((sum,v)=>sum+v,n)))return false
 s.t[city]+=n
 s.event={op:'grant',p:player,a:city,n}
 s.log.unshift('Oda sahibi · '+s.players[player].name+' · '+M[city].name+' +'+n+' asker')
 s.log.length=Math.min(s.log.length,6)
 s.rev++
 return true
}
function play(s,m){
 let {op,a,b,n,mode}=m,p=s.turn,t=s.t,o=s.o,f=s.phase
 if(s.win!=null)return false
 let event={op,a,b,n,p}
 let valid=i=>Number.isInteger(i)&&o[i]===p,amt=Number.isInteger(n)&&n>0
 let note=x=>{s.log.unshift(s.players[p].name+' · '+x);s.log.length=Math.min(s.log.length,6)}
 if(op==='next'){
 if(s.pool)return false
 if(f<2)s.phase++
 else{
 do{s.turn=(s.turn+1)%s.players.length;if(!s.turn)s.round++}while(!o.includes(s.turn))
 s.moved=false;s.phase=0;s.pool=income(s,s.turn);s.roll=null
 }
 }else if(op==='card'&&!f&&Number.isInteger(a)&&a>=0&&a<3&&countCards(s,p,a)>=3){
 let remaining=3
 s.cards[p]=s.cards[p].filter(c=>c.k!==a||remaining--<=0)
 s.pool+=rewards[a];note('3 '+kinds[a]+' kartı +'+rewards[a])
 }else if(valid(a)&&amt){
 if(op==='add'&&!f&&n<=s.pool){s.pool-=n;t[a]+=n}
 else if(op==='move'&&f===2&&valid(b)&&n<t[a]&&connected(s,a).includes(b)){
 s.moved=true;t[a]-=n;t[b]+=n;note(M[a].name+' → '+M[b].name+' +'+n)
 }else if(op==='hit'&&f===1&&M[a].n.includes(b)&&!valid(b)&&n<t[a]){
 event.defender=o[b];event.before=[t[a],t[b]];let left=n,def=t[b],count=0
 do{
 let x=dice(Math.min(left,[1,2,3].includes(mode)?mode:3)),y=dice(Math.min(2,t[b]))
 let [u,v]=fight(x,y);left-=u;t[a]-=u;t[b]-=v
 s.roll={x,y,a,b,count:++count,loss:[n-left,def-t[b]]}
 }while(mode===0&&left&&t[b])
 if(!t[b]){
 o[b]=p;t[b]=left;t[a]-=left
 let g=M[b].g,msg=M[b].name+' alındı'
 if(full(s,g,p))msg+=' · '+R[g].name+' tamamlandı! +'+R[g].bonus
 event.won=true
 let k=draw()
 if(k>=0){s.cards[p].push({g,k,city:b});event.card=k;msg+=' · '+kinds[k]+' kartı'}
 note(msg)
 if(o.every(v=>v===p))s.win=p
 }else note(M[b].name+' · kayıp '+(n-left)+' / '+(def-t[b]))
 }else return false
 }else return false
 s.event=event;s.rev++;return true
}
function bot(s){
 let p=s.turn,L=own(s,p),edges=L.flatMap(d=>d.n.filter(b=>s.o[b]!==p).map(b=>({a:d.id,b})))
 let score=e=>s.t[e.a]-s.t[e.b]+3*R[M[e.b].g].ids.filter(i=>s.o[i]===p).length/R[M[e.b].g].ids.length
 edges.sort((a,b)=>score(b)-score(a))
 if(!s.phase){
 let set=rewards.findIndex((_,k)=>countCards(s,p,k)>=3)
 if(set>=0)return play(s,{op:'card',a:set})
 if(s.pool)return play(s,{op:'add',a:edges[0].a,n:s.pool})
 }else if(s.phase===1){
 let e=edges.find(({a,b})=>s.t[a]>s.t[b])
 if(e)return play(s,{...e,op:'hit',n:s.t[e.a]-1,mode:0})
 }else{
 let d=L.find(d=>s.t[d.id]>1&&!edges.some(e=>e.a===d.id))
 if(d&&!s.moved){
 let b=edges.find(e=>connected(s,d.id).includes(e.a))
 if(b)return play(s,{op:'move',a:d.id,b:b.a,n:s.t[d.id]-1})
 }
 }
 return play(s,{op:'next'})
}
if(typeof module!=='undefined')module.exports={grant,init,play,bot,M,R,connected,draw,fight,income}

