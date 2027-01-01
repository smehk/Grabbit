(()=>{
 const tabs=['Télécharger','Convertir','Compresser','Couper','Créer un GIF','Transcrire','Séparer','Trier','Mises à jour','Upscale']
 // The stored notification channels reserve index 8 for updates.
 const navTabs=[...tabs.slice(0,8),tabs[9]]
 const prefs=$('#bindings'),alertsPrefs=$('#alertsPrefs')
 const header=$('#winButtons')
 header.insertAdjacentHTML('beforebegin','<div id="hubButtons"><button id="jobsButton" aria-label="File de traitement" title="File de traitement">'+i('list')+'<span>File</span></button><button id="bellButton" aria-label="Notifications" title="Notifications">'+i('bell')+'</button></div>')
 const jobDock=$('#jobDock'),bell=$('#bellButton')
 $('#jobsButton').onclick=()=>jobDock.hidden?sorter.jobsView():jobDock.hidden=true
 const bind=[
  ['Navigation'],['history','Historique','Ctrl+H'],['settings','Réglages','Ctrl+,'],['queue','File de traitement','Ctrl+Q'],['notifications','Notifications','Ctrl+B'],
  ...navTabs.map((name,j)=>['tab'+j,name,'Ctrl+'+(j+1)]),
  ['Lecture et outils'],['play','Lecture / pause','Space'],['back','Reculer de 5 secondes','J'],['ahead','Avancer de 5 secondes','L'],['full','Plein écran','F'],['mute','Son','M'],
  ['run','Lancer le traitement','Ctrl+Enter'],['save','Sauvegarder / exporter','Ctrl+S'],['undo','Annuler','Ctrl+Z'],['redo','Rétablir','Ctrl+Y'],
  ['Trier'],['prev','Média précédent','ArrowLeft'],['next','Média suivant','ArrowRight'],['edit','Modifier','E'],['in','Début du passage','I'],['out','Fin du passage','O'],['rename','Renommer','F2'],['all','Tout sélectionner','Ctrl+A'],['delete','Corbeille','Delete']
 ]
 const pretty=k=>k?k.replace('ArrowLeft','←').replace('ArrowRight','→').replace('Space','Espace').replace('Delete','Suppr').replace('Enter','Entrée').replaceAll('+',' + '):'Non défini'
 let bindings=read('bindings',{}),actions=[],recording=null
 function refreshKeys(){
  actions=[...bind,['Classement par position'],...Array.from({length:Math.max(3,sorter.folderCount())},(_,j)=>['dir'+j,'Dossier '+(j+1),j<9?String(j+1):''])]
 }
 const value=id=>bindings[id]??actions.find(a=>a[0]===id)?.[2]??''
 function renderKeys(){
  refreshKeys();recording=null
  prefs.innerHTML='<div class="keyHelp"><small>Clique sur une touche puis tape le raccourci. Échap annule.</small><button id="defaultKeys">Réinitialiser</button></div><output role="status" id="keyStatus"></output>'
  for(const [id,name] of actions){
   const row=document.createElement(name?'div':'h3')
   row.textContent=name||id
   if(name){
    row.className='keyRow'
    const key=document.createElement('button'),clear=document.createElement('button')
    key.textContent=pretty(value(id));key.dataset.bind=id
    key.onclick=()=>{
     cancelKey()
     recording=key;key.textContent='Appuie sur une touche…';key.classList.add('listening')
     $('#keyStatus').textContent=''
    }
    clear.textContent='×';clear.setAttribute('aria-label','Désactiver · '+name)
    clear.onclick=()=>{cancelKey();bindings[id]='';commit();key.textContent=pretty('')}
    row.append(key,clear)
   }
   prefs.append(row)
  }
  $('#defaultKeys').onclick=()=>window.keys.reset()
 }
 function cancelKey(){
  if(!recording)return
  recording.textContent=pretty(value(recording.dataset.bind));recording.classList.remove('listening');recording=null
 }
 function commit(){save('bindings',bindings);sorter.refreshDirs()}
 window.keys={label:id=>pretty(value(id)),folders:()=>{if(actions.length!==bind.length+1+Math.max(3,sorter.folderCount()))renderKeys()},reset:()=>{bindings={};renderKeys();commit()}}
 renderKeys()
 $('#settings').addEventListener('close',cancelKey)
 document.addEventListener('pointerdown',e=>{if(recording&&e.target!==recording)cancelKey()},true)
 function chord(e){
  const k=e.code.startsWith('Digit')?e.code.slice(5):e.key===' '?'Space':e.key.length===1?e.key.toUpperCase():e.key
  return (e.ctrlKey?'Ctrl+':'')+(e.altKey?'Alt+':'')+(e.shiftKey?'Shift+':'')+k
 }
 function doKey(id){
  if(['history','settings'].includes(id)){jobDock.hidden=true;closeAlerts()}
  if(id==='history')$('nav button:nth-last-of-type(2)').click()
  else if(id==='settings')$('nav button:last-of-type').click()
  else if(id==='queue')$('#jobsButton').click()
  else if(id==='notifications')bell.click()
  else if(id.startsWith('tab')){jobDock.hidden=true;closeAlerts();studio.select(+id.slice(3)-1)}
  else return studio.shortcut(id)
  return true
 }
 window.addEventListener('keydown',e=>{
  if(e.isComposing||e.metaKey)return
  const target=e.composedPath()[0],combo=chord(e)
  if(recording&&!recording.offsetWidth)cancelKey()
  if(recording){
   e.preventDefault();e.stopImmediatePropagation()
   if(e.key==='Escape'){cancelKey();return}
   if(['Control','Alt','Shift','Meta','AltGraph','Dead','Tab'].includes(e.key)||e.repeat)return
   const id=recording.dataset.bind
   const used=actions.find(a=>a[1]&&a[0]!==id&&value(a[0])===combo)
   if(used||['Alt+F4','Ctrl+V','Ctrl+C','Ctrl+X','Ctrl+Shift+Z'].includes(combo)){
    $('#keyStatus').textContent=used?'Déjà utilisé pour « '+used[1]+' ».':'Raccourci réservé.';return
   }
   bindings[id]=combo;cancelKey();commit();$('#keyStatus').textContent='Raccourci enregistré.';return
  }
  if($('dialog[open]')||sorter.modal())return
  if(e.key==='Escape'&&(!jobDock.hidden||!center.hidden)){jobDock.hidden=true;closeAlerts();e.stopImmediatePropagation();return}
  const id=combo==='Ctrl+Shift+Z'&&value('redo')==='Ctrl+Y'?'redo':combo==='Escape'?'escape':actions.find(a=>a[1]&&value(a[0])===combo)?.[0]
  if(!id)return
  if(document.fullscreenElement&&!['play','mute','full','ahead','back'].includes(id))return
  const global=['settings','history','notifications','queue'].includes(id)||id.startsWith('tab')
  if(target.closest?.('input:not([type=checkbox]):not([type=range]),select,textarea,[contenteditable=true]')&&
     !((e.ctrlKey||e.altKey||/^F\d+$/.test(e.key))&&(global||id==='run'||id==='save')))return
  if(e.key.startsWith('Arrow')&&target.matches?.('[type=range],[role=slider],.grip,[data-edge]'))return
  if(e.key===' '&&target.matches?.('button:focus-visible,input'))return
  if(e.repeat&&!['prev','next','back','ahead'].includes(id)){e.preventDefault();return}
  if(doKey(id)){e.stopImmediatePropagation();e.preventDefault()}
 },true)

 const defaults=()=>({off:false,success:true,error:true,background:true,group:true,app:tabs.map(()=>true),win:tabs.map(()=>true)})
 let options={...defaults(),...read('alerts',{})}
 for(const channel of ['app','win'])options[channel]=tabs.map((_,i)=>options[channel]?.[i]??true)
 let entries=[],pending=new Map(),unread=0
 const center=document.createElement('aside'),toast=document.createElement('div')
 center.id='alertCenter';center.hidden=true;center.dataset.literal=''
 toast.id='alertToast';toast.hidden=true;toast.setAttribute('role','status');toast.dataset.literal=''
 document.body.append(center,toast)
 function osStatus(message){
  const line=$('#osStatus')
  line.replaceChildren()
  if(options.off||!message||typeof message!=='string')return
  const b=document.createElement('button');b.textContent='Ouvrir les paramètres Windows'
  b.onclick=()=>native('notify',{action:'settings'}).catch(()=>line.textContent='Windows → Système → Notifications')
  line.append(message,b)
 }
 function checkWindows(){
  if(window.ipc&&!options.off)native('notify',{action:'status'}).then(osStatus).catch(()=>osStatus('État Windows indisponible.'))
 }
 document.querySelector('.categories').children[9].addEventListener('click',checkWindows)
 window.addEventListener('focus',()=>{if(alertsPrefs.offsetWidth)checkWindows()})
 function preferences(){
  alertsPrefs.innerHTML=''
  const check=(key,title,index)=>{
   const input=document.createElement('input')
   input.type='checkbox';input.setAttribute('role','switch');input.setAttribute('aria-label',title)
   input.checked=index==null?options[key]:options[key][index]
   input.disabled=options.off&&key!=='off'
   input.onchange=()=>{
    if(index==null)options[key]=input.checked
    else options[key][index]=input.checked
    save('alerts',options)
    if(key==='off'){preferences();checkWindows();clearToasts();for(const p of pending.values())clearTimeout(p.timer);pending.clear()}
   }
   return input
  }
  for(const [key,title] of [['off','Désactiver les notifications'],['success','Réussites'],['error','Erreurs'],['background','Windows uniquement en arrière-plan'],['group','Regrouper les traitements simultanés']]){
   const row=document.createElement('label');row.className='line';row.append(title,check(key,title));alertsPrefs.append(row)
  }
  alertsPrefs.insertAdjacentHTML('beforeend','<div class="channel"><b>Onglet</b><small>Grabbit</small><small>Windows</small></div>')
  for(const name of [...navTabs,tabs[8]]){
   const j=tabs.indexOf(name)
   const row=document.createElement('div');row.className='channel'
   row.append(name,check('app',name+' · Grabbit',j),check('win',name+' · Windows',j))
   alertsPrefs.append(row)
  }
  alertsPrefs.insertAdjacentHTML('beforeend','<p class="hint">Les 60 dernières alertes Grabbit restent accessibles jusqu’à la fermeture. Windows conserve ses propres réglages.</p>')
  alertsPrefs.firstElementChild.insertAdjacentHTML('afterend','<output id="osStatus"></output>')
 }
 function closeAlerts(){center.hidden=true}
 function updateCenter(){
  bell.dataset.count=unread||''
  if(center.hidden)return
  center.innerHTML='<div class="dockTitle"><strong>Notifications</strong><button title="Effacer">Effacer</button><button title="Fermer">×</button></div><section></section>'
  center.querySelector('[title="Fermer"]').onclick=closeAlerts
  center.querySelector('[title="Effacer"]').onclick=()=>{entries=[];updateCenter()}
  const body=center.querySelector('section')
  if(!entries.length)body.textContent='Aucune notification'
  for(const {tab,error,message,time,path} of entries){
   const row=document.createElement('div'),title=document.createElement('small')
   title.textContent=tabs[tab]+' · '+time+(error?' · Échec':'')
   if(error)row.className='failed'
   row.append(title,message)
   if(path){
    const b=document.createElement('button');b.title='Afficher dans l’Explorateur';b.innerHTML=i('folder')
    b.onclick=()=>native('reveal',{path});row.append(b)
   }
   body.append(row)
  }
 }
 bell.onclick=()=>{
  jobDock.hidden=true;center.hidden=!center.hidden;unread=0;clearToasts();updateCenter()
 }
 document.addEventListener('pointerdown',e=>{if(!center.contains(e.target)&&!bell.contains(e.target))closeAlerts()},true)
 const allows=(tab,error,channel)=>!options.off&&options[error?'error':'success']&&options[channel][tab]
 const timers=new Map()
 const motion=()=>document.documentElement.classList.contains('motion-on')&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 function clearToasts(){
  for(const timer of timers.values())clearTimeout(timer)
  timers.clear();toast.replaceChildren();toast.hidden=true
 }
 function dropToast(row){
  clearTimeout(timers.get(row));timers.delete(row);row.remove()
  if(!toast.childElementCount)toast.hidden=true
 }
 function pushToast(text,error,path){
  const row=document.createElement('div'),caption=document.createElement('span'),b=document.createElement('button')
  row.className=error?'notice failed':'notice'
  caption.textContent=text
  if(path){b.innerHTML=i('folder');b.title='Afficher dans l’Explorateur';b.onclick=()=>native('reveal',{path})}
  else{b.textContent='Voir';b.onclick=()=>bell.click()}
  row.append(caption,b)
  toast.hidden=false
  toast.prepend(row)
  while(toast.childElementCount>3)dropToast(toast.lastElementChild)
  if(motion())row.animate([{opacity:0,translate:'0 -14px'},{opacity:1,translate:'0 0'}],{duration:245,easing:'cubic-bezier(.2,.75,.2,1)'})
  const expire=()=>{
   if(!motion())return dropToast(row)
   const fade=row.animate([{opacity:1},{opacity:0}],{duration:175,fill:'forwards'})
   fade.onfinish=()=>dropToast(row)
  }
  const arm=()=>timers.set(row,setTimeout(expire,3800))
  row.onpointerenter=()=>clearTimeout(timers.get(row))
  row.onpointerleave=arm
  arm()
 }
 function flush(key){
  const list=pending.get(key).items
  pending.delete(key)
  const {tab,error,message,path}=list[0]
  const summary=list.length===1?message:list.length+(error?' échecs':' traitements terminés')
  if(allows(tab,error,'app')){
   entries=[...list.reverse(),...entries].slice(0,60)
   if(center.hidden)unread=Math.min(60,unread+list.length)
   updateCenter()
   if(center.hidden&&!document.hidden&&!$('dialog[open]')&&!sorter.modal()){
    pushToast(tabs[tab]+' · '+summary,error,list.length===1?path:null)
   }
  }
  if(allows(tab,error,'win')&&(!options.background||document.hidden||!document.hasFocus())&&window.ipc){
   native('notify',{title:'Grabbit · '+tabs[tab],message:summary.slice(0,180),path:list.length===1?path:null})
    .then(osStatus).catch(()=>osStatus('Alertes Windows indisponibles.'))
  }
 }
 function send(tab,message,error=false,path=null){
  if(!allows(tab,error,'app')&&!allows(tab,error,'win'))return
  const key=tab+'-'+error
  if(!pending.has(key))pending.set(key,{items:[]})
  const p=pending.get(key)
  p.items.push({tab,error,message:String(message),path,time:new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})})
  if(!options.group){clearTimeout(p.timer);flush(key)}
  else p.timer??=setTimeout(()=>flush(key),650)
 }
 window.alerts={send,allows,close:closeAlerts,reset(){options=defaults();save('alerts',options);preferences()}}
 preferences()
})()
