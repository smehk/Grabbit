// Each glyph stays inside its original hit area. Short stepped poses play once,
// including when the pointer leaves halfway through a gesture.
(()=>{
 const motion=document.getElementById('motion')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const running=new Set()
 const transitions=document.querySelector('[name=tabTransitions]')
 let panel
 const enabled=()=>motion.checked&&!reduced.matches
 const sync=()=>{
  const on=enabled()
  document.documentElement.classList.toggle('motion-on',on)
  window.sorter?.root.classList.toggle('motion-on',on)
  if(!on)for(const a of running)a.cancel()
  if(!on||!transitions.checked)panel?.cancel()
 }
 transitions.addEventListener('change',sync)
 motion.addEventListener('change',sync)
 reduced.addEventListener('change',sync)
 sync()

 // Animate one small pane, never the media or the full scrolling collection.
 window.grabbitPanel=(node,x=0,y=0)=>{
  if(!node?.isConnected||!enabled()||!transitions.checked||document.hidden||
     document.documentElement.dataset.slide)return
  panel?.cancel()
  panel=node.animate([
   {opacity:.55,transform:'translate('+x+'px,'+y+'px)'},
   {opacity:1,transform:'translate(0,0)'}
  ],{id:'grabbitPanel',duration:150,easing:'cubic-bezier(.23,1,.32,1)'})
  const current=panel
  current.onfinish=current.oncancel=()=>{if(panel===current)panel=null}
 }

 function play(node,frames,duration=380,delay=0){
  if(!enabled()||!node)return
  const a=node.animate(frames.map(f=>({...f,easing:'steps(2,end)'})),{duration,delay})
  running.add(a)
  a.oncancel=a.onfinish=()=>running.delete(a)
 }
 const move=(el,frames,ms,delay)=>play(el,frames.map(transform=>({transform})),ms,delay)
 const slide=(el,x,y,ms,delay)=>move(el,[0,-.22,.55,1,1,.33,0].map(k=>'translate('+x*k+'px,'+y*k+'px)'),ms,delay)
 const tools=new Map()
 function rig(button,key,parts,action){
  if(['cut','compress','convert'].includes(key))tools.set(key,{parts,action})
  const svg=button?.querySelector('svg')
  if(!svg)return
  svg.setAttribute('aria-hidden','true')
  svg.dataset.glyph=key
  svg.innerHTML=parts.map(d=>'<path d="'+d+'"/>').join('')
  const nodes=Array.from(svg.children)
  let timer,last=-Infinity
  function run(){
   clearTimeout(timer)
   if(!enabled()||!button.isConnected||button.disabled||performance.now()-last<500)return
   last=performance.now()
   action(...nodes)
  }
  button.addEventListener('pointerenter',e=>{
   if(e.pointerType!=='touch')timer=setTimeout(run,55)
  })
  button.addEventListener('pointerleave',()=>clearTimeout(timer))
  button.addEventListener('focus',()=>{if(button.matches(':focus-visible'))run()})
  button.addEventListener('click',run)
  return nodes
 }
 const nav=document.querySelector('nav')
 const tool=k=>nav?.querySelector('[data-tool-icon="'+k+'"]')
 const down=['M12 3v12m-5-5 5 5 5-5','M3 15v5h18v-5']
 function land(arrow,tray){
  move(arrow,[0,-2,-2,0,4,2,-1,0].map(y=>'translateY('+y+'px)'),390)
  move(tray,[0,0,0,0,1.5,1,0,0].map(y=>'translateY('+y+'px)'),390)
 }
 rig(nav?.querySelector('button:first-of-type'),'download',down,land)
 rig(document.querySelector('.bar button.right'),'grab',down,land)
 rig(tool('upscale'),'upscale',['M3 11h10v10H3z','M8 5V3h13v13h-2M13 11l8-8'],(box,corner)=>{
  slide(box,-1,1,310);slide(corner,1.7,-1.7,350)
 })
 rig(tool('convert'),'convert',['M3 7h17l-4-4m4 4-4 4','M21 17H4l4-4m-4 4 4 4'],(top,bottom)=>{
  slide(top,2.8,0,340);slide(bottom,-2.8,0,340,45)
 })
 rig(tool('compress'),'compress',[
  'M3 3l6 6M3 9h6V3','M21 3l-6 6m6 0h-6V3','M3 21l6-6m-6 0h6v6','M21 21l-6-6m6 0h-6v6'
 ],(...corners)=>corners.forEach((part,n)=>slide(part,n%2?-1.9:1.9,n<2?1.9:-1.9,325)))

 // Pivot and bends keep the handles apart when the blade tips meet.
 const scissors=rig(tool('cut'),'cut',[
  'M10 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8.7 8.5 11 12 21 18',
  'M10 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8.7 15.5 11 12 21 6',
  'M19 9l1-2m-1 8 1 2'
 ],(a,b,snip)=>{
  for(const [blade,sign] of [[a,-1],[b,1]]){
   blade.style.transformOrigin='11px 12px'
   move(blade,[0,-4,4,30,31,31,20,6,-2,0].map(deg=>'rotate('+sign*deg+'deg)'),395)
  }
  play(snip,[{opacity:0},{opacity:1},{opacity:1},{opacity:0}],135,120)
 })
 if(scissors)scissors[2].style.opacity=0

 rig(tool('gif'),'gif',['M3 7v14h14','M7 3h14v14H7z','M12 7l5 3-5 3z'],(back,front,triangle)=>{
  slide(back,-1,1,370);slide(front,1,-1,370);slide(triangle,2,-1,370)
 })
 const pen=rig(tool('transcript'),'transcript',[
  'M3 4h18v13H10l-5 4v-4H3z','M7 9h10','M7 13h6','M7 7.5v3'
 ],(_,first,second,cursor)=>{
  play(first,[12,12,9,6,3,0,0,0,0,0].map(n=>({strokeDashoffset:String(n)})),490)
  play(second,[8,8,8,8,8,8,5,2,0,0].map(n=>({strokeDashoffset:String(n)})),490)
  play(cursor,[[0,0],[0,0],[3,0],[6,0],[9,0],[11,0],[3,4],[6,4],[7,4],[7,4]].map(([x,y],i)=>({
   transform:'translate('+x+'px,'+y+'px)',opacity:i===9||i===5?0:1
  })),490)
 })
 if(pen){
  pen[1].style.strokeDasharray='12 12';pen[2].style.strokeDasharray='8 8'
  pen[3].style.opacity=0
 }
 const strokes=[4,14,10,4,18,8]
 rig(tool('tracks'),'tracks',strokes.map((n,i)=>'M'+(2+4*i)+' '+(12-n/2)+'v'+n),(...bars)=>{
  bars.forEach((bar,i)=>{
   bar.style.transformOrigin='12px 12px'
   const h=strokes[i]
   move(bar,[h,7,17,11,4,12,h].map(n=>'scaleY('+n/h+')'),315,30*i)
  })
 })
 rig(document.querySelector('.selectors>div:nth-child(2)'),'quality',
  ['M4 19v-3','M9 19v-7','M14 19V8','M19 19V4'],(...bars)=>{
   bars.forEach((bar,i)=>{
    bar.style.transformOrigin='12px 19px'
    move(bar,[1,.55,.25,.65,1.06,1].map(h=>'scaleY('+h+')'),250,30*i)
   })
  })
 rig(nav?.querySelector('.sortLink'),'sort',['M3 7l9-4 9 4-9 4z','M3 12l9 4 9-4','M3 17l9 4 9-4'],(a,b,c)=>{
  slide(a,0,-2,370);slide(b,1.6,0,350,35);slide(c,0,2,340,70)
 })
 rig(nav?.querySelector('button:nth-last-of-type(2)'),'history',[
  'M3 11a9 9 0 1 1 2 7M3 5v6h6','M12 7v6l3 2'
 ],(_,hands)=>{
  hands.style.transformOrigin='12px 13px'
  move(hands,[0,-40,-100,-180,-250,-312,-360].map(n=>'rotate('+n+'deg)'),460)
 })
 rig(nav?.querySelector('button:last-of-type'),'settings',[
  'M3 6h18M3 17h18','M8 3v6','M16 14v6'
 ],(_,a,b)=>{slide(a,7,0,355);slide(b,-7,0,355,70)})
 rig(document.querySelector('.field button'),'paste',['M8 5H4v17h16V5h-4','M8 3h8v5H8z','M8 12h8m-8 4h5'],(_,clip,lines)=>{
  slide(clip,0,-2,315)
  play(lines,[{opacity:0,transform:'translateY(-4px)'},{opacity:1,transform:'translateY(0px)'},{opacity:1},{opacity:0}],420)
 })?.at(-1)?.setAttribute('opacity','0')
 // Sorter controls are replaced when the view changes. One delegated
 // listener handles the visible buttons without touching gallery items.
 const sorter=window.sorter?.root.shadowRoot
 const pointer=matchMedia('(hover:hover) and (pointer:fine)')
 const simple=(key,parts,action)=>tools.set(key,{parts,action})
 simple('folder',[
  'M2 19V5a1 1 0 0 1 1-1h6l3 3h9a1 1 0 0 1 1 1v11',
  'M2 19v-9h20v9a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1'
 ],(_,front)=>{
  front.style.transformOrigin='12px 20px'
  move(front,[1,.96,.74,.55,.55,.78,1].map(y=>'scaleY('+y+')'),315)
 })
 simple('reveal',['M2 19V5h7l3 3h8v3M2 19l3-8h17l-3 8z','M15 5l4-4m-4 0h4v4'],
  (_,arrow)=>slide(arrow,2,-1,315))
 simple('crop',['M6 2v16h16','M2 6h16v16'],(a,b)=>{
  slide(a,2,-2,315);slide(b,-2,2,315)
 })
 simple('copy',['M8 8h13v13H8z','M16 5V3H3v13h2'],(a,b)=>{
  slide(a,-2,-2,315);slide(b,2,2,315)
 })
 simple('settings',['M4 7h6m4 0h6M10 4h4v6h-4z','M4 17h10m4 0h2M14 14h4v6h-4z'],(a,b)=>{
  slide(a,2,0,315);slide(b,-2,0,315,30)
 })
 simple('save',['M4 3h13l4 4v14H3V3zM7 21v-8h10v8','M8 3v6h8V3'],(_,tab)=>slide(tab,0,3,315))
 simple('undo',['M3 5v6h6M3 11a9 9 0 1 1 2 7'],arrow=>{
  arrow.style.transformOrigin='12px 12px'
  move(arrow,[0,10,0,-28,-40,-12,0].map(n=>'rotate('+n+'deg)'),315)
 })
 let pending
 sorter?.addEventListener('pointerover',e=>{
  if(!enabled()||!pointer.matches||e.pointerType==='touch')return
  const b=e.target.closest('button')
  if(!b||b.contains(e.relatedTarget)||b.disabled)return
  const svg=b.querySelector('svg[data-mark]')
  const glyph=tools.get(svg?.dataset.mark)
  if(!glyph)return
  clearTimeout(pending)
  pending=setTimeout(()=>{
   if(!enabled()||!b.isConnected||!b.matches(':hover')||b.disabled||svg.getAnimations({subtree:true}).length)return
   if(!svg.dataset.rigged){
    svg.innerHTML=glyph.parts.map(d=>'<path d="'+d+'"/>').join('')
    if(svg.dataset.mark==='cut')svg.lastElementChild.style.opacity=0
    svg.dataset.rigged='1'
   }
   glyph.action(...svg.children)
  },55)
 })
 // Called at a real state change, never while progress is repainting.
 window.grabbitFeedback=(el)=>{
  if(!el)return
  el.style.transformOrigin='center'
  move(el,['scale(.8)','scale(1.12)','scale(.97)','scale(1)'],210)
 }
})()
