window.addEventListener('load',async()=>{
 const report=text=>window.ipc.postMessage(JSON.stringify({cmd:'report',text}))
 try{
 const wait=()=>new Promise(resolve=>setTimeout(resolve,850))
 await wait()
 const start=[innerWidth,innerHeight]
 const btn=document.querySelector('#maximize')
 btn.click()
 await wait()
 const large=[innerWidth,innerHeight]
 btn.click()
 await wait()
 if(large[0]<start[0]||large[1]<start[1]||large[0]===start[0]&&large[1]===start[1]||Math.abs(start[0]-innerWidth)>2||Math.abs(start[1]-innerHeight)>2)throw Error('Dimensions '+[start,large,innerWidth,innerHeight])
 const folder=await native('test_dir')+'/sort-check'
 const sort=(action,params)=>native('sort',{action,...params})
 const {items}=await sort('scan',{folder})
 if(items.length!==3)throw Error('scan '+items.length)
 const dup=await sort('duplicates',{ids:items.map(x=>x.id)})
 if(dup.matches.length!==3||dup.matches.filter(x=>x[1]==='Exact').length!==2)throw Error(JSON.stringify(dup))
 const f=items[0]
 const info=await sort('info',{source:f.id})
 if(!info.media?.streams?.some(x=>x.width===960&&x.height===540))throw Error('Metadata '+JSON.stringify(info))
 const engines=[]
 for(const encoder of ['Auto','CPU']){
  let backend
  const file=await native('session',{action:'render',source:f.id,ext:'mp4',size:3,preset:'Qualité',encoder},e=>{if(e.encoder)backend=e.encoder})
  if(!file.size||file.size>3000000||!backend||encoder==='CPU'&&backend!=='CPU')throw Error('compression '+encoder)
  engines.push(backend)
 }
 const args={source:f.id,stamp:f.stamp,name:'check',copy:true}
 const preview=await native('session',{action:'render',source:f.id,ext:'mp4',crop:[0,0,.5,1],size:2,edits:[1,3,5,7].map(a=>({type:'cut',a,b:a+1})).concat({type:'mute',a:9,b:10})})
 const saved=await sort('save',{...args,preview:preview.id})
 if(!saved.size||saved.size>2000000)throw Error('size')
 const rename=await sort('save',{name:'edited',source:saved.id,stamp:saved.stamp,copy:false})
 const replacement=await sort('save',{...args,copy:false,name:'edited',preview:preview.id,source:rename.id,stamp:rename.stamp})
 if(replacement.size!==saved.size)throw Error('replace')
 const copy=await sort('save',args)
 if(!copy.path.includes('sort-check'))throw Error('path')
 await sort('trash',{source:copy.id,stamp:copy.stamp})
 report('TRI OK '+[start,large,innerWidth,innerHeight,info.media.streams[0].codec_name,...engines])
 }catch(e){report('TRI ERROR '+e.message)}
})
