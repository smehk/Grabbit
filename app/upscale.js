// Shared by the model selector and Settings > Modules.
window.upControls=(()=>{
 const builtin=[
  ['upscayl-standard','Standard','Pour les paysages et les photos de voyage aux détails variés.'],
  ['upscayl-lite','Lite','Pour traiter rapidement un lot de photos du quotidien.'],
  ['digital-art','Digital Art','Pour les dessins, les mangas et les aplats de couleur.'],
  ['high-fidelity','High Fidelity','Pour les portraits et les textures aux nuances délicates.'],
  ['remacri','Remacri','Pour les photos animalières riches en poils ou en plumes.'],
  ['ultramix-balanced','Ultramix Balanced','Pour les captures de jeux mêlant textures et contours nets.'],
  ['ultrasharp','Ultrasharp','Pour les bâtiments et les objets aux lignes bien définies.']
 ].map(([key,name,desc],tile)=>({id:key+'-4x',name,desc,tile}))
 builtin.unshift({id:'auto',name:'Auto',desc:'Choisit un modèle pour chaque image selon les visages et les détails.',tile:8})
 const modelName=id=>builtin.find(m=>m.id===id)?.name
 const factor=u=>u.double?u.scale**2:u.scale
 let extras=[],version=0
 const list=()=>[...builtin,...extras.map(m=>({...m,tile:7,...read('up-'+m.id,{})}))]
 const node=(tag,cls,text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e}
 function card(b,m){
  const image=node('span','upTile'),caption=node('span','upCaption')
  image.style.backgroundPosition=(m.tile%4)*100/3+'% '+Math.floor(m.tile/4)*100+'%'
  const examples=[['alpine'],['beach','road','dog'],[],['portrait'],[],[],['architecture'],[],['portrait','alpine','architecture','dog']][m.tile]
  if(examples.length)image.classList.add('upPhoto')
  if(examples.length>1)image.classList.add(m.tile===8?'upMosaic':'upStack')
  for(const file of examples){
   const thumb=document.createElement('img');thumb.src='example-'+file+'.jpg';thumb.alt='';image.append(thumb)
  }
  if(m.image?.startsWith('data:image/jpeg;base64,')){
   const thumb=document.createElement('img');thumb.src=m.image;thumb.alt='';image.append(thumb)
  }
  const name=node('b','',m.name);name.dataset.literal=''
  const desc=node('small','',m.desc||'Modèle personnalisé · adapte le conseil dans Réglages.')
  if(m.tile===7)desc.dataset.literal=''
  caption.append(name,desc);b.replaceChildren(image,caption)
 }
 function changed(){
  version++
  window.dispatchEvent(new Event('upscalemodels'))
 }
 function settings(parent){
  const area=node('div','block upLibrary'),rows=node('div','upExtras'),notice=node('p','hint')
  const add=node('button','','Importer un modèle')
  area.append(node('h3','','Modèles Upscale'),node('p','hint','Modèles NCNN ×4 de confiance uniquement. Sélectionne le .param avec son .bin dans le même dossier.'),rows,add,notice)
  parent.append(area)
  function refresh(){
   rows.replaceChildren()
   for(const model of list().slice(builtin.length)){
    const wrap=node('div','upEntry'),cardEl=node('div','upCard')
    const remove=node('button','','Retirer'),pic=node('button','','Image…'),file=document.createElement('input')
    file.type='file';file.accept='image/jpeg,image/png,image/webp';file.hidden=true
    const input=document.createElement('input')
    input.type='text';input.maxLength=140;input.placeholder='Conseil d’utilisation';input.value=model.desc||''
    const update=()=>{
     try{save('up-'+model.id,{desc:input.value,image:model.image});model.desc=input.value;card(cardEl,model);changed()}
     catch{notice.textContent='Impossible de mémoriser ce modèle.'}
    }
    input.onchange=update;pic.onclick=()=>file.click()
    file.onchange=async()=>{
     if(!file.files.length)return
     try{
      const bitmap=await createImageBitmap(file.files[0],{resizeWidth:144,resizeQuality:'high'})
      const c=document.createElement('canvas');c.width=c.height=128
      const k=128/Math.min(bitmap.width,bitmap.height)
      c.getContext('2d').drawImage(bitmap,(128-bitmap.width*k)/2,(128-bitmap.height*k)/2,bitmap.width*k,bitmap.height*k)
      model.image=c.toDataURL('image/jpeg',.88);bitmap.close();update()
     }catch{notice.textContent='Image illisible.'}
    }
    remove.onclick=async()=>{
     if(!confirm('Retirer la copie de ce modèle de Grabbit ?'))return
     if(await manage('upRemove',model.id))save('up-'+model.id,{})
    }
    card(cardEl,model);wrap.append(cardEl,input,pic,remove,file);rows.append(wrap)
   }
  }
  async function manage(action,model){
   const id=++version
   add.disabled=true;notice.textContent=''
   try{
    const data=await native('session',{action,model})
    if(id===version&&Array.isArray(data)){extras=data;refresh();changed();return true}
   }catch(e){notice.textContent=e.message}
   finally{add.disabled=false}
  }
  add.onclick=()=>manage('upImport')
  if(window.ipc)manage('upModels')
 }
 const slider=(cls,title,val,min=0)=>'<label class="upTune">'+title+'<output data-literal></output><input type="range" class="'+cls+'" min="'+min+'" max="100" value="'+val+'"></label>'
 const fields=`<select hidden class="upModel" aria-label="Modèle Upscale" data-literal></select>
 <button type="button" class="upCard upCurrent" aria-label="Modèle Upscale" aria-haspopup="dialog"></button>
 <div class="upMagnify"><label for="upFactor">Échelle</label><select id="upFactor" class="upScale" data-literal><option value="2">×2</option><option value="3">×3</option><option value="4">×4</option></select><label class="tick" title="Applique le modèle deux fois"><input class="upDouble" type="checkbox">Double Upscale</label><small class="upLimit" hidden>Réduis l’échelle ou désactive Double Upscale.</small></div>
 <label>Format<select class="upFormat"><option value="png">PNG</option><option value="jpg">JPEG</option><option value="webp">WebP</option><option value="avif">AVIF</option></select></label>
 `+slider('upQuality','Qualité',92,1)+`<details class="upAdvanced"><summary>Options avancées</summary>`+slider('upSharp','Netteté',0)+slider('upNoise','Réduction du bruit',0)+`
 <label class="tick"><input class="upFace" type="checkbox">Restauration des visages</label>
 <label class="tick"><input class="upAlpha" type="checkbox" checked>Conserver la transparence</label>
 <small class="upAlphaHint">Transparence disponible en PNG et WebP.</small>
 </details><small class="upDims" data-literal></small>`
 const suggestions=new WeakMap()
 async function suggest(root,dialog){
  const image=root.querySelector('.upOriginal img, .upCompare img[alt=""]')
  if(!image)return
  let id='upscayl-lite-4x'
  if(!root.upBatch){
   try{
    if(!image.naturalWidth)await image.decode()
    if(!dialog.open||!image.naturalWidth)return
    if(!suggestions.has(image)){
     const canvas=document.createElement('canvas')
     const k=Math.min(1,256/Math.max(image.naturalWidth,image.naturalHeight))
     const width=canvas.width=Math.max(4,Math.ceil(image.naturalWidth*k/4)*4)
     const height=canvas.height=Math.max(4,Math.round(image.naturalHeight*k))
     const ctx=canvas.getContext('2d')
     ctx.drawImage(image,0,0,width,height)
     const rgba=ctx.getImageData(0,0,width,height).data
     const gray=new Array(width*height)
     for(let i=0,j=0;i<rgba.length;i+=4,j++)gray[j]=(77*rgba[i]+150*rgba[i+1]+29*rgba[i+2])>>8
     suggestions.set(image,native('session',{action:'upRecommend',width,height,gray}))
    }
    id=await suggestions.get(image)
   }catch{suggestions.delete(image);return}
  }
  if(!dialog.open||image!==root.querySelector('.upOriginal img, .upCompare img[alt=""]'))return
  const target=[...dialog.querySelectorAll('.upCard')].find(b=>b.dataset.model===id)
  if(!target)return
  const name=target.querySelector('.upCaption b')
  const line=node('span','upName')
  name.replaceWith(line)
  line.append(name,node('span','upSuggested','Recommandé'))
 }
 function models(root){
  const sel=root.querySelector('.upModel'),current=root.querySelector('.upCurrent')
  const old=sel.value
  sel.replaceChildren(...list().map(m=>new Option(m.name,m.id)))
  if(list().some(m=>m.id===old))sel.value=old
  card(current,list().find(m=>m.id===sel.value))
  current.onclick=()=>{
   const d=node('dialog','upMenu'),header=node('div','upHeader'),close=node('button','','×')
   d.setAttribute('aria-labelledby','upModelHeading')
   close.setAttribute('aria-label','Fermer');close.onclick=()=>d.close()
   d.onclick=e=>{
    if(e.target!==d)return
    const r=d.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()
   }
   header.append(node('h3','','Modèle Upscale'),close);d.append(header)
   header.firstChild.id='upModelHeading'
   for(const m of list()){
    const b=node('button','upCard')
    b.dataset.model=m.id
    b.setAttribute('aria-pressed',String(sel.value===m.id))
    card(b,m);b.onclick=()=>{
     d.close()
     if(sel.value===m.id)return
     sel.value=m.id
     for(const type of ['input','change'])sel.dispatchEvent(new Event(type,{bubbles:true}))
    }
    d.append(b)
   }
   document.body.append(d);d.onclose=()=>d.remove();d.showModal()
   d.querySelector('[aria-pressed=true]')?.focus()
   suggest(root,d)
  }
 }
 function values(root){
  const q=key=>root.querySelector('.up'+key)
  return {action:'render',ext:q('Format').value,upscale:{scale:+q('Scale').value,double:q('Double').checked,model:q('Model').value,quality:+q('Quality').value,noise:+q('Noise').value,sharp:+q('Sharp').value,face:q('Face').checked,alpha:q('Alpha').checked}}
 }
 function update(root,media,count,position=1){
  const q=key=>root.querySelector('.up'+key)
  const {ext,upscale:u}=values(root)
  const choice=list().find(m=>m.id===u.model)||builtin[0]
  if(q('Current').dataset.model!==choice.id){
   card(q('Current'),choice);q('Current').dataset.model=choice.id
  }
  const w=media?.naturalWidth,h=media?.naturalHeight
  for(const option of q('Scale').options){
   const total=factor({...u,scale:+option.value})
   const label=(u.double?'×'+option.value+' → ':'')+'×'+total+(w?' · '+w*total+' × '+h*total:'')
   if(option.text!==label)option.text=label
  }
  q('Quality').parentElement.hidden=ext==='png'
  const alpha=['png','webp'].includes(ext)
  q('Alpha').parentElement.hidden=!alpha;q('AlphaHint').hidden=alpha
  for(const e of root.querySelectorAll('.upTune'))e.querySelector('output').textContent=e.querySelector('input').value+' %'
  const total=factor(u)
  const limited=!!(u.double&&w&&count===1&&(Math.max(w,h)*total>16383||w*h*total*total>64e6))
  q('Limit').hidden=!limited
  const run=root.querySelector('.prepare')
  run.disabled=limited||root.classList.contains('processing')
  run.textContent='Upscale'+(count>1?' ('+count+')':'')+' · '+ext.toUpperCase()
  if(!w){q('Dims').textContent='';return}
  const mp=w*h/1e6,px=mp*total*total
  const rate=read('upTiming',{})[u.model]|| (choice.tile===1 ? .38 : 1.8)
  const sec=Math.max(1,Math.round(1+rate*mp*(u.double?1+u.scale*u.scale:1)+(ext==='avif' ? .7*px : 0)+(u.face?1:0)))
  const bytes=px*({png:2.1,jpg:.45,webp:.31,avif:.22}[ext])*(ext==='png'?1:Math.pow(u.quality/90,2))
  q('Dims').textContent=(count>1?position+' / '+count+' · ':'')+w+' × '+h+' → '+w*total+' × '+h*total+' px\n≈ '+(sec<60?sec+' s':Math.ceil(sec/60)+' min')+'  ·  ≈ '+(bytes<.1?Math.max(1,Math.round(bytes*1000))+' Ko':bytes.toFixed(1)+' Mo')
 }
 function clock(model,sec,mp){
  if(!mp||mp<.25)return
  const rates=read('upTiming',{})
  rates[model]=Math.min(200,Math.max(.05,(sec-1)/mp))
  save('upTiming',rates)
 }
 function zoom(frame,images){
  let z=1,x=0,y=0
  const reset=node('button','upReset','100 %')
  reset.type='button';reset.hidden=true;reset.title='Réinitialiser le zoom'
  frame.append(reset)
  function apply(){
   for(const img of images){
    img.style.transformOrigin='0 0'
    img.style.transform='translate('+x+'%,'+y+'%) scale('+z+')'
   }
   frame.style.setProperty('--zoom',z)
   frame.style.setProperty('--dx',x+'%')
   reset.hidden=z===1
   reset.textContent=Math.round(z*100)+' % ↺'
  }
  frame.addEventListener('wheel',e=>{
   if(!e.deltaY||e.ctrlKey)return
   e.preventDefault()
   const r=frame.getBoundingClientRect(),prev=z
   z=Math.max(1,Math.min(12,z*(e.deltaY<0?1.2:1/1.2)))
   if(z<1.001)z=1
   const clamp=(p,t)=>Math.max((1-z)*100,Math.min(0,t-(t-p)*z/prev))
   x=clamp(x,100*(e.clientX-r.left)/r.width)
   y=clamp(y,100*(e.clientY-r.top)/r.height)
   apply()
  },{passive:false})
  reset.onclick=()=>{z=1;x=0;y=0;apply()}
 }
 function filmstrip(onPick){
  const strip=node('div','upStrip'),tools=node('div','upViews'),track=node('div','upTrack')
  const control=(label,path,run)=>{
   const b=node('button','')
   b.type='button';b.title=label;b.setAttribute('aria-label',label)
   b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>'
   b.onclick=run
   return b
  }
  const grid=control('Galerie','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',()=>mode(false))
  const list=control('Liste','M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',()=>mode(true))
  const prev=control('Précédent','m15 6-6 6 6 6',()=>pick(current-1))
  const next=control('Suivant','m9 6 6 6-6 6',()=>pick(current+1))
  strip.hidden=true;tools.append(grid,list);strip.append(tools,prev,track,next)
  let current=-1
  const observer=new IntersectionObserver(entries=>{
   for(const {target,isIntersecting} of entries){
    if(target.parentNode!==track)continue
    const img=target.firstChild
    if(isIntersecting)img.src=target.file.url
    else img.removeAttribute('src')
   }
  },{root:track,rootMargin:'60px 110px'})
  function mode(vertical){
   strip.classList.toggle('upList',vertical)
   grid.setAttribute('aria-pressed',String(!vertical));list.setAttribute('aria-pressed',String(vertical))
   reveal()
  }
  function reveal(){
   const b=track.children[current]
   if(!b)return
   const a=b.getBoundingClientRect(),r=track.getBoundingClientRect()
   if(a.left<r.left||a.right>r.right)track.scrollLeft+=(a.left+a.right-r.left-r.right)/2
   if(a.top<r.top||a.bottom>r.bottom)track.scrollTop+=(a.top+a.bottom-r.top-r.bottom)/2
  }
  function pick(n,notify=true){
   const b=track.children[n]
   if(!b||n===current)return
   const old=track.children[current]
   if(old){old.removeAttribute('aria-current');old.tabIndex=-1}
   current=n;b.tabIndex=0;b.setAttribute('aria-current','true')
   prev.disabled=n===0;next.disabled=n===track.childElementCount-1
   reveal()
   if(notify)onPick(n)
  }
  track.onkeydown=e=>{
   const delta={ArrowLeft:-1,ArrowRight:1,ArrowDown:1,ArrowUp:-1,Home:-current,End:track.childElementCount-current-1}[e.key]
   if(delta===undefined||e.altKey||e.ctrlKey||e.metaKey)return
   e.preventDefault();e.stopPropagation()
   pick(current+delta);track.children[current]?.focus({preventScroll:true})
  }
  track.addEventListener('wheel',e=>{
   if(strip.classList.contains('upList')||e.ctrlKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY)||track.scrollWidth<=track.clientWidth)return
   e.preventDefault()
   track.scrollLeft+=(document.dir==='rtl'?-1:1)*e.deltaY*(e.deltaMode?30:1)
  },{passive:false})
  function show(items,selected=0){
   observer.disconnect();track.replaceChildren();current=-1
   strip.hidden=items.length<2
   if(strip.hidden)return
   const group=document.createDocumentFragment()
   items.forEach((file,n)=>{
    const b=node('button','upThumb'),img=node('img',''),name=node('span','',file.name)
    b.type='button';b.tabIndex=-1;b.title=file.name;b.dataset.literal='';b.file=file
    b.setAttribute('aria-label',(n+1)+' / '+items.length+' · '+file.name)
    img.alt='';img.decoding='async'
    img.onerror=()=>{if(img.hasAttribute('src'))b.classList.add('upBroken')}
    img.onload=()=>b.classList.remove('upBroken')
    b.append(img,name);b.onclick=()=>pick(n);group.append(b);observer.observe(b)
   })
   track.append(group);track.scrollLeft=track.scrollTop=0;pick(selected,false)
  }
  mode(false)
  return {strip,show,reveal}
 }
 function destination(panel){
  const line=node('label','upWhere','Destination'),dest=node('select','upDest')
  line.append(dest);panel.querySelector('form').before(line)
  let once=''
  const refresh=()=>{
   const keep=dest.value
   dest.replaceChildren(new Option('Toujours demander','ask'),new Option('Dossier de l’image','source'))
   for(const f of read('fav',[]))dest.add(new Option(f.name,f.path))
   if(once)dest.add(new Option(once.split(/[\\/]/).pop(),once))
   dest.add(new Option('Parcourir…','browse'))
   if([...dest.options].some(o=>o.value===keep))dest.value=keep
   dest.title=dest.selectedOptions[0].text
   dest.dataset.prev=dest.value
  }
  dest.onchange=async()=>{
   if(dest.value==='browse'){
    dest.value=dest.dataset.prev||'ask'
    const dir=await native('folder')
    if(dir){once=dir;refresh();dest.value=once}
   }
   dest.dataset.prev=dest.value;dest.title=dest.value
  }
  refresh();document.querySelector('#folders').addEventListener('close',refresh)
 }
 return {settings,fields,models,values,update,clock,zoom,destination,modelName,factor,filmstrip}
})()
