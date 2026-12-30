const http=require('node:http'),fs=require('node:fs'),{randomUUID,randomBytes}=require('node:crypto'),{expireTurn,grant,init,play,bot,peace}=require('./public/rules')
const rooms=new Map(),assets={'/':'text/html','/style.css':'text/css','/map.js':'text/javascript','/rules.js':'text/javascript','/app.js':'text/javascript'}
assets["/audio.js"]="text/javascript";for(const id of ["march","march2","turn","dice","move","gun","card","victory"])assets["/"+id+".mp3"]="audio/mpeg"
assets['/units.webp']='image/webp'
function api(m){
 let {op,code,key}=m,r=rooms.get(code),name=String(m.name||'Komutan').trim().slice(0,16)||'Komutan'
 if(op==='create'){
 do{code=randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(code))
 r={keys:[],players:[],rev:0};rooms.set(code,r)
 }
 if(!r)throw Error('Oda bulunamadı.')
 if(op==='create'||op==='join'){
 if(r.s||r.players.length>=6)throw Error('Oda dolu veya oyun başladı.')
 key=randomUUID();r.keys.push(key);r.players.push({name});r.rev++
 }
 let me=r.keys.indexOf(key)
 if(me<0)throw Error('Geçersiz oturum.')
 r.time=Date.now()
 expireTurn(r.s,r.time)
 if(op==='start'){
 if(me||r.s||!Number.isInteger(m.bots)||m.bots<0||r.players.length+m.bots>6||r.players.length+m.bots<2)throw Error('Toplam 2–6 oyuncu gerekli.')
 for(let i=0;i<m.bots;i++)r.players.push({name:['Otto','Fritz','Klara','Bruno','Ida'][i],bot:true})
 r.s=init(r.players,m.level)
 }else if(op==='peace'){
 if(!r.s||m.rev!==r.s.rev||!peace(r.s,me,m.choice))throw Error('Barış teklifi artık geçerli değil.')
 }else if(op==='grant'){
 if(me!==0)throw Error('Yalnızca oda sahibi asker verebilir.')
 if(!r.s||m.rev!==r.s.rev)throw Error('Oyun güncellendi. Şehri kontrol edip tekrar dene.')
 if(!grant(r.s,me,m))throw Error('Şehir veya asker sayısı geçersiz.')
 }else if(op==='auto'){
 if(!r.s||r.s.pendingPeace||r.s.win!=null||me||!r.players[m.i]||!Number.isInteger(m.i)||m.i<=0||Date.now()-(r.seen?.[m.i]||0)<60000)throw Error('Oyuncu en az 60 saniye çevrim dışı olmalı.')
 r.players[m.i].bot=true;r.s.rev++
 }else if(!['poll','join','create'].includes(op)){
 if(!r.s||r.s.turn!==me||r.players[me].bot||r.s.rev!==m.rev||!play(r.s,m))throw Error('Geçersiz hamle.')
 }
 r.seen??={};r.seen[me]=r.time
 let rev=r.s?'g'+r.s.rev:'l'+r.rev
 if(op==='poll'&&m.version===rev)return {same:true,now:Date.now()}
 return {now:Date.now(),code,key,me,version:rev,players:r.players,s:r.s}
}
setInterval(()=>{for(let [id,r] of rooms){
 expireTurn(r.s)
 if(Date.now()-r.time>10800000)rooms.delete(id)
 else if(r.s&&r.s.win==null&&r.players[r.s.turn].bot){
 if(r.lastRev===r.s.rev&&Date.now()>=r.nextAt)bot(r.s)
 if(r.lastRev!==r.s.rev){r.lastRev=r.s.rev;r.nextAt=Date.now()+(r.s.event?.op==="hit"?3350:1950)}
 }
 }},80).unref()
const server=http.createServer(async(req,res)=>{
 let url=req.url.split('?')[0]
 if(req.method==='GET'&&Object.hasOwn(assets,url)){
 res.writeHead(200,{'Content-Type':assets[url]+'; charset=utf-8','Cache-Control':url.endsWith('.webp')?'private,max-age=3600':'no-store'})
 return res.end(fs.readFileSync(__dirname+'/public'+(url==='/'?'/index.html':url)))
 }
 if(url!=='/api'||req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type','application/json')
 try{let body='';for await(let c of req){body+=c;if(body.length>4096)throw Error('İstek fazla uzun')}
 res.end(JSON.stringify(api(JSON.parse(body))))}catch(e){res.end(JSON.stringify({error:e.message}))}
})
if(require.main===module)server.listen(process.env.PORT||3000,()=>console.log('http://localhost:'+(process.env.PORT||3000)))
module.exports=server

