const tracks={},playing=new Set()
for(let id of ['march','march2','turn','dice','move','gun','card','victory']){
 tracks[id]=new Audio(id+'.mp3')
 tracks[id].preload='auto'
}
const playlist=[tracks.march,tracks.march2],names=['Ren Yürüyüşü','Şafak Nöbeti']
let song=0,musicTrack=playlist[0]
function switchSong(){
 musicTrack.pause()
 song=(song+1)%playlist.length
 musicTrack=playlist[song]
 musicTrack.currentTime=0
 musicTrack.volume=volume('music')
 document.getElementById('songName').textContent=names[song]
 startMusic()
}
for(const track of playlist)track.onended=()=>{if(track===musicTrack)switchSong()}

function volume(id){return +document.getElementById(id).value/100}
function startMusic(){
 if(volume('music')&&musicTrack.paused)musicTrack.play().catch(()=>{})
}
function cue(id){
 if(!volume('effects'))return
 const fx=tracks[id].cloneNode()
 fx.gain=id==='victory' ? .78 : id==='turn'?.67:id==='gun'?.58:id==='dice'?.72:1
 fx.volume=volume('effects')*fx.gain
 playing.add(fx)
 fx.onended=()=>playing.delete(fx)
 fx.play().catch(()=>playing.delete(fx))
}
function adjust(id){
 let level=volume(id)
 document.getElementById(id+'Pct').textContent='%'+Math.round(level*100)
 if(id==='music'){
 musicTrack.volume=level
 if(!level)musicTrack.pause()
 }else for(let fx of playing)fx.volume=level*fx.gain
 try{localStorage.setItem('ren-'+id,String(Math.round(level*100)))}catch{}
}
function muteAll(){
 for(let id of ['music','effects']){document.getElementById(id).value=0;adjust(id)}
}
for(let id of ['music','effects']){
 let v=document.getElementById(id)
 v.value=id==='music'?26:50
 try{v.value=localStorage.getItem('ren-'+id)??v.value}catch{}
 adjust(id)
 v.oninput=()=>{adjust(id);if(id==='music')startMusic()}
}
document.addEventListener('click',startMusic)
document.addEventListener('keydown',startMusic)
