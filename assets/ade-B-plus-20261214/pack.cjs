const sharp=require('sharp'),fs=require('fs');
(async()=>{let dir='rendered/',dest=dir+'mini/';fs.mkdirSync(dest+'ade-motion',{recursive:true});
for(let name of fs.readdirSync(dir+'ade-motion'))await sharp(dir+'ade-motion/'+name).resize(640,256).png({palette:true,colours:96,effort:6,dither:0}).toFile(dest+'ade-motion/'+name);
await sharp(dest+'ade-motion/idle.png').extract({left:0,top:0,width:128,height:128}).png().toFile(dest+'ade-poster.png')
})()
