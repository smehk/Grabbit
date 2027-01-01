const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({args:['--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4'],channel:'msedge',headless:true})
 try{
 const p=await b.newPage({reducedMotion:'no-preference'})
 await p.route(/^https?:/,r=>r.abort())
 await p.clock.install()
 await p.clock.pauseAt(new Date(Date.now()+2000))
 await p.goto(require('url').pathToFileURL(process.cwd()+'/app/robot.html').href+'?v=1')
 const state=()=>p.evaluate(()=>current)
 const status=await p.evaluate(()=>{window.hits=0;const orig=show;window.show=s=>{if(s==='hiccup')hits++;orig(s)};return hicRemaining})
 assert.ok(status>=720000&&status<=1440000)
 await p.clock.fastForward(302000)
 assert.equal(await state(),'sleep')
 await p.clock.fastForward(1800000)
 assert.equal(await p.evaluate(()=>hits),0)
 await p.evaluate(()=>show('idle'))
 await p.evaluate(()=>document.querySelector('.toolLink').click())
 await p.clock.fastForward(2000000)
 assert.equal(await p.evaluate(()=>hits),0)
 await p.evaluate(()=>{document.querySelector('nav button').click();show('idle')})
 for(let k=0;k<25;k++){
  await p.evaluate(()=>arm())
  await p.clock.fastForward(60000)
  if(await state()==='hiccup')break
 }
 assert.equal(await state(),'hiccup')
 assert.equal(await p.evaluate(()=>hits),1)
 await p.clock.fastForward(1100+await p.evaluate(()=>bridgeTime))
 assert.equal(await state(),'idle')
 await p.evaluate(()=>document.querySelector('#motion').click())
 for(let k=0;k<26;k++){await p.evaluate(()=>arm());await p.clock.fastForward(60000)}
 assert.equal(await p.evaluate(()=>hits),1)
 assert.equal(await p.evaluate(()=>breaths.length),0)
 console.log('OK')
 }finally{await b.close()}
})()

