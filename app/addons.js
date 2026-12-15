(()=>{
 const names={whisper:'Whisper Base',probe:'FFprobe'}
 const sizes={whisper:[148,148],probe:[95,231]}
 const desc={whisper:'Transcription et sous-titres hors ligne',probe:'Conversion, compression, découpe, GIF et séparation audio'}
 const page=$('#pane').lastElementChild
 const prompt=document.createElement('div')
 prompt.id='modulePrompt'
 $('#toolName').after(prompt)
 let tab=-1,installed=null
 const jobs={},messages={},progress={}
 const key=n=>n===4?'whisper':'probe'
 const missing=n=>!installed?.[key(n)]
 const panel=document.createElement('div')
 panel.className='block'
 panel.innerHTML='<h3>Modules</h3><p class="hint">Téléchargement depuis GitHub. Tes médias restent sur ce PC.</p>'
 page.append(panel)
 function card(id,where){
  const c=document.createElement('div')
  c.className='moduleCard'
  c.dataset.module=id
  c.innerHTML='<div class="moduleHead"><b data-literal>'+names[id]+'</b><small data-literal></small></div><p>'+desc[id]+'</p><div class="moduleTrack"><progress max="100"></progress><span data-literal></span></div><div class="moduleAction"><output role="status"></output><button type="button"></button></div>'
  where.append(c)
  const btn=c.querySelector('button')
  btn.onclick=async()=>{
   if(jobs[id]){jobs[id].cancel();return}
   if(!installed)return
   const remove=installed[id]
   if(remove&&!confirm(names[id]+' — '+translate('Supprimer ce module ?')))return
   messages[id]='';progress[id]=0
   const request=native('module',{action:remove?'remove':'install',module:id},e=>{
    progress[id]=Math.min(100,Math.floor(e.progress*100))
    paint(id)
   })
   jobs[id]=request
   try{
    paint(id)
    installed[id]=await request
   }catch(e){
    messages[id]=e.message==='Annuler'?'':remove?'Module utilisé ou accès refusé':'Installation impossible. Réessaie.'
   }finally{
    delete jobs[id];refresh()
   }
  }
 }
 function paint(id){
  const size=sizes[id],active=!!jobs[id],has=installed?.[id],p=progress[id]||0
  for(const c of document.querySelectorAll('[data-module="'+id+'"]')){
   const btn=c.querySelector('button')
   c.querySelector('small').textContent=size[has?1:0]+(localeUI.current==='fr'?' Mo':' MB')
   c.querySelector('.moduleTrack').hidden=!active||has
   c.querySelector('progress').value=p
   c.querySelector('span').textContent=p+' %'
   c.querySelector('output').textContent=messages[id]||(active?(p===100?'Vérification…':''):has?'Installé':'')
   btn.disabled=!installed||(has&&active)
   btn.className=has?'removeModule':''
   btn.textContent=active?'Annuler':has?'Supprimer':'Installer'
  }
 }
 function refresh(){
  const blocked=tab>=0&&missing(tab)
  $('#tools').classList.toggle('needsModule',blocked)
  prompt.hidden=!blocked
  prompt.replaceChildren()
  if(blocked){
   card(key(tab),prompt)
   const info=document.createElement('p')
   info.textContent='Téléchargement depuis GitHub. Tes médias restent sur ce PC.'
   prompt.append(info)
  }
  for(const id in names)paint(id)
 }
 for(const id in names)card(id,panel)
 window.addons={tool(n){tab=n;refresh()},missing,busy:()=>Object.keys(jobs).length>0}
 window.addEventListener('localechanged',refresh)
 refresh()
 if(window.ipc)native('module',{action:'list'}).then(value=>{
  installed=value||{whisper:false,probe:false};refresh()
 }).catch(()=>{installed={};refresh()})
})()
