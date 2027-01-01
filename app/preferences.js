(()=>{
const box=$('#settings'),motion=$('#motion'),delay=$('#delay'),demo=$('#demoBox'),reduced=$('#reduce')
const groups=[
['Apparence','sun','#467bea'],['Accessibilité','person','#6055dc'],['Vidéo','video','#d85055'],['Audio','audio','#d99425'],['Métadonnées','folder','#519f42'],['Téléchargements','down','#397ed7'],['Confidentialité','lock','#797984'],['Avancé','sliders','#87878a'],['Raccourcis','keyboard','#8771e0'],['Notifications','bell','#cc9043'],['Modules','package','#c085ef']]
Object.assign(paths,{keyboard:'M2 5h20v14H2zM6 10h1m4 0h1m4 0h1M8 15h8',bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20h4',package:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M7 5l9 5',sun:'M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',person:'M10 4a2 2 0 1 0 4 0a2 2 0 1 0-4 0M4 8l8 2 8-2m-8 2v5l-4 7m4-7 4 7',lock:'M5 10h14v11H5zM8 10V6a4 4 0 0 1 8 0v4m-4 5v2'})
box.setAttribute('aria-label','Réglages')
box.innerHTML='<div class="top"><h2>Réglages</h2><small>Préférences locales</small><button aria-label="Fermer">'+i('close')+'</button></div><div class="categories"></div><div id="pane"></div>'
$('.top button').onclick=()=>box.close()
const pane=$('#pane'),langs=['Français','Anglais','Espagnol','Allemand','Italien','Portugais','Japonais','Arabe','Coréen','Chinois','Hindi','Russe']
const schema={},defaults={},pages=groups.map(()=>document.createElement('div'))
function openTab(n,event){
 const before=pages.findIndex(p=>!p.hidden)
 pages.forEach((p,j)=>{p.hidden=j!==n;$('.categories').children[j].setAttribute('aria-pressed',j===n)})
 pane.scrollTop=0
 if(event?.detail&&before!==n)window.grabbitPanel?.(pages[n],0,n>before?7:-7)
}
groups.forEach(([label,icon,color],n)=>{
 let b=document.createElement('button')
 b.innerHTML='<span style="--icon:'+color+'">'+i(icon)+'</span>'+label
 b.onclick=e=>openTab(n,e);$('.categories').append(b);pane.append(pages[n])
})
function group(n,title,content,help=''){
 let g=document.createElement('div');g.className='block'
 g.innerHTML='<h3>'+title+'</h3>'+content+(help?'<p class="hint">'+help+'</p>':'')
 pages[n].append(g);return g
}
function control(id,label,values,initial,dropdown=false){
 schema[id]=values;defaults[id]=initial??(values?values[0]:false)
 if(!values)return '<label class="line">'+label+'<input type="checkbox" role="switch" name="'+id+'"></label>'
 if(dropdown)return '<label class="line">'+label+'<select name="'+id+'">'+values.map(x=>'<option>'+x+'</option>').join('')+'</select></label>'
 return '<div class="choices" role="group" aria-label="'+label+'">'+values.map(x=>'<label><input type="radio" name="'+id+'" value="'+x+'"><span>'+x+'</span></label>').join('')+'</div>'
}
const pick=(n,label,k,opts,d,h)=>group(n,label,control(k,label,opts.split('|'),d),h)
const toggle=(id,t,on=false)=>control(id,t,null,on)
const list=(id,t,l,d)=>control(id,t,l,d,true)
pick(0,'Thème','theme','Système|Clair|Sombre','Sombre','Le mode système suit le thème de Windows.')

group(0,'File d’attente','<label class="line">Position</label>').querySelector('label').append(position)
group(1,'Mouvements','<label class="line">Animations du robot et de l’interface</label><label class="line">Sommeil après</label>').append(reduced)
pages[1].querySelectorAll('label').forEach((l,j)=>l.append([motion,delay][j]))
motion.closest('label').insertAdjacentHTML('afterend',toggle('tabTransitions','Transitions entre les onglets',true))
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
for(const target of [motion,reduceMotion])target.addEventListener('change',()=>sync('motion'))
group(1,'Tester le robot','').append(demo)
const processing=pick(2,'Traitement des médias','processing','Auto|Classique','Auto','Auto accélère les aperçus et évite de réencoder les coupes compatibles. Classique utilise FFmpeg et FFprobe.')
processing.querySelector('.choices span').insertAdjacentHTML('beforeend','<small class="suggestedMode">Recommandé</small>')
window.mediaOptions=()=>({smart:pref.processing==='Auto',compressCodec:pref.compressCodec,encoder:pref.encoder})
pick(2,'Codec de compression','compressCodec','H.264|HEVC|AV1','H.264','H.264 est le plus compatible. HEVC et AV1 peuvent être plus lents sans accélération matérielle.')
pick(2,'Compression vidéo','encoder','Auto|NVIDIA NVENC|CPU','Auto','Auto utilise la carte NVIDIA si possible, puis le processeur en cas d’échec. Ce choix s’applique à Compresser et Trier.')
pick(2,'Qualité vidéo','quality','Max|8K|4K|1440p|1080p|720p|480p|360p|240p|144p',null,'Si la résolution manque, privilégier la meilleure qualité disponible sous cette limite.')
pick(2,'Codecs préférés sur YouTube','codec','Auto|H.264 + AAC|AV1 + Opus|VP9 + Opus',null,'Auto privilégie la qualité disponible. H.264 + AAC favorise la compatibilité.')
pick(2,'Conteneur vidéo','container','Auto|MP4|WebM|MKV')
group(2,'Compatibilité',toggle('hevc','Autoriser le H.265 (HEVC)'))

pick(3,'Format audio','audio','Original|MP3|M4A|Ogg|WAV|Opus|FLAC',null,'Original conserve la piste source si possible.')
pick(3,'Débit en kbit/s','rate','320|256|192|128|96|64|8',null,'Uniquement pour la conversion avec pertes. Augmenter le débit ne restaure pas les détails absents.')
group(3,'YouTube',list('dub','Piste préférée',['Originale',...langs]),'Si le doublage manque, conserver la piste originale.')

pick(4,'Nom des fichiers','naming','Classique|Simple|Lisible|Technique|Manuel','Simple').insertAdjacentHTML('beforeend','<output id="samples"></output>')
group(4,'Sous-titres',list('subs','Langue',['Aucun',...langs])+list('embed','Enregistrement',['Fichier séparé','Intégrer à la vidéo']))
group(4,'Informations du fichier',toggle('metadata','Inclure le titre et l’auteur',true)+toggle('cover','Enregistrer la miniature séparément'))
group(5,'Enregistrement','<button id="foldersBtn">Dossier par défaut et favoris</button><output id="folderLabel"></output>')
$('#foldersBtn').onclick=()=>$('#folders').showModal()
group(5,'Téléchargements groupés',toggle('oneFolder','Un seul dossier pour tout le lot',true),'Avec « Toujours demander », choisir une seule fois pour tous les liens. Un favori évite cette étape.')
group(5,'Traitement sur ce PC',list('parallel','Téléchargements simultanés',['Tous','1','2','3','4','5','6','8'],'Tous')+toggle('duplicate','Signaler les doublons'),'Seul Grab contacte les plateformes et leurs serveurs de médias.')
group(6,'Données locales',toggle('history','Conserver l’historique'), 'Historique local désactivé par défaut.')
group(7,'Diagnostic',toggle('debug','Afficher les détails techniques')+'<output id="debugInfo"></output>')
group(7,'Préférences','<div class="actions"><button id="exportPrefs">Exporter</button><button id="importPrefs">Importer</button><button class="danger" id="resetPrefs">Réinitialiser</button></div><input hidden type="file" id="jsonPrefs" accept=".json"><output id="statusPrefs" role="status"></output>','Le fichier JSON exclut tes dossiers et ton historique.')

group(8,'Raccourcis clavier','<div id="bindings" data-literal></div>')
group(9,'Notifications','<div id="alertsPrefs" data-literal></div>')
const valid=(k,x)=>schema[k]?schema[k].includes(x):typeof x==='boolean'
let pref={...defaults},stored=read('preferences',{})
for(const k of Object.keys(defaults))if(valid(k,stored?.[k]))pref[k]=stored[k]
const fmt=$('#format'),q=fmt.nextElementSibling,system=matchMedia('(prefers-color-scheme:light)')
q.after($('aside'));q.setAttribute('aria-label','Qualité vidéo')
const rate=document.createElement('select')
rate.id='audioQuality'
rate.setAttribute('aria-label','Qualité audio')
q.before(rate)
q.id='videoQuality'
q.replaceChildren(...schema.quality.map(x=>new Option(x==='Max'?'Qualité max':x,x)))
const strip=document.createElement('div')
strip.className='selectors'
strip.setAttribute('role','group')
strip.setAttribute('aria-label','Options du téléchargement')
fmt.before(strip)
const kind=document.createElement('div'),resolution=document.createElement('div')
kind.append(fmt);resolution.append(rate,q)
strip.append(kind,resolution,$('aside'))
paths.muted='M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6'
paths.bars='M4 19v-3m5 3v-7m5 7V8m5 11V4'
resolution.insertAdjacentHTML('afterbegin',i('bars'))
fmt.replaceChildren()
for(const [mode,opts] of [['Vidéo',schema.container],['Audio',schema.audio],['Sans son',schema.container]]){
 const g=document.createElement('optgroup');g.label=mode
 for(const x of opts)g.append(new Option(mode+' · '+x,mode+'-'+x))
 fmt.append(g)
}
fmt.append(new Option('GIF animé','GIF'))
function updateAudio(){
 const audio=fmt.value.startsWith('Audio-')
 kind.querySelector('svg')?.remove()
 kind.insertAdjacentHTML('afterbegin',i(audio?'audio':fmt.value.startsWith('Sans son')?'muted':'video'))
 q.hidden=audio
 rate.hidden=!audio
 if(!audio)return
 const fixed=['Audio-Original','Audio-WAV','Audio-FLAC'].includes(fmt.value)
 rate.disabled=fixed
 if(fixed)rate.replaceChildren(new Option('Source','Source'))
 else{
  rate.replaceChildren(...schema.rate.map(x=>new Option(x+' kbit/s')))
  rate.value=pref.rate+' kbit/s'
 }
}
fmt.onchange=updateAudio
function theme(){document.body.classList.toggle('light',pref.theme==='Clair'||pref.theme==='Système'&&system.matches)}
system.onchange=theme
function sync(changed){
 theme()
 if(!changed||changed==='processing')window.dispatchEvent(new Event('processingchanged'))
 for(const el of pane.querySelectorAll('[name]')){
 const k=el.name
 if(el.type==='radio')el.checked=pref[k]===el.value
 else if(el.type==='checkbox')el.checked=pref[k]
 else el.value=pref[k]
 const locked=k==='tabTransitions'&&(!motion.checked||reduceMotion.matches)||
  k==='rate'&&['Original','WAV','FLAC'].includes(pref.audio)||k==='language'&&pref.autoLang||k==='embed'&&pref.subs==='Aucun'
 el.disabled=locked;el.closest('.line,.choices').classList.toggle('locked',locked)
 }
 if(!changed||changed==='quality')q.value=pref.quality
 if(changed==='rate')updateAudio()
 if(!changed||changed==='container'||changed==='audio'){
 const mode=changed==='audio'?'Audio':changed==='container'?'Vidéo':fmt.value.split('-')[0]
 fmt.value=mode+'-'+(mode==='Audio'?pref.audio:pref.container);fmt.onchange()
 }
 const v=pref.container==='Auto'?'mp4':pref.container.toLowerCase(),a=pref.audio==='Original'?'m4a':pref.audio.toLowerCase()
 let name=['Alpes_01','Traversée des Alpes','Léa Martin – Traversée des Alpes','Traversée des Alpes [YouTube]',''][schema.naming.indexOf(pref.naming)]
 $('#samples').innerText=name?'▷  '+name+(pref.naming==='Technique'?' ['+(pref.quality==='Max'?'4K':pref.quality)+']':'')+'.'+v+'\n♫  '+name+'.'+a:'Choisir le nom à chaque enregistrement.'
 $('#debugInfo').textContent=pref.debug?'Grabbit 0.2.0 · '+innerWidth+' × '+innerHeight+' · '+navigator.language+' · Rust + FFmpeg':''
 $('#folderLabel').textContent=$('#default').selectedOptions[0]?.text
}
$('#folders').addEventListener('close',()=>sync('folders'))
pane.addEventListener('change',e=>{
 let el=e.target
 if(!Object.hasOwn(schema,el.name))return
 pref[el.name]=el.type==='checkbox'?el.checked:el.value
 save('preferences',pref);sync(el.name)
})
function apply(p,m,d,f){
 pref={...p};save('preferences',pref)
 motion.checked=m;delay.value=d;position.value=f
 for(const el of [motion,delay,position])el.dispatchEvent(new Event('change'))
 sync()
}
$('#exportPrefs').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,pref,motion:motion.checked,delay:delay.value,position:position.value},null,2)],{type:'application/json'}))
 a.download='Grabbit-reglages.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
$('#importPrefs').onclick=()=>$('#jsonPrefs').click()
$('#jsonPrefs').onchange=async e=>{
 let file=e.target.files[0];if(!file)return
 try{
 if(file.size>65536)throw Error()
 let o=JSON.parse(await file.text())
 if(o.pref&&typeof o.pref==='object'){delete o.pref.symbol;delete o.pref.lettering;delete o.pref.clipboard;o.pref.encoder??='Auto';o.pref.processing??='Auto';o.pref.compressCodec??='H.264';o.pref.tabTransitions??=true}
 if(o.version!==1||typeof o.motion!=='boolean'||!['1','5','15'].includes(o.delay)||!['auto','side','below'].includes(o.position)||Object.keys(o.pref).length!==Object.keys(defaults).length||!Object.keys(defaults).every(k=>valid(k,o.pref[k])))throw Error()
 apply(o.pref,o.motion,o.delay,o.position);$('#statusPrefs').textContent='Préférences importées.'
 }catch{$('#statusPrefs').textContent='Fichier incompatible. Préférences inchangées.'}
 e.target.value=''
}
$('#resetPrefs').onclick=()=>{if(confirm('Rétablir les réglages initiaux et conserver tes favoris ?')){apply(defaults,true,'5','auto');window.keys?.reset();window.alerts?.reset();$('#statusPrefs').textContent='Préférences réinitialisées.'}}
openTab(0);sync()
if(location.hash==='#reglages')box.showModal()
})()







