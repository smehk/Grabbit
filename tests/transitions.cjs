const {chromium}=require('playwright'),assert=require('assert/strict')
;(async()=>{
 const browser=await chromium.launch({args:['--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4'],channel:'msedge'})
 try{
 const page=await browser.newPage({viewport:{width:1220,height:820},reducedMotion:'no-preference'})
 page.setDefaultTimeout(3500)
 const errors=[]
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 await page.route(/^https?:/,r=>r.abort())
 await page.addInitScript(()=>{window.ipc={postMessage(raw){
 const {cmd,id}=JSON.parse(raw)
 if(cmd==='configuration'||cmd==='module')window.receive({id,value:cmd==='configuration'?{test:true,locale:'fr'}:{probe:true,whisper:true}})
 }}})
 await page.goto(require('url').pathToFileURL(process.cwd()+'/app/robot.html').href)
 const nav=page.locator('nav button')
 const done=()=>page.waitForFunction(()=>!document.documentElement.dataset.slide)
 const current=()=>nav.evaluateAll(ns=>ns.findIndex(n=>n.getAttribute('aria-current')==='page'))
 const frames=async(n,direction)=>{
  const geometry=await page.evaluate(async n=>{
   const html=document.documentElement
   document.querySelectorAll('nav button')[n].click()
   await window.change.ready
   const animations=document.getAnimations().filter(a=>a.animationName?.startsWith('tab'))
   const frame=ms=>{
    for(const a of animations){a.pause();a.currentTime=ms}
    const style=part=>getComputedStyle(html,'::view-transition-'+part+'(workspace)')
    const old=style('old'),next=style('new'),group=style('group')
    const matrix=css=>new DOMMatrixReadOnly(css.transform)
    return {from:matrix(old).f,to:matrix(next).f,blur:next.filter,
     top:matrix(group).f,left:matrix(group).e,height:parseFloat(group.height)}
   }
   const mid=frame(100),end=frame(300)
   const direction=html.dataset.slide
   for(const a of animations)a.finish()
   return {mid,end,direction}
  },n)
  await done()
  const {mid,end}=geometry
  assert.equal(geometry.direction,direction)
  assert.equal(mid.top,48)
  assert.equal(mid.left,96)
  assert.equal(mid.height,772)
  assert(Math.abs(Math.abs(mid.from-mid.to)-mid.height)<.1)
  assert(mid.from*mid.to<0)
  assert.equal(mid.from<0,direction==='down')
  assert.match(mid.blur,/blur\(0\.[0-9]+px\)/)
  assert.equal(end.to,0)
  assert.equal(end.blur,'blur(0px)')
  assert.equal(await current(),n)
 }
 await page.evaluate(()=>{
  const start=document.startViewTransition.bind(document)
  document.startViewTransition=fn=>window.change=start(fn)
 })
 const bounds=await nav.evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()))
 await frames(3,'down')
 await frames(1,'up')
 await frames(0,'up')
 assert.deepEqual(await nav.evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON())),bounds)
 // Cancel before the asynchronous page swap and in the middle of an active slide.
 await page.evaluate(()=>{
  const buttons=document.querySelectorAll('nav button')
  for(let i=0;i<120;i++)buttons[(i*5+1)%7].click()
  buttons[2].click()
 })
 await done()
 assert.equal(await current(),2)
 await page.evaluate(async()=>{
  const buttons=document.querySelectorAll('nav button')
  buttons[7].click()
  await window.change.ready
  if(window.sorter.root.shadowRoot.querySelector('dialog[open]'))throw Error('Modal during transition')
  buttons[4].click()
  await window.change.finished
 })
 assert.equal(await current(),4)
 assert.equal(await page.locator('#modal[open]').count(),0)
 await nav.nth(7).click()
 await done()
 await page.locator('#modal[open]').waitFor()
 await page.keyboard.press('Escape')
 await nav.nth(3).click()
 await page.setViewportSize({width:1280,height:800})
 await done()
 assert.equal(await current(),3)
 await nav.nth(9).click()
 await page.locator('#settings .categories button').nth(1).click()
 const toggle=page.locator('[name=tabTransitions]')
 assert(await toggle.isChecked())
 await page.locator('#motion').click()
 assert(await toggle.isDisabled())
 await page.locator('#motion').click()
 await toggle.click()
 await page.reload()
 assert(!await toggle.isChecked())
 const immediate=async n=>{
  assert.equal(await page.evaluate(n=>{
   document.querySelectorAll('nav button')[n].click()
   return document.documentElement.dataset.slide
  },n),undefined)
  assert.equal(await current(),n)
 }
 await immediate(1)
 await toggle.evaluate(el=>el.click())
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.waitForFunction(()=>!document.documentElement.classList.contains('motion-on'))
 assert(await toggle.isDisabled())
 await immediate(3)
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.waitForFunction(()=>document.documentElement.classList.contains('motion-on'))
 // Simulate a stalled capture. A late callback may never overwrite the next tab.
 await page.evaluate(()=>{
  document.startViewTransition=callback=>{
   window.late=callback
   return {ready:new Promise(()=>{}),finished:new Promise(()=>{}),skipTransition(){}}
  }
  document.querySelectorAll('nav button')[1].click()
 })
 await done()
 assert.equal(await current(),1)
 await page.evaluate(()=>{document.startViewTransition=undefined})
 await immediate(4)
 await page.evaluate(()=>window.late())
 assert.equal(await current(),4)
 await page.evaluate(()=>{document.startViewTransition=()=>{throw Error('Unavailable')}})
 await immediate(0)
 assert.deepEqual(errors,[])
 console.log('Workspace motion, rapid switching, sorter dialog, resizing, preferences and fallback OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
