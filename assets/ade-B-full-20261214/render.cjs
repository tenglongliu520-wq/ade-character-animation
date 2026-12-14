const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
const p=await b.newPage();p.on('console',m=>{if(m.type()==='log')console.log(m.text())});
await p.route('http://local.test/**',r=>{let s=new URL(r.request().url()).pathname;return s=='/'?r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./vendor/three.module.js"}}</script><div style="width:300px;height:435px"></div>'}):r.fulfill({path:'preview'+s})});
await p.goto('http://local.test/');
let dir='rendered';fs.mkdirSync(dir,{recursive:true});
for(let k=0;k<1;k++){
let imgs=await p.evaluate(async k=>{
let T=await import('three'),{HomeAdeAvatar}=await import('/home-avatar.js'),a=new HomeAdeAvatar(document.querySelector('div'),matchMedia('(prefers-reduced-motion: reduce)'));await a.ready;
function mannequin(T){
 // Smooth union of rounded toy parts sampled with surface nets.
 const N=145,L=247,D=91,strides=[1,N,N*L],v=new Float32Array(N*L*D),ids=new Int32Array(v.length),step=.006;
 const mix=(a,b,k)=>Math.min(a,b)-Math.max(0,k-Math.abs(a-b))**2/(4*k);
 for(let z=0,j=0;z<D;z++)for(let y=0;y<L;y++)for(let x=0;x<N;x++,j++){
 let X=Math.abs(x-72)*step,Y=(y-2)*step,Z=(z-42)*step;
 const el=(cx,cy,cz,rx,ry,rz)=> (Math.sqrt(((X-cx)/rx)**2+((Y-cy)/ry)**2+((Z-cz)/rz)**2)-1)*Math.min(rx,ry,rz);
 let d=el(0,.806,0,.184,.215,.133);
 d=mix(d,el(0,.635,.006,.194,.157,.151),.08);
 d=mix(d,el(0,.932,0,.206,.104,.118),.046);
 d=mix(d,el(0,1.068,0,.066,.139,.064),.038);
 d=mix(d,el(.106,.425,0,.095,.187,.102),.032);
 d=mix(d,el(.106,.218,0,.081,.187,.088),.045);
 d=mix(d,el(.106,.066,.042,.094,.078,.144),.046);
 d=Math.max(d,-Y);
 const arm=(ax,ay,bx,by,r,s)=>{let t=Math.max(0,Math.min(1,((X-ax)*(bx-ax)+(Y-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2)));return Math.sqrt((X-ax-t*(bx-ax))**2+(Y-ay-t*(by-ay))**2+(Z-.021)**2)-r-(s-r)*t};
 d=mix(d,arm(.189,.944,.27,.754,.066,.052),.052);
 d=mix(d,arm(.27,.754,.314,.551,.05,.031),.009);
 d=mix(d,el(.317,.51,.022,.046,.045,.037),.018);
 d=mix(d,el(.279,.508,.048,.021,.033,.021),.009);
 if(Y<.52&&Y>.42&&X>.26)for(let i=0;i<4;i++)d=mix(d,el(.287+i*.02,.479+Math.abs(i-1)*.005,.029,.011,.037,.021),.004);
 v[j]=d;
 }
 const verts=[],tri=[],C=[0,1,N,N+1,N*L,N*L+1,N*L+N,N*L+N+1];
 for(let z=0;z<D-1;z++)for(let y=0;y<L-1;y++)for(let x=0;x<N-1;x++){
 let j=x+N*(y+L*z),mask=0;for(let b=0;b<8;b++)if(v[j+C[b]]<0)mask|=1<<b;if(!mask||mask===255)continue;
 let sum=[0,0,0],count=0;
 for(let b=0;b<8;b++)for(let a=0;a<3;a++){let bit=1<<a;if(b&bit)continue;
 let f=v[j+C[b]],g=v[j+C[b|bit]];if((f<0)===(g<0))continue;
 for(let u=0;u<3;u++)sum[u]+=(b>>u)&1;sum[a]+=f/(f-g);count++}
 let id=ids[j]=verts.length/3;verts.push((x-72+sum[0]/count)*step,(y-2+sum[1]/count)*step,(z-42+sum[2]/count)*step);
 for(let a=0;a<3;a++){if((v[j]<0)===(v[j+strides[a]]<0))continue;
 let p=strides[(a+1)%3],q=strides[(a+2)%3];if(v[j]>=0)[p,q]=[q,p];tri.push(id,ids[j-p],ids[j-p-q],id,ids[j-p-q],ids[j-q])}
 }
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(tri);geo.computeVertexNormals();return geo
}
let root=a.model,scene=a.scene;root.updateMatrixWorld(true);
let head=root.getObjectByName('Head_expression_pivot'),face=root.getObjectByName('Soft_tapered_face'),box=new T.Box3().setFromObject(face,true),foot=new T.Box3().setFromObject(root,true).min.y;
let ratio=2.8,delta=(ratio-1)*(box.max.y-box.min.y)-(box.min.y-foot),sy=1+delta/(box.min.y-foot),w=1.045;

let mat=new T.MeshStandardMaterial({color:0xffdcc7,roughness:.8});
scene.children.filter(o=>o.isLight).forEach(o=>o.intensity*=.84);
let shift=new T.Group();head.parent.add(shift);shift.add(head);let M=shift.matrixWorld.clone();root.updateMatrixWorld(true);M.copy(shift.matrixWorld);
let g=face.geometry.clone().applyMatrix4(face.matrixWorld),pos=g.attributes.position,m;
let cols=[],rings=new Map();
for(let j=0;j<pos.count;j++){let key=pos.getY(j).toFixed(4);rings.set(key,Math.max(rings.get(key)||0,Math.abs(pos.getX(j))))}
for(let j=0;j<pos.count;j++){
let x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j),t=(y-1.646)/(.308);
if(t>-.18){let blend=T.MathUtils.smoothstep(t,-.18,.16),q=Math.sqrt(Math.max(0,1-t*t)),width=rings.get(y.toFixed(4));if(width>.001)pos.setX(j,x*T.MathUtils.lerp(1,.269*q/width,blend))}
let blush=Math.exp(-(((Math.abs(x)-.164)/.066)**2+((y-1.5)/.037)**2))*Math.max(0,Math.min(1,z*7));cols.push(1,1-.36*blush,1-.24*blush)}
g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();let normal=g.attributes.normal;for(let j=0;j<pos.count;j++){let x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j),u=T.MathUtils.smoothstep(y,1.48,1.73)*(1-T.MathUtils.smoothstep(z,.12,.23)*(1-T.MathUtils.smoothstep(y,1.65,1.78)));let n=new T.Vector3().fromBufferAttribute(normal,j).lerp(new T.Vector3(x,(y-1.646)*.77,z-.016).normalize(),u).normalize();normal.setXYZ(j,n.x,n.y,n.z)}m=mat.clone();m.vertexColors=true
;
face.geometry=g.applyMatrix4(face.matrixWorld.clone().invert());face.material=m;
root.traverse(o=>{if(!o.isMesh)return;
if(/Soft_ear|nose|eyelid|hand|^Neck/i.test(o.name))o.material=mat;
if(/brow|smile/.test(o.name)){let geo=o.geometry.clone(),center=new T.Box3().setFromObject(o,true).getCenter(new T.Vector3());geo.applyMatrix4(o.matrixWorld);geo.translate(-center.x,-center.y,-center.z);geo.scale(1.04,1.22,1);geo.translate(center.x,center.y,center.z+.001);geo.applyMatrix4(o.matrixWorld.clone().invert());o.geometry=geo}
});
for(let side of [-1,1]){
let lock=new T.Mesh(new T.SphereGeometry(1,48,36),new T.MeshStandardMaterial({color:0x572b1c,roughness:.83}));
lock.scale.set(.047,.122,.152);lock.position.set(side*.268,1.715,-.015);lock.rotation.x=.07;root.add(lock);root.updateMatrixWorld(true);head.attach(lock);
}
root.scale.set(w,sy,w);root.position.y=-foot*sy;root.updateMatrixWorld(true);
shift.matrixAutoUpdate=false;shift.matrix.copy(shift.parent.matrixWorld).invert().multiply(new T.Matrix4().makeTranslation(0,delta-foot,0)).multiply(M);root.updateMatrixWorld(true);
let h=new T.Box3().setFromObject(root,true).max.y;
if(k===1){
let clean=new T.Group();head.traverse(o=>{if(o.isMesh&&/skin|eye|smile|iris|mouth/i.test(o.material.name+' '+o.name)||o===face||o.isMesh&&o.material===mat){let q=o.clone();q.matrixAutoUpdate=false;q.matrix.copy(o.matrixWorld);clean.add(q)}});
scene.remove(root);root=clean;root.add(new T.Mesh(mannequin(T),mat));scene.add(root);h=box.max.y+delta-foot;
}
if(k===0){
let avatar=a;
a.media={matches:false};a.schedule=()=>{};cancelAnimationFrame(a.frame);a.resizeObserver.disconnect();a.intersectionObserver?.disconnect();a.visible=true;a.paused=false;
const clips=[
 ['01','初见问候','idle','hello',1.8],['02','待机呼吸','idle',null,2.4],['03','自然眨眼','idle','blink',1.0],
 ['04','待机移视线','idle','idleGlance',1.5],['05','待机微偏头','idle','idleTilt',1.5],['06','待机抬眼','idle','idleLift',1.5],
 ['07','待机浅笑','idle','idleSmile',1.5],['08','认真倾听','listen',null,1.6],['09','稍作思考','think',null,1.5],
 ['10','开口回答','talk',null,1.8],['11','轻惊讶','think','surprised',1.12],['12','认真关切','think','concerned',1.55],
 ['13','鼓励反馈','think','encouraging',1.42],['14','练习完成','idle','complete',1.62],['15','文字回应','idle','textReply',1.1],
];
const step=.083;
function reset(mode,action){
 avatar.finishAction();avatar.expressionCue=null;avatar.time=0;avatar.last=1000;
 for(const {node,index} of avatar.faceChannels)node.morphTargetInfluences[index]=0;
 avatar.head.rotation.set(0,0,0);avatar.torso.rotation.set(0,0,0);
 avatar.setState('idle');avatar.renderFace(1000,1);avatar.setState(mode);
 if(action==='blink')avatar.time=4.15;
 if(action?.startsWith('idle'))avatar.expressionCue={id:action,elapsed:0,duration:1.18};
 if(['hello','complete'].includes(action))avatar.playAction(action);
 if(['surprised','concerned','encouraging','textReply'].includes(action))avatar.react(action);
}
function draw(mode,i){
 const now=1000+i*step*1000;
 if(mode==='talk')avatar.speech={at:now,level:.20+.75*Math.sin(i*1.3)**2};
 avatar.tick(now);
 return avatar.renderer.domElement.toDataURL('image/png').split(',')[1];
}

const lids=[],eyeParts=[],lipParts=[];
head.traverse(o=>{if(o.isMesh&&/recorded_eye|eyelid|lash/i.test(o.name))eyeParts.push(o);if(o.isMesh&&/smile|mouth/i.test(o.name+' '+o.material.name))lipParts.push(o)});
for(let side of [-1,1]){
let curve=new T.CatmullRomCurve3(Array.from({length:21},(_,i)=>{let t=i/10-1,x=.147+.062*t;return new T.Vector3(side*x,1.565-.017*t*t+delta-foot,.025+.27*Math.sqrt(1-(x/.29)**2))}));
let line=new T.Mesh(new T.TubeGeometry(curve,32,.007,8),new T.MeshBasicMaterial({color:0x512938}));head.attach(line);line.visible=false;lids.push(line)}
let lip=new T.Mesh(new T.SphereGeometry(1,32,16),new T.MeshBasicMaterial({color:0x993f42}));lip.position.set(-.002,1.447+delta-foot,.234);head.attach(lip);lip.visible=false;
window.sprite=idx=>{
root.rotation.y=0;a.renderer.setSize(192,192,false);a.renderer.setPixelRatio(1);a.camera=new T.OrthographicCamera(-1.12,1.12,1.12,-1.12,.05,16);a.camera.position.set(0,h/2,5);
let [,label,mode,action,len]=clips[idx];reset(mode,action);
let c=document.createElement('canvas');c.width=960;c.height=384;let cx=c.getContext('2d');
for(let i=0;i<10;i++){let now=1000+(i+1)*len*100;if(action==='blink')a.time=4.05+i*.1;
if(mode==='talk')a.speech={at:now,level:.2+.75*Math.sin(i*1.3)**2};let shut=action==='blink'&&i===4;
lids.forEach(o=>o.visible=shut);eyeParts.forEach(o=>o.visible=!shut);
lip.visible=mode==='talk'&&i<9;lipParts.forEach(o=>o.visible=!lip.visible);
lip.scale.set(.049,.006+.021*a.speech.level**2,.007);
a.visible=true;a.paused=false;a.tick(now);if(action==="blink"){a.renderFace(now,1);a.renderer.render(scene,a.camera)}cx.drawImage(a.renderer.domElement,(i%5)*192,Math.floor(i/5)*192)}
return c.toDataURL().split(',')[1]}
}
let c=document.createElement('canvas');c.width=3600;c.height=1800;let ctx=c.getContext('2d');ctx.fillStyle='#f6f5f0';ctx.fillRect(0,0,3600,1800);
let arr=[],r=a.renderer;r.setPixelRatio(1);r.setSize(1440,1800);
let S=h*.574;
for(let i=0;i<3;i++){
root.rotation.y=[0,-Math.PI/2,Math.PI][i];let cam=new T.OrthographicCamera(-S*.8,S*.8,S,-S,.01,100);cam.position.set(0,h/2,6);r.render(scene,cam);arr.push(r.domElement.toDataURL());ctx.drawImage(r.domElement,i*1200,130,1200,1500);
ctx.fillStyle='#304940';ctx.textAlign='center';ctx.font='bold 50px Microsoft YaHei';ctx.fillText(['正面','侧面','背面'][i],600+i*1200,1700)}
ctx.font='bold 60px Microsoft YaHei';ctx.fillText('阿德   /   '+ 'B+'+' 版     ·     '+ratio.toFixed(1)+' 头身     ·     '+['竹纹古装','基础素体'][k],1800,126);
arr.push(c.toDataURL());let small=document.createElement('canvas');small.width=1080;small.height=540;small.getContext('2d').drawImage(c,0,0,1080,540);arr.push(small.toDataURL());return arr},k);
imgs.forEach((s,i)=>fs.writeFileSync(dir+'/'+ ['robe','base'][k]+'-'+['front','side','back','sheet','preview'][i]+'.png',Buffer.from(s.split(',')[1],'base64')));
if(k===0){
const sharp=require('sharp');
const names='greeting idle blink idleGlance idleTilt idleLift idleSmile listening thinking speaking surprised concerned encouraging completed textReply'.split(' ');
fs.mkdirSync(dir+'/ade-motion',{recursive:true});
for(let i=0;i<15;i++){
let data=Buffer.from(await p.evaluate(i=>window.sprite(i),i),'base64');
await sharp(data).png({palette:true,colours:128,effort:3,dither:0}).toFile(dir+'/ade-motion/'+names[i]+'.png');
if(i===1)await sharp(dir+'/ade-motion/idle.png').extract({top:0,left:0,width:192,height:192}).png().toFile(dir+'/ade-poster.png')
}}
}
}finally{await b.close()}})()
