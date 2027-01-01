const {chromium}=require('playwright'),assert=require('assert/strict')
;(async()=>{
 const browser=await chromium.launch({args:['--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4'],channel:'msedge'})
 try{
 const page=await browser.newPage({viewport:{width:1140,height:750}})
 page.setDefaultTimeout(4000)
 const errors=[]
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 await page.route(/^https?:/,r=>r.abort())
 await page.addInitScript(()=>{
  const url=URL.createObjectURL(new Blob(['unloaded'],{type:'video/mp4'}))
  window.ipc={postMessage(raw){
   const msg=JSON.parse(raw),{cmd,id,action,ext}=msg
   const reply=value=>setTimeout(()=>receive({id,value}),40)
   if(cmd==='configuration')return reply({test:true,locale:'fr'})
   if(cmd==='module')return reply({whisper:true,probe:true,ai:true})

   if(cmd==='folder')return reply('C:/Clips')
   if(action==='scan')return reply({items:Array.from({length:2000},(_,id)=>({
    id,url,name:'Clip '+id+'.mp4',size:7000000,path:'Test '+id,stamp:'1'
   }))})
   return reply(null)
  }}
 })
 await page.goto(require('url').pathToFileURL(process.cwd()+'/app/robot.html').href)
 const click=s=>page.locator(s).first().click()
 await click('.sortLink')
 await click('#modal button:has-text("Choisir")')
 await page.locator('#modal button:has-text("Clips")').waitFor()
 await click('#modal button:has-text("Commencer")')
 await page.locator('.locate').waitFor()
 const report=await page.evaluate(async()=>{
  const root=sorter.root.shadowRoot,wait=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  const click=title=>root.querySelector('[title="'+title+'"]').click()
  const times=[],sel=[],counts=[]
  for(let n=0;n<5;n++){
   if(n){click('Individuel');await wait()}
   const t=performance.now()
   click('Liste')
   await wait()
   times.push(Math.round(performance.now()-t))
   counts.push(root.querySelectorAll('.thumb video').length)
   const b=performance.now()
   for(const el of [...root.querySelectorAll('.entry input')].slice(0,25))el.click()
   sel.push(Math.round(performance.now()-b))
   if(root.querySelectorAll('.chosen').length!==25)throw Error('selection')
  }
  click('Galerie');await wait()
  const grid=root.querySelector('.tiles')
  grid.scrollTop=grid.scrollHeight
  await new Promise(r=>setTimeout(r,300))
  if(!root.querySelector('.tiles .entry:last-child video'))throw Error('last entry not loaded')
  const check=root.querySelector('#all')
  check.click()
  if(root.querySelectorAll('.chosen').length!==2000)throw Error('select all')
  check.click()
  if(root.querySelectorAll('.chosen').length)throw Error('clear selection')
  return {times,sel,counts}
 })
 assert(report.counts.every(n=>n<50))
 console.log(report)
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
