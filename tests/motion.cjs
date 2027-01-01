const {chromium}=require('playwright')
const fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({args:['--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4'],channel:'msedge',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:1220,height:820},reducedMotion:'no-preference'})
 p.on('pageerror',e=>console.error(e.message))
 await p.route(/^https?:/,r=>r.abort())
 await p.goto(require('url').pathToFileURL(process.cwd()+'/app/robot.html').href+'?v=1')
 const result=await p.evaluate(async()=>{
  const root=document.querySelector('.bot')
  const nodes=[...joints,...features,'breath','torso'].map(name=>root.querySelector('.'+name))
  const frame=1000/60,stats={},issues=[]
  const set=t=>[...active,...faceAnimations,...breaths].forEach(a=>{a.pause();a.currentTime=t})
  const snapshot=()=>nodes.map(n=>{const style=getComputedStyle(n);return [style.transform,style.opacity,style.transformOrigin]})
  const points=nodes.slice(0,joints.length).map(n=>{
   const b=n.getBBox()
   return [[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]]
  })
  const flat=()=>{
   for(const name of ['robot','skull','visor']){
    const m=new DOMMatrix(getComputedStyle(root.querySelector('.'+name)).transform.replace('none',''))
    if(!m.is2D||Math.abs(Math.hypot(m.a,m.b)-1)>.0001||Math.abs(Math.hypot(m.c,m.d)-1)>.0001||Math.abs(m.a*m.c+m.b*m.d)>.0001)return false
    if(name==='visor'&&(Math.abs(m.b)>.0001||Math.abs(m.e)>1.001))return false
   }
   return true
  }
  const coords=()=>nodes.slice(0,joints.length).flatMap((n,i)=>{
   const m=n.getCTM()
   return points[i].map(([x,y])=>[m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f])
  })
  const dist=(a,b)=>Math.max(...a.map(([x,y],i)=>Math.hypot(x-b[i][0],y-b[i][1])))
  const reset=()=>{show('idle');set(7100);show('idle');set(7100)}
  reset()
  const base=coords()
  const verifyIdle=()=>{
   const top=()=>root.querySelector('.skull').getBoundingClientRect().top
   const y=top()
   set(1500+5600*.42)
   const rise=y-top()
   if(rise<1.2||rise>1.5)issues.push(['breath',rise])
   set(7100)
   if(Math.abs(y-top())>.02)issues.push(['breath reset'])
   show('hiccup');set(400)
   if(+getComputedStyle(root.querySelector('.hicBubble')).opacity<.99)issues.push(['bubble'])
   set(1000)
   if(+getComputedStyle(root.querySelector('.hicBubble')).opacity>.01)issues.push(['bubble reset'])
   reset()
   return rise
  }
  const rise=verifyIdle()
  const sheet=document.createElement('canvas')
  const suite=[['idle',12700],['hiccup',1000],['surprise',960],['happy',960],['scan',3100],['progress',4100],['smile',1150],['hop',1400],['cheer',1400],['error',1100],['sleep',3600],['wake',1400]]
  sheet.width=11*144;sheet.height=suite.length*162
  const ctx=sheet.getContext('2d')
  ctx.fillStyle='#000';ctx.fillRect(0,0,sheet.width,sheet.height)
  const copy=root.cloneNode(true)
  copy.setAttribute('xmlns','http://www.w3.org/2000/svg')
  copy.setAttribute('width','144');copy.setAttribute('height','162')
  copy.setAttribute('viewBox','-16 -10 68 62')
  copy.querySelectorAll('rect').forEach(r=>r.style.shapeRendering='crispEdges')
  const cloned=[...joints,...features,'breath','torso'].map(name=>copy.querySelector('.'+name))
  const render=async (x,y,t)=>{
   snapshot().forEach(([transform,opacity,origin],i)=>Object.assign(cloned[i].style,{transform,opacity,transformOrigin:origin}))
   const img=new Image()
   img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(copy.outerHTML)
   await img.decode();ctx.drawImage(img,x*144,y*162)
   ctx.font='11px Consolas';ctx.fillStyle='#999';ctx.fillText(suite[y][0]+' '+t.toFixed(0),x*144+15,y*162+13)
  }
  for(const [index,[state,ms]] of suite.entries()){
   reset()
   if(state==='wake'){show('sleep');set(3500);show('idle')}
   else show(state)
   let prev=coords(),last=snapshot(),max=0,at=0,opacity=0,held=0
   const palm=root.querySelector('.elbowL')
   const steps=Math.ceil(ms/frame)
   for(let i=0;i<=steps;i++){
    const t=Math.min(i*frame,ms)
    set(t)
    const now=coords(),values=snapshot(),delta=dist(prev,now)
    if(!flat())issues.push([state,t,"perspective"])
    if(values.slice(joints.length,joints.length+5).every(v=>+v[1]<.25))issues.push([state,t,'blank visor'])
    if(delta<.01)held++
    if((state==='wake'&&t<1000)||(state==='sleep'&&t>=610)){
     const m=root.getCTM().inverse().multiply(palm.getCTM())
     const pt=new DOMPoint(20,43.5).matrixTransform(m)
     if(Math.hypot(pt.x-12,pt.y-46)>.15)issues.push([state,t,'palm',pt.x,pt.y])
    }
    if(delta>max){max=delta;at=t}
    opacity=Math.max(opacity,...values.map((v,j)=>Math.abs(v[1]-last[j][1])))
    if(!Number.isFinite(delta)||delta>10)issues.push([state,t,delta])
    if(i===Math.round(Math.round(i*10/steps)*steps/10))await render(Math.round(i*10/steps),index,t)
    prev=now;last=values
   }
   if(['smile','hop','cheer','wake'].includes(state)&&held<steps*.25)issues.push([state,'missing holds',held])
   stats[state]=[steps+1,+max.toFixed(2),Math.round(at),+opacity.toFixed(3)]
   if(!['scan','sleep'].includes(state)&&dist(base,coords())>.02)issues.push(['rest',state,dist(base,coords())])
  }
  let transitions=0,bridgeFrames=0,maxBridge=0
  for(const [state,ms] of suite){
   for(const dest of Object.keys(states)){
    reset()
    if(state==='wake'){show('sleep');set(3500);show('idle')}else show(state)
    set(Math.min(ms*.44,1050))
    const before=coords(),eye=snapshot()
    show(dest);set(0)
    const delta=dist(before,coords()),diff=Math.max(...snapshot().map((v,j)=>Math.abs(v[1]-eye[j][1])))
    if(delta>.03||diff>.02)issues.push([state,dest,delta,diff])
    let prior=coords()
    for(let i=1;i<=Math.ceil((bridgeTime|| (dest==='idle'?1000:300))/frame);i++){
     set(i*frame)
     const now=coords(),step=dist(prior,now)
     if(!flat())issues.push([state,dest,i,"perspective"])
     maxBridge=Math.max(maxBridge,step)
     if(!Number.isFinite(step)||step>10)issues.push([state,dest,i,step])
     prior=now
     bridgeFrames++
    }
    transitions++
   }
  }
  reset()
  for(const state of ['idle','surprise','scan','smile','sleep','progress','error','hiccup']){
   document.querySelector('#motion').checked=false
   show(state);set(200)
   if(dist(base,coords())>.02||active.length||faceAnimations.length||breaths.length)issues.push(['reduced',state])
  }
  return {rise,stats,transitions,bridgeFrames,maxBridge,issues,sheet:sheet.toDataURL()}
 })
 const {sheet,...report}=result
 fs.mkdirSync('captures',{recursive:true})
 fs.writeFileSync('captures/mouvements.png',Buffer.from(sheet.split(',')[1],'base64'))
 fs.writeFileSync('captures/mouvements.json',JSON.stringify(report,null,2))
 console.log(report.stats,report.transitions,report.issues.length,report.issues.slice(0,5))
 if(report.issues.length)process.exitCode=1
 }finally{await browser.close()}
})()
