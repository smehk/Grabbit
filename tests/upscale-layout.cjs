// Exercise the real renderer offline. IPC supplies images of predictable dimensions.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 const page=await browser.newPage({viewport:{width:1160,height:750},reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(5000)
 try{
  await page.route(/^https?:/,r=>r.abort())
  await page.addInitScript(()=>{
   let id=0
   window.picture=(w,h,color)=>{
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    const c=canvas.getContext('2d')
    c.fillStyle=color;c.fillRect(0,0,w,h)
    c.lineWidth=3;c.strokeStyle='#fff'
    c.beginPath();c.arc(w/2,h/2,Math.min(w,h)*.35,0,2*Math.PI);c.stroke()
    return {id:++id,name:'Test-'+id+'.png',url:canvas.toDataURL(),size:w*h*2}
   }
   window.ipc={postMessage(raw){
    const m=JSON.parse(raw)
    let value=null
    if(m.cmd==='configuration')value={test:true,locale:'fr'}
    if(m.cmd==='module')value={probe:true,whisper:true}
    if(m.action==='upModels')value=[]
    if(m.action==='render')value=picture(window.w*2,window.h*2,'#406db9')
    setTimeout(()=>receive({id:m.id,value}),5)
   }}
  })
  await page.goto(pathToFileURL(process.cwd()+'/app/robot.html').href)
  const select=selector=>page.locator(selector).first()
  const resize=(width,height)=>page.setViewportSize({width,height})
  const shot=async name=>{if(process.env.GRABBIT_LAYOUT_SHOTS)await page.screenshot({path:'captures/scale-'+name+'.png'})}
  await select('[data-tool-icon=upscale]').click()
  await select('.upCurrent').click()
  const dims=[[840,590],[960,660],[1160,750],[1366,768],[1399,800],[1400,800],[1536,864],[1920,1080],[2560,1392],[3440,1440],[3840,2160]]
  for(const [w,h] of dims){
   await resize(w,h)
   const menu=await page.locator('.upMenu').evaluate(d=>({
    width:d.clientWidth,overflow:d.scrollHeight-d.clientHeight,
    fits:[...d.querySelectorAll('.upCard')].every(c=>c.scrollHeight<=c.clientHeight+1&&c.scrollWidth<=c.clientWidth+1),
    tile:d.querySelector('.upTile').offsetWidth
   }))
   assert(menu.fits&&menu.width>=Math.min(910,w*.89)&&menu.tile>=70,JSON.stringify({w,h,menu}))
   if(menu.overflow>1)console.log('Menu scroll',w,h,menu.overflow)
   if(w===840||w===1920)await shot('menu-'+w)
  }
  await page.keyboard.press('Escape')
  await select('.upCurrent').waitFor()
  const toolbar=()=>page.evaluate(()=>['.upCompare','.upSide','.product .row > button:first-child','.product .row select','.product .row > button:last-child','.upFold','.upCanvas .foot'].map(s=>{
   const {x,y,width,height}=document.querySelector(s).getBoundingClientRect()
   return [x,y,width,height]
  }))
  let checks=0
  async function fit(sel,ratio,width,height,folded=false){
   const m=await select(sel).evaluate(el=>{
    const r=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect()
    const side=document.querySelector('.upSide').getBoundingClientRect()
    const fold=document.querySelector('.upFold').getBoundingClientRect()
    const canvas=document.querySelector('.upCanvas')
    return {w:r.width,h:r.height,pw:p.width,ph:p.height,side:side.width,fold:fold.left-side.right,overflow:Math.max(canvas.scrollHeight-canvas.clientHeight,canvas.scrollWidth-canvas.clientWidth),
     center:Math.max(Math.abs(r.x+r.width/2-p.x-p.width/2),Math.abs(r.y+r.height/2-p.y-p.height/2)),bottom:r.bottom}
   })
   const msg=JSON.stringify({sel,ratio,width,height,folded,m})
   assert(m.side<=(folded?1:380)&&Math.abs(m.fold)<1,msg)
   assert(m.pw>width-m.side-194&&m.ph>height-285&&m.bottom<=height,msg)
   assert(Math.abs(m.w-Math.min(m.pw,m.ph*ratio))<1.5&&Math.abs(m.h-m.w/ratio)<1.5,msg)
   assert(m.center<1.5&&m.overflow<=1,msg)
   if(width===2560&&ratio===402/542&&!folded)console.log(sel,Math.round(m.w),Math.round(m.h))
   checks++
  }
  for(const [w,h] of [[402,542],[640,360],[180,180],[900,120],[100,700]]){
   await page.evaluate(([w,h])=>{window.w=w;window.h=h;nativeDrop([picture(w,h,'#bb6735')])},[w,h])
   await page.waitForFunction(()=>document.querySelector('.upOriginal img')?.naturalWidth===window.w)
   for(const [width,height] of dims){
    await resize(width,height)
    await fit('.upOriginal',w/h,width,height)
    if(width===2560&&w===402)await shot('portrait')
   }
   await select('.upFold').click()
   await fit('.upOriginal',w/h,3840,2160,true)
   await select('.upFold').click()
   await select('.prepare').click()
   const toggle=select('.product .row button:first-child')
   await toggle.click()
   const slider=select('.upCompare input')
   await page.waitForFunction(()=>document.querySelector('.upCompare img')?.naturalWidth===window.w*2)
   for(const [width,height] of dims){
    await resize(width,height)
    await fit('.upCompare',w/h,width,height)
    const stable=await toolbar()
    for(const key of ['Home','End']){
     await slider.press(key)
     assert.equal(await slider.inputValue(),key==='Home'?'0':'100')
     assert.equal(await toggle.getAttribute('aria-pressed'),'true')
     assert.deepEqual(await toolbar(),stable)
    }
    if(width===840||width===2560){
     const box=await slider.boundingBox(),y=box.y+box.height/2
     await page.mouse.move(box.x+box.width/2,y)
     await page.mouse.down()
     for(const fraction of [-.05,.5,1.05,0,.5]){
      await page.mouse.move(box.x+fraction*box.width,y,{steps:3})
      const expected=100*Math.min(1,Math.max(0,fraction))
      assert(Math.abs(Number(await slider.inputValue())-expected)<2.1,'drag at '+width+'px, expected '+expected+' got '+await slider.inputValue())
      assert.deepEqual(await toolbar(),stable)
     }
     await page.mouse.up()
     if(width===840&&w===402)await shot('small')
    }
   }
   await select('.upFold').click()
   await fit('.upCompare',w/h,3840,2160,true)
   await select('.upFold').click()
   await slider.press('Home')
   await toggle.click()
   assert(!await slider.isVisible())
   await toggle.click()
   assert.equal(await slider.inputValue(),'0')
   await select('.clear').click()
  }
  assert.deepEqual(errors,[])
  console.log(checks+' layout checks, 5 ratios, 11 window sizes, pointer drag, folding and keyboard OK')
 }catch(e){
  console.error(errors)
  await page.screenshot({path:'captures/up-layout-error.png'})
  throw e
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
