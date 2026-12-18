const V=(...a)=>new T.Vector3(...a),pi=Math.PI
function mesh(g,c,x=0,y=0,z=0){let m=new T.Mesh(g,new T.MeshStandardMaterial(typeof c==='string'?{color:'#'+c,roughness:.72,side:T.DoubleSide}:{map:c,side:T.DoubleSide}));m.position.set(x,y,z);group.add(m);return m}
function ball(x,y,z,w,h,d,c){let m=mesh(new T.SphereGeometry(1,36,24),c,x,y,z);m.scale.set(w,h,d);return m}
function cord(c,r,...p){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v=>V(...v))),32,r,10,false),c)}
function band(c,y,w,d,h,x=0,z=0,top=1){let m=mesh(new T.CylinderGeometry(w*top,w,h,64),c,x,y,z);m.scale.z=d/w;return m}
function fabric(c,points,d=1,x=0,z=0){let m=mesh(new T.LatheGeometry(points.map(q=>new T.Vector2(...q)),64),c,x,0,z);m.scale.z=d;return m}
const gold='eeba60',white='fff2d6',ink='202034',hair='422330',red='b82737',silver='d8e6e9'
let sport=id>=86,anc=id>60&&id<71,dyn=id>=71&&id<=85,eth=id>4&&id<=60
let palette=('76b9a2 e67d3e b95a24 5680af e5c595 2053aa f1efe3 872535 007d78 222849 202030 245484 30437b f4e8d2 23798b 202646 9a2229 fff3e1 1e6488 162443 288dc0 41baaa a32939 223579 482c32 1d3354 a52b30 1b2633 264068 f1e5c4 267fb0 212936 a81e33 2576b1 647f94 305293 e5ded0 273d58 136957 30427d 365872 315693 382851 842934 b32629 324da4 086d8c bf263a 854626 24384e 276051 b9292a 88bfc5 156051 963c34 905a3d 5698bc 952d22 573f29 273d59 744027 91593f ac6532 693927 a97b46 704332 bf8849 bca085 947040 87553e 995630 793827 a33529 252536 9d252a 2b555a d6dfcc 526879 6a9c95 ce5230 433947 749caa 2c687c b82e2d d79a26 1f3945 f6b139 39b6aa d92d37 1b69b4 f3eadb 137961 b72e39 156b89 258bb8 9282bf dc6c29 6ba5e3 7f52aa e8e4d7').split(' ')
let C=palette[id-1],B=anc?'492f26':sport?['133559','f9ba32','20304b'][id%3]:[ink,'193550','763143','113e4d'][id%4],A=anc?'edbf80':sport?white:[red,'e79025','00aead','e54b43','69c9bb','da5671'][id%6],G=[10,16,17,29,32,37,43].includes(id)?silver:gold
function trim(y,w,d,h,x=0,z=0){
let cv=document.createElement('canvas');cv.width=1024;cv.height=64;let ct=cv.getContext('2d')
ct.fillStyle='#'+B;ct.fillRect(0,0,1024,64)
for(let i=0;i<32;i++){let u=i*32;ct.fillStyle='#'+G;ct.fillRect(u,2,32,4);ct.fillRect(u,58,32,4)
ct.save();ct.translate(u+16,32);ct.rotate(pi/4);ct.fillStyle='#'+(i%2?A:G);ct.fillRect(-12,-12,24,24);ct.fillStyle='#'+(i%2?white:B);ct.fillRect(-6,-6,12,12);ct.restore()}
let t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;band(t,y,w,d,h,x,z)}
let short=[2,87,88,89,90,91,92,93,95].includes(id),long=dyn||[5,6,8,11,14,15,21,22,23,33,42,45,48,52,53,54,58].includes(id)
let skirt=long||anc||eth&&id%3===1
for(let s of [-1,1]){
 let x=s*.106
 ball(x,.079,.044,.108,.088,.164,id===95?'183854':B)
 ball(x,.038,.045,.112,.049,.169,sport?white:'37212a')
 ball(x,.115,.115,.083,.045,.08,sport?C:A)
 if(!short)band(B,.203,.1,.111,.214,x,0,1.05)
 else band(white,.16,.093,.101,.078,x)
 band(B,short?.434:.389,.109,.126,short?.214:.327,x,0,.98)
 band(A,short?.34:.174,.11,short?.128:.115,.024,x)
 let end=sport&&![94,96,97,98,99].includes(id)||id===2||anc?.816:.571
 let sleeve=fabric(C,[[0,end],[long?.107:.077,end],[.087,.77],[.095,.912],[.092,.962],[.074,1.005],[.02,1.019],[0,1.02]])
 if(end>.8)sleeve.geometry=new T.LatheGeometry([[0,end],[.087,end],[.091,.926],[.092,.962],[.074,1.005],[.064,1.01],[0,1.023]].map(p=>new T.Vector2(...p)),48)
 let pivot=new T.Group();group.add(pivot);pivot.add(sleeve);sleeve.position.y=-.945;pivot.position.set(s*.186,.945,0);pivot.rotation.z=s*.328
 let cuff=band(A,end+.024,long?.11:.089,long?.11:.089,.046);pivot.add(cuff);cuff.position.y-=.945
 let hem=band(sport?B:G,end+.048,long?.109:.09,long?.109:.09,.012);pivot.add(hem);hem.position.y-=.945
}
band(B,.478,.21,.15,.059);fabric(C,[[0,.485],[.214,.485],[.224,.565],[.224,.69],[.208,.82],[.232,.936],[.219,.997],[.161,1.032],[.08,1.058],[0,1.058]],.79)
band(B,1.047,.113,.105,.047,0,0,.8)
band(A,1.07,.091,.088,.012)
if(skirt){
 let y=long?.14+.028*(id%4):.344,w=long?.29:.257
 fabric(C,[[0,y],[w,y],[.231,.524],[.229,.635],[.19,.67]],.79)
 trim(y+.038,w+.001,w*.79+.002,.075)
 band(G,y+.084,w-.005,(w-.005)*.79,.012)
}
if(!sport){
band(B,.667,.235,.19,.085);band(G,.702,.236,.191,.012);band(A,.633,.236,.191,.015)
ball(0,.667,.193,.041,.039,.014,G);ball(0,.667,.207,.022,.021,.01,A)
let cross=dyn||anc||[5,6,8,13,14,18,21,34,42,49,58].includes(id)
if(cross){
cord(B,.023,[.075,1.038,.07],[.071,.982,.162],[0,.9,.18],[-.143,.713,.136])
cord(B,.028,[-.078,1.04,.07],[-.09,.98,.158],[0,.893,.19],[.145,.713,.139])
cord(G,.006,[-.08,1.04,.094],[-.09,.98,.186],[0,.893,.218],[.145,.713,.166])
}else{
cord(B,.022,[0,1.045,.098],[0,.986,.173],[0,.84,.17],[0,.7,.18])
for(let i=0;i<4;i++){let y=.95-i*.062;ball(0,y,.19,.048,.009,.012,G);ball(.043,y,.194,.013,.013,.012,G)}
}
if(eth){if(id%3===0||id%5===0){for(let s of [-1,1]){cord(G,.008,[s*.105,1.023,-.067],[s*.14,.949,-.139],[0,.764,-.172]);for(let l=0;l<4;l++)ball(s*(.012+l*.018),.795+l*.026,-.175,.012,.014,.011,A)}} for(let j=0;j<13;j++){let t=j*pi/12;ball(.144*Math.cos(t),1.01-.18*Math.sin(t),.133+.07*Math.sin(t),.014,.016,.014,j%3?G:A)}
ball(0,.805,.207,.035,.04,.013,G);ball(0,.805,.22,.02,.025,.009,A)}
if(!skirt)trim(.512,.228,.181,.054)
}

// Hair and headwear
ball(0,1.536,-.072,.273,.214,.239,hair)
for(let s of [-1,1])ball(.242*s,1.46,0,.043,.125,.146,hair)
ball(0,1.58,-.008,.281,.195,.275,hair); if(![4,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,85,87,94,95,98,99,100].includes(id))for(let i=-3;i<=3;i++){let x=i*.061;ball(x,1.628+.012*Math.abs(i),.199-x*x*1.35,.07,.092+(i+3)%3*.014,.068,hair).rotation.z=-.42}
let hat=[0,0,1,0,2,0,3,1,2,1,4,3,1,3,5,6,3,1,4,2,3,2,0,1,4,1,2,4,2,3,1,3,1,2,3,2,1,2,1,2,3,1,5,2,1,2,3,2,1,3,1,1,3,6,2,1,3,2,1,4,1][id]||0
if(dyn||id===5){
ball(0,1.805,-.026,.111,.111,.113,hair)
band(G,1.771,.106,.11,.037,0,-.026)
cord(G,.011,[-.17,1.815,0],[0,1.82,0],[.17,1.826,0])
if([71,72,73,74].includes(id)){band(ink,1.825,.164,.155,.16);let top=mesh(new T.BoxGeometry(.412,.026,.416),ink,0,1.912,0)
for(let j=-4;j<=4;j++)for(let l=0;l<6;l++)ball(j*.043,1.887-l*.025,.206,.009,.013,.009,l%2?G:red)}
if([76,77,79,80,81,82,84].includes(id)){band(ink,1.72,.252,.248,.17,0,0,.78);for(let s of [-1,1])ball(s*.268,1.709,-.09,.187,.043,.034,ink).rotation.z=s*(id===82?0:.32)}
if(id===85)hat=3
}
if(hat||id===4){
let col=id===4?C:hat===4?silver:hat===5?ink:id===85?red:C
ball(0,1.634,0,.295,hat===3?.274:.211,.298,col)
if([1,2,4,5].includes(hat))band(col,1.724,.284,.293,.177,0,0,hat===4?1.12:.9)
if(hat===6||hat===3)band(col,1.755,hat===6?.416:.316,.327,.247,0,0,.09)
trim(1.634,.303,.307,.083)
if(hat===4||hat===5)for(let j=-4;j<=4;j++){let t=j*.326;ball(.309*Math.sin(t),1.753,.309*Math.cos(t),.037,.044,.035,j%2?G:A);ball(.32*Math.sin(t),1.84,.32*Math.cos(t),.033,.084,.033,G)}
if(hat===3||id===4)ball(0,1.913,0,.057,.061,.057,id===4?white:A)
if(hat===1||hat===2)for(let s of [-1,1]){ball(s*.298,1.608,0,.026,.032,.03,G);cord(A,.012,[s*.3,1.604,0],[s*.35,1.524,-.01],[s*.35,1.404,0]);band(A,1.369,.028,.029,.084,s*.35,0,.34)}
}
if(id===3){ball(0,1.687,0,.309,.134,.31,B);ball(0,1.819,0,.03,.021,.03,A)} if(id===1||id===4){band(A,1.048,.159,.147,.072);cord(A,.04,[.11,1.04,.112],[.142,.916,.156],[.16,.765,.137])}
if(id===2||[88,91,92,93].includes(id))band(A,1.62,.297,.295,.052)
if(anc){for(let j=0;j<id-59;j++){let t=j*.63;ball(.21*Math.cos(t),1.685,.206*Math.sin(t),.077,.102,.072,hair)}for(let j=0;j<12;j++){let t=j*pi/6;ball(.235*Math.sin(t),.42,.189*Math.cos(t),.059,.091,.045,j%2?C:B)}
cord('835333',.025,[.325,.168,.1],[.326,.552,.09],[.355,1.07,.08]);ball(.356,1.11,.08,.066,.135,.05,id<66?'8b8274':'73624d')}
if(sport){
let cv=document.createElement('canvas');cv.width=cv.height=256;let ctx=cv.getContext('2d');ctx.fillStyle=id===100||id===91?'#133559':'white';ctx.textAlign='center';ctx.font='bold 48px Arial';ctx.fillText('A D E',128,60);ctx.font='bold 148px Arial';ctx.fillText(String(id-85).padStart(2,'0'),128,206)
let tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace
for(let s of [-1,1]){let m=mesh(new T.PlaneGeometry(.184,.19),tex,0,.842,s*.186);m.material.transparent=true;m.rotation.y=s===1?0:pi}
band(B,.52,.227,.181,.045)
if([87,99,100].includes(id)){ball(0,1.651,0,.295,.19,.3,B);ball(0,1.613,.256,.238,.024,.166,C);ball(0,1.84,0,.022,.017,.022,C)}
if([94,95,98].includes(id)){ball(0,1.641,0,.312,.213,.307,C);band(B,1.59,.316,.311,.047);for(let s of [-1,1]){ball(s*.106,1.606,.292,.112,.07,.047,B);ball(s*.106,1.609,.305,.098,.054,.045,'58bfde')}}
if([87,89,90,92].includes(id)){let R=id===92?.064:.143,x=.355,y=.471,z=.169;ball(x,y,z,R,R,R,id===89?'e16a20':id===92?'c4d443':white)
for(let j=0;j<3;j++){let m=mesh(new T.TorusGeometry(R,.005,8,56),id===87?C:B,x,y,z);m.rotation.y=j*pi/3}
if(id===90)ball(x,y,z+R,.044,.043,.009,ink)}
if([91,92,93].includes(id)){cord(B,.017,[-.323,.47,.074],[-.356,.72,.084],[-.391,.87,.088]);let m=mesh(new T.TorusGeometry(.117,.012,10,48),A,-.394,.962,.09);m.scale.y=1.22
if(id===93)ball(-.394,.962,.09,.116,.14,.012,red)
else for(let j=-4;j<=4;j++){let u=j*.022,v=Math.sqrt(.117**2-u*u);cord(B,.002,[-.394+u,.962-v*1.22,.09],[-.394+u,.962,.09],[-.394+u,.962+v*1.22,.09]);cord(B,.002,[-.394-v,.962+u*1.22,.09],[-.394,.962+u*1.22,.09],[-.394+v,.962+u*1.22,.09])}}
if(id===100)band('c88648',.81,.019,.019,.709,.34,.083,2.4)
if([97,98].includes(id)){ball(0,.788,-.216,.223,.261,.119,B);for(let s of [-1,1])band(ink,.443,.01,.01,.87,s*.33,.077)}
if(id===98)for(let s of [-1,1])ball(.111*s,-.013,.064,.109,.019,.539,A);if(id===96){band("83539d",.52,.083,.083,.72,.367,.085);for(let y of [.29,.74])band(A,y,.086,.086,.042,.367,.085)} if(id===99){ball(.377,.519,.071,.114,.45,.045,A);for(let s of [-1,1])for(let u of [-1,1])ball(.377+s*.081,.519+u*.285,.122,.025,.024,.023,B)}
if(id===86)for(let s of [-1,1]){band(ink,.52,.021,.021,.28,.333*s,.09);for(let u of [-1,1])band(B,.52+u*.105,.086,.086,.063,s*.333,.09)}
}




