// Shared, keyboard-accessible controls for source and rendered media.
const studioPlayer=(()=>{
 const paths={
  play:'M4 2h2v1h2v2h2v1h2v1h2v2h-2v1h-2v1H8v2H6v1H4z',
  pause:'M3 2h4v12H3zM10 2h4v12h-4z',
  sound:'M1 6h3V5h1V4h1V3h2v10H6v-1H5v-1H4v-1H1zM10 5h1v1h1v4h-1v1h-1zM12 2h1v1h1v2h1v6h-1v2h-1v1h-1v-2h1V4h-1z',
  muted:'M1 6h3V5h1V4h1V3h2v10H6v-1H5v-1H4v-1H1zM10 6h1v1h1v1h1V7h1V6h1v2h-1v1h1v2h-1v-1h-1V9h-1v1h-1v1h-1V9h1V8h-1z',
  expand:'M1 1h5v2H3v3H1zM10 1h5v5h-2V3h-3zM1 10h2v3h3v2H1zM13 10h2v5h-5v-2h3z',
  shrink:'M4 1h2v5H1V4h3zM10 1h2v3h3v2h-5zM1 10h5v5H4v-3H1zM10 10h5v2h-3v3h-2z'
 }
 function icon(el,key,label){
  el.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" d="'+paths[key]+'"/></svg>'
  el.setAttribute('aria-label',label);el.title=label
 }
 function time(seconds){
  if(!Number.isFinite(seconds))return '–:––'
  const t=Math.floor(seconds),pad=n=>String(n).padStart(2,'0')
  return (t>=3600?Math.floor(t/3600)+':':'')+(t>=3600?pad(Math.floor(t/60)%60):Math.floor(t/60))+':'+pad(t%60)
 }
 function fill(input){
  input.style.setProperty('--level',100*input.value/input.max+'%')
 }
 function volume(el,container){
  const box=document.createElement('div')
  box.className='studioVolume'
  box.innerHTML='<button type="button"></button><input type="range" aria-label="Volume" min="0" max="1" step=".01" value="1">'
  const btn=box.firstChild,slider=box.lastChild
  function sync(){
   const muted=el.userMuted||el.volume===0
   slider.value=muted?0:el.volume;fill(slider)
   icon(btn,muted?'muted':'sound',muted?'Activer le son':'Couper le son')
  }
  slider.oninput=()=>{
   el.volume=+slider.value;el.muted=el.userMuted=!el.volume;sync()
  }
  btn.onclick=()=>{
   if(!el.volume){el.volume=1;el.userMuted=true}
   el.muted=el.userMuted=!el.userMuted;sync()
  }
  container.append(box);sync()
 }
 function audio(el,parent,error){
  const bar=document.createElement('div')
  bar.className='studioAudio'
  bar.dir='ltr'
  bar.innerHTML='<button type="button" class="transport"></button><span class="elapsed" data-literal></span><input class="scrubber" type="range" min="0" max="1" step=".01" value="0" aria-label="Position"><span class="duration" data-literal></span>'
  const [play,elapsed,seek,duration]=bar.children
  volume(el,bar)
  function position(){
   const ready=Number.isFinite(el.duration)&&el.duration>0
   seek.disabled=!ready;seek.max=ready?el.duration:1;seek.value=el.currentTime||0
   elapsed.textContent=time(el.currentTime);duration.textContent=time(el.duration)
   seek.setAttribute('aria-valuetext',elapsed.textContent+' / '+duration.textContent)
   fill(seek)
  }
  function state(){
   icon(play,el.paused?'play':'pause',el.paused?'Lire':'Pause')
   bar.classList.toggle('playing',!el.paused)
  }
  play.onclick=()=>{
   if(el.paused)el.play().catch(e=>{if(e.name!=='AbortError')error()})
   else el.pause()
  }
  seek.oninput=()=>{el.currentTime=+seek.value;position()}
  seek.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault()
    el.currentTime=Math.min(el.duration,Math.max(0,el.currentTime+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?5:1)))
   }
  }
  for(const ev of ['timeupdate','durationchange','loadedmetadata','seeking','ended'])el.addEventListener(ev,position)
  for(const ev of ['play','pause','ended'])el.addEventListener(ev,state)
  position();state();bar.append(el);parent.append(bar)
 }
 return {icon,volume,audio}
})()
