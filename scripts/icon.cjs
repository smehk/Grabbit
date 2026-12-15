// Explorateur : tête seule. Fenêtre et barre des tâches : logo avec les mains.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  const page=await browser.newPage({deviceScaleFactor:1})
  await page.route(/^https?:/,r=>r.abort())
  await page.goto(pathToFileURL(path.resolve('app/robot.html')).href+'?v=1')
  const [head,logo]=await page.locator('nav .appIcon').evaluate(el=>[el.querySelector('.skull').outerHTML,el.innerHTML])
  async function render(svg,viewBox,file){
  const sizes=[16,20,24,32,40,48,64,96,128,256]
  const header=Buffer.alloc(6+16*sizes.length),images=[]
  header.writeUInt16LE(1,2);header.writeUInt16LE(sizes.length,4)
  let offset=header.length
  for(const [idx,n] of sizes.entries()){
   // La tige est trop fine à 16 px pour survivre à l’arrondi sur la grille.
   const art=n===16?svg.replace('M21 3h2v6h-2z','M20 3h4v6h-4z'):svg
   await page.setContent('<style>body{margin:0}</style><svg width="'+n+'" height="'+n+'" viewBox="'+viewBox+'" shape-rendering="crispEdges">' +art+'</svg>')
   const img=await page.screenshot({clip:{x:0,y:0,width:n,height:n},omitBackground:true})
   const i=6+idx*16
   header[i]=header[i+1]=n%256
   header.writeUInt16LE(1,i+4);header.writeUInt16LE(32,i+6)
   header.writeUInt32LE(img.length,i+8);header.writeUInt32LE(offset,i+12)
   images.push(img);offset+=img.length
  }
  fs.writeFileSync(file,Buffer.concat([header,...images]))
  return images.at(-1)
  }
  fs.writeFileSync('assets/grabbit.png',await render(head,'4 -2 36 36','assets/grabbit.ico'))
  await render(logo,'4 0 36 36','assets/taskbar.ico')
 }finally{await browser.close()}
})()
