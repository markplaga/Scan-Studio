import * as T from './three.module.min.js'
import {OrbitControls} from './OrbitControls.js'
import {MarchingCubes} from './MarchingCubes.js'
const $=id=>document.getElementById(id),view=$('view'),stage=$('stage'),video=$('video')
const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.01,100),renderer=new T.WebGLRenderer({canvas:view,alpha:true,antialias:true,preserveDrawingBuffer:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
const control=new OrbitControls(cam,view);control.enablePan=false;control.minDistance=1.6;control.maxDistance=12;control.autoRotateSpeed=1.6
function reset(){cam.position.set(0,.64,5.72);control.target.set(0,-.18,0);control.update()}
reset()
new ResizeObserver(()=>{let w=stage.clientWidth,h=stage.clientHeight;cam.aspect=w/h;cam.fov=34*Math.max(1,.98/cam.aspect);cam.updateProjectionMatrix();renderer.setSize(w,h,false)}).observe(stage)
$('reset').onclick=reset
$('spin').onclick=()=>{$('spin').style.color=(control.autoRotate=!control.autoRotate)?'#a982ff':''}
$('full').onclick=()=>stage.classList.toggle('wide')
document.addEventListener('keydown',e=>{if(e.key==='Escape')stage.classList.remove('wide')})
let mesh,dots,cloud=false,current,example
const uniforms={alpha:{value:.7}}
const mat=new T.ShaderMaterial({transparent:true,uniforms,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
vertexShader:`varying vec3 n,p,c;attribute vec3 tint;void main(){n=normalMatrix*normal;p=position;c=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:`varying vec3 n,p,c;uniform float alpha;void main(){vec3 N=normalize(n);float edge=pow(1.-abs(N.z),2.);float light=max(0.,dot(N,normalize(vec3(-.5,.85,.52))));vec3 col=mix(vec3(.30,.19,1.),vec3(.25,.9,1.),smoothstep(-1.,1.,p.y-p.x*.52));col=mix(col,vec3(.85,.45,1.),smoothstep(.0,1.,p.x));float stripe=.5+.5*sin(p.y*340.);float a=(.25+.73*light+.8*edge+.13*stripe)*(gl_FrontFacing?1.:.31);gl_FragColor=vec4((col+edge*.44+light*.18)*c,a*alpha);}`})
const pm=new T.PointsMaterial({size:.009,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
function mode(){mesh.visible=!cloud;pm.opacity=cloud?.84:.19*uniforms.alpha.value;pm.size=cloud?.011:.0065;$('oplabel').textContent=cloud?'Point density':'Hologram opacity';dots.geometry.setDrawRange(0,cloud?Math.round(68000*uniforms.alpha.value):68000)}
function show(data){
 current=data
 if(mesh){scene.remove(mesh,dots);mesh.geometry.dispose();dots.geometry.dispose()}
 let g=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(data.p,3)
 g.setAttribute('position',pos);if(data.i)g.setIndex(data.i)
 g.center();g.computeBoundingBox();let size=g.boundingBox.getSize(new T.Vector3()),s=Math.min(2.05/size.y,2.32/Math.max(size.x,size.z));g.scale(s,s,s);g.translate(0,size.y*s/2-1.015,0)
 if(data.n)g.setAttribute('normal',new T.Float32BufferAttribute(data.n,3));else g.computeVertexNormals()
 g.setAttribute('tint',new T.Float32BufferAttribute(data.c||new Float32Array(pos.count*3).fill(1),3))
 mesh=new T.Mesh(g,mat)
 let tri=g.index?g.index.array:Array.from({length:pos.count},(_,i)=>i),areas=[],sum=0,t=new T.Triangle()
 function read(i){t.a.fromBufferAttribute(pos,tri[i]);t.b.fromBufferAttribute(pos,tri[i+1]);t.c.fromBufferAttribute(pos,tri[i+2])}
 for(let i=0;i<tri.length;i+=3){read(i);areas.push(sum+=t.getArea())}
 let pts=[],colors=[],v=new T.Vector3()
 for(let j=0;j<68000;j++){
 let a=Math.random()*sum,l=0,h=areas.length-1;while(l<h){let m=(l+h)>>1;if(areas[m]<a)l=m+1;else h=m}
 read(l*3);let u=Math.random(),w=Math.random();if(u+w>1){u=1-u;w=1-w}
 v.copy(t.a).multiplyScalar(1-u-w).addScaledVector(t.b,u).addScaledVector(t.c,w);pts.push(...v.toArray())
 let f=Math.random()*.65+.35;colors.push(f*(.62+v.x*.3),f*(.7+v.y*.26),f)}
 let pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(pts,3));pg.setAttribute('color',new T.Float32BufferAttribute(colors,3));dots=new T.Points(pg,pm)
 scene.add(mesh,dots);$('nameTag').textContent=data.name;reset();mode()
}
for(let r of [1.12,1.29,1.33,1.65,2.12]){
 let pts=[];for(let i=0;i<360;i++){let a=i*Math.PI/180;for(let d of [r,r===1.33?r+(i%10?.027:.075):r])pts.push(d*Math.cos(a),-1.04,d*Math.sin(a))}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));let m=new T.LineBasicMaterial({color:0x9575ff,transparent:true,opacity:r>1.5?.19:.49});scene.add(r===1.33?new T.LineSegments(g,m):new T.LineLoop(g,m))
}
let stars=[];for(let i=0;i<1300;i++)stars.push(Math.random()*8-4,Math.random()*5-2.5,Math.random()*3-3)
let sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(stars,3));scene.add(new T.Points(sg,new T.PointsMaterial({color:0xafa0ff,size:.009,transparent:true,opacity:.55})))
function draw(){requestAnimationFrame(draw);if(!video.hidden)return;control.update();renderer.render(scene,cam)}
let b=await (await fetch('./bunny.json')).json()
example={name:'Sample scan',p:b.positions.flat(),i:b.cells.flat()};show(example);draw()
function segment(id,fn){let bs=[...$(id).children];bs.forEach((b,i)=>b.onclick=()=>{bs.forEach(x=>x.classList.toggle('active',b===x));fn(i,parseInt(b.textContent))})}
let count=24,seconds=3,audio,enabled=true
segment('modes',i=>{cloud=!!i;mode()});segment('count',(_,n)=>{count=n;$('angle').textContent=360/n+'° per turn'});segment('tempo',(_,n)=>seconds=n)
$('opacity').oninput=e=>{uniforms.alpha.value=e.target.value/100;$('percent').textContent=e.target.value+'%';mode()}
function unlock(){audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume()}
function tone(i){
 if(!enabled)return;unlock();let a=audio,t=a.currentTime
 function hit(delay,f,len){
 let o,g=a.createGain(),start=t+delay
 if(f){o=a.createOscillator();o.frequency.value=f}else{let b=a.createBuffer(1,Math.floor(a.sampleRate*len),a.sampleRate);let d=b.getChannelData(0);for(let k=0;k<d.length;k++)d[k]=Math.random()*2-1;o=a.createBufferSource();o.buffer=b}
 g.gain.setValueAtTime(f?.22:.85,start);g.gain.exponentialRampToValueAtTime(.001,start+len);o.connect(g).connect(a.destination);o.start(start);o.stop(start+len)}
 if(i===0){hit(0,440,.24);hit(.14,740,.29)}else if(i===1)hit(0,330,.55);else{hit(0,0,.046);hit(.068,0,.094)}}
$('sound').onclick=()=>{enabled=!enabled;$('sound').classList.toggle('on',enabled);$('sound').setAttribute('aria-checked',enabled);$('cues').classList.toggle('muted',!enabled);for(let b of $('cues').children)b.disabled=!enabled}
;[...$('cues').children].forEach((b,i)=>b.onclick=()=>tone(i))
function dialog(title,html){$('heading').textContent=title;$('body').innerHTML=html;$('modal').showModal()}
$('guide').onclick=()=>dialog('Scan guide',`<ol><li>Select a camera and tap Start camera. Once access is allowed, use the menu in the preview to switch lenses before scanning.</li><li>Place an opaque subject against a plain, contrasting backdrop and base. Keep the camera fixed and level, with even lighting.</li><li>Center the subject on its rotation axis. Fill most of the square with room on all sides. Keep your hands out of each shot.</li><li>Tap Begin scan. Hold for the low tone and shutter. At the rising double tone, turn clockwise by the displayed angle as viewed from above. Repeat for one full turn.</li><li>Drag the result to inspect it. Adjust opacity, then export. Scans are saved in this browser.</li></ol><p>Silhouettes approximate the outer shape. Photo shading helps reveal features, but recesses and obscured surfaces may be filled in.</p><small>Sample model courtesy of the Stanford 3D Scanning Repository.</small>`)
import {frame,build} from './reconstruct.js'
const msg=$('msg'),cue=$('cue'),wait=t=>new Promise(r=>setTimeout(r,t))
function dbCall(op,arg){return new Promise((resolve,reject)=>{
 let r=indexedDB.open('forma',1);r.onupgradeneeded=()=>r.result.createObjectStore('scans',{keyPath:'id'});r.onerror=()=>reject(r.error)
 r.onsuccess=()=>{let db=r.result,tx=db.transaction('scans','readwrite'),req=tx.objectStore('scans')[op](arg);tx.oncomplete=()=>{resolve(req.result);db.close()};tx.onabort=()=>reject(tx.error)}
})}
$('library').onclick=async()=>{
 dialog('My scans','<small>Saved on this device</small>')
 function item(d){let row=document.createElement('div');row.className='row';let b=document.createElement('button');b.className='outline';b.textContent=d.name;b.onclick=()=>{show(d);$('modal').close();msg.textContent=''};row.append(b)
 if(d.id){let del=document.createElement('button');del.textContent='Delete';del.onclick=async()=>{if(confirm('Delete this saved scan?')){await dbCall('delete',d.id);row.remove()}};row.append(del)}
 $('body').append(row)}
 item(example);try{(await dbCall('getAll')).reverse().forEach(item)}catch{$('body').append('Local storage unavailable.')}
}
function lock(v){for(let e of document.querySelectorAll('aside,nav,.top'))e.inert=v}
async function processFrames(frames){
 lock(true);msg.textContent='Building hologram…';await wait(80)
 try{let data=build(frames);show(data);$('modes').firstElementChild.click();stage.scrollIntoView({block:'center'});try{await dbCall('put',data);msg.textContent='Saved to My scans'}catch{msg.textContent='Storage unavailable. Export to keep this scan.'}}
 catch(e){msg.textContent=e.message;dialog('Scan incomplete','<p></p>');$('body').firstChild.textContent=e.message}
 finally{lock(false)}
}
let session=0
function stop(){
 session++;video.srcObject?.getTracks().forEach(t=>t.stop());video.srcObject=null
 $('liveBox').hidden=video.hidden=cue.hidden=$('capture').hidden=true;$('preview').hidden=$('begin').hidden=false;lock(false)
}
$('cancel').onclick=stop
window.addEventListener('pagehide',stop)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!video.hidden){stop();msg.textContent='Camera stopped when the page was hidden.'}})
const picker=$('camera'), livePicker=$('liveCamera')
const media=navigator.mediaDevices
let selection='environment', enumeration=0
function selectCamera(value){
 selection=value
 for(const el of [picker,livePicker])el.value=value
}
async function refreshCameras(){
 const request=++enumeration
 let devices=[]
 try{devices=(await media.enumerateDevices()).filter(d=>d.kind==='videoinput'&&d.deviceId&&d.label)}catch{}
 if(request!==enumeration)return
 const settings=video.srcObject?.getVideoTracks()[0]?.getSettings()||{}
 const options=[['environment','Rear camera'],['user','Front camera'],...devices.map(d=>['id:'+d.deviceId,d.label])]
 for(const el of [picker,livePicker]){
 el.replaceChildren(...options.map(([value,label])=>new Option(label,value)))
 }
 const active=devices.find(d=>d.deviceId===settings.deviceId)
 selectCamera(active?'id:'+active.deviceId:settings.facingMode==='user'?'user':options.some(([v])=>v===selection)?selection:'environment')
}
picker.onchange=()=>selectCamera(picker.value)
livePicker.onchange=()=>{selectCamera(livePicker.value);openCamera()}
media?.addEventListener?.('devicechange',refreshCameras)
refreshCameras()
async function openCamera(){
 const token=++session,choice=selection
 msg.textContent='';lock(true)
 $('begin').disabled=livePicker.disabled=true
 $('liveBox').hidden=false
 video.srcObject?.getTracks().forEach(t=>t.stop());video.srcObject=null
 cue.textContent='Opening camera…'
 try{
 if(enabled)unlock()
 const target=choice.startsWith('id:')?{deviceId:{exact:choice.slice(3)}}:{facingMode:{ideal:choice}}
 const stream=await media.getUserMedia({video:{...target,width:{ideal:1440}},audio:false})
 if(token!==session||document.hidden){stream.getTracks().forEach(t=>t.stop());if(token===session)stop();return}
 video.srcObject=stream
 video.hidden=cue.hidden=$('capture').hidden=false;$('preview').hidden=true
 await video.play()
 if(token!==session)return
 await refreshCameras()
 if(token!==session)return
 const facing=stream.getVideoTracks()[0].getSettings().facingMode
 cue.textContent=(target.facingMode&&facing&&choice!==facing?'Selected side unavailable. Using available camera. ':'')+'Center subject · Keep camera fixed'
 $('begin').disabled=livePicker.disabled=false
 stage.scrollIntoView({block:'center'})
 }catch(err){
 if(token!==session)return
 stop();refreshCameras()
 msg.textContent=err.name==='NotAllowedError'?'Allow camera access in your browser, then try again.':'Could not open this camera. Choose another camera or import photos.'
 }
}
$('start').onclick=openCamera
$('begin').onclick=async()=>{
 if(enabled)unlock()
 let token=++session,frames=[];$('liveBox').hidden=$('begin').hidden=true
 try{for(let i=0;i<count;i++){
 if(i){cue.textContent='Rotate clockwise '+360/count+'° · '+(i+1)+' / '+count;tone(0);await wait(seconds*1000);if(token!==session)return}
 cue.textContent='Hold still · '+(i+1)+' / '+count;tone(1);await wait(1450);if(token!==session)return
 if(video.readyState<2||video.srcObject.getVideoTracks()[0].readyState!=='live')throw Error()
 frames.push(frame(video));tone(2);cue.textContent='Captured '+(i+1)+' / '+count;video.animate([{opacity:.35},{opacity:1}],200);await wait(520);if(token!==session)return
 }stop();await processFrames(frames)}catch{stop();msg.textContent='Camera interrupted. Start a new scan.'}
}
$('upload').onclick=()=>{dialog('Import photos','<p>Choose 6 to 48 evenly spaced clockwise views from one full turn, in capture order. Keep the subject inside the center square against a plain background. Omit a duplicate final view.</p><button class="primary" id=choose>Choose photos</button>');$('choose').onclick=()=>{$('modal').close();$('files').click()}}
$('files').onchange=async e=>{
 let files=[...e.target.files];e.target.value=''
 if(files.length<6||files.length>48){msg.textContent='Choose 6 to 48 photos.';return}
 lock(true);let frames=[]
 try{for(let f of files){msg.textContent='Reading photo '+(frames.length+1)+' of '+files.length;let img=new Image();img.src=URL.createObjectURL(f);try{await img.decode();frames.push(frame(img))}finally{URL.revokeObjectURL(img.src)}}
 await processFrames(frames)}catch{msg.textContent='Could not read a photo. Try JPEG or PNG.';lock(false)}
}
function download(blob,ext){
 const a=document.createElement('a');a.download='Forma-'+(current.id||'sample')+'.'+ext;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function glb(){
 const g=mesh.geometry,attr=g.attributes,p=attr.position.array,n=attr.normal.array,c=new Float32Array(p.length),alpha=uniforms.alpha.value
 for(let i=0;i<p.length;i+=3){let f=Math.max(0,Math.min(1,.5+.5*p[i+1]-.26*p[i])),k=attr.tint.array[i];c[i]=(.32+.25*p[i])*k;c[i+1]=(.13+.64*f)*k;c[i+2]=Math.min(1,k)}
 let arrays=[p,n,c];if(g.index)arrays.push(new Uint32Array(g.index.array))
 let len=0,bufferViews=arrays.map(a=>{let byteOffset=len;len+=a.byteLength;return {buffer:0,byteOffset,byteLength:a.byteLength}})
 let accessors=arrays.map((a,i)=>({bufferView:i,componentType:i===3?5125:5126,count:i===3?a.length:a.length/3,type:i===3?'SCALAR':'VEC3'}))
 g.computeBoundingBox();accessors[0].min=g.boundingBox.min.toArray();accessors[0].max=g.boundingBox.max.toArray()
 let model={asset:{version:'2.0',generator:'Forma'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2},indices:g.index?3:undefined,material:0}]}],materials:[{alphaMode:'BLEND',doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[1,1,1,alpha],metallicFactor:0,roughnessFactor:.6}}],buffers:[{byteLength:len}],bufferViews,accessors}
 for(let i=0;i<c.length;i++)c[i]=Math.max(0,Math.min(1,c[i]));let s=JSON.stringify(model);while(s.length%4)s+=' '
 return new Blob([new Uint32Array([0x46546c67,2,28+s.length+len,s.length,0x4e4f534a]),s,new Uint32Array([len,0x004e4942]),...arrays],{type:'model/gltf-binary'})
}
$('exportBtn').onclick=()=>{
 dialog('Export '+(current.id?'scan':'sample'),'<p>Save the current look as an image, or open the 3D data in a compatible viewer.</p><button class=outline id=png>Current view · PNG</button><button id=glb class=outline>Translucent model · GLB</button><button class=outline id=ply>Point cloud · PLY</button><small>GLB uses the selected opacity. Lighting and transparency vary by viewer.</small>')
 $('png').onclick=()=>{renderer.render(scene,cam);let out=document.createElement('canvas');out.width=view.width;out.height=view.height;let ctx=out.getContext('2d');ctx.fillStyle='#101029';ctx.fillRect(0,0,out.width,out.height);ctx.drawImage(view,0,0);out.toBlob(b=>download(b,'png'))}
 $('glb').onclick=()=>download(glb(),'glb')
 $('ply').onclick=()=>{
 let a=dots.geometry.attributes,p=a.position.array,c=a.color.array,count=dots.geometry.drawRange.count
 let header='ply\nformat binary_little_endian 1.0\nelement vertex '+count+'\nproperty float x\nproperty float y\nproperty float z\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nend_header\n'
 let bytes=new DataView(new ArrayBuffer(count*15))
 for(let i=0;i<count;i++)for(let j=0;j<3;j++){bytes.setFloat32(i*15+j*4,p[i*3+j],true);bytes.setUint8(i*15+12+j,Math.min(255,255*c[i*3+j]))}
 download(new Blob([header,bytes]),'ply')}
}
