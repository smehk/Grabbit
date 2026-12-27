// A gesture keeps its original target until release, even when crossing a handle.
const timelineTools=(()=>{
 function bind(track,duration,seek,edge,dragged,finish=()=>{}){
  let drag
  const position=e=>{
   const r=track.getBoundingClientRect()
   return Math.max(0,Math.min(duration,(e.clientX-r.left)*duration/r.width))
  }
  track.onpointerdown=e=>{
   if(e.button!==0||drag||!e.isPrimary)return
   e.preventDefault()
   const grip=e.target.closest('[data-edge]')
   const index=grip?.dataset.range===undefined?-1:Number(grip.dataset.range)
   const side=grip?Number(grip.dataset.edge):-1
   drag={id:e.pointerId,x:e.clientX,side,index,start:grip?edge(index,side):0,moved:false}
   track.setPointerCapture(e.pointerId)
   if(!grip)seek(position(e))
   else grip.focus({preventScroll:true})
  }
  track.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId||!(e.buttons&1))return
   const dx=e.clientX-drag.x
   if(drag.side===-1)return seek(position(e))
   if(!drag.moved&&Math.abs(dx)<3)return
   dragged(drag.index,drag.side,drag.start+dx*duration/track.getBoundingClientRect().width,!drag.moved)
   drag.moved=true
  }
  const end=e=>{
   if(drag?.id!==e.pointerId)return
   const d=drag;drag=null
   if(d.moved)finish(d.index)
  }
  track.onpointerup=track.onpointercancel=track.onlostpointercapture=end
 }
 function merge(ranges){
  const sorted=ranges.slice().sort((a,b)=>a[0]-b[0]),result=[]
  for(const [a,b] of sorted){
   const last=result.at(-1)
   if(last&&a<=last[1])last[1]=Math.max(last[1],b)
   else result.push([a,b])
  }
  return result
 }
 function gaps(ranges,duration){
  const result=[]
  let prev=0
  for(const [a,b] of merge(ranges)){
   if(a>prev)result.push([prev,a])
   prev=b
  }
  if(prev<duration)result.push([prev,duration])
  return result
 }
 function suggest(ranges,duration,t){
  const free=gaps(ranges,duration).filter(([a,b])=>b-a>=.02)
  if(!free.length)return null
  const [l,r]=free.find(([a,b])=>t>=a&&t<b)||free.find(([a])=>a>t)||free[0]
  const length=Math.min(r-l,Math.max(.1,Math.min(10,duration*.1)))
  const start=Math.max(l,Math.min(r-length,t>=l&&t<r?t:l))
  return [start,start+length]
 }
 const handles=i=>[0,1].map(side=>'<button type="button" class="grip" data-range="'+i+'" data-edge="'+side+'" aria-label="'+(side?'Fin':'Début')+' du passage '+(i+1)+'"></button>').join('')
 return {bind,merge,gaps,suggest,handles}
})()

function attachTimeline(video,box,start,end){
 const duration=video.duration,min=Math.min(.01,duration)
 let a=0,b=duration,previewing=false,frame=0
 const lifecycle=new AbortController(),on=(el,event,fn)=>el.addEventListener(event,fn,{signal:lifecycle.signal})
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi))
 const clock=t=>{const cs=Math.round(t*100);return Math.floor(cs/6000)+':'+String(Math.floor(cs/100)%60).padStart(2,'0')+'.'+String(cs%100).padStart(2,'0')}
 const percent=t=>100*t/duration+'%'
 box.hidden=false
 box.innerHTML=`<div class="cutReadout"><span id="spanTime"></span></div>
 <div id="film"><div id="frames"></div><div id="chosen"></div><div id="needle"></div>
 <div id="inPoint" data-edge="0" role="slider" tabindex="0" aria-label="Début de l’extrait"></div>
 <div id="outPoint" data-edge="1" role="slider" tabindex="0" aria-label="Fin de l’extrait"></div></div>
 <div class="cutButtons"><button id="markStart">Début ici</button><button id="markEnd">Fin ici</button><button id="full">Réinitialiser</button></div>`
 const film=box.querySelector('#film'),left=box.querySelector('#inPoint'),right=box.querySelector('#outPoint')
 const edits=box.edits=[]
 box.restore=(items,ranges=[])=>{
  freeze();pending.splice(0,pending.length,...ranges);mark=null;a=+start.value;b=+end.value||duration
  edits.splice(0,edits.length,...items);redraw();sync();seek(a)
 }
 let mark=null
 const pending=box.pending=[]
 box.insertAdjacentHTML('beforeend','<div class="cutButtons edits"><button id="point">Marquer un point</button><button id="plusRange" title="Ajouter ce passage" aria-label="Ajouter ce passage">＋ Passage</button><button id="cutRange">Retirer la sélection</button><button id="keepRange">Garder uniquement</button><button disabled id="muteRange">Couper le son</button><output id="current"></output></div><div id="ranges"></div>')
 const segments=document.createElement('div')
 film.insertBefore(segments,box.querySelector('#needle'))
 const time=()=>video.currentTime
 function redraw(){
  segments.replaceChildren()
  film.classList.toggle('multiple',pending.length>0&&a===0&&b===duration)
  const list=box.querySelector('#ranges')
  list.replaceChildren()
  for(const e of [...pending,...edits]){
   const band=document.createElement('div')
   band.className='band '+(e.type||'selection')
   if(!e.type)band.innerHTML=timelineTools.handles(pending.indexOf(e))
   band.style.left=percent(e.a);band.style.width=percent(e.b-e.a);segments.append(band)
   const chip=document.createElement('button')
   chip.textContent=(!e.type?'Sélection ':e.type==='cut'?'Retiré ':'Muet ')+clock(e.a)+' – '+clock(e.b)+' ×'
   chip.title='Supprimer cette modification'
   chip.onclick=()=>{const arr=e.type?edits:pending;arr.splice(arr.indexOf(e),1);redraw()}
   list.append(chip)
  }
  if(mark!==null){
   const bar=document.createElement('div');bar.className='band marker';bar.style.left=percent(mark);segments.append(bar)
  }
  box.querySelector('#point').textContent=mark===null?'Marquer un point':'Annuler le point'
  remaining();cursor()
 }
 box.querySelector('#point').onclick=()=>{freeze();mark=mark===null?time():null;redraw()}
 const marked=()=>mark!==null&&Math.abs(mark-time())>=.001?[Math.min(mark,time()),Math.max(mark,time())]:null
 const ranges=()=>pending.map(e=>[e.a,e.b])
 const pair=([a,b])=>({a,b})
 box.querySelector('#plusRange').onclick=()=>{
  freeze()
  const next=marked()||(a>0||b<duration?[a,b]:timelineTools.suggest(ranges(),duration,time()))
  if(!next)return
  pending.push(pair(next))
  a=0;b=duration;mark=null;sync();redraw()
 }
 for(const type of ['cut','mute','keep'])box.querySelector('#'+type+'Range').onclick=()=>{
  freeze()
  const selected=ranges(),point=marked()
  if(point)selected.push(point)
  else if(a>0||b<duration||!selected.length)selected.push([a,b])
  const spans=type==='keep'?timelineTools.gaps(selected,duration):timelineTools.merge(selected)
  if(type!=='mute'){
   const removed=edits.filter(e=>e.type==='cut').map(e=>[e.a,e.b])
   if(!timelineTools.gaps([...removed,...spans],duration).some(([l,r])=>r-l>=min)){
    box.querySelector('#spanTime').textContent='Conserve au moins un passage.'
    return
   }
  }
  edits.push(...spans.map(span=>({...pair(span),type:type==='mute'?'mute':'cut'})))
  a=0;b=duration;pending.length=0;mark=null;sync();redraw()
 }
 film.addEventListener('wheel',e=>{
  e.preventDefault()
  const step=(e.shiftKey?.001:e.ctrlKey?1:.01)*Math.sign(-e.deltaY)
  adjust('cursor',time()+step)
 },{passive:false,signal:lifecycle.signal})
 film.title='Molette ± 0,01 s · Maj ± 0,001 s · Ctrl ± 1 s'
 const seek=t=>{video.currentTime=clamp(t,0,duration);cursor()}
 function cursor(){
  box.querySelector('#needle').style.left=percent(video.currentTime)
  box.querySelector('#current').textContent=(mark===null?'':clock(mark)+' → ')+time().toFixed(3)+' s'
  const empty=mark!==null&&!marked()
  for(const id of ['plusRange','cutRange','keepRange','muteRange'])box.querySelector('#'+id).disabled=empty
  video.muted=!!video.userMuted||edits.some(e=>e.type==='mute'&&time()>=e.a&&time()<e.b)
 }
 function stopPreview(){
  previewing=false;cancelAnimationFrame(frame)
 }
 function freeze(){stopPreview();video.pause()}
 function remaining(){
  let next=a,kept=0
  for(const e of edits.filter(x=>x.type==='cut').sort((x,y)=>x.a-y.a)){
   if(e.b<=next||e.a>=b)continue
   kept+=Math.max(0,e.a-next);next=Math.max(next,e.b)
  }
  box.querySelector('#spanTime').textContent='Durée finale · '+clock(kept+Math.max(0,b-next))
 }
 function sync(typing){
  film.classList.toggle('multiple',pending.length>0&&a===0&&b===duration)
  if(typing!==start)start.value=+a.toFixed(3)
  if(typing!==end)end.value=b===duration?Math.floor(b*1000)/1000:+b.toFixed(3)
  film.style.setProperty('--a',percent(a));film.style.setProperty('--b',percent(b))
  remaining()
  for(const [el,t,lo,hi] of [[left,a,0,b-min],[right,b,a+min,duration]]){
   el.setAttribute('aria-valuemin',lo);el.setAttribute('aria-valuemax',hi)
   el.setAttribute('aria-valuenow',t);el.setAttribute('aria-valuetext',clock(t))
  }
  cursor()
 }
 function adjust(which,t,typing){
  freeze()
  if(which==='start')a=clamp(t,0,b-min)
  if(which==='end')b=clamp(t,a+min,duration)
  sync(typing);seek(which==='start'?a:which==='end'?b:t)
 }
 for(const [el,which,handle] of [[start,'start',left],[end,'end',right]]){
  el.step='any';el.max=duration
  on(el,'input',()=>{if(Number.isFinite(el.valueAsNumber))adjust(which,el.valueAsNumber,el)})
  on(el,'change',()=>adjust(which,el.value===''?(which==='start'?0:duration):+el.value))
  on(el,'keydown',e=>{if(e.key==='Enter'){e.preventDefault();el.blur()}})
  on(handle,'keydown',e=>{
   const t=which==='start'?a:b,step=e.shiftKey?1:.04
   const targets={ArrowLeft:t-step,ArrowRight:t+step,Home:0,End:duration}
   if(Object.hasOwn(targets,e.key)){e.preventDefault();adjust(which,targets[e.key])}
  })
 }
 const value=(index,side)=>index<0?(side?b:a):pending[index][side?'b':'a']
 function adjustEdge(index,side,t){
  if(index<0)return adjust(side?'end':'start',t)
  freeze()
  const r=pending[index]
  if(side)r.b=clamp(t,r.a+min,duration)
  else r.a=clamp(t,0,r.b-min)
  const el=segments.querySelectorAll('.selection')[index]
  el.style.left=percent(r.a);el.style.width=percent(r.b-r.a)
  box.querySelector('#ranges').children[index].textContent='Sélection '+clock(r.a)+' – '+clock(r.b)+' ×'
  seek(value(index,side))
 }
 timelineTools.bind(film,duration,t=>{freeze();seek(t)},value,adjustEdge)
 on(film,'keydown',e=>{
  if(!e.target.matches('.grip')||!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  const index=+e.target.dataset.range,side=+e.target.dataset.edge
  adjustEdge(index,side,value(index,side)+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?1:.01))
 })
 box.querySelector('#markStart').onclick=()=>adjust('start',video.currentTime)
 box.querySelector('#markEnd').onclick=()=>adjust('end',video.currentTime)
 box.querySelector('#full').onclick=()=>{a=0;b=duration;mark=null;pending.length=0;edits.length=0;redraw();adjust('cursor',0)}
 function check(){
  cursor()
  if(!previewing)return
  const skip=edits.find(e=>e.type==='cut'&&time()>=e.a&&time()<e.b)
  if(skip)seek(Math.min(skip.b,b))
  if(video.currentTime>=b){freeze();seek(b);return}
  frame=requestAnimationFrame(check)
 }
 on(video,'play',()=>{
  if(video.paused)return
  if(video.currentTime<a||video.currentTime>=b-.001)seek(a)
  previewing=true;cancelAnimationFrame(frame);check()
 })
 on(video,'pause',stopPreview)
 on(video,'timeupdate',cursor);on(video,'seeking',cursor)
 if(end.value!=='')b=clamp(+end.value,min,duration)
 a=clamp(+start.value||0,0,b-min)
 sync()
 if(a)seek(a)
 // Un lecteur muet indépendant construit les vignettes sans déplacer la tête de lecture.
 const probe=document.createElement('video')
 function dispose(){probe.onloadedmetadata=probe.onseeked=null;probe.removeAttribute('src');probe.load()}
 if(video.videoWidth){
  const strip=box.querySelector('#frames'),count=12
  let index=0
  probe.muted=true;probe.preload='auto'
  function next(){if(index>=count)return dispose();probe.currentTime=(index+.5)*duration/count}
  probe.onloadedmetadata=next
  probe.onseeked=()=>{
   const c=document.createElement('canvas');c.width=144;c.height=100
   const w=probe.videoWidth,h=probe.videoHeight,scale=Math.max(144/w,100/h)
   c.getContext('2d').drawImage(probe,(144-w*scale)/2,(100-h*scale)/2,w*scale,h*scale)
   strip.append(c);index++;next()
  }
  probe.src=video.currentSrc
 }
 return ()=>{delete box.restore;delete box.pending;lifecycle.abort();stopPreview();dispose();box.replaceChildren();box.hidden=true;box.edits=[]
  start.value=0;end.value='';start.removeAttribute('max');end.removeAttribute('max')}
}
