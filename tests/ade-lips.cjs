// Run with Node, Playwright and Edge: node tests/ade-lips.cjs <integrated Detishuo site root>
// Requires web/index.html, public/voice-05, public/ade-chat-assets and public/ade-home-3d.
// Local intercepted playback only. Measures morph writes against the browser audio clock.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--mute-audio','--autoplay-policy=no-user-gesture-required']});
 try{
 const page=await browser.newPage({viewport:{width:1080,height:940}});
 page.on('pageerror',err=>console.log(err.message.slice(0,120)));
 const clip=JSON.parse(fs.readFileSync(path.join(root,'public/voice-05/manifest.json'))).clips[0];
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url()),p=u.pathname;
  if(u.host!=='127.0.0.1:4916')return r.abort();
  if(p==='/api/ade/chat'&&r.request().method()==='POST')return r.fulfill({body:'data: '+JSON.stringify({delta:clip.text,prerecorded:true})+'\n\ndata: {"done":true}\n\n',contentType:'text/event-stream'});
  if(p.startsWith('/api/'))return r.fulfill({json:{ready:true,tts:true,authenticated:false}});
  const file=path.join(root,p==='/'?'web/index.html':'public'+p);
  if(!fs.existsSync(file)||!fs.statSync(file).isFile())return r.fulfill({status:404});
  if(p.endsWith('/home-avatar.js'))return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(file,'utf8').replace('this.host = host;', 'window.modelProbe=this;this.host = host;').replace('this.renderer.render(this.scene, this.camera);\n    if (moving)',`const nodes=this.morphs||this.faceChannels.map(c=>c.node);
    const mouth=Math.max(...nodes.map(n=>n.morphTargetInfluences[n.morphTargetDictionary.smileOpen]||0));
    window.framesLog.push([performance.now(),this.mode,mouth,window.outputTime?.()]);
    this.renderer.render(this.scene, this.camera);
    if (moving)`)});
  return r.fulfill({path:file});
 });
 await page.addInitScript(()=>{window.framesLog=[];
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer?.duration>1){
    const rate=this.buffer.sampleRate,pcm=this.buffer.getChannelData(0);
    // Keep the first second of the real recording, then inject four calibration bursts.
    for(let i=rate;i<pcm.length;i++)pcm[i]=((i/rate-1)%0.4>=.15&&(i/rate-1)%0.4<.30)?.15*Math.sin(2*Math.PI*320*i/rate):0;
    const ctx=this.context,base=args[0];
    parent.outputTime=()=>{const t=ctx.getOutputTimestamp();if(!t.performanceTime)return null;return (t.contextTime-base)*1000+performance.now()-t.performanceTime};
   }
   return start.apply(this,args);
  };window.addEventListener('message',e=>{if(e.data?.mode==='talk'&&!window.started)window.started=performance.now()})});
 await page.goto('http://127.0.0.1:4916/');
 await page.waitForTimeout(1600);
 await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelector('#brandSplash')?.classList.add('hidden')});
 await page.waitForFunction(()=>window.modelProbe?.model&&!modelProbe.paused,null,{timeout:10000});
 const chat=page.frames().find(f=>f.url().includes('ade-chat.html'));
 await chat.fill('#input','测试',{timeout:5000});await chat.evaluate(()=>document.querySelector('#send').click());
 await page.waitForTimeout(2900);
 const result=await page.evaluate(()=>({start:window.started,log:framesLog.filter(r=>r[1]==='talk'),mode:modelProbe.mode,visible:modelProbe.visible}));
 console.log(result.mode,result.visible,result.log.length,result.log.slice(0,3),result.start);
 assert(result.log.some(r=>r[3]>0&&r[3]<1000&&r[2]>.1));
 const offsets=[];
 for(let i=0;i<4;i++){
  const t=1150+400*i;
  const on=result.log.find(r=>r[3]>=t-40&&r[2]>.1);
  const off=result.log.find(r=>r[3]>=t+110&&r[2]<.01);
  offsets.push([Math.round(on[3]-t),Math.round(off[3]-t-150)]);
 }
 console.log('model minus audio clock in ms [open,close]',offsets);
 assert(offsets.flat().every(v=>Math.abs(v)<=50));
 await chat.evaluate(()=>document.querySelector('#stop').click());
 await page.waitForTimeout(500);
 const last=await page.evaluate(()=>framesLog.at(-1));console.log('stop',last);assert.equal(last[2],0);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
