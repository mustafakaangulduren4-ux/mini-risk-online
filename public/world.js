// Coordinates are map x, elevation y, map z. Each unit uses a camera-facing sprite.
function buildWorld(){
 const T=THREE,V=(...p)=>new T.Vector3(...p),scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,5000)
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
 const canvas=renderer.domElement,wrap=$('world'),labels=$('pins')
 wrap.prepend(canvas)
 renderer.setPixelRatio(Math.min(1.8,devicePixelRatio))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 const sun=new T.DirectionalLight(0xfff1d6,3.8)
 sun.position.set(-505,730,1120);sun.target.position.set(480,0,500)
 Object.assign(sun.shadow.camera,{left:-810,right:810,top:810,bottom:-810,near:10,far:2500})
 sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.00028;sun.shadow.normalBias=.48;sun.castShadow=true
 scene.add(sun,sun.target,new T.HemisphereLight(0xe6f3ff,0xb9a38a,1.15))
 const PI=Math.PI
 let pos=[],rgb=[],seed=732
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const sphere=new T.SphereGeometry(1,8,5),fir=new T.ConeGeometry(1,1,7)
 function stamp(geo,c,x,y,z,w,h,d,q){
 let m=new T.Matrix4().compose(V(x,y,z),q||new T.Quaternion(),V(w,h,d)),v=V(),color=new T.Color(c)
 let g=geo.attributes.position,I=geo.index
 for(let i=0;i<(I?I.count:g.count);i++){
 v.fromBufferAttribute(g,I?I.getX(i):i).applyMatrix4(m)
 pos.push(v.x,v.y,v.z);rgb.push(color.r,color.g,color.b)
 }
 }
 function ball(c,x,y,z,w,h,d){stamp(sphere,c,x,y,z,w,h,d)}
 function bake(){
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.computeVertexNormals();pos=[];rgb=[];return g
 }
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.95})
 function mesh(g,m,parent=scene){
 let o=new T.Mesh(g,m);parent.add(o);o.castShadow=o.receiveShadow=true;return o
 }

// Low grass-covered rises with gentler valleys between them.
function height(x,z){
 const wave=Math.sin(.018*x+.009*z)*Math.cos(.025*z-.005*x)
 const ridge=Math.cos(.033*x-.012*z)*Math.sin(.029*z)
 return 4+3*wave+21*Math.pow(.5+.5*ridge,4)+9*Math.pow(.5+.5*wave,3)
}
const lineMap=new Map(),land=[],walls=[],uv=[]
for(let d of M)for(let j=0;j<d.p.length;j++)lineMap.set(d.p[j]+'|'+d.p[(j+1)%d.p.length],d.g)
const paper=document.createElement('canvas');paper.width=paper.height=2048
const ctx=paper.getContext('2d'),mapTex=new T.CanvasTexture(paper)
mapTex.colorSpace=T.SRGBColorSpace;mapTex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
let paths=M.map(d=>new Path2D('M'+d.p.join('L')+'Z'))
function tint(){
 ctx.setTransform(2,0,0,2,0,0);ctx.fillStyle='#80af62';ctx.fillRect(0,0,1024,1024)

 let near=targets()
 for(let d of M){
 let i=d.id,path=paths[i],c=s?colors[s.o[i]]:regions[d.g],sel=i===a||i===b,can=near.includes(i)
 let dim=focusG>=0?focusG!==d.g:s&&a>=0&&s.phase&&!sel&&!can
 ctx.globalAlpha=dim?.66:sel?.65:can?.52:tactical?.84:s?.12:.025
 ctx.fillStyle=dim?'#081424':sel?'#ffed95':c;ctx.fill(path)
 ctx.globalAlpha=1;ctx.save();ctx.clip(path);ctx.lineJoin='round'
 ctx.strokeStyle=sel?'#fff':can?'#ffcb42':c;ctx.lineWidth=can||sel?10:s?5:1;ctx.stroke(path);ctx.restore()
 ctx.strokeStyle='#485332';ctx.lineWidth=1.15;ctx.stroke(path)
 }
 ctx.beginPath()
 for(let d of M)d.p.forEach(([x,z],j)=>{
 let end=d.p[(j+1)%d.p.length]
 if(lineMap.get(end+'|'+[x,z])!==d.g){ctx.moveTo(x,z);ctx.lineTo(...end)}
 })
 ctx.strokeStyle='#39452a';ctx.lineWidth=3.7;ctx.stroke();ctx.strokeStyle='#f7e7b3';ctx.lineWidth=1.7;ctx.stroke()
 for(const d of M){
 let k=Math.min(1,d.r/35)
 ctx.save();ctx.translate(d.x+3,d.y);ctx.scale(k,.46*k)
 let g=ctx.createRadialGradient(0,0,1,0,0,27)
 g.addColorStop(0,'#111d13c0');g.addColorStop(.47,'#15271976');g.addColorStop(1,'#16290f00')
 ctx.fillStyle=g;ctx.fillRect(-28,-28,56,56);ctx.restore()
 }
 mapTex.needsUpdate=true
}
function cut(A,B,C){
 let len=(u,v)=>(u[0]-v[0])**2+(u[1]-v[1])**2
 let l=len(A,B),m=len(B,C),n=len(C,A)
 if(Math.max(l,m,n)>110){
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
 let P=[u.x,height(u.x,u.y),u.y],Q=[v.x,height(v.x,v.y),v.y],A=[u.x,-9,u.y],B=[v.x,-9,v.y]
 walls.push(...P,...Q,...A,...Q,...B,...A)
 }
 }
}
function geom(data){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.computeVertexNormals();return g
}
let surface=geom(land)
const norm=surface.attributes.normal
for(let i=0;i<land.length;i+=3){
 let x=land[i],z=land[i+2]
 let n=V(height(x-1,z)-height(x+1,z),2,height(x,z-1)-height(x,z+1)).normalize()
 norm.setXYZ(i/3,n.x,n.y,n.z)
}
surface.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
let ground=mesh(surface,new T.MeshLambertMaterial({map:mapTex,side:T.DoubleSide}));ground.castShadow=false
mesh(geom(walls),new T.MeshStandardMaterial({color:0x826547,side:T.DoubleSide}))
const water=new T.PlaneGeometry(4600,4600,130,130)
water.rotateX(-PI/2)
for(let i=0;i<water.attributes.position.count;i++)water.attributes.position.setY(i,-8+rnd()*.8)
water.computeVertexNormals()
const ocean=mesh(water,new T.MeshPhongMaterial({color:0x103c51,specular:0x426877,shininess:16,flatShading:true}));ocean.castShadow=false
for(let i=0;i<12;i++)ball(0xffe1a1,221+7*i-12*Math.sin(i*.26),-5,160-8*i,2.2,2.2,2.2)
const paths2=M.map(d=>new Path2D('M'+d.p.join('L')+'Z'))
function locate(x,z){return paths2.findIndex(p=>ctx.isPointInPath(p,x*ctx.getTransform().a,z*ctx.getTransform().d))}
for(let n=0;n<112;n++){
 let x=rnd()*920,z=rnd()*950
 if(locate(x,z)<0)continue
 for(let i=0;i<3;i++){
 let X=x+rnd()*24-12,Z=z+rnd()*24-12,Y=height(X,Z),H=9+rnd()*8
 if(M.some(d=>(d.x-X)**2+(d.y-Z)**2<1250)||locate(X,Z)<0)continue
 stamp(fir,rnd()>.5?0x285934:0x37683d,X,Y+H*.34,Z,H*.3,H,H*.3)
 }
}
mesh(bake(),mat)
// One transparent atlas, three camera-facing silhouettes, anchored at the feet.
const atlas=new T.TextureLoader().load(unitsURL,()=>{for(let m of models)m.map.needsUpdate=true;draw()})
atlas.colorSpace=T.SRGBColorSpace
const frames=[[110,342],[598,637],[1366,806]]
const models=frames.map(([left,width])=>{
 const tex=atlas.clone()
 tex.offset.set(left/2172,0);tex.repeat.set(width/2172,1)
 return new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,alphaTest:.055})
})
function soldier(parent,type){
 let actor=new T.Sprite(models[type]);actor.center.set(.5,.047);parent.add(actor);return actor
}
function dress(actor,type,h){
 actor.material=models[type]
 actor.scale.set(h*frames[type][1]/724,h,1)
}
const units=M.map(d=>{
 let group=new T.Group();scene.add(group)
 group.position.set(d.x,height(d.x,d.y)+.9,d.y)
 let actor=soldier(group,0)
 let pin=document.createElement('div');pin.className='pin';pin.dataset.i=d.id;labels.appendChild(pin)
 return {group,actor,pin}
})
function update(){
 tint()
 for(let d of M){
 let i=d.id,u=units[i],n=s?s.t[i]:[2,5,8][i%3],type=n<4?0:n<7?1:2
 let color=s?colors[s.o[i]]:regions[d.g]
 u.type=type;u.size=Math.min(1.05,Math.max(.52,d.r/34))*[52,52,46][type]
 dress(u.actor,type,u.size)
 u.pin.style.setProperty('--team',color)
 u.pin.innerHTML=(s?'<b>'+n+'</b>':'')+'<span>'+d.name+'</span>'
 u.pin.classList.toggle('chosen',i===a||i===b)
 }
 draw()
}
let yaw=0,angle=60,zoom=1,cx=470,cz=498,W=1,H=1,pixel=1,down
function draw(){
 let zen=angle*PI/180,delta=V(Math.sin(yaw)*Math.cos(zen),Math.sin(zen),Math.cos(yaw)*Math.cos(zen))
 pixel=Math.max(1060/W,930/H)/zoom
 cam.left=-W*pixel/2;cam.right=-cam.left;cam.top=H*pixel/2;cam.bottom=-cam.top
 cam.position.copy(delta.multiplyScalar(1700)).add(V(cx,14,cz));cam.lookAt(cx,14,cz);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 for(let u of units)if(u.size)dress(u.actor,u.type,u.size*Math.min(1,.58+.5*Math.sin(zen)))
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
function home3(){yaw=0;angle=60;cx=470;cz=498;zoom=1;fit()}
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
const hits=units.map((u,i)=>{u.actor.userData.city=i;return u.actor}).concat(ground)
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
 let type=e.n<4?0:e.n<7?1:2,piece=soldier(scene,type),time=performance.now()
 dress(piece,type,56)
 function tick(now){
 let t=Math.min(1,(now-time)/1100)
 piece.position.lerpVectors(start,end,t)
 piece.position.y=height(piece.position.x,piece.position.z)+7+Math.abs(Math.sin(12*t))*2
 if(t<1)requestAnimationFrame(tick);else scene.remove(piece)
 draw()
 }
 requestAnimationFrame(tick)
}
renderer.shadowMap.needsUpdate=true;new ResizeObserver(fit).observe(wrap)
fit()
return {update,fit,orbit,home3,magnify,move}
}
