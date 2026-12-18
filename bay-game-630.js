export async function start(T,bayAsset,bayBoot){
 await bayBoot.paint('准备天空与照明',77,'正在解码环境纹理。')
const $=id=>document.getElementById(id), PI=Math.PI, TAU=PI*2, {min,max,abs,sin,cos,sqrt,atan2,floor,round,pow,hypot}=Math
const lerp=(a,b,n)=>a+(b-a)*n, clamp=(x,a=0,b=1)=>min(b,max(a,x)), damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt)), wrap=x=>atan2(sin(x),cos(x)), rad=d=>PI*d/180
let seed=50121
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296), rand=(a,b)=>lerp(a,b,rng()), pick=a=>a[floor(rng()*a.length)], hex=x=>new T.Color(x), V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const renderer=new T.WebGLRenderer({context:bayBoot.gl,alpha:true,antialias:!bayBoot.lite,powerPreference:'high-performance',canvas:$('game')})
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.09,1250), clock=new T.Clock()
scene.fog=new T.FogExp2(0xffbc9e,.00235)
const solid=new Map(), basic=new Map(), geometries=new Map(), lit=c=>typeof c==='object'?c:cached(solid,c,()=>new T.MeshLambertMaterial({color:c})), glow=c=>cached(basic,c,()=>new T.MeshBasicMaterial({color:c}))
function cached(m,k,fn){if(!m.has(k))m.set(k,fn());return m.get(k)}
function group(p=scene,x=0,y=0,z=0){let g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
const cube=new T.BoxGeometry(), planeGeo=new T.PlaneGeometry(), ballGeo=new T.SphereGeometry(1,12,8)
function mesh(p,geo,c,x,y,z,w=1,h=1,d=1,sh=true){
 let o=new T.Mesh(geo,lit(c));o.scale.set(w,h,d);o.position.set(x,y,z);o.castShadow=sh;o.receiveShadow=true;p.add(o);return o
}
function box(p,c,x,y,z,w,h,d,sh=true){return mesh(p,cube,c,x,y,z,w,h,d,sh)}
function ball(p,c,x,y,z,w,h,d,sh=true){return mesh(p,ballGeo,c,x,y,z,w,h,d,sh)}
function cyl(p,c,x,y,z,r,h,n=12,t=1,sh=true){return mesh(p,cached(geometries,n+','+t,()=>new T.CylinderGeometry(t,1,1,n)),c,x,y,z,r,h,r,sh)}
function plane(p,c,x,y,z,w,h,rot=-PI/2){let o=mesh(p,planeGeo,c,x,y,z,w,h,1,false);o.rotation.x=rot;return o}
function beam(p,c,a,b,w,d=w,sh=true){let s=a.clone().add(b).multiplyScalar(.5),o=box(p,c,s.x,s.y,s.z,w,d,a.distanceTo(b),sh);o.lookAt(b);return o}
function canvas(w,h,draw){let a=document.createElement('canvas');a.width=w;a.height=h;draw(a.getContext('2d'),w,h);return a}
function texture(a,u=1,v=1){let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(u,v);t.anisotropy=4;return t}
function painted(a,u,v){return new T.MeshLambertMaterial({map:texture(a,u,v)})}
const spotMap=texture(canvas(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);for(let [t,v] of [[0,1],[.25,.7],[.6,.24],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+v+')');c.fillStyle=g;c.fillRect(0,0,128,128)}))
const shadowMat=new T.MeshBasicMaterial({map:spotMap,transparent:true,opacity:.86,color:0x090921,depthWrite:false})
function halo(p,c,x,y,z,size,opacity=.55){let m=new T.SpriteMaterial({map:spotMap,color:c,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity});let o=new T.Sprite(m);o.position.set(x,y,z);o.scale.set(size,size,1);p.add(o);return o}
function batch(root,shadows=true){
 root.updateWorldMatrix(true,true)
 const inv=root.matrixWorld.clone().invert(), buckets=new Map()
 root.traverse(o=>{if(o.isMesh){
 let mat=o.material, color=null
 if(solid.get(mat.color?.getHex())===mat){color=mat.color;mat=lit(0xffffff)}
 if(basic.get(mat.color?.getHex())===mat){color=mat.color;mat=glow(0xffffff)}
 let key=[mat.uuid,o.geometry.uuid,o.castShadow].join();cached(buckets,key,()=>({geo:o.geometry,mat,sh:o.castShadow,ms:[]})).ms.push([new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),color])}})
 root.clear()
 for(let {geo,mat,sh,ms} of buckets.values()){
 let o=new T.InstancedMesh(geo,mat,ms.length);ms.forEach(([m,c],i)=>{o.setMatrixAt(i,m);if(c)o.setColorAt(i,c)});o.castShadow=shadows&&sh;o.receiveShadow=true;root.add(o)
 }
}
const hemi=new T.HemisphereLight(0xffe9ff,0x988bba,1.45),sun=new T.DirectionalLight(0xffcf95,2.2)
scene.add(hemi,sun,sun.target)
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-41,right:41,bottom:-41,top:41,near:1,far:390});sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00035;sun.shadow.normalBias=.017;sun.shadow.radius=2.15
const skyU={topC:{value:hex(0x445ebe)},lowC:{value:hex(0xff7da2)},fogC:{value:hex(0xffbd82)},sunDir:{value:V()},night:{value:0},t:{value:0}}
let noiseGL='float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}'
let vert='varying vec3 pos;void main(){vec4 w=modelMatrix*vec4(position,1.);pos=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}'
let hour=17.75,night=0,elapsed=0, lamps=[],windows=[]
const skyPal=[
[0,0x10102e,0x372660,0x644577,0x9fbeff,0x665594,.27,1.04,1],
[5,0x181854,0x793e82,0xff947d,0xb8b7ff,0x78548b,.48,1.22,.67],
[7,0x4778cb,0xffbbaa,0xffd390,0xffbe76,0xccaab7,2,1.45,0],
[12,0x1887d8,0x6acff5,0xfff4dc,0xffefc6,0xa2b5cf,2.28,1.65,0],
[16,0x4079ca,0x91d8f4,0xffddab,0xffdfae,0xa9accf,2.1,1.48,0],
[17.75,0x588fc8,0xfda880,0xffc697,0xffb066,0x8b7c79,3.4,1.26,.035],
[18.7,0x253c7a,0xc75a67,0xffa573,0xff9473,0x747283,2.12,1.1,.5],
[20,0x0f1047,0x582582,0xba538a,0xbcabff,0x7365aa,.45,1.17,.97],
[24,0x10102e,0x372660,0x644577,0x9fbeff,0x665594,.27,1.04,1]]
function lighting(x,z){
 const i=max(1,skyPal.findIndex(p=>p[0]>=hour)),a=skyPal[i-1],b=skyPal[i],s=(hour-a[0])/(b[0]-a[0]),mix=(c,k)=>c.set(a[k]).lerp(hex(b[k]),s)
 night=lerp(a[8],b[8],s);skyU.night.value=night;skyU.t.value=elapsed
 mix(skyU.topC.value,1);mix(skyU.lowC.value,2);mix(skyU.fogC.value,3);mix(sun.color,4);mix(hemi.groundColor,5)
 scene.fog.color.copy(skyU.fogC.value).lerp(skyU.lowC.value,.13);hemi.color.set(0xffefff).lerp(hex(0x93aeff),night)
 sun.intensity=lerp(a[6],b[6],s);hemi.intensity=lerp(a[7],b[7],s)
 let h=.112+max(0,cos((hour-12)*PI/11.6))*.85+night*.18
 skyU.sunDir.value.set(.52,h,-1).normalize();sun.target.position.set(x,0,z);sun.position.set(x+87,34+h*134,z-168)
 skyU.midday.value=clamp((h-.13)*1.3);scene.environmentIntensity=lerp(.48,.13,night)
 hemi.color.set(0xb7d1ea).lerp(hex(0x829fe4),night);hemi.intensity*=.85
 scene.fog.color.lerp(hex(0xeacdb1),.31*(1-night))
 if(sentence){
  let inside=sentence.t>=3.65
  hemi.color.set(0xb5d3e4);hemi.groundColor.set(0x92806b);hemi.intensity=inside?1.18:1.29
  sun.position.set(inside?658:671,13,9);sun.target.position.set(665,6.72,-1.4)
  sun.color.set(inside?0xffdfac:0xffe4bf);sun.intensity=inside?2.15:1.86
  scene.environmentIntensity=.42
 }
 sky.position.copy(camera.position)
 for(let m of windows)m.emissiveIntensity=night*1.2+.009
 for(let m of lamps)m.opacity=night*.8+.09
}

// Decode Radiance RGBE scanlines to linear half-floats. Pixels start at the north pole.
function readRadiance(bytes){
 let i=0,s=''
 while(i<1024){let c=bytes[i++];s+=String.fromCharCode(c);if(c===10&&s.includes('-Y '))break}
 const [,h,w]=s.match(/-Y (\d+) \+X (\d+)/).map(Number)
 let image=new Uint16Array(w*h*4),row=new Uint8Array(w*4),lut=new Uint16Array(65536)
 for(let e=1;e<256;e++)for(let j=1;j<256;j++)lut[e*256+j]=T.DataUtils.toHalfFloat(min(65504,j*2**(e-136)))
 for(let y=0;y<h;y++){
 if(bytes[i++]!==2||bytes[i++]!==2||bytes[i++]*256+bytes[i++]!==w)throw Error('Bad RGBE scanline')
 for(let k=0;k<w*4;){
 let run=bytes[i++]
 if(run>128){run-=128;row.fill(bytes[i++],k,k+run)}
 else {row.set(bytes.subarray(i,i+run),k);i+=run}
 k+=run
 }
 for(let x=0;x<w;x++){
 let p=(y*w+x)*4,offset=row[w*3+x]*256
 image[p]=lut[offset+row[x]];image[p+1]=lut[offset+row[x+w]];image[p+2]=lut[offset+row[x+w*2]];image[p+3]=15360
 }
 }
 return {w,h,image}
}

// CC0 radiance and scanned surfaces by Poly Haven; embedded for offline play.
function hdrTexture(key){
 const src=bayAsset[key],bytes=src
 const {image,w,h}=readRadiance(bytes),m=new T.DataTexture(image,w,h,T.RGBAFormat,T.HalfFloatType)
 m.flipY=true;m.minFilter=m.magFilter=T.LinearFilter;m.wrapS=T.RepeatWrapping;m.needsUpdate=true
 delete bayAsset[key];return m
}
scene.environment=hdrTexture('light')
scene.environment.mapping=T.EquirectangularReflectionMapping
scene.environmentRotation.set(0,1.71,0)
Object.assign(skyU,{dome:{value:hdrTexture('sky')},midday:{value:0},rain:{value:0}})
const skyCode=`
varying vec3 pos;
uniform sampler2D dome;
uniform float t,night,midday,rain;
uniform vec3 topC,lowC,fogC,sunDir;
`+noiseGL+`
vec3 atmosphere(vec3 d){
 float h=max(0.,d.y);
 vec2 uv=vec2(atan(d.z,d.x)*.15915494+.774,asin(clamp(h,0.,1.))*.31831+.5);
 vec3 scan=texture2D(dome,uv).rgb;
 scan=mix(scan,min(scan,vec3(3.4,2.55,1.95)),smoothstep(.015,.12,midday));
 vec3 clouds=scan*mix(vec3(.37,.244,.202),vec3(.4,.54,.62),midday);
 float sunDist=length(sunDir-d);
 vec3 blue=mix(lowC,topC,smoothstep(.02,.53,h));
 clouds=mix(clouds,blue*(.47+.48*min(1.8,scan.g)), .82*midday);
 clouds=mix(min(clouds,vec3(6.,4.,3.)),blue*(.42+.35*min(1.,scan.g)),min(1.,night*1.08));
 clouds=mix(clouds,fogC*.82,.56*(1.-smoothstep(0.,.063,h)));
 clouds+=vec3(.73,.51,.25)*exp(-sunDist*8.)*(1.-night);
 clouds+=mix(vec3(4.,2.2,.87),vec3(.85,1.04,1.6),night)*(1.-smoothstep(.012,.014,sunDist));
 clouds=mix(clouds,vec3(.76,.85,1.)*(.09+dot(min(clouds,vec3(2.)),vec3(.17,.4,.12))),rain*.63);
 return clouds;
}
`
const sky=new T.Mesh(new T.SphereGeometry(900,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyU,vertexShader:vert,fragmentShader:skyCode+`
void main(){
 vec3 d=normalize(pos-cameraPosition);
 vec3 c=atmosphere(d);
 if(night>.01&&d.y>.018){
  vec2 tiled=d.xz/(1.+d.y)*330.;
  vec2 cell=floor(tiled);
  float importance=hash(cell);
  vec2 place=vec2(hash(cell+17.1),hash(cell+7.8));
  float center=length(fract(tiled)-(.21+.58*place));
  float pixel=clamp(0.42*length(fwidth(tiled)),.06,.32);
  float star=1.-smoothstep(.006,pixel+.145,center);
  c+=night*(1.-rain*.96)*smoothstep(.025,.31,d.y)*star*smoothstep(.974,.999,importance)*(.64+.4*place.x)*mix(vec3(.65,.76,1.),vec3(1.,.84,.73),place.y);
 }
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`}))
scene.add(sky)
const tideCam=new T.PerspectiveCamera(60,1,.09,1250)
const tideRT=new T.WebGLRenderTarget(640,360,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
Object.assign(skyU,{mirrorView:{value:new T.Matrix4()},reflection:{value:tideRT.texture},coastal:{value:0},roadMirror:{value:0}})
let mirrorRendered=false,mirrorTick=-1,lastTide=V(),tideDir=V(),lastYaw=V()
function reflectCoast(){
 mirrorRendered=false
 let p=camera.position
 const nearSea=p.x>300||p.x< -263||abs(p.z)>262||isWet()
 const streets=!nearSea&&skyU.rain.value>.12&&p.y>.25&&mode==='play'
 if((!nearSea&&!streets)||data.quality===0||p.y<=-.57||mode==='garage'||sentence){skyU.coastal.value=0;skyU.roadMirror.value=0;return}
 let mirrorY=streets?0:water.position.y
 camera.getWorldDirection(tideDir)
 if((streets?skyU.roadMirror.value:skyU.coastal.value)&&elapsed-mirrorTick<(streets?.064:data.quality===2?.024:.047)&&lastTide.distanceToSquared(p)<(streets?1.55:.06)&&lastYaw.dot(tideDir)>.9987)return
 let w=streets?(data.quality===2?768:480):data.quality===2?1088:720
 let h=round(w/clamp(camera.aspect,.86,2.45))
 tideRT.setSize(w,h)
 lastYaw.copy(tideDir);lastTide.copy(p)
 tideCam.position.set(p.x,2*mirrorY-p.y,p.z)
 tideCam.up.set(0,1,0).applyQuaternion(camera.quaternion);tideCam.up.y*=-1
 tideCam.lookAt(tideCam.position.clone().add(V(tideDir.x,-tideDir.y,tideDir.z)))
 tideCam.fov=camera.fov+7;tideCam.aspect=camera.aspect;tideCam.updateProjectionMatrix()
 tideCam.updateMatrixWorld()
 let clipPlane=new T.Plane(V(0,1,0),-mirrorY-.035).applyMatrix4(tideCam.matrixWorldInverse)
 let proj=tideCam.projectionMatrix,e=proj.elements,a=new T.Vector4(...clipPlane.normal.toArray(),clipPlane.constant)
 let q=new T.Vector4(Math.sign(a.x)/e[0],Math.sign(a.y)/e[5],-1,(1+e[10])/e[14])
 a.multiplyScalar(2/a.dot(q))
 e[2]=a.x;e[6]=a.y;e[10]=a.z+1;e[14]=a.w
 skyU.mirrorView.value.multiplyMatrices(proj,tideCam.matrixWorldInverse)
 skyU.reflection.value=null;skyU.roadMirror.value=0
 water.visible=false;renderer.setRenderTarget(tideRT);renderer.render(scene,tideCam)
 renderer.setRenderTarget(null);water.visible=true;mirrorRendered=true;mirrorTick=elapsed;skyU.coastal.value=streets?0:1;skyU.roadMirror.value=streets?1:0;skyU.reflection.value=tideRT.texture
}
const water=plane(scene,new T.ShaderMaterial({uniforms:skyU,vertexShader:vert,fragmentShader:skyCode+`
uniform sampler2D reflection;
uniform mat4 mirrorView;
uniform float coastal;
vec2 slope(vec2 p){
 vec2 a=p*vec2(.65,1.4)+vec2(.74,.6)*t;
 vec2 b=mat2(.7,-.7,.7,.7)*p*vec2(1.,3.)-t*vec2(.54,.91);
 vec2 c=p*vec2(4.9,7.6)+vec2(1.,-1.)*t;
 return .56*vec2(noise(a),noise(a+4.3))+.31*vec2(noise(b),noise(b+11.1))+.13*vec2(noise(c),noise(c+3.))-.5;
}
void main(){
 vec3 d=normalize(pos-cameraPosition);vec2 p=pos.xz;
 float dist=length(pos-cameraPosition);
 vec2 swell=vec2(sin(p.x*1.4+p.y*.75+t*1.49),cos(p.y*2.65+p.x*.4+t*1.72))*.025;
 vec2 s=(swell+slope(p)*(.37+.33*rain)+slope(p*4.38-t*.56)*.095)/(1.+dist*.007);
 vec3 n=normalize(vec3(s.x,1.,s.y));
 vec3 ref=reflect(d,n);
 float f=pow(1.-clamp(-dot(d,n),0.,1.),4.);
 vec3 c=mix(vec3(.004,.048,.082),vec3(.008,.19,.173),clamp(.32+s.y+max(0.,1.-dist*.063)*.42,0.,1.));
 c*=1.-.91*night;
 vec3 light=atmosphere(ref);
 if(coastal>.5){
 vec4 projected=mirrorView*vec4(pos,1.);
 vec2 uv=projected.xy/projected.w*.5+.5;
 vec2 offset=s*vec2(.10,.26)/(1.+dist*.012);
 vec3 mirrored=texture2D(reflection,clamp(uv+offset,.003,.997)).rgb;
 float edge=smoothstep(0.,.05,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
 light=mix(light,mirrored,edge*.93);
 }
 c=mix(c,light*vec3(.72,.86,.92),.125+.792*f);
 c+=pow(max(dot(ref,sunDir),0.),1100.)*vec3(2.2,1.71,.72)*(1.-night)*(1.-rain*.7);
 
 float coast=abs(p.x-(332.+1.18*sin(.071*p.y)+.48*sin(.207*p.y)+.19*sin(.66*p.y)));
 if(abs(p.y)<282.5&&coast<5.){
 float wash=coast+.48*noise(p*vec2(.8,1.8)+t*.25)+.52*sin(.75*p.y+.36*t)+.25*sin(.27*p.y-.54*t);
 float froth=noise(p*vec2(5.6,8.4)+t*.89)*.51+noise(p*vec2(13.,22.)-t*.82)*.24+noise(p*vec2(1.9,3.4)+.47*t)*.25;
 float wave=sin(wash*3.25+1.87*t+noise(p*1.12)*1.9);
 float lip=smoothstep(.04,.94,wave);
 float foam=smoothstep(.50,.78,froth*.82+lip*.32)*(1.-smoothstep(.18,4.95,coast));
 foam+=.28*(1.-smoothstep(.08,.51,coast))*(.7+froth);
 c=mix(c,vec3(.055,.35,.28)*(1.-.78*night),.32*(1.-smoothstep(.05,5.,coast)));
 c=mix(c,vec3(.67,.81,.84)*(1.-.86*night),clamp(foam*.81,0.,.92));
 }
 c=mix(c,fogC*.84,smoothstep(100.,540.,dist));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`}),0,-.64,0,1800,1800)
const surfaceLoader=new T.TextureLoader()
function scan(name,u,v,data=false){
 let m=surfaceLoader.load(bayAsset[name])
 m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(u,v);m.anisotropy=8
 if(!data)m.colorSpace=T.SRGBColorSpace
 return m
}
function surface(name,u,v,color=0xffffff,normal=0,roughness=.84){
 const mat=new T.MeshStandardMaterial({color,map:scan(name,u,v),roughness})
 if(normal){mat.normalMap=scan(name+'normal',u,v,true);mat.normalScale.setScalar(normal)}
 return mat
}
const road=surface('road',59,59,0xadadb3,.61,.78),walk=surface('pave',21,21,0xefece3),sand=surface('sand',7,79,0xffe2b6,.64),grassPath=surface('grass',7,7),wallStucco=surface('cement',3,3)
sand.onBeforeCompile=program=>{
 program.uniforms.washClock=skyU.t
 program.fragmentShader='uniform float washClock;\n'+program.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 vec2 shoreP=(inverseTransformDirection(normalize(-vViewPosition),viewMatrix)*length(vViewPosition)+cameraPosition).xz;
 float q=shoreP.y;
 float line=332.+1.18*sin(.071*q)+.48*sin(.207*q)+.19*sin(.66*q)-shoreP.x;
 float wavelet=.18*sin(q*1.2+.91*washClock)+.34*sin(q*.49+washClock*1.36)+.08*sin(5.2*q+washClock);
 float wetSand=(1.-smoothstep(1.4,3.8,line+wavelet*.6));
 float tideFilm=(1.-smoothstep(.33,.41,line+wavelet*.63));
 diffuseColor.rgb*=1.-wetSand*.48;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.054,.24,.21),tideFilm*.65);
 diffuseColor.rgb+=vec3(.42,.41,.39)*max(0.,1.-abs(line+wavelet*.63-.4)*6.6)*smoothstep(.15,.45,texture2D(map,vMapUv*4.34).r);
 `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=max(.095,roughnessFactor-wetSand*.54-tideFilm*.15);`)
}
const dampAsphalt=skyU.rain
road.onBeforeCompile=program=>{
 program.uniforms.dampness=dampAsphalt
 program.uniforms.wetMap=skyU.reflection;program.uniforms.asphaltProj=skyU.mirrorView;program.uniforms.wetView=skyU.roadMirror
 program.fragmentShader='uniform sampler2D wetMap;uniform mat4 asphaltProj;uniform float wetView,dampness;\n'+program.fragmentShader
 .replace('#include <map_fragment>',`#include <map_fragment>
 vec2 roadPos=abs(fract((vMapUv/59.-.5)*565./88.+.5)-.5)*88.;
 float offset=min(roadPos.x,roadPos.y);
 float worn=1.-smoothstep(.15,.77,abs(mod(offset-1.13,2.05)-1.025));
 float wet=smoothstep(.14,.52,texture2D(map,vMapUv*.17).r+texture2D(map,vMapUv*.073).g*.42)*(dampness*.7+.26);
 diffuseColor.rgb*=1.-wet*.41-.13*worn;`)
 .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=max(.115,roughnessFactor-.08*worn-.66*wet-.19*dampness);`)
 .replace('#include <opaque_fragment>',`
 if(wetView>.5){
  vec3 pavementPos=inverseTransformDirection(normalize(-vViewPosition),viewMatrix)*length(vViewPosition)+cameraPosition;
  vec4 mirrorProj=asphaltProj*vec4(pavementPos,1.);
  vec2 mUv=mirrorProj.xy/mirrorProj.w*.5+.5;
  float edge=smoothstep(.0,.086,min(min(mUv.x,1.-mUv.x),min(mUv.y,1.-mUv.y)));
  float puddle=clamp(wet*1.62,0.,1.);
  vec2 ripple=texture2D(normalMap,vMapUv*.86).xy-.5;
  vec2 warped=mUv+(ripple*vec2(.032,.165)+(texture2D(normalMap,vMapUv*.088).rg-.5)*.062)*(1.2-.5*puddle);
  vec3 glow=texture2D(wetMap,clamp(warped,.003,.997)).rgb;
  float gloss=1.-max(0.,dot(normal,normalize(vViewPosition)));
  outgoingLight=mix(outgoingLight,glow*vec3(.8,.86,.95),edge*smoothstep(.12,.86,dampness)*(.105+.44*puddle)*(.32+.68*gloss));
 }
 #include <opaque_fragment>`)
}
const streetPaint=new Map()
function wornPaint(color){
 return cached(streetPaint,color,()=>{
 let m=new T.MeshLambertMaterial({color,map:road.map})
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`vec2 world=(inverseTransformDirection(normalize(-vViewPosition),viewMatrix)*length(vViewPosition)+cameraPosition).xz;
 float grain=texture2D(map,(world+282.5)*.104425).g;
 diffuseColor.rgb*=.34+min(.5,grain*2.35);`)}
 return m
 })
}

const L=88,N=3,B=L*N,S=18,roads=Array.from({length:7},(_,i)=>(i-N)*L), solids=[],parks=[], signs=[], stat=group(),far=group()
const snap=x=>clamp(round(x/L)*L,-B,B), roadDist=(x,z)=>min(abs(x-snap(x)),abs(z-snap(z)))
function block(x,z,w,d,h,round=false){solids.push({x,z,w:w/2,d:d/2,h,c:1,s:0,round})}
function prop(kind,x,z,w,d,h,round=false,y=0){
 solids.push({x,z,w:w/2,d:d/2,h,c:1,s:0,round,prop:kind,y})
}
// Keep the original deterministic location stream after replacing procedural ground.
for(let i=0;i<580000;i++)rng()
box(stat,road,0,-.55,0,565,1.1,565,false)
// The same wave-cut berm controls the sand mesh, walking, driving and boat hulls.
function beachEdge(z){return 332+1.18*sin(.071*z)+.48*sin(.207*z)+.19*sin(.66*z)}
function bankHeight(x,z){return x<327||abs(z)>282.5?0:-.63*clamp((x-beachEdge(z)+1.85)/1.85)**1.38}
{
 const coastMesh=new T.BufferGeometry(),xyz=[],uv=[],indices=[]
 const bands=[-4,-1.85,-1.1,-.44,0,1.08],width=bands.length+1
 for(let i=0;i<=1130;i++){
 let z=-282.5+i*.5,r=beachEdge(z)
 for(let j=0;j<width;j++){
 let x=j?r+bands[j-1]:282
 xyz.push(x,j===width-1?-1.24:bankHeight(x,z)-.01,z);uv.push((x-282)/50,.5-z/565)
 if(i&&j){let k=i*width+j;indices.push(k-width-1,k-1,k,k-width-1,k,k-width)}
 }
 }
 coastMesh.setAttribute('position',new T.Float32BufferAttribute(xyz,3));coastMesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 coastMesh.setIndex(indices);coastMesh.computeVertexNormals();mesh(stat,coastMesh,sand,0,0,0,1,1,1,false)
}
box(stat,0xfff1d5,282,-.03,0,1,.1,565,false)
function line(x,z,w,d,c=0xe5decb){plane(stat,wornPaint(c),x,.011,z,w,d)}
for(let a of roads)for(let b of roads){
 for(let r of [0,1]) {
 let mark=(x,z,w,d,c)=>r?line(b+z,a+x,d,w,c):line(a+x,b+z,w,d,c)
 if(b<B){
 for(let s of [-1,1]){
 mark(s*.18,44,.12,67,0xe1a54f);mark(s*8.25,44,.14,68)
 for(let t=13;t<=76;t+=8)mark(s*5,t,.13,3.6)
 }
 for(let t of [9,79])for(let j=-7;j<=7;j++)mark(j,t,.51,2.1)
 mark(4,11,7.9,.31);mark(-4,77,7.9,.31)
 }
 }
}
const winM=[]
for(let k=0;k<5;k++){
 let e=canvas(256,512,c=>{for(let i=0;i<8;i++)for(let j=0;j<12;j++){c.fillStyle=pick(['#ffe399','#ff9382','#fef9cd','#92faf8','#090a19','#090b12','#0c0c20']);c.fillRect(i*32+3,j*43+4,26,27)}})
 let a=canvas(256,512,c=>{
 c.fillStyle=['#222d49','#424763','#376373','#ebcbc7','#8e829a'][k];c.fillRect(0,0,256,512)
 for(let j=0;j<12;j++)for(let i=0;i<8;i++){
 c.fillStyle=pick(['#334060','#48577a','#3d5264','#283653','#605775','#3b4765'])
 c.fillRect(i*32+2,j*43+3,28,29);c.fillStyle='#ffffff30';c.fillRect(i*32+2,j*43+4,28,2);c.fillRect(i*32+16,j*43+4,1,28)
 }})
 let m=painted(a);m.emissive.set(0xffffff);m.emissiveMap=texture(e);windows.push(m);winM.push(m)
}
const pastel=[0xffe3cc,0xbad6cf,0xc78676,0xf5e6d9,0xe3ac79,0xc7c4bd],accent=[0xed6d59,0x66d9c5,0xffc06f,0xc89191,0xf29263]
const brands=['SOLARA','MIRAGE','BLU','PALM CLUB','VISTA','RIVIERA','OASIS','LUNA','MOTEL','GLOW','CASA','NOVA']
function sign(p,label,x,y,z,w,h,rot=0,ink='#ff70ae',bg='#201934'){
 let a=canvas(1024,256,c=>{c.scale(2,2);c.fillStyle=bg;c.fillRect(0,0,512,128);c.fillStyle=c.shadowColor=ink;c.font='900 73px Arial';c.letterSpacing="8px";c.textBaseline='middle';c.textAlign='center';c.shadowBlur=8;c.fillText(label,256,70,480);c.shadowBlur=0;c.fillText(label,256,70,480);c.fillRect(12,8,488,3);c.fillRect(12,117,488,3)})
 let m=new T.MeshBasicMaterial({map:texture(a),color:new T.Color(1.42,1.38,1.27)});let s=plane(p,m,x,y,z,w,h,0);s.rotation.y=rot;signs.push(s);return s
}
// Reserve four street-front lots. Keep the seeded sequence for the remaining skyline.
const lots63=[
 {kind:'garage',name:'海岸修车行',x:241,z:148,a:PI/2},
 {kind:'garage',name:'西港修车行',x:-153,z:-28,a:-PI/2},
 {kind:'garage',name:'北岸修车行',x:65,z:-236,a:PI/2},
 {kind:'magic',name:'星潮魔法坊',x:241,z:60,a:PI/2}
]
function streetPin63(l){return {x:l.x+sin(l.a)*10,z:l.z,name:l.name,[l.kind]:true}}
function building(x,z,w,d,h,coast=false){
 let color=pick(pastel),trim=glow(pick(accent)),tall=h>25
 block(x,z,w,d,h)
 box(stat,wallStucco,x,2,z,w,4,d)
 box(stat,color,x,4.25,z,w+1,.7,d+1)
 let mat=pick(winM)
 if(tall){
 box(stat,mat,x,h/2+2,z,w,h-4,d)
 for(let y=6;y<h;y+=rand(5,9))box(stat,0x9090aa,x,y,z,w+.24,.19,d+.24,false)
 if(rng()<.42){box(stat,mat,x,h+3,z,w*.71,6,d*.71);box(stat,trim,x,h+6,z,w*.73,.25,d*.73)}
 }else{
 box(stat,color,x,h/2+2,z,w-.12,h-4,d-.12)
 for(let y=6;y<h-.6;y+=3.4){
 box(stat,0x394967,x,y,z,w,1.85,d)
 box(stat,color,x,y-.98,z,w+.72,.32,d+.72)
 if(coast)box(stat,trim,x,y-1.08,z,w+.73,.075,d+.73,false)
 }
 }
 for(let a of [-1,1])for(let b of [-1,1]){
 box(stat,color,x+a*(w*.5-.46),h*.5,z+b*(d*.5-.46),1.2,h,1.2)
 if(!tall||rng()<.38)box(stat,trim,x+a*(w*.5+.16),h*.5+2,z+b*(d*.5-.47),.1,h-4,.38,false)
 }
 for(let i=-2;i<=2;i++){
 box(stat,color,x+i*w/5,2,z,.35,4,d+.2,false);box(stat,color,x,2,z+i*d/5,w+.2,4,.35,false)
 }
 box(stat,color,x,h,z,w+.64,.55,d+.64);box(stat,trim,x,h-.32,z,w+.68,.13,d+.68,false)
 box(stat,0x737988,x,h+1,z,5,2,6)
 if(coast||rng()<.32){
 let side=x>snap(x)?-1:1
 sign(scene,pick(brands),x+side*(w/2+.56),4.72,z,min(14,d*.84),2.1,side*PI/2,pick(['#98fff9','#ff80af','#ffe67a']))
 }
 if(rng()<.3)sign(scene,pick(brands),x,4.7,z+(z>snap(z)?-1:1)*(d/2+.56),min(14,w*.8),2.1,z>snap(z)?PI:0,'#fff994')
}
// Feathered palm fronds, with alpha-cut tips and a curved, ringed trunk.
const canopySeed=seed
const leafGeo=(()=>{
 let g=new T.BufferGeometry(),v=[],uv=[],idx=[]
 for(let i=0;i<=10;i++){
 let a=i/10,w=.165,h=.25*sin(PI*a)-.23*a*a
 v.push(-w,h-.087,a,0,h,a,w,h-.087,a);uv.push(0,a,.5,a,1,a)
 if(i){let k=i*3;for(let j=k;j<k+2;j++)idx.push(j-3,j,j+1,j-3,j+1,j-2)}
 }
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
})()
const feather=texture(canvas(384,1024,c=>{
 for(let i=0;i<118;i++){
 let u=i/120,y=1015-u*1000
 for(let s of [-1,1]){
 let len=sin(PI*pow(u,.68))**.8*rand(.62,.98)*188,dy=rand(46,128)*(1-u*.77)+21
 let x=192+s*len,v=rand(28,65)
 c.fillStyle='hsl('+rand(60,94)+',39%,'+v+'%)';c.beginPath()
 c.moveTo(192,y);c.quadraticCurveTo(192+s*len*.69,y-dy*.8,x,y-dy)
 c.quadraticCurveTo(192+s*len*.62,y-dy*.57,192,y+rand(9,16));c.fill()
 }
 }
 c.fillStyle='#c8bd70';c.beginPath();c.moveTo(185,1024);c.lineTo(192,0);c.lineTo(200,1024);c.fill()
}))
feather.wrapT=feather.wrapS=T.ClampToEdgeWrapping;feather.anisotropy=2
const foliage=[0x77958d,0xb2b393,0x90a887,0x8a9a75].map(c=>new T.MeshLambertMaterial({map:feather,color:c,side:T.DoubleSide,alphaTest:.29,emissiveMap:feather,emissive:0x464332}))
const trunkSkin=new T.MeshLambertMaterial({map:texture(canvas(192,512,c=>{
 c.fillStyle='#755d46';c.fillRect(0,0,192,512)
 for(let i=0;i<32;i++){
 let y=i*16,g=c.createLinearGradient(0,y,0,y+16);g.addColorStop(0,'#382821');g.addColorStop(.24,'#685242');g.addColorStop(.74,'#a88e6d');g.addColorStop(1,'#564334');c.fillStyle=g;c.fillRect(0,y,192,16)
 }
 for(let i=0;i<4000;i++){c.fillStyle=i%2?'#2519123d':'#efe6cd34';c.fillRect(rand(0,192),rand(0,512),rand(1,4),rand(2,9))}
}),1,2)})
seed=canopySeed
function palm(x,z,h=rand(6,11)){
 if(x>272&&abs(z-snap(z))<5)z=snap(z)+(z>=snap(z)?5.5:-5.5)
 if(x>277&&x<281&&abs(z+139.08)<.1)z-=3.4
 if(x>277&&x<281&&abs(z-167.08)<.1)z-=3.4
 if(abs(x-187)<1&&abs(z-243)<2)z-=4.4
 if(abs(x-110)<9&&abs(z+111)<13)x=122
 let bend=rand(-.14,.14),tx=x+h*bend
 cyl(stat,trunkSkin,x+h*bend/2,h/2,z,.24,h/cos(Math.atan(bend)),12,.56).rotation.z=-Math.atan(bend)
 for(let j=0;j<8;j++){
 let y=h*j/8,r=.24*(1-.44*j/8)
 prop('palm',x+(y+h/16)*bend,z,r*2,r*2,y+h/8,true,y)
 }
 for(let k=0;k<11;k++){let l=rand(3.1,4.9),o=mesh(stat,leafGeo,foliage[k%4],tx,h,z,l,l,l);o.rotation.order='YXZ';o.rotation.y=k*2.4+h;o.rotation.x=k<5?rand(-.76,-.09):rand(-.04,.66)}
 cyl(stat,trunkSkin,tx,h-.25,z,.31,1.15,12)
 for(let j=0;j<6;j++)ball(stat,0x756035,tx+.28*cos(j),h-.35+.23*sin(j*3),z+.28*sin(j),.137,.19,.13,false)
 plane(stat,shadowMat,x,.17,z,2.4,2.4)
}
const lightMat=new T.MeshBasicMaterial({map:spotMap,transparent:true,blending:T.AdditiveBlending,color:0xffc680,depthWrite:false});lamps.push(lightMat)
function lamp(x,z,dir){
 prop('lamp',x,z,.202,.202,7.4,true)
 prop('lightArm',x+dir*1.2,z,2.43,.19,7.45,false,7.23)
 cyl(stat,0x2f3648,x,3.7,z,.101,7.4,7,.67)
 box(stat,0x3f4257,x+dir*.98,7.37,z,2,.13,.16)
 box(stat,glow(0xffefbd),x+dir*1.93,7.29,z,1,.12,.44,false)
 plane(stat,lightMat,x+dir*3.5,.045,z,10,12)
}
for(let x of roads.slice(0,-1))for(let z of roads.slice(0,-1)){
 let u=x+44,v=z+44,coast=x===176,park=(x===0&&z===0)||(x===88&&z===-176)||(x===-176&&z===88)
 box(stat,walk,u,.05,v,70,.17,70,false)
 for(let s of [-1,1]){
 for(let t of [-23,0,23])palm(u+s*32.7,v+t)
 // Leave the service drives clear of streetlights.
 let drive63=lots63.some(l=>abs(l.x-(u+s*34))<16&&abs(l.z-(v-14))<6)
 lamp(u+s*34,v-14-(drive63?9:0),-s)
 for(let j=-3;j<=3;j++)box(stat,j%2?0xfdf4dc:0xe15258,u+s*34.89,.105,v+j*9,.24,.14,8.96,false)
 }
 if(park){
 parks.push([u,v]);for(let a of [-1,1])for(let b of [-1,1]){
 box(stat,grassPath,u+a*16,.145,v+b*16,26,.04,26,false)
 for(let k=0;k<4;k++)palm(u+a*rand(6,26),v+b*rand(6,26))
 }
 cyl(stat,0xf5e8cf,u,.4,v,7,.7,32);cyl(stat,glow(0x47cce0),u,.78,v,6.5,.1,32)
 cyl(stat,0xffece3,u,2,v,.65,3,12);cyl(stat,0xcee4ed,u,3,v,2,.35,24);block(u,v,14,14,.75,true);block(u,v,1.3,1.3,3.5,true);prop("basin",u,v,4,4,3.175,true,2.825);continue
 }
 let downtown=abs(u)<140&&v<40
 for(let a of [-1,1])for(let b of [-1,1]){
 let h=coast?rand(10,22):downtown?rand(35,100):rand(9,35)
 let bx=u+a*16,bz=v+b*16,lot=lots63.find(l=>abs(l.x-bx)===5&&l.z===bz)
 let start=stat.children.length,ad=signs.length
 building(bx,bz,rand(20,26),rand(21,27),h,coast)
 if(lot){
  solids.pop()
  stat.remove(...stat.children.slice(start))
  for(let s of signs.splice(ad)){s.removeFromParent();s.material.map.dispose();s.material.dispose()}
 }
 }
}
for(let z=-270;z<=270;z+=16){palm(276,z);if(z%32===-14||z%32===18)lamp(274,abs(z-snap(z))<5?snap(z)+7:z,-1)}
for(let z=-275;z<=275;z+=5){
 // Gaps aligned to cross streets lead to the sand.
 if(abs(z-snap(z))<5.8)continue
 prop('post',281,z,.26,.26,1.2)
 if(abs(z+5-snap(z+5))>=5.8&&z<275){
 prop('rail',281,z+2.5,.15,5.1,1.085,false,.915)
 box(stat,0xebc1af,281,1,z+2.5,.15,.17,5.1)
 }
 box(stat,0xf4e8d9,281,.6,z,.26,1.2,.26)
}
// Stitched canvas sectors and scalloped valance. All parasols share the same
// fabric mesh and pole dimensions. Leave the cross-street paths unobstructed.
function marinePatch(uCount,vCount,sample,colour){
 let positions=[],indices=[],colors=[]
 for(let i=0;i<=uCount;i++)for(let j=0;j<=vCount;j++){
  let u=i/uCount,v=j/vCount,p=sample(u,v)
  positions.push(...p)
  if(colour)colors.push(...hex(colour(u,v)).toArray())
  if(i&&j){let k=i*(vCount+1)+j,b=k-vCount-1;indices.push(k,b,b-1,k,b-1,k-1)}
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 if(colour)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices);g.computeVertexNormals()
 return g
}
const beachSet=[],beachCanopy=marinePatch(6,7,(u,v)=>{
 let a=u*PI/5,r=1.65*min(1,v*7/6)
 return [cos(a)*r,2.555-.233*r-.027*r*r-.026*r*sin(u*PI)-(v===1?.044+.068*sin(PI*u):0),sin(a)*r]
}),beachDyes=[0xd65c4e,0x158f92,0xd88a39,0x406996].map(color=>new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.86}))
const ivoryCloth=new T.MeshStandardMaterial({color:0xfff5dc,side:T.DoubleSide,roughness:.93})
for(let k=0;k<64;k++){
 let x=rand(293,323),z=rand(-268,268)
 if(abs(z+112)<32)continue
 if(abs(z-snap(z))<4.2)z=snap(z)+6.5
 let c=pick(pastel),dye=beachDyes[k%4]
 // Leave a continuous strip between the beach gates and open sand for the Tide Cup.
 if(x>295&&x<310)x+=15.5
 if(abs(z)>244&&x<315)x=317+(k%4)*3
 
 if(beachSet.some(p=>hypot(x-p.x,z-p.z)<3.43))continue
 beachSet.push({x,z})
 prop('parasol',x,z,.11,.11,2.59,true)
 prop('lounger',x+1,z,.64,2,.34)
 for(let j=0;j<4;j++)prop('loungerBack',x+1,z-.435-j*.149,.627,.16,.472+.135*j,false,.326+.135*j)
 for(let j=0;j<5;j++)prop('parasolTop',x,z,3.3-j*.62,3.3-j*.62,2.09+j*.118,true,1.965+j*.118)
 let p=group(stat,x,0,z)
 cyl(p,0xb78d5d,0,1.267,0,.043,2.57)
 cyl(p,0x4c3c31,0,2.55,0,.056,.095)
 for(let j=0;j<10;j++){
  let a=j*PI/5
  mesh(p,beachCanopy,j%2?ivoryCloth:dye,0,0,0).rotation.y=-a
  let end=V(1.63*cos(a),2.053,1.63*sin(a)),pole=V(0,2.51,0)
  let rib=beam(p,0xb29270,pole,end,.019,.019,false)
  rib.quaternion.setFromUnitVectors(V(0,0,1),end.sub(pole).normalize())
 }
 let seat=group(p,1,0,0)
 for(let side of [-1,1]){
  let a=side*.29
  box(seat,0x9e6741,a,.554,-.644,.054,.048,.819).rotation.x=.733
  box(seat,0xb68758,a,.266,.289,.05,.065,1.409)
  for(let d of [-.27,.83])box(seat,0x915a34,a,.128,d,.045,.293,.056)
 }
 box(seat,0xe1ccb0,0,.306,.313,.55,.073,1.354)
 let rest=group(seat,0,.328,-.35);rest.rotation.x=.733
 box(rest,0xe1ccb0,0,0,-.404,.548,.063,.823)
 for(let n=-3;n<=3;n++){
  let mat=n%2?ivoryCloth:dye
  box(seat,mat,n*.077,.345,.313,.077,.008,1.36,false)
  box(rest,mat,n*.077,.034,-.404,.077,.01,.821,false)
 }
 ball(rest,c,0,.059,-.685,.266,.063,.119)
 plane(p,shadowMat,1,.009,0,1.2,2.65)
}
for(let k=0;k<34;k++){
 let x=rand(-500,150),z=-rand(357,490),h=rand(14,92)
 box(far,pick(winM),x,h/2,z,rand(16,42),h,rand(18,41),false)
}
box(far,0x85648c,-165,-1,-427,705,3,165,false)
for(let x of [-280,280])for(let z of [-282,282])for(let i=0;i<10;i++)palm(x-rand(-2,2),z*.94-i*Math.sign(z)*14)
const wheel=group(scene,302,23.8,-112),cabins=[]
for(let s of [-1,1]){
 let x=302+s*11
 beam(stat,0xfff0eb,V(x,.15,-112),V(302,23.8,-112),.65)
 box(stat,0x34354c,x,.27,-112,1.38,.56,1.18)
 box(stat,glow(0xffbb70),x,.56,-112,1.38,.09,1.18)
 block(x,-112,1.38,1.18,.605)
 let rim=new T.Mesh(new T.TorusGeometry(18,.22,6,80),glow(s===1?0xff3985:0xffed99));rim.position.z=s*1.3;wheel.add(rim)
}
for(let k=0;k<16;k++){let a=k*TAU/16,x=18*cos(a),y=18*sin(a)
 beam(wheel,glow(0xffc4ed),V(),V(x,y,0),.109)
 let g=group(wheel,x,y,0);box(g,pick(pastel),0,-1.35,0,2.2,1.1,2.7);box(g,0x293049,0,-.54,0,2,1,2.5);box(g,glow(0xffdf9b),0,0,0,2.3,.22,2.8);cabins.push(g)}
cyl(wheel,glow(0xff3b86),0,0,0,2,3.8).rotation.x=PI/2
// Lowest cabin clears the ground by 3.9 m. Only the two feet block ground traffic.
const ramps=[{x:260,z:46,s:-1},{x:-84,z:-130,s:1},{x:-268,z:131,s:-1},{x:92,z:140,s:1}]
for(let {x,z,s} of ramps){
 let r=box(stat,0x373653,x,1,z,5,.19,10.2);r.rotation.x=-s*.21
 for(let i=-4;i<=4;i+=2)for(let j of [-1,1]){let o=box(stat,glow(0xffb442),x+j,1.112+i*.213,z+s*i,2.23,.025,.48);o.rotation.order='XYZ';o.rotation.x=-s*.21;o.rotation.y=s*j*.45}
}
batch(stat);batch(far,false)

// The city batches are in world space and generated in street order. Keep
// contiguous neighbourhoods as views into the original buffers. Compaction
// preserves draw order, colours and a single draw per material and geometry.
function indexCityBatches(...roots){
 const entries=[],matrix=new T.Matrix4(),box=new T.Box3()
 let radius=0
 for(let root of roots)for(let o of root.children){
  const geo=o.geometry
  if(!o.isInstancedMesh||o.material.transparent||o.count<40||o.count*(geo.index||geo.attributes.position).count<48000)continue
  if(Object.values(geo.attributes).some(a=>a.isInstancedBufferAttribute))continue
  if(!geo.boundingBox)geo.computeBoundingBox()
  // Cache full bounds before the first subset is submitted to Three.
  o.computeBoundingSphere()
  radius=max(radius,o.boundingSphere.center.length()+o.boundingSphere.radius+1)
  const a=o.instanceMatrix.array.slice(),c=o.instanceColor?.array.slice(),runs=[]
  for(let i=0;i<o.count;){
   let start=i,x=a[16*i+12],z=a[16*i+14],bounds=new T.Box3()
   do{
    matrix.fromArray(a,16*i)
    bounds.union(box.copy(geo.boundingBox).applyMatrix4(matrix))
    i++
   }while(i<o.count&&abs(a[16*i+12]-x)<66&&abs(a[16*i+14]-z)<66)
   if(geo===leafGeo)bounds.expandByScalar(.5) // maximum wind displacement
   runs.push({bounds,n:i-start,ms:a.subarray(16*start,16*i),cs:c?.subarray(3*start,3*i),visible:true})
  }
  entries.push({o,runs})
 }
 // A cached plane still encloses the new half-space throughout the city
 // if the change of its normal times the city radius fits the spare margin.
 // Walking within that margin costs just six plane tests and no GPU upload.
 const scratch=new T.Frustum()
 let mainView,reflection,shadow,dirty=false
 function refresh(view,old){
  if(old&&view.planes.every((p,i)=>{
   const q=old.planes[i]
   return q.constant-p.constant>=radius*q.normal.distanceTo(p.normal)
  }))return old
  dirty=true
  old=(old||new T.Frustum()).copy(view)
  for(let p of old.planes)p.constant+=14
  return old
 }
 function cameraView(cam,previous){
  return refresh(scratch.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)),previous)
 }
 function upload(attribute,n){
  if(!attribute||!n)return
  attribute.clearUpdateRanges()
  attribute.addUpdateRange(0,n*attribute.itemSize)
  attribute.needsUpdate=true
 }
 const previous=scene.onBeforeRender
 scene.onBeforeRender=function(r,s,cam,target){
  previous.call(this,r,s,cam,target)
  // Three uploads shared instance buffers before its shadow pass. Keep the
  // union of the camera, planar reflection and even off-screen sun casters.
  mainView=cameraView(camera,mainView)
  if(cam!==camera)reflection=cameraView(cam,reflection)
  else if(reflection&&!skyU.roadMirror.value&&!skyU.coastal.value){reflection=null;dirty=true}
  if(r.shadowMap.enabled&&sun.castShadow&&(sun.shadow.autoUpdate||sun.shadow.needsUpdate)){
   sun.shadow.updateMatrices(sun)
   shadow=refresh(sun.shadow.getFrustum(),shadow)
  }
  if(!dirty)return
  dirty=false
  for(let {o,runs} of entries){
   let changed=false
   for(let g of runs){
    const visible=mainView.intersectsBox(g.bounds)||!!reflection?.intersectsBox(g.bounds)||(o.castShadow&&!!shadow?.intersectsBox(g.bounds))
    if(visible!==g.visible){g.visible=visible;changed=true}
   }
   if(!changed)continue
   let n=0
   for(let g of runs)if(g.visible){
    o.instanceMatrix.array.set(g.ms,n*16)
    if(g.cs)o.instanceColor.array.set(g.cs,n*3)
    n+=g.n
   }
   o.count=n
   upload(o.instanceMatrix,n)
   upload(o.instanceColor,n)
  }
 }
}

// Distinct landmarks at the harbor, boardwalk and market.
const priorSeed=seed
const harbor=group(),ships=[],stage=group(harbor,110,.16,-111)
const stageTop=0x29213d
box(stage,stageTop,0,.52,0,15,1,7)
box(stage,0x491e57,0,4,-3,15,6,.34)
for(let i=-9;i<=9;i++){
 let h=1+(1+sin(i*3.7)+cos(i*2.13))*.53
 box(stage,glow(i%2?0xf74c99:0x29e2e7),i*.65,2+h*.5,-2.78,.42,h,.21)
}
sign(scene,'SUNSET  LIVE',110,5.98,-113.6,12,1.85,0,'#fff2a1')
for(let s of [-1,1]){
 prop('truss',110+s*6.68,-108.5,.34,.34,7.66,false,1.16)
 prop('speaker',110+s*5.63,-108.16,1.23,1.29,4.05,false,1.45)
 box(stage,stageTop,s*6.68,4,2.5,.34,7,.34)
 box(stage,glow(0xff4389),s*6.68,4,2.71,.23,7,.07)
 box(stage,0x101123,s*5.63,2.59,2.84,1.23,3,1.29)
 for(let y of [1.9,3.28])cyl(stage,0x63526e,s*5.63,y,3.52,.5,.11,14).rotation.x=PI/2
}
box(stage,0x323047,0,7.55,0,15,.255,7.42);block(110,-111,15,7,1.18);prop("billboard",110,-114,15,.34,7.16,false,1.16);prop("roof",110,-111,15,7.42,7.84,false,7.58)
for(let z of [-170,-65,40,140,215]){
 box(harbor,0x655a5e,-319,.14,z,73,.94,36)
 for(let s of [-1,1])for(let x of [-310,-337]){
 for(let j=0;j<2;j++){
 let c=pick([0x267484,0xcd634a,0xe0a54d,0x2663aa])
 box(harbor,c,x,2.31+j*3.32,z+s*8,13,3.29,4)
 for(let a=-6;a<=6;a++)box(harbor,c,x+a,2.31+j*3.32,z+s*8,.3,3.25,4.25,false)
 }}
 if(z===215||z===-65)continue
 for(let s of [-1,1]){
 beam(harbor,0xf48131,V(-302,0,z+s*6),V(-318,27,z+s*3),1.32)
 beam(harbor,0xf48131,V(-334,0,z+s*6),V(-318,27,z+s*3),1.32)
 beam(harbor,0xf48131,V(-317,34,z+s*2),V(-359,26,z+s*2),.275)
 }
 box(harbor,0xff8a35,-333,26,z,69,1.23,6.4);box(harbor,0x384264,-318,30,z,2.6,9,5)
 box(harbor,0xdf6743,-305,29,z,9,5,5);box(harbor,glow(0xff5b61),-318,34.7,z,.53,.58,.57)
}
for(let x of [-276,348])for(let z of [-307,303]){
 let p=group(harbor,x,-1,z)
 prop('lighthouse',x,z,20,20,.5,true,-2.5)
 prop('beacon',x,z,7.7,7.7,25,true)
 cyl(p,0x64637a,0,0,0,11,3,10,.78)
 for(let j=0;j<5;j++)cyl(p,j%2?0xe94d54:0xfff5dc,0,3.37+4*j,0,3.85-j*.31,4.02,16,.923)
 cyl(p,0x302e49,0,21.52,0,3.74,.65,16);cyl(p,glow(0xffe49a),0,22.9,0,2.13,2.31,16)
 cyl(p,0xd73f5f,0,25.2,0,3.16,2.4,16,.04)
}
// Twelve metre coastal cruiser. Bow faces +Z, the local origin is the waterline.
// Cast sail shadows separately so the rig does not flatten the illuminated cloth.
const yachtPaint=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.365,metalness:.174})
const yachtChrome=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.223,metalness:.84,envMapIntensity:1.42})
const yachtWindows=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.174,metalness:.44,color:0x1c2d3d,emissive:0xffb667})
yachtWindows.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 windowPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwindowPoint=position;')
 shader.fragmentShader='varying vec3 windowPoint;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 float lampFalloff=.68+.23*cos(windowPoint.z*4.83+1.12*windowPoint.x);
 lampFalloff*=1.-.49*smoothstep(.014,.21,abs(windowPoint.y-1.71))*step(1.19,windowPoint.y);
 totalEmissiveRadiance*=lampFalloff;`)
}
const sailCanvas=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.87,emissive:0x29211b})
// Mipmapped tile in local metres. Weave alternates the raised yarn at
// crossings. Upholstery uses dimpled grain and both use a small relief map.
function marineSurface(material,weave=false){
 let face=canvas(256,256,(ctx,w,h)=>{
  let bytes=ctx.createImageData(w,h),seed=19231
  for(let i=0;i<w*h;i++){
   seed=Math.imul(seed,1664525)+1013904223>>>0
   let x=i%w,y=i>>8,n=(seed>>>24)/255
   let cord=cos((x+.19*sin(y*PI/4))*PI/2)*cos(y*PI/4)+cos(y*PI/2)*cos(x*PI/4)
   let k=weave?235+7*cord+8*n:223+30*n-14*pow(1-n,7)
   bytes.data.set([k,k,k,255],4*i)
  }
  ctx.putImageData(bytes,0,0)
 })
 material.map=texture(face)
 material.bumpMap=material.map.clone()
 material.bumpMap.colorSpace=T.NoColorSpace
 material.bumpMap.needsUpdate=true
 material.bumpScale=weave?.0025:.00115
}
function marineUV(g,cloth=false){
 let p=g.attributes.position,uv=new Float32Array(p.count*2)
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  uv[i*2]=cloth?z*1.43:(x+.63*z)*6.5
  uv[i*2+1]=cloth?y*1.43:(y-.69*z)*6.5
 }
 g.setAttribute('uv',new T.BufferAttribute(uv,2));return g
}
marineSurface(sailCanvas,true)
function marineLamp(parent,x,y,z,c,r){
 ball(parent,glow(c),x,y,z,r,r*.84,r,false)
 let light=halo(parent,c,x,y,z,r*18,.9)
 light.userData.size=r*18
 light.material.toneMapped=false
 light.visible=false
 return light
}
function marineLighting(flares,root,range){
 let distance=root.position.distanceTo(camera.position)
 let dark=clamp((night-.12)*1.34),show=dark>.035&&distance<range
 for(let l of flares){
  l.visible=show
  if(show){
   let spread=clamp(distance/32)
   l.scale.setScalar(l.userData.size*(.54+.46*spread))
   l.material.opacity=dark*(.53+.36*spread)*clamp((range-distance)/23)
  }
 }
}
function weldYacht(g){
 let xyz=[],normals=[],tint=[],ids=[],point=V()
 g.updateMatrixWorld(true)
 g.traverse(o=>{
  if(!o.isMesh)return
  const offset=xyz.length/3,att=o.geometry.attributes,matrix=new T.Matrix3().getNormalMatrix(o.matrixWorld)
  for(let i=0;i<att.position.count;i++){
   xyz.push(...point.fromBufferAttribute(att.position,i).applyMatrix4(o.matrixWorld).toArray())
   normals.push(...point.fromBufferAttribute(att.normal,i).applyNormalMatrix(matrix).toArray())
   tint.push(...(att.color?point.fromBufferAttribute(att.color,i):o.material.color).toArray())
  }
  for(let i of o.geometry.index.array)ids.push(offset+i)
 })
 let geo=new T.BufferGeometry()
 for(let [n,a] of [['position',xyz],['normal',normals],['color',tint]])geo.setAttribute(n,new T.Float32BufferAttribute(a,3))
 geo.setIndex(ids)
 return geo
}
function makeCruiser(index,accent){
 const h=new T.Group(),hardware=new T.Group(),cab=new T.Group(),canvasRig=new T.Group(),ivory=0xf4efe5,navy=0x182a3b,steel=0xacb4bd,wood=0xc3976b
 // One shared print atlas. The two faces of each broadseamed panel are
 // registered independently so the race number reads correctly on both tacks.
 if(!index){
  let print=texture(canvas(576,864,c=>{
   c.fillStyle='#fff';c.fillRect(0,0,576,864)
   for(let i=0;i<9;i++){
    c.save();c.translate(96+i%3*192,floor(i/3)*288)
    c.fillStyle='#f56528';c.beginPath();c.arc(-8,85,48,0,TAU);c.fill()
    for(let [color,d] of [
     ['#fff','M21 12 Q-5 57 -58 118 L42 122 Q10 59 21 12'],
     ['#123047','M9 38 Q0 66 -49 112 Q-16 98 27 110 Q10 73 9 38 M23 38 Q30 72 38 113 L66 116Z'],
     ['#097f91','M-78 133 Q-32 103 16 120 Q47 130 76 117 Q50 147 2 133 Q-45 121 -78 133'],
     ['#123047','M-52 142 Q-31 131 -5 138 Q31 149 53 139 Q28 157 0 148 Q-38 136 -52 142']
    ]){c.fillStyle=color;c.fill(new Path2D(d))}
    c.textAlign='center';c.font='900 20px Arial';c.fillText('B A Y   C U P',0,179)
    c.font='italic 900 80px Arial';c.fillText(String(17+i*9).padStart(3,'0'),-3,268)
    c.restore()
   }
  }))
  sailCanvas.onBeforeCompile=shader=>{
   shader.uniforms.fleetPrint={value:print}
   shader.vertexShader='attribute float bib; varying vec3 logo;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    logo=vec3(position.zy,bib);`)
   shader.fragmentShader='uniform sampler2D fleetPrint; varying vec3 logo;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    vec2 p=(logo.xy-vec2(-.9,11.455))/vec2(2.3,3.45);
    p.x*=gl_FrontFacing?-1.:1.;
    vec2 tile=vec2(mod(logo.z,3.),2.-floor(logo.z/3.));
    vec3 ink=texture2D(fleetPrint,(tile+.5+clamp(p,vec2(-.49),vec2(.49)))/3.).rgb;
    diffuseColor.rgb*=mix(vec3(1.),ink,1.-smoothstep(.456,.49,max(abs(p.x),abs(p.y))));`)
  }
 }
 let patch=(parent,mat,u,v,f)=>mesh(parent,marinePatch(u,v,f),mat,0,0,0)
 let line=(group,c,w,points)=>{
  for(let j=1;j<points.length;j++)beam(group,c,V(...points[j-1]),V(...points[j]),w)
 }
 const width=z=>1.94-.47*pow(max(0,-z/5.77),2.6)-1.91*pow(max(0,z/6.46),1.85)
 const crown=z=>1.145+.176*(z/6)**2+.094*z/6
 const plank=(s,z,t)=>[s*width(z)*(.39+.61*sqrt(t)),lerp(-.973,crown(z),t),z]
 for(let s of [-1,1]){
  for(let [low,high,c] of [[0,.391,0x82382e],[.391,.481,navy],[.481,.504,accent],[.504,.815,ivory],[.815,.895,navy],[.895,.958,ivory],[.958,1,wood]]){
   patch(h,c,34,high-low>.19?3:1,(u,v)=>plank(s,lerp(-5.77,6.46,u),lerp(low,high,v)))
  }
  patch(h,0xcfa782,36,2,(u,v)=>{let z=lerp(-5.77,6.46,u);return [s*width(z)*v,crown(z)+.033*(1-v*v),z]})
  const node=(z,b)=>[s*width(z)*.974,crown(z)+b,z]
  for(let i=0;i<=12;i++){
   let z=-5.63+i*1.001
   let [x,y]=node(z,.02)
   cyl(hardware,steel,x,y+.314,z,.019,.669,7)
   cyl(hardware,steel,x,y+.031,z,.047,.048,9)
   if(i%3===0)line(hardware,steel,.029,[node(z,.617),[x*.867,y+.012,z]])
   if(i<12){
    const mid=z+.5005
    line(hardware,steel,.017,[node(z,.36),node(mid,.333),node(z+1.001,.36)])
   }
  }
  const topRail=new T.CatmullRomCurve3(Array.from({length:13},(_,i)=>V(...node(-5.63+i*1.001,.676))))
  mesh(hardware,new T.TubeGeometry(topRail,48,.024,7,false),steel,0,0,0)
  for(let z of [-4.88,-2.614,4.09]){
   let [x,y]=node(z,.04)
   cyl(hardware,steel,x*.916,y+.036,z,.028,.117)
   box(hardware,steel,x*.916,y+.098,z,.052,.036,.217)
  }
  for(let j=0;j<5;j++){
   let z=-3.73+j*1.44
   for(let [m,t,d] of [[steel,.65,.14],[navy,.657,.096]]){
    let a=plank(s,z,t);ball(m===steel?hardware:cab,m,a[0]+s*.017,a[1],z,.042,d,d*1.51).rotation.y=-s*atan2(width(z+.12)-width(z-.12),.24)
   }
  }
  line(h,steel,.019,[[1.78*s,1.21,-1.82],[s*.96,7.26,.32],[0,14.97,.55]])
  line(h,steel,.02,[[1.38*s,1.28,-5.7],[0,15.95,.47]])
  line(h,steel,.017,[[s*.96,7.26,.32],[s*1.73,1.21,1.56]])
  line(h,steel,.025,[[s*1.77,1.21,.67],[s*.65,11.45,.44],[0,15.96,.47]])
  box(h,ivory,s*1.08,1.43,-3.71,.493,.39,3.32)
  box(h,wood,s*1.08,1.654,-3.71,.503,.069,3.34)
  for(let j=0;j<4;j++)box(h,0x723f27,s*(.916+j*.104),1.691,-3.71,.009,.008,3.31)
  for(let z of [-4.83,-2.86]){
   cyl(hardware,steel,s*1.36,1.565,z,.105,.42)
   cyl(h,navy,s*1.36,1.774,z,.139,.065)
   cyl(hardware,steel,s*1.36,1.817,z,.081,.026)
   for(let n=0;n<3;n++)cyl(h,n===2?accent:ivory,s*1.36,1.617+n*.033,z,.12,.029)
  }
  // Cabin handrail, traveller and tensioned sheets led aft to the winches.
  line(hardware,steel,.038,[[s*.696,1.96,-1.94],[s*.748,2.148,-1.667],[s*.748,2.146,1.72],[s*.653,1.96,2.286]])
  for(let z of [-.98,.17,1.21])cyl(hardware,steel,s*.748,2.065,z,.016,.16,7)
  line(h,accent,.022,[[s*1.42,1.674,-2.86],[s*.881,2.03,-1.901],[s*.875,2.077,.661],[0,2.148,.742]])
  line(h,ivory,.018,[[s*1.39,1.615,-2.86],[s*1.486,1.298,-2.11],[s*1.476,1.32,.75]])
  for(let z of [-1.843,.65])box(hardware,steel,s*.878,2.051,z,.101,.075,.123)
  box(h,navy,s*1.08,1.29,-3.707,.52,.024,3.32)
  for(let z of [-4.554,-3.18]){
   box(h,0x9c7655,s*.832,1.474,z,.014,.298,1.28)
   box(h,ivory,s*.821,1.474,z,.015,.26,1.23)
   box(hardware,steel,s*.808,1.548,z,.016,.046,.201)
  }
 }
 patch(h,ivory,8,9,(u,v)=>[lerp(-1,1,u)*width(-5.77)*(.39+.61*sqrt(v)),lerp(-.973,crown(-5.77),v),-5.77])
 for(let j=0;j<3;j++)box(h,wood,0,.41+.238*j,-6.094+.112*j,2.38-.3*j,.12,.45)
 box(h,navy,0,-1.22,.168,.34,2.13,2.62)
 ball(h,navy,0,-2.22,.31,.27,.204,1.65)
 for(let [mat,y,a,b] of [[ivory,1.17,1.412,1.45],[navy,1.41,1.871,1.33],[ivory,1.869,1.99,1.238]]){
  patch(mat===navy?cab:h,mat,44,5,(u,v)=>{
   const t=TAU*u
   return [b*lerp(1,.92,v)*Math.sign(cos(t))*pow(abs(cos(t)),.572),lerp(y,a,v),.38+2.875*Math.sign(sin(t))*pow(abs(sin(t)),.69)*lerp(1,.916,v)]
  })
 }
 // Crown the roof on the same oval as the window frame.
 patch(h,ivory,30,6,(u,v)=>{
  const t=TAU*u
  return [1.14*v*Math.sign(cos(t))*pow(abs(cos(t)),.572),1.99+.096*(1-v*v),.38+2.638*v*Math.sign(sin(t))*pow(abs(sin(t)),.69)]
 })
 for(let j=-10;j<=10;j++){
  const z0=-5.72,z1=6.4-4.12*abs(j/10)**1.8
  let stripe=[]
  for(let k=0;k<=9;k++){
   let z=lerp(z0,z1,k/9),x=j*.136
   stripe.push([x,crown(z)+.036*(1-(x/width(z))**2)+.004,z])
  }
  line(h,0x9b744e,.008,stripe)
 }
 for(let side of [-1,1]){
  let ring=new T.TorusGeometry(.256,.06,6,28)
  mesh(h,ring,0xf26a35,side*1.203,1.189,-5.803)
  for(let n=0;n<4;n++)box(h,ivory,side*1.203+.255*cos(n*PI/2),1.189+.255*sin(n*PI/2),-5.811,.139,.116,.118)
 }
 for(let s of [-1,1])for(let z of [-1.17,.24,1.51]){
  line(h,ivory,.106,[[s*(abs(z)>1?1.26:1.31),1.36,z],[s*(abs(z)>1?1.147:1.204),1.95,z-.15]])
 }
 for(let z of [1.48,-.768]){
  box(h,navy,0,2.044,z,.953,.091,.753)
  box(hardware,steel,0,2.106,z,.922,.04,.72)
  box(h,0x203945,0,2.128,z,.832,.019,.649)
  for(let s of [-1,1])box(hardware,steel,s*.283,2.14,z+.309,.154,.032,.047)
  box(h,ivory,0,2.142,z-.284,.148,.027,.039)
 }
 box(h,0x532f22,0,1.587,-2.408,1.042,.8,.268)
 for(let s of [-1,1]){
  box(h,wood,s*.239,1.59,-2.56,.46,.733,.045)
  for(let n=0;n<7;n++)box(h,n%2?0x925431:0xad6943,s*.239,1.354+n*.063,-2.594,.386,.058,.039).rotation.x=.24
  box(h,navy,s*.239,1.845,-2.587,.37,.124,.024)
  box(hardware,steel,s*.077,1.602,-2.634,.037,.124,.031)
 }
 box(h,wood,0,1.97,-2.442,1.21,.083,.519)
 for(let j=0;j<2;j++){
  box(h,wood,0,1.292+.123*j,-2.946+.213*j,1.176,.061,.231)
  box(h,0x794630,0,1.23+.123*j,-2.919+.213*j,1.106,.085,.209)
 }
 cyl(h,ivory,0,1.62,-4,.093,.9)
 let wheelGeo=new T.TorusGeometry(.438,.032,6,30)
 mesh(h,wheelGeo,0x7e4d33,0,2.06,-4.126)
 cyl(hardware,steel,0,2.06,-4.06,.084,.214,14).rotation.x=PI/2
 for(let j=0;j<6;j++)beam(hardware,steel,V(0,2.06,-4.126),V(.43*cos(j*PI/3),2.06+.43*sin(j*PI/3),-4.126),.019)
 line(h,steel,.153,[[0,1.18,.79],[0,16.17,.462]])
 line(h,navy,.153,[[0,2.981,.712],[.72,3.22,-4.98]])
 for(let [y,w] of [[7.26,1.92],[11.45,1.31]])box(h,steel,0,y,.694,w,.071,.108)
 line(h,steel,.029,[[0,16.02,.48],[0,1.46,6.39]])
 line(h,navy,.03,[[.655,3.19,-4.33],[0,1.29,-3.01]])
 line(h,steel,.021,[[0,15.93,.42],[0,16.975,.42]])
 patch(h,accent,6,2,(u,v)=>[.117*sin(6*u),16.12+v*.522-.131*u,.411-1.07*u])
 // Broadseam cuts, a bowed leech and a twisted foot under light sail load.
 for(let jib of [false,true]){
  const sheet=(u,v)=>{
    let span=(1-v)*u,camber=sin(u*PI)*(1-v)*(.802+.738*sin(v*PI)+.029*sin(PI*10*v)**2+.011*cos(PI*6*u))
   return jib?[camber-.87*span,lerp(2.867,14.28,v)-.876*span,lerp(1.05,.919,v)+4.99*span+.131*sin(PI*v)]
    :[.731*span+camber,lerp(3.143,15.787,v)+.212*span,lerp(.59,.338,v)-5.512*span-.676*u*sin(v*PI)]
  }
  for(let j=0;j<10;j++){
   let c=(!jib&&(j===(2+index%3)||j===8)||jib&&j===1+index%3)?accent:j%2?0xfff3d8:0xf4ead6
   patch(canvasRig,c,17,5,(u,v)=>sheet(u,(v+j)/10))
   line(canvasRig,0xbcaa92,.016,Array.from({length:13},(_,n)=>sheet(n/12,j/10)))
  }
  for(let u of [0,1])line(canvasRig,0x937e6b,.039,Array.from({length:15},(_,n)=>sheet(u,n/14)))
  if(jib)for(let s of [-1,1])line(h,steel,.023,[sheet(0,0),[s*1.57,1.339,-2.21]])
 }
 let result=group()
 mesh(result,weldYacht(h),yachtPaint,0,0,0)
 mesh(result,weldYacht(hardware),yachtChrome,0,0,0,1,1,1,false)
 mesh(result,weldYacht(cab),yachtWindows,0,0,0)
 const cloth=marineUV(weldYacht(canvasRig),true)
 cloth.setAttribute('bib',new T.Uint8BufferAttribute(new Uint8Array(cloth.attributes.position.count).fill(index),1))
 mesh(result,cloth,sailCanvas,0,0,0)
 result.userData.flares=[[0,16.177,.48,0xfff9ce],[1.29,1.92,3.18,0xe43b29],[-1.29,1.92,3.18,0x42efaf],[0,1.193,-5.846,0xfff4d8]].map(([x,y,z,c])=>marineLamp(result,x,y,z,c,.076))
 // Surface foam moves aft in ship-local metres. Keep the water plane level
 // while the yacht rolls, and fade the wake when the boat yields.
 let waterMat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{t:skyU.t,night:skyU.night,drive:{value:1}},
  vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:noiseGL+`
  varying vec2 st;uniform float t,night,drive;
  void main(){
   float x=abs(st.x-.5)*14.,z=(st.y-.5)*26.+5.;
   float width=1.64-1.61*pow(clamp(-z/6.46,0.,1.),1.85);
   float shade=(1.-smoothstep(.1,1.23,x-width))*(1.-smoothstep(5.,7.3,abs(z)));
   float a=noise(vec2(st.x*45.,z*2.3-t*3.4));
   float b=noise(vec2(st.x*201.,z*6.-t*5.1));
   float edge=abs(x-width-.267*max(0.,z-3.)+(a-.5)*.53);
   float foam=(1.-smoothstep(.01,.36+max(z,0.)*.068,edge))*smoothstep(-6.9,-4.,z);
   foam+=.58*(1.-smoothstep(.4,2.3,x))*smoothstep(5.6,7.,z);
   foam*=drive*(1.-smoothstep(6.,17.85,z))*smoothstep(.48,1.41,a+b);
   vec3 c=mix(vec3(.012,.035,.043),vec3(.76,.95,1.)*(1.-.88*night),smoothstep(.02,.31,foam));
   gl_FragColor=vec4(c,max(foam*.93,shade*.49));
   #include <colorspace_fragment>
  }`})
 result.userData.spray=plane(scene,waterMat,0,-.612,0,14,26)
 return result
}
for(let i=0;i<9;i++){
 let x=365+i*10.15+rand(-.84,.84),z=-359+((i*319+71)%793)
 let p=makeCruiser(i,pick([0xc84736,0x398fa9,0xd89836]))
 p.position.set(x,-.64,z)
 p.userData.speed=1.53+i*.22;p.userData.wake=0
 ships.push(p)
}
for(let raw=-245;raw<260;raw+=35){
 let z=abs(raw-snap(raw))<6?snap(raw)-9:raw
 let p=group(harbor,279,0,z)
 prop('seat',278.965,z,.731,2.96,.69)
 prop('backrest',279.32,z,.11,2.97,1.16,false,.65)
 for(let j=0;j<4;j++)box(p,0xa06140,-.3+j*.17,.58,0,.146,.105,2.96)
 for(let j=0;j<3;j++)box(p,0xb27152,.32,.77+j*.16,0,.11,.141,2.97)
 for(let s of [-1,1])box(p,0x393545,0,.303,s*1.134,.66,.56,.147)
}
for(let b of solids.filter(b=>b.h>=10&&b.w>=9)){
 let side=b.x>snap(b.x)?-1:1
 let p=group(harbor,b.x+side*(b.w-.2),.14,b.z)
 let c=pick([0xe15768,0x31788b,0x343555,0xff9976])
 for(let s of [-1,1]){
 let z=s*b.d*.53
 box(p,c,side*.71,3.3,z,1.46,.112,b.d*.79,false).rotation.z=side*-.26
 box(p,c,side*1.42,2.98,z,.12,.38,b.d*.789,false)
 for(let j=-2;j<=2;j++)box(p,0xffefcf,side*1.492,2.975,z+j*b.d*.157,.042,.38,.476,false)
 box(p,glow(0xffcd8d),side*.13,2.84,z,.06,.072,b.d*.715,false)
 }
 box(p,0x6e7490,0,1.47,0,.17,2.93,3.57,false);box(p,0x203452,side*.1,1.51,0,.16,2.8,3.31,false)
 box(p,0xffc68b,side*.2,1.38,0,.06,.64,.113,false)
}
batch(harbor);seed=priorSeed
let lastSailTick=0
function oceanTraffic(){
 yachtWindows.emissiveIntensity=.56*night*night
 let dt=clamp(elapsed-lastSailTick,0,.12)
 lastSailTick=elapsed
 for(let [i,p] of ships.entries()){
  let info=p.userData,t=elapsed+i*9,x=p.position.x,z=p.position.z
  const coast=shipLaneClear(x,z+.28),target=coast?info.speed:0
  info.v=damp(info.v??info.speed,target,coast?.63:3.2,dt)
  let advance=dt*info.v
  if(advance>0&&shipLaneClear(x,z+advance))p.position.z=z+advance
  else info.v=0
  if(p.position.z>561)p.position.z=-466
  p.rotation.set(.014*sin(t*1.21),0,.083+.031*sin(t*1.13),'YXZ')
  p.position.y=seaY+.067*sin(t*1.47)
  marineLighting(info.flares,p,212)
  info.spray.position.set(x,seaY+.027,p.position.z-5)
  info.spray.visible=camera.position.distanceToSquared(p.position)<310*310
  info.spray.material.uniforms.drive.value=clamp(info.v*.61)
  if(info.v>.54&&abs(player.x-x)<108&&abs(player.z-z)<108&&(info.wake-=dt)<=0){
   info.wake=.195
   for(let s of [-1,1])foam(x+s*1.241,z-5.76,.72,info.v)
  }
 }
}

// Architectural detail layer: shared materials and instanced boxes keep draw calls low.
const cityDetail=group(), cityGlass=new T.MeshStandardMaterial({color:0x597b86,metalness:.48,roughness:.19,envMapIntensity:1.15}),cityFrame=new T.MeshStandardMaterial({color:0x4c5658,metalness:.55,roughness:.4}),cityStone=new T.MeshStandardMaterial({color:0xc8c3b5,roughness:.82}),cityLight=new T.MeshBasicMaterial({color:0xf0d6a4});
const archSeed=seed
// A paired albedo and emissive atlas keeps the same rooms lit across day and night.
function glazedRooms(){
 let cols=8,rows=8,w=128*cols,h=128*rows
 let lights=canvas(w,h,()=>{}),l=lights.getContext('2d')
 let front=canvas(w,h,c=>{
 c.fillStyle='#999487';c.fillRect(0,0,w,h)
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
 let x=i*128,y=j*128
 let closed=rng()<.29,busy=rng()<.36
 let light=pick(['#ffc17b','#e8c1a2','#9fabbd','#fec481','#b4b7c6'])
 for(let b of [c,l]){
 if(b===l&&!busy)continue
 b.save();b.translate(x,y)
 let grad=b.createLinearGradient(0,3,0,120)
 let color=pick(['#627884','#74818a','#53636b','#6b898f'])
 grad.addColorStop(0,b===c?color:light);grad.addColorStop(.66,b===c?'#334049':'#572d16');grad.addColorStop(1,b===c?'#19262e':'#120c0a')
 b.fillStyle=grad;b.fillRect(3,4,122,109)
 b.fillStyle='#0005';b.fillRect(3,4,122,6);b.fillRect(3,4,4,108)
 b.fillStyle=b===l?'#ffdc99':'#ded6bb88';b.fillRect(28,14,72,2)
 if(closed){for(let r=9;r<85;r+=5){b.fillStyle=b===l?'#24191399':'#d4d5ca44';b.fillRect(7,r,114,3)}}
 if(busy&&!closed){
  b.fillStyle=b===l?'#190f18ad':'#11213044'
  for(let k=0;k<3;k++)b.fillRect(9+k*37,58+sin(i*19+j*17+k)*13,20,48)
 }
 b.fillStyle='#10151a';b.fillRect(61,4,4,119)
 b.fillStyle='#62747e';b.fillRect(61,4,1,117)
 b.fillStyle='#26333a';b.fillRect(4,88,121,3)
 b.restore()
 }
 }
 })
 const m=new T.MeshStandardMaterial({map:texture(front),emissive:0xffffff,emissiveMap:texture(lights),roughness:.245,metalness:.44,envMapIntensity:.9})
 m.onBeforeCompile=s=>{s.vertexShader='varying vec2 glazingFinish;\n'+s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
 #ifdef USE_INSTANCING
 vec2 freq=vec2(max(1.,floor(max(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz))/3.15+.5)),max(1.,floor(length(instanceMatrix[1].xyz)/3.35+.5)))*.125;
 vec2 roomOffset=floor(fract(instanceMatrix[3].xz*vec2(.0729,.1383))*8.)*.125;
 vMapUv=vMapUv*freq+roomOffset;vEmissiveMapUv=vMapUv;
 glazingFinish=fract(instanceMatrix[3].xz*vec2(.06121,.09173)+instanceMatrix[3].y*.1523);
 #endif`)
 s.fragmentShader='varying vec2 glazingFinish;\n'+s.fragmentShader
  .replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 roomFrame=fract(vMapUv*8.);
   float lip=min(min(roomFrame.x,1.-roomFrame.x),min(roomFrame.y,1.-roomFrame.y));
   diffuseColor.rgb*=mix(vec3(.81,.99,1.13),vec3(1.14,.93,.79),glazingFinish.x)*(.59+.41*smoothstep(.0,.094,lip));
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor+=glazingFinish.y*.122-.044+.19*(1.-smoothstep(.0,.055,lip));
  `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   totalEmissiveRadiance*=mix(vec3(.76,.98,1.1),vec3(1.05,.9,.71),glazingFinish.y);
  `)
 }
 m.customProgramCacheKey=()=>'towers'
 windows.push(m)
 return m
}
// Rear walls and transparent foregrounds for eight kinds of storefront.
// Furniture, hanging lights and plants sit nearer to the glass than the walls.
function displayWindows(){
 const front=canvas(1152,1536,c=>c.scale(.75,.75)),f=front.getContext('2d')
 const image=canvas(1536,2048,wall=>{
  let c=wall
  for(let row=0;row<8;row++){
   c.save();c.translate(0,row*256)
   f.save();f.translate(0,row*256)
   let warm=['#ffae67','#a5eaff','#ff5295','#fed9ae','#75dcc9','#f39769','#bfbcff','#6e86a2'][row]
   function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
   function oval(color,x,y,w,h,a=0){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,TAU);c.fill()}
   function glowAt(x,y,r,color){
    let g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');rect(g,x-r,y-r,2*r,2*r)
   }
   let back=c.createLinearGradient(0,0,0,256)
   for(let [p,a] of [[0,'1c'],[.26,'68'],[.77,'45'],[.91,'32'],[1,'09']])back.addColorStop(p,warm+a)
   rect('#0f1421',0,0,1536,256);rect(back,0,0,1536,256)
   for(let n=0;n<4;n++){
    c.save();c.translate(n*384,0)
    f.save();f.translate(n*384,0)
    // Handrail-height wainscot and slightly different finishes at each bay.
    rect('#090e1d33',0,176,384,79)
    rect('#eab56d77',0,176,384,2)
    for(let i=0;i<24;i++){
     rect('#080d181e',i*16,180,2,61)
     rect('#fff4cd1a',i*16+2,180,1,61)
    }
    let bulb=(x,y)=>{
     glowAt(x,y+37,119,warm+'97')
     c=f
     rect('#141d2b',x-1,0,2,y)
     glowAt(x,y+6,43,warm+'c0');oval('#2c2531',x,y-4,19,10)
     rect('#d19558',x-5,y-17,10,6)
     oval('#ffedc4',x,y,15,5);oval('#ffeed6',x,y+3,6,7)
     c=wall
    }
    let plant=x=>{
     c=f
     c.save();c.translate(0,25)
     oval('#100d2088',x,217,34,5)
     for(let k=-6;k<=6;k++){
      let dy=sin(k*57+n*33)*14
      oval(k%2?'#163333':'#295644',x+k*6,139+abs(k)*6+dy,7+cos(k),50-abs(k)*4-dy,k*.214)
      oval('#97ae7359',x+k*6,139+abs(k)*6+dy,1,44-abs(k)*4-dy,k*.214)
     }
     rect('#111825',x-17,175,34,41);rect('#ac8966',x-18,174,36,3)
     for(let j=-12;j<16;j+=6)rect('#5d4c455e',x+j,180,2,32)
     c.restore();c=wall
    }
    let art=(x,y,w,h)=>{
     rect('#291e2c',x-w/2-4,y-4,w+8,h+8);rect('#dfc5a0',x-w/2,y,w,h)
     rect(n%2?'#bb5c50':'#1f5861',x-w/2+6,y+6,w-12,h-12)
     let design=(n+row+(x<154?1:0))%3
     if(design===0){
      oval('#f1ba73',x,y+h*.43,w*.29,w*.29)
      for(let i=0;i<5;i++)rect('#151928',x-w/2+6,y+h*.51+i*7,w-12,3+i)
     }else if(design===1){
      oval('#e6c185',x-w*.17,y+h*.33,w*.12,w*.12)
      for(let i=0;i<7;i++){
       let ht=h*(.19+.35*abs(sin(i*3.61)))
       rect(i%3?'#181f37':'#d18954',x+(i-3.38)*w*.105,y+h-ht-8,w*.098,ht)
      }
     }else{
      for(let i=-3;i<=3;i++)oval(i%2?'#c89a65':'#e7ca9a',x+i*8,y+h*.5,6,31-i*i*2,.56)
     }
    }
    if(row===0||row===5){
     if(row===5&&n!==3){
      for(let j=0;j<3;j++){
       for(let i=0;i<30;i++){
        let x=i*11+25,y=75+j*24,h=7+(i*7+j*n)%11
        if((i*11+3*j)%7===4)continue
        rect(['#825438','#f1b458','#3c625d','#473049'][(i+n+j)%4],x,y-h,7,h)
        rect('#f7af67',x+2,y-h-4,3,5);rect('#fcd79966',x+.75,y-h+1,1.2,h-2)
        rect('#edcb97',x+1,y-h*.7,5,h*.45)
       }
       rect('#ffbc78',22,75+j*24,334,2)
      }
     }else if(n%2)art(192,48,86,92)
     else{
      rect('#97704a',84,48,207,88);rect('#142833',88,51,199,82)
      c.font='italic bold 24px Georgia';c.fillStyle='#f3e2c8';c.fillText('Coffee',108,80)
      for(let i=0;i<4;i++){
       rect('#cdbb99',110,90+i*10,84+sin(i*5)*20,2)
       rect('#cdbb99',239,90+i*10,21,2)
      }
     }
     for(let x of [75,298])bulb(x,41+n*4)
     rect('#221c28',0,151,384,93);rect('#edb185',0,148,384,5)
     for(let x=5;x<384;x+=10)rect('#5a3d39',x,155,3,73)
     for(let x of [75,237,329]){
      rect('#d1a374',x,139,12,9);rect('#fbd9b7',x,137,12,3)
     }
     c=f
     for(let x of (n===2?[85,180,310]:[54,135,243,320])){
      oval('#0c0e1c99',x,245,34,5)
      rect('#140f1e',x-3,172,6,72);oval('#161522',x,242,19,4)
      rect('#795044',x-13,211,26,3)
      rect('#1f1a26',x-20,169,40,10);rect('#9c614b',x-19,168,38,3)
     }
     c=wall
    }else if(row===1||row===4){
     rect(warm,80,21,224,3)
     glowAt(182,103,165,warm+'99')
     if(row===4){
      plant(64);if(n%2)plant(303)
      art(n%2?185:243,45,101,117)
      if(n%2===0){
       c=f
       for(let x of [150,309])rect('#211e26',x,216,6,30)
       rect('#984132',135,182,191,41)
       rect('#c37047',130,209,203,13)
       rect('#682d2d',225,183,3,24);c=wall
      }
     }
     else{
      for(let x of [100,253]){
       art(x,51,87,105)
       c=f
       rect('#1f2f3b',x-49,181,98,62);rect('#b6ccd1',x-50,178,100,4)
       rect('#344657',x-46,188,15,53)
       oval('#ba8f62',x,161,12,17);oval('#e1d8bd',x-6,154,4,6)
       c=wall
      }
     }
    }else if(row===2){
     rect('#281632',0,42,384,160)
     for(let i=0;i<23;i++){
      let h=26+31*(1+sin(i*.78+n))+19*cos(i*.33),x=i*16+8
      rect(i%4?'#f560a0':'#6cf5f0',x,150-h,6,h)
      glowAt(x,130-h/2,49,'#f65bc531')
     }
     rect('#121122',0,163,384,38);rect('#2ec6b9',0,163,384,3)
     c=f
     for(let x of [45,287]){
      rect('#1a1425',x,155,40,86)
      for(let y of [180,220]){oval('#393143',x+20,y,17,17);oval('#13151b',x+20,y,11,11)}
     }
     c=wall
    }else if(row===3){
     for(let x of [98,273]){
      glowAt(x,124,103,'#ffcc85bc')
      rect('#ffe9bf',x-15,19,30,6)
      c=f
      rect('#1b2030',x-52,198,104,44)
      rect('#82674c',x-52,198,104,3)
      rect('#342f3e',x-3,135,6,63)
      oval('#b79672',x,71,12,17)
      c.fillStyle=['#22344a','#d45656','#e8e0c5','#886853'][(n+(x===98?0:1))%4]
      c.beginPath()
      for(let [u,v] of [[0,92],[-11,85],[-30,94],[-38,128],[-25,132],[-19,111],[-13,131],[-32,169],[32,169],[13,131],[19,111],[25,132],[38,128],[30,94],[11,85]])c.lineTo(x+u,v)
      c.closePath();c.fill()
      rect('#3a253788',x-13,128,26,4)
      for(let u of [-16,-8,0,8,16])oval('#120d2c40',x+u,154,2,15,-u*.018)
      c=wall
     }
    }else if(row===6){
     glowAt(193,113,223,'#6c65cda2')
     let lp=(x,y,r)=>{
      oval('#171622',x,y,r,r)
      for(let k=1;k<7;k++)oval(k%2?'#292333':'#161423',x,y,r*(1-k*.086),r*(1-k*.086))
      oval('#ebaf70',x,y,r*.29,r*.29);oval('#141226',x,y,r*.057,r*.057)
      for(let f of [-1,1])oval('#e2d0fc28',x+f*r*.52,y-f*r*.36,r*.32,r*.075,-.62)
     }
     if(n===1||n===2){
      for(let j=0;j<2;j++)for(let i=0;i<3;i++){
       let x=i*112+31,y=j*75+40,idx=(j*3+i+n)%6
       lp(x+57,y+33,30)
       rect(['#994348','#486da7','#ce836c','#419797','#553449','#282135'][idx],x,y,63,63)
       rect('#150d2344',x,y+60,65,5)
       for(let k=0;k<8;k++)rect('#efe2aa88',x+6+k*7,y+24+11*sin(k*.81+n+j*7),4,6+6*cos(k+j+i))
       c.fillStyle='#fffaf5';c.font='bold 9px Arial'
       c.fillText(['MIRAGE','NOVA','VISTA','GLOW','LUNA','RIVIERA'][idx],x+6,y+53)
      }
      for(let y of [105,180]){
       rect('#14132a',15,y,350,6)
       rect('#ccc0fc',15,y,350,2)
      }
     }else{
      rect('#211735',28,39,325,132);lp(n===0?112:272,105,54)
      c.save();c.translate(n===0?262:123,111);c.rotate(-.18)
      c.font='italic bold 40px Georgia';c.shadowColor='#83fffd';c.shadowBlur=11
      c.textAlign='center';c.fillStyle='#a0fcff';c.fillText('Vinyl',0,0)
      c.restore()
      rect('#bc458c',29,172,323,4)
     }
     rect('#201f38',0,187,384,33)
     rect('#cca564',0,187,384,3)
     c=f
     for(let x of [74,241]){
      rect('#14212a',x-45,196,116,45)
      for(let i=0;i<10;i++)rect(i%3?'#978574':'#493c46',x-42+i*11,184+sin(i)*6,10,17)
      rect('#856859',x-48,197,122,5)
      rect('#577683',x-22,213,66,12)
     }
     c=wall
    }else{
     for(let i=30;i<202;i+=7)rect('#172232',0,i,384,5)
     rect('#85a1b3',29,24,121,2);if(n%2)plant(239+n*13)
    }
    rect('#16162688',0,0,384,11);rect('#0c1020',0,235,384,21)
    c.restore()
    f.restore()
   }
   c.restore()
   f.restore()
  }
 })
 const mat=new T.MeshStandardMaterial({map:texture(image),roughness:.184,metalness:.47,envMapIntensity:1.1})
 const furniture=texture(front)
 // In local metres, cast one ray through the glass. Intersect with a bounded
 // room, then sample the display layer only if it is in front of that hit.
 mat.customProgramCacheKey=()=>'arcades'
 mat.onBeforeCompile=s=>{
  s.uniforms.streetNight=skyU.night
  s.uniforms.furnitureMap={value:furniture}
  s.vertexShader='attribute vec2 showroom;varying vec3 arcadeRow;\n'+s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   arcadeRow=vec3(7.-showroom,.5*max(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz)));
  `)
  s.fragmentShader='varying vec3 arcadeRow;uniform float streetNight;uniform sampler2D furnitureMap;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`
    vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
    vec3 axis=inverseTransformDirection(normalize(vNormal),viewMatrix);
    vec2 ray=-vec2(dot(eye.xz,vec2(axis.z,-axis.x)),eye.y)/max(.07,dot(eye,axis));
    float bay=step(.5,vMapUv.x);
    float row=floor(mix(arcadeRow.x,arcadeRow.y,bay)+.5);
    vec2 room=vec2(arcadeRow.z,3.);
    vec2 entry=vec2(vMapUv.x*2.-bay,vMapUv.y)*room;
    vec2 edgeLength=mix(entry,room-entry,step(vec2(0.),ray));
    vec2 planeHit=edgeLength/max(abs(ray),vec2(.0001));
    float deep=1.86+.19*mod(row,3.);
    float travel=min(deep,min(planeHit.x,planeHit.y));
    vec2 hit=clamp(entry+ray*travel,vec2(0.),room);
    vec2 edgeDist=min(hit,room-hit);
    float rear=deep-travel;
    float side=max(0.,min(max(edgeDist.x,edgeDist.y),min(max(rear,edgeDist.x),max(rear,edgeDist.y))));
    float occlusion=.47+.53*smoothstep(0.,.48,side);
    vec2 storeUV=vec2((bay+clamp(hit.x/room.x,.008,.992))*.5,(row+clamp(.071+hit.y*.296,.04,.96))*.125);
    vec3 backdrop=texture2D(map,storeUV).rgb;
    vec3 bounce=textureLod(map,vec2(storeUV.x,(row+.57)*.125),6.5).rgb;
    vec3 spill=vec3(.026,.026,.03)+bounce*.54;
    vec2 timber=fract(vec2(hit.x,travel)*vec2(2.84,.773));
    float joins=min(timber.x,1.-timber.x);
    float joints=smoothstep(0.,.018,min(joins,.72*min(timber.y,1.-timber.y)));
    float pool=.5+.5*cos((hit.x-.32)*2.61);
    float inset=smoothstep(.0,.29,travel);
    vec3 panel=spill*(.29+.62*hit.y/3.)*(.76+.24*joints);
    panel+=vec3(.16,.097,.036)*step(.287,hit.y)*step(hit.y,.331);
    float floorAO=1.-.38*(1.-smoothstep(.0,.28,abs(travel-.76)));
    vec3 floorTile=spill*(.67+.24*pool)*(.78+.22*joints)*floorAO;
    float rail=(1.-smoothstep(.052,.079,abs(travel-.79)))*(.6+.4*pool);
    vec3 soffit=spill*.54+rail*mix(vec3(.78,.63,.42),spill,.29);
    vec3 lining=planeHit.x<planeHit.y?panel:(hit.y>1.5?soffit:floorTile);
    vec3 interior=mix(backdrop,lining,smoothstep(.0,.022,rear))*occlusion;
    vec2 propUV=(entry+ray*.76)/room;
    vec2 clipProp=clamp(propUV,vec2(.003,.03),vec2(.997,.97));
    vec4 props=texture2D(furnitureMap,vec2(.5*(bay+clipProp.x),.125*(row+clipProp.y)));
    interior=mix(interior,props.rgb,props.a*smoothstep(.75,.8,travel));
    float edge=abs(fract(vMapUv.x*8.+.5)-.5);
    float bars=smoothstep(.006,.017,edge);
    float paneEdge=clamp(min(min(vMapUv.y,1.-vMapUv.y)*3.,edge*room.x*.25)*6.,0.,1.);
    vec3 displayRGB=interior*mix(.08,1.,bars)*mix(.62,1.,paneEdge)*(.62+.38*inset);
    diffuseColor.rgb*=displayRGB+.012;
   `).replace('#include <emissivemap_fragment>',`
    float glassAngle=clamp(dot(eye,axis),0.,1.);
    totalEmissiveRadiance+=displayRGB*(.26+streetNight*.89)*(.52+.48*glassAngle);
   `)
 }
 return mat
}
const cityFacade=glazedRooms(),cityShop=displayWindows(),cityDoor=cityGlass.clone()
{
 // Etched transom graphics and dark graduated glass. Keep the trim and pulls
 // in the actual door geometry so the decal sits beneath their highlights.
 const panels=texture(canvas(1024,1024,c=>{
  for(let i=0;i<8;i++){
   c.save();c.translate(i%4*256,floor(i/4)*512)
   const tint=['#845645','#2f5568','#684456','#497065'][i%4]
   let grad=c.createLinearGradient(0,0,0,510)
   grad.addColorStop(0,'#181a2a');grad.addColorStop(.21,tint);grad.addColorStop(.73,'#152739');grad.addColorStop(1,'#131522')
   c.fillStyle=grad;c.fillRect(0,0,256,512)
   for(let u of [7,244]){c.fillStyle='#13162399';c.fillRect(u,0,4,512)}
   c.fillStyle='#fbe6bc66'
   for(let j=0;j<3;j++)c.fillRect(0,259+j*6,256,j===0?3:1)
   c.fillStyle='#eee8cf'
   if(i>=4){
    c.font='bold 10px Arial';c.textAlign='center';c.letterSpacing='2px'
    c.fillText(['BAY CITY','SOUTH COAST','EST. 1987','SUNSET BAY'][i%4],128,184)
    c.fillRect(88,158,80,1);c.fillRect(88,197,80,1)
   }else{
    let k=i%4
    if(k===0){
     c.beginPath();c.arc(128,183,25,PI,TAU);c.fill()
     for(let j=0;j<4;j++)c.fillRect(102+j*3,187+j*4,52-6*j,2)
    }else if(k===1){
     for(let j=0;j<3;j++){c.beginPath();c.ellipse(128+(j-1)*13,179,5,25,(j-1)*.5,0,TAU);c.fill()}
    }else if(k===2){
     c.save();c.translate(128,179);c.rotate(PI*.25);c.strokeStyle='#eee8cf';c.lineWidth=2
     for(let r of [12,18,23])c.strokeRect(-r,-r,2*r,2*r)
     c.restore()
    }else{
     c.beginPath();c.arc(128,179,26,0,TAU);c.fill();c.fillStyle='#162636'
     c.beginPath();c.arc(128,179,7,0,TAU);c.fill()
    }
   }
   c.restore()
  }
 }))
 cityDoor.color.set(0xffffff)
 cityDoor.map=panels
 cityDoor.emissiveMap=panels
 cityDoor.emissive.setScalar(.36)
 cityDoor.customProgramCacheKey=()=>'streetDoor'
 cityDoor.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   vec2 doorLoc=instanceMatrix[3].xz;
   float doorMid=floor(doorLoc.y*.25+.5)*4.;
   float decal=floor(4.*fract(.053165*doorLoc.x+.167*doorMid));
   float direction=sign(doorLoc.x-floor(doorLoc.x/88.+.5)*88.);
   vec2 cell=vec2(decal,step(0.,direction*(doorMid-doorLoc.y)));
   vMapUv=(cell+uv*.986+.007)*vec2(.25,.5);
   vEmissiveMapUv=vMapUv;
  `)
 }
 windows.push(cityDoor)
 // Only the batched city boxes use this finish. Reuse scanned cement detail
 // in metres so a relief streak does not span the height of an entire tower.
 const masonry=[wallStucco,cityStone]
 const stuccoFinish=lit(0xffffff).clone()
 for(let o of stat.children)if(o.geometry===cube&&o.material===lit(0xffffff))o.material=stuccoFinish
 masonry.push(stuccoFinish)
 for(let m of masonry){
  m.customProgramCacheKey=()=>'masonry'
  m.onBeforeCompile=s=>{
   s.uniforms.facadeGrain={value:wallStucco.map}
   s.vertexShader='varying vec4 wallSurface;\n'+s.vertexShader.replace('#include <uv_vertex>',`
    #include <uv_vertex>
    #ifdef USE_INSTANCING
     vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
     vec2 coords=abs(normal.y)>.5?p.xz:vec2(abs(normal.x)>.5?p.z:p.x,p.y);
     float area=length(instanceMatrix[1].xyz);
     wallSurface=vec4(coords,p.y,step(.4,area));
    #endif
   `)
   s.fragmentShader='varying vec4 wallSurface;uniform sampler2D facadeGrain;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 details=wallSurface.xy;
     float mineral=texture2D(facadeGrain,details*.461).g;
     float plinth=smoothstep(.13,.63,wallSurface.z);
     float cornice=1.-smoothstep(.18,.93,abs(wallSurface.z-3.81));
     float seam=abs(fract(details.y*1.31+.5)-.5);
     float joints=1.-smoothstep(.004,.011,seam);
     float relief=(.71+.52*min(.86,mineral))*(1.-.26*cornice)*(.62+.38*plinth);
     diffuseColor.rgb*=mix(.87+.25*mineral,relief*(1.-.19*joints),wallSurface.w);
    `)
  }
 }
}
seed=archSeed
for(const b of solids){
 if(b.round||b.h<9||b.w<9||b.d<9||b.h>110)continue;
 const x=b.x,z=b.z,w=b.w*2,d=b.d*2,h=b.h,tall=h>25;
 // Facade panels sit just outside the old wall; no new collision is introduced.
 box(cityDetail,cityFacade,x,h*.5+2,z,w+.12,h-4,d+.12,false);
 const setback=1+Math.floor(abs(x+z))%4
 if(tall){
 for(let j=0;j<setback;j++)box(cityDetail,cityFrame,x+(j-1.5)*2,h+2.45,z+2,1.35,3.45,1.4,false)
 if(h>45){
 cyl(cityDetail,cityFrame,x,h+5,z,.135,10.5,8,.45,false)
 ball(cityDetail,glow(0xff7353),x,h+10.3,z,.18,.18,.18,false)
 }}
 for(let u of [-1,1]){
 let rowY=4.42,rows=Math.max(1,Math.round((h-4)/3.35)),dy=(h-4)/rows
 if(!tall&&x>175)for(let j=1;j<rows;j++){
 let y=rowY+j*dy
 box(cityDetail,cityStone,x+u*(b.w+.42),y,z,.98,.14,d*.783,false)
 for(let a of [.27,1.03])box(cityDetail,cityFrame,x+u*(b.w+.89),y+a,z,.057,.054,d*.783,false)
 for(let a=-6;a<=6;a++)box(cityDetail,cityFrame,x+u*(b.w+.89),y+.55,z+a*d*.065,.043,1.03,.06,false)
 }
 }
 // Street-facing glazed shopfronts, recessed within the existing collision footprint.
 for(const side of [-1,1]){
  box(cityDetail,cityShop,x+side*(b.w+.035),1.85,z,.07,3,d*.79,false);
  box(cityDetail,cityShop,x,1.85,z+side*(b.d+.035),w*.79,3,.07,false);
  for(let j=-2;j<=2;j++){
   box(cityDetail,cityFrame,x+side*(b.w+.09),2,z+j*d*.1,.08,2.9,.095,false);
   box(cityDetail,cityFrame,x+j*w*.1,2,z+side*(b.d+.09),.095,2.9,.08,false);
  }
  box(cityDetail,cityStone,x+side*(b.w+.25),3.45,z,.52,.15,d*.83,false);
  box(cityDetail,cityStone,x,3.45,z+side*(b.d+.25),w*.83,.15,.52,false);
  box(cityDetail,cityLight,x+side*(b.w+.48),3.32,z,.035,.035,d*.77,false);
  box(cityDetail,cityLight,x,3.32,z+side*(b.d+.48),w*.77,.035,.035,false);
 }
 // Thin facade mullions and projecting slab edges give towers a readable rhythm.
 for(const s of [-1,1]){
  for(let j=-2;j<=2;j++){
   box(cityDetail,cityFrame,x+s*(b.w+.045),h*.5+2,z+j*d*.14,.09,h-4,.12,false);
   box(cityDetail,cityFrame,x+j*w*.14,h*.5+2,z+s*(b.d+.045),.12,h-4,.09,false);
  }
 }
 for(let y=8;y<h-1;y+=tall?8:6.8){
  for(const s of [-1,1]){
   box(cityDetail,cityStone,x+s*(b.w+.18),y,z,.36,.12,d*.95,false);
   box(cityDetail,cityStone,x,y,z+s*(b.d+.18),w*.95,.12,.36,false);
  }
 }
 // Recessed rooftop plant screens add skyline variety without changing collision.
 box(cityDetail,cityFrame,x,h+.62,z,w*.43,1.2,d*.32,false);
 box(cityDetail,cityStone,x,h+1.25,z,w*.46,.12,d*.35,false);
}
batch(cityDetail,false);
// Select the interior once per facade. The street corner behind the record
// marquee gets a dedicated display. Give the seafront hotel a planted lobby.
{
const displayLight=['#ffad60','#a1c9ff','#ff4689','#ffbc81','#9ef8de','#ff9457','#b08bee','#515a72']
const streetGlow=texture(canvas(1536,1536,c=>{
 c.fillStyle='#000';c.fillRect(0,0,1536,1536)
 c.translate(768,768);c.scale(2.25,2.25);c.globalCompositeOperation='lighter'
 function pool(x,z,w,d,col,k){
  c.save();c.translate(x,z);c.scale(w,d);c.globalAlpha=k
  const g=c.createRadialGradient(0,0,0,0,0,1)
  for(let [r,a] of [[0,'ff'],[.27,'bd'],[.55,'56'],[.8,'17'],[1,'00']])g.addColorStop(r,col+a)
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 const shops=cityDetail.children.find(o=>o.material===cityShop),types=[]
 let basis=new T.Matrix4()
 for(let k=0;k<shops.count;k++){
  shops.getMatrixAt(k,basis)
  const m=basis.elements,x=m[12],z=m[14],across=m[0]<1
  let a=across?x:z,b=across?z:x,dir=a<snap(a)?1:-1
  let style=floor(8*((x*.191+z*.317)%1+1))%8
  if(across&&z===-28&&x>100&&x<107)style=6
  if(across&&z===-28&&x>70&&x<75)style=0
  if(across&&z===-60&&x>68&&x<76)style=2
  if(across&&z===148&&x>244&&x<250)style=4
  if(!across&&x===236&&z>156&&z<164)style=0
  let pair=[5,4,6,1,0,2,6,7][style]
  if(k%3===1&&style!==6)pair=style
  types.push(style,pair)
  if(abs(snap(a)-a)>23)continue
  for(let i of [-1,1]){
   let u=a+dir*1.12,v=b+i*max(m[0],m[10])*.247
   let tint=displayLight[(across?-i:i)*dir<0?style:pair]
   if(across)pool(u,v,6.2,7.1,tint,.5)
   else pool(v,u,7.1,6.2,tint,.5)
  }
 }
 shops.geometry=shops.geometry.clone()
 shops.geometry.setAttribute('showroom',new T.InstancedBufferAttribute(new Float32Array(types),2))
 for(let s of signs){
  const {x,y,z}=s.position
  if(y<4||y>5)continue
  let color=s.material.map.image.getContext('2d').fillStyle
  if(!/^#[0-9a-f]{6}$/i.test(color))color='#ffbf8a'
  let dx=sin(s.rotation.y),dz=cos(s.rotation.y)
  pool(x+3.45*dx,z+3.45*dz,11,11,color,.54)
  pool(x+6.5*dx,z+6.5*dz,abs(dx)>.5?12:4,abs(dx)>.5?4:12,color,.24)
  pool(x+1.5*dx,z+1.5*dz,abs(dx)>.5?3:6,abs(dx)>.5?6:3,color,.24)
 }
 for(let b of solids){
  if(b.prop==='lamp')pool(b.x,b.z,9,10,'#ffd8ac',.34)
  if(b.prop==='post')pool(b.x,b.z,2.8,2.9,'#ffe0a9',.26)
 }
 pool(302,-108,22,10,'#ff3677',.5)
 pool(302,-117,23,11,'#ffd66c',.42)
 for(let x of [291,313])pool(x,-112,4,5,'#ffbd64',.56)
 pool(110,-105,16,13,'#ff3275',.5)
 pool(116,-102,12,10,'#3be3ff',.47)
}))
streetGlow.wrapS=streetGlow.wrapT=T.ClampToEdgeWrapping
streetGlow.anisotropy=1
// Chain the original wet asphalt and shoreline shaders. Supply one continuous
// irradiance field across the gutter instead of overlapping transparent quads.
for(let mat of [road,walk,sand]){
 let before=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.customProgramCacheKey=()=>key+'-streetGlow'
 mat.onBeforeCompile=function(s,r){
  before.call(this,s,r)
  s.uniforms.bayGlow={value:streetGlow}
  s.uniforms.lampTime=skyU.night
  s.uniforms.lampRain=skyU.rain
  s.fragmentShader='uniform sampler2D bayGlow;uniform float lampTime,lampRain;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   vec2 pavement=(cameraPosition-inverseTransformDirection(normalize(vViewPosition),viewMatrix)*length(vViewPosition)).xz;
   vec3 lightField=texture2D(bayGlow,vec2(.5)+vec2(1.,-1.)*pavement*(2.25/1536.)).rgb;
   totalEmissiveRadiance+=lightField*(diffuseColor.rgb+.108)*lampTime*(1.54+.66*lampRain);
  `)
 }
}
// Approximate the opposing glass wall at a street's width, with reflected
// rooms shifting relative to the display as the camera moves past the glass.
for(let mat of [cityShop,cityGlass,cityFacade,cityDoor]){
 const before=mat.onBeforeCompile,key=mat.customProgramCacheKey()
 mat.customProgramCacheKey=()=>key+'-streetReflection'
 mat.onBeforeCompile=function(s,r){
  before.call(this,s,r)
  s.uniforms.roomGlow={value:cityFacade.emissiveMap}
  s.uniforms.roomTime=skyU.night
  s.fragmentShader='uniform sampler2D roomGlow;uniform float roomTime;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 lookDir=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
   vec3 faceDir=inverseTransformDirection(normal,viewMatrix);
   float frontal=max(.15,dot(lookDir,faceDir));
   vec3 farBank=cameraPosition-lookDir*length(vViewPosition)+reflect(-lookDir,faceDir)*(26./frontal);
   vec2 mirrored=vec2(dot(farBank.xz,vec2(faceDir.z,-faceDir.x)),farBank.y);
   vec3 lightsAcross=texture2D(roomGlow,mirrored*vec2(.0397,.0373)).rgb;
   outgoingLight+=lightsAcross*smoothstep(0.,6.,farBank.y)*(1.-smoothstep(34.,65.,farBank.y))*(.014+.14*roomTime)*(1.-.79*frontal);
   #include <opaque_fragment>
  `)
 }
}
}

// Street furniture shares the existing lamp, railing and building footprints.
// Wayfinding masts stay on the curb side, outside both lanes and palm rows.
{
 const coast=group(),steel=0x33414b,brass=0xb08454,cream=0xeedbc1,blue=0x28626c
 const amber=glow(0xffdc8d),ice=glow(0x78f5e3),rose=glow(0xff759b)
 function part(kind,c,x,y,z,w,h,d){
  prop(kind,x,z,w,d,y+h/2,false,y-h/2)
  return box(coast,c,x,y,z,w,h,d,false)
 }
 function post(kind,c,x,z,a,b,r){
  prop(kind,x,z,2*r,2*r,b,true,a)
  cyl(coast,c,x,(a+b)/2,z,r,b-a,10,1,false)
 }
 // A flush paver inlay leaves the cross streets open all the way to the beach.
 const inlay=planeGeo.clone(),uv=inlay.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*8.34/70,uv.getY(i)*77.8/70)
 for(let z=-220;z<264;z+=88){
  mesh(coast,inlay,walk,277.1,.016,z,8.34,77.8,1,false).rotation.x=-PI/2
  for(let [x,c,w] of [[273.06,cream,.25],[273.24,steel,.065],[275.32,0x915c46,.085],[280.18,0x915c46,.12]]){
   plane(coast,c,x,.021,z,w,77.8)
  }
 }
 const grate=painted(canvas(128,256,c=>{
  c.fillStyle='#5d5953';c.fillRect(0,0,128,256)
  for(let i=0;i<12;i++)for(let x of [7,68]){
   c.fillStyle='#847e72';c.fillRect(x,9+i*20,53,15)
   c.fillStyle='#171e24';c.fillRect(x,9+i*20,53,12)
  }
 }))
 for(let x of [0,88,264])for(let z=-220;z<264;z+=88)for(let d of [-1,1]){
  plane(coast,grate,x+8.62*d,.017,z+31*d,.42,.93)
  plane(coast,grate,x+8.62*d,.017,z-12*d,.42,.93)
 }
 // Reflected edge markers set into the asphalt.
 for(let x of [-88,0,88,176,264])for(let z=-220;z<264;z+=88){
  for(let i=-3;i<=3;i++){
   plane(coast,0x433f3a,x,.017,z+9*i,.168,.26)
   plane(coast,amber,x,.024,z+9*i,.121,.119)
  }
 }
 const festival=new T.MeshBasicMaterial({map:texture(canvas(256,640,c=>{
  let fade=c.createLinearGradient(0,0,0,640)
  fade.addColorStop(0,'#651e54');fade.addColorStop(.56,'#dc435d');fade.addColorStop(1,'#ee9c55')
  c.fillStyle=fade;c.fillRect(0,0,256,640)
  c.fillStyle='#ffe095';c.beginPath();c.arc(128,399,112,0,TAU);c.fill()
  for(let i=0;i<14;i++){
   c.fillStyle=i<6?'#ed6151':'#1b4c60';c.fillRect(0,394+i*18,256,3+i*1.36)
  }
  c.fillStyle='#fff4d8';c.font='italic 900 114px Arial';c.textAlign='center'
  c.fillText('BAY',121,154,222);c.font='italic 900 88px Arial';c.fillText('87',125,238)
  c.fillRect(25,47,206,4)
 }))})
 // Forked lamp arms, brass collars and festival pennants above pedestrian height.
 for(let b of solids.filter(b=>b.prop==='lamp'&&(b.x===274||b.x===254||abs(b.x)<100))){
  let {x,z}=b,dir=b.x>snap(x)?-1:1
  post('plinth',steel,x,z,0,.64,.16)
  post('plinth',steel,x,z,0,.19,.216)
  post('collar',brass,x,z,.62,.69,.165)
  post('collar',steel,x,z,7.32,7.55,.14)
  part('hood',steel,x+dir*1.93,7.416,z,1.09,.155,.508)
  part('hood',0x525d63,x+dir*1.93,7.523,z,.74,.08,.362)
  for(let i=0;i<4;i++){
   let at=t=>V(x+dir*t*1.51,6.43+t*.91,z)
   let a=at(i/4),q=at((i+1)/4)
   beam(coast,steel,a,q,.09,.09,false)
   prop('brace',(a.x+q.x)/2,z,.403,.09,q.y+.04,false,a.y-.04)
  }
  if(x!==274)continue
  for(let y of [3.4,5.82])part('pennant',brass,x-.52,y,z,1.24,.055,.075)
  for(let sign of [1,-1])plane(coast,festival,x-.593,4.61,z+.006*sign,.958,2.407,0).rotation.y=sign===1?0:PI
  prop('pennant',x-.593,z,.958,.024,5.81,false,3.41)
 }
 for(let {x,z} of solids.filter(b=>b.prop==='post')){
  post('postCap',steel,x,z,1.2,1.261,.189)
  post('postCap',amber,x,z,1.261,1.307,.146)
  post('postCap',steel,x,z,1.307,1.355,.161)
 }
 // Roadside guidance over the western lanes. Brackets and reflectors on both sides.
 const plates=new Map()
 function wayfinder(x,z,label){
  post('mast',steel,x,z,0,7.45,.127)
  post('mast',steel,x,z,.13,1.09,.23)
  post('collar',brass,x,z,1.03,1.18,.25)
  part('gantry',steel,x+4.21,7.09,z,8.59,.155,.174)
  part('gantry',steel,x+2.46,6.77,z,4.95,.116,.132)
  part('streetSign',0x505d61,x+5.69,6.32,z+.16,5.23,1.37,.154)
  for(let u of [3.55,5.69,7.83]){
   part('brace',steel,x+u,6.38,z,.115,1.52,.182)
   part('lamp',steel,x+u,7.073,z+.253,.19,.141,.63)
   part('lamp',amber,x+u,6.992,z+.414,.155,.036,.21)
  }
  let face=cached(plates,label,()=>new T.MeshBasicMaterial({map:texture(canvas(640,168,c=>{
   c.fillStyle='#135649';c.fillRect(0,0,640,168)
   c.strokeStyle='#ecedcf';c.lineWidth=5;c.beginPath();c.roundRect(9,9,622,150,12);c.stroke()
   c.fillStyle=c.strokeStyle;c.font='bold 89px Arial';c.textBaseline='middle'
   c.fillText(label,137,91,460)
   c.lineWidth=13;c.beginPath();c.moveTo(117,84);c.lineTo(47,84);c.moveTo(79,50);c.lineTo(45,84);c.lineTo(79,118);c.stroke()
  }))}))
  plane(coast,face,x+5.69,6.32,z+.244,5.22,1.36,0)
 }
 wayfinder(254,164.7,'Downtown')
 wayfinder(254,-99.3,'West Port')
 wayfinder(78,-99.3,'West Port')
 wayfinder(-10,76.7,'West Park')
 // A stepped oceanfront hotel and smaller attached fins on selected towers.
 function blade(label,ink){
  return new T.MeshBasicMaterial({map:texture(canvas(256,1024,c=>{
  c.fillStyle='#203042';c.fillRect(0,0,256,1024)
  c.shadowColor=ink;c.shadowBlur=27;c.fillStyle=ink
  c.textAlign='center';c.textBaseline='middle';c.font='900 166px Arial'
  for(let i=0;i<label.length;i++)c.fillText(label[i],128,12+(i+.5)*1000/label.length)
  }))})
 }
 const hotel=blade('HOTEL','#ffada6'),cinema=blade('CINEMA','#ffd581')
 const records=new T.MeshBasicMaterial({map:texture(canvas(512,512,c=>{
  c.fillStyle='#1e1b32';c.fillRect(0,0,512,512)
  for(let r=219;r>68;r-=13){
   c.strokeStyle=r===219?'#ff8aa9':'#4c4366';c.lineWidth=r===219?12:4
   c.beginPath();c.arc(256,256,r,0,TAU);c.stroke()
  }
  c.save();c.translate(256,256);c.rotate(-.23)
  c.font='italic bold 105px Georgia';c.textAlign='center'
  c.shadowBlur=28;c.shadowColor='#38d5e9';c.fillStyle='#adfff2';c.fillText('Vinyl',0,26)
  c.restore()
 }))})
 for(let b of solids.filter(b=>!b.prop&&b.w>9&&b.d>9)){
  const {x,z,w,d,h}=b,front=z+d,side=x>snap(x)?-1:1
  let resort=x===236&&(z===148||z===-60||z===-236)
  if(resort){
   let u=x+w*(z===148?.41:-.35),v=z+d-3.79
   let rim=z===148?ice:z===-60?rose:amber
   let tiers=z===148?3:z===-60?2:1
   for(let [y,width,depth] of [[0,11,7.24],[2.55,8.2,6.14],[5.1,5.48,5.02]].slice(0,tiers)){
    part('penthouse',cream,u,h+y+1.28,v,width,2.56,depth)
    part('penthouse',cityGlass,u,h+y+1.17,v,width+.07,1.36,depth+.07)
    part('cornice',cream,u,h+y+2.326,v,width+.56,.27,depth+.56)
    part('cornice',rim,u,h+y+2.154,v,width+.585,.092,depth+.585)
   }
   for(let j=-3;j<=3;j++){
    let y=max(20.65,h+tiers*2.8)-abs(j)*1.237
    let a=u+j*.538
    part('fin',cream,a,(y+5.85)/2,front+.36,.42,y-5.85,1.82)
    part('fin',rim,a,(y+6.16)/2,front+1.293,.101,y-6.16,.063)
   }
   part('hotel',brass,u,12.46,front+1.513,2.74,10.82,.44)
   plane(coast,hotel,u,12.46,front+1.741,2.592,10.66,0)
   for(let j of [-1,1])part('hotel',rose,u+j*1.393,12.46,front+1.692,.069,10.56,.113)
  }
  if(h>42&&abs(x)<145){
   // One cinema blade or record sign per block, seen from either direction.
   let theatre=(x===60&&z===-60)||(x===-116&&z===-148)
   let vinyl=(x===116&&z===-28)||(x===-28&&z===-204)
   if(theatre||vinyl){
    let a=x+side*(w+1.92),height=theatre?9.46:2.72,y=(theatre?16.35:6.89)+height/2
    for(let v of [-1,1]){
     part('bracket',steel,x+side*(w+.394),y+v*height*.33,z,.81,.15,.166)
     part('trim',theatre?rose:ice,a+v*1.24,y,z,.091,height,.145)
     plane(coast,theatre?cinema:records,a,y,z+v*.249,2.39,height-.16,0).rotation.y=v===1?0:PI
    }
    part('marquee',brass,a,y,z,2.44,height,.46)
   }
   let n=round(h)%3,trim=[brass,cream,blue][n]
   for(let i=0;i<3;i++){
    let a=x+side*(w+.263),v=z+d*(.74-i*.049)
    let top=h+(2-i)*1.49
    part('fin',trim,a,(top+6)/2,v,.78-i*.118,top-6,.315)
    if(!i)part('fin',n===2?ice:amber,a+side*.411,(top+6.318)/2,v,.061,top-6.318,.083)
   }
  }
  // Flush metal-framed entrance replacing the continuous display glass at centre.
  if(x< -145||x>150&&x<200)continue
  let a=x+side*(w+.2)
  prop('door',a+.05*side,z,.302,3.48,3.225,false,.135)
  box(coast,0x202c36,a,1.68,z,.186,3.09,3.48,false)
  for(let s of [-1,1]){
   box(coast,cityDoor,a+side*.111,1.617,z+s*.789,.074,2.824,1.466,false)
   box(coast,brass,a+side*.164,1.413,z+s*.151,.058,.768,.062,false)
   box(coast,brass,a+side*.129,1.682,z+s*1.621,.096,3.078,.109,false)
   box(coast,steel,a+side*.165,.304,z+s*.789,.026,.183,1.466,false)
   box(coast,cream,a+side*.162,2.566,z+s*.789,.017,.023,1.466,false)
  }
  box(coast,amber,a+side*.143,3.142,z,.076,.064,3.118,false)
  plane(coast,shadowMat,a+side*.08,.143,z,1.061,4.296)
 }
 for(let b of solids.filter(b=>b.prop==='seat'||b.prop==='plinth'&&b.h===.19)){
  if(b.prop==='seat')plane(coast,shadowMat,b.x,.024,b.z,1.29,3.92)
  else plane(coast,shadowMat,b.x,b.x===274?.024:.143,b.z,1.11,1.11)
 }
 // Lamp covers and anchor plates fit the existing wheel plinths.
 for(let x of [291,313]){
  plane(coast,shadowMat,x,.004,-112,3.51,3.18)
  for(let s of [-1,1]){
   let z=-112+s*.597
   part('plate',steel,x,.277,z,1.24,.381,.056)
   for(let i=-4;i<=4;i++)part('vent',i%2?brass:cream,x+i*.123,.284,z+s*.041,.057,.222,.043)
   part('plate',brass,x+s*.55,.629,-112,.189,.047,.918)
   for(let k of [-1,1])post('bolt',steel,x+s*.55,-112+k*.343,.65,.708,.064)
  }
 }
 batch(coast,false)
 indexCityBatches(stat,harbor,cityDetail,coast)

 // Replace the individual world-aimed spokes with two batched trusses in the
 // hub's own XY plane. Give the suspended cabins clearance between the rims.
 for(let o of [...wheel.children]){
  if(o.geometry===cube)wheel.remove(o)
  if(o.geometry?.type==='TorusGeometry')o.position.z=Math.sign(o.position.z)*1.69
 }
 const rim=new T.Group()
 // Project the rotary axle beyond the original fixed A-frame so the descending
 // cabins can pass it. The struts and their ground contacts remain unchanged.
 wheel.position.z=-109.54
 cyl(rim,steel,0,0,-2.31,.843,1.47,24,1,false).rotation.x=PI/2
 cyl(rim,brass,0,0,-2.536,1.161,.417,24,1,false).rotation.x=PI/2
 const radial=(step,r,z)=>V(r*cos(TAU*step/16),r*sin(TAU*step/16),z)
 for(let i=0;i<16;i++){
  for(let s of [-1,1]){
   let outer=radial(i,18,1.69*s),inner=radial(i+.5,15.68,1.69*s)
   beam(rim,cream,outer,inner,.125,.125,false)
   beam(rim,cream,inner,radial(i+1,18,1.69*s),.125,.125,false)
   beam(rim,s>0?amber:rose,inner,radial(i+1.5,15.68,1.69*s),.123,.123,false)
   beam(rim,cream,radial(i,1.72,1.62*s),outer,.148,.148,false)
   beam(rim,steel,radial(i,1.72,1.62*s),inner,.075,.075,false)
   for(let j=0;j<6;j++){
    let p=radial(i+j/6,18,1.925*s)
    box(rim,j%2?amber:ice,p.x,p.y,p.z,.207,.207,.211,false)
   }
   beam(rim,amber,radial(i,.43,1.96*s),radial(i,1.49,1.96*s),.111,.122,false)
  }
  beam(rim,steel,radial(i,18,-1.7),radial(i,18,1.7),.29,.29,false)
 }
 for(let s of [-1,1])cyl(rim,blue,0,0,1.922*s,1.69,.057,24,1,false).rotation.x=PI/2
 batch(rim,false)
 wheel.add(rim)
 // Shared enamel pods. Rounded sections follow the window gaskets and roof.
 // Reuse each cabin's three mesh slots and original pivot counter-rotation.
 const section=(profile,paint)=>marinePatch(28,profile.length-1,(u,v)=>{
  let [y,r]=profile[round(v*(profile.length-1))]
  let curve=t=>Math.sign(t)*pow(abs(t),.64)
  return [1.11*r*curve(cos(TAU*u)),y,-1.322*r*curve(sin(TAU*u))]
 },paint)
 const hull=section([[-1.895,0],[-1.895,.63],[-1.846,.748],[-1.694,.865],[-1.291,.986],[-1.192,1],[-1.092,.996],[-1.05,.945]])
 const glazing=section([[-1.09,.94],[-1.016,.974],[-.312,.956],[-.195,.923]])
 const frame=new T.Group()
 function moulding(color,profile){mesh(frame,section(profile),color,0,0,0)}
 moulding(0xe7debb,[[-.242,.945],[-.206,1],[-.107,1.012],[-.018,.96],[.083,.73],[.116,0]])
 moulding(0x253744,[[-1.895,0],[-1.9,.654],[-1.826,.787],[-1.772,.811]])
 moulding(cream,[[-1.161,.997],[-1.15,1.018],[-1.062,1.019],[-1.042,.978]])
 moulding(0x415359,[[-1.318,.981],[-1.287,1],[-1.234,1.006],[-1.21,.995]])
 moulding(0xffeaba,[[-.301,.96],[-.285,1.014],[-.225,1.014],[-.205,.993]])
 for(let s of [-1,1]){
  for(let a of [-1,1]){
   beam(frame,cream,V(a*.764,-1.092,s*1.157),V(a*.729,-.213,s*1.127),.097,.085)
   beam(frame,cream,V(a*.385,-1.09,s*1.287),V(a*.363,-.224,s*1.248),.057,.06)
   box(frame,steel,a*.277,-1.894,s*.471,.45,.021,.099)
  }
  box(frame,cream,s*1.062,-.64,0,.057,.902,.089)
  cyl(frame,brass,0,.017,s*1.286,.185,.244,14).rotation.x=PI/2
  cyl(frame,steel,0,.017,s*1.425,.113,.07,12).rotation.x=PI/2
  box(frame,brass,0,-1.096,1.338*s,.614,.116,.062)
 }
 const frameGeo=weldYacht(frame)
 const finish=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.31,metalness:.37,envMapIntensity:1.32})
 finish.customProgramCacheKey=()=>'pod-light'
 finish.onBeforeCompile=s=>{
  s.uniforms.podNight=skyU.night
  s.fragmentShader='uniform float podNight;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
    totalEmissiveRadiance+=smoothstep(.93,.99,vColor.r)*vec3(1.,.58,.18)*(.35+podNight*2.);
   `)
 }
 const enamel=[0xc85949,0x216f86,0xe9a455,0xc8758d,0x52aba0].map(color=>
  new T.MeshStandardMaterial({color,roughness:.28,metalness:.24,envMapIntensity:1.25}))
 const panes=[0xfcb65a,0x53959b,0xf78354].map(emissive=>{
  let m=new T.MeshStandardMaterial({color:0x253641,roughness:.162,metalness:.56,envMapIntensity:1.21,emissive:hex(emissive).multiplyScalar(.41)})
  windows.push(m)
  return m
 })
 for(let [i,cabin] of cabins.entries()){
  let [body,panel,roof]=cabin.children
  body.geometry=hull;body.material=enamel[i%enamel.length]
  panel.geometry=glazing;panel.material=panes[i%panes.length]
  roof.geometry=frameGeo;roof.material=finish
  for(let o of [body,panel,roof]){
   o.scale.setScalar(1)
   o.position.set(0,0,0)
  }
 }
}


// Indexed Blender surfaces. Reflect the passenger side once during loading.
await bayBoot.paint('组装车辆与街道',84,'正在创建城市模型。')
const coupeAsset=(()=>{
 const bytes=bayAsset.coupe,view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 let offset=0
 return Array.from({length:21},(_,k)=>{
  const copies=k===6||k===7?1:2,n=view.getUint32(offset,true),count=view.getUint32(offset+4,true)
  offset+=8
  const geometry=new T.BufferGeometry(),position=new Float32Array(3*n*copies),normal=new Float32Array(position.length),color=new Float32Array(position.length),ids=new Uint16Array(count*copies)
  let rgb=new T.Color()
  for(let i=0;i<n;i++,offset+=12){
   rgb.setRGB(bytes[offset+9]/255,bytes[offset+10]/255,bytes[offset+11]/255,T.SRGBColorSpace)
   for(let s=0;s<copies;s++){
    const p=(s*n+i)*3
    for(let j=0;j<3;j++){
     const flip=s===1&&j===0?-1:1
     position[p+j]=view.getInt16(offset+j*2,true)*flip/12000
     normal[p+j]=view.getInt8(offset+6+j)*flip/127
    }
    rgb.toArray(color,p)
   }
  }
  for(let j=0;j<count;j++,offset+=2){
   ids[j]=view.getUint16(offset,true)
   if(copies>1)ids[2*count-1-j]=ids[j]+n
  }
  geometry.setAttribute('position',new T.BufferAttribute(position,3))
  geometry.setAttribute('normal',new T.BufferAttribute(normal,3))
  geometry.setAttribute('color',new T.BufferAttribute(color,3))
  geometry.setIndex(new T.BufferAttribute(ids,1))
  return geometry
 })
})()
const gtMaterials=(()=>{
 let surface=(metalness,roughness,envMapIntensity=1,color=0xffffff)=>new T.MeshStandardMaterial({color,metalness,roughness,envMapIntensity,side:T.DoubleSide,vertexColors:true})
 let trim=surface(.26,.453,.24),alloy=surface(.79,.249,1.25),glass=surface(.53,.11,.57,0x15232d),wheel=surface(.46,.396,.53)
 // Vary gloss by surface finish within the wheel batch.
 wheel.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor = mix(0.85,0.225,smoothstep(.014,.22,diffuseColor.r));')
 }
 let plateTex=texture(canvas(512,176,(ctx,w,h)=>{
  ctx.fillStyle='#d6d4c7';ctx.fillRect(0,0,w,h)
  ctx.strokeStyle='#454755';ctx.lineWidth=8;ctx.strokeRect(6,6,w-12,h-12)
  ctx.fillStyle='#972127';ctx.textAlign='center';ctx.font='italic 900 30px Georgia';ctx.fillText('Sunset  Bay',256,39)
  ctx.fillStyle='#152036';ctx.font='900 120px Arial';ctx.fillText('BAY 87',256,145)
  for(let x of [87,425])for(let y of [24,155]){ctx.beginPath();ctx.arc(x,y,6,0,TAU);ctx.fill()}
 }))
 let plate=new T.MeshStandardMaterial({map:plateTex,roughness:.44,metalness:.17,emissive:0x382610,emissiveMap:plateTex})
 let led=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
 let shadow=new T.MeshBasicMaterial({color:0x010209,transparent:true,depthWrite:false,map:texture(canvas(192,320,(ctx,w,h)=>{
  let tex=ctx.createImageData(w,h)
  for(let i=0;i<w*h;i++){
   let x=abs((i%w+.5)/w-.5)*3.5,z=abs((floor(i/w)+.5)/h-.5)*6.25
   let edge=hypot(max(0,x-.76),max(0,z-1.847))
   let wheel=(x-.933)**2/.073+(z-1.424)**2/.118
   tex.data.set([255,255,255,round(255*min(.99,.873*Math.exp(-3.9*edge*edge)+.458*Math.exp(-wheel)))],i*4)
  }
  ctx.putImageData(tex,0,0)
 }))})
 let patrol=new T.MeshStandardMaterial({map:texture(canvas(512,160,(c,w,h)=>{
  c.fillStyle='#152435';c.fillRect(0,0,w,h)
  c.fillStyle='#efc278';c.fillRect(0,12,w,5);c.fillRect(0,h-17,w,5)
  c.fillStyle='#f4f8ff';c.textAlign='center';c.font='italic 900 91px Arial';c.fillText('POLICE',w/2,99)
  c.fillStyle='#efc278';c.font='bold 23px Arial';c.fillText('S U N S E T    B A Y',w/2,131)
 })),roughness:.375})
 return {trim,glass,alloy,wheel,plate,led,shadow,patrol}
})()
function assembleGT(body,type,paint,brake,tyres,r,police,lights,panels){
 const m=gtMaterials
 Object.assign(paint,{metalness:.54,roughness:.216,clearcoat:1,clearcoatRoughness:.094,envMapIntensity:1.15,side:T.DoubleSide})
 Object.assign(brake,{vertexColors:true,side:T.DoubleSide,toneMapped:false})
 let materials=[paint,m.trim,m.glass,m.alloy,brake,m.led]
 if(type===3)materials[8]=m.trim
 const start=[0,9,15,0][type]
 materials.forEach((material,i)=>{
  const surface=mesh(body,coupeAsset[start+i],material,0,0,0,1,1,1,i===0||i===2)
  if(i===0)panels.paint.push(surface)
  if(i===1)panels.trim.push(surface)
  if(i===2)panels.glass.push(surface)
  if(i===4||i===5){surface.userData.carLampEnd=i===4?2:0;panels.lamps[i===4?2:0].push(surface)}
 })
 plane(body,m.plate,0,[.437,.488,.612,.437][type],2.349,.436,.15,0)
 if(police){
  box(body,0x10161e,0,1.589,0,1.198,.105,.213)
  for(let s of [-1,1]){
   let mLamp=new T.MeshBasicMaterial({color:s>0?0x107cff:0xff1744,toneMapped:false})
   box(body,mLamp,s*.367,1.671,0,.459,.084,.207)
   let flare=halo(body,mLamp.color,s*.372,1.72,0,3.6,.86)
   flare.userData.m=mLamp;lights.push(flare)
   let decal=plane(body,m.patrol,s*.987,.552,-.034,1.168,.294,0)
   decal.rotation.y=s*PI/2
  }
 }
 const radiusScale=r/.357
 for(let s of [-1,1])for(let z of [-1.415,1.426]){
  let t=group(body,s*(z>0?.919:.898),r,z),spin=group(t)
  tyres.push({t,spin,front:z<0})
  mesh(spin,coupeAsset[6],m.wheel,0,0,0,s,radiusScale,radiusScale,true)
  mesh(t,coupeAsset[7],m.trim,0,0,0,s,radiusScale,radiusScale,false)
 }
}
// Every vehicle uses this same indexed body, glass and wheel kit at every distance.
for(let g of coupeAsset||[]){g.computeBoundingBox();g.computeBoundingSphere()}

const paints=[0xe2204d,0xffaa13,0x0bdcc0,0x7244f9,0xd4efff,0x202138,0xff5b19,0xef399b]
const specs=[
 {name:'彗星 GT',en:'COMET  •  GT',top:52,acc:18,grip:7.3,turn:1.85,dirt:.61,brake:28,armor:0,trait:'均衡街跑'},
 {name:'游隼 S',en:'FALCON  •  S',top:68,acc:26,grip:12.4,turn:2.46,dirt:.74,brake:40,armor:.12,trait:'弯道专家'},
 {name:'沙丘 4×4',en:'DUNE  •  4×4',top:71,acc:27,grip:11.7,turn:2.08,dirt:1,brake:42,armor:.48,trait:'全地形重装'},
 {name:'蝰蛇 RS',en:'VIPER  •  RS',top:83,acc:34,grip:10.5,turn:2.15,dirt:.72,brake:47,armor:.18,trait:'极速旗舰'}]
const chrome=0xbec6d1,black=0x101123,rubber=0x141420
const env=texture(canvas(512,256,(c,w,h)=>{
 let g=c.createLinearGradient(0,0,0,h)
 for(let [t,b] of [[0,'#725adf'],[.34,'#f9e7fe'],[.43,'#ffd294'],[.5,'#a56e90'],[.52,'#222135'],[1,'#15152f']])g.addColorStop(t,b)
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<w;i+=8){c.fillStyle=pick(['#42325e','#221b40','#30203d']);c.fillRect(i,rand(91,129),8,53)}
}));env.mapping=T.EquirectangularReflectionMapping
const glass=new T.MeshPhongMaterial({color:0x12152e,envMap:env,combine:T.MixOperation,reflectivity:.43,shininess:70})
function shell(p,c,rows){
 let pts=[],ids=[]
 for(let [z,w,y,b,cut=.12] of rows){
 let base=pts.length/3
 for(let [x,h] of [[-w+.07,b],[-w,b+.07],[-w,y-.1],[-w+cut,y],[w-cut,y],[w,y-.1],[w,b+.07],[w-.07,b]])pts.push(x,h,z)
 if(base)for(let j=0;j<8;j++){let i=base+j,k=base+(j+1)%8;ids.push(i-8,k,k-8,k,i-8,i)}
 }
 let n=pts.length/3-8
 for(let j=1;j<7;j++)ids.push(0,j,j+1,n,n+j+1,n+j)
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ids);g.computeVertexNormals();return mesh(p,g,c,0,0,0)
}
function makeCar(type,color,police=false){
 let root=group(),body=group(root),g=group(body),suv=type===2,fast=type===0||type===3,r=suv?.436:.357,hood=suv?1.15:fast?.82:.94,top=suv?1.86:fast?1.26:1.51
 let paint=new T.MeshPhysicalMaterial({color,metalness:.62,roughness:.23,clearcoat:1,clearcoatRoughness:.12,envMapIntensity:1.15})
 let tyres=[],brake=new T.MeshBasicMaterial({color:0xf52a40}),lights=[]
 let panels={lamps:[[],[],[],[]],bumpers:[],paint:[],glass:[],trim:[]}
 if(typeof gtMaterials!=='undefined')plane(root,gtMaterials.shadow,0,.027,0,3.50,6.25)
 else plane(root,shadowMat,0,.032,0,3.65,6.8)
 if(typeof coupeAsset!=='undefined'&&coupeAsset){
  assembleGT(body,type,paint,brake,tyres,r,police,lights,panels)
 }else{
 shell(g,paint,[[-2.34,.79,hood-.24,.25],[-2.2,.91,hood-.16,.21],[-1.77,1.01,hood-.045,.2],[-1.3,1.04,hood-.01,.2],[-.9,1.04,hood,.2],[0,1.01,hood-.035,.2],[.7,1,hood,.2],[1.58,1.06,hood+.06,.2],[2.05,1.03,hood+.025,.2],[2.26,.91,hood-.04,.24]])
 shell(g,glass,[[-1.13,.93,hood+.08,hood-.06],[-.33,.862,top-.02,hood-.08],[suv?1.65:.72,.847,top-.025,hood-.08],[suv?2.07:1.61,.92,hood+.05,hood-.075]])
 box(g,paint,0,top,suv?.68:.196,1.535,.065,suv?2.14:1.14)
 panels.bumpers.push(box(body,black,0,.24,-2.32,1.92,.14,.16),box(body,black,0,.27,2.23,1.94,.19,.19))
 box(g,black,0,.425,-2.341,1.45,.205,.035);box(g,black,0,hood-.16,2.265,1.86,.245,.06)
 box(g,0xfff4dc,0,.435,2.296,.47,.172,.028);let plate=sign(body,police?'SBPD':'BAY  87',0,.435,2.316,.44,.151,0,'#18142e','#ffeabf')
 box(g,chrome,0,hood-.157,2.313,.123,.086,.012).rotation.z=PI/4
 for(let s of [-1,1]){
 box(g,black,s*.74,.41,2.301,.461,.112,.015)
 panels.lamps[s>0?3:2].push(box(body,glow(0xd4043f),s*.845,.416,2.316,.16,.031,.012))
 box(g,black,s*.443,.197,2.26,.036,.13,.31)
 box(g,black,s*.276,.197,2.26,.036,.13,.31)
 box(g,chrome,s*1.022,.43,0,.018,.022,2.31)
 box(g,black,s*1.023,hood-.07,-.02,.015,.035,2.51)
 box(g,black,s*.78,top+.015,.18,.024,.023,1.068)
 if(fast&&s===1){
 for(let j=1;j<9;j++){
 let u=j/10;box(g,black,0,top-.005-u*(top-hood-.07),.735+u*.898,1.56+u*.111,.017,.018,false)
 }
 }
 }
 for(let s of [-1,1]){
 let head=panels.lamps[s>0?1:0],tail=panels.lamps[s>0?3:2]
 let strut=(x,y,z,X,Y,Z,w,c=paint)=>beam(g,c,V(s*x,y,z),V(s*X,Y,Z),w)
 strut(.887,hood,-1.12,.788,top,-.35,.073)
 strut(.9,hood,.5,.825,top,.47,.098,black)
 strut(.906,hood,suv?2.02:1.64,.8,top,suv?1.65:.72,.142)
 box(g,paint,s*.785,top-.027,suv?.68:.2,.085,.095,suv?2.1:1.12)
 box(g,black,s*1.012,.26,0,.084,.165,2.27)
 box(g,black,s*1.012,hood-.164,.41,.047,.055,.292)
 box(g,paint,s*1.068,hood+.065,-.66,.268,.14,.145);box(g,glass,s*1.11,hood+.072,-.583,.17,.104,.01)
 head.push(box(body,glow(0xfff7e8),s*.631,hood-.26,-2.352,.498,.093,.027))
 head.push(box(body,glow(0xffb240),s*.87,hood-.253,-2.35,.058,.115,.035))
 for(let j=0;j<2;j++)tail.push(box(body,brake,s*.563,hood-.205+j*.094,2.303,.674,.049,.018))
 let exhaust=cyl(g,chrome,s*.696,.259,2.345,.097,.16);exhaust.rotation.x=PI/2
 cyl(g,black,s*.696,.259,2.43,.068,.01).rotation.x=PI/2
 if(fast){
 box(g,black,s*.722,hood+.138,2.026,.075,.24,.17)
 box(g,black,s*.694,hood+.006,1.785,.396,.026,.199)
 for(let j=0;j<3;j++)box(g,black,s*.61,hood-.021+j*.009,-1.67+j*.108,.348,.024,.047)
 }
 for(let z of [-1.49,1.5]){
 let t=group(body,s*.955,r,z),spin=group(t);tyres.push({t,spin,front:z<0})
 cyl(spin,rubber,0,0,0,r,.306,20).rotation.z=PI/2
 cyl(spin,0x252539,s*.157,0,0,r*.74,.027,20).rotation.z=PI/2
 let rim=mesh(spin,cached(geometries,'rim',()=>new T.TorusGeometry(1,.052,5,24)),chrome,s*.176,0,0,r*.73,r*.73,r*.73,false);rim.rotation.y=PI/2
 cyl(spin,0xa19894,s*.171,0,0,r*.52,.01,12,1,false).rotation.z=PI/2
 box(spin,0xd92031,s*.177,.03,-r*.43,.016,.173,.058,false)
 for(let k=0;k<5;k++){let a=k*TAU/5;box(spin,chrome,s*.193,sin(a)*r*.38,cos(a)*r*.38,.035,.047,r*.62).rotation.x=-a+.19}
 cyl(spin,0xcccdd2,s*.205,0,0,r*.195,.052,10).rotation.z=PI/2
  // Sculpted sidewall, machined twin spokes and perforated brake disc.
  let sidewall=mesh(spin,new T.TorusGeometry(r*.86,r*.085,8,32),new T.MeshStandardMaterial({color:0x171b20,roughness:.92}),s*.165,0,0,1,1,1,false);sidewall.rotation.y=PI/2
  let discMat=new T.MeshStandardMaterial({color:0x899098,metalness:.9,roughness:.3});let disc=cyl(spin,discMat,s*.178,0,0,r*.56,.012,32,1,false);disc.rotation.z=PI/2
  for(let k=0;k<10;k++){let a=k*TAU/10,sp=box(spin,chrome,s*.197,Math.sin(a)*r*.37,Math.cos(a)*r*.37,.025,.031,r*.53,false);sp.rotation.x=-a+.14;let hole=cyl(spin,black,s*.19,Math.sin(a)*r*.46,Math.cos(a)*r*.46,.012,.01,8,1,false);hole.rotation.z=PI/2}
 batch(spin)
 }
 }
 if(fast)box(g,type===3?black:paint,0,hood+.26,2.07,2.085,.073,.28)
 if(type===3){for(let i=0;i<7;i++){let f=i/7;box(g,black,0,top-.01-f*(top-hood-.015),.736+f*.89,1.54,.052,.11)}}
 if(police){
 box(g,black,0,top+.076,0,1.421,.117,.28)
 for(let s of [-1,1]){
 box(g,0x16213a,1.045*s,hood*.65,0,.044,.55,1.83)
 let m=new T.MeshBasicMaterial({color:s===1?0x107cff:0xff1744})
 box(g,m,s*.424,top+.174,0,.516,.135,.245)
 lights.push(halo(body,m.color,s*.462,top+.29,0,4,.85));lights.at(-1).userData.m=m
 }}
 // Layered aero details are batched with the body; the silhouette varies by model.
 let intake=new T.MeshStandardMaterial({color:0x10151d,metalness:.35,roughness:.55}),metal=new T.MeshStandardMaterial({color:0x83949d,metalness:.9,roughness:.25}),led=new T.MeshBasicMaterial({color:0xe7f8ff})
 for(let s of [-1,1]){
  let fender=mesh(g,new T.TorusGeometry(r*1.11,.035,8,28,Math.PI),paint,s*.991,r,-1.49,1,1,1,false);fender.rotation.y=Math.PI/2;fender.rotation.z=Math.PI/2
  let rearArch=mesh(g,new T.TorusGeometry(r*1.11,.035,8,28,Math.PI),paint,s*.991,r,1.5,1,1,1,false);rearArch.rotation.y=Math.PI/2;rearArch.rotation.z=Math.PI/2
  let lamp=ball(g,glass,s*.63,hood-.235,-2.345,.32,.075,.04,false);lamp.rotation.z=s*.12
  let strip=box(body,led,s*.63,hood-.23,-2.39,.48,.019,.018,false);strip.rotation.z=s*.12;panels.lamps[s>0?1:0].push(strip)
  for(let j=0;j<4;j++)box(g,metal,s*(.48+j*.09),hood-.255,-2.396,.022,.038,.012,false)
  box(g,intake,s*.72,.32,-2.36,.32,.16,.025,false)
  for(let j=0;j<4;j++)box(g,metal,s*.72,.27+j*.032,-2.378,.27,.008,.009,false)
  box(g,intake,s*1.025,.47,.75,.025,.19,.47,false)
  for(let j=0;j<3;j++)box(g,metal,s*1.044,.42+j*.045,.75,.01,.008,.36,false)
  let seat=ball(g,intake,s*.39,hood+.11,.19,.30,.31,.34,false);seat.rotation.x=-.25
  ball(g,metal,s*.39,hood+.31,.28,.15,.17,.11,false)
 }
 box(g,led,0,hood-.18,2.31,1.57,.025,.012,false)
 for(let j=0;j<7;j++)box(g,metal,(j-3)*.16,.4,-2.37,.012,.15,.01,false)
 if(type===3){box(g,intake,0,hood+.29,1.98,2.14,.045,.33,false);for(let s of [-1,1])box(g,metal,s*.73,hood+.16,1.98,.035,.25,.06,false)}
 if(type===2){for(let s of [-1,1]){box(g,intake,s*.79,top+.07,.65,.055,.07,2.4,false);box(g,metal,s*.79,top+.1,.65,.028,.02,2.4,false)}}
 batch(g)
 for(let o of g.children){
  if(o.material===paint&&o.geometry.index?.count>50&&o.geometry!==cube)panels.paint.push(o)
  if(o.material===glass&&o.geometry!==cube&&o.geometry!==ballGeo)panels.glass.push(o)
 }
 }
 for(let [i,wheel] of tyres.entries())wheel.t.userData.carTire=i
 for(let [i,list] of panels.lamps.entries())for(let o of list)o.userData.carLamp=i
 // Skip the hidden wheel hierarchies. Precision ray casts explicitly refresh their matrices.
 root.updateMatrixWorld=function(force){if(this.visible)T.Group.prototype.updateMatrixWorld.call(this,force)}
 root.visible=false
 return {root,body,paint,brake,lights,tyres,panels,r,type,color,police,x:0,z:0,a:0,y:0,vy:0,v:0,side:0,steer:0,roll:0,hp:100,boost:100,mode:'park',delay:0,burning:0,wreck:false,ruinedParts:null}
}
function syncCar(c,dt){
 c.root.position.set(c.x,c.y,c.z);c.root.rotation.y=-c.a
 c.body.rotation.z=damp(c.body.rotation.z,-c.steer*min(abs(c.v)*.0014,.018),10,dt)
 c.body.rotation.x=damp(c.body.rotation.x,(c.y>.18?clamp(c.vy*.04,-.23,.22):0)+(c.braking?-.012:0),9,dt)
 c.body.updateMatrix()
 const m=c.body.matrix.elements
 for(let [i,{t,spin,front}] of c.tyres.entries()){
  if(front)t.rotation.y=-c.steer*.41
  let r=c.r*((c.ruinedParts?.tires&(1<<i))?.69:1)
  spin.rotation.x-=c.v*dt/r
  t.position.y=c.y>.18?r:(r-m[1]*t.position.x-m[9]*t.position.z)/m[5]
 }
 c.brake.color.set(c.braking?0xffb7ad:0xff3750)
 c.lights.forEach((l,i)=>{l.visible=!c.wreck&&!c.claimed&&!c.lawRetired&&(c.mode==='cop'||c.mode==='park')&&(floor(elapsed*8)+i)%2===0;l.userData.m.color.set(l.visible?(i?0x33afff:0xff202c):0x30263c)})
}
// Tailored, articulated residents. Geometry authored in millimetres, Y-up, facing -Z.
// One indexed skin per resident; only the player's interchangeable jacket uses a second draw.
const bayWardrobe=(()=>{
 const assets=new Map(),shade=new Map()
 const cloth=texture(canvas(256,256,c=>{
  let q=c.createImageData(256,256),m=112
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   m=Math.imul(m,1664525)+1013904223>>>0
   let i=(y*256+x)*4,v=225+(m>>>27)-((x+y)%4===0?15:0)
   q.data.set([v,v,v,255],i)
  }
  c.putImageData(q,0,0)
 }))
 const fabric=color=>new T.MeshStandardMaterial({color,roughness:.84,vertexColors:true,map:cloth})
 const shared=fabric(0xffffff)
 shared.onBeforeCompile=p=>{
  p.vertexShader='attribute vec2 finish; varying vec2 vFinish;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFinish=finish;')
  p.fragmentShader='varying vec2 vFinish;\n'+p.fragmentShader
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vFinish.x;')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=vFinish.y;')
 }
 // In conversations light only the speaker with a broad camera-left key and a warm rim.
 // View-space normals follow the shot without adding light sources to the street.
 const closeUp=shared.clone()
 closeUp.onBeforeCompile=p=>{
  shared.onBeforeCompile(p)
  p.fragmentShader=p.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 base=diffuseColor.rgb;
   vec3 faceLight=normalize(vec3(-.69,.46,.81));
   float bounce=clamp(dot(normal,faceLight)*.68+.32,0.,1.);
   float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.15);
   float rim=pow(max(0.,dot(normal,normalize(vec3(.93,.34,-.08)))),3.);
   float sheen=pow(max(0.,dot(normal,normalize(faceLight+normalize(vViewPosition)))),22.);
   vec3 local=base*(vec3(.078,.106,.155)+vec3(.62,.516,.416)*bounce);
   local+=vec3(1.,.75,.48)*(edge*.29+.08)*rim;
   local+=vec3(1.,.94,.85)*(.029*sheen+.028*edge);
   outgoingLight=outgoingLight*.92+local;
   if(vFinish.x>.705&&vFinish.x<.735){
    outgoingLight=mix(outgoingLight,base*(.86+.42*bounce)+vec3(.018,.011,.009)*rim,.69);
   }
   #include <opaque_fragment>`)
 }
 function sew(spec,near){
  const {main,id,skin,hair,top,denim,female,build,police,crew,look}=spec
  const jacket=main?-1:top,ink=0x181f2d,cream=0xfff7e7,gold=0xffc361,steel=0xc6d1d3,sole=0x202634
  const legX=female?91:96,armX=(female?191:216)*build
  const coords=[],uv=[],colors=[],weights=[],joints=[],faces=[],tint=[],finish=[]
  const vertex=V(),sweepPoint=V()
  let bone=0,bind=null,transform=null
  function point(x,y,z,c,k=1){
   let v=vertex.set(x,y,z)
   if(transform)v.applyMatrix4(transform)
   let col=shade.get(c)
   if(!col){col=hex(c===-1?0xffffff:c);shade.set(c,col)}
   coords.push(v.x*.001,v.y*.001,v.z*.001)
   let metallic=c===gold||c===steel,glass=c===0x253345||c===0x140f15
   let grain=c===skin||metallic||glass?5:1
   finish.push(metallic?.29:glass?.13:c===skin?.61:c===hair||tresses?.72:.83,metallic?.74:glass?.31:0)
   uv.push((v.x+v.z*.73)*grain/228,(v.y+v.z*.41)*grain/228)
   colors.push(col.r*k,col.g*k,col.b*k)
   let mix=bind?bind(v.y,v.x,v.z):0
   joints.push(bone,bind?bind.other:0,0,0);weights.push(1-mix,mix,0,0)
  }
  function blend(a,b,lo,hi){
   bone=a;bind=y=>clamp((y-lo)/(hi-lo));bind.other=b
  }
  function rigid(a){bone=a;bind=null}
  function local(x,y,z,rx,ry,rz,draw){
   let prev=transform,m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z)
   transform=prev?prev.clone().multiply(m):m;draw();transform=prev
  }
  const rounded=(x,n)=>Math.sign(x)*pow(abs(x),n)
  function surface(c,u,v,fn,loop=true){
   let base=coords.length/3,idx=c===-1?tint:faces
   for(let j=0;j<v;j++)for(let i=0;i<u;i++){
    fn(i/(loop?u:u-1),j,i)
    if(j&& (loop||i<u-1)){
     let p=base+j*u+i,q=base+j*u+(i+1)%u
     idx.push(p-u,p,q,p-u,q,q-u)
    }
   }
  }
  // A loft row is height, radius X, radius Z, offset Z, offset X, ambient occlusion.
  function loft(c,rows,n=16,ex=1,alter=null){
   surface(c,near?n:min(8,n),rows.length,(t,j)=>{
    let [y,w,d,z=0,x=0,k=1]=rows[j],a=t*TAU
    let u=rounded(sin(a),ex),v=-rounded(cos(a),ex)
    if(alter)alter(x+u*w,y,z+v*d,c,k,u,v,a,j)
    else point(x+u*w,y,z+v*d,c,k)
   })
  }
  function oval(c,x,y,z,w,h,d,n=12,ex=1){
   let steps=near?Math.ceil(n*.63):4
   surface(c,near?n:7,steps+1,(t,j)=>{
    let q=PI*(j/steps-.5),r=rounded(cos(q),ex),a=TAU*t
    point(x+w*r*rounded(sin(a),ex),y+h*rounded(sin(q),ex),z-d*r*rounded(cos(a),ex),c,.89+.11*sin(q))
   })
  }
  // Parallel transport keeps hems, cords, hair and jewelry smooth on curved paths.
  function cord(c,r,path,n=6,flat=1){
   let pts=path.map(p=>V(...p)),axis=V(1,0,0),w,z
   surface(c,n,path.length,(t,j,i)=>{
    if(!i){
     let h=pts[min(j+1,pts.length-1)].clone().sub(pts[max(j-1,0)]).normalize()
     if(abs(h.dot(axis))>.96)axis=V(0,1,0)
     z=h.clone().cross(axis).normalize();axis=z.clone().cross(h).normalize()
     w=r*(path[j][3]??1)
    }
    let p=sweepPoint.copy(pts[j]).addScaledVector(axis,sin(t*TAU)*w).addScaledVector(z,cos(t*TAU)*w*flat)
    point(p.x,p.y,p.z,c,.85+.15*sin(TAU*t))
   })
  }
  const seq=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n,j))
  const sides=[-1,1]
  const band=(c,x,y,z,w,h,d,n=16,shape=1)=>loft(c,[[y,w*.94,d*.94,z,x,.68],[y+3,w,d,z,x],[y+h-2,w,d,z,x],[y+h,w*.94,d*.94,z,x]],n,shape)
  const beanie=id===4||look===6,cap=main||police||crew||id===1||id===5||look===1
  const shades=main||police||look===1,beard=id===1||id===4||look===5
  const long=female&&!police&&!crew,short=!main&&!police&&!crew&&id!==0&&id!==2&&id!==3&&look!==0
  const cuff=main?ink:police?0x202d40:cream
  const chest=(female?186:214)*build,hip=female?183:179,waist=female?142:174
  const dark=0x293040
  let tresses=false
  rigid(0)
  loft(denim,[[824,22,42],[862,143,103,11],[906,hip,131,9],[963,hip,127,3],[1006,waist,116],[1010,10,10]],near?22:9,.87)
  if(near){
   for(let s of sides){
    local(s*85,904,129,0,s*.29,0,()=>{
     oval(denim,0,0,0,61,56,7,12,.36)
     cord(0x988069,1.5,[[-53,26,5],[-47,-20,6],[0,-38,7],[47,-20,6],[53,26,5]])
    })
   }
  }
  for(let s of sides){
   let k=s<0?3:8,x=legX*s,u=armX*s
   // Contoured trousers from seat through patella. Two influence weights per joint.
   let folds=(x,y,z,c,b,p,v,a)=>{
    let f=sin(a*2+y*.041)*sin(.012*y)+.48*sin(y*.095+v*3.6+p*1.7)
    point(x+p*f*3.3,y+f*5,z+v*f*4,c,b*(.92+.15*f))
   }
   let rows=near?[[113,49,52,7],[136,62,61,5],[148,69,66,5],[159,59,58],[177,65,68],[196,60,64],[223,61,62],[310,71,78,10],[363,74,80,8],[408,69,73],[449,70,76],[462,66,71],[480,74,79],[510,71,79,-2],[547,79,80,-3],[561,75,76],[595,84,92],[667,88,102],[740,95,111],[799,100,114,5],[853,99,122,7],[898,94,123,5],[932,86,105],[953,45,60]]:[[118,57,61],[329,72,79,8],[506,72,77],[737,93,110],[875,99,120],[939,82,96]]
   blend(k+1,k,444,575)
   loft(denim,rows.map(([y,w,d,z])=>[y,w*(female?.91:1),d*(female?.93:1),z,x,y<150?.59:y>800?.71:1]),16,.92,near?folds:null)
   if(near){
    cord(0x544e50,1.6,rows.slice(1,-2).map(([y,w,d,z])=>[x+s*w*(female?.91:1),y,z||0]))
    rigid(k)
    if(main||crew||police||id===1||id===4){
     local(x+s*90,701,3,0,0,-s*.093,()=>{
      oval(denim,0,0,0,19,85,72,14,.41);oval(ink,s*12,43,0,13,25,74,12,.37)
      oval(gold,s*25,42,-31,3,6,6,8)
      if(main)oval(0xf1533a,s*25,45,23,3,10,24,8,.38)
     })
    }
    rigid(k+1)
    band(denim,x,111,3,61,31,65)
   }
   rigid(k+2)
   let shoe=police||id===4?ink:id===1?0x925536:cream
   let soleRows=[[5,55,124,-60,x,.52],[10,62,138,-62,x,.88],[27,63,140,-62,x],[35,61,137,-62,x]]
   loft(sole,soleRows.slice(0,3),18,.65)
   loft(shoe,near?[[18,62,139,-62,x,.69],[23,64,141,-62,x],[40,64,138,-62,x],[44,60,137,-62,x,.66],[58,60,132,-61,x],[75,59,119,-49,x],[89,56,92,-28,x],[113,54,65,-3,x],[138,52,61,0,x],[143,32,39,0,x,.54]]:[[18,62,140,-62,x],[66,59,129,-55,x],[135,53,57,0,x]],18,.72)
   if(near){
    band(ink,x,124,0,57,11,63)
    for(let j=0;j<5;j++)cord(cream,3,seq(4,t=>[x+56*(t-.5),78+j*8+5*sin(t*PI),-146+j*17-6*sin(t*PI)]))
    for(let f of sides)cord(main?0xf35636:ink,7,[[x+f*60,55,-130,.1],[x+f*62,62,-62],[x+f*56,89,16,.73],[x+f*36,98,54,.45]])
    oval(ink,x,71,66,31,26,8,10,.55)
   }
   // Continuous sleeves, forearms, watch and hands.
   blend(k+4,k+3,1039,1178)
   let bodyArm=short?skin:jacket,w=female?.87:1
   let armRows=near?[[845,31,36],[886,40,44],[931,50,54],[949,48,52],[961,51,56],[1017,59,65],[1054,57,64],[1087,55,60],[1107,54,63],[1132,60,65],[1162,60,67],[1206,64,73],[1273,71,80],[1339,75,88],[1395,80,99],[1437,73,85],[1461,56,64],[1478,26,32],[1481,0,0]]:[[846,37,40],[996,55,61],[1111,56,62],[1287,68,77],[1412,76,91],[1460,62,73],[1481,4,5]]
   let shoulder=[[1277,69,83],[1334,74,93],[1372,78,101,5],[1405,78,103,12],[1433,75,103,22],[1450,70,95,34],[1460,63,82,46],[1475,47,65,64],[1482,24,43,84],[1484,1,1,94]]
   function sewSleeve(rows){
    loft(jacket,rows.map(([y,a,b,shift=0])=>[y,a*w,b*w,0,u-shift*s]),near?24:8,.95,(x,y,z,c,b,p,v,a)=>{
     if(y>=1250){
      bone=k+3
      bind=()=>clamp(((y-1240)/220)*clamp((abs(u)-abs(x)+60)/119))
      bind.other=1
     }
     if(near&&y<1330)folds(x,y,z,c,b,p,v,a)
     else point(x,y,z,c,b*(.92+.042*sin(5*a+.026*y)))
    })
   }
   if(!short)sewSleeve(near?armRows.filter(([y])=>y<1273).concat(shoulder):armRows)
   if(short){
    loft(skin,armRows.filter(([y])=>y<1340).map(([y,a,b])=>[y,a*w*.82,b*w*.8,0,u]),16)
    rigid(k+3)
    sewSleeve([[1168,66,76],[1184,73,79],[1260,72,83],...(near?shoulder:[[1388,81,96],[1436,71,91],[1473,39,46],[1481,0,0]])])
   }
   if(near){
    rigid(k+3)
    if(main||police||crew||id===1||id===4){
     let patch=police?gold:main?cream:crew?top:ink
     oval(ink,u+s*76,1353,0,8,51,46,16,.47)
     oval(patch,u+s*82,1356,0,5,39,36,14,.72)
     for(let j=0;j<2;j++)cord(main?0xef4d30:dark,4,[[u+s*87,1337+j*14,-22],[u+s*88,1347+j*14,0],[u+s*87,1337+j*14,22]])
    }
    rigid(k+4)
    if(!short){
     band(cuff,u,845,0,46*w,55,50*w)
     if(main)for(let j=0;j<2;j++)band(j?0xfc6248:cream,u,859+j*14,0,47,8,51)
    }
    if(s<0){
     band(ink,u,814,0,39,29,43)
     oval(steel,u-35*w,829,0,8,22,22)
     oval(0x1c3942,u-41*w,829,0,5,19,19)
    }
   }
   rigid(k+4)
   let hand=police||crew?ink:skin
   let hw=female?.88:1
   let palm=near?[[723,9,23,-5,6],[733,16,35,-2,6],[750,20,42,0,5],[771,22,41,0,2],[789,25,38,0,0],[812,26,33,-1,0],[835,28,32,0,0],[855,29,34,0,0],[879,30,35,0,0]]:[[704,13,30,-6,3],[751,23,42,-3,4],[805,27,38,0,0],[875,31,31,0,0]]
   loft(hand,palm.map(([y,a,b,z,t])=>[y,a*hw,b*hw,z,u+s*t]),20,.91,(x,y,z,c,b,p,v)=>{
    let k=clamp((y-729)/66),ridge=sin((z/hw+35)*PI*.1)*sin(PI*k)
    point(x+s*ridge*1.15,y,z,c,b*(.76+.2*k+.05*ridge+.035*p*s))
   })
   if(near){
    let nail=hand===skin?hex(hand).lerp(hex(0xffd0b9),.28).getHex():hand
    for(let j=0;j<4;j++){
     let l=[68,77,70,56][j]*hw,base=748-(j===1?3:0),z=(-30+j*20)*hw,r=[9.8,10,9.5,8.5][j]*hw
     let path=seq(10,t=>{
      let x=11+4*sin(t*PI)-(25+j*4)*t*t,y=base-l*(t-.16*t*t*t),d=z+(j-1.5)*3*t
      return [u+s*x,y,d,t===1?.18:.96-t*.22+.066*cos(t*PI*4)]
     })
     cord(hand,r,path,main||id>=0?12:8,.92)
     let [x,y,d]=path[9]
     oval(hand,x,y,d,r*.74,r*.67,r*.73,8)
     if(main||id>=0){
      local(x+s*3.3*hw,y-4*hw,d,0,0,-s*.81,()=>oval(nail,0,0,0,2.1,5.7*hw,r*.52,8))
      oval(hand,u+s*18*hw,base+2,z,6*hw,11*hw,7*hw,10)
     }
    }
    cord(hand,12*hw,[[u-s*11,799,-16,.8],[u-s*17,785,-32],[u-s*20,765,-47],[u-s*24,752,-50,.87],[u-s*27,738,-50,.72],[u-s*27,733,-50,.1]],10)
   }
  }
  rigid(1)
  loft(skin,[[1445,91,80],[1502,75,73,2,0,.86],[1531,66,66,3,0,.92],[1551,60,63,5,0,.81],[1572,58,61,8,0,.58],[1598,59,64,10,0,.4],[1634,65,71]],28,1,(x,y,z,c,b,p,v,a)=>{
   let tendon=sin(PI*clamp((y-1491)/108))*Math.exp(-(((abs(p)-.47-(y-1530)*.005)/.19)**2))
   point(x+p*tendon*3,y,z+v*tendon*3,c,b*(.94+.1*tendon))
  })
  const coat=main||id===0||id===1||id===3
  let body=near?[[966,waist+8,128],[974,waist+17,138],[1008,waist+15,131],[1025,waist+24,141],[1051,waist+16,137],[1062,waist+10,131],[1083,waist+15,133],[1110,waist+8,130],[1153,waist+4,127],[1204,waist+10,132],[1242,chest-16,137],[1290,chest-7,149,-5],[1345,chest,151,-7],[1395,chest+3,143,-3],[1438,chest,127],[1465,chest-14,106],[1481,chest-55,94],[1504,91,83],[1507,55,56]]:[[959,waist+7,130],[1030,waist+21,134],[1133,waist+3,127],[1345,chest,153,-4],[1430,chest,126],[1504,64,68]]
  function torso(y){
   let j=1
   while(j<body.length-1&&body[j][0]<y)j++
   let a=body[j-1],b=body[j],p=clamp((y-a[0])/(b[0]-a[0]))
   return [lerp(a[1],b[1],p),lerp(a[2],b[2],p),lerp(a[3]||0,b[3]||0,p)]
  }
  function skinZ(y,x,b=-1){
   let [w,d,z]=torso(y)
   return z+b*d*pow(max(0,1-pow(abs(x/w),2.36)),.424)
  }
  function panel(c,lo,hi,width,off=0,add=6,back=-1){
   surface(c,near?11:4,body.length,(t,j)=>{
    let y=lerp(lo,hi,j/(body.length-1)),x=(t*2-1)*(typeof width==='function'?width(y):width)+(typeof off==='function'?off(y):off)
    point(-back*x,y,skinZ(y,x,back)+add*back,c,.87+.1*sin(y*.048))
   },false)
  }
  loft(jacket,body,near?40:10,.85,(x,y,z,c,k,p,v,a)=>{
   let f=near?(.52*sin(y*.047+a*5)+.41*sin(y*.078-p*6)+.27*cos(y*.152+v*8))*(.35+abs(p))*(y>1440?.28:1):0
   let shoulder=clamp((y-1350)/100)*clamp((1500-y)/52)
   point(x+f*p*5.5+shoulder*24*p,y+6*f+shoulder*4,z+f*v*7,c,(.88+f*.225)*(y<995?.72:1)*(1-.17*abs(p)))
  })
  if(coat){
   let opening=y=>lerp(44,79,clamp((y-1170)/295))
   let lining=id===1?ink:cream
   panel(lining,965,near?1436:1452,opening,0,11)
   if(near){
    let line=seq(28,t=>{
     let x=(t*2-1)*76,y=1442+34*(x/76)**2
     return [x,y,skinZ(y,x)-13]
    })
    surface(lining,line.length,4,(t,j,i)=>{
     let [x,hi]=line[i],y=lerp(1434,hi,j/3)
     point(x,y,skinZ(y,x)-12,lining,.98-.08*j)
    },false)
    cord(lining,4,line)
   }
   if(near)for(let s of sides){
    let edge=body.map(([y])=>[s*opening(y),y,skinZ(y,opening(y))-8]).slice(0,-1)
    cord(jacket,10,edge)
    cord(steel,3,edge.map(([x,y,z])=>[x-s*6,y,z-7]))
    let pocket=seq(6,t=>{let y=1031+t*113,x=s*(94+t*44);return [x,y,skinZ(y,x)-6]})
    cord(ink,7,pocket);cord(steel,2,pocket.map(([x,y,z])=>[x,y,z-6]))
    let [px,py,pz]=pocket.at(-1)
    oval(steel,px,py-7,pz-10,4,12,3,9,.46)
    let yoke=seq(15,t=>{
     let x=s*lerp(81,chest*.86,t),y=1386-24*sin(t*1.6)
     return [x,y,skinZ(y,x)-7]
    })
    cord(jacket,4.2,yoke)
    cord(0xc8b394,1.1,yoke.map(([x,y,z])=>[x,y+3,z-2]))
    if(s===1&&id!==3){
     local(132,1326,skinZ(1326,132)-11,0,-.46,0,()=>{
      oval(ink,0,0,0,39,14,4,12,.41)
      for(let k=-1;k<=1;k++)cord(k===0?gold:cream,1.8,[[k*13-4,-5,-5],[k*13+1,5,-5],[k*13+5,-5,-5]],4)
     })
    }
   }
  }
  if(near){
   if(main){
    band(ink,0,953,0,202,58,148,32,.82)
    band(cream,0,967,0,203,9,149,32,.82)
    band(0xed5436,0,983,0,203,8,149,32,.82)
   }
   if(coat||police||crew){
    let collar=main?ink:jacket
    loft(collar,[[1472,101,107],[1480,103,104],[1519,99,99],[1527,97,97],[1529,90,90],[1526,84,84,0,0,.66],[1513,78,78,0,0,.42],[1497,69,69,0,0,.29]],30)
    if(main)band(cream,0,1512,0,100,9,100,26)
   }else{
    loft(jacket,[[1486,108,106,0,0,.65],[1491,107,104],[1502,98,96],[1510,87,85],[1512,73,72,0,0,.72],[1502,66,65,0,0,.45]],36)
   }
   if(main||id===0||id===3||id===2){
    let chain=seq(28,t=>{
     let x=(t*2-1)*86,y=1357+130*pow(abs(2*t-1),1.4)
     return [x,y,skinZ(y,x)-lerp(20,id===2?14:12,abs(t*2-1))]
    })
    if(id===2){
     for(let s of sides){
      let end=[[s*87,1497,-73],[s*87,1505,-56],[s*87,1509,-26],[s*84,1510,0],[s*83,1506,34],[s*82,1496,51]]
      if(s<0)chain.unshift(...end.reverse())
      else chain.push(...end)
     }
    }
    cord(gold,3,chain)
    oval(gold,0,1341,-183,12,21,5,12,.59)
   }
   if(main){
    // Crossbody satchel, saddle stitching and enamel sunset insignia.
    for(let b of sides){
     let strap=seq(22,t=>{let y=1005+t*450,x=(t*335-188)*b;return [x,y,skinZ(y,x,b)+b*16]})
     cord(ink,29,strap,10,.31)
     for(let s of sides)cord(0x988274,1.6,strap.map(([x,y,z])=>[x+s*15,y-s*b*10,z+b*7]))
     local(strap[15][0],strap[15][1],strap[15][2]+b*9,0,0,-b*.64,()=>{
      oval(steel,0,0,0,32,19,6,12,.24);oval(ink,0,0,b*3,24,13,5,12,.24)
     })
    }
    cord(ink,30,[[147,1453,115],[151,1480,80],[151,1494,0],[151,1480,-80],[147,1453,-115]],10,.39)
    cord(ink,3,seq(28,t=>{
     let x=390*t-195,y=1385+abs(27*(t-.5))
     return [x,y,skinZ(y,x,1)+6]
    }))
    local(-41,1174,164,0,-.13,.43,()=>{
     oval(0x151e2b,0,0,0,149,100,54,24,.44)
     oval(0x2a3747,8,-9,37,131,69,38,20,.35)
     cord(steel,4,[[-120,49,54],[-109,57,60],[110,57,60],[123,52,54]])
     cord(0xfd7137,6,[[97,59,64],[93,45,73],[83,12,83]])
     oval(0x141c28,-10,-4,76,58,48,5,20,.52)
     oval(0xff7944,-10,1,82,34,34,4,20)
     for(let i=0;i<4;i++)cord(0x151b29,2.7,[[-45,1-8*i,86],[25,1-8*i,86]])
     cord(cream,2.7,[[-52,-24,86],[-22,-11,88],[-1,-26,89],[19,-17,88],[36,-24,86]])
    })
   }
   if(crew||police){
    loft(ink,[[1014,192,146],[1036,201,151],[1134,190,144],[1334,226,174,-6],[1414,204,163],[1462,166,125],[1477,96,94]],24,.78)
    oval(police?gold:top,-91,1340,-166,37,45,14,14,.72)
    for(let s of sides){
     oval(0x303c49,s*78,1143,-142,65,76,28,14,.39)
     oval(ink,s*78,1185,-161,65,25,14,14,.4)
     oval(steel,s*78,1174,-174,6,6,3)
    }
    for(let b of sides)oval(police?steel:top,0,1268,b*176,134,13,8,14,.42)
   }
   if(id===5||id===4){
    let apr=id===5?cream:0xe98330
    panel(apr,927,1355,y=>y>1167?121:id===5?133:157,0,19)
    for(let s of sides){
     function strap(c,w,add){
      panel(c,1075,1470,w,s*105,add)
      surface(c,11,14,(t,j)=>{
       let x=(t*2-1)*w+s*105,u=j/13,curve=PI*u
       point(x,1470+(34+(105-abs(x))*.41+(add-19))*sin(curve),(skinZ(1470,x)-add)*cos(curve),c,.9+.09*sin(curve))
      },false)
     }
     strap(apr,29,19)
     if(id===4)strap(0xffee92,14,23)
    }
    if(id===5){
     oval(0xe45544,0,1259,-177,53,38,9)
     for(let i=-1;i<2;i++)oval(0xffde8d,i*20,1260,-186,6,17,5)
    }
   }
  }
  if(!near){
   if(id===5||id===4){
    let apr=id===5?cream:0xe98330
    panel(apr,927,1355,125,0,19)
    for(let s of sides)panel(apr,1075,1470,29,s*105,19)
   }
   if(crew||police)loft(ink,[[1014,192,146],[1334,226,174,-6],[1414,204,163],[1477,96,94]],8,.78)
  }
  rigid(2)
  // Facial contours share one continuous skin, from the forehead down to the chin.
  const portrait=near&&(id>=0||main||police)
  const jaw=female?(id===5?.92:.88):1,scale=id===4||id===1?1.045:female?.955:1
  const brow=female?0x422a25:hair,eyeSpace=id===2?32:female?33.4:34,eyeWidth=female?16:15.5
  const darker=(c,f)=>hex(c).multiplyScalar(f).getHex()
  const mixColor=(a,b,k)=>hex(a).lerp(hex(b),k).getHex()
  const skinDeep=darker(skin,.68),skinWarm=mixColor(skin,0xab453c,.3)
  let outline=[[1569,7,13,-77],[1572,23,30,-67],[1580,39,45,-58],[1591,53,57,-46],[1603,64,73,-30],[1616,70,86,-20],[1632,74,96,-9],[1645,77,101,-2],[1662,83,105,1],[1677,84,105,3],[1687,84,106,3],[1703,85,109,2],[1722,87,111,4],[1745,86,109,6],[1774,74,97,10],[1793,52,67,11],[1806,17,29,13],[1808,0,0,13]]
  function headRow(y){
   let i=1
   while(i<outline.length-1&&y>outline[i][0])i++
   let p=outline[max(0,i-2)],a=outline[i-1],b=outline[i],q=outline[min(outline.length-1,i+1)],t=clamp((y-a[0])/(b[0]-a[0]))
   let row=[y]
   for(let k=1;k<4;k++)row[k]=a[k]+.5*t*((b[k]-p[k])+t*(2*p[k]-5*a[k]+4*b[k]-q[k]+t*(3*(a[k]-b[k])+q[k]-p[k])))
   row[1]*=scale*lerp(jaw,1,clamp((y-1595)/65))
   return row
  }
  function relief(x,y){
   x=abs(x)
   let g=(a,b,w,h)=>Math.exp(-(((x-a)/w)**2+((y-b)/h)**2))
   // Glabella, nasal bridge, tip and alar wings.
   let nasal=(female?.90:1)*(g(0,1667,10,27)*14+g(0,1651,13,11)*21+g(13,1646,7,7)*11+g(0,1642,5,6)*6)
   return g(eyeSpace,1681,23,13)*8-g(38,1698,30,10)*5-g(47,1656,22,17)*7
    -nasal-g(0,1617,25,14)*4-g(6,1631,3.6,8)*1.8+g(0,1602,17,5)*2-g(0,1586,22,11)*3
  }
  function faceZ(x,y){
   let [,w,d,z]=headRow(y)
   return z-d*pow(max(0,1-pow(abs(x)/w,2.18)),1/2.18)+relief(x,y)
  }
  if(!near){
   // Keep the same hairline, eye sockets and facial contrast across the LOD boundary.
   loft(skin,[[1570,25,45,-52],[1608,68,73,-29],[1651,80,107],[1679,86,108],[1740,88,110,4],[1790,61,81,8],[1807,0,0]],8,1,(x,y,z,c,k,p,v)=>{
    point(x,y,z-(y===1651&&v<-.96?12:0),c,beard&&y<1610?.32:y===1679?.78:.96)
   })
   // At this distance the entire eye occupies a few pixels. Conform a
   // tapered band to the cheek instead of adding several tiny spheres.
   for(let s of sides)surface(skin,5,2,(t,j)=>{
    let u=t*2-1,x=s*eyeSpace+u*(shades?32:19),y=1681+(2*j-1)*(shades?17:6)*(1-u*u*.82)
    point(x,y,-113+.5*abs(x),shades?ink:abs(u)<.4?brow:skinDeep)
   },false)
   surface(skinWarm,5,2,(t,j)=>{
    let u=t*2-1
    point(23*u,1614+(2*j-1)*4*(1-u*u*.8),-106+10*abs(u),skinWarm)
   },false)
  }
  else{
   let rows=outline.flatMap(([y],i)=>i===0?[headRow(y)]:seq(Math.ceil((y-outline[i-1][0])/(y<=1710?(portrait?2.65:5.3):12)),t=>headRow(lerp(outline[i-1][0],y,t))).slice(1))
   let n=portrait?88:52
   surface(skin,n,rows.length,(t,j)=>{
    let [y,w,d,z]=rows[j],a=TAU*t-.56*sin(TAU*t)
    let x=rounded(sin(a),.917)*w,v=rounded(cos(a),.917),s=clamp(v*1.8)
    let g=(u,h,r,q)=>Math.exp(-(((abs(x)-u)/r)**2+((y-h)/q)**2))*s
    let k=.96-.5*g(eyeSpace,1685,24,13)-.19*g(0,1640,22,6)-.17*g(0,1604,21,6)+.1*g(42,1655,27,14)
    if(cap||beanie)k*=1-.28*clamp((y-1686)/36)
    let facialHair=0
    if(beard||main){
     let chin=1601+pow(abs(x)/72,2.5)*43,stache=g(12,1629,17,7)+g(27,1622,8,10)
     facialHair=clamp(max((chin-y)*.112,stache*1.37-.28))*(beard?.95:.24)*clamp((v+.32)*4)
    }
    point(x,y,z-d*v+(s?relief(x,y)*s:0)-facialHair*3,skin,k*(1-.16*(1-v))*(y<1581?.74:1))
   let blush=g(46,1656,23,14)*.095+g(0,1647,12,9)*.09
    let j0=colors.length-3
    colors[j0+1]*=1-blush;colors[j0+2]*=1-blush*.7
    if(facialHair>0){
     let tint=shade.get(hair)||hex(hair)
     for(let q=0;q<3;q++)colors[j0+q]=lerp(colors[j0+q],tint['rgb'[q]],facialHair*(.94+.05*cos(a*56+y)))
    }
   })
   for(let s of sides){
    let nx=s*10.6,ny=1643,nz=faceZ(nx,ny)
    local(nx,ny,nz,-.41,s*.18,s*.13,()=>oval(darker(skin,.15),0,0,-.44,4,2.15,1.9,12))
    oval(skin,s*82*scale,1661,0,13,30,18)
    oval(skinWarm,s*91*scale,1664,-3,6,18,12)
    cord(skin,3.5,seq(15,t=>[s*(90*scale+3*sin(PI*t)),1665+23*sin(t*4.8-.9),-1-13*cos(t*4.8-.9),.33+.68*sin(PI*t)]))
    if(female||main||id===2)oval(gold,s*90*scale,1637,-7,4,5,5)
    if(id===0||id===3)cord(gold,1.7,seq(22,t=>[s*(92+3*sin(TAU*t)),1617+21*cos(TAU*t),-6+18*sin(TAU*t)]))
    // Eyes are curved almond-shaped surfaces bounded by lids. The same bone blinks both.
    function eye(u,h){
     let x=eyeSpace*s+eyeWidth*u,r=max(0,1-u*u),y=1681+u*s*1.27+h*pow(r,.79)*(h<0?4.78:5.62)
     return [x,y,faceZ(x,y)-1.66-r*(4.45-2*h*h)]
    }
    rigid(13)
    let iris=id===2?0x4f5143:id===3?0x312321:0x543325
    surface(cream,portrait?32:18,portrait?11:7,(t,j)=>{
     let h=-1+2*j/(portrait?10:6),[x,y,z]=eye(t*2-1,h)
     let r=hypot(x-s*(eyeSpace-1),y-1682)
     point(x,y,z,r<3.4?0x140f15:r<5.4?iris:r<6.5?0x291b17:0xe0d1c0,clamp(1-h*.32-.26*abs(t*2-1),.53,1))
    },false)
    let [ex,ey,ez]=eye(-.062*s,.14)
    oval(iris,ex,ey-.38,ez-.01,5.31,5.14,.88,18)
    oval(0x140f15,ex,ey-.4,ez-.54,3.21,3.45,.77,14)
    oval(cream,ex-1.5,ey+1.35,ez-1.3,1,1,.7,8)
    for(let d of sides){
     let edge=seq(18,t=>[...eye(t*2-1,d),.14+.86*sin(t*PI)**.4])
     cord(d>0?brow:skinDeep,d>0?(female?1.58:1.16):.96,edge)
    }
    rigid(2)
    for(let d of sides){
     let lid=seq(16,t=>{
      let [x,y]=eye(t*2-1,d)
      y+=d*(1.7+1.3*sin(t*PI))
      return [x,y,faceZ(x,y)-.25,.08+sin(PI*t)*.94]
     })
     cord(skin,d>0?2.1:1.39,lid)
     if(d>0)cord(skinDeep,.55,lid.map(([x,y,z,r])=>[x,y+2,faceZ(x,y+2)-.35,r]))
    }
    let arch=seq(19,t=>{
     let x=s*(13+46*t),y=1699.2+(female?7:5)*sin(PI*t*.96)-2*pow(t,4)
     return [x,y,faceZ(x,y)-.65,.11+.93*pow(sin(PI*pow(t,.68)),.68)]
    })
    cord(brow,female?2.9:3.7,arch,8,.75)
    if(portrait)for(let i=1;i<18;i+=2){
     let [x,y,z,r]=arch[i]
     cord(brow,.5,[[x-s*2,y-r*2,z-.8],[x,y,z-1.6],[x+s*2,y+r*2.9,z-.57,.06]],4)
    }
   }
   let lip=mixColor(skin,female?0x952934:0x803934,female?.75:.52)
   let width=female?25:27
   function line(t){return 1614.5+(female?4.2:2.7)*t*t-.72*cos(t*PI*2.3)}
   // Anchor the corners and stretch the dark inside of the mouth between lips.
   if(portrait&&id>=0)surface(lip,29,3,(t,j)=>{
    let u=t*2-1,x=u*width,y=line(u),k=1-u*u
    bone=2;bind=()=>k*(1-j*.5);bind.other=14
    point(x,y+(j-1)*.4,faceZ(x,y)-.38-k*3.2,0x35151c)
   },false)
   for(let d of sides){
    rigid(d<0?14:2)
    if(d<0&&portrait&&id>=0){bind=(y,x)=>clamp((x/width)**2);bind.other=2}
    surface(lip,29,6,(t,j)=>{
     let u=2*t-1,k=d>0?j/5:1-j/5,x=u*width,r=(1-u*u)**.89
     let y=line(u)+d*(.4+k*(d>0?5.3-.82*cos(u*PI*3):6.6)*r)
     point(x,y,faceZ(x,y)-(.44+r*(3.6*(1-k)+2.2*sin(PI*k))),lip,(d>0?.74:1.16)*(.99-.25*k))
    },false)
   }
   rigid(2)
   cord(0x51292a,1.1,seq(25,t=>{let u=t*2-1,x=width*u,y=line(u);return [x,y,faceZ(x,y)-.4-3.67*(1-u*u),.22+.68*sin(PI*t)]}))
   if(beard){
    for(let s of sides)for(let j=0;j<17;j++){
     let x=s*(1.5+j*1.7),y=1633-.012*x*x
     cord(hair,1.36,seq(4,t=>{let p=x+s*4*t,q=y-8*t;return [p,q,faceZ(p,q)-3,.16+.9*sin(t*PI)]}),4)
    }
   }
   if(shades){
    let frame=id===0?gold:ink
    for(let s of sides){
     local(s*36,1681,-112,0,-s*.27,.045*s,()=>{
      oval(frame,0,0,0,31.8,19.5,3.9,24,.79)
      oval(0x253345,0,0,-2,29.85,17.6,3.7,24,.8)
      oval(gold,28*s,8,-3,2.3,1.4,.9,8)
     })
     cord(frame,2.7,[[s*65,1687,-104],[s*74,1687,-93],[s*86,1685,-52],[s*88,1683,3]])
    }
    cord(frame,1.7,[[-12,1689,-120],[-6,1691,-121],[0,1692,-121],[6,1691,-121],[12,1689,-120]])
   }
  }
  // Combed sections sweep up from a shaped hairline and join at a common crown.
  tresses=id>=0&&portrait
  const sweep=id===0?-1:id===2?.74:.45
  let comb=(a,t,detail=0)=>{
   let front=max(0,cos(a)),side=sin(a),back=max(0,-cos(a)),lift=sin(t*PI*.5)
   let part=id===3?-.42:id===2?.69:.34
   let base=1646+front**.71*(87+7*sin(2*a)-8*cos(5*a)+5*cos(4*a+2)-detail)-back*51
   let arc=t*PI*.5,volume=(cap||beanie?0:id===3?6:13)*front*sin(t*PI)
   let ang=a+sweep*front*lift*.73,fall=cos(arc)
   let w=(94+6*sin(t*PI)+volume+3*sin(4*a+t*5))*fall
   let d=(116+6*sin(t*PI)+volume*1.45)*fall
   let strand=1.6*sin(a*41+sin(t*6)*2)+.73*sin(a*77+t*18)
   let x=sin(ang)*(w+fall*strand)-sweep*9*lift,z=7-cos(ang)*(d+fall*strand)+lift*15-back*clamp(1-t*3)*40
   let y=lerp(base,1821,lift)+volume+fall*strand*lift+10*front*sin(PI*t)*cos((a-part)*6)
   return [x,y,z]
  }
  // Underlying hair volume prevents exposed scalp between the temple and crown.
  loft(hair,[[1600,53,49,24],[1628,72,76,34],[1666,88,97,22],[1707,92,100,18],[1739,94,114,10],[1768,86,108,8],[1793,65,84,8],[1811,41,56,12],[1816,0,0,12]],30,.96,(x,y,z,c,k,p,v,a)=>{
   let f=clamp((1736-y)/126)
   point(x,y+f*max(0,-v+.04)*123,z-f*max(0,-v)*26,c,.8+.08*sin(a*15))
  })
  let count=portrait&&!cap&&!beanie?140:near?54:8,depth=portrait&&!cap&&!beanie?16:near?8:4
  surface(hair,count,depth,(u,j)=>{
   let a=u*TAU,t=j/(depth-1),[x,y,z]=comb(a,t)
   if(j===0){x*=.91;z*=.89;y-=7}
   point(x,y,z,hair,.76+.13*sin(a*41)+.18*cos(a*13+t*4))
  })
  if(portrait&&!cap&&!beanie){
   let sheen=darker(hair,1.65),fall=id===2?29:id===3?14:23
   for(let j=0;j<48;j++){
    let a=-1.24+2.48*j/47,f=max(cos(a),0)
    let length=fall*pow(f,1.4)*(.34+.27*sin(j*2.8))+4
    let path=seq(12,t=>{
     let p=a+.042*cos(t*5+j*13)-.36*sweep*(1-t)**6,[x,y,z]=comb(p,t*.76,length*(1-t)**6)
     let lift=3.7*sin(PI*t)+2.4
     return [x+sin(p)*lift,y+sin(1.7*t)*lift,z-cos(p)*lift+.8*sin(j),.03+.97*sin(t**.46*PI)]
    })
    cord(j%5===0?sheen:hair,id===0?1.6+j%4*.74:3+j%4,path,6,.64)
    if(j%3===0)cord(sheen,1.04,path.map(([x,y,z,k])=>[x,y+3*k,z-k*3,k]),4)
   }
  }
  if(long){
   let loose=id===0||look===2||look===4
   if(loose){
    loft(hair,[[1424,50,23,91],[1454,84,45,94],[1509,104,56,94],[1573,108,58,92],[1630,106,58,91],[1680,104,58,80],[1740,91,60,77],[1765,62,49,69],[1784,28,27,54]],24,1,(x,y,z,c,k,p,v,a)=>{
     let curl=5*sin(4*a+y*.051)
     point(x+p*curl,y,z+v*curl,c,.54+.17*sin(a*33))
    })
    if(portrait)for(let s of sides)for(let j=0;j<20;j++){
     let length=262+57*sin(j*2.79+s)+6*j
     let path=seq(20,t=>{
      let wave=sin(8*t+j*.17+s*.6),r=.018+pow(sin(t**.69*PI),.74)
      return [s*(70+39*sin(t**.66*PI*.88)+11*wave+5*sin(15*t+j*.38)+4*cos(j*3.41)),1756-length*t,-53+j*4.2-24*sin(t*3.6)+14*cos(9*t+j*.23)-87*t*t,r]
     })
     cord(darker(hair,.81+.39*sin(j*1.4)),3.5+j%6,path,6,.49)
     cord(darker(hair,1.48),.95,path.map(([x,y,z,k])=>[x+s*k*4,y,z-5*k,k]),4)
    }
   }
   if(!loose){
    let drop=cap?126:0
    oval(hair,0,1738-drop*.54,101,81,76,63,18)
    oval(hair,0,1795-drop,119,67,67,64,20)
    if(near)for(let i=0;i<10;i++)cord(hair,6.5,seq(15,t=>{
     let a=TAU*t,r=i*PI/8+.5*cos(a)
     return [67*cos(a),1796-drop+61*sin(a)*sin(r),117+61*sin(a)*cos(r)]
    }))
   }
   let locks=portrait?36:near?18:7
   for(let j=0;j<locks;j++){
    let a=1.025+(TAU-2.05)*j/(locks-1),s=sin(a),c=cos(a),side=abs(s)
    let length=loose?322+36*cos(5*a)+21*sin(j*1.7):118+19*sin(a*7)
    if(!loose&&side<.85)continue
    let path=seq(near?14:5,t=>{
     let bend=a+t*.31*sin(a*3.1)+.1*sin(t*8+j*.47)
     let amp=sin(PI*t),r=loose?102+12*amp:87+5*amp
     return [sin(bend)*r*(.77+.23*sin(PI*t**.65))+6*sin(9*t+a),1758-length*t,12-cos(bend)*(107+22*t)+t*25+9*cos(t*9+a),.034+.96*pow(amp,.71)]
    })
    cord(hair,near?loose?id===0?11:17:10:41,path,near?7:4,id===0?.58:.78)
    if(portrait&&j%2===0)cord(darker(hair,1.8),1.4,path.map(([x,y,z,k])=>[x+s*12*k,y,z-c*11*k,k]),4)
   }
  }
  tresses=false
  if(cap||beanie){
   let hat=main?0xe44637:police?0x223452:crew||beanie?ink:top
   loft(hat,[[1729,97,121],[1736,104,130],[1775,104,128],[1811,91,110],[1835,57,74],[1847,2,2]],26,.94)
   if(beanie)band(hat,0,1717,0,111,61,134,28)
   else{
    let dir=main?1:-1
    oval(hat,0,1736,dir*134,107,12,94,24,.68)
    if(near){
     oval(hat,0,1846,0,9,5,9)
     for(let j=0;j<6;j++){
      let a=TAU*j/6
      cord(hat,2.2,[[0,1848,0],[57*sin(a),1836,74*cos(a)],[92*sin(a),1811,111*cos(a)],[105*sin(a),1775,129*cos(a)],[105*sin(a),1737,131*cos(a)]])
     }
     band(hat,0,1726,0,106,13,132,26)
     oval(main?ink:cream,0,1771,-dir*129,39,22,4,16,.48)
     if(main)for(let j=-2;j<=2;j++)oval(j===-2?gold:0x41404a,11*j,1768,-134,3,3,2,8)
     else oval(police?gold:hat,0,1771,-dir*133,16,16,4)
     if(main){
      oval(cream,0,1786,124,33,25,6,16,.54)
      cord(hat,4,[[-22,1780,130],[-10,1795,130],[0,1780,130],[10,1795,130],[22,1780,130]])
     }
    }
   }
  }
  if(id===2){
   cord(gold,11,seq(24,t=>[114*cos(t*PI),1662+196*sin(t*PI),17]),8)
   for(let s of sides){
    oval(ink,100*s,1665,7,30,61,49)
    oval(gold,122*s,1665,7,19,51,43)
    if(near)oval(ink,138*s,1665,7,6,27,23)
   }
  }
  let geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('finish',new T.Float32BufferAttribute(finish,2))
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  geo.setIndex(faces.concat(tint));geo.computeVertexNormals()
  if(main){geo.addGroup(0,faces.length,0);geo.addGroup(faces.length,tint.length,1)}
  return geo
 }
 function make(main,who,uniform){
  let police=uniform==='police',crew=typeof uniform==='number',id=police||crew?-1:who
  let skin=main?0xc58459:pick([0xa65f42,0xe8b590,0x8e5338,0xffd4ae]),top=main?0x0eb5a4:pick(pastel),denim=main?0x26354a:pick([0x273151,0x68214a,0x264d62])
  let hair=main?0x231b1e:pick([0x251928,0x8c4427,0x27182b,0x4c2325,0xe79f52]),look=main||id>=0?-1:floor(rand(0,8))
  if(!main&&id>=0)rng()
  let key=main?'lead':police?'pd'+who:crew?'crew'+uniform:id>=0?'role'+id:'street'+look+'_'+(skin%3)
  let spec=cached(assets,key,()=>{
   if(who>=0){
    skin=[0xc18056,0xa46644,0xe8aa79,0xdfa076,0x935737,0xf2b986][who]
    hair=[0x412034,0x37252a,0x352132,0x241f2b,0x271b20,0x852f1f][who]
   }
   if(id>=0){
    top=[0xdc3461,0xe67929,0x6765bf,0x2b9a9d,0x314259,0xffcb50][id]
    denim=[0x24314a,0x383442,0x262a44,0xe1dbcf,0x203446,0x165664][id]
   }
   if(police||crew){top=crew?uniform:0x253f62;denim=0x1b2738;look=-1}
   let female=[0,3,5].includes(id)||[2,4,7].includes(look),build=id===1||id===4?1.09:id===2?.94:1
   return {main,id,skin,hair,top,denim,female,build,police,crew,look}
  })
  let root=group(),g=group(root),limbs=[],bones=[]
  plane(root,shadowMat,0,.024,0,1.25,1.04)
  function joint(parent,x,y,z=0){
   let b=new T.Bone();b.position.set(x,y,z);parent.add(b);bones.push(b);return b
  }
  let hips=joint(g,0,.942),chest=joint(hips,0,.088),head=joint(chest,0,.54)
  for(let s of [-1,1]){
   let leg=joint(hips,s*(spec.female?.091:.096),0),shin=joint(leg,0,-.437),foot=joint(shin,0,-.407)
   let arm=joint(chest,s*(spec.female?.191:.216)*spec.build,.371),elbow=joint(arm,0,-.293)
   limbs.push({leg,arm,shin,foot,elbow,s})
  }
  let eyes=joint(head,0,.111),mouth=joint(head,0,.042),outfit=main?fabric(spec.top):null
  let body=new T.SkinnedMesh(main?(spec.hi??=sew(spec,true)):(spec.low??=sew(spec,false)),main?[shared,outfit]:shared)
  body.castShadow=body.receiveShadow=true;body.boundingSphere=new T.Sphere(V(0,1,0),1.58)
  g.add(body);root.updateMatrixWorld(true);body.bind(new T.Skeleton(bones))
  if(spec.female)g.scale.set(.96,.958,.96)
  return {root,g,limbs,body,spec,outfit,chest,head,hips,eyes,mouth,phase:0,x:0,z:0,y:0,a:0,vy:0,stepSpeed:0,air:0}
 }
 // Prepare nearby residents one style at a time while the browser has spare
 // time. The synchronous close-up path remains available for instant travel.
 const upcoming=new Set()
 let idle=0
 function prepare(spec){
  if(spec.hi||!window.requestIdleCallback||upcoming.has(spec))return
  upcoming.add(spec)
  if(!idle)idle=requestIdleCallback(warm)
 }
 function warm(deadline){
  idle=0
  for(let spec of upcoming){
   if(!spec.hi&&deadline.timeRemaining()<9)break
   upcoming.delete(spec)
   if(spec.hi)continue
   spec.hi=sew(spec,true)
   break
  }
  if(upcoming.size)idle=requestIdleCallback(warm)
 }
 function detail(h){
  let d=(camera.position.x-h.x)**2+(camera.position.z-h.z)**2
  let rich=d<(h.body.geometry===h.spec.hi?324:225)||h.root.parent!==scene
  if(!rich&&d<784&&!h.spec.hi&&h.civil)prepare(h.spec)
  h.body.geometry=rich?(h.spec.hi??=sew(h.spec,true)):h.spec.low
  if(h.body.material!==shared)h.body.material=shared
  h.body.castShadow=d<1024||rich
 }
 function portrait(h){
  h.body.geometry=h.spec.hi??=sew(h.spec,true)
  h.body.material=closeUp
 }
 return {make,detail,portrait,prepare}
})()
function human(main=false,who=-1,uniform=null){return bayWardrobe.make(main,who,uniform)}
function animateHuman(h,speed,dt,defer=false){
 h.root.position.set(h.x,h.y+((h.x<273&&roadDist(h.x,h.z)>9)?.134:0),h.z);h.root.rotation.y=-h.a
 if(h.spec.main&&mode==='play'){
  animateLeadHuman(h,dt)
  return
 }
 let v=h.stepSpeed=dt?damp(h.stepSpeed,min(speed,9),16,dt):speed
 h.air=dt?damp(h.air,abs(h.vy)>.15?1:0,13,dt):0
 h.gaitOffset=h.spec.main?0:(((h.id??h.idx??h.spec.id)|0)+1)*2.4
 h.cadence=1+.041*sin(h.gaitOffset)
 h.phase+=dt*clamp(v/1.5)*(4.55+min(v,2)*1.38+clamp((v-1.7)/3)*2.27+clamp((v-4.6)/4)*2.2)*h.cadence
 h.posePending=defer;h.poseGesture=0
 if(!defer)poseHuman(h)
}
function poseHuman(h){
 h.posePending=false
 if(!h.spec.main)bayWardrobe.detail(h)
 let v=h.stepSpeed,air=h.air,offset=h.gaitOffset,cadence=h.cadence
 let stride=clamp(v/1.5),run=clamp((v-1.7)/3),sprint=clamp((v-4.6)/4)
 let t=h.phase+offset,f=sin(t),r=cos(t),breath=sin(elapsed*2.16*cadence+offset)
 let armed=h.spec.main&&equipped>=0&&mode==='play',duck=armed?aim.crouch:0
 let talking=mode==='talk'&&h===partner
 h.head.position.y=talking?.523:.54
 h.eyes.scale.y=1-.94*clamp(1-abs((elapsed+abs(offset))%3.67-2.36)/.096)
 h.mouth.position.y=.042-((talking||h.chat)?.004*max(0,sin(elapsed*19)+.42*cos(elapsed*28)):0)
 if(talking){
  let time=elapsed+h.id*.371
  let blink=clamp(1-abs(time%3.86-2.1)/.126)
  h.eyes.scale.y=(.925+.044*sin(3.8*time)+.026*cos(6.1*time))*(1-.96*blink*blink*(3-2*blink))
  let speech=clamp(.54+.34*sin(17*time)+.27*cos(23*time)+.13*sin(8*time))*clamp(1.1+1.27*cos(2.73*time))
  h.mouth.position.y=.042-.0066*speech
  h.mouth.scale.x=1-.075*speech
 }else h.mouth.scale.x=1
 let ground=1
 h.g.rotation.x=0
 let idle=(1-stride)*sin(.9*elapsed+offset),sway=stride*r
 h.hips.position.x=.019*sway+.011*idle
 h.hips.rotation.set(0,.088*stride*f,.023*sway+.009*idle)
 h.chest.rotation.set(-.034-.16*run-.075*sprint-.14*duck+.009*breath,-.22*stride*f+.027*idle,-.013*sway+.008*breath)
 h.head.rotation.set(.034+.115*run+.09*duck+.017*breath+(talking?.042*sin(elapsed*3.7):0),.105*stride*f+.072*sin(elapsed*.96+offset)-(talking?.17:0),-.017*sway-.013*idle)
 for(let {leg,arm,shin,foot,elbow,s} of h.limbs){
  let swing=s*f,passing=s*r,flex=max(0,passing*.94-swing*.33)
  let thigh=.045+stride*(.061+run*.21+swing*(.409+run*.26+sprint*.105)+(.09+.03*run)*passing)
  let knee=.086+stride*(.093+.049*run+flex*(.57+run*.76+sprint*.38)+(.086+.19*run)*max(0,-passing))
  leg.rotation.set(lerp(thigh,s>0?1.19:.14,air)+duck*.91,0,s*(.027+duck*.18))
  shin.rotation.x=-lerp(knee,s>0?.95:1.1,air)-duck*1.87
  let toe=-stride*max(0,.65*passing-.46*swing)*(.69+.76*run)
  foot.rotation.set(toe-(thigh-knee)+duck*.96,-s*.112,0)
  ground=min(ground,.942-.437*cos(thigh)-.407*cos(thigh-knee)-.093*cos(toe)+.184*sin(toe))
  let armSwing=-(swing-.13*passing)*stride*(.39+.42*run+.19*sprint)+.039*s*idle
  arm.rotation.set(-.133-.25*run+armSwing+air*s*.72,s*.076,s*(.117+.087*run+.27*air+.015*breath))
  elbow.rotation.set(.294+run*.91+.19*max(0,armSwing)+.023*breath,s*.13,-s*(.097+.048*run))
  if(armed){
   arm.rotation.set(s>0?1.326+aim.pitch:1.1+aim.pitch,-s*.15,.008)
   elbow.rotation.set(s>0?.41:.85,s>0?0:-.71,0)
  }
 }
 // Keep a planted sole in the walk cycle, then allow a short flight phase as cadence rises.
 let walk=-ground+.003,flight=-.039+.034*f*f
 h.g.position.y=lerp(lerp(walk,flight,run*clamp((ground-.04)*8)),0,air)+.002*breath
 if(h.poseGesture)gesture(h,h.poseGesture)
}

// World-space contacts stay fixed through stance. The ankle target is solved
// against the pelvis after its weight shift, so leaning and crouching keep the soles planted.
const leadDown=V(0,-1,0),leadLegTarget=V(),leadKnee=V(),leadPole=V(),leadShin=V()
const leadInverseHips=new T.Quaternion(),leadInverseLeg=new T.Quaternion(),leadInverseFoot=new T.Quaternion()
const leadChestOrigin=V(),leadHand=V(),leadElbow=V(),leadArmAxis=V(),leadArmPole=V()
const leadChestInverse=new T.Quaternion(),leadUpperAim=new T.Quaternion(),leadLowerAim=new T.Quaternion(),leadArmTemp=new T.Quaternion()
const leadWeaponRotation=new T.Euler(0,0,0,'YXZ')
const leadShoe=new T.Euler(0,0,0,'YXZ')
const leadSmooth=t=>{t=clamp(t);return t*t*(3-2*t)}
function leadPlant(foot,x,z,a,phase){
 Object.assign(foot,{x,z,a,fromX:x,fromZ:z,fromA:a,phase})
}
function leadReset(h){
 const gait={x:h.x,z:h.z,a:h.a,vx:0,vz:0,turn:0,phase:.115,amount:0,air:0,airTime:0,airBlend:0,lead:1,landing:0,rest:0,feet:[{},{}],weapon:{position:V(),rotation:new T.Quaternion(),carry:0,reload:0,blend:0}}
 for(let i=0;i<2;i++){
  let s=h.limbs[i].s,offset=s*.108
  leadPlant(gait.feet[i],h.x+offset*cos(h.a),h.z+offset*sin(h.a),h.a,i*.5+gait.phase)
 }
 return gait
}
function leadLegIK(h,limb,x,y,z,yaw,pitch){
 const {leg,shin,foot,s}=limb
 leadLegTarget.set(x-h.g.position.x,y-h.g.position.y,z-h.g.position.z).sub(h.hips.position)
 leadLegTarget.applyQuaternion(leadInverseHips).sub(leg.position)
 const upper=-shin.position.y,lower=-foot.position.y
 const length=clamp(leadLegTarget.length(),.25,upper+lower-.004)
 leadLegTarget.normalize()
 // Keep the knee tracking the shoe during lateral steps.
 leadPole.set(s*.095+sin(yaw)*.26,0,-1).addScaledVector(leadLegTarget,-leadPole.dot(leadLegTarget)).normalize()
 const along=(upper*upper-lower*lower+length*length)/(2*length)
 const bend=sqrt(max(.00001,upper*upper-along*along))
 leadKnee.copy(leadLegTarget).multiplyScalar(along).addScaledVector(leadPole,bend)
 leg.quaternion.setFromUnitVectors(leadDown,leadKnee.normalize())
 leadInverseLeg.copy(leg.quaternion).invert()
 leadKnee.copy(leadLegTarget).multiplyScalar(along).addScaledVector(leadPole,bend)
 leadShin.copy(leadLegTarget).multiplyScalar(length).sub(leadKnee).normalize().applyQuaternion(leadInverseLeg)
 shin.quaternion.setFromUnitVectors(leadDown,leadShin)
 leadInverseFoot.copy(h.hips.quaternion).multiply(leg.quaternion).multiply(shin.quaternion).invert()
 leadShoe.set(pitch,yaw,0)
 foot.quaternion.setFromEuler(leadShoe).premultiply(leadInverseFoot)
}
function placeLeadWeapon6(gun){
 const mount=hero.leadGait?.weapon
 if(!mount?.blend||!armed())return false
 gun.position.copy(mount.position).applyQuaternion(hero.root.quaternion).add(hero.root.position)
 gun.quaternion.copy(hero.root.quaternion).multiply(mount.rotation)
 return true
}
function neutralLeadWater6(){
 if(!hero.leadGait)return
 hero.leadGait=null
 hero.hips.position.set(0,.942,0);hero.hips.rotation.set(0,0,0)
 hero.chest.rotation.set(0,0,0);hero.head.rotation.set(0,0,0)
 for(let {s,arm,elbow,leg,shin,foot} of hero.limbs){
  arm.rotation.set(.3,0,s*.13);elbow.rotation.set(.32,0,0)
  leg.rotation.set(0,0,0);shin.rotation.set(0,0,0);foot.rotation.set(0,0,0)
 }
}
function leadWeaponMount(h,gait,crouch,charge,bob){
 const w=gait.weapon,angle=aim.pitch
 const draw=leadSmooth(aim.drawing+.22),sprint=leadSmooth((h.stepSpeed-5.3)/2.65)
 const refill=reloading>0?sin(PI*clamp(1-reloading/reloadDuration(equipped))):0
 const carry=clamp(sprint*.94+gait.airBlend*.46+charge*.25)
 const pistol=equipped===0,vert=angle*(.27+.1*max(0,angle))
 w.carry=carry;w.reload=refill;w.blend=draw
 w.position.set((pistol?.135:.18)+.13*carry+.073*refill,1.338-.344*crouch+.023*bob- .217*carry-.083*refill+vert,-[.608,.463,.448,.483,.421][equipped]+.189*carry+.089*refill)
 leadWeaponRotation.set(lerp(angle+fireFlash*1.18+.025*bob,-.54,refill*.89+carry*.1),-.16*carry+.085*refill,.18*carry-.24*refill)
 w.rotation.setFromEuler(leadWeaponRotation)
 leadChestOrigin.copy(h.chest.position).applyQuaternion(h.hips.quaternion).add(h.hips.position).add(h.g.position)
 leadChestInverse.copy(h.hips.quaternion).multiply(h.chest.quaternion).invert()
}
function leadWeaponGrip(limb,mount){
 const {arm,elbow,s}=limb
 const length=[.4,.89,1.086,.63,1.24][equipped],pistol=equipped===0
 if(s>0)leadHand.set(0,-.161,length*.24)
 else if(pistol)leadHand.set(-.054,-.128,.055)
 else leadHand.set(-.042,-.086,-length*.17)
 leadHand.applyQuaternion(mount.rotation).add(mount.position).sub(leadChestOrigin).applyQuaternion(leadChestInverse).sub(arm.position)
 if(s<0&&mount.reload)leadHand.lerp(leadArmAxis.set(.134,-.464,-.13),mount.reload)
 const upper=-elbow.position.y,lower=.356
 const radius=clamp(leadHand.length(),.12,upper+lower-.009)
 leadHand.normalize()
 leadArmPole.set(s*(s>0?.62:.47),-.81,.14).addScaledVector(leadHand,-leadArmPole.dot(leadHand)).normalize()
 const along=(upper*upper-lower*lower+radius*radius)/(2*radius)
 const bend=sqrt(max(.00001,upper*upper-along*along))
 leadElbow.copy(leadHand).multiplyScalar(along).addScaledVector(leadArmPole,bend)
 leadUpperAim.setFromUnitVectors(leadDown,leadArmAxis.copy(leadElbow).normalize())
 leadArmTemp.copy(leadUpperAim).invert()
 leadArmAxis.copy(leadHand).multiplyScalar(radius).sub(leadElbow).normalize().applyQuaternion(leadArmTemp)
 leadLowerAim.setFromUnitVectors(leadDown,leadArmAxis)
 const weight=mount.blend*(s>0?1:1-.91*mount.carry)
 arm.quaternion.slerp(leadUpperAim,weight);elbow.quaternion.slerp(leadLowerAim,weight)
}

// Index world-space bounds once. Newly added scenery and restored crates append lazily.
const solidGrid=new Map(),emptyCell=[]
let indexedSolids=0,solidQuery=0
function resetSolidGrid(){solidGrid.clear();indexedSolids=0}
function solidRange(x0,z0,x1,z1){
 if(indexedSolids>solids.length)resetSolidGrid()
 while(indexedSolids<solids.length){
 let b=solids[indexedSolids++]
 b.rx=b.round?b.w:abs(b.c)*b.w+abs(b.s)*b.d
 b.rz=b.round?b.w:abs(b.s)*b.w+abs(b.c)*b.d
 for(let i=floor((b.x-b.rx)/12);i<=floor((b.x+b.rx)/12);i++)
 for(let j=floor((b.z-b.rz)/12);j<=floor((b.z+b.rz)/12);j++){
 let key=i*1024+j,cell=solidGrid.get(key)
 if(!cell)solidGrid.set(key,cell=[])
 cell.push(b)
 }}
 let a=floor(x0/12),b=floor(z0/12),c=floor(x1/12),d=floor(z1/12)
 if(a===c&&b===d)return solidGrid.get(a*1024+b)||emptyCell
 let result=[],id=++solidQuery
 for(let i=a;i<=c;i++)for(let j=b;j<=d;j++){
 let cell=solidGrid.get(i*1024+j)
 if(cell)for(let t of cell)if(t.query!==id){t.query=id;result.push(t)}
 }
 return result
}
// Narrow phase in world metres. Separate the shell, bumpers, wheels and spoiler.
const carParts=[[0,-2.332,.677,.05],[0,-2.215,.914,.084],[0,-1.951,1.023,.19],[0,-1.335,1.047,.435],[0,-.10,1.03,.80],[0,1.14,1.055,.44],[0,1.846,1.052,.27],[0,2.199,.98,.086],[0,2.315,.854,.097]]
for(let s of [-1,1])carParts.push([s*1.067,-.68,.173,.078])
const rsParts=[...carParts,[0,2.04,1.048,.14]]
function carBoxes(v,x=v.x,z=v.z,a=v.a){
 const c=cos(a),s=sin(a)
 return (v.type===3?rsParts:carParts).map(([u,f,w,d])=>({x:x+u*c-f*s,z:z+u*s+f*c,c,s,w,d}))
}
function circleBox(x,z,r,b){
 let dx=x-b.x,dz=z-b.z
 return max(abs(dx*b.c+dz*b.s)-b.w,0)**2+max(abs(dz*b.c-dx*b.s)-b.d,0)**2<r*r
}
function overlapBoxes(a,b,out){
 let dx=a.x-b.x,dz=a.z-b.z,minHit=Infinity,mx=0,mz=0
 function axis(x,z){
 let h=dx*x+dz*z
 let r=a.w*abs(x*a.c+z*a.s)+a.d*abs(z*a.c-x*a.s)+b.w*abs(x*b.c+z*b.s)+b.d*abs(z*b.c-x*b.s)-abs(h)
 if(r<=.00001)return false
 if(r<minHit){minHit=r;mx=(h<0?-x:x);mz=(h<0?-z:z)}
 return true
 }
 if(!axis(a.c,a.s)||!axis(-a.s,a.c)||!axis(b.c,b.s)||!axis(-b.s,b.c))return false
 if(out&&minHit>out.amount)Object.assign(out,{amount:minHit,x:mx,z:mz})
 return true
}
function vehicleContact(v,u,x=v.x,z=v.z){
 if(abs(v.y-u.y)>=vehicleHeight(v.y>u.y?u:v)||hypot(x-u.x,z-u.z)>5.4)return null
 let a=carBoxes(v,x,z),b=carBoxes(u),out={amount:0}
 for(let i of a)for(let j of b)overlapBoxes(i,j,out)
 return out.amount?out:null
}
// Cross-section of each 65 cm sloping steel brace over the moving body's height.
function wheelStruts(y,height,check){
 if(y>=23.8||y+height<=.15)return false
 let slope=11/23.65,lo=max(.15,y),hi=min(23.8,y+height)
 let offset=11-((lo+hi)/2-.15)*slope
 let width=.325*hypot(1,slope)+(hi-lo)*slope/2
 for(let s of [-1,1])if(check({x:302+s*offset,z:-112,w:width,d:.325,s:0,c:1}))return true
 return false
}
function crossBeach(b,land){
 for(let j of [-1,0,1])for(let k of [-1,1]){
 let x=b.x+b.c*b.w*k-b.s*b.d*j,z=b.z+b.s*b.w*k+b.c*b.d*j
 if(abs(z)<=282.5&&(land?x>beachEdge(z):x<beachEdge(z)))return true
 }
 return false
}
function carBlocked(v,x,z,a=v.a){
 let boxes=null
 for(let r of ramps)if(abs(x-r.x)<5.22&&abs(z-r.z)<7.73&&v.y<1.58){
 let low=max(-5.01,(v.y+.8-1.097)/.213)
 if(low>=5.01)continue
 let face={x:r.x,z:r.z+r.s*(5.01+low)/2,w:2.5,d:(5.01-low)/2,c:1,s:0}
 boxes??=carBoxes(v,x,z,a)
 if(boxes.some(t=>overlapBoxes(t,face)))return true
 }
 if(abs(x-302)<15&&abs(z+112)<3.1){
 boxes=carBoxes(v,x,z,a)
 let hood=[.82,.94,1.15,.82][v.type]
 if(wheelStruts(v.y,hood,b=>boxes.some(t=>overlapBoxes(t,b))))return true
 let roof={x,z,w:.847,d:v.type===2?1.07:.57,s:sin(a),c:cos(a)}
 if(wheelStruts(v.y+hood,[1.29,1.54,1.89,1.29][v.type]-hood,b=>overlapBoxes(roof,b)))return true
 }
 if(x< -279||x>327||abs(z)>279){
 boxes=carBoxes(v,x,z,a)
 for(let b of boxes){
 let w=abs(b.c)*b.w+abs(b.s)*b.d,d=abs(b.s)*b.w+abs(b.c)*b.d
 if(b.x-w< -282.5||(b.x+w>330&&crossBeach(b,true))||abs(b.z)+d>282.5)return true
 }}
 for(let b of solidRange(x-2.72,z-2.72,x+2.72,z+2.72)){
 if(abs(x-b.x)>b.rx+2.72||abs(z-b.z)>b.rz+2.72||v.y>=b.h-.00001||v.y+vehicleHeight(v)<=(b.y||0))continue
 boxes??=carBoxes(v,x,z,a)
 for(let t of boxes)if(b.round?circleBox(b.x,b.z,b.w,t):overlapBoxes(t,b))return true
 }
 return false
}
function vehicleHeight(v){return [1.29,1.54,1.89,1.29][v.type]+(v.police?.18:0)}
function rampAt(x,z){return ramps.find(r=>abs(x-r.x)<2.5&&abs(z-r.z)<5.01)}
function rampY(x,z,r=rampAt(x,z)){return r?1.097+(z-r.z)*r.s*.213:0}
function collider(x,z,r,y=0,height=1.93,bounds=true){
 if(rampY(x,z)>y+.12)return true
 if(abs(x-302)<12+r&&abs(z+112)<.325+r&&wheelStruts(y,height,b=>circleBox(x,z,r,b)))return true
 if(bounds&&(x< -282.5+r||x>beachEdge(z)-r||abs(z)>282.5-r))return true
 for(let b of solidRange(x-r,z-r,x+r,z+r))if(y<b.h-.00001&&y+height>(b.y||0)&&abs(b.x-x)<b.rx+r&&abs(b.z-z)<b.rz+r){
 if(b.round?(x-b.x)**2+(z-b.z)**2<(b.w+r)**2:circleBox(x,z,r,b))return true
 }
 return false
}
function collisionMove(c,dx,dz,r,bounds=true){
 let steps=Math.ceil(max(abs(dx),abs(dz))/(c.tyres?.24:min(r,.25)))
 if(steps>1){
 let amount=0
 for(let i=0;i<steps;i++)amount=max(amount,collisionMove(c,dx/steps,dz/steps,r,bounds))
 return amount*steps
 }
 function blockedCover(x,z){
 if(c!==hero){
  if(!c.civil&&!c.active)return false
  if(!car&&!vessel&&hero.y<1.84&&abs(hero.x-x)<.68&&abs(hero.z-z)<.68){
   let d=(hero.x-x)**2+(hero.z-z)**2
   if(d<.664**2&&d<(hero.x-c.x)**2+(hero.z-c.z)**2)return true
  }
  return !!c.civil&&nearSlowCar(x,z,.32,c)
 }
 if(occupiedOnFoot(x,z,hero.y,hero))return true
 for(let b of cars)if(b.mode!=='off'&&abs(x-b.x)<3&&abs(z-b.z)<3&&hero.y<b.y+vehicleHeight(b)&&b.y<hero.y+1.93){
 let parts=carBoxes(b)
 if(parts.some(t=>circleBox(x,z,r,t))&&!parts.some(t=>circleBox(c.x,c.z,r,t)))return true
 }
 if(op&&op.i<2){
 let w=op.i===0?1:.8,d=op.i===0?2.28:.7,top=op.i===0?1.86:2.6
 let hit=(u,v)=>abs(op.at.x-u)<w+r&&abs(op.at.z-v)<d+r
 if(hero.y<top&&hit(x,z)&&!hit(c.x,c.z))return true
 }
 return false
 }
 const hit=(x,z)=>c.tyres?carBlocked(c,x,z)||((c===car||c.mode==='coast')&&noseBlocked(c,x,z)):collider(x,z,r,c.y||0,1.93,bounds)||blockedCover(x,z)
 let amount=0
 for(let k of ['x','z']){
 let delta=k==='x'?dx:dz
 if(!delta)continue
 let intersects=f=>hit(c.x+(k==='x'?delta*f:0),c.z+(k==='z'?delta*f:0))
 if(!intersects(1)){c[k]+=delta;continue}
 let lo=0,hi=1
 for(let i=0;i<7;i++){let t=(lo+hi)/2;if(intersects(t))hi=t;else lo=t}
 c[k]+=delta*lo;amount=max(amount,abs(delta))
 }
 return amount
}
function supportY(o){
 let y=o.tyres?0:rampY(o.x,o.z),boxes=null
 let r=o.tyres?2.72:.31
 for(let b of solidRange(o.x-r,o.z-r,o.x+r,o.z+r)){
 if(b.h>o.y+.005||b.h<=y||abs(o.x-b.x)>b.rx+r||abs(o.z-b.z)>b.rz+r)continue
 if(o.tyres){
 boxes??=carBoxes(o)
 if(boxes.some(t=>b.round?circleBox(b.x,b.z,b.w,t):overlapBoxes(t,b)))y=b.h
 }else if(b.round?hypot(o.x-b.x,o.z-b.z)<b.w+.31:circleBox(o.x,o.z,.31,b))y=b.h
 }
 if(o===hero&&hero.y>1.2)for(let c of cars){
 let top=c.y+vehicleHeight(c)
 if(c.mode!=='off'&&top<=hero.y+.005&&top>y&&abs(c.x-o.x)<3&&abs(c.z-o.z)<3&&carBoxes(c).some(b=>circleBox(o.x,o.z,.31,b)))y=top
 }
 return y
}
function ceilingY(o){
 let r=o.tyres?2.72:.31,h=o.tyres?vehicleHeight(o):1.93,limit=Infinity,boxes
 for(let b of solidRange(o.x-r,o.z-r,o.x+r,o.z+r)){
 if(!b.y||b.y<o.y+h-.00001||b.y>=limit)continue
 if(o.tyres){
 boxes??=carBoxes(o)
 if(boxes.some(t=>b.round?circleBox(b.x,b.z,b.w,t):overlapBoxes(t,b)))limit=b.y
 }else if(b.round?hypot(o.x-b.x,o.z-b.z)<b.w+r:circleBox(o.x,o.z,r,b))limit=b.y
 }
 return limit-h
}
function integrateHeight(o,dt,g,ground,ramp=false){
 o.vy-=g*dt
 let next=o.y+o.vy*dt
 if(next<=ground){next=ground;if(!ramp)o.vy=0}
 if(next>o.y){
 let ceiling=ceilingY(o)
 if(next>=ceiling){next=ceiling;o.vy=0}
 }
 o.y=next
}



// Live people stand clear of the car's mirrors, while a moving impact still goes through carContact.
function anyStanding(x,z,range,hit){
 function test(p){
  if(abs(x-p.x)>range||abs(z-p.z)>range||p.hp<=0||p.down||p.civil&&job?.kind==='taxi'&&p===job.npc)return false
  if(!p.civil&&!p.active)return false
  return hit(p)
 }
 return citizens.some(test)||policeUnits.some(test)||rivals.some(test)||!!(onSite&&test(onSite))
}
function occupiedOnFoot(x,z,y=0,source=null){
 return anyStanding(x,z,1,p=>{
  if(p===source||y>=(p.y||0)+1.82||y+1.82<=(p.y||0))return false
  const d=(p.x-x)**2+(p.z-z)**2
  return d<.666**2&&(!source||d<(p.x-source.x)**2+(p.z-source.z)**2)
 })
}
function noseBlocked(c,x,z,a=c.a){
 if(race||c.y>1.18||abs(c.v)>=4)return false
 let parts
 return anyStanding(x,z,3.3,p=>{
  if(c.y+vehicleHeight(c)<=(p.y||0))return false
  parts??=carBoxes(c,x,z,a)
  if(!parts.some(b=>circleBox(p.x,p.z,.32,b)))return false
  // An actor leaning against an existing bumper must still be able to step away.
  if(carBoxes(c).some(b=>circleBox(p.x,p.z,.32,b))&&(p.x-x)**2+(p.z-z)**2>=(p.x-c.x)**2+(p.z-c.z)**2)return false
  if(p.civil&&p!==onSite&&abs(c.v)>.06&&!(p.alarmed>0)){
   const right=cos(a),back=sin(a),side=((p.x-c.x)*right+(p.z-c.z)*back>=0?1:-1)
   p.avoid={x:p.x-right*side*3,z:p.z-back*side*3};p.alarmed=.45
   if(p.name&&!p.returnPoint)p.returnPoint={x:p.x,z:p.z}
  }
  return true
 })
}
function nearSlowCar(x,z,r=.32,source){
 for(let c of cars){
  if(c.mode==='off'||c.y>1.18||abs(c.v)>=4||abs(x-c.x)>3.35||abs(z-c.z)>3.35)continue
  let b=carBoxes(c)
  if(b.some(v=>circleBox(x,z,r,v))&&(!source||!b.some(v=>circleBox(source.x,source.z,r,v))))return true
 }
 return false
}


const saveKey='sunsetbay-v1'
const defaults={cash:350,chapter:0,found:[],best:[],paint:0,level:0,quality:1,sound:true,radio:1,km:0,drift:0,friends:[],jobs:0}
let data={...defaults}
try{Object.assign(data,JSON.parse(localStorage.getItem(saveKey)||'{}'))}catch{}
const originalQuality=data.quality
 if(bayBoot.lite)data.quality=0
 function save(){
 try{if(typeof ledger6==='function')ledger6()}catch{}
 try{localStorage.setItem(saveKey,JSON.stringify(bayBoot.lite?{...data,quality:originalQuality}:data))}catch{}
}
const cars=[],walkers=[],hero=human(true),dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
function trafficLane(lane,z){
 for(let r of ramps)if(abs(lane-r.x)<3.9&&abs(z-r.z)<20){
 let offset=r.x<lane?3.9:-3.9
 return lerp(lane,r.x+offset,clamp((20-abs(z-r.z))/12))
 }
 return lane
}
function spawn(type,color,x,z,a,mode='park'){
 let c=makeCar(type,color,mode==='cop');Object.assign(c,{x,z,a,mode,target:rand(8,15)})
 if(mode==='traffic'&&abs(cos(a))>.5){c.lane=x;c.x=trafficLane(x,z)}
 cars.push(c);syncCar(c,0);return c
}
let home=spawn(0,paints[data.paint],269.8,212,0,'player'),car=home,player=home
hero.root.visible=false
for(let i of roads)for(let s of [-1,1]){
 let a=rand(-220,220)
 spawn(floor(rand(0,3)),pick(paints),i+(i===B?2:3)*s,a,s===1?0:PI,'traffic')
 spawn(floor(rand(0,3)),pick(paints),a,i+3*s,s*PI/2,'traffic')
 for(let j=0;j<2;j++){let z=pick(roads.slice(0,-1))+rand(19,67)
 if(i===B&&s===1)z=-228+j*87
 else if(i===B&&z>160)z=121
 if(lots63.some(l=>abs(i+7*s-l.x)<17&&abs(z-l.z)<7))z+=z>0?-14:14
 if(!ramps.some(r=>abs(i+7*s-r.x)<4&&abs(z-r.z)<8)&&cars.every(c=>dist(c,{x:i+7*s,z})>6))spawn(floor(rand(0,4)),pick(paints),i+7*s,z,s===1?0:PI)}
}
for(let i=0;i<52;i++){
 let h=human();h.x=pick(roads)+pick([11,-11]);h.z=rand(-B,B);h.a=pick([0,PI]);h.v=rand(.84,1.81)
 if(i<13)h.x=rand(277,291)
 walkers.push(h)
}
const cops=[]
const garages=lots63.filter(l=>l.kind==="garage").map(streetPin63)
const tasks=[
 ['沿海快递','米娅','把唱片送到灯塔街的露天舞台。沿着青色路线走，别让乐队等太久。',500,60,[[267,145],[267,4],[263,-88],[174,-91],[89,-90]],'送达唱片'],
 ['穿针引线','里奥','他们说你只会跑直线。来旧城，把这条街道赛的纪录拿下。',850,52,[[88,-131],[88,-174],[0,-176],[-89,-177],[-89,-89],[-176,-88],[-177,1],[-89,1],[1,3]],'计时赛'],
 ['不速之客','米娅','有人在跟踪你。先甩开巡逻车，再来公园南门见我。',1100,85,[[40,1],[179,89]],'摆脱追逐','chase'],
 ['天际线','里奥','从海岸跳台飞过去！车头对准黄箭头，保持至少 65 公里时速。',1450,65,[[260,111],[260,46],[262,-85],[266,-179],[175,-177]],'飞跃跳台','jump'],
 ['午夜留声','阿洛','帮我运一台老式录音机。交货时车辆耐久要保持在一半以上。',1700,84,[[173,-220],[88,-264],[-88,-264],[-261,-264],[-264,-88],[-264,89],[-173,87]],'精密货运','care'],
 ['环湾之王','里奥','最后一圈，整座城都在听你的引擎声。去海湾终点见。',3000,107,[[-175,140],[-177,263],[0,265],[176,264],[264,264],[265,93],[267,-89],[263,-265],[86,-263],[3,-263],[1,-87],[-88,-87],[-90,87],[87,90],[264,91]],'环湾决赛']]
let mission=null,waypoint=null,heat=0,evade=0,busted=0,impact=0,near=null,prompt='',driveTime=0,drift=0,driftEnd=0,camMode=0,camYaw=0,orbit=0,tilt=.21,mode='menu',msgTime=0,showHelp=12,airTime=0
const poi=(p,name)=>({x:p[0],z:p[1],name})
function current(){return tasks[data.chapter%tasks.length]}
function goal(){let t=current();return mission?poi(t[5][mission.stage],t[6]):poi(t[5][0],t[0])}
function target(){return race?course[race.index]:op?.dest||op?.at||waypoint||jobTarget()||goal()}
function begin(){
 if(job)return toast('请先完成街头委托，或在暂停菜单中取消')
 if(!car)return toast('先靠近车辆，按 F 上车')
 if(car.hp<=0)return toast('车辆抛锚，请先维修或换车')
 if(current()[7]==='care'&&car.hp<51)return toast('车辆耐久不足，请到车库修理')
 mission={stage:1,time:current()[4],last:0};waypoint=null
 if(current()[7]==='chase')wanted(2,'任务追击')
 toast(current()[1]+'  /  '+current()[2],5);tone(660,.2)
}
function finish(){
 let idx=data.chapter%tasks.length,t=current(),time=+(t[4]-mission.time).toFixed(2)
 data.best[idx]=min(data.best[idx]||Infinity,time)
 data.cash+=t[3];mission=null;data.chapter++;if(typeof grantCube6==='function')grantCube6();save();fanfare()
 toast((data.chapter%6===0?'环湾冠军！开启新一轮挑战':'委托完成  ·  '+t[0])+'   + $'+t[3]+'   /   '+time.toFixed(1)+' 秒',5)
}
function fail(why){mission=null;waypoint=null;tone(96,.5);toast(why+' · 返回起点可重试',4)}
const tokens=[[289,191],[308,-168],[88,44],[44,44+18],[-130,115],[145,-132],[270,-250],[-259,-227],[25,262],[-175,-112],[-222,-5],[139,174],[258,32],[-88,-249],[315,10]].map(([x,z],id)=>{
 let root=group(scene,x,1.52,z);cyl(root,glow(0xffbd39),0,0,0,.74,.155,12).rotation.x=PI/2
 box(root,glow(0xfff4b3),0,0,0,.64,.64,.18).rotation.z=.785
 halo(root,0xffb333,0,0,0,4,.58)
 root.visible=!data.found.includes(id);return {root,id,x,z}
})
function checkGoals(dt){
 if(waypoint&&dist(player,waypoint)<(waypoint.boat?6.48:waypoint.photo?4.5:waypoint.medical?4.8:waypoint.person?6:8)){let arrival=waypoint.magic?'抵达魔法坊　·　下车步行进店':waypoint.garage?'抵达修车行　·　驶入工位或步行到柜台':waypoint.boat?'靠近快艇按 F 驾驶':waypoint.photo?'已到取景点　·　步行按 E 拍照':waypoint.medical?'已到星光医院　·　按 E 治疗':'已抵达标记点';waypoint=null;toast(arrival)}
 if(mission){
 mission.time-=dt
 let t=current(),k=t[7]
 if(mission.time<=0)return fail('时间用尽')
 if(k==='care'&&car&&car.hp<50)return fail('货物受损')
 if(k==='chase'&&heat)return
 if(k==='jump'&&mission.stage===1){
 if(car&&car.y>1.42&&car.v>=18&&dist(car,goal())<12)mission.stage++
 }else if(car&&dist(player,goal())<10)mission.stage++
 if(mission.stage>=t[5].length)return finish()
 if(mission.stage!==mission.last){mission.last=mission.stage;tone(824,.1)}
 }
 for(let t of tokens)if(t.root.visible){
 t.root.rotation.y=elapsed*2;t.root.position.y=1.48+.21*sin(elapsed*3+t.id)
 if(dist(player,t)<2.65){
 data.found.push(t.id);t.root.visible=false;data.cash+=150;save();fanfare();toast('日落徽章   '+data.found.length+' / '+tokens.length+'      + $150')
 }}
}
const keys={},held=(...ks)=>ks.some(k=>keys[k]),clearKeys=()=>{for(let k in keys)keys[k]=false}
let lastReport=null,searching=false,charge='',pursuitGap=Infinity
const escapeSeconds=[0,5,10,20,30,45],breakRange=[0,30,38,54,68,82]
function wanted(n,reason='警方通报',where=player){return lawWanted(n,reason,where)}
function clearHeat(immediate=false){
 lawClear(immediate)
 lastReport=gunReport=null;searching=false;charge='';pursuitGap=Infinity
 heat=evade=busted=reportTime=panicDelay=0
 policeClear(immediate)
}
function repark(c){
 if(c.hp<=0||c.wreck||c.burning||serviceBusy(c))return false
 let vertical=abs(c.x-snap(c.x))<=abs(c.z-snap(c.z))
 c.a=vertical?(cos(c.a)>0?0:PI):(sin(c.a)>0?PI/2:-PI/2)
 c.x=vertical?snap(c.x)+3*cos(c.a):clamp(c.x,-B,B)
 c.z=vertical?clamp(c.z,-B,B):snap(c.z)+3*sin(c.a)
 c.v=c.y=c.vy=c.side=0;camYaw=c.a;orbit=0;tilt=.21
 placeOnRoad(c,vertical);return true
}
function placeOnRoad(c,vertical){
 for(let k=0;k<=32;k++){
 let offset=Math.ceil(k/2)*(k%2?6:-6),x=c.x+(vertical?0:offset),z=c.z+(vertical?offset:0)
 if(carBlocked(c,x,z)||cars.some(v=>v!==c&&v.mode!=='off'&&vehicleContact(c,v,x,z)))continue
 if(c.mode==='cop'&&hypot(x-player.x,z-player.z)<18)continue
 c.x=x;c.z=z;return
 }
}
function doorReachable(c,x,z){
 let start=V(c.x,c.y+1.06,c.z),dir=V(x-c.x,0,z-c.z),len=dir.length()
 return !coverRay(start,dir.normalize(),len,c,null,true,.09).material
}
function exitSpot(c){
 for(let r of [2.44,3.55,4.9,6.6,9,12,16,23,32]){
 for(let j of [0,8,1,15,7,9,2,14,6,10,4,3,5,11,13,12]){
 let a=c.a-PI/2+j*PI/8
 let x=c.x+sin(a)*r,z=c.z-cos(a)*r
 if(collider(x,z,.5,c.y)||!doorReachable(c,x,z)||occupiedOnFoot(x,z,c.y)||(!car&&c!==car&&hypot(hero.x-x,hero.z-z)<.73))continue
 if(cars.some(v=>v.mode!=='off'&&abs((x-v.x)*cos(v.a)+(z-v.z)*sin(v.a))<1.56&&abs((x-v.x)*sin(v.a)-(z-v.z)*cos(v.a))<2.87))continue
 return {x,z}
 }}
 for(let x of roads)for(let z of roads)for(let offset of [0,7,-7]){
 let p={x:x+offset,z}
 if(!collider(p.x,p.z,.55)&&cars.every(v=>v.mode==='off'||dist(v,p)>3.6))return p
}
return {x:clinic.x,z:clinic.z}
}
const exitCost=c=>hypot(c.v,c.side)>8.33?min(65,4+round((hypot(c.v,c.side)-8.33)*1.1)):0
function coast(c,dt){
 c.braking=true
 let dx=sin(c.a)*c.v+cos(c.a)*c.side,dz=-cos(c.a)*c.v+sin(c.a)*c.side
 let blocked=cars.some(v=>v!==c&&v.mode!=='off'&&dist(c,v)<5.5&&dx*(v.x-c.x)+dz*(v.z-c.z)>0&&vehicleContact(c,v,c.x+dx*dt,c.z+dz*dt))
 if(blocked||collisionMove(c,dx*dt,dz*dt,1.46)){c.v=c.side=0}
 let floorY=max(supportY(c),rampY(c.x,c.z));integrateHeight(c,dt,18,floorY)
 if(c.y<=floorY){
 c.vy=0;c.v=Math.sign(c.v)*max(0,abs(c.v)-dt*(7+abs(c.v)*.63));c.side=damp(c.side,0,7,dt)
 if(abs(c.v)<.1&&abs(c.side)<.1){c.v=c.side=0;c.mode='park';c.braking=false}
 }
}
function exitEnter(){
 hero.jumpBuffer6=hero.jumpPrep6=hero.landing6=hero.stride6=hero.side6=hero.coyote6=0
 if(typeof fireCancel==='function')fireCancel()
 aim.pitch=aim.crouch=aim.move=aim.sprint=0;aim.ads=0;keys.ADS=false
 if(car){
 let c=car,p=exitSpot(c),cost=exitCost(c)
 Object.assign(hero,{...p,a:c.a,vy:min(1,c.vy),y:c.y});hero.root.visible=true;player=hero;camYaw=hero.a
 c.mode=!c.wreck&&(c.y>0||abs(c.v)+abs(c.side)>1)?'coast':'park'
 if(c.mode==='park')c.v=c.side=0
 car=null;near=dist(c,hero)<5.3?c:null;orbit=0;showHelp=9;boostOn=skid=false;drift=airTime=0
 tilt=.21;animateHuman(hero,0,0);tone(188,.13)
 if(cost){harm(cost,true);if(mode==='play')toast('高速下车　·　生命 −'+cost,2.5)}
 grace=max(grace,.7)
 return
 }else if(near&&near.mode!=='off'&&!near.wreck&&!near.burning&&dist(near,hero)<5.3&&doorReachable(near,hero.x,hero.z)){
 const theft={x:near.x,z:near.z,a:near.a,vehicle:near}
 if(near.mode==='traffic'&&(!heat||lawCanSeeSwitch())&&wanted(1,'抢夺车辆',theft))toast('街头换车引起了注意')
 if(near.police&&!near.claimed){near.claimed=true;lawReleaseVehicle(near);wanted(1,'抢夺警车',theft);toast('已夺取警车')}
 car=player=near;near=null;hero.root.visible=false;car.mode='player';car.root.visible=true;camYaw=car.a;orbit=0;driveLook6=false;tilt=.21;aim.pitch=0;tone(230,.19)
 lawVehicleChanged(car)
 }else toast('靠近一辆车再按 F')
}
function damage(v){
 if(impact>.04||v<3||!car||car.hp<=0)return
 sparks();impact=min(.38,v*.016);tone(80,.25,.18)
 car.hp=max(0,car.hp-min(31,v*.83)*(1-performanceFor(car.type).armor))
 rememberCar(car)
 if(car.hp<=0)stallEngine(car)
 }
function patrol(dt){lawStep(dt)}

let boostOn=false,skid=false
function drive(dt){
 let c=car
 if(c.hp<=0&&!race){
 c.braking=true;c.v=c.side=0;c.steer=damp(c.steer,0,7,dt)
 boostOn=skid=false;drift=airTime=0
 integrateHeight(c,dt,18,max(supportY(c),rampY(c.x,c.z)))
 return
 }
 let s=performanceFor(car.type)
 let gas=held('KeyW','ArrowUp'),back=held('KeyS','ArrowDown'),hand=held('Space'),turn=+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
 let speed=abs(c.v),ratio=clamp(speed/36),off=roadDist(c.x,c.z)>9.2,air=c.y>.25&&c.y>supportY(c)+.01
 c.steer=damp(c.steer,turn,hand?15:9,dt)
 boostOn=held('ShiftLeft','ShiftRight')&&gas&&c.v>3&&c.boost>0
 c.boost=clamp(c.boost+dt*(boostOn?-s.drain:s.refill),0,100)
 c.braking=hand||back&&c.v>1
 let limit=s.top*(boostOn?1.4:1)*(off?s.dirt:1)
 if(!air){
 let acc=gas?(c.v<0?29:s.acc*(boostOn?1.86:1)):back?(c.v>0?-s.brake:-10):0
 let prev=c.v;c.v+=acc*dt
 c.v=damp(c.v,0,(hand?1.26:off&&c.type!==2?.24:.093)+(!gas&&!back?.32:0),dt)
 if(c.v>limit)c.v=prev>limit?damp(prev,limit,3.6,dt):limit
 c.v=max(-13,c.v)
 if(!gas&&!back&&abs(c.v)<.28)c.v=0
 }
 let yaw=c.steer*s.turn*clamp(speed/6)*(1-ratio*.38)*Math.sign(c.v)*(hand?1.64:1)*(air?.28:1)
 let nextA=wrap(c.a+yaw*dt);if(!carBlocked(c,c.x,c.z,nextA)&&(!yaw||!noseBlocked(c,c.x,c.z,nextA)))c.a=nextA;else yaw=0
 c.side=damp(c.side-c.v*yaw*dt,0,air?.3:hand?1.32:s.grip,dt)
 if(typeof damageDrive==='function')damageDrive(c,dt)
 let x=(sin(c.a)*c.v+cos(c.a)*c.side)*dt,z=(-cos(c.a)*c.v+sin(c.a)*c.side)*dt
 let hit=collisionMove(c,x,z,1.46)
 if(hit&&race){if(impact===0&&hit/dt>4){race.time++;race.added++;impact=.35;tone(110,.25)}c.v*=-.19;c.side=0}
 else if(hit){let severe=hit/dt>18&&impact<=.04;if(typeof damageCarCollision==='function')damageCarCollision(c,hit/dt,true);damage(hit/dt);if(severe)harm(16);if(!car)return;c.v*=-.29;c.side*=.23}
 let support=supportY(c),ground=support
 let ramp=rampAt(c.x,c.z),slope=rampY(c.x,c.z,ramp)
 if(slope>ground&&slope<c.y+.51){
 ground=slope;c.vy=max(0,-cos(c.a)*c.v*ramp.s*.238)
 }
 integrateHeight(c,dt,18,ground,ground>support)
 if(race){skid=abs(c.side)>4.2&&!air;return}
 if(c.y>support+.35)airTime+=dt
 else if(airTime>0){if(airTime>.6){let pay=round(airTime*68);data.cash+=pay;toast('腾空 '+airTime.toFixed(2)+' 秒    + $'+pay);tone(490,.15)}airTime=0}
 skid=abs(c.side)>4.2&&!air
 if(skid){drift+=abs(c.side)*dt*5;driftEnd=1.18}
 else if((driftEnd-=dt)<0&&drift>0){
 let n=floor(drift);if(n>=25){if(job?.kind==='drift')job.points+=n;data.drift=max(data.drift,n);data.cash+=floor(n/4);toast('漂移 '+n+' 分   + $'+floor(n/4))}
 drift=0}
 data.km+=speed*dt/1000
}
function walkHero(dt){
 let f=+held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),turn=+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
 let x=hero.x,z=hero.z
 if(equipped>=0)fpsWalk(dt,f,turn)
 else{
 let sprint=f>0&&held('ShiftLeft','ShiftRight'),v=f<0?-1.36:f?(sprint?5.38:1.67):0
 const airborne=hero.vy!==0
 hero.stride6=damp(hero.stride6||0,v,airborne?4.5:f?(sprint?10:14):18,dt)
 v=hero.stride6
 camYaw=wrap(camYaw+turn*(sprint?2.26:f?2.68:PI)*dt/(slow6>0?.32:1))
 hero.a=camYaw
 if(abs(v)>.025)footTravel(sin(camYaw)*v*dt,-cos(camYaw)*v*dt)
 }
 if(isWet()){hero.stride6=hero.jumpBuffer6=hero.jumpPrep6=hero.landing6=0;return}
 const ground=hero.ground6=supportY(hero),base=hero.vy
 hero.landing6=max(0,(hero.landing6||0)-dt/.32)
 hero.coyote6=hero.y<=ground+.015&&base<=0?.09:max(0,(hero.coyote6||0)-dt)
 if(hero.jumpBuffer6>0){
  hero.jumpBuffer6-=dt
  if(hero.coyote6>0&&!hero.jumpPrep6){hero.jumpBuffer6=0;hero.jumpPrep6=.135}
 }
 if(hero.jumpPrep6>0){
  hero.jumpPrep6=max(0,hero.jumpPrep6-dt)
  if(!hero.jumpPrep6){hero.vy=6.35;hero.coyote6=0;hero.landing6=0}
 }
 integrateHeight(hero,dt,21,ground)
 if(base<-1.9&&hero.vy===0&&hero.y<=ground+.02){hero.landing6=clamp(-base/6.3);if(base<-4)tone(68,.1,.07,'triangle')}
 animateHuman(hero,dt?hypot(hero.x-x,hero.z-z)/dt:0,dt)
 near=null;for(let c of cars)if(c.mode!=='off'&&!c.wreck&&!c.burning&&dist(c,hero)<(near?dist(near,hero):5.3)&&doorReachable(c,hero.x,hero.z))near=c
}
function traffic(dt){
 if(typeof beginRoadFrame6==='function')beginRoadFrame6()
 for(let c of cars){
 if(c.mode==='coast')coast(c,dt)
 if(c.mode==='traffic')streetDriver(c,dt)
 let d=dist(c,player);c.root.visible=c.mode!=='off'
 if(!c.root.visible)continue
 if(car&&c!==car&&d<5.4){
 let contact=vehicleContact(car,c)
 if(contact){
 let dx=car.x-c.x,dz=car.z-c.z
 collisionMove(car,contact.x*(contact.amount+.001),contact.z*(contact.amount+.001),1.45)
 let closing=((c.v*sin(c.a)-car.v*sin(car.a))*dx+(car.v*cos(car.a)-c.v*cos(c.a))*dz)/(d||1)
 if(abs(car.v)>3&&closing>3&&impact<.05){let approach=(car.v*(cos(car.a)*dz-sin(car.a)*dx)-car.side*(cos(car.a)*dx+sin(car.a)*dz))/(d||1)
 if(closing>15&&approach>12&&!c.police&&!c.wreck&&heat<5&&impact===0)wanted(1,'危险撞车')
 if(approach>6&&typeof damageCarCollision==='function'){damageCarCollision(car,closing,true);damageCarCollision(c,closing,true)}
 damage(closing*.56);car.v*=closing>11?-.24:.44;car.side=0}
 c.v*=.68
 }}
 syncCar(c,dt)
 }
 roadFrameOpen6=false
 updatePeople(dt)}
function getPrompt(){
 let curb=walkInTarget()
 if(curb)return 'E   维修 '+(curb.police?'巡逻车':specs[curb.type].name)+' · '+Math.ceil(curb.hp)+'% · $100'
 if(car?.hp===0&&serviceBusy(car))return ''
 if(car?.hp===0)return atWorkshop()?'E   进店维修 · $80':'N   打电话叫修 · $180'
 if(!car&&near&&serviceBusy(near))return ''
 if(!car&&near?.hp===0&&!serviceBusy(near))return 'F   上车　 N   叫修 · $180'
 if(talkNear&&(!car||abs(car.v)<6))return 'E   交谈'+' · '+talkNear.name
 if(job&&job.kind==='walk'&&dist(player,job.dest)<5&&!car)return 'E   拾取相机'
 if(!car&&near)return 'F   '+(near.police?(near.claimed?'驾驶警车':'夺取警车'):'驾驶 '+specs[near.type].name)
 if(job&&job.kind==='taxi'&&dist(player,job.dest)<10)return '停车让乘客下车'
 if(!mission&&!job&&dist(player,goal())<20)return car?'E   接受委托 · '+current()[0]:'F   先上车再接委托'
 if(!car)return ''
 return ''
}
function step(dt){
 if(race){impact=max(0,impact-dt);if(msgTime>0&&(msgTime-=dt)<=0)$('toast').classList.remove('show');raceStep(dt);return}
 if(typeof phoneStep6==='function')phoneStep6(dt)
 serviceStep(dt)
 lifeStep(dt);if(mode!=='play')return
 cityResponse(dt);alarmCooldown-=dt;driveTime+=dt;hour=(hour+dt*.025)%24;impact=max(0,impact-dt);showHelp-=dt
 if(car){drive(dt);if(mode!=='play')return}else{boostOn=skid=false;if(isWet())waterStep(dt);else{if(typeof coverStep6==='function')coverStep6(dt);walkHero(dt)}}
 patrol(dt);if(mode!=='play')return;traffic(dt);if(typeof fireStep==='function')fireStep(dt);if(mode!=='play')return
 if(typeof cityStep6==='function')cityStep6(dt)
 checkGoals(dt);checkJob(dt);conflictStep(dt)
 if(msgTime>0&&(msgTime-=dt)<=0)$('toast').classList.remove('show')
 if(floor(driveTime/8)!==floor((driveTime-dt)/8))save()
}
let driveLook6=false
for(let k of ['pointerup','pointercancel','blur'])addEventListener(k,()=>driveLook6=false)
function viewHeading6(){
 return camYaw+(car?orbit:0)+(held('KeyB')&&(car||!armed())?PI:0)
}
function lockDrive6(dt,gun){
 camYaw=car.a
 if(gun?(keys.ADS||keys.Fire||keys.KeyK):driveLook6)return
 const ease=v=>abs(v)<.0004?0:damp(v,0,16,dt)
 orbit=ease(wrap(orbit))
 if(gun)aim.pitch=ease(aim.pitch)
 else tilt=.21+ease(tilt-.21)
}
function follow(dt){
 if(armed())return updateView(dt)
 if(car)lockDrive6(dt,false)
 let p=player,s=abs(car?.v||0),a=viewHeading6()
 let distance=car?[7.9,11.2,1.05][camMode]+(camMode!==2?s*.036:0):vessel?11.2:4.9
 let height=car?[1.57,2.58,max(1.29,vehicleHeight(car)-.117)][camMode]:vessel?1.18:isWet()?.12:1.42
 let hood=car&&camMode===2&&!held('KeyB')
 let y=height+p.y,d=hood?-distance:distance
 // Keep the chase camera under the door lintel as the car rolls inside.
 let room=nearRoom63(p)
 if(room&&!hood){
  const near=clamp((17-dist(room.center,p))/7)
  d=lerp(d,min(d,car?6.35:3.6),near)
  y=lerp(y,min(y,p.y+(car?1.57:1.42)),near)
 }
 let shake=impact*.27
 let shoulder=!car&&equipped>=0?.84:0
 camera.position.set(p.x-sin(a)*d+rand(-shake,shake)+cos(a)*shoulder,y+(hood?.21:room?min(max(.2,3.08-y),d*tilt):d*tilt)+rand(-shake,shake),p.z+cos(a)*d+sin(a)*shoulder)
 if(!isWet()){
 let pivot=V(p.x,min(y,p.y+(car?vehicleHeight(car):1.42)),p.z),dir=camera.position.clone().sub(pivot),len=dir.length()
 let barrier=coverRay(pivot,dir.normalize(),len,car,null,true,.18)
 if(barrier.material)camera.position.copy(pivot).addScaledVector(dir,max(0,barrier.distance-.025))
 if(!car&&camera.position.distanceTo(pivot)<.86)hero.root.visible=false
 }
 camera.lookAt(p.x+sin(a)*6+cos(a)*shoulder,y+(hood?-.16:.07),p.z-cos(a)*6+sin(a)*shoulder)
 camera.fov=damp(camera.fov,(car?62:61)+s*.17+(boostOn?10:0),5,dt);camera.updateProjectionMatrix()
}

const effects=group()
let tailLights=[],jets=[],headlights=[],puffs=[],trails=[],trailCursor=0,puffCursor=0,lastTrail=null,lastCar=null
const poolMat=new T.MeshBasicMaterial({color:0xff1438,transparent:true,opacity:.6,depthWrite:false,map:spotMap,blending:T.AdditiveBlending})
let pool=plane(effects,poolMat,0,.06,2.8,4,3.8)
for(let s of [-1,1]){
 let t=halo(effects,0xff1439,s*.583,.692,2.41,1.78,.63)
 tailLights.push(t)
 let jet=group(effects,s*.697,.258,2.49)
 let fire=cyl(jet,glow(0x49c6ff),0,0,.35,.101,.767,8,.08,false);fire.rotation.x=PI/2
 cyl(jet,glow(0xfaffff),0,0,.136,.094,.385,8,.2,false).rotation.x=PI/2
 halo(jet,0x109aff,0,0,.4,2.5,.88);jets.push(jet)
 let lamp=new T.SpotLight(0xffefcd,0,43,.48,.66,1.36)
 lamp.position.set(s*.789,.74,-2.4);lamp.target.position.set(s*2,-.6,-16);effects.add(lamp,lamp.target);headlights.push(lamp)
}
let tread=new T.MeshBasicMaterial({color:0x120e21,transparent:true,opacity:.65,depthWrite:false})
for(let i=0;i<300;i++){
 let t=plane(scene,tread,0,-3,0,.22,.3);t.rotation.order='YXZ';t.visible=false;trails.push(t)
}
for(let i=0;i<58;i++){
 let o=halo(scene,0xf7f1fc,0,0,0,1);o.material.blending=T.NormalBlending;o.visible=false;puffs.push(o)
}
function puff(x,y,z,kind){
 let p=puffs[puffCursor++%puffs.length];p.position.set(x,y,z);p.visible=true
 let spark=kind==='spark'
 p.material.color.set(spark?0xffcc56:kind==='sand'?0xe5b386:0xd7dbef)
 p.material.blending=spark?T.AdditiveBlending:T.NormalBlending
 p.userData={dx:rand(-1,1)*(spark?7:1),dz:rand(-1,1)*(spark?7:1),h:rand(1,3),age:0,life:spark?.42:.98,spark}
}
function sparks(){
 if(!car)return
 for(let i=0;i<12;i++)puff(car.x+sin(car.a)*2,.62,car.z-cos(car.a)*2,'spark')
}
function updateFX(dt){
 let c=showcase.root.visible?showcase:car
 // Keep the same shader light layout in and out of the car.
 for(let flare of tailLights)flare.visible=!!c
 if(!c){
  pool.visible=false
  for(let l of headlights)l.intensity=0
  for(let j of jets)j.visible=false
 }
 if(c){
 let broken=c.ruinedParts?.lamps||0
 effects.position.copy(c.root.position);effects.rotation.y=-c.a;effects.rotation.x=0;pool.visible=c.y<.1&&!c.wreck&&(broken&12)!==12
 poolMat.opacity=c.braking?.94:.2+night*.5;poolMat.color.set(boostOn?0x218dff:0xff1537)
 tailLights.forEach((l,i)=>{l.visible=!c.wreck&&!(broken&(4<<i));l.position.y=[.66,.785,.99,.66][c.type];l.material.opacity=c.braking?.76:.205+night*.28})
 headlights.forEach((l,i)=>l.intensity=c.wreck||(broken&(1<<i))?0:15+night*97)
 for(let jet of jets){jet.position.y=[.26,.28,.365,.26][c.type];jet.visible=boostOn&&!c.burning&&!c.wreck&&mode==='play';jet.scale.z=rand(.66,1.75)}
 }
 if(c!==lastCar){lastCar=c;lastTrail=null}
 if(mode!=='play')return
 if(c&&(skid||c.braking&&abs(c.v)>8||c.x>282&&abs(c.v)>5)&&c.y<.15){
 let ca=cos(c.a),sa=sin(c.a),x=c.x-sa*1.52,z=c.z+ca*1.52
 if(!lastTrail||hypot(lastTrail.x-x,lastTrail.z-z)>.19){
 for(let s of [-1,1]){
 let X=x+s*ca*.919,Z=z+s*sa*.919
 if(lastTrail){
 let dx=X-(lastTrail.x+s*lastTrail.ca*.919),dz=Z-(lastTrail.z+s*lastTrail.sa*.919),l=hypot(dx,dz)
 if(l<4){
 let o=trails[trailCursor++%trails.length];o.visible=true;o.position.set(X-dx*.5,c.x>282?.024:roadDist(X,Z)>9?.152:.034,Z-dz*.5)
 o.rotation.y=atan2(dx,dz);o.scale.y=l+.055
 }}
 puff(X,.245,Z,c.x>282?'sand':'smoke')
 }
 lastTrail={x,z,ca,sa}
 }
 }else lastTrail=null
 for(let p of puffs)if(p.visible){
 let q=p.userData;q.age+=dt
 let f=q.age/q.life
 if(f>=1){p.visible=false;continue}
 p.position.x+=q.dx*dt;p.position.z+=q.dz*dt;p.position.y+=(q.h-(q.spark?10*q.age:0))*dt
 p.scale.setScalar(q.spark?.28:.88+f*2.2);p.material.opacity=(1-f)*(q.spark?1:.39)
 }}


let job=null,talkNear=null,partner=null,chatLine=0
const roster=[
 ['米娅','电台主持',273.4,206,'赶上直播','taxi',460,267,-104,'快，搭我一程！摩天轮旁边就是直播间。节目还有一分钟开场。','每天日落我都把话筒伸出窗户，收一段海浪。那就是节目的片头。','下次路过海滩，按 T 听听我的频道。'],
 ['里奥','改装师',253,52,'轮胎签名','drift',680,259,5,'我给新轮胎画了条白线。去跑几个弯，累计拿到 120 分漂移分，我想看看它能撑多久。','转弯时轻点手刹，车尾滑出去就松开。等车身回正再给油。','别忘了，只有漂移结束时结算的分数才算。'],
 ['阿洛','唱片店老板',99,-72,'最后一盘磁带','deliver',550,-91,-178,'西港的乐队今晚就要上船。能把这盘母带送到北边的仓库吗？','那是他们第一次在我店里演出的录音，连冰柜嗡嗡的声音都录进去了。','我喜欢那些杂音。十年以后，你一听就知道那是在哪儿。'],
 ['小满','街头摄影师',41,76,'消失的快门','walk',520,59,43,'刚才拍喷泉的时候，我把相机忘在公园了。你能帮我找到它吗？记得下车去捡。','我拍过一整卷空荡荡的马路。冲洗出来，才发现每一张里都有同一只猫。','沿着草地边缘走，喷泉东侧有道小路。'],
 ['凯','码头领班',-253,120,'安全靠岸','taxi',620,-2,258,'我得去南城接夜班。送我过去吧，车停稳了我再下。','我年轻时总盯着海平线，以为所有好玩的事都在另一头。','最近我开始喜欢这里。新来的船员教我跳了一支舞。'],
 ['桃桃','甜品摊主',187,243,'冰淇淋专线','deliver',450,85,88,'公园的孩子们订了二十份芒果冰淇淋。六十秒内送到，应该还没化。','今天的芒果特别甜，我连糖都没放。','如果在路上闻到椰子味，那是我又在烤饼干。']
]
const friends=roster.map(([name,role,x,z,title,kind,reward,tx,tz,hello,story,tip],id)=>{
 let h=human(false,id);Object.assign(h,{name,id,role,x,z,title,kind,reward,hello,story,tip,dest:{x:tx,z:tz,name:title},a:x>snap(x)?-PI/2:PI/2})
 h.tag=document.createElement('div');h.tag.className='npc';$('hud').appendChild(h.tag);h.tag.innerHTML='<b>···</b>'+name
 h.base=h.a;h.root.visible=false;return h
})
const street=group()
function stall(f,ink,title){
 let p=group(street,f.x-sin(f.base)*2,.14,f.z+cos(f.base)*2);p.rotation.y=-f.base+PI
 prop('stall',p.position.x,p.position.z,1.32,3.18,1.24)
 prop('awning',p.position.x,p.position.z,1.88,3.425,2.84,false,2.45)
 box(p,ink,0,.54,0,3,.95,1.19);box(p,0xffeed5,0,1.04,0,3.18,.113,1.32)
 for(let s of [-1,1]){cyl(p,0x393044,s*1.32,1.67,0,.047,1.67);cyl(p,black,s*1.09,.27,.62,.268,.1,12).rotation.x=PI/2}
 for(let i=-4;i<=4;i++){let c=i%2?0xfff3dc:ink;box(p,c,i*.38,2.59,0,.385,.1,1.88).rotation.x=.106;box(p,c,i*.38,2.39,.93,.38,.219,.061)}
 let label=sign(scene,title,0,0,0,2.41,.495,0,'#ffdd77');p.add(label);label.position.set(0,.635,.602)
 for(let i=-3;i<=3;i++)cyl(p,i%2?0xffdc78:0xff8f8a,i*.329,1.224,0,.113,.3,9,.84)
}
stall(friends[5],0xff6489,'MANGO');stall(friends[2],0x2ac2c0,'TAPES')
const luggage=group()
box(luggage,0x231e30,0,.39,0,.72,.45,.3);cyl(luggage,chrome,0,.39,.2,.194,.19,16).rotation.x=PI/2;cyl(luggage,0x3160b6,0,.39,.31,.14,.05,16).rotation.x=PI/2
luggage.position.set(59,0,43)
prop('busStop',276,204,.09,.09,3)
prop('busSign',276,204,.19,.87,3.02,false,2.2)
let waiting=group(street,276,0,204);box(waiting,0x26384b,0,1.5,0,.09,3,.09);box(waiting,0x40355e,0,2.61,0,.19,.815,.87);sign(waiting,'BUS',-.1,2.63,0,.79,.44,-PI/2,'#ffff85')
for(let i=0;i<12;i++){
 let h=human();h.x=278+(i%2)*1.49;h.z=[170,80,-63,-133,238,12][floor(i/2)];h.a=i%2?-PI/2:PI/2;h.chat=true;h.v=0;walkers.push(h)
}
for(let i=0;i<walkers.length;i++){let h=walkers[i];h.id=i;h.wait=0;h.homeX=h.x;h.flee=0;h.root.scale.setScalar(rand(.94,1.08))}
function gesture(h,f=1){
 if(h.posePending){h.poseGesture=f;return}
 let q=h.limbs[1].arm;q.rotation.z=.64*f+.18;q.rotation.x=f*(1.67+.44*sin(elapsed*3+h.id))+.24
}
let inPeople6=false
function updatePeople(dt){
 inPeople6=true
 talkNear=null
 for(let h of friends){
 if(respawnTick(h,dt)||evadeCrowd(h,dt))continue
 let d=dist(h,player)
 h.root.visible=d<95&&!(job?.npc===h&&job.kind==='taxi')
 if(!h.root.visible)continue
 carContact(h);if(h.down)continue
 if(!invisible6()&&d< (car?8.6:4.7)&&(!talkNear||dist(talkNear,player)>d))talkNear=h
 let a=d<11&&!invisible6()?atan2(player.x-h.x,h.z-player.z):h.base
 h.a+=wrap(a-h.a)*(1-Math.exp(-dt*5))
 animateHuman(h,0,dt,true)
 if(d<11&&!invisible6())gesture(h,.84+.11*sin(elapsed*4))
 }
 for(let h of walkers){
 if((h.down||h.bump||h.flash)&&respawnTick(h,dt))continue
 if((h.alarmed>0||h.returnPoint)&&evadeCrowd(h,dt))continue
 let dx=h.x-player.x,dz=h.z-player.z
 h.root.visible=dx*dx+dz*dz<3364
 if(!h.root.visible){if(!h.chat)pedestrianStep(h,h.v,dt);continue}
 carContact(h);if(h.down)continue
 if(h.chat){animateHuman(h,0,dt,true);gesture(h,max(.05,sin(elapsed*1.45+PI*h.id)*.68));continue}
 let danger=car&&!invisible6()&&abs(car.v)>5&&hypot(h.x-car.x-sin(car.a)*car.v*.24,h.z-car.z+cos(car.a)*car.v*.24)<4.6
 if(danger){h.flee=1.13;h.dir=h.x>car.x?1:-1;h.wait=0}
 h.flee-=dt;h.wait-=dt
 if(h.flee<=0&&h.wait<0&&rng()<dt*.057)h.wait=rand(1.5,4.1)
 let v=h.flee>0?5.8:h.wait>0?0:h.v
 let speed=pedestrianStep(h,v,dt,h.flee>0)
 animateHuman(h,speed,dt,true)
 if(h.flee>0)h.root.rotation.y=-h.dir*PI/2
 else if(h.wait>0)gesture(h,.69)
 else h.root.rotation.y-=h.walkTilt||0
 }
 inPeople6=false
}
const labelPos=V()
function personLabels(){
 if(mode!=='play')return
 for(let h of friends){
 let d=dist(h,player);labelPos.set(h.x,2.45+sin(elapsed*2)*.06,h.z).project(camera)
 let ok=!h.down&&h.root.visible&&d<36&&(!armed()||!keys.ADS&&d<17)&&clearSight(camera.position,h)&&labelPos.z<1&&labelPos.z>0&&abs(labelPos.x)<.98&&abs(labelPos.y)<.92
 h.tag.hidden=!ok;if(!ok)continue
 let edge=labelPos.x>.48?-1:1
 h.tag.style.left='calc('+((labelPos.x+1)*50)+'% + '+(d<13?edge*38:0)+'px)';h.tag.style.top=(1-labelPos.y)*50+'%';h.tag.style.opacity=clamp((36-d)/18)
 }}
function talk(h){
 before='play';screen('talk');partner=h;chatLine=0
 h.a=h.base;animateHuman(h,0,0)
 let working=!!(job||mission),needCar=!car&&h.kind==='taxi'
 panel.innerHTML='<div class="talktop"><strong>'+h.name+'</strong><span>'+h.role+'</span><small>'+district(h)+'</small></div><p id="speech">'+(working?(job?.npc===h?h.tip:'看起来你正忙，办完手头的事再来找我吧。'):h.hello)+'</p><div class="responses">'+btn('agree',working?'继续当前委托':needCar?'先去开辆车来':'接单 · '+h.title,working||needCar?'1':dollars(h.reward),true)+btn('chat','随便聊聊','2')+btn('bye','回头见','Esc')+'</div>'
 bind({agree:()=>{if(!working&&!needCar)takeJob(h);back()},chat:()=>{$('speech').textContent=[h.story,h.tip,h.hello][chatLine++%3];tone(350,.087)},bye:back})
 talkCamera(0)
}
function talkCamera(dt){
 let h=partner
 if(!dt||h.portraitAngle==null){
  // Frame the person against a clear part of their location, checking the foreground
  // once at the start of each conversation so the camera doesn't jump while talking.
  let preferred=[-.196,.72,-1.115,.74,-.82,.87][h.id]??.42
  h.portraitAngle=preferred
  outer:for(let delta of [preferred,preferred*1.4,-preferred,-preferred*1.42,.08,1.1,-1.1,1.54,-1.54]){
   let a=h.base+delta
   for(let d=.31;d<=1.65;d+=.18){
    let x=h.x+sin(a)*d,z=h.z-cos(a)*d
    if(collider(x,z,.17,1.31,.58)||hero.root.visible&&hypot(x-hero.x,z-hero.z)<.41)continue outer
    for(let c of cars)if(c.mode!=='off'&&c.y+vehicleHeight(c)>1.31&&abs(x-c.x)<3&&abs(z-c.z)<3&&carBoxes(c).some(b=>circleBox(x,z,.21,b)))continue outer
   }
   h.portraitAngle=delta;break
  }
 }
 let delta=h.portraitAngle,a=h.base+delta,beat=sin(elapsed*2.09+h.id*.73)
 animateHuman(h,0,dt)
 let gestureArm=h.limbs[1]
 gestureArm.arm.rotation.set(.15+.17*beat,.05,.13+.036*beat)
 gestureArm.elbow.rotation.set(1.39+.47*beat,.08,-.25)
 h.root.rotation.y=-a+clamp(delta,-.43,.43)
 h.head.rotation.y=-clamp(delta,-.43,.43)-h.chest.rotation.y+.014*sin(elapsed*1.4)
 h.head.rotation.x=.059+.023*beat+.009*sin(elapsed*3.7)
 bayWardrobe.portrait(h)
 let y=h.root.position.y+h.g.scale.y*1.68,d=1.61+.014*sin(elapsed*.54)
 camera.position.set(h.x+sin(a)*d,y+.021,h.z-cos(a)*d)
 camera.lookAt(h.x,y-.148,h.z)
 camera.fov=max(31,2*Math.atan(.24/camera.aspect)*180/PI)
 camera.updateProjectionMatrix()
}
function takeJob(h){
 waypoint=null;job={npc:h,dest:h.dest,kind:h.kind,points:0,time:h.id===5||h.id===0?60:0,ride:car}
 if(h.kind==='taxi')h.root.visible=false
 toast(h.name+'  /  '+jobInfo(),4);tone(580,.2)
}
function jobTarget(){return job&&job.kind!=='drift'?job.dest:null}
function jobInfo(){
 if(job.kind==='drift')return '空格漂移，累计 '+job.points+' / 120 分'
 if(job.kind==='walk')return '到喷泉东侧下车，按 E 拾取相机'
 let s=job.kind==='taxi'?'载客到粉色标记，停车送达':'前往粉色标记交货'
 return s+(job.time?' · '+Math.ceil(job.time)+' 秒':'')
}
function completeJob(){
 let n=job.npc;grantCube6();data.cash+=n.reward;data.jobs++
 if(!data.friends.includes(n.id))data.friends.push(n.id)
 toast(n.name+'  /  '+(n.id===3?'找到了！照片还在，谢谢你。':n.id===1?'这手漂移够漂亮的！':'多谢了，下回见！')+'    + '+dollars(n.reward),4)
 job=null;save();fanfare()
}
function checkJob(dt){
 if(!job)return
 if(job.time>0&&(job.time-=dt)<=0){job=null;toast('街头委托超时，可找原来的委托人重试');return}
 if(job.kind==='taxi'&&car!==job.ride){job=null;toast('中途下车，已结束接送');return}
 if(job.kind==='drift'){if(job.points>=120)completeJob();return}
 if(dist(player,job.dest)<11&&(job.kind==='deliver'||job.kind==='taxi'&&abs(car.v)<3))completeJob()
}

const marker=group()
function markerArt(p,color,r){
 let m=new T.MeshBasicMaterial({color,transparent:true,opacity:.92,side:T.DoubleSide,depthWrite:false})
 let ring=mesh(p,new T.RingGeometry(r-.22,r,48),m,0,.21,0);ring.rotation.x=-PI/2
 let wall=new T.MeshBasicMaterial({color,transparent:true,opacity:.14,side:T.DoubleSide,depthWrite:false})
 mesh(p,new T.CylinderGeometry(r,r,1.2,48,1,true),wall,0,.64,0)
 let pin=mesh(p,new T.OctahedronGeometry(1),m,0,4,0,.82,1.29,.82,false);halo(pin,color,0,0,0,5,.39)
 return {p,m,wall,pin}
}
let beacon=markerArt(marker,0x42ffe3,4)
function hasRoute(){
 return !runGame&&!clash&&!!(race||mission||jobTarget()||waypoint)
}
function markers(){
 let t=target();marker.position.set(t.x,0,t.z);marker.visible=mode==='play'&&hasRoute()&&!race
 beacon.pin.position.y=4.7+sin(elapsed*3)*.48;beacon.pin.rotation.y=elapsed*1.6
 let col=waypoint||jobTarget()?0xff74c7:0x47ffda
 beacon.m.color.set(col);beacon.wall.color.set(col)
}
function district({x,z}){return sandbar(x,z)?'白棕榈岛':river(x,z)?'白棕榈河':swimmersWater(x,z)?'蔚蓝外海':x>235?'日落海岸':z<-140?'北岸新区':x<-132?'西港码头':z>147?'南城街区':x>88?'棕榈大道':'星光市中心'}
function route(p,t){
 if(!mainland(p.x,p.z)||!mainland(t.x,t.z))return [[p.x,p.z],[t.x,t.z]]
 const onV=o=>abs(o.x-snap(o.x))<abs(o.z-snap(o.z))
 let pts=[[p.x,p.z]],v=onV(p),endV=onV(t)
 let px=snap(p.x),pz=snap(p.z),tx=snap(t.x),tz=snap(t.z)
 if(v===endV){
 if(v&&px!==tx){let z=snap((p.z+t.z)/2);pts.push([px,z],[tx,z])}
 if(!v&&pz!==tz){let x=snap((p.x+t.x)/2);pts.push([x,pz],[x,tz])}
 }else pts.push(v?[px,tz]:[tx,pz])
 pts.push([t.x,t.z]);return pts
}
const mapBase=canvas(1400,1400,(c,n)=>{
 c.scale(2,2);c.translate(350,350);c.fillStyle='#1b4652';c.fillRect(-350,-350,700,700);c.fillStyle='#202936';c.fillRect(-282,-282,614,564)
 c.fillStyle='#706251';c.fillRect(282,-282,50,564)
 c.fillStyle='#849098'
 for(let i of roads){c.fillRect(i-8,-282,16,564);c.fillRect(-282,i-8,564,16)}
 c.fillStyle='#38444b'
 for(let b of solids)if(b.prop)continue;else if(b.round){c.beginPath();c.arc(b.x,b.z,b.w,0,TAU);c.fill()}else c.fillRect(b.x-b.w,b.z-b.d,2*b.w,2*b.d)
 for(let l of lots63){let m=l.kind==="magic";c.fillStyle=m?"#30555c":"#4e456f";c.fillRect(l.x-7,l.z-(m?7:9),14,m?14:18)}
 c.fillStyle='#21695f';for(let [x,z] of parks)c.fillRect(x-30,z-30,60,60)
})
function drawMap(el,large=false){
 let t=target(),dim=el.width,c=el.getContext('2d'),scale=large?dim/940:2.28
 c.save();c.translate(dim/2,dim/2);c.scale(scale,scale)
 let a=large?0:viewHeading6()
 if(!large){c.rotate(-a);c.translate(-player.x,-player.z)}
 c.fillStyle='#1b4652';c.fillRect(-590,-590,1180,1180);c.drawImage(mapBase,-350,-350,700,700)
 c.fillStyle='#947967';c.fillRect(-253,345,505,42);c.fillStyle='#467d70';c.fillRect(-248,361,495,18)
 c.fillStyle='#74819a';c.fillRect(-4.5,280,9,69)
 for(let [x0,x1,z0,z1] of quays)c.fillRect(x0,z0,x1-x0,z1-z0)
 for(let [x,z] of seaLights){c.fillStyle='#e6ccc7';c.beginPath();c.arc(x,z,11,0,TAU);c.fill()}
 if(hasRoute()){
  c.beginPath()
  if(race){
   c.moveTo(player.x,player.z)
   for(let i=race.index;i<course.length;i++)c.lineTo(course[i].x,course[i].z)
  }else for(let [x,z] of route(player,t))c.lineTo(x,z)
  c.lineJoin='round';c.lineWidth=large?4:3.5;c.strokeStyle=waypoint||jobTarget()?'#ff73bb':'#48ffdf';c.stroke()
 }
 // The circular radar clips everything outside its radius, regardless of heading.
 const radius=dim/(2*scale)
 function dot(o,col,r,s=''){
 if(!large&&(o.x-player.x)**2+(o.z-player.z)**2>(radius+r+2)**2)return
 c.save();c.translate(o.x,o.z);c.rotate(a);c.beginPath();c.arc(0,0,r,0,TAU);c.fillStyle=col;c.fill();c.lineWidth=1.3;c.strokeStyle='#11142a';c.stroke()
 if(s){c.font='bold '+r*1.43+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#140c25';c.fillText(s,0,.4)}
 c.restore()}
 if(large){c.font='bold 16px Microsoft YaHei';c.textAlign='center';c.fillStyle='#f9f5ffae'
 for(let [x,z] of [[0,40],[218,-124],[-210,-127],[42,-219],[-39,218],[304,60],[82,322],[70,376],[396,22]])c.fillText(district({x,z}),x,z)}
 if(race){for(let p of course.slice(race.index))dot(p,p===t?'#ffda70':'#6fffe2',p===t?7:3)}else{
 if(gunReport){c.beginPath();c.arc(gunReport.x,gunReport.z,30,0,TAU);c.strokeStyle='#ff697b';c.lineWidth=1.25;c.stroke()}
 conflictMap(c,dot,large)
 for(let f of friends)if(!f.down&&!(job?.kind==="taxi"&&job.npc===f))dot(f,data.friends.includes(f.id)?'#fafafa':'#ff96be',large?10:5,large?f.name[0]:'?')
 drawSearch6(c,dot,large)
 for(let c of cars)if(c.mode!=='off'&&!c.wreck&&(c.hp<=0||serviceOrder?.car===c&&!serviceOrder.done))dot(c,'#ffb95f',large?11:6,'!')
 for(let r of ramps)dot(r,'#fa9964',large?7:4,'›')
 for(let b of fleet)dot(b,'#69dfff',large?13:6,large?'⚓':'')
 dot(prison,'#85aeef',large?10:5,large?'▥':'')
 for(let s of sights)dot(s,data.album[s.id]?'#68ffca':'#ffbb6b',large?10:5,large?'◎':'')
 for(let tok of tokens)if(tok.root.visible)dot(tok,'#ffdf61',large?4:2.8)
 if(heat){
  for(let c of cops)if(c.mode==='cop')dot(c,floor(elapsed*6)%2?'#ff445f':'#4586fe',5)
  for(let h of policeUnits)if(h.active)dot(h,h.tracking?'#ff455c':'#649fff',large?7:4.4,large?'警':'')
 }
 if(jobTarget())dot(jobTarget(),'#ff96be',large?10:7,'!')
 dot(goal(),'#51fbdd',mission?(large?11:7):(large?8:4.4),'!')
 if(waypoint)dot(waypoint,'#ff74c7',large?9:6,'×')
 drawServices6(c,a,large,radius)
 }
 c.save();c.translate(player.x,player.z);c.rotate(player.a);c.beginPath();c.moveTo(0,-10);c.lineTo(7,8);c.lineTo(0,4);c.lineTo(-7,8);c.closePath();c.fillStyle='white';c.strokeStyle='#11142a';c.lineWidth=2;c.fill();c.stroke();c.restore();c.restore()
 if(!large&&dist(player,clinic)>88){
 let dx=clinic.x-player.x,dz=clinic.z-player.z,ang=atan2(dx,-dz)-a
 c.beginPath();c.arc(220+sin(ang)*170,220-cos(ang)*170,15,0,TAU);c.fillStyle='#68ffbd';c.fill()
 c.fillStyle='#132139';c.font='900 26px Arial';c.textAlign='center';c.fillText('+',220+sin(ang)*170,229-cos(ang)*170)
 }
 if(!large){c.font='bold 27px Arial';c.fillStyle='#fff';c.textAlign='center';c.fillText('N',220-191*sin(a),229-191*cos(a))}
}
const usdFormatter=new Intl.NumberFormat('en-US')
const pad=n=>String(floor(n)).padStart(2,'0'), dollars=n=>'$ '+usdFormatter.format(floor(n))
function toast(msg,time=3){$('toast').textContent=msg;$('toast').classList.add('show');msgTime=time}
// Shared status fields may be changed by the mission, photo and district HUDs later
// in the frame. Compare their current text, keeping markup caches for single owners.
function hudText(node,value){
 if(node.textContent!==value)node.textContent=value
}
function hudHidden(node,value){
 if(node.hidden!==value)node.hidden=value
}
const hudMarkup=new WeakMap()
function hudHTML(node,value){
 if(hudMarkup.get(node)===value)return
 node.innerHTML=value;hudMarkup.set(node,value)
}
const gpsArrow=document.createElement('b'),gpsDistance=document.createTextNode('')
gpsArrow.textContent='↑';$('gps').append(gpsArrow,gpsDistance)
// Leave a gap above wrapped controls without forcing layout in the animation loop.
const hudSpacing=new ResizeObserver(entries=>{
 for(let entry of entries){
  let height=entry.borderBoxSize[0].blockSize
  if(entry.target.id==='controls'){
   const bottom='max(10.3vh, calc(4.6vh + '+Math.ceil(height+5)+'px))'
   $('hint').style.setProperty('--keys-top',bottom)
   document.body.style.setProperty('--tools-bottom',bottom)
   $('captureTip').style.setProperty('--keys-top',bottom)
  }else{
   $('captureTip').style.setProperty('--prompt-height',Math.ceil(height+6)+'px')
   document.body.style.setProperty('--tools-gap',height?Math.ceil(height+5)+'px':'0px')
  }
 }
})
hudSpacing.observe($('controls'));hudSpacing.observe($('hint'))
$('district').style.lineHeight='1.15';$('district').style.marginTop='.3em'
$('nav').style.bottom='min(4.3vh,calc(8vh - 1.65em - 3px))'
const wantedStars=document.createTextNode(''),wantedStatus=document.createElement('small')
$('stars').append(wantedStars,wantedStatus)
let lastCash=null,radarTime=-1,lastWaterState=null
function hudControls(wet){
 const el=$('controls'),order=serviceOrder&&!serviceOrder.done
 if(wet){
  // Water inputs change only at boarding range, on a speed readout change or on dispatch.
  const state=(vessel?round(abs(vessel.v)*3.6):nearestBoat()?-1:-2)*2+(order?1:0)
  if(lastWaterState===state)return
  lastWaterState=state
  waterHUD()
  hudMarkup.delete(el)
  if(order)el.insertAdjacentHTML('beforeend','　<b>N 取消维修</b>')
  return
 }
 if(!car||lastWaterState!==null)waterHUD()
 lastWaterState=null
 let risk=car&&exitCost(car)
 let exit=car?'<b'+(risk?' class="unsafe"':'')+'>F 下车'+(risk?' −'+risk+' HP':'')+'</b>':'<b>F 上车</b>'
 let text=exit+'　'
 if(order)text+='<b>N 取消维修</b>　'
 if(armed()){
  if(!car)text+=(prefs.strafe||held('ADS','AltLeft','AltRight')?'← →':'A D')+' 转身　B 回身　'
  if(prefs.help)text+='左键 射击　右键 瞄准　R 换弹　Tab 切枪　0 收起　'
  text+='<b>Q 急救 ×'+prefs.kits+'</b>　I 军械库'
 }else if(order)text+=serviceOrder.eta>0?'请勿开动车辆':'可在附近寻找掩护'
 else{
  text+=showHelp>0?(car?'WASD 驾驶　 Shift 加速　 Space 手刹　 M 地图　 H 帮助':'W / S 前后　 A / D 转身　 Shift 奔跑　 H 帮助'):'Y 潮汐杯　 V 街区　 P 商店　 M 地图　 L 相册　 H 帮助'
  if(!race)text+='　<b>G 试枪　I 军械库</b>'
 }
 if(!car&&!race&&!runGame&&!fireTool&&!armed())text+='　<b>6 燃烧弹 ×'+fireBottles+'　7 泼汽油 '+Math.ceil(fireFuel)+'%</b>'
 if(!race&&!runGame)text+=cover6?'　<b>U 离开掩体　A D 贴边　右键探身</b>':(armed()&&!car?'　U 掩体':'')+'　<b>↑ 手机</b>'
 hudHTML(el,text)
}
function hud(){
 const gps=hasRoute(),visible=!!(race||mission||job||clash||waypoint)
 hudHidden($('gps'),!gps)
 hudHidden($('tag').parentElement,!visible)
 if(gps){
  let dest=target(),next=dest
  if(!race){
   const path=route(player,dest)
   let i=1
   while(i<path.length-1&&hypot(player.x-path[i][0],player.z-path[i][1])<10)i++
   next={x:path[i][0],z:path[i][1]}
  }
  let ang=atan2(next.x-player.x,player.z-next.z)-viewHeading6()
  gpsArrow.style.transform='rotate('+ang+'rad)'
  hudText(gpsDistance,round(dist(player,dest))+' m')
 }
 // Race and clash objectives are populated directly by their own frame handlers.
 if(visible&&!race&&!clash){
  if(job&&!waypoint&&!mission){
   hudText($('tag'),'SIDE　/　'+job.npc.name);hudText($('task'),job.npc.title)
   hudText($('desc'),jobInfo());hudText($('count'),dollars(job.npc.reward))
  }else{
   let t=current()
   hudText($('tag'),waypoint?'GPS　/　自定目的地':'STORY　/　'+pad(data.chapter%6+1)+'　·　'+(mission?'进行中':'可接取'))
   hudText($('task'),waypoint?target().name:t[0])
   hudText($('desc'),waypoint?'按 M 修改路线':mission?(t[7]==='chase'&&heat?'拉开距离，避开警方视线':t[7]==='jump'&&mission.stage===1?'以 65 km/h 以上飞跃跳台':t[6]+'　'+mission.stage+' / '+(t[5].length-1)):'前往青色标记，按 E 接单')
   hudText($('count'),mission?'◷ '+mission.time.toFixed(1)+' s　　'+dollars(t[3]):'')
  }
 }
 hudText($('stats'),pad(hour)+':'+pad((hour%1)*60)+'　 ◈ '+data.found.length+' / 15')
 if(data.cash!==lastCash){lastCash=data.cash;hudText($('cash'),dollars(lastCash))}
 hudText(wantedStars,heat?'★'.repeat(heat)+'☆'.repeat(max(0,5-heat)):'')
 hudHidden(wantedStatus,quietLeft62>0||!heat&&!data.parole)
 const left=heat?(Math.ceil(max(0,escapeSeconds[heat]-evade)*10)/10).toFixed(1)+' s':''
 hudText(wantedStatus,quietLeft62>0?'':heat?(searching?'脱离追逐 '+left:evade>0?'被发现 · 暂停 '+left:'避开视线或拉开 '+breakRange[heat]+' m'):data.parole?'已保释 · 下次警力 +1':'')
 hudText($('district'),district(player))
 const wet=isWet()
 if(!wet){
  $('hint').style.bottom='var(--keys-top,10.3vh)'
  if(!race&&!clash)hudText($('hint'),runGame?'':venueHint63()||getPrompt())
 }
 hudHidden($('dash'),!car)
 if(car){
  hudText($('speed'),String(round(abs(car.v)*3.6)).padStart(3,'0'))
  hudText($('model'),(car.v<-.3?'R　':'')+(car.police?'BAY   POLICE':specs[car.type].en)+'　·　'+Math.ceil(car.hp)+'%')
  $('nitro').style.width=car.boost+'%';$('health').style.width=car.hp+'%'
  hudText($('radio'),'♫　'+stations[data.radio]+'　 [T]')
 }
 if(!wet)hudText($('combo'),airTime>.29?'AIR　'+airTime.toFixed(2)+' s':drift>10?'DRIFT　'+floor(drift):'')
 hudControls(wet)
 // Target ~30 Hz while driving and ~20 Hz on foot, independent of display refresh.
 if(elapsed>=radarTime){
  drawMap($('radar'))
  radarTime=elapsed+(car||vessel||race?1/30:1/20)-.0001
 }
}
const panel=$('panel')
let before='play'
function screen(to){
 quietClock62()
 if(to!=='play'&&to!=='lookup62'){cover6=null;if(fireTool)fireCancel()}
 if(mode==='garage'&&to!=='garage')leaveWorkshop()
 $('overlay').classList.toggle('dialog',to==='talk')
 mode=to;clearKeys();resetPointer();$('menu').hidden=to!=='menu';$('hud').hidden=to!=='play'
 $('overlay').hidden=to==='play'||to==='menu';panel.className=to==='map'?'wide':''
 if(to==='menu'){$('start').innerHTML=(driveTime?'继续游戏':'开始游戏')+'<span>ENTER　↵</span>';$('saved').textContent='本地自动存档　·　'+data.chapter+' 项委托完成'}
 if(to==='play'){radarTime=-1;lastWaterState=null;hud();captureAim()}
 if(ac)ac.resume().catch(()=>{})
}
function btn(id,name,key='',main=false){return '<button class="action '+(main?'primary':'')+'" id="'+id+'">'+name+'<span>'+key+'</span></button>'}
function bind(obj){for(let k in obj)$(k).onclick=obj[k]}
function back(){if(before==='pause')pause();else screen(before)}
function help(){
 before=mode;screen('help')
 panel.innerHTML='<h2>操作指南<small>CONTROLS</small></h2>'+[['时缓领域 / 隐身宝石 · 持续 5 秒','8 / 9'],['手机 · 车险、理赔、新闻、银行','↑'],['燃烧弹 · 指向地面后投掷','6　左键 / K'],['汽油桶 · 按住泼洒','7　左键 / K　R 引燃'],['持枪贴掩体 / 移动 / 探身','U / A D / 右键'],['时空魔方 · 选点后瞬移','M 选点'],['游泳 / 快游 / 返回岸边','WASD / Shift / R'],['驾驶快艇 / 下船','靠近浅蓝船标按 F'],['快艇驾驶位 / 船尾视角','C'],['潮汐杯混合计时赛','Y'],['海湾摄影册','L'],['湾岸商店','P'],['叫修 $180 / 步行 $100 / 进店 $80','N / 店内 E'],['街区列表 / 介入或撤离','V / X'],['手枪 / 步枪 / 霰弹 / 冲锋 / 狙击','1 至 5'],['武器轮盘 / 切枪 / 军械库','Tab / 滚轮 / I'],['移动鼠标转向 / 精瞄','右键按住'],['持枪转身 / 快速回身','← → / B'],['持枪 A D / 开镜时 A D',(prefs.strafe?'横移':'转身')+' / 横移'],['蹲伏 / 急救包','Ctrl / Q'],['持枪切换第一人称与越肩','C'],['狙击镜 2.4× / 5× 切换','Z'],['射击 / 换弹 / 收起','左键或 K / R / 0'],['免费试枪 / 退出无人机挑战','G'],['特别行动 / 放弃行动','V → 特别行动 / X'],['驾驶 / 步行','W A S D'],['手刹漂移 / 跳跃','Space'],['氮气加速 / 奔跑','Shift'],['上车 / 下车 · 超过 30 km/h 扣血','F'],['交谈 / 接任务 / 进车库','E'],['环顾 · 驾车松开回正','拖动鼠标'],['步行转身 · 镜头跟随','A / D　或 ← →'],['驾驶切镜 / 回头看','C / 按住 B'],['车辆复位 / 电台','R / T'],['帧率 / 显卡信息','F8'],['地图 / 通讯录 / 暂停','M / J / Esc']].map(([a,b])=>'<div class="keyline">'+a+'<kbd>'+b+'</kbd></div>').join('')+'<p>G 在停车后可试用五种武器。I 可改装、换涂装或进入战斗设置。开火前先瞄准，准星不会自动跟随敌人。战斗中按 Q 急救，P 购买补给，脱离追逐后等待 7 秒可自然恢复至 60。按 J 可找人接支线。地图上的青色 ! 是主线起点，靠近后按 E 接单。收集金色徽章、漂移或飞跃跳台能赚取现金。紫色扳手是修车行。开进工位停稳按 E 改装，步行进店到柜台按 E 叫师傅。警方会下车开火。右上角显示通缉原因。躲开视线或拉开距离即可脱逃，一至五星分别需要 5、10、20、30、45 秒。三星及以上持续增援。完成任务可获得暗淡时空魔方，走进魔法坊到柜台按 E 激活。被发现会暂停计时，再犯会重新计时。只有警员的致命枪击会让你入狱。</p>'+btn('back','返回','Esc',true)
 bind({back})
}
function pause(){
 if(isWet()){
 screen('pause');save()
 panel.innerHTML='<h2>'+district(player)+'<small>航行暂停</small></h2><p>W / S 前后　 A / D 转向　 Shift 加速<br>F 上下船，游泳时按 R 回到市区岸边。</p>'+btn('resume','继续','Esc',true)+btn('openmap','海湾地图','M')+btn('coast','返回市区岸边')
 bind({resume:()=>screen('play'),openmap:openMap,coast:()=>{rescueSwimmer();screen('play')}});return
 }
 if(race)return racePause()
 screen('pause');save();panel.innerHTML='<h2>已暂停<small>SUNSET BAY</small></h2><p>'+district(player)+'　 ·　 已行驶 '+data.km.toFixed(2)+' km　 ·　 漂移纪录 '+data.drift+' 分<br>街头委托 '+data.jobs+' 次　 ·　 结识好友 '+data.friends.length+' / 6</p>'+btn('resume','继续游戏','Esc',true)+'<div class="row">'+btn('openmap','城市地图','M')+btn('people','通讯录','J')+'</div>'+'<div class="row">'+btn('sectors','街区风云','V')+btn('openShop','湾岸商店','P')+'</div>'+'<div class="row">'+btn('photos','海湾摄影册','L')+btn('rally','潮汐杯','Y')+'</div>'+btn('help','操作指南','H')+btn('time','切换时段',pad(hour)+':'+pad((hour%1)*60))+btn('snd','游戏声音',data.sound?'开':'关')+btn('lockerOpen','军械库与战斗设置','I')+btn('quality','画面质量',['流畅','标准 · 动态分辨率','精细'][data.quality])+(mission?btn('abort','放弃当前委托'):job?btn('dropJob','取消街头委托'):'')+btn('title','返回标题')
 bind({lockerOpen:openLocker,rally:raceMenu,photos:album,openShop:marketKey,sectors:districtsPanel,resume:()=>screen('play'),openmap:openMap,people:contacts,time:timeOfDay,help,snd:()=>{data.sound=!data.sound;pause()},quality:()=>{data.quality=(data.quality+1)%3;resize();pause()},title:()=>screen('menu')})
 if(job&&!mission)$('dropJob').onclick=()=>{job=null;screen('play');toast('已取消街头委托')};if(mission)$('abort').onclick=()=>{fail('已取消');screen('play')}
}
function openMap(){
 before=mode;screen('map')
 const g=closestShop6()
 panel.innerHTML='<div class="mapgrid"><canvas id="bigmap" width="1200" height="1200"></canvas><div id="mapdetail"><h2>海湾地图<small>GPS　/　06</small></h2>'+
 '<div class="mapPins6"><b id="pin6"></b><button id="jump6"></button><div id="jumpNote6" role="status">点击图标或空地标记，激活一枚魔方可瞬移一次。</div></div>'+
 '<div class="repairs6"><b>修车行　/　紫色扳手</b><p>工位停车 $80　·　进店找师傅 $100<br>按 N 上门 $180　·　↑ 手机办理车险</p>'+
 btn('groute','最近 · '+g.name,round(dist(g,player))+' m')+'</div>'+
 btn('mroute','◇　星潮魔法坊',round(dist(magicShop6,player))+' m')+
 '<div class="poi6">'+btn('hospitalRoute','＋ 星光医院')+btn('boating','⚓ 最近快艇')+btn('photos','◎ 摄影册','L')+btn('route','主线')+'</div>'+
 '<p class="mapLegend6">青色 !　任务　　粉色 ?　街头委托　　红色 ϟ　街区<br>蓝色 ▥　监狱　　橙色 ›　跳台　　金色 ●　徽章 '+data.found.length+' / 15</p>'+
 btn('back','返回','M',true)+'</div></div>'
 $('bigmap').onclick=markMap6;refreshMap6()
 const go=t=>{waypoint={...t};screen('play')}
 bind({boating:boatRoute,photos:album,back,hospitalRoute:()=>go({...clinic,medical:true}),route:()=>{waypoint=waypoint||mission||job||runGame||clash?null:{...goal(),story:true};screen('play')},groute:()=>go(g),mroute:()=>go(magicShop6),jump6:teleport6})
}
function contacts(){
 const personal=garageCars[0],locate=personal&&personal!==car&&personal.mode!=='off'&&!personal.wreck
 before=mode;screen('contacts')
 panel.innerHTML='<h2>城市通讯录<small>'+data.friends.length+' / 6　好友</small></h2><p>选择联系人即可导航。到达后停车或步行靠近，按 E 交谈。</p>'+friends.map(h=>'<button class="contact" id="friend'+h.id+'"><b>'+h.name[0]+'</b><div><strong>'+h.name+'　'+h.role+'</strong><small>'+(h.down?'返回倒计时 '+Math.ceil(h.down)+'s':h.title)+'　·　'+district(h)+'</small></div><span>'+(data.friends.includes(h.id)?'✓ ':'')+round(dist(player,h))+' m　↗</span></button>').join('')+(locate?btn('findMyCar','找到我的彗星 GT',round(dist(personal,player))+' m'):'')+btn('back','返回','J',true)
 for(let h of friends)$('friend'+h.id).onclick=()=>{if(job?.kind==='taxi'&&job.npc===h){waypoint=null;screen('play');return}waypoint={x:h.x,z:h.z,name:h.name+' · '+h.role,person:true};screen('play')}
 $('friend0').insertAdjacentHTML('beforebegin',btn('serviceNumber',serviceOrder?'查看维修进度':'公路救援 · 上门维修',serviceOrder?'N':'$180'))
 $('serviceNumber').onclick=()=>{screen('play');if(!serviceOrder)callGarage()}
 if(locate)$('findMyCar').onclick=()=>{waypoint={x:personal.x,z:personal.z,name:'彗星 GT'};screen('play')}
 bind({back})
}
function timeOfDay(){
 let hours=[8,13,17.75,19.25,22],i=hours.findIndex(val=>val>hour+.05);hour=hours[i<0?0:i];pause()
}

// Bay Arms • all five share one input and ballistic simulation
const powers=[
 ['手枪',0x51ffec,12,.235,3.2,'半自动 · 快速拔枪',1.04,27,.022,1.15,44],
 ['步枪',0xffd673,30,.102,2.15,'全自动 · 中距点射',1.58,37,.014,.76,40],
 ['霰弹枪',0xff9860,6,.79,1.16,'泵动 · 近距散射',1.94,12.5,.055,2.7,51],
 ['冲锋枪',0xff719e,34,.067,1.58,'全自动 · 近距机动',1.32,17,.024,.53,47],
 ['狙击枪',0x98c5ff,5,.98,8.5,'栓动 · 双倍率瞄镜',1.95,95,.04,3.4,16]
]
data.combat=Object.assign({level:1,adaptive:true,failures:0,weather:2,volume:78,sense:100,zoom:82,shake:65,motion:0,strafe:false,first:true,scopeWide:false,help:true,kits:2,tab:0,preferred:0,stats:{}},data.combat)
data.tolerance??=1
const prefs=data.combat,guns=powers.map((p,i)=>prefs.stats[i]=Object.assign({xp:0,shots:0,hits:0,downs:0,practice:0,record:0,skin:0,mods:0,critical:0},prefs.stats[i]))
const levelGun=i=>1+min(9,floor(sqrt(guns[i].xp/3)))
const paintGun=i=>[powers[i][1],0x57beff,0xff5787,0xffd97c,0xd5fff8][guns[i].skin]
const hasMod=(i,m)=>(guns[i].mods&(1<<m))!==0
const capacity=i=>powers[i][2]+(hasMod(i,1)?[3,6,2,8,1][i]:0)
const reloadDuration=i=>powers[i][6]*(hasMod(i,0)?.82:1)
const arena=group(),sat=group(arena),bots=[],rays=[],rings=[]
let equipped=-1,runGame=null,ammo=powers.map(p=>p[2]),reloading=0,skillCD=0,hitTime=0,ringPtr=0,rayPtr=0,fireFlash=0
const loadout=powers.map(()=>group(sat))
let satGlow=halo(sat,0xffd790,0,0,-.35,1.25,.94)
for(let i=0;i<7;i++){
 let root=group(arena),rotor=group(root)
 let core=mesh(root,new T.IcosahedronGeometry(.53,0),glow(0xff337d),0,0,0)
 let glowFX=halo(root,0xff317b,0,0,0,3.6,.74)
 let ring=mesh(rotor,new T.TorusGeometry(.965,.076,7,28),glow(0xffc3c6),0,0,0);ring.rotation.x=PI/2
 for(let k=0;k<3;k++){
 let a=k*TAU/3,g=group(rotor,sin(a),0,cos(a));g.rotation.y=a
 box(g,0x171932,0,0,0,.48,.53,.59);box(g,glow(0xff547c),0,0,.293,.34,.19,.065)
 }
 root.visible=false;bots.push({root,core,rotor,glowFX,index:i,phase:i*2.4,hp:0,hit:0,point:V()})
}
for(let i=0;i<22;i++){
 let o=mesh(arena,cube,new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}),0,0,0,1,1,1,false);o.visible=false;rays.push(o)
 let r=mesh(arena,new T.TorusGeometry(1,.042,6,40),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}),0,0,0,1,1,1,false);r.visible=false;rings.push(r)
}
arena.visible=false
function burstAt(at,color,radius,flat=false){
 let r=rings[ringPtr++%rings.length];r.position.copy(at);r.rotation.set(flat?-PI/2:0,flat?0:-camYaw,0);r.userData={t:0,radius};r.material.color.set(color);r.visible=true;r.scale.setScalar(.2)
}

function equip(i){
 hero.stride6=0;cover6=null
 if(i>=0&&typeof fireCancel==='function'&&fireTool)fireCancel()
 if(i>=0&&(!powers[i]||!runGame&&!owned('p'+i))){toast('P 到商店解锁　·　G 可免费试用');return}
 if(equipped===i){if(i>=0)captureAim();return}
 if(equipped<0||i<0){aim.pitch=car?-.09:0;aim.crouch=aim.move=aim.sprint=0}
 hitTime=fireFlash=aim.kick=aim.bloom=aim.buffer=aim.empty=aim.ads=aim.drawing=0
 reloading=0;equipped=i;resetPointer()
 if(i<0){arena.visible=false;return}
 if(!runGame)prefs.preferred=i
 loadout.forEach((o,j)=>o.visible=i===j);satGlow.position.copy(loadout[i].userData.tip)
 battleSound('switch',player,i);captureAim()
}
function reloadGame(){
 if(equipped<0||reloading>0||ammo[equipped]>=capacity(equipped))return
 reloading=reloadDuration(equipped);aim.buffer=0;battleSound('reload',player,equipped)
}
function newWave(){
 let g=runGame;g.wave++;g.wait=0
 for(let b of bots){
 b.hp=b.index<min(g.wave+1,7)?min(8,3+floor(g.wave*.64)):0;b.max=b.hp;b.hit=0
 b.root.visible=!!b.hp;b.phase=2.4*b.index+g.wave
 }
}
function toggleGame(){
 if(runGame){endGame(false);return}
 if(clash||job||mission||heat){toast('请先完成当前委托或脱离追逐');return}
 if(car&&abs(car.v)>2)return toast('先把车停稳，开始步行训练')
 if(car)exitEnter()
 let a=camYaw,best=-1
 for(let j of [0,1,-1,2,-2,3,-3,4]){
 let yaw=camYaw+j*PI/4,n=0
 for(let x of [-4,0,4]){
 let p=V(hero.x,1.6,hero.z),d=V(sin(yaw)*23+cos(yaw)*x,2,-cos(yaw)*23+sin(yaw)*x)
 n+=coverRay(p,d.normalize(),23,null,null,true).distance
 }
 if(n>best+.1){best=n;a=yaw}
 }
 hero.a=camYaw=a
 runGame={time:45,wave:0,score:0,count:0,wait:0,streak:0,combo:0,x:hero.x,z:hero.z,a,oldAmmo:ammo,old:equipped,shots:0,hits:0,tally:[0,0,0,0,0]}
 if(equipped<0)equip(prefs.preferred)
 aim.pitch=.135;ammo=powers.map((p,i)=>capacity(i));reloading=0;skillCD=0
 newWave();toast('霓虹入侵　/　1–5 免费试枪　·　45 秒挑战',2.2);fanfare()
}
function endGame(completed){
 let g=runGame;if(!g)return
 runGame=null;ammo=g.oldAmmo;reloading=0;equip(g.old);keys.Fire=keys.KeyK=false;aim.buffer=0
 for(let b of bots){b.root.visible=false;b.hp=0}
 if(completed){
 if(g.hits>0)grantCube6()
 let reward=round(g.score/12);data.arcade=max(data.arcade||0,g.score);data.cash+=reward
 g.tally.forEach((v,i)=>guns[i].record=max(guns[i].record,v));save();fanfare()
 toast('挑战结束　'+g.score+' 分　·　命中 '+round(100*g.hits/max(1,g.shots))+'%　·　最佳 '+data.arcade+'　+ '+dollars(reward),5)
 }else toast('已退出　·　G 重新挑战')
}
function practice(dt){
 let g=runGame
 g.time-=dt;g.streak-=dt
 if(g.time<=0)return endGame(true)
 if(dist(hero,g)>26)return endGame(false)
 if(!bots.some(b=>b.hp>0)){g.wait+=dt;if(g.wait>.76)newWave()}
 for(let b of bots)if(b.hp){
 let sa=sin(g.a),ca=cos(g.a),m=b.index,depth=11+(m%3)*4+sin(b.phase+elapsed*.87)*2
 let lateral=sin(b.phase+elapsed*.64)*min(7,2.7+g.wave*.57)+((m%3)-1)*2.4
 let q=b.root.position
 q.set(g.x+sa*depth+ca*lateral,3.12+(m%3)*.91+.85*sin(b.phase+elapsed*1.85),g.z-ca*depth+sa*lateral)
 let base=V(g.x,1.6,g.z),d=q.clone().sub(base),len=d.length()
 let block=coverRay(base,d.normalize(),len,null,null,true)
 if(block.material)q.copy(base).addScaledVector(d,max(1.5,block.distance-1.48))
 b.rotor.rotation.set(.44*sin(b.phase+elapsed),elapsed*2.8,.35)
 b.hit=max(0,b.hit-dt);b.core.material=glow(b.hit?0xfffee2:0xff3178);b.core.rotation.y=elapsed*2
 b.root.scale.setScalar(b.hit?.88:1)
 }
 let diff=wrap(atan2(g.x+sin(g.a)*14-hero.x,hero.z-g.z+cos(g.a)*14)-camYaw)
 $('challenge').innerHTML='霓虹入侵　<span>'+Math.ceil(g.time)+' s</span>　·　第 '+g.wave+' 波　·　'+g.score+' 分'+(g.streak>0?'　×'+g.combo:'')+(abs(diff)>1?'　'+(diff>0?'向右转 ↻':'↺ 向左转'):'')
}
function recordHits(h,dmg,point,crit){
 let st=guns[equipped],g=runGame,enemy=h.active
 if(enemy&&!h.policeOfficer&&!clash&&!mission&&!job&&zoneNear)startClash(zoneNear)
 if(h.civil)citizenEvent(h,dmg)
 else if(h.policeOfficer)policeHit(h,dmg)
 else if(enemy)rivalHit(h,dmg)
 else if(g){
 h.hp=max(0,h.hp-dmg);h.hit=.105
 if(!h.hp){
 h.root.visible=false;burstAt(point,0xff5186,1.72);burstAt(point,0xfffae5,1.18,true)
 g.combo=min(8,g.streak>0?g.combo+1:1);g.streak=2.2;g.score+=100+g.combo*15;g.count++
 g.tally[equipped]++;st.practice++;tone(880+g.combo*42,.18,.14)
 }}
 hitTime=.17;aim.kill=h.hp<=0?.3:0;aim.critical=crit?.26:0
 aim.info=h.civil?'误伤市民':(crit?'精准　':'')+(h.hp<=0?g?'击破':'击倒':'命中');aim.notice=.53
 if(enemy||g){
 let lv=levelGun(equipped)
 st.xp+=g?(h.hp<=0?2:.35):h.hp<=0?5:1
 if(!h.hp&&enemy)st.downs++
 if(crit)st.critical++
 if(levelGun(equipped)>lv)toast(powers[equipped][0]+'　熟练度 Lv.'+levelGun(equipped)+'　·　I 军械库',1.5)
 }
 battleSound(!h.hp?'down':'hit',point,equipped)
}
function spreadAngle(i){
 let q=(1-aim.ads)*(.09+aim.move*.59+aim.sprint*.7)+(i===2?.68-.31*aim.ads:0)+aim.bloom*(.96-.64*aim.ads)
 return powers[i][8]*q*(1-aim.crouch*.31)*(hasMod(i,2)?.85:1)
}
function firePower(){
 if(!armed()||reloading>0||skillCD>0||aim.drawing<.72||aim.dial)return
 let i=equipped,st=guns[i],p=powers[i]
 if(ammo[i]<=0){if(aim.empty<=0){battleSound('empty',player);aim.empty=1}reloadGame();return}
 if(!runGame)disturbance(player,!clash&&!zoneNear)
 ammo[i]--;skillCD=max(-.018,skillCD)+p[3];fireFlash=.118
 let forward=camera.getWorldDirection(V()),right=V(1,0,0).applyQuaternion(camera.quaternion),up=V(0,1,0).applyQuaternion(camera.quaternion)
 let source=camera.position,start=firstPerson()?source.clone().addScaledVector(forward,.78).addScaledVector(right,.18*(1-aim.ads)).addScaledVector(up,-.158):sat.localToWorld(loadout[i].userData.tip.clone())
 let spread=spreadAngle(i),hits=new Map(),count=i===2?9:1
 let margin=[.0001,.006,.011][data.tolerance]*Math.tan(rad(camera.fov*.5))/.7
 for(let k=0;k<count;k++){
 let theta=i===2?k*2.4+rand(-.12,.12):rand(0,TAU),s=spread*(i===2?sqrt(k/8):sqrt(rng()))
 let dir=forward.clone().addScaledVector(right,s*cos(theta)).addScaledVector(up,s*sin(theta)).normalize()
 let hit=traceShot(source,dir,k===0?margin:0)
 let {point,target:h,precision,distance}=hit
 if(hit.blocked){aim.info='枪口受阻';aim.notice=.42}
 let dmg=p[4]*(precision?2:1)*clamp(1-max(0,distance-p[7])/(p[7]*1.35),i===2?.19:.56,1)
 if(h){
 let prev=hits.get(h);if(prev){prev.dmg+=dmg;prev.precision||=precision}else hits.set(h,{dmg,point,precision})
 }else if(hit.pulse){hit.pulse.visible=false;burstAt(point,0x52ffd2,.92);battleSound('down',point);hitTime=.13;aim.info='空中拦截';aim.notice=.72;if(op)op.blocks=(op.blocks||0)+1}
 else impactAt(hit,dmg,k===0)
 if(!hit.blocked&&distance>1&&k<3){
 let o=rays[rayPtr++%rays.length];o.position.copy(start).lerp(point,.5);o.scale.set(.011,.011,point.distanceTo(start))
 o.lookAt(point);o.material.color.set(0xffdd92);o.material.opacity=.59;o.visible=true
 }
 }
 if(runGame){runGame.shots++;if(hits.size)runGame.hits++}else{st.shots++;if(hits.size)st.hits++}
 for(let [h,v] of hits)recordHits(h,v.dmg,v.point,v.precision)
 if(i!==2)chips((firstPerson()?start:sat.position.clone()).addScaledVector(right,.095),'case',1)
 aim.buffer=0;aim.kick=min(.123,aim.kick+rad(p[9])*(1-.44*aim.ads)*(1-.22*aim.crouch)*(hasMod(i,2)?.82:1))
 aim.bloom=min(1.15,aim.bloom+[.56,.39,.77,.34,.89][i])
 battleSound('shot',player,i)
}
function arcadeFrame(dt){
 aim.delay-=dt;aim.injury=max(0,aim.injury-dt);aim.notice-=dt;aim.kill-=dt;aim.critical-=dt;aim.empty=max(0,aim.empty-dt*4)
 arena.visible=armed()
 if(mode==='play')stepParticles(dt)
 if(!arena.visible){for(let o of rays)o.visible=false;for(let o of rings)o.visible=false;return}
 let p=powers[equipped],a=viewHeading6(),v=player,sa=sin(a),ca=cos(a)
 let offset=car?1.24:.326,fwd=car?.35:.75
 loadout[equipped].userData.finish.color.setHex(paintGun(equipped))
 sat.visible=!firstPerson()&&(!!car||hero.root.visible)
 sat.position.set(v.x+ca*offset+sa*fwd,car?v.y+1.21:hero.root.position.y+1.386-aim.crouch*.47,v.z+sa*offset-ca*fwd)
 sat.rotation.set(reloading>0?-.64:aim.pitch+fireFlash*2,-a,0,'YXZ');if(!car&&typeof placeLeadWeapon6==='function')placeLeadWeapon6(sat);satGlow.visible=fireFlash>.048
 if(!car){hero.root.rotation.y=-a}
 skillCD=max(-.05,skillCD-dt);fireFlash=max(0,fireFlash-dt)
 if(reloading>0&&(reloading-=dt)<=0){ammo[equipped]=capacity(equipped);battleSound('switch',player,equipped)}
 hitTime=max(0,hitTime-dt)
 if(runGame)practice(dt)
 if(!armed())return
 if(aim.buffer>0||held('Fire','KeyK')&&[1,3].includes(equipped))firePower()
 aim.buffer=max(0,aim.buffer-dt)
 if(!ammo[equipped]&&reloading<=0&&fireFlash<=0&&skillCD<.12){battleSound('empty',player);reloadGame()}
 for(let o of rays)if(o.visible){o.material.opacity-=dt*9.6;if(o.material.opacity<=0)o.visible=false}
 for(let o of rings)if(o.visible){let q=o.userData;q.t+=dt*2.73;o.material.opacity=1-q.t;o.scale.setScalar(.14+q.radius*q.t);if(q.t>=1)o.visible=false}
}

// Three recurring neighborhoods, two rival crews and a civilian restoration fund.
const crews=[{name:'绯潮帮',color:0xff4662,ink:'#ff6782'},{name:'紫电社',color:0xa557ff,ink:'#c794ff'}]
const zones=[
 {x:300,z:160,name:'潮汐沙滩',reward:420},
 {x:61,z:24,name:'星光广场',reward:580},
 {x:-134,z:148,name:'西港绿地',reward:760}
]
data.districts??=[0,0,0]
let zoneNear=null,clash=null,hitFlash=0
const rivals=[],clashLights=[],tagVec=V()
const clashBanner=document.createElement('div');clashBanner.id='clashBanner';$('hud').appendChild(clashBanner)
const chooseZone=(z,i)=>{waypoint={x:z.x,z:z.z,name:z.name+' · 街区冲突',zone:i};screen('play')}
function districtsPanel(){
 before=mode;screen('districts')
 panel.innerHTML='<h2>街区风云<small>VENUES　/　03</small></h2><p>绯潮帮与紫电社正在争夺地盘。到场后按 X 介入，令两方撤离，赢取街区奖金。离开 60 米可以撤出。</p>'+btn('special','特别行动','护送 / 防守 / 营救',true)+'<div class="districtList">'+zones.map((z,i)=>'<button id="zone'+i+'" class="venue"><span class="vnum">0'+(i+1)+'</span><div><strong>'+z.name+'</strong><small>'+round(dist(player,z))+' m　·　'+(data.districts[i]?'收复 '+data.districts[i]+' 次 · 奖金加成 '+(min(5,data.districts[i]) * 5)+'%':'尚未收复')+(z.regroup>0?'　'+crews[z.owner].name+'暂占':'')+'</small></div><b>'+(z.safe>0?'平静 '+Math.ceil(z.safe)+'s':dollars(z.reward))+'　↗</b></button>').join('')+'</div><p>地图上的红色 ⚡ 为冲突区。橙红和紫色标记分别代表两大势力，青色表示街区已恢复平静。</p>'+btn('back','返回','V',true)
 zones.forEach((z,i)=>$('zone'+i).onclick=()=>chooseZone(z,i));bind({back,special:opsBoard})
}
function newRival(team,idx){
 let c=crews[team],h=human(false,-1,c.color)
 Object.assign(h,{team,idx,active:false,hp:0,max:8,hit:0,cool:1,stun:0,goal:null})
 h.root.visible=false
 let flag=mesh(h.root,new T.OctahedronGeometry(.142),glow(c.color),0,2.37,0,1,1.6,1,false)
 h.flag=flag
 let tag=document.createElement('div');tag.className='hostile';tag.style.setProperty('--team',c.ink);tag.innerHTML=c.name+' <span></span><i><b></b></i>';tag.hidden=true;$('hud').appendChild(tag)
 h.tag=tag;h.bar=tag.querySelector('b');h.stateTag=tag.querySelector('span')
 return h
}
for(let n=0;n<10;n++)rivals.push(newRival(n%2,n))
for(let i=0;i<12;i++){
 let orb=mesh(scene,new T.IcosahedronGeometry(.202),glow(0xfe5588),0,0,0,1,1,1,false);orb.visible=false;clashLights.push(orb)
}
for(let [i,z] of zones.entries()){
 z.id=i;z.safe=0;z.base=group(scene,z.x,0,z.z)
 let signX=i===0?-7:0
 z.sign=sign(z.base,['TIDE  BEACH','STAR  PLAZA','WEST  PARK'][i],signX,2.8,-10,5.7,1.1,0,'#ffd4b2')
 z.sign.material.side=T.DoubleSide
 prop('districtSign',z.x+signX,z.z-10,5.7,.07,3.35,false,2.25)
 for(let s of [-1,1])prop('signPole',z.x+signX+s*2.68,z.z-10,.17,.17,2.9)
 for(let s of [-1,1]){box(z.base,0x2e2848,signX+s*2.68,1.45,-10,.17,2.9,.17);box(z.base,glow(crews[(s+1)/2].color),signX+s*2.68,2.43,-9.87,.11,1.62,.09)}
}
let zoneActors=null,zoneTurn=0,orbIndex=0
function clearRivals(){
 for(let h of rivals){h.active=false;h.hp=0;h.bump=0;h.fall=0;h.root.visible=false;h.tag.hidden=true}
 for(let light of clashLights)light.visible=false
}
function placeRival(h,x,z,hp,index=0){
 let reset=null
 for(let j=0;j<160;j++){
 let t=j*2.4,r=j===0?0:1+j*.25,px=x+cos(t)*r,pz=z+sin(t)*r
 if(!collider(px,pz,.66)&&!cars.some(v=>v.mode!=='off'&&carBoxes(v).some(b=>circleBox(px,pz,.66,b)))&&!rivals.some(o=>o!==h&&o.active&&hypot(o.x-px,o.z-pz)<1.3)){reset={x:px,z:pz};break}
 }
 if(!reset){h.active=false;h.root.visible=false;h.tag.hidden=true;return false}
 Object.assign(h,reset,{origin:reset,active:true,hp,max:hp,hit:0,stun:0,cool:.86+(index%5)*.45,age:0,fall:0,target:null,windup:0,search:0,lastSeen:null,state:'日常',wasVisible:false,reaction:0,detour:0,stuck:0,searchTurn:0})
 h.root.visible=true;h.g.rotation.z=0;h.g.position.y=0;h.root.scale.setScalar(1);h.flag.visible=true;animateHuman(h,0,0);return true
}
function ambientGroup(z){
 clearRivals();zoneActors=z
 if(!z)return
 if(z.owner>=0&&z.regroup>0){
 for(let k=z.owner;k<4+z.id*2;k+=2)placeRival(rivals[k],z.x+(k%2?6:-6),z.z+floor(k/2)*3.65-5.7,6,k)
 return
 }
 z.owner=-1;z.regroup=0
 for(let k=0;k<4+z.id*2;k++)placeRival(rivals[k],z.x+(k%2?6:-6),z.z+floor(k/2)*3.65-5.7,6,k)
}
function startClash(z){
 if(!z||clash||mission||job||runGame||z.safe>0)return
 if(zoneActors!==z)ambientGroup(z)
 for(let l of clashLights)l.visible=false
 z.owner=-1;z.regroup=0
 disturbance(z);clash={z,left:rivals.filter(h=>h.active).length,time:0}
 if(equipped<0)equip(0)
 waypoint=null;toast(z.name+'　/　两方转向你了，令他们撤离',2.5)
}
function endClash(win,why){
 if(op)return finishOp(false,why)
 if(!clash)return
 let z=clash.z;clash=null;zoneActors=null;clearRivals()
 if(win){prefs.failures=0;data.districts[z.id]++;let bonus=min(5,data.districts[z.id]-1)*.05,payout=round(z.reward*(1+bonus));z.safe=90+min(60,(data.districts[z.id]-1)*15);grantCube6();data.cash+=payout;save();fanfare();toast(z.name+'恢复平静　+ '+dollars(payout)+' · 平静 '+z.safe+' 秒',4)}
 else{z.safe=10;toast(why||'已退出街区冲突',3)}
}
function unobstructed(from,to){
 let n=Math.ceil(dist(from,to)/1.2)
 for(let i=1;i<n;i++)if(collider(lerp(from.x,to.x,i/n),lerp(from.z,to.z,i/n),.08))return false
 return true
}
function activeRivals(){return !!clash}
function rivalHit(h,damage){
 if(!h.active)return
 h.hp=max(0,h.hp-damage);h.hit=.17;h.stun=.24;h.windup=0
 if(!h.hp){
 h.active=false;h.fall=2.25;h.tag.hidden=true;h.flag.visible=false;h.root.visible=true
 if(clash)clash.left--
 burstAt(V(h.x,1,h.z),crews[h.team].color,1.33,true);tone(570,.13)
 }}
function hostileImpact(h){
 if(!clash||!clash.left)return
 if(grace>0)return
 let amount=car?6:10;harm(amount,false,h);hitFlash=.31;tone(106,.13,.18)
}
function flyPulse(h,t){
 let o=clashLights[orbIndex++%clashLights.length]
 o.position.set(h.x,1.36,h.z);o.visible=true
 o.material=glow(crews[h.team].color)
 o.userData={x:h.x,z:h.z,toX:t.x,toZ:t.z,life:0,span:op&&t===op.at?1.38:clamp(dist(h,t)/15,.42,1.21),h,t}
 h.pulse=.28
}
function animPulse(dt){
 for(let l of clashLights)if(l.visible){
 let a=l.userData;a.life+=dt;let t=clamp(a.life/a.span)
 l.position.set(lerp(a.x,a.toX,t),1.34+.46*sin(t*PI),lerp(a.z,a.toZ,t))
 if(op&&a.t===op.at&&t>.07&&hypot(player.x-l.position.x,player.z-l.position.z)<(car?2.27:1.28)){
 l.visible=false;op.blocks=(op.blocks||0)+1;burstAt(l.position,0x54ffe7,1.6);tone(695,.12);op.brief='已拦截 '+op.blocks+' 次　·　保护目标';continue
 }
 // Test the travelled segment, ignoring only the intended objective.
 let p=V(a.x,1.36,a.z),dir=l.position.clone().sub(p),span=dir.length()
 if(span>.03&&coverRay(p,dir.normalize(),span-.02,null,a.t===player?player:{goal:a.t},true).material){l.visible=false;continue}
 if(t===1){
 l.visible=false
 if(!a.h.active&&!clash)continue
 if(op&&a.t===op.at&&dist(op.at,{x:a.toX,z:a.toZ})<2.4){op.hp=max(0,op.hp-7);op.flash=.75;burstAt(l.position,0xff3c6f,2.6);tone(150,.22)}
 else if(a.t===player&&hypot(a.toX-player.x,a.toZ-player.z)<(car?2.1:1.28))hostileImpact(a.h)
 else if(a.t.active&&!clash&&zoneActors&&zoneActors.owner<0){
 let h=a.t;h.hit=.22;h.stun=.18;h.hp=max(0,h.hp-((a.h.idx+zoneActors.id+zoneTurn)%2?2:1))
 if(!h.hp){h.active=false;h.fall=2.25;h.flag.visible=false}
 if(!rivals.some(o=>o.active&&o.team===h.team)){
 zoneActors.owner=a.h.team;zoneActors.regroup=13;zoneTurn++
 if(dist(zoneActors,player)<49)toast(crews[a.h.team].name+' 暂占'+zoneActors.name+'　·　对手正在集结',2.6)
 }
 }
 }
 }}
function rivalBrain(h,dt,t,aggressive){
 h.age+=dt;h.cool-=dt;h.stun-=dt;h.hit-=dt;h.pulse=(h.pulse||0)-dt
 let visible=!(t===player&&invisible6())&&clearSight(h,t),d=dist(h,t),dx=0,dz=0,settings=battleDirector.settings()
 if(!aggressive){
  h.state='日常';let a=atan2(t.x-h.x,h.z-t.z),b=h.age*.64+h.idx*2.4
  dx=cos(b)*1.57+(h.origin.x-h.x)*.65;dz=sin(b)*1.43+(h.origin.z-h.z)*.65
  if(h.cool<=0&&d<27&&visible){flyPulse(h,t);h.cool=rand(1.22,2.3)} h.a=a
 }else{
  if(visible){if(!h.wasVisible)h.reaction=settings.reaction;h.lastSeen={x:t.x,z:t.z};h.search=6;h.state=h.stun>0?'受伤':d<5?'撤退':'战斗'}
  else{h.search=max(0,(h.search||0)-dt);h.state=h.stun>0?'受伤':h.search>4?'警戒':h.search>0?'搜索最后可见地点':'怀疑';h.windup=0}
  h.wasVisible=visible;h.reaction=max(0,h.reaction-dt)
  let goal=visible?t:h.search>0?h.lastSeen:h.origin
  if(!visible&&h.search>0&&h.search<4){let phase=floor((4-h.search)/1.2)+h.idx;goal={x:h.lastSeen.x+cos(phase*2.4)*3,z:h.lastSeen.z+sin(phase*2.4)*3}}
  let a=atan2(goal.x-h.x,h.z-goal.z),gd=dist(h,goal);h.a=a
  if(h.stun<=0){let speed=visible?(d>(h.team?9:6)?(h.team?1.8:2.5):d<5?-1.5:0):(gd>1?1.5:0);speed*=settings.speed
   let side=visible&&d>=5&&d<16?sin(h.age*.8+h.idx)*settings.strafe:0
   if(h.detour>0){h.detour-=dt;side+=((h.idx+h.searchTurn)%2?1:-1)*1.8;speed*=.5}
   dx=sin(a)*speed+cos(a)*side;dz=-cos(a)*speed+sin(a)*side
   if(visible&&d<23&&h.reaction<=0&&h.cool<=0&&battleDirector.canAttack(h,t)){
    if(!h.windup){h.windup=settings.windup;battleSound('call',h)} h.windup-=dt
    if(h.windup<=0){if(clash)clash.turn=(h.idx+1)%rivals.length;flyPulse(h,t);battleSound('pulse',h);h.cool=rand(settings.coolMin,settings.coolMax);h.windup=0}
   }else if(!visible||d>=23||h.reaction>0||h.cool<=0&&!battleDirector.canAttack(h,t))h.windup=0
  }
 }
 if(aggressive&&!(t===player&&invisible6())&&h.stun<=0&&h.cool>.32&&!h.windup){const tuck=seekCover6(h,t,dt);if(tuck){dx=tuck.x;dz=tuck.z;h.state='掩护'}}
 if(h.stun<=0){let oldX=h.x,oldZ=h.z;collisionMove(h,dx*dt,dz*dt,.43);if(cars.some(v=>v.mode!=='off'&&abs(v.x-h.x)<3.6&&abs(v.z-h.z)<3.6&&carBoxes(v).some(b=>circleBox(h.x,h.z,.43,b)))){h.x=oldX;h.z=oldZ}let moved=hypot(h.x-oldX,h.z-oldZ);h.stuck=hypot(dx,dz)>.5&&moved<dt*.12?h.stuck+dt:0;if(h.stuck>.45){h.detour=1.2;h.stuck=0;h.searchTurn++}}
 animateHuman(h,h.stun>0?0:hypot(dx,dz),dt);if(h.pulse>0||h.windup>0)gesture(h,.71)
 h.g.rotation.z=h.hit>0?sin(h.hit*19)*.31:0;h.flag.scale.setScalar(h.windup>0?1.4+.3*sin(elapsed*21):1);h.flag.rotation.y=elapsed*3;h.flag.position.y=2.32+sin(elapsed*3+h.idx)*.09
}
function conflictStep(dt){
 hitFlash=max(0,hitFlash-dt)
 for(let z of zones){z.safe=max(0,z.safe-dt);if(z!==zoneActors&&z.regroup>0)z.regroup-=dt}
 zoneNear=zones.find(z=>dist(z,player)<29&&!z.safe)
 if(clash){
 clash.time+=dt
 if(op){operationStep(dt);if(!op)return}
 else if(clash.left===0){clash.done=(clash.done||0)+dt;if(clash.done>2.25)return endClash(true)}
 if(!op&&dist(player,clash.z)>60)return endClash(false,'离开了冲突区')
 }else{
 let want=runGame||mission||job?null:zones.find(z=>!z.safe&&dist(z,player)<73)||null
 if(zoneActors!==want)ambientGroup(want)
 }
 if(!zoneActors)return
 if(!clash&&!rivals.some(h=>h.active)){ambientGroup(zoneActors);return}
 if(!clash&&zoneActors.owner<0){
 let first=rivals.find(h=>h.active)
 if(first&&!rivals.some(h=>h.active&&h.team!==first.team)){zoneActors.owner=first.team;zoneActors.regroup=13;zoneTurn++}
 }
 if(!clash&&zoneActors.owner>=0&&(zoneActors.regroup-=dt)<=0)ambientGroup(zoneActors)
 for(let h of rivals){
 if(!h.active){
 if(h.fall>0){h.fall-=dt;let t=clamp((2.25-h.fall)/.39);h.g.rotation.z=1.53*t;h.g.position.y=.19*t;h.root.visible=h.fall>0}
 continue
 }
 h.bump=max(0,(h.bump||0)-dt);carContact(h);if(!h.active)continue
 let t=op&&h.idx%2===0?op.at:clash?player:rivals[h.idx^1]
 if(!clash&&!t.active)t=rivals.find(o=>o.active&&o.team!==h.team)
 if(t)rivalBrain(h,dt,t,!!clash)
 else{h.hit=0;h.g.rotation.z=0;animateHuman(h,0,dt);gesture(h,.75)}
 }
 animPulse(dt)
}
function conflictHUD(){
 dispatchUI()
 let playing=mode==='play'
 let nearby=playing&&zoneNear&&zoneActors===zoneNear&&!clash
 hudHidden(clashBanner,!playing||(!clash&&!nearby))
 let balance=''
 if(!clashBanner.hidden){
 const counts=crews.map((c,i)=>rivals.filter(h=>h.active&&h.team===i).length)
 balance=crews.map((c,i)=>'<span style="color:'+c.ink+'">'+c.name+' '+counts[i]+'</span>').join('　/　')
 }
 if(nearby){
 $('gps').hidden=true
 hudHTML(clashBanner,zoneNear.owner>=0?crews[zoneNear.owner].name+' 暂占 · '+Math.ceil(zoneNear.regroup)+'s 后再集结':balance)
 }
 if(clash&&playing){
 $('tag').textContent='街区风云　/　争夺中';$('task').textContent=clash.z.name;$('desc').textContent='令两派撤离　·　奖金 '+dollars(clash.z.reward);$('count').textContent=''
 hudHTML(clashBanner,clash.left?balance+'　<small>X 撤出</small>':'冲突结束　·　街区恢复平静')
 $('hint').textContent='';$('gps').hidden=true;marker.visible=false
 }else if(playing&&!runGame&&!job&&!mission&&zoneNear)$('hint').textContent='X　'+(zoneNear.owner>=0?crews[zoneNear.owner].name+'占领　'+Math.ceil(zoneNear.regroup)+'s':'介入冲突')+' · '+zoneNear.name+'　'+dollars(zoneNear.reward)
 let usedTags=[]
 for(let h of rivals){
 if(!playing||!h.active||dist(h,player)>(h.state==='日常'&&!clash&&!op?armed()?20:10:38) ){hudHidden(h.tag,true);continue}
 tagVec.set(h.x,2.62,h.z).project(camera)
 hudHidden(h.tag,tagVec.z>1||tagVec.z<0||abs(tagVec.x)>.93||abs(tagVec.y)>.84||!clearSight(camera.position,h))
 if(!h.tag.hidden){
 let x=(tagVec.x+1)*innerWidth/2,y=(1-tagVec.y)*innerHeight/2,ht=max(23,innerHeight*.036)
 for(let j=0;j<10&&usedTags.some(o=>abs(o.x-x)<ht*2.45&&abs(o.y-y)<ht);j++)y-=ht
 if(y<innerHeight*.14){h.tag.hidden=true;continue}
 usedTags.push({x,y});h.tag.style.left=x+'px';h.tag.style.top=y+'px';h.bar.style.width=100*h.hp/h.max+'%';hudText(h.stateTag,h.windup>0?'准备攻击':h.state||'日常')
 }
 }
 if(op)missionHUD()
 $('vignette').style.boxShadow=hitFlash>0?'inset 0 0 6vw rgba(255,46,81,'+hitFlash*1.73+')':''
}
function conflictMap(c,dot,large){
 for(let z of zones){
 c.beginPath();c.arc(z.x,z.z,21,0,TAU);c.fillStyle=z.safe?'#25ffbe26':'#ff356632';c.fill()
 dot(z,z.safe?'#6fffe4':z.regroup>0&&z.owner>=0?crews[z.owner].ink:'#ff596a',large?10:6,z.safe?'✓':'ϟ')
 }
 dot(clinic,'#79ffba',large?10:6,'+')
 if(op)dot(op.dest||op.at,'#ffdb56',7,'◆')
 for(let h of rivals)if(h.active&&dist(h,player)<38&&clearSight(player,h))dot(h,crews[h.team].ink,large?3:2.8)
}


const citizens=[...walkers,...friends]
let pendingAlarm=null,alarmCooldown=0
for(let h of citizens){h.max=h.hp=6;h.civil=true;h.spawn={x:h.x,z:h.z,a:h.a};h.down=h.bump=h.flash=0}
function respawnTick(h,dt){
 h.bump=max(0,h.bump-dt)
 if(h.down>0){
 h.down-=dt;let t=clamp((h.waitDown-h.down)/.42)
 h.root.visible=dist(h,player)<57&&h.down>h.waitDown-4
 h.g.rotation.z=1.53*t;h.g.position.y=t*.19
 if(h.name&&h.down<.04&&dist(h,player)<40)toast(h.name+' 已返回，可以交谈',1.6)
 if(h.down<=0){
 if(nearSlowCar(h.spawn.x,h.spawn.z,.36)||!car&&dist(hero,h.spawn)<.73){h.down=.45;return true}
 h.down=0;h.returnPoint=null;h.alarmed=0;Object.assign(h,h.spawn);h.g.rotation.z=0;h.g.position.y=0;h.hp=h.max;h.flee=0;h.bump=2;h.wait=0;h.root.visible=false
 }
 return true
 }
 h.flash=max(0,h.flash-dt);h.g.rotation.z=h.flash*.82
 return false
}
function citizenEvent(h,dmg,caused=true){
 if(h.down||!h.hp)return
 h.hp=max(0,h.hp-dmg);h.flash=.21
 if(!h.hp){
 h.down=h.waitDown=h.name?24:33
 if(talkNear===h)talkNear=null
 if(h.tag)h.tag.hidden=true
 if(job?.npc===h){job=null;waypoint=null}
 }
 let increased=false
 if(caused&&quietLeft62<=0&&(alarmCooldown<=0||!h.hp)){
  increased=wanted(!h.hp?2:1,!h.hp?'致人倒地':'伤害行人');alarmCooldown=3
 }
 if(!h.hp&&(caused||h.name))toast(h.name?h.name+' 已倒下　·　24 秒后返回':increased?'路人倒下　·　通缉升级':'路人倒下',2.3)
 pendingAlarm={x:h.x,z:h.z}
}
function carContact(h){
 if(h.bump>0)return
 for(let v of (h.civil&&inPeople6?trafficNear6(h.x,h.z):cars)){
 if(v.mode==='off'||v.y>1.18||abs(v.v)<4||abs(h.x-v.x)>3||abs(h.z-v.z)>3)continue
 let dx=h.x-v.x,dz=h.z-v.z
 if(!carBoxes(v).some(b=>circleBox(h.x,h.z,.22,b)))continue
 h.bump=.94
 let dmg=abs(v.v)>9?30:3
 if(h.civil)citizenEvent(h,dmg,v===car)
 else if(h.active){
 if(!h.policeOfficer&&v===car&&!activeRivals()&&zoneActors&&zoneNear)startClash(zoneActors)
 if(h.policeOfficer)policeHit(h,dmg,v===car);else rivalHit(h,dmg)
 }
 if(dmg===3&&h.hp>0){v.v=0;v.side=0;v.braking=true}
 if(v===car)tone(101,.12,.16)
 return
 }
}


const operations=[
 {title:'护送 · 海岸夜班',desc:'绯潮帮截住了电台的转播车。护送车辆沿沙滩北行，清除沿途两次拦截。',pay:960,limit:105},
 {title:'防守 · 不停播',desc:'紫电社要让夏日音乐节停播。守住广场的广播终端，撑过三波干扰。',pay:1320,limit:100},
 {title:'营救 · 西港来信',desc:'记者被困在西港。先解除封锁，再接上记者，带她返回南侧安全区。',pay:1590,limit:120}
]
data.ops??=[0,0,0]
let op=null
const propCar=makeCar(2,0xf9d052),reporter=human(false,3),relay=group()
reporter.root.visible=relay.visible=false
box(relay,0x202337,0,1.3,0,1.6,2.6,1.4)
for(let i=0;i<5;i++)box(relay,glow(i%2?0xff94f3:0x57ffe4),0,.65+i*.32,.73,1.28,.091,.12)
cyl(relay,chrome,0,3,0,.061,2)
halo(relay,0xff528c,0,4,0,1.6)
const objectivePin=markerArt(group(),0xffcf56,2.6);objectivePin.p.visible=false
function opsBoard(){
 before='play';screen('ops')
 panel.innerHTML='<h2>特别行动<small>LIVE　/　03</small></h2><p>选择后直接前往现场。限时内保护目标，按 X 放弃。失败可以免费重试。</p>'+operations.map((o,i)=>'<button class="venue opCard" id="op'+i+'"><div><strong>'+o.title+'</strong><small>'+o.desc+'</small><small>'+o.limit+' 秒　·　完成 '+data.ops[i]+' 次</small></div><b>'+dollars(o.pay)+' ↗</b></button>').join('')+btn('back','返回街区列表','V')
 bind({back:districtsPanel})
 operations.forEach((_,i)=>$('op'+i).onclick=()=>deploy(i))
}
function saveAttempt(msg){
 if(!op)return
 let start=prefs.level===2?null:op.checkpoint
 return {i:op.i,start,msg,label:start?.label||'行动起点'}
}
function retryPanel(ticket){
 panel.innerHTML+='<p>行动失败　·　'+ticket.msg+'<br>'+operations[ticket.i].title+'　/　'+ticket.label+'</p>'+btn('retry','从'+ticket.label+'重试','R',true)
 $('retry').onclick=()=>deploy(ticket.i,ticket.start,true)
}
function deploy(i,resume=null,retry=false){
 if(isWet()||mission||job||clash||runGame||heat){screen('play');toast('请先结束当前活动或脱离追逐');return}
 let z=zones[i],m=operations[i];zoneActors=z;z.safe=0;z.owner=-1;z.regroup=0
 Object.assign(reporter,{hp:6,max:6,civil:true,down:0,bump:0})
 op={i,z,m,hp:resume?.hp||100,time:resume?.time||m.limit,wave:resume?.wave||0,stage:'fight',at:{x:z.x,z:resume?.z??z.z},brief:'',progress:resume?.progress||0,checkpoint:resume,repairReady:i===1&&prefs.level<2&&!resume?.used,repair:0}
 if(car){car.mode='park';car.v=car.side=0;car=null;player=hero;hero.root.visible=true}
 resetCover()
 let loc=op.at,px=loc.x,pz=loc.z+(resume?.pickup?4:14)
 for(let d=0;d<35;d++){
 let x=loc.x+(d%2?1:-1)*Math.ceil(d/2)*.88
 if(!collider(x,pz,.42)&&cars.every(c=>c.mode==='off'||dist(c,{x,z:pz})>3)){px=x;break}
 }
 Object.assign(hero,{x:px,z:pz,a:0,y:0,vy:0})
 near=talkNear=null;animateHuman(hero,0,0)
 camYaw=0;orbit=0;camMode=0;tilt=.21;waypoint=null
 if(equipped<0)equip(prefs.preferred)
 aim.pitch=-.021;aim.kick=0;aim.flinch=0;aim.drawing=0
 reloading=0;skillCD=0;grace=retry?5:2
 ammo=powers.map((p,i)=>capacity(i))
 clash={z,left:0,time:0,rest:battleDirector.rest()}
 if(retry){data.life=100;save()}
 op.supply=[2,1,0][prefs.level]
 if(resume?.pickup){clearRivals();op.stage='pickup';op.brief='靠近记者，按 E 接应'}
 else opWave()
 screen('play');toast(retry?'已返回'+(resume?.label||'行动起点')+'　·　5 秒保护':m.desc,2.6);follow(.01)
}
function opWave(){
 clearRivals()
 if(op.wave&&(prefs.level===0||prefs.level===1&&op.wave===1)){
 op.checkpoint={wave:op.wave,z:op.at.z,progress:op.progress,hp:max(45,op.hp),time:max(42,op.time),used:!op.repairReady,label:'第 '+(op.wave+1)+' 波'}
 }
 op.wave++;op.stage='fight';clash.done=0;clash.turn=0
 let count=op.i===2?6:2+op.wave,point=op.at
 for(let k=0;k<count;k++){
 let x=point.x+(k%2?1:-1)*(4.9+k*.78),z=point.z+floor(k/2)*3-6-op.wave*.55
 if(hypot(x-player.x,z-player.z)<6)z-=7
 placeRival(rivals[k],x,z,6,k)
 }
 clash.left=rivals.filter(h=>h.active).length
 op.brief=['保护转播车　·　射击光球可拦截','保护终端　·　射击光球可拦截','解除封锁，避免误伤记者'][op.i];tone(575,.25)
}
function finishOp(pass,msg=''){
 let ticket=msg&&op&&saveAttempt(msg),{i,m}=op;op=null;relay.visible=propCar.root.visible=reporter.root.visible=objectivePin.p.visible=false
 endClash(false);waypoint=null
 if(pass){grantCube6();prefs.failures=0;data.cash+=m.pay;data.ops[i]++;save();fanfare();toast(m.title+'　完成　+ '+dollars(m.pay),4)}
 else if(ticket){
 prefs.failures=min(10,prefs.failures+1);save();tone(106,.3);before='play';screen('failed')
 panel.innerHTML='<h2>特别行动<small>'+diffNames[prefs.level]+'</small></h2><p>'+({'行动超时':'下次留意左上方的倒计时，清场后及时跟进目标。','保护目标失守':'试试中距离连发武器。射击光球可拦截，休闲或标准防守时靠近终端按住 E 可抢修一次。','超出行动范围':'保持在目标周围 65 米内行动。','记者受伤，行动中断':'射击前先确认目标，记者也会受到伤害。'}[msg]||'')+'</p>'+btn('back','结束行动','Esc')
 bind({back});retryPanel(ticket)
 }else toast('已撤出特别行动　·　V 可重试',2)
}
function operationStep(dt){
 let o=op,p=o.at
 if((o.time-=dt)<=0)return finishOp(false,'行动超时')
 if(dist(player,p)>65)return finishOp(false,'超出行动范围')
 if(o.i===2&&o.stage!=='escape'){
 reporter.x=p.x;reporter.z=p.z;reporter.bump=max(0,reporter.bump-dt);carContact(reporter)
 if(reporter.down)return finishOp(false,'记者受伤，行动中断')
 }
 if(o.stage==='fight'){
 if(o.repairReady&&o.hp>0&&o.hp<100&&dist(player,p)<4.6&&!car&&held('KeyE')&&!held('Fire','KeyK')&&aim.buffer<=0&&!aim.dial&&reloading<=0&&fireFlash<=0){
 o.repair+=dt
 if(o.repair>=1.35){
 let gain=min(100-o.hp,prefs.level===0?40:30)
 o.hp+=gain;o.repair=0;o.repairReady=false
 if(o.checkpoint)o.checkpoint.used=true
 toast('应急抢修　·　终端 ＋'+gain+'%',1.8);battleSound('heal',player)
 }
 }else o.repair=0
 o.flash=max(0,(o.flash||0)-dt)
 if(o.hp<=0)return finishOp(false,'保护目标失守')
 if(!clash.left&&clash.done===0&&o.i===1&&o.wave<3){
 let repaired=min(100-o.hp,[14,5,0][prefs.level])
 if(repaired>0){o.hp+=repaired;o.brief='终端修复 ＋'+repaired+'%　·　准备下一波'}
 }
 if(!clash.left&&clash.done===0&&o.supply>0&&data.life<100){data.life=min(100,data.life+25);o.supply--;toast('战地补给　·　恢复至 '+Math.ceil(data.life)+' HP',1.5)}
 if(!clash.left&&(clash.done+=dt)>clash.rest){
 if(o.i===1){if(o.wave>=3)return finishOp(true);opWave();toast('下一波已到达');return}
 if(o.i===2&&prefs.level<2)o.checkpoint={wave:o.wave,z:o.at.z,progress:0,hp:100,time:max(50,o.time),pickup:true,label:'接应点'}
 o.stage=o.i===0?'escort':'pickup';o.brief=o.i===0?'跟随转播车 · 保持 26 m 内':'靠近记者，按 E 接应'
 }
 }else if(o.stage==='escort'){
 if(dist(player,p)<26){p.z-=dt*4.15;o.progress=o.z.z-p.z}
 if(o.wave===1&&o.progress>=29)opWave()
 if(o.progress>=63)return finishOp(true)
 }else if(o.stage==='escape'){
 p.x=player.x;p.z=player.z
 if(dist(player,o.dest)<6)return finishOp(true)
 }
}
function missionHUD(){
 let o=op,playing=mode==='play'
 relay.visible=playing&&o.i===1;propCar.root.visible=playing&&o.i===0;reporter.root.visible=playing&&o.i===2&&(o.stage!=='escape'||!car)
 let p=o.at
 relay.position.set(p.x,0,p.z);propCar.root.position.set(p.x,0,p.z)
 reporter.x=p.x+(o.stage==='escape'?1.4:0);reporter.z=p.z;reporter.a=o.stage==='escape'?hero.a:PI
 animateHuman(reporter,0,0)
 let t=o.dest||p;objectivePin.p.visible=playing;objectivePin.p.position.set(t.x,0,t.z);objectivePin.pin.rotation.y=elapsed
 $('tag').textContent='特别行动　/　'+Math.ceil(o.time)+' 秒'
 $('task').textContent=o.m.title;$('desc').textContent=o.brief
 $('count').textContent=(o.flash>0?'⚠ 受到干扰　':'')+'目标 '+Math.ceil(o.hp)+'%　·　'+(o.stage==='fight'?'第 '+o.wave+' 波':round(dist(player,t))+' m')
 if(o.repairReady&&o.hp<100&&o.stage==='fight'){
 $('desc').textContent='射击光球拦截　·　靠近终端可抢修一次'
 if(dist(player,p)<4.6&&!car)$('hint').textContent=o.repair?'抢修中　'+round(100*o.repair/1.35)+'%':'停火并按住 E　抢修终端'
 }
 if(o.stage==='fight'&&!clash.left)clashBanner.innerHTML='区域安全　·　'+Math.ceil(clash.rest-clash.done)+' 秒后继续'
 if(o.stage!=='fight')clashBanner.innerHTML=o.brief+'　<small>X 退出</small>'
 if(o.stage==='escape'||o.stage==='escort'||o.stage==='pickup'){
 let ang=atan2(t.x-player.x,player.z-t.z)-camYaw-orbit
 $('hint').innerHTML='<span style="display:inline-block;transform:rotate('+ang+'rad)">↑</span>　'+round(dist(player,t))+' m　'+(o.stage==='escape'?'返回安全区':o.stage==='pickup'?'接应记者':'跟随转播车')
 }
}
function meetReporter(){
 if(op.stage==='pickup'&&dist(player,op.at)<6){
 op.stage='escape';op.dest={x:-131,z:201,name:'南侧安全区'};op.brief='护送记者至南侧安全区';toast('接应成功　·　跟随金色标记',2.2)
 }else toast(op.brief,1.6)
}

data.owned??=['p0','c0','skin0']
data.skin??=0
data.armor??=0
const owned=id=>data.owned.includes(id)
if(!owned('c0'))data.owned.push('c0')
const outfit=hero.outfit
const clothes=[0x0eb5a4,0xdf3b65,0x242044,0xffbc37]
outfit.color.set(clothes[data.skin])
const garageCars=[home]
let category=0
const products=[
 powers.map((p,i)=>['p'+i,p[0],[0,650,930,820,1550][i],p[5]+' · '+p[2]+' 发　/　按 '+(i+1)]),
 specs.map((s,i)=>['c'+i,s.name,[0,750,1250,3100][i],round(s.top*3.6)+' km/h　·　永久持有']),
 ['海风青','珊瑚红','午夜紫','向阳黄'].map((s,i)=>['skin'+i,s,[0,135,185,230][i],'外套 · 永久持有']),
 [['vest','街区防护',125,'防护值补至 100，抵消后续伤害'],['med','医疗补给',75,'恢复至 100 生命值'],['kit','随身急救包',50,'Q 使用 · 恢复 40 生命，最多携带 3 个'],['care','呼叫修车师傅',180,'上门约 8 秒，检修 6 秒 · 驾车进店 $80，步行 $100']]
]
function deliverCar(i){
 if(!specs[i]||!owned('c'+i)||serviceBusy(garageCars[i]))return false
 if(typeof canDeliverOwned6==='function'&&!canDeliverOwned6(i))return false
 if(car&&garageCars[i]===car||garageCars[i]?.wreck||garageCars[i]?.burning>0)return false
 if(!mainland(player.x,player.z)||vessel||isWet()||race||op||clash||heat||job||mission||runGame)return false
 if(car&&(car.wreck||car.burning>0||car.y>.12||car.vy||hypot(car.v,car.side)>2))return false
 let a=camYaw,where=null
 parking:for(let r of [5.75,7.5])for(let k=0;k<16;k++){
 let x=player.x+sin(a+k*PI/8)*r,z=player.z-cos(a+k*PI/8)*r
 if(mainland(x,z)&&!collider(x,z,2.85)&&!anyStanding(x,z,2.8,h=>dist(h,{x,z})<2.8)&&cars.every(c=>c.mode==='off'||dist({x,z},c)>5)){where={x,z};break parking}}
 if(!where)return false
 if(car)car.mode='park'
 let v=garageCars[i]
 if(!v){v=garageCars[i]=spawn(i,paints[data.tuning[i].paint],where.x,where.z,a);restoreWear(v,i)}
 Object.assign(v,where,{a,mode:'player',v:0,y:0,vy:0,side:0,steer:0})
 v.paint.color.set(v.color=paints[data.tuning[i].paint]);car=player=v;hero.root.visible=false;near=null;orbit=0;v.root.visible=true;syncCar(v,0)
 if(typeof collectReplacement6==='function')collectReplacement6(i)
 return true
}
function shop(note=''){
 screen('store');if(category===1)panel.className='wide dealer'
 panel.innerHTML='<h2>湾岸商店<small>'+dollars(data.cash)+'</small></h2><div class="tabs">'+['武器','车辆','服装','补给'].map((s,i)=>'<button id="cat'+i+'" class="'+(category===i?'primary':'')+'">'+s+'</button>').join('')+'</div><div id="shelf"></div><p id="receipt" role="status"></p>'+btn('back','离开商店','P',true)
 $('receipt').textContent=note||['永久解锁，G 挑战可免费体验全部装备。','购车后可免费召回。可在手机查看车况和办理理赔。','更换步行角色的外套，退出后自动保存。','当前防护 '+data.armor+' / 100　·　急救包 '+prefs.kits+' / 3'][category]
 for(let i=0;i<products.length;i++)$('cat'+i).onclick=()=>{category=i;shop()}
 products[category].forEach(([id,name,price,detail],i)=>{
 let active=category===0?equipped===i:category===1?!!car&&car===garageCars[i]:category===2?data.skin===i:id==='kit'?prefs.kits>=3:id==='vest'?data.armor>=100:id==='med'?data.life>=100:!serviceTarget()||!!serviceOrder
 let label=active?(category===3?(id==='care'?(serviceOrder?'已派单':'暂无受损车辆'):'已满'):'使用中'):owned(id)?['装备','召回','穿上'][category]:dollars(price)
 let b=document.createElement('button');b.id='buy'+i;b.className='venue';b.disabled=active
 b.innerHTML='<span class="icon" style="background:#'+hex((category===2?clothes[i]:category===0?powers[i][1]:paints[i])).getHexString()+'"></span><div><strong>'+name+'</strong><small>'+detail+'</small></div><b>'+label+'</b>'
 if(category===1){
 const insured=typeof insuredSlot6==='function'?insuredSlot6(i):null
 if(insured&&insured.state!=='ready'){label=insured.state==='claim'?'理赔处理中':'手机查看保险';b.disabled=true}
 else if(insured?.state==='ready')label='领取替换车'
 b.classList.add('vehicleRow')
 b.innerHTML='<div><strong>'+name+'</strong><small>'+specs[i].trait+(data.wear?.[i]?.hp===0?' · 抛锚':'')+'</small></div>'+statGrid(i)+'<b>'+label+'</b>'
 }
 $('shelf').appendChild(b)
 b.onclick=()=>{
 let pay=owned(id)?0:price
 if(data.cash<pay)return shop('余额不足，还差 '+dollars(pay-data.cash)+'。')
 if(id==='care'){screen('play');callGarage();return}
 if(category===1&&owned(id)){
 if(!deliverCar(i))return shop('无法召回，请结束任务、脱离追逐并在空旷处停车。')
 screen('play');toast(name+(car.hp?' 已送达':' 已送达 · 车辆抛锚，按 N 叫修'));return
 }
 data.cash-=pay
 if(category!==3&&!owned(id))data.owned.push(id)
 if(category===0)equip(i)
 if(category===2){outfit.color.set(clothes[i]);data.skin=i}
 if(id==='vest')data.armor=100
 if(id==='kit')prefs.kits++
 if(id==='med')data.life=100
 
 if(pay&&typeof ledger6==='function')ledger6((category===1?'购入车辆 · ':'湾岸商店 · ')+name)
 save();tone(663,.2);shop(name+(pay?'　− '+dollars(pay):'　已切换')+(category===1?'　·　再次点击召回':''))
 }
 })
 $('back').onclick=()=>screen('play')
 if(typeof addCubeStore6==='function')addCubeStore6()
}
function marketKey(){
 if(mode==='store')screen('play')
 else if(mode==='play'||mode==='pause'){if(runGame||clash){toast('请先结束当前挑战');return}shop()}
}

let panic=null,panicDelay=0,reportTime=0,gunReport=null
const dispatch=document.createElement('div');dispatch.id='dispatch';$('hud').appendChild(dispatch)
function disturbance(where,police=false,reason='街头开枪'){
 panic={x:where.x,z:where.z,left:5.5}
 if(police&&quietLeft62<=0&&panicDelay<=0){
 if(invisible6()){
  // The audible event has a fixed approximate origin. It never grants a sighting.
  if(heat&&cops.some(c=>c.mode==='cop'&&dist(c,where)<74)){
   lawSearch={x:round(where.x/14)*14,z:round(where.z/14)*14,radius:26}
  }
  panicDelay=.8
 }else{
 panicDelay=6.5
 let witness=citizens.some(h=>h.root.visible&&!h.down&&dist(h,where)<32&&clearSight(h,where))
 if(!heat){
  if(!(typeof invisible6==='function'&&invisible6())){reportTime=witness?1.25:2.6;gunReport={x:where.x,z:where.z,a:where.a,vehicle:car,witness,reason};tone(420,.12)}
 }else wanted(1,reason,where)
 }
 }
 for(let h of citizens)if(!h.down&&dist(h,where)<30){
 h.alarmed=4.4+1.3*sin(h.id);h.avoid={x:where.x,z:where.z}
 if(h.name&&!h.returnPoint)h.returnPoint={x:h.x,z:h.z}
 }
}
function evadeCrowd(h,dt){
 let back=h.returnPoint
 if(!(h.alarmed>0)&&!back)return false
 h.root.visible=dist(player,h)<66
 let a,s
 if(h.alarmed>0){
 h.alarmed-=dt
 a=atan2(h.x-h.avoid.x,h.avoid.z-h.z);s=dist(h,h.avoid)>25?0:5.2
 if(h.name&&dist(h,back)>9)s=0
 }else{
 a=atan2(back.x-h.x,h.z-back.z);s=2.3
 if(dist(h,back)<.35||((h.returnTime=(h.returnTime||0)+dt)>7)){
 if(nearSlowCar(back.x,back.z,.36)||!car&&dist(hero,back)<.78){
  h.returnTime=0;animateHuman(h,0,dt);carContact(h);return true
 }
 h.x=back.x;h.z=back.z;h.returnTime=0;h.returnPoint=null;return false
 }}
 if(s){let r=h.pedRadius??.34,blocked=collisionMove(h,sin(a)*s*dt,-cos(a)*s*dt,r)
 if(h.pedRadius)h.pathTime=0
 if(blocked){a+=1.4;collisionMove(h,sin(a)*s*dt,-cos(a)*s*dt,r)}}
 h.root.rotation.y=-a;animateHuman(h,s,dt);h.root.rotation.y=-a
 if(!s)gesture(h,.95)
 carContact(h);return true
}
function cityResponse(dt){
 panicDelay=max(0,panicDelay-dt)
 if(reportTime>0&&(reportTime-=dt)<=0){
  const report=gunReport
  reportTime=0;gunReport=null
  if(report&&!heat&&!runGame&&!clash)wanted(1,report.reason||'街头开枪',report)
 }
 if(pendingAlarm){disturbance(pendingAlarm);pendingAlarm=null}
 if(panic&&(panic.left-=dt)<=0)panic=null
}
function dispatchUI(){
 if(quietLeft62>0){
  const s=Math.ceil(quietLeft62/1000)
  if(dispatch.hidden)dispatch.hidden=false
  if(!dispatch.classList.contains('quiet62'))dispatch.classList.add('quiet62')
  hudText(dispatch,'免通缉　'+floor(s/60)+':'+String(s%60).padStart(2,'0'));return
 }
 if(dispatch.classList.contains('quiet62'))dispatch.classList.remove('quiet62')
 const hidden=!heat&&!gunReport
 if(dispatch.hidden!==hidden)dispatch.hidden=hidden
 if(hidden){if(dispatch.textContent)dispatch.textContent='';return}
 let label
 if(heat){
  const info=searching?'搜索最后目击地点':pursuitGap===Infinity?'警力正在赶来':'最近警力 '+round(pursuitGap)+' m'
  label=charge+'　·　'+info
 }else label=gunReport.witness?'目击者正在报警':gunReport.reason==='街头纵火'?'正在调查火情':'正在调查枪声'
 if(dispatch.textContent!==label)dispatch.textContent=label
}


data.life??=100;data.visits??=0
let grace=0,recovery=7
const clinic={x:10.2,z:-42,name:'星光医院'},med=group(scene,13,0,-42)
prop('clinic',13,-42,1,5.5,3.02)
box(med,0x173747,0,1.52,0,1,3,5.5)
for(let f of [0,1])box(med,glow(0x4effc8),-.56,2,0,.09,f?.45:1.68,f?1.68:.45)
sign(med,'HOSPITAL',-.63,3.81,0,5,1.04,-PI/2,'#84ffed')
let careRing=markerArt(group(scene,clinic.x,0,clinic.z),0x68ffbd,2.1);careRing.pin.visible=false
let vitals=document.createElement('div');vitals.id='vitals';$('hud').appendChild(vitals)
let lifeLast6=-1,armorLast6=-1
function lifeHUD(){
 if(lifeLast6!==Math.ceil(data.life)||armorLast6!==data.armor){lifeLast6=Math.ceil(data.life);armorLast6=data.armor
 vitals.innerHTML='<div><span>＋ '+Math.ceil(data.life)+'</span><b>防护 '+data.armor+'</b></div><i><b style="width:'+data.life+'%;background:'+(data.life<30?'#ff516b':'#60ffbc')+'"></b></i>'
 if(data.life<30)vitals.classList.add('low');else vitals.classList.remove('low')
 }
 if(!clash&&!runGame&&dist(player,clinic)<5)$('hint').textContent='E　星光医院 · '+(data.life>=100?'健康':'治疗 $40')
}
function heal(){
 if(data.life>=100)return toast('生命值已满')
 if(data.cash<40)return toast('资金不足，离开危险后可自然恢复至 60')
 data.cash-=40;data.life=100;save();toast('星光医院　·　恢复至 100　− $40');tone(620,.3)
}
function useKit(){
 if(!prefs.kits)return toast('没有急救包　·　P 商店可购买')
 if(runGame||data.life>=100)return toast('当前无需治疗')
 let gain=min(40,100-data.life);data.life+=gain;prefs.kits--;save()
 toast('急救包　＋ '+Math.ceil(gain)+' HP　·　剩余 '+prefs.kits,1.6);battleSound('heal',player)
}
function harm(amount,fall=false,source=null){
 if((!fall&&(grace>0||runGame))||amount<=0||mode!=='play')return
 let block=fall?0:min(data.armor,amount);data.armor-=block;amount-=block
 if(block&&data.armor===0){toast('防护已破　·　Q 急救',1.2);battleSound('armor',player)}
 aim.flinch=1;aim.from=source?atan2(source.x-player.x,player.z-source.z):camYaw
 aim.injury=source?1:0;battleSound('hurt',source||player)
 data.life=max(0,data.life-amount);hitFlash=.36;recovery=7;grace=.45
 if(data.life>0)return
 if(source?.policeOfficer){data.life=1;arrest();return}
 if(op)prefs.failures=min(10,prefs.failures+1)
 let ticket=op&&saveAttempt('生命耗尽'),reason=fall?'高速下车受伤':source?.wreck?'遭遇车辆爆炸':source?.burning||source?.burn!=null||source?.source?'遭受火焰灼伤':source&&!source.tyres?'遭到街区成员攻击':'遭遇车辆撞击'
 stopService();resetSwimmer();let fee=ticket?0:min(150,data.cash)
 if(runGame)endGame(false)
 if(op)finishOp(false);else if(clash){prefs.failures++;endClash(false)}
 mission=job=waypoint=null
 if(car){car.v=car.side=0;car.mode='park';car=null}
 panic=pendingAlarm=null;equip(-1);drift=airTime=0
 Object.assign(hero,{x:clinic.x,z:clinic.z,y:0,vy:0,a:-PI/2})
 hero.root.visible=true;player=hero;near=talkNear=null
 fireVictims.delete(hero)
 lawHospitalRespawn()
 camYaw=hero.a;tilt=.21;orbit=0;camMode=0;animateHuman(hero,0,0);follow(.04)
 data.life=100;data.armor=0;data.cash-=fee;data.visits++;save();grace=5
 screen('hospital');before='play'
 const wantedNotice=heat?'通缉仍为 '+heat+' 星。':''
 panel.innerHTML='<h2>星光医院<small>RECOVERY</small></h2><p>'+reason+'，已获救。当前行动已中止。'+wantedNotice+'<br>生命恢复至 100，出院后有 5 秒保护时间。</p><p>急救费　− '+dollars(fee)+'　·　余额 '+dollars(data.cash)+'</p><p>按 P 可召回名下的车辆。医院门口按 E 治疗。</p>'+btn('back','出院','Enter',true)
 bind({back});tone(180,.3)
 if(ticket)retryPanel(ticket)
}
function lifeStep(dt){
 grace-=dt;recovery-=dt
 if(recovery<0&&!runGame&&!heat&&data.life<60)data.life=min(60,data.life+dt*[6,4,3][prefs.level])
 if(!car&&grace<=0&&hero.y<.95){
 for(let v of cars)if(v.mode!=='off'&&abs(v.v)>6&&dist(v,hero)<1.73){harm(20,false,v);grace=max(grace,1.8);break}
 }
}

const sights=[
 ['南岬灯塔','海浪下的条纹塔',312,242,348,12,303,31],
 ['海湾之眼','摩天轮与天际线',304,-63,302,20,-112,54],
 ['回声舞台','公园深处的灯牌',111,-97,110,4.2,-111,55],
 ['西港巨臂','码头的橙色起重机',-276,71,-320,16,40,48]
].map(([name,note,x,z,tx,ty,tz,fov],id)=>{
 let flag=markerArt(group(scene,x,0,z),0xffb668,2.6)
 flag.pin.visible=false
 let board=sign(flag.p,'PHOTO   /   0'+(id+1),0,2.7,0,3.1,.72,0,'#ffda86')
 board.material.side=T.DoubleSide
 return {name,note,x,z,tx,ty,tz,fov,id,flag,board}
})
data.album??={}
let lens=null
const photoFree=()=>!race&&!mission&&!job&&!runGame&&!clash&&!heat&&!op&&!pendingAlarm
function sightNear(){return sights.find(s=>dist(s,player)<4.6)}
function photoHUD(){
 for(let s of sights){
 s.flag.p.visible=!race&&mode==='play'&&dist(s,player)<125&&!clash&&!runGame
 s.board.quaternion.copy(camera.quaternion)
 s.flag.m.color.set(data.album[s.id]?0x6affdf:0xffbf61)
 }
 if(mode!=='play'||!photoFree())return
 const s=sightNear()
 if(s)$('hint').textContent=car?'F　下车拍照 · '+s.name:'E　取景 · '+s.name+(data.album[s.id]?'　✓':'　+$180')
}
function album(){
 if(mode==='album')return back()
 if(!['play','pause','map'].includes(mode))return
 if(mode!=='map')before=mode
 screen('album');panel.className='wide'
 panel.innerHTML='<h2>海湾摄影册<small>POSTCARDS　/　'+Object.keys(data.album).length+' OF 4</small></h2><p>选择地点导航，到橙色标记处下车，按 E 取景。首次拍摄每处 $180，集齐另得 $800。重拍会替换旧照片。</p><div class="prints">'+sights.map(s=>{
 let pic=data.album[s.id]
 return '<article><div class="print" id="pic'+s.id+'"><b>0'+(s.id+1)+'</b></div><h3>'+s.name+'</h3><small>'+s.note+'</small>'+btn('loc'+s.id,'导航',round(dist(s,player))+' m')+(pic?'<a id="down'+s.id+'" download="SunsetBay-0'+(s.id+1)+'.jpg">保存照片 ↓</a>':'<small>等待拍摄</small>')+'</article>'
 }).join('')+'</div>'+btn('back','返回','L',true)
 for(let s of sights){
 let pic=data.album[s.id]
 if(typeof pic==='string'&&pic.startsWith('data:image/jpeg;base64,')){
 let im=new Image();im.src=pic;$('pic'+s.id).replaceChildren(im);$('down'+s.id).href=pic
 }
 $('loc'+s.id).onclick=()=>{if(!photoFree()){toast('请先结束当前行动或追逐');screen('play');return}
 waypoint={name:'取景 · '+s.name,x:s.x,z:s.z,photo:true};screen('play')}
 }
 bind({back})
}
function enterLens(s){
 lens={s,yaw:.21,pitch:-.07,fov:s.fov,oldFov:camera.fov}
 screen('lens');$('overlay').classList.add('viewfinder');hero.root.visible=false
 panel.innerHTML='<div class="filmhead">SB　/　0'+(s.id+1)+'　　 '+s.name+'　　 <span id="mm"></span></div><div class="sightbox"></div><div class="filmfoot"><b id="expose"></b><br>WASD 或拖动构图　 滚轮变焦　 Q 对正　 E 拍照　 Esc 离开</div>'
 photoView(0)
}
function leaveLens(){
 camera.fov=lens.oldFov;lens=null;hero.root.visible=true
 $('overlay').classList.remove('viewfinder');before='play';follow(0);screen('play')
}
function photoView(dt){
 let l=lens,s=l.s
 l.yaw=clamp(l.yaw+(+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'))*dt*.74,-1,1)
 l.pitch=clamp(l.pitch+(+held('KeyW','ArrowUp')-held('KeyS','ArrowDown'))*dt*.54,-.6,.6)
 let a=atan2(s.tx-hero.x,hero.z-s.tz)+l.yaw,p=atan2(s.ty-2.45,hypot(s.tx-hero.x,s.tz-hero.z))+l.pitch
 camera.position.set(hero.x,2.45,hero.z)
 camera.lookAt(hero.x+sin(a)*cos(p),2.45+sin(p),hero.z-cos(a)*cos(p))
 camera.fov=l.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld()
 let screenPt=V(s.tx,s.ty,s.tz).project(camera)
 l.good=abs(screenPt.x)<.32&&abs(screenPt.y)<.37
 $('mm').textContent=round(18/Math.tan(rad(l.fov/2)))+' mm'
 $('expose').textContent=l.good?'构图就绪　·　E 拍摄':(screenPt.x<-.32?'向左转　':screenPt.x>.32?'向右转　':'')+(screenPt.y>.37?'向上抬　':screenPt.y<-.37?'向下压　':'')+'·　将地标移到中心'
 panel.classList.toggle('ready',l.good)
}
function snapPhoto(){
 photoView(0)
 if(!lens.good)return
 let id=lens.s.id,first=!data.album[id]
 renderer.render(scene,camera)
 let snap=canvas(840,525,(ctx,w,h)=>{
 let src=$('game'),scale=Math.min(w/src.width,h/src.height)
 ctx.fillStyle='#18152e';ctx.fillRect(0,0,w,h)
 ctx.drawImage(src,(w-src.width*scale)/2,(h-src.height*scale)/2,src.width*scale,src.height*scale)
 ctx.fillStyle='#11132abb';ctx.fillRect(0,h-46,w,46)
 ctx.font='bold 18px Arial,Microsoft YaHei';ctx.fillStyle='#ffdb86';ctx.fillText('SUNSET BAY   /   1987      +      '+lens.s.name,24,h-16)
 ctx.textAlign='right';ctx.fillStyle='#fff';ctx.fillText(pad(hour)+':'+pad((hour%1)*60)+'     0'+(id+1)+' / 04',w-24,h-16)
 })
 data.album[id]=snap.toDataURL('image/jpeg',.86)
 let bonus=first?(Object.keys(data.album).length===4?980:180):0
 data.cash+=bonus
 let saved=true;try{localStorage.setItem(saveKey,JSON.stringify(data))}catch{saved=false}
 leaveLens();fanfare();toast((saved?'已收录':'仅本次游戏保存')+'　'+Object.keys(data.album).length+' / 4　'+(bonus?' + $'+bonus:'已重拍')+'　按 L 查看相册',4)
}
function lensKey(k){
 if(k==='Escape')leaveLens()
 else if(k==='KeyQ')Object.assign(lens,{pitch:0,yaw:0,fov:lens.s.fov})
 else if(k==='KeyE'||k==='Enter')snapPhoto()
 else keys[k]=true
}
addEventListener('wheel',e=>{if(lens)lens.fov=clamp(lens.fov+Math.sign(e.deltaY)*3,20,74)})
addEventListener('pointermove',e=>{if(lens&&e.buttons){lens.yaw+=e.movementX*.003;lens.pitch-=e.movementY*.003}})

data.arrests??=0;data.parole??=false
const prison={x:-44,z:-10.7,name:'海湾监狱'}
const gate=group(scene,prison.x,0,-15.3)
function grating(parent,x,y,z,w,h){
 const g=group(parent,x,y,z)
 for(let i=0;i<=Math.ceil(w/.36);i++)box(g,0x26334b,-w/2+i*w/Math.ceil(w/.36),0,0,.063,h,.085)
 for(let f of [-1,0,1])box(g,0x192337,0,f*h*.45,0,w,.095,.127)
 return g
}
box(gate,0x39466a,0,2,-.7,8.5,4,1.4)
box(gate,0x131933,0,1.7,.17,4.2,3.4,.3)
grating(gate,0,1.73,.4,4.2,3.38)
for(let s of [-1,1]){
 box(gate,0x707997,s*3,2,.28,1.52,4,.89)
 box(gate,glow(0x85f9ff),s*3,3,.76,.22,1.52,.08)
}
box(gate,0x1e2547,0,4.1,.31,8.4,1.42,1.45)
sign(gate,'BAY   PRISON',0,4.08,1.06,7,1.18,0,'#ffd998')
block(-44,-16,8.5,1.4,4)
block(-44,-14.9,4.2,.127,3.38)
for(let s of [-1,1])block(-44+s*3,-15.02,1.52,.89,4)
const jail=group(scene,665,6,0),lot=group(jail),cell=group(jail)
jail.visible=false
const intakeFloor=road.clone(),intakeWall=wallStucco.clone()
intakeFloor.map=road.map.clone();intakeFloor.map.repeat.set(4,3.2)
intakeFloor.normalMap=road.normalMap.clone();intakeFloor.normalMap.repeat.set(4,3.2)
intakeFloor.roughness=.54;intakeFloor.color.set(0xb8c3db)
intakeWall.color.set(0x8e9bab)
box(jail,intakeFloor,0,-.16,0,42,.32,34)
box(jail,intakeWall,0,5,-4.4,35,12,.5)
for(let i=-7;i<=7;i++){
 box(jail,0x20263c,i*2,2.5,-4.07,.08,6,.15)
 box(jail,0x202942,i*2+1,3.4,-4.08,1.66,1.36,.18)
 grating(jail,i*2+1,3.4,-3.96,1.63,1.33)
}
box(jail,0x172645,0,.54,-4,35,1.08,.33)
sign(lot,'SUNSET   BAY     /     STATE   PRISON',.75,2.18,-3.81,8.7,.9,0,'#ffd897')
for(let i=-3;i<=3;i++)box(lot,0xfed490,i*3,.01,-1,.1,.016,5)
const van=makeCar(1,0xf9f9ff,true);lot.add(van.root)
Object.assign(van,{mode:'player',x:-1.28,z:-1.94,a:-1.88});van.root.visible=true
const officers=[human(false,4,'police'),human(false,1,'police')]
for(let h of officers){
 lot.add(h.root)
}
const bars=group(cell,0,0,1.05)
const iron=new T.MeshStandardMaterial({color:0x485969,metalness:.8,roughness:.389}),nickel=new T.MeshStandardMaterial({color:0xb1bec0,metalness:.77,roughness:.27})
const limewash=new T.MeshStandardMaterial({map:texture(canvas(1024,512,(c,w,h)=>{
 for(let i=0;i<12;i++)for(let j=-1;j<12;j++){
  let x=j*96+48*(i%2),y=i*44,t=(i*117+j*89)%17
  c.fillStyle=i<7?'#c0b9a4':'#376466';c.fillRect(x,y,96,44)
  c.fillStyle='rgba(24,29,33,'+(.032+.003*t)+')';c.fillRect(x+1,y+1,95,43)
  c.fillStyle='#0c162633';c.fillRect(x,y,96,1.5);c.fillRect(x,y,1.3,44)
  c.fillStyle='#eee9d533';c.fillRect(x+1,y+2,94,1)
 }
 c.fillStyle='#a47737';c.fillRect(0,295,w,6)
 let wash=c.createLinearGradient(0,0,0,h)
 wash.addColorStop(0,'#0e131655');wash.addColorStop(.43,'#0e131600');wash.addColorStop(.8,'#0e131610');wash.addColorStop(1,'#090c15aa')
 c.fillStyle=wash;c.fillRect(0,0,w,h)
})),roughness:.82,bumpMap:wallStucco.map,bumpScale:.019})
// The rail splits either side of the actor's face, with couplers at the crossbars.
for(let i=-9;i<=9;i++){
 let x=i*.318
 cyl(bars,iron,x,1.625,0,.021,3.25,14)
 for(let y of [.23,1.08,2.28,3.09])cyl(bars,nickel,x,y,0,.028,.082,12)
}
for(let y of [.23,1.08,2.28,3.09]){
 box(bars,iron,0,y,0,5.82,.052,.062)
 box(bars,nickel,0,y+.024,.031,5.82,.005,.009)
}
for(let x of [-2.82,.97,1.1,2.83])box(bars,iron,x,1.56,0,.084,3.2,.106)
box(bars,iron,.936,1.08,.065,.29,.38,.09)
box(bars,nickel,.936,1.08,.117,.245,.31,.015)
for(let y of [.96,1.2])for(let x of [.845,1.023])cyl(bars,iron,x,y,.132,.013,.019,8).rotation.x=PI/2
cyl(bars,iron,.936,1.08,.14,.058,.043,12).rotation.x=PI/2
box(bars,0x0c1422,.936,1.08,.17,.019,.042,.022)
const blockRoom=group(cell)
box(blockRoom,limewash,0,1.49,-2.48,5.75,3,.13)
for(let s of [-1,1]){
 box(blockRoom,limewash,s*2.78,1.49,-.64,.13,3,3.8)
 if(s===1)box(blockRoom,0x343940,0,.092,-2.35,5.5,.18,.07)
 box(blockRoom,iron,s*2.61,1.51,-.7,.072,3.02,3.36)
}
let floorMat=walk.clone();floorMat.map=walk.map.clone();floorMat.map.repeat.set(1.15,1.15);floorMat.color.set(0x96a1a8);floorMat.roughness=.63
box(blockRoom,floorMat,0,-.064,0,5.5,.13,5)
plane(blockRoom,shadowMat,0,.012,.05,1.36,.69)
plane(blockRoom,shadowMat,-1.86,.013,-.84,2.96,3.62)
for(let x of [-2.38,-1.28])for(let z of [-1.96,.11])cyl(blockRoom,iron,x,.985,z,.039,1.97)
for(let y of [.41,1.57]){
 box(blockRoom,iron,-1.83,y,-.92,1.21,.105,2.2)
 box(blockRoom,0x878d88,-1.83,y+.116,-.92,1.142,.129,2.15)
 box(blockRoom,0xdfd7bf,-1.83,y+.22,-1.71,.93,.12,.43)
 box(blockRoom,0x465969,-1.83,y+.20,-.48,1.15,.067,1.23)
 for(let i=0;i<3;i++)box(blockRoom,0xc1a880,-1.83,y+.236,-.18+i*.055,1.14,.012,.021)
}
for(let z of [-1.36,-.85,-.35])cyl(blockRoom,nickel,-1.28,1.75,z,.018,.33)
box(blockRoom,iron,-1.28,1.905,-.85,.034,.043,1.19)
for(let y of [.32,.61,.9,1.19,1.48])box(blockRoom,nickel,-1.82,y,.11,.045,.035,.035).scale.x=.99
box(blockRoom,iron,.855,2.13,-2.29,1.83,.975,.215)
box(blockRoom,glow(0xffdfab),.855,2.13,-2.176,1.68,.81,.062)
for(let x=-3;x<=3;x++)box(blockRoom,iron,.855+x*.21,2.13,-2.11,.044,.91,.052)
for(let y of [1.81,2.17,2.48])box(blockRoom,nickel,.855,y,-2.094,1.74,.038,.055)
box(blockRoom,0x717777,.855,1.625,-2.21,1.97,.094,.412)
let plate=new T.MeshStandardMaterial({map:texture(canvas(512,306,(c,w,h)=>{
 c.fillStyle='#202c35';c.fillRect(0,0,w,h);c.lineWidth=7;c.strokeStyle='#ece6cf';c.strokeRect(13,13,w-26,h-26)
 c.fillStyle='#e7dcc1';c.font='bold 52px Arial';c.textAlign='center';c.fillText('SOUTH   WING',256,76);c.font='900 202px Arial';c.fillText('07',256,257)
}))})
plane(blockRoom,plate,-.655,1.958,-2.399,.463,.305,0)
for(let i=0;i<8;i++)box(blockRoom,0x18232b,2.1,.39+i*.045,-2.385,.72,.024,.087)
for(let i=0;i<3;i++)box(blockRoom,iron,2.51-i*.098,1.5,-2.31,.06,3,.085)
batch(blockRoom);batch(bars)
const shaft=new T.MeshBasicMaterial({color:0xffd096,transparent:true,opacity:.248,depthWrite:false,blending:T.AdditiveBlending,map:spotMap})
plane(cell,shaft,.97,.015,-.73,3.74,4.22)
for(let i=-3;i<=3;i++)plane(cell,shaft,.94+i*.287,.018,-.72,.36,3.73).rotation.set(-PI/2,-.34,0,'YXZ')
let intakeShadow=plane(lot,shadowMat,0,.032,0,1.39,.74)
let sentence=null
function arrest(){
 if(sentence)return
 if(typeof fireCancel==='function')fireCancel()
 stopService();resetSwimmer();data.arrests++;data.booked={hour,stars:heat}
 if(runGame)endGame(false)
 if(clash)endClash(false)
 mission=job=waypoint=null
 if(car){car.v=car.side=0;car.mode='park';car=null}
 player=hero;clearHeat();panic=pendingAlarm=null;near=talkNear=null
 equip(-1);drift=airTime=0;impact=0;keys.Fire=false
 save();beginSentence(false)
}
function beginSentence(resume){
 sentence={t:resume?4.95:0,stage:'film'}
 jail.visible=true;jail.add(hero.root);hero.root.visible=true
 screen('arrest');$('overlay').classList.add('booking')
 panel.innerHTML='<div class="caseNo">SB　 /　'+String(data.arrests).padStart(4,'0')+'　　　 '+'★'.repeat(data.booked.stars)+'</div><div id="filmTitle">被捕</div><div id="filmSub">海湾监狱　 /　 押送中</div>'
 if(!resume){tone(280,.5,.18);tone(175,.75,.22,'triangle',.38)}
}
const releaseOptions=[
 ['保释出狱',200,'保留当前生命，下次追捕起始通缉等级增加 1 星。'],
 ['贿赂狱方',500,'恢复满生命，保留防护，不增加下次警力。']
]
function releaseCost(i){return i===0?min(data.cash,200):releaseOptions[i][1]}
function prisonChoices(){
 sentence.stage='choice';screen('prison');panel.className='verdict'
 panel.innerHTML='<small class="teal">SUNSET BAY　 /　 STATE PRISON</small><h2>海湾监狱</h2><p>入狱第 '+data.arrests+' 次　·　随身现金 '+dollars(data.cash)+'<br>当前委托已中止。选择一种出狱方式。</p>'+releaseOptions.map(([name,price,n],i)=>{
 let cost=releaseCost(i)
 return '<button class="option" id="opt'+i+'" '+(data.cash<cost?'disabled':'')+'><strong>'+(i+1)+'　'+name+'</strong><b>'+dollars(cost)+'</b><small>'+(cost<price?'现金不足 $200，按现有余额保释。':'')+n+(data.cash<cost?'　余额不足':'')+'</small></button>'
 }).join('')
 releaseOptions.forEach((_,i)=>$('opt'+i).onclick=()=>chooseRelease(i))
 tone(95,.4,.35,'triangle')
}
function chooseRelease(i){
 if(sentence?.stage!=='choice'||!releaseOptions[i])return
 let cost=releaseCost(i)
 if(data.cash<cost)return
 data.cash-=cost;data.parole=i===0
 if(i===1)data.life=100
 hour=data.booked.hour
 delete data.booked;sentence=null;save()
 $('overlay').classList.remove('booking')
 scene.add(hero.root);jail.visible=false
 Object.assign(hero,{x:prison.x,z:prison.z,y:0,vy:0,a:PI})
 hero.g.rotation.set(0,0,0);animateHuman(hero,0,0)
 car=null;player=hero;recovery=7;grace=6;camMode=0;camYaw=PI;orbit=0;tilt=.21;showHelp=9;before='play'
 camera.fov=61;follow(0);screen('play')
 toast(['已保释　− '+dollars(cost)+'　·　下次追逐增派警力','已出狱　− $500　·　满生命，防护保留'][i]+'　/　P 可召车',5)
}
function prisonFrame(dt){
 const s=sentence
 s.t+=dt
 let t=s.t,inside=t>=3.65
 lot.visible=!inside;cell.visible=inside
 const smooth=n=>{n=clamp(n);return n*n*(3-2*n)}
 let setCam=(x,y,z,tx,ty,tz,fov)=>{
 camera.position.set(665+x,6+y,z);camera.lookAt(665+tx,6+ty,tz)
 camera.fov=fov;camera.updateProjectionMatrix()
 }
 function pose(h,x,z,a,v){
 Object.assign(h,{x,z,a,y:0});animateHuman(h,v,dt);h.root.position.y=abs(sin(h.phase))*v*.018
 }
 if(!inside){
 syncCar(van,dt)
 let u=smooth((t-1.52)/.82),move=clamp(t-2.13)*1.55+max(0,t-3.13)*1.55,f=smooth((t-.17)/.72)*(1-u)
 pose(hero,move,.34,PI-u*PI/2,move?1.68:0);intakeShadow.position.set(move,.032,.34)
 hero.g.rotation.x=-.08-.16*u
 for(let {arm,s} of hero.limbs){arm.rotation.x=.14+f*2.63-u*.83;arm.rotation.z=s*(.15+f*.43-u*.39)}
 for(let [i,h] of officers.entries()){
 let d=i?1:-1,a=smooth(t/1.62)
 pose(h,d*(2.4-1.45*a)+move-u*.44,.03+d*u*.6,-d*PI/2*(1-u)+u*PI/2,t<1.65||move?1.6:0)
 if(t>1.35)h.limbs[i].arm.rotation.x=.93
 }
 setCam(2.76-t*.46+move,1.54+t*.083,5.17-t*.33,move-.28,1.19,0,42)
 $('filmTitle').textContent=t<2.1?'被 捕':'押 送'
 }else{
 let closing=smooth((t-3.65)/1.05)
 bars.position.x=-6*(1-closing)+.17
 if(s.stage==='film'&&closing>.995&&!s.locked){s.locked=true;tone(110,.21,.46,'triangle');tone(645,.105,.24,'square',.034)}
 pose(hero,0,0,PI,0);hero.g.rotation.x=-.12
 setCam(.08,1.43,4.85,1.108*closing,1.04,0,36)
 if(s.stage==='film'){
 $('filmTitle').textContent='入 狱';$('filmSub').textContent='海湾监狱　 /　 07 号牢房'
 if(t>=4.95)prisonChoices()
 }
 }
}

data.tuning??=specs.map((s,i)=>({engine:i?0:data.level,tires:0,nitro:0,paint:i?[0,2,1,3][i]:data.paint}))
function performanceFor(i){
 const m=data.tuning[i],b=specs[i]
 return {top:b.top*(1+.09*m.engine),acc:b.acc*(1+.09*m.engine),grip:b.grip*(1+.12*m.tires),turn:b.turn*(1+.045*m.tires),brake:b.brake*(1+.1*m.tires),dirt:min(1,b.dirt+.06*m.tires),drain:31-4*m.nitro,refill:6+2*m.nitro,armor:b.armor}
}
function statGrid(i){
 let s=performanceFor(i)
 let stats=[['极速 km/h',round(s.top*3.6)],['加速 m/s²',+s.acc.toFixed(1)],['抓地系数',s.grip.toFixed(1)],['转向 °/s',round(s.turn*180/PI)],['越野保速',round(s.dirt*100)+'%'],['刹车 m/s²',+s.brake.toFixed(1)],['氮气时长',(100/s.drain).toFixed(1)+' s'],['碰撞减损',round(s.armor*100)+'%']]
 return '<div class="statgrid">'+stats.map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div>'
}
// Show the actual car where the driver parked it, alongside the service desk.
function workshopFrame(){
 const venue=garageRoom63()
 if(!venue||!car)return
 const pos=venue.root.localToWorld(V(-3.8,2.23,4.7))
 camera.position.copy(pos)
 camera.lookAt(car.x,1.0,car.z)
 camera.fov=clamp(91/camera.aspect,49,75)
 camera.setViewOffset(innerWidth,innerHeight,innerWidth>660?innerWidth*.207:0,0,innerWidth,innerHeight)
}
function leaveWorkshop(){
 camera.clearViewOffset();$('overlay').classList.remove('workshop')
 camera.fov=62;follow(.016)
}
function garage(note=''){
 if(!car||!atWorkshop())return
 if(!serviceable(car))return toast('起火或报废的车辆无法进店，请查看手机保险')
 if(car.vy||hypot(car.v,car.side)>2)return toast('请在维修工位停稳')
 before='play';screen('garage')
 let i=car.type,m=data.tuning[i],s=specs[i]
 car.v=car.side=0
 $('overlay').classList.add('workshop')
 const upgrades=[['engine','引擎','极速与加速',600,400],['tires','轮胎','抓地、刹车、越野',350,250],['nitro','氮气','持续与恢复',420,280]]
 panel.innerHTML='<h2>'+s.name+'<small>'+dollars(data.cash)+'</small></h2><p>'+s.trait+'　/　耐久 '+round(car.hp)+'%　/　按车型保存</p>'+statGrid(i)+'<div class="swatches">'+paints.map((p,i)=>'<button aria-label="车漆 '+(i+1)+'" class="swatch '+(car.color===p?'selected':'')+'" data-i="'+i+'" style="background:#'+p.toString(16).padStart(6,'0')+'"></button>').join('')+'</div>'+upgrades.map(([k,name,tip,c,d])=>btn("tune"+k,name+'　'+m[k]+' / 3　·　'+tip,m[k]>=3?'已满级':dollars(c+d*m[k]))).join('')+btn('fix','修复车身 · 补满氮气','$ 80')+'<p id="feedback"></p>'+btn('back','返回驾驶位','Esc',true)
 $('feedback').textContent=note||'车漆免费更换，改装后自动保存。'
 for(let b of panel.querySelectorAll('.swatch'))b.onclick=()=>{
 m.paint=+b.dataset.i
 if(i===0)data.paint=m.paint
 for(let v of [car,garageCars[i]])if(v)v.paint.color.set(v.color=paints[m.paint])
 save();garage('车漆已更新')
 }
 function pay(n,f,msg){if(data.cash<n){$('feedback').textContent='余额不足，还差 '+dollars(n-data.cash);return}data.cash-=n;f();if(typeof ledger6==='function')ledger6('湾岸车库 · '+msg);save();tone(550,.18);garage(msg+'　− '+dollars(n))}
 for(let [k,name,tip,c,d] of upgrades){
 $("tune"+k).disabled=m[k]>=3
 $("tune"+k).onclick=()=>{if(m[k]<3)pay(c+d*m[k],()=>{m[k]++;if(i===0)data.level=m.engine},name+'已升级')}
 }
 bind({back,fix:()=>{if(!needsFix(car)){$('feedback').textContent='车况良好，无需修理';return}if(serviceBusy(car))return $('feedback').textContent='已派出师傅，按 N 可取消上门服务。';pay(80,()=>restoreCar(car),'维修完成')}})
}

let race=null
data.records??={}
const course=[[267,216],[267,115],[267,8],[267,-85],[267,-174],[267,-259],[305,-256],[302,-155],[302,-65],[302,45],[302,178],[302,259],[264,265],[178,265],[176,178],[177,89],[260,88],[264,180],[264,216]].map(([x,z],i)=>({x,z,name:'计时门 '+i}))
const sections=['滨海直线','沙地穿越','南城弯道']
const checkpoints=[5,11,18],raceLimit=105
let ghost=null
const timeText=t=>t==null?'—':t.toFixed(2)+' s'
function raceMenu(){
 if(race)return stopRace()
 if(mode==='rally')return back()
 if(!['play','pause'].includes(mode))return
 before=mode;screen('rally')
 let eligible=car&&car.hp>0&&!serviceOrder&&photoFree()
 panel.innerHTML='<h2>潮汐杯<small>TIME TRIAL　/　01</small></h2><p>封闭赛道　·　18 道计时门　·　105 秒<br>滨海直线 → 沙地穿越 → 南城弯道。按顺序穿门，挑战同车型的个人纪录。完赛 $550，每款车首次完赛另奖 $350。</p>'+specs.map((s,i)=>'<div class="keyline">'+(car?.type===i?'▸ ':'')+s.name+'<kbd>'+timeText(data.records[i]?.time)+'</kbd></div>').join('')+'<p>'+(eligible?'驾驶 '+specs[car.type].name+' 参赛。蓝色幽灵车会重现你的最佳路线。':'请先修好车，上车并结束任务和追逐。')+'</p>'+(eligible?btn('grid','前往发车区','↗',true):'')+btn('back','返回','Y')
 bind({back});if(eligible)$('grid').onclick=gridStart
}
const checkpointArch=group(),ghostMat=new T.MeshBasicMaterial({color:0x50caff,transparent:true,opacity:.22,depthWrite:false})
checkpointArch.visible=false
for(let s of [-1,1]){
 box(checkpointArch,glow(0x43ffdf),s*8,3,0,.18,6,.18)
 for(let j=0;j<3;j++)box(checkpointArch,glow(0xffd472),s*8,1+j,0,.53,.4,.5)
}
box(checkpointArch,glow(0x49ffda),0,6,0,16,.16,.16)
for(let i=-15;i<=15;i++)for(let j=0;j<2;j++)box(checkpointArch,((i+j)%2)?0xf6f5ff:0x221e38,i*.5,.04,j*.5,.5,.016,.5,false)
let gateSign=sign(checkpointArch,'TIDE   /   CUP',0,5.54,0,5.88,1.18,0,'#79ffe2')
gateSign.material.side=T.DoubleSide
function gridStart(){
 let record=data.records[car.type]
 race={time:0,count:3,index:1,splits:[],samples:[],best:record,old:race?.old||{boost:car.boost,waypoint,equipped},added:0}
 if(record){
 if(!ghost||ghost.type!==car.type){
 if(ghost)scene.remove(ghost.root)
 ghost=makeCar(car.type,0x6beaff)
 ghost.root.traverse(o=>{if(o.isMesh)o.material=ghostMat})
 }}
 equip(-1);clearKeys();waypoint=null;ambientGroup(null);zoneNear=talkNear=null
 Object.assign(car,{x:267,z:216,a:0,v:0,steer:0,side:0,y:0,vy:0,boost:100})
 for(let c of cars)c.root.visible=c===car
 for(let h of [...citizens,...tokens])h.root.visible=false
 camYaw=orbit=camMode=0;tilt=.21;impact=drift=airTime=0;boostOn=skid=false
 $('toast').classList.remove('show');msgTime=0
 syncCar(car,0);follow(.2);before='play';screen('play');tone(370,.16)
}
function stopRace(keepSpeed=false){
 if(!race)return
 const old=race.old;race=null;waypoint=old.waypoint
 if(ghost)ghost.root.visible=false
 checkpointArch.visible=false;car.boost=old.boost
 if(!keepSpeed){car.v=car.side=car.steer=0}
 boostOn=skid=false;drift=airTime=0
 if(old.equipped>=0)equip(old.equipped)
 before='play';screen('play');showHelp=6
}
function racePause(){
 screen('pause')
 panel.innerHTML='<h2>潮汐杯<small>PAUSED</small></h2><p>计时已暂停。按顺序穿过拱门，撞击障碍每次加时 1 秒。<br>按 F 下车会退出比赛，车速过高会扣血。</p>'+btn('resume','继续比赛','Esc',true)+btn('retry','重新发车')+btn('quit','退出比赛','Y')
 bind({resume:()=>screen('play'),retry:gridStart,quit:()=>stopRace()})
}
function raceResult(win){
 let r=race
 if(r.done)return
 r.done=true;car.v=car.side=0
 let pay=win?(r.best?550:900):0,record=win&&(!r.best||r.time<r.best.time)
 if(win){
 if(record)data.records[car.type]={time:r.time,splits:r.splits,samples:r.samples}
 grantCube6();data.cash+=pay;save();fanfare()
 }else tone(180,.51)
 screen('results')
 panel.innerHTML='<h2>'+(win?(record?'刷新纪录':'完赛'):'挑战超时')+'<small>'+specs[car.type].name+'</small></h2><p>潮汐杯　·　'+timeText(r.time)+'　·　碰撞加时 '+r.added+' s</p>'+sections.map((n,i)=>'<div class="keyline">'+n+'<kbd>'+timeText(r.splits[i])+'</kbd></div>').join('')+'<p>个人最佳　'+timeText(data.records[car.type]?.time)+'　　 本次奖金　'+dollars(pay)+'</p>'+btn('retry','再跑一场','Enter',true)+btn('quit','返回城市','Esc')
 bind({retry:gridStart,quit:()=>stopRace()})
}
function raceStep(dt){
 const r=race
 if(r.count>0){
 let prev=Math.ceil(r.count);r.count-=dt
 if(prev!==Math.ceil(r.count))tone(r.count>0?380:880,.18)
 return
 }
 r.time+=dt
 if(r.time>=raceLimit)return raceResult(false)
 drive(dt);syncCar(car,dt);if(r.time>=raceLimit)return raceResult(false)
 while(r.samples.length<=r.time*10)r.samples.push([round(car.x*10),round(car.z*10),round(car.a*1000),round(car.y*10)])
 let next=course[r.index]
 if(dist(car,next)<8.2){
 if(checkpoints.includes(r.index)){
 let k=r.splits.length,split=r.time-r.splits.reduce((a,b)=>a+b,0);r.splits.push(split)
 let diff=r.best?split-r.best.splits[k]:0
 toast(sections[k]+'　'+timeText(split)+(r.best?'　'+(diff>0?'+':'')+timeText(diff):''),1.8)
 }
 if(++r.index===course.length){r.index--;return raceResult(true)}
 tone(840,.16)
 }
}
function raceFrame(dt){
 if(!race)return
 let r=race,t=course[r.index],p=course[r.index-1]
 checkpointArch.visible=mode==='play';marker.visible=false
 checkpointArch.position.set(t.x,0,t.z);checkpointArch.rotation.y=atan2(p.x-t.x,p.z-t.z)
 if(ghost&&r.best){
 let a=r.best.samples,i=floor(r.time*10),f=r.time*10-i
 ghost.root.visible=mode==='play'&&!!a[i+1]
 if(ghost.root.visible){
 let v=a[i],w=a[i+1]
 ghost.x=lerp(v[0],w[0],f)/10;ghost.z=lerp(v[1],w[1],f)/10;ghost.a=v[2]/1000+wrap((w[2]-v[2])/1000)*f;ghost.y=lerp(v[3],w[3],f)/10
 ghost.root.visible=dist(car,ghost)>1.7;syncCar(ghost,dt)
 }}
 if(mode!=='play')return
 $('tag').textContent='TIDE CUP　/　'+pad(r.index)+' · 18'
 $('task').textContent=sections[r.splits.length]
 $('desc').textContent='剩余 '+timeText(max(0,raceLimit-r.time))+'　+ '+r.added+' s 处罚'
 $('count').textContent=timeText(r.time)+'　/　最佳 '+timeText(r.best?.time)
 $('hint').textContent=r.count>0?'倒计时　'+Math.ceil(r.count):r.time<1?'出发！':'Y 退出　·　Esc 暂停 / 重试'
 $('combo').textContent=''
}

// White Palm River, south of the city, opens into the bay on both sides.
const seaY=-.64
const mainland=(x,z)=>x>=-282.5&&x<=beachEdge(z)&&abs(z)<=282.5
const sandbar=(x,z)=>x>=-253&&x<=252&&z>=345&&z<=387
const shores=[[-282.5,330,-282.5,282.5],[-253,252,345,387]]
const river=(x,z)=>z>282.5&&z<345&&x>=-253&&x<=252
const swimmersWater=(x,z)=>!mainland(x,z)&&!sandbar(x,z)
const isWet=()=>!car&&swimmersWater(hero.x,hero.z)
const nautical=group(),fleet=[],landmarks=[],jetty=[]
const launches=[
 [338,209,0,'日落海滩'],[338,38,PI,'海湾东岸'],[338,-186,0,'北岬'],
 [180,289,-PI/2,'白棕榈河东'],[-86,289,PI/2,'白棕榈河西'],[-288,5,0,'西港'],
 [9,-289,PI/2,'北岸'],[46,339,PI/2,'白棕榈岛']
]
const seaLights=[[348,303],[-276,303],[348,-307],[-276,-307]]
const quays=[-170,-65,40,140,215].map(z=>[-355.5,-282.5,z-18,z+18])
const riverPier=[-4,4,310,317]
let vessel=null,swimPhase=0,strokeSpeed=0
const inBox=(x,z,[x0,x1,z0,z1],pad=0)=>x>x0-pad&&x<x1+pad&&z>z0-pad&&z<z1+pad
// Local waterline sections [longitudinal centre, half beam, half length].
// Include the twin outboards and stern steps. The deck spans above the river
// are navigable, while their footings and the middle pier are solid.
const launchProfile=[[-2.88,.743,.28],[-2.16,1.119,.48],[.407,1.196,2.11],[2.76,.91,.346]]
const yachtProfile=[[-6.03,1.237,.34],[-4.42,1.836,1.36],[-.608,1.961,2.46],[2.57,1.781,.743],[3.864,1.471,.551],[4.948,1.038,.537],[5.96,.569,.508]]
const moorings=[...shores,...quays,riverPier,[-4.5,4.5,278,282],[-4.5,4.5,346,350]].map(([l,r,u,d])=>({x:(l+r)/2,z:(u+d)/2,w:(r-l)/2,d:(d-u)/2,c:1,s:0}))
function hullSections(profile,x,z,a=0){
 const s=sin(a),c=cos(a)
 return profile.map(([k,w,d])=>({x:x-s*k,z:z+c*k,w,d,c,s}))
}
function hullContact(a,b){
 return a.some(i=>b.some(j=>overlapBoxes(i,j)))
}
function launchBlocked(b,x,z,a){
 const boxes=hullSections(launchProfile,x,z,a)
 for(let t of boxes){
  let w=abs(t.c)*t.w+abs(t.s)*t.d,d=abs(t.c)*t.d+abs(t.s)*t.w
  if(abs(t.x)+w>456||t.z-d< -341||t.z+d>450)return true
  for(let [lx,lz] of seaLights)if(circleBox(lx,lz,11,t))return true
 }
 if(hullContact(boxes,moorings)||x>326&&x<338&&boxes.some(t=>crossBeach(t,false)))return true
 for(let k of fleet)if(k!==b&&hypot(k.x-x,k.z-z)<7&&hullContact(boxes,hullSections(launchProfile,k.x,k.z,k.a)))return true
 for(let p of ships)if(hypot(p.position.x-x,p.position.z-z)<11&&hullContact(boxes,hullSections(yachtProfile,p.position.x,p.position.z)))return true
 return false
}
function shipLaneClear(x,z){
 // Independent north/south tracks are spaced ten metres apart and clear
 // the lighthouse shoals. Give way to swimmers and moored or piloted boats.
 let hull
 for(let k of fleet)if(hypot(k.x-x,k.z-z)<12&&hullContact(hull??=hullSections(yachtProfile,x,z),hullSections(launchProfile,k.x,k.z,k.a)))return false
 if(!car&&!vessel&&hypot(hero.x-x,hero.z-z)<9){
  hull??=hullSections(yachtProfile,x,z)
  if(hull.some(t=>circleBox(hero.x,hero.z,.37,t)))return false
 }
 return true
}
function touchesHull(x,z,pad){
 for(let b of fleet)if(hypot(x-b.x,z-b.z)<3.6+pad&&hullSections(launchProfile,b.x,b.z,b.a).some(t=>circleBox(x,z,pad,t)))return true
 for(let {position:p} of ships)if(hypot(x-p.x,z-p.z)<7+pad&&hullSections(yachtProfile,p.x,p.z).some(t=>circleBox(x,z,pad,t)))return true
 return false
}
function waterBlocked(x,z,pad=0,boat=false){
 if(x< -456+pad||x>456-pad||z< -341+pad||z>450-pad)return true
 if(boat&&shores.some(b=>inBox(x,z,b,pad)))return true
 if(quays.some(b=>inBox(x,z,b,pad))||inBox(x,z,riverPier,pad))return true
 for(let [lx,lz] of seaLights)if(hypot(x-lx,z-lz)<11+pad)return true
 return touchesHull(x,z,pad||.001)
}
box(nautical,surface('sand',68,6,0xffe2b6,.65),-.5,-.766,366,505,1.5,42)
box(nautical,surface('grass',110,4),-.5,.016,370,492,.064,17)
for(let j=-236;j<247;j+=18){
 let x=j+4*sin(j),z=min(371.8,368+5*cos(j))
 prop('isleTree',x,z,.472,.472,7.94,true)
 cyl(nautical,trunkSkin,x,3.94,z,.238,8,8,.48)
 for(let i=0;i<8;i++){
 let leaf=mesh(nautical,leafGeo,foliage[i%4],x,7.79,z,4.8,4.8,4.8);leaf.rotation.y=i*PI/4+j
 }
 if(j%3)prop('villa',x,377,10,8,3.2)
 if(j%3)box(nautical,pastel[abs(j)%6],x,1.6,377,10,3.2,8)
}
for(let x of [-176,-85,93,169]){
 prop('villa',x,376,20,7,4.2)
 box(nautical,0xffd0ab,x,2.1,376,20,4.2,7)
 box(nautical,0xbf5a51,x,4.27,376,21,.41,8)
 for(let i=-3;i<=3;i++)box(nautical,glow(i%2?0xfaa67d:0xffdea5),x+i*2.62,2.2,372.46,1.46,1.59,.11)
}
// Two navigable spans, striped concrete pier and running lights.
prop('bridge',0,314,9,76,7.775,false,7.125)
prop('pier',0,313.5,8,7,7.15)
box(nautical,0x4d475e,0,7.45,314,9,.65,76)
for(let z of [280,348]){
 box(nautical,0x756379,0,3.55,z,9,7.1,4)
 for(let s of [-1,1])box(nautical,glow(0xf8cc72),s*4.55,4,z,.14,6.1,.2)
 block(0,z,9,4,7.1)
}
box(nautical,0x938188,0,3.35,313.5,8,7.6,7)
for(let s of [-1,1]){
 box(nautical,glow(0xff799f),s*4.55,7.39,314,.14,.13,76)
 for(let i=0;i<17;i++){
 let z=278+i*4.5
 cyl(nautical,0xeee1da,s*4.4,8.21,z,.07,1.16)
 if(i%4===0){
 cyl(nautical,0x173354,s*4.4,9.61,z,.11,4)
 ball(nautical,glow(0xffe298),s*4.4,11.69,z,.33,.33,.33)
 }}
 beam(nautical,0xff887c,V(s*4,7.95,280),V(s*4,18,313.5),.37)
 beam(nautical,0xff887c,V(s*4,7.95,347),V(s*4,18,313.5),.37)
 box(nautical,0xff725e,s*4,12.43,313.5,.8,12.3,.89)
 for(let j=0;j<4;j++)box(nautical,glow(0xffd763),s*4.02,1+j*1.5,313.5,.08,.36,7)
 box(nautical,0xe2dbd1,s*4.4,8.76,314,.15,.12,76)
 sign(nautical,'PALM    RIVER',s*4.63,6.46,313.5,12,1.32,s*PI/2,'#aceeff')
}
for(let j=-7;j<=7;j++){
 let z=313.5+j*4
 for(let s of [-1,1])box(nautical,0xffccad,s*4,7.88+(10-abs(j)*1.2)/2,z,.077,10-abs(j)*1.2,.077)
}
for(let [x,z,a,name] of launches){
 let bank={x:clamp(x,-278,328),z:z===339?349:clamp(z,-278,278),name}
 jetty.push(bank)
 let p=group(scene,bank.x,0,bank.z);landmarks.push(p)
 p.rotation.y=-a
 for(let s of [-1,1]){
 prop('jetty',bank.x+cos(a)-1.51*s*sin(a),bank.z+sin(a)+1.51*s*cos(a),.204,.204,2.15,true)
 cyl(p,0x79494c,1,.97,1.51*s,.102,2.17)
 cyl(p,glow(0xffce71),1,2.08,1.51*s,.139,.14)
 }
 let signB=sign(p,'BOAT    /    F',1,1.65,0,3.14,.81,PI/2,'#9affde')
 sign(p,'BOAT    /    F',.94,1.65,0,3.14,.81,-PI/2,'#9affde')
}
batch(nautical)
const seaColors=[0xf54055,0x0ec7ba,0xfeae39,0x8853e7]
// Open runabout. The chine, deck and gunwale share a station curve so
// reflections stay smooth from the flared stem to the transom.
const launchSkin=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,metalness:.24,roughness:.248,clearcoat:.74,clearcoatRoughness:.14})
const launchVinyl=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.04,roughness:.59})
marineSurface(launchVinyl)
const cabinStrip=new T.MeshStandardMaterial({color:0xb1a58d,emissive:0xffbc64,emissiveIntensity:0,roughness:.46})
const cabinWash=new T.MeshBasicMaterial({color:0xffb764,map:spotMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:0})
const launchMetal=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.86,roughness:.196,envMapIntensity:1.51})
const launchGlass=new T.MeshPhysicalMaterial({side:T.DoubleSide,roughness:.081,color:0x527586,metalness:.36,transparent:true,opacity:.46,depthWrite:false})
const launchMoulds=new Map()
function buildRunabout(paint){
 const skin=new T.Group(),trim=new T.Group(),bright=new T.Group(),screen=new T.Group(),wheel=new T.Group()
 const cream=0xf8f1df,silver=0xc9d2d5,black=0x151e29,graphite=0x394453,teak=0xaa7049
 const plate=(g,c,n,m,fn)=>mesh(g,marinePatch(n,m,fn),c,0,0,0)
 const pipe=(g,c,r,pts,seg=24)=>{
  let curve=new T.CatmullRomCurve3(pts.map(p=>V(...p)))
  mesh(g,new T.TubeGeometry(curve,seg,r,7,false),c,0,0,0)
 }
 const ring=(g,c,x,y,z,r,t)=>mesh(g,new T.TorusGeometry(r,t,8,36),c,x,y,z)
 const signed=(x,e)=>Math.sign(x)*pow(abs(x),e)
 function pad(g,c,x,y,z,w,h,d,e=.32,angle=0){
  let small=max(w,h,d)<.175
  let p=plate(g,c,small?16:28,small?8:14,(u,v)=>{
   let a=TAU*u,b=(v-.5)*PI,q=signed(cos(b),e)
   return [w*q*signed(sin(a),e),h*signed(sin(b),e),d*q*signed(cos(a),e)]
  })
  p.position.set(x,y,z);p.rotation.x=angle;return p
 }
 const width=z=>1.178-.066*(z/2.57)**4-.978*pow(max(0,(-z-1.083)/2.04),2.64)
 const rail=z=>.907-.094*z/2.5+.126*pow(max(0,-z/3.12),3)
 // V keel fades upward into the bow. The bottom stays below the water at rest.
 function hull(s,z,t){
  let lift=pow(max(0,(-z-1.84)/1.28),2.4)
  let y=lerp(-.58+.93*lift,rail(z),t)
  let x=t<.287?t/.287*.824:.824+.176*sin((t-.287)/.713*PI*.5)
  return [s*x*width(z),y,z]
 }
 for(let s of [-1,1]){
  for(let [a,b,c] of [[0,.287,0x16293c],[.287,.41,black],[.41,.454,cream],[.454,.708,paint],[.708,.741,black],[.741,.783,cream],[.783,.908,paint],[.908,.936,black],[.936,1,cream]]){
   plate(skin,c,36,3,(u,v)=>hull(s,lerp(-3.119,2.476,u),lerp(a,b,v)))
   for(let z of [-3.119,2.476])plate(skin,c,1,3,(u,v)=>{let p=hull(s,z,lerp(a,b,v));p[0]*=u;return p})
  }
  pipe(bright,silver,.017,Array.from({length:27},(_,i)=>hull(s,lerp(-3.119,2.476,i/26),.923)),38)
  // Rolled rim, contrasting cap strip and upholstered sidewall.
  plate(skin,cream,35,9,(u,v)=>{
   let z=lerp(-3.119,2.476,u)
   return [s*width(z)*(1-v*.193),rail(z)+.043*sin(PI*v),z]
  })
  plate(skin,paint,35,4,(u,v)=>{
   let z=lerp(-3.092,2.46,u),t=.21+.58*v
   return [s*width(z)*(1-t*.193),rail(z)+.047*sin(PI*t),z]
  })
  plate(trim,cream,26,7,(u,v)=>{
   let z=lerp(-1.17,2.437,u)
   return [s*width(z)*(.807-.045*sin(PI*v)),lerp(.464,rail(z),v),z]
  })
  pipe(trim,black,.017,Array.from({length:12},(_,j)=>{let z=-.71+j*.279;return [s*width(z)*.759,.66,z]}))
  for(let z of [-1.598,.673,2.213]){
   let x=s*width(z)*.922,y=rail(z)+.064
   for(let q of [-1,1])cyl(bright,silver,x,y,z+.068*q,.019,.078)
   pad(bright,silver,x,y+.039,z,.035,.017,.154)
  }
  // Low bow rail, stanchions and running lights.
  let railPts=[]
  for(let j=0;j<5;j++){
   let z=-3.03+j*.437,x=s*width(z)*.916,y=rail(z)
   railPts.push([x,y+.156,z])
   if(j%2===0)cyl(bright,silver,x,y+.082,z,.014,.149)
  }
  pipe(bright,silver,.016,railPts)
  for(let z of [.247,1.642]){
   let x=s*.792
   cyl(bright,silver,x,.516,z,.064,.028,20)
   cyl(trim,black,x,.536,z,.054,.016,20)
  }
  // Individually faired outboard nacelles, service covers and lower units.
  let x=s*.467
  pad(bright,graphite,x,.387,2.486,.236,.294,.147)
  pad(skin,black,x,.218,2.716,.189,.48,.203,.57,.109)
  pad(skin,0x151e2a,x,.723,2.715,.304,.373,.365,.45,-.083)
  pad(skin,graphite,x,.948,2.692,.281,.156,.343,.51,-.083)
  pad(skin,paint,x,.798,2.723,.305,.049,.368,.36,-.083)
  pad(trim,black,x,.916,3.016,.212,.067,.044)
  for(let j=0;j<4;j++)box(bright,graphite,x,.875+j*.024,3.059,.368,.009,.018,false)
  pad(skin,black,x,.651,3.061,.124,.079,.031)
  for(let j=0;j<3;j++)box(bright,silver,x+(j-1)*.048,.651,3.093,.021,.074,.009).rotation.z=-.31
  pipe(trim,black,.033,[[x,.588,2.439],[x*.528,.844,2.521],[x*.59,.765,2.688],[x,.661,2.772]])
  ball(bright,graphite,x,-.322,2.724,.098,.079,.221)
  for(let j=0;j<3;j++){
   let a=j*TAU/3
   ball(bright,silver,x+sin(a)*.104,-.322+cos(a)*.104,2.938,.064,.139,.035).rotation.set(.274,.041,-a)
  }
  // Sculpted driver's seat bolsters and aft lounge.
  pad(trim,cream,s*.31,1.116,.427,.069,.172,.332,.52)
  pad(trim,paint,s*.304,1.357,.717,.079,.312,.102,.41,-.164)
  pad(trim,cream,s*.79,1.035,1.942,.118,.241,.338,.49)
  pad(trim,cream,s*.41,.881,1.784,.401,.105,.366,.38)
  pad(trim,cream,s*.41,1.09,2.121,.395,.246,.11,.41,-.153)
  pad(trim,paint,s*.41,1.118,2.002,.35,.041,.026,.4,-.153)
  pipe(trim,0xb39a7d,.004,[[s*.31,1.057,.612],[s*.339,1.15,.542],[s*.335,1.245,.347],[s*.328,1.18,.117],[s*.307,1.084,.103]],14)
  pipe(trim,0xcead8b,.005,[[s*.023,1.263,2.047],[s*.152,1.31,2.046],[s*.586,1.31,2.046],[s*.76,1.259,2.054]],16)
  for(let j=0;j<11;j++)box(trim,0xe1c69d,s*(.178+.036*j),1.303,2.039,.02,.003,.004)
  for(let i=0;i<5;i++)pipe(trim,0xc4ad91,.0036,[[s*(.113+i*.144),.986,1.578],[s*(.113+i*.144),.989,1.849],[s*(.113+i*.144),.977,2.044]],5)
 }
 // Flush foredeck and anchor hatch.
 for(let [a,b,c] of [[0,.63,paint],[.63,.685,cream],[.685,.807,cream]]){
  for(let s of [-1,1])plate(skin,c,32,7,(u,v)=>{
   let z=lerp(-3.119,-1.071,u),f=lerp(a,b,v)
   return [s*width(z)*f,rail(z)+.065*(1-(f/.807)**2),z]
  })
 }
 pad(bright,silver,0,1.126,-2.107,.315,.037,.379,.36,.091)
 pad(skin,black,0,1.141,-2.101,.29,.028,.352,.44,.091)
 pad(bright,silver,0,1.15,-1.893,.085,.021,.018)
 // Teak-lined sole and swim platform.
 box(trim,0x654634,0,.449,.619,1.886,.066,3.738)
 for(let n=-10;n<=10;n++)box(trim,[0xbd885a,teak,0xb67d50,0xb1805a][abs(n)%4],n*.089,.486,.639,.084,.019,3.66)
 for(let j=0;j<7;j++)box(trim,teak,0,.867,2.24+j*.031,1.829,.041,.029)
 pad(skin,cream,0,.718,1.829,.838,.172,.357)
 cyl(bright,silver,0,.734,.424,.085,.466,18)
 cyl(bright,silver,0,.514,.424,.229,.044,18)
 pad(trim,cream,0,.984,.39,.343,.123,.351,.39)
 pad(trim,cream,0,1.357,.718,.328,.365,.112,.42,-.164)
 pad(trim,paint,0,1.469,.833,.281,.048,.018,.37,-.164)
 pad(trim,black,0,1.198,.816,.183,.023,.016)
 // Instrument pod and curved laminated windscreen.
 pad(skin,cream,0,1.046,-.763,.946,.327,.33,.34,-.147)
 pad(trim,black,0,1.284,-.631,.883,.149,.248,.345,-.216)
 pad(trim,graphite,0,1.373,-.566,.528,.135,.179,.366,-.228)
 for(let side of [-1,1]){
  let x=side*.65
  ring(bright,silver,x,1.267,-.366,.094,.009)
  cyl(trim,black,x,1.267,-.387,.093,.041,24).rotation.x=PI/2
  for(let j=-4;j<=4;j++)box(trim,graphite,x,1.267+j*.017,-.366,2*sqrt(.0081-(j*.017)**2),.006,.004)
  for(let j=-2;j<=2;j++){
   let a=x+j*.072
   pad(trim,black,a,1.056,-.369,.031,.042,.018,.35,-.23)
   box(trim,j===2?paint:0x7bb7ab,a,1.074,-.342,.024,.007,.009)
  }
  pipe(trim,0xb4a798,.004,[[side*.801,.922,-.414],[side*.501,.922,-.4],[side*.341,.921,-.406]])
 }
 pad(trim,graphite,.897,.919,.05,.083,.091,.239)
 beam(bright,silver,V(.894,.97,.036),V(.894,1.198,-.053),.042)
 pad(trim,black,.894,1.206,-.048,.103,.049,.057,.64)
 pad(trim,paint,.786,1.21,-.047,.012,.025,.028,.74)
 pad(bright,silver,0,1.263,-.298,.079,.076,.196,.59,-.424)
 function shield(u,v){
  let x=2*u-1
  return [x*(.953-.076*v),1.049+.504*v+.031*(1-x*x),-1.124+.443*v+.241*x*x]
 }
 plate(screen,0xffffff,28,6,shield)
 for(let v of [0,1])pipe(bright,silver,.022,Array.from({length:19},(_,j)=>shield(j/18,v)))
 for(let s of [-1,1]){
  let u=(1+s)*.5
  pipe(bright,silver,.024,[shield(u,0),shield(u,.5),shield(u,1)])
  let aft=[s*1.023,.964,.129]
  plate(screen,0xffffff,7,5,(t,v)=>shield(u,v).map((k,j)=>lerp(k,aft[j],t)))
  pipe(bright,silver,.018,[shield(u,1),[s*.985,1.351,-.201],aft])
  pipe(bright,silver,.016,[shield(u,0),aft])
  for(let k=0;k<3;k++){
   let x=s*(.581+k*.097)
   cyl(bright,silver,x,1.429,-.533,.033,.033)
   cyl(trim,k===2?paint:black,x,1.454,-.533,.024,.02)
  }
 }
 // Three-spoke leather helm.
 ring(wheel,black,0,0,0,.192,.023)
 ring(wheel,0xb89c75,0,0,.018,.19,.005)
 // Leather centre index and short dashes of contrasting saddle stitch.
 plate(wheel,paint,6,14,(u,v)=>{
  let a=(u-.5)*.116,t=TAU*v,d=.192+.024*cos(t)
  return [d*sin(a),d*cos(a),.024*sin(t)]
 })
 for(let j=0;j<72;j++){
  let a=TAU*j/72
  box(wheel,0xd6c5aa,.18*sin(a),.18*cos(a),.0199,.009,.002,.0016).rotation.z=-a
 }
 for(let a of [-.085,PI+.085,-PI*.5]){
  beam(wheel,silver,V(0,0,0),V(.18*cos(a),.18*sin(a),0),.041,.018)
  for(let r of [.088,.131])ball(wheel,black,r*cos(a),r*sin(a),.01,.008,.008,.004)
 }
 for(let [r,d,c,z] of [[.071,.052,silver,.006],[.058,.039,black,.021],[.024,.02,paint,.043]])cyl(wheel,c,0,0,z,r,d,24).rotation.x=PI/2
 return [skin,trim,bright,screen,wheel].map((g,i)=>i===1||i===4?marineUV(weldYacht(g)):weldYacht(g))
}
const launchWheelSteel=new T.MeshStandardMaterial({vertexColors:true,roughness:.355,metalness:.49,side:T.DoubleSide})
marineSurface(launchWheelSteel)
const launchGauges=(()=>{
 let face=canvas(768,160,()=>{}),map=texture(face),ctx=face.getContext('2d'),previous=-1
 let material=new T.MeshBasicMaterial({map,toneMapped:false})
 function update(v){
  let speed=round(abs(v)*3.6)
  if(speed===previous)return
  previous=speed
  let c=ctx
  c.fillStyle='#141923';c.fillRect(0,0,768,160)
  c.textAlign='center'
  for(let i=0;i<4;i++){
   c.save();c.translate([92,261,507,676][i],80)
   for(let [r,color] of [[78,'#455462'],[73,'#c1c6ca'],[68,'#0f141b']]){
    c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,TAU);c.fill()
   }
   for(let n=0;n<=24;n++){
    c.save();c.rotate((-2.31+4.62*n/24))
    c.fillStyle=n>20?'#ff6d4c':'#abf3ee';c.fillRect(-1.45,-62,3,n%4===0?12:6);c.restore()
   }
   c.font='bold 12px Arial';c.fillStyle='#eefffd';c.fillText(['FUEL','KM/H','RPM','VOLT'][i],0,34)
   c.rotate(-2.31+4.62*[.77,speed/140,.067+speed/159,.65][i])
   c.fillStyle='#ff4c30';c.fillRect(-2.7,-57,5,69)
   c.fillStyle='#fcf3e3';c.beginPath();c.arc(0,0,7,0,TAU);c.fill();c.restore()
  }
  c.fillStyle='#78ede0';c.font='bold 29px Consolas';c.fillText(String(speed).padStart(3,'0'),384,104)
  c.fillStyle='#e9ebee';c.font='bold 12px Arial';c.fillText('BAY',384,42);c.fillText('KM/H',384,124)
  map.needsUpdate=true
 }
 update(0)
 const idle=material.clone()
 idle.map=texture(canvas(768,160,c=>c.drawImage(face,0,0)))
 return {material,idle,update}
})()
function speedboat(x,z,a,name,i){
 const root=group(),paint=seaColors[i%4],shape=cached(launchMoulds,paint,()=>buildRunabout(paint))
 let cockpit=group(root),materials=[launchSkin,launchVinyl,launchMetal,launchGlass]
 materials.forEach((material,k)=>mesh(cockpit,shape[k],material,0,0,0,1,1,1,k!==3))
 let axle=group(cockpit,0,1.346,-.158);axle.rotation.x=-.461
 let wheel=mesh(axle,shape[4],launchWheelSteel,0,0,0)
 let display=plane(cockpit,launchGauges.idle,0,1.383,-.357,.927,.201,-.231)
 plane(cockpit,shadowMat,0,.497,.545,1.6,1.85)
 let flares=[],cabin=group(cockpit)
 for(let s of [-1,1]){
  flares.push(marineLamp(cockpit,s*.944,1.073,-1.38,s>0?0x43ffbb:0xff3e25,.051))
  box(cabin,cabinStrip,s*.859,.627,.481,.018,.021,1.806,false)
  plane(cabin,cabinWash,s*.701,.501,.5,.712,2.37)
  box(cabin,cabinStrip,s*.647,.787,2.367,.29,.031,.037,false)
 }
 flares.push(marineLamp(cockpit,0,.921,2.438,0xfff9d9,.05))
 let b={x,z,a,name,root,v:0,wheel,display,turn:0,flares,cabin}
 root.position.set(x,seaY,z);root.rotation.y=-a;fleet.push(b)
}
let atHelm=false
// Keep the standing character's geometry untouched. Only the knuckles of the
// helm pose curl inwards, about the 46 mm leather rim.
let helmHands=null,restHands=null,restRig,helmRig
function setHelmGrip(){
 const body=hero.body
 if(!body?.isSkinnedMesh)return
 if(!helmHands){
  restHands=body.geometry
  helmHands=restHands.clone()
  restRig=body.skeleton
  const bones=restRig.bones.slice(),inverse=restRig.boneInverses.slice()
  const {skinIndex:j,skinWeight:w,position:p}=helmHands.attributes
  for(let limb of hero.limbs){
   const {s,elbow,arm}=limb
   const joint=bones.indexOf(elbow),id=bones.length
   const center=arm.position.x-s*.035
   // Wrist flexion is independent of the forearm's angle of approach.
   const wrist=limb.wrist=new T.Bone()
   wrist.position.set(-s*.035,-.354,0)
   elbow.add(wrist);bones.push(wrist)
   inverse.push(new T.Matrix4().makeTranslation(-center,-.754,0))
   for(let i=0;i<p.count;i++){
    if(j.getX(i)!==joint)continue
    let y=p.getY(i)
    if(y>.839)continue
    let weight=T.MathUtils.smoothstep(y,.783,.839)
    j.setXY(i,id,joint);w.setXY(i,1-weight,weight)
    let x=s*(p.getX(i)-center),z=p.getZ(i)
    let offset=.192-sqrt(max(0,.192**2-z*z)),dx=x+offset,dy=y-.754
    if(y<.782){
     // The four pads roll to different angles around a 46 mm diameter
     // rim. The opposed thumb rests on the near side of its inner edge.
     if(z<-.032&&x<.032&&y>.714){
      let t=T.MathUtils.smoothstep(.786-y,0,.054)*T.MathUtils.smoothstep(-z,.032,.044)
      dx-=t*.036
      dy+=t*.034
     }else{
      let n=clamp(round(1.5+z*50),0,3),l=[.068,.077,.070,.056][n]
      let base=n===1?.745:.748,t=clamp((base-y)/(.84*l))
      let a=.235+2.24*t*(.95+n*.026)
      let r=.034+.73*(x-.046-.004*sin(PI*t)+(.025+n*.004)*t*t)
      let f=T.MathUtils.smoothstep(base-y,-.024,.003)
      dx=lerp(dx,r*cos(a),f);dy=lerp(dy,-r*sin(a),f)
     }
     let scale=max(1,.0236/max(.001,hypot(dx,dy)))
     p.setX(i,center+s*(sqrt((.192+dx*scale)**2-z*z)-.192))
     p.setY(i,.754+dy*scale)
    }
   }
  }
  helmRig=new T.Skeleton(bones,inverse)
  helmHands.computeVertexNormals()
 }
 body.geometry=helmHands;body.skeleton=helmRig
}
// Solve the two rigid arm segments in the chest's frame. A downward and
// lateral pole sets elbow bend. Align the hand across the rim's tangent.
function steerAtHelm(b){
 const gripMatrix=new T.Matrix4(),localBasis=new T.Matrix4(),localAxes=new T.Matrix4()
 const q=new T.Quaternion(),down=V(0,-1,0)
 hero.chest.updateWorldMatrix(true,false)
 b.wheel.updateWorldMatrix(true,false)
 gripMatrix.copy(hero.chest.matrixWorld).invert().multiply(b.wheel.matrixWorld)
 for(let {arm,elbow,s,wrist} of hero.limbs){
  const reach=V(-s*.035,-.354,0),first=elbow.position.length(),second=reach.length()
  const target=V(.192*s*cos(.315),.192*sin(.315),0).applyMatrix4(gripMatrix)
  target.sub(arm.position)
  const distance=target.length(),axis=target.clone()
  axis.normalize()
  const pole=V(s*.49-.071*b.turn,-1,.16)
  pole.addScaledVector(axis,-axis.dot(pole)).normalize()
  const along=clamp((distance*distance+first*first-second*second)/(2*distance),-first,first)
  let joint=axis.clone().multiplyScalar(along).addScaledVector(pole,sqrt(max(0,first*first-along*along)))
  const fore=target.clone().sub(joint).normalize()
  arm.quaternion.setFromUnitVectors(down,joint.normalize())
  let tangent=V(s*sin(.315),-cos(.315),0).transformDirection(gripMatrix)
  const gripTangent=tangent.clone()
  tangent.addScaledVector(fore,-fore.dot(tangent)).normalize()
  localBasis.makeBasis(fore,V().crossVectors(tangent,fore),tangent)
  reach.normalize()
  localAxes.makeBasis(reach,V().crossVectors(V(0,0,1),reach),V(0,0,1))
  q.setFromRotationMatrix(localBasis.multiply(localAxes.transpose()))
  elbow.quaternion.copy(arm.quaternion).invert().multiply(q)
  if(wrist){
   const normal=V(0,0,1).transformDirection(gripMatrix)
   localBasis.makeBasis(V().crossVectors(normal,gripTangent),normal,gripTangent)
   wrist.quaternion.setFromRotationMatrix(localBasis).premultiply(q.invert())
  }
 }
}
const motorWake=plane(scene,new T.ShaderMaterial({
 transparent:true,depthWrite:false,
 uniforms:{t:skyU.t,night:skyU.night,strength:{value:0}},
 vertexShader:'varying vec2 uvWake;void main(){uvWake=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:noiseGL+`
 varying vec2 uvWake;uniform float t,night,strength;
 void main(){
  vec2 p=vec2(13.*(uvWake.x-.5),18.*(1.-uvWake.y)-3.);
  float x=abs(p.x),z=p.y;
  float turbulent=noise(vec2(6.*p.x,z*4.-t*9.5))*.66+noise(vec2(26.*p.x,z*14.-t*20.))*.34;
  float edge=abs(x-(1.1+.28*max(0.,z-1.2))+.49*(turbulent-.5));
  float bow=(1.-smoothstep(.02,.56+.048*z,edge))*smoothstep(-2.5,1.8,z);
  float jet=(1.-smoothstep(.02,.32+.083*z,abs(x-.5-.11*max(z-2.,0.))))*smoothstep(2.41,3.2,z);
  float f=max(bow,jet)*(1.-smoothstep(4.,15.,z))*smoothstep(.15,.68,turbulent);
  gl_FragColor=vec4(mix(vec3(.3,.69,.72),vec3(.99),turbulent)*(1.-.79*night),min(1.,1.27*f)*strength);
  #include <colorspace_fragment>
 }`
}),0,seaY+.047,0,13,18)
motorWake.visible=false
launches.forEach((p,i)=>speedboat(...p,i))
const bubbles=Array.from({length:90},()=>{
 let m=new T.MeshBasicMaterial({color:0xd2fffe,map:spotMap,transparent:true,opacity:.8,depthWrite:false})
 let o=plane(scene,m,0,seaY+.055,0,1,1);o.visible=false;return o
})
let bubbleI=0,wakeTime=0
function foam(x,z,r,speed){
 let o=bubbles[bubbleI++%bubbles.length];o.visible=true;o.position.set(x,seaY+.055,z)
 o.userData={age:0,r,speed};o.scale.set(r,r,1)
}
function nearestBoat(range=6.5){
 let found
 for(let b of fleet){let d=dist(b,hero);if(d<range){range=d;found=b}}
 return found
}
function resetSwimmer(){
 if(helmHands&&hero.body.skeleton===helmRig){hero.body.geometry=restHands;hero.body.skeleton=restRig}
 if(vessel){vessel.v=0;vessel.turn=0;vessel.wheel.rotation.z=0;vessel.display.material=launchGauges.idle;launchGauges.update(0)}
 if(atHelm){atHelm=false;hero.root.visible=true}
 vessel=null;strokeSpeed=0
 hero.g.rotation.set(0,0,0);hero.g.position.set(0,0,0)
 hero.root.rotation.set(0,-hero.a,0)
 for(let l of hero.limbs)l.arm.rotation.y=0
}
function embark(b){
 fireCancel();cover6=null
 if(runGame)endGame(false)
 if(equipped>=0)equip(-1)
 resetSwimmer();vessel=b;b.v=0;b.display.material=launchGauges.material;setHelmGrip()
 Object.assign(hero,{x:b.x,z:b.z,a:b.a,y:0,vy:0});camYaw=b.a;tilt=.23;orbit=0;near=null;showHelp=8
 tone(274,.23);toast('海风快艇　·　W 加速　A / D 转向　C 视角　F 离船')
}
function disembark(){
 let b=vessel
 for(let [side,along] of [[3.32,0],[-3.32,0],[1.76,0],[-1.76,0],[1.86,1.92],[-1.86,1.92],[1.86,-1.92],[-1.86,-1.92],[0,3.72],[0,-3.72]]){
 let x=b.x+cos(b.a)*side-sin(b.a)*along,z=b.z+sin(b.a)*side+cos(b.a)*along
 if(waterBlocked(x,z,.3)||collider(x,z,.31,0,1.93,false))continue
 let pathClear=true
 for(let i=1;i<=6;i++){
  let u=lerp(b.x,x,i/7),v=lerp(b.z,z,i/7)
  if(moorings.slice(2).some(t=>circleBox(u,v,.29,t))||seaLights.some(([lx,lz])=>hypot(u-lx,v-lz)<11.3)||
   fleet.some(k=>k!==b&&hypot(u-k.x,v-k.z)<4&&hullSections(launchProfile,k.x,k.z,k.a).some(t=>circleBox(u,v,.3,t)))||
   ships.some(({position:p})=>hypot(u-p.x,v-p.z)<8&&hullSections(yachtProfile,p.x,p.z).some(t=>circleBox(u,v,.3,t)))){pathClear=false;break}
 }
 if(!pathClear)continue
 resetSwimmer();Object.assign(hero,{x,z,a:b.a,vy:0,y:0})
 if(!isWet())animateHuman(hero,0,0)
 tone(376,.14);return
 }
 b.v=0;toast('离船空间不足，请移到开阔水面',1.5)
}
function moveBoat(dt){
 let b=vessel,turn=+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),gas=held('KeyW','ArrowUp'),back=held('KeyS','ArrowDown')
 let fast=held('ShiftLeft','ShiftRight')
 b.turn=damp(b.turn,turn,8.3,dt)
 b.wheel.rotation.z=-b.turn*.424
 b.v=damp(b.v,held('Space')?0:back?-7:gas?(fast?36:23):0,held('Space')?6:back?2.8:1.25,dt)
 let a=wrap(b.a+turn*dt*(1.92-abs(b.v)*.021)),v=b.v*dt
 const blocked=(x,z,a)=>launchBlocked(b,x,z,a)
 if(!blocked(b.x,b.z,a))b.a=a
 let x=b.x+sin(b.a)*v,z=b.z-cos(b.a)*v
 if(blocked(x,z,b.a)){
 if(abs(b.v)>8)toast('接近岸边或障碍　·　S 倒船　F 下船',1.6)
 b.v=0
 }else{b.x=x;b.z=z}
 Object.assign(hero,{x:b.x,z:b.z,a:b.a,y:0,vy:0})
 camYaw=wrap(camYaw+wrap(b.a-camYaw)*(1-Math.exp(-dt*6.7)))
}
function swimStep(dt){
 let f=+held('KeyW','ArrowUp')-held('KeyS','ArrowDown'),turn=+held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
 camYaw=wrap(camYaw+turn*dt*2.64);hero.a=camYaw
 let fast=held('ShiftLeft','ShiftRight')
 strokeSpeed=damp(strokeSpeed,f*(fast?6.7:3.64),6,dt);swimPhase+=dt*(2.4+abs(strokeSpeed)*1.12)
 let x=hero.x+sin(camYaw)*dt*strokeSpeed,z=hero.z-cos(camYaw)*dt*strokeSpeed
 if(!waterBlocked(x,hero.z,.24)&&!collider(x,hero.z,.31,0,1.93,false))hero.x=x
 if(!waterBlocked(hero.x,z,.24)&&!collider(hero.x,z,.31,0,1.93,false))hero.z=z
 near=null;hero.y=hero.vy=0
 if(!isWet()){
 resetSwimmer();animateHuman(hero,0,0);showHelp=5;tone(515,.135);return
 }
}
function waterStep(dt){
 if(vessel)moveBoat(dt);else swimStep(dt)
 if(!isWet())return
 let speed=abs(vessel?vessel.v:strokeSpeed)
 if(speed>.55&&(wakeTime-=dt)<=0){
 wakeTime=vessel?.048:.145
 for(let s of [-1,1]){
 let n=vessel?1.09:.37,d=vessel?2.43:.24
 foam(hero.x-sin(hero.a)*d+cos(hero.a)*s*n,hero.z+cos(hero.a)*d+sin(hero.a)*s*n,n*1.62,speed)
 }}
}
function waterFrame(dt){
 cabinStrip.emissiveIntensity=night*1.83
 cabinWash.opacity=night*.55
 motorWake.visible=!!vessel&&abs(vessel.v)>1&&!sentence
 if(motorWake.visible){
  motorWake.position.set(vessel.x-6*sin(vessel.a),seaY+.047,vessel.z+6*cos(vessel.a))
  motorWake.rotation.set(-PI/2,-vessel.a,0,'YXZ')
  motorWake.material.uniforms.strength.value=clamp(abs(vessel.v)*.103)
 }
 for(let p of landmarks)p.visible=!isWet()&&dist(p.position,player)>7&&dist(p.position,camera.position)>3
 for(let b of fleet){
 b.root.visible=dist(b,player)<220&&!sentence
 if(!b.root.visible)continue
 let phase=elapsed*2.3+b.z*.14
 b.root.position.set(b.x,seaY+.063*sin(phase),b.z)
 b.root.rotation.set(.031*sin(phase)+b.v*.0016,-b.a,.045*cos(phase*.71)-.119*b.turn*clamp(b.v/26,-.3,1),'YXZ')
 b.cabin.visible=camera.position.distanceToSquared(b.root.position)<48*48
 marineLighting(b.flares,b.root,162)
 }
 for(let o of bubbles)if(o.visible){
 let q=o.userData;q.age+=dt*.81
 if(q.age>=1){o.visible=false;continue}
 let size=q.r*(1+q.age*1.46)
 o.scale.set(size,size,1);o.material.opacity=.93*(1-q.age)
 }
 if(mode!=='play'||!isWet())return
 neutralLeadWater6()
 let root=hero.root,g=hero.g,t=swimPhase
 g.position.set(0,0,0);g.rotation.set(0,0,0)
 if(vessel){
 root.position.copy(vessel.root.position);root.rotation.copy(vessel.root.rotation)
 root.translateZ(.461);root.translateY(.217);g.rotation.x=-.057
 hero.hips.position.x=0;hero.hips.rotation.set(0,0,0)
 const load=clamp(abs(vessel.v)/28),bank=load*vessel.turn,bounce=.007*load*sin(7.4*elapsed)
 hero.chest.rotation.set(-.04-.041*load+bounce,-.041*bank,-.054*bank)
 for(let {leg,shin,s,foot} of hero.limbs){
 leg.rotation.set(1.58,0,s*.08);shin.rotation.x=-1.419;foot.rotation.set(-.08,0,0)
 }
 steerAtHelm(vessel)
 launchGauges.update(vessel.v)
 if(atHelm){
  const rear=held('KeyB')
  root.visible=!rear
  camera.position.set(.035*bank,1.897+bounce,.281-.016*load).applyQuaternion(root.quaternion).add(vessel.root.position)
  camera.rotation.set(rear?-.14:-.331+vessel.root.rotation.x*.42,-vessel.a+(rear?PI:0)-.026*bank,vessel.root.rotation.z*.58,'YXZ')
  camera.fov=rear?65:82;camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 }else{
 let power=clamp(abs(strokeSpeed)/3.6),pitch=.24+power*.94
 root.rotation.set(-pitch,-hero.a,.125*sin(t),'YXZ')
 root.position.set(hero.x,seaY+.065-cos(pitch)*1.52+.062*sin(t*2),hero.z)
 root.position.x-=sin(hero.a)*sin(pitch)*1.2;root.position.z+=cos(hero.a)*sin(pitch)*1.2
 for(let {arm,leg,shin,s} of hero.limbs){
 arm.rotation.set(.86+sin(t)*s*1.49*power,0,s*(1.28+.48*cos(t*s)-power*.16))
 leg.rotation.x=.31*s*sin(2*t);shin.rotation.x=-.38-.28*s*cos(2*t)
 }}
}
function waterHUD(){
 $('hint').style.right='';$('hint').style.left='';$('hint').style.transform=''
 let b=!car&&!vessel?nearestBoat():null
 if(b)$('hint').textContent='F　驾驶海风快艇'
 if(!isWet())return
 $('controls').innerHTML=vessel?'<b>F 下船</b>　 WASD 驾驶　 Shift 加速　 Space 刹车　 C 视角　 M 地图':'<b>W / S 游泳</b>　 A / D 转身　 Shift 加速　 R 返回岸边　 M 地图'
 if(vessel){$('hint').style.left='auto';$('hint').style.right='3vw';$('hint').style.bottom='14%';$('hint').style.transform='none'}
 $('hint').textContent=vessel?'海风快艇　·　'+round(abs(vessel.v)*3.6)+' km/h':b?'F　驾驶海风快艇':'游到岸边自动上岸'
 $('combo').textContent=''
}
function rescueSwimmer(){
 let s=jetty.slice(0,7).sort((a,b)=>dist(hero,a)-dist(hero,b))[0]
 resetSwimmer();Object.assign(hero,{x:s.x,z:s.z,y:0,vy:0});animateHuman(hero,0,0);toast('已回到岸边 · '+s.name)
}
function boatRoute(){
 let list=fleet.map(b=>({x:b.x,z:b.z,name:'快艇 · '+b.name,boat:true}))
 waypoint=list.sort((a,b)=>dist(player,a)-dist(player,b))[0]
 screen('play')
}
function footTravel(dx,dz){
 let x=hero.x+dx,z=hero.z+dz
 if(sandbar(hero.x,hero.z)||!mainland(x,z)||x>beachEdge(z)-.5||x< -282||abs(z)>282){
 if(!waterBlocked(x,z,.24)){
 collisionMove(hero,dx,dz,.31,false)
 if(isWet()){
 fireCancel();cover6=null
 if(runGame)endGame(false)
 if(equipped>=0)equip(-1)
 hero.y=hero.vy=0;near=null;strokeSpeed=0;tilt=.23
 toast('进入水域　·　按住 Shift 快游　靠近快艇按 F',2.5)
 }
 }
 }else collisionMove(hero,dx,dz,.31)
}
function launchKey(k){
 if(k==='KeyN'&&serviceOrder){callGarage();return true}
 if(k==='KeyC'&&vessel){atHelm=!atHelm;camYaw=vessel.a;hero.root.visible=!atHelm;return true}
 if(k==='KeyF'&&!car){
 if(vessel){disembark();return true}
 let b=nearestBoat()
 if(b){embark(b);return true}
 }
 if(!isWet())return false
 if(k==='KeyR'&&!vessel){rescueSwimmer();return true}
 if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space','KeyB'].includes(k)){keys[k]=true;return true}
 if(['KeyM','Escape','KeyH'].includes(k))return false
 if(k==='KeyF')toast('靠近浅蓝色船标，再按 F 上船')
 else if(!k.startsWith('Shift'))toast('上岸后可用　·　M 地图')
 return true
}

const battleDirector={
 settings(){return [{reaction:1.05,windup:1.35,coolMin:3.7,coolMax:5.1,speed:.78,strafe:.4},{reaction:.65,windup:1.05,coolMin:2.8,coolMax:4.2,speed:1,strafe:.8},{reaction:.38,windup:.8,coolMin:2.2,coolMax:3.4,speed:1.16,strafe:1.15}][Math.max(0,Math.min(2,data.combat?.level??1))]},
 canAttack(h,t){
 let cap=[2,3,5][prefs.level]
 let occupied=new Set(clashLights.filter(o=>o.visible&&o.userData.h).map(o=>o.userData.h))
 for(let o of rivals)if(o.active&&o.windup>0)occupied.add(o)
 if(occupied.has(h))return h.windup>0
 let available=cap-occupied.size
 if(available<=0)return false
 for(let n=0;n<rivals.length;n++){
 let o=rivals[((clash.turn||0)+n)%rivals.length]
 if(!o.active||o.cool>0||o.stun>0||o.reaction>0||occupied.has(o))continue
 let target=op&&o.idx%2===0?op.at:player
 if(dist(o,target)>=23||!clearSight(o,target))continue
 if(o===h)return available>0
 if(--available<=0)return false
 }
 return false
 },
 rest(){return [5.5,4,2.7][prefs.level]+(prefs.level===1&&prefs.adaptive&&prefs.failures>=2?min(4,prefs.failures*.65):0)}
}

// Optional battle atmosphere; called after lighting(), before render().
const battleAtmos=(()=>{
 let rain=0,particles,positions,clock=0,lastMusic=0,lastHeart=0,threat=0,lastEvent=-1e6,voices=0,noise,musicStep=0;
 function sound(type,source,index=0){
  if(mode==='play'&&['shot','hit','hurt','call'].includes(type))lastEvent=clock
  if(!ac||!mixOut||!data.sound||mode!=='play'||voices>=24)return;
  const volume=Math.max(0,Math.min(1,(data.combat?.volume??100)/100));if(!volume)return;
  const t=ac.currentTime, dx=(source?.x??camera.position.x)-camera.position.x,dz=(source?.z??camera.position.z)-camera.position.z;
  const distance=Math.hypot(dx,dz), rightX=camera.matrixWorld.elements[0],rightZ=camera.matrixWorld.elements[2];
  const pan=Math.max(-1,Math.min(1,(dx*rightX+dz*rightZ)/Math.max(3,distance)));
  const specs={shot:[[175,.22,.55],[125,.3,.58],[82,.38,.68],[235,.16,.42],[105,.42,.62]][Math.max(0,Math.min(4,index|0))],step:[105,.09,.12],call:[630,.32,.18],pulse:[440,.36,.2],hit:[95,.15,.25],down:[120,.42,.25],reload:[900,.12,.12],empty:[1250,.07,.1],glass:[1900,.23,.16],metal:[950,.25,.16],stone:[220,.17,.16],switch:[680,.1,.1],armor:[780,.22,.18],heal:[520,.4,.17],hurt:[85,.23,.24]};
  const s=specs[type];if(!s)return;
  const g=ac.createGain(),p=ac.createStereoPanner();p.pan.value=pan;g.gain.value=volume/(1+distance*.045);g.connect(p);p.connect(mixOut);
  const o=ac.createOscillator(), env=ac.createGain();o.type=['glass','metal','empty'].includes(type)?'triangle':'sine';o.frequency.setValueAtTime(s[0],t);o.frequency.exponentialRampToValueAtTime(Math.max(35,s[0]*((type==='pulse'||type==='heal'||type==='armor')?1.7:.48)),t+s[1]);env.gain.setValueAtTime(s[2],t);env.gain.exponentialRampToValueAtTime(.0001,t+s[1]);o.connect(env);env.connect(g);o.start(t);o.stop(t+s[1]+.01);
  if(['shot','step','glass','stone','hit','hurt'].includes(type)){
   if(!noise){noise=ac.createBuffer(1,Math.floor(ac.sampleRate*.4),ac.sampleRate);let a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
   let n=ac.createBufferSource(),f=ac.createBiquadFilter(),ng=ac.createGain();n.buffer=noise;f.type='lowpass';f.frequency.value=type==='glass'?5500:type==='shot'?[2350,3200,1650,3800,1400][index]:700;ng.gain.setValueAtTime(s[2]*.5,t);ng.gain.exponentialRampToValueAtTime(.0001,t+Math.min(.35,s[1]));n.connect(f);f.connect(ng);ng.connect(g);n.start(t);n.stop(t+Math.min(.36,s[1]+.01));
   if(type==='shot'){
    // Transient and room tail have separate envelopes.
    let tail=ac.createBufferSource(),body=ac.createBiquadFilter(),cloud=ac.createGain()
    tail.buffer=noise;tail.playbackRate.value=[.96,1.21,.65,1.36,.58][index]
    body.type='lowpass';body.frequency.setValueAtTime(2900,t);body.frequency.exponentialRampToValueAtTime(370,t+.32)
    cloud.gain.setValueAtTime([.31,.34,.51,.27,.64][index],t);cloud.gain.exponentialRampToValueAtTime(.006,t+[.32,.28,.53,.22,.58][index])
    tail.connect(body);body.connect(cloud);cloud.connect(g);tail.start(t)
    let slap=ac.createDelay(.3),space=ac.createGain();slap.delayTime.value=abs(camera.position.x)>280?.123:.082;space.gain.value=index===4?.39:.27
    cloud.connect(slap);slap.connect(space);space.connect(g)
   }
  }
  if(type==='shot'||type==='reload'||type==='switch'){
   let duration=type==='shot'?[.09,.071,.17,.055,.21][index]:.052
   if(noise)for(let j=0;j<2;j++){
    let a=ac.createBufferSource(),b=ac.createBiquadFilter(),v=ac.createGain()
    let begin=t+(j===0?0:type==='reload'?.17:[.046,.037,.23,.033,.31][index])
    a.buffer=noise;b.type=j?'bandpass':'highpass';b.frequency.value=j?1360:2350+420*index;b.Q.value=j?2.8:.8
    v.gain.setValueAtTime(type==='shot'?(j?.11:.39):.13,begin);v.gain.exponentialRampToValueAtTime(.0001,begin+duration)
    a.connect(b);b.connect(v);v.connect(g);a.start(begin,Math.random()*.03);a.stop(begin+duration)
   }
  }
  // Short, quiet reflections suggest an open shoreline or denser streets.
  if(type==='shot'){let delay=ac.createDelay(.5),echo=ac.createGain();delay.delayTime.value=Math.abs(camera.position.z)>250?.11:.18;echo.gain.value=.14;env.connect(delay);delay.connect(echo);echo.connect(g);}
  voices++;o.onended=()=>{voices--;setTimeout(()=>{try{g.disconnect();p.disconnect()}catch{}},500)};
 }
 function frame(dt){
  dt=Math.min(.1,Math.max(0,dt||0));clock+=dt;
  const setting=data.combat?.weather??0,target=setting===1?1:setting===2?(Math.sin(clock/110)>.35?1:0):0;rain+=(target-rain)*(1-Math.exp(-dt*.12));
  if(!particles){
   positions=new Float32Array(960*6)
   for(let i=0;i<positions.length;i+=6){
    positions[i]=(Math.random()-.5)*30;positions[i+1]=Math.random()*15;positions[i+2]=(Math.random()-.5)*30
   }
   let geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage))
   particles=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xd1e3f2,transparent:true,opacity:0,depthWrite:false}))
   particles.frustumCulled=false;scene.add(particles)
  }
  skyU.rain.value=rain;particles.position.set(camera.position.x,camera.position.y-4,camera.position.z)
  particles.visible=rain>.02&&mode==='play';particles.geometry.setDrawRange(0,data.quality>0?1920:720);particles.material.opacity=rain*(.15+night*.055)
  if(particles.visible){
   for(let i=0;i<positions.length;i+=6){
    positions[i]+=dt*1.85;positions[i+1]-=dt*(13+(i%7))
    if(positions[i+1]<0){positions[i+1]+=15;positions[i]=(Math.random()-.5)*30;positions[i+2]=(Math.random()-.5)*30}
    let len=.135+.036*(i%7)
    positions[i+3]=positions[i]-.12*len;positions[i+4]=positions[i+1]+len;positions[i+5]=positions[i+2]
   }
   particles.geometry.attributes.position.needsUpdate=true
  }
  // lighting() resets these each frame, preventing cumulative darkening.
  sun.intensity*=1-rain*.2;hemi.intensity*=1-rain*(.08+night*.04);
  threat+=( (clock-lastEvent<7?1:0)-threat)*(1-Math.exp(-dt*.35));
  // Quiet eight-beat loop with a smooth combat envelope.
  if(threat>.015&&clock-lastMusic>.38){
   lastMusic=clock;
   if(ac&&mixOut&&data.sound&&mode==='play'&&voices<24){
    const vol=Math.max(0,Math.min(1,(data.combat?.volume??100)/100))*threat;
    if(vol>0){
     const t=ac.currentTime, notes=[110,0,165,147,123,0,185,165], f=notes[musicStep%8];
     if(f){let o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.055*vol,t+.035);g.gain.exponentialRampToValueAtTime(.0001,t+.34);o.connect(g);g.connect(mixOut);voices++;o.onended=()=>{voices--;o.disconnect();g.disconnect()};o.start(t);o.stop(t+.35)}
    }
   }
   musicStep++;
  }
  const hp=data.life;if(Number.isFinite(hp)&&hp>0&&hp<30&&clock-lastHeart>1){lastHeart=clock;if(mode==='play'&&data.sound&&ac&&mixOut&&voices<21){
   for(const d of [0,.166]){
    let o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+d
    o.frequency.setValueAtTime(d?84:95,t);o.frequency.exponentialRampToValueAtTime(42,t+.11)
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime((d?.2:.36)*data.combat.volume/100,t+.014);g.gain.exponentialRampToValueAtTime(.0001,t+.17)
    o.connect(g);g.connect(mixOut);voices++;o.onended=()=>{voices--;o.disconnect();g.disconnect()};o.start(t);o.stop(t+.19)
   }
  }}
 }
 return {sound,frame};
})();
function battleSound(type,source,index=0){battleAtmos.sound(type,source,index)}
function atmosphereFrame(dt){battleAtmos.frame(dt)}

// Dedicated first-person layer; all resources are constructed once.
let makeDisplayGun,prepareHands;
const drawHands=(()=>{
 const layer=new T.Scene(), cam=new T.PerspectiveCamera(52,1,.01,20), rig=new T.Group();layer.add(rig);
 const fill=new T.HemisphereLight(0xcbd9e7,0x8b786c,1.25),key=new T.DirectionalLight(0xffd5ad,2.8),rim=new T.DirectionalLight(0x9cd5ff,1.6)
 layer.add(fill,key,rim);key.position.set(-2,4,2);rim.position.set(2,2,-4)
 layer.environment=scene.environment
 layer.environmentIntensity=.84
 // Brushed finish, abrasions and woven glove fabric share two repeatable material samples.
 function grain(fabric){
  return texture(canvas(512,512,(c,w,h)=>{
   let img=c.createImageData(w,h),data=img.data,seed=fabric?135:53
   function random(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
   for(let y=0;y<h;y++){
    let brush=random()*16
    for(let x=0;x<w;x++){
     let n=fabric?154+24*sin(x*1.57)*sin(y*.785)+40*random()+26*sin((x+y)*1.57):179+random()*53+brush
     data.set([n,n,n,255],(y*w+x)*4)
    }
   }
   c.putImageData(img,0,0)
   if(!fabric)for(let i=0;i<520;i++){
    let x=w*random(),y=h*random(),a=random()*PI,d=4+38*pow(random(),3)
    c.beginPath();c.moveTo(x,y);c.lineTo(x+d*cos(a),y+d*sin(a))
    c.strokeStyle=random()<.5?'#fff9':'#1c202244';c.lineWidth=random()*1.3;c.stroke()
   }
  }))
 }
 const brush=grain(false),weave=grain(true)
 function finish(color,metalness,roughness,map=brush){
  return new T.MeshStandardMaterial({color,metalness,roughness,map,roughnessMap:map===weave?null:map,bumpMap:map,bumpScale:map===weave?.0008:.00019})
 }
 const mats={dark:finish(0x485360,.76,.58),edge:finish(0x9fa7a9,.84,.49),rubber:finish(0x22252a,.08,.93),paint:finish(0xd05e43,.62,.51),light:new T.MeshBasicMaterial({color:0xf0b669}),glass:finish(0x183956,.68,.26,null)}
 const groove=finish(0x101319,.42,.65),amber=new T.MeshBasicMaterial({color:0xffbd59}),white=new T.MeshBasicMaterial({color:0xfff7cf})
 const soft=finish(0x474e55,.05,.97,weave),palm=finish(0x866046,.01,.95,weave),thread=finish(0xbc966a,.03,.91),blue=finish(0x38495d,.04,.94,weave)
 const {edge,dark,rubber,paint,light}=mats
 const bevels=new Map(),ballgeo=new T.SphereGeometry(1,16,10),cylgeo=new T.CylinderGeometry(1,1,1,24),tiny=new T.CylinderGeometry(1,1,1,8)
 function block(w,h,d,r=min(.0075,min(w,h,d)*.25)){
  return cached(bevels,[w,h,d,r].join(),()=>{
   let n=r<.0025?3:5,shape=new T.BoxGeometry(1,1,1,n,n,n),p=shape.attributes.position,a=shape.attributes.normal,uv=shape.attributes.uv
   let ext=V(w*.5,h*.5,d*.5),inside=ext.clone().addScalar(-r),v=V(),b=V(),axis=V()
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);axis.fromBufferAttribute(a,i)
    for(let k of ['x','y','z'])v[k]=Math.sign(v[k])*(inside[k]+r*(abs(v[k])-.5/n)*2*n/(n-1))
    b.copy(v).clamp(inside.clone().negate(),inside);v.sub(b).normalize()
    a.setXYZ(i,v.x,v.y,v.z);b.addScaledVector(v,r);p.setXYZ(i,b.x,b.y,b.z)
    uv.setXY(i,(axis.x?b.z:b.x)*5.5,(axis.y?b.z:b.y)*5.5)
   }
   return shape
  })
 }
 function part(p,m,x,y,z,w,h,d,geo){
  let o=new T.Mesh(geo||block(w,h,d),m);o.position.set(x,y,z)
  if(geo)o.scale.set(w,h,d)
  p.add(o);return o
 }
 // Preserve all moving groups while merging fixed details by surface.
 function weld(g){
  let batches=new Map()
  for(let part of [...g.children]){
   if(!part.isMesh)continue
   part.updateMatrix()
   let {position:p,normal:n,uv:u}=part.geometry.attributes,idx=part.geometry.index
   let b=cached(batches,part.material,()=>({pos:[],nor:[],uv:[],idx:[]})),offset=b.pos.length/3
   let norm=new T.Matrix3().getNormalMatrix(part.matrix),v=V()
   for(let j=0;j<p.count;j++){
    v.fromBufferAttribute(p,j).applyMatrix4(part.matrix);b.pos.push(v.x,v.y,v.z)
    v.fromBufferAttribute(n,j).applyNormalMatrix(norm);b.nor.push(v.x,v.y,v.z)
    b.uv.push(u.getX(j),u.getY(j))
   }
   for(let j=0;j<(idx?idx.count:p.count);j++)b.idx.push(offset+(idx?idx.getX(j):j))
   g.remove(part)
  }
  for(let [mat,b] of batches){
   let geometry=new T.BufferGeometry()
   geometry.setAttribute('position',new T.Float32BufferAttribute(b.pos,3))
   geometry.setAttribute('normal',new T.Float32BufferAttribute(b.nor,3))
   geometry.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
   geometry.setIndex(b.idx);g.add(new T.Mesh(geometry,mat))
  }
 }
 function tube(g,m,y,z,r,d,x=0){let o=part(g,m,x,y,z,r,d,r,cylgeo);o.rotation.x=PI/2;return o}
 function line(g,m,r,...points){
  let curve=new T.CatmullRomCurve3(points.map(p=>V(...p)))
  part(g,m,0,0,0,1,1,1,new T.TubeGeometry(curve,points.length*2,r,7,false))
 }
 function ring(g,m,x,y,z,r,t){
  return part(g,m,x,y,z,1,1,1,new T.TorusGeometry(r,t,8,40))
 }
 function stud(g,x,y,z,size=.009,s=0){
  for(let [j,m,k] of [[0,groove,1.22],[1,edge,1],[2,groove,.5]]){
   let o=part(g,m,x+s*j*.0014,y,z+(s?0:j*.0014),size*k,.0027,size*k,j===2?tiny:cylgeo)
   if(s)o.rotation.z=PI/2;else o.rotation.x=PI/2
  }
 }
 function glove(g,s,offset){
  let glove=group(g,.043*s,-.106,offset)
  let arm=group(glove,s*.051,-.052,.107)
  arm.rotation.set(.48,s*.41,-s*.17)
  function band(material,z,r,depth){
   let o=tube(arm,material,0,z,r,depth)
   o.scale.z*=.91
  }
  part(arm,blue,0,-.024,.208,.088,.087,.276,ballgeo)
  for(let j=0;j<7;j++){
   let fold=tube(arm,blue,-.019,.15+j*.024,.081+.004*sin(j*2.2),.018)
   fold.rotation.y+=sin(j)*.04;fold.rotation.x+=.047*cos(j*6)
  }
  band(soft,.09,.086,.098);band(blue,.131,.088,.026)
  for(let j=0;j<5;j++)band(j===0?thread:rubber,.018+j*.016,.081+j*.0016,.009)
  band(rubber,.025,.085,.05);band(palm,.021,.086,.029)
  for(let j=0;j<2;j++)band(thread,.01+.022*j,.0865,.002)
  part(arm,dark,.006*s,.076,.021,.073,.024,.046)
  part(arm,groove,.006*s,.088,.021,.055,.004,.029)
  for(let j=-1;j<=1;j++)part(arm,j===0?paint:edge,s*.006+j*.012,.091,.021,.006,.002,.018).rotation.y=.29
  part(glove,soft,.012*s,-.012,.036,.058,.072,.106,ballgeo)
  part(glove,palm,.036*s,-.004,.036,.039,.065,.089,ballgeo)
  let pad=group(glove,s*.036,.024,.071)
  pad.rotation.set(.54,s*.11,s*-.22)
  part(pad,soft,0,.001,0,.048,.034,.073,ballgeo)
  part(pad,palm,0,.017,.001,.042,.022,.061,ballgeo)
  for(let j=0;j<5;j++){
   let q=j-2
   let panel=part(pad,rubber,0,.037-.002*q*q,.015*q,.033-.002*q*q,.006,.0064,ballgeo)
   panel.rotation.x=q*.21
  }
  for(let d of [-1,1])line(pad,thread,.0012,[d*.024,.028,.035],[d*.033,.032,.006],[d*.022,.027,-.035])
  weld(pad)
  for(let j=0;j<4;j++){
   let y=.044-j*.033,z=-.036+j*.006
   line(glove,j<2?soft:rubber,.017,[s*.053,y+.003,z+.055],[s*.061,y,z+.01],[s*.042,y,z-.025],[-s*.009,y-.005,z-.036])
   part(glove,rubber,s*.068,y,z+.012,.014,.015,.031,ballgeo)
   part(glove,palm,s*.072,y,z+.021,.011,.013,.022,ballgeo)
   for(let n=0;n<3;n++)part(glove,rubber,s*.083,y,z+.009+n*.008,.003,.019,.002).rotation.x=.18
  }
  line(glove,palm,.028,[s*.022,-.012,.074],[s*.023,.037,.04],[s*.016,.064,-.011],[s*.001,.059,-.055])
  part(glove,palm,s*.001,.059,-.055,.028,.028,.029,ballgeo)
  part(glove,rubber,s*.006,.072,-.052,.019,.019,.022,ballgeo)
  line(glove,rubber,.019,[s*.027,.065,.024],[s*.023,.08,-.016],[s*.006,.072,-.052])
  line(glove,thread,.0012,[s*.045,.055,.03],[s*.042,.074,-.012],[s*.022,.073,-.06])
  for(let j=0;j<3;j++)part(glove,rubber,s*.068,.048,.042+j*.016,.013,.013,.006,ballgeo)
  line(glove,thread,.0012,[s*.074,.021,.025],[s*.071,.017,.057],[s*.061,.01,.1])
  weld(glove);weld(arm)
  return glove
 }
 const models=[],mechanisms=[],inverseView=new T.Quaternion(),envBasis=new T.Quaternion()
 const insignia=texture(canvas(256,96,(ctx,w,h)=>{
 ctx.fillStyle='#141a26';ctx.fillRect(0,0,w,h);ctx.fillStyle='#efe7d9';ctx.font='italic 900 63px Arial';ctx.fillText('S B',18,68)
 for(let j=0;j<3;j++){ctx.fillStyle=['#59dbcc','#f2a062','#fa5271'][j];ctx.fillRect(164,20+20*j,68,12)}
 }))
 const badge=new T.MeshStandardMaterial({map:insignia,roughness:.55,metalness:.3})
 const serial=new T.MeshStandardMaterial({roughness:.6,metalness:.45,map:texture(canvas(768,140,(c,w,h)=>{
  c.fillStyle='#1e252b';c.fillRect(0,0,w,h)
  c.fillStyle='#bfc8c6';c.font='bold 61px Arial';c.fillText('SUNSET  //  BAY',22,67)
  c.font='39px monospace';c.fillText('SB 87    •    No. 02854',22,118)
  for(let j=0;j<33;j++){c.fillRect(597+4*j,25,1+((j*3)%4),88)}
 })),side:T.DoubleSide})
 const lens=new T.MeshBasicMaterial({transparent:true,opacity:.13,color:0x63a8b5,depthWrite:false})
 function sleeve(g,m,y,z,r,d,width=1){
  let o=part(g,m,0,y,z,r,d,r*width,new T.CylinderGeometry(1,1,1,48,1,true))
  o.rotation.x=PI/2;return o
 }
 function knob(g,x,y,z,r,s){
  for(let [pos,k,m] of [[0,1.04,groove],[.008,1,dark],[.015,.95,edge],[.018,.84,groove]]){
   let o=part(g,m,x+s*pos,y+(s?0:pos),z,r*k,.007,r*k,cylgeo)
   if(s)o.rotation.z=PI/2
  }
  for(let j=0;j<16;j++){
   let a=TAU*j/16,u=sin(a)*r,v=cos(a)*r
   part(g,dark,x+(s?s*.008:u),y+(s?u:.008),z+v,.003,.003,.003,ballgeo)
  }
  part(g,edge,x+s*.022,y+(s?0:.022),z,s?.002:r*1.4,s?r*1.4:.002,.003)
 }
 for(let i=0;i<5;i++){
 let g=new T.Group();rig.add(g);models.push(g)
 let long=i!==0,L=[.412,1.03,.99,.69,1.36][i],w=[.082,.104,.108,.092,.109][i]
 let body=group(g),rail=group(g),pump=group(g),mag=group(g)
 let len=[.37,.52,.38,.425,.55][i]
 // Sculpted upper, receiver, separate grip and moving parts.
 let mid=-len*.47
 part(body,rubber,0,-.031,-len*.485,w*.94,.073,len)
 part(body,dark,0,.002,-len*.48,w,.045,len)
 part(rail,groove,0,.029,mid,w*.96,.024,len*1.014)
 part(rail,dark,0,.055,mid,w*1.02,.057,len)
 part(rail,dark,0,.079,mid,w*.76,.019,len*.987)
 part(rail,paint,0,.04,mid,w*1.037,long?.014:.019,len*.978)
 part(rail,groove,0,.086,-len*.5,w*.52,.008,len*.865)
 for(let s of [-1,1]){
  part(rail,edge,s*w*.493,.076,mid,.003,.004,len*.92)
  part(rail,groove,s*w*.517,.06,mid,.001,.01,len*.933)
  for(let j=0;j<5;j++)part(rail,dark,s*w*.2,.089,-.162-.011*j,.003,.005,.006)
 }
 part(rail,edge,0,.092,-len*.46,.04,.008,.089)
 part(rail,dark,0,.096,-len*.46,.036,.004,.08)
 for(let j=-1;j<=1;j++)part(rail,groove,j*.009,.099,-len*.46,.004,.002,.063)
 part(body,rubber,0,-.144,-.074,w*.81,.228,.096).rotation.x=-.18
 part(body,dark,0,-.075,-.171,.038,.023,.1)
 part(body,rubber,0,-.126,-.161,.026,.012,.095)
 part(body,rubber,0,-.093,-.207,.026,.077,.012)
 part(body,edge,0,-.092,-.147,.016,.048,.011).rotation.x=-.42
 part(body,groove,0,-.018,.012,w*.79,.063,.016)
 part(body,dark,0,-.02,.018,w*.716,.054,.01)
 part(body,badge,0,-.008,.0234,w*.54,w*.203,.002,planeGeo)
 for(let s of [-1,1])stud(body,s*.017,-.031,.023,.0048)
 // End plate, satin rails, recessed hardware and contrasting witness marks.
 let end=len*.03
 part(rail,groove,0,.053,end,w*.785,.063,.009)
 part(rail,dark,0,.054,end+.005,w*.7,.053,.008)
 for(let j=0;j<6;j++)part(rail,groove,0,.032+j*.007,end+.0095,w*.58,.002,.001)
 tube(rail,groove,.056,end+.011,.016,.004)
 tube(rail,edge,.056,end+.013,.011,.004)
 tube(rail,rubber,.056,end+.015,.009,.003)
 tube(rail,paint,.056,end+.017,.005,.003)
 for(let j of [-1,1])stud(rail,j*w*.285,.073,end+.008,.0033)
 for(let side of [-1,1]){
 for(let j=0;j<8;j++){
  let z=-.012-j*.012
  part(rail,groove,side*w*.516,.055,z,.003,.044,.007).rotation.x=-.28
  part(rail,dark,side*w*.533,.056,z-.004,.003,.041,.003).rotation.x=-.28
 }
 for(let j=0;j<4;j++){
  part(rail,groove,side*w*.525,.056,-len*.74-j*.014,.003,.036,.008).rotation.x=-.23
  part(body,groove,side*w*.476,-.038,-len*.7-j*.021,.005,.024,.011).rotation.x=.21
 }
 for(let j=0;j<2;j++)stud(body,side*w*.477,-.031,-.038-j*.153,.007,side)
 part(body,dark,side*w*.5,-.034,-.114,.012,.04,.113)
 part(body,serial,side*(w*.5+.0064),-.034,-.114,.098,.021,.001,planeGeo).rotation.y=side*PI/2
 part(body,groove,side*w*.509,.004,-.062,.011,.023,.09)
 part(body,dark,side*w*.552,.006,-.052,.012,.013,.072)
 for(let k=0;k<5;k++)part(body,edge,side*w*.614,.006,-.027-k*.006,.001,.008,.002)
 part(body,paint,side*w*.51,.004,-len*.61,.003,.007,.071)
 part(body,edge,side*w*.52,.005,-len*.78,.002,.004,.028)
 }
 if(long){
 tube(g,rubber,-.015,.095,.037,.22)
 for(let j=0;j<4;j++)tube(g,j===0?dark:groove,-.015,.045+j*.013,.043,.009)
 part(body,groove,0,.008,.181,.078,.048,.154)
 part(body,dark,0,.027,.173,.072,.02,.134)
 for(let j=0;j<6;j++)part(body,rubber,0,.036,.13+j*.016,.064,.006,.007)
 for(let s of [-1,1]){
  part(body,groove,s*.04,-.042,.184,.006,.047,.114)
  for(let j=0;j<6;j++)part(body,dark,s*.044,-.042,.145+j*.015,.005,.038,.006).rotation.x=.24
  stud(body,s*.041,-.026,.108,.009,s)
 }
 part(body,dark,0,-.041,.194,w*.74,.1,.23)
 part(body,rubber,0,-.07,.298,w*.92,.163,.049)
 part(body,paint,0,-.046,.269,w*.79,.122,.02)
 let front=L-len
 tube(g,dark,.022,-len-front*.5,.026,front)
 tube(g,rubber,.022,-L+.045,.038,.107)
 for(let n=0;n<3;n++)tube(g,edge,.022,-L+.018+n*.018,.039,.006)
 if(i===2){
 tube(g,dark,-.046,-.643,.027,.6)
 part(pump,paint,0,-.031,-.632,.11,.114,.256)
 tube(g,edge,.017,-.775,.045,.353);tube(g,rubber,.017,-.976,.052,.113);part(body,paint,0,-.044,.077,.084,.091,.24).rotation.x=.13
 for(let j=0;j<9;j++)part(pump,rubber,0,-.037,-.54-j*.023,.12,.123,.009)
 }else{
 let l=front*.65
 part(g,dark,0,.003,-len-l*.43,w*.91,.127,l)
 for(let j=0;j<6;j++)part(g,rubber,0,.038,-len-j*l*.14,w*.99,.058,.017)
 part(g,paint,0,-.034,-len-l*.86,w*.98,.074,.038)
 }
 for(let j=0;j<floor(len/.031);j++){
  part(rail,dark,0,.095,-.014-j*.031,w*.709,.017,.021)
  part(rail,edge,0,.101,-.014-j*.031,w*.55,.004,.017)
 }
 if(i!==2){
 let depth=[0,.229,0,.292,.15][i],z=i===3?-.247:-.301
 part(mag,dark,0,-.061-depth/2,z,.071,depth,.11).rotation.x=.16
 part(mag,rubber,0,-.062-depth,z-.017,.083,.038,.119).rotation.x=.16
 part(mag,paint,0,-.026-depth,z-.013,.08,.014,.11).rotation.x=.16
 }
 }else{
 tube(g,dark,.026,-.378,.029,.04)
 tube(g,groove,.026,-.401,.026,.01)
 ring(g,dark,0,.026,-.406,.025,.004)
 tube(g,dark,-.032,-.36,.021,.029)
 for(let k=0;k<8;k++)part(body,rubber,0,-.137-k*.013,-.06+k*.002,.073,.006,.102).rotation.x=-.18
 part(mag,rubber,0,-.241,-.061,.078,.05,.112)
 part(mag,paint,0,-.265,-.061,.077,.012,.106)
 }
 if(i===4){
 tube(g,groove,.177,-.282,.068,.431)
 for(let k of [-.132,-.392]){
 part(g,edge,0,.114,k,.071,.088,.052)
 tube(g,dark,.177,k,.079,.052)
 }
 for(let k of [-.067,-.49]){
 tube(g,rubber,.177,k,.087,.12);tube(g,paint,.177,k-.014,.09,.014)
 }
 tube(g,mats.glass,.177,-.005,.074,.01)
 for(let j=0;j<4;j++)ring(g,j===0?edge:groove,0,.177,.002,.073+j*.004,.0027)
 ring(g,edge,0,.177,-.093,.086,.004)
 knob(g,-.08,.177,-.26,.024,-1)
 knob(g,0,.25,-.265,.028,0)
 part(g,edge,0,.254,-.277,.039,.045,.039,cylgeo)
 }else{
 let baseY=long?.116:.098
 for(let j of [-1,1]){
 part(rail,dark,j*.027,baseY,-.041,.022,.037,.038)
 part(rail,groove,j*.027,baseY,-.021,.018,.032,.004)
 tube(rail,edge,baseY+.005,-.018,.006,.003,j*.027)
 tube(rail,white,baseY+.005,-.016,.0045,.003,j*.027)
 for(let k=0;k<3;k++)part(rail,dark,j*.027,baseY-.006-k*.004,-.018,.015,.0015,.002)
 }
 part(rail,groove,0,baseY-.014,-.036,.078,.014,.039)
 if(i!==1&&i!==3){part(rail,dark,0,baseY+.002,long?-len*.93:-.32,.014,.046,.018)
 part(rail,light,0,baseY+.018,long?-len*.93+.012:-.307,.008,.012,.004)}
 if(i===1||i===3){
 const r=i===1?.065:.049,h=i===1?.172:.154
 if(i===3){part(g,paint,0,-.054,-.444,.128,.086,.099);part(g,dark,0,-.141,-.465,.073,.17,.074).rotation.x=.27}
 sleeve(g,dark,h,-.215,r+.005,.083)
 sleeve(g,groove,h,-.215,r-.006,.082)
 ring(g,dark,0,h,-.173,r,.009)
 ring(g,dark,0,h,-.256,r,.009)
 ring(g,edge,0,h,-.167,r-.005,.0018)
 ring(g,groove,0,h,-.165,r+.003,.0035)
 ring(g,paint,0,h,-.234,r+.005,.003)
 part(g,lens,0,h,-.214,1,1,1,new T.CircleGeometry(r-.006,48))
 part(g,dark,0,.11,-.21,.093,.037,.098)
 part(g,groove,0,.103,-.21,.106,.017,.122)
 for(let k of [-1,1]){
  part(g,dark,k*(r+.004),h,-.212,.02,.046,.058)
  part(g,paint,k*(r+.005),h,-.182,.016,.041,.004)
  stud(g,k*(r+.006),h,-.178,.0058)
  stud(g,k*.035,.109,-.156,.0065)
 }
 knob(g,-r-.013,h,-.213,.021,-1)
 knob(g,0,h+r+.004,-.214,.017,0)
 }
 }
 const flash=group(g,0,.024,-L-.03);flash.name='viewmodel-flash'
 for(let n=0;n<5;n++){
 let ray=part(flash,n%2?amber:white,0,0,-.063,.018,.018,.13,ballgeo)
 ray.rotation.set(n*.14-.26,n*.23-.41,n*.6)
 }
 flash.visible=false
 const hands=group(g);hands.name='viewmodel-hands'
 const support=glove(hands,-1,long?-len*.94-(i===2?.22:.07):-.134),right=glove(hands,1,-.055)
 if(!long){support.position.x=-.054;support.position.y=-.118}
 for(let fixed of [body,rail,pump,mag,g])weld(fixed)
 mechanisms.push({mag,rail,pump,flash,support,pose:support.position.clone()})
 }
 // Unparented group facing -Z. Bounds are in local coordinates.
 // Geometries and non-paint materials are shared; only paintMaterial is disposable.
 prepareHands=()=>{
  // Match the direct-to-canvas lighting of the first-person pass.
  renderer.compileAsync(layer,cam)
  for(const map of [brush,weave,insignia,serial.map])renderer.initTexture(map)
 }
 makeDisplayGun=function(index,skin){
  const i=Math.max(0,Math.min(4,index|0)),result=models[i].clone(true);
  for(const name of ['viewmodel-hands','viewmodel-flash']){const item=result.getObjectByName(name);if(item)item.parent.remove(item)}
  const paint=mats.paint.clone();paint.color.setHex(skin==null?0xd05e43:skin);
  result.traverse(o=>{if(o.isMesh&&o.material===mats.paint)o.material=paint});
  result.visible=true;result.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(result),center=new T.Vector3(),size=new T.Vector3();
  bounds.getCenter(center);bounds.getSize(size);result.userData.bounds={center,size};
  result.userData.paintMaterial=paint;return result;
 };
 let lastAspect=0;return function(dt,s){s=s||{};let i=Math.max(0,Math.min(4,s.index|0));models.forEach((m,n)=>m.visible=n===i);mats.paint.color.setHex(s.skin==null?0xd05e43:s.skin);let aspect=renderer.domElement.width/Math.max(1,renderer.domElement.height);if(aspect!==lastAspect){cam.aspect=aspect;cam.updateProjectionMatrix();lastAspect=aspect}
 let t=s.time||0,move=s.move||0,ads=s.ads||0,run=s.sprint||0,fire=s.fire||0,draw=s.drawing==null?1:s.drawing,reload=s.reload>=0?Math.sin(Math.PI*s.reload):0,bob=Math.sin(t*(8+run*4))*move,injury=s.injury||0,crouch=s.crouch||0;

 const m=mechanisms[i],long=i!==0
 // The layer stays in camera space. Reproject the city sun and the HDR panorama into it.
 let inv=inverseView.copy(camera.quaternion).invert()
 key.position.copy(sun.position).sub(sun.target.position).normalize().applyQuaternion(inv)
 key.color.copy(sun.color)
 key.intensity=sun.intensity*1.1+fire*1.5
 fill.color.copy(hemi.color);fill.groundColor.copy(hemi.groundColor)
 fill.intensity=lerp(1.49,.79,night)
 rim.intensity=lerp(1.25,.56,night)
 layer.environmentIntensity=lerp(.79,.265,night)
 layer.environmentRotation.setFromQuaternion(inv.multiply(envBasis.setFromEuler(scene.environmentRotation)))
 let cycle=fire>0?Math.sin((1-fire)*Math.PI):0
 if(i===2)cycle=Math.sin(Math.PI*clamp((s.cycling-.14)/.57))
 m.rail.position.z=i===0?(s.empty&&s.reload<.72?.085:.066*cycle):0
 m.mag.position.y=-reload*.28;m.mag.rotation.z=-reload*.22
 m.pump.position.z=.112*cycle+.062*reload
 m.support.position.copy(m.pose);if(i===2)m.support.position.z+=m.pump.position.z
 m.support.position.y-=reload*.17;m.support.position.z+=reload*(long?.21:.08);m.support.rotation.x=-reload*.45
 m.flash.visible=fire>.59;m.flash.scale.setScalar(.5+fire*.72);m.flash.rotation.z=t*33
 const rest=1-ads,wide=Math.min(1,aspect/1.5),reach=(long?.62:.61)+ads*(long?.235:.08)+(1-wide)*.43
 let sw=(s.swayX||0)*rest,sy=(s.swayY||0)*rest
 rig.position.set((long?.276:.217)*rest*wide+sw*.053+bob*.012*rest+.089*reload,
 -(long?.254:.206)*rest-ads*[.14,.172,.16,.154,.4][i]+Math.abs(bob)*.017*rest-(1-draw)*.52-reload*.093-crouch*.01*rest-injury*.013+.003*Math.sin(t*1.8)*rest,
 -reach+fire*.038-run*.036)
 rig.rotation.set((.043+sy*.025-run*.29)*rest+fire*.093+reload*.192, .208*rest*wide-sw*.045+run*.32+reload*.16,(-.064+bob*.025-run*.28+Math.sin(t*1.8)*.009)*rest-reload*.85+(1-draw)*.5+injury*.065)
 let old=renderer.autoClear;try{renderer.autoClear=false;renderer.clearDepth();renderer.render(layer,cam)}finally{renderer.autoClear=old}
 };
})();
// Share the welded armory meshes across the first-person and world passes.
loadout.forEach((holder,i)=>{
 const model=makeDisplayGun(i,paintGun(i)),k=[.69,.76,.83,.78,.81][i]
 const grip=[.4,.89,1.086,.63,1.24][i]*.24
 model.scale.setScalar(k)
 model.position.set(0,-.161+.132*k,grip+.055*k)
 holder.add(model)
 holder.userData.finish=model.userData.paintMaterial
 holder.userData.tip=V(0,.024,-[.412,1.03,.99,.69,1.36][i]-.03).multiplyScalar(k).add(model.position)
})

// Real-time view and input. Only relative user movement changes the aim point.
const aim={pitch:0,ads:0,kick:0,bloom:0,drawing:0,move:0,sprint:0,crouch:0,step:0,injury:0,from:0,flinch:0,swayX:0,swayY:0,buffer:0,empty:0,burst:0,delay:0,kill:0,critical:0,info:'',notice:0,dial:false,dx:0,dy:0,choice:-1,fallback:false,pending:false,locked:false,drop:0}
const armed=()=>mode==='play'&&equipped>=0&&!isWet()&&!race
const firstPerson=()=>armed()&&!car&&prefs.first
const opticFov=()=>equipped===4&&prefs.scopeWide?32:powers[equipped][10]
const captured=()=>document.pointerLockElement===$('game')
function releaseAim(){
 aim.locked=false
 if(captured())document.exitPointerLock()
}
function resetPointer(){
 keys.Fire=keys.ADS=keys.KeyK=false;aim.buffer=0;aim.dial=false;aim.ads=0
 if(!armed())releaseAim()
}
function captureAim(){
 if(!armed()||captured()||aim.pending)return
 let g=$('game')
 if(!g.requestPointerLock){aim.fallback=true;return}
 aim.pending=true
 try{g.requestPointerLock()?.catch(()=>{aim.pending=false;aim.fallback=true})}
 catch{aim.pending=false;aim.fallback=true}
}
document.addEventListener('pointerlockerror',()=>{aim.pending=false;aim.fallback=true})
document.addEventListener('pointerlockchange',()=>{
 aim.pending=false
 if(captured()){
 if(!armed()){releaseAim();return}
 aim.fallback=false;aim.locked=true
 }else{
 let was=aim.locked;aim.locked=false;keys.Fire=keys.KeyK=keys.ADS=false;aim.buffer=0
 if(was&&armed())pause()
 }
})
function aimInput(e){
 if(!armed())return
 if(aim.dial){
 if(captured()){aim.dx+=e.movementX;aim.dy+=e.movementY}
 else{aim.dx=e.clientX-innerWidth/2;aim.dy=e.clientY-innerHeight/2}
 let len=hypot(aim.dx,aim.dy)
 if(len>112){aim.dx*=112/len;aim.dy*=112/len}
 aim.choice=len<26?-1:(round(atan2(aim.dx,-aim.dy)*5/TAU)+5)%5
 return
 }
 if(!captured()&&(!aim.fallback||e.target!==$('game')))return
 let factor=.00216*(prefs.sense*.01)*lerp(1.28,prefs.zoom*.01*Math.tan(rad(opticFov()/2))/Math.tan(rad(35)),aim.ads)
 let yaw=e.movementX*factor
 if(car){if(!(keys.ADS||keys.Fire||keys.KeyK||e.buttons))return;orbit=wrap(orbit+yaw)}
 else camYaw=hero.a=wrap(camYaw+yaw)
 aim.pitch=clamp(aim.pitch-e.movementY*factor,-1.28,1.31)
 aim.swayX=clamp(aim.swayX+e.movementX*.007,-1,1);aim.swayY=clamp(aim.swayY+e.movementY*.007,-1,1)
}
addEventListener('mousemove',aimInput)
addEventListener('pointerdown',e=>{
 if(mode==='play'&&fireTool&&e.target===$('game')&&e.button===0){keys.Fire=true;fireUse();return}
 if(!armed()||aim.dial||e.target!==$('game'))return
 if(!captured()&&!aim.fallback){captureAim();return}
 if(e.button===0){keys.Fire=true;aim.buffer=.18}
 if(e.button===2)keys.ADS=true
})
addEventListener('pointerup',e=>{if(e.button===0)keys.Fire=false;if(e.button===2)keys.ADS=false})
addEventListener('pointercancel',()=>{keys.Fire=keys.ADS=false;aim.buffer=0})
function nextWeapon(dir){
 let i=equipped<0?(dir>0?-1:0):equipped
 for(let j=0;j<5;j++){i=(i+dir+5)%5;if(runGame||owned('p'+i)){equip(i);return}}
}
addEventListener('wheel',e=>{
 if(mode!=='play'||race||isWet()||aim.dial||!e.deltaY)return
 e.preventDefault();if(aim.delay<=0){nextWeapon(Math.sign(e.deltaY));aim.delay=.16}
},{passive:false})
function combatKey(k){
 if(k==='KeyI'&&['play','locker','pause'].includes(mode)){
 if(mode==='locker'){back();captureAim()}else openLocker()
 return true
 }
 if(mode!=='play')return false
 if(k==='Tab'){
 if(!aim.dial){
 keys.Fire=keys.ADS=keys.KeyK=false;aim.buffer=0;aim.dial=true;aim.choice=equipped;aim.dx=aim.dy=0
 }
 return true
 }
 if(k==='KeyF'&&aim.dial)aim.dial=false
 if(aim.dial){if(k==='Escape'){aim.dial=false;return true}
 if(/^Digit[0-5]$/.test(k))aim.choice=Number(k.slice(-1))-1
 return !/^Key[WASD]$/.test(k)}
 if(k==='KeyB'&&armed()&&!car){
 camYaw=hero.a=wrap(camYaw+PI)
 aim.swayX=aim.swayY=0
 return true
 }
 if(k==='KeyQ'){useKit();return true}
 if(k==='KeyZ'&&equipped===4){prefs.scopeWide=!prefs.scopeWide;save();battleSound('switch',player,4);return true}
 if(k==='KeyC'&&!car&&equipped>=0){prefs.first=!prefs.first;save();toast(prefs.first?'第一人称':'越肩视角',1.2);return true}
 if(k==='KeyK'&&equipped>=0){keys.KeyK=true;aim.buffer=.18;return true}
 return false
}
addEventListener('keyup',e=>{
 if(e.code==='Tab'&&aim.dial){
 aim.dial=false
 if(aim.choice>=0||!runGame)equip(aim.choice)
 }
})
function fpsWalk(dt,f,right){
 if(cover6&&slideCover6(dt,f))return
 const arrows=+held('ArrowRight')-held('ArrowLeft'),ad=+held('KeyD')-held('KeyA')
 const strafe=prefs.strafe||held('ADS')||held('AltLeft','AltRight')
 let turn=arrows||(!strafe?ad:0)
 if(held('ArrowRight','ArrowLeft','KeyA','KeyD'))right=strafe?ad:0
 if(turn&&!aim.dial){
 let v=(f?3.15:3.92)*lerp(1,clamp(opticFov()/88,.12,.52),aim.ads)
 camYaw=wrap(camYaw+turn*v*dt/(slow6>0?.32:1))
 }

 let crouch=held('ControlLeft','ControlRight'),dash=!crouch&&f>0&&held('ShiftLeft','ShiftRight')&&!held('ADS','Fire','KeyK')&&aim.buffer<=0&&reloading<=0&&fireFlash<=0
 let mag=max(1,hypot(f,right)),speed=(dash?5.2:crouch?1.65:f<0?1.85:2.5)*lerp(1,.7,aim.ads)/mag
 let x=hero.x,z=hero.z
 hero.a=camYaw
 if(f||right)footTravel((sin(camYaw)*f+cos(camYaw)*right)*speed*dt,(-cos(camYaw)*f+sin(camYaw)*right)*speed*dt)
 aim.move=clamp(hypot(hero.x-x,hero.z-z)/dt/4.4)
 aim.crouch=damp(aim.crouch,+crouch,16,dt);aim.sprint=damp(aim.sprint,dash?aim.move:0,14,dt)
 if(aim.move>.1&&hero.y<=supportY(hero)+.04){
 aim.step-=dt*speed*mag
 if(aim.step<=0){aim.step=dash?1.52:.76;if(!crouch)battleSound('step',player)}
 }
}
function updateView(dt){
 const a=aim
 if(car){a.move=a.sprint=a.crouch=0}
 const zoom=keys.ADS&&!a.dial&&reloading<=0&&a.drawing>.42
 a.ads=damp(a.ads,zoom?1:0,equipped===4?10:18,dt)
 a.kick=damp(a.kick,0,equipped===4?6.5:9.2,dt)
 a.bloom=max(0,a.bloom-dt*2.65)
 a.swayX=damp(a.swayX,0,13,dt);a.swayY=damp(a.swayY,0,13,dt)
 a.flinch=max(0,a.flinch-dt*3);a.drawing=min(1,a.drawing+dt/[.175,.279,.338,.195,.42][equipped])
 if(car){
 lockDrive6(dt,true)
 }
 let yaw=viewHeading6()
 let pitch=clamp(a.pitch+a.kick,-1.31,1.38)
 let shake=(a.flinch*.024+impact*.065+fireFlash*.066)*prefs.shake/100
 camera.rotation.set(pitch,-yaw,shake*cos(elapsed*50),'YXZ')
 let eye=car?player.y+[1.42,1.66,2,1.42][car.type]:hero.root.position.y+1.653-a.crouch*.552
 let center=V(player.x,eye,player.z)
 camera.position.copy(center)
 hero.root.visible=!car&&!prefs.first
 if(!firstPerson()){
 let distBack=car?[6.7,9.3,-.64][camMode]:lerp(3.4,1.65,a.ads)
 let side=car?0:lerp(.72,.51,a.ads)
 let target=V(side,car&&camMode!==2?1.2:.16,distBack).applyQuaternion(camera.quaternion)
 let len=target.length();target.normalize()
 let barrier=coverRay(center,target,len,car,null,true,.18)
 let travel=barrier.material?max(0,barrier.distance-.025):len
 if(target.y<0)travel=min(travel,(eye-.22)/-target.y)
 camera.position.addScaledVector(target,travel)
 if(!car&&travel<1)hero.root.visible=false
 }
 a.lens=equipped===4?damp(a.lens||opticFov(),opticFov(),21,dt):0
 camera.fov=lerp(car?65:70+a.sprint*4,a.lens||opticFov(),a.ads)
 camera.updateProjectionMatrix()
}
function renderWeapon(dt){
 if(!firstPerson()||equipped===4&&aim.ads>.94)return
 drawHands(dt,{index:equipped,ads:aim.ads,move:aim.move,sprint:aim.sprint,crouch:aim.crouch,cycling:clamp(1-skillCD/powers[equipped][3]),fire:fireFlash/.118,reload:reloading>0?1-reloading/reloadDuration(equipped):-1,drawing:aim.drawing,skin:paintGun(equipped),empty:ammo[equipped]===0,injury:max(aim.flinch,aim.empty*.7),time:elapsed,swayX:aim.swayX,swayY:aim.swayY})
}

// Segment tests use metres along a unit vector. No camera adjustment or target attraction.
function boxDistance(x,y,z,u,v,w,b,h,d,roundShape=false){
 const ix=1/(u||1e-10),iy=1/(v||1e-10),iz=1/(w||1e-10)
 let t0=(-h-y)*iy,t1=(h-y)*iy
 let near=max(.0001,min(t0,t1)),far=max(t0,t1)
 if(far<near)return Infinity
 if(roundShape){
 let a=u*u+w*w||1e-16,t=x*u+z*w,r=t*t-a*(x*x+z*z-b*b)
 if(r<0)return Infinity
 let q=sqrt(r);near=max(near,(-t-q)/a);far=min(far,(-t+q)/a)
 }else{
 t0=(-b-x)*ix;t1=(b-x)*ix;near=max(near,min(t0,t1));far=min(far,max(t0,t1))
 if(far<near)return Infinity
 t0=(-d-z)*iz;t1=(d-z)*iz;near=max(near,min(t0,t1));far=min(far,max(t0,t1))
 }
 return far>=near?near:Infinity
}
const brass=[],woodCover=[],bulletRay=new T.Raycaster(),glassBroken=glass.clone()
bulletRay.camera=camera;glassBroken.transparent=true;glassBroken.opacity=.22;glassBroken.depthWrite=false
for(let z of zones)for(let [dx,dz] of [[-4,8],[6,3],[-9,-4],[10,-9],[-8,15],[9,13]]){
 let x=z.x+dx,k=z.z+dz
 if(collider(x,k,1.6)||roadDist(x,k)<9||cars.some(v=>v.mode!=='off'&&dist(v,{x,z:k})<3))continue
 let root=group(scene,x,0,k)
 for(let j=0;j<5;j++)box(root,j%2?0xbc7740:0xa96438,0,.12+j*.24,0,1.48,.227,1.16)
 for(let s of [-1,1])box(root,0x42303a,s*.57,.604,0,.097,1.235,1.2)
 box(root,0xf6dfaa,.12,.69,.586,.32,.244,.015)
 let b={x,z:k,w:.74,d:.6,c:1,s:0,h:1.23,root,hp:9}
 solids.push(b);woodCover.push(b)
}
function resetCover(){
 for(let b of woodCover)if(!b.root.visible&&dist(player,b)>3&&!cars.some(v=>v.mode!=='off'&&dist(v,b)<3)){b.root.visible=true;b.hp=9;solids.push(b)}
}
function coverRay(at,dir,limit,from,to,fast=false,pad=0){
 let distance=limit,material='',object=null,carMesh=null
 let u=dir.x,v=dir.y,w=dir.z
 function record(d,m,o=null,hit=null){if(d<distance){distance=d;material=m;object=o;carMesh=hit}}
 if(v<0)record(max(0,(at.y-pad)/(-v)),'stone')
 let x2=at.x+u*distance,z2=at.z+w*distance
 let x0=min(at.x,x2),x1=max(at.x,x2),z0=min(at.z,z2),z1=max(at.z,z2)
 for(let r of ramps){
 if(x0>r.x+2.5+pad||x1<r.x-2.5-pad||z0>r.z+5.1+pad||z1<r.z-5.1-pad)continue
 let dy=at.y-1,dz=at.z-r.z,c=cos(.21),s=r.s*sin(.21)
 record(boxDistance(at.x-r.x,dy*c-dz*s,dz*c+dy*s,u,v*c-w*s,w*c+v*s,2.5+pad,.095+pad,5.1+pad),'metal')
 }
 for(let b of solidRange(x0-pad,z0-pad,x1+pad,z1+pad)){
 if(x0>b.x+b.rx+pad||x1<b.x-b.rx-pad||z0>b.z+b.rz+pad||z1<b.z-b.rz-pad)continue
 let dx=at.x-b.x,dz=at.z-b.z,base=b.y||0
 record(boxDistance(dx*b.c+dz*b.s,at.y-(b.h+base)*.5,dz*b.c-dx*b.s,u*b.c+w*b.s,v,w*b.c-u*b.s,b.w+pad,(b.h-base)*.5+pad,b.d+pad,b.round),b.root?'wood':'stone',b)
 }
 if(z0< -111.67+pad&&z1> -112.33-pad&&x0<314+pad&&x1>290-pad){
 let a=Math.atan(11/23.65),x=at.x-302,y=at.y-11.975
 for(let s of [-1,1]){
 let dx=x-5.5*s,c=cos(a),q=sin(a)*s
 record(boxDistance(dx*c+y*q,y*c-dx*q,at.z+112,u*c+v*q,v*c-u*q,w,.325+pad,13.04+pad,.325+pad),'metal')
 }}
 if(op&&op.at!==to&&op.at!==from&&to?.goal!==op.at&&op.i<2){
 let p=op.at
 if(op.i===1)record(boxDistance(at.x-p.x,at.y-1.3,at.z-p.z,u,v,w,.8,1.3,.7),'metal')
 else{record(boxDistance(at.x-p.x,at.y-.66,at.z-p.z,u,v,w,1,.51,2.3),'metal')
 record(boxDistance(at.x-p.x,at.y-1.48,at.z-p.z-.54,u,v,w,.88,.38,1.23),'metal')}
 }
 for(let b of cars){
 if(b===from||b===to||b.mode==='off'||b.x<x0-2.8||b.x>x1+2.8||b.z<z0-2.8||b.z>z1+2.8)continue
 let dx=at.x-b.x,dz=at.z-b.z
 if(abs(dx*w-dz*u)>2.8)continue
 if(at.y-b.y>2.5+pad&&at.y+v*distance-b.y>2.5+pad||at.y-b.y<-.2-pad&&at.y+v*distance-b.y<-.2-pad)continue
 let c=cos(b.a),s=sin(b.a),x=dx*c+dz*s,z=dz*c-dx*s,ax=u*c+w*s,az=w*c-u*s,y=at.y-b.y
 if(fast){
 let i=b.type,hood=[.83,.95,1.15,.83][i],roof=[1.29,1.54,1.81,1.29][i]
 record(boxDistance(x,y-(hood+.15)/2,z,ax,v,az,1.018+pad,(hood-.15)/2+pad,2.36+pad),'metal',b)
 let front=[-.244,-.32,-.36,-.244][i],back=[.565,.82,1.61,.565][i],base=[1.77,1.91,2.19,1.77][i]
 for(let j=0;j<3;j++){
 let t=(j+.5)/3,z0=lerp(-1.12,front,t),z1=lerp(base,back,t)
 record(boxDistance(x,y-lerp(hood,roof,t),z-(z0+z1)/2,ax,v,az,lerp(.899,[.71,.76,.799,.71][i],t)+pad,(roof-hood)/6+pad,(z1-z0)/2+pad),'metal',b)
 }
 }else{
 b.root.updateWorldMatrix(true,true);bulletRay.set(at,dir);bulletRay.far=distance
 for(let h of bulletRay.intersectObject(b.body,true)){
 if(!h.object.visible||h.object.isSprite||h.object.material===shadowMat||h.object.material.transparent&&h.object.material!==glassBroken)continue
 let hidden=false
 for(let node=h.object.parent;node&&node!==b.root;node=node.parent)if(!node.visible){hidden=true;break}
 if(hidden)continue
 record(h.distance,isCarGlass(h.object.material)||h.object.material===glassBroken?'glass':'metal',b,h);break
 }}
 }
 return {distance,material,object,carMesh}
}
function visionPoint(h){
 if(h.isVector3)return h
 if(h.root&&h.g)return V(h.x,h.root.position.y+1.39-(h===hero?aim.crouch*.55:0),h.z)
 return V(h.x,(h.y||0)+(h.tyres?[1.21,1.4,1.75,1.21][h.type]:1.38),h.z)
}
function clearSight(from,to){
 if((to===player||to===hero)&&invisible6()&&from!==player&&from!==camera.position)return false
 let a=visionPoint(from),b=visionPoint(to),d=b.sub(a),len=d.length()
 return len<.08||!coverRay(a,d.normalize(),len-.035,from,to,true).material
}
function traceShot(origin,dir,pad=0){
 let wall=coverRay(origin,dir,120,car,null),best=wall.distance,target=null,precision=false,soft=null
 let possible=runGame?bots:[...rivals,...citizens,...policeUnits]
 if(!runGame&&onSite&&!onSite.down)possible.push(onSite)
 if(!runGame&&op?.i===2&&op.stage!=='escape')possible.push(reporter)
 for(let h of possible){
 if(!h.root.visible||h.hp<=0||!runGame&&!(h.active||h.civil))continue
 let center=h.root.position.clone()
 if(!runGame)center.y+=1
 let delta=center.clone().sub(origin),depth=delta.dot(dir)
 if(depth<-.25||depth>best+1.4||delta.lengthSq()-depth*depth>2.8)continue
 h.root.updateMatrixWorld(true)
 bulletRay.set(origin,dir);bulletRay.far=best
 let obj=runGame?h.root:h.g
 let meshHit=bulletRay.intersectObject(obj,true).find(i=>i.object.visible&&!i.object.isSprite&&!i.object.material.transparent)
 if(meshHit&&meshHit.distance<best){
 best=meshHit.distance;target=h;precision=!runGame&&meshHit.point.y-h.root.position.y>1.52;continue
 }
 if(pad<=.0002||depth<=0||depth>=wall.distance)continue
 let test=origin.clone().addScaledVector(dir,depth)
 let dx=max(0,abs(test.x-center.x)),dz=abs(test.z-center.z)
 let gap=hypot(dx,dz,max(0,abs(test.y-center.y)-(runGame?.08:.64)))-(runGame?.94:.28)
 let margin=min(.23,depth*pad)
 if(gap<margin&&(!soft||depth<soft.depth)&&clearSight(origin,center))soft={h,depth}
 }
 if(!target&&soft){target=soft.h;best=soft.depth}
 let pulse=null
 if(clash)for(let o of clashLights)if(o.visible){
 let v=o.position.clone().sub(origin),d=v.dot(dir)
 if(d>.08&&d<best&&v.lengthSq()-d*d<.25*.25){pulse=o;best=d;target=null}
 }
 let point=origin.clone().addScaledVector(dir,best)
 if(!firstPerson()){
 let muzzle=visionPoint(player),check=point.clone().sub(muzzle),limit=check.length()
 let stop=coverRay(muzzle,check.normalize(),limit-.025,car,null)
 if(stop.material)return {...stop,point:muzzle.addScaledVector(check,stop.distance),blocked:true}
 }
 if(!runGame&&typeof traceFuelShot==='function'){
 let fuel=traceFuelShot(origin,dir,best)
 if(fuel)return fuel
 }
 if(pulse)return {point,pulse,distance:best}
 return target?{point,target,precision,distance:best}:{...wall,point}
}
function chips(pos,type,count){
 let n=type==='case'?1:count
 for(let i=0;i<n;i++){
 let o=brass.find(o=>!o.visible)
 if(!o){if(brass.length>=88)return;o=mesh(scene,cube,0xe4b35e,0,0,0,1,1,1,false);brass.push(o)}
 o.visible=true;o.position.copy(pos)
 let shell=type==='case',m=shell?.032:rand(.035,.081)
 o.scale.set(m,shell?.073:m*.66,m*.65)
 o.material=type==='glass'?glow(0xaafafa):type==='metal'?glow(0xffcb78):lit(type==='wood'?0xd59558:shell?0xd4a358:0xe8dbd1)
 o.userData={t:shell?1.45:rand(.17,.44),v:shell?V(2.3,1.6,.16).applyQuaternion(camera.quaternion):V(rand(-2,2),rand(.56,3.6),rand(-2,2)),bounce:shell}
 }
}
function stepParticles(dt){
 for(let o of brass)if(o.visible){
 let b=o.userData;b.v.y-=dt*12;o.position.addScaledVector(b.v,dt);o.rotation.x+=dt*10;o.rotation.y+=dt*13
 if(o.position.y<.041&&b.bounce){b.v.y*= -.31;b.v.x*=.55;b.bounce=false}
 if((b.t-=dt)<0||o.position.y<0)o.visible=false
 }
}
function isCarGlass(m){return m===glass||typeof gtMaterials!=='undefined'&&m===gtMaterials.glass}
function impactAt(result,dmg,loud){
 let {point,object:b,material:m}=result
 if(!m)return
 if(m==='fuel'){igniteFuelShot(b,point);return}
 if(!runGame&&b?.tyres&&typeof bulletVehicleHit==='function'){
  bulletVehicleHit(b,result,dmg,loud)
  return
 }
 if(m==='wood'&&b.root.visible&&(b.hp-=dmg)<=0){solids.splice(solids.indexOf(b),1);resetSolidGrid();b.root.visible=false;chips(point,m,16)}
 if(m==='glass'&&b){b.root.traverse(o=>{if(isCarGlass(o.material)){o.userData.intactGlass=o.material;o.material=glassBroken}});b.shattered=true;rememberCar(b);chips(point,m,12)}
 chips(point,m,loud?5:2)
 if(loud)battleSound(m==='wood'?'stone':m,point)
}

let vaultIndex=0,previewDrag=null,previewAngle=.31,previewTilt=-.16
const displayScene=new T.Scene(),displayCam=new T.OrthographicCamera(-1,1,1,-1,.01,9),displayRotor=group(displayScene)
let sampleGun=null
const displayLight=new T.DirectionalLight(0xffe5d0,3.2),rimDisplay=new T.DirectionalLight(0x5eedff,3.6)
displayLight.position.set(4,3,5);rimDisplay.position.set(1,2,-4)
displayScene.add(displayLight,rimDisplay,new T.HemisphereLight(0xfffaff,0x6468aa,3.2));displayCam.position.z=3
function newPreview(){
 if(sampleGun){displayRotor.remove(sampleGun);sampleGun.userData.paintMaterial.dispose()}
 sampleGun=makeDisplayGun(vaultIndex,paintGun(vaultIndex))
 displayRotor.add(sampleGun);sampleGun.position.copy(sampleGun.userData.bounds.center).multiplyScalar(-1)
 let el=$('displayItem')
 el.onpointerdown=e=>{previewDrag=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId)}
 el.onpointermove=e=>{
 if(!e.buttons||!previewDrag)return
 previewAngle+=(e.clientX-previewDrag[0])*.012;previewTilt=clamp(previewTilt+(e.clientY-previewDrag[1])*.009,-1.3,1.3)
 previewDrag=[e.clientX,e.clientY]
 }
 el.onpointerup=el.onpointercancel=()=>previewDrag=null
}
function displayFrame(){
 let el=$('displayItem');if(mode!=='locker'||!el||!sampleGun)return
 let w=el.clientWidth,h=el.clientHeight,scale=min(1.65,devicePixelRatio+.25)
 if(!h||!w)return
 if(el.width!==floor(w*scale)||el.height!==floor(h*scale)){el.width=floor(w*scale);el.height=floor(h*scale)}
 let b=sampleGun.userData.bounds.size,span=max(b.z*.62,b.y*.69*w/h)
 displayCam.left=-span;displayCam.right=span;displayCam.top=span*h/w;displayCam.bottom=-displayCam.top;displayCam.updateProjectionMatrix()
 displayRotor.rotation.set(previewTilt,PI*.5+previewAngle+sin(elapsed*.76)*.11,0)
 let prev=renderer.getClearAlpha(),sz=renderer.getSize(new T.Vector2()),factor=min(sz.x/w,sz.y/h,2)
 let ww=floor(w*factor),hh=floor(h*factor)
 renderer.setClearAlpha(0);renderer.setViewport(0,0,ww,hh);renderer.render(displayScene,displayCam)
 let ctx=el.getContext('2d'),r=renderer.getPixelRatio()
 ctx.clearRect(0,0,el.width,el.height);ctx.drawImage(renderer.domElement,0,renderer.domElement.height-hh*r,ww*r,hh*r,0,0,el.width,el.height)
 renderer.setViewport(0,0,sz.x,sz.y);renderer.setClearAlpha(prev)
}
const diffNames=['休闲','标准','硬核']
function openLocker(){
 before=mode;vaultIndex=equipped<0?prefs.preferred:equipped;screen('locker');armoryPage()
}
function battleSettings(){
 panel.className='wide locker';panel.innerHTML='<div class="vaultHead"><h2>战斗设置</h2><button id="collection">← 军械库</button></div><div class="settingsGrid"><div id="difficult"></div><div id="sensitivity"></div></div><p id="diffInfo"></p>'+btn('back','保存并返回','I',true)
 function option(id,label,labels,target=prefs){
 let b=document.createElement('button');b.id='cfg'+id;b.className='action'
 function draw(){let current=target[id];b.innerHTML=label+'<span>'+labels[+current]+'</span>'}
 b.onclick=()=>{
 if(id==='level'&&clash){$('diffInfo').textContent='交战期间难度已锁定。结束街区冲突或特别行动后可以切换。';return}
 target[id]=typeof target[id]==='boolean'?!target[id]:(target[id]+1)%labels.length
 if(id==='level')target.failures=0
 draw();describe();save()
 }
 draw();$('difficult').appendChild(b)
 }
 function slider(id,label,low,high){
 $('sensitivity').insertAdjacentHTML('beforeend','<label>'+label+'<b id="num'+id+'">'+prefs[id]+'%</b><input type="range" min="'+low+'" max="'+high+'" value="'+prefs[id]+'" id="cfg'+id+'"></label>')
 $('cfg'+id).oninput=e=>{prefs[id]=+e.target.value;$('num'+id).textContent=prefs[id]+'%';save()}
 }
 function describe(){
 $('diffInfo').textContent=['休闲　最多 2 人同时攻击，每波存档，准备时间更长。','标准　最多 3 人同时攻击，保存阶段进度。'+(prefs.adaptive?'连续失败后会延长波间休整。':'固定战斗节奏。'),'硬核　最多 5 人同时攻击，失败后从行动开头重试。'][prefs.level]+' 所有模式均为手动瞄准，容差只调整命中区域。'
 }
 option('level','难度',diffNames);option('adaptive','标准难度自适应',['关','开']);option('tolerance','命中容差',['精确','标准','宽松'],data)
 option('strafe','持枪 A / D',['转身','横移']);option('first','持枪视角',['越肩','第一人称']);option('weather','天气',['晴朗','阵雨','自动']);option('help','底部操作提示',['精简','完整'])
 slider('sense','鼠标灵敏度',10,220);slider('zoom','开镜灵敏度',15,160);slider('volume','战斗音量',0,100);slider('shake','受击震动',0,100);slider('motion','冲刺模糊',0,100)
 describe();bind({collection:()=>armoryPage(),back})
}
function armoryPage(note=''){
 panel.className='wide locker'
 let i=vaultIndex,p=powers[i],s=guns[i],lv=levelGun(i),has=owned('p'+i),color='#'+hex(paintGun(i)).getHexString()
 let next=3*lv*lv,previous=3*(lv-1)**2
 let modTitles=['快速换弹','扩容弹匣','稳定握把'],modDesc=['换弹用时 −18%','容量 +'+[3,6,2,8,1][i]+' 发','后坐 −18%　散布 −15%']
 let price=[165,245,360],need=[1,3,5]
 let swatches=[p[1],0x57beff,0xff5787,0xffd97c,0xd5fff8],names=['原厂','海潮','霓虹','鎏金','月白'],allow=[true,lv>=2,s.record>=5,lv>=8,lv>=10&&s.record>=10]
 panel.innerHTML='<div class="vaultHead"><h2>军械库<small>'+dollars(data.cash)+'</small></h2><button id="settings">战斗设置　↗</button></div><div class="tabs">'+powers.map((v,j)=>'<button class="'+(i===j?'primary':'')+'" id="wp'+j+'">'+(j+1)+'　'+v[0]+'</button>').join('')+'</div>'+
 '<div class="vaultGrid"><div><div class="displayArea" style="--accent:'+color+'"><canvas id="displayItem"></canvas><span>SB　 /　0'+(i+1)+'　 ·　'+p[5]+'</span><small>拖动旋转</small></div>'+
 '<div class="gunSpecs">'+[['伤害',i===2?'9×'+p[4]:p[4]],['弹匣',capacity(i)+' 发'],['换弹',reloadDuration(i).toFixed(2)+' s'],['射速',round(60/p[3])+'/分'],['有效距离',p[7]+' m'],['后坐',+(p[9]*(hasMod(i,2)?.82:1)).toFixed(2)+'°']].map(z=>'<div>'+z[0]+'<b>'+z[1]+'</b></div>').join('')+'</div></div>'+
 '<div class="modBox"><div class="mastery">熟练度　LV '+pad(lv)+'<span>'+(lv===10?'已满级':floor(s.xp)+' / '+next+' XP')+'</span></div><div class="bar"><i style="width:'+min(100,100*(s.xp-previous)/(next-previous))+'%;background:'+color+'"></i></div>'+
 '<p>实战命中 '+(s.shots?round(s.hits/s.shots*100)+'%':'—')+'　击倒 '+s.downs+'　靶场击破 '+s.practice+'　单局最佳 '+s.record+'</p>'+
 modTitles.map((m,j)=>'<button class="mod" id="upgrade'+j+'" '+(!has||hasMod(i,j)||lv<need[j]||clash||runGame?'disabled':'')+'><b>'+m+'</b><span>'+modDesc[j]+'</span><strong>'+(hasMod(i,j)?'已装配':lv<need[j]?'LV '+need[j]:dollars(price[j]))+'</strong></button>').join('')+
 '<div class="swatches">'+swatches.map((c,j)=>'<button id="ink'+j+'" class="'+(j===s.skin?'chosen':'')+'" style="--paint:#'+hex(c).getHexString()+'">'+names[j]+(allow[j]?'':' · 锁')+'</button>').join('')+'</div></div></div>'+
 '<p id="vaultNote" role="status"></p><div class="row">'+btn('applyBottle','燃烧弹 ×'+fireBottles,'6')+btn('applyFuel','汽油桶 '+Math.ceil(fireFuel)+'%','7')+'</div><div class="row">'+btn('back','返回','I')+btn('applyGun',has||runGame?'装备'+p[0]:'前往商店',has||runGame?'↗':'P',true)+'</div>'
 $('vaultNote').textContent=note||(runGame||clash?'挑战期间不能改装。完成 45 秒靶场挑战可记录单局击破数。':'G 免费试枪，完成挑战可解锁涂装。击中帮派成员或靶场目标可提高熟练度。')
 function applyFireTool(key){
 if(car||vessel||isWet()||runGame||race){$('vaultNote').textContent='步行时可以装备燃烧弹或汽油桶。';return}
 screen('play');fireKey(key)
 }
 bind({back,settings:battleSettings,applyBottle:()=>applyFireTool('Digit6'),applyFuel:()=>applyFireTool('Digit7'),applyGun:()=>{
 if(has||runGame){screen('play');equip(i);return}
 if(clash){$('vaultNote').textContent='请先退出街区冲突。';return}
 category=0;shop()
 }})
 powers.forEach((_,j)=>{
 $('wp'+j).onclick=()=>{vaultIndex=j;previewAngle=.31;previewTilt=-.16;armoryPage()}
 $('ink'+j).onclick=()=>{
 if(!allow[j]){$('vaultNote').textContent=names[j]+'　/　'+['','达到熟练度 2','在单局中用本枪击破 5 架无人机并完成挑战','达到熟练度 8','熟练度 10，且单局击破 10 架无人机并完成挑战'][j];return}
 s.skin=j;save();armoryPage('已应用「'+names[j]+'」涂装')
 }
 })
 price.forEach((cost,j)=>$('upgrade'+j).onclick=()=>{
 if(!has||hasMod(i,j)||lv<need[j]||clash||runGame)return
 if(data.cash<cost){$('vaultNote').textContent='余额不足，还差 '+dollars(cost-data.cash);return}
 data.cash-=cost;s.mods|=1<<j;if(j===1)ammo[i]=capacity(i);save();armoryPage(modTitles[j]+' 已装配　− '+dollars(cost))
 })
 newPreview()
}

$('hud').insertAdjacentHTML('beforeend','<canvas id="reticle"></canvas><div id="captureTip" hidden></div><div id="wheelUI" hidden></div>')
let dial=$('wheelUI'),ctxAim=$('reticle').getContext('2d')
function drawReticle(){
 let w=innerWidth,h=innerHeight,c=ctxAim,r=c.canvas
 if(r.width!==w||r.height!==h){r.width=w;r.height=h;drawReticle.idle=false}
 // Canvas pixels persist. Reuse a steady crosshair until its spread, zoom or feedback changes.
 if(aim.dial&&aim.injury<=0&&data.life>=30&&!drawReticle.idle&&!drawReticle.wasFull&&drawReticle.dial)return
 drawReticle.dial=aim.dial
 const idle=armed()&&!aim.dial&&!clash&&aim.injury<=0&&data.life>=30&&aim.ads<.0001&&
  hitTime<=0&&aim.kill<=0&&aim.notice<=0&&reloading<=0
 if(idle){
  const gap=clamp(4+spreadAngle(equipped)*h/(2*Math.tan(rad(camera.fov/2))),4,52)
  if(drawReticle.idle&&drawReticle.gun===equipped&&drawReticle.gap===gap)return
  drawReticle.gap=gap;drawReticle.gun=equipped
 }
 drawReticle.idle=idle
 let full=aim.injury>0||data.life<30||equipped===4&&aim.ads>.7
 if(!full&&!drawReticle.wasFull)c.clearRect(w/2-105,h/2-105,210,210)
 else c.clearRect(0,0,w,h)
 drawReticle.wasFull=full
 c.save();c.translate(w/2,h/2)
 if(aim.injury>0||data.life<30){
 let g=c.createRadialGradient(0,0,h*.32,0,0,w*.62)
 g.addColorStop(0,'transparent');g.addColorStop(1,'rgba(191,4,41,'+max(aim.injury*.68,data.life<30?.44+.1*sin(elapsed*5):0)+')')
 c.fillStyle=g;c.fillRect(-w/2,-h/2,w,h)
 if(aim.injury>0){
 c.save();c.rotate(aim.from-viewHeading6());c.beginPath();c.arc(0,0,h*.18,-1.92,-1.22)
 c.strokeStyle='rgba(255,70,67,'+aim.injury+')';c.lineWidth=6;c.stroke();c.restore()
 }}
 if(!armed()||aim.dial){c.restore();return}
 if(clash){
 for(let foe of rivals)if(foe.active&&foe.windup>0&&(!op||foe.idx%2===1)){
 let a=wrap(atan2(foe.x-player.x,player.z-foe.z)-viewHeading6())
 if(abs(a)>rad(camera.fov*.47)){
 c.save();c.rotate(a);c.translate(0,-h*.148)
 c.beginPath();c.moveTo(0,-9);c.lineTo(-10,5);c.lineTo(0,1);c.lineTo(10,5);c.closePath()
 c.fillStyle=foe.windup<.42?'#ff536a':'#ffce65';c.fill();c.restore();drawReticle.wasFull=true
 }
 }
 }
 let scoping=equipped===4&&aim.ads>.73
 if(scoping){
 c.save();c.globalAlpha=clamp((aim.ads-.73)/.2)
 let radius=h*.414
 c.fillStyle='#080914ed';c.beginPath();c.rect(-w/2,-h/2,w,h);c.arc(0,0,radius,0,TAU);c.fill('evenodd')
 c.font='bold 14px Arial';c.fillStyle='#a9ffec';c.textAlign='center';c.fillText(prefs.scopeWide?'2.4×   /   Z':'5×   /   Z',-.8*radius,.81*radius)
 c.strokeStyle='#151620';c.lineWidth=6;c.beginPath();c.arc(0,0,radius,0,TAU);c.stroke()
 c.lineWidth=1.25;c.beginPath()
 for(let i=0;i<4;i++){
 c.rotate(PI/2);c.moveTo(0,5);c.lineTo(0,radius)
 for(let j=1;j<10;j++){let x=j%3?3:6;c.moveTo(-x,j*radius/10);c.lineTo(x,j*radius/10)}
 }
 c.stroke();c.restore()
 }
 let gap=idle?drawReticle.gap:clamp(4+spreadAngle(equipped)*h/(2*Math.tan(rad(camera.fov/2))),4,52)
 c.shadowBlur=3;c.shadowColor='#101326';c.lineWidth=2;c.strokeStyle='#fff';c.fillStyle=scoping?'#ff433c':'#fff'
 if(!scoping){
 c.beginPath()
 for(let i=0;i<4;i++){c.rotate(PI/2);c.moveTo(0,gap);c.lineTo(0,gap+7-aim.ads*3)}
 if(equipped===2){c.moveTo(gap,0);c.arc(0,0,gap,0,TAU)}
 c.stroke()
 }
 c.beginPath();c.arc(0,0,1.8,0,TAU);c.fill()
 if(hitTime>0||aim.kill>0){
 c.rotate(PI/4);c.strokeStyle=aim.kill>0?'#ff4265':aim.critical>0?'#ffdc61':'#89ffec';c.lineWidth=aim.kill>0?3:2;c.beginPath()
 for(let i=0;i<4;i++){c.rotate(PI/2);c.moveTo(0,7);c.lineTo(0,aim.kill>0?19:14)}c.stroke();c.rotate(-PI/4)
 }
 c.textAlign='center';c.font='bold 13px "Microsoft YaHei"';c.fillStyle='#fff'
 if(aim.notice>0)c.fillText(aim.info,0,45)
 if(reloading>0){c.beginPath();c.strokeStyle='#84ffdf';c.arc(0,0,26,-PI/2,TAU*(1-reloading/reloadDuration(equipped))-PI/2);c.stroke();c.fillText('换弹中',0,69)}
 c.restore()
}
// The five slots and ammunition readout remain mounted across pause and weapon changes.
dial.innerHTML=powers.map((p,i)=>'<div style="left:'+(50+37*sin(i*TAU/5))+'%;top:'+(50-37*cos(i*TAU/5))+'%"><small>0'+(i+1)+'</small>'+p[0]+'<small></small></div>').join('')+'<strong><small>松开 Tab 确认</small></strong>'
const dialSlots=Array.from(dial.querySelectorAll('div')),dialLabel=document.createTextNode('')
dial.lastElementChild.prepend(dialLabel)
const powerReadout=$('power'),chargeFill=$('charge'),captureTip=$('captureTip')
captureTip.style.bottom='max(17vh,calc(var(--keys-top,10.3vh) + var(--prompt-height,0px)))'
powerReadout.innerHTML='<small></small><b></b> <em></em>'
const [weaponHeading,weaponRounds,weaponCapacity]=powerReadout.children
let lastGunPaint,lastGunColor
function combatHUD(){
 const show=armed(),game=$('game')
 game.style.cursor=show&&!aim.fallback?'none':fireTool===6&&!aim.dial?'crosshair':''
 game.style.filter=show&&prefs.motion&&aim.sprint>.18?'blur('+(aim.sprint*prefs.motion*.013)+'px)':''
 hudHidden($('focus'),true);hudHidden($('arsenal'),!show);hudHidden($('challenge'),!runGame||!show)
 const tip=show&&!captured()&&!aim.dial
 hudHidden(captureTip,!tip)
 if(tip)hudText(captureTip,aim.fallback?'浏览器限制了鼠标锁定　·　← → 转身　移动鼠标瞄准　K 开火':'单击画面进入鼠标控制　·　Esc 暂停')
 hudHidden(dial,!aim.dial)
 if(mode!=='play')return
 const reticle=show||aim.injury>0||data.life<30
 hudHidden(ctxAim.canvas,!reticle)
 if(reticle)drawReticle()
 if(aim.dial){
  let id=aim.choice
  hudText(dialLabel,id<0?'收起武器':runGame||owned('p'+id)?powers[id][5]:'尚未解锁 · P 购买')
  for(let i=0;i<dialSlots.length;i++){
   const slot=dialSlots[i];slot.classList.toggle('picked',i===id)
   hudText(slot.lastElementChild,runGame||owned('p'+i)?ammo[i]+' / '+capacity(i):'未解锁')
  }
 }
 if(!show)return
 const i=equipped,paint=paintGun(i),cap=capacity(i)
 if(lastGunPaint!==paint){
  lastGunPaint=paint;lastGunColor='#'+hex(paint).getHexString()
  chargeFill.style.background=lastGunColor
 }
 hudText(weaponHeading,powers[i][0]+'　/　LV '+pad(levelGun(i)))
 hudText(weaponRounds,pad(ammo[i]));hudText(weaponCapacity,' / '+cap)
 powerReadout.style.color=ammo[i]<cap*.22?'#ff8264':lastGunColor
 chargeFill.style.width=(reloading>0?100*(1-reloading/reloadDuration(i)):ammo[i]*100/cap)+'%'
 hudText($('howto'),reloading>0?'正在换弹':i===4?'Z 变倍　'+(prefs.scopeWide?'2.4×':'5×')+(runGame?'　G 退出':''):runGame?'G 退出试枪':car?'车内射击':prefs.first?'第一人称　/　C 越肩':'越肩　/　C 第一人称')
}

// Patrol officers use the same cover and damage rules as other combatants.
const policeUnits=[]
function policeOfficer(i,tactical){
 let h=human(false,i%6,'police');Object.assign(h,{policeOfficer:true,active:false,hp:0,max:6,idx:i,fall:0,cool:0,windup:0,tactical})
 h.root.visible=false
 if(tactical){
  const armor=group(h.chest)
  box(armor,0x1c262b,0,-.03,-.035,.53,.40,.39)
  box(armor,0x718691,0,.053,-.237,.34,.068,.018)
  for(const side of [-1,1])box(armor,0x263b42,side*.16,-.1,-.24,.12,.13,.078)
  box(h.head,0x243640,0,.139,.015,.374,.141,.394)
 }
 let service=group(h.limbs[1].elbow,0,-.365,0)
 service.rotation.x=-PI/2
 box(service,0x181b1d,0,.035,-.065,.057,.056,.254)
 box(service,0x42474a,0,.067,-.065,.056,.03,.238)
 box(service,0x1b1b20,0,-.024,.021,.052,.134,.061).rotation.x=-.17
 box(service,0x121216,0,.084,-.155,.012,.014,.02)
 batch(service)
 h.flash=halo(service,0xffb557,0,.039,-.23,.86,0)
 h.flash.material.opacity=0
 policeUnits.push(h)
 return h
}
const policeShots=[],policeOrb=new T.SphereGeometry(.038,6,4)
function policeClear(immediate=false){
 for(const h of policeUnits){
  if(immediate){
   h.active=h.boarded=h.tracking=h.retreat=false;h.root.visible=false
   h.vehicle=h.cover=null;h.windup=h.fall=0
  }else if(h.active){h.retreat=true;h.tracking=false;h.windup=0;h.cover=null}
  else if(h.boarded){h.boarded=false;h.vehicle=null}
 }
 for(let p of policeShots)scene.remove(p.mesh)
 policeShots.length=0
}
function policeHit(h,damage,caused=true){
 if(!h.active)return
 if(caused&&driveTime-lawCrimeAt>.32)wanted(1,'袭击警员',h)
 h.hp=max(0,h.hp-damage);h.hit=.25;h.stun=.35;h.windup=0
 if(!h.hp){
  h.active=false;h.fall=2.5;h.cool=0
  if(h.vehicle){h.vehicle.officer=null;h.vehicle.lawUnitLost=true;h.vehicle=null}
  if(quietLeft62<=0&&heat>=3)toast('警员倒地 · 警方请求增援',1.5)
 }
}
function policeDeploy(c){
 const p=exitSpot(c)
 if(dist(p,c)>7)return
 const tactical=c.lawRole==='tactical',boarded=c.officer?.boarded
 const h=boarded?c.officer:policeUnits.find(o=>!o.active&&!o.boarded&&!o.root.visible&&o.tactical===tactical)||(policeUnits.length<12?policeOfficer(policeUnits.length,tactical):null)
 if(!h)return
 const health=tactical?13:6
 Object.assign(h,{x:p.x,z:p.z,y:0,a:c.a,active:true,boarded:false,retreat:false,hp:boarded?h.hp:health,max:health,hit:0,stun:0,windup:0,cool:1.3+h.idx%3*.39,fall:0,vehicle:c,lastSeen:null,search:0,cover:null,coverTime:0,flare:0,lawTarget:null,lawSurvey:-1,lawExit:null,stuck:0})
 h.g.rotation.z=0;h.g.position.y=0;h.root.visible=true;h.bump=0;animateHuman(h,0,0);c.officer=h;c.mode='park';c.v=c.side=0
}
function policeFootSafe(h,p){
 return !collider(p.x,p.z,.43,h.y)&&!occupiedOnFoot(p.x,p.z,h.y,h)&&!cars.some(c=>c.mode!=='off'&&dist(c,p)<(c.burning?9:3.5)&&
  (c.burning?dist(c,p)<dist(c,h):carBoxes(c).some(b=>circleBox(p.x,p.z,.45,b))))
}
function policeFindCover(h,mark){
 const dx=h.x-mark.x,dz=h.z-mark.z,len=hypot(dx,dz)||1
 const points=[]
 for(const v of cars){
  if(v.mode==='off'||v.burning||abs(v.v)>1||dist(h,v)>13)continue
  const x=v.x-mark.x,z=v.z-mark.z,d=hypot(x,z)||1
  points.push({x:v.x+x/d*2.8,z:v.z+z/d*2.8})
 }
 const side=h.idx%2?1:-1
 for(const r of [5,9,14])points.push({x:mark.x+(dx+side*dz*r/len),z:mark.z+(dz-side*dx*r/len)})
 const eye=V(mark.x,1.27,mark.z)
 return points.find(p=>policeFootSafe(h,p)&&!clearSight(V(p.x,.92,p.z),eye))
}
function policeWalk(h,goal,speed,dt){
 if(!goal||dist(h,goal)<.8)return 0
 const a=atan2(goal.x-h.x,h.z-goal.z),step=speed*dt
 const side=h.idx%2?1:-1
 for(const offset of [0,side*.61,-side*.61,side*1.28,-side*1.28,PI]){
  const yaw=a+offset,p={x:h.x+sin(yaw)*step,z:h.z-cos(yaw)*step}
  if(!policeFootSafe(h,p))continue
  collisionMove(h,p.x-h.x,p.z-h.z,.43)
  if(!h.tracking)h.a=yaw
  return speed
 }
 return 0
}
function policeBoard(h,c){
 h.active=false;h.tracking=false;h.root.visible=false;h.retreat=false
 h.boarded=cops.includes(c);h.vehicle=h.boarded?c:null
 c.officer=h.boarded?h:null;c.mode='cop';c.lawClock=0
}
function policeRetreat(h,dt){
 const c=h.vehicle
 if(c&&!c.wreck&&!c.burning&&!c.claimed&&distanceToDoor(h,c)<1.15){policeBoard(h,c);return}
 const goal=c&&!c.wreck&&!c.burning&&!c.claimed?policeDoor(h,c):h.lawExit??={x:h.x<player.x?-B:B,z:h.z<player.z?-B:B}
 if(dist(player,h)>95){h.active=false;h.root.visible=false;h.vehicle=null;return}
 animateHuman(h,policeWalk(h,goal,3.2,dt),dt)
}
function policeDoor(h,c){
 const side=(h.x-c.x)*cos(c.a)+(h.z-c.z)*sin(c.a)>0?1:-1
 return {x:c.x+side*cos(c.a)*1.75,z:c.z+side*sin(c.a)*1.75}
}
function distanceToDoor(h,c){return dist(h,policeDoor(h,c))}
function policeStep(dt){
 for(let p of policeShots){
 if(!p.mesh.visible)continue
 p.life+=dt;let t=clamp(p.life/p.span),start=p.mesh.position.clone()
 p.mesh.position.lerpVectors(p.from,p.to,t)
 let direction=p.mesh.position.clone().sub(start),length=direction.length()
 if(length>0&&coverRay(start,direction.normalize(),length,p.source,player,true).material){p.mesh.visible=false;continue}
 if(t>=1){p.mesh.visible=false;if(visionPoint(player).distanceTo(p.to)<(car?2:1.15))harm(p.source.tactical?14:10,false,p.source)}
 }
 for(let i=policeShots.length-1;i>=0;i--)if(!policeShots[i].mesh.visible){scene.remove(policeShots[i].mesh);policeShots.splice(i,1)}
 for(let h of policeUnits){
 if(!h.active){
  if(h.fall>0){h.fall-=dt;h.g.rotation.z=1.5*clamp((2.5-h.fall)/.4)}
  if(!h.boarded&&h.fall<=0&&dist(h,player)>43)h.root.visible=false
  continue
 }
 if(h.retreat||!heat){policeRetreat(h,dt);continue}
 h.hit=max(0,h.hit-dt);h.stun=max(0,h.stun-dt);h.cool-=dt;h.bump=max(0,(h.bump||0)-dt);carContact(h);if(!h.active)continue
 let d=dist(h,player),see=lawCanSee(h)
 h.tracking=!!see
 if(see){h.lastSeen??={};h.lastSeen.x=player.x;h.lastSeen.z=player.z;h.search=5}else{h.search=max(0,h.search-dt);h.windup=0}
 let goal=see?player:h.search>0?h.lastSeen:lawSearchPoint(h,lawSearch?.radius??32),velocity=0,speed=see?3.15:2.33
 const danger=cars.find(c=>c.burning&&dist(c,h)<9)
 if(danger){
  const a=atan2(h.x-danger.x,danger.z-h.z)
  goal={x:h.x+sin(a)*14,z:h.z-cos(a)*14};speed=5
  h.windup=0;h.cover=null
 }else if(see){
  h.a=atan2(player.x-h.x,h.z-player.z)
  if(heat>=3&&(h.coverTime-=dt)<=0){h.cover=policeFindCover(h,lastReport);h.coverTime=1.1+(h.idx%3)*.26}
  if(h.cover&&dist(h,h.cover)>.95&&h.cool>.25){goal=h.cover;speed=4.1}
  else if(d>11&&heat>=3&&h.idx%3!==0){
   const side=h.idx%2?1:-1
   goal={x:player.x+(h.x-player.x)*.27+cos(h.a)*side*11,z:player.z+(h.z-player.z)*.27+sin(h.a)*side*11}
  }else if(d<6){goal={x:2*h.x-player.x,z:2*h.z-player.z};speed=1.85}
  else if(d<12||h.windup>0)goal=null
 }else if(h.vehicle&&!h.vehicle.wreck&&!h.vehicle.burning&&!h.vehicle.claimed&&(!searching&&dist(h,lastReport)>34||dist(h,h.vehicle)>45||h.stuck>1.7)){
  goal=policeDoor(h,h.vehicle);speed=4.2
  if(distanceToDoor(h,h.vehicle)<1.12){policeBoard(h,h.vehicle);continue}
 }
 if(h.stun<=0){
  velocity=policeWalk(h,goal,speed,dt)
  h.stuck=velocity||!goal||dist(h,goal)<1?0:h.stuck+dt
 }
 if(see&&!danger&&d<(h.tactical?36:27)&&h.cool<=0&&h.stun<=0){
 if(!h.windup){h.windup=1.3;battleSound('call',h)}
 h.windup-=dt
 if(h.windup<=0){
 let from=visionPoint(h),to=visionPoint(player),orb=mesh(scene,policeOrb,glow(0xffcf83),from.x,from.y,from.z,1,1,1,false)
 policeShots.push({mesh:orb,from,to,life:0,span:clamp(from.distanceTo(to)/14,.6,1.5),source:h})
 battleSound('shot',h,0);h.flare=.075;h.cool=rand(h.tactical?2.2:3.3,h.tactical?3.6:4.8);h.windup=0
 }
 }
 animateHuman(h,abs(velocity),dt)
 h.flare=max(0,(h.flare||0)-dt);h.flash.material.opacity=h.flare*16
 // Keep root, hit volumes and firing origin unchanged. Only pose the rig.
 const raise=h.windup>0||h.flare>0?1:.44
 let lead=h.idx===1?-1:1,planted=clamp(1-h.stepSpeed/1.2),braced=h.idx===0?.16:h.idx===1?.30:.21
 let breath=sin(elapsed*2.8+h.idx*2.36),kick=h.flare*1.45
 let twist=lead*(.21+.06*breath)*planted
 h.chest.rotation.y+=twist
 h.chest.rotation.z+=lead*.07*planted
 h.head.rotation.y=-twist*.93
 h.head.rotation.z=-lead*.05*planted
 for(let {arm,elbow,leg,shin,foot,s} of h.limbs){
 let front=s===lead,flex=(front?braced:.07)*planted,stride=(front?.17:-.115)*planted
 leg.rotation.x+=stride+.5*flex
 leg.rotation.z+=s*planted*(front?.087:braced*.62)
 shin.rotation.x-=flex
 foot.rotation.x-=stride-.5*flex
 foot.rotation.y-=s*planted*(front?.08:.28)
 let bend=braced+(s>0?.02:.74),lift=.71+raise*.89+kick+.024*breath
 arm.rotation.set(lift-bend,s*.18,-s*.17+twist*.3)
 elbow.rotation.set(bend,s>0?twist*.42:-.5-twist*.6,s>0?0:-.13)
 }
 h.g.rotation.z=h.hit>0?sin(h.hit*19)*.25:0
 }
 if(!heat)return
 for(const c of cops){
  if(c.lawUnitLost||c.wreck||c.officer?.active)continue
  if(c.burning){if(abs(c.v)<9)policeDeploy(c);continue}
  if(c.mode!=='cop'&&!c.lawEmplaced)continue
  if(dist(c,lastReport)<26&&abs(c.v)<9&&(c.lawEmplaced||!car||abs(car.v)<6)&&lawCanSee(c))policeDeploy(c)
 }
}

// The dispatcher owns the bill and the timer. This actor owns its path, pose and tools.
const mechanicVisual=(()=>{
 let tech,caseRoot,spanner,owner,site,legIn,after=0,stall=0,retry=0,via=null
 const hand=V(),carry=V(),rest=V(-.451,.009,0),tip=V(),forward=V(0,0,-1),aimTool=new T.Quaternion(),smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
 function create(){
  let before=seed
  tech=human(false,1)
  seed=before
  Object.assign(tech,{id:701,civil:true,max:6,ready:false})
  const dark=0x1b2331,orange=0xe7451d,trim=0xffbe53,steel=new T.MeshStandardMaterial({color:0xbac7d2,metalness:.81,roughness:.31})
  // A hard-sided tool case with reinforced corners, handle, latches and a socket tray.
  caseRoot=group(tech.root)
  const bag=group(caseRoot)
  box(bag,dark,0,.094,0,.238,.164,.438)
  box(bag,orange,0,.094,0,.247,.139,.402)
  box(bag,orange,0,.194,0,.24,.051,.431)
  box(bag,dark,0,.166,0,.253,.014,.441)
  box(bag,dark,0,.291,0,.032,.032,.194)
  for(let s of [-1,1]){
   box(bag,dark,0,.251,s*.091,.031,.082,.026)
   box(bag,trim,s*.124,.079,0,.005,.021,.38)
   for(let d of [-1,1]){
    box(bag,dark,s*.114,.104,d*.199,.032,.207,.048)
    box(bag,steel,s*.128,.164,d*.122,.014,.056,.034)
    box(bag,dark,s*.133,.171,d*.122,.01,.022,.027)
   }
   for(let k=0;k<5;k++)cyl(bag,steel,s*.074,.222,k*.041-.082,.014,.015)
  }
  batch(bag)
  plane(caseRoot,shadowMat,0,.007,0,.64,.76)
  // A combination wrench with a ring and an open jaw. Keep its grip on the moving wrist.
  spanner=group(tech.limbs[1].elbow,-.014,-.365,-.005)
  box(spanner,steel,0,0,-.049,.028,.014,.297)
  box(spanner,dark,0,0,-.032,.033,.019,.161)
  box(spanner,trim,0,0,-.108,.035,.021,.024)
  mesh(spanner,new T.TorusGeometry(.034,.009,8,24),steel,0,0,.121).rotation.x=PI/2
  mesh(spanner,new T.TorusGeometry(.039,.014,8,20,PI),steel,0,0,-.197).rotation.x=PI/2
  for(let s of [-1,1])box(spanner,steel,s*.039,0,-.219,.023,.024,.052)
  batch(spanner)
  // Reflective tape and service patch follow the chest, including the kneeling pose.
  const vest=group(tech.chest)
  for(let s of [-1,1]){
   for(let j=0;j<2;j++)box(vest,0xffed9a,s*.106,.303+j*.03,.129,.111,.015,.011).rotation.y=s*.29
   box(vest,dark,s*.109,.256,.133,.096,.021,.013).rotation.y=s*.28
  }
  batch(vest)
  const label=painted(canvas(256,92,(ctx,w,h)=>{
   ctx.fillStyle='#172133';ctx.fillRect(0,0,w,h)
   ctx.fillStyle='#ffe6a5';ctx.font='900 39px Arial';ctx.textAlign='center';ctx.fillText('SERVICE',128,44)
   ctx.fillStyle='#e5e8ed';ctx.font='bold 24px Arial';ctx.fillText('B A Y   •   8 7',128,77)
  }))
  plane(tech.chest,label,0,.375,.151,.21,.075,0)
 }
 // Sample paths in the live collision world, including parked vehicles and the disabled car.
 function clear(x,z,r,c){
  if(collider(x,z,r,0,1.93)||anyStanding(x,z,1,p=>p!==tech&&((x-p.x)**2+(z-p.z)**2)<(r+.29)**2)||(!car&&hero.y<1.8&&(x-hero.x)**2+(z-hero.z)**2<(r+.24)**2))return false
  for(let v of cars){
   if(v.mode==='off'||v.y>1.9||abs(x-v.x)>3.3||abs(z-v.z)>3.3)continue
   if(carBoxes(v).some(b=>circleBox(x,z,r,b)))return false
  }
  return true
 }
 function segment(a,b,r,c){
  let count=max(1,Math.ceil(dist(a,b)/.18))
  for(let j=1;j<=count;j++)if(!clear(lerp(a.x,b.x,j/count),lerp(a.z,b.z,j/count),r,c))return false
  return true
 }
 function plan(c){
  let u=cos(c.a),f=sin(c.a),best=-Infinity,out
  let candidates=[]
  // Prefer a visible wheel, with the front and rear bumpers as alternatives in narrow spaces.
  for(let s of [-1,1]){
   for(let z of [1.49,-1.49])candidates.push([s*1.811,z,c.a-s*PI/2,0])
   for(let x of [0,.57,-.57])candidates.push([x,s*3.075,c.a+(s<0?PI:0),3.5])
  }
  for(let [x,z,a,penalty] of candidates){
   let p={x:c.x+x*u-z*f,z:c.z+x*f+z*u,a}
   let bag={x:p.x-.45*cos(a),z:p.z-.45*sin(a)}
   if(!clear(p.x,p.z,.47,c)||!clear(bag.x,bag.z,.285,c))continue
   let view=4-dist(p,camera.position),gain=view-penalty
   if(gain+4<=best)continue
   for(let angle of [0,.68,-.68,1.36,-1.36]){
    let dx=-sin(a+angle),dz=cos(a+angle),len=0
    for(let j=1;j<=40;j++){
     if(!clear(p.x+dx*j*.2,p.z+dz*j*.2,.535,c))break
     len=j*.2
    }
    let score=gain+len*.5-abs(angle)*.17
    if(score<=best)continue
    best=score
    out={...p,dx,dz,len,sourceX:c.x,sourceZ:c.z,heading:c.a}
    if(len===8)break
   }
  }
  return out
 }
 function reset(){
  if(tech){tech.root.visible=tech.ready=false;caseRoot.visible=spanner.visible=false}
  owner=site=via=null;after=stall=retry=0
  return null
 }
 function arrive(c,eta){
  site=plan(c)
  if(!site)return false
  let h=tech
  legIn=min(4.2,site.len/1.95)
  let d=site.len*clamp(eta/max(.01,legIn))
  Object.assign(h,{x:site.x+site.dx*d,z:site.z+site.dz*d,y:0,a:d>.2?atan2(-site.dx,site.dz):site.a,
   hp:h.max,down:0,bump:0,flash:0,stepSpeed:0,phase:0,ready:false,blocked:false})
  h.root.visible=caseRoot.visible=true
  h.g.rotation.set(0,0,0)
  return true
 }
 function detour(h,c){
  let a=atan2(site.x-h.x,h.z-site.z)
  for(let d of [.85,1.52,2.34])for(let turn of [.94,-.94,1.56,-1.56,2.07,-2.07]){
   let p={x:h.x+d*sin(a+turn),z:h.z-d*cos(a+turn)}
   if(segment(h,p,.45,c)&&segment(p,site,.45,c))return p
  }
  return null
 }
 function walk(h,c,dt,eta){
  if(via&&dist(h,via)<.035)via=null
  let target=via||site,d=dist(h,target)
  if(d<.006&&!via){h.ready=eta<=0;return 0}
  let dx=target.x-h.x,dz=target.z-h.z
  let pace=clamp((d+(via?dist(via,site):0))/max(eta,.01),1.2,3.68)
  let travel=min(d,pace*dt),p={x:h.x+dx*travel/d,z:h.z+dz*travel/d}
  if(!segment(h,p,.44,c)){
   stall+=dt
   if((retry-=dt)<=0){retry=.23;via=detour(h,c)}
   if(stall>2.5)h.blocked=true
   return 0
  }
  h.x=p.x;h.z=p.z;h.a+=wrap(atan2(dx,-dz)-h.a)*min(1,dt*12)
  h.ready=eta<=0&&!via&&dist(h,site)<.006
  stall=0
  return dt?travel/dt:0
 }
 function pose(h,speed,dt,job){
  const {work=0,duration=6,done}=job
  let end=done?max(0,1-smooth(after/.47)):1-smooth((work-duration+.62)/.62)
  let crouch=smooth(work/.65)*end,fix=smooth((work-.52)/.42)*(1-smooth((work-duration+1.14)/.49))*end
  let torque=sin(work*8.2),wave=done?smooth(after/.28)*(1-smooth((after-.75)/.4)):0
  animateHuman(h,speed,dt)
  let [left,right]=h.limbs
  let bend=1.12*crouch
  if(crouch>0){
   h.g.position.y-=.844*(1-cos(bend))
   h.hips.position.z=.056*crouch
   h.chest.rotation.set(-.04-crouch*.41+fix*torque*.048,fix*.081*torque,0)
   h.head.rotation.set(-.29*crouch+.07*torque*fix,.13*torque*fix,0)
   for(let l of h.limbs){
    l.leg.rotation.set(bend,-l.s*.16,.135*l.s)
    l.shin.rotation.x=-2*bend
    l.foot.rotation.set(bend,-.1*l.s,0)
   }
  }else h.hips.position.z=0
  left.arm.rotation.set(-.12+.21*crouch+fix*.94,-.04,-.23+fix*.22)
  left.elbow.rotation.set(.2+.99*fix,0,.026)
  right.arm.rotation.x=lerp(right.arm.rotation.x,.82+torque*.077,crouch)+wave*1.72
  right.arm.rotation.z+=wave*.51
  right.elbow.rotation.set(.35+.43*crouch+.11*fix*torque+wave*.69,0,-.11-.17*fix)
  h.head.rotation.y+=wave*.24
  spanner.visible=!done&&work<duration-.3
  spanner.rotation.set(.76,0,0)
  if(fix>0){
   tip.set(0,job.car.type===2?.45:.365,-.727)
   h.root.localToWorld(tip)
   right.elbow.worldToLocal(tip)
   tip.sub(spanner.position).normalize()
   spanner.quaternion.slerp(aimTool.setFromUnitVectors(forward,tip),fix)
  }
  // Track the left hand until the case touches the ground, then release it for the repair.
  left.elbow.updateWorldMatrix(true,false)
  hand.set(0,-.354,-.008).applyMatrix4(left.elbow.matrixWorld)
  h.root.worldToLocal(hand)
  let placed=smooth(crouch/.92)
  carry.set(hand.x,max(.009,hand.y-.292),hand.z).lerp(rest,placed)
  caseRoot.position.copy(carry);caseRoot.rotation.y=.11*placed
  caseRoot.children[1].visible=placed>.72
 }
 return (dt,job)=>{
  if(!job?.car)return reset()
  let c=job.car,eta=max(0,job.eta)
  if(c!==owner){reset();owner=c}
  if(eta>4.2)return null
  if(!tech)create()
  if(!site){
   if(job.done)return null
   if((retry-=dt)>0&&eta>0)return null
   if(!arrive(c,eta)){retry=.32;return null}
  }
  let h=tech
  h.bump=max(0,h.bump-dt)
  if(h.down||h.hp<=0){
   h.ready=false;h.fall=(h.fall||0)+dt
   let u=smooth(h.fall/.43)
   h.g.rotation.z=1.5*u;h.g.position.y=lerp(h.g.position.y,.2,u)
   caseRoot.position.y=max(.009,caseRoot.position.y-dt*2)
   spanner.visible=false
   return h
  }
  h.fall=0;h.flash=max(0,h.flash-dt);h.g.rotation.z=h.flash*.86
  let speed=0
  if(job.done){
   after+=dt
   if(after>1.05){
    let distance=min(dt*1.38,.08),p={x:h.x+site.dx*distance,z:h.z+site.dz*distance}
    h.a+=wrap(atan2(site.dx,-site.dz)-h.a)*min(1,dt*8)
    if(segment(h,p,.49,c)){h.x=p.x;h.z=p.z;speed=1.38}
   }
  }else{
   if(hypot(c.x-site.sourceX,c.z-site.sourceZ)>.47||abs(wrap(c.a-site.heading))>.19){
    h.ready=false;h.blocked=true
   }
   if(!h.blocked&&!h.ready)speed=walk(h,c,dt,eta)
   if(dist(h,site)<.19)h.a+=wrap(site.a-h.a)*min(1,dt*15)
  }
  pose(h,speed,dt,job)
  return h
 }
})()

// The garage stores wear by ownership slot. A stolen car never overwrites a personal one.
let serviceOrder=null,onSite=null,lastDamaged=null,lastStalled=null
data.wear??={}
function refundServiceHold(label){
 const amount=data.serviceHold
 if(![80,100,180].includes(amount))return 0
 data.cash+=amount;delete data.serviceHold
 if(typeof ledger6==='function')ledger6(label)
 save()
 return amount
}
function serviceable(c){return !!c&&c.mode!=='off'&&!c.wreck&&!(c.burning>0)}
function needsFix(c){return serviceable(c)&&(c.hp<100||c.boost<99||c.shattered)}
function serviceBusy(c){return !!c&&serviceOrder?.car===c&&!serviceOrder.done}
function atWorkshop(){return !!garageRoom63()}
function rememberCar(c){
 let i=garageCars.indexOf(c)
 if(i>=0)data.wear[i]={hp:c.hp,glass:!!c.shattered,parts:structuredClone(c.ruinedParts||c.fireRestorePending||undefined)}
 if(c.hp<100)lastDamaged=c
 if(c.hp<=0)lastStalled=c
}
function restoreWear(c,i,deferParts=false){
 let wear=data.wear[i]
 if(!wear)return
 c.hp=clamp(wear.hp??100,0,100)
 if(wear.parts){
  const parts=structuredClone(wear.parts)
  if(wear.glass&&!parts.windows)parts.windows=15
  if(deferParts||typeof applyRuinedParts!=='function')c.fireRestorePending=parts
  else applyRuinedParts(c,parts)
 }
 if(wear.glass&&!wear.parts){
 c.shattered=true
 c.root.traverse(o=>{if(isCarGlass(o.material)){o.userData.intactGlass=o.material;o.material=glassBroken}})
 }
 if(needsFix(c))lastDamaged=c
}
restoreWear(home,0,true)
function restoreCar(c){
 if(!serviceable(c))return false
 if(typeof restoreParts==='function')restoreParts(c)
 delete c.fireRestorePending
 c.hp=100;c.boost=100;c.shattered=false
 c.root.traverse(o=>{if(o.material===glassBroken)o.material=o.userData.intactGlass||glass})
 if(lastDamaged===c)lastDamaged=null
 if(lastStalled===c)lastStalled=null
 rememberCar(c)
 return true
}
function stallEngine(c){
 c.hp=0;c.v=c.side=c.steer=0;c.braking=true
 boostOn=skid=false;airTime=drift=0
 rememberCar(c);save();tone(76,.55,.3,'sawtooth')
 toast('发动机熄火　·　按 ↑ 打开手机叫修，或前往扳手标记的修车行',4)
}
function serviceTarget(){
 if(car)return needsFix(car)?car:null
 let found=null,r=8
 for(let v of cars){
 if(!['park','coast'].includes(v.mode)||!needsFix(v)||dist(v,hero)>r)continue
 found=v;r=dist(v,hero)
 }
 return found
}
function walkInTarget(){
 if(car||vessel||runGame||race||serviceOrder||!atWorkshop())return null
 let available=c=>c&&c.mode==='park'&&needsFix(c)
 let choices=[lastStalled,serviceTarget(),...garageCars,lastDamaged]
 return choices.find(c=>available(c)&&c.hp<=0)||choices.find(available)||null
}
function bookService(c,fee){
 if(c&&!serviceable(c))return toast('车辆起火或已报废，请远离车辆并查看手机保险')
 if(!c||!needsFix(c))return toast(car?'车况良好，无需维修':'靠近受损的车，或走到扳手标记的修车行 找师傅')
 if(serviceOrder)return toast('师傅正在处理上一单')
 if(c.vy||abs(c.v)>1||abs(c.side)>1)return toast('请先把车停稳，再叫修')
 if(data.cash<fee)return toast('还差 '+dollars(fee-data.cash)+(fee===180?'　·　步行到扳手标记的修车行 只需 $100':'　·　可先换车赚取现金'),4)
 data.cash-=fee;data.serviceHold=fee
 serviceOrder={car:c,x:c.x,z:c.z,eta:8,work:0,fee,duration:6,timeout:0,done:false}
 if(typeof ledger6==='function')ledger6(fee===100?'步行送修预约':'上门维修预约')
 save();tone(436,.17);tone(658,.17,.16,'sine',.22)
 toast((fee===100?'车行已派人':'电话已接通')+'　·　预付 '+dollars(fee)+'，可离车等候',2)
 return true
}
function callGarage(){
 if(serviceOrder){
 if(serviceOrder.done)return
 stopService('已取消叫修');return
 }
 bookService(car&&!serviceable(car)?car:serviceTarget(),180)
}
function stopService(reason='',linger=0){
 let order=serviceOrder;if(!order)return
 const refunded=refundServiceHold('维修订单退款')
 if(refunded&&reason)toast(reason+'　·　已退还 '+dollars(refunded),3)
 if(linger>0){order.done=true;order.leave=linger;order.aborted=true;return}
 serviceOrder=onSite=null;mechanicVisual(0,null)
}
function serviceStep(dt){
 let o=serviceOrder;if(!o)return
 if(!o.done&&!serviceable(o.car))return stopService('车辆已起火或报废，维修取消')
 if(!o.done)o.eta=max(0,o.eta-dt)
 onSite=mechanicVisual(dt,o)
 if(onSite&&!onSite.down)carContact(onSite)
 if(o.done){if((o.leave-=dt)<=0)stopService();return}
 let c=o.car
 if(c.mode==='off'||hypot(c.x-o.x,c.z-o.z)>.45)return stopService('车辆已移位')
 if(onSite?.down)return stopService('维修员倒下，维修中断',.66)
 if(onSite?.blocked)return stopService('道路被堵，请移开障碍后重试')
 if(o.eta>0)return
 if(!onSite?.ready){
 if((o.timeout+=dt)>3.5)stopService('师傅无法靠近，请移开障碍后重试')
 return
 }
 let previous=floor(o.work*2);o.work+=dt
 if(dist(player,c)<20&&floor(o.work*2)>previous)battleSound('metal',c)
 if(o.work<o.duration)return
 restoreCar(c);delete data.serviceHold;o.done=true;o.leave=1.5;save()
 tone(640,.15);tone(826,.19,.18,'sine',.13);toast('修复完成　·　车身、玻璃和氮气已恢复',2.5)
}
const assistance=document.createElement('div')
assistance.id='assistance';$('hud').appendChild(assistance)
assistance.innerHTML='<small></small><strong></strong><span></span><i><b></b></i>'
const [serviceLabel,serviceState,serviceHint,serviceProgress]=assistance.children
let smokeClock=0
function serviceHUD(){
 if(mode!=='play'){hudHidden(assistance,true);return}
 if(elapsed>=smokeClock){
 smokeClock=elapsed+.16
 for(let c of cars)if(c.hp<=0&&serviceable(c)&&dist(c,player)<55){
 let x=c.x+sin(c.a)*1.59,z=c.z-cos(c.a)*1.59
 puff(x,c.y+vehicleHeight(c)*.63,z,'steam')
 let p=puffs[(puffCursor+puffs.length-1)%puffs.length]
 p.material.color.set(0x77797b);p.userData.h=1.13;p.userData.life=1.35
 }
 }
 const o=serviceOrder,v=o?.car||car||serviceTarget()
 const hidden=!!race||!!runGame||!v||(!o&&v.hp>28)
 hudHidden(assistance,hidden)
 if(hidden)return
 assistance.style.top=car&&heat&&innerHeight<=630?'calc(23vh + 32px)':''
 let phase=o?.eta>0?'师傅赶来':onSite?.ready?'检修中':'正在靠近'
 let seconds=o?(o.eta>0?o.eta:o.duration-o.work):0
 hudText(serviceLabel,(o?'湾岸救援':'车辆状况')+'　/　'+(v.police?'巡逻车':specs[v.type].name))
 hudText(serviceState,o?(o.done?(o.aborted?'维修中断':'维修完成'):phase+'　'+max(0,seconds).toFixed(1)+' s'):v.wreck?'车辆报废':v.burning>0?'车辆起火':v.hp<=0?'车辆抛锚':'耐久偏低　'+Math.ceil(v.hp)+'%')
 hudText(serviceHint,o?(o.done?'':(heat?'追捕仍在继续　':'')+'N 取消并退款　·　'+round(dist(player,v))+' m'):v.burning>0||v.wreck?'立即远离车辆　·　手机保险': '停车叫修 $180　·　驾车进店 $80')
 hudHidden(serviceProgress,!o||o.done)
 if(o&&!o.done)serviceProgress.firstChild.style.width=(o.eta>0?(1-o.eta/8):o.work/o.duration)*100+'%'
}

// Fill the sidewalk lanes with pedestrians; keep all story, race and spawn seeds intact.
{
 const before=seed
 for(let roadX of roads)for(let side of [-1,1]){
 if(roadX===-B&&side<0)continue
 for(let j=0;j<10;j++){
 const x=roadX+side*(j%2?9.64:12.39)
 let z=-238+j*52+rand(-15,15)
 let clear=false
 for(let k=0;k<8;k++){
 if(!collider(x,z,.47)&&!citizens.some(c=>hypot(x-c.x,z-c.z)<1.65)&&!cars.some(c=>c.mode!=='off'&&hypot(x-c.x,z-c.z)<3.1)){clear=true;break}
 z+=1.17
 }
 if(!clear||abs(z)>266)continue
 let h=human(),a=side*(j%2?1:-1)>0?0:PI
 Object.assign(h,{x,z,a,v:rand(.9,1.57),id:walkers.length,max:6,hp:6,civil:true,spawn:{x,z,a},homeX:x,down:0,bump:0,flash:0,wait:0,flee:0})
 h.root.scale.setScalar(rand(.945,1.069));walkers.push(h);citizens.push(h)
 }}
 // Small groups outside restaurants, bus stops and the record shop.
 for(let [x,z,angle] of [[252,191,.5],[253,136,1.16],[276,163,.32],[77,-42,.42],[100,-26,-.91],[76,-64,1.57],[12,135,1.04],[-77,37,-.74],[-165,145,.8],[77,106,-.48]]){
  for(let j=0;j<7;j++){
   let shift=j%2?j:-j
   let pair=[-1,1].map(s=>({x:x+s*.72*sin(angle),z:z+shift+s*.72*cos(angle)}))
   if(!pair.every(q=>!collider(q.x,q.z,.53,0,2.14)&&!citizens.some(h=>dist(q,h)<1.41)&&!cars.some(c=>c.mode!=='off'&&dist(c,q)<3.6)))continue
   for(let i=0;i<2;i++){
    let h=human(),{x,z}=pair[i],a=atan2(pair[1-i].x-x,z-pair[1-i].z)
    Object.assign(h,{x,z,a,chat:true,v:0,id:walkers.length,max:6,hp:6,civil:true,spawn:{x,z,a},homeX:x,down:0,bump:0,flash:0,wait:0,flee:0})
    h.root.scale.setScalar(rand(.923,1.06));walkers.push(h);citizens.push(h)
   }
   break
  }
 }
 seed=before
}
// Animation phase and position advance on every physics tick. Resolve the
// last pose before rendering or a precise bullet query, whichever comes first.
// Three traverses even invisible children when updating world transforms.
for(let h of citizens){
 const sync=h.root.updateMatrixWorld
 h.root.updateMatrixWorld=function(force){
  if(!this.visible)return
  if(h.posePending&&!h.down)poseHuman(h)
  sync.call(this,force)
 }
}
for(let h of citizens.filter(h=>dist(h,player)<28).sort((a,b)=>dist(a,player)-dist(b,player)))bayWardrobe.prepare(h.spec)
// Allow for a swinging arm and the lean of tree trunks above shoulder height.
// Repair the original random spawn only once, before anyone is visible.
for(let h of walkers){
 h.pedRadius=.445*max(1,h.root.scale.x)
 h.pathTime=0;h.passingX=h.x;h.neighbours=[];h.walkTilt=0
 function valid(x,z){
  return !collider(x,z,h.pedRadius,0,2.16)&&!citizens.some(p=>p!==h&&abs(x-p.x)<.91&&hypot(x-p.x,z-p.z)<.91)
   &&!cars.some(c=>c.mode!=='off'&&abs(x-c.x)<3.3&&abs(z-c.z)<3.3&&carBoxes(c).some(b=>circleBox(x,z,h.pedRadius,b)))
 }
 if(valid(h.x,h.z))continue
 search:for(let i=1;i<=32;i++)for(let k=0;k<16;k++){
  let a=k*PI/8,x=h.x+.35*i*sin(a),z=h.z+.35*i*cos(a)
  if(!valid(x,z))continue
  h.x=h.homeX=h.passingX=h.spawn.x=x;h.z=h.spawn.z=z
  break search
 }
}
// Recheck a short path a few times per second. Near and distant walkers share
// navigation so crossing the animation cutoff never changes the route.
function pedestrianStep(h,v,dt,flee=false){
 let dir=h.a===0?-1:1,r=h.pedRadius
 if(!v||!dt)return 0
 if(abs(h.z)>273&&dir*h.z>0){h.a=h.a?0:PI;dir=-dir;h.pathTime=0}
 if(flee){
  h.pathTime=0
  let before=h.x
  collisionMove(h,h.dir*v*dt,0,r)
  return abs(before-h.x)/dt
 }
 let near=h.neighbours
 // The prior lookahead cleared this straight segment. Check that the actor
 // is still on it (respawns and alarms can interrupt a stride).
 h.pathTime-=dt
 if(onSite&&!onSite.down&&abs(onSite.x-h.x)<2.7&&abs(onSite.z-h.z)<3.9&&!near.includes(onSite))h.pathTime=0
 if(!car&&hero.y<1.83&&abs(hero.x-h.x)<2.6&&abs(hero.z-h.z)<3.7&&!near.includes(hero))h.pathTime=0
 if(car&&abs(car.v)<4&&abs(car.x-h.x)<4&&abs(car.z-h.z)<5&&!near.includes(car))h.pathTime=0
 if(h.pathTime>0&&h.freeZ===h.z&&h.x===h.freeX){
  h.z+=dir*v*dt;h.freeZ=h.z
  return v
 }
 function blocked(x,z,margin=0){
  if(abs(z)>273&&abs(z)>=abs(h.z)||collider(x,z,r+margin,0,2.16))return true
  for(let p of near){
   if(p===hero&&invisible6()&&margin>0)continue
   let ax=abs(x-p.x),az=abs(z-p.z)
   if(p.tyres){
    if(ax<3.2&&az<3.2&&p.mode!=='off'&&abs(p.v)<4&&p.y<1.9&&carBoxes(p).some(b=>circleBox(x,z,r+margin,b)))return true
   }else if(ax<.81+margin&&az<.81+margin&&ax*ax+az*az<(.81+margin)**2){
    if(ax*ax+az*az<=(h.x-p.x)**2+(h.z-p.z)**2)return true
   }
  }
  return false
 }
 if(h.pathTime<=0){
  h.freeZ=null;h.pathTime=.23+.011*(h.id%5)
  near.length=0
  if(onSite&&!onSite.down&&abs(onSite.x-h.x)<3.5&&abs(onSite.z-h.z)<4.7)near.push(onSite)
  if(!car&&hero.y<1.83&&abs(hero.x-h.x)<2.9&&abs(hero.z-h.z)<4.4)near.push(hero)
  for(let p of citizens)if(p!==h&&!p.down&&abs(p.x-h.x)<3.3&&abs(p.z-h.z)<4.7)near.push(p)
  for(let p of cars)if(p.mode!=='off'&&abs(p.x-h.x)<5.6&&abs(p.z-h.z)<6.3&&abs(p.v)<4)near.push(p)
  let home=h.x+clamp(h.homeX-h.x,-.9,.9)
  function clear(x){
   for(let j=1;j<=6;j++){
    let dz=j*.34
    if(blocked(h.x+clamp(x-h.x,-dz*.88,dz*.88),h.z+dir*dz,.055))return false
   }
   return true
  }
  if(clear(home)){
   h.passingX=home
   if(!near.length&&abs(home-h.x)<.001&&abs(h.walkTilt)<.01){
    h.pathTime+=.34
    h.freeZ=h.z+dir*v*dt;h.freeX=h.x
    h.z=h.freeZ;h.walkTilt=0
    return v
   }
  }
  else if(!clear(h.passingX)){
   let side=h.passingX===h.x?dir:Math.sign(h.passingX-h.x),pass=null
   for(let offset of [.64,1.13,1.64]){
    for(let k of [side,-side]){
     let tx=h.x+k*offset
     if(clear(tx)){pass=tx;break}
    }
    if(pass!=null)break
   }
   h.passingX=pass??h.x
  }
 }
 let step=v*dt,dx=clamp((h.passingX-h.x)*1.9,-1.02*v,1.02*v)*dt
 let dz=dir*step,scale=step/hypot(dx,dz)
 dx*=scale;dz*=scale
 if(blocked(h.x+dx,h.z+dz)){
  h.pathTime=0
  if(dx&& !blocked(h.x+dx,h.z))dz=0
  else if(dx&& !blocked(h.x,h.z+dz))dx=0
  else{h.a=h.a?0:PI;h.passingX=h.x;h.walkTilt=0;return 0}
 }
 h.x+=dx;h.z+=dz
 h.walkTilt=damp(h.walkTilt||0,atan2(-dir*dx,abs(dz)),9,dt)
 return hypot(dx,dz)/dt
}
// Wind strength depends on the weather. Frond bases stay anchored to the crown.
for(let mat of foliage)mat.onBeforeCompile=shader=>{
 shader.uniforms.palmWind=skyU.t;shader.uniforms.squall=skyU.rain
 shader.vertexShader='uniform float palmWind,squall;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
 vec3 base=instanceMatrix[3].xyz;
 float gust=sin(palmWind*1.41+base.x*.52+base.z*.14)+.38*sin(palmWind*2.55+base.z);
 transformed.y+=gust*(.016+squall*.032)*position.z*position.z;
 transformed.x+=sin(palmWind+base.x+position.z*1.15)*(.014+squall*.022)*position.z;
 #endif`)
}

// One per-step broad phase: order is stable, padded bins also cover the
// maximum displacement before the next physics tick. No per-car allocation.
const roadBins6=Array.from({length:26*26},()=>[]),dirtyBins6=[]
let roadFrameOpen6=false
function beginRoadFrame6(){
 roadFrameOpen6=true
 for(const a of dirtyBins6)a.length=0
 dirtyBins6.length=0
 for(const c of cars){
  if(c.mode==='off')continue
  const i=floor(c.x/28)+13,j=floor(c.z/28)+13
  for(let x=max(0,i-1);x<=min(25,i+1);x++)for(let z=max(0,j-1);z<=min(25,j+1);z++){
   const a=roadBins6[x*26+z]
   if(!a.length)dirtyBins6.push(a)
   a.push(c)
  }
 }
}
function trafficNear6(x,z){return !roadFrameOpen6||abs(x)>315||abs(z)>315?cars:roadBins6[(floor(x/28)+13)*26+floor(z/28)+13]}
// A second staggered stream on each avenue. Keep mission spawns and the player's opening run clear.
{
 const oldSeed=seed
 const lanes=cars.filter(c=>c.mode==='traffic')
 for(let [i,c] of lanes.entries()){
  let vertical=c.lane!=null
  for(let k=0;k<16;k++){
   let pos=((i*5+k*7)%6-3)*88+25+((k*17+i*23)%36)
   let x=vertical?trafficLane(c.lane,pos):pos,z=vertical?pos:c.z
   if(vertical&&c.lane===266&&z>0||dist(c,{x,z})<126||carBlocked(c,x,z))continue
   if(cars.some(o=>o.mode!=='off'&&dist(o,{x,z})<10)||citizens.some(h=>dist(h,{x,z})<4))continue
   spawn((i*3+1)%4,pick(paints),vertical?c.lane:pos,z,c.a,'traffic')
   break
  }
 }
 seed=oldSeed
}
function streetDriver(c,dt){
 const arc=c.arc,vertical=arc?arc.vertical:c.lane!=null
 let x=c.x,z=c.z,a=c.a,sa=sin(a),ca=cos(a),ahead=15,speed=c.target,stop=false
 const axis=vertical?z:x,forward=vertical?-ca:sa,edge=abs(axis)
 if(!arc&&edge>253&&axis*forward>0)speed=min(speed,4.7+(273-edge)*.38)
 if(arc)speed=4.8
 if(c.hazardStop6>driveTime||c.burning||c.hp<=0)speed=0
 if(c.ruinedParts){let t=c.ruinedParts.tires;speed*=max(.28,1-(t?.42:0)-c.ruinedParts.engine*.006)}
 // Yield before the junction to crossing traffic that has already arrived. Break ties by road axis.
 const around=trafficNear6(x,z)
 for(let o of around){
  if(o===c||o.mode==='off'||abs(x-o.x)>23||abs(z-o.z)>23)continue
  let dx=o.x-x,dz=o.z-z,f=dx*sa-dz*ca,l=dx*ca+dz*sa
  if(f<0||f>22)continue
  let cross=abs(cos(o.a-a))<.52
  if(cross&&o.mode==='traffic'&&!arc&&!o.arc){
   let junction=snap(axis),toHere=(junction-axis)*forward,perp=vertical?o.x:o.z
   let toOther=(snap(perp)-perp)*(vertical?sin(o.a):-cos(o.a))
   if(toHere>7&&toHere<20&&toOther>=-6.2&&abs(toOther)<21&&(toOther<toHere-.3||abs(toOther-toHere)<=.3&&!vertical)){
    ahead=min(ahead,toHere-4.5)
   }
  }
  if(abs(l)<(cross?3.44:2.18))ahead=min(ahead,f)
 }
 if(!car&&!invisible6()&&hero.y<1.3&&abs(hero.x-x)<16&&abs(hero.z-z)<16){
  let f=(hero.x-x)*sa-(hero.z-z)*ca
  if(f>0&&abs((hero.x-x)*ca+(hero.z-z)*sa)<1.55)ahead=min(ahead,f+1.85)
 }
 if(ahead<14.9)speed=min(speed,max(0,(ahead-5.53)*1.72))
 c.braking=c.v-speed>1.1||speed<.6
 c.v=damp(c.v,speed,speed<c.v?6:1.23,dt)
 const move=c.v*dt,originalA=c.a
 let next=arc
 if(!arc&&edge+move>=272&&axis*forward>0){
  let lane=vertical?c.lane:z,center=snap(lane)
  next={vertical,center,r:lane-center,sign:Math.sign(axis),a,theta:0}
 }
 if(next){
  let theta=min(PI,next.theta+(arc?move:max(0,edge+move-272))/abs(next.r))
  let along=next.sign*(272+abs(next.r)*sin(theta)),across=next.center+next.r*cos(theta)
  x=vertical?across:along;z=vertical?along:across
  a=wrap(next.a-theta)
  next={...next,theta}
 }else{
  z-=ca*move;x=vertical?trafficLane(c.lane,z):x+sa*move
 }
 c.a=a
 stop=carBlocked(c,x,z,a)
 if(!stop)for(let o of around){
  if(o!==c&&o.mode!=='off'&&abs(o.x-x)<5.4&&abs(o.z-z)<5.4&&vehicleContact(c,o,x,z)){stop=true;break}
 }
 if(!stop&&!car&&hero.y<vehicleHeight(c)&&abs(hero.x-x)<3&&abs(hero.z-z)<3)
  {stop=carBoxes(c,x,z).some(b=>circleBox(hero.x,hero.z,.31,b));if(stop&&abs(c.v)>3.5)roadHit6(c)}
 if(stop){c.braking=true;c.v=0;c.a=originalA;return}
 c.x=x;c.z=z;c.arc=next
 if(next?.theta===PI){c.arc=null;if(vertical)c.lane=x}
 c.steer=next?-.92:0
}
// Two draw calls cover luminous filaments, spill on asphalt and police strobes in the whole district.
const passingLights=(()=>{
 const material=new T.MeshBasicMaterial({map:spotMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
 const flares=new T.InstancedMesh(planeGeo,material,512),pools=new T.InstancedMesh(planeGeo,material,256)
 for(let o of [flares,pools]){o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(o)}
 const t=new T.Object3D(),rgb=new T.Color()
 const add=(set,x,y,z,w,d,color,strength,a=0)=>{
  t.position.set(x,y,z);t.scale.set(w,d,1)
  if(set===pools)t.rotation.set(-PI/2,-a,0,'YXZ')
  else t.quaternion.copy(camera.quaternion)
  t.updateMatrix();set.setMatrixAt(set.count,t.matrix);set.setColorAt(set.count++,rgb.set(color).multiplyScalar(strength))
 }
 return ()=>{
  flares.count=pools.count=0
  if((night>.03||heat)&&!race&&mode!=='menu'&&mode!=='garage'){
   for(let c of cars){
    if(!c.root.visible||c.mode!=='traffic'&&c.mode!=='coast'&&c.mode!=='cop'&&!c.police||c.hp<=0||c===car&&!c.police)continue
    let dx=camera.position.x-c.x,dz=camera.position.z-c.z,range=hypot(dx,dz)
    if(range>162||range<1.2)continue
    const sa=sin(c.a),ca=cos(c.a),dot=(dx*sa-dz*ca)/range,brightness=night*clamp((162-range)/48)
    const dark=c.ruinedParts?.lamps||0
    const height=[.61,.77,.914,.61][c.type],b=clamp((dot+.12)*1.42)
    if(c!==car){
     for(let s of [-1,1]){
      let side=s*.613,r=1.18+range*.012
      if(dot>-.12&&!(dark&(s>0?2:1)))add(flares,c.x+2.47*sa+side*ca,c.y+height,c.z-2.47*ca+side*sa,r*1.72,r,0xfff0d6,brightness*b*.72)
      if(dot<.08&&!(dark&(s>0?8:4)))add(flares,c.x-2.41*sa+side*ca,c.y+height+.075,c.z+2.41*ca+side*sa,r*1.43,r,0xff2035,brightness*(c.braking?1:.48)*clamp((.08-dot)*1.8))
     }
     if(c.y<.08&&range<87){
      const spill=brightness*clamp((87-range)/24)
      add(pools,c.x+sa*6.28,.036,c.z-ca*6.28,4.87,10.42,0xffe5b9,.078*spill*(2-(dark&1)-((dark>>1)&1)),c.a)
      add(pools,c.x-sa*2.92,.042,c.z+ca*2.92,2.96,3.65,0xff002c,(c.braking?.35:.15)*spill*(2-((dark>>2)&1)-((dark>>3)&1))*.5,c.a)
     }
    }
    if(c.police&&!c.claimed&&!c.lawRetired&&heat){
     const s=floor(elapsed*8)%2?1:-1,col=s===1?0x168aff:0xff142c
     add(flares,c.x+.45*s*ca,c.y+1.79,c.z+.45*s*sa,2.8,1.34,col,.7*clamp((162-range)/40))
     if(c.y<.08)add(pools,c.x+1.86*s*ca,.04,c.z+1.86*s*sa,5,6,col,.34*clamp((162-range)/40),c.a)
    }
   }
  }
  for(let o of [flares,pools]){
   o.visible=o.count>0
   if(o.visible){o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true}
  }
 }
})()

// Keep the same body, glass, rims and lights on every street. Never cull simulation.
const selectRoadCars=(()=>{
 const frustum=new T.Frustum(),vp=new T.Matrix4(),ball=new T.Sphere(V(),3.4)
 const buildings=solids.filter(b=>!b.round&&!b.prop&&b.h>=7&&b.w>5&&b.d>5)
 function obscured(p,c,dx,dz){
  // Intersect the entire bundle of rays with a conservatively inset solid building.
  let invX=1/(dx||1e-9),invZ=1/(dz||1e-9)
  for(let b of buildings){
   if(b.h<max(p.y,c.y+3.4)+.3)continue
   const x=(b.x-p.x)*invX,z=(b.z-p.z)*invZ
   const w=(b.w-3.5)*abs(invX),d=(b.d-3.5)*abs(invZ)
   if(max(.01,x-w,z-d)<min(.99,x+w,z+d))return true
  }
  return false
 }
 return ()=>{
  if((mode!=='play'&&mode!=='lens'&&mode!=='talk')||race||sentence)return
  const p=camera.position,mirror=data.quality&&(p.x>300||p.x< -263||abs(p.z)>262||isWet()||skyU.rain.value>.12)
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(let c of cars){
   if(c===car||c.mode==='off')continue
   let dx=c.x-p.x,dz=c.z-p.z
   if(dx*dx+dz*dz<82*82){c.root.visible=true;continue}
   ball.center.set(c.x,c.y+1,c.z)
   c.root.visible=(mirror||frustum.intersectsSphere(ball))&&!obscured(p,c,dx,dz)
  }
 }
})()

// Linear HDR scene, contact shading, soft highlight spread and a filmic shoulder.
const cinema=(()=>{
 const capable=renderer.extensions.has('EXT_color_buffer_float')
 const worldBuffer=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,samples:4,depthTexture:new T.DepthTexture(2,2,T.UnsignedIntType)})
 const glowTargets=[0,1].map(()=>new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,depthBuffer:false}))
 const stage=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1),surface=new T.Mesh(new T.PlaneGeometry(2,2))
 surface.frustumCulled=false;stage.add(surface)
 const px=new T.Vector2(),axis=new T.Vector2(),uvSun=V(),u={
 source:{value:worldBuffer.texture},depthFrame:{value:worldBuffer.depthTexture},fogged:{value:glowTargets[1].texture},
 px:{value:px},axis:{value:axis},cm:{value:null},sunPos:{value:uvSun},night:skyU.night,exposure:{value:1},scale:{value:1},portrait:{value:0}
 }
 function shader(body){return new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
 varying vec2 v;
 uniform sampler2D source,depthFrame,fogged,cm;
 uniform vec2 px,axis;uniform vec3 sunPos;
 uniform float night,exposure,scale,portrait;
 float luma(vec3 c){return dot(c,vec3(.21,.71,.08));}
 `+body})}
 let blur=shader(`
 vec3 bright(vec2 uv){
 vec3 c=min(texture2D(cm,uv).rgb,vec3(6.));
 if(axis.y==0.)c*=smoothstep(.58,1.62,max(c.r,max(c.g,c.b)));
 return c;
 }
 void main(){
 vec3 b=bright(v)*.217;
 b+=.273*(bright(v+axis*1.42)+bright(v-axis*1.42));
 b+=.094*(bright(v+axis*3.31)+bright(v-axis*3.31));
 b+=.024*(bright(v+axis*5.19)+bright(v-axis*5.19));
 gl_FragColor=vec4(b,1.);
 }`)
 let final=shader(`
 float depth(vec2 uv){return .09/(1.-texture2D(depthFrame,uv).x*.999928);}
 // Paired samples along four axes attenuate concavities; a continuous slope cancels.
 float contact(vec2 uv,float z,vec2 delta){
 float a=z-depth(uv+delta),b=z-depth(uv-delta);
 float gap=max(a,b);
 return smoothstep(.015,.17,gap)*smoothstep(.015,.15,a+b)*(1.-smoothstep(.26,.78,gap));
 }
 vec3 smoothEdge(vec2 uv){
 vec3 c=texture2D(source,uv).rgb;
 vec3 l=texture2D(source,uv-vec2(px.x,0.)).rgb,r=texture2D(source,uv+vec2(px.x,0.)).rgb;
 vec3 t=texture2D(source,uv+vec2(0.,px.y)).rgb,b=texture2D(source,uv-vec2(0.,px.y)).rgb;
 float low=min(min(luma(l),luma(r)),min(luma(t),luma(b))),high=max(max(luma(l),luma(r)),max(luma(t),luma(b)));
 vec2 grad=vec2(luma(t)-luma(b),luma(l)-luma(r));
 vec2 ray=px*grad/(.005+length(grad));
 if(high-low>max(.045,.21*high)){
 vec3 side=.5*(texture2D(source,uv+ray*.82).rgb+texture2D(source,uv-ray*.82).rgb);
 c=mix(c,side,.46);
 c=mix(c,(t+b+l+r)*.25,.18);
 }
 return c;
 }
 vec3 shoulder(vec3 x){
 vec3 k=max(vec3(0.),x-.35);
 return min(x,vec3(.35))+.65*(1.-exp(-k*1.54));
 }
 void main(){
 vec3 col=texture2D(source,v).rgb;
 float z=depth(v);
 if(portrait>0.&&z>2.25){
 float coc=smoothstep(2.25,9.,z);
 vec3 sum=col;float n=1.;
 for(int i=0;i<16;i++){
 float angle=float(i)*2.39996;
 vec2 uv=v+vec2(cos(angle),sin(angle))*px*sqrt(float(i)+1.)*.018*scale*coc;
 vec3 sampleCol=texture2D(source,uv).rgb;
 float weight=step(2.12,depth(uv))*(1.+min(2.,luma(sampleCol)*1.25));
 sum+=sampleCol*weight;n+=weight;
 }
 col=sum/n;
 }
 if(z<52.){
 vec2 s=px*clamp(scale/z,1.5,14.);
 float occlusion=contact(v,z,s*vec2(1.,0.))+contact(v,z,s*vec2(0.,1.))+contact(v,z,s*vec2(.39,.39))+contact(v,z,s*vec2(.39,-.39));
 col*=1.-.093*occlusion;
 }
 vec3 bloom=texture2D(fogged,v).rgb;
 col+=bloom*mix(.082,.23,night);
 vec2 off=(v-sunPos.xy)*vec2(px.y/px.x,1.);
 float halo=length(off);
 if(sunPos.z>0.&&halo<.54&&depth(sunPos.xy)>500.)col+=vec3(1.,.57,.24)*exp(-halo*6.2)*sunPos.z*.14;
 col=max(col*exposure,vec3(0.));
 col=pow(col,vec3(1.045));
 float value=luma(col);
 col=mix(vec3(value),col,1.08);
 col*=mix(vec3(.91,.99,1.04),vec3(1.04,1.,.964),smoothstep(.09,.42,value));
 col=shoulder(max(vec3(0.),col));
 col+=vec3(.003,.004,.006);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`)
 function draw(mat,target){
 surface.material=mat;renderer.setRenderTarget(target);renderer.render(stage,lens)
 }
 const size=new T.Vector2()
 // Warm the pedestrian shader against the actual lighting and render target.
 let warmed=false,handsReady=false
 function prepareArsenal(){
  if(handsReady||mode!=='menu')return
  handsReady=true
  prepareHands()
 }
 function prepareWalk(){
  if(warmed||mode!=='menu')return
  warmed=true
  renderer.compileAsync(hero.root,camera,scene)
 }
 return ()=>{
 if(!capable||data.quality===0){renderer.render(scene,camera);if(!bayBoot.lite){prepareWalk();prepareArsenal()}return}
 renderer.getDrawingBufferSize(size)
 const w=size.x,h=size.y
 if(worldBuffer.width!==w||worldBuffer.height!==h){
 worldBuffer.setSize(w,h);for(let rt of glowTargets)rt.setSize(max(1,w>>2),max(1,h>>2))
 px.set(1/w,1/h)
 }
 renderer.setRenderTarget(worldBuffer)
 // Reflection and main pass share all transforms for this frame.
 if(mirrorRendered){
  const auto=scene.matrixWorldAutoUpdate
  try{scene.matrixWorldAutoUpdate=false;renderer.render(scene,camera)}
  finally{scene.matrixWorldAutoUpdate=auto;mirrorRendered=false}
 }else renderer.render(scene,camera)
 prepareWalk()
 u.cm.value=worldBuffer.texture;axis.set(4/w,0);draw(blur,glowTargets[0])
 u.cm.value=glowTargets[0].texture;axis.set(0,4/h);draw(blur,glowTargets[1])
 u.portrait.value=mode==='talk'?1:0;u.scale.value=h*.091
 u.exposure.value=1.08+.32*night
 uvSun.copy(skyU.sunDir.value).multiplyScalar(100).add(camera.position).project(camera)
 uvSun.x=uvSun.x*.5+.5;uvSun.y=uvSun.y*.5+.5
 uvSun.z=uvSun.z>1||uvSun.x<=0||uvSun.y<=0||uvSun.x>=1||uvSun.y>=1?0:(1-night)*(1-skyU.rain.value)
 draw(final,null);prepareArsenal()
 }
})()

// Refresh the backdrop only when a static menu changes. Interactive 3D views keep running.
let idleMode6='',idleWidth6=0,idleHeight6=0,idleQuality6=-1,idleTick6=-1
const still6=new Set(['lookup62','pause','map','phone6','store','help','contacts','magic6','districts','ops','album','failed','hospital'])
function holdScenery6(){
 const hold=still6.has(mode)&&mode===idleMode6&&innerWidth===idleWidth6&&innerHeight===idleHeight6&&idleQuality6===data.quality&&elapsed-idleTick6<.5
 if(!hold){idleMode6=mode;idleWidth6=innerWidth;idleHeight6=innerHeight;idleQuality6=data.quality;idleTick6=elapsed}
 return hold
}
// Physical cover. Both the camera and muzzle move with the actual character.
let cover6=null
function coverFace6(p,b,ref,limit){
 if(b.round||b.h<.86||(b.y||0)>.35||max(b.w,b.d)<.56)return null
 const {c,s}=b,x=p.x-b.x,z=p.z-b.z,u=x*c+z*s,v=z*c-x*s
 const side=abs(u)-b.w>abs(v)-b.d,sign=Math.sign(side?u:v)||1
 const dist=side?abs(u)-b.w:abs(v)-b.d
 const along=side?v:u,len=side?b.d:b.w
 if(dist<-.1||dist>limit||abs(along)>len+.32||len<.53)return null
 const nx=(side?c:-s)*sign,nz=(side?s:c)*sign
 return {ref,nx,nz,tx:-nz,tz:nx,len,x:b.x+nx*(side?b.w:b.d),z:b.z+nz*(side?b.w:b.d),dist,low:b.h<1.5,ox:ref.x,oz:ref.z,a:ref.a,dir:1,peek:0}
}
function toggleCover6(){
 if(cover6){cover6=null;toast('已离开掩体',1);return}
 if(car||!armed()||isWet()||abs(hero.vy)>.45||runGame){toast('步行持枪靠近掩体后按 U');return}
 let best=null
 function offer(b,ref){const q=coverFace6(hero,b,ref,best?.dist??1.65);if(q)best=q}
 for(let b of solidRange(hero.x-2,hero.z-2,hero.x+2,hero.z+2))offer(b,b)
 for(let v of cars)if(v.mode!=='off'&&abs(v.v)<.3&&!v.burning&&dist(hero,v)<4.7)
  offer({x:v.x,z:v.z,w:1.04,d:2.4,h:vehicleHeight(v),c:cos(v.a),s:sin(v.a)},v)
 if(!best){toast('距离太远，靠近停放的车、木箱或墙面');return}
 cover6=best
 toast(best.low?'已贴靠 · 按住右键抬身瞄准':'沿墙移动至边缘，按住右键侧身探出',2.4)
}
function coverStep6(dt){
 let q=cover6
 if(!q)return
 let v=q.ref
 if(car||!armed()||isWet()||abs(hero.vy)>.65||v.mode==='off'||v.burning||v.root&&!v.root.visible||v.x!==q.ox||v.z!==q.oz||v.a!==q.a||held('KeyS','Space','ShiftLeft','ShiftRight'))cover6=null
}
function slideCover6(dt,f){
 const q=cover6,ax=hero.x-q.x,az=hero.z-q.z
 const right=+held('KeyD')-held('KeyA'),turn=+held('ArrowRight')-held('ArrowLeft')
 if(turn)camYaw=wrap(camYaw+turn*dt*(keys.ADS?1.25:2.85))
 hero.a=camYaw
 const along=ax*q.tx+az*q.tz,gap=ax*q.nx+az*q.nz
 if(abs(along)>q.len+.94||gap>2.2){cover6=null;return false}
 const dot=cos(camYaw)*q.tx+sin(camYaw)*q.tz
 if(right)q.dir=right*(dot<0?-1:1)
 else if(abs(along)>.18)q.dir=Math.sign(along)
 let peek=!!(keys.ADS||keys.Fire||keys.KeyK||aim.buffer>0)
 const extension=!q.low&&peek&&abs(along)>q.len-.4?q.dir*.64:0
 let next=clamp(along-q.peek+(right?q.dir:0)*dt*2.55,-q.len,q.len)
 q.peek=damp(q.peek,extension,13,dt)
 const stride=clamp(next+q.peek-along,-dt*4,dt*4),pull=clamp(.46-gap,-dt*4,dt*4)
 let x=hero.x,z=hero.z
 footTravel(q.tx*stride+q.nx*pull,q.tz*stride+q.nz*pull)
 aim.move=clamp(hypot(hero.x-x,hero.z-z)/dt/4.4)
 aim.sprint=0;aim.crouch=damp(aim.crouch,peek?0:1,18,dt)
 return true
}
function seekCover6(h,target,dt){
 if(h.cool<.32||dist(h,target)>34)return null
 if((h.findShelter6??0)<=elapsed){
  h.findShelter6=elapsed+.68+h.idx*.035;h.shelter6=null
  const dx=h.x-target.x,dz=h.z-target.z,d=hypot(dx,dz)||1
  let best=6.6
  function consider(b,size){
   const x=b.x+dx/d*size,z=b.z+dz/d*size,cost=hypot(x-h.x,z-h.z)
   if(cost>=best||collider(x,z,.45)||fireDanger6(x,z))return
   if(clearSight(V(x,1.37,z),target))return
   h.shelter6={x,z};best=cost
  }
  for(let c of cars)if(c.mode!=='off'&&abs(c.v)<.6&&!c.burning&&abs(c.x-h.x)<8&&abs(c.z-h.z)<8)consider(c,2.94)
  for(let b of woodCover)if(b.root.visible&&abs(b.x-h.x)<7&&abs(b.z-h.z)<7)consider(b,max(b.w,b.d)+.64)
 }
 let g=h.shelter6
 if(!g)return null
 let m=dist(h,g),s=m>.16?2.3/m:0
 return {x:(g.x-h.x)*s,z:(g.z-h.z)*s}
}
function closestShop6(){let result=garages[0];for(let g of garages)if(dist(player,g)<dist(player,result))result=g;return result}
function repairWarning6(){
 const c=car||lastStalled||lastDamaged
 return c&&!c.wreck&&!c.burning&&c.mode!=='off'&&c.hp<30
}
function drawSearch6(ctx,dot,large){
 if(heat&&lawSearch){
  const s=lawSearch
  ctx.save();ctx.beginPath();ctx.arc(s.x,s.z,s.radius,0,TAU)
  ctx.fillStyle='#539bfe24';ctx.fill();ctx.setLineDash([4,4]);ctx.strokeStyle='#8bc3ff';ctx.lineWidth=large?2:1;ctx.stroke();ctx.restore()
 }
 if(heat&&lawAir)dot(lawAir,'#ffb473',large?12:6,'✈')
 for(const u of responseFleet6)if(u.c&&u.c.mode==='rescue')dot(u.c,u.tint,large?9:5,u.symbol)
}
const wrench6=new Path2D('M 7 -11 A 7 7 0 0 0 -3 -3 L -11 5 A 4 4 0 1 0 -5 11 L 3 3 A 7 7 0 0 0 11 -7 L 6 -2 L 2 -6 Z')
function drawServices6(c,a,large,radius){
 let alert=repairWarning6()?closestShop6():null
 for(let g of [...garages,magicShop6]){
  const magic=g===magicShop6,important=g===alert||waypoint&&dist(waypoint,g)<1
  const d=dist(g,player)
  if(!large&&!important&&d>radius+10)continue
  let f=large?1:min(1,(radius-12)/max(1,d)),s=large?1.1:important?.68:.52
  c.save();c.translate(player.x+f*(g.x-player.x),player.z+f*(g.z-player.z));c.rotate(a);c.scale(s,s)
  const accent=magic?'#84f5e1':important?'#ffe28d':'#e1bfff'
  c.beginPath();c.arc(0,0,16,0,TAU);c.fillStyle='#151829';c.fill();c.lineWidth=important?4:2;c.strokeStyle=accent;c.stroke()
  c.fillStyle=accent
  if(magic){c.beginPath();c.moveTo(0,-12);c.lineTo(10,0);c.lineTo(0,12);c.lineTo(-10,0);c.closePath();c.fill()}
  else c.fill(wrench6)
  if(large){
   if(magic)c.translate(0,-65)
    let label=g.name+'  '+round(d)+'m'
   c.font='bold 18px Microsoft YaHei';let w=c.measureText(label).width+14
   c.fillStyle='#10182aee';c.fillRect(-w/2,19,w,27);c.fillStyle=accent;c.textAlign='center';c.textBaseline='middle';c.fillText(label,0,32)
  }
  c.restore()
 }
}
function markMap6(e){
 const el=$('bigmap'),b=el.getBoundingClientRect()
 let p={x:clamp(((e.clientX-b.x)/b.width-.5)*940,-454,454),z:clamp(((e.clientY-b.y)/b.height-.5)*940,-448,448),name:'自定目的地'}
 let g=[...garages,magicShop6].find(t=>dist(t,p)<15||abs(t.x-p.x)<46&&abs(p.z-t.z-(t===magicShop6?-35:35))<12)
 if(g)waypoint={...g}
 else{
  let candidate=[clinic,prison,...fleet,...friends,...sights,goal()].find(t=>dist(t,p)<13)
  waypoint=candidate?{x:candidate.x,z:candidate.z,name:candidate.name||'地图标记'}:p
 }
 refreshMap6()
}
function refreshMap6(){
 drawMap($('bigmap'),true)
 hudText($('pin6'),waypoint?waypoint.name+'　'+round(dist(player,waypoint))+' m':'点击地图设置目的地')
 hudText($('jump6'),data.activeCubes?'瞬移至标记　◇ '+data.activeCubes:'未持有时空魔方')
 $('jump6').disabled=!waypoint||!data.activeCubes
 $('route').innerHTML=waypoint?'取消自定导航':mission||job?'返回当前任务':'导航到主线起点'
}


// Road incidents are shared between the dispatchers, the map and the driving AI.
// No more than one unit of each type can be en route at once.
const responseFleet6=[
 {role:0,tint:'#ff6a47',paint:0xb42323,symbol:'水',name:'消防救援',label:'FIRE  08'},
 {role:1,tint:'#81ffcc',paint:0xf2eee6,symbol:'+',name:'医疗救援',label:'✚  EMS'},
 {role:2,tint:'#ffcc68',paint:0xffb12b,symbol:'T',name:'道路清障',label:'TOW  61'}]
const scenes6=[]
let rescueTimer6=0,collisionClock6=0
function roadHit6(v){
 if(mode!=='play'||collisionClock6>driveTime||car)return
 const hitSpeed=abs(v.v)
 collisionClock6=driveTime+1.3
 harm(round(clamp((hitSpeed-2)*3,4,72)),false,v)
 if(mode!=='play')return
 let a=atan2(hero.x-v.x,hero.z-v.z)
 collisionMove(hero,.42*sin(a),.42*cos(a),.31)
 hero.vy=max(hero.vy,min(2.4,hitSpeed*.2));impact=.26
 toast('车辆撞击　·　'+round(hitSpeed*3.6)+' km/h',1.5)
}
function onWreck(c,caused){
 insuranceWreck(c);lawWreck(c,caused)
 let loc=district(c)
 let previous=scenes6.find(s=>s.time<5&&dist(s.c,c)<27)
 if(!previous)news6(loc+'发生车辆爆炸，消防和医疗车辆正在赶往现场。','现场快讯')
 if(scenes6.length>=12)scenes6.shift()
 scenes6.push({c,time:0,answered:0})
 for(let v of cars)if(v.mode==='traffic'&&dist(v,c)<22)v.hazardStop6=driveTime+1.45
}
function buildResponse6(u){
 const c=spawn(2,u.paint,0,0,0,'off')
 c.rescue6=u.name;c.root.visible=false
 const top=group(c.body),rail=lit(0x1c2935)
 box(top,rail,0,1.805,.13,1.47,.076,.37,false)
 for(let s of [-1,1]){
  let decal=sign(c.body,u.label,s*1.035,.76,.37,1.42,.37,s*PI/2,u.role===1?'#fd5550':'#fff2b8','#1d2732')
  decal.material.side=T.DoubleSide
  box(top,glow(u.role===2?0xffbf12:s>0?0xf23044:0x3492ff),s*.492,1.876,.13,.47,.102,.32,false)
  if(u.role===0){
   box(top,rail,.36*s,1.818,1.14,.08,.068,1.45)
   for(let j=0;j<5;j++)box(top,0xcbd8dc,0,1.83,.52+j*.29,.69,.04,.058,false)
  }
 }
 if(u.role===2){
  beam(top,0xffa331,V(-.65,1.4,1.52),V(0,1.93,2.08),.112)
  beam(top,0xffa331,V(.65,1.4,1.52),V(0,1.93,2.08),.112)
 }
 batch(top);u.left=halo(c.body,u.role===2?0xffbb23:0xff2333,-.52,1.93,.13,2.7,.85)
 u.right=halo(c.body,u.role===2?0xffbb23:0x208bff,.52,1.93,.13,2.7,.85)
 return c
}
function sendUnit6(u,event){
 const b=event.c
 if(u.c&&(u.c===car||u.c.wreck||u.c.claimed||u.c.burning||u.c.mode==='player'||u.c.mode==='coast'))return false
 if(u.c?.mode==='park'&&dist(player,u.c)<75)return false
 if(!u.c)u.c=buildResponse6(u)
 let c=u.c
 let vert=abs(b.x-snap(b.x))<=abs(b.z-snap(b.z)),road=snap(vert?b.x:b.z),axis=vert?b.z:b.x
 if(abs((vert?b.x:b.z)-road)>26)return false
 let best=null,score=Infinity
 for(let k=0;k<12;k++){
  let dir=(k+u.role)%2?1:-1,lane=road+(u.role===2?[3,-3,6,-6][floor(k/2)%4]:u.role===0?3:-3)*dir
  let start=axis+dir*(62+floor(k/2)*11)
  if(abs(start)>273)continue
  let x=vert?lane:start,z=vert?start:lane,a=vert?(dir>0?0:PI):dir>0?-PI/2:PI/2
  if(dist({x,z},player)<49||carBlocked(c,x,z,a)||cars.some(t=>t!==c&&t.mode!=='off'&&abs(x-t.x)<6&&abs(z-t.z)<6))continue
  let penalty=k*.11
  for(let t of cars){
   if(t===c||t===b||t.mode==='off')continue
   const along=((vert?t.z:t.x)-axis)*dir
   if(along>6&&along<abs(start-axis)&&abs((vert?t.x:t.z)-lane)<2.85)penalty+=t.mode==='traffic'?2:12
  }
  if(penalty<score){best={x,z,a,dir};score=penalty}
  if(score<1)break
 }
 if(!best)return false
 Object.assign(c,{x:best.x,z:best.z,a:best.a,mode:'rescue',v:13,y:0,side:0,braking:false})
 Object.assign(u,{event,time:0,state:'enroute',wait:0,vert,dir:best.dir,stuck:0,patient:null,hook:false,backout:false})
 event.answered|=1<<u.role
 syncCar(c,0);return true
}
const jet6=(()=>{
 const n=44,g=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(n*3),3)
 g.setAttribute('position',positions)
 let jet=new T.Points(g,new T.PointsMaterial({color:0xbbeaff,size:.19,map:spotMap,transparent:true,depthWrite:false,opacity:.76}))
 jet.visible=false;jet.frustumCulled=false;scene.add(jet)
 return (c,b)=>{
  jet.visible=!!c
  if(!c)return
  for(let i=0;i<n;i++){
   let f=(i/n+driveTime*1.94)%1
   positions.setXYZ(i,lerp(c.x,b.x,f)+.17*f*sin(25*i),lerp(1.94,.75,f)+6*f*(1-f)+cos(i*37)*f*.21,lerp(c.z,b.z,f)+.16*f*sin(14*i))
  }
  positions.needsUpdate=true
 }
})()
const cable6=mesh(scene,cube,0x424851,0,0,0,1,1,1,false)
cable6.visible=false
function unitMove6(u,dt,depart){
 let c=u.c,b=u.event.c,d=dist(c,b)
 const target=depart?15:clamp((d-(u.role===0?8:6))*.96,1.3,16)
 let a=c.a,v=damp(c.v,target,4,dt)
 if(depart&&u.hook)v=-min(abs(c.v)+dt*3,5.2)
 else if(depart&&u.role!==2){
  if(!u.backout)u.backout=abs(u.vert?c.x-b.x:c.z-b.z)<3.4
  if(u.backout)v=-min(abs(c.v)+dt*4,8)
 }
 let dx=sin(a)*dt*v,dz=-cos(a)*dt*v,x=c.x+dx,z=c.z+dz
 const blocked=(v,X,Z)=>carBlocked(v,X,Z)||cars.some(o=>o!==v&&o.mode!=='off'&&abs(o.x-X)<5.45&&abs(o.z-Z)<5.45&&vehicleContact(v,o,X,Z))||!car&&hero.y<1.8&&hypot(hero.x-X,hero.z-Z)<3&&carBoxes(v,X,Z).some(t=>circleBox(hero.x,hero.z,.38,t))||noseBlocked(v,X,Z)
 if(blocked(c,x,z)){
  c.v=0;c.braking=true;u.stuck+=dt;return
 }
 if(u.hook){
  const len=hypot(x-b.x,z-b.z),drag=max(0,len-6.35)/max(.001,len)
  let bx=b.x+(x-b.x)*drag,bz=b.z+(z-b.z)*drag
  if(blocked(b,bx,bz)){c.v=0;u.hook=false;u.stuck+=dt;return}
  b.x=bx;b.z=bz;syncCar(b,dt)
 }
 c.x=x;c.z=z;c.braking=v<c.v-.015;c.v=v;u.stuck=0
 syncCar(c,dt)
}
function cityStep6(dt){
 if(!scenes6.length&&!responseFleet6.some(u=>u.event))return
 rescueTimer6-=dt
 for(let i=scenes6.length-1;i>=0;i--){
  const s=scenes6[i];s.time+=dt
  if(s.time>60||s.c.mode==='off'||!s.c.wreck)scenes6.splice(i,1)
 }
 let check=rescueTimer6<=0
 if(check)rescueTimer6=.54
 for(let u of responseFleet6){
  if(!u.event){
   if(check)for(let s of scenes6)if(!(s.answered&(1<<u.role))&&s.time>=[.35,3,13][u.role]&&s.time<[9,20,44][u.role]&&sendUnit6(u,s))break
   continue
  }
  let c=u.c,s=u.event,b=s.c,d=dist(c,b)
  u.time+=dt
  if(c.mode!=='rescue'||c.hp<=0||c.wreck||c.burning){
   if(c.mode==='rescue')c.mode='park'
   if(c===car||c.wreck||c.mode==='player')u.c=null
   u.event=null;u.left.visible=u.right.visible=false;continue
  }
  const diff=(u.vert?c.z-b.z:c.x-b.x)*u.dir
  if(b.mode==='off'||!b.wreck||u.time>32){u.state='leave';u.hook=false}
  if(u.state==='enroute'){
   if(diff<(u.role===2?6.5:8.6)||u.stuck>1.5&&d<21){u.state='work';c.braking=true;c.v=0}
   else if(u.stuck>3.5)u.state='leave'
   else unitMove6(u,dt,false)
  }else if(u.state==='work'){
   u.wait+=dt
   if(u.role===0){
    let dir=V(b.x-c.x,-1.03,b.z-c.z)
    u.spray=d<24&&u.wait<5&&!coverRay(V(c.x,1.94,c.z),dir.normalize(),d-.2,c,b,true).material
    if(u.spray)suppressFire6(b,dt)
    if(u.wait>5.5){u.spray=false;u.state='leave'}
   }else if(u.role===1){
    if(u.wait<.15)u.patient=citizens.find(h=>h.down>0&&dist(h,c)<22)
    if(u.patient?.down>0&&u.wait>1.4)u.patient.down=max(.15,u.patient.down-3*dt)
    if(!car&&dist(hero,c)<6&&!heat&&data.life<100)data.life=min(100,data.life+dt*6)
    if(u.wait>8)u.state='leave'
   }else if(s.time>25&&!b.burning){
    if(d<10&&!cars.some(o=>o!==b&&o!==c&&o.mode!=='off'&&vehicleContact(c,o))){
     c.v=0;u.hook=true;u.state='leave'
    }else u.state='leave'
   }
  }else{
   unitMove6(u,dt,true)
   if((dist(c,player)>75&&u.time>9)||u.stuck>4||u.time>52){
    if(u.hook&&dist(b,player)>65&&fireOffscreen(b))fireRetireWreck(b)
    c.v=0;c.mode=dist(c,player)>75?'off':'park';u.event=null;u.left.visible=u.right.visible=false
    u.hook=false
   }
  }
 }
}
function cityFrame6(){
 jet6(null);cable6.visible=false
 if(mode!=='play'||race)return
 for(let u of responseFleet6){
  if(!u.event||!u.c?.root.visible||u.c.mode!=='rescue')continue
  let c=u.c,b=u.event.c
  u.left.visible=floor(elapsed*7)%2===0;u.right.visible=!u.left.visible
  if(u.state==='work'&&u.role===0&&u.spray)jet6(c,b)
  if(u.hook&&b.mode!=='off'){
   const a=V(c.x+sin(c.a)*2,.96,c.z-cos(c.a)*2),end=V(b.x,.71,b.z)
   cable6.visible=true;cable6.position.copy(a).lerp(end,.5);cable6.lookAt(end);cable6.scale.set(.056,.056,a.distanceTo(end))
  }
 }
}


const lawInitial=[0,1,2,3,4,5],lawLimit=[0,1,2,4,5,6],lawInterval=[0,0,0,20,15,10]
const lawFleet=[],lawLeaving=[]
let lawSearch=null,lawAir=null,lawRotor=null,lawKnownCar=null
let lawDispatch=0,lawSpent=0,lawWave=0,lawSerial=0,lawResponse=0,lawCrimeAt=-Infinity,lawSirenAt=0,lawRetry=0,lawBlastAt=-Infinity
function lawRemember(where,vehicle=lawKnownCar){
 const a=where.a??lastReport?.a??0,v=where.v??0
 lastReport={x:where.x,z:where.z,a,v}
 lawKnownCar=vehicle
}
function lawWanted(n,reason,where){
 if(mode!=='play'||quietLeft62>0||!(n>0)||typeof invisible6==='function'&&invisible6())return false
 if(driveTime-lawBlastAt<.08&&(reason==='致人倒地'||reason==='伤害行人'||reason==='袭击警员'))return false
 const previous=heat,crimeTime=driveTime
 if(!previous&&data.parole){n++;data.parole=false;save();tone(210,.42)}
 heat=clamp(heat+n,0,5)
 lawCrimeAt=crimeTime;lawRemember(where,where===player?car:where.vehicle??lawKnownCar)
 charge=reason;searching=false;lawSearch=null;pursuitGap=Infinity;evade=0
 gunReport=null;reportTime=0
 lawResponse=max(lawResponse,previous?1.4:3.4)
 if(heat>previous){
  const milestone=heat>=4?1:0
  lawDispatch=max(lawDispatch,lawInitial[heat]-(heat>=3?cops.length:lawSpent),milestone)
  lawWave=lawInterval[heat]
 }
 lawDispatchUnits()
 if(heat===5&&!lawAir)lawLaunchAir()
 return heat>previous
}
function lawCanSee(source,closeOnly=false){
 if(!heat||source.retreat||source.wreck||source.burning||typeof invisible6==='function'&&invisible6())return false
 if(source.tyres&&(source.lawUnitLost||source.officer?.active))return false
 const d=dist(source,player),air=source===lawAir,range=air?93:breakRange[heat]+(source.policeOfficer?5:0)
 if(d>range||closeOnly&&d>26)return false
 if(!closeOnly&&car&&car!==lawKnownCar&&d>(air?31:17)&&!(abs(car.v)>25&&d<38))return false
 if(!air&&d>13){
  const a=atan2(player.x-source.x,source.z-player.z)
  if(abs(wrap(a-source.a))>(source.policeOfficer?1.78:1.48))return false
 }
 return clearSight(source,player)
}
function lawCanSeeSwitch(){
 return heat>0&&(cops.some(c=>lawCanSee(c,true))||policeUnits.some(h=>h.active&&lawCanSee(h,true))||!!lawAir&&lawCanSee(lawAir,true))
}
function lawVehicleChanged(c){
 if(lawCanSeeSwitch())lawKnownCar=c
}
function lawReleaseVehicle(c){
 const i=cops.indexOf(c),j=lawLeaving.indexOf(c)
 if(i>=0)cops.splice(i,1)
 if(j>=0)lawLeaving.splice(j,1)
 if(c.officer){c.officer.vehicle=null;c.officer=null}
 c.lawPath=null;c.lawPost=null
}
function lawWreck(c,caused){
 if(c.lawWreckHandled)return
 c.lawWreckHandled=true
 if(cops.includes(c)||lawLeaving.includes(c))lawReleaseVehicle(c)
 if(c!==car)c.mode='park'
 c.v=c.side=c.steer=0
 if(near===c)near=null
 if(caused){
  if(driveTime-lawCrimeAt>.32)wanted(c.police?2:1,c.police?'摧毁警车':'车辆爆炸',c)
  lawBlastAt=driveTime
 }
}
function lawClear(immediate=false){
 for(const c of cops){
  c.lawPath=null;c.lawPost=null
  if(c.wreck||c.claimed||c===car||c.mode==='off'||c.burning)continue
  if(c.lawUnitLost){c.mode='park';c.lawRetired=true;continue}
  c.lawClock=0;c.lawRetired=true
  lawLeaving.push(c)
  if(!c.officer?.active){c.mode='cop';c.officer=null}
 }
 cops.length=0;lawSearch=null;lawKnownCar=null
 lawDispatch=lawSpent=lawWave=lawResponse=lawRetry=0;lawCrimeAt=lawBlastAt=-Infinity
 if(lawAir){lawAir.departing=true;lawAir=null}
 if(immediate){
  for(const c of lawLeaving){
   c.lawExit=null;c.officer=null
   if(c===car||c.claimed||c.wreck||c.burning||c.mode==='player')continue
   c.mode='off';c.root.visible=false;c.v=c.side=0
  }
  lawLeaving.length=0
  if(lawRotor){lawRotor.root.visible=false;lawRotor.lamp.visible=false}
 }
}
function lawHospitalRespawn(){
 gunReport=null;reportTime=panicDelay=0
 if(!heat)return
 lawRemember(player,null)
 lawSearch=null;searching=false;evade=busted=0;pursuitGap=Infinity
 lawResponse=5
 const available=cops.filter(c=>!c.lawUnitLost&&!c.wreck&&!c.burning).length
 lawDispatch=max(lawDispatch,lawInitial[heat]-available)
 lawRetry=0
}
function lawSpawnPoint(role){
 if(!lastReport)return null
 const view=camera.getWorldDirection(V()),eye=camera.position
 const report=lastReport,template={type:role==='patrol'?1:2,police:true,y:0}
 let best=null,score=Infinity
 for(const road of roads){
  for(const vertical of [true,false])for(const side of [-1,1]){
   const axis=vertical?report.z:report.x
   for(const offset of [72,112,156]){
    const along=clamp(axis+side*offset,-B+12,B-12)
    const a=vertical?(side>0?0:PI):(side>0?-PI/2:PI/2)
    const x=vertical?trafficLane(road+4*cos(a),along):along
    const z=vertical?along:road+4*sin(a)
    const p={x,z,a},d=dist(p,player),r=dist(p,report)
    const candidate=abs(r-(lawSpent?113:87))+(cops.length%2?side:-side)*4+(role==='roadblock'?-r*.21:0)
    if(candidate>=score||d<50||d>247||r<58||abs(along-snap(along))<12)continue
    if(carBlocked(template,x,z,a)||cars.some(c=>c.mode!=='off'&&dist(c,p)<(c.burning?13:7)))continue
    if(occupiedOnFoot(x,z,0))continue
    const ray=V(x-eye.x,1.3-eye.y,z-eye.z),len=ray.length()
    if(len<192&&ray.normalize().dot(view)>.68&&!coverRay(eye,ray,len-2,null,null,true).material)continue
    score=candidate;best=p
   }
  }
 }
 return best
}
function lawRoadPost(report){
 const dx=sin(report.a),dz=-cos(report.a),vertical=abs(dz)>abs(dx)
 const side=Math.sign(vertical?dz:dx)||1
 const axis=vertical?report.z:report.x,line=vertical?snap(report.x):snap(report.z)
 let ahead=snap(axis+side*61)+side*16
 if(abs(ahead)>B||abs(ahead-axis)<26)ahead=clamp(axis+side*65,-B+13,B-13)
 return vertical?{x:line+1,z:ahead,a:PI/2}:{x:ahead,z:line-1,a:0}
}
function lawDispatchUnits(){
 if(quietLeft62>0)return
 while(lawDispatch>0&&cops.length<lawLimit[heat]){
  const role=heat>=5&&!cops.some(c=>c.lawRole==='tactical')?'tactical':heat>=4&&!cops.some(c=>c.lawRole==='roadblock')?'roadblock':'patrol'
  const point=lawSpawnPoint(role)
  if(!point){lawRetry=.45;return}
  let c=lawFleet.find(o=>o.mode==='off'&&!o.wreck&&!o.claimed&&!o.burning&&o.lawRole===role&&o.hp>0)
  if(!c){
   c=spawn(role==='patrol'?1:2,role==='tactical'?0x344851:0xf7f8fc,point.x,point.z,point.a,'cop')
   lawFleet.push(c)
   if(role==='tactical'){
    const trim=group(c.body)
    box(trim,0x152831,0,.41,-2.39,1.99,.28,.16)
    for(const side of [-1,1]){
     box(trim,0xa3aab0,side*1.058,1.003,.55,.065,.28,1.39)
     for(let i=0;i<5;i++)box(trim,0x23353c,side*1.092,1.13,-.02+i*.24,.029,.064,.16)
    }
    for(const x of [-.67,.67])box(trim,0x657b83,x,.64,-2.44,.06,.53,.102)
    batch(trim)
   }
  }
  Object.assign(c,point,{mode:'cop',v:15,lawRole:role,lawId:lawSerial++,lawClock:0,lawBlock:0,lawReverse:0,lawPath:null,lawSurvey:-1,lawTarget:null,lawUnitLost:false,lawRetired:false,lawPost:role==='roadblock'?lawRoadPost(lastReport):null,lawEmplaced:false,officer:null})
  c.root.visible=true;syncCar(c,0);cops.push(c)
  lawDispatch--;lawSpent++
 }
}
function lawOpenPath(c,p){
 const dx=p.x-c.x,dz=p.z-c.z,len=hypot(dx,dz)
 if(len<.5)return true
 const a=atan2(dx,-dz),steps=Math.ceil(len/4)
 for(let i=1;i<=steps;i++){
  const x=c.x+dx*i/steps,z=c.z+dz*i/steps
  if(carBlocked(c,x,z,a)||cars.some(o=>o!==c&&o.burning&&dist(o,{x,z})<9))return false
 }
 return true
}
function lawRoute(c,goal){
 const start={x:snap(c.x),z:snap(c.z)},end={x:snap(goal.x),z:snap(goal.z)}
 const axes=(axis,other)=>{
  const route=[],p={...start}
  if(dist(c,start)>10){
   const vertical=abs(c.x-start.x)<abs(c.z-start.z)
   const axis=vertical?'z':'x',delta=(vertical?-cos(c.a):sin(c.a))*L
   if(abs(delta)>52&&((start[axis]-c[axis])*delta<0)&&abs(start[axis]+delta)<=B+3){
    const entry={...start,[axis]:clamp(start[axis]+Math.sign(delta)*L,-B,B)}
    if(dist(entry,end)<dist(start,end)+5)Object.assign(p,entry)
   }
   route.push({...p})
  }
  for(const k of [axis,other]){
   while(p[k]!==end[k]){p[k]+=Math.sign(end[k]-p[k])*L;route.push({...p})}
  }
  route.push(goal)
  return route
 }
 const options=[axes('x','z'),axes('z','x')]
 const cost=route=>{
  let previous=c,total=0
  for(const [i,p] of route.entries()){
   total+=dist(previous,p)
   if(i===0){
    total+=abs(wrap(atan2(p.x-c.x,c.z-p.z)-c.a))*9
    if(!lawOpenPath(c,p))total+=14
   }
   for(const v of cars)if(v.burning){
    const x=clamp(v.x,min(previous.x,p.x),max(previous.x,p.x))
    const z=clamp(v.z,min(previous.z,p.z),max(previous.z,p.z))
    if(dist(v,{x,z})<10)total+=48
   }
   previous=p
  }
  return total
 }
 return cost(options[0])<=cost(options[1])?options[0]:options[1]
}
function lawWaypoint(c,goal,dt){
 const nearGoal=dist(c,goal)<33
 if((c.lawClock-=dt)<=0||!c.lawPath){
  c.lawClock=.78+(c.lawId%4)*.12
  if(nearGoal&&lawOpenPath(c,goal))c.lawPath=[goal]
  else{
   const rx=snap(goal.x),rz=snap(goal.z)
   const street=abs(goal.x-rx)<abs(goal.z-rz)?{x:rx,z:goal.z}:{x:goal.x,z:rz}
   c.lawPath=lawRoute(c,street)
  }
 }
 const path=c.lawPath
 while(path.length>1&&dist(c,path[0])<8.6)path.shift()
 if(path.length===1)return path[0]
 const p=path[0],dx=p.x-c.x,dz=p.z-c.z
 if(hypot(dx,dz)<15)return p
 return abs(dx)<abs(dz)?{x:trafficLane(p.x-3.4*Math.sign(dz),p.z),z:p.z}:{x:p.x,z:p.z+3.4*Math.sign(dx)}
}
function lawAhead(c,x,z,a){
 if(carBlocked(c,x,z,a))return true
 for(const o of cars){
  if(o===c||o.mode==='off'||o===car&&heat&&abs(c.v)>8)continue
  const d=dist(o,{x,z})
  if(o.burning&&d<8.6&&d<dist(o,c))return true
  if(d<4.45&&d<dist(o,c)-.003&&vehicleContact(c,o,x,z))return true
 }
 return false
}
function lawDrive(c,goal,dt,leaving=false){
 const p=lawWaypoint(c,goal,dt),distance=dist(c,p)
 const angle=distance>.6?atan2(p.x-c.x,c.z-p.z):c.a
 const facing=wrap(angle-c.a)
 let steer=angle
 let speed=min(leaving?17:25+heat*2.4,distance*1.5+2.8)*clamp(1-abs(facing)/2.7,.14,1)
 if(!leaving&&c.lawDeploy)speed=min(speed,max(2,(dist(c,goal)-16)*1.46))
 if(c.lawPost&&dist(goal,c)<9){
  speed=min(speed,max(0,(dist(goal,c)-1.3)*2))
  if(dist(goal,c)<2.7){
   steer=c.lawPost.a
   if(abs(wrap(steer-c.a))<.16){c.lawEmplaced=true;c.mode='park'}
  }
 }
 if(c.lawReverse<=0&&speed>3){
  const probe=min(7.6,2.8+abs(c.v)*.22)
  const blocked=a=>lawAhead(c,c.x+sin(a)*probe,c.z-cos(a)*probe,a)
  if(blocked(c.a)){
   const side=c.lawId%2?1:-1
   const options=[c.a+side*.44,c.a-side*.44,c.a+side*.83,c.a-side*.83]
   const detour=options.find(a=>!blocked(a))
   if(detour!=null){steer=detour;speed=min(speed,10)}
   else speed=min(speed,2)
  }
 }
 if(c.lawReverse>0){
  c.lawReverse-=dt;speed=-4.2
  steer=c.a+clamp(facing,-.8,.8)*-.65
 }
 const turn=wrap(steer-c.a),next=wrap(c.a+clamp(turn,-dt*2.85,dt*2.85))
 if(!lawAhead(c,c.x,c.z,next))c.a=next
 c.steer=damp(c.steer,clamp(turn,-1,1),7,dt)
 c.braking=speed<c.v-1||speed<.4
 c.v=damp(c.v,speed,c.braking?6:3.4,dt)
 const x=c.x+sin(c.a)*c.v*dt,z=c.z-cos(c.a)*c.v*dt
 if(lawAhead(c,x,z,c.a)){
  c.v*=.45;c.lawBlock+=dt
 }else{
  const bump=collisionMove(c,x-c.x,z-c.z,1.12)
  c.lawBlock=bump?c.lawBlock+dt:max(0,c.lawBlock-dt*1.3)
 }
 if(c.lawBlock>1.1){
  c.lawReverse=.8;c.lawBlock=0;c.lawPath=null
 }
}
function lawSearchPoint(unit,radius=43){
 if(lawSearch&&unit.lawSearchStamp!==lawSearch){
  unit.lawSearchStamp=lawSearch;unit.lawTarget=null;unit.lawSurvey=-1
 }
 const report=lawSearch||lastReport
 if(!unit.lawTarget||dist(unit,unit.lawTarget)<6){
  const step=(unit.lawSurvey=(unit.lawSurvey??-1)+1)
  const a=(unit.lawId??unit.idx??0)*2.399+step*1.91
  const r=step===0?0:radius*(.44+(step%4)*.15)
  unit.lawTarget={x:clamp(report.x+sin(a)*r,-B,B),z:clamp(report.z+cos(a)*r,-B,B)}
 }
 return unit.lawTarget
}
function lawOutOfView(c){
 const eye=camera.position,ray=V(c.x-eye.x,1.2-eye.y,c.z-eye.z),len=ray.length()
 return len>214||len>86&&(ray.normalize().dot(camera.getWorldDirection(V()))<.58||!!coverRay(eye,ray,len-2,null,c,true).material)
}
function lawDepart(dt){
 for(let i=lawLeaving.length-1;i>=0;i--){
  const c=lawLeaving[i]
  if(c.wreck||c.burning||c.claimed||c===car){lawLeaving.splice(i,1);c.mode=c===car?'player':'park';continue}
  if(c.officer?.active)continue
  c.mode='cop'
  c.lawExit??={x:c.x<player.x?-B:B,z:c.z<player.z?-B:B}
  if(dist(c,player)>106&&lawOutOfView(c)){
   c.mode='off';c.root.visible=false;c.lawExit=null;lawLeaving.splice(i,1)
   continue
  }
  lawDrive(c,c.lawExit,dt,true)
 }
}
function lawStep(dt){
 if(quietLeft62>0)return
 lawDepart(dt)
 if(!heat){policeStep(dt);return}
 lawResponse=max(0,lawResponse-dt)
 let closest=Infinity
 for(const c of [...cops]){
  if(c.wreck||c.claimed||c.mode==='off'){lawReleaseVehicle(c);continue}
  if(c.burning&&c.officer?.active)c.officer.cover=null
  if(lawCanSee(c))closest=min(closest,dist(c,player))
 }
 for(const h of policeUnits)if(h.active&&lawCanSee(h))closest=min(closest,dist(h,player))
 if(lawAir&&lawCanSee(lawAir))closest=min(closest,dist(lawAir,player))
 pursuitGap=closest
 if(closest<Infinity){lawRemember(player,car);lawResponse=0;lawSearch=null}
 searching=closest===Infinity&&lawResponse<=0
 if(searching){
  if(!lawSearch)lawSearch={x:lastReport.x,z:lastReport.z,radius:30+heat*8}
  evade+=dt
  if(evade+1e-7>=escapeSeconds[heat]){clearHeat();toast('已甩开追逐');tone(717,.2);return}
 }
 for(const c of cops){
  if(c.mode!=='cop'||c.burning)continue
  c.lawDeploy=!c.lawUnitLost&&(!car||abs(car.v)<6)&&dist(c,lastReport)<28&&lawCanSee(c)
  let goal=c.lawPost||(searching?lawSearchPoint(c,lawSearch.radius):lastReport)
  if(!c.lawPost&&!searching&&c.lawRole==='tactical'&&abs(lastReport.v)>6){
   goal={x:clamp(lastReport.x+sin(lastReport.a)*24,-B,B),z:clamp(lastReport.z-cos(lastReport.a)*24,-B,B)}
  }
  if(!c.lawPost&&dist(c,goal)<6&&c.lawUnitLost){c.v=damp(c.v,0,5,dt);continue}
  lawDrive(c,goal,dt)
 }
 policeStep(dt)
 if(mode!=='play'||!heat)return
 if(lawDispatch>0&&(lawRetry-=dt)<=0)lawDispatchUnits()
 if(heat>=3&&(lawWave-=dt)<=0){
  lawWave=lawInterval[heat]
  const spent=cops.find(c=>c.lawUnitLost&&!c.officer?.active&&!c.burning)
  if(spent){lawReleaseVehicle(spent);spent.lawRetired=true}
  if(cops.length>=lawLimit[heat]){
   const distant=cops.find(c=>dist(c,player)>114&&!c.officer?.active&&!c.lawEmplaced)
   if(distant){lawReleaseVehicle(distant);distant.lawClock=0;distant.lawRetired=true;lawLeaving.push(distant)}
  }
  if(cops.length<lawLimit[heat]){lawDispatch=max(lawDispatch,1);lawDispatchUnits()}
 }
}
function lawBuildAir(){
 const root=group(scene),shell=group(root),rotor=group(root,0,1.72,.18),tail=group(root,.22,.75,5.15)
 const blue=0x253c53,black=0x121e29,white=0xe2ecea
 ball(shell,blue,0,.45,-.1,1.48,.99,2.57)
 ball(shell,0x618b9b,0,.54,-1.29,1.22,.73,1.19)
 box(shell,black,0,1.19,.18,1.2,.41,1.81)
 box(shell,white,0,-.03,-.26,1.26,.18,2.65)
 const boom=box(shell,blue,0,.42,2.95,.38,.34,4.49);boom.rotation.x=.075
 const fin=box(shell,white,0,.90,4.93,.16,.93,.72);fin.rotation.x=-.32
 for(const s of [-1,1]){
  box(shell,black,s*.79,-.66,-.03,.094,.12,3.53)
  for(const z of [-.93,.93])box(shell,black,s*.7,-.32,z,.097,.81,.094).rotation.z=s*.37
  box(shell,white,s*1.14,.29,.46,.023,.18,.88)
  box(shell,0x8da3af,s*1.008,.56,-.54,.02,.45,.71)
 }
 box(rotor,black,0,0,0,11.5,.045,.17)
 box(rotor,black,0,0,0,.17,.045,11.5)
 box(tail,black,0,0,0,.08,.089,1.39)
 box(tail,black,0,0,0,.08,1.39,.089)
 const lamp=new T.SpotLight(0xbbdbff,35,76,0.15,.75,1.7)
 root.add(lamp,lamp.target);lamp.position.set(0,-.43,-1);lamp.target.position.set(0,-38,-5)
 const light=halo(shell,0xcceeff,0,-.43,-1,1.9,.7)
 const beacon=halo(shell,0xff3351,-.22,.95,4.8,2,.64)
 batch(shell)
 return {root,rotor,tail,lamp,light,beacon,x:0,z:0,y:42,a:0,age:0,departing:false}
}
function lawLaunchAir(){
 lawRotor??=lawBuildAir()
 const p=lastReport
 lawAir=lawRotor
 if(lawAir.root.visible&&lawAir.departing){lawAir.departing=false;return}
 Object.assign(lawAir,{x:clamp(p.x-155,-236,236),z:p.z+(p.z>0?135:-135),y:53,a:PI/2,age:0,departing:false})
 lawAir.root.position.set(lawAir.x,lawAir.y,lawAir.z);lawAir.root.visible=true
}
function lawFrame(dt){
 const air=lawRotor
 if(air?.root.visible){
  air.rotor.rotation.y+=dt*30;air.tail.rotation.x+=dt*43
  air.beacon.material.opacity=sin(elapsed*6.5)>.15?.84:.09
  if(mode==='play'){
   air.age+=dt
   const p=lastReport||air
   const orbit=air.age*.26
   const goal=air.departing?{x:air.x+sin(air.a)*120,z:air.z-cos(air.a)*120}:
     {x:p.x+sin(orbit)*43,z:p.z+cos(orbit)*43}
   const turn=wrap(atan2(goal.x-air.x,air.z-goal.z)-air.a)
   air.a=wrap(air.a+clamp(turn,-dt*.96,dt*.96))
   const speed=air.departing?36:clamp(dist(air,goal)*.68,12,33)
   air.x+=sin(air.a)*speed*dt;air.z-=cos(air.a)*speed*dt
   air.y=damp(air.y,air.departing?88:43,air.departing?.38:1.3,dt)
   air.root.position.set(air.x,air.y,air.z);air.root.rotation.set(0,-air.a,-turn*.09,'YXZ')
   air.lamp.target.position.set(0,-air.y-1,-7-5*sin(orbit*1.2))
   if(air.departing&&dist(air,player)>235)air.root.visible=false
  }
  air.lamp.visible=mode==='play'&&!air.departing&&dist(air,player)<116
 }
 if(mode!=='play'||!heat||elapsed<lawSirenAt)return
 lawSirenAt=elapsed+.96
 let nearest=Infinity
 for(const c of cops)if((c.mode==='cop'||c.lawEmplaced)&&!c.burning)nearest=min(nearest,dist(c,player))
 if(nearest<74){
  const volume=.11*(1-nearest/80)
  tone(610,.23,volume,'triangle');tone(820,.28,volume,'triangle',.24)
 }
}

// Vehicle damage, extinguishable fires and ground fuel.
let fireTool=0,firePour=false,fireCooldown=0,fireBottles=clamp(data.fireBottles6??7,0,12),fireFuel=clamp(data.fireFuel6??100,0,100),fireClock=0,fireScan=0,fireFlash6=0
let fireStarterSupply=!data.fireSupply63,firePourTick=0,firePreviewAt=0
const fireCars=new Set(),fireVictims=new Map(),firePuddles=[],fireBottlesAir=[],firePanelsAir=[]
const fireGeometry=new WeakMap(),fireDisposable=new WeakSet()
const fireDamageHUD=document.createElement('div')
fireDamageHUD.style.cssText='position:fixed;left:50%;bottom:calc(var(--tools-bottom, 10.3vh) + var(--tools-gap, 0px));transform:translateX(-50%);display:none;width:max-content;max-width:92vw;padding:8px 13px;border:1px solid #ffc58255;border-radius:8px;background:#151522ed;color:#fff2db;text-align:center;font:600 12px/1.5 system-ui;pointer-events:none;z-index:13'
const fireImpactHUD=document.createElement('div'),fireImpactText=document.createElement('span')
fireImpactHUD.style.cssText='position:fixed;left:0;top:0;display:none;width:22px;height:22px;border:2px solid currentColor;border-radius:50%;box-shadow:0 0 0 1px #161023,0 0 8px currentColor;pointer-events:none;z-index:12'
fireImpactText.style.cssText='position:absolute;left:50%;top:25px;transform:translateX(-50%);width:max-content;padding:2px 6px;border-radius:4px;background:#151522e8;font:700 11px/1.45 system-ui'
fireImpactHUD.append(fireImpactText)
const fireScreenFlash=document.createElement('div')
fireScreenFlash.style.cssText='position:fixed;inset:0;display:none;pointer-events:none;background:radial-gradient(ellipse,#fff6d6 5%,#ffc37c 54%,#521100 110%);mix-blend-mode:screen;z-index:12'
document.body.append(fireDamageHUD,fireImpactHUD,fireScreenFlash)

function isWreck(c){return !!c?.wreck}
function firePartData(c){
 return c.ruinedParts??={windows:0,tires:0,lamps:0,engine:0,bumpers:0,dents:[]}
}
function fireLocal(c,p){
 let dx=p.x-c.x,dz=p.z-c.z
 return V(dx*cos(c.a)+dz*sin(c.a),p.y-c.y,dz*cos(c.a)-dx*sin(c.a))
}
function fireWorld(c,x,y,z){
 return V(c.x+x*cos(c.a)-z*sin(c.a),c.y+y,c.z+x*sin(c.a)+z*cos(c.a))
}
function firePane(x,y,z,norm,type){
 if(abs(norm.x)>.57)return x>0?1:0
 if(z<[-.19,-.22,-.28,-.19][type])return 2
 if(z>[.54,.77,1.55,.54][type])return 3
 return x>0?1:0
}
function firePanelSlice(base,key,keep){
 let variants=fireGeometry.get(base)
 if(!variants){variants=new Map();fireGeometry.set(base,variants)}
 if(variants.has(key))return variants.get(key)
 const position=base.attributes.position,normal=base.attributes.normal,index=base.index.array,ids=[]
 let n=V(),p=V()
 for(let i=0;i<index.length;i+=3){
  let a=index[i],b=index[i+1],c=index[i+2]
  p.set((position.getX(a)+position.getX(b)+position.getX(c))/3,(position.getY(a)+position.getY(b)+position.getY(c))/3,(position.getZ(a)+position.getZ(b)+position.getZ(c))/3)
  n.set(normal.getX(a)+normal.getX(b)+normal.getX(c),normal.getY(a)+normal.getY(b)+normal.getY(c),normal.getZ(a)+normal.getZ(b)+normal.getZ(c)).normalize()
  if(keep(p,n))ids.push(a,b,c)
 }
 let g=new T.BufferGeometry()
 for(let attr in base.attributes)g.setAttribute(attr,base.attributes[attr])
 g.setIndex(ids);g.boundingBox=base.boundingBox;g.boundingSphere=base.boundingSphere
 variants.set(key,g)
 return g
}
function fireSetGeometry(o,g){
 if(o.geometry===g)return
 if(fireDisposable.has(o.geometry))o.geometry.dispose()
 o.userData.fireBase??=o.geometry
 o.geometry=g
}
function fireWindowVisual(c){
 const bits=c.ruinedParts?.windows||0
 for(let o of c.panels.glass){
  let base=o.userData.fireBase||o.geometry
  if(o.material===glassBroken)o.material=o.userData.intactGlass||(o.isInstancedMesh?glass:gtMaterials.glass)
  if(!bits){fireSetGeometry(o,base);continue}
  fireSetGeometry(o,firePanelSlice(base,'glass/'+c.type+'/'+bits,(p,n)=>!(bits&(1<<firePane(p.x,p.y,p.z,n,c.type)))))
 }
}
function fireLampVisual(c){
 const bits=c.ruinedParts?.lamps||0
 for(let [i,list] of c.panels.lamps.entries())for(let o of list){
  let end=o.userData.carLampEnd
  if(end==null){o.visible=!(bits&(1<<i));continue}
  let mask=(bits>>end)&3,base=o.userData.fireBase||o.geometry
  o.visible=mask!==3
  fireSetGeometry(o,!mask?base:firePanelSlice(base,'light/'+mask,p=>!(mask&(p.x>0?2:1))))
 }
}
function fireBumperSide(c,p){
 if(p.y>[.29,.32,.43,.29][c.type]||abs(p.z)<1.97)return -1
 return p.z<0?0:1
}
function fireBodyVisual(c){
 let parts=c.ruinedParts,bumper=parts?.bumpers||0,dents=parts?.dents||[]
 for(let [i,o] of c.panels.bumpers.entries())o.visible=!(bumper&(1<<i))
 for(let o of [...c.panels.paint,...c.panels.trim]){
  let base=o.userData.fireBase||o.geometry,source=base
  if(bumper&&c.panels.trim.includes(o))source=firePanelSlice(base,'bumper/'+c.type+'/'+bumper,p=>{
   let side=fireBumperSide(c,p)
   return side<0||!(bumper&(1<<side))
  })
  if(!dents.length){fireSetGeometry(o,source);continue}
  let g=new T.BufferGeometry(),position=source.attributes.position.clone()
  for(let attr in source.attributes)g.setAttribute(attr,source.attributes[attr])
  g.setIndex(source.index);g.setAttribute('position',position);g.deleteAttribute('normal')
  for(let i=0;i<position.count;i++){
   let x=position.getX(i),y=position.getY(i),z=position.getZ(i)
   for(let d of dents){
    let k=1-((x-d.x)**2+(y-d.y)**2*.83+(z-d.z)**2)/(d.r*d.r)
    if(k<=0)continue
    let w=k*k*d.amount*(.92+.08*sin(24*y+17*x-12*z))
    x+=d.dx*w;y+=d.dy*w;z+=d.dz*w
   }
   position.setXYZ(i,x,y,z)
  }
  g.computeVertexNormals();g.boundingSphere=base.boundingSphere;g.boundingBox=base.boundingBox
  fireDisposable.add(g);fireSetGeometry(o,g)
 }
}
function fireWheelVisual(c){
 for(let [i,{t}] of c.tyres.entries()){
  let ruined=c.ruinedParts?.tires&(1<<i)
  t.scale.set(ruined?.84:1,ruined?.73:1,ruined?.73:1)
 }
}
function restoreParts(c){
 if(!c)return
 c.ruinedParts=null;c.shattered=false;c.burning=0;c.wreck=false;c.fireRetired=false;c.fireWreckAge=0;c.fireHeat=0;c.fireCaused=false
 c.firePush=null;c.fireLastDamage=null;c.fireShotHeat=0;c.fireIgnition=0
 c.paint.color.set(c.color);c.paint.roughness=coupeAsset?.length?.216:.23
 for(let o of c.panels.glass)if(o.material===glassBroken)o.material=o.userData.intactGlass||(o.isInstancedMesh?glass:gtMaterials.glass)
 fireWindowVisual(c);fireLampVisual(c);fireWheelVisual(c);fireBodyVisual(c)
 fireCars.delete(c)
}
function applyRuinedParts(c,saved){
 if(!c?.panels||!saved)return
 const part=firePartData(c)
 for(const name of ['windows','tires','lamps','engine','bumpers'])part[name]=Number(saved[name])||0
 part.dents=Array.isArray(saved.dents)?saved.dents.slice(0,5):[]
 c.shattered=!!part.windows
 fireWindowVisual(c);fireLampVisual(c);fireWheelVisual(c);fireBodyVisual(c)
}
function fireDent(c,local,amount,radius){
 let parts=firePartData(c),d=parts.dents.find(p=>hypot(p.x-local.x,p.y-local.y,p.z-local.z)<.62)
 if(d){d.amount=min(.69,d.amount+amount*.68);d.r=max(d.r,radius)}
 else{
  let end=abs(local.z)>1.8,side=abs(local.x)>.62&&!end
  d={x:local.x,y:local.y,z:local.z,dx:side?-Math.sign(local.x):-.14*Math.sign(local.x),dy:end?.32:side?-.12:-.84,dz:end?-Math.sign(local.z):.12,amount,r:radius}
  if(parts.dents.length===5)parts.dents.shift()
  parts.dents.push(d)
 }
 fireBodyVisual(c)
}
function fireDetachBumper(c,side){
 let parts=firePartData(c),bit=1<<side
 if(parts.bumpers&bit)return
 parts.bumpers|=bit
 let p=fireWorld(c,0,min(.38,vehicleHeight(c)*.21),side===0?-2.19:2.19)
 if(dist(c,player)<105){
  let old=c.panels.bumpers[side],source=c.panels.trim[0],geometry=old?.geometry
  let base=source?.userData.fireBase||source?.geometry
  if(base)geometry=firePanelSlice(base,'detached/'+c.type+'/'+side,q=>fireBumperSide(c,q)===side)
  if(geometry){
   if(firePanelsAir.length>=20){let gone=firePanelsAir.shift();gone.o.removeFromParent()}
   let root=group(scene,p.x,p.y,p.z),o=mesh(root,geometry,old?.material||source.material,0,0,0,1,1,1)
   root.rotation.y=-c.a
   if(old)o.scale.copy(old.scale)
   else{o.position.z=side===0?2.19:-2.19;o.position.y=-(p.y-c.y)}
   firePanelsAir.push({o:root,t:8,v:V(rand(-1,1)+sin(c.a)*clamp(c.v,-6,6),rand(2.4,4.5),rand(-1,1)-cos(c.a)*clamp(c.v,-6,6)),spin:rand(2,6),floor:fireGround(p.x,p.z)})
  }
 }
 fireBodyVisual(c)
}
function damageCarCollision(c,severity,front=true){
 if(!c?.panels||c.wreck||severity<8)return
 let end=front?0:1,y=vehicleHeight(c)*.39,z=(front?-1:1)*2.29
 fireDent(c,V(clamp(c.steer,-1,1)*.69,y,z),clamp(severity*.013,.075,.47),.79)
 let bumper=firePartData(c).dents.find(d=>abs(d.z-z)<.58&&d.amount>.4)
 if(severity>=28||bumper)fireDetachBumper(c,end)
 rememberCar(c)
}
function damageDrive(c,dt){
 let p=c.ruinedParts
 if(!p||c.wreck)return
 let bias=0,count=0
 for(let [i,{t,front}] of c.tyres.entries())if(p.tires&(1<<i)){count++;bias+=Math.sign(t.position.x)*(front?1:.69)}
 if(count){
  c.side+=clamp(c.v,-30,30)*dt*(bias*.11+sin(elapsed*13)*count*.025)
  c.v=damp(c.v,0,.32*count,dt)
 }
 if(p.engine>15){
  let limit=performanceFor(c.type).top*clamp(1-p.engine/110,.31,1)
  if(abs(c.v)>limit)c.v=damp(c.v,Math.sign(c.v)*limit,3.5,dt)
 }
 if(c===car&&c.burning)boostOn=false
}
function bulletVehicleHit(c,result,damage,loud){
 let {point,carMesh:hit,material}=result
 if(c.wreck){chips(point,'metal',loud?5:2);if(loud)battleSound('metal',point);return}
 let parts=firePartData(c),q=fireLocal(c,point),i,didChange=false,object=hit?.object
 for(let mesh=object;mesh&&mesh!==c.body;mesh=mesh.parent)if(mesh.userData.carTire!=null){i=mesh.userData.carTire;break}
 if(i==null&&q.y<c.r*1.55&&abs(q.x)>.76)i=c.tyres.findIndex(({t})=>Math.abs(t.position.x-q.x)<.47&&Math.abs(t.position.z-q.z)<c.r*.99)
 let lamp=object?.userData.carLamp
 if(object?.userData.carLampEnd!=null)lamp=object.userData.carLampEnd+(q.x>0?1:0)
 if(lamp==null&&abs(q.z)>2.1&&abs(q.x)>.36&&q.y>vehicleHeight(c)*.27&&q.y<vehicleHeight(c)*.57)lamp=(q.z<0?0:2)+(q.x>0?1:0)
 let region='车身',bodyDamage=damage*2.8
 if(i>=0&&!(parts.tires&(1<<i))){
  parts.tires|=1<<i;fireWheelVisual(c);region='轮胎爆裂';bodyDamage*=.53;didChange=true
  fireEmit(1,point.x,point.y,point.z,5,.21,.8)
 }else if(material==='glass'){
  let n=hit?.face?.normal||V(q.x,0,0)
  let pane=firePane(q.x,q.y,q.z,n,c.type)
  parts.windows|=1<<pane;c.shattered=true;fireWindowVisual(c)
  chips(point,'glass',12);region='车窗碎裂';bodyDamage*=.45;didChange=true
 }else if(lamp!=null&&!(parts.lamps&(1<<lamp))){
  parts.lamps|=1<<lamp;fireLampVisual(c);region='车灯击碎';bodyDamage*=.63;didChange=true
 }else if(q.z<-.94&&q.y>.32&&abs(q.x)<.89){
  parts.engine=min(100,parts.engine+damage*4.8);region='发动机受损';bodyDamage*=1.36
 }
 let previous=c.hp
 c.hp=max(0,c.hp-bodyDamage*(1-specs[c.type].armor*.62))
 if(previous>0&&(c.hp<=0||floor(previous/22)!==floor(c.hp/22))&&material!=='glass'&&!(i>=0)){
  fireDent(c,q,clamp(damage*.047,.115,.36),.61)
  if(abs(q.z)>1.98&&q.y<.61&&c.hp<33)fireDetachBumper(c,q.z<0?0:1)
 }
 c.fireShotHeat=(c.fireShotHeat||0)+bodyDamage
 if((previous>0&&c.hp<=22||parts.engine>=66||c.fireShotHeat>=81)&&!c.burning)igniteVehicle(c,true)
 if(c.burning)region='车辆起火'
 if(didChange||loud){chips(point,material,loud?5:2);if(loud)battleSound(material,point)}
 if(loud){aim.info=region;aim.notice=.62;hitTime=.11}
 if(didChange||previous!==c.hp){rememberCar(c);if(garageCars.includes(c))save()}
}
for(let c of cars)if(c.fireRestorePending){applyRuinedParts(c,c.fireRestorePending);delete c.fireRestorePending}

// Sprites are instanced by blend mode; the only per-frame edits are compact buffers.
const fireArt=kind=>texture(canvas(96,96,(ctx,w,h)=>{
 let image=ctx.createImageData(w,h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let u=(x+.5)/w*2-1,v=(y+.5)/h*2-1,angle=atan2(v,u),d=hypot(u,v)
  let wisps=sin(6*u+2*v+.65*sin(8*v))+sin(12*u-8*v)+.55*sin(23*u-13*v)
  let mask=kind===0?clamp(1-hypot(u*(1.3+v*.35),v*.97))*clamp(.86+wisps*.18):
           kind===1?pow(clamp(1-d+.11*sin(7*angle)*(1-d)),1.45)*clamp(.82+wisps*.17):
           pow(clamp(1-d*(1+.073*cos(5*angle)+.055*sin(8*angle))),kind===2?1.22:3.1)
  image.data.set([255,255,255,round(mask*255)],(y*w+x)*4)
 }
 ctx.putImageData(image,0,0)
}))
function fireBatch(limit,kind){
 let g=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry()
 g.index=quad.index
 g.setAttribute('position',quad.attributes.position);g.setAttribute('uv',quad.attributes.uv)
 for(let [name,n] of [['spot',3],['shape',3],['ink',4]])g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(limit*n),n).setUsage(T.DynamicDrawUsage))
 let mat=new T.ShaderMaterial({
  uniforms:{stamp:{value:fireArt(kind)},light:{value:kind===2?1:0}},
  transparent:true,depthWrite:false,side:T.DoubleSide,
  blending:kind===0||kind===3?T.AdditiveBlending:T.NormalBlending,
  vertexShader:`
   attribute vec3 spot;attribute vec3 shape;attribute vec4 ink;
   varying vec2 texCoord;varying vec4 pigment;
   void main(){
    float s=sin(shape.z),c=cos(shape.z);
    vec2 p=mat2(c,s,-s,c)*(position.xy*shape.xy);
    vec4 v=viewMatrix*vec4(spot,1.);
    ${kind>=2?'v=viewMatrix*vec4(spot+vec3(p.x,0.,p.y),1.);':'v.xy+=p;'}
    gl_Position=projectionMatrix*v;
    texCoord=uv;pigment=ink;
   }`,
  fragmentShader:`
   uniform sampler2D stamp;uniform float light;
   varying vec2 texCoord;varying vec4 pigment;
   void main(){
    float mask=texture2D(stamp,texCoord).a;
    if(mask*pigment.a<.008)discard;
    gl_FragColor=vec4(pigment.rgb,mask*pigment.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 let o=new T.Mesh(g,mat);o.frustumCulled=false;o.renderOrder=kind>=2?3:kind===1?4:5;o.visible=false;scene.add(o)
 return {o,g,limit,count:0}
}
const fireBatchGold=fireBatch(420,0),fireBatchSmoke=fireBatch(180,1)
const fireBatchFuel=fireBatch(185,2),fireBatchSpill=fireBatch(155,3)
const fireBits=Array.from({length:600},()=>({life:0}))
let fireBitsActive6=false,fireBitCursor=0,fireSoundLock=0,fireRattle=0
const fireDebris=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.79}),85)
fireDebris.count=0;fireDebris.frustumCulled=false;fireDebris.castShadow=false;fireDebris.visible=false
fireDebris.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(fireDebris)
const fireFragments=Array.from({length:85},()=>({life:0})),fireDummy=new T.Object3D()
let fireFragmentCursor=0
const fireWaves=Array.from({length:8},()=>{
 let o=mesh(scene,new T.RingGeometry(.93,1,52),new T.MeshBasicMaterial({color:0xffb973,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}),0,0,0,1,1,1,false)
 o.rotation.x=-PI/2;o.visible=false
 return {o,age:1}
})
let fireWaveCursor=0
function fireStamp(b,x,y,z,w,h,a,r,g,blue,alpha){
 if(b.count>=b.limit)return
 let i=b.count++;b.g.attributes.spot.setXYZ(i,x,y,z);b.g.attributes.shape.setXYZ(i,w,h,a)
 b.g.attributes.ink.setXYZW(i,r,g,blue,alpha)
}
function fireFlush(b){
 b.o.visible=b.count>0;b.g.instanceCount=b.count;b.count=0
 if(b.o.visible)for(let key of ['spot','shape','ink'])b.g.attributes[key].needsUpdate=true
}
function fireEmit(kind,x,y,z,count,radius=1,power=1){
 for(let i=0;i<count;i++){
  fireBitsActive6=true;const p=fireBits[fireBitCursor++%fireBits.length]
  let a=rand(0,TAU),r=rand(.07,radius),s=sin(a),c=cos(a)
  p.x=x+s*r;p.y=y+rand(0,.36)*radius;p.z=z+c*r
  p.kind=kind;p.angle=rand(-PI,PI);p.spin=rand(-2.1,2.1)
  p.age=0;p.life=(kind===0?rand(.42,.93):kind===1?rand(1.75,4.35):kind===2?rand(.22,.63):rand(.23,.56))*(power>2?1.35:1)
  p.dx=s*(kind===0?rand(.4,1.6):kind===1?rand(.2,1):rand(2.1,7.8))*power
  p.dz=c*(kind===0?rand(.4,1.6):kind===1?rand(.2,1):rand(2.1,7.8))*power
  p.dy=(kind===0?rand(2.4,4.8):kind===1?rand(1.3,2.25):rand(1.8,7.4))*min(2.5,power)
  p.size=(kind===0?rand(.62,1.31):kind===1?rand(.82,1.6):kind===2?rand(.06,.18):rand(1.25,2.24))*min(2.4,power)
 }
}
function fireScatter(at,color,count,power){
 const steel=new T.Color(color)
 for(let i=0;i<count;i++){
  const a=rand(0,TAU),v=rand(1.7,power)
  let p=fireFragments[fireFragmentCursor++%fireFragments.length]
  p.x=at.x+rand(-.73,.73);p.y=at.y+rand(-.28,.28);p.z=at.z+rand(-1.32,1.32)
  p.dx=sin(a)*v;p.dz=cos(a)*v;p.dy=rand(1.3,power*.63);p.angle=a;p.spin=rand(-13,13)
  p.life=rand(3.2,8.6);p.size=rand(.08,.32);p.floor=fireGround(p.x,p.z);p.color=steel
 }
}
function fireEffectStep(dt){
 const scan=fireBitsActive6;fireBitsActive6=false
 if(scan)for(let p of fireBits)if(p.life>0){
  p.age+=dt
  let f=p.age/p.life
  if(f>=1){p.life=0;continue}
  fireBitsActive6=true
  p.x+=(p.dx+f*.8)*dt;p.z+=p.dz*dt;p.y+=p.dy*dt
  p.angle+=p.spin*dt
  if(p.kind===1){
   let s=p.size*(.67+2.54*f),fade=sin(PI*min(1,f*1.15))*.74,k=.095+.091*f
   fireStamp(fireBatchSmoke,p.x,p.y,p.z,s*1.49,s,p.angle,k*1.07,k*.97,k*.89,fade)
  }else if(p.kind===2){
   p.dy-=dt*12
   fireStamp(fireBatchGold,p.x,p.y,p.z,p.size,p.size*(1.82+abs(p.dy)*.24),p.angle,1,.57+.3*(1-f),.09,1-f*f)
  }else{
   let s=p.size*(.36+1.46*f),age=1-f,k=sin(PI*min(1,.08+f*1.04))
   fireStamp(fireBatchGold,p.x,p.y,p.z,s*.8,s*1.48,p.angle,1,.08+age*age*.65,.005+age**5*.42,(p.kind===3?1.48:1.16)*k)
  }
 }
 let used=0
 for(let p of fireFragments)if(p.life>0){
  p.life-=dt;p.x+=p.dx*dt;p.z+=p.dz*dt;p.y+=p.dy*dt;p.dy-=dt*14
  p.angle+=p.spin*dt
  if(p.y<p.floor+.06){
   p.y=p.floor+.06;p.dy=max(0,-p.dy*.18)
   p.dx*=.8;p.dz*=.8;p.spin*=.73
  }
  const s=p.size*min(1,p.life/.7)
  fireDummy.position.set(p.x,p.y,p.z);fireDummy.rotation.set(p.angle*.68,p.angle,p.angle*.34);fireDummy.scale.set(s,s*.32,s*1.58);fireDummy.updateMatrix()
  fireDebris.setMatrixAt(used,fireDummy.matrix);fireDebris.setColorAt(used++,p.color)
 }
 fireDebris.count=used;fireDebris.visible=used>0
 if(used){fireDebris.instanceMatrix.needsUpdate=true;fireDebris.instanceColor.needsUpdate=true}
 for(let i=firePanelsAir.length-1;i>=0;i--){
  let p=firePanelsAir[i],o=p.o
  o.position.addScaledVector(p.v,dt);o.rotation.z+=p.spin*dt;o.rotation.x+=p.spin*.63*dt;p.v.y-=dt*13
  if(o.position.y<=p.floor+.09){o.position.y=p.floor+.09;p.v.y=max(0,-p.v.y*.28);p.v.x*=.82;p.v.z*=.82;p.spin*=.61}
  if((p.t-=dt)<=0){o.removeFromParent();firePanelsAir.splice(i,1)}
 }
}
function fireExplosionSound(at,strength){
 const d=dist(at,player)
 if(!ac||!mixOut||!data.sound||d>130||fireSoundLock>0)return
 fireSoundLock=.12
 let t=ac.currentTime,gain=ac.createGain(),pan=ac.createStereoPanner()
 gain.gain.value=clamp(1-d/130)*clamp((prefs.volume||0)/100)*strength
 const relX=at.x-camera.position.x,relZ=at.z-camera.position.z
 pan.pan.value=clamp((relX*camera.matrixWorld.elements[0]+relZ*camera.matrixWorld.elements[2])/max(3,d),-1,1)
 gain.connect(pan);pan.connect(mixOut)
 let noise=ac.createBuffer(1,round(ac.sampleRate*.72),ac.sampleRate),wave=noise.getChannelData(0)
 for(let i=0;i<wave.length;i++)wave[i]=(Math.random()*2-1)*pow(1-i/wave.length,1.3)
 let sample=ac.createBufferSource(),low=ac.createBiquadFilter(),env=ac.createGain()
 sample.buffer=noise;low.type='lowpass';low.frequency.setValueAtTime(2400,t);low.frequency.exponentialRampToValueAtTime(180,t+.54)
 env.gain.setValueAtTime(1.05,t);env.gain.exponentialRampToValueAtTime(.004,t+.71)
 sample.connect(low);low.connect(env);env.connect(gain);sample.start(t)
 sample.onended=()=>{sample.disconnect();low.disconnect();env.disconnect();gain.disconnect();pan.disconnect()}
 tone(d<13?56:48,.64,.62*strength*clamp(1-d/85),'triangle')
 if(d<16&&strength>.6)tone(3150,1.33,.12*clamp(1-d/16),'sine',.065)
}

function fireGround(x,z,y=9){
 // Match the raised sidewalk, plaza and shop slabs, or the oil disappears below them.
 const surface=abs(x)<B&&abs(z)<B&&roadDist(x,z)>9?(parks.some(([u,v])=>abs(abs(x-u)-16)<13&&abs(abs(z-v)-16)<13)?.165:.145):0
 return max(surface,supportY({x,y,z}),rampY(x,z))
}
function fireNearby(x,z,r){
 return abs(x-player.x)<r&&abs(z-player.z)<r
}
function fireToolReady(){
 return mode==='play'&&!car&&!isWet()&&!vessel&&!race&&!runGame
}
function fireCancel(){
 if(firePour)save()
 fireTool=0;firePour=false;fireLastPour=null;fireImpactHUD.style.display=fireDamageHUD.style.display='none';firePreview.visible=false
}
function fireKey(k){
 if(k!=='Digit6'&&k!=='Digit7')return false
 if(!fireToolReady()){toast('请先上岸并步行使用投掷物',1.65);return true}
 let next=Number(k.slice(-1))
 if(fireTool===next)return true
 fireCancel();equip(-1);fireTool=next;fireCursorValid=false;firePreviewAt=0
 battleSound('switch',player)
 return true
}
const fireCursor=new T.Vector2(),fireAimDir=V(),fireAimTarget=V(),fireFlightMove=V(),fireFlightNext=V()
let fireCursorValid=false
function firePointerMove(e){
 if(fireTool!==6||!fireToolReady()||aim.dial)return false
 if(e.buttons===2){fireCursorValid=false;firePreviewAt=0;return false}
 if(e.target!==$('game')){fireCursorValid=false;firePreviewAt=0;return false}
 fireCursor.set(clamp(e.clientX/innerWidth*2-1,-.89,.89),clamp(1-e.clientY/innerHeight*2,-.83,.83))
 fireCursorValid=true
 return true
}
addEventListener('pointerdown',e=>{if(e.button===0)firePointerMove(e)},true)
const fireBottleMaterial=new T.MeshStandardMaterial({color:0x3a4227,metalness:.19,roughness:.22})
const fireCanMaterial=new T.MeshStandardMaterial({color:0xb32f24,metalness:.29,roughness:.37})
function fireItem(parent,bottle){
 let o=group(parent)
 if(bottle){
  cyl(o,fireBottleMaterial,0,-.04,0,.091,.235,12,.9)
  cyl(o,fireBottleMaterial,0,.095,0,.082,.075,12,.47)
  cyl(o,fireBottleMaterial,0,.162,0,.038,.089,10,.86)
  cyl(o,0xc38d57,0,-.06,0,.092,.088,12,.97)
  let wick=box(o,0xdbbd91,.01,.228,0,.065,.09,.035,false);wick.rotation.z=-.34
 }else{
  box(o,fireCanMaterial,0,0,0,.224,.31,.135)
  box(o,0x631d18,0,.073,.07,.166,.097,.014)
  box(o,fireCanMaterial,0,.205,0,.15,.045,.047)
  for(let s of [-1,1])box(o,fireCanMaterial,s*.063,.161,0,.027,.053,.048)
  cyl(o,0x39363a,.091,.159,0,.043,.036,10).rotation.z=-.43
  for(let s of [-1,1])box(o,0x77251a,0,-.04,s*.074,.078,.04,.018).rotation.z=s*.78
 }
 batch(o);o.visible=false
 return o
}
const fireBottleHeld=fireItem(scene,true),fireCanHeld=fireItem(scene,false)
const fireGravity=15.6,fireArcStep=.075,fireArcPoints=23
const firePreview=new T.InstancedMesh(ballGeo,new T.MeshBasicMaterial({color:0xffca80,transparent:true,opacity:.93,depthWrite:false}),fireArcPoints)
firePreview.frustumCulled=false;firePreview.count=0;firePreview.visible=false;scene.add(firePreview)
const fireProjectiles=Array.from({length:7},()=>fireItem(scene,true))
let fireLastPour=null,fireLanding=null,fireIgnitionTarget=null
function fireHand(){
 let y=hero.root.position.y+.97
 return V(hero.x+cos(camYaw)*.35+sin(camYaw)*.41,y,hero.z+sin(camYaw)*.35-cos(camYaw)*.41)
}
function fireThrow(){
 let start=fireHand();start.y+=.39
 fireAimDir.set(fireCursorValid?fireCursor.x:0,fireCursorValid?fireCursor.y:-.24,.5).unproject(camera).sub(camera.position).normalize()
 const aimHit=coverRay(camera.position,fireAimDir,34,hero,null,true,.035)
 fireAimTarget.copy(camera.position).addScaledVector(fireAimDir,aimHit.distance)
 if(!aimHit.material)fireAimTarget.y=fireGround(fireAimTarget.x,fireAimTarget.z,start.y+.15)
 let dx=fireAimTarget.x-start.x,dz=fireAimTarget.z-start.z,range=hypot(dx,dz)
 if(range<.3||dx*sin(camYaw)-dz*cos(camYaw)<.15){dx=sin(camYaw)*2.4;dz=-cos(camYaw)*2.4;range=2.4;fireAimTarget.y=hero.y}
 const travel=clamp(range,2.4,25),scale=travel/range,time=clamp(.40+travel*.035,.48,1.29)
 if(scale<1)fireAimTarget.y=min(fireAimTarget.y,start.y+3.2)
 return {start,v:V(dx*scale/time,(clamp(fireAimTarget.y-start.y,-8,12)+fireGravity*time*time*.5)/time,dz*scale/time)}
}
function fireFlightContact(at,next){
 const move=fireFlightMove.subVectors(next,at),len=move.length()
 if(len>.001){
  const hit=coverRay(at,move.multiplyScalar(1/len),len,hero,null,true,.045)
  if(hit.material){next.copy(at).addScaledVector(move,hit.distance);return hit}
 }
 const ground=fireGround(next.x,next.z,next.y+.15)
 if(next.y<=ground+.043){
  const t=clamp((at.y-ground-.043)/max(.0001,at.y-next.y))
  next.lerp(at,1-t);next.y=ground+.043;return {material:'stone',object:null}
 }
 return null
}
function fireUse(){
 if(!fireTool)return false
 if(!fireToolReady()){fireCancel();return true}
 if(fireTool===7){
  if(fireFuel<=0){toast('汽油已用完 · P 打开商店补给',1.4);return true}
  firePour=true
  firePourTick=.075
  firePourDrop(.12)
  return true
 }
 if(fireCooldown>0)return true
 if(fireBottles<=0){toast('燃烧弹已用完　·　P 商店补给',1.4);return true}
 let {start,v}=fireThrow(),o=fireProjectiles.find(m=>!m.visible)
 if(!o)return true
 if(fireFlightContact(fireHand(),fireFlightNext.copy(start))){toast('投掷动作受阻，先向后退一步',1.4);return true}
 data.fireBottles6=--fireBottles;fireCooldown=.43;o.visible=true;o.position.copy(start)
 fireBottlesAir.push({o,v,age:0})
 save()
 battleSound('switch',player)
 return true
}
function firePuddle(x,y,z,radius,time,burn=0){
 if(swimmersWater(x,z)||collider(x,z,.1,y+.025,.08)||firePuddles.length>=155&&firePuddles.every(p=>p.burn>0))return null
 if(firePuddles.length>=155){
  let oldest=firePuddles.findIndex(p=>!p.burn)
  if(firePuddles[oldest]===fireLastPour)fireLastPour=null
  firePuddles.splice(oldest,1)
 }
 let p={x,y:y+.027,z,radius,time,burn,phase:rand(0,TAU),emit:0,scorch:false}
 firePuddles.push(p)
 return p
}
function firePourPoint(){
 const x=hero.x+sin(camYaw)*.91,z=hero.z-cos(camYaw)*.91
 const y=fireGround(x,z,hero.y+.24)
 if(!fuelPath63(hero,{x,y,z})||hero.root.position.y-y>1.25||swimmersWater(x,z)||collider(x,z,.13,y+.025,.09))return null
 return V(x,y+.03,z)
}
function firePourDrop(dt){
 const point=firePourPoint()
 if(!point){fireLastPour=null;return}
 if(firePuddles.length>=155&&firePuddles.every(p=>p.burn>0))return
 data.fireFuel6=fireFuel=max(0,fireFuel-12*dt)
 const previous=fireLastPour,gap=previous?dist(point,previous):1e3
 if(previous&&gap<.46){
  previous.radius=min(.95,previous.radius+dt*.25);previous.time=max(previous.time,78)
 }else{
  if(previous&&gap<1.85)for(let s=.46;s<gap-.22;s+=.46){
   const x=lerp(previous.x,point.x,s/gap),z=lerp(previous.z,point.z,s/gap)
   firePuddle(x,fireGround(x,z,hero.y+.24),z,.55,80)
  }
  fireLastPour=firePuddle(point.x,point.y-.03,point.z,.63,80)
 }
 fireEmit(2,point.x,point.y+.36,point.z,2,.055,.16)
}
function fireFindIgnition(){
 const hand=fireHand(),dx=sin(camYaw),dz=-cos(camYaw)
 let best=Infinity,target=null
 for(const p of firePuddles){
  if(p.burn||p.scorch)continue
  const x=p.x-hero.x,z=p.z-hero.z,d=hypot(x,z),front=x*dx+z*dz
  if(d>4.6||front<-.25||abs(p.y-hero.y)>.95)continue
  const score=d+(d-front)*2
  if(score>=best)continue
  const path=V(p.x-hand.x,p.y+.2-hand.y,p.z-hand.z),len=path.length()
  if(coverRay(hand,path.multiplyScalar(1/len),len-.08,hero,null,true).material)continue
  best=score;target=p
 }
 return target
}
function fireIgniteNearby(){
 if(fireTool!==7||!fireToolReady())return false
 const p=fireFindIgnition()
 if(!p){toast('先泼洒汽油，再面向几步内的油迹按 R',1.65);return true}
 firePour=false;fireLastPour=null
 igniteFuelShot(p,V(p.x,p.y+.06,p.z));save()
 toast('汽油已点燃，留意蔓延',1.4)
 return true
}
function traceFuelShot(origin,dir,maxRange){
 let best=maxRange,puddle=null
 for(let p of firePuddles){
  if(p.burn||p.scorch)continue
  let d=(p.x-origin.x)*dir.x+(p.z-origin.z)*dir.z+(p.y+.095-origin.y)*dir.y
  if(d<=.02||d>best)continue
  let dy=origin.y+dir.y*d-p.y
  if(dy>min(.27,p.radius*.62)||dy<-.39)continue
  let dx=origin.x+dir.x*d-p.x,dz=origin.z+dir.z*d-p.z
  if(dx*dx+dz*dz>p.radius*p.radius)continue
  best=d;puddle=p
 }
 return puddle?{object:puddle,material:'fuel',point:origin.clone().addScaledVector(dir,best),distance:best}:null
}
function igniteFuelShot(p,point){
 if(!p||p.burn||p.scorch)return
 p.burn=rand(7.3,10.8);p.caused=true
 fireEmit(0,p.x,p.y+.08,p.z,10,p.radius,.73);fireEmit(2,point.x,point.y+.05,point.z,9,.19,.65)
 fireExplosionSound(point,.28)
 aim.info='燃油引燃';aim.notice=.67;hitTime=.13
 disturbance(p,true,'街头纵火')
}
function fireBottleBurst(at){
 let y=fireGround(at.x,at.z,at.y+.14)
 const water=swimmersWater(at.x,at.z)
 chips(at,'glass',13)
 if(water){battleSound('glass',at);return}
 fireEmit(0,at.x,at.y,at.z,19,1.04,1.06)
 fireEmit(2,at.x,at.y,at.z,18,.44,1)
 fireEmit(1,at.x,at.y,at.z,6,.75,.62)
 fireExplosionSound(at,.34)
 for(let i=0;i<10;i++){
  const a=i*2.399,spread=i===0?0:rand(.48,1.85),x=at.x+sin(a)*spread,z=at.z+cos(a)*spread
  let base=fireGround(x,z,y+.25)
  if(i&&!fuelPath63({x:at.x,y,z:at.z},{x,y:base,z}))continue
  let p=firePuddle(x,base,z,rand(.54,.92),17,rand(7,11))
  if(p)p.caused=true
 }
 for(let c of cars)if(c.mode!=='off'&&!c.wreck&&dist(at,c)<2.6&&abs(at.y-c.y)<2.3){
  c.fireHeat=(c.fireHeat||0)+.46;c.fireCaused=true
 }
 disturbance(at,true,'街头纵火')
}
function fireStepBottles(dt){
 for(let i=fireBottlesAir.length-1;i>=0;i--){
  let p=fireBottlesAir[i],at=p.o.position
  const next=fireFlightNext.copy(at).addScaledVector(p.v,dt)
  next.y-=fireGravity*dt*dt*.5
  const contact=fireFlightContact(at,next)
  at.copy(next);p.age+=dt
  if(contact||p.age>2.45){
   fireBottleBurst(at);p.o.visible=false;fireBottlesAir.splice(i,1)
   continue
  }
  p.v.y-=dt*fireGravity;p.o.rotation.x+=dt*12.4;p.o.rotation.z+=dt*5.7
  if(floor(p.age*25)!==floor((p.age-dt)*25))fireEmit(2,at.x,at.y+.13,at.z,2,.018,.4)
 }
}
function igniteVehicle(c,caused=false,seconds=rand(3,6)){
 if(!c||c.mode==='off'||c.wreck)return false
 if(c.burning){c.fireCaused||=caused;return false}
 c.burning=seconds;c.fireCaused=caused;c.fireIgnition=seconds;c.fireSurvey=0;c.fireDousing=0
 c.fireHeat=0;c.fireShotHeat=0;fireCars.add(c)
 if(c!==car&&['traffic','cop'].includes(c.mode))c.mode=abs(c.v)>1?'coast':'park'
 if(typeof insuranceBurning==='function')insuranceBurning(c)
 if(dist(c,player)<60){
  disturbance(c,false)
  if(c===car)toast('车辆起火　·　按 F 立即下车',3.6)
 }
 return true
}
function fireRetireWreck(c){
 if(!c?.wreck||c===car)return false
 c.root.visible=false;c.mode='off';c.fireRetired=true;c.burning=0;c.firePush=null
 fireCars.delete(c)
 if(near===c)near=null
 return true
}
function fireDanger6(x,z){
 let risk=0
 for(let c of fireCars)if(c.burning>0)risk=max(risk,1-hypot(c.x-x,c.z-z)/(c.wreck?5.7:8.5))
 for(let p of firePuddles)if(p.burn>0)risk=max(risk,.84-hypot(p.x-x,p.z-z)/2.4)
 return risk
}
function suppressFire6(c,dt){
 if(!c)return
 if(c.burning>0){
  let at=fireWorld(c,0,.74,-1.15)
  if(fireNearby(c.x,c.z,80)&&rng()<dt*18)fireEmit(1,at.x,at.y,at.z,2,.46,.45)
  if(c.wreck)c.burning=max(0,c.burning-dt*11)
  else {
   c.fireDousing=(c.fireDousing||0)+dt
   c.burning=min(6,c.burning+dt*1.6)
   if(c.fireDousing>=.91){
    c.burning=0;c.fireHeat=0;c.fireShotHeat=0;c.fireIgnition=0;c.fireCaused=false;fireCars.delete(c)
    if(typeof insuranceFireOut==='function')insuranceFireOut(c)
   }
  }
 }
 for(let p of firePuddles)if(p.burn>0&&dist(p,c)<4.75){p.burn=max(0,p.burn-dt*12);if(!p.burn)p.scorch=true}
}
function fireTargets(){
 let targets=[...citizens,...rivals,...policeUnits]
 if(onSite&&!onSite.down)targets.push(onSite)
 if(op?.i===2&&reporter.root.visible)targets.push(reporter)
 return targets
}
function firePressure(origin,center,radius,source,target){
 let path=center.clone().sub(origin),d=path.length(),strength=clamp(1-d/radius)
 if(!strength)return 0
 let covered=d>.18&&coverRay(origin,path.multiplyScalar(1/d),d-.09,source,target,true).material
 return strength**1.25*(covered?.10:1)
}
function fireHitActor(h,damage,at,caused,impulse=0){
 if(h.hp<=0||h.down||!(h.civil||h.active))return
 if(impulse>.12){
  let dx=h.x-at.x,dz=h.z-at.z,n=hypot(dx,dz)||1
  collisionMove(h,dx/n*impulse,dz/n*impulse,h.pedRadius||.32)
  h.root.position.x=h.x;h.root.position.z=h.z
 }
 if(h.civil)citizenEvent(h,damage,caused)
 else if(h.policeOfficer)policeHit(h,damage,caused)
 else rivalHit(h,damage)
}
function fireForcedExit(c){
 let p=exitSpot(c)
 Object.assign(hero,{...p,a:c.a,y:max(0,c.y),vy:0})
 hero.root.visible=true;player=hero;car=null;near=null;camYaw=c.a;orbit=0;camMode=0;tilt=.21
 boostOn=skid=false;airTime=drift=0
 animateHuman(hero,0,0);grace=min(grace,0)
}
function firePushVehicle(c,at,force){
 if(force<.3)return
 let dx=c.x-at.x,dz=c.z-at.z,k=hypot(dx,dz)||1
 if(k<.1){dx=sin(c.a+.8);dz=-cos(c.a+.8)}
 c.firePush=V(force*dx/k,0,force*dz/k);c.vy=max(c.vy,min(4.6,force*.49))
 fireCars.add(c)
}
function fireBlast(c){
 if(c.wreck)return
 let at=V(c.x,c.y+1.04,c.z),occupant=c===car,caused=c.fireCaused,parts=firePartData(c)
 const victim=player
 const playerPower=occupant?1:firePressure(at,V(victim.x,victim.y+(car?.94:1.01),victim.z),13.9,c,car||hero)
 c.wreck=true;c.burning=10;c.fireWreckAge=0;c.hp=0;c.boost=0;c.v=c.side=c.vy=0;c.fireIgnition=0
 parts.windows=parts.tires=parts.lamps=15;parts.engine=100;c.shattered=true
 fireWindowVisual(c);fireWheelVisual(c);fireLampVisual(c)
 c.paint.color.set(c.color).multiplyScalar(.115);c.paint.roughness=.96
 fireDent(c,V(.39,.76,-2.19),.55,.99);fireDent(c,V(-.73,.54,2.18),.46,.88)
 fireDetachBumper(c,0);fireDetachBumper(c,1)
 if(typeof onWreck==='function')onWreck(c,caused)
 if(occupant)fireForcedExit(c)
 c.mode='park';c.braking=false;rememberCar(c)
 if(fireNearby(c.x,c.z,125)){
  fireEmit(0,at.x,at.y,at.z,30,1.37,1.92)
  fireEmit(3,at.x,at.y,at.z,39,1.4,2.45)
  fireEmit(1,at.x,at.y,at.z,25,1.63,1.42)
  fireEmit(2,at.x,at.y,at.z,55,1.09,1.85)
  fireScatter(at,c.color,36,14.5)
  let wave=fireWaves[fireWaveCursor++%fireWaves.length]
  wave.age=0;wave.o.visible=true;wave.o.position.set(c.x,c.y+.11,c.z);wave.o.scale.setScalar(.62)
  fireExplosionSound(at,1)
  let d=dist(at,victim)
  fireFlash6=max(fireFlash6,.83*clamp(1-d/28));fireRattle=max(fireRattle,1.98*clamp(1-d/34))
  impact=max(impact,.81*clamp(1-d/29))
 }
 if(dist(c,player)<95)disturbance(at,false)
 firePushVehicle(c,{x:c.x-sin(c.a+.6),z:c.z+cos(c.a+.6)},4.6)
 for(let o of cars){
  if(o===c||o.mode==='off'||dist(o,c)>13.6)continue
  const strength=firePressure(at,V(o.x,o.y+.73,o.z),13.6,c,o)
  if(strength<.025)continue
  firePushVehicle(o,at,strength*14.5)
  if(o.wreck)continue
  let p=firePartData(o)
  o.hp=max(0,o.hp-96*strength*(1-specs[o.type].armor*.61))
  p.engine=min(100,p.engine+62*strength)
  let local=fireLocal(o,at)
  if(strength>.22){
   fireDent(o,V(clamp(local.x,-1,1),.64,clamp(local.z,-2.25,2.25)),min(.58,strength*.72),.89)
   if(strength>.49){p.windows|=1<<firePane(local.x,0,local.z,V(Math.sign(local.x),0,0),o.type);o.shattered=true;fireWindowVisual(o)}
  }
  if(strength>.32||o.hp<=10)igniteVehicle(o,caused,rand(.78,2.12))
  rememberCar(o)
 }
 for(let h of fireTargets()){
  if(h.hp<=0||!h.root.visible||dist(h,c)>14)continue
  let strength=firePressure(at,V(h.x,h.root.position.y+.82,h.z),14,c,h)
  if(strength>.06)fireHitActor(h,10.8*strength,at,caused,2.65*strength)
 }
 for(let p of firePuddles)if(!p.burn&&!p.scorch&&dist(p,c)<8.5&&firePressure(at,V(p.x,p.y+.1,p.z),8.5,c,null)>.065){
  p.burn=rand(7,10.2);p.caused=caused
 }
 if(mode==='play'&&playerPower>.025){
  if(!car&&!isWet()){
   let d=V(hero.x-at.x,0,hero.z-at.z).normalize()
   footTravel(d.x*2.7*playerPower,d.z*2.7*playerPower)
   hero.vy=max(hero.vy,3.05*playerPower)
  }
  harm(217*playerPower*(car&&!occupant?.54:1),false,c)
 }
}
function fireExpose(h,power,at,caused,dt){
 let previous=fireVictims.get(h)
 if(!previous){previous={burn:0,tick:0,at,caused:false,emit:0};fireVictims.set(h,previous)}
 previous.burn=min(3.7,previous.burn+dt*(1.6+power*2.1))
 previous.at=at;previous.caused||=caused
}
function fireAdvanceVictims(dt){
 for(let [h,p] of fireVictims){
  if(h===hero?car||isWet():h.hp<=0||h.down){fireVictims.delete(h);continue}
  p.burn-=dt*.81;p.emit-=dt;p.tick-=dt
  if(p.burn<=0){fireVictims.delete(h);continue}
  if(p.emit<=0&&dist(h,player)<80){
   p.emit=.113
   fireEmit(0,h.x,(h.y||0)+.38,h.z,2,.24,.46+min(.28,p.burn*.08))
   fireEmit(2,h.x,(h.y||0)+.74,h.z,1,.21,.47)
  }
  if(p.tick>0)continue
  p.tick=.55
  if(h===hero)harm(7.9+2.1*p.burn,false,p.at)
  else fireHitActor(h,.73+.54*p.burn,p.at,p.caused)
  if(mode!=='play')return
 }
}
// Two overlapping stains can still be on opposite sides of a closed wall.
function fuelPath63(p,q){
 const vec=V(q.x-p.x,q.y-p.y,q.z-p.z),d=vec.length()
 return d<.05||!coverRay(V(p.x,p.y+.09,p.z),vec.multiplyScalar(1/d),d-.015,null,null,true).material
}
function fireExposure(dt){
 const active=firePuddles.filter(p=>p.burn>0)
 for(let c of fireCars)if(c.burning>0&&c.mode!=='off'){
  let at=fireWorld(c,0,c.wreck?.6:.72,c.wreck?0:-1.18)
  active.push({x:at.x,y:at.y,z:at.z,radius:c.wreck?2.61:1.95,caused:c.fireCaused,source:c})
 }
 if(!active.length)return
 for(let p of active)if(!p.source&&(!p.spreadAt||fireClock>=p.spreadAt)){
  for(let q of firePuddles)if(q!==p&&!q.burn&&!q.scorch&&abs(q.y-p.y)<.38&&dist(p,q)<p.radius+q.radius+.12){
   if(!fuelPath63(p,q))continue
   q.burn=rand(7.3,10.3);q.spreadAt=fireClock+.15;q.caused=p.caused
  }
 }
 const strength=(h,p,r,y)=>{
  let d=dist(h,p)
  if(d>=p.radius+r||abs(y-p.y)>(p.source?1.55:.88))return 0
  let value=clamp(1-d/(p.radius+r),.13,1)
  if(d>1.15&&firePressure(V(p.x,p.y+.24,p.z),V(h.x,y+.46,h.z),p.radius+r+1,p.source,h)<.065)return 0
  return value
 }
 for(let c of cars){
  if(c.mode==='off'||c.wreck||c.burning)continue
  let maxHeat=0,source=null
  for(let p of active){let h=strength(c,p,1.27,c.y+.17);if(h>maxHeat){maxHeat=h;source=p}}
  if(maxHeat){
   c.fireHeat=(c.fireHeat||0)+dt*(.65+maxHeat*.95);c.fireCaused||=source.caused
   c.hp=max(0,c.hp-dt*(4.5+9*maxHeat));rememberCar(c)
   if(c.fireHeat>2.35||c.hp<=12)igniteVehicle(c,c.fireCaused)
  }else if(c.fireHeat)c.fireHeat=max(0,c.fireHeat-dt*.85)
 }
 if(!car&&!isWet())for(let p of active){
  let h=strength(hero,p,.48,hero.y+.17)
  if(h)fireExpose(hero,h,p,p.caused,dt)
 }
 if(car?.burning&&!car.wreck&&grace<=0)harm(8.1,false,car)
 if(mode!=='play')return
 for(let h of fireTargets()){
  if(h.hp<=0||!h.root.visible)continue
  let maxHeat=0,source=null
  for(let p of active){let e=strength(h,p,.45,(h.y||0)+.17);if(e>maxHeat){maxHeat=e;source=p}}
  if(maxHeat)fireExpose(h,maxHeat,source,source.caused,dt)
 }
}
function fireCarStep(dt){
 for(let c of [...fireCars]){
  if(c.mode==='off'){fireCars.delete(c);continue}
  if(c.wreck)c.fireWreckAge+=dt
  if(c.burning>0){
   c.burning=max(0,c.burning-dt)
   c.fireDousing=max(0,(c.fireDousing||0)-dt*.18)
   if(c.burning<=0&&!c.wreck){fireBlast(c);if(mode!=='play')return}
  }
  if(c.firePush){
   let p=c.firePush
   if(collisionMove(c,p.x*dt,p.z*dt,1.43)){p.x*=.41;p.z*=.41}
   p.multiplyScalar(Math.exp(-dt*2.6))
   if(c!==car&&c.mode!=='coast')integrateHeight(c,dt,18,max(supportY(c),rampY(c.x,c.z)))
   if(p.lengthSq()<.04&&c.vy===0)c.firePush=null
   syncCar(c,0)
  }
  if(!c.wreck&&!c.burning&&!c.firePush)fireCars.delete(c)
 }
}
function fireStep(dt){
 if(fireTool&&(equipped>=0||!fireToolReady()))fireCancel()
 fireClock+=dt;fireCooldown=max(0,fireCooldown-dt)
 if(firePour){
  if(!held('Fire','KeyK')||fireFuel<=0){firePour=false;fireLastPour=null;save()}
  else if((firePourTick-=dt)<=0){firePourTick+=.075;firePourDrop(.075)}
 }
 if(fireBottlesAir.length)fireStepBottles(dt)
 if(fireCars.size)fireCarStep(dt)
 if(mode!=='play')return
 for(let i=firePuddles.length-1;i>=0;i--){
  let p=firePuddles[i]
  if(p.burn>0){p.burn=max(0,p.burn-dt);if(!p.burn){p.scorch=true;p.time=14}}
  else if((p.time-=dt)<=0){if(fireLastPour===p)fireLastPour=null;firePuddles.splice(i,1)}
 }
 fireScan+=dt
 if(fireScan>=.125){
  if(firePuddles.length||fireCars.size)fireExposure(fireScan)
  fireScan=0
 }
 if(mode==='play'&&fireVictims.size)fireAdvanceVictims(dt)
}
function fireOffscreen(c){
 if(dist(c,player)<18)return false
 const point=V(c.x,c.y+.7,c.z).project(camera)
 return point.z>=1||point.z<=-1||abs(point.x)>1.25||abs(point.y)>1.23||dist(c,player)>138
}
function fireFrameCars(dt){
 for(let c of fireCars){
  if(c.wreck&&c.fireWreckAge>=25&&fireOffscreen(c)){fireRetireWreck(c);continue}
  if(!fireNearby(c.x,c.z,112))continue
  if(c.burning>0){
   c.fireVfx=(c.fireVfx||0)-dt
   let hood=fireWorld(c,0,c.wreck?.54:vehicleHeight(c)*.54,c.wreck?-.27:-1.52)
   let pulse=.81+sin(fireClock*19+c.x)*.14+sin(fireClock*33)*.1
   let power=(c.wreck?clamp(c.burning/4.5,.23,1):1+clamp(1-c.burning/5)*.56)*pulse
   fireStamp(fireBatchSpill,hood.x,fireGround(hood.x,hood.z,c.y+.08)+.055,hood.z,4.9*power,6.1*power,-c.a,.93,.18,.02,.76)
   if(c.fireVfx<=0){
    c.fireVfx=.085
    fireEmit(0,hood.x,hood.y,hood.z,round(6*power),c.wreck?.91:.7,power*.82)
    fireEmit(1,hood.x,hood.y+.54,hood.z,round(3*power),.61,.91*power)
    fireEmit(2,hood.x,hood.y+.22,hood.z,3,.5,power)
   }
  }else if(c.wreck&&c.fireWreckAge<16&&rng()<dt*6.6){
   let at=fireWorld(c,0,.73,-1.1)
   fireEmit(1,at.x,at.y,at.z,2,.51,.66)
  }
 }
 for(let c of cars){
  if(!c.ruinedParts||c.mode==='off'||c.wreck||c.burning||!fireNearby(c.x,c.z,57))continue
  if(c.ruinedParts.engine>17&&rng()<dt*(2+c.ruinedParts.engine*.038)){
   let at=fireWorld(c,0,vehicleHeight(c)*.59,-1.54)
   fireEmit(1,at.x,at.y,at.z,1,.16,.38)
  }
  if(!c.ruinedParts.tires||abs(c.v)<4||c.y>.18)continue
  for(let [i,{t}] of c.tyres.entries())if(c.ruinedParts.tires&(1<<i)&&rng()<dt*37){
   let at=fireWorld(c,t.position.x,.075,t.position.z)
   fireEmit(2,at.x,at.y,at.z,2,.052,.53)
  }
 }
}
function fireFramePuddles(dt){
 for(let p of firePuddles){
  if(!fireNearby(p.x,p.z,87))continue
  let alpha=p.scorch?min(.66,p.time*.052):min(.84,p.time*.63)
  const showFuel=(fireTool===7||armed())&&!p.scorch&&!p.burn
  fireStamp(fireBatchFuel,p.x,p.y,p.z,p.radius*2.22,p.radius*1.84,p.phase,p.scorch?.027:showFuel?.55:.08,p.scorch?.024:showFuel?.27:.098,p.scorch?.021:showFuel?.031:.12,alpha*1.21)
  if(p.burn<=0)continue
  let k=clamp(p.burn*.75),pulse=(.88+.12*sin(fireClock*14+p.phase))*k
  fireStamp(fireBatchSpill,p.x,p.y+.009,p.z,p.radius*4.81,p.radius*4.53,p.phase,.65,.12,.018,pulse*.71)
  if((p.emit-=dt)<=0){
   p.emit=rand(.14,.29)
   fireEmit(0,p.x,p.y+.09,p.z,2,p.radius*.78,.49+.25*k)
   if(rng()<.38)fireEmit(1,p.x,p.y+.4,p.z,1,p.radius*.53,.48)
   if(rng()<.55)fireEmit(2,p.x,p.y+.16,p.z,1,p.radius*.5,.55)
  }
 }
}
function fireBuildPreview(){
 const {start,v}=fireThrow(),from=start.clone(),next=V()
 let count=0,contact=null
 for(let j=1;j<=fireArcPoints;j++){
  const t=j*fireArcStep
  next.copy(start).addScaledVector(v,t);next.y-=fireGravity*t*t*.5
  contact=fireFlightContact(from,next)
  if(contact)break
  fireDummy.position.copy(next);fireDummy.rotation.set(0,0,0);fireDummy.scale.setScalar(.075+.002*j);fireDummy.updateMatrix()
  firePreview.setMatrixAt(count++,fireDummy.matrix);from.copy(next)
 }
 if(fireFlightContact(fireHand(),fireFlightNext.copy(start))){next.copy(fireFlightNext);contact={object:true};count=0}
 firePreview.count=count
 if(count)firePreview.instanceMatrix.needsUpdate=true
 const meters=round(dist(start,next)),water=swimmersWater(next.x,next.z),kind=water?'water':contact?.object||contact?.material==='wood'?'cover':'ground'
 fireLanding={point:next,kind,label:meters+' 米 · '+(meters<4&&!water?'过近，小心灼伤':kind==='water'?'入水熄灭':kind==='cover'?'碰撞点':'预计落点')}
}
const fireProjection=V()
function fireMark(point,label,color){
 if(!point){fireImpactHUD.style.display='none';return}
 const at=fireProjection.copy(point).project(camera)
 if(at.z< -1||at.z>1||abs(at.x)>.97||abs(at.y)>.97){fireImpactHUD.style.display='none';return}
 fireImpactHUD.style.display='block';fireImpactHUD.style.color=color
 fireImpactHUD.style.transform='translate('+round((at.x+1)*innerWidth*.5-11)+'px,'+round((1-at.y)*innerHeight*.5-11)+'px)'
 if(fireImpactText.textContent!==label)fireImpactText.textContent=label
}
function fireToolFrame(){
 const available=fireToolReady()&&equipped<0&&!aim.dial
 const ready=available&&fireTool
 fireBottleHeld.visible=ready&&fireTool===6&&fireBottles>0
 fireCanHeld.visible=ready&&fireTool===7&&fireFuel>0
 const target=car?.burning?car:near?.burning?near:null
 if(ready&&elapsed>=firePreviewAt){
  firePreviewAt=elapsed+.055
  if(fireTool===6&&fireBottles>0)fireBuildPreview()
  if(fireTool===7)fireIgnitionTarget=fireFindIgnition()
 }
 let label=''
 if(ready&&fireTool===6)label='6 燃烧弹 ×'+fireBottles+'　·　'+(fireBottles>0?(fireCooldown>0?'准备下一枚': '鼠标选点　左键 / K 投掷　右键拖动环顾'):'P 补给')+'　·　7 汽油　0 收起'
 else if(ready)label='7 汽油 '+Math.ceil(fireFuel)+'%　·　'+(fireFuel>0?(firePour?'正在泼洒　可边走边铺':'按住左键 / K 泼洒'):'P 补给')+'　·　R '+(fireIgnitionTarget?'点燃标记油迹':'面向油迹点燃')+'　·　6 燃烧弹　0 收起'
 else if(target?.burning&&!target.wreck)label='车辆起火 · 爆炸倒计时 '+target.burning.toFixed(1)+' 秒'
 if(fireDamageHUD.textContent!==label)fireDamageHUD.textContent=label
 fireDamageHUD.style.display=mode==='play'&&label?'block':'none'
 firePreview.visible=ready&&fireTool===6&&fireBottles>0&&firePreview.count>0
 fireImpactHUD.style.display='none'
 if(!ready)return
 let at=fireHand(),o=fireTool===6?fireBottleHeld:fireCanHeld
 if(o.visible){
  o.position.copy(at);o.rotation.set(firePour?.91:.29,-camYaw,-.15)
  const arm=hero.limbs?.find(l=>l.s===1)?.arm
  if(arm){arm.rotation.x=firePour?.68:.82;arm.rotation.z=-.13}
  if(fireTool===6&&rng()<.72)fireEmit(2,at.x,at.y+.21,at.z,1,.028,.29)
 }
 if(fireTool===6&&fireBottles>0&&fireLanding){
  const close=fireLanding.kind!=='water'&&dist(hero,fireLanding.point)<4
  fireMark(fireLanding.point,fireLanding.label,close?'#ff8562':fireLanding.kind==='ground'?'#ffd682':fireLanding.kind==='water'?'#9cddff':'#ffab93')
 }else if(fireTool===7){
  if(fireIgnitionTarget&&!firePour)fireMark(fireIgnitionTarget,'R 点燃','#ffc978')
  else if(fireFuel>0)fireMark(firePourPoint(),firePour?'泼洒中':'泼洒位置','#ffd682')
 }
}
function fireFrame(dt){
 const worldVisible=mode==='play'&&!race||mode==='lens'
 if(!worldVisible){
  fireDamageHUD.style.display='none';fireImpactHUD.style.display='none';fireScreenFlash.style.display='none';fireBottleHeld.visible=false;fireCanHeld.visible=false;firePreview.visible=false
  for(let b of [fireBatchGold,fireBatchSmoke,fireBatchFuel,fireBatchSpill])b.o.visible=false
  fireDebris.visible=false
  for(let p of fireWaves)p.o.visible=false
  return
 }
 if(fireStarterSupply&&mode==='play'){
  fireStarterSupply=false;data.fireSupply63=true
  data.fireBottles6=fireBottles=max(7,fireBottles)
  data.fireFuel6=fireFuel=100
  save()
 }
 dt=min(dt,.06)
 fireSoundLock=max(0,fireSoundLock-dt)
 fireFlash6=max(0,fireFlash6-dt*2.75);fireRattle=max(0,fireRattle-dt*3.5)
 if(fireRattle>0&&mode==='play'){
  let shake=(prefs.shake/100)*fireRattle
  camera.position.x+=sin(elapsed*84)*shake*.24;camera.position.y+=cos(elapsed*97)*shake*.20
  camera.rotateZ(sin(elapsed*80)*shake*.028);camera.updateMatrixWorld()
 }
 fireScreenFlash.style.display=fireFlash6>.01?'block':'none'
 if(fireFlash6>.01)fireScreenFlash.style.opacity=String(fireFlash6*.83)
 for(let p of fireWaves)if(p.age<.58){
  p.age+=dt;p.o.visible=true;p.o.scale.setScalar(.65+p.age*32)
  p.o.material.opacity=max(0,.52-p.age*.90)
  if(p.age>=.58)p.o.visible=false
 }
 fireFrameCars(dt);fireFramePuddles(dt);fireToolFrame();fireEffectStep(dt)
 for(let b of [fireBatchGold,fireBatchSmoke,fireBatchFuel,fireBatchSpill])fireFlush(b)
}

// Walk-in street venues. Local +Z faces the street.
function buildVenues63(sites){
 const ringGeo=new T.TorusGeometry(1,.025,6,40), crystalGeo=new T.OctahedronGeometry(1), gemGeo=new T.IcosahedronGeometry(1,0)
 const clear=new T.MeshLambertMaterial({color:0x75cddd,transparent:true,opacity:.29,depthWrite:false,side:T.DoubleSide})
 const amber=new T.MeshLambertMaterial({color:0x9ef9dc,transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide})
 const placards=new Map()
 function board(p,title,sub,x,y,z,w,h,ink,bg,rotation=0){
  const key=[title,sub,ink,bg].join('|')
  const material=cached(placards,key,()=>new T.MeshBasicMaterial({map:texture(canvas(1024,256,(c,w,h)=>{
   c.fillStyle=bg;c.fillRect(0,0,w,h)
   c.strokeStyle=ink;c.lineWidth=3;c.strokeRect(18,17,w-36,h-34)
   c.strokeRect(27,25,w-54,h-50)
   for(let a of [49,w-49]){
    c.save();c.translate(a,h/2);c.rotate(Math.PI/4);c.fillStyle=ink;c.fillRect(-9,-9,18,18);c.restore()
   }
   c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle'
   c.font='800 97px "Microsoft YaHei","PingFang SC",sans-serif'
   c.fillText(title,w/2,105,w-150)
   c.font='700 30px Arial';c.letterSpacing='5px';c.fillText(sub,w/2,194,w-150)
  })),toneMapped:false}))
  const o=plane(p,material,x,y,z,w,h,0);o.rotation.y=rotation
  return o
 }
 return sites.map(({kind,name,x,z,a=0})=>{
  const garage=kind==='garage',w=garage?18:14,d=garage?14:13
  const X=w/2,Z=d/2,H=garage?5.45:5.92,opening=garage?6.6:2.9,door=garage?3.75:3.35
  const ca=Math.cos(a),sa=Math.sin(a)
  const toWorld=(u,v)=>({x:x+u*ca+v*sa,z:z-u*sa+v*ca})
  const local=(wx,wz)=>({x:(wx-x)*ca-(wz-z)*sa,z:(wx-x)*sa+(wz-z)*ca})
  const root=group(scene,x,0,z),shape=group(root),panes=group(root)
  root.rotation.y=a
  const dark=garage?0x263b47:0x241e38, body=garage?0xd5be9a:0x544267
  const trim=garage?0x3d8782:0x317275, gold=garage?0xecd28e:0xc4a274
  const ceiling=garage?0x435158:0x362745, floor=garage?0x777f80:0x3a334d
  const lightColor=garage?0xffe2a1:0x9affdf, lightTrim=glow(lightColor)
  const b=(m,u,y,v,bw,bh,bd,shadow=false)=>box(shape,m,u,y,v,bw,bh,bd,shadow)
  function hit(u,bottom,v,bw,bh,bd,round=false){
   solids.push({...toWorld(u,v),w:bw/2,d:bd/2,y:bottom,h:bottom+bh,c:ca,s:-sa,round,prop:'venue63'})
  }
  function surface(m,u,bottom,v,bw,bh,bd){
   b(m,u,bottom+bh/2,v,bw,bh,bd,true)
   hit(u,bottom,v,bw,bh,bd)
  }
  function floorLine(m,u,v,bw,bd){b(m,u,.151,v,bw,.008,bd)}
  function strip(u,y,v,bw,bd){
   b(dark,u,y+.054,v,bw+.10,.14,bd+.11)
   b(lightTrim,u,y-.026,v,bw,.032,bd)
  }
  function mullion(u,y,v,bw,bh){b(trim,u,y,v,bw,bh,.21)}
  function glass(u,bottom,v,bw,bh){
   const g=plane(panes,garage?clear:amber,u,bottom+bh/2,v,bw,bh,0);g.castShadow=false
   hit(u,bottom,v,bw,bh,.065)
   for(const side of [-1,1])mullion(u+side*bw/2,bottom+bh/2,v,.12,bh+.12)
   for(const side of [-1,1])mullion(u,bottom+bh/2+side*bh/2,v,bw+.12,.12)
   mullion(u,bottom+bh/2,v,bw,.055)
   mullion(u,bottom+bh/2,v,.065,bh)
  }

  b(floor,0,.079,0,w,.118,d)
  b(garage?0x948c7f:0x6c6c76,0,.076,Z+1.55,w+.85,.116,3.1)
  surface(body,0,0,-Z+.18,w, H,.36)
  for(const side of [-1,1]){
   surface(body,side*(X-.18),0,0,.36,H,d-.72)
   b(dark,side*(X-.39),.55,0,.12,.87,d-.75)
   b(trim,side*(X-.42),1.04,0,.14,.07,d-.75)
   b(trim,side*(X+.029),H-.44,0,.14,.17,d+.26)
   b(gold,side*(X+.06),H-.55,0,.08,.045,d+.24)
   surface(dark,side*(opening/2+.14),0,Z-.18,.28,door,.43)
   b(gold,side*(opening/2+.27),door/2,Z+.056,.055,door,.075)
  }
  surface(ceiling,0,H-.24,0,w+.20,.34,d+.25)
  surface(dark,0,door,Z-.18,w,H-door-.22,.39)
  b(trim,0,H-.22,Z+.075,w+.2,.17,.24)
  b(gold,0,H-.46,Z+.078,w+.13,.055,.14)
  b(body,0,H+.14,0,w+.55,.20,d+.50)
  b(dark,0,H+.28,0,w+.48,.10,d+.44)
  b(trim,0,H+.51,-Z+.28,w+.22,.42,.20)
  for(const side of [-1,1])b(trim,side*(X+.08),H+.51,0,.20,.42,d+.30)
  for(const ri of [-1,1]){
   const rx=ri*(X-3.05)
   b(0x767983,rx,H+.64,-2.1,2.13,.67,1.6,true)
   b(dark,rx,H+1.01,-2.1,2.25,.11,1.68)
   for(let k=-3;k<=3;k++)b(dark,rx+k*.24,H+.67,-1.284,.074,.40,.045)
  }
  const name63=name||(garage?'海岸修车行':'星潮魔法坊')
  const labelY=garage?4.41:4.64
  b(dark,0,labelY,Z+.085,garage?8.8:8.9,garage?1.22:1.53,.26,true)
  board(shape,name63,garage?'MOTOR WORKS':'STAR TIDE ATELIER',0,labelY,Z+.223,garage?8.57:8.62,garage?1.17:1.44,garage?'#ffe6a9':'#baffec',garage?'#193439':'#2d2040')
  for(const side of [-1,1]){
   const width=X-opening/2-.28
   const center=side*(opening/2+.28+width/2)
   const glassw=width-.82, glassh=door-.98
   surface(body,center,0,Z-.17,width,.74,.36)
   surface(body,center,door-.24,Z-.18,width,.24,.36)
   for(const edge of [-1,1])surface(body,center+edge*(width/2-.205),.74,Z-.18,.41,door-.98,.36)
   glass(center,.74,Z-.07,glassw,glassh)
   b(trim,center,.699,Z+.06,width,.13,.33)
   b(dark,center,3.50,Z+.3,width,.15,.69,true)
   b(lightTrim,center,3.41,Z+.56,width-.28,.035,.044)
   const pier=side*(X-.18)
   b(dark,pier,door/2,Z+.032,.33,door+.19,.12)
   b(gold,pier,door/2,Z+.101,.064,door-.26,.033)
  }
  for(const side of [-1,1]){
   for(const vz of [-3.8,.1,3.9]){
    b(trim,side*(X+.019),2.8,vz,.09,1.38,1.96)
    b(dark,side*(X+.072),2.8,vz,.045,1.16,1.74)
    b(lightTrim,side*(X+.105),3.19,vz,.033,.064,1.48)
    for(let n=-2;n<=2;n++)b(trim,side*(X+.105),2.78,vz+n*.3,.037,.60,.049)
   }
  }

  let counter,bay
  if(garage){
   // Markings and lift legs leave the central bay free from entrance to back wall.
   bay=toWorld(0,-1);counter=toWorld(5,-3.1)
   for(const side of [-1,1]){
    floorLine(0xead078,side*2.12,-.30,.087,d-2)
    floorLine(0x34414a,side*2.24,-.30,.09,d-2)
    floorLine(0xf0d78b,side*2.12,Z+1.52,.08,2.75)
    strip(side*3.25,H-.49,.2,.20,8.2)
    const u=side*2.92
    surface(dark,u,.134,-1,.52,.21,.59)
    surface(trim,u,.345,-1,.32,3.39,.37)
    b(gold,u-side*.168,1.62,-1,.026,2.38,.086)
    b(dark,u,3.75,-1,.42,.135,.47)
    for(const q of [-1,1]){
     b(0xd3a73e,u+side*.43,.21,-1+q*.35,.87,.14,.17,true)
    }
   }
   for(const vz of [-5.16,3.89])floorLine(0xead078,0,vz,4.29,.097)
   b(dark,0,3.89,Z+.015,6.59,.27,.40,true)
   for(let n=0;n<5;n++)b(trim,0,3.88+n*.052,Z+.223,6.58,.019,.048)
   b(lightTrim,0,3.747,Z+.16,6.55,.041,.072)
   for(const u of [-6.65,6.65]){
    strip(u,4.55,-2.65,.19,4.2)
    surface(dark,u,.134,-6.07,3.71,.99,.84)
    b(0x968d7e,u,1.155,-6.05,3.85,.124,.99)
    b(0x49575a,u,2.12,-6.686,3.72,1.52,.13)
    for(let row=0;row<6;row++)for(let col=0;col<13;col++){
     b(0x738185,u+(col-6)*.259,1.55+row*.224,-6.607,.029,.029,.017)
    }
    for(let col=0;col<8;col++){
     const ty=1.69+(col%3)*.32,tu=u+(col-3.5)*.419
     b(col%2?0xd17b4a:0x9caeb4,tu,ty,-6.54,.087,.44,.075)
     b(dark,tu,ty+.205,-6.51,.165,.097,.082)
    }
    for(let col=0;col<6;col++)for(let row=0;row<3;row++)
     b(0x9d4d43,u+(col-2.5)*.545,.394+row*.215,-5.644,.41,.038,.069)
   }
   surface(trim,5,.134,-4.25,2.63,.95,.88)
   b(0x8f9ea0,5,1.127,-4.25,2.77,.10,1.01)
   b(dark,5.31,1.38,-4.35,.49,.33,.14)
   b(glow(0x77c7bd),5.31,1.39,-4.271,.37,.20,.035)
   b(dark,5.31,1.205,-4.35,.32,.10,.28)
   b(dark,5,3.35,-4.6,2.82,.77,.12)
   for(let s of [-1,1])b(trim,5+s*1.22,4.42,-4.6,.042,1.4,.042)
   board(shape,'维修接待','SERVICE DESK',5,3.35,-4.526,2.74,.68,'#ffeca8','#1e3640')
   board(shape,'维修接待','SERVICE',5,.74,-3.793,1.71,.41,'#fce4ae','#28494b')
   for(const vz of [-3.42,-1.90,-.38]){
    surface(0x313d46,-8.43,.134,vz,.59,1.59,1.21)
    for(const y of [.41,.87,1.33])b(0x566975,-8.116,y,vz,.067,.30,1.08)
    for(const y of [.46,.92,1.38])b(0xc0a58b,-8.069,y,vz,.043,.055,.41)
   }
   surface(dark,-7.30,.134,2.70,2.27,.78,1.38)
   for(const u of [-7.89,-7.44,-6.99,-6.54])for(let k=0;k<2;k++){
    const tire=cyl(shape,0x232832,u,.32+k*.43,2.70,.43,.35,16,1,false)
    tire.rotation.z=Math.PI/2
    for(const e of [-1,1])cyl(shape,0x666971,u+e*.176,.32+k*.43,2.70,.205,.033,12,1,false).rotation.z=Math.PI/2
   }
   board(shape,'工位','ALIGNMENT',0,2.53,-6.62,3.18,.75,'#ffe0a3','#273b40')
   b(trim,0,1.41,-6.738,4.62,.20,.26)
   for(let k=-4;k<=4;k++)b(k%2?0xd7aa5c:dark,k*.48,.83,-6.61,.30,.61,.055).rotation.z=-.43
  }else{
   counter=toWorld(0,-2.35)
   const rug=0x514262
   floorLine(rug,0,.22,3.64,10.2)
   for(const side of [-1,1]){
    floorLine(gold,side*1.71,.22,.055,10.1)
    floorLine(0x917084,side*1.58,.22,.039,9.9)
    strip(side*3.15,4.80,-.20,.18,7.9)
    surface(dark,side*6.34,.135,-.69,.79,3.42,7.74)
    for(const vz of [-3.52,-1.65,.22,2.09]){
     b(trim,side*5.922,1.79,vz,.058,3.23,1.73)
     b(dark,side*5.883,1.79,vz,.033,3.13,1.50)
     for(const y of [.47,1.20,1.94,2.66,3.27])b(gold,side*5.77,y,vz,.30,.058,1.73)
     for(let book=0;book<6;book++){
      const bookColor=[0x356663,0x7e5967,0x856948,0x60577c,0x956b58,0x637384][book]
      b(bookColor,side*5.78,1.40+(book%2)*.063,vz-.58+book*.21,.245,.36+(book%2)*.126,.145)
      b(gold,side*5.648,1.468+(book%2)*.073,vz-.58+book*.21,.020,.038,.099)
     }
     const ornament=mesh(shape,crystalGeo,vz>0?glow(0x9ae4ca):glow(0xd9a1ad),side*5.73,2.29,vz,.135,.29,.135,false)
     ornament.rotation.y=.4
    }
    surface(dark,side*4.10,.135,2.37,1.22,.80,1.20)
    b(gold,side*4.10,.97,2.37,1.32,.12,1.26)
    const jewel=mesh(shape,gemGeo,glow(side>0?0xbbaafe:0x68e4bb),side*4.10,1.37,2.37,.33,.41,.33,false)
    jewel.rotation.z=side*.25
    b(trim,side*1.56,1.49,Z+.067,.128,2.98,.136)
    b(lightTrim,side*1.52,1.53,Z+.147,.044,2.93,.047)
   }
   b(trim,0,3.368,Z+.07,3.04,.16,.13)
   b(lightTrim,0,3.396,Z+.148,3.04,.034,.034)
   for(const v of [1.72,-.75]){
    const ring=mesh(shape,ringGeo,gold,0,.168,v,.68,.68,.68,false);ring.rotation.x=-Math.PI/2
    const needle=b(0x9d889a,0,.169,v,.64,.012,.64);needle.rotation.y=Math.PI/4
   }
   surface(dark,0,.134,-3.55,4.42,.965,.99)
   b(trim,0,.69,-3.041,4.21,.67,.072)
   b(gold,0,1.146,-3.55,4.53,.095,1.09)
   board(shape,'时空魔方','ARCANE EXCHANGE',0,.72,-2.994,2.55,.52,'#bbffe6','#254044')
   for(const side of [-1,1]){
    b(dark,side*1.60,1.231,-3.46,.43,.11,.42)
    mesh(shape,crystalGeo,glow(side>0?0xffd394:0x81f2d9),side*1.60,1.48,-3.46,.134,.233,.134,false).rotation.y=.28
   }
   b(dark,0,3.02,-6.286,5.96,4.24,.20)
   b(trim,0,3.02,-6.177,5.60,3.96,.083)
   b(dark,0,3.02,-6.124,5.39,3.76,.045)
   for(let j=0;j<3;j++){
    const r=1.49-j*.16
    mesh(shape,ringGeo,j%2?gold:lightTrim,0,3.02,-6.08+j*.012,r,r,r,false)
   }
   for(let j=0;j<12;j++){
    const angle=j*Math.PI/6
    const star=b(gold,1.35*Math.sin(angle),3.02+1.35*Math.cos(angle),-6.025,.045,.13,.031)
    star.rotation.z=-angle
   }
   const crystal=mesh(shape,crystalGeo,glow(0x8dfee3),0,3.02,-5.98,.385,.69,.33,false)
   crystal.rotation.z=.27;crystal.rotation.y=.43
   for(const vz of [-3.2,1.8]){
    b(gold,0,4.71,vz,.046,1.15,.046)
    cyl(shape,dark,0,4.03,vz,.64,.22,8,.46,false)
    cyl(shape,lightTrim,0,3.94,vz,.49,.071,8,1,false)
   }
  }
  // Baked pools below the shop lights, no extra shadow passes.
  const washes=group(root)
  const pool=cached(placards,garage?'amber pool':'blue pool',()=>new T.MeshBasicMaterial({map:spotMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:garage?0xffda96:0x59ffee,opacity:.25}))
  for(const s of [-1,1]){
   plane(washes,pool,s*(garage?3.3:3),.154,-.7,8,12)
   plane(washes,shadowMat,s*(garage?8.7:6.7),.155,0,2,14)
   plane(washes,pool,s*2.5,.156,Z+1.3,8,6)
  }
  plane(washes,shadowMat,0,.157,-Z+.38,w,3)
  batch(washes,false)
  batch(shape)
  const inside=(wx,wz)=>{
   const {x:u,z:v}=local(wx,wz)
   return Math.abs(u)<X-.17&&v>-Z+.17&&v<Z-.16
  }
  return {kind,name:name63,root,center:{x,z},entrance:toWorld(0,Z),counter,bay,inside,local,ahead:{x:sa,z:ca}}
 })
}

// Routes end on the public sidewalk. Service happens only inside the shop.
const rooms63=buildVenues63(lots63),magicRoom63=rooms63.find(v=>v.kind==='magic')
function nearRoom63(p){
 for(const v of rooms63)if(abs(v.center.x-p.x)<21&&abs(v.center.z-p.z)<17)return v
 return null
}
function atCounter63(v){
 return !car&&v.inside(hero.x,hero.z)&&dist(hero,v.counter)<2.65&&hero.y<.8
}
function garageRoom63(){
 const v=nearRoom63(player)
 if(!v||v.kind!=='garage'||vessel||race||runGame)return null
 if(!car)return atCounter63(v)?v:null
 return v.inside(car.x,car.z)&&abs(car.z-v.bay.z)<3.15&&abs(car.x-v.center.x)<4.45?v:null
}
function venueHint63(){
 const v=nearRoom63(player)
 if(!v||isWet()||race||runGame)return ''
 const inside=v.inside(player.x,player.z)
 const facing=car&&sin(car.a)*v.ahead.x<-.6
 if(!inside&&(dist(player,v.entrance)>(facing?13:9)||abs(player.z-v.entrance.z)>7.8||(player.x-v.center.x)*v.ahead.x<0))return ''
 if(v.kind==='magic'){
  if(car)return '星潮魔法坊　·　F 下车，步行进店'
  return atCounter63(v)?'E　魔法柜台　·　激活魔方 / 购买宝石':inside?'走近发光的魔方柜台':'星潮魔法坊　·　由正门进入'
 }
 if(car){
  if(garageRoom63())return hypot(car.v,car.side)>2?'在工位停稳后按 E':'E　车辆改装 / 维修 $80'
  if(car.hp<=0)return 'F 下车走到店内柜台　·　派工 $100'
  return '驶入车间中央工位　·　停车后按 E'
 }
 if(atCounter63(v)){
  const c=walkInTarget()
  return c?'E　派师傅维修 '+(c.police?'巡逻车':specs[c.type].name)+'　·　$100':serviceOrder?'师傅已出发　·　N 取消订单':'暂无待修车辆　·　改装请把车开进车间'
 }
 return inside?'进门右手边柜台　·　步行报修 $100':'修车行　·　步行进店找师傅，或驾车驶入工位'
}
function useVenue63(){
 if(runGame||isWet())return false
 if(magicNear6()){openMagic6();return true}
 if(!garageRoom63()){
  // Do not accept the nearby coast mission when interacting at the shop door.
  if(venueHint63()&&!talkNear){toast(venueHint63(),1.7);return true}
  return false
 }
 if(car)garage()
 else{
  const c=walkInTarget()
  if(c)bookService(c,100)
  else toast(serviceOrder?'师傅正在处理上一单':'没有需要维修的停放车辆')
 }
 return true
}
function venueFrame63(){
 for(const v of rooms63){
  const d=dist(camera.position,v.center)
  v.root.visible=d<235
 }
}

// Star Tide / persistent inventory, temporary powers use active real time.
for(let k of ['dullCubes','activeCubes','veilGems'])if(!Number.isSafeInteger(data[k])||data[k]<0)data[k]=0
let slow6=0,veil6=0,foldTime6=0,lootTime6=0,powerTime6=0
function invisible6(){return veil6>0}
const magicShop6=streetPin63(lots63.find(l=>l.kind==='magic'))
function magicNear6(){return !car&&!race&&!runGame&&!isWet()&&atCounter63(magicRoom63)}
const spell6=document.createElement('div'),reward6=document.createElement('div'),warp6=document.createElement('div')
spell6.id='spell6';reward6.id='reward6';warp6.id='warp6'
spell6.hidden=reward6.hidden=warp6.hidden=true
$('hud').append(spell6,reward6,warp6)
function grantCube6(){
 data.dullCubes++
 lootTime6=5
 reward6.textContent='◇　暗淡时空魔方 +1　·　M 寻找魔法坊'
}
function spendMagic6(kind,price){
 if(data.cash<price)return false
 data.cash-=price;data[kind]++;ledger6(kind==='veilGems'?'隐身宝石':'暗淡时空魔方');save();tone(650,.12)
 return true
}
function addCubeStore6(){
 if(category===3)fireStock6()
 let b=document.createElement('button');b.id='buyCube6';b.className='action'
 b.innerHTML='◇　暗淡时空魔方 · 需到魔法坊激活<span>$1,000</span>'
 $('receipt').before(b)
 b.onclick=()=>shop(spendMagic6('dullCubes',1000)?'暗淡时空魔方 +1　·　M 导航至星潮魔法坊':'金币不足，完成委托也可获得。')
}
function openMagic6(note=''){
 if(!magicNear6())return
 before='play';screen('magic6');panel.className='atelier6'
 panel.innerHTML='<div class="crystal6"><span>◇</span></div><h2>星潮魔法坊<small>'+dollars(data.cash)+'</small></h2>'+
 '<div class="inventory6"><span>暗淡魔方<b>'+data.dullCubes+'</b></span><span>时空魔方<b>'+data.activeCubes+'</b></span><span>隐身宝石<b>'+data.veilGems+'</b></span></div>'+
 '<p>每次激活消耗一枚暗淡魔方，成功率 70%。失败时这枚魔方会碎裂。完成任务可再获得一枚。</p>'+
 btn('attune6','激活一枚暗淡魔方','70%',true)+btn('buyDull6','购买暗淡时空魔方','$1,000')+
 btn('gem6','购买隐身宝石','$500')+
 '<p>按 M 选定落点，或按 8 施放 5 秒时缓领域。每次消耗一枚时空魔方。按 9 消耗一枚宝石，隐身 5 秒。碰撞和伤害依然有效。</p>'+
 '<div role="status" class="receipt6"></div>'+btn('leave6','离开柜台','Esc')
 panel.querySelector('.receipt6').textContent=note||'星潮沿岸　/　只在此处激活'
 $('attune6').disabled=data.dullCubes<1
 bind({leave6:()=>screen('play'),attune6:()=>{
  if(mode!=='magic6'||!data.dullCubes)return
  data.dullCubes--
  let ok=Math.random()<.7
  if(ok){data.activeCubes++;fanfare()}else tone(118,.4)
  save();openMagic6(ok?'激活成功　·　时空魔方 +1':'激活失败　·　暗淡魔方已碎裂')
 },buyDull6:()=>openMagic6(spendMagic6('dullCubes',1000)?'暗淡魔方 +1':'金币不足'),gem6:()=>openMagic6(spendMagic6('veilGems',500)?'隐身宝石 +1':'金币不足')})
}
function magicPower6(key){
 if(mode!=='play'||race||runGame)return
 const veil=key==='Digit9',k=veil?'veilGems':'activeCubes'
 if(!data[k])return toast(veil?'没有隐身宝石　·　M 寻找魔法坊':'需要已激活的时空魔方　·　M 寻找魔法坊')
 if((veil?veil6:slow6)>0)return toast('效果持续中，未消耗道具')
 data[k]--;save();tone(veil?780:396,.26,.16,'triangle')
 if(!slow6&&!veil6)powerTime6=performance.now()
 if(veil){
  veil6=5;talkNear=null
  for(const h of [...policeUnits,...rivals])if(h.active){h.windup=0;h.tracking=false}
 }else slow6=5
}
function magicDelta6(dt){
 const now=performance.now()
 let wall=powerTime6?max(0,(now-powerTime6)*.001):dt
 powerTime6=now
 if(slow6>0||veil6>0){
  let fraction=wall>0?min(1,slow6/wall):0
  slow6=max(0,slow6-wall);veil6=max(0,veil6-wall)
  if(fraction)dt*=1-.68*fraction
 }
 return dt
}
function landing6(t){
 for(let r=0;r<=13;r+=.65)for(let j=0;j<(r?24:1);j++){
  let a=j*TAU/24,x=t.x+cos(a)*r,z=t.z+sin(a)*r
  if(swimmersWater(x,z)||!mainland(x,z)&&!sandbar(x,z)||collider(x,z,.52,0,2.1,!sandbar(x,z))||occupiedOnFoot(x,z)||fireDanger6(x,z))continue
  if(cars.some(c=>c.mode!=='off'&&abs(c.x-x)<4&&abs(c.z-z)<4&&carBoxes(c).some(b=>circleBox(x,z,.74,b))))continue
  return {x,z}
 }
 return null
}
function teleport6(){
 if(mode!=='map'||!waypoint||!data.activeCubes)return
 const fail=s=>$('jumpNote6').textContent=s+'，未消耗魔方。'
 if(race||runGame||op||clash)return fail('请先结束当前挑战')
 if(car||vessel)return fail('请先下车或离船，瞬移仅携带本人')
 if(dist(hero,waypoint)<1)return fail('已在目的地')
 let dest=landing6(waypoint)
 if(!dest)return fail('附近没有安全的陆地落点')
 data.activeCubes--;save();resetSwimmer();cover6=null;fireCancel()
 Object.assign(hero,dest,{y:0,vy:0,a:camYaw,jumpPrep6:0,stride6:0,landing6:0,jumpBuffer6:0});hero.root.visible=true;near=talkNear=null
 animateHuman(hero,0,0);aim.crouch=aim.sprint=aim.move=0
 waypoint=null;foldTime6=.68;lastShadow=-999
 screen('play');follow(.01);tone(215,.24,.16,'triangle');tone(818,.33,.12,'sine',.09)
 toast('已抵达　·　'+district(hero)+'　◇ −1',2)
}
function magicFrame6(dt){
 const on=mode==='play'
 if(!on){powerTime6=0;if(sentence||mode==='hospital'||mode==='menu')slow6=veil6=0}
 if(veil6>0&&on){hero.root.visible=false;if(typeof sat!=='undefined')sat.visible=false}
 hudHidden(spell6,!(veil6||slow6));hudHidden(reward6,lootTime6<=0)
 if(on){
  if(lootTime6>0)lootTime6-=dt
  if(veil6||slow6)hudText(spell6,[(veil6?'◈　隐身 '+veil6.toFixed(1)+' s':''),(slow6?'◷　时缓 '+slow6.toFixed(1)+' s':'')].filter(Boolean).join('　　 '))
  hudHidden(warp6,!foldTime6&&!slow6&&!veil6)
  if(!warp6.hidden){
   warp6.className=foldTime6?'fold6':slow6?'slow6':'veil6'
   warp6.style.opacity=foldTime6?clamp(foldTime6*1.6):.77
   foldTime6=max(0,foldTime6-dt)
  }
 }
}

function fireStock6(){
 for(let fuel of [false,true]){
  const b=document.createElement('button'),cost=fuel?60:90,name=fuel?'加满汽油 · 7 泼洒':'燃烧弹补给 · 6 投掷',stock=fuel?Math.ceil(fireFuel)+'%':fireBottles+'/12'
  b.id=fuel?'refuel6':'bottle6';b.className='venue';b.disabled=fuel?fireFuel>=100:fireBottles>=12
  b.innerHTML='<span class="icon" style="background:'+(fuel?'#f8b442':'#ff663c')+'"></span><div><strong>'+name+'</strong><small>'+(fuel?'补至 100%':'补 3 枚，最多 12 枚')+' · 当前 '+stock+'</small></div><b>'+(b.disabled?'已满':dollars(cost))+'</b>'
  b.onclick=()=>{
   if(b.disabled||mode!=='store')return
   if(data.cash<cost)return shop('余额不足，还差 '+dollars(cost-data.cash))
   if(fuel)data.fireFuel6=fireFuel=100
   else data.fireBottles6=fireBottles=min(12,fireBottles+3)
   data.cash-=cost;ledger6(name);save();shop(name+'完成')
  }
  $('shelf').appendChild(b)
 }
}

// A garage slot belongs to a purchased model. World vehicle IDs and police claims are unrelated.
let phoneOpen6=false,phonePage6='home',phoneReturn6='play',phoneNote6='',phoneFriend6=null
let phonePaintAt6=0,phoneCheck6=0,phoneCash6,phoneSnapshot6,phoneHeadlines6
const claimTime6=30000,claimFee6=i=>i<2?200:350
const insuredSlot6=i=>data.insurance6?.[i]
const ownedSlots6=()=>specs.map((_,i)=>i).filter(i=>owned('c'+i))
const clock6=()=>pad(hour)+':'+pad(hour%1*60)
const seconds6=record=>max(0,Math.ceil((record.due-Date.now())/1000))
const markup6=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))

function phoneCounters6(){
 return {chapter:data.chapter,jobs:data.jobs,tokens:data.found.length,visits:data.visits,booked:!!data.booked}
}
function ledger6(label){
 // Some other modules migrate old saves before the phone is initialized.
 if(!phoneLedgerReady6)return
 const now=phoneCounters6(),previous=phoneSnapshot6,amount=data.cash-phoneCash6
 phoneCash6=data.cash;phoneSnapshot6=now
 if(!amount)return
 if(!label){
  if(now.chapter>previous.chapter)label='主线委托报酬'
  else if(now.jobs>previous.jobs)label='街头委托报酬'
  else if(now.tokens>previous.tokens)label='日落徽章奖励'
  else if(now.visits>previous.visits||amount===-40)label='星光医院'
  else if(now.booked||previous.booked)label='司法费用'
  else if(race&&amount>0)label='潮汐杯奖金'
  else label=amount>0?'城市收入':'城市支出'
 }
 data.ledger6.unshift({label,amount,balance:data.cash,time:clock6()})
 data.ledger6.length=min(data.ledger6.length,40)
}
var phoneLedgerReady6=false

function news6(text,kind='湾岸快讯'){
 if(!phoneLedgerReady6||!text)return
 const recent=data.news6[0]
 if(recent?.text===text&&recent?.time===clock6())return
 data.news6.unshift({text,kind,time:clock6()})
 data.news6.length=min(15,data.news6.length)
}
function insuranceBurning(c){
 const i=garageCars.indexOf(c)
 if(i<0||!owned('c'+i)||insuredSlot6(i))return
 data.insurance6[i]={state:'fire'}
 news6(specs[i].name+'发生火情，湾岸救援暂停接车。','道路快讯')
 save()
}
function insuranceFireOut(c){
 const i=garageCars.indexOf(c)
 if(insuredSlot6(i)?.state!=='fire')return
 delete data.insurance6[i]
 rememberCar(c);save()
}
function insuranceWreck(c){
 const i=garageCars.indexOf(c)
 if(i<0||!owned('c'+i)||!c.wreck)return
 data.insurance6[i]={state:'wreck'}
 garageCars[i]=null
 news6(specs[i].name+'已报废，理赔申请已开放。','保险通知')
 save()
}
function canDeliverOwned6(i){
 const record=insuredSlot6(i)
 return !record||record.state==='ready'
}
function collectReplacement6(i){
 if(insuredSlot6(i)?.state!=='ready')return
 delete data.insurance6[i]
 save()
}
function settleClaims6(){
 let changed=false
 for(const i of ownedSlots6()){
  const record=insuredSlot6(i)
  if(record?.state!=='claim'||seconds6(record)>0)continue
  data.insurance6[i]={state:'ready'}
  delete data.wear[i]
  news6(specs[i].name+'替换车已入库，可在手机车库领取。','保险通知')
  if(mode==='play')toast(specs[i].name+'替换车已入库　·　↑ 手机车库',3)
  changed=true
 }
 if(changed)save()
 return changed
}
function fileClaim6(i){
 if(!owned('c'+i)||insuredSlot6(i)?.state!=='wreck')return
 const fee=claimFee6(i)
 if(data.cash<fee)return showPhonePage6('insurance','余额不足，还差 '+dollars(fee-data.cash)+'。')
 data.cash-=fee
 data.insurance6[i]={state:'claim',due:Date.now()+claimTime6}
 ledger6('车辆理赔 · '+specs[i].name)
 save();tone(596,.15)
 showPhonePage6('insurance','理赔已受理，预计 30 秒后入库。')
}

function initPhoneRecords6(){
 data.insurance6??={}
 data.ledger6??=[{label:'存档余额',amount:data.cash,balance:data.cash,time:clock6()}]
 data.news6??=[]
 phoneCash6=data.cash;phoneSnapshot6=phoneCounters6();phoneLedgerReady6=true
 refundServiceHold('未完成维修自动退款')
 phoneHeadlines6={heat,chapter:data.chapter,jobs:data.jobs,op:null}
 let changed=false
 for(const i of ownedSlots6()){
  const record=insuredSlot6(i)
  if(!record)continue
  if(record.state==='fire'){
   data.insurance6[i]={state:'wreck'}
   news6(specs[i].name+'已报废，理赔申请已开放。','保险通知')
   changed=true
  }
  const c=garageCars[i]
  if(!c)continue
  if(car===c){
   const p=exitSpot(c)
   Object.assign(hero,p,{a:c.a,y:0,vy:0});player=hero;car=null;hero.root.visible=true
   animateHuman(hero,0,0)
  }
  c.mode='off';c.root.visible=false;garageCars[i]=null
 }
 if(changed)save()
 settleClaims6()
}

const phoneApps6={
 contacts:['☎','通讯录','peach'],insurance:['◆','车辆保险','lilac'],garage:['▰','我的车库','mint'],
 map:['⌖','城市地图','aqua'],bank:['＄','湾岸银行','sun'],news:['▤','湾岸快讯','rose']
}
const phoneShell6=document.createElement('div')
phoneShell6.id='bay-phone6';phoneShell6.hidden=true
phoneShell6.innerHTML='<div class="phone6-shade" data-phone6-action="close"></div><div class="phone6-case" role="dialog" aria-modal="true" aria-labelledby="phone6-title"><div class="phone6-screen"><div class="phone6-status"><time></time><span class="phone6-speaker" aria-hidden="true"></span><span aria-hidden="true">▂▄▆ <i></i></span></div><header><button data-phone6-action="back" aria-label="返回手机主页">‹</button><h2 id="phone6-title"></h2><button data-phone6-action="close" aria-label="收起手机">×</button></header><div class="phone6-content"></div><div class="phone6-note" role="status" hidden></div><footer><button data-phone6-action="home" aria-label="手机主页"></button></footer></div></div>'
document.body.append(phoneShell6)
const phoneContent6=phoneShell6.querySelector('.phone6-content')
const phoneNoteBox6=phoneShell6.querySelector('.phone6-note')
const phoneStatus6=phoneShell6.querySelector('time')
const appTitle6=phoneShell6.querySelector('h2')
const phoneBack6=phoneShell6.querySelector('[data-phone6-action="back"]')
const marks6=['海岸店','西港店','北岸店']
const workshopPin6=(site,i)=>({...site,name:site.name==='湾岸车库'?site.name+' · '+marks6[i]:site.name,garage:true})
const contactPin6=h=>({x:h.x,z:h.z,name:h.name+' · '+h.role,person:true})

function phoneRow6(icon,title,detail,action='',label='',extra=''){
 const body='<b class="phone6-icon" aria-hidden="true">'+icon+'</b><div><strong>'+title+'</strong>'+(detail?'<small>'+detail+'</small>':'')+'</div>'+(label?'<span>'+label+'</span>':'')
 return action?'<button class="phone6-row '+extra+'" data-phone6-action="'+action+'">'+body+'</button>':'<div class="phone6-row '+extra+'">'+body+'</div>'
}
function phoneButton6(action,label,extra=''){
 return '<button class="phone6-button '+extra+'" data-phone6-action="'+action+'">'+label+'</button>'
}
function phoneHome6(){
 return '<div class="phone6-homeHero"><span>'+markup6(district(player))+'</span><strong>落日海湾</strong><button data-phone6-action="bank"><span>账户余额</span><b>'+dollars(data.cash)+'</b></button></div><div class="phone6-apps">'+Object.entries(phoneApps6).map(([id,[icon,label,color]])=>'<button data-phone6-action="'+id+'"><i class="phone6-'+color+'" aria-hidden="true">'+icon+'</i>'+label+'</button>').join('')+'</div>'+
 phoneRow6('☎','湾岸救援',serviceOrder&&!serviceOrder.done?'维修订单进行中':'上门检修 · $180','mechanic','›','phone6-rescue')
}
function phoneContacts6(){
 if(phoneFriend6){
  const h=phoneFriend6,available=!h.down&&!(job?.npc===h&&job.kind==='taxi')
  return '<div class="phone6-contactHero"><b>'+markup6(h.name[0])+'</b><strong>'+markup6(h.name)+'</strong><small>'+markup6(h.role)+' · '+markup6(district(h))+'</small></div><div class="phone6-message">'+markup6(available?h.tip:h.down?'暂时联系不上，稍后再试。':'我现在在你车上，到目的地再聊。')+'</div>'+(available?phoneButton6('friendRoute','导航去见 '+markup6(h.name),'phone6-emphasis'):'')
 }
 return phoneRow6('☎','湾岸救援','修车师傅 · 上门 $180','mechanic','›','phone6-rescue')+friends.map(h=>phoneRow6(markup6(h.name[0]),markup6(h.name),markup6(h.role)+' · '+(h.down?'暂时离线':markup6(district(h))),'friend'+h.id,round(dist(player,h))+' m')).join('')
}
function phoneMechanic6(){
 const order=serviceOrder&&!serviceOrder.done?serviceOrder:null
 const c=order?.car||serviceTarget()
 const unsafe=car&&!serviceable(car)
 const name=c?(c.police?'巡逻车':specs[c.type].name):unsafe?'车辆起火或已报废':'附近暂无可维修车辆'
 return '<div class="phone6-feature"><span>湾岸救援</span><strong>修车师傅</strong><small>'+name+(c?' · 耐久 '+Math.ceil(c.hp)+'%':'')+'</small></div>'+
 '<p>驾车进店 $80。步行到车库预约 $100。上门检修 $180，请把车停稳。</p>'+
 (order?phoneButton6('cancelService','取消预约并退款','phone6-danger'):c?phoneButton6('callService','确认叫修　$180','phone6-emphasis'):unsafe?phoneButton6('insurance','查看保险'):'')+
 phoneButton6('workshopRoute','导航到最近的湾岸车库')
}
function garageStatus6(i){
 const r=insuredSlot6(i),v=garageCars[i]
 if(r?.state==='fire'||v?.burning>0)return '起火 · 等待现场处理'
 if(r?.state==='wreck')return '报废 · 可申请替换车'
 if(r?.state==='claim')return '运输中 · <time data-phone6-claim="'+i+'">'+seconds6(r)+'</time> 秒'
 if(r?.state==='ready')return '替换车已入库'
 if(v?.mode!=='off'&&v&&v===car)return '正在驾驶 · 耐久 '+Math.ceil(v.hp)+'%'
 const hp=v?.hp??data.wear[i]?.hp??100
 return (v&&v.mode!=='off'?markup6(district(v)):'停在车库')+' · '+(hp<=0?'抛锚':'耐久 '+Math.ceil(hp)+'%')
}
function phoneInsurance6(){
 return '<p class="phone6-intro">报废后可申请同款替换车。普通车型 $200，豪华车型 $350，约 30 秒后到库。车漆和改装随车型保留。</p>'+ownedSlots6().map(i=>{
  const r=insuredSlot6(i),claim=r?.state==='wreck',ready=r?.state==='ready',pending=r?.state==='claim'
  const status=r?garageStatus6(i):'已承保'
  return phoneRow6('◆',specs[i].name,status,claim?'claim'+i:ready?'garage':'',claim?dollars(claimFee6(i)):ready?'领取 ›':pending?'处理中':'')
 }).join('')
}
function phoneGarage6(){
 return '<p class="phone6-intro">在陆地空旷处停车后，可免费召回车辆。</p>'+ownedSlots6().map(i=>{
  const r=insuredSlot6(i),v=garageCars[i],active=v&&v===car,t=data.tuning[i],color=paints[t.paint].toString(16).padStart(6,'0')
  const ownedCar='<i class="phone6-paint" style="--phone-paint:#'+color+'" aria-hidden="true"></i>'
  return '<div class="phone6-vehicle"><div>'+ownedCar+'<strong>'+specs[i].name+'</strong><span>'+garageStatus6(i)+'</span></div><small>引擎 '+t.engine+'　轮胎 '+t.tires+'　氮气 '+t.nitro+'</small><div class="phone6-vehicleActions">'+
  (r&&r.state!=='ready'?phoneButton6('insurance','查看保险'):active?'':phoneButton6('retrieve'+i,r?'领取替换车':'召回','phone6-emphasis'))+
  (v&&!active&&!r&&v.mode!=='off'?phoneButton6('vehicleRoute'+i,'定位车辆'):'')+'</div></div>'
 }).join('')+phoneButton6('workshopRoute','导航到湾岸车库')
}
function phoneMap6(){
 return '<canvas id="phone6-map" width="550" height="550" aria-label="落日海湾地图，点击图标导航或点击空地设置自定路线"></canvas><p class="phone6-mapHint">点选图标导航，轻点空地设置自定路线。</p>'+
 phoneRow6('G','最近的湾岸车库','驾车维修 · 改装 · 车漆','workshopRoute','↗')+
 (typeof magicShop6!=='undefined'?phoneRow6('◇',markup6(magicShop6.name),'购买魔方 · $1,000','magicRoute','↗'):'')+
 phoneRow6('+','星光医院','到达后按 E 治疗','hospitalRoute','↗')+
 phoneRow6('!','当前委托',markup6(goal().name),'missionRoute','↗')+
 (waypoint?phoneButton6('clearRoute','取消自定路线'):'')
}
function phoneBank6(){
 return '<div class="phone6-feature phone6-wallet"><span>可用余额</span><strong>'+dollars(data.cash)+'</strong><small>本地账户</small></div><h3>最近流水</h3>'+data.ledger6.slice(0,20).map(t=>
 phoneRow6(t.amount<0?'↗':'↙',markup6(t.label),markup6(t.time)+' · 余额 '+dollars(t.balance),'',(t.amount<0?'− ':'+ ')+dollars(abs(t.amount)),t.amount<0?'phone6-debit':'phone6-credit')).join('')
}
function phoneNews6(){
 const local=heat?'警方正在'+markup6(district(player))+'巡查。':(hour>=6&&hour<18?'日间交通正常，海岸大道通行。':'海岸夜间开放，留意路口来车。')
 return '<div class="phone6-feature phone6-newsHero"><span>海湾电台 · '+clock6()+'</span><strong>今日海湾</strong><small>'+local+'</small></div>'+
 (data.news6.length?data.news6.map(n=>'<article class="phone6-story"><small>'+markup6(n.kind)+' · '+markup6(n.time)+'</small><strong>'+markup6(n.text)+'</strong></article>').join(''):'<p class="phone6-intro">最新的街区动态和服务通知会发布在这里。</p>')
}

function showPhonePage6(page,notice='',focus=true){
 const previousScroll=phoneContent6.scrollTop,previousAction=phoneContent6.contains(document.activeElement)?document.activeElement.dataset.phone6Action:null
 phonePage6=page;phoneNote6=notice
 phoneStatus6.textContent=clock6()
 const [title,render]=page==='home'?['湾岸通',phoneHome6]:page==='mechanic'?['湾岸救援',phoneMechanic6]:
  [phoneApps6[page][1],{contacts:phoneContacts6,insurance:phoneInsurance6,garage:phoneGarage6,map:phoneMap6,bank:phoneBank6,news:phoneNews6}[page]]
 appTitle6.textContent=phoneFriend6&&page==='contacts'?phoneFriend6.name:title
 phoneBack6.hidden=page==='home'
 phoneContent6.innerHTML=render()
 phoneNoteBox6.hidden=!notice;phoneNoteBox6.textContent=notice
 phoneContent6.scrollTop=focus?0:previousScroll
 if(page==='map')drawMap(document.getElementById('phone6-map'),true)
 if(focus)(phoneContent6.querySelector('button')||phoneShell6.querySelector('button:not([hidden])')).focus({preventScroll:true})
 else if(previousAction)phoneContent6.querySelector('[data-phone6-action="'+previousAction+'"]')?.focus({preventScroll:true})
}
function showPhone6(){
 if(!['play','pause'].includes(mode)||sentence||race||runGame||aim.dial)return false
 phoneReturn6=mode;phoneOpen6=true;screen('phone6');phoneShell6.hidden=false
 phoneFriend6=null;settleClaims6();showPhonePage6('home');tone(519,.065,.08)
 return true
}
function closePhone6(resume=false){
 phoneShell6.hidden=true;phoneOpen6=false
 if(resume||phoneReturn6==='play')screen('play');else pause()
}
function backPhone6(){
 if(phonePage6==='home')return closePhone6()
 if(phonePage6==='contacts'&&phoneFriend6){phoneFriend6=null;return showPhonePage6('contacts')}
 phoneFriend6=null;showPhonePage6('home')
}
function routeFromPhone6(pin){
 waypoint=pin;closePhone6(true)
 if(pin)toast('已设置路线　·　'+pin.name,2.5)
}
function phoneMapPin6(point,radius){
 const activeJob=jobTarget()
 const pins=[
  ...garages.map(workshopPin6),magicShop6,{...clinic,medical:true},prison,{...goal(),story:true},
  ...fleet.map(b=>({x:b.x,z:b.z,name:'快艇 · '+b.name,boat:true})),
  ...friends.filter(h=>!h.down&&!(job?.npc===h&&job.kind==='taxi')).map(contactPin6),
  ...sights.map(({x,z,name})=>({x,z,name,photo:true})),
  ...zones.map(({x,z,name},zone)=>({x,z,name:name+' · 街区冲突',zone})),
  ...ramps.map(({x,z})=>({x,z,name:'特技跳台'})),
  ...tokens.filter(t=>t.root.visible).map(({x,z})=>({x,z,name:'日落徽章'}))
 ]
 if(activeJob)pins.push(activeJob)
 let closest=null
 for(let pin of pins){
  const d=dist(pin,point)
  if(d<radius){closest=pin;radius=d}
 }
 return closest
}
function phoneTap6(action){
 if(action==='close')return closePhone6()
 if(action==='back')return backPhone6()
 if(action==='home'||Object.hasOwn(phoneApps6,action)||action==='mechanic'){
  phoneFriend6=null;return showPhonePage6(action)
 }
 if(action==='callService'){
  const booked=bookService(serviceTarget(),180)
  if(booked)closePhone6(true)
  else showPhonePage6('mechanic',$('toast').textContent)
  return
 }
 if(action==='cancelService'){stopService('已取消叫修');return closePhone6(true)}
 if(action==='workshopRoute'){
  const site=garages.reduce((a,b)=>dist(a,player)<dist(b,player)?a:b)
  return routeFromPhone6(workshopPin6(site,garages.indexOf(site)))
 }
 if(action==='hospitalRoute')return routeFromPhone6({...clinic,medical:true})
 if(action==='magicRoute'&&typeof magicShop6!=='undefined')return routeFromPhone6({...magicShop6})
 if(action==='missionRoute')return routeFromPhone6(mission||job?null:{...goal(),story:true})
 if(action==='clearRoute')return routeFromPhone6(null)
 if(action==='friendRoute'){
  const h=phoneFriend6
  if(h&&!h.down)return routeFromPhone6(contactPin6(h))
 }
 if(/^friend\d+$/.test(action)){
  phoneFriend6=friends[+action.slice(6)];return showPhonePage6('contacts')
 }
 if(/^claim\d+$/.test(action))return fileClaim6(+action.slice(5))
 if(/^retrieve\d+$/.test(action)){
  const i=+action.slice(8),available=insuredSlot6(i)?.state==='ready'
  if(deliverCar(i)){closePhone6(true);return toast(specs[i].name+(available?'替换车已送达':'已送达'),2.7)}
  return showPhonePage6('garage','请结束委托、脱离追逐，并在陆地空旷处停车。')
 }
 if(/^vehicleRoute\d+$/.test(action)){
  const i=+action.slice(12),v=garageCars[i]
  if(v&&v.mode!=='off'&&!v.wreck&&!v.burning)return routeFromPhone6({x:v.x,z:v.z,name:specs[i].name,personal:i})
 }
}
phoneShell6.addEventListener('click',event=>{
 const action=event.target.closest('[data-phone6-action]')?.dataset.phone6Action
 if(action)return phoneTap6(action)
 const map=event.target
 if(map.id!=='phone6-map')return
 const b=map.getBoundingClientRect()
 let x=(event.clientX-b.x-map.clientLeft)/map.clientWidth*940-470
 let z=(event.clientY-b.y-map.clientTop)/map.clientHeight*940-470
 const pin=phoneMapPin6({x,z},clamp(6.5*940/map.clientWidth,16,24))
 if(pin)return routeFromPhone6(pin)
 x=clamp(x,-454,454);z=clamp(z,-448,448)
 if(mainland(x,z)&&collider(x,z,1)){if(abs(x-snap(x))<abs(z-snap(z)))x=snap(x);else z=snap(z)}
 routeFromPhone6({x,z,name:'自定目的地'})
})
function phoneKey6(key){
 if(key==='ArrowUp'){
  if(phoneOpen6){closePhone6();return true}
  return showPhone6()
 }
 if(!phoneOpen6)return false
 if(key==='Escape'||key==='Backspace'){backPhone6();return true}
 if(['Tab','ArrowLeft','ArrowRight','ArrowDown'].includes(key)){
  const buttons=[...phoneShell6.querySelectorAll('button:not([hidden]):not(:disabled)')],at=buttons.indexOf(document.activeElement)
  buttons[(at+(key==='ArrowLeft'?-1:1)+buttons.length)%buttons.length]?.focus()
 }
 if(key==='Enter'||key==='Space')document.activeElement?.click()
 return true
}
function phoneStep6(dt){
 if((phoneCheck6-=dt)>0)return
 phoneCheck6=.3;settleClaims6()
 const previous=phoneHeadlines6
 if(heat!==previous.heat){
  if(heat)news6(district(player)+'出现警情，警方已部署 '+heat+' 级追缉。','城市警讯')
  else news6('此前的道路警情已解除。','城市警讯')
 }
 if(data.chapter>previous.chapter)news6('电台接到消息：「'+tasks[(data.chapter-1)%tasks.length][0]+'」已顺利完成。','街区动态')
 if(data.jobs>previous.jobs)news6(district(player)+'的一项街头委托已完成。','街区动态')
 if(op&&op!==previous.op)news6(district(player)+'的街区行动已展开。','街区动态')
 phoneHeadlines6={heat,chapter:data.chapter,jobs:data.jobs,op}
}
function phoneFrame6(){
 if(!phoneOpen6)return
 if(mode!=='phone6'){phoneShell6.hidden=true;phoneOpen6=false;return}
 const now=Date.now()
 if(now<phonePaintAt6)return
 phonePaintAt6=now+250
 const changed=settleClaims6()
 if(changed&&['insurance','garage','news'].includes(phonePage6))showPhonePage6(phonePage6,'',false)
 if(phonePage6==='insurance'||phonePage6==='garage')for(const timer of phoneContent6.querySelectorAll('[data-phone6-claim]')){
  const record=insuredSlot6(timer.dataset.phone6Claim)
  if(record?.state==='claim')hudText(timer,String(seconds6(record)))
  else return showPhonePage6(phonePage6,'',false)
 }
}
initPhoneRecords6()

// Derived from CMU Graphics Lab Motion Capture Database (NSF EIA-0196217). BVH conversion by Bruce Hahne, cgspeed. See MOTION-CREDITS.md.
const captures61={"walk":{"id":"16_15","range":[136,274],"n":48,"frames":[20,900,6,-53,97,-90,57,20,-63,0,-282,303,33,-984,169,-138,-969,-197,43,16,312,-114,94,-993,-44,150,-801,-577,17,900,3,-58,91,-86,53,19,-58,0,-259,242,35,-986,158,-137,-973,-177,45,26,334,-158,91,-993,-41,154,-805,-571,12,904,2,-63,77,-80,49,21,-56,0,-236,164,36,-987,152,-138,-975,-166,47,41,355,-219,85,-994,-37,158,-810,-563,7,908,1,-59,49,-74,50,25,-57,0,-214,114,37,-987,150,-142,-976,-161,49,57,370,-308,76,-995,-32,162,-816,-553,2,911,-1,-47,28,-67,55,29,-58,0,-189,75,37,-988,145,-147,-976,-158,51,76,377,-430,62,-996,-20,167,-823,-542,-2,915,-3,-39,22,-62,60,31,-58,0,-163,39,36,-988,140,-153,-974,-163,53,95,374,-578,48,-997,-2,172,-831,-527,-7,919,-4,-37,12,-59,62,31,-56,0,-137,15,32,-988,141,-159,-971,-178,55,113,362,-719,37,-997,20,173,-838,-516,-12,923,-5,-37,-11,-57,58,28,-52,0,-111,7,23,-989,139,-163,-967,-196,55,131,344,-809,32,-996,39,166,-843,-511,-16,926,-6,-32,-26,-56,50,24,-50,0,-85,2,13,-989,134,-166,-961,-218,54,146,321,-811,31,-996,54,158,-849,-503,-19,927,-6,-27,-35,-55,40,19,-49,0,-59,0,3,-991,126,-171,-954,-242,51,155,294,-776,29,-995,62,154,-856,-492,-20,928,-5,-23,-39,-54,30,15,-49,0,-34,-1,-8,-992,115,-175,-947,-267,49,156,261,-735,24,-995,69,152,-863,-481,-22,928,-5,-18,-46,-53,21,11,-48,0,-8,-1,-20,-993,98,-181,-938,-292,48,149,224,-674,17,-995,74,153,-871,-465,-24,926,-4,-9,-55,-52,10,9,-48,0,17,-2,-33,-994,82,-184,-929,-316,47,136,184,-590,9,-994,82,155,-879,-449,-26,924,-3,3,-62,-53,-1,5,-48,0,42,-2,-46,-995,68,-185,-919,-344,46,118,140,-491,1,-994,90,157,-887,-433,-27,920,-2,14,-68,-56,-11,1,-47,0,66,-3,-60,-995,51,-186,-908,-371,46,96,92,-381,-5,-993,98,157,-895,-417,-28,917,0,23,-73,-59,-20,-3,-46,0,90,-4,-73,-995,32,-186,-898,-395,46,73,40,-277,-10,-992,108,156,-902,-403,-28,915,1,30,-78,-63,-28,-7,-46,0,114,-5,-85,-994,15,-184,-885,-424,48,50,-16,-178,-15,-991,120,154,-909,-386,-29,914,2,35,-84,-68,-35,-10,-45,0,139,-6,-96,-993,1,-182,-872,-451,51,29,-76,-85,-20,-989,132,151,-917,-368,-28,913,3,38,-84,-72,-41,-13,-44,0,163,-8,-105,-992,-13,-181,-857,-479,54,14,-136,-11,-25,-988,140,148,-925,-348,-27,912,4,40,-87,-76,-45,-15,-43,0,187,-10,-112,-991,-27,-179,-844,-502,57,6,-193,59,-31,-987,150,145,-932,-329,-26,910,4,43,-88,-79,-50,-17,-41,0,213,-13,-118,-990,-38,-178,-830,-527,60,3,-243,163,-37,-986,158,142,-940,-306,-25,907,5,50,-90,-83,-55,-19,-40,1,238,-20,-122,-990,-47,-176,-816,-549,62,2,-280,276,-43,-984,165,138,-948,-283,-24,904,6,55,-94,-86,-58,-20,-40,3,262,-50,-124,-989,-53,-174,-808,-561,62,1,-298,335,-50,-983,169,135,-955,-262,-22,902,7,54,-94,-90,-59,-21,-42,7,286,-84,-126,-989,-58,-173,-801,-572,60,0,-296,323,-54,-983,169,131,-961,-241,-19,900,5,53,-94,-91,-60,-21,-44,14,309,-113,-125,-989,-58,-174,-797,-576,58,0,-281,277,-57,-984,165,130,-965,-222,-16,900,3,56,-90,-87,-60,-21,-46,24,332,-157,-123,-989,-53,-175,-799,-574,54,0,-257,221,-59,-985,159,130,-969,-204,-12,903,2,61,-75,-82,-57,-23,-49,37,353,-219,-118,-990,-49,-176,-801,-570,53,0,-235,145,-62,-985,156,131,-971,-193,-7,907,0,56,-48,-77,-59,-28,-51,54,368,-305,-109,-991,-44,-179,-807,-562,54,0,-215,95,-63,-985,155,134,-972,-186,-2,911,-2,43,-28,-71,-61,-31,-53,72,375,-422,-97,-993,-32,-183,-812,-553,54,0,-190,57,-64,-985,151,138,-974,-178,2,914,-3,32,-22,-67,-65,-33,-55,90,373,-563,-84,-994,-16,-187,-820,-540,54,0,-163,30,-64,-986,147,142,-973,-177,6,918,-4,28,-12,-64,-64,-33,-57,107,362,-701,-74,-995,4,-187,-827,-528,53,0,-136,14,-60,-986,146,145,-971,-186,11,923,-5,27,9,-63,-59,-30,-58,123,344,-792,-70,-995,23,-181,-833,-521,50,0,-110,7,-53,-987,144,147,-968,-200,15,926,-5,24,25,-62,-49,-25,-58,138,322,-793,-69,-994,38,-174,-842,-510,48,0,-84,3,-44,-988,139,149,-964,-218,18,928,-5,20,34,-61,-38,-20,-56,146,296,-758,-66,-994,49,-170,-851,-495,46,0,-59,1,-34,-989,133,151,-958,-240,20,929,-5,17,38,-61,-29,-16,-55,147,264,-720,-62,-994,59,-169,-859,-482,46,0,-34,-1,-23,-991,123,154,-951,-264,22,929,-4,16,44,-60,-18,-11,-54,141,227,-661,-55,-994,69,-169,-868,-465,45,0,-8,-2,-12,-992,108,157,-943,-290,24,928,-3,11,52,-60,-8,-8,-54,129,187,-580,-47,-994,79,-170,-877,-449,45,0,18,-3,1,-994,95,158,-934,-318,26,925,-2,3,59,-60,3,-4,-54,112,144,-486,-40,-993,91,-171,-885,-431,45,0,43,-3,14,-995,81,158,-924,-346,27,921,-1,-6,65,-63,14,0,-54,91,97,-383,-33,-992,102,-171,-893,-415,44,0,67,-4,27,-995,67,158,-912,-375,28,918,0,-15,70,-65,23,5,-55,68,46,-282,-26,-991,113,-169,-901,-398,44,0,92,-5,40,-996,49,158,-901,-401,28,916,1,-21,77,-68,32,9,-57,46,-9,-179,-19,-990,127,-167,-910,-378,43,0,116,-6,52,-996,34,155,-888,-430,29,914,2,-29,84,-72,39,12,-60,25,-69,-78,-12,-989,139,-164,-919,-357,42,0,140,-7,63,-996,19,152,-874,-458,28,913,3,-33,85,-75,45,15,-63,10,-128,-1,-4,-988,147,-161,-928,-335,42,0,165,-9,73,-995,5,150,-860,-485,27,911,4,-36,88,-78,50,18,-66,3,-185,84,3,-986,158,-158,-936,-313,41,0,189,-11,80,-995,-9,148,-847,-507,26,909,4,-40,89,-80,54,19,-69,1,-236,193,11,-985,165,-155,-944,-289,40,0,214,-13,86,-994,-22,148,-832,-531,25,906,5,-48,93,-82,59,21,-70,1,-276,298,19,-984,173,-151,-952,-265,39,1,239,-19,90,-994,-33,148,-819,-552,24,903,6,-52,97,-86,61,22,-69,1,-295,355,26,-983,178,-146,-959,-241,39,3,264,-47,92,-993,-41,147,-810,-565,22,901,8,-52,98,-90,59,21,-67,0,-295,345,31,-983,177,-141,-965,-219,41,8,289,-84,94,-993,-45,147,-803,-576]},"run":{"id":"09_11","range":[9,102],"n":48,"frames":[3,916,-10,39,47,-179,143,36,-41,2,-173,15,-27,-814,573,35,-408,-865,55,383,516,-1280,275,-941,186,-476,-57,-852,0,903,-14,51,28,-177,138,40,-34,0,-129,14,-49,-849,518,61,-352,-889,54,395,475,-1280,277,-929,240,-445,-164,-850,-3,891,-13,69,8,-183,134,42,-30,0,-81,10,-71,-884,453,93,-280,-913,54,403,433,-1280,274,-913,297,-405,-268,-839,-8,881,-8,81,-24,-194,132,43,-27,0,-30,4,-90,-917,379,127,-193,-933,55,406,390,-1280,267,-892,360,-358,-359,-824,-11,873,-3,83,-55,-207,132,44,-25,0,20,-2,-106,-945,298,162,-97,-943,57,403,347,-1280,256,-865,428,-306,-434,-808,-12,869,1,68,-67,-220,127,43,-24,0,69,-10,-118,-966,219,194,3,-943,59,395,304,-1280,242,-835,491,-257,-495,-791,-12,868,3,61,-70,-229,108,41,-23,0,120,-28,-123,-979,147,222,99,-932,61,381,263,-1277,226,-806,544,-213,-544,-774,-14,871,5,73,-78,-236,78,40,-23,1,172,-68,-124,-987,85,246,186,-915,63,362,225,-1256,208,-780,588,-175,-582,-757,-15,877,7,87,-85,-241,44,40,-23,8,222,-123,-123,-991,35,267,263,-892,64,339,188,-1195,188,-757,625,-141,-610,-744,-15,886,8,95,-89,-245,10,38,-25,21,269,-190,-121,-992,-5,286,330,-865,65,311,151,-1087,166,-735,657,-108,-633,-731,-14,897,8,97,-91,-247,-21,34,-28,38,313,-272,-120,-992,-35,306,383,-837,66,281,111,-956,143,-715,684,-76,-651,-720,-12,908,8,93,-90,-247,-48,30,-32,56,352,-372,-123,-990,-59,327,425,-809,67,248,68,-827,117,-696,708,-46,-667,-708,-11,918,7,80,-86,-245,-70,26,-38,74,386,-493,-130,-988,-77,351,456,-782,69,216,22,-702,90,-678,729,-18,-681,-695,-9,927,6,59,-80,-241,-91,20,-43,94,417,-625,-140,-985,-91,378,478,-756,72,184,-27,-576,64,-661,747,8,-690,-685,-8,937,4,36,-77,-237,-110,14,-49,116,445,-744,-152,-983,-99,406,493,-734,75,154,-80,-449,40,-648,761,30,-695,-680,-8,945,2,17,-78,-233,-126,8,-55,143,474,-818,-166,-980,-101,433,499,-716,78,128,-132,-324,21,-639,769,47,-695,-678,-9,952,1,8,-82,-230,-138,5,-58,173,504,-852,-180,-978,-97,459,497,-704,80,107,-182,-204,6,-637,771,61,-692,-679,-10,958,-1,7,-92,-229,-147,3,-60,204,532,-882,-193,-976,-86,483,483,-700,80,91,-226,-98,-5,-641,767,72,-684,-685,-11,961,-2,6,-106,-226,-153,1,-61,234,554,-936,-206,-975,-63,502,455,-708,79,78,-260,-5,-11,-652,757,79,-672,-695,-13,961,-4,5,-121,-221,-156,-2,-61,264,572,-1025,-219,-974,-31,516,414,-725,75,67,-280,68,-12,-671,740,84,-658,-705,-14,958,-5,3,-128,-215,-159,-9,-62,294,582,-1137,-230,-972,1,526,361,-747,69,55,-284,107,-6,-696,715,85,-642,-715,-13,952,-5,-6,-120,-206,-159,-17,-61,322,583,-1229,-240,-968,38,530,298,-772,60,42,-271,113,5,-726,684,84,-624,-726,-10,943,-4,-19,-100,-198,-156,-24,-60,347,576,-1271,-249,-964,79,532,223,-796,51,26,-245,88,20,-758,648,77,-602,-742,-6,932,-5,-34,-70,-190,-150,-30,-58,371,559,-1280,-257,-957,124,526,138,-817,43,11,-209,45,40,-791,605,65,-572,-765,-3,920,-9,-47,-43,-184,-144,-35,-57,391,531,-1280,-265,-947,172,512,44,-833,36,2,-168,19,62,-824,557,47,-530,-797,-1,908,-11,-62,-26,-183,-140,-40,-55,407,494,-1280,-272,-935,223,490,-54,-841,29,0,-122,15,86,-856,502,22,-475,-833,2,896,-10,-79,-10,-188,-136,-43,-55,418,454,-1280,-275,-918,279,459,-148,-842,24,0,-75,12,107,-888,439,-7,-403,-871,6,886,-6,-90,19,-199,-133,-45,-57,423,412,-1280,-272,-896,345,421,-234,-839,20,0,-26,5,124,-917,368,-38,-315,-907,10,878,-2,-93,51,-212,-131,-47,-59,421,369,-1280,-265,-867,416,378,-312,-833,19,0,24,-2,136,-943,293,-70,-218,-934,11,873,1,-82,64,-224,-124,-47,-62,414,325,-1280,-253,-836,482,335,-381,-824,19,0,73,-12,143,-962,219,-100,-116,-950,12,872,4,-72,67,-233,-106,-46,-64,400,283,-1278,-238,-807,538,295,-438,-813,18,0,123,-34,146,-976,150,-129,-18,-954,14,873,6,-80,76,-239,-77,-45,-66,381,244,-1266,-219,-780,584,259,-483,-802,19,2,174,-75,144,-984,89,-156,74,-949,15,878,8,-93,86,-245,-44,-45,-67,357,207,-1222,-197,-756,623,225,-517,-792,19,9,223,-128,140,-988,38,-181,156,-937,16,887,9,-96,90,-249,-10,-41,-68,330,170,-1128,-174,-734,655,193,-544,-783,21,22,270,-193,137,-990,-3,-207,226,-919,14,897,10,-92,91,-251,20,-37,-69,299,130,-1002,-150,-714,683,162,-567,-775,24,39,314,-273,136,-989,-36,-234,281,-898,13,907,9,-84,90,-250,46,-32,-71,265,86,-872,-124,-695,708,133,-586,-766,29,56,353,-371,139,-988,-60,-264,322,-877,12,917,8,-71,87,-246,70,-26,-73,231,40,-749,-97,-676,730,105,-601,-758,35,75,388,-491,147,-985,-79,-298,351,-854,10,926,7,-51,83,-241,92,-19,-76,198,-9,-627,-69,-659,749,79,-611,-752,40,94,419,-625,160,-982,-92,-335,372,-832,9,935,5,-29,80,-235,111,-11,-79,166,-62,-502,-43,-644,763,57,-616,-750,46,117,449,-749,175,-978,-100,-373,387,-810,9,944,3,-11,81,-230,126,-4,-82,139,-116,-378,-22,-634,773,39,-617,-750,52,143,478,-836,192,-975,-104,-409,396,-791,9,951,1,-2,85,-227,139,0,-83,116,-168,-259,-3,-629,777,24,-612,-754,55,174,507,-883,207,-972,-103,-442,396,-776,10,957,0,-1,93,-225,147,2,-83,98,-215,-152,11,-632,774,11,-601,-762,56,206,533,-919,222,-969,-93,-470,384,-767,12,960,-2,0,107,-221,152,3,-81,83,-252,-56,21,-643,765,3,-586,-773,58,237,555,-974,235,-968,-71,-492,359,-768,13,959,-4,1,122,-215,155,5,-77,70,-275,20,26,-660,749,-2,-568,-784,59,268,570,-1061,246,-967,-42,-505,320,-779,14,956,-5,5,127,-208,158,12,-71,58,-281,61,26,-684,726,-3,-544,-797,60,297,578,-1164,255,-965,-8,-511,270,-795,12,950,-5,12,118,-198,158,20,-63,44,-269,71,19,-714,697,-1,-517,-810,60,324,578,-1242,263,-962,31,-511,208,-813,10,941,-3,23,99,-192,155,27,-55,28,-244,59,8,-746,662,5,-487,-825,58,347,569,-1274,267,-959,79,-507,134,-831,6,929,-4,33,72,-185,149,32,-48,12,-211,32,-8,-780,621,16,-452,-844,57,366,548,-1280,272,-952,131,-496,45,-845]},"vertical":{"id":"16_02","range":[169,333],"n":65,"frames":[0,884,15,5,15,-190,-6,-4,-78,16,81,0,-129,-952,276,-81,-913,-399,76,23,82,3,28,-944,329,98,-874,-476,1,863,19,22,19,-224,-6,-1,-80,17,73,-4,-140,-943,301,-78,-905,-417,73,26,74,-4,31,-932,361,92,-854,-512,2,839,24,34,22,-261,-4,1,-82,21,65,-11,-146,-932,333,-75,-892,-445,71,30,66,-14,34,-915,403,81,-826,-558,2,814,28,39,20,-296,1,1,-87,26,57,-27,-145,-920,365,-70,-871,-485,72,36,58,-28,37,-897,441,71,-794,-604,3,787,31,41,25,-323,10,2,-92,30,48,-84,-139,-910,391,-66,-843,-534,73,39,52,-76,39,-884,465,61,-766,-640,4,763,33,37,30,-337,15,2,-96,35,41,-100,-129,-908,399,-63,-812,-580,72,39,47,-86,41,-878,477,51,-743,-667,4,745,32,29,29,-335,19,5,-99,38,39,-116,-114,-912,394,-64,-779,-623,67,40,45,-93,42,-882,470,43,-725,-687,4,735,31,26,28,-321,20,3,-100,39,40,-126,-101,-919,381,-64,-743,-666,63,41,48,-108,39,-890,454,40,-706,-707,4,740,29,28,26,-303,23,1,-101,39,45,-125,-93,-928,361,-59,-712,-700,63,40,51,-109,34,-897,441,38,-683,-729,4,760,26,32,25,-280,24,-2,-101,36,52,-111,-88,-934,346,-51,-690,-722,62,38,57,-100,29,-902,430,38,-663,-748,4,795,22,32,23,-249,26,-4,-99,31,63,-90,-89,-940,328,-38,-685,-727,64,36,66,-87,26,-909,415,39,-657,-753,3,847,16,26,25,-199,25,-5,-96,31,76,-92,-93,-948,303,-26,-700,-713,67,39,76,-94,22,-922,386,36,-664,-747,2,893,8,14,22,-139,23,-10,-97,27,83,-135,-99,-959,265,-22,-733,-680,73,38,82,-150,16,-940,341,35,-685,-728,1,895,3,2,16,-97,21,-13,-102,3,77,-259,-101,-967,234,-35,-769,-638,85,8,73,-265,7,-953,302,42,-711,-702,0,896,1,-4,10,-83,20,-14,-104,0,70,-327,-101,-969,226,-43,-783,-620,91,2,66,-321,3,-957,289,47,-722,-690,-1,896,0,-10,4,-70,17,-16,-106,0,61,-386,-101,-970,223,-53,-796,-602,96,0,59,-360,-1,-960,281,52,-733,-678,-1,896,-2,-16,2,-58,13,-17,-107,0,54,-422,-101,-970,223,-61,-807,-587,99,0,53,-374,-3,-961,276,56,-742,-668,-1,896,-3,-22,1,-50,11,-17,-106,0,49,-429,-103,-969,227,-69,-816,-574,100,0,51,-369,-3,-962,273,58,-749,-660,-1,896,-4,-25,-1,-45,11,-17,-104,0,49,-430,-107,-967,233,-74,-821,-566,98,0,50,-366,-2,-962,273,59,-754,-655,-2,897,-4,-28,-3,-44,12,-16,-101,0,52,-439,-112,-964,240,-77,-825,-560,96,0,51,-372,1,-961,276,58,-756,-652,-2,897,-4,-31,-4,-45,11,-15,-97,0,57,-458,-118,-962,246,-78,-828,-556,93,0,53,-384,6,-959,282,55,-756,-652,-2,897,-3,-33,-5,-47,10,-14,-94,0,65,-481,-125,-960,251,-79,-830,-552,90,0,56,-394,12,-958,287,51,-756,-653,-3,897,-3,-34,-7,-50,7,-15,-90,0,74,-503,-132,-958,255,-80,-831,-551,88,0,59,-398,20,-957,288,48,-756,-653,-3,897,-3,-36,-8,-53,5,-15,-87,0,81,-521,-139,-956,259,-81,-831,-550,85,0,63,-400,29,-958,285,45,-755,-654,-3,898,-2,-40,-9,-56,1,-17,-85,0,87,-533,-145,-954,261,-83,-831,-550,82,0,65,-405,38,-958,282,41,-753,-656,-3,898,-2,-44,-7,-57,-1,-20,-85,0,91,-544,-151,-953,262,-85,-832,-549,79,0,68,-412,46,-958,282,37,-752,-658,-3,898,-2,-46,-4,-56,2,-20,-86,0,93,-550,-156,-953,261,-86,-832,-548,77,0,69,-415,53,-959,280,34,-752,-659,-3,898,-2,-47,-3,-54,8,-18,-87,0,95,-549,-162,-952,258,-88,-833,-546,75,0,69,-408,57,-959,276,33,-752,-658,-3,898,-3,-44,-1,-51,11,-16,-89,0,94,-540,-167,-953,254,-91,-834,-545,73,0,69,-392,60,-960,273,35,-753,-657,-3,899,-3,-40,1,-49,9,-16,-91,0,92,-526,-171,-953,249,-93,-834,-543,71,0,67,-379,62,-961,271,39,-754,-656,-3,899,-3,-34,3,-47,6,-16,-93,0,88,-508,-175,-954,244,-97,-835,-541,70,0,65,-370,64,-961,268,44,-756,-653,-3,899,-4,-28,4,-45,5,-16,-94,0,84,-486,-179,-955,236,-102,-836,-539,69,0,63,-363,64,-962,265,51,-758,-650,-3,899,-4,-24,4,-44,6,-15,-96,0,80,-460,-183,-957,226,-107,-838,-535,68,0,60,-353,64,-963,262,58,-761,-646,-3,899,-4,-21,3,-42,5,-13,-97,0,76,-434,-187,-958,215,-112,-839,-532,67,0,57,-338,64,-963,261,66,-764,-642,-3,900,-4,-19,1,-40,4,-12,-98,0,73,-413,-191,-960,206,-117,-840,-530,67,0,55,-322,63,-963,261,74,-766,-638,-3,900,-4,-19,-2,-38,2,-11,-99,0,68,-397,-196,-961,198,-122,-840,-529,66,0,52,-308,61,-963,261,82,-768,-635,-3,900,-4,-17,-5,-38,1,-10,-99,0,63,-382,-200,-961,189,-127,-839,-529,66,0,49,-300,60,-963,262,88,-770,-632,-3,900,-4,-15,-8,-38,0,-10,-99,0,58,-368,-204,-962,181,-132,-836,-533,66,0,46,-297,60,-963,264,94,-771,-630,-3,900,-4,-12,-10,-39,-3,-10,-99,0,54,-357,-209,-962,175,-134,-833,-537,66,0,44,-293,61,-962,266,99,-772,-628,-3,901,-4,-8,-10,-38,-6,-10,-99,0,50,-350,-214,-962,169,-136,-828,-543,65,0,43,-287,63,-961,268,104,-772,-627,-3,901,-5,-6,-11,-37,-9,-8,-99,0,46,-347,-219,-962,164,-139,-822,-552,65,0,42,-284,66,-960,271,108,-772,-627,-3,901,-5,-4,-12,-35,-13,-6,-100,0,43,-347,-224,-961,161,-141,-814,-563,64,0,42,-285,69,-959,275,110,-770,-629,-3,901,-5,-1,-12,-34,-13,-4,-100,0,39,-350,-228,-961,158,-143,-805,-576,62,0,42,-290,72,-958,279,111,-766,-633,-3,901,-5,3,-12,-34,-11,-1,-101,0,37,-357,-233,-960,156,-144,-794,-590,61,0,44,-301,76,-956,282,111,-763,-637,-3,902,-5,7,-12,-32,-10,1,-102,0,35,-366,-237,-959,152,-144,-783,-604,59,0,47,-318,80,-956,283,110,-759,-642,-3,902,-6,10,-13,-29,-11,1,-103,0,34,-380,-241,-959,147,-144,-772,-619,57,0,50,-338,85,-955,283,109,-755,-647,-3,902,-6,15,-15,-25,-13,1,-104,0,36,-394,-244,-959,143,-144,-760,-634,55,0,55,-355,90,-955,281,108,-751,-652,-3,902,-7,19,-17,-20,-15,2,-105,0,40,-390,-248,-959,137,-144,-747,-649,53,0,62,-352,95,-955,281,107,-746,-657,-4,902,-8,23,-18,-14,-15,3,-107,0,47,-350,-252,-959,130,-144,-734,-663,51,0,73,-316,101,-955,280,106,-741,-663,-4,903,-8,27,-19,-9,-15,2,-107,1,66,-231,-258,-959,116,-143,-714,-685,48,2,93,-211,111,-955,275,106,-735,-670,-3,905,-7,34,-18,-18,-12,1,-102,12,79,-66,-262,-961,84,-140,-685,-715,42,19,110,-78,119,-960,254,110,-730,-674,-3,891,-5,35,-28,-36,-8,4,-94,22,72,-15,-245,-968,55,-154,-673,-723,27,31,103,-24,106,-970,220,133,-747,-651,-2,866,-4,23,-19,-41,-8,7,-92,17,68,-8,-202,-978,45,-187,-698,-691,15,31,94,-50,74,-979,190,172,-793,-583,-3,852,-5,6,-26,-33,-8,6,-90,12,71,-1,-154,-987,47,-212,-740,-638,13,28,91,-25,37,-985,167,203,-836,-508,-3,851,-7,1,-25,-22,-8,7,-91,12,69,1,-121,-991,49,-213,-788,-577,14,22,93,-9,13,-989,147,209,-872,-442,-2,859,-8,-12,-14,-11,-11,9,-94,13,69,2,-98,-993,63,-205,-831,-517,13,21,92,-6,-1,-989,151,204,-897,-392,-2,874,-9,-30,-15,-1,-14,14,-95,14,72,3,-78,-991,106,-197,-863,-465,14,22,95,-2,-14,-985,173,202,-911,-358,-1,891,-10,-32,-18,5,-21,16,-97,16,71,2,-66,-986,155,-183,-889,-419,16,21,96,2,-18,-978,206,197,-919,-341,-1,904,-11,-33,-20,10,-27,17,-97,15,72,1,-56,-978,202,-176,-908,-379,18,19,96,5,-20,-971,237,196,-927,-319,-1,907,-11,-33,-20,13,-26,20,-97,7,73,0,-48,-968,244,-176,-922,-346,19,9,99,8,-21,-963,270,200,-930,-307,-1,907,-11,-36,-22,14,-27,22,-97,1,74,-1,-45,-960,278,-178,-931,-318,20,1,100,9,-18,-953,301,208,-930,-302,-1,907,-11,-33,-24,14,-24,23,-98,0,76,1,-48,-952,302,-181,-937,-297,19,0,103,11,-9,-944,330,216,-929,-301,0,907,-10,-38,-19,7,-20,23,-98,0,75,2,-53,-947,316,-187,-941,-282,19,0,101,13,5,-937,350,220,-927,-304,0,907,-9,-37,-17,0,-18,22,-100,0,74,3,-59,-944,324,-196,-943,-269,19,0,98,14,21,-933,359,224,-927,-301,0,907,-8,-39,-22,-10,-19,19,-101,0,72,4,-65,-944,323,-207,-943,-259,19,0,95,15,35,-933,357,234,-926,-296]},"leap":{"id":"16_10","range":[235,390],"n":65,"frames":[0,840,85,-32,14,-976,-103,-15,-89,12,28,9,-223,17,974,-198,-871,448,93,16,33,14,43,93,994,190,-938,285,-1,826,85,-23,17,-1021,-102,-16,-87,13,33,7,-203,92,975,-179,-840,511,91,17,35,10,25,172,985,196,-905,376,-2,810,85,-26,7,-1055,-104,-23,-86,12,40,5,-180,114,977,-169,-830,532,89,18,40,5,10,194,981,200,-883,424,-3,795,85,-23,2,-1074,-103,-33,-86,13,52,2,-160,74,984,-167,-846,507,89,22,50,-3,-7,141,989,210,-878,430,-4,779,85,-20,3,-1078,-100,-37,-86,13,67,-4,-150,-39,986,-169,-878,447,89,28,64,-15,-19,16,998,217,-887,408,-5,769,85,-16,6,-1061,-90,-41,-88,17,86,-11,-152,-231,956,-173,-918,353,89,37,81,-73,-15,-196,976,216,-904,369,-5,763,85,-12,-1,-1020,-74,-41,-94,23,109,-46,-159,-488,849,-180,-958,209,89,46,105,-125,14,-450,885,210,-942,253,-6,760,85,-8,-6,-963,-64,-46,-100,30,135,-99,-160,-722,663,-157,-972,-81,89,52,131,-152,54,-683,719,208,-967,-10,-6,759,85,-2,1,-900,-56,-48,-104,36,157,-132,-178,-893,391,-52,-849,-492,89,53,157,-164,123,-856,487,165,-868,-430,-5,766,83,12,-3,-831,-41,-43,-108,43,181,-171,-218,-964,27,117,-521,-821,89,53,187,-173,232,-946,182,67,-562,-801,-5,782,78,23,-5,-761,-28,-32,-113,51,211,-212,-286,-881,-342,306,-86,-929,88,58,223,-200,369,-909,-133,-67,-137,-970,-6,811,70,38,-7,-685,-17,-27,-117,61,260,-265,-374,-664,-631,463,300,-819,90,67,274,-240,527,-742,-392,-227,246,-931,-6,872,61,20,0,-595,-11,-29,-121,99,320,-341,-477,-392,-779,569,537,-614,95,102,336,-297,671,-487,-546,-386,458,-796,-7,895,50,-1,3,-491,4,-38,-125,104,374,-446,-599,-160,-775,626,604,-491,102,109,393,-382,770,-256,-576,-499,484,-717,-8,896,43,-16,5,-421,14,-40,-128,96,400,-534,-669,-38,-734,649,599,-469,110,102,421,-463,800,-154,-576,-537,471,-699,-8,896,34,-38,9,-347,11,-36,-133,88,417,-654,-721,64,-684,656,582,-480,120,98,440,-578,804,-81,-587,-557,463,-690,-8,896,25,-67,14,-273,0,-29,-138,82,426,-788,-754,129,-642,637,574,-513,128,96,452,-706,786,-36,-616,-557,464,-689,-8,896,17,-97,19,-205,-8,-19,-140,83,431,-892,-771,147,-619,590,586,-553,130,102,461,-814,748,-16,-661,-538,476,-695,-8,896,10,-122,20,-148,-15,-10,-139,90,437,-944,-778,119,-615,523,614,-588,126,116,472,-900,696,-21,-715,-505,498,-704,-8,897,4,-138,13,-104,-24,-7,-135,103,440,-994,-777,53,-624,448,645,-616,115,137,481,-981,635,-50,-768,-464,523,-714,-8,897,0,-141,-2,-71,-29,-9,-131,117,440,-1073,-768,-42,-634,371,667,-643,102,162,484,-1067,568,-103,-813,-418,538,-731,-8,897,-3,-130,-21,-47,-30,-13,-127,134,434,-1155,-750,-157,-635,296,670,-677,86,189,477,-1151,497,-177,-845,-372,531,-760,-8,897,-6,-111,-35,-30,-26,-16,-123,152,422,-1221,-719,-278,-629,227,643,-727,71,215,462,-1219,426,-264,-860,-330,494,-801,-8,897,-7,-91,-36,-17,-10,-14,-120,170,406,-1263,-676,-392,-616,164,579,-792,55,237,441,-1261,359,-359,-857,-299,423,-851,-8,898,-9,-73,-28,-6,10,-10,-119,186,385,-1277,-627,-496,-595,109,479,-863,40,254,417,-1276,299,-453,-836,-278,316,-901,-7,898,-10,-54,-15,2,24,-10,-118,198,359,-1269,-577,-586,-564,65,346,-927,26,264,387,-1270,243,-544,-798,-262,177,-941,-7,898,-10,-37,-4,3,32,-13,-117,203,329,-1239,-527,-662,-527,32,195,-973,14,267,353,-1247,191,-631,-747,-248,18,-960,-7,898,-9,-25,1,-3,38,-17,-116,202,297,-1185,-481,-729,-481,6,39,-992,7,263,315,-1209,142,-712,-682,-234,-147,-953,-7,898,-8,-19,-2,-14,44,-15,-115,196,262,-1119,-438,-788,-427,-20,-114,-986,2,253,275,-1161,93,-782,-611,-212,-309,-918,-7,899,-6,-18,-10,-29,50,-11,-114,184,225,-1048,-393,-840,-366,-52,-259,-957,1,238,233,-1106,46,-841,-532,-181,-459,-861,-8,899,-3,-18,-18,-46,54,-12,-115,168,186,-969,-347,-884,-307,-94,-394,-906,3,218,190,-1035,1,-892,-443,-141,-587,-789,-8,899,-1,-12,-25,-62,59,-18,-116,149,147,-884,-303,-917,-251,-145,-517,-835,6,196,147,-947,-39,-933,-346,-95,-691,-709,-9,899,0,-2,-29,-76,66,-26,-118,128,107,-788,-264,-943,-196,-197,-625,-746,12,173,104,-849,-71,-963,-246,-55,-774,-624,-9,899,2,10,-28,-86,67,-35,-119,108,66,-683,-234,-961,-138,-243,-716,-644,19,149,61,-750,-91,-982,-151,-20,-839,-537,-10,900,2,25,-24,-91,61,-46,-121,89,25,-580,-216,-972,-76,-285,-788,-535,26,125,17,-652,-103,-990,-61,12,-891,-446,-10,900,2,40,-22,-90,51,-55,-123,70,-15,-482,-209,-977,-10,-321,-841,-426,35,101,-25,-558,-111,-991,31,44,-931,-354,-10,900,2,52,-23,-86,41,-61,-126,53,-54,-388,-211,-974,57,-352,-875,-324,46,79,-66,-469,-112,-983,129,75,-959,-265,-11,900,1,60,-24,-79,30,-65,-130,38,-93,-300,-220,-966,127,-379,-893,-232,56,60,-106,-379,-105,-966,224,101,-976,-181,-11,900,-1,65,-23,-67,22,-66,-135,25,-129,-228,-233,-950,199,-404,-900,-150,67,44,-143,-291,-89,-943,312,119,-986,-99,-11,901,-3,69,-23,-48,19,-64,-140,16,-163,-173,-248,-929,269,-428,-899,-79,76,32,-177,-213,-68,-912,398,133,-990,-28,-12,901,-6,71,-23,-22,23,-61,-146,10,-194,-128,-262,-902,338,-453,-890,-24,85,23,-206,-149,-44,-871,483,144,-989,25,-12,901,-10,74,-25,9,28,-57,-151,8,-221,-95,-274,-869,408,-479,-877,15,92,16,-229,-100,-18,-823,562,154,-986,65,-12,901,-15,78,-26,46,33,-51,-155,8,-244,-67,-284,-829,477,-505,-862,40,98,12,-248,-57,11,-772,632,162,-982,96,-13,902,-20,78,-26,86,36,-41,-158,10,-262,-48,-293,-785,542,-532,-845,52,102,8,-261,-39,40,-719,691,174,-978,117,-13,902,-26,76,-21,127,39,-30,-160,12,-275,-57,-299,-740,601,-562,-825,55,104,6,-269,-60,69,-671,737,197,-971,132,-13,902,-31,69,-18,169,41,-20,-160,13,-280,-83,-296,-697,652,-593,-803,52,102,3,-271,-98,94,-636,765,235,-961,143,-13,902,-36,55,-15,210,44,-10,-160,12,-277,-114,-282,-661,694,-625,-778,50,97,2,-267,-144,114,-614,780,287,-945,149,-12,902,-39,34,3,251,49,-1,-162,11,-268,-154,-254,-642,722,-655,-754,49,89,1,-254,-187,125,-606,786,347,-925,145,-10,903,-40,11,24,289,51,10,-165,12,-253,-166,-219,-644,732,-676,-735,58,78,4,-230,-168,130,-617,776,401,-905,135,-10,902,-40,-3,32,323,47,23,-167,18,-226,-104,-180,-669,721,-678,-730,79,66,13,-190,-70,132,-654,744,446,-886,124,-10,888,-40,-11,24,352,38,34,-165,22,-187,-21,-146,-721,675,-633,-765,99,53,19,-145,-1,134,-723,674,460,-881,108,-10,862,-40,-11,8,371,22,44,-164,18,-154,-7,-130,-798,582,-539,-833,99,41,14,-111,7,143,-814,553,431,-898,84,-9,842,-40,-15,-1,392,-1,52,-166,15,-124,-3,-122,-891,417,-426,-898,80,32,13,-82,5,141,-911,360,384,-921,44,-8,830,-40,-25,-8,419,-20,62,-169,11,-95,4,-79,-964,227,-345,-934,8,28,15,-56,0,95,-977,154,344,-930,-70,-7,825,-40,-13,-15,433,-26,75,-169,8,-72,7,1,-992,95,-309,-919,-193,26,17,-34,-5,16,-997,14,304,-888,-301,-7,825,-40,8,-15,434,-18,88,-168,10,-56,4,60,-997,2,-288,-847,-425,24,20,-19,-9,-39,-996,-68,233,-776,-560,-5,829,-40,14,-3,433,1,100,-169,14,-44,-2,79,-995,-57,-263,-727,-621,22,25,-7,-20,-46,-991,-125,120,-615,-763,-4,838,-40,9,18,431,22,111,-171,20,-34,-13,64,-992,-104,-241,-604,-754,19,31,4,-56,-18,-983,-176,-3,-432,-891,-2,850,-40,18,32,424,40,118,-172,28,-28,-50,24,-990,-138,-232,-488,-837,19,36,11,-87,31,-972,-227,-114,-250,-954,-2,863,-40,34,38,413,57,122,-174,36,-24,-94,-32,-988,-148,-233,-381,-893,20,40,17,-100,80,-959,-270,-202,-89,-971,-1,879,-40,53,49,399,75,125,-175,44,-21,-124,-92,-985,-138,-244,-289,-924,22,43,24,-110,117,-946,-301,-254,43,-964,0,894,-40,71,51,378,93,128,-176,50,-20,-149,-147,-982,-117,-268,-217,-938,25,45,29,-117,144,-937,-318,-268,137,-953,0,905,-40,85,41,359,108,134,-175,51,-18,-168,-195,-976,-88,-305,-164,-938,30,42,34,-124,165,-933,-320,-253,187,-949,0,907,-40,95,33,339,117,134,-174,44,-15,-189,-233,-971,-53,-349,-130,-928,36,31,38,-129,182,-934,-306,-219,196,-956,0,907,-40,102,30,317,119,129,-173,34,-11,-208,-263,-964,-11,-395,-118,-911,42,19,42,-134,193,-938,-287,-181,177,-967]}}

// Character-space samples in millimetres, milliradians and scaled unit directions.
// Reuse pose buffers across simulation substeps. Clips never have to load mid-game.
const stridePose61=new Float32Array(28),flightPose61=new Float32Array(28)
const armAxis61=V(),armLocal61=new T.Quaternion(),chestWorld61=new T.Quaternion()
const upperPose61=new T.Euler(0,0,0,'YXZ'),ride61=[{},{}]
function motion61(out,a,b,blend,t,loop){
 const n=a.n,u=clamp(t)*(loop?n:n-1),i=floor(u),j=i+1<n?i+1:loop?0:i,f=u-i
 const x=a.frames,y=b.frames
 for(let k=0;k<28;k++){
  const l=i*28+k,r=j*28+k
  out[k]=.001*lerp(lerp(x[l],x[r],f),lerp(y[l],y[r],f),blend)
 }
}
function capturedArm61(limb,k,pose,stride,run,jump,reverse){
 // Match measured segment directions in torso space. Bone lengths come from the player's rig.
 const {arm,elbow,s}=limb,w=pose
 const pitch=lerp((w[k+6]-.006)*lerp(2.14,1,run)*reverse,w[k+6],jump)
 armAxis61.set(lerp(s*.142,s*clamp(w[k+4]*s+.058,.116,.52),stride),
             lerp(-.982,w[k+5],stride),lerp(.10,pitch,stride)).normalize().applyQuaternion(leadChestInverse)
 arm.quaternion.setFromUnitVectors(leadDown,armAxis61)
 armLocal61.copy(arm.quaternion).invert()
 const forward=lerp(-.195+(w[k+9]+.34)*1.36,w[k+9],max(jump,run))
 armAxis61.set(lerp(-s*.034,clamp(w[k+7]*.8,-.53,.53),stride),
             lerp(-.991,w[k+8],stride),lerp(-.135,forward,stride)).normalize()
 armAxis61.applyQuaternion(leadChestInverse).applyQuaternion(armLocal61)
 elbow.quaternion.setFromUnitVectors(leadDown,armAxis61)
}
function animateLeadHuman(h,dt){
 let g=h.leadGait
 if(!g||!dt||hypot(g.x-h.x,g.z-h.z)>1.85||abs(wrap(h.a-g.a))>1.45)g=h.leadGait=leadReset(h)
 const vx=dt?(h.x-g.x)/dt:0,vz=dt?(h.z-g.z)/dt:0,va=dt?wrap(h.a-g.a)/dt:0
 g.x=h.x;g.z=h.z;g.a=h.a
 const speed=hypot(vx,vz),ca=cos(h.a),sa=sin(h.a),support=h.ground6??supportY(h)
 const air=h.y>support+.027||h.vy>.18
 const prep=h.jumpPrep6>0?clamp(1-h.jumpPrep6/.135):0
 const combat=armed(),duck=combat?aim.crouch:0
 g.turn=damp(g.turn,clamp(va,-5,5),13,dt)
 g.vx=damp(g.vx,vx,22,dt);g.vz=damp(g.vz,vz,22,dt)
 const move=hypot(g.vx,g.vz),turn=clamp(g.turn/3.5,-1,1)
 const f=(g.vx*sa-g.vz*ca)/max(.01,move),side=(g.vx*ca+g.vz*sa)/max(.01,move)
 const run=leadSmooth((move-1.83)/2.16)*(1-duck)
 const pivot=leadSmooth((abs(g.turn)-.13)/1.5)*(1-leadSmooth(move/.75))
 const turning=abs(turn)*.08,reverse=f<-.25?-1:1
 const active=clamp(move/.94+turning)
 g.amount=damp(g.amount,active,active>g.amount?18:14,dt)
 const stride=lerp(1.47,3.04,run)*(1-.22*duck)*(1-.13*abs(side))*(f<-.25?.87:1)
 const cadence=min(1.97,max(speed/stride,abs(g.turn)*.27))
 if(!air&&!prep)g.phase=(g.phase+dt*cadence)%1
 const pose=stridePose61,jpose=flightPose61
 if((prep||air)&&!g.takingOff){
  g.takingOff=true;g.jumpRun=leadSmooth(move/2.1);g.lead=g.phase<.5?1:-1;g.from=g.phase
 }
 if(air&&!g.air)g.airTime=0
 if(!air&&g.air){
  g.landing=1;g.takingOff=false
  if(move>.5)g.phase=g.lead<0?.006:.506
 }
 g.airTime=air?g.airTime+dt:0;g.air=+air
 g.airBlend=damp(g.airBlend,+air,23,dt)
 g.landing=air||prep?0:max(0,g.landing-dt/.32)
 const landing=g.landing,travel=g.jumpRun||0
 const flight=clamp(.5-h.vy/12.7)
 if(air&&travel>0){
  const dest=g.lead<0?1:.5
  g.phase=lerp(g.from,dest,leadSmooth(flight))%1
 }
 motion61(pose,captures61.walk,captures61.run,run,g.phase,true)
 const jump=air?1:prep?leadSmooth(prep*1.35):leadSmooth(landing*1.55)
 const contact=air?0:prep?leadSmooth(prep):landing
 if(jump>0){
  // Use the simulated ascent and fall for timing so a curb or roof can shorten the flight.
  const t=prep?.2*prep:air?.2+.56*flight:1-.24*landing
  motion61(jpose,captures61.vertical,captures61.leap,.29+.58*travel,t,false)
  for(let i=0;i<28;i++){
   const arm=i>=12&&i<18||i>=22
   const keep=travel*(arm?.58:i>=8?.4:0)*(air||prep?1:landing)
   pose[i]=lerp(pose[i],jpose[i],jump*(1-keep))
  }
 }
 const breath=sin(elapsed*2.21),idle=(1-g.amount)*(1-jump)*sin(elapsed*1.13)
 const step=g.amount,amount=max(step,jump)
 h.stepSpeed=move;h.air=g.airBlend;h.phase=g.phase*TAU;h.posePending=false;h.poseGesture=0
 const hipX=pose[0]*amount+.008*idle+.027*turn+.024*side*step
 const hipZ=pose[2]*amount+.05*duck
 let hipY=lerp(.925,pose[1]-.009*run,amount)-.318*duck
 const hipYaw=pose[3]*amount*1.14+.26*side*step+.087*turn
 const roll=pose[4]*amount*.53-.027*turn
 const lean=clamp(pose[5],-.58,.08)*amount-.16*jump*travel-.12*landing-.24*duck+(1-amount)*(-.038+.009*breath)
 h.g.rotation.set(0,0,0);h.hips.position.set(0,.942,0)
 h.hips.rotation.set(-.04*run+.065*duck,hipYaw,roll,'YXZ')
 leadInverseHips.copy(h.hips.quaternion).invert()
 const shoulder=pose[6]*amount*(combat?.34:1.1)-.092*turn
 upperPose61.set(lean,shoulder,pose[7]*amount*.7-.07*turn*run-.026*side*step)
 chestWorld61.setFromEuler(upperPose61)
 h.chest.quaternion.copy(leadInverseHips).multiply(chestWorld61)
 leadChestInverse.copy(chestWorld61).invert()
 h.head.rotation.set(-lean*.72+.009*breath+(combat?aim.pitch*.19:0),-shoulder*.81-.137*turn,.017*idle)
 h.head.position.y=.54;h.eyes.scale.y=1-.92*clamp(1-abs(elapsed%3.71-2.37)/.097)
 h.mouth.position.y=.042;h.mouth.scale.x=1
 const groundStep=step*(1-jump),footScale=stride/lerp(1.291,2.681,run)
 for(let i=0;i<2;i++){
  const limb=h.limbs[i],s=limb.s,k=8+10*i,p=g.feet[i],target=ride61[i],phase=(g.phase+.5*i)%1
  const across=s*max(.056,pose[k]*s+.021+.044*duck)
  let z=pose[k+2]*lerp(footScale,1,jump)
  const swing=leadSmooth(g.airTime/.175)*(1-leadSmooth((flight-.6)/.46))*travel
  if(air)z+=s===g.lead?-.35*swing:.23*swing
  let x=lerp(s*(.11+.039*duck),across,amount)-z*side*groundStep*.75
  z*=lerp(1,f,1-jump)*amount
  let pitch=pose[k+3]*amount*(1-.49*duck)
  const sweep=sin(PI*clamp((phase-.49)/.51))*pivot*(1-jump)
  z-=s*.079*turn*sweep
  const toe=clamp(s*.082+side*groundStep*.34+.08*turn,-.55,.55)
  const stance=lerp(.535,.196,run)
  // Roll onto the ball of the supporting foot while the heel clears the pavement.
  const rollOff=leadSmooth((phase-.373)/.158)*(1-leadSmooth((phase-.537)/.119))*groundStep*(1-run)*(1-duck)*max(0,f)
  pitch=min(pitch,-.51*rollOff)
  const planted=!air&&phase<stance&&(groundStep>.44&&speed>.35||pivot>.4)&&!prep&&jump<.36
  if(planted&&!p.locked){
   p.x=h.x+ca*x-sa*z;p.z=h.z+sa*x+ca*z;p.a=h.a
  }
  if(planted){
   const dx=p.x-h.x,dz=p.z-h.z
   p.cx=clamp(dx*ca+dz*sa-x,-.09,.09);p.cz=clamp(dz*ca-dx*sa-z,-.085,.064)
  }else{
   p.cx=damp(p.cx||0,0,24,dt);p.cz=damp(p.cz||0,0,24,dt)
  }
  p.locked=planted;p.phase=phase
  x+=p.cx;z+=p.cz-.046*rollOff
  if(!air&&abs(z)>.342){
   const reach=abs(z)-.342
   z=Math.sign(z)*(.342+.068*Math.tanh(reach/.068))
   if(z>0)pitch=min(pitch,-.52*leadSmooth((z-.315)/.101))
  }
  const px=h.x+ca*x-sa*z,pz=h.z+sa*x+ca*z
  const curb=air||support>.35?0:clamp((px<273&&roadDist(px,pz)>9?.134:0)+max(support,rampY(px,pz))-h.root.position.y,-.14,.14)
  const rollHeight=max(.188*-sin(pitch),.081*sin(pitch),0)
  const lift=pose[k+1]*amount*(1-.38*duck)+.072*sweep+(air&&s===g.lead?.116*swing:0)
  // Let the advancing heel finish its arc before weight transfers to that foot.
  const heelClear=leadSmooth((phase-.724)/.122)*(1-leadSmooth((phase-.87)/.123))
  const clearance=.042*heelClear*groundStep*(1-run)+.014*sweep
  const y=.097+curb+max(lift,rollHeight*(air?.44:1))+clearance
  target.x=x;target.z=z;target.y=y;target.pitch=pitch;p.yawLock=planted?clamp(wrap(h.a-p.a),-.44,.44):damp(p.yawLock||0,0,16,dt)
  target.yaw=toe+p.yawLock-.23*turn*sweep
  if(!air&&y<.245){
   const dx=x-hipX-.096*s*cos(hipYaw),dz=z-hipZ+.096*s*sin(hipYaw)
   hipY=min(hipY,y+sqrt(max(.41,.838**2-dx*dx-dz*dz))-.096*s*sin(roll))
  }
 }
 if(!air&&jump<.04)hipY=max(hipY,lerp(.879,.839,run)-.318*duck)
 h.g.position.set(hipX,hipY-.942,hipZ)
 if(combat)leadWeaponMount(h,g,duck,contact,clamp((hipY+.318*duck-.9)*9,-1,1))
 else g.weapon.blend=0
 for(let i=0;i<2;i++){
  const limb=h.limbs[i],p=ride61[i]
  leadLegIK(h,limb,p.x,p.y,p.z,p.yaw,p.pitch)
  capturedArm61(limb,8+i*10,pose,amount,run,jump,reverse)
  if(combat)leadWeaponGrip(limb,g.weapon)
 }
}

// Local-only input. Do not log, persist or send the field value.
let quietLeft62=0,quietTick62=0,lookupSession62=0
function quietClock62(now=performance.now()){
 if(quietLeft62<=0)return
 if(mode==='play'){
  quietLeft62=max(0,quietLeft62-max(0,now-quietTick62))
  if(!quietLeft62)toast('通缉机制已恢复',1.65)
 }
 quietTick62=now
}
async function verifyLookup62(value){
 const utf8=new TextEncoder()
 const material=await crypto.subtle.importKey('raw',utf8.encode(value.trim().normalize('NFC')),'PBKDF2',false,['deriveBits'])
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:utf8.encode('9fcfa00d51e3f99e3d59f478f8bf8f16'),iterations:600000},material,256)
 return Array.from(new Uint8Array(bits),n=>n.toString(16).padStart(2,'0')).join('')==='769e2cb11a010bb1d138ecdbc16e3fdb65c1847330c8451de4845b0ad2e31b90'
}
function lookup62(){
 const id=++lookupSession62
 screen('lookup62')
 panel.className='lookup62'
 panel.innerHTML='<div class="lookupBar"><span>湾岸搜索</span><button type="button" id="lookupExit">关闭　Esc</button></div><div class="lookupRow"><input id="lookupField" type="text" autocomplete="off" spellcheck="false" autocorrect="off" autocapitalize="none" aria-label="搜索内容" maxlength="96" placeholder="输入搜索内容" enterkeyhint="search"><button type="button" id="lookupGo">搜索</button></div><div id="lookupHint" role="status">按 Enter 搜索</div>'
 const field=$('lookupField'),go=$('lookupGo'),hint=$('lookupHint')
 const close=()=>{
  if(id!==lookupSession62||mode!=='lookup62')return
  lookupSession62++;field.value='';field.blur();panel.onkeydown=null;panel.replaceChildren();screen('play')
 }
 const submit=async()=>{
  if(go.disabled||!field.value.trim()||mode!=='lookup62')return
  go.disabled=field.readOnly=true;hint.textContent='正在搜索…'
  let ok=false,failed=false
  try{ok=await verifyLookup62(field.value)}catch{failed=true}
  field.value=''
  if(id!==lookupSession62||mode!=='lookup62')return
  if(!ok){
   go.disabled=field.readOnly=false
   hint.textContent=failed?'请使用支持安全连接的浏览器':'没有找到结果'
   field.focus();return
  }
  quietTick62=performance.now();quietLeft62=180000
  clearHeat(true);pendingAlarm=null;alarmCooldown=0
  close();tone(710,.12);toast('已解除通缉　·　3 分钟内不会被通缉',2.1)
 }
 go.onclick=submit;$('lookupExit').onclick=close
 field.focus({preventScroll:true})
 field.oninput=()=>{hint.textContent='按 Enter 搜索'}
 panel.onkeydown=e=>{
  e.stopPropagation()
  if(e.isComposing||e.keyCode===229)return
  if(e.key==='Enter'&&e.target===field){e.preventDefault();if(!e.repeat)submit()}
  if(e.key==='Escape'){e.preventDefault();close()}
 }
}
addEventListener('keydown',e=>{
 if(mode==='lookup62'){
  // Let the IME and local controls receive the key, but never gameplay listeners.
  if(!panel.contains(e.target)){e.stopImmediatePropagation();if(e.key==='Escape'&&!e.isComposing)$('lookupExit').click()}
  return
 }
 if(mode==='play'&&e.code==='Backquote'&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&!e.isComposing){
  e.preventDefault();e.stopImmediatePropagation()
  if(!e.repeat)lookup62()
 }
},true)


let ac,mixOut,motor,motorGain,beat=0,nextBeat=0
const stations=['电台关闭','Ocean FM 98.6','Velvet 103.5']
function initSound(){
 if(ac)return
 try{
 ac=new AudioContext();mixOut=ac.createGain();mixOut.gain.value=.22;mixOut.connect(ac.destination)
 motor=ac.createOscillator();motor.type='sawtooth';motorGain=ac.createGain();motorGain.gain.value=0
 let filter=ac.createBiquadFilter();filter.frequency.value=290;motor.connect(filter);filter.connect(motorGain);motorGain.connect(mixOut);motor.start()
 }catch{}
}
function tone(f,d,v=.18,type='sine',delay=0){
 if(!ac||!data.sound)return
 let o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay
 o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.014);g.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.connect(g);g.connect(mixOut);o.start(t);o.stop(t+d+.02)
}
function fanfare(){[440,554,660,880].forEach((f,i)=>tone(f,.38,.28,'triangle',i*.086))}
function audio(){
 if(!ac)return
 let t=ac.currentTime,active=mode==='play'&&data.sound
 mixOut.gain.setTargetAtTime(active?.29:0,t,.045)
 if(!active)return
 let s=abs(vessel?.v||car?.v||0)
 motorGain.gain.setTargetAtTime(vessel?.07+s*.002:car&&car.hp>0?.095+s*.0019:0,t,.06)
 motor.frequency.setTargetAtTime(42+s*1.54+s%13*3.45+sin(t*24)*1.4+(boostOn?33:0),t,.056)
 if(t>nextBeat){
 nextBeat=t+(data.radio===2?.19:.144)
 if(heat&&beat%4===0)tone(beat%8===0?525:684,.62,.086)
 if(car&&data.radio){
 let b=beat%16,n=(data.radio===1?[0,-4,3,-2]:[-2,1,-4,3])[floor(beat/16)%4]
 let hz=j=>110*2**((n+j)/12)
 if(b%4===0){tone(hz(-12),.41,.42,'triangle');tone(57,.17,.34)}
 if(b%4===2)tone(hz(pick([7,12,19])),.24,.094,'triangle')
 if(b===0||b===7)for(let j of [0,7,15,22])tone(hz(j),.92,.056)
 if(b%8===4)tone(156,.12,.14,'triangle')
 }beat++
 }}
function start(){initSound();if(data.booked)return beginSentence(true);screen('play');showHelp=12;camYaw=player.a;orbit=0;tilt=.21;follow(.1)}
bind({start,guide:help})
addEventListener('keydown',e=>{
 if(mode==='lookup62')return
 const k=e.code;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(k))e.preventDefault()
 if(e.repeat)return
 if(sentence){if(mode==='prison'&&/^Digit[12]$/.test(k))chooseRelease(+k.slice(-1)-1);return}
 if(mode==='lens'){lensKey(k);return}
 if(mode==='magic6'){if(k==='Escape'||k==='KeyE')screen('play');return}
 if(!race&&phoneKey6(k)){e.preventDefault();return}
 if(mode==='play'&&!race&&!aim.dial){
  if(k==='Digit8'||k==='Digit9'){magicPower6(k);return}
  if(k==='KeyU'){toggleCover6();return}
  if(k==='KeyE'&&useVenue63())return
  if(k==='KeyR'&&fireTool===7){fireIgniteNearby();return}
  if(k==='KeyK'&&fireTool){keys.KeyK=true;fireUse();return}
  if(k==='Digit0'&&fireTool){fireCancel();return}
  if((k==='Digit6'||k==='Digit7')&&fireKey(k)){cover6=null;return}
 }
 if(mode==='play'&&launchKey(k))return
 if(race){
 if(mode==='results'){if(k==='Enter')gridStart();else if(k==='Escape'||k==='KeyY')stopRace();return}
 if(k==='KeyY'){stopRace();return}
 if(k==='KeyF'&&mode==='play'){stopRace(true);exitEnter();return}
 if(!['Escape','KeyW','KeyS','KeyA','KeyD','KeyC','KeyB','KeyT','ShiftLeft','ShiftRight','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))return
 }
 if(!race&&combatKey(k))return
 if(k==='KeyN'&&mode==='play'&&!race){callGarage();return}
 if(k==='KeyY'){raceMenu();return}
 if(k==='KeyL'){album();return}
 if(k==='Escape'){if(mode==='play')pause();else if(mode==='pause')screen('play');else if(mode!=='menu')back();return}
 if(['hospital','failed'].includes(mode)&&k==='KeyR'&&$('retry')){$('retry').click();return}
 if(mode==='hospital'&&k==='Enter'){back();return}
 if(mode==='talk'){if(k==='Digit1'||k==='Enter')$('agree').click();if(k==='Digit2')$('chat').click();return}
 if(k==='KeyH'){if(mode==='help')back();else if(['menu','play','pause'].includes(mode))help();return}
 if(k==='KeyP'){marketKey();return}
 if(k==='KeyV'){if(mode==='ops'){districtsPanel();return}if(mode==='districts')back();else if(mode==='play'||mode==='pause')districtsPanel();return}
 if(k==='KeyJ'){if(mode==='contacts')back();else if(mode==='play'||mode==='pause')contacts();return}
 if(k==='KeyM'){if(mode==='map')back();else if(mode==='play'||mode==='pause')openMap();return}
 if(mode==='menu'&&k==='Enter'){e.preventDefault();start();return}
 if(mode!=='play')return
 if(/^Digit[12345]$/.test(k)){equip(+k.slice(-1)-1);return}
 if(k==='Digit0'){if(runGame)endGame(false);equip(-1);return}
 if(k==='KeyG'){toggleGame();return}
 if(k==='KeyR'&&equipped>=0){reloadGame();return}
 if(k==='KeyE'&&!car&&photoFree()&&sightNear()){enterLens(sightNear());return}
 if(k==='KeyE'&&runGame){toast('按 G 退出挑战后即可交谈或接取委托');return}
 if(k==='KeyX'){if(clash)endClash(false);else if(zoneNear&&!runGame&&!job&&!mission)startClash(zoneNear);else toast('按 V 查看可介入的街区，先完成当前委托');return}
 if(k==='KeyE'&&op){if(op.i===1&&op.repairReady){keys.KeyE=true;if(dist(player,op.at)>=4.6||car)toast('下车并靠近终端，停火后按住 E 抢修',1.6)}else meetReporter();return}
 if(k==='KeyE'&&clash)return
 keys[k]=true
 if(k==='KeyF'){cover6=null;exitEnter()}
 if(k==='KeyE'&&dist(player,clinic)<5){delete keys[k];heal();return}
 if(k==='KeyE'&&talkNear&&(!car||abs(car.v)<6)){delete keys[k];if(car&&abs(car.v)>4)toast('先减速停车');else talk(talkNear);return}
 if(k==='KeyE'&&job?.kind==='walk'&&dist(player,job.dest)<5&&!car){completeJob();return}
 if(k==='KeyE'&&car){if(!mission&&!job&&dist(player,goal())<20)begin()}
 if(k==='Space'&&!car&&!isWet()){hero.jumpBuffer6=.145;cover6=null}
 if(k==='KeyC'&&car){camMode=(camMode+1)%3;orbit=aim.pitch=0;tilt=.21;driveLook6=false;toast(['近距跟车','远距跟车','引擎盖视角'][camMode],1.1)}
 if(k==='KeyT'){data.radio=(data.radio+1)%3;toast(stations[data.radio]);save()}
 if(k==='KeyR'&&car){if(repark(car))toast('车辆已复位');else toast(car.hp<=0?'车辆抛锚，按 N 叫修或 F 下车':'正在等候维修，无法复位')}
})
addEventListener('keyup',e=>keys[e.code]=false)
addEventListener('blur',()=>{if(mode==='play')pause();clearKeys()})
addEventListener('pagehide',save)
addEventListener('pointermove',e=>{
 if(firePointerMove(e))return
 if(equipped>=0||aim.dial)return
 if(!e.buttons||mode!=='play')return
 if(vessel){camYaw+=e.movementX*.005}else if(car){driveLook6=true;orbit=wrap(orbit+e.movementX*.005)}else hero.a=camYaw=wrap(camYaw+e.movementX*.005)
 tilt=clamp(tilt+e.movementY*.002,.02,.85)
})
addEventListener('contextmenu',e=>e.preventDefault())
let renderScale=1,scaleClock=0,scaleCount=0,scaleAt=0,fastSeconds=0
addEventListener('visibilitychange',()=>{scaleClock=scaleCount=fastSeconds=0;clock.getDelta()})
function adaptResolution(dt){
 if(data.quality!==1||mode!=='play'||aim.dial||elapsed-scaleAt<1.35||document.hidden)return
 scaleClock+=dt;scaleCount++
 if(scaleClock<1.4)return
 let fps=scaleCount/scaleClock,target=renderScale
 fastSeconds=fps>58?fastSeconds+scaleClock*(fps>72?1:.5):0
 scaleClock=scaleCount=0
 if(fps<53)target=max(.70,renderScale-(fps<38?.16:.08))
 else if(fastSeconds>4)target=min(1,renderScale+.08)
 if(abs(target-renderScale)>.01){
  renderScale=target;scaleAt=elapsed;fastSeconds=0;resize()
 }
}
function resize(){
 const ceiling=min(devicePixelRatio,1.75,(bayBoot.lite?1440:2100)/innerWidth)
 const ratio=[ceiling*.75,ceiling*renderScale,min(devicePixelRatio*1.5,1.75,2100/innerWidth)][data.quality]
 renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio)
 renderer.domElement.style.width=innerWidth+'px';renderer.domElement.style.height=innerHeight+'px'
 renderer.shadowMap.enabled=data.quality>0;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
addEventListener('resize',resize)
function radToFov(){return 360/PI*Math.atan(.63/camera.aspect)}
const showcase=makeCar(0,paints[data.paint])
Object.assign(showcase,{x:269.8,z:212})
function menuCam(){
 let t=elapsed*.115,x=showcase.x,z=showcase.z
 camera.fov=max(45,radToFov());camera.updateProjectionMatrix()
 camera.position.set(x-4.83+.26*sin(t),1.24+.13*sin(t),z+5.48+.22*cos(t))
 camera.lookAt(x-1.44,1.44,z-1.32)
}
let lastShadow=-999,shadowCenter=V()
sun.shadow.autoUpdate=false
function scheduleShadows(){
 if(!data.quality)return
 let interval=data.quality===2?.035:(abs(car?.v||0)>14?.053:.135)
 if(elapsed-lastShadow>=interval||shadowCenter.distanceToSquared(camera.position)>10||!sun.shadow.map){
 lastShadow=elapsed;shadowCenter.copy(camera.position);sun.shadow.needsUpdate=true
 }
}
// Local performance panel. Read only the active canvas, and never send measurements off device.
const displayBudget=(()=>{
 const panel=document.createElement('div')
 panel.id='edgeStats';panel.hidden=true
 panel.style.cssText='position:fixed;top:12px;left:14px;z-index:9999;max-width:calc(100vw - 28px);background:rgba(8,18,28,.86);color:#edf7f8;border-left:3px solid #53e9c9;padding:7px 13px;border-radius:3px;font:600 12px/1.6 Segoe UI,Microsoft YaHei,sans-serif;white-space:pre-line;pointer-events:none;font-variant-numeric:tabular-nums'
 document.body.appendChild(panel)
 const gl=renderer.getContext(),extension=gl.getExtension('WEBGL_debug_renderer_info')
 let driver=extension?gl.getParameter(extension.UNMASKED_RENDERER_WEBGL):''
 let gpu=driver.match(/(?:NVIDIA GeForce |GeForce |AMD Radeon|Intel\(R\)).*?(?= \(0x| Direct3D|,|$)/)?.[0]||(/swiftshader|software|llvmpipe/i.test(driver)?'软件渲染':driver.slice(0,58)||'浏览器未提供 GPU 型号')
 let previous=0,t0=0,n=0,worst=0,exitUntil=0,exitPeak=0,driving=false
 addEventListener('keydown',e=>{if(mode!=='lookup62'&&e.code==='F8'&&!e.repeat){e.preventDefault();panel.hidden=!panel.hidden}})
 document.addEventListener('visibilitychange',()=>{previous=0;exitUntil=0})
 return ()=>{
  if(panel.hidden){previous=0;return}
  const t=performance.now(),delta=previous?t-previous:0
  if(!previous){t0=t;n=0;worst=0}
  if(driving&&!car&&mode==='play'){exitUntil=t+6500;exitPeak=0}
  driving=!!car
  if(t<exitUntil)exitPeak=max(exitPeak,delta)
  if(previous){n++;worst=max(worst,delta)}
  previous=t
  if(t-t0<650&&panel.textContent)return
  let hz=n?round(1000*n/(t-t0)):'…'
  panel.textContent=gpu+'   ·   '+gl.drawingBufferWidth+' × '+gl.drawingBufferHeight+'   ·   F8 隐藏\n'+hz+' FPS   ·   最慢帧 '+worst.toFixed(1)+' ms'+(t<exitUntil?'   ·   下车峰值 '+exitPeak.toFixed(1)+' ms':'')
  t0=t;worst=n=0
 }
})()
function frame(){
 displayBudget()
 let dt=min(.075,clock.getDelta());elapsed+=dt;adaptResolution(dt)
 quietClock62();phoneFrame6(dt)
 // Static menus keep a cached 3D background while their DOM stays fully interactive.
 if(holdScenery6()) {requestAnimationFrame( frame );return}
 let titleMode=mode==='menu'||mode==='help'&&before==='menu'
 showcase.root.visible=titleMode
 if(mode==='play'){
 dt=magicDelta6(dt)
 if(aim.dial)dt*=.16
 hero.root.visible=!car
 for(let t of tokens)t.root.visible=!race&&!data.found.includes(t.id)&&(!armed()||dist(t,player)<12)&&(!armed()||!keys.ADS)
 for(let rem=dt;rem>0&&mode==='play';rem-=1/90)step(min(rem,1/90))
 if(mode==='play'){follow(dt);hud()}
 }else if(titleMode){
 menuCam();showcase.paint.color.copy(home.paint.color);syncCar(showcase,0)
 for(let h of [...cars,...walkers,...friends,hero,...tokens])h.root.visible=false
 }
 if(sentence)prisonFrame(dt)
 if(mode==='garage')workshopFrame(dt)
 if(mode==='lens')photoView(dt)
 if(mode==='talk')talkCamera(dt)
 camera.updateMatrixWorld();arcadeFrame(dt);personLabels();audio()
 oceanTraffic();waterFrame(dt);wheel.rotation.z=elapsed*.077;for(let g of cabins)g.rotation.z=-wheel.rotation.z
 if(!car&&!isWet()&&!sentence&&mode==='play'&&hero.x>327)hero.root.position.y=hero.y+bankHeight(hero.x,hero.z)
 venueFrame63();markers();conflictHUD();lifeHUD();photoHUD();raceFrame(dt);lighting(camera.position.x,camera.position.z);atmosphereFrame(dt);updateFX(dt);selectRoadCars();passingLights();combatHUD();serviceHUD()
 if(mode==='locker')displayFrame()
 lawFrame(dt);fireFrame(dt);cityFrame6(dt);magicFrame6(dt)
 scheduleShadows();reflectCoast();cinema();renderWeapon(dt)
 requestAnimationFrame(frame)
}
await bayBoot.paint('生成第一帧',96,'显卡正在编译材质，首次打开可能需要几十秒。')
 resize();screen('menu');traffic(0);frame()
 }

