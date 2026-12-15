(()=>{
const area=document.createElement('textarea'),go=$('.bar .right'),status=document.createElement('output')
area.rows=1;area.placeholder=input.placeholder;area.setAttribute('aria-label','Liens du lot')
const detect=input.oninput
input.replaceWith(area);input=area
status.id='batchStatus';$('.bar').after($('#note'),status)
const links=()=>area.value.split(/\s+/).filter(t=>{try{return /^https?:\/\//i.test(t)&&!!new URL(t).hostname}catch{return false}})
const overrides=new Map()
const playlist=document.createElement('label')
playlist.innerHTML='<input type="checkbox"> Inclure les playlists'
playlist.className='playlist'
$('.bar').after(playlist)
window.addEventListener('focus',async()=>{
 if(!read('preferences',{}).clipboard||area.value||!$('#tools').hidden||$('dialog[open]'))return
 try{const t=await navigator.clipboard.readText();if(/^https?:\/\/\S+$/i.test(t)){area.value=t;area.oninput()}}catch{}
})
status.insertAdjacentHTML('beforebegin','<button id="adjust" class="right" hidden>Personnaliser le lot</button><dialog id="individual"><h3>Formats par lien</h3><div></div><form method="dialog"><button>Terminé</button></form></dialog>')
$('#adjust').onclick=()=>{
 const panel=$('#individual div');panel.replaceChildren()
 links().forEach((url,j)=>{
 const row=document.createElement('div'),name=document.createElement('small'),fmt=$('#format').cloneNode(true),quality=$('#videoQuality').cloneNode(true)
 quality.removeAttribute('id');fmt.removeAttribute('id');fmt.prepend(new Option('Format du lot',''));fmt.value=overrides.get(j)?.fmt||''
 quality.prepend(new Option('Qualité du lot',''));quality.value=overrides.get(j)?.quality||''
 name.textContent=(j+1)+'. '+url;row.className='batchItem'
 function update(){quality.hidden=(fmt.value||$('#format').value).startsWith('Audio-');overrides.set(j,{fmt:fmt.value,quality:quality.value})}
 fmt.onchange=quality.onchange=update;update();row.append(name,fmt,quality);panel.append(row)
 });$('#individual').showModal()
}
function describe(){
 const n=links().length
 $('#adjust').hidden=n<2
 status.textContent=n>1?n+' liens · '+($('[name=oneFolder]').checked?'un dossier commun':'dossiers individuels'):''
}
$('#settings').addEventListener('close',describe)
area.oninput=()=>{overrides.clear();describe()
 detect();let n=links().length
 area.rows=Math.min(4,Math.max(1,area.value.split('\n').length))
 go.innerHTML=i('down')+(n>1?'Grab ('+n+')':'Grab')
 status.textContent=n>1?n+' liens · '+($('[name=oneFolder]').checked?'un dossier commun':'dossiers individuels'):''
}
area.ondragover=e=>e.preventDefault()
area.ondrop=e=>{e.preventDefault();area.value=e.dataTransfer.getData('text/plain');area.oninput()}
go.onclick=async()=>{
 const batch=links()
 if(!batch.length||batch.length!==area.value.trim().split(/\s+/).length){status.textContent='Indique un lien HTTP ou HTTPS valide par ligne.';return}
 const common=$('[name=oneFolder]').checked,count=$('[name=parallel]').value
 const mode=$('#format').value,selection=selected
 let path=selection==='once'?temp:selection==='ask'?'':selection
 const pending=[],pref=read('preferences',{})
 if(pref.duplicate&&new Set(batch).size!==batch.length&&!confirm('Des liens sont répétés. Continuer ?'))return
 go.disabled=true
 try{
 for(let j=0;j<batch.length;j++){
 if(!path||(!common&&j>0)){
 status.textContent=common?'Choisis le dossier du lot.':'Choisis le dossier du fichier '+(j+1)+'.'
 path=await native('folder')
 if(!path)throw new DOMException('Annulé','AbortError')
 }
 const custom=overrides.get(j),format=custom?.fmt||mode
 const quality=custom?.quality||$('#videoQuality').value
 const detail=format.startsWith('Audio-')?(format===mode?$('#audioQuality').value:''):quality
 const name=pref.naming==='Manuel'?prompt('Nom du fichier '+(j+1)+' sans extension'):''
 if(name===null)throw new DOMException('Annulé','AbortError')
 pending.push({url:batch[j],name,pref,format,quality,detail,playlist:playlist.firstElementChild.checked,mode:format.replace('-',' · ')+(detail?' · '+detail:''),path})
 }
 const launched=transfers.add(pending)
 area.value='';area.oninput()
 status.textContent=launched+' sur '+pending.length+' en cours'+(common?' · '+path:'')
 if(selection==='once'){selected=def;temp='';refresh()}
 }catch(e){status.textContent=e.name==='AbortError'?'Lot annulé. Liens conservés.':'Sélection indisponible.'}
 finally{go.disabled=false}
}
})()








