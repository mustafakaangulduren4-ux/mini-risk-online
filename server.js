'use strict';
const express=require('express');
const http=require('node:http');
const path=require('node:path');
const crypto=require('node:crypto');
const {Server}=require('socket.io');
const G=require('./game');

function createServer({botDelay=650,paceScale=1,disconnectGrace=30000,roomExpiry=20*60*1000,rng=Math.random}={}){
 const app=express(),server=http.createServer(app),io=new Server(server,{maxHttpBufferSize:16*1024});
 const rooms=new Map(),timers=new Map(),expiry=new Map();
 app.get('/health',(_req,res)=>res.json({ok:true,version:'4.3.0'}));
 app.use(express.static(path.join(__dirname,'public')));
 function code(){let c;do{c=crypto.randomBytes(4).toString('hex').slice(0,6).toUpperCase();}while(rooms.has(c));return c;}
 function cleanName(name){return (typeof name==='string'?name.trim():'').slice(0,24)||'Oyuncu';}
 function clearTimer(r){clearTimeout(timers.get(r.code));timers.delete(r.code);}
 function clearExpiry(r){clearTimeout(expiry.get(r.code));expiry.delete(r.code);}
 function deleteRoom(r){clearTimer(r);clearExpiry(r);rooms.delete(r.code);}
 const humans=r=>r.players.filter(p=>!p.isAI);
 function schedule(r){
  clearTimer(r);clearExpiry(r);
  if(!humans(r).some(p=>p.connected)){
   if(!humans(r).length){deleteRoom(r);return;}
   const t=setTimeout(()=>deleteRoom(r),roomExpiry);t.unref();expiry.set(r.code,t);return;
  }
  const waiting=r.lockUntil-Date.now();
  if(waiting>0){
   const t=setTimeout(()=>{if(rooms.get(r.code)!==r)return;r.lockUntil=0;publish(r);},waiting+8);
   t.unref();timers.set(r.code,t);return;
  }
  r.lockUntil=0;
  if(r.status!=='playing'||r.botsPaused)return;
  const current=r.players[r.turn];
  if(!current.isAI&&current.connected)return;
  const t=setTimeout(()=>{
   if(rooms.get(r.code)!==r||r.status!=='playing'||r.botsPaused)return;
   const p=r.players[r.turn];if(!p.isAI&&p.connected)return;
   try{const prev=r.sequence;G.aiStep(r,rng);commitActivity(r,prev);}
   catch(err){console.error('Bot hamle hatası:',err.message);}
  },botDelay);
  t.unref();timers.set(r.code,t);
 }
 function publish(r){io.to(r.code).emit('room-update',G.view(r));schedule(r);}
 function guard(r){if(r.lockUntil>Date.now())throw Error('Hamle animasyonunun bitmesini bekle.');}
 function commitActivity(r,prev){
  if(r.sequence!==prev&&r.activity)r.lockUntil=Date.now()+Math.round(r.activity.duration*G.PACES[r.pace]*paceScale);
  publish(r);
 }
 function gameAction(r,fn){guard(r);const prev=r.sequence;fn();commitActivity(r,prev);}
 function identity(socket){
  const r=rooms.get(socket.data.roomCode);
  const p=r?.players.find(x=>x.id===socket.data.playerId&&x.socketId===socket.id&&!x.isAI);
  if(!r||!p)throw Error('Önce bir odaya katıl.');
  return {r,p};
 }
 function available(socket){if(socket.data.roomCode)throw Error('Önce mevcut odadan ayrıl.');}
 function host(r,p){if(r.hostId!==p.id)throw Error('Bu işlemi yalnızca oda sahibi yapabilir.');}
 function session(r,p,socket){
  const old=p.socketId;
  p.connected=true;p.socketId=socket.id;
  socket.data.roomCode=r.code;socket.data.playerId=p.id;socket.join(r.code);
  if(old&&old!==socket.id){const other=io.sockets.sockets.get(old);if(other){other.emit('session-replaced');other.disconnect(true);}}
  return {code:r.code,playerId:p.id,token:p.token};
 }
 function chooseHost(r){
  const old=r.players.find(p=>p.id===r.hostId&&!p.isAI);
  if(old?.connected)return;
  const next=humans(r).find(p=>p.connected)||humans(r)[0];
  if(next)r.hostId=next.id;
 }
 function removeLobby(r,p){
  r.players=r.players.filter(x=>x.id!==p.id);
  if(!humans(r).length){deleteRoom(r);return;}
  G.assignColors(r);chooseHost(r);publish(r);
 }
 function detach(socket,explicit){
  let r,p;try{({r,p}=identity(socket));}catch{return;}
  socket.leave(r.code);socket.data.roomCode=null;socket.data.playerId=null;
  p.connected=false;p.socketId=null;
  if(r.status==='lobby'){
   if(explicit){removeLobby(r,p);return;}
   chooseHost(r);publish(r);
   const t=setTimeout(()=>{if(rooms.get(r.code)===r&&r.status==='lobby'&&!p.connected)removeLobby(r,p);},disconnectGrace);t.unref();return;
  }
  if(explicit){p.isAI=true;p.token=null;p.name=p.name.slice(0,20)+' (Bot)';}
  chooseHost(r);publish(r);
 }
 function action(socket,event,handler){
  socket.on(event,(data,ack)=>{
   if(typeof data==='function'){ack=data;data={};}
   const reply=typeof ack==='function'?ack:()=>{};
   try{
    if(data==null)data={};
    if(typeof data!=='object'||Array.isArray(data))throw Error('Geçersiz istek.');
    const result=handler(data);
    reply({ok:true,...result});
   }catch(err){reply({ok:false,error:err.message||'İşlem başarısız.'});}
  });
 }
 io.on('connection',socket=>{
  action(socket,'create-room',({name,mapId='germany',mode='classic'})=>{
   available(socket);
   const p=G.player(cleanName(name)),r=G.newRoom(code(),p,mapId,mode);rooms.set(r.code,r);
   const result=session(r,p,socket);publish(r);return result;
  });
  action(socket,'join-room',({code:input,name})=>{
   available(socket);const r=rooms.get(String(input||'').trim().toUpperCase());
   if(!r)throw Error('Oda bulunamadı. Kodu kontrol et.');
   const p=G.player(cleanName(name));G.addHuman(r,p);
   const result=session(r,p,socket);publish(r);return result;
  });
  action(socket,'resume-room',({code:input,playerId,token})=>{
   available(socket);
   const r=rooms.get(String(input||'').trim().toUpperCase()),p=r?.players.find(x=>!x.isAI&&x.id===playerId&&x.token&&x.token===token);
   if(!r||!p)throw Error('Eski oturum artık mevcut değil.');
   const result=session(r,p,socket);chooseHost(r);publish(r);return result;
  });
  action(socket,'leave-room',()=>{detach(socket,true);return {};});
  action(socket,'set-ai-count',({count})=>{const {r,p}=identity(socket);host(r,p);G.setBots(r,count);publish(r);});
  action(socket,'set-dev-mode',({enabled})=>{const {r,p}=identity(socket);host(r,p);G.setDevMode(r,p.id,enabled);publish(r);});
  action(socket,'dev-command',({command,territoryId})=>{
   const {r,p}=identity(socket);host(r,p);
   const botControl=typeof command==='string'&&['/pasifbot','/aktifbot'].includes(command.trim().toLowerCase());
   if(!botControl)guard(r);const prev=r.sequence,result=G.devCommand(r,p.id,command,territoryId);commitActivity(r,prev);return {message:result};
  });
  action(socket,'set-map',({mapId})=>{const {r,p}=identity(socket);host(r,p);G.setMap(r,mapId);publish(r);});
  action(socket,'set-rules',({mode,pace})=>{const {r,p}=identity(socket);host(r,p);G.setRules(r,{mode,pace});publish(r);});
  action(socket,'set-difficulty',({difficulty,playerId})=>{const {r,p}=identity(socket);host(r,p);G.setDifficulty(r,difficulty,playerId);publish(r);});
  action(socket,'kick-offline',({playerId})=>{
   const {r,p}=identity(socket);host(r,p);
   if(r.status!=='lobby')throw Error('Bu işlem yalnızca lobide yapılabilir.');
   const target=r.players.find(x=>x.id===playerId&&!x.isAI&&!x.connected);
   if(!target)throw Error('Yalnızca çevrim dışı oyuncular çıkarılabilir.');
   removeLobby(r,target);
  });
  action(socket,'start-game',()=>{const {r,p}=identity(socket);host(r,p);gameAction(r,()=>G.begin(r,rng));});
  action(socket,'reinforce',({territoryId,count})=>{const {r,p}=identity(socket);gameAction(r,()=>G.reinforce(r,p.id,territoryId,count));});
  action(socket,'attack',({from,to,count})=>{const {r,p}=identity(socket);gameAction(r,()=>G.attack(r,p.id,from,to,count,rng));});
  action(socket,'quick-attack',({from,to})=>{const {r,p}=identity(socket);gameAction(r,()=>G.quickAttack(r,p.id,from,to,rng));});
  action(socket,'occupy',({count})=>{const {r,p}=identity(socket);gameAction(r,()=>G.occupy(r,p.id,count));});
  action(socket,'move-troops',({from,to,count})=>{const {r,p}=identity(socket);gameAction(r,()=>G.move(r,p.id,from,to,count));});
  action(socket,'end-phase',()=>{const {r,p}=identity(socket);gameAction(r,()=>G.advance(r,p.id));});
  action(socket,'return-lobby',()=>{
   const {r,p}=identity(socket);host(r,p);
   if(r.status!=='finished')throw Error('Maç henüz bitmedi.');
   guard(r);G.resetLobby(r);publish(r);
  });
  socket.on('disconnect',()=>detach(socket,false));
 });
 server.on('close',()=>{for(const r of rooms.values())deleteRoom(r);});
 return {app,server,io,rooms};
}
if(require.main===module){const {server}=createServer();const port=process.env.PORT||3000;server.listen(port,'0.0.0.0',()=>console.log('Kuşak Hâkimiyeti v4.3 · oyun sunucusu hazır, port '+port));}
module.exports={createServer};
