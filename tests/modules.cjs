const {chromium}=require('playwright'),assert=require('assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
 const page=await browser.newPage({reducedMotion:'reduce',viewport:{width:1220,height:820}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route(/^https?:/,r=>r.abort())
 await page.addInitScript(()=>{
  const state={whisper:false,probe:false}
  window.ipc={postMessage(raw){
   const {cmd,id,action,module}=JSON.parse(raw)
   const reply=value=>window.receive({id,value})
   if(cmd==='configuration')return reply({test:true})
   if(cmd!=='module')return
   if(action==='list')return reply({...state})
   if(action==='remove')return reply(state[module]=false)
   window.receive({id,event:{progress:.43}})
   window.finish=()=>reply(state[module]=true)
  }}
 })
 await page.goto(require('url').pathToFileURL(process.cwd()+'/app/robot.html').href)
 await page.locator('.toolLink').nth(4).click()
 const button='#modulePrompt button'
 await page.waitForSelector(button)
 assert(!await page.isVisible('#drop'))
 await page.screenshot({path:'captures/whisper.png'})
 await page.click(button)
 assert.equal(await page.locator('#modulePrompt progress').evaluate(p=>p.value),43)
 await page.screenshot({path:'captures/installation.png'})
 await page.click('nav button:last-child')
 await page.click('.categories button:last-child')
 await page.evaluate(()=>finish())
 await page.waitForSelector('#pane .removeModule')
 await page.screenshot({path:'captures/addons.png'})
 await page.keyboard.press('Escape')
 assert(await page.isVisible('#drop'))
 await page.locator('.toolLink').nth(0).click()
 await page.click(button)
 await page.evaluate(()=>finish())
 for(const b of await page.locator('.toolLink').all()){
  await b.click()
  assert(await page.isVisible('#drop'))
 }
 await page.click('nav button:last-child')
 await page.click('.categories button:last-child')
 page.once('dialog',d=>d.accept())
 await page.locator('#pane [data-module=probe] button').click()
 await page.keyboard.press('Escape')
 // Upscale uses Upscayl and FFmpeg directly, without the optional FFprobe module.
 assert(await page.isVisible('[data-tool="7"] #drop'))
 await page.locator('[data-tool-icon="convert"]').click()
 await page.waitForSelector(button)
 await page.locator('.toolLink').nth(4).click()
 assert(await page.isVisible('#drop'))
 assert.deepEqual(errors,[])
 console.log('Install, progress, cross-tab, remove, shared tools: OK')
 }finally{await browser.close()}
})()
