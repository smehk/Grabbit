const {chromium}=require('playwright'),assert=require('assert/strict')
;(async()=>{
 const browser=await chromium.launch({args:['--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4'],channel:'msedge'})
 try{
 const page=await browser.newPage({viewport:{width:1220,height:820},reducedMotion:'no-preference'})
 page.setDefaultTimeout(4000)
 const errors=[]
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 await page.route(/^https?:/,r=>r.abort())
 await page.addInitScript(()=>{
  window.calls=[]
  const wav=new Uint8Array(44+8000*12),data=new DataView(wav.buffer)
  const tag=(i,t)=>{for(const c of t)wav[i++]=c.charCodeAt(0)}
  tag(0,'RIFF');tag(8,'WAVEfmt ');tag(36,'data')
  for(const [i,n] of [[4,wav.length-8],[16,16],[24,8000],[28,8000],[40,wav.length-44]])data.setUint32(i,n,true)
  for(const [i,n] of [[20,1],[22,1],[32,1],[34,8]])data.setUint16(i,n,true)
  wav.fill(128,44)
  const url=URL.createObjectURL(new Blob([wav],{type:'audio/wav'}))
  window.ipc={postMessage(raw){
   const msg=JSON.parse(raw),{cmd,id,action,ext}=msg
   const reply=value=>setTimeout(()=>receive({id,value}),40)
   if(cmd==='configuration')return reply({test:true,locale:'fr'})
   if(cmd==='module')return reply({whisper:true,probe:true,ai:true})

   calls.push(msg)
   if(cmd==='run')return
   const entry=n=>({id:n,url,name:'Test '+n+'.wav',size:700000000,path:'Test '+n,stamp:'1'})
   if(cmd==='folder')return reply('C:/Clips')
   if(action==='scan'){
    const c=document.createElement('canvas');c.width=84;c.height=120
    const portrait=c.toDataURL()
    c.width=1920;c.height=1080
    return reply({items:[entry(0),{...entry(1),url:portrait,name:'Portrait.png'},{...entry(2),url:c.toDataURL(),name:'Landscape.png'}]})
   }
   return reply(null)
  }}
 })
 await page.goto(require('url').pathToFileURL(process.cwd()+'/app/robot.html').href)
 const click=s=>page.locator(s).first().click()
 const motion=async selector=>page.locator(selector).first().evaluate(el=>el.getAnimations({subtree:true}).filter(a=>a.id==='grabbitPanel').length)
 const bars=page.locator('.selectors [data-glyph="quality"]')
 await page.locator('#videoQuality').hover()
 await page.waitForTimeout(115)
 assert(await bars.evaluate(el=>el.getAnimations({subtree:true}).length===4))
 await page.fill('.field textarea','https://example.org/a\nhttps://example.org/b\nhttps://example.org/c')
 await click('.bar .right')
 await page.waitForSelector('.transfer')
 await page.evaluate(()=>{
  for(const job of calls.filter(c=>c.cmd==='run')){
   for(let i=0;i<=70;i++)receive({id:job.id,event:{progress:i/100}})
  }
 })
 await page.waitForTimeout(300)
 const track=page.locator('.transfer .track').first()
 assert.equal(await track.getAttribute('aria-valuenow'),'70')
 const ratio=await track.evaluate(el=>el.firstElementChild.getBoundingClientRect().width/el.getBoundingClientRect().width)
 assert(Math.abs(.7-ratio)<.001)
 await click('.inspect')
 assert(await motion('.extra'))
 await click('.inspect')
 await click('nav button:last-child')
 await click('#settings .categories button:nth-child(2)')
 assert(await motion('#pane'))
 await click('[name=tabTransitions]')
 await click('#settings .categories button:nth-child(3)')
 assert.equal(await motion('#pane'),0)
 await click('#settings .categories button:nth-child(2)')
 await click('[name=tabTransitions]')
 await page.keyboard.press('Escape')
 await click('.sortLink')
 await click('#modal button:has-text("Choisir")')
 await page.locator('#modal button:has-text("Clips")').waitFor()
 await click('#modal button:has-text("Commencer")')
 await page.waitForSelector('.locate')
 const icons=async keys=>{
  for(const key of keys){
   const icon=page.locator('button:enabled svg[data-mark="'+key+'"]').first()
   const box=await icon.boundingBox()
   await icon.hover()
   await page.waitForTimeout(120)
   assert(await icon.evaluate(e=>e.getAnimations({subtree:true}).length>0),key)
   assert.deepEqual(await icon.boundingBox(),box)
  }
 }
 await icons(['folder','reveal','copy','save','undo','settings','cut','compress'])
 await click('button[title="Couper et son"]')
 assert(await motion('aside.actions.editing'))
 await click('button[title="Retour"]')
 await click('button[title="Suivant"]')
 await icons(['crop'])
 await click('button[title="Recadrer"]')
 assert(await motion('aside.actions.editing'))
 await click('button[title="Retour"]')
 await click('button[title="Liste"]')
 await page.waitForTimeout(190)
 await click('.entry input')
 assert(await motion('.tools'))
 await page.waitForTimeout(210)
 await page.locator('.entry input').nth(1).click()
 assert.equal(await motion('.tools'),0)
 await click('button[title="Individuel"]')
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.waitForFunction(()=>!document.documentElement.classList.contains('motion-on'))
 await page.locator('.locate').hover()
 await page.waitForTimeout(100)
 assert.equal(await page.locator('.locate').evaluate(el=>el.getAnimations({subtree:true}).length),0)
 assert.deepEqual(errors,[])
 console.log('Queue progress, panels, sorter gestures, multiple selection and reduced motion OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
