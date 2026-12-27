const transfers=(()=>{
 const pref=$('[name=parallel]')
 const cap=()=>pref.value==='Tous'?Infinity:Number(pref.value)
 let jobs=[],limit=cap(),serial=0,dragged=null,undo=null,expanded=null,last=performance.now()
 const stateNames={run:'En cours',wait:'En attente',pause:'En pause',done:'Terminé',error:'Échec'}
 Object.assign(paths,{up:'M12 20V4m-6 6 6-6 6 6',lower:'M12 4v16m-6-6 6 6 6-6',retry:'M4 11a8 8 0 1 1 1 6M4 4v7h7',ok:'M4 12l5 5L20 6',plus:'M12 5v14M5 12h14'})
 const header=$('.qhead')
 header.className='queueTitle'
 header.innerHTML=i('list')+'<strong>File d’attente</strong><small id="total"></small>'
 header.insertAdjacentHTML('afterend','<div class="queueActions"><button id="group"></button><button id="cancelAll">'+i('close')+'Tout annuler</button></div>')
 rows.insertAdjacentHTML('beforebegin','<div class="queueStats"><small id="summary"></small><small id="speed"></small></div><div id="feedback" hidden><small role="status"></small><button>Annuler</button></div>')
 rows.insertAdjacentHTML('afterend',`<div class="simControls">
 <div><label>En parallèle <select id="slots"><option>1</option><option selected>2</option><option>3</option><option>4</option><option>Tous</option></select></label><button id="clearDone">Retirer les terminés</button></div></div>`)
 const slots=$('#slots'),all=$('#group'),feedback=$('#feedback')
 function make(j,n){return {...j,id:++serial,n,progress:0,state:'wait',speed:''}}
 function place(){
  const side=wide.matches&&(position.value==='side'||position.value==='auto'&&jobs.length>=3)
  document.body.classList.toggle('side',side)
  const parent=side?$('main'):article
  if(queue.parentNode!==parent)parent.append(queue)
 }
 position.onchange=()=>{save('position',position.value);place()}
 wide.onchange=place
 function schedule(){
  let count=0
  for(const j of jobs)if(j.state==='run'||j.state==='wait')j.state=++count<=limit?'run':'wait'
 }
 function button(label,icon,action){
  const b=document.createElement('button');b.type='button';b.title=label;b.setAttribute('aria-label',label);b.innerHTML=i(icon);b.onclick=action;return b
 }
 feedback.querySelector('button').textContent='Rétablir'
 function hideUndo(){feedback.hidden=true;undo=null}
 function remember(text){
  undo={jobs:jobs.slice(),limit};feedback.hidden=false;feedback.querySelector('small').textContent=text
 }
 feedback.querySelector('button').onclick=()=>{jobs=undo.jobs;setLimit(undo.limit);hideUndo();drawQueue()}
 function remove(j){
  remember('Fichier retiré');j.task?.cancel();jobs=jobs.filter(a=>a!==j);drawQueue()
 }
 function move(j,to){
  if(to<0||to>=jobs.length)return
  jobs.splice(jobs.indexOf(j),1);jobs.splice(to,0,j);drawQueue()
 }
 function act(j){
  if(j.state==='done')return native('reveal',{path:j.output})
  j.state=j.state==='run'?'pause':'wait'
  if(j.state==='wait'&&jobs.filter(a=>a.state==='run').length>=limit) {
   jobs.splice(jobs.indexOf(j),1);jobs.unshift(j)
  }
  drawQueue()
 }
 function item(j){
  const node=document.createElement('div')
  node.className='batchItem transfer';node.draggable=true
  node.innerHTML='<div class="itemHead"><button class="inspect" aria-expanded="false">'+i(j.format.startsWith('Audio')?'audio':'video')+'<span class="info"><b></b><small></small></span></button></div><div class="track" role="progressbar"><div></div></div><div class="itemStats"><span></span><small></small></div><div class="extra" hidden><small></small><div></div></div>'
  const get=s=>node.querySelector(s)
  get('b').textContent=j.title
  get('.info small').textContent=j.site+' · '+j.mode
  get('.inspect').title='Détails et ordre · '+j.title
  get('.inspect').onclick=e=>{
   expanded=expanded===j?null:j
   drawQueue()
   if(expanded===j&&e.detail)window.grabbitPanel?.(get('.extra'),0,-5)
  }
  get('.track').setAttribute('aria-label',j.title)
  const main=button('Pause','pause',()=>act(j))
  get('.itemHead').append(main,button('Retirer','close',()=>remove(j)))
  get('.extra small').textContent=(j.url?j.url+'\n':'')+'Destination · '+j.path
  const up=button('Monter','up',()=>move(j,jobs.indexOf(j)-1))
  const down=button('Descendre','lower',()=>move(j,jobs.indexOf(j)+1))
  get('.extra div').append(up,down)
  node.ondragstart=e=>{dragged=j;e.dataTransfer.setData('text/plain',j.title);e.dataTransfer.effectAllowed='move'}
  node.ondragover=e=>{if(dragged){e.preventDefault();node.classList.add('target')}}
  node.ondragleave=()=>node.classList.remove('target')
  node.ondrop=e=>{e.preventDefault();node.classList.remove('target');if(dragged)move(dragged,jobs.indexOf(j));dragged=null}
  node.ondragend=()=>{dragged=null;rows.querySelectorAll('.target').forEach(x=>x.classList.remove('target'))}
  return {node,get,main,up,down}
 }
 function meters(only){

  for(const j of only?[only]:jobs){
   const {get}=j.ui
   const signature=JSON.stringify([j.state,j.progress,j.speed,j.title,j.message,j.output,j.path])
   if(j.ui.previous===signature)continue
   j.ui.previous=signature
   const percent=Math.min(100,Math.floor(j.progress*100)),active=j.state==='run'

   get('.track div').style.transform='scaleX('+Math.max(0,Math.min(1,j.progress))+')'
   get('.track').setAttribute('aria-valuenow',percent)
   get('.itemStats span').textContent=active?percent+' %':stateNames[j.state]+(j.progress>0&&j.progress<1?' · '+percent+' %':'')
   get('b').textContent=j.title
   get('.itemStats small').textContent=active?j.speed:''
   get('.extra small').textContent=j.message||j.output||j.path
  }
  
 }
 let pendingOutcome=null,redrawTimer
 function scheduleRedraw(){
  if(!redrawTimer)redrawTimer=setTimeout(()=>{redrawTimer=null;drawQueue()},8)
 }
 function drawQueue(){
  schedule();place()
  queue.hidden=!jobs.length&&feedback.hidden
  document.body.classList.toggle('closed',queue.hidden)
  for(const j of jobs){
   if(j.state!=='run'){if(['pause','wait'].includes(j.state))j.task?.cancel();continue}
   if(j.task)continue
   const {url,format,path,pref,quality,detail,name,playlist}=j
   j.message='';j.speed='Analyse…'
   const task=j.task=native('run',{url,format,path,pref,quality,detail,name,playlist},event=>{
    if(event.media)window.studio?.remember(event.media)
    if(event.title)j.title=event.title
    if(event.progress!=null){j.progress=event.progress;j.speed=event.speed||''}
    if(j.ui)meters(j)
   })
   task.then(file=>{if(!jobs.includes(j))return;j.output=file;j.progress=1;j.state='done';historyAdd(file);window.alerts?.send(0,'Téléchargement terminé · '+j.title,false,file);pendingOutcome??='success'},
   e=>{if(!jobs.includes(j)||e.message==='Annulé')return;j.message=e.message;window.alerts?.send(0,j.title+' · '+j.message,true);j.state='error';expanded=j;pendingOutcome='error'})
   .finally(()=>{j.task=null;if(jobs.includes(j))scheduleRedraw()})
  }
  const active=jobs.filter(j=>j.state==='run').length,done=jobs.filter(j=>j.state==='done').length
  const settled=!jobs.some(j=>j.task||['run','wait','pause'].includes(j.state))
  transferReaction(active>0,settled?pendingOutcome:null)
  if(settled)pendingOutcome=null
  $('#total').textContent=jobs.length
  $('#summary').textContent=active+' en cours · '+done+' terminé'+(done>1?'s':'')
  $('#clearDone').disabled=!done
  all.innerHTML=active?i('pause')+'Tout mettre en pause':i('play')+'Tout reprendre'
  $('#cancelAll').disabled=done===jobs.length
  all.disabled=!jobs.some(j=>!['done','error'].includes(j.state))
  const scroll=rows.scrollTop,focus=document.activeElement
  const nodes=jobs.map((j,n)=>{
   j.ui??=item(j)
   const {node,get,main,up,down}=j.ui
   if(node.dataset.state!==j.state){
   node.dataset.state=j.state
   const [label,icon]={run:['Pause','pause'],pause:['Reprendre','play'],wait:['Prioriser','play'],done:['Afficher dans le dossier','folder'],error:['Réessayer','retry']}[j.state]
   main.title=label;main.setAttribute('aria-label',label);main.innerHTML=i(icon)
   if(j.state==='done')window.grabbitFeedback?.(main.querySelector('svg'))
   }
   get('.extra').hidden=expanded!==j;get('.inspect').setAttribute('aria-expanded',expanded===j)
   up.disabled=n===0;down.disabled=n===jobs.length-1
   return node
  })
  if(rows.children.length!==nodes.length||nodes.some((node,n)=>rows.children[n]!==node))rows.replaceChildren(...nodes)
  if(!jobs.length)rows.innerHTML='<p>File vide</p><small>Colle tes liens pour commencer.</small>'
  rows.scrollTop=scroll
  if(rows.contains(focus))focus.focus({preventScroll:true})
  meters()
 }
 all.onclick=()=>{
  const pause=jobs.some(j=>j.state==='run')
  for(const j of jobs)if(!['done','error'].includes(j.state))j.state=pause?'pause':'wait'
  drawQueue()
 }
 $('#clearDone').onclick=()=>{remember('Fichiers terminés retirés');jobs=jobs.filter(j=>j.state!=='done');drawQueue()}
 $('#cancelAll').onclick=()=>{
  const completed=jobs.filter(j=>j.state==='done')
  const count=jobs.length-completed.length
  remember(count===1?'1 transfert annulé':count+' transferts annulés')
  for(const j of jobs)j.task?.cancel();jobs=completed;expanded=null;pendingOutcome=null;$('#batchStatus').textContent='';drawQueue()
 }

 slots.onchange=()=>{setLimit(slots.value==='Tous'?Infinity:Number(slots.value));drawQueue()}
 function setLimit(n){
  limit=n
  const value=n===Infinity?'Tous':String(n)
  if(!Array.from(slots.options).some(o=>o.value===value))slots.add(new Option(value))
  slots.value=value
 }
 pref.addEventListener('change',()=>{setLimit(cap());drawQueue()})
 setLimit(cap());drawQueue()
 return {hasWork:()=>jobs.some(j=>['run','wait','pause'].includes(j.state)),add(batch){
  hideUndo()
  const previous=jobs.length
  batch.forEach((j,n)=>jobs.push(make({...j,title:'Fichier '+(previous+n+1),site:new URL(j.url).hostname},n)))
  queue.hidden=false;document.body.classList.remove('closed');drawQueue()
  rows.scrollTop=jobs[previous].ui.node.offsetTop-rows.firstElementChild.offsetTop
  return jobs.slice(previous).filter(j=>j.state==='run').length
 }}
})()
