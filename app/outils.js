(()=>{
const UPSCALE=7
const names=['Convertir','Compresser','Couper et recadrer','Outils GIF','Transcrire','Séparer les pistes','Trier','Upscale']
const home=$('nav button')
const icons=['convert','compress','cut','gif','transcript','tracks','sort','upscale']
const labels=['Convertir','Compresser','Couper','Créer un GIF','Transcrire','Séparer','Trier','Upscale']
Object.assign(paths,{
 sort:'M3 7l9-4 9 4-9 4-9-4zM3 12l9 4 9-4M3 17l9 4 9-4',
 upscale:'M3 11h10v10H3zM8 5V3h13v13h-2M13 11l8-8',
 convert:'M3 7h17l-4-4m4 4-4 4M21 17H4l4-4m-4 4 4 4',
 compress:'M3 3l6 6M3 9h6V3m12 0-6 6m6 0h-6V3M3 21l6-6m-6 0h6v6m12 0-6-6m6 0h-6v6',
 cut:'M10 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M10 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M9 8l12 12M9 16 21 4',
 gif:'M7 3h14v14H7zM3 7v14h14M12 7l5 3-5 3z',
 transcript:'M3 4h18v13H10l-5 4v-4H3zM7 9h10M7 13h6',
 tracks:'M2 10v4m4-9v14m4-12v10m4-7v4m4-11v18m4-13v8'
})
document.body.insertAdjacentHTML('beforeend',`<div id="tools" hidden role="main" aria-labelledby="toolName">
<div class="work">
<h2 id="toolName"></h2>
<div class="sources" hidden><button>Réutiliser</button></div>
<input type="file" hidden id="localFile"><button id="drop"></button>
<div class="remote"><textarea id="sourceLink" rows="1" placeholder="Coller un lien" aria-label="Lien du média"></textarea><div class="row"><select aria-label="Qualité" id="linkQuality"><option value="auto">Auto</option><option>8K</option><option>4K</option><option>1440p</option><option>1080p</option><option>720p</option><option>480p</option><option>360p</option><option value="audio">Audio</option></select><button class="paste">Coller</button></div></div>
<div class="reuse" hidden></div>
<div id="viewer"></div><div id="timeline" hidden></div><form id="options"></form>
<div class="outputs"></div><p id="out" role="status"></p>
<div class="foot row"><span class="send"></span><button class="clear">Clear</button></div></div></div>`)
const tools=$('#tools'),template=tools.firstElementChild.cloneNode(true),pages=[],library=new Map(),links=new Map()
let active=-1
const nav=n=>document.querySelectorAll('nav .toolLink,nav .sortLink')[n]
const remember=f=>{library.set(f.id,f);return f}
const kind=f=>/\.(jpg|jpeg|webp|bmp|avif|gif|apng|png)$/i.test(f.name)?'image':/\.(mp3|flac|wav|m4a|opus|ogg|aac|weba)$/i.test(f.name)?'audio':'video'
function button(label,click){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=click;return b
}
function sendTo(f){
 const el=document.createElement('select')
 el.add(new Option('Envoyer vers…',''))
 labels.forEach((t,n)=>{if(accept(n,f)&&!(n===active&&n===UPSCALE))el.add(new Option(t,n))})
 el.onchange=()=>{
  if(!el.value)return
  const n=+el.value;el.value=''
  navigate(n)
  pages[n].accept([f])
 }
 return el
}
const types=['video/*,audio/*,image/*','video/*','video/*','image/*,video/*','video/*,audio/*','audio/*,video/*','','.jpg,.jpeg,.png,.webp,.bmp,.avif']
const accept=(n,f)=>n===UPSCALE?/\.(jpg|jpeg|png|webp|bmp|avif)$/i.test(f.name):types[n].includes(kind(f)+'/')
window.studio={
 select:n=>navigate(n,true),
 get active(){return active},
 shortcut(action){
  if(active===6)return window.sorter.shortcut(action)
  if(active<0){
   if(action==='run'){$('.bar .right').click();return true}
   return false
  }
  const page=pages[active],root=page.root
  if(action==='undo'||action==='redo'){page.undo(action==='redo');return true}
  if(action==='run'){root.querySelector('.prepare')?.click();return true}
  if(action==='save'){
   const buttons=root.querySelectorAll('.outputs .row button')
   const button=root.querySelector('.outputs>button,.upExportAll')||buttons[buttons.length-1]
   if(!button||button.disabled||!button.offsetWidth)return false
   button.click();return true
  }
  const clips=[...root.querySelectorAll('video,audio')].filter(el=>el.tagName==='VIDEO'?el.offsetWidth:el.parentElement.offsetWidth)
  const v=clips.find(el=>!el.paused)||clips[0]
  if(!v)return false
  if(action==='play')v.paused?v.play().catch(()=>{}):v.pause()
  else if(action==='mute')v.muted=!v.muted
  else if(action==='full'&&v.tagName==='VIDEO'){
   if(document.fullscreenElement)document.exitFullscreen()
   else v.parentElement.requestFullscreen().catch(()=>{})
  }else if(['back','ahead'].includes(action))v.currentTime=Math.max(0,Math.min(v.duration||0,v.currentTime+(action==='back'?-5:5)))
  else return false
  return true
 },
 showSorter(){navigate(6)},
 sendToUpscale(f){
  navigate(UPSCALE)
  pages[UPSCALE].accept([f])
 },
 remember(f){remember(f);if(active>=0)pages[active]?.refresh()},
 busy:()=>pages.some(p=>p.busy()),
 hasWork:()=>pages.some(p=>p.busy()||p.ids().length||p.root.querySelector('#sourceLink')?.value),
 async cache(clear){
  if(clear&&this.busy())throw Error('Busy')
  if(clear)window.sorter?.forgetInactiveCopies()
  const keep=clear?pages.flatMap(p=>p.ids()):undefined
  const bytes=await native('session',{action:'cache',keep})
  if(clear){
   for(const id of library.keys())if(!keep.includes(id))library.delete(id)
   for(const [k,f] of links)if(!library.has(f.id))links.delete(k)
  }
  return bytes
 }
}
window.nativeDrop=batch=>{settleTrip();if(active>=0)pages[active].accept(batch);else $('#batchStatus').textContent='Sélectionne un outil avant de déposer ton fichier.'}
document.addEventListener('keydown',e=>{
 if(active===6||active<0||$('dialog[open]')||!e.ctrlKey||e.altKey)return
 const k=e.key.toLowerCase()
 if(k==='v'&&!e.target.matches?.('input,textarea,[contenteditable]')){e.preventDefault();pages[active].paste()}

})
// Only direct tab navigation slides. Imports, Explorer and Send to must
// select their target synchronously, even during the first captured frame.
const html=document.documentElement,slides=$('[name=tabTransitions]')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let trip=null
function finishTrip(t,complete=true){
 if(trip!==t)return
 trip=null
 clearTimeout(t.deadline)
 delete html.dataset.slide
 html.style.removeProperty('--old-y')
 if(complete)t.after?.()
}
function interruptTrip(complete){
 if(!trip)return
 const t=trip
 t.effect.skipTransition()
 finishTrip(t,complete)
}
function settleTrip(){
 if(!trip)return
 const target=trip.target
 interruptTrip()
 if(active!==target)showPage(target)
}
function navigate(n,animate=false){
 const interrupted=!!trip
 interruptTrip(n===active)
 if(n===active)return
 if(!animate||interrupted||!slides.checked||!html.classList.contains('motion-on')||
    reduced.matches||document.hidden||document.fullscreenElement||
    typeof document.startViewTransition!=='function'){
  showPage(n)
  return
 }
 const t=trip={target:n}
 html.dataset.slide=n>active?'down':'up'
 if(window.scrollY)html.style.setProperty('--old-y',-window.scrollY+'px')
 try{
  t.effect=document.startViewTransition(()=>{
   if(trip!==t)return
   // The first snapshot arrived. Give the new page its own paint deadline.
   clearTimeout(t.deadline)
   t.deadline=setTimeout(()=>{if(trip===t)settleTrip()},100)
   showPage(n)
  })
 }catch{
  finishTrip(t)
  showPage(n)
  return
 }
 // Don't hold navigation for a slow frame capture. Chromium rejects ready
 // on skip, but may still invoke the update callback on a later frame.
 t.deadline=setTimeout(()=>{if(trip===t)settleTrip()},220)
 t.effect.ready.then(()=>clearTimeout(t.deadline),()=>clearTimeout(t.deadline))
 t.effect.finished.then(()=>finishTrip(t),()=>finishTrip(t))
}
window.addEventListener('resize',settleTrip)
document.addEventListener('visibilitychange',settleTrip)
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'||e.ctrlKey)settleTrip()
},true)
document.addEventListener('toggle',e=>{
 if(e.target.matches('dialog[open]'))settleTrip()
},true)
for(const target of [slides,$('#motion'),reduced])target.addEventListener('change',settleTrip)
function showPage(n){
 const downloading=n===-1
 document.body.classList.toggle('using-tool',!downloading)
 syncIdle()
 tools.hidden=downloading
 for(const [j,b] of [home,...document.querySelectorAll('nav .toolLink,nav .sortLink')].entries()){
  const selected=j===n+1
  b.classList.toggle('on',selected)
  b.classList.toggle('plain',!selected)
  if(selected)b.setAttribute('aria-current','page')
  else b.removeAttribute('aria-current')
 }
 pages[active]?.leave()
 active=n
 tools.classList.toggle('sorting',n===6)
 if(n===6){window.addons?.tool(-1);pages[6]=window.sorter}
 if(downloading)input.focus({preventScroll:true})
 else{
  const page=pages[n]??=create(n)
  tools.replaceChildren(page.root)
  // A modal would float between the two moving screens.
  const after=page.enter()
  if(trip)trip.after=after
  else after?.()
 }
 if(n!==6)window.addons?.tool(n)
 window.scrollTo(0,0)
}
home.setAttribute('aria-current','page')
home.onclick=()=>navigate(-1,true)
const spacer=home.nextElementSibling
names.forEach((t,n)=>{
 const b=document.createElement('button')
 b.className=n===6?'plain sortLink':'plain toolLink'
 b.dataset.toolIcon=icons[n]
 b.innerHTML=i(icons[n])+'<span>'+labels[n]+'</span>'
 b.setAttribute('aria-label',t)
 b.onclick=()=>navigate(n,true)
 spacer.before(b)
})
document.addEventListener('keydown',e=>{
 if(active!==6&&e.key==='Escape'&&!document.fullscreenElement&&!tools.hidden&&!$('dialog[open]'))navigate(-1)
})

function create(index){
 const root=template.cloneNode(true),$=s=>root.querySelector(s)
 const form=$('#options'),picker=$('#localFile'),drop=$('#drop'),link=$('#sourceLink'),view=$('#viewer')
 root.dataset.tool=index
 const multi=index<2||index===UPSCALE,output=$('.outputs'),result=$('#out'),timeline=$('#timeline')
 let strip,sourceIndex=0,resultIndex=-1
 let epoch=0,running=null,products=[],scroll=0,history=[],pos=-1
 const requests=new Set()
 const mark=value=>nav(index).dataset.activity=value
 const ids=()=>[...files,...products].map(f=>f.id).filter(Number.isInteger)
 function leave(){
  scroll=tools.scrollTop
  root.querySelectorAll('video,audio').forEach(m=>m.pause())
 }
 function enter(){
  tools.classList.toggle('loaded',!!files.length)
  tools.scrollTop=scroll
  strip?.reveal()
  source();if(!$('.reuse').hidden)reuse()
 }
 function reuse(){
  const list=$('.reuse');list.replaceChildren()
  for(const f of [...library.values()].reverse())if(accept(index,f)){
   const b=button(f.name,()=>acceptFiles([f]));b.dataset.literal='';list.append(b)
  }
  if(!list.childElementCount)list.textContent='Aucun média'
 }
 async function clipboard(){
  try{
   const t=(await navigator.clipboard.readText()).trim()
   if(active===index&&/^https?:\/\//i.test(t)&&!files.length&&!running){link.value=t;source()}
  }catch{link.focus()}
 }
 function source(){
  if(files.length||running)return
  const linked=!!link.value.trim()
 if(index===UPSCALE&&linked&&root.classList.contains('upClosed'))$('.upFold').click()
  drop.hidden=linked
  $('.remote').hidden=false
  $('.sources').hidden=linked||![...library.values()].some(f=>accept(index,f))
  if($('.sources').hidden)$('.reuse').hidden=true
  $('.sources button').setAttribute('aria-expanded',!$('.reuse').hidden)
  $('#linkQuality').hidden=!linked||index===UPSCALE
  root.classList.toggle('linked',linked)
  link.rows=multi&&link.value.includes('\n')?3:1
 }
 link.oninput=()=>{source();result.textContent=''}
 link.onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.ctrlKey&&!multi){e.preventDefault();form.requestSubmit()}
 }
 $('.sources button').onclick=e=>{
  $('.reuse').hidden=!$('.reuse').hidden
  $('.sources button').setAttribute('aria-expanded',!$('.reuse').hidden)
  if(!$('.reuse').hidden){
   reuse()
   if(e.detail)window.grabbitPanel?.($('.reuse'),0,-5)
  }
 }
 $('.paste').onclick=()=>clipboard()
 root.ondragover=e=>{
  e.preventDefault()
  if(!files.length&&!running)root.classList.add('overFile')
 }
 root.ondragleave=e=>{if(!root.contains(e.relatedTarget))root.classList.remove('overFile')}
 root.ondrop=e=>{
  root.classList.remove('overFile')
  e.preventDefault()
  const t=e.dataTransfer.getData('text/uri-list')||e.dataTransfer.getData('text/plain')
  if(!files.length&&!running&&/^https?:\/\//i.test(t)){link.value=t;source()}
 }
 if([1,2,3].includes(index))$('#linkQuality').lastElementChild.remove()
const formats={'Vidéo':'MP4 WebM MKV MOV AVI FLV TS M4V OGV','Animation':'GIF WebP APNG','Audio':'MP3 M4A WAV FLAC Ogg Opus','Image':'PNG JPG WebP AVIF BMP'}
const select=(label,opts,id='')=>'<label>'+label+'<select '+(id?'id="'+id+'"':'')+'>'+opts.split('|').map(x=>'<option>'+x+'</option>').join('')+'</select></label>'
const num=(label,val,min=0,id='')=>'<label>'+label+'<input type="number" '+(id?'id="'+id+'"':'')+' min="'+min+'" step="any" placeholder="Fin du média" value="'+val+'" '+(val!==''?'required':'')+'></label>'
const tick=t=>'<label class="tick"><input type="checkbox">'+t+'</label>'
const times=num('Début (s)',0,0,'startTime')+num('Fin (s)','',0,'endTime')
const crop=select('Recadrage','Original|16:9|9:16|1:1|4:3|4:5','ratio')+select('Point de départ','Centre|Haut|Bas|Gauche|Droite','anchor')
const preset=select('Priorité','Équilibre|Rapidité|Qualité')
const operations='Vidéo en GIF|Créer depuis des images|Redimensionner|Recadrer|Optimiser|Vitesse|Rotation|Effets|Texte et superposition|Extraire les images|GIF en vidéo'
const gifOptions=[times, num('Durée par image (ms)',100,1),num('Hauteur (px)',320,1),crop,select('Compression','Modérée|Forte'),num('Multiplicateur',1,.1),select('Angle','90°|180°|270°'),select('Effet','Niveaux de gris|Sépia|Négatif|Contraste'),'<label>Texte<input type="text" required></label>'+select('Position','Bas|Centre|Haut'),select('Images','PNG|JPG'),times]
const advanced=html=>'<details><summary>Options avancées</summary>'+html+'</details>'
const base=[
 select('Catégorie',Object.keys(formats).join('|'),'family')+'<div id="extensions"></div>',
 '<label>Taille cible (Mo)<input id="size" type="text" inputmode="decimal" required value="50" autocomplete="off"></label>'+advanced(preset+tick('Réduire la résolution si nécessaire')),
 times+advanced(crop),
 select('Opération',operations,'operation')+'<div id="gifOptions"></div>',
 select('Langue parlée','Détection automatique|Français|Anglais|Espagnol|Italien|Allemand|Portugais|Chinois|Japonais|Coréen|Arabe|Hindi|Russe'),
 select('Méthode','Stéréo|Spleeter · IA','method')+select('Format','MP3|M4A|Opus|FLAC|WAV','stemType')+advanced(select('Débit (kbit/s)','320|256|192|128','stemRate'))]
base[UPSCALE]=upControls.fields
let files=[],url='',media=null
let release=null
function clean(){
 release?.();release=null
 if(media){media.onerror=null;media.onloadedmetadata=null;media.pause?.();media.removeAttribute('src');media.load?.()}
 
 url='';view.replaceChildren();media=null;if(active===index)tools.classList.remove('loaded')
}
function resetSource(){
 if(strip)root.upBatch=false
 strip?.show([]);sourceIndex=0;resultIndex=-1
 clean();files=[];picker.value='';link.value='';$('#out').textContent=''
 const type=index===UPSCALE?'une ou plusieurs images':['un fichier','ta vidéo','ta vidéo','ton média','ton fichier','ton fichier'][index]
 const hint=index===UPSCALE?'PNG, JPG, WebP, BMP, AVIF · 16 Mpx max.':['Vidéo, audio ou image','MP4, MOV, WebM, MKV…','MP4, MOV, WebM, MKV…','Vidéo, GIF ou image','Vidéo ou audio','Vidéo ou audio'][index]
 drop.innerHTML='<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="M3 21v5q0 2 3 2h20q3 0 3-2v-5"/><path class="liftFile" d="M16 4v17m-7-10 7-7 7 7"/></svg><span>Dépose '+type+' ici<small>'+hint+'</small></span><b>Parcourir</b>'
}
function render(n){
 index=n;$('#toolName').textContent=names[n]
 picker.accept=types[n]
 picker.multiple=multi;resetSource();source()
 form.innerHTML=base[n]+'<button class="prepare">'+labels[n]+'</button><button type="button" id="abort" hidden>Annuler</button>'
 if(n===UPSCALE){upControls.models(root);preview()}
 if(n===5)$('#options details').insertAdjacentHTML('beforeend','<small>Filtre stéréo expérimental. Le centre contient souvent la voix, mais aussi les instruments centrés.</small>')
 if(n===0){
 const family=$('#family')
 family.onchange=()=>$('#extensions').innerHTML=select('Format',formats[family.value].replaceAll(' ','|'))+advanced(preset)
 family.onchange()
 }
 if(n===1){
  const size=$('#size')
  size.onfocus=()=>size.select()
  size.oninput=()=>{
   const t=size.value.trim(),mb=Number(t.replace(',','.'))
   size.setCustomValidity(/^\d+(?:[.,]\d+)?$/.test(t)&&mb>0&&Number.isFinite(mb)?'':window.translate('Saisis une taille positive en Mo, par exemple 12,5.'))
  }
 }
 if(n===3){
 const op=$('#operation');for(const n of [1,2,8,9])op.options[n].disabled=true
 op.onchange=()=>{
 let k=op.selectedIndex;picker.multiple=false
 const activeFile=files[0]
 if(activeFile)clean()
 $('#gifOptions').innerHTML=gifOptions[k]+(k===10?select('Sortie','MP4|WebM'):select('Sortie','GIF|WebP|APNG')+'<details><summary>Options avancées</summary>'+select('Images/s','15|10|20|24|30')+num('Largeur (px)',480,1)+select('Tramage','Bayer|Floyd-Steinberg|Aucun')+select('Couleurs','256|128|64|32')+num('Boucles (0 = infini)',0)+tick('Inverser')+tick('Aller-retour')+'</details>')
 if(k===4){
  const compression=$('#gifOptions select')
  const palette=$('#gifOptions details').querySelectorAll('select')[2]
  compression.onchange=()=>{palette.value=compression.value==='Forte'?'64':'128'}
  compression.onchange()
 }
 if(activeFile)loadFiles([activeFile])
 };op.onchange()
 }
 if(n===5)$('#stemType').onchange=()=>$('#stemRate').disabled=$('#stemType').selectedIndex>=3
}
function mountVideo(video,parent=view){
 const stage=document.createElement('div')
 stage.className='mediaStage'
 const actions=document.createElement('div'),expand=document.createElement('button')
 actions.className='mediaActions';expand.type='button';expand.className='expand'
 studioPlayer.volume(video,actions);actions.append(expand);stage.append(actions)
 const icon=studioPlayer.icon
 const updateScreen=()=>icon(expand,document.fullscreenElement?'shrink':'expand',document.fullscreenElement?'Quitter le plein écran':'Plein écran')
 stage.onfullscreenchange=updateScreen
 updateScreen()
 expand.onclick=async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await stage.requestFullscreen()
  }catch{$('#out').textContent='Plein écran indisponible dans ce navigateur.'}
 }
 video.tabIndex=0
 video.setAttribute('aria-label','Vidéo · clic ou espace pour lire ou mettre en pause')
 video.onclick=()=>{
  if(video.paused)video.play().catch(e=>{if(e.name!=='AbortError')$('#out').textContent='Lecture indisponible.'})
  else video.pause()
 }
 video.onkeydown=e=>{
  if(e.key==='Enter'){e.preventDefault();if(!e.repeat)video.click()}
 }
 stage.prepend(video);parent.append(stage)
}
function preview(){
 if(index===UPSCALE){
  $('.upChoose').textContent=files.length?'Changer d’image':'Images'
  $('.upMeta').textContent=files.length?drop.textContent:''
  $('.upMeta').title=$('.upMeta').textContent
  upControls.update(root,media,files.length,sourceIndex+1)
 }
 if(!media||media.tagName==='AUDIO')return
 const crop=$('#ratio')?.value||'Original'
 const original=media.tagName==='IMG'?media.naturalWidth/media.naturalHeight:media.videoWidth/media.videoHeight
 const ratio=crop==='Original'?original:crop.split(':').reduce((a,b)=>a/b)
 if(!Number.isFinite(ratio)||ratio<=0)return
 const frame=media.tagName==='IMG'&&index!==UPSCALE?media:media.parentElement
 frame.style.setProperty('--ratio',ratio)
 media.style.objectPosition=['center','top','bottom','left','right'][$('#anchor')?.selectedIndex??0]
}
function recoverPlayer(el,f){
 if(el!==media||files[0]!==f||el.error?.code===1)return
 if(f.recovered){
  result.textContent='Aperçu de la copie indisponible. Original conservé.'
  return
 }
 if(running||output.childElementCount||el.repairStarted)return
 el.repairStarted=true
 task(async(call,check)=>{
  result.textContent='Récupération locale en cours…'
  let copy
  try{copy=await call({action:'recover',source:f.id})}
  catch(e){throw Error(recoveryFailure(e))}
  check()
  if(!copy?.url||!Number.isInteger(copy.id))throw Error(recoveryFailure())
  if(el!==media)return
  const name=f.name.replace(/\.[^.]+$/,'')+' - récupéré.'+copy.name.split('.').pop()
  const recovered=remember({...copy,name,recovered:true})
  const batch=[recovered,...files.slice(1)]
  loadFiles(batch)
  bindSend()
  resetHistory()
 })
}
function loadFiles(batch,folder=false){
 if(!batch.length)return
 resetSource();files=Array.from(batch).slice(0,picker.multiple?batch.length:1)
 if(strip)root.upBatch=folder||files.length>1
 strip?.show(files)
 showSource(0)
}
function showSource(n){
 if(media)clean()
 sourceIndex=n
 const f=files[n]
 const type=kind(f)
 if(index===0&&type==='image'&&!running&&$('#family').selectedIndex===0){
  $('#family').value='Image'
  $('#family').onchange()
 }
 drop.textContent=index!==UPSCALE&&files.length>1?files.length+' × '+f.name:f.name+' · '+(f.size/1e6).toFixed(2)+' Mo'
 if(f.recovered)drop.textContent=recoveryLabel(f)+' · '+drop.textContent
 url=f.url
 media=document.createElement(type==='image'?'img':type==='audio'?'audio':'video')
 media.playsInline=true
 media.onload=preview
 media.onloadedmetadata=()=>{
  preview()
  if($('#startTime')&&Number.isFinite(media.duration)&&media.duration>0)
   {release=attachTimeline(media,timeline,$('#startTime'),$('#endTime'));resetHistory()}
 }
 if(active===index)tools.classList.add('loaded')
 if(media.tagName==='VIDEO')mountVideo(media)
 else if(media.tagName==='AUDIO')mountAudio(media,view)
 else if(index===UPSCALE){
  const frame=document.createElement('div')
  frame.className='upOriginal';frame.append(media);view.append(frame)
  upControls.zoom(frame,[media])
 }else view.append(media)
 listen(media);media.src=url;preview()
 media.onerror=ev=>{
  if(index===UPSCALE&&files.length>1){
   if(ev.currentTarget===media&&!running)result.textContent='Aperçu indisponible dans ce navigateur.'
   return
  }
  recoverPlayer(ev.currentTarget,f)
 }
}

function resetHistory(){history=[];pos=-1;record()}
function snapshot(){
 return JSON.stringify([Array.from(form.querySelectorAll('input,select'),x=>x.type==='checkbox'?x.checked:x.value),timeline.edits||[],timeline.pending||[]])
}
function record(){
 const value=snapshot()
 if(history[pos]===value)return
 history.splice(pos+1);history.push(value)
 if(history.length>100)history.shift()
 pos=history.length-1
}
function undo(redo){
 if(running||index===4&&output.childElementCount||!history[pos+(redo?1:-1)])return
 const [values,edits,ranges]=JSON.parse(history[pos+=redo?1:-1])
 values.forEach((value,j)=>{
  const el=form.querySelectorAll('input,select')[j]
  if(!el)return
  if(el.type==='checkbox')el.checked=value
  else if(el.value!==value){
   el.value=value
   if(['operation','family','stemType','method'].includes(el.id))el.onchange?.()
  }
 })
 timeline.restore?.(edits,ranges);preview();invalidate()
}
function displayResult(show){
 root.querySelectorAll('video,audio').forEach(el=>el.pause())
 root.classList.toggle('showResult',show)

 output.hidden=!show
 const toggle=$('.switchPreview')
 if(toggle){
  toggle.classList.toggle('backEdit',show)
  toggle.classList.toggle('seeResult',!show)
  toggle.textContent=show?'Modifier':'Aperçu'
 }
}
function finishPreview(){
 if(!output.childElementCount)return
 if(index!==4&&index!==UPSCALE){
  const toggle=button('',e=>{
   const show=!root.classList.contains('showResult')
   displayResult(show)
   if(e.detail)window.grabbitPanel?.(show?output.querySelector('.row'):form,0,5)
  })
  toggle.className='switchPreview'
  $('#toolName').after(toggle)
 }
 displayResult(true)
}
function invalidate(){
 if(!products.length&&!output.childElementCount)return
 output.querySelectorAll('video,audio').forEach(x=>x.pause())
 if(media)media.ontimeupdate=null
 root.classList.remove('showResult')
 $('.switchPreview')?.remove();$('.upExportAll')?.remove();output.hidden=false
 if(strip&&resultIndex>=0){
  const n=files.findIndex(f=>f.id===products[resultIndex].originalId)
  resultIndex=-1
  if(n>=0&&sourceIndex!==n){showSource(n);bindSend()}
  strip.show(files,sourceIndex)
 }
 products=[];output.replaceChildren();result.textContent='';mark('')
}
function clear(){
 epoch++
 for(const p of requests)p.cancel()
 running=null
 form.append($('#abort'));invalidate();resetSource()
 $('.sources').hidden=false;$('.send').replaceChildren()
 mark('');root.querySelector('.aiCard')?.remove();render(index);hook();lock(false);resetHistory()
}
$('.clear').onclick=clear
function acceptFiles(batch,fromLink=false,folder=false){
 if(!batch?.length||(running&&!fromLink))return
 if(!multi&&batch.length>1){result.textContent='Un seul média à la fois';return}
 if(batch.some(f=>!accept(index,f))){result.textContent='Type de fichier incompatible.';return}
 if(files.length&&index!==UPSCALE){
  result.textContent='Utilise Clear pour remplacer le média.'
  return
 }
 if(index===UPSCALE&&files.length){
  invalidate()
  mark('')
  $('.upSide').scrollTop=0
 }
 if(index===UPSCALE&&root.classList.contains('upClosed'))$('.upFold').click()
 batch.forEach(remember)
 $('.sources').hidden=$('.remote').hidden=$('.reuse').hidden=true
 drop.hidden=false
 root.classList.remove('linked','overFile');loadFiles(batch,folder);drop.disabled=true
 bindSend()
 resetHistory()
}
function bindSend(){
 if(strip){$('.send').replaceChildren(sendTo(files[sourceIndex]));return}
 const pick=document.createElement('select')
 pick.dataset.literal=''
 files.forEach((f,i)=>pick.add(new Option(f.name,i)))
 const send=()=>$('.send').replaceChildren(...(files.length>1?[pick]:[]),sendTo(files[+pick.value]))
 pick.onchange=send;send()
}
function lock(busy){
 root.classList.toggle("processing",busy)
 if($('.switchPreview'))$('.switchPreview').disabled=busy
 if(busy&&root.classList.contains('showResult'))$('.foot').prepend($('#abort'))
 if(!busy)form.append($('#abort'))
 for(const el of root.querySelectorAll('.sources button,.remote button,.remote textarea,.remote select,#options input,#options select,.prepare,.outputs button'))el.disabled=busy
 if(index===UPSCALE){
  if(!busy&&!$('.upLimit').hidden)$('.prepare').disabled=true
  for(const b of root.querySelectorAll('.upChoose,.upFolder,.upCurrent,.upDest,.upExportAll'))b.disabled=busy
  if(!busy&&root.modelsPending){upControls.models(root);root.modelsPending=false;preview()}
 }
 drop.disabled=busy||!!files.length
 if(index===4&&output.childElementCount)form.querySelectorAll('select').forEach(x=>x.disabled=true)
 $('#abort').hidden=!busy
 if(!busy)$('#stemType')?.onchange()
 if(!busy&&!files.length)source()
 if(!busy&&index===1)$('#size').oninput()
 timeline.inert=busy
}
function task(work,exporting=false){
 if(running)return
 const id=++epoch
 const check=()=>{if(id!==epoch)throw Error('Annulé')}
 async function call(data,prefix=''){
  check()
  let backend='',model=''
  const p=native('session',data,m=>{
   if(m.upModel&&data.upscale?.model==='auto')model=upControls.modelName(m.upModel)||''
   if(m.encoder)backend=m.encoder+' · '
   if(id===epoch&&Number.isFinite(m.progress))result.textContent=prefix+backend+(model?model+' · ':'')+Math.round(m.progress*100)+' %'
  })
  requests.add(p)
  try{const r=await p;check();if(model&&r)r.upModel=model;return r}finally{requests.delete(p)}
 }
 running=true;lock(true);mark('busy');result.textContent='Traitement sur ce PC…'
 return Promise.resolve().then(()=>work(call,check)).then(()=>{
  check();mark('ok')
  if(!exporting)window.alerts?.send(index===UPSCALE?9:index+1,'Traitement terminé')
  if(!result.childElementCount)result.textContent=''
 }).catch(e=>{if(id===epoch){result.textContent=e.message;mark('error');window.alerts?.send(index===UPSCALE?9:index+1,e.message,true)}}).finally(()=>{
  if(id===epoch){running=null;lock(false);if(media?.error&&!(strip&&files.length>1)&&!media.repairStarted&&!files[0]?.recovered)recoverPlayer(media,files[0])}
 })
}
function cancel(){
 epoch++;running=null;for(const r of requests)r.cancel()
 result.textContent='Annulé';mark('');lock(false)
}
async function importLinks(call,check){
 const urls=link.value.trim().split(/\s+/),quality=$('#linkQuality').value
 if(!multi&&urls.length>1)throw Error('Un seul média à la fois')
 if(urls.some(x=>!/^https?:\/\/\S+$/i.test(x))){link.focus();throw Error('Coller un lien')}
  const batch=[]
  for(const url of urls){
   const key=quality+' '+url
   result.textContent='Grab · '+(batch.length+1)+' / '+urls.length
   const f=links.get(key)||await call({action:'fetch',url,quality,format:quality==='audio'?'Audio-original':'Vidéo-Auto'},(batch.length+1)+' / '+urls.length+' · ')
   check();links.set(key,remember(f));batch.push(f)
  }
  if(batch.some(f=>!accept(index,f)))throw Error("Type de fichier incompatible.")
  acceptFiles(batch,true);result.textContent='Traitement sur ce PC…'
}
async function chooseFiles(){
 if(running)return
 const stamp=epoch
 try{
  const batch=await native('open',{images:index===UPSCALE})
  if(stamp===epoch)acceptFiles(batch)
 }catch(e){if(stamp===epoch)result.textContent=e.message}
}
drop.onclick=chooseFiles
function hook(){
 $('#abort').onclick=cancel
 if(index===5){
  const method=$('#method')
  method.onchange=()=>{
   form.querySelector('small').hidden=!!method.selectedIndex
   window.addons?.ai?.(root,method.selectedIndex)
  }
 }
}
form.oninput=e=>{
 if(index===4&&output.childElementCount)return
 invalidate()
 preview()
}
form.onchange=()=>{record();preview()}
for(const event of ['click','pointerup','wheel','keydown'])timeline.addEventListener(event,()=>{
 if(history[pos]!==snapshot()){record();invalidate()}
})
function settings(){
 if(index===UPSCALE)return upControls.values(root)
 const vals={}
 for(const l of form.querySelectorAll('label')){
 const el=l.querySelector('input,select')
 if(el)vals[window.originalLabel(l.firstChild.nodeType===3?l.firstChild:l.lastChild)]=el.type==='checkbox'?el.checked:el.value
 }

 const ext=(index===0||index===5?vals.Format:index===3?vals.Sortie:index===4?'srt':'mp4').toLowerCase()
 const data={action:"render",ext,...mediaOptions(),trim:index===2,metadata:read('preferences',{}).metadata!==false,edits:$('#timeline').edits||[],
 start:+$('#startTime')?.value||0,end:+$('#endTime')?.value||undefined,ratio:vals.Recadrage,anchor:vals['Point de départ'],
 size:index===1?Number($('#size').value.replace(',','.')):0,reduce:vals['Réduire la résolution si nécessaire'],preset:vals.Priorité,
 animated:vals.Catégorie==='Animation',gif:index===3,speed:+vals.Multiplicateur||1,fx:vals.Angle||vals.Effet,reverse:vals.Inverser,boomerang:vals['Aller-retour'],loop:+vals['Boucles (0 = infini)']||0,
 fps:+vals['Images/s']||15,width:+vals['Largeur (px)']||480,dither:vals.Tramage,colors:+vals.Couleurs||256,
 language:vals['Langue parlée'],track:vals['Pistes à conserver'],rate:+vals['Débit (kbit/s)']||192}

 return data
}
function saveResults(list){
 task(async(call,check)=>{
  if(list[0]?.text&&new TextEncoder().encode(JSON.stringify(list[0].text)).length>1000000)throw Error('Texte trop long')
  const target=$('.upDest')?.value||'ask'
  const dir=target==='ask'?(list.length>1?await native('folder'):null):target
  if(list.length>1&&!dir)return
  const names=new Set()
  for(const f of list){
   check()
   let name=f.name,n=1
   while(names.has(name.toLowerCase()))name=f.name.replace(/(\.[^.]+)$/,'-'+(++n)+'$1')
   names.add(name.toLowerCase())
   const folder=dir==='source'?await call({action:'upParent',source:f.originalId}):dir
   const path=folder?folder+'\\'+name:await native('save',{name})
   if(!path)return
   if(!path.toLowerCase().endsWith('.'+name.split('.').pop()))throw Error('Format')
   await call({action:'export',source:f.id,output:path,text:f.text})
   historyAdd(path);window.alerts?.send(index===UPSCALE?9:index+1,'Fichier enregistré · '+name,false,path);result.textContent='Fichier enregistré · '+path
   result.append(button('Afficher dans le dossier',()=>native('reveal',{path})))
  }
 },true)
}
function mountAudio(el,parent){
 studioPlayer.audio(el,parent,()=>result.textContent='Lecture indisponible.')
}
function listen(el){
 const players=()=>[...root.querySelectorAll('audio,video')]
 el.addEventListener('play',()=>{
  for(const m of players())if(m!==el&&!m.paused){
   if(index===5)el.currentTime=m.currentTime
   m.pause()
  }
 })
}
function selectUpscaleResult(n){
 const old=output.children[resultIndex]
 if(old){old.hidden=true;old.loadPair(false)}
 resultIndex=n
 const row=output.children[n]
 row.hidden=false;row.loadPair(true)
}
function product(f,original){
 products.push(remember(f))
 const row=document.createElement('div')
 row.className='product'
 const title=document.createElement('small');title.dataset.literal=''
 title.textContent=f.name+' · '+(f.size/1e6).toFixed(2)+' Mo'
 const el=document.createElement(kind(f)==='image'?'img':kind(f))
 row.append(title)
 if(kind(f)==='video')mountVideo(el,row)
 else if(kind(f)==='audio')mountAudio(el,row)
 else row.append(el)
 if(!original)el.src=f.url
 listen(el)
 el.onerror=()=>title.textContent+=' · '+translate('Aperçu indisponible dans ce navigateur.')
 const bar=document.createElement('div');bar.className='row'
 if(original){
  const frame=document.createElement('div')
  frame.className='upCompare'
  frame.innerHTML='<img alt=""><input type="range" aria-label="Comparaison avant et après" min="0" max="100" value="50"><i></i><span>Avant</span><span>Après</span>'
  const slider=frame.querySelector('input')
  const beforeImg=frame.querySelector('img')
  row.loadPair=visible=>{
   if(visible){
    if(!el.hasAttribute('src')){el.src=f.url;beforeImg.src=original.url}
   }else if(el.hasAttribute('src')){
    el.removeAttribute('src');beforeImg.removeAttribute('src')
   }
  }
  beforeImg.onload=()=>{
   if(!row.hidden&&files.length>1&&root.contains(row)&&root.classList.contains('showResult')){
    const current=products.indexOf(f)
    if(current>=0){
     $('.upMeta').textContent=original.name
     $('.upMeta').title=original.name
     upControls.update(root,beforeImg,products.length,current+1)
    }
   }
  }
  if(files.length===1)row.loadPair(true)
  else row.hidden=true
  el.alt='Upscale'
  const surface=document.createElement('div')
  surface.className='upSurface'
  row.append(surface);surface.append(frame);frame.prepend(el)
  // Zero is a valid comparison position. Only the button leaves comparison mode.
  const setPosition=value=>{
   slider.value=value
   frame.style.setProperty('--split',slider.value+'%')
   slider.dataset.edge=+slider.value<8?'left':+slider.value>92?'right':''
  }
  const compare=show=>{
   frame.classList.toggle('comparing',show)
   slider.disabled=!show
   toggle.textContent=show?'Voir le résultat':'Comparer'
   toggle.setAttribute('aria-pressed',String(show))
  }
  const toggle=button('Comparer',()=>compare(slider.disabled))
  slider.oninput=()=>setPosition(slider.value)
  slider.ondblclick=()=>setPosition(50)
  const dimensions=()=>{
   if(!el.naturalHeight)return
   frame.style.setProperty('--ratio',el.naturalWidth/el.naturalHeight)
   title.textContent=f.name+' · '+el.naturalWidth+' × '+el.naturalHeight+' px · '+(f.size/1e6).toFixed(2)+' Mo'+(f.upModel?' · '+f.upModel:'')
  }
  el.onload=dimensions
  dimensions()
  setPosition(50)
  compare(false)
  upControls.zoom(frame,[el,beforeImg])
  bar.append(toggle)
 }
 bar.append(sendTo(f),button('Exporter…',()=>saveResults([f])))
 row.append(bar);output.append(row)
}
form.onsubmit=e=>{
 e.preventDefault()
 if(running||window.addons?.missing(index)||index===UPSCALE&&!$('.upLimit').hidden)return
 if(!files.length&&!link.value.trim()){link.focus();return}
 if(timeline.pending?.length){result.textContent='Applique les passages sélectionnés avant de lancer le traitement.';return}
 const data=settings(),ai=index===5&&$('#method').selectedIndex
 if(ai&&!addons.hasAI()){addons.ai(root,true);return}
 if(index===4&&output.childElementCount)return
 invalidate()
 task(async(call,check)=>{
  if(!files.length){await importLinks(call,check);check()}
  const sources=files.slice(),failed=[]
  for(const file of sources){
   const stem=file.name.replace(/\.[^.]*$/,'')
   if(index===4){
    const srt=await call({...data,source:file.id})
    check();transcript(srt,stem);return
   }
   const split=ai?await call({action:'split',source:file.id}):null
   const tracks=index===5?['Centre','Côtés']:['']
   for(const [j,track] of tracks.entries()){
    const now=performance.now()
    let f
    try{
     f=await call({...data,source:split?split[j].id:file.id,track:ai?'':track},(products.length+failed.length+1)+' / '+sources.length*tracks.length+' · ')
    }catch(e){
     check()
     if(!data.upscale||sources.length===1)throw e
     failed.push(file.name+' · '+e.message)
     continue
    }
    check()
    f.name=stem+(data.upscale?'-upscale-x'+upControls.factor(data.upscale)+(data.upscale.double?'-double':''):track?(j?'-instrumental':'-vocals'):'-grabbit')+'.'+data.ext
    if(data.upscale){
     f.originalId=file.id
     if(sources.length===1&&media?.naturalWidth&&!data.upscale.double&&!data.upscale.face&&data.ext!=='avif')upControls.clock(data.upscale.model,(performance.now()-now)/1000,media.naturalWidth*media.naturalHeight/1e6)
    }
    product(f,data.upscale?file:null)
   }
  }
  if(strip&&files.length>1&&products.length){
   const selected=Math.max(0,products.findIndex(f=>f.originalId===files[sourceIndex].id))
   const originals=new Map(files.map(f=>[f.id,f]))
   strip.show(products.map(f=>originals.get(f.originalId)),selected)
   selectUpscaleResult(selected)
  }
  if(products.length>1){
   if(index!==5&&!strip){
    const choice=document.createElement('select')
    choice.className='choosePreview';choice.dataset.literal=''
    choice.setAttribute('aria-label','Aperçu')
    const rows=Array.from(output.children)
    products.forEach((f,i)=>choice.add(new Option((i+1)+' / '+products.length+'   '+f.name,i)))
    choice.onchange=()=>rows.forEach((row,i)=>{
     row.hidden=i!==choice.selectedIndex
     row.loadPair?.(!row.hidden)
     if(row.hidden)row.querySelector('audio,video')?.pause()
    })
    output.prepend(choice);choice.onchange()
   }
   const all=button('Tout exporter',()=>saveResults(products))
   if(strip){all.className='upExportAll';$('.clear').before(all)}
   else output.append(all)
  }
  finishPreview()
  if(failed.length)throw Error(failed.length+' / '+sources.length+' en échec · '+failed[0])
 })
}

function transcript(srt,stem){
 const seconds=t=>t.replace(',','.').split(':').reduce((v,n)=>v*60+Number(n),0)
 const lines=srt.trim().split(/\r?\n\s*\r?\n/).map(block=>{
  const match=block.match(/([\d:,.]+)\s*-->\s*([\d:,.]+)[^\n]*\n([\s\S]+)/)
  if(!match)return
  const [,a,b,t]=match,field=document.createElement('textarea')
  field.rows=2;field.value=t.trim();field.setAttribute('aria-label',a)
  const row=document.createElement('div');row.className='cue'
  row.append(button(a.split(/[.,]/)[0],()=>{media.currentTime=seconds(a);media.play().catch(()=>{})}),field)
  return {row,a,b,start:seconds(a),end:seconds(b),field}
 }).filter(Boolean)
 if(!lines.length)throw Error('Aucune parole détectée.')
 const list=document.createElement('div'),karaoke=document.createElement('div'),bar=document.createElement('div')
 list.className='cues';karaoke.className='karaoke';karaoke.dataset.literal='';bar.className='row'
 list.append(...lines.map(l=>l.row))
 let prev=null
 media.ontimeupdate=()=>{
  const t=media.currentTime,l=lines.find(x=>x.start<=t&&t<x.end)
  if(prev!==l){
   prev?.row.classList.remove('current');prev=l
   l?.row.classList.add('current')
   if(l&&!list.contains(document.activeElement))list.scrollTop=l.row.offsetTop
  }
  karaoke.replaceChildren()
  if(!l||karaoke.hidden)return
  const words=l.field.value.trim().split(/\s+/)
  words.forEach((w,i)=>{
   const el=document.createElement('span');el.textContent=w+' '
   if(i===Math.floor((t-l.start)/(l.end-l.start)*words.length))el.className='highlight'
   karaoke.append(el)
  })
 }
 const tabs=document.createElement('div'),full=document.createElement('textarea')
 tabs.className='textViews'
 full.className='fullText';full.rows=7;full.setAttribute('aria-label','Texte complet')
 const entire=button('Texte complet',e=>show(true,e)),timed=button('Horodatage',e=>show(false,e))
 tabs.append(entire,timed)
 let boundaries=[],previous=''
 function fromCues(){
  let text=''
  boundaries=lines.map(({field},i)=>{
   if(i)text+=' '
   const start=text.length
   text+=field.value
   return start
  })
  full.value=previous=text
 }
 // Keep original timestamps and move only text boundaries affected by an edit.
 full.oninput=()=>{
  const next=full.value,delta=next.length-previous.length
  let start=0,end=previous.length
  while(start<end&&previous[start]===next[start])start++
  while(end>start&&end+delta>start&&previous[end-1]===next[end+delta-1])end--
  boundaries=boundaries.map(pos=>{
   if(pos===start&&pos===end&&pos>0&&/\s/.test(next[pos+delta-1]))return pos+delta
   if(pos<=start)return pos
   if(pos>=end)return pos+delta
   const scaled=start+Math.round((pos-start)*(end-start+delta)/(end-start))
   const space=next.slice(scaled,end+delta).search(/\s/)
   return space<0?scaled:scaled+space+1
  })
  for(let i=1;i<boundaries.length;i++)boundaries[i]=Math.max(boundaries[i],boundaries[i-1])
  lines.forEach(({field},i)=>{field.value=next.slice(boundaries[i],boundaries[i+1]).trim()})
  previous=next;media.ontimeupdate()
 }
 function show(all,event){
  const changed=full.hidden===all
  full.hidden=!all
  list.hidden=karaoke.hidden=all
  entire.setAttribute('aria-pressed',all)
  timed.setAttribute('aria-pressed',!all)
  if(!all)media.ontimeupdate()
  if(changed&&event?.detail)window.grabbitPanel?.(all?full:list,all?-7:7)
 }
 list.oninput=()=>{fromCues();media.ontimeupdate()}
 fromCues();show(false)
 const plain=()=>full.value
 const format=document.createElement('select')
 format.id='textFormat';format.setAttribute('aria-label','Sortie')
 for(const name of ['TXT','SRT','VTT'])format.add(new Option(name,name))
 bar.append(format,button('Copier',async()=>{try{await navigator.clipboard.writeText(plain())}catch(e){result.textContent=e.message}}),button('Exporter…',()=>{
  const ext=$('#textFormat').value.toLowerCase(),vtt=ext==='vtt'
  const stamp=t=>vtt?t.replace(',','.'):t.replace('.',',')
  const text=ext==='txt'?plain():(vtt?'WEBVTT\n\n':'')+lines.filter(l=>l.field.value.trim()).map(({a,b,field},i)=>(i+1)+'\n'+stamp(a)+' --> '+stamp(b)+'\n'+field.value.trim()+'\n').join('\n')
  saveResults([{name:stem+'.'+ext,text}])
 }))
 output.append(tabs,karaoke,list,full,bar);$('.prepare').hidden=true
 finishPreview()
}
if(index===UPSCALE){
 const panel=document.createElement('div'),canvas=document.createElement('div')
 panel.className='upSide';canvas.className='upCanvas'
 const choose=button('Images',chooseFiles)
 choose.className='upChoose'
 const meta=document.createElement('div')
 meta.className='upMeta'
 meta.dataset.literal=''
 const fold=button('',()=>{
  const closed=root.classList.toggle('upClosed')
  fold.setAttribute('aria-expanded',String(!closed))
  panel.inert=closed
 })
 fold.className='upFold'
 fold.setAttribute('aria-expanded','true')
 fold.setAttribute('aria-label','Options Upscale')
 fold.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m15 6-6 6 6 6"/></svg>'
 const folder=button('Dossier',async()=>{
  const stamp=epoch
  try{
   const batch=await native('session',{action:'upFolder'})
   if(stamp===epoch)acceptFiles(batch,false,true)
  }catch(e){result.textContent=e.message}
 })
 folder.className='upFolder'
 choose.title='Sélectionner une ou plusieurs images'
 const picks=document.createElement('div');picks.className='upPicks';picks.append(choose,folder)
 panel.append($('#toolName'),picks,$('.sources'),meta,form,result)
 upControls.destination(panel)
 window.addEventListener('upscalemodels',()=>{
  if(running){root.modelsPending=true;return}
  upControls.models(root);preview()
 })
 strip=upControls.filmstrip(n=>{
  if(resultIndex>=0)selectUpscaleResult(n)
  else{
   if(!running)result.textContent=''
   showSource(n);bindSend()
  }
 })
 canvas.append(drop,$('.remote'),$('.reuse'),view,output,strip.strip,$('.foot'))
 root.append(panel,fold,canvas)
}
render(index);hook();resetHistory()
return {root,enter,leave,ids,undo,refresh:()=>{source();if(!$(".reuse").hidden)reuse()},busy:()=>!!running,accept:acceptFiles,paste:()=>{link.focus();clipboard()}}
}
if(location.hash==='#outils')navigate(0)
})()
