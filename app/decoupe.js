function attachTimeline(video,box,start,end){
 const duration=video.duration,min=Math.min(.01,duration)
 let a=0,b=duration,drag='',previewing=false,frame=0
 const lifecycle=new AbortController(),on=(el,event,fn)=>el.addEventListener(event,fn,{signal:lifecycle.signal})
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi))
 const clock=t=>{const cs=Math.round(t*100);return Math.floor(cs/6000)+':'+String(Math.floor(cs/100)%60).padStart(2,'0')+'.'+String(cs%100).padStart(2,'0')}
 const percent=t=>100*t/duration+'%'
 box.hidden=false
 box.innerHTML=`<div class="cutReadout"><span id="spanTime"></span></div>
 <div id="film"><div id="frames"></div><div id="chosen"></div><div id="needle"></div>
 <div id="inPoint" role="slider" tabindex="0" aria-label="Début de l’extrait"></div>
 <div id="outPoint" role="slider" tabindex="0" aria-label="Fin de l’extrait"></div></div>
 <div class="cutButtons"><button id="markStart">Début ici</button><button id="markEnd">Fin ici</button><button id="full">Réinitialiser</button></div>`
 const film=box.querySelector('#film'),left=box.querySelector('#inPoint'),right=box.querySelector('#outPoint')
 const edits=box.edits=[]
 box.restore=items=>{
  freeze();mark=null;a=+start.value;b=+end.value||duration
  edits.splice(0,edits.length,...items);redraw();sync();seek(a)
 }
 let mark=null
 box.insertAdjacentHTML('beforeend','<div class="cutButtons edits"><button id="point">Marquer un point</button><button disabled id="cutRange">Retirer le passage</button><button disabled id="muteRange">Couper le son</button><output id="current"></output></div><div id="ranges"></div>')
 const segments=document.createElement('div')
 film.insertBefore(segments,box.querySelector('#needle'))
 const time=()=>video.currentTime
 function redraw(){
  segments.replaceChildren()
  const list=box.querySelector('#ranges')
  list.replaceChildren()
  for(const e of edits){
   const band=document.createElement('div')
   band.className='band '+e.type
   band.style.left=percent(e.a);band.style.width=percent(e.b-e.a);segments.append(band)
   const chip=document.createElement('button')
   chip.textContent=(e.type==='cut'?'Retiré ':'Muet ')+clock(e.a)+' – '+clock(e.b)+' ×'
   chip.title='Supprimer cette modification'
   chip.onclick=()=>{edits.splice(edits.indexOf(e),1);redraw()}
   list.append(chip)
  }
  if(mark!==null){
   const bar=document.createElement('div');bar.className='band marker';bar.style.left=percent(mark);segments.append(bar)
  }
  box.querySelector('#point').textContent=mark===null?'Marquer un point':'Annuler le point'
  remaining();cursor()
 }
 box.querySelector('#point').onclick=()=>{freeze();mark=mark===null?time():null;redraw()}
 for(const type of ['cut','mute'])box.querySelector('#'+type+'Range').onclick=()=>{
  if(mark===null)return
  freeze()
  edits.push({type,a:Math.min(mark,time()),b:Math.max(mark,time())})
  mark=null;redraw()
 }
 film.addEventListener('wheel',e=>{
  e.preventDefault()
  const step=(e.shiftKey?.001:e.ctrlKey?1:.01)*Math.sign(-e.deltaY)
  const key=e.target===left?'start':e.target===right?'end':'cursor'
  adjust(key,(key==='start'?a:key==='end'?b:time())+step)
 },{passive:false,signal:lifecycle.signal})
 film.title='Molette ± 0,01 s · Maj ± 0,001 s · Ctrl ± 1 s'
 const seek=t=>{video.currentTime=clamp(t,0,duration);cursor()}
 function cursor(){
  box.querySelector('#needle').style.left=percent(video.currentTime)
  box.querySelector('#current').textContent=(mark===null?'':clock(mark)+' → ')+time().toFixed(3)+' s'
  box.querySelector('#cutRange').disabled=box.querySelector('#muteRange').disabled=mark===null||Math.abs(mark-time())<.001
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
 function scrub(e){
  const r=film.getBoundingClientRect()
  adjust(drag,(e.clientX-r.left)*duration/r.width)
 }
 film.onpointerdown=e=>{
  if(e.button!==0)return
  drag=e.target===left?'start':e.target===right?'end':'cursor'
  film.setPointerCapture(e.pointerId)
  if(drag==='cursor')scrub(e)
  else{e.target.focus({preventScroll:true});adjust(drag,drag==='start'?a:b)}
 }
 film.onpointermove=e=>{if(drag&&film.hasPointerCapture(e.pointerId))scrub(e)}
 film.onlostpointercapture=()=>drag=''
 box.querySelector('#markStart').onclick=()=>adjust('start',video.currentTime)
 box.querySelector('#markEnd').onclick=()=>adjust('end',video.currentTime)
 box.querySelector('#full').onclick=()=>{a=0;b=duration;mark=null;edits.length=0;redraw();adjust('cursor',0)}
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
 return ()=>{delete box.restore;lifecycle.abort();stopPreview();dispose();box.replaceChildren();box.hidden=true;box.edits=[]
  start.value=0;end.value='';start.removeAttribute('max');end.removeAttribute('max')}
}
