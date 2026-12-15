// Reproduire la bannière avec les poses de l'application, sans police externe.
const {chromium}=require('playwright')
const fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  const page=await browser.newPage({reducedMotion:'no-preference'})
  await page.route(/^https?:/,r=>r.abort())
  await page.goto(require('node:url').pathToFileURL(process.cwd()+'/app/robot.html').href)
  const poses=await page.evaluate(()=>{
   const root=document.querySelector('.bot')
   function poseAt(name,t){
    show(name)
    for(const a of [...active,...faceAnimations,...breaths]){a.pause();a.currentTime=t}
    const copy=root.cloneNode(true)
    for(const id of [...joints,...features,'breath','torso']){
     const from=root.querySelector('.'+id),to=copy.querySelector('.'+id)
     const css=getComputedStyle(from)
     if(+css.opacity===0){to.setAttribute('display','none');continue}
     const [x,y]=css.transformOrigin.split(' ').map(parseFloat)
     to.removeAttribute('style')
     if(css.transform!=='none')to.setAttribute('transform','translate('+x+' '+y+') '+css.transform+' translate('+(-x)+' '+(-y)+')')
     if(+css.opacity<1)to.setAttribute('opacity',css.opacity)
    }
    copy.querySelectorAll('[display="none"],title').forEach(el=>el.remove())
    copy.querySelectorAll('[style]').forEach(el=>el.removeAttribute('style'))
    return copy.innerHTML
   }
   return [poseAt('cheer',1120),poseAt('sleep',3200)]
  })
  let word=''
  const letters=['011110/110000/110000/110111/110011/110011/011110','00000/00000/11011/11100/11000/11000/11000','00000/00000/01110/00011/01111/11011/01111','11000/11000/11110/11011/11011/11011/11110','11000/11000/11110/11011/11011/11011/11110','11/00/11/11/11/11/11','0100/1100/1111/1100/1100/1100/0111']
  let x=0
  for(const glyph of letters){
   glyph.split('/').forEach((line,y)=>[...line].forEach((v,j)=>{if(v==='1')word+='M'+(x+j)+' '+y+'h1v1h-1z'}))
   x+=glyph.indexOf('/')+1
  }
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="226" viewBox="0 0 960 226" role="img" aria-label="Grabbit" shape-rendering="crispEdges">
<rect width="960" height="226" rx="16" fill="#09090e"/>
<path fill="#303043" d="M48 182h157v2H48zM741 182h168v2H741z"/>
<g transform="translate(57 36) scale(3.15)">${poses[0]}</g>
<g transform="translate(789 36) scale(3.15)">${poses[1]}</g>
<g transform="translate(246 62) scale(12)">
<path fill="#353548" transform="translate(0 .38)" d="${word}"/>
<path fill="#f5f5fa" d="${word}"/>
<path fill="#ff514a" d="M31 0h2v1h-2z"/>
</g>
<path fill="#ff514a" d="M461 175h8v4h-8zm14 0h8v4h-8zm14 0h8v4h-8z"/>
</svg>`
  fs.writeFileSync('docs/grabbit.svg',svg)
  await page.setContent('<style>body{margin:0}</style>'+svg)
  await page.locator('svg').screenshot({path:'captures/banner.png'})
 }finally{await browser.close()}
})()
