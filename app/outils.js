(()=>{
const names=['Convertir','Compresser','Couper et recadrer','Outils GIF','Transcrire','Séparer les pistes']
const home=$('nav button')
const icons=['convert','compress','cut','gif','transcript','tracks']
const labels=['Convertir','Compresser','Couper','Créer un GIF','Transcrire','Séparer']
Object.assign(paths,{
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
<div class="sources" hidden><button>Fichier local</button><button>Coller un lien</button></div>
<input type="file" hidden id="localFile"><button id="drop"></button>
<input id="sourceLink" type="url" hidden placeholder="https://…" aria-label="Lien du média">
<div id="viewer"></div><div id="timeline" hidden></div><form id="options"></form>
<p id="out" role="status"></p>
<small>Traitement local · le fichier original est conservé</small></div></div>`)
const tools=$('#tools'),form=$('#options'),picker=$('#localFile'),drop=$('#drop'),link=$('#sourceLink'),view=$('#viewer')
const formats={'Vidéo':'MP4 WebM MKV MOV AVI FLV TS M4V OGV','Animation':'GIF WebP APNG','Audio':'MP3 M4A WAV FLAC Ogg Opus','Image':'PNG JPG WebP AVIF BMP'}
const select=(label,opts,id='')=>'<label>'+label+'<select '+(id?'id="'+id+'"':'')+'>'+opts.split('|').map(x=>'<option>'+x+'</option>').join('')+'</select></label>'
const num=(label,val,min=0,id='')=>'<label>'+label+'<input type="number" '+(id?'id="'+id+'"':'')+' min="'+min+'" step="any" placeholder="Fin du média" value="'+val+'" '+(val!==''?'required':'')+'></label>'
const tick=t=>'<label class="tick"><input type="checkbox">'+t+'</label>'
const times=num('Début (s)',0,0,'startTime')+num('Fin (s)','',0,'endTime')
const crop=select('Recadrage','Original|16:9|9:16|1:1|4:3|4:5','ratio')+select('Point de départ','Centre|Haut|Bas|Gauche|Droite','anchor')
const preset=select('Priorité','Équilibre|Rapidité|Qualité')
const operations='Vidéo en GIF|Créer depuis des images|Redimensionner|Recadrer|Optimiser|Vitesse|Rotation|Effets|Texte et superposition|Extraire les images|GIF en vidéo'
const gifOptions=[times, num('Durée par image (ms)',100,1),num('Hauteur (px)',320,1),crop,select('Compression','Modérée|Forte'),num('Multiplicateur',1,.1),select('Angle','90°|180°|270°'),select('Effet','Niveaux de gris|Sépia|Négatif|Contraste'),'<label>Texte<input type="text" required></label>'+select('Position','Bas|Centre|Haut'),select('Images','PNG|JPG'),times]
const base=[
 select('Catégorie',Object.keys(formats).join('|'),'family')+'<div id="extensions"></div>',
 '<label>Taille cible (Mo)<input id="size" type="text" inputmode="decimal" required value="50" autocomplete="off"></label>'+preset+tick('Réduire la résolution si nécessaire'),
 times+crop,
 select('Opération',operations,'operation')+'<div id="gifOptions"></div>',
 select('Sortie','Texte|Sous-titres SRT')+select('Modèle local','Whisper Base')+select('Langue parlée','Détection automatique|Français|Anglais|Espagnol|Italien|Allemand|Portugais|Chinois|Japonais|Coréen|Arabe|Hindi|Russe'),
 select('Pistes à conserver','Centre (voix)|Côtés (instrumental)')+select('Format','MP3|M4A|Opus|FLAC|WAV','stemType')+select('Débit (kbit/s)','320|256|192|128','stemRate')]
let index=0,files=[],url='',remote=false,media=null
let release=null
function clean(){
 release?.();release=null
 if(media){media.onerror=null;media.onloadedmetadata=null;media.pause?.();media.removeAttribute('src');media.load?.()}
 if(url)URL.revokeObjectURL(url)
 url='';view.replaceChildren();media=null;tools.classList.remove('loaded')
}
function resetSource(){
 clean();files=[];picker.value='';link.value='';$('#out').textContent=''
 const type=picker.multiple?'tes images':['un fichier','ta vidéo','ta vidéo','ton média','ton fichier','ton fichier'][index]
 const hint=picker.multiple?'Plusieurs images dans l’ordre souhaité':['Vidéo, audio ou image','MP4, MOV, WebM, MKV…','MP4, MOV, WebM, MKV…','Vidéo, GIF ou image','Vidéo ou audio','Vidéo ou audio'][index]
 drop.innerHTML='<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="M3 21v5q0 2 3 2h20q3 0 3-2v-5M16 4v17m-7-10 7-7 7 7"/></svg><span>Dépose '+type+' ici<small>'+hint+'</small></span><b>Parcourir</b>'
}
function source(flag){
 remote=flag;resetSource();link.hidden=!flag;drop.hidden=flag
 document.querySelectorAll('.sources button').forEach((b,j)=>b.setAttribute('aria-pressed',j===+flag))
}
document.querySelectorAll('.sources button').forEach((b,j)=>b.onclick=()=>source(!!j))
function render(n){
 index=n;$('#toolName').textContent=names[n]
 picker.accept=['video/*,audio/*,image/*','video/*','video/*','image/*,video/*','video/*,audio/*','audio/*,video/*'][n]
 picker.multiple=false;source(false)
 form.innerHTML=base[n]+'<button class="prepare">Exporter…</button><button type="button" id="abort" hidden>Annuler</button>'
 if(n===5)form.insertAdjacentHTML('afterbegin','<small style="grid-column:1/-1">Filtre stéréo expérimental. Le centre contient souvent la voix, mais aussi les instruments centrés.</small>')
 if(n===0){
 const family=$('#family')
 family.onchange=()=>$('#extensions').innerHTML=select('Format',formats[family.value].replaceAll(' ','|'))+preset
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
 if(activeFile)resetSource()
 $('#gifOptions').innerHTML=gifOptions[k]+(k===10?select('Sortie','MP4|WebM'):select('Sortie','GIF|WebP|APNG')+select('Images/s','15|10|20|24|30')+num('Largeur (px)',480,1)+'<details><summary>Options avancées</summary>'+select('Tramage','Bayer|Floyd-Steinberg|Aucun')+select('Couleurs','256|128|64|32')+num('Boucles (0 = infini)',0)+tick('Inverser')+tick('Aller-retour')+'</details>')
 if(k===4){
  const compression=$('#gifOptions select')
  const palette=$('#gifOptions details').querySelectorAll('select')[1]
  compression.onchange=()=>{palette.value=compression.value==='Forte'?'64':'128'}
  compression.onchange()
 }
 if(activeFile)loadFiles([activeFile])
 };op.onchange()
 }
 if(n===5)$('#stemType').onchange=()=>$('#stemRate').disabled=$('#stemType').selectedIndex>=3
}
function navigate(n){
 if(running){$('#out').textContent='Termine ou annule l’export avant de changer d’outil.';return}
 const downloading=n===-1
 if(!downloading&&!tools.hidden&&index===n)return
 document.body.classList.toggle('using-tool',!downloading)
 syncIdle()
 tools.hidden=downloading
 for(const [j,b] of [home,...document.querySelectorAll('nav .toolLink')].entries()){
  const selected=j===n+1
  b.classList.toggle('on',selected)
  b.classList.toggle('plain',!selected)
  if(selected)b.setAttribute('aria-current','page')
  else b.removeAttribute('aria-current')
 }
 if(downloading){resetSource();input.focus({preventScroll:true})}
 else render(n)
 window.addons?.tool(n)
 window.scrollTo(0,0)
}
home.setAttribute('aria-current','page')
home.onclick=()=>navigate(-1)
const spacer=home.nextElementSibling
names.forEach((t,n)=>{
 const b=document.createElement('button')
 b.className='plain toolLink'
 b.innerHTML=i(icons[n])+'<span>'+labels[n]+'</span>'
 b.setAttribute('aria-label',t)
 b.onclick=()=>navigate(n)
 spacer.before(b)
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!document.fullscreenElement&&!tools.hidden&&!$('dialog[open]'))navigate(-1)
})
Object.assign(paths,{
 sound:'M3 9h4l5-4v14l-5-4H3zM15 9q3 3 0 6M18 6q6 6 0 12',
 expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 shrink:'M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5'
})
let volume=1,muted=false
function mountVideo(video){
 const stage=document.createElement('div')
 stage.className='mediaStage'
 stage.innerHTML='<div class="mediaActions"><div class="volume"><button></button><input aria-label="Volume" type="range" min="0" max="1" step="0.01"></div><button class="expand"></button></div>'
 const sound=stage.querySelector('.volume button'),slider=stage.querySelector('input'),expand=stage.querySelector('.expand')
 function icon(el,key,label){
  el.innerHTML=i(key);el.setAttribute('aria-label',label)
 }
 function updateSound(){
  video.volume=volume;video.userMuted=muted;video.muted=muted
  slider.value=muted?0:volume
  icon(sound,muted?'muted':'sound',muted?'Activer le son':'Couper le son')
 }
 slider.oninput=()=>{volume=+slider.value;muted=volume===0;updateSound()}
 sound.onclick=()=>{muted=!muted;if(!volume)volume=1;updateSound()}
 updateSound()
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
  if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)video.click()}
 }
 stage.prepend(video);view.append(stage)
}
function preview(){
 if(!media||media.tagName==='AUDIO')return
 const crop=$('#ratio')?.value||'Original'
 const original=media.tagName==='IMG'?media.naturalWidth/media.naturalHeight:media.videoWidth/media.videoHeight
 const ratio=crop==='Original'?original:crop.split(':').reduce((a,b)=>a/b)
 if(!Number.isFinite(ratio)||ratio<=0)return
 const frame=media.tagName==='IMG'?media:media.parentElement
 frame.style.setProperty('--ratio',ratio)
 media.style.objectPosition=['center','top','bottom','left','right'][$('#anchor')?.selectedIndex??0]
}
function loadFiles(batch){
 if(!batch.length)return
 resetSource();files=Array.from(batch).slice(0,picker.multiple?batch.length:1)
 const f=files[0]
 const ext=f.name.split('.').pop().toLowerCase()
 f.type=(['jpg','jpeg','webp','bmp','avif','gif','apng','png'].includes(ext)?'image':['mp3','flac','wav','m4a','opus','ogg','aac'].includes(ext)?'audio':'video')+'/'+ext
 if(!picker.accept.includes(f.type.split('/')[0]+'/')){files=[];$('#out').textContent='Type de fichier incompatible.';return}
 drop.textContent=files.length>1?files.length+' images':f.name+' · '+(f.size/1e6).toFixed(2)+' Mo'
 url=f.url
 media=document.createElement(f.type.startsWith('image')?'img':f.type.startsWith('audio')?'audio':'video')
 media.controls=media.tagName==='AUDIO';media.playsInline=true
 media.onload=preview
 media.onloadedmetadata=()=>{
  preview()
  if($('#startTime')&&Number.isFinite(media.duration)&&media.duration>0)
   release=attachTimeline(media,$('#timeline'),$('#startTime'),$('#endTime'))
 }
 tools.classList.add('loaded')
 if(media.tagName==='VIDEO')mountVideo(media)
 else view.append(media)
 media.src=url;preview()
 media.onerror=()=>$('#out').textContent='Aperçu indisponible dans ce navigateur.'
}
picker.onchange=()=>loadFiles(Array.from(picker.files))
drop.onclick=async()=>loadFiles(await native('open'))
window.nativeDrop=batch=>{if(running)return;if(!tools.hidden)loadFiles(batch);else $('#batchStatus').textContent='Sélectionne un outil avant de déposer ton fichier.'}
drop.ondragover=e=>e.preventDefault()
drop.ondrop=e=>{e.preventDefault();}
form.oninput=()=>{$('#out').textContent='';preview()}
link.oninput=()=>$('#out').textContent=''
let running=null
form.onsubmit=async e=>{
 e.preventDefault()
 const result=$('#out')
 if(running){result.textContent='Un export est déjà en cours.';return}
 if(window.addons?.missing(index))return
 if(!files.length){result.textContent='Choisis un fichier local.';return}
 const file=files[0],vals={}
 for(const l of form.querySelectorAll('label')){
 const el=l.querySelector('input,select')
 if(el)vals[window.originalLabel(l.firstChild.nodeType===3?l.firstChild:l.lastChild)]=el.type==='checkbox'?el.checked:el.value
 }
 const ext=(index===0?vals.Format:index===3?vals.Sortie:index===4?vals.Sortie==='Texte'?'txt':'srt':index===5?vals.Format:'mp4').toLowerCase()
 const name=file.name.replace(/\.[^.]*$/,'')+'-grabbit.'+ext
 const output=await native('save',{name})
 if(!output)return
 if(!output.toLowerCase().endsWith('.'+ext)){result.textContent='Utilise l’extension .'+ext;return}
 const data={source:file.id,output,metadata:read('preferences',{}).metadata!==false,edits:$('#timeline').edits||[],
 start:+$('#startTime')?.value||0,end:+$('#endTime')?.value||undefined,ratio:vals.Recadrage,anchor:vals['Point de départ'],
 size:index===1?Number($('#size').value.replace(',','.')):0,reduce:vals['Réduire la résolution si nécessaire'],preset:vals.Priorité,
 animated:vals.Catégorie==='Animation',gif:index===3,speed:+vals.Multiplicateur||1,fx:vals.Angle||vals.Effet,reverse:vals.Inverser,boomerang:vals['Aller-retour'],loop:+vals['Boucles (0 = infini)']||0,
 fps:+vals['Images/s']||15,width:+vals['Largeur (px)']||480,dither:vals.Tramage,colors:+vals.Couleurs||256,
 language:vals['Langue parlée'],track:vals['Pistes à conserver'],rate:+vals['Débit (kbit/s)']||192}
 const cancel=$('#abort'),send=$('.prepare')
 drop.disabled=true;send.disabled=true;cancel.hidden=false
 result.textContent='Traitement sur ce PC…'
 running=native('run',data,msg=>result.textContent='Export · '+Math.round(100*msg.progress)+' %')
 cancel.onclick=()=>running?.cancel()
 try{
 const path=await running;historyAdd(path)
 result.textContent='Fichier enregistré · '+path
 const reveal=document.createElement('button');reveal.textContent='Afficher dans le dossier';reveal.onclick=()=>native('reveal',{path});result.append(reveal)
 }catch(e){result.textContent=e.message}
 finally{running=null;drop.disabled=false;send.disabled=false;cancel.hidden=true}
}
if(location.hash==='#outils')navigate(0)
})()
