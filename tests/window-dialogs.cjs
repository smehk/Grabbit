const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 const page=await browser.newPage({viewport:{width:1160,height:750},reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(3500)
 try{
  await page.route(/^https?:/,r=>r.abort())
  await page.addInitScript(()=>{
   window.commands=[]
   window.ipc={postMessage(raw){
    const m=JSON.parse(raw)
    if(['drag','maximize','minimize','resize','close'].includes(m.cmd)){
     commands.push(m.edge||m.cmd)
     return
    }
    const value=m.cmd==='configuration'?{test:true,locale:'fr'}:m.cmd==='module'?{probe:true,whisper:true}:m.action==='upModels'?[]:null
    setTimeout(()=>receive({id:m.id,value}),10)
   }}
  })
  await page.goto(pathToFileURL(process.cwd()+'/app/robot.html').href)
  const mouse=page.mouse
  const expect=async(...commands)=>assert.deepEqual(await page.evaluate(()=>window.commands.splice(0)),commands)
  async function controls(){
   await mouse.move(450,22)
   await mouse.down()
   await mouse.move(479,26,{steps:4})
   await mouse.up()
   await expect('drag')
   await mouse.dblclick(500,23)
   await expect('maximize')
   const {width:w,height:h}=page.viewportSize()
   for(const [x,y,edge] of [[1,1,'nw'],[w/2,2,'n'],[w-2,1,'ne'],[2,h/2,'w'],[w-2,h/2,'e'],[1,h-2,'sw'],[w/2,h-2,'s'],[w-2,h-2,'se']]){
    await mouse.click(x,y)
    await expect(edge)
   }
   for(const [offset,action] of [[120,'minimize'],[72,'maximize'],[24,'close']]){
    await mouse.click(w-offset,23)
    await expect(action)
   }
   await page.evaluate(()=>window.windowState(true))
   await mouse.click(w-72,1)
   await expect('maximize')
   await page.evaluate(()=>window.windowState(false))
  }
  await controls()
  await page.locator('[data-tool-icon=upscale]').click()
  await page.locator('.upCurrent').click()
  for(const [width,height] of [[1160,750],[840,590],[2560,1392]]){
   await page.setViewportSize({width,height})
   await controls()
   assert(await page.locator('.upMenu').isVisible())
  }
  await page.locator('.upMenu .upCard').nth(2).click()
  assert.equal(await page.locator('.upModel').inputValue(),'upscayl-lite-4x')
  await page.locator('.upCurrent').click()
  await mouse.click(60,400)
  assert(!await page.locator('.upMenu').isVisible())
  await page.setViewportSize({width:1160,height:750})
  for(const [trigger,dialog] of [['nav button:last-child','#settings'],['nav button:nth-last-child(2)','#recentFiles'],['.sortLink','#modal']]){
   await page.locator(trigger).click()
   await page.locator(dialog+'[open]').waitFor()
   await controls()
   assert(await page.locator(dialog+'[open]').isVisible())
   await page.keyboard.press('Escape')
   await page.locator(dialog+'[open]').waitFor({state:'hidden'})
  }
  await expect()
  assert.deepEqual(errors,[])
  console.log('Frame commands, 8 resize zones, modal isolation, normal dismissal and selection OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
