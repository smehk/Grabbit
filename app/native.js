let requestId=0
const requests=new Map()
function native(cmd,args={},event){
 const id=++requestId
 const promise=new Promise((resolve,reject)=>{
 requests.set(id,{resolve,reject,event})
 window.ipc.postMessage(JSON.stringify({...args,cmd,id}))
 })
 promise.cancel=()=>window.ipc.postMessage(JSON.stringify({cmd:'cancel',id}))
 return promise
}
window.receive=m=>{
 const req=requests.get(m.id);if(!req)return
 if(m.event){req.event?.(m.event);return}
 requests.delete(m.id)
 if(m.error)req.reject(new Error(m.error));else req.resolve(m.value)
}
function historyAdd(path){
 if(!read('preferences',{}).history)return
 save('recent',[path,...read('recent',[]).filter(x=>x!==path)].slice(0,200))
}
$('nav button:nth-last-child(2)').onclick=()=>{
 const dialog=document.createElement('dialog')
 dialog.id='recentFiles'
 dialog.setAttribute('aria-label','Historique')
 dialog.innerHTML='<div class="historyTop">'+i('clock')+'<strong>Historique</strong><small></small><button aria-label="Fermer">'+i('close')+'</button></div><div class="historyBody"></div><div class="historyBottom"></div>'
 const body=dialog.children[1],foot=dialog.children[2],count=dialog.querySelector('small')
 dialog.querySelector('button').onclick=()=>dialog.close()
 function action(parent,label,fn,icon){
  const b=document.createElement('button')
  b.title=label;b.setAttribute('aria-label',label)
  if(icon)b.innerHTML=i(icon);else b.textContent=label
  b.onclick=fn;parent.append(b);return b
 }
 function renderHistory(){
  const enabled=read('preferences',{}).history
  const items=enabled?read('recent',[]):[]
  count.textContent=items.length||''
  body.replaceChildren();foot.replaceChildren();foot.hidden=!items.length
  if(!items.length){
   body.innerHTML='<div class="emptyHistory">'+i(enabled?'clock':'lock')+'<b>'+(enabled?'Aucun fichier récent':'Historique désactivé')+'</b><small>'+(enabled?'Tes prochains téléchargements et exports apparaîtront ici.':'Grabbit ne conserve pas la liste de tes fichiers.')+'</small></div>'
   if(!enabled)action(body.firstChild,'Ouvrir les réglages',()=>{dialog.close();$('#prefs').click();$('.categories').children[6].click()})
   return
  }
  for(const path of items){
   const row=document.createElement('div');row.className='recentRow'
   const file=action(row,'Afficher dans le dossier',()=>native('reveal',{path}),/\.(mp3|wav|opus|ogg|flac|m4a)$/i.test(path)?'audio':/\.(mp4|mov|mkv|webm|avi)$/i.test(path)?'video':'folder')
   const at=Math.max(path.lastIndexOf('/'),path.lastIndexOf('\\'))
   file.insertAdjacentHTML('beforeend','<span><b></b><small></small></span>'+i('folder'))
   file.querySelector('b').textContent=path.slice(at+1)
   file.querySelector('small').textContent=path.slice(0,at+1)
   file.title=path;file.setAttribute('aria-label','Afficher dans le dossier '+path)
   action(row,'Retirer de l’historique',()=>{save('recent',items.filter(x=>x!==path));renderHistory()},'close')
   body.append(row)
  }
  foot.append('Historique local')
  action(foot,'Effacer la liste',()=>{
   foot.replaceChildren('Garder les fichiers et vider la liste ?')
   action(foot,'Annuler',renderHistory).focus()
   action(foot,'Vider',()=>{save('recent',[]);renderHistory()})
  })
 }
 renderHistory()
 document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal()
}
$('#once').onclick=async()=>{const folder=await native('folder');if(folder){temp=folder;selected='once';refresh()}}
const browse=document.createElement('button');browse.type='button';browse.textContent='Parcourir…'
browse.onclick=async()=>{const folder=await native('folder');if(folder){$('#path').value=folder;if(!$('#alias').value)$('#alias').value=folder.split('\\').pop()}}
$('#path').after(browse)
window.addEventListener('error',e=>{if($('#note'))$('#note').textContent=e.message})

const windowBar=$('header')
function windowAction(cmd){window.ipc.postMessage(JSON.stringify({cmd}))}
windowBar.insertAdjacentHTML('beforeend','<div id="winButtons"><button aria-label="Réduire" title="Réduire">'+i('minus')+'</button><button aria-label="Fermer" title="Fermer">'+i('close')+'</button></div>')
$('#winButtons button').onclick=()=>windowAction('minimize')
$('#winButtons button:last-child').onclick=()=>{
 if(($('.transfer[data-state=run]')||$('#abort:not([hidden])'))&&!confirm('Interrompre les traitements en cours et fermer Grabbit ?'))return
 windowAction('close')
}
windowBar.onmousedown=e=>{if(!e.button&&!e.target.closest('button,input,select')){e.preventDefault();windowAction('drag')}}




// Le mot-symbole est dessiné une fois, à la résolution de Windows.
const logoHead=$('.bot .skull').cloneNode(true)
logoHead.querySelectorAll('.face,.spark').forEach(node=>node.remove())
const hand='<path fill="#303141" d="M10 26h6v5H9v-4h1z"/><path fill="#646579" d="M11 26h4v3h-4z"/><path fill="#151521" d="M5 29h1v-1h7v1h1v5h-1v1h-2v1H8v-1H6v-1H5z"/><path fill="#56586e" d="M6 30h1v-1h5v1h1v4h-3v1H9v-1H6z"/><path fill="#a6a8bc" d="M6 30h2v3H6zM9 29h2v5H9zM12 30h1v3h-1z"/><path fill="#dedeea" d="M6 30h2v1H6zM9 29h2v1H9zM12 30h1v1h-1z"/>'
$('nav>svg').outerHTML='<svg class="appIcon" aria-hidden="true" viewBox="0 0 44 38" shape-rendering="crispEdges"><path fill="#414254" d="M12 27h20v5H12z"/>'+logoHead.outerHTML+hand+'<g transform="translate(44 0) scale(-1 1)">'+hand+'</g></svg>'
function wordmark(){
 const logo=$('.brand'),canvas=document.createElement('canvas')
 const ctx=canvas.getContext('2d'),scale=Math.max(1,devicePixelRatio)
 const font='700 23px Bahnschrift, "Segoe UI", sans-serif'
 ctx.font=font
 const width=Math.ceil(ctx.measureText('Grabbit').width)+3
 canvas.width=Math.round(width*scale);canvas.height=Math.round(30*scale)
 canvas.style.width=width+'px';canvas.style.height='30px'
 ctx.scale(scale,scale);ctx.font=font;ctx.letterSpacing='-0.6px'
 ctx.fillStyle='#777887';ctx.fillText('Grabbit',1,23)
 ctx.fillStyle='#fafafa';ctx.fillText('Grabbit',0,22)
 // Conserver l'anticrénelage des petites courbes, par paliers fins.
 const pixels=ctx.getImageData(0,0,canvas.width,canvas.height)
 for(let j=3;j<pixels.data.length;j+=4)pixels.data[j]=Math.round(pixels.data[j]/42.5)*42.5
 ctx.putImageData(pixels,0,0)
 logo.setAttribute('role','img');logo.setAttribute('aria-label','Grabbit')
 logo.replaceChildren(canvas)
}
wordmark()
window.addEventListener('resize',wordmark)
