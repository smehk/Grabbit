const {chromium}=require('playwright'),assert=require('assert/strict')
;(async()=>{
 const browser=await chromium.launch({args:['--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4'],channel:'msedge'})
 try{
 const page=await browser.newPage({viewport:{width:1220,height:820},reducedMotion:'no-preference'})
 page.setDefaultTimeout(3500)
 const errors=[]
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 await page.route(/^https?:/,r=>r.abort())
 await page.goto(require('url').pathToFileURL(process.cwd()+'/app/robot.html').href)
 const nav=page.locator('nav button')
 const icons=page.locator('nav button svg[data-glyph]')
 const names=await icons.evaluateAll(nodes=>nodes.map(n=>n.dataset.glyph))
 assert.deepEqual(names,['download','convert','compress','cut','gif','transcript','tracks','sort','history','settings'])
 const positions=await nav.evaluateAll(buttons=>buttons.map(b=>b.getBoundingClientRect().toJSON()))
 const count=()=>icons.evaluateAll(els=>els.reduce((n,el)=>n+el.getAnimations({subtree:true}).length,0))
 const hover=async i=>{
  await nav.nth(i).hover()
  await page.waitForTimeout(108)
 }
 for(let i=0;i<names.length;i++){
  await hover(i)
  assert(await icons.nth(i).evaluate(svg=>svg.getAnimations({subtree:true}).length>0),names[i])
 }
 await page.waitForTimeout(580)
 assert.equal(await count(),0)
 assert.deepEqual(await nav.evaluateAll(buttons=>buttons.map(b=>b.getBoundingClientRect().toJSON())),positions)
 await hover(3)
 await page.evaluate(()=>document.querySelector('#motion').click())
 await hover(5)
 assert.equal(await count(),0)
 await page.evaluate(()=>document.querySelector('#motion').click())
 await page.emulateMedia({reducedMotion:'reduce'})
 await hover(4)
 assert.equal(await count(),0)
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.waitForTimeout(120)
 await page.keyboard.press('Tab')
 await nav.nth(0).focus()
 assert(await count()>0)
 assert.deepEqual(errors,[])
 console.log('10 icons, fixed bounds, one shot, keyboard and motion settings OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
