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
windowBar.insertAdjacentHTML('beforeend','<div id="winButtons"><button aria-label="Réduire" title="Réduire">'+i('minus')+'</button><button id="maximize" aria-label="Agrandir" title="Agrandir">'+i('square')+'</button><button aria-label="Fermer" title="Fermer">'+i('close')+'</button></div>')
$('#winButtons button').onclick=()=>windowAction('minimize')
$('#winButtons button:last-child').onclick=()=>{
 if(($('.transfer[data-state=run]')||window.studio?.busy())&&!confirm('Interrompre les traitements en cours et fermer Grabbit ?'))return
 windowAction('close')
}
$('#maximize').onclick=()=>windowAction('maximize')
window.windowState=max=>{
 document.body.classList.toggle('maximized',max)
 const button=$('#maximize')
 button.title=max?'Restaurer':'Agrandir'
 button.setAttribute('aria-label',button.title)
 button.innerHTML=max?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 8h11v11H5zM8 8V5h11v11h-3"/></svg>':i('square')
}
windowBar.ondblclick=e=>{if(!e.target.closest('button,input,select'))windowAction('maximize')}
windowBar.onmousedown=e=>{
 if(!e.button&&!e.target.closest('button,input,select'))beginWindowDrag(e)
}
function beginWindowDrag(e){
 e.preventDefault()
 const drag=m=>{if(m.buttons!==1)return clear();if(Math.hypot(m.clientX-e.clientX,m.clientY-e.clientY)>3){clear();windowAction('drag')}}
 const clear=()=>{window.removeEventListener('mousemove',drag);window.removeEventListener('mouseup',clear)}
 window.addEventListener('mousemove',drag);window.addEventListener('mouseup',clear)
}
function beginWindowResize(e,edge){
 e.preventDefault()
 window.ipc.postMessage(JSON.stringify({cmd:'resize',edge}))
}
const sizeEdges=[]
for(const edge of ['n','s','e','w','ne','nw','se','sw']){
 const border=document.createElement('div')
 border.className='sizeEdge'
 const horizontal=edge==='n'||edge==='s',vertical=edge==='e'||edge==='w'
 border.style.cssText='position:fixed;z-index:99999;cursor:'+edge+'-resize;width:'+(horizontal?'100%':vertical?'5px':'9px')+';height:'+(vertical?'100%':horizontal?'5px':'9px')+';'+(edge.includes('s')?'bottom':'top')+':0;'+(edge.includes('e')?'right':'left')+':0'
 border.onmousedown=e=>{if(!e.button)beginWindowResize(e,edge)}
 sizeEdges.unshift({border,edge})
 document.body.append(border)
}

// showModal() makes the title bar inert. Only route events on the backdrop,
// including dialogs in the sorter's shadow root. Never click through to the page.
const windowButtons=$('#winButtons')
let hoveredButton,pressedFrame,cursorDialog,cursorEdge
function frameHit(e){
 const dialog=e.composedPath()[0]
 if(!(dialog instanceof HTMLDialogElement)||!dialog.matches(':modal')||document.fullscreenElement)return
 const x=e.clientX,y=e.clientY
 if(y>=48&&x>=9&&x<innerWidth-9&&y<innerHeight-9)return
 const inside=el=>{
  const r=el.getBoundingClientRect()
  return x>=r.left&&x<r.right&&y>=r.top&&y<r.bottom
 }
 if(inside(dialog))return
 if(!document.body.classList.contains('maximized')&&(x<9||x>=innerWidth-9||y<9||y>=innerHeight-9)){
  const hit=sizeEdges.find(item=>inside(item.border))
  if(hit)return {dialog,edge:hit.edge}
 }
 if(!inside(windowBar))return
 const button=Array.from(windowButtons.children).find(inside)
 return {dialog,button}
}
function hoverFrame(hit){
 if(hoveredButton!==hit?.button){
  hoveredButton?.classList.remove('frameHover')
  hoveredButton=hit?.button
  hoveredButton?.classList.add('frameHover')
 }
 if(cursorEdge!==hit?.edge||cursorDialog&&cursorDialog!==hit?.dialog){
  cursorDialog?.style.removeProperty('--frame-cursor')
  cursorEdge=hit?.edge
  cursorDialog=cursorEdge?hit.dialog:null
  if(cursorDialog)cursorDialog.style.setProperty('--frame-cursor',cursorEdge+'-resize')
 }
}
window.addEventListener('mousemove',e=>{
 if(e.target instanceof HTMLDialogElement||e.target===window.sorter?.root)hoverFrame(frameHit(e))
 else if(hoveredButton||cursorDialog)hoverFrame()
},true)
window.addEventListener('mouseout',e=>{if(!e.relatedTarget)hoverFrame()},true)
window.addEventListener('mousedown',e=>{
 pressedFrame=null
 if(e.button!==0)return
 const hit=frameHit(e)
 if(!hit)return
 pressedFrame=hit
 e.stopImmediatePropagation()
 e.preventDefault()
 if(hit.edge)beginWindowResize(e,hit.edge)
 else if(!hit.button)beginWindowDrag(e)
},true)
window.addEventListener('click',e=>{
 const start=pressedFrame
 pressedFrame=null
 if(!e.detail)return
 const hit=frameHit(e)
 if(!hit&&(!start||e.composedPath()[0]!==start.dialog))return
 e.stopImmediatePropagation()
 e.preventDefault()
 if(hit?.button&&start?.dialog===hit.dialog&&start.button===hit.button)hit.button.click()
},true)
window.addEventListener('dblclick',e=>{
 const hit=frameHit(e)
 if(!hit)return
 e.stopImmediatePropagation()
 e.preventDefault()
 if(!hit.edge&&!hit.button)windowAction('maximize')
},true)
const frameStyle=document.createElement('style')
frameStyle.textContent='.maximized .sizeEdge,:fullscreen .sizeEdge{display:none} @media(max-height:790px){body.v1 nav button,body.v1 nav button.plain{height:calc((100dvh - 132px)/11);min-height:37px}}'
frameStyle.textContent+=`
dialog:modal::backdrop{cursor:var(--frame-cursor,default);mask-image:linear-gradient(#0003 48px,#000 48px)}
#winButtons button.frameHover{background:var(--panel)}
#winButtons button.frameHover:last-child{background:#c42b1c;color:#fff}
`
document.head.append(frameStyle)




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

// Keep the original source ID separate from temporary recovered media.
function recoveryLabel(copy){
 if(!copy)return ''
 if(copy.offset>0){
  const t=Math.round(copy.offset*100)
  return 'Récupération partielle · début à '+Math.floor(t/6000)+':'+String(Math.floor(t/100)%60).padStart(2,'0')+','+String(t%100).padStart(2,'0')
 }
 return 'Copie récupérée · à vérifier'
}
function recoveryFailure(e){
 return /^(Installe FFprobe|Espace insuffisant|Récupération indisponible|Source modifiée)/.test(e?.message)?e.message:'Récupération impossible. Original conservé.'
}
