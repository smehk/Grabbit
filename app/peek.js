// Clone the approved 2D pixel art. Each hand and the head move on separate frames.
(()=>{
 const mark=document.querySelector('nav .appIcon')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let serial=0
 const clips=new WeakMap()
 const frames=[
 // ms, head, left hand, right hand, lateral shift
 [0,34,12,12,0],
 [70,34,6,12,0],
 [130,34,1,12,0],
 [190,34,-1,6,0],
 [250,34,0,1,0],
 [310,31,0,-1,0],
 [370,29,1,0,-1],
 [440,26,1,1,-1],
 [510,23,1,1,-1],
 [570,19,1,1,-1],
 [630,14,0,1,-1],
 [690,9,0,0,0],
 [750,5,0,0,0],
 [810,2,0,0,0],
 [870,-1,0,0,0],
 [950,0,0,0,0]
 ]
 function rig(svg){
  const clip='ledge'+(++serial)
  const part=svg.querySelector('.skull').outerHTML
  svg.innerHTML='<defs><clipPath id="'+clip+'"><rect width="44" height="32"/></clipPath></defs>'+
   '<g clip-path="url(#'+clip+')"><g class="lift"><path fill="#414254" d="M12 27h20v5H12z"/>'+part+'</g></g>'+
   '<g class="gripLeft">'+hand+'</g><g class="gripRight"><g transform="translate(44 0) scale(-1 1)">'+hand+'</g></g>'
  svg.setAttribute('data-literal','')
  return svg
 }
 function climb(svg){
  const nodes=['.lift','.gripLeft','.gripRight'].map(s=>svg.querySelector(s))
  const previous=clips.get(svg)
  if(previous)for(const animation of previous)animation.cancel()
  if(reduced.matches||!$('#motion').checked)return
  const animations=nodes.map((node,i)=>node.animate(frames.map(frame=>{
   const y=frame[i+1]
   const bottom=i===0?0:Math.max(0,Math.min(12,y+3))
   return {offset:frame[0]/950,transform:'translate('+(i===0?frame[4]:0)+'px,'+y+'px)',clipPath:'inset(0 0 '+(i===0?0:Math.max(0,bottom-3))+'px 0)',easing:'steps(1,end)'}
  }),{duration:950}))
  clips.set(svg,animations)
 }
 function place(dialog){
  if(!dialog.open)return
  let svg=dialog.querySelector(':scope > .appIcon')
  if(!svg){svg=rig(mark.cloneNode(true));dialog.append(svg)}
  climb(svg)
 }
 rig(mark)
 let active=false
 new MutationObserver(()=>{
  const tools=document.body.classList.contains('using-tool')
  if(!active&&tools)climb(mark)
  active=tools
 }).observe(document.body,{attributes:true,attributeFilter:['class']})
 new MutationObserver(records=>{
  for(const r of records)if(r.target.matches('#settings,#recentFiles'))place(r.target)
 }).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']})
 function settle(){
  if(!reduced.matches&&$('#motion').checked)return
  for(const icon of document.querySelectorAll('.appIcon'))for(const anim of clips.get(icon)||[])anim.cancel()
 }
 $('#motion').addEventListener('change',settle)
 reduced.addEventListener('change',settle)
 if($('#settings').open)place($('#settings'))
})()
