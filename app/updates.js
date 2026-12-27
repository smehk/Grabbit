(()=>{
 const ui=localeUI
 let config={version:'0.5.0'},auto=read('autoUpdate',true)!==false,found='',ready=false,busy=false,requested=false
 let epoch=0
 const prefs=document.createElement('div')
 prefs.className='block updatePrefs'
 prefs.innerHTML='<h3>Langue et mises à jour</h3><label class="line">Langue de l’application<select data-locale data-literal></select></label><label class="line">Mises à jour automatiques<input type="checkbox" id="automatic"></label><p class="hint"></p><div class="versionLine"><small data-literal></small><button id="checkNow">Vérifier maintenant</button></div><output role="status"></output>'
 $('#pane>div').prepend(prefs)
 const badge=document.createElement('button')
 badge.id='updateNotice';badge.hidden=true
 badge.innerHTML='<svg viewBox="0 0 16 18" width="16" height="18" fill="currentColor"><path d="M6 0h4v3h3v3h3v3h-4V7h-2v6H6V7H4v2H0V6h3V3h3zM0 15h16v3H0z"/></svg><span>Mise à jour disponible</span>'
 const font={M:[17,27,21,21,17,17,17],I:[31,4,4,4,4,4,31],S:[15,16,16,14,1,1,30],E:[31,16,16,30,16,16,31],À:[8,4,0,14,17,17,31,17,17,17],J:[7,2,2,2,2,18,12],O:[14,17,17,17,17,17,14],U:[17,17,17,17,17,17,14],R:[30,17,17,30,20,18,17],D:[30,17,17,17,17,17,30],P:[30,17,17,30,16,16,16],N:[17,25,25,21,19,19,17],B:[30,17,17,30,17,17,30],L:[16,16,16,16,16,16,31]}
let d='',x=0;for(const ch of 'MISE À JOUR DISPONIBLE'){let rows=font[ch]||[];rows.forEach((r,y)=>{for(let i=0;i<5;i++)if(r&(16>>i))d+='M'+(x+i)+' '+(10-rows.length+y)+'h1v1h-1z'});x+=ch===' '?4:6}
badge.insertAdjacentHTML('beforeend','<svg class="pixelNotice" aria-hidden="true" width="220" height="18" viewBox="0 0 '+x+' 10" shape-rendering="crispEdges"><path fill="currentColor" d="'+d+'"/></svg>')
 $('#winButtons').before(badge)
 const modal=document.createElement('dialog')
 modal.id='updateBox'
 modal.innerHTML='<button class="dismiss" aria-label="Fermer">×</button><div class="upHeading"><img alt="" src="celebrate.svg"><div><b data-literal></b><h2>Mise à jour disponible</h2><small>Version actuelle</small> <small data-literal></small></div></div><div class="upNotes"><strong>Quoi de neuf ?</strong><ul></ul></div><p role="status"></p><footer><button>Plus tard</button><button class="installNow">Mettre à jour</button></footer>'
 document.body.append(modal)
 const check=$('#checkNow'),toggle=$('#automatic'),install=modal.querySelector('.installNow')
 const command=action=>native('update',{action})
 const status=text=>prefs.querySelector('output').textContent=text
 const message=text=>modal.querySelector('p').textContent=text
 function summary(){
  toggle.checked=auto
  prefs.querySelector('.hint').textContent=auto?'Grabbit vérifie les mises à jour sur GitHub au démarrage et les installe à la fermeture.':'Aucune vérification automatique. Seule une recherche manuelle contactera GitHub.'
  prefs.querySelector('small').textContent='Grabbit '+config.version
 }
 function language(el){
  for(const [k,label] of Object.entries(ui.names))el.add(new Option(label,k))
  el.value=ui.current
  el.onchange=()=>ui.change(el.value,!el.closest('#welcome'))
 }
 language(prefs.querySelector('select'))
 const close=()=>{requested=false;modal.close()}
 modal.addEventListener('cancel',()=>{requested=false})
 modal.querySelector('.dismiss').onclick=modal.querySelector('footer button').onclick=close
 function showUpdate(){
  if(!found||modal.open)return
  modal.querySelector('b').textContent='GRABBIT  /  '+found
  modal.querySelector('small:last-child').textContent=config.version
  const list=modal.querySelector('ul')
  let notes=details[ui.current]||details.en||[]
  if(!Array.isArray(notes))notes=[]
  list.replaceChildren()
  for(const note of notes.length?notes:['Améliorations et correctifs']){
   const li=document.createElement('li');li.textContent=note;list.append(li)
  }
  message(ready?'La mise à jour sera installée à la fermeture.':busy?'Téléchargement de la mise à jour…':auto?'Installer à la fermeture':hasWork()?'Grabbit attendra la fin des transferts avant de redémarrer.':'')
  modal.showModal()
 }
 let details={}
 badge.onclick=showUpdate
 function hasWork(){return window.studio?.hasWork()||window.addons?.busy()||transfers.hasWork()||!!$('#abort:not([hidden])')||!!$('#viewer video,#viewer audio,#viewer img')||!!input.value.trim()}
 async function finish(){
  if(!requested||!ready)return
  if(hasWork()){
   requested=false
   message('Mise à jour prête. Ferme Grabbit pour l’installer.')
   status('Mise à jour prête. Ferme Grabbit pour l’installer.')
   return
  }
  await command('restart')
  if(requested&&!hasWork())windowAction('close')
  else await command('install')
 }
 async function stage(){
  if(busy)return
  const token=epoch
  busy=true;check.disabled=true
  message('Téléchargement de la mise à jour…')
  status('Téléchargement de la mise à jour…')
  try{
   if(await command('stage')!=='ready'||token!==epoch)return
   await command('install')
   if(token!==epoch){await command('cancel');return}
   ready=true
   window.alerts?.send(8,'Mise à jour prête · '+found)
   status('Mise à jour prête. Ferme Grabbit pour l’installer.')
   message('La mise à jour sera installée à la fermeture.')
   install.textContent='Redémarrer'
   await finish()
  }catch{
   requested=false
   message('Mise à jour impossible. Vérifie ta connexion.')
   status('Mise à jour impossible. Vérifie ta connexion.');window.alerts?.send(8,'Mise à jour impossible',true)
  }finally{busy=false;check.disabled=false}
 }
 install.onclick=()=>{requested=true;if(ready)finish();else stage()}
 async function search(manual){
  if(busy||!window.ipc)return
  if(found){showUpdate();return}
  const token=epoch
  busy=true;check.disabled=true;status('Recherche en cours…')
  try{
   const result=await command('check')
   if(token!==epoch)return
   if(result==='current'){status('Grabbit est à jour.');return}
   if(!/^\d+\.\d+\.\d+$/.test(result.version))throw Error()
   busy=false
   found=result.version
   details=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(result.notes),c=>c.charCodeAt(0))))
   found=result.version


   status('Mise à jour disponible')
   badge.hidden=false
   window.alerts?.send(8,'Mise à jour disponible · '+found)
   if(manual||(window.alerts?.allows(8,false,'app')&&!hasWork()&&!$('dialog[open]')&&read('notified','')!==found)){
    showUpdate();save('notified',found)
   }
  }catch{if(token===epoch){status('Vérification impossible. Réessaie plus tard.');window.alerts?.send(8,'Vérification impossible',true)}}
  finally{busy=false;check.disabled=false}
  if(auto&&found)stage()
 }
 check.onclick=()=>search(true)
 toggle.onchange=()=>{
  auto=toggle.checked;save('autoUpdate',auto);summary()
  if(auto){if(!config.test)search(false)}
  else{
   epoch++;found='';requested=false;ready=false;badge.hidden=true;status('')
   install.textContent='Mettre à jour'
   if(window.ipc)command('cancel').catch(()=>{})
  }
 }
 async function init(){
  summary()
  if(!window.ipc)return
  config=await native('configuration')
  if(config.test){ui.change('fr',false);return}
  if(read('autoUpdate',null)===null&&config.enabled===false){auto=false;save('autoUpdate',false)}
  if(ui.known(config.locale)&&(!ui.initial||read('installerLanguage','')!==config.locale)){
   ui.change(config.locale);save('installerLanguage',config.locale)
  }else if(!ui.known(ui.initial)){
   const welcome=document.createElement('dialog')
   welcome.id='welcome'
   welcome.innerHTML='<img src="grabbit.png" alt=""><h2>Bienvenue sur Grabbit</h2><p>Choisis la langue de Grabbit. Tu pourras la changer dans les réglages.</p><select data-locale data-literal></select><label><input type="checkbox">Mises à jour automatiques</label><small>Les mises à jour automatiques contactent GitHub.</small><button>Continuer</button>'
   document.body.append(welcome);language(welcome.querySelector('select'))
   welcome.querySelector('input').checked=auto
   welcome.oncancel=e=>e.preventDefault()
   welcome.showModal()
   await new Promise(resolve=>welcome.querySelector('button').onclick=resolve)
   ui.change(welcome.querySelector('select').value)
   auto=welcome.querySelector('input').checked;save('autoUpdate',auto)
   welcome.close();welcome.remove()
  }
  summary()
  if(config.failed){status('Mise à jour impossible. Vérifie ta connexion.');window.alerts?.send(8,'Mise à jour impossible',true);return}
  if(auto)setTimeout(()=>{if(auto)search(false)},1500)
 }
 init().catch(()=>status('Vérification impossible. Réessaie plus tard.'))
})()
