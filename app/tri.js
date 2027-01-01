(()=>{
const root=document.createElement('div'),scope=root.attachShadow({mode:'open'})
scope.innerHTML='<link rel="stylesheet" href="tri.css"><main id="app"></main><dialog id="modal"></dialog><div id="toast" class="notice" role="status"></div>'
const $=s=>scope.querySelector(s),all=s=>[...scope.querySelectorAll(s)],D=$('#modal'),A=$('#app')
const icons={reveal:'M2 19V5h7l3 3h8v3M2 19l3-8h17l-3 8zM15 5l4-4m-4 0h4v4',folder:'M2 19V5a1 1 0 0 1 1-1h6l3 3h9a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3zM2 10h20',screen:'M3 4h18v16H3zM10 9l5 3-5 3z',list:'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',play:'M6 4v16l13-8z',pause:'M8 4v16M16 4v16',edit:'M4 16L17 3l4 4-13 13-5 1zM14 6l4 4',save:'M4 3h13l4 4v14H3V3zM8 3v6h8V3M7 21v-8h10v8',undo:'M3 5v6h6M3 11a9 9 0 1 1 2 7',sound:'M2 9h4l5-5v16l-5-5H2zM15 8q5 4 0 8M18 5q8 7 0 14',mute:'M2 9h4l5-5v16l-5-5H2zM16 9l6 6M16 15l6-6',crop:'M6 2v16h16M2 6h16v16',compress:'M3 3l6 6M3 9h6V3m12 0-6 6m0-6v6h6M3 21l6-6v6m0-6H3m18 6-6-6v6m0-6h6',cut:'M10 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8.7 8.5 11 12 21 18M10 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8.7 15.5 11 12 21 6',expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',sort:'M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4',settings:'M4 7h6m4 0h6M4 17h10m4 0h2M10 4h4v6h-4zM14 14h4v6h-4z',download:'M12 3v13m-6-6 6 6 6-6M3 16v5h18v-5',convert:'M3 7h17l-4-4m4 4-4 4M21 17H4l4-4m-4 4 4 4',text:'M3 4h18v13H10l-5 4v-4H3zM7 9h10M7 13h6',wave:'M2 10v4m4-9v14m4-12v10m4-7v4m4-11v18m4-13v8',check:'M4 12l5 5L20 6',x:'M6 6l12 12M6 18L18 6',copy:'M8 8h13v13H8zM16 5V3H3v13h2'}
function ic(k){return k?'<svg data-mark="'+k+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>':''}
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const btn=(i,n,fn,cls='',tip='',attr='')=>'<button class="'+cls+'" title="'+esc(tip||n)+'" aria-label="'+esc(tip||n)+'" data-click="'+fn+'" '+attr+'>'+ic(i)+n+'</button>'
const opt=(arr,val)=>arr.map((x,i)=>'<option value="'+i+'" '+(i==val?'selected':'')+'>'+esc(x)+'</option>').join('')
const clock=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
const mb=n=>n>999?(n/1000).toFixed(2)+' Go':Number(n.toFixed(2))+' Mo'
let timer
function note(t,undo=false){clearTimeout(timer);$('#toast').innerHTML=esc(t)+(undo?btn('undo','Annuler','back()','ghost'):'');timer=setTimeout(()=>$('#toast').innerHTML='',3200)}
function dialog(t,body){endHover();D.innerHTML='<div class="row"><h2 class="grow">'+t+'</h2>'+btn('x','','closeD()','ghost','Fermer')+'</div>'+body;if(!D.open){stop();D.showModal()}}
function closeD(){D.close()}
const types=['Tous les médias','Vidéos','Images','Audio']
function make(name,dur,size,art,id,url=''){
 const ext=name.split('.').pop(),type=/^(jpg|jpeg|png|gif|webp|avif|bmp)$/i.test(ext)?2:/^(wav|flac|mp3|m4a|ogg|opus|aac)$/i.test(ext)?3:1

 return {name:name.slice(0,-ext.length-1),ext,type,dur,size,id,url,ed:{},t:0}
}
const stored=()=>JSON.parse(localStorage.getItem('sort-session')||'{}')
let S={items:[],at:null,mode:0,filter:0,dup:0,order:0,auto:false,speed:1,dirs:[],dirNames:[],folder:'',jobs:[],gain:0,trash:0,moved:0,kept:0,volume:true,level:100}
let panel='',selected=new Set(),undo=[],redo=[],playing=false,paintId=0,scanning,running,paused=false,restore,saveTimer,watch
try{restore=stored();if(Array.isArray(restore.dirs))restore.dirs.forEach((d,i)=>{if(d){S.dirs.push(d);S.dirNames.push(restore.dirNames?.[i]||'')}})}catch{}
const fail=e=>note(e.message||String(e))
function persist(){
 clearTimeout(saveTimer)
 if(!S.folder)return
 saveTimer=setTimeout(flush,160)
}
function flush(){
 if(!S.folder)return
 const {folder,dirs,dirNames,mode,filter,auto,speed,deep,level,volume}=S
 const edits=S.items.filter(dirty).map(f=>[f.path,[f.stamp,f.ed,f.recovered?.offset??f.recoveryOffset]])
 try{localStorage.setItem('sort-session',JSON.stringify({folder,dirs,dirNames,mode,filter,auto,speed,deep,level,volume,path:item()?.path,edits}))}catch{note('Session trop volumineuse.')}
}
function snap(){if(!item())return;undo.push([item(),structuredClone(item().ed)]);if(undo.length>48)undo.shift();redo=[]}
function back(y=false){
 const a=y?redo:undo;if(!a.length)return
 const [f,ed]=a.pop();bounds.delete(f);(y?undo:redo).push([f,f.ed]);f.ed=ed;S.at=f.id;S.mode=S.filter=S.dup=0;if(panel!=='cut')panel='';render()
}
function list(){
 const order=S.dup?(a,b)=>a.pair-b.pair:[
  (a,b)=>a.id-b.id,(a,b)=>b.size-a.size,(a,b)=>b.dur-a.dur,(a,b)=>a.name.localeCompare(b.name)
 ][S.order]
 return S.items.filter(f=>!f.out&&!f.skip&&(!S.filter||S.filter===f.type)&&(!S.dup||f.dup&&(S.dup===1||f.dup===(S.dup===2?'Exact':'Similaire')))).sort(order)
}
function item(){return S.items.find(f=>f.id===S.at)}
const caption=f=>(f.ed.name??f.name)+'.'+f.ext,dirty=f=>Object.keys(f.ed).length>0
function filterBy(k,v){S[k]=+v;panel='';selected.clear();render()}
function openItem(id,items){
 S.at=id;S.mode=0
 const f=item()
 sizeChoice=f?.target??null
 panel=f?.preview&&canCompare(f)?'compare':''
 render(items)
}
function step(n){
 const a=list(),f=a[a.findIndex(x=>x.id===S.at)+n]
 if(f)openItem(f.id,a)
}

const rpc=(action,args={},progress)=>native('sort',{action,...args},progress)
const unpack=x=>({...make(x.name,0,x.size/1e6,0,x.id,x.url),path:x.path,stamp:x.stamp})
let nextFolder=''
const tail=p=>p.split(/[\\/]/).filter(Boolean).pop()||p
function start(folder=S.folder||restore?.folder||''){
 nextFolder=folder
 dialog('Trier un dossier',btn('folder',esc(folder||'Choisir un dossier…'),'browse()')+'<label>Inclure<select id="filter">'+opt(types,S.filter)+'</select></label><label><input type="checkbox" id="deep" '+(S.deep?'checked':'')+'>Sous-dossiers</label>'+btn('right','Commencer','begin()','solid')+(restore?.folder&&!S.folder?btn('undo','Reprendre · '+esc(tail(restore.folder)),'resume()'):''))
}
async function browse(){const p=await native('folder');if(p)start(p)}
async function resume(){await begin(restore)}
async function begin(old){
 if(scanning||running||S.jobs.some(j=>!j.done))return note('Termine les tâches en cours.')
 const folder=old?.folder||nextFolder
 if(!folder)return browse()
 const deep=old?.deep??$('#deep').checked,filter=old?.filter??+$('#filter').value
 if(S.folder&&folder===S.folder){flush();old=stored()}
 if(!old&&restore?.folder===folder&&!S.folder)old=restore
 if(S.folder&&S.folder!==folder&&S.items.some(dirty)&&!confirm('Changer de dossier effacera les brouillons de la session. Continuer ?'))return
 dialog('Ouverture…',btn('x','Annuler','cancelScan()'))
 try{
  scanning=rpc('scan',{folder,deep})
  const result=await scanning
  const drafts=new Map(old?.edits||[])
  S.items=result.items.map(x=>{const f=unpack(x),r=drafts.get(x.path);if(r?.[0]===f.stamp){f.ed=r[1];f.recoveryOffset=r[2]}return f})
  Object.assign(S,{folder,deep,filter,mode:old?.mode||0,dup:0,auto:old?.auto||false,speed:old?.speed||1,level:old?.level||100,volume:old?.volume??true,at:S.items.find(f=>f.path===old?.path)?.id,gain:0,moved:0,trash:0,kept:0,jobs:[]})
  selected.clear();undo=[];redo=[];panel='';closeD();render()
  if(result.skipped)note(result.skipped+' fichiers ignorés')
 }catch(e){closeD();fail(e)}finally{scanning=null}
}
function cancelScan(){scanning?.cancel();closeD()}
function clearDup(){S.dup=0;for(const f of S.items)delete f.dup}
function checkDuplicates(){
 if(!S.items.length)return start()
 if(S.jobs.some(j=>j.mode==='duplicates'&&!j.done))return jobsView()
 S.jobs.push({mode:'duplicates',name:'Vérification des doublons',progress:0})
 pump();updateStats()
}
function showMatches(){
 S.filter=0;S.dup=1;S.mode=1;selected.clear();render()
}
function duplicateFilter(){return (S.items.some(f=>f.dup)?'<select aria-label="Doublons" data-change="filterBy(\'dup\',this.value)">'+opt(['Tout afficher','Tous les doublons','Doublons exacts','Doublons similaires'],S.dup)+'</select>':'')}
async function scanDuplicates(j){
 j.task=rpc('duplicates',{smart:mediaOptions().smart,ids:S.items.map(f=>f.id)},x=>{
  j.detail=x.done+' / '+x.total;j.progress=Math.round(100*x.done/Math.max(1,x.total));updateStats()
 })
 const {matches,skipped}=await j.task
 if(j.cancelled)throw Error('Annulé')
 const wasFiltered=S.dup
 clearDup()
 const byId=new Map(S.items.map(f=>[f.id,f]))
 for(const [id,dup,pair] of matches)if(byId.has(id))Object.assign(byId.get(id),{dup,pair})
 j.matches=matches.length;j.progress=100
 j.detail=(matches.length?matches.length+' médias regroupés':'Aucun doublon détecté')+(skipped?' · '+skipped+' analyses partielles':'')
 if(!root.isConnected)return
 if(wasFiltered&&S.mode)return render()
 // Keep the active player, focus and hover timers intact when the scan completes.
 $('[aria-label="Doublons"]')?.remove()
 $('.scan')?.insertAdjacentHTML('afterend',duplicateFilter())
 for(const badge of all('.entry .badge,.fileline .badge'))badge.remove()
 if(S.mode){
  for(const row of all('.entry')){
   const f=byId.get(+row.dataset.id)
   if(f?.dup)row.querySelector('.label').insertAdjacentHTML('afterend',chip(f))
  }
 }else if(item())$('.fileline')?.insertAdjacentHTML('beforeend',chip(item()))
}
function mediaTag(f,thumb=false){
 if(f.type===2)return '<img loading="lazy" alt="Aperçu" src="'+f.url+'">'
 if(f.type===3)return '<div class="wave">'+ic('wave')+'</div>'+(thumb?'':'<audio src="'+f.url+'"></audio>')
 return '<video playsinline preload="metadata" '+(thumb?'muted src="'+f.url+'#t=0.1"':'src="'+f.url+'"')+'></video>'
}
// Only one thumbnail can play, and it stops when its row is recycled.
let hover,hoverTimer
let hoverVolume=Number(read('previewLevel',.35)),quiet=read('previewMuted',true)
function endHover(){
 clearTimeout(hoverTimer)
 if(!hover)return
 const {video,box,audio}=hover;hover=null
 video.pause();video.muted=true;video.loop=false;video.ontimeupdate=null
 if(audio){video.removeAttribute('src');video.load();video.remove()}
 else if(video.readyState)video.currentTime=Number(video.dataset.cover||.1)
 box.classList.remove('live')
 box.querySelector('.miniBar')?.remove();box.querySelector('.miniAudio')?.remove()
}
function expandPreview(box,row){
 const r=box.getBoundingClientRect(),b=row.parentNode.getBoundingClientRect()
 const gallery=S.mode===2
 const target=gallery?Math.max(420,Math.min(660,b.width*.39)):Math.max(350,Math.min(520,b.width*.32))
 const scale=Math.min(target/r.width,(b.width-8)/r.width,(b.height-8)/r.height)
 const w=r.width*scale,h=r.height*scale
 const x=Math.max(b.left+4,Math.min(b.right-w-4,r.left-(gallery?(w-r.width)/2:0)))
 const y=Math.max(b.top+4,Math.min(b.bottom-h-4,r.top-(h-r.height)/2))
 box.style.setProperty('--preview-transform','translate('+(x-r.left)+'px,'+(y-r.top)+'px) scale('+scale+')')
 box.style.setProperty('--preview-ui',1/scale)
 box.classList.add('live')
}
function playPreview(video){
 const preview=hover
 video.play().catch(error=>{
  // A new seek can pause playback before the previous play request resolves.
  if(hover===preview&&error.name!=='AbortError')endHover()
 })
}
function wirePreviewSeek(video,bar){
 let drag=null
 const ready=()=>Number.isFinite(video.duration)&&video.duration>0
 function paintTime(){
  if(!ready())return
  bar.setAttribute('aria-valuemax',video.duration)
  bar.setAttribute('aria-valuenow',video.currentTime)
  bar.style.setProperty('--played',100*video.currentTime/video.duration+'%')
  bar.setAttribute('aria-valuetext',clock(video.currentTime)+' / '+clock(video.duration))
 }
 const scrub=e=>{
  const r=bar.getBoundingClientRect()
  video.currentTime=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width))*video.duration
  paintTime()
 }
 bar.onclick=e=>e.stopPropagation()
 bar.onkeydown=e=>{
  if(!ready())return
  const t={ArrowLeft:video.currentTime-1,ArrowRight:video.currentTime+1,Home:0,End:video.duration-.01}[e.key]
  if(t==null)return
  e.preventDefault();e.stopPropagation()
  video.currentTime=Math.max(0,Math.min(video.duration-.01,t));paintTime()
 }
 bar.onpointerdown=e=>{
  if(e.button||drag!==null||!ready())return
  e.preventDefault()
  drag=e.pointerId
  bar.setPointerCapture(drag)
  video.pause()
  scrub(e)
 }
 bar.onpointermove=e=>{if(e.pointerId===drag)scrub(e)}
 bar.onpointerup=e=>{if(e.pointerId===drag)scrub(e)}
 bar.onlostpointercapture=e=>{
  if(e.pointerId!==drag||hover?.video!==video)return
  drag=null
  playPreview(video)
 }
 video.ontimeupdate=paintTime
 paintTime()
}
function beginHover(row){
 const box=row.querySelector('.thumb'),f=displayed[+box.dataset.index]
 if(!box.isConnected||!row.matches(':hover')||!S.mode||!f||f.type===2||D.open||document.hidden)return
 const audio=f.type===3,video=audio?document.createElement('audio'):box.querySelector('video')
 if(!video)return
 if(audio){video.src=f.url;box.append(video)}
 hover={video,box,audio}
 box.insertAdjacentHTML('beforeend','<span class="miniBar" role="slider" tabindex="0" aria-valuemin="0" aria-valuenow="0" aria-label="Position dans l’aperçu"></span><div class="miniAudio"><button aria-label="Son de l’aperçu"></button><input type="range" min="0" max="100" aria-label="Volume de l’aperçu"></div>')
 const controls=box.querySelector('.miniAudio'),bar=box.querySelector('.miniBar')
 const button=controls.firstChild,slider=controls.lastChild
 function sync(){
  video.volume=hoverVolume;video.muted=quiet
  button.innerHTML=ic(quiet?'mute':'sound');button.setAttribute('aria-pressed',!quiet)
  slider.value=quiet?0:Math.round(100*hoverVolume)
 }
 controls.onclick=e=>e.stopPropagation()
 button.onclick=()=>{quiet=!quiet;save('previewMuted',quiet);sync()}
 slider.oninput=()=>{
  quiet=+slider.value===0
  if(!quiet)hoverVolume=slider.value/100
  save('previewLevel',hoverVolume);save('previewMuted',quiet);sync()
 }
 wirePreviewSeek(video,bar)
 video.loop=true;sync()
 expandPreview(box,row)
 playPreview(video)
}
scope.addEventListener('pointerover',e=>{
 const row=e.target.closest('.entry')
 if(!row||e.pointerType==='touch'||row.contains(e.relatedTarget)||row.contains(hover?.box??null))return
 endHover();hoverTimer=setTimeout(()=>beginHover(row),1300)
})
scope.addEventListener('pointerout',e=>{
 const row=e.target.closest('.entry')
 if(row&&!row.contains(e.relatedTarget)&&!e.target.hasPointerCapture(e.pointerId))endHover()
})
scope.addEventListener('scroll',e=>{if(e.target.matches('.table,.tiles'))endHover()},true)
window.addEventListener('blur',endHover)
window.addEventListener('resize',endHover)
document.addEventListener('visibilitychange',endHover)
let displayed=[]
// Keep only the chosen timestamp per session item, never full preview frames.
function smartCover(video,f){
 if(!video||!mediaOptions().smart)return
 let attempt=0
 const current=()=>video.isConnected&&video.paused&&hover?.video!==video&&!video.error
 function inspect(){
  if(!current()||!Number.isFinite(video.duration)||video.seeking||video.readyState<2)return
  video.removeEventListener('loadeddata',inspect)
  video.removeEventListener('seeked',inspect)
  try{
   const canvas=document.createElement('canvas')
   canvas.width=24;canvas.height=14
   const ctx=canvas.getContext('2d')
   ctx.drawImage(video,0,0,24,14)
   const pixels=ctx.getImageData(0,0,24,14).data
   let sum=0,squares=0
   for(let j=0;j<pixels.length;j+=4){
    const l=(pixels[j]+2*pixels[j+1]+pixels[j+2])/4
    sum+=l;squares+=l*l
   }
   const mean=sum/336
   if((mean<12||squares/336-mean*mean<45)&&attempt<2&&video.duration>.5){
    const next=video.duration*[.2,.5][attempt++]
    video.addEventListener('seeked',inspect)
    video.currentTime=next
    return
   }
   video.dataset.cover=f.coverTime=video.currentTime
  }catch{/* The original first frame remains usable. */}
 }
 if(Number.isFinite(f.coverTime)){
  video.dataset.cover=f.coverTime
  video.addEventListener('loadedmetadata',()=>{if(current())video.currentTime=f.coverTime},{once:true})
 }else{
  video.addEventListener('loadeddata',inspect)
  video.addEventListener('seeked',inspect)
 }
}
function drawAll(items){
 endHover()
 watch?.observeArea?.disconnect();watch?.disconnect()
 displayed=S.mode?items:[]
 // Keep only visible thumbnails and one row ahead. Creating a video
 // element per file allocates a media player even without a source.
 watch=new IntersectionObserver((entries,observer)=>{
  if(watch!==observer)return
  for(const {target:box,isIntersecting} of entries){
   if(!box.isConnected)continue
   if(!isIntersecting){
     if(hover?.box===box)endHover()
    const player=box.querySelector('video')
    if(player){player.removeAttribute('src');player.load()}
    box.replaceChildren()
   }else if(!box.firstChild){
    const f=displayed[+box.dataset.index]
    box.innerHTML=mediaTag(f,true)+(f.dur?'<b>'+clock(f.dur)+'</b>':'')
    if(f.type===1)smartCover(box.querySelector('video'),f)
   }
  }
 },{root:$('.table,.tiles'),rootMargin:'100px 0px'})
 if(S.mode)all('.thumb').forEach(box=>watch.observe(box))
}
function stop(){
 const v=$('.stage :is(video,audio)'),after=$('.after')
 playing=false;cancelAnimationFrame(paintId)
 v?.pause();after?.pause()
 if(after?.readyState&&v?.readyState&&Math.abs(after.currentTime-v.currentTime)>.001)after.currentTime=v.currentTime
 if($('#play'))$('#play').innerHTML=ic('play')
}
function seek(t){
 let f=item();if(!f)return
 f.t=Math.max(0,Math.min(t,f.dur))
 const v=$('.stage :is(video,audio)');if(v&&v.readyState)v.currentTime=f.t
 paint(f)
}
function paint(f){
 const c=$('.stage canvas'),s=$('.seek'),v=$('.stage :is(audio,video)')
 if(!s)return
 const after=$('.after')
 if(after?.readyState){
  const drift=f.t-after.currentTime
  if(!playing){
   if(Math.abs(drift)>.001)after.currentTime=f.t
  }else if(!after.seeking){
   // Nudge the muted player into sync without repeatedly decoding from a keyframe.
   const rate=S.speed*(Math.abs(drift)<.009?1:drift>0?1.05:.95)
   if(Math.abs(drift)>.13)after.currentTime=f.t
   if(Math.abs(after.playbackRate-rate)>.001)after.playbackRate=rate
  }
 }
 if(s.id==='head')s.style.left=100*f.t/(f.dur||1)+'%';s.value=f.t;s.style.setProperty('--pos',f.t/(f.dur||1)*100+'%');$('#elapsed').textContent=panel==='cut'?precise(f.t):clock(f.t)
 if(v)v.muted=!S.volume||!!(f.ed.muted??f.saved?.muted)||!!(f.ed.mutes||f.saved?.mutes)?.some(([a,b])=>f.t>=a&&f.t<b)
}
async function toggle(){
 const f=item()
 if(!f||f.type===2)return
 if(playing)return stop()
 if(f.t>=f.dur)seek(0)
 const v=$('.stage :is(video,audio)')
 if(v){v.playbackRate=S.speed;try{await v.play()}catch(e){if(v.error)return recoverPlayer(f,v);if(e.name!=='AbortError')note('Lecture indisponible.');return}}
 if(f!==item()||S.mode||!v.isConnected)return
 playing=true
 const other=$('.after')
 if(other){other.playbackRate=S.speed;if(Math.abs(other.currentTime-v.currentTime)>.01)other.currentTime=v.currentTime;other.play().catch(()=>{})}
 $('#play').innerHTML=ic('pause')
 let last=performance.now()
 function frame(now){
  if(!playing)return
  if(now-last>=50){
   f.t=v?v.currentTime:f.t+(now-last)/1000*S.speed;last=now
   for(let [a,b] of joined(f.ed.cuts||f.saved?.cuts||[]))if(f.t>=a&&f.t<b)seek(b)
   paint(f)
   if(f.t>=f.dur||v?.ended){stop();return}
  }
  paintId=requestAnimationFrame(frame)
 }
 frame(last)
}

const modeBar=()=>'<div class="group">'+['Individuel','Liste','Galerie'].map((n,i)=>btn(['screen','list','grid'][i],'<span>'+n+'</span>','view('+i+')',S.mode===i?'on':'',n)).join('')+'</div>'
// Only the current player can trigger recovery. Thumbnails and scrub previews
// never launch FFmpeg. Switching files cancels any pending read or copy.
function forgetInactiveCopies(){
 for(const f of S.items){
  if(S.jobs.some(j=>j.f===f&&!j.done))continue
  if(f.id!==S.at||panel!=='compare')delete f.preview
  if(!f.recovered||f.preview||f.id===S.at||dirty(f)||selected.has(f.id))continue
  f.url=f.originalUrl;f.dur=f.t=0
  delete f.recovered;delete f.recoveryError
  bounds.delete(f)
 }
}
let rescue
function cancelRecovery(){
 if(!rescue)return
 clearTimeout(rescue.timer);rescue.request?.cancel();rescue=null
}
function showRecovery(f){
 const box=$('#recovery')
 if(!box||item()!==f)return
 box.textContent=f.recoveryError||rescue?.message||recoveryLabel(f.recovered)
 box.classList.toggle('working',!!rescue)
 box.classList.toggle('failed',!!f.recoveryError)
}
function recoverPlayer(f,el){
 if(!el?.isConnected||item()!==f||S.mode||el.error?.code===1)return
 stop()
 if(f.recovered||f.recoveryError){
  f.recoveryError||='La copie reste illisible. Original conservé.'
  showRecovery(f);return
 }
 if(rescue)return
 const job=rescue={f,message:'Analyse du média…'}
 showRecovery(f)
 job.timer=setTimeout(async()=>{
  try{
   job.request=native('session',{action:'recover',source:f.id},()=>{
    if(rescue===job){job.message='Récupération en cours…';showRecovery(f)}
   })
   const result=await job.request
   if(rescue!==job||item()!==f)return
   if(!result?.url||!Number.isInteger(result.id))throw Error()
   f.originalUrl=f.url;f.recovered=result;f.url=result.url;f.t=0;f.dur=0
   bounds.delete(f)
   rescue=null
   render()
  }catch(e){
   if(rescue!==job)return
   rescue=null
   f.recoveryError=recoveryFailure(e)
   showRecovery(f)
  }
 },350)
}
function render(items){
 clearTimeout(detailTimer);infoRequest?.cancel();infoRequest=null
 stop()
 const a=items||list();if(!a.some(f=>f.id===S.at)){S.at=a[0]?.id;panel=''}
 let f=item(),i=a.indexOf(f)
 if(panel==='compare'&&!canCompare(f))panel=''
 if(rescue&&(rescue.f!==f||S.mode))cancelRecovery()
 A.classList.toggle('single',!!f&&!S.mode)
 A.classList.toggle('trim',panel==='cut'&&!S.mode)
 A.innerHTML='<div class="bar"><h1>Trier</h1>'+btn('folder',esc(tail(S.folder)||'Dossier')+' ⌄','start()','folder ghost','Choisir un dossier')+(f&&!S.mode?btn('reveal','','revealMedia()','ghost locate','Afficher ce média dans l’Explorateur'):'')+'<div class="grow"></div>'+modeBar()+'</div>'+
 '<div class="bar"><select aria-label="Type" data-change="filterBy(\'filter\',this.value)">'+opt(types,S.filter)+'</select>'+btn('copy','Vérifier les doublons','checkDuplicates()','ghost scan')+duplicateFilter()+(S.mode?'<select aria-label="Ordre" data-change="filterBy(\'order\',this.value)">'+opt(['Ordre initial','Taille ↓','Durée ↓','Nom A–Z'],S.order)+'</select>':'')+'<div class="grow"></div>'+(S.mode?'<label><input id="all" type="checkbox" data-change="selectAll(this.checked)">Tout sélectionner</label>':'')+'</div>'+
 (!f?'<div class="fields" style="text-align:center;margin:12vh auto"><h2>Aucun média dans cette sélection</h2>'+btn('folder','Changer de dossier ou de filtre','start()')+'</div>':S.mode?collection(a):one(f,i,a.length))+
 '<div class="row"><small class="grow" id="stats"></small>'+btn('undo','Annuler','back()','ghost tiny','Annuler · Ctrl + Z','id="undo"')+btn('list','Bilan','summary()','ghost tiny')+'</div>'
 drawAll(a);updateStats();persist();if($('#sizeBar'))setSize()
 if(!S.mode&&f){
  viewer(f);if(panel==='compare')wireSplit(f);loadFacts(f);syncVolume();showRecovery(f)
  const player=$('.stage :is(video,audio,img)')
  if(player)player.onerror=()=>recoverPlayer(f,player)
  const v=$('.stage :is(video,audio)')
  if(v){
   v.onloadedmetadata=()=>{if(item()!==f||!v.isConnected||!Number.isFinite(v.duration))return;f.dur=v.duration;summaryFacts(f);$('.seek').max=f.dur;$('#duration').textContent=clock(f.dur);seek(f.t);initFilm(f);if(root.isConnected&&S.auto&&!panel&&!document.querySelector('#tools[hidden]'))toggle()}

  }else if(f.type!==2){paint(f);if(S.auto&&!panel)toggle()}
  if($('input.seek'))$('.seek').onwheel=e=>{e.preventDefault();stop();seek(f.t-Math.sign(e.deltaY)*.01)}
  if(panel==='crop')cropBox()
 }else if(S.mode)syncSelect()
}
const chip=f=>f.dup?'<span class="badge '+(f.dup==='Exact'?'exact':'similar')+'">Doublon '+f.dup.toLowerCase()+' · '+f.pair+'</span>':''
let infoRequest,detailTimer,zoomBy
function facts(f){
 const m=f.info?.media,streams=m?.streams||[],v=streams.find(x=>x.codec_type==='video'),a=streams.find(x=>x.codec_type==='audio')
 const rate=n=>+n>=1e6?(n/1e6).toFixed(2)+' Mbit/s':+n>0?Math.round(n/1000)+' kbit/s':''
 const date=n=>n?new Date(n).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'}):''
 const [num,den]=String(v?.avg_frame_rate||'0/1').split('/').map(Number)
 const fps=den&&num?+(num/den).toFixed(3):0
 const w=f.w||v?.width,h=f.h||v?.height,t=f.dur||+m?.format?.duration
 const rows=[['Format',f.ext.toUpperCase()],[f.recovered?'Original':'Taille',mb(f.size)],['Copie',f.recovered?mb(sourceSize(f)):null],['Résolution',w&&h?w+' × '+h:null],['Durée',t&&f.type!==2?precise(t):null],
 ['Fréquence',fps&&f.type===1?fps+' i/s':null],['Débit total',rate(m?.format?.bit_rate)],
 [f.type===2?'Image':'Vidéo',v?.codec_name?.toUpperCase()],['Profil',v?.profile],['Débit vidéo',rate(v?.bit_rate)],['Pixels',v?.pix_fmt],['Couleur',v?.color_space],
 ['Audio',a?.codec_name?.toUpperCase()],['Débit audio',rate(a?.bit_rate)],['Échantillonnage',+a?.sample_rate?a.sample_rate/1000+' kHz':null],['Canaux',a?.channel_layout||a?.channels],['Profondeur',a?.bits_per_sample?a.bits_per_sample+' bits':null],
 ['Pistes audio',a?streams.filter(x=>x.codec_type==='audio').length:null],['Sous-titres',streams.filter(x=>x.codec_type==='subtitle').length],['Créé le',date(f.info?.created)],['Modifié le',date(f.info?.modified)]]
 return rows.filter(([,value])=>value&&value!=='unknown').map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+esc(value)+'</dd></div>').join('')
}
function summaryFacts(f){
 if(item()!==f)return
 if($('#facts'))$('#facts').innerHTML=facts(f)
 if($('#details'))$('#details').innerHTML=facts(f)+'<p>'+esc(f.path)+'</p>'+(f.info&&!f.info.media?'<small>Détails techniques indisponibles. Vérifie le module FFprobe.</small>':'')
}
function mediaInfo(){
 const f=item()
 dialog('Informations du média','<dl id="details" class="facts"></dl>'+btn('folder','Afficher dans l’Explorateur','revealMedia()'))
 loadFacts(f,true)
}
function revealMedia(index){
 const path=index===undefined?item()?.path:S.jobs[index]?.output
 if(path)return native('reveal',{path})
}
function loadFacts(f,details=false){
 summaryFacts(f)
 const smart=mediaOptions().smart
 if(f.info&&(!f.info.media?.quick||(!details&&smart)))return
 clearTimeout(detailTimer)
 detailTimer=setTimeout(async()=>{
  try{
   const req=infoRequest=rpc('info',{source:f.id,smart,details})
   const result=await req
   if(req!==infoRequest)return
   f.info=result||{}
   summaryFacts(f)
  }catch{}
 },details?0:smart?100:230)
}
function volumeBox(){
 return '<div class="volume">'+btn(S.volume?'sound':'mute','','sound(this)','','Son','id="speaker"')+'<label class="level"><input aria-label="Volume" type="range" min="0" max="100" value="'+(S.volume?S.level:0)+'"><output></output></label></div>'
}
function syncVolume(){
 const v=$('.stage :is(video,audio)'),el=$('.level input')
 if(!v||!el)return
 v.volume=S.level/100
 el.value=S.volume?S.level:0
 $('.level output').textContent=el.value+' %'
 $('#speaker').innerHTML=ic(S.volume?'sound':'mute')
 paint(item())
}
function zoomControls(){
 return '<div class="zoom">'+btn('','−','zoomBy(-1)','ghost','Dézoomer')+'<button id="resetZoom" title="Revenir à la taille initiale" data-click="zoomBy(0)">100 %</button>'+btn('','+','zoomBy(1)','ghost','Zoomer')+'</div>'
}
function viewer(f){
 const stage=$('.stage'),area=$('.viewport'),node=stage.firstElementChild
 let scale=1,x=0,y=0,drag
 const apply=()=>{
  const dx=Math.max(0,(stage.offsetWidth*scale-area.clientWidth)/2)
  const dy=Math.max(0,(stage.offsetHeight*scale-area.clientHeight)/2)
  x=Math.max(-dx,Math.min(dx,x));y=Math.max(-dy,Math.min(dy,y))
  stage.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')'
  stage.style.cursor=dx||dy?'grab':'pointer'
  const reset=$('#resetZoom')
  if(reset){
   reset.textContent=Math.round(scale*100)+' %'+(scale!==1?' ↺':'')
   reset.disabled=scale===1
  }
 }
 const fit=()=>{
  if(f.type===3)return
  f.w=node.naturalWidth||node.videoWidth
  f.h=node.naturalHeight||node.videoHeight
  if(!f.w||!f.h)return
  const [l,t,w,h]=panel!=='crop'&&f.ed.crop||[0,0,1,1]
  const k=Math.min(area.clientWidth/(f.w*w),area.clientHeight/(f.h*h),document.fullscreenElement||f.type===1?Infinity:2)
  const width=f.w*k,height=f.h*k
  Object.assign(stage.style,{width:width*w+'px',height:height*h+'px'})
  Object.assign(node.style,{position:'absolute',width:width+'px',height:height+'px',maxWidth:'none',maxHeight:'none',left:-l*width+'px',top:-t*height+'px'})
  apply();summaryFacts(f)
 }
 if(f.type===2)node.onload=fit
 if(f.type===1)node.addEventListener('loadedmetadata',fit)
 watch.observeArea=new ResizeObserver(fit);watch.observeArea.observe(area)
 fit()
 zoomBy=(n,px=0,py=0)=>{
  if(!$('#resetZoom'))return
  const old=scale
  scale=n?Math.min(8,Math.max(.25,scale*1.25**n)):1
  if(Math.abs(scale-1)<.001)scale=1
  x=scale===1?0:px-(px-x)*scale/old;y=scale===1?0:py-(py-y)*scale/old
  apply()
 }
 area.onwheel=e=>{
  if(!$('#resetZoom'))return
  e.preventDefault()
  const r=area.getBoundingClientRect()
  zoomBy(-Math.sign(e.deltaY),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
 }
 stage.ondragstart=()=>false
 area.onpointerdown=e=>{
  if(e.button||e.target.closest('.cropbox,.split'))return
  drag=[e.clientX,e.clientY,x,y]
  area.setPointerCapture(e.pointerId)
 }
 area.onpointermove=e=>{
  if(!drag||scale<=1)return
  x=drag[2]+e.clientX-drag[0];y=drag[3]+e.clientY-drag[1];apply()
 }
 area.onpointerup=e=>{
  if(!drag)return
  const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=null
  if(Math.hypot(dx,dy)<5&&f.type!==2)toggle()
 }
 area.onlostpointercapture=()=>drag=null
}
function one(f,i,total){
 const media=f.type!==2
 return '<div class="workspace"><div class="preview"><div class="viewport"><div id="recovery" role="status"></div><div class="stage">'+mediaTag(f)+(panel==='crop'?'<div class="cropbox"><i></i></div>':'')+(panel==='compare'?'<video class="after" muted playsinline src="'+f.preview.url+'"></video><div class="split" role="slider" tabindex="0" aria-label="Séparation avant et après" aria-valuemin="0" aria-valuemax="100"></div><span class="stamp">Avant</span><span class="stamp" style="left:auto;right:12px">Après</span>':'')+'</div></div>'+
 (media?'<div class="transport">'+btn('play','','toggle()','','Lecture ou pause · Espace','id="play"')+'<span id="elapsed">'+clock(f.t)+'</span>'+(panel==='cut'?bar():'<input class="seek" aria-label="Position" type="range" value="'+f.t+'" min="0" max="'+f.dur+'" step="0.01" data-input="seek(+this.value)">')+'<span id="duration">'+clock(f.dur)+'</span>'+(f.type===1&&panel!=='crop'?zoomControls():'')+'<select aria-label="Vitesse" data-change="speed(+this.value)">'+[1,1.5,2,4].map(k=>'<option value="'+k+'" '+(S.speed===k?'selected':'')+'>×'+k+'</option>').join('')+'</select>'+volumeBox()+btn('expand','','full()','','Plein écran · F')+'</div>':'<div class="transport picture">'+(panel!=='crop'?zoomControls():'')+btn('expand','','full()','','Plein écran · F')+'</div>')+
 '<div class="row fileline"><div class="name grow">'+ic('edit')+'<input id="name" aria-label="Nom du fichier" maxlength="140" data-focus="this.once=false" data-keydown="if(event.key===&quot;Enter&quot;)this.blur()" data-input="rename(this)" value="'+esc(f.ed.name??f.name)+'"><span>.'+esc(f.ext)+'</span></div>'+btn('trash','','removeAsk()','red','Mettre à la corbeille')+chip(f)+'<small class="dirty" id="draft">'+(dirty(f)?'Brouillon':'')+'</small></div></div>'+
 '<aside class="actions '+(panel?'editing':'')+'">'+aside(f)+'</aside></div>'+
 '<div class="foot">'+btn('left','','step(-1)','','Précédent',i?'':'disabled')+'<span class="count">'+(i+1)+' / '+total+'</span>'+btn('right','','step(1)','','Suivant',i===total-1?'disabled':'')+'<label class="switch autoplay"><input type="checkbox" '+(S.auto?'checked':'')+' data-change="S.auto=this.checked;persist();if(S.auto&&!playing)toggle()">Lecture auto</label><div class="grow"></div>'+btn('undo','Réinitialiser','resetOne()','ghost','Revenir à la dernière sauvegarde')+btn('save','Sauvegarder','saveAsk()','solid')+'</div>'
}
function full(){if(document.fullscreenElement)document.exitFullscreen();else $('.viewport')?.requestFullscreen().catch(()=>{})}
function sound(){S.volume=!S.volume;syncVolume();persist()}
function speed(n){S.speed=n;let v=$('.stage :is(video,audio)');if(v)v.playbackRate=n;if($('.after'))$('.after').playbackRate=n;persist()}
function rename(el){let f=item();if(!el.once){snap();el.once=true;$('#undo').disabled=false}if(el.value===f.name)delete f.ed.name;else f.ed.name=el.value;$('#draft').textContent=dirty(f)?'Brouillon':'';persist()}
function resetOne(){delete item().target;delete item().preview;bounds.delete(item());sizeChoice=null;snap();item().ed={};panel='';render();note('Brouillon réinitialisé',true)}
function setPanel(k){if(k==='compress')sizeChoice=item().target??null;panel=k;render()}
function change(k,v){snap();if(v===false||Array.isArray(v)&&!v.length)delete item().ed[k];else item().ed[k]=v;editRefresh()}
function heading(n){return '<div class="row">'+btn('left','','setPanel(\'\')','ghost','Retour')+'<h2>'+n+'</h2></div>'}
function aside(f){
 let e=f.ed
 if(panel==='cut')return editor(f)
 if(panel==='crop')return heading('Recadrer')+'<p>Déplace le cadre ou tire le coin inférieur droit.</p><div class="stack">'+['Moitié gauche','Moitié droite','Carré','Original'].map((n,i)=>btn('crop',n,'cropPreset('+i+')')).join('')+'</div>'+btn('check','Appliquer au brouillon','applyCrop()','solid')
 if(panel==='compare')return heading('Avant / après')+'<b>'+mb(sourceSize(f))+' → '+mb(f.preview.size/1e6)+'</b><input type="range" aria-label="Comparaison" data-input="compare(this)">'+btn('left','Compression',"setPanel('compress')")
 if(panel==='compress')return heading('Compresser')+profiles([f])+(f.type===1?btn('screen',compareTitle(f),'comparePreview()','','Comparer','id="compareNow"'):'')+btn('check','Appliquer au brouillon','useProfile()','solid')
 return '<div class="row factsTop"><h3 class="grow">Informations</h3>'+btn('','Détails','mediaInfo()','ghost','Toutes les informations')+'</div><dl class="facts" id="facts">'+facts(f)+'</dl><hr><div class="row"><h3 class="grow">Classer</h3>'+btn('settings','','folders()','ghost','Modifier les raccourcis')+'</div><div class="stack shortcuts">'+(S.dirs.some(Boolean)?S.dirs.map((d,i)=>d?'<button class="dest" data-click="moveTo('+i+')">'+ic('folder')+'<span>'+esc(dirName(i))+'</span><kbd class="push">'+esc(window.keys?.label('dir'+i)||'')+'</kbd></button>':'').join(''):btn('folder','Choisir un dossier','chooseDir(0)'))+'</div><hr><h3>Modifier</h3><div class="stack">'+(f.type!==2?btn('cut','Couper et son',"setPanel('cut')"):'')+(f.type!==3?btn('crop','Recadrer',"setPanel('crop')"):'')+(f.type===2&&f.ext.toLowerCase()!=='gif'?btn('expand','Envoyer vers Upscale','sendUpscale()'):'')+btn('compress','Compresser',"setPanel('compress')")+(canCompare(f)?btn('screen','Comparer',"setPanel('compare')",'readyCompare'):'')+'</div>'+(e.factor?'<small>Estimation · '+mb(sourceSize(f)*e.factor)+'</small>':'')+(e.crop?'<small>Recadrage défini</small>':'')
}
const bounds=new WeakMap()
const precise=t=>clock(t+.00001)+'.'+String(Math.floor((t+.00001)*100)%100).padStart(2,'0')
function limits(f){
 if(!bounds.has(f)||bounds.get(f)[1]>f.dur||!bounds.get(f)[1])bounds.set(f,[0,f.dur])
 return bounds.get(f)
}
const joined=timelineTools.merge
const leftTime=(f,cuts)=>Math.max(0,f.dur-joined(cuts).reduce((s,[a,b])=>s+b-a,0))
function bar(){
 return '<div class="film" tabindex="0" aria-label="Piste de montage"><div class="strip"><canvas id="filmstrip" width="1040" height="72"></canvas></div><div class="shades"></div><div id="selectBox"><button class="handle" data-edge="0" aria-label="Début de la sélection"></button><button class="handle" data-edge="1" aria-label="Fin de la sélection"></button></div><div class="seek" id="head"></div></div><div class="times"></div>'
}
function editor(f){
 const cuts=f.ed.cuts||f.saved?.cuts||[],mutes=f.ed.mutes||f.saved?.mutes||[]
 return heading('Couper et son')+'<div class="hint">Glisse pour lire, ajuste les poignées et ajoute des passages avec +.</div><div class="bounds">'+['Début','Fin'].map((x,i)=>'<label>'+x+' · '+(i?'O':'I')+'<input type="text" autocomplete="off" id="t'+i+'" data-change="typeTime('+i+',this)" data-keydown="if(event.key===&quot;Enter&quot;)this.blur()"></label>').join('')+'</div><div class="row stats"><span id="len"></span><span class="push">Final · '+precise(leftTime(f,cuts))+'</span></div>'+btn('','＋ Ajouter le passage','addRange()')+'<div class="editlist">'+(f.ed.pending||[]).map(([a,b],i)=>'<div class="rangeItem">'+btn('',precise(a)+' – '+precise(b),'editRange('+i+')','','Modifier le passage '+(i+1))+btn('x','',"removeRange('pending',"+i+")",'','Supprimer le passage '+(i+1))+'</div>').join('')+'</div><div class="stack">'+btn('cut','Retirer la sélection',"applyRange('cuts')")+btn('check','Garder uniquement',"applyRange('keep')")+btn('mute','Rendre muet',"applyRange('mutes')")+'</div><label class="switch"><input type="checkbox" '+((f.ed.muted??f.saved?.muted)?'checked':'')+' data-change="change(\'muted\',this.checked)">Tout rendre muet</label><div class="editlist">'+['cuts','mutes'].map(k=>(k==='cuts'?cuts:mutes).map(([a,b],i)=>btn('x',(k==='cuts'?'Retiré ':'Muet ')+precise(a)+' – '+precise(b),"removeRange('"+k+"',"+i+")")).join('')).join('')+'</div>'
}
function editRange(i){
 const f=item(),ranges=(f.ed.pending||[]).slice(),[a,b]=limits(f)
 const [range]=ranges.splice(i,1)
 if(!range)return
 if(a>0||b<f.dur)ranges.push([a,b])
 bounds.set(f,range.slice());f.t=range[0];change('pending',ranges)
}
function addRange(){
 const f=item(),[a,b]=limits(f),ranges=f.ed.pending||[]
 const next=a===0&&b===f.dur?timelineTools.suggest(ranges,f.dur,f.t):[a,b]
 if(!next||next[1]-next[0]<.009)return note('Aucun passage disponible.')
 bounds.delete(f);change('pending',[...ranges,next])
 window.grabbitFeedback?.($('.rangeItem:last-child button:first-child'))
}
function applyRange(k){
 const f=item(),[a,b]=limits(f),pending=f.ed.pending||[]
 const all=joined([...pending,...(pending.length&&a===0&&b===f.dur?[]:[[a,b]])])
 let ranges=[...(f.ed[k]||[]),...all]
 if(k==='keep'){
  k='cuts';ranges=[...(f.ed.cuts||[])]
  ranges.push(...timelineTools.gaps(all,f.dur))
 }
 if(k==='cuts'&&leftTime(f,ranges)<.01)return note('Conserve au moins une partie du média.')
 snap();delete f.ed.pending;f.ed[k]=joined(ranges);f.t=0;bounds.delete(f);editRefresh()
}
function removeRange(k,i){const f=item();change(k,(f.ed[k]||f.saved?.[k]||[]).filter((_,j)=>i!==j))}
function typeTime(i,input){
 const t=input.value.trim().replace(',','.').split(':').reduce((a,x)=>60*a+Number(x),0)
 if(Number.isFinite(t))edge(i,t);else updateSelection()
}
function edge(i,t){
 const f=item(),v=limits(f);if(!f.dur)return
 t=Math.round(t*100)/100
 v[i]=i?Math.min(f.dur,Math.max(v[0]+.01,t)):Math.max(0,Math.min(v[1]-.01,t))
 stop();seek(v[i]);updateSelection()
}
function updateSelection(){
 const f=item(),[a,b]=limits(f),dur=f.dur||1
 const area=$('#selectBox')
 area.hidden=!!f.ed.pending?.length&&a===0&&b===dur
 area.style.left=100*a/dur+'%';area.style.width=100*(b-a)/dur+'%'
 $('#t0').value=precise(a);$('#t1').value=precise(b)
 $('#len').textContent=area.hidden?f.ed.pending.length+' en attente':precise(b-a)
}
function drawRanges(f){
 const dur=f.dur||1
 $('.shades').innerHTML=['cuts','mutes','pending'].map(k=>(f.ed[k]||[]).map(([a,b],i)=>'<i class="'+(k==='mutes'?'silent':k==='pending'?'pending':'')+'" style="left:'+100*a/dur+'%;width:'+100*(b-a)/dur+'%">'+(k==='pending'?timelineTools.handles(i):'')+'</i>').join('')).join('')
}
function editRefresh(){
 const f=item()
 if(panel!=='cut'||!$('.film'))return render()
 stop();$('.actions').innerHTML=editor(f)
 drawRanges(f);updateSelection();seek(f.t)
 $('#draft').textContent=dirty(f)?'Brouillon':''
 updateStats();persist()
}
function initFilm(f){
 const film=$('.film');if(!film||!f.dur)return
 const dur=f.dur
 $('.times').innerHTML=Array.from({length:6},(_,i)=>'<span>'+clock(i*dur/5)+'</span>').join('')
 drawRanges(f)
 const strip=$('#filmstrip'),ctx=strip.getContext('2d')
 
 if(f.type===3){
  ctx.fillStyle='#95959f'
  for(let x=0;x<1040;x+=4){let h=3+28*Math.abs(Math.sin(x*.024)*Math.sin(x*13));ctx.fillRect(x,36-h,2,h*2)}
 }else if(f.url){
  const video=document.createElement('video');video.muted=true;video.preload='auto'
  let j=0
  function next(){if(!strip.isConnected||j===10){video.removeAttribute('src');video.load();return}video.currentTime=(j+.5)*dur/10}
  video.onloadedmetadata=next
  video.onseeked=()=>{ctx.drawImage(video,104*j++,0,104,72);next()}
  video.src=f.url
 }
 updateSelection()
 const scrub=t=>{stop();seek(t)}
 function adjustRange(index,side,t,first){
  if(index<0)return edge(side,t)
  if(first)snap()
  const r=f.ed.pending[index],value=Math.round(t*100)/100
  r[side]=side?Math.min(dur,Math.max(r[0]+.01,value)):Math.max(0,Math.min(r[1]-.01,value))
  const band=all('.shades .pending')[index]
  band.style.left=100*r[0]/dur+'%';band.style.width=100*(r[1]-r[0])/dur+'%'
  all('.rangeItem button:first-child')[index].textContent=precise(r[0])+' – '+precise(r[1])
  scrub(r[side])
 }
 const get=(index,side)=>(index<0?limits(f):f.ed.pending[index])[side]
 timelineTools.bind(film,dur,scrub,get,adjustRange,()=>{persist();updateStats()})
 film.onwheel=e=>{e.preventDefault();scrub(f.t-Math.sign(e.deltaY)*(e.shiftKey?1:.01))}
 film.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault();e.stopPropagation()
  const {edge:i,range}=e.target.dataset,delta=(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?1:.01)
  if(i===undefined)return scrub(f.t+delta)
  const index=Number(range??-1)
  adjustRange(index,+i,get(index,+i)+delta,true);persist();updateStats()
 }
}
let box
function cropPreset(i){const stage=$('.stage'),r=stage.clientWidth/stage.clientHeight||1,w=Math.min(1,1/r),h=Math.min(1,r);box=[[0,0,.5,1],[.5,0,.5,1],[(1-w)/2,(1-h)/2,w,h],[0,0,1,1]][i];position()}
function position(){const [x,y,w,h]=box;Object.assign($('.cropbox').style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'})}
function cropBox(){box=(item().ed.crop||item().saved?.crop)?.slice()||[.1,.1,.8,.8];position();const b=$('.cropbox');b.onpointerdown=e=>{e.stopPropagation();b.setPointerCapture(e.pointerId);let [x,y,w,h]=box,r=$('.stage').getBoundingClientRect(),resize=e.target!==b;b.onpointermove=m=>{let dx=(m.clientX-e.clientX)/r.width,dy=(m.clientY-e.clientY)/r.height;box=resize?[x,y,Math.max(.1,Math.min(1-x,w+dx)),Math.max(.1,Math.min(1-y,h+dy))]:[Math.max(0,Math.min(x+dx,1-w)),Math.max(0,Math.min(y+dy,1-h)),w,h];position()};b.onlostpointercapture=()=>b.onpointermove=null}}
function applyCrop(){panel='';change('crop',box.slice())}
function collection(a){
 return '<div class="'+(S.mode===1?'table':'tiles')+'">'+a.map((f,i)=>'<div class="entry" data-id="'+f.id+'" data-click="if(event.ctrlKey||event.shiftKey)pick('+f.id+',event);else openItem('+f.id+')"><input type="checkbox" aria-label="Sélectionner '+esc(caption(f))+'" data-click="event.stopPropagation();pick('+f.id+',event)"><div class="thumb" data-index="'+i+'"></div><div class="label grow">'+esc(caption(f))+(dirty(f)?' •':'')+'</div>'+chip(f)+'<small class="meta">'+types[f.type]+'</small><span class="size">'+mb(f.size)+'</span></div>').join('')+'</div><div class="row tools" id="tools"></div>'
}
let lastPick=-1
function pick(id,e){
 if(e.shiftKey&&lastPick!==-1){
  const a=displayed.findIndex(f=>f.id===lastPick),b=displayed.findIndex(f=>f.id===id)
  if(a>=0&&b>=0){
   for(let i=Math.min(a,b);i<=Math.max(a,b);i++)selected.add(displayed[i].id)
   lastPick=id;return syncSelect()
  }
 }
 if(selected.has(id))selected.delete(id)
 else selected.add(id)
 const row=e.target.closest('.entry')
 lastPick=id;syncSelect(row)
 if(selected.has(id))window.grabbitFeedback?.(row.querySelector('input'))
}
function selectAll(val){selected=new Set(val?displayed.map(f=>f.id):[]);syncSelect()}
function targets(){return S.mode?displayed.filter(f=>selected.has(f.id)):[item()].filter(Boolean)}
function syncSelect(changed){
 if(!$('#tools'))return
 const n=selected.size,showTools=n&&!$('#tools button')
 const rows=changed?[changed]:all('.entry')
 rows.forEach(el=>{let yes=selected.has(+el.dataset.id);el.classList.toggle('chosen',yes);el.querySelector('input').checked=yes})
 $('#all').checked=n===displayed.length;$('#all').indeterminate=!!n&&!$('#all').checked
 $('#tools').innerHTML=n?'<span class="grow">'+n+' · '+mb(targets().reduce((s,f)=>s+f.size,0))+'</span>'+btn('folder','Classer','chooseDest()')+btn('edit','Renommer','renameMany()')+btn('convert','Convertir','convert()')+btn('trash','','removeAsk()','red','Corbeille')+btn('compress','Compresser','compressMany()','solid'):'<p>Clique sur un média pour l’ouvrir ou coche plusieurs fichiers pour les traiter ensemble.</p>'
 if(showTools)window.grabbitPanel?.($('#tools'),0,5)
}

let sizeChoice=null
const sourceSize=f=>f.recovered?f.recovered.size/1e6:f.size
const sumSize=a=>a.reduce((s,f)=>s+sourceSize(f),0)
function profiles(a){
 const total=sumSize(a),batch=a.length>1
 const min=total<1?Math.max(.001,Math.ceil(total*.05*1000)/1000):Math.max(1,Math.round(total*.05)),max=Math.max(min,total<1?Math.floor(total*1000)/1000:Math.floor(total))
 const digits=total<1?3:total<20?1:0
 let value=sizeChoice??(total*(a[0]?.ed.factor??(400/700)))
 sizeChoice=Math.max(min,Math.min(max,+value.toFixed(digits)))
 const range=' min="'+min+'" max="'+max+'" step="'+10**(-digits)+'" value="'+sizeChoice+'"'
 return '<div class="targetBox"><h3>'+(batch?'Taille totale visée':'Taille visée')+'</h3><label><input id="targetN" type="number" aria-label="Taille en Mo" '+range+' data-input="setSize(this)" data-change="setSize(this,true)"> Mo <small class="push" id="percent"></small></label><input type="range" aria-label="Taille cible" id="sizeBar" '+range+' data-input="setSize(this)"><div class="row"><small>'+min+' Mo</small><small class="push">'+max+' Mo</small></div><span id="savedMb"></span></div><div id="priority"></div><div class="hint">'+(batch?'Cible répartie au prorata de chaque fichier. ':'')+'Taille finale indicative.</div>'
}
function setSize(el,commit=false){
 const slider=$('#sizeBar'),number=$('#targetN')
 if(!slider)return
 const min=+slider.min,max=+slider.max
 if(el){
  if(el===number&&!commit&&(el.value===''||+el.value<min||+el.value>max))return
  slider.value=el.value===''?sizeChoice:Math.max(min,Math.min(max,+el.value))
 }
 sizeChoice=+slider.value
 if(!S.mode&&panel==='compress'&&item()){
  item().target=sizeChoice
  if($('#compareNow'))$('#compareNow').lastChild.textContent=compareTitle(item())
 }
 if(el!==number||commit)number.value=sizeChoice
 slider.style.setProperty('--fill',100*(sizeChoice-min)/(max-min||1)+'%')
 const a=targets(),total=sumSize(a),fraction=sizeChoice/(total||1),gain=Math.max(0,total-sizeChoice)
 $('#percent').textContent='−'+Math.max(0,Math.round(100*(1-fraction)))+' %'
 $('#savedMb').textContent=mb(gain)+' économisés'
 const video=a.some(f=>f.type===1)
 $('#priority').innerHTML='<b>Qualité automatique</b><p>'+(video?'Priorité à la fluidité et au son. Conserver les FPS d’origine si possible.':a.some(f=>f.type===3)?'Priorité à la fidélité du son.':'Priorité à la netteté des détails.')+'</p>'+(fraction<.22?'<small class="dirty">Cible très basse · perte de qualité probable.</small>':'')
}
const factor=f=>Math.min(1,sizeChoice/(sumSize(targets())||1))
function useProfile(){setSize($('#targetN'),true);const n=factor(item());panel='';change('factor',n);sizeChoice=null}
function compressMany(){sizeChoice=null;dialog('Compresser · '+targets().length,profiles(targets())+saveChoices('batch'));setSize()}
const repairBlocked=f=>!!f.recoveryError||(!f.recovered&&f.recoveryOffset!=null)
function saveChoices(k){
 const files=targets(),repaired=files.filter(f=>f.recovered),single=k==='single'
 const blocked=files.some(repairBlocked)
 let info=''
 if(repaired.length){
  const partial=repaired.filter(f=>f.recovered.offset>0)
  const status=single?recoveryLabel(repaired[0].recovered):repaired.length+' média(s) récupéré(s)'+(partial.length?' · '+partial.length+' en partie':'')
  info='<p>'+esc(status)+'</p>'
  if(!blocked)info+='<small>'+(partial.length?'Le début manquant ne sera pas restauré. ':'Vérifie la lecture avant de remplacer. ')+(single?'En cas de remplacement, l’original ira à la corbeille.':'Les originaux remplacés iront à la corbeille.')+'</small>'
 }
 if(blocked)info+='<small>Rouvre le média et vérifie sa lecture avant de remplacer l’original.</small>'
 const copy=btn('copy','Créer une copie',"saveAll('"+k+"',true)",'solid')
 return info+copy+(blocked?'':btn('save',single?'Remplacer l’original':'Remplacer les originaux',"saveAll('"+k+"',false)"))
}
function saveAsk(){
 if(rescue)return note('Récupération en cours…')
 if(panel==='crop'){applyCrop()}
 if(item().ed.pending?.length)return note('Applique ou retire les passages en attente.')
 const f=item()
 if(panel==='compress'||panel==='compare'){
  if(panel==='compress')setSize($('#targetN'),true)
  if(panel==='compare'||sizeChoice){snap();f.ed.factor=panel==='compare'?f.preview.factor:factor(f);persist()}
 }
 if(!valid(f.ed.name??f.name))return note('Vérifie le nom du fichier.')
 if(f.recoveryError&&!f.recovered)return note(f.recoveryError)
 if(!f.recovered&&f.recoveryOffset!=null)return note('Rouvre le média récupéré avant de sauvegarder son brouillon.')
 if(f.recovered){
  const ext=Object.keys(f.ed).some(k=>k!=='name')?renderArgs(f,f.ed).ext:f.recovered.name?.split('.').pop()||f.ext
  return dialog('Sauvegarder le média récupéré','<p>'+esc((f.ed.name??f.name)+'.'+ext)+'</p>'+saveChoices('single'))
 }
 dialog('Sauvegarder','<p>'+esc(caption(f))+(f.ed.factor?' · ≈ '+mb(f.size*f.ed.factor):'')+'</p><small>Le remplacement envoie la version précédente à la corbeille après encodage.</small>'+btn('copy','Créer une copie',"saveAll('single',true)",'solid')+btn('save','Remplacer l’original',"saveAll('single',false)"))
}
const valid=n=>n.trim()&&!/[\\/:*?"<>|]/.test(n)
function convert(){
 dialog('Convertir',Array.from(new Set(targets().map(f=>f.type))).map(t=>'<label>'+types[t]+'<select id="fmt'+t+'">'+[[],['mp4','mkv','webm'],['png','jpg','webp'],['mp3','wav','flac']][t].map(x=>'<option>'+x+'</option>').join('')+'</select></label>').join('')+saveChoices('convert'))
}
function renameMany(){dialog('Renommer la sélection','<label>Préfixe<input class="grow" id="prefix" value="Clip"></label><p>Exemple · Clip 001, Clip 002…</p>'+btn('edit','Renommer','doRename()','solid'))}

function doRename(){
 const n=$('#prefix').value;if(!valid(n))return
 targets().forEach((f,i)=>{f.ed.name=n+' '+String(i+1).padStart(3,'0')})
 saveAll('rename',false)
}
function renderArgs(f,d){
 const ext=d.ext||[null,'mp4','webp','m4a'][f.type]
 const edits=['cuts','mutes'].flatMap(k=>(d[k]||[]).map(([a,b])=>({type:k.slice(0,-1),a,b})))
 if(d.muted)edits.push({type:'mute',a:0,b:1e10})
 return {action:'render',source:f.recovered?.id??f.id,...mediaOptions(),trim:f.type===1&&!d.ext,edits,ext,crop:d.crop,preset:'Qualité',size:d.factor?sourceSize(f)*d.factor:0}
}
function compare(el){
 const x=Math.max(0,Math.min(100,+el.value))
 item().divider=x
 $('.split').style.left=x+'%'
 $('.split').setAttribute('aria-valuenow',Math.round(x))
 $('.after').style.clipPath='inset(0 0 0 '+x+'%)'
}
function wireSplit(f){
 const grip=$('.split'),stage=$('.stage'),range=$('[aria-label="Comparaison"]'),after=$('.after')
 const move=x=>{range.value=x;compare(range)}
 range.step='.1';move(f.divider??50)
 function drag(e){
  const r=stage.getBoundingClientRect()
  move(100*(e.clientX-r.left)/r.width)
 }
 grip.onpointerdown=e=>{if(!e.button){e.stopPropagation();grip.setPointerCapture(e.pointerId);drag(e)}}
 grip.onpointermove=e=>{if(grip.hasPointerCapture(e.pointerId))drag(e)}
 grip.ondblclick=()=>move(50)
 grip.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
   e.preventDefault();e.stopPropagation()
   move(e.key==='Home'?0:e.key==='End'?100:+range.value+(e.key==='ArrowRight'?1:-1))
  }
 }
 after.onloadedmetadata=()=>{if(after.isConnected)after.currentTime=f.t}
 after.onerror=()=>{if(after.isConnected)note('Aperçu compressé illisible.')}
}
function canCompare(f){
 return !!f?.preview&&!f.ed.cuts?.length&&!f.ed.crop&&f.preview.signature===JSON.stringify(renderArgs(f,{...f.ed,factor:f.preview.factor}))
}
function compareTitle(f){
 if(S.jobs.some(j=>j.f===f&&!j.done&&j.mode==='compare'))return 'Aperçu en cours…'
 return canCompare(f)&&f.target===f.preview.target?'Afficher la comparaison':'Comparer'
}
function comparePreview(){
 const f=item()
 if(rescue)return note('Récupération en cours…')
 if(window.addons?.missing(f.type===1?1:0))return note('Installe FFprobe dans les réglages pour comparer.')
 if(f.ed.cuts?.length||f.ed.crop)return note('Compare la compression avant de découper ou recadrer.')
 setSize($('#targetN'),true)
 const ratio=factor(f),options=renderArgs(f,{...f.ed,factor:ratio})
 if(f.preview?.signature===JSON.stringify(options))return setPanel('compare')
 if(S.jobs.some(j=>!j.done&&j.f===f))return jobsView()
 S.jobs.push({mode:'compare',f,options,ratio,target:sizeChoice,name:caption(f),progress:0})
 pump();updateStats()
}
function saveAll(mode,copy,dest){
 if(mode==='batch')setSize($('#targetN'),true)
 const batch=targets()
 if(!['trash','move','rename'].includes(mode)&&batch.some(f=>dirty(f)&&f.recoveryOffset!=null&&!f.recovered))return note('Rouvre le média récupéré avant de sauvegarder son brouillon.')
 if(batch.includes(rescue?.f))return note('Récupération en cours…')
 if(!copy&&!['trash','move','rename'].includes(mode)&&batch.some(repairBlocked))return note('Vérifie la récupération avant de remplacer l’original.')
 if(batch.some(f=>S.jobs.some(j=>!j.done&&j.f===f&&j.mode!=='compare'))){closeD();return note('Fichier déjà dans la file.')}
 if(!['trash','move'].includes(mode)&&batch.some(f=>!valid(f.ed.name??f.name)||f.ed.pending?.length)){closeD();return note('Vérifie les noms et les sélections en attente.')}
 const ratio=factor()
 for(const f of batch){
  const d=structuredClone(f.ed)
  if(mode==='batch')d.factor=ratio
  if(mode==='convert'){d.ext=$('#fmt'+f.type).value;delete d.factor}
  const options=renderArgs(f,d)
  const reusable=f.preview?.signature===JSON.stringify(options)
  S.jobs.push({f,d,options,mode,dest,copy,name:caption(f),preview:reusable?f.preview.id:null,progress:reusable?99:0,initial:JSON.stringify(f.ed)})
 }
 closeD();panel='';selected.clear();render();pump();updateStats()
 if(!['trash','move'].includes(mode))jobsView()
}
async function pump(){
 if(running||paused)return
 const j=S.jobs.find(x=>!x.done)
 if(!j)return
 running=j
 const {f,d,mode,dest,copy}=j
 updateStats()
 try{
  if(mode==='duplicates')return await scanDuplicates(j)
  if(mode==='compare'){
   j.task=native('session',j.options,x=>{
    if(x.encoder)j.backend=x.encoder
    if(Number.isFinite(x.progress))j.progress=Math.round(x.progress*99)
    updateStats()
   })
   const product=await j.task
   if(j.cancelled)throw Error('Annulé')
   f.preview={...product,factor:j.ratio,target:j.target,signature:JSON.stringify(j.options)}
   j.progress=100
   if(item()===f&&!S.mode&&root.isConnected&&canCompare(f)&&!D.open&&!S.jobs.some(x=>x!==j&&x.f===f&&!x.done)){
    if(panel==='compress'&&f.target===j.target&&!playing)setPanel('compare')
    else if(!panel&&$('.actions'))$('.actions').innerHTML=aside(f)
   }
   return
  }
  const action=['trash','move'].includes(mode)?mode:'save'
  const request={source:f.id,stamp:f.stamp,name:action==='move'?f.name:(d.name??f.name),copy,folder:dest,compress:!!d.factor}
  if(action==='save'&&mode!=='rename'&&f.recovered){
   if(Object.keys(d).every(k=>k==='name'))j.preview=f.recovered.id
   if(!copy){
    if(repairBlocked(f)||j.options.source!==f.recovered.id)throw Error('Récupération modifiée. Vérifie le média avant de remplacer.')
    request.replaceRecovered=true
   }
   request.preview=f.recovered.id
  }
  if(action==='save'&&mode!=='rename'&&Object.keys(d).some(k=>k!=='name')){
   if(!copy&&f.ext.toLowerCase()==='gif')throw Error('Crée une copie pour conserver le GIF animé.')
   if(window.addons?.missing(f.type===1&&!d.ext?2:0))throw Error('Installe FFprobe dans les réglages pour modifier les médias.')
   if(j.preview==null&&f.preview?.signature===JSON.stringify(j.options))j.preview=f.preview.id
   if(j.preview==null){
    j.task=native('session',j.options,x=>{
     if(x.encoder)j.backend=x.encoder
     if(Number.isFinite(x.progress))j.progress=Math.round(x.progress*99)
     updateStats()
    })
    const product=await j.task
    j.task=null;if(j.cancelled)throw Error('Annulé')
    j.preview=product.id
   }
   request.preview=j.preview
  }
  if(!copy&&JSON.stringify(f.ed)!==j.initial)throw Error('Brouillon modifié depuis la mise en file. Sauvegarde à nouveau.')
  j.saving=true;updateStats()
  if(!copy&&item()===f&&!S.mode&&root.isConnected){
   stop()
   for(const player of all('.stage video,.stage audio')){player.removeAttribute('src');player.load()}
   if($('.workspace'))$('.workspace').inert=true
  }
  const result=await rpc(action,request)
  if(action!=='trash'&&result?.path)j.output=result.path
  j.preview=null
  const index=S.items.indexOf(f)
  undo=undo.filter(([x])=>x!==f);redo=redo.filter(([x])=>x!==f);clearDup()
  if(action==='trash'||action==='move'){
   S.items.splice(index,1);if(action==='trash')S.trash++;else S.moved++
   if(S.at===f.id)S.at=S.items[index]?.id??S.items.at(-1)?.id
  }else{
   const next=unpack(result)
   if(copy){S.items.splice(index+1,0,next);if(JSON.stringify(f.ed)===j.initial)f.ed={}}
   else{
    if(mode==='rename'){next.ed=f.ed;delete next.ed.name}
    S.items[index]=next;if(S.at===f.id)S.at=next.id
    S.gain+=Math.max(0,f.size-next.size)
   }
   S.kept++
  }
  selected.delete(f.id);j.progress=100
  const changed=S.at===result?.id||!S.mode&&$('.workspace')?.inert
  if(changed)panel=''
  if(copy&&item()===f&&$('#draft'))$('#draft').textContent=dirty(f)?'Brouillon':''
  if(root.isConnected&&(S.mode||changed)){
   const top=$('.tiles,.table')?.scrollTop;render()
   if(top&&$('.tiles,.table'))$('.tiles,.table').scrollTop=top
  }
  persist()
 }catch(e){
  const blocked=/os error (32|33)\b|Windows 32|0x8007002[01]/i.test(e.message)
  j.error=blocked?'Fichier occupé. Ferme le lecteur ou l’aperçu Windows.':e.message
  j.retry=blocked&&j.saving
  if(!j.retry)j.preview=null
 }finally{
  j.saving=false;j.task=null
  if(j.error&&item()===f&&$('.workspace')?.inert&&root.isConnected)render()
  j.done=true;running=null
  if(!j.cancelled)window.alerts?.send(7,j.error||j.detail||jobName(j)+' · '+j.name,!!j.error,j.output)
  updateStats();pump()
 }
}
function retrySave(i,copy=false){
 const j=S.jobs[i]
 if(!j?.error||j.cancelled||j.mode!=='duplicates'&&!S.items.includes(j.f)||S.jobs.some(x=>x.f===j.f&&!x.done))return
 j.copy||=copy
 j.done=false;j.retry=false;j.error=null
 updateStats();pump()
}
function cancelJob(i){
 const j=S.jobs[i];if(!j||j.saving||j.done)return
 j.cancelled=true;j.task?.cancel();if(j!==running){j.done=true;j.error='Annulé'}updateStats()
}
function pauseJobs(){paused=!paused;updateStats();pump()}
const dock=document.createElement('aside')
dock.id='jobDock';dock.hidden=true;dock.setAttribute('aria-label','File de traitement')
dock.innerHTML='<div class="dockTitle"><strong>File de traitement</strong><button title="Fermer" aria-label="Fermer">×</button></div><section id="tasks"></section><div class="dockButtons"><button id="holdJobs"></button><button id="stopJobs">Annuler les tâches</button></div>'
document.body.append(dock)
const taskList=dock.querySelector('#tasks')
dock.querySelector('[title="Fermer"]').onclick=()=>dock.hidden=true
dock.querySelector('#holdJobs').onclick=pauseJobs
dock.querySelector('#stopJobs').onclick=cancelAll
function jobName(j){
 return ({compare:'Comparaison',duplicates:'Doublons',batch:'Compression',move:'Classement',trash:'Corbeille',convert:'Conversion',rename:'Renommage'})[j.mode]||(j.d?.factor?'Compression':'Sauvegarde')
}
function drawJobs(){
 if(dock.hidden)return
 const top=taskList.scrollTop
 const rows=S.jobs.map((j,i)=>{
  const state=j.error||(j.done?'Terminé':j.saving?'Enregistrement…':j===running?(j.backend?j.backend+' · ':'')+j.progress+' %':'En attente')
  const controls=[]
  if(!j.done&&!j.saving)controls.push(btn('x','','cancelJob('+i+')','','Annuler'))
  if(j.done&&!j.error&&j.output)controls.push(btn('reveal','','revealMedia('+i+')','','Afficher le résultat dans l’Explorateur'))
  if(j.error&&!j.cancelled&&(j.mode==='duplicates'||S.items.includes(j.f))){
   controls.push(btn('undo','Réessayer','retrySave('+i+')'))
   if(j.retry&&j.preview!=null&&!j.copy)controls.push(btn('copy','Créer une copie','retrySave('+i+',true)'))
  }
  if(j.done&&!j.error&&((j.matches&&S.items.some(f=>f.dup))||(j.mode==='compare'&&S.items.includes(j.f)&&canCompare(j.f))))controls.push(btn('screen','Voir','showJob('+i+')'))
  const html='<div><b>'+esc(j.name)+'</b><small>'+esc(jobName(j)+' · '+state)+'</small>'+(j.detail?'<small>'+esc(j.detail)+'</small>':'')+'</div>'+controls.join('')+(!j.done?'<progress max="100" value="'+j.progress+'"></progress>':'')
  const row=j.row??=document.createElement('div')
  if(html!==j.html){row.className=j.error?'failed':'';row.innerHTML=html;j.html=html}
  return row
 })
 if(!rows.length)taskList.textContent='File vide'
 else if(taskList.firstChild!==rows[0]||taskList.childElementCount!==rows.length)taskList.replaceChildren(...rows)
 taskList.scrollTop=top
 dock.querySelector('#holdJobs').textContent=paused?'Reprendre':'Pause après ce fichier'
 dock.querySelector('#holdJobs').disabled=dock.querySelector('#stopJobs').disabled=!S.jobs.some(j=>!j.done)
}
function showJob(i){
 const j=S.jobs[i];dock.hidden=true
 window.studio.showSorter()
 if(j.matches)return showMatches()
 if(j.f&&canCompare(j.f)){S.filter=S.dup=0;openItem(j.f.id)}
}
dock.onclick=e=>{
 const action=e.target.closest('button')?.dataset.click
 if(!action)return
 const [,key,n,copy]=/^(retrySave|revealMedia|showJob|cancelJob)\((\d+)(,true)?\)$/.exec(action)||[]
 if(key)({retrySave,revealMedia,showJob,cancelJob})[key](+n,!!copy)
}
document.addEventListener('pointerdown',e=>{
 if(!dock.hidden&&!dock.contains(e.target)&&!e.target.closest('#jobsButton'))dock.hidden=true
},true)
function updateStats(){
 const count=S.jobs.filter(j=>!j.done).length
 if(!count)paused=false
 document.querySelector('.sortLink').dataset.activity=count?'busy':S.jobs.some(j=>j.error&&!j.cancelled)?'error':S.jobs.length?'done':''
 const global=document.querySelector('#jobsButton')
 if(global){global.dataset.count=count||'';global.title='File de traitement · '+count}
 if($('.scan')){
  const dup=S.jobs.find(j=>!j.done&&j.mode==='duplicates')
  const total=S.items.some(f=>f.dup)
  $('.scan').lastChild.textContent=dup?'Analyse · '+(dup.detail||'…'):total&&!S.dup?'Voir les doublons':'Vérifier les doublons'
  $('.scan').dataset.click=total&&!S.dup&&!dup?'showMatches()':'checkDuplicates()'
 }
 if($('#compareNow')&&item())$('#compareNow').lastChild.textContent=compareTitle(item())
 if($('#stats'))$('#stats').textContent=S.gain?mb(S.gain)+' économisés':''
 if($('#undo'))$('#undo').disabled=!undo.length
 drawJobs()
}
function jobsView(){
 window.alerts?.close()
 dock.hidden=false;drawJobs()
}
function cancelAll(){for(const j of S.jobs)if(!j.saving&&!j.done){j.cancelled=true;j.task?.cancel();if(j!==running){j.done=true;j.error='Annulé'}}updateStats()}
function summary(){dialog('Bilan','<p>'+S.kept+' sauvegardés · '+S.moved+' déplacés · '+S.trash+' à la corbeille</p><p>'+mb(S.gain)+' économisés par remplacement, hors corbeille</p><small>Raccourcis personnalisables dans Réglages → Raccourcis.</small>')}
function dirName(i){return S.dirNames[i]?.trim()||tail(S.dirs[i])}
function folders(){
 dialog('Dossiers de classement','<div id="destinations">'+S.dirs.map((d,i)=>
  '<div class="dirRow"><div><input maxlength="50" aria-label="Nom du dossier '+(i+1)+'" data-dir="'+i+'" placeholder="'+esc(tail(d))+'" value="'+esc(S.dirNames[i]||'')+'"><small>'+esc(d)+'</small></div>'+
  btn('folder','','chooseDir('+i+')','ghost','Changer de dossier')+
  (i?btn('left','','raiseDir('+i+')','ghost raise','Monter'):'')+
  btn('x','','removeDir('+i+')','ghost','Retirer le raccourci')+'</div>').join('')+'</div>'+
  btn('folder','Ajouter un dossier','chooseDir('+S.dirs.length+')','solid')+'<small>Retirer un raccourci conserve le dossier et ses fichiers.</small>')
}
function refreshDirs(){
 flush()
 window.keys?.folders()
 if(!panel&&item()&&$('.actions'))$('.actions').innerHTML=aside(item())
}
function removeDir(i){
 S.dirs.splice(i,1);S.dirNames.splice(i,1);refreshDirs();folders()
}
function raiseDir(i){
 for(const a of [S.dirs,S.dirNames])[a[i-1],a[i]]=[a[i],a[i-1]]
 refreshDirs();folders()
}
async function chooseDir(i){
 const dir=await native('folder');if(!dir)return
 if(S.dirs.some((d,j)=>j!==i&&d.toLowerCase()===dir.toLowerCase()))return note('Dossier déjà enregistré.')
 S.dirs[i]=dir;S.dirNames[i]??='';refreshDirs();folders()
}
function chooseDest(){dialog('Classer dans',S.dirs.map((d,i)=>btn('folder',esc(dirName(i)),'moveTo('+i+')')).join('')+btn('settings','Gérer les dossiers','folders()'))}
async function moveTo(i){
 if(!targets().length)return
 if(!S.dirs[i])return folders()
 dialog('Déplacer '+targets().length+' fichier(s) ?','<p>'+esc(S.dirs[i])+'</p>'+btn('folder','Déplacer','confirmMove('+i+')','solid'))
}
function confirmMove(i){saveAll('move',false,S.dirs[i])}
function removeAsk(){if(targets().length)dialog('Corbeille Windows','<p>'+targets().length+' fichier(s) sélectionné(s)</p>'+btn('trash','Mettre à la corbeille','trash()','red'))}
function trash(){saveAll('trash',false)}


// Les attributs data-* ne contiennent que des commandes de cette liste.
function sendUpscale(){
 const f=item()
 if(f?.type===2)window.studio.sendToUpscale({id:f.id,name:f.name+'.'+f.ext,url:f.url,size:Math.round(f.size*1e6)})
}
const actions={sendUpscale,showMatches,view:v=>filterBy('mode',v),editRange,retrySave,mediaInfo,revealMedia,zoomBy:n=>zoomBy(n),start,begin,browse,resume,checkDuplicates,cancelScan,back,closeD,jobsView,summary,step,toggle,full,sound,rename,resetOne,setPanel,applyRange,addRange,removeRange,cropPreset,applyCrop,comparePreview,compare,useProfile,saveAsk,saveAll,chooseDest,renameMany,convert,removeAsk,compressMany,doRename,moveTo,confirmMove,trash,folders,chooseDir,removeDir,raiseDir,cancelJob,cancelAll,pauseJobs}
scope.addEventListener('click',e=>{
 const el=e.target.closest('[data-click]');if(!el)return
 if(el.matches('.entry,input[type=checkbox]')){
  const id=+el.closest('.entry').dataset.id
  if(el.matches('input')||e.ctrlKey||e.shiftKey)pick(id,e);else openItem(id)
  return
 }
 const m=/^(\w+)\((.*)\)$/.exec(el.dataset.click)
 if(!m||!Object.hasOwn(actions,m[1]))return
 const args=m[2]?m[2].split(',').map(x=>x==='this'?el:x==='true'?true:x==='false'?false:x.startsWith("'")?x.slice(1,-1):Number(x)):[]
 if(e.detail)el.blur()
 const previous=panel,mode=S.mode
 Promise.resolve(actions[m[1]](...args)).catch(fail)
 if(!e.detail)return
 if(m[1]==='setPanel'&&previous!==panel)window.grabbitPanel?.($('.actions'),panel?8:-8)
 if(m[1]==='view'&&mode!==S.mode)window.grabbitPanel?.(S.mode?$('#tools'):$('.actions'),S.mode>mode?8:-8)
})
scope.addEventListener('input',({target:t})=>{
 if(t.matches('.level input')){S.volume=+t.value>0;if(S.volume)S.level=+t.value;syncVolume();persist()}
 if(t.dataset.dir!==undefined){S.dirNames[+t.dataset.dir]=t.value;refreshDirs()}
 if(t.id==='name')rename(t)
 if(t.id==='sizeBar'||t.id==='targetN')setSize(t)
 if(t.matches('input.seek'))seek(+t.value)
 if(t.matches('[data-input="compare(this)"]'))compare(t)
})
scope.addEventListener('change',({target:t})=>{
 const action=t.dataset.change||''
 const key=/filterBy\('(filter|order|dup)'/.exec(action)?.[1]
 if(key)filterBy(key,t.value)
 if(t.id==='all')selectAll(t.checked)
 if(t.id==='targetN')setSize(t,true)
 if(action.startsWith('S.auto')){S.auto=t.checked;persist();if(S.auto&&!playing)toggle()}
 if(action.startsWith('speed'))speed(+t.value)
 if(action.startsWith('change'))change('muted',t.checked)
 if(action.startsWith('typeTime'))typeTime(+t.id[1],t)
})
scope.addEventListener('focusin',e=>{e.target.once=false})
scope.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input'))e.target.blur()})
D.oncancel=()=>scanning?.cancel()
function shortcut(action){
 if(!root.isConnected||D.open||scanning)return false
 if(action==='undo'||action==='redo')back(action==='redo')
 else if(action==='all'&&S.mode)selectAll(true)
 else if(action==='delete'&&targets().length)removeAsk()
 else if(action.startsWith('dir')&&targets().length)moveTo(+action.slice(3))
 else if(S.mode||!item())return false
 else if(action==='next'||action==='prev')step(action==='next'?1:-1)
 else if(action==='rename')$('#name').select()
 else if(action==='full')full()
 else if(action==='save')saveAsk()
 else if(action==='mute')sound()
 else if(action==='play')toggle()
 else if(action==='back'||action==='ahead')seek(item().t+(action==='back'?-5:5))
 else if(panel==='cut'&&['in','out'].includes(action))edge(action==='in'?0:1,item().t)
 else if(action==='edit')setPanel(item().type===2?'crop':'cut')
 else if(action==='escape'&&panel)setPanel('')
 else return false
 return true
}

window.sorter={root,shortcut,jobsView,folderCount:()=>S.dirs.length,refreshDirs,modal:()=>D.open,forgetInactiveCopies,enter(){
 render()
 if(!S.folder)return ()=>{if(!D.open&&!document.querySelector('dialog[open]'))start()}
},leave(){endHover();cancelRecovery();clearTimeout(detailTimer);infoRequest?.cancel();watch?.observeArea?.disconnect();watch?.disconnect();stop();flush()},refresh(){},busy:()=>!!(rescue||running||scanning||S.jobs.some(j=>!j.done)),ids:()=>[...S.items.map(f=>f.preview?.id),...S.items.map(f=>f.recovered?.id),...S.jobs.map(j=>j.preview)].filter(Number.isInteger),accept(){start()},open(folder){if(scanning)return;window.studio.showSorter();start(folder)},async pending(){
 const folder=await rpc('pending')
 if(typeof folder!=="string"||!folder)return
 this.open(folder)
}}
window.addEventListener('pagehide',flush)
if(window.ipc)window.sorter.pending().catch(()=>{})
})()
