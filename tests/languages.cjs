const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert')
;(async()=>{
 fs.mkdirSync('captures',{recursive:true})
 const browser=await chromium.launch({args:['--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4'],channel:'msedge',headless:true})
 try{
 const page=await browser.newPage({viewport:{width:1220,height:820}})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 await page.route(/^https?:/,r=>r.abort())
 await page.addInitScript(()=>{
 window.calls=[]
 window.ipc={postMessage(msg){
 const {id,cmd,action}=JSON.parse(msg)
 calls.push(cmd+':'+action)
 const value=cmd==='configuration'?{version:'0.2.0',locale:localStorage.demo==='portable'?'':'fr',enabled:localStorage.demo==='portable'}:action==='check'?{version:'0.2.1',notes:btoa(unescape(encodeURIComponent(JSON.stringify({fr:['12 langues disponibles','Mises à jour automatiques']}))))}:action==='stage'?'ready':null
 setTimeout(()=>window.receive({id,value}),10)
 }}
 })
 await page.goto(require('url').pathToFileURL(process.cwd()+'/app/robot.html').href)
 await page.waitForTimeout(1800)
 assert(!await page.evaluate(()=>calls.includes('update:check')))
 await page.click('nav button:last-child')
 await page.click('#checkNow')
 await page.waitForSelector('#updateBox[open]',{timeout:3000})
 await page.screenshot({path:'captures/update-preview.png'})
 await page.click('#updateBox .dismiss')
 assert((await page.locator('#updateNotice .pixelNotice').boundingBox()).width>=220)
 await page.keyboard.press('Escape')
 await page.screenshot({path:'captures/badge-fr.png'})
 const results=await page.evaluate(async()=>{
  const problems=[],texts=new Set()
  const snap=async()=>{
   await new Promise(r=>setTimeout(r,10))
   if(localeUI.current!=='en')return
   const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
   while(w.nextNode()){
    const node=w.currentNode
    if(node.parentElement.closest('script, style, [data-literal]'))continue
    const t=node.data.trim()
    if(t&&/[À-ÿ]|^(Tout|Lire|Faire|Afficher|Dossier|Choisir|Fichier|Couper|Annuler|Retirer|Utiliser)/.test(t))texts.add(t.slice(0,120))
   }
  }
  const settings=$('#settings')
  for(const k of Object.keys(localeUI.names)){
   if(!settings.open)settings.showModal()
   localeUI.change(k);await snap()
   if(document.documentElement.lang!==k||$('#format').value!=='Vidéo-Auto'||$('[name=parallel]').value!=='Tous')problems.push(k+' value '+$('#format').value+' '+$('[name=parallel]').value)
   for(const b of document.querySelectorAll('.categories button')){b.click();if($('#pane').scrollWidth>$('#pane').clientWidth+3)problems.push(k+' pane '+b.innerText)}
   settings.close()
   for(const b of document.querySelectorAll('nav .toolLink')){
    b.click();await snap()
    for(const l of document.querySelectorAll('#options label')){
     const n=l.firstChild.nodeType===3?l.firstChild:l.lastChild
     if(!originalLabel(n))problems.push(k+' label')
    }
    if($('#family')){
     $('#family').value='Audio';$('#family').onchange();await snap()
     if($('#extensions select').value!=='MP3')problems.push(k+' conversion')
    }
   }
   document.querySelector('nav button').click()
   await snap()
  }
  localeUI.change('en')
  return {problems,texts:[...texts]}
 })
 console.log(JSON.stringify(results),errors)
 assert(await page.evaluate(()=>Object.keys(localeUI.names).length===12&&Object.values(catalog).every(v=>Object.keys(catalog.en).every(k=>v[k]))))
 await page.screenshot({path:'captures/home-en.png'})
 await page.click('nav button:last-child')
 await page.click('.categories button:first-child')
 await page.screenshot({path:'captures/prefs-en.png'})
 await page.selectOption('#settings [data-locale]','ar')
 await page.screenshot({path:'captures/prefs-ar.png'})
 await page.evaluate(()=>{localStorage.clear();localStorage.demo='portable'})
 await page.reload()
 await page.selectOption('#welcome select','de')
 assert(await page.isChecked('#welcome input'))
 assert(!await page.evaluate(()=>calls.includes('update:check')))
 await page.click('#welcome button')
 await page.waitForSelector('#updateBox[open]',{timeout:6000})
 await page.waitForFunction(()=>calls.includes('update:install'))
 assert.equal(await page.evaluate(()=>localeUI.current),'de')
 await page.reload()
 await page.waitForFunction(()=>calls.includes('update:install'))
 assert.equal(await page.evaluate(()=>localeUI.current),'de')
 assert(!await page.locator('dialog[open]').count())
 assert(await page.isVisible('#updateNotice'))
 await page.click('#updateNotice')
 await page.waitForSelector('#updateBox[open]')
 await page.click('#updateBox .dismiss')
 await page.click('nav button:last-child')
 await page.uncheck('#automatic')
 await page.waitForFunction(()=>calls.includes('update:cancel'))
 await page.reload()
 await page.waitForTimeout(1800)
 assert(!await page.evaluate(()=>calls.includes('update:check')))
 assert(!await page.isVisible('#updateNotice'))
 assert.equal(await page.evaluate(()=>localeUI.current),'de')
 console.log('Portable language, automatic staging, notification and persistence OK')
 if(errors.length||results.problems.length)process.exitCode=1
 }finally{await browser.close()}
})()
