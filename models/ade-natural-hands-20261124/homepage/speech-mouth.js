import * as THREE from 'three';

// Ade c61c579 and 84aedc8, in the head pivot's local coordinates.
// Half-width, aperture, corner lift, roundness, lip projection.
export const visemes = {
  closed: [.056,.0038,.010,0,0],
  pressed: [.050,.004,.003,0,.001],
  ah: [.055,.038,.007,.35,.001],
  ee: [.067,.013,.012,0,0],
  oh: [.034,.035,.002,.96,.004],
  oo: [.024,.018,.001,1,.007],
  teeth: [.053,.009,.006,.15,.001]
};
export function createMouth(model) {
  const lip=model.getObjectByName('Sculpted_smile');
  const inside=model.getObjectByName('Soft_open_smile');
  if(!lip || !inside) return null;
  const group=new THREE.Group();
  group.name='Ade speech lips';
  lip.material=lip.material.clone();
  lip.add(group);
  group.visible=false;
  // Three curved surfaces, with a continuous rim and recessed enamel and tongue.
  const layers=['cavity','enamel','tongue'].map((name,k)=>{
    const g=new THREE.BufferGeometry(),indices=[],colors=[];
    for(let i=0;i<=48;i++)for(let j=0;j<=8;j++){
      const n=i*9+j;
      if(i&&j)indices.push(n-10,n-1,n,n-10,n,n-9);
      const c=new THREE.Color(k===1?0xffead5:k===2?0xdf7870:0x59222a);
      if(!k)c.lerp(new THREE.Color(0x371824),j/8);
      colors.push(c.r,c.g,c.b);
    }
    g.setIndex(indices);
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(colors.length),3));
    const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
    mesh.name=name;mesh.frustumCulled=false;group.add(mesh);
    return mesh;
  });
  return function pose(active,frame){
    group.visible=active;
    // Keep parent visible but suppress its original stroke during speech.
    lip.material.colorWrite=!active;
    lip.material.depthWrite=!active;
    inside.visible=!active;
    if(!active)return;
    const {open,spread=0,round=0,press=0}=frame;
    const wide=Math.min(1,spread*1.6),pucker=Math.min(1,round);
    const weights={closed:1-open,ah:open*(1-pucker)*(1-wide),
      ee:open*(1-pucker)*wide,oh:open*pucker*(1-pucker),oo:open*pucker*pucker,
      teeth:0,pressed:0};
    if(frame.pose && Object.hasOwn(visemes,frame.pose)){
      const amount=frame.pose==='pressed'?press:open;
      for(const key in weights)weights[key]=0;
      weights.closed=1-amount;weights[frame.pose]+=amount;
    }
    const [width,height,lift,curve,depth]=visemes.closed.map((_,i)=>
      Object.keys(weights).reduce((sum,key)=>sum+weights[key]*visemes[key][i],0));
    for(let k=0;k<layers.length;k++){
      const mesh=layers[k],pos=mesh.geometry.attributes.position;
      mesh.visible=!k || (k===1?height>.008&&curve<.58:height>.015);
      if(!mesh.visible)continue;
      for(let i=0;i<=48;i++){
        const u=i/24-1,t=u*(!k?1:k===1?.71:.73);
        const x=-.004+t*width,arch=1-t*t;
        const h=height*((1-curve)*arch+curve*Math.sqrt(arch))+.001;
        const top=1.441+lift*t*t+(height-.004)*(.26+.2*curve)*((1-curve)*arch+curve*Math.sqrt(arch));
        for(let j=0;j<=8;j++){
          let v=j/8;
          if(k===1)v=.80+(v-.5)*.29*(1-u*u);
          if(k===2)v=.09+v*.21*(1-u*u);
          const y=top-h*(1-v),dy=y-1.44;
          const z=.230+.82*dy-5*dy*dy-2.45*x*x+depth*arch+(k?.0009:0);
          pos.setXYZ(i*9+j,x,y,z);
        }
      }
      pos.needsUpdate=true;
    }
  };
}
