// Coordinates are map x, elevation y, map z. Unit meshes are shared by all cities.
function buildWorld(){
 const T=THREE,V=(...p)=>new T.Vector3(...p),scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,5000)
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
 const canvas=renderer.domElement,wrap=$('world'),labels=$('pins')
 wrap.prepend(canvas)
 renderer.setPixelRatio(Math.min(1.8,devicePixelRatio))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 const sun=new T.DirectionalLight(0xffedcf,2.25)
 sun.position.set(-200,1050,970);sun.target.position.set(480,0,500)
 Object.assign(sun.shadow.camera,{left:-810,right:810,top:810,bottom:-810,near:10,far:2500})
 sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.00028;sun.shadow.normalBias=.48;sun.castShadow=true
 scene.add(sun,sun.target,new T.HemisphereLight(0xe6f3ff,0xb9a38a,1.64))
 const PI=Math.PI,black=0x222431,brass=0xe9ae44,wood=0x824321,red=0xb83229,white=0xfff1d7,blue=0x133976,skin=0xd59565
 let pos=[],rgb=[],seed=732
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,8,5),fir=new T.ConeGeometry(1,1,6)
 const tubes=new Map()
 function stamp(geo,c,x,y,z,w,h,d,q){
 let m=new T.Matrix4().compose(V(x,y,z),q||new T.Quaternion(),V(w,h,d)),v=V(),color=new T.Color(c)
 let g=geo.attributes.position,I=geo.index
 for(let i=0;i<(I?I.count:g.count);i++){
 v.fromBufferAttribute(g,I?I.getX(i):i).applyMatrix4(m)
 pos.push(v.x,v.y,v.z);rgb.push(color.r,color.g,color.b)
 }
 }
 function box(c,x,y,z,w,h,d,angle=0){stamp(cube,c,x,y,z,w,h,d,new T.Quaternion().setFromAxisAngle(V(0,0,1),angle))}
 function ball(c,x,y,z,w,h,d){stamp(sphere,c,x,y,z,w,h,d)}
 function rod(c,p,q,r,t=r,N=8){
 let start=V(...p),end=V(...q),mid=start.clone().lerp(end,.5),dir=end.sub(start),len=dir.length(),key=[t/r,N].join()
 if(!tubes.has(key))tubes.set(key,new T.CylinderGeometry(t/r,1,1,N))
 stamp(tubes.get(key),c,mid.x,mid.y,mid.z,r,len,r,new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize()))
 }
 function bake(){
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.computeVertexNormals();pos=[];rgb=[];return g
 }
 function man(x,h,z,rider=false,gunner=false){
 const y=h+18
 for(let j of [-1,1]){
 let X=x+(rider?3:j*3),Z=z+j*(rider?6:2.4)
 rod(white,[x,y,z+j*2],[X,y-8,Z],2.65,2.1)
 rod(black,[X,y-8,Z],[X-1,y-17,Z],2.25,1.7)
 box(black,X,y-17,Z,5,2.4,3.6)
 }
 rod(blue,[x,y-1,z],[x,y+12,z],4.1,5)
 rod(red,[x,y+11,z],[x,y+13,z],3.6)
 ball(skin,x+.5,y+16,z,3.25,4,3.2)
 ball(wood,x-1.6,y+16,z,2.2,3.7,3.3)
 rod(black,[x,y+18,z],[x,y+25,z],4,4.45)
 rod(brass,[x,y+23.4,z],[x,y+24.4,z],4.52)
 ball(black,x+2.5,y+18,z,4,.55,3.6)
 ball(red,x,y+27,z,1.45,3,1.45)
 box(wood,x-5,y+7,z,3,9,7)
 rod(white,[x-5,y+11,z-4],[x-5,y+11,z+4],1.55)
 for(let j of [-1,1]){
 rod(white,[x+3,y+11,z+j*3.5],[x+4,y+.5,z-j*2.6],.88)
 let hand=[x+7,y+(rider&&j===1?15:6),z+j*3]
 rod(blue,[x,y+10,z+j*4.6],[x+2,y+4,z+j*5.6],2)
 rod(blue,[x+2,y+4,z+j*5.6],hand,1.9,1.5)
 ball(brass,x,y+11,z+j*5,2.7,1,2)
 ball(skin,...hand,1.6,1.7,1.6)
 }
 if(rider){
 rod(brass,[x+5,y+18,z+3],[x+11,y+15,z+3],.8)
 rod(0xe5e7ee,[x+7,y+15,z+3],[x+19,y+36,z+3],1.1,.2)
 }else{
 rod(wood,[x+4,y-5,z+3],[x+10,y+21,z+3],1.3,.85)
 rod(black,[x+9,y+11,z+3],[x+12,y+26,z+3],.85)
 if(!gunner)rod(0xb6c1cd,[x+12,y+26,z+3],[x+14,y+34,z+3],.75,.1)
 }
 }
 man(0,0,0);const foot=bake()
 // Horse and tack
 ball(wood,-1,23,0,16,7.4,6.8)
 for(let i of [-1,1])for(let j of [-1,1]){
 let x=i*10,z=j*4,k=x+j*3
 ball(wood,x,22,z*.51,6.3,7.5,5.2)
 rod(wood,[x,22,z],[k,10,z],3.4,1.65)
 rod(wood,[k,10,z],[k+j*3,2,z],1.7,1.25)
 box(black,k+j*3,1.6,z,4,3,3.1)
 }
 rod(wood,[10,23,0],[16,37,0],6,3.7)
 rod(black,[6,26,0],[13,39,0],2.3,1.2)
 rod(wood,[15,37,0],[24,31,0],4.1,2.6)
 ball(black,24,31,0,2.3,2.4,2.8)
 for(let j of [-1,1]){
 rod(wood,[15,37,j*2],[14,42,j*2.6],1.4,.15)
 ball(black,18,37,j*3.4,.83,.86,.83)
 rod(0x39261c,[20,34,j*3.5],[4,35,j*4],.43)
 }
 rod(black,[-15,25,0],[-22,9,0],2.3,3.2)
 box(red,-2,26,0,14,7,14);box(brass,-2,24,0,14.4,.8,14.5)
 man(-2,11,0,true);const cavalry=bake()
 // Carriage, spoked wheels, muzzle and rammer
 for(let j of [-1,1]){
 let z=j*9
 for(let i=0;i<16;i++){
 let polar=k=>[5+11*Math.cos(k*PI/8),11.5+11*Math.sin(k*PI/8),z]
 rod(wood,polar(i),polar(i+1),1.45)
 if(i%2===0)rod(brass,[5,11.5,z],polar(i),.72)
 }
 rod(black,[5,11.5,0],[5,11.5,z*1.38],2)
 box(wood,-5,9,j*4,36,4,3,.36)
 }
 rod(0x67553a,[-7,14,0],[24,22,0],5,3.5,16)
 for(let x of [-5,1,20,23])rod(brass,[x,15.8+x*.26,0],[x+1.4,16.15+x*.26,0],x<2?5.1:4)
 rod(0x121414,[24,22,0],[25,22.3,0],2.85)
 man(-15,0,-6,false,true);const cannon=bake()
 const models=[foot,cavalry,cannon],mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78})
 function mesh(g,m,parent=scene){
 let o=new T.Mesh(g,m);parent.add(o);o.castShadow=o.receiveShadow=true;return o
 }

function height(x,z){
 let alpine=Math.max(0,(z-809)/170),ridge=Math.exp(-(((z-545)/185)**2))
 let rock=Math.sin(.06*x+.033*z)*Math.sin(.045*z-.014*x)+.52*Math.sin(.091*z+.048*x)
 return 5+3*Math.sin(x*.023)*Math.cos(z*.02)+ridge*(8+5*rock)+alpine*(34+21*rock)+Math.max(0,Math.sin(x*.043+z*.023))*4
}
const lineMap=new Map(),land=[],walls=[],uv=[]
for(let d of M)for(let j=0;j<d.p.length;j++)lineMap.set(d.p[j]+'|'+d.p[(j+1)%d.p.length],d.g)
const paper=document.createElement('canvas');paper.width=paper.height=2048
const ctx=paper.getContext('2d'),mapTex=new T.CanvasTexture(paper)
mapTex.colorSpace=T.SRGBColorSpace;mapTex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
let paths=M.map(d=>new Path2D('M'+d.p.join('L')+'Z')),relief=new Image()
relief.onload=()=>update();relief.src=terrainURL
function tint(){
 ctx.setTransform(2,0,0,2,0,0);ctx.fillStyle='#abb076';ctx.fillRect(0,0,1024,1024)
 if(relief.naturalWidth)ctx.drawImage(relief,0,0,960,992)
 let near=targets()
 for(let d of M){
 let i=d.id,path=paths[i],c=s?colors[s.o[i]]:regions[d.g],sel=i===a||i===b,can=near.includes(i)
 let dim=focusG>=0?focusG!==d.g:s&&a>=0&&s.phase&&!sel&&!can
 ctx.globalAlpha=dim?.66:sel?.65:can?.52:tactical?.88:s?.38:.11
 ctx.fillStyle=dim?'#081424':sel?'#ffed95':c;ctx.fill(path)
 ctx.globalAlpha=1;ctx.save();ctx.clip(path);ctx.lineJoin='round'
 ctx.strokeStyle=sel?'#fff':can?'#ffcb42':c;ctx.lineWidth=can||sel?13:s?6:2;ctx.stroke(path);ctx.restore()
 ctx.strokeStyle='#332818';ctx.lineWidth=1.2;ctx.stroke(path)
 }
 ctx.beginPath()
 for(let d of M)d.p.forEach(([x,z],j)=>{
 let end=d.p[(j+1)%d.p.length]
 if(lineMap.get(end+'|'+[x,z])!==d.g){ctx.moveTo(x,z);ctx.lineTo(...end)}
 })
 ctx.strokeStyle='#3f301e';ctx.lineWidth=4.6;ctx.stroke();ctx.strokeStyle='#f3da96';ctx.lineWidth=2;ctx.stroke()
 mapTex.needsUpdate=true
}
function cut(A,B,C){
 let len=(u,v)=>(u[0]-v[0])**2+(u[1]-v[1])**2
 let l=len(A,B),m=len(B,C),n=len(C,A)
 if(Math.max(l,m,n)>225){
 if(m>l&&m>=n)[A,B,C]=[B,C,A]
 else if(n>l&&n>m)[A,B,C]=[C,A,B]
 let P=[(A[0]+B[0])/2,(A[1]+B[1])/2]
 cut(A,P,C);cut(P,B,C);return
 }
 for(let [x,z] of [A,C,B]){land.push(x,height(x,z),z);uv.push(x/1024,1-z/1024)}
}
for(let d of M){
 const path=d.p.map(p=>new T.Vector2(...p))
 for(let f of T.ShapeUtils.triangulateShape(path,[]))cut(...f.map(i=>d.p[i]))
 for(let j=0;j<path.length;j++){
 let start=path[j],end=path[(j+1)%path.length]
 if(lineMap.has(end.toArray()+'|'+start.toArray()))continue
 let k=Math.ceil(start.distanceTo(end)/6)
 for(let i=0;i<k;i++){
 let u=start.clone().lerp(end,i/k),v=start.clone().lerp(end,(i+1)/k)
 let P=[u.x,height(u.x,u.y),u.y],Q=[v.x,height(v.x,v.y),v.y],A=[u.x,-17,u.y],B=[v.x,-17,v.y]
 walls.push(...P,...Q,...A,...Q,...B,...A)
 }
 }
}
function geom(data){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.computeVertexNormals();return g
}
let surface=geom(land)
surface.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
let ground=mesh(surface,new T.MeshLambertMaterial({map:mapTex,side:T.DoubleSide}));ground.castShadow=false
mesh(geom(walls),new T.MeshStandardMaterial({color:0x987347,side:T.DoubleSide}))
const water=new T.PlaneGeometry(4600,4600,130,130)
water.rotateX(-PI/2)
for(let i=0;i<water.attributes.position.count;i++)water.attributes.position.setY(i,-15+rnd()*2.2)
water.computeVertexNormals()
const ocean=mesh(water,new T.MeshPhongMaterial({color:0x124157,specular:0x426877,shininess:16,flatShading:true}));ocean.castShadow=false
for(let i=0;i<12;i++)ball(0xffe1a1,221+7*i-12*Math.sin(i*.26),-11,160-8*i,2.2,2.2,2.2)
const paths2=M.map(d=>new Path2D('M'+d.p.join('L')+'Z'))
function locate(x,z){return paths2.findIndex(p=>ctx.isPointInPath(p,x*ctx.getTransform().a,z*ctx.getTransform().d))}
for(let n=0;n<400;n++){
 let x=rnd()*920,z=rnd()*950
 if(locate(x,z)<0)continue
 for(let i=0;i<7;i++){
 let X=x+rnd()*24-12,Z=z+rnd()*24-12,Y=height(X,Z),H=6+rnd()*10
 if(M.some(d=>(d.x-X)**2+(d.y-Z)**2<780)||locate(X,Z)<0)continue
 stamp(fir,Y>38?0xe2e5db:rnd()>.5?0x224d33:0x35572c,X,Y+H*.34,Z,H*.3,H,H*.3)
 }
}
for(let d of M){
 if(d.r<34)continue
 for(let j=0;j<3;j++){
 let x=d.x+22+(j%2)*8,z=d.y+5-j*7,y=height(x,z)
 box(0xeed6a4,x,y+2,z,6,8,6);stamp(new T.ConeGeometry(5,5,4),0x923d28,x,y+8,z,1,1,1)
 }
}
mesh(bake(),mat)
const tokenG=new T.CylinderGeometry(1,1.08,4.4,32),rim=new T.TorusGeometry(1,.056,6,32)
const units=M.map(d=>{
 let group=new T.Group();scene.add(group)
 let radius=Math.min(21,d.r*.63),y=height(d.x,d.y)
 group.position.set(d.x,y+3,d.y)
 let color=new T.MeshStandardMaterial({color:0xffffff,roughness:.56})
 let base=mesh(tokenG,color,group);base.scale.set(radius,1,radius)
 let ring=mesh(rim,new T.MeshStandardMaterial({color:0xffd980}),group)
 ring.scale.setScalar(radius);ring.rotation.x=PI/2;ring.position.y=2.2
 let actor=mesh(foot,mat,group);actor.position.y=2.4;actor.rotation.y=-.68
 let pin=document.createElement('div');pin.className='pin';pin.dataset.i=d.id;labels.appendChild(pin)
 return {group,actor,pin,color,base,ring}
})
function update(){
 tint()
 for(let d of M){
 let i=d.id,u=units[i],n=s?s.t[i]:[2,5,8][i%3],type=n<4?0:n<7?1:2
 let color=s?colors[s.o[i]]:regions[d.g]
 u.color.color.set(color);u.actor.geometry=models[type]
 u.actor.scale.setScalar(Math.min(1.26,d.r/30)*(type===1?.83:1))
 u.pin.style.setProperty('--team',color)
 u.pin.innerHTML=(s?'<b>'+n+'</b>':'')+'<span>'+d.name+'</span>'
 u.pin.classList.toggle('chosen',i===a||i===b)
 u.ring.material.color.set(i===a||i===b?'#ffffff':'#ffcf72')
 }
 renderer.shadowMap.needsUpdate=true;draw()
}

let yaw=0,angle=53,zoom=1,cx=470,cz=498,W=1,H=1,pixel=1,down
function draw(){
 let zen=angle*PI/180,delta=V(Math.sin(yaw)*Math.cos(zen),Math.sin(zen),Math.cos(yaw)*Math.cos(zen))
 pixel=Math.max(1060/W,930/H)/zoom
 cam.left=-W*pixel/2;cam.right=-cam.left;cam.top=H*pixel/2;cam.bottom=-cam.top
 cam.position.copy(delta.multiplyScalar(1700)).add(V(cx,14,cz));cam.lookAt(cx,14,cz);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 renderer.render(scene,cam)
 labels.classList.toggle('zoomed',zoom>1.65)
 for(let u of units){
 let p=u.group.position.clone().project(cam)
 u.pin.style.left=(p.x+1)*50+'%';u.pin.style.top=(1-p.y)*50+'%'
 u.pin.style.zIndex=Math.round(1000-500*p.z)
 }
}
function fit(){
 if(!wrap.clientWidth)return
 W=wrap.clientWidth;H=wrap.clientHeight;renderer.setSize(W,H);draw()
}
function home3(){yaw=0;angle=53;cx=470;cz=498;zoom=1;fit()}
function orbit(dx,dy){yaw+=dx;angle=Math.min(86,Math.max(21,angle+dy));draw()}
function shift(x,y){
 y/=Math.sin(angle*PI/180)
 cx=Math.max(-50,Math.min(1000,cx+pixel*(x*Math.cos(yaw)+y*Math.sin(yaw))))
 cz=Math.max(-50,Math.min(1040,cz+pixel*(-x*Math.sin(yaw)+y*Math.cos(yaw))))
}
function magnify(k,x=0,y=0){
 let last=zoom;zoom=Math.max(.62,Math.min(6.5,zoom*k))
 shift(x*(1-last/zoom),y*(1-last/zoom));draw()
}
const ray=new T.Raycaster()
const hits=units.flatMap((u,i)=>[u.actor,u.base].map(v=>{v.userData.city=i;return v})).concat(ground)
function hit(e){
 let pin=e.target.closest('.pin')
 if(pin)return +pin.dataset.i
 let r=canvas.getBoundingClientRect()
 ray.setFromCamera({x:(e.clientX-r.left)*2/W-1,y:1-(e.clientY-r.top)*2/H},cam)
 let result=ray.intersectObjects(hits,false)[0]
 if(!result)return -1
 return result.object.userData.city??locate(result.point.x,result.point.z)
}
wrap.oncontextmenu=e=>e.preventDefault()
wrap.onwheel=e=>{e.preventDefault();let r=canvas.getBoundingClientRect();magnify(e.deltaY<0?1.18:1/1.18,e.clientX-r.left-W/2,e.clientY-r.top-H/2)}
wrap.onpointerdown=e=>{
 down={x:e.clientX,y:e.clientY,rotate:e.button===2||e.shiftKey,city:hit(e),dist:0}
 wrap.setPointerCapture(e.pointerId)
}
wrap.onpointermove=e=>{
 if(down){
 let x=down.x-e.clientX,y=down.y-e.clientY
 down.x=e.clientX;down.y=e.clientY;down.dist+=Math.hypot(x,y)
 if(down.rotate)orbit(x*.008,-y*.23)
 else {shift(x,y);draw()}
 return
 }
 let d=M[hit(e)]
 canvas.style.cursor=d?'pointer':'grab'
 $('tip').textContent=d?d.name+' · '+R[d.g].name+' +'+R[d.g].bonus+(s?' · '+s.players[s.o[d.id]].name+' ('+s.t[d.id]+')':''):''
}
wrap.onpointerup=()=>{let was=down;down=null;if(was&&!was.rotate&&was.city>=0&&was.dist<6)pick(was.city)}
wrap.onpointercancel=()=>down=null
wrap.onpointerleave=()=>{$('tip').textContent=''}
function move(e){
 if(!['move','hit'].includes(e.op))return
 let start=units[e.a].group.position,end=units[e.b].group.position
 let piece=mesh(models[e.n<4?0:e.n<7?1:2],mat),time=performance.now()
 piece.rotation.y=Math.atan2(start.z-end.z,end.x-start.x)
 function tick(now){
 let t=Math.min(1,(now-time)/1100)
 piece.position.lerpVectors(start,end,t)
 piece.position.y=height(piece.position.x,piece.position.z)+7+Math.abs(Math.sin(12*t))*2
 if(t<1)requestAnimationFrame(tick);else scene.remove(piece)
 draw()
 }
 requestAnimationFrame(tick)
}
new ResizeObserver(fit).observe(wrap)
fit()
return {update,fit,orbit,home3,magnify,move}
}
