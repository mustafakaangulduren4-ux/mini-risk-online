if(typeof module!=="undefined")var {M,R}=require("./map")
const kinds=['Piyade','Süvari','Topçu'],phases=['Takviye','Saldırı','Sevkiyat']
R.forEach((r,j)=>r.ids=M.filter(d=>d.g===j).map(d=>d.id))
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
 ids.forEach((a,k)=>{s.o[a]=k%players.length;s.t[a]=2})
 players.forEach((_,p)=>{
 let list=own(s,p),extra=4*Math.ceil(M.length/players.length)-list.length*2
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
function draw(rand=Math.random){return rand()<.5?Math.floor(rand()*3):-1}
function play(s,m){
 let {op,a,b,n,mode}=m,p=s.turn,t=s.t,o=s.o,f=s.phase
 if(s.win!=null)return false
 let valid=i=>Number.isInteger(i)&&o[i]===p,amt=Number.isInteger(n)&&n>0
 let note=x=>{s.log.unshift(s.players[p].name+' · '+x);s.log.length=Math.min(s.log.length,6)}
 if(op==='next'){
 if(s.pool)return false
 if(f<2)s.phase++
 else{
 do{s.turn=(s.turn+1)%s.players.length;if(!s.turn)s.round++}while(!o.includes(s.turn))
 s.phase=0;s.pool=income(s,s.turn);s.roll=null
 }
 }else if(op==='card'&&!f&&Number.isInteger(a)&&s.cards[p][a]){
 let c=s.cards[p].splice(a,1)[0];s.pool+=2;note(kinds[c.k]+' kartı +2')
 }else if(valid(a)&&amt){
 if(op==='add'&&!f&&n<=s.pool){s.pool-=n;t[a]+=n}
 else if(op==='move'&&f===2&&valid(b)&&n<t[a]&&connected(s,a).includes(b)){
 t[a]-=n;t[b]+=n;note(M[a].name+' → '+M[b].name+' +'+n)
 }else if(op==='hit'&&f===1&&M[a].n.includes(b)&&!valid(b)&&n<t[a]){
 let left=n,def=t[b],count=0
 do{
 let x=dice(Math.min(left,[1,2,3].includes(mode)?mode:3)),y=dice(Math.min(2,t[b]))
 let [u,v]=fight(x,y);left-=u;t[a]-=u;t[b]-=v
 s.roll={x,y,a,b,count:++count,loss:[n-left,def-t[b]]}
 }while(mode===0&&left&&t[b])
 if(!t[b]){
 o[b]=p;t[b]=left;t[a]-=left
 let g=M[b].g,msg=M[b].name+' alındı'
 if(full(s,g,p)){
 let k=draw();msg+=' · '+R[g].name+' tamamlandı! '+(k<0?'Kart çıkmadı':kinds[k]+' kartı')
 if(k>=0)s.cards[p].push({g,k})
 }
 note(msg)
 if(o.every(v=>v===p))s.win=p
 }else note(M[b].name+' · kayıp '+(n-left)+' / '+(def-t[b]))
 }else return false
 }else return false
 s.rev++;return true
}
function bot(s){
 let p=s.turn,L=own(s,p),edges=L.flatMap(d=>d.n.filter(b=>s.o[b]!==p).map(b=>({a:d.id,b})))
 let score=e=>s.t[e.a]-s.t[e.b]+3*R[M[e.b].g].ids.filter(i=>s.o[i]===p).length/R[M[e.b].g].ids.length
 edges.sort((a,b)=>score(b)-score(a))
 if(!s.phase){
 if(s.cards[p].length)return play(s,{op:'card',a:0})
 if(s.pool)return play(s,{op:'add',a:edges[0].a,n:s.pool})
 }else if(s.phase===1){
 let e=edges.find(({a,b})=>s.t[a]>s.t[b])
 if(e)return play(s,{...e,op:'hit',n:s.t[e.a]-1,mode:0})
 }else{
 let d=L.find(d=>s.t[d.id]>1&&!edges.some(e=>e.a===d.id))
 if(d){
 let b=edges.find(e=>connected(s,d.id).includes(e.a))
 if(b)play(s,{op:'move',a:d.id,b:b.a,n:s.t[d.id]-1})
 }
 }
 return play(s,{op:'next'})
}
if(typeof module!=='undefined')module.exports={init,play,bot,M,R,connected,draw,fight,income}

