const fs=require('fs')
let s=fs.readFileSync('../ade-B-plus-20261214/render.cjs','utf8').split('if(k===0){')[0].replace('launch({','launch({channel:"msedge",').replace("'preview'+s","'../../models/ade-natural-hands-20261124/homepage'+s").replace('let k=0','let k=1').replace('let imgs=await','await')
s+=`
let body=root.children.at(-1).geometry.attributes.position; const original=body.array.slice();cancelAnimationFrame(a.frame);a.resizeObserver.disconnect();a.intersectionObserver?.disconnect();a.schedule=()=>{};
let r=a.renderer;r.setPixelRatio(1);r.setSize(520,660);scene.background=new T.Color(0xf8f7f2);
console.log('height',h)
window.make=(id)=>{
let lo=[2,86,87,88,89,90,91,92,93,95,100].includes(id)||id>=61&&id<71?.766:.54;for(let i=0;i<body.count;i++){let y=body.getY(i);body.setZ(i,original[3*i+2]*(1-.55*Math.max(0,Math.min(1,(y-lo)*25,(1.035-y)*25))))}body.needsUpdate=true;let group=new T.Group();root.add(group);
${fs.readFileSync('dress.js','utf8')}
let arr=[],cam=new T.OrthographicCamera(-.91,.91,1.155,-1.155,.01,20);cam.position.set(0,1.065,6)
for(let i=0;i<3;i++){root.rotation.y=[0,-Math.PI/2,Math.PI][i];r.render(scene,cam);arr.push(r.domElement.toDataURL('image/png').split(',')[1])}
root.remove(group);group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}});return arr}
},k);
for(let id of process.argv.slice(2).map(Number)){
let imgs=await p.evaluate(i=>window.make(i),id);imgs.forEach((v,j)=>fs.writeFileSync(dir+'/'+id+'-'+j+'.png',Buffer.from(v,'base64')));console.log(id)
}
}}finally{await b.close()}})()`
eval(s)



