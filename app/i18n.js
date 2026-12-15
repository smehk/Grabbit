// Localize presentation only. Values used by encoders and saved settings remain stable.
(()=>{
 const names={fr:'Français',en:'English',es:'Español',de:'Deutsch',it:'Italiano',pt:'Português (Brasil)',zh:'简体中文',ja:'日本語',ko:'한국어',ar:'العربية',hi:'हिन्दी',ru:'Русский'}
 const known=k=>Object.hasOwn(names,k)
 const initial=read('locale','')
 const system=navigator.language.split('-')[0]
 let locale=known(initial)?initial:known(system)?system:'en'
 const original=new WeakMap()
 const tr=t=>locale==='fr'||!Object.hasOwn(catalog.en,t)?t:(catalog[locale][t]||catalog.en[t])
 function translate(raw){
  const key=raw.trim()
  if(!key||locale==='fr'||key.includes('\\'))return raw
  const part=t=>{
   if(Object.hasOwn(catalog.en,t))return tr(t)
   if(/^(?:Vidéo|Audio|Sans son) · /.test(t))return t.replace(/^[^·]+(?= ·)/,tr)
   if(t.includes(' · '))return t.split(' · ').map(part).join(' · ')
   if(/^\d+ sur \d+ en cours$/.test(t))return t.replace('sur',tr('sur')).replace('en cours',tr('en cours'))
   if(/^\d+ /.test(t))return t.replace(/^(\d+) (.+)$/,(_,n,k)=>n+' '+tr(k))
   return t.replace(/^(Retiré|Muet|Choisis le dossier du fichier|Utilise l’extension \.|Nom du fichier|Fichier)(?= |\d)/,tr).replace(/sans extension$/,tr)
  }
  return raw.replace(key,()=>part(key))
 }
 const attrs=['title','placeholder','aria-label','label']
 function apply(node,key,raw,set){
  if(!raw)return
  let records=original.get(node)
  if(!records)original.set(node,records={})
  const source=records[key]?.rendered===raw?records[key].source:raw
  const rendered=translate(source)
  records[key]={source,rendered}
  if(raw!==rendered)set(rendered)
 }
 function render(node){
  if(node.nodeType===3){
   const el=node.parentElement
   if(!el||!node.data.trim()||el.closest('script,style,[data-literal],.inspect b,.historyBody b,#list .path,textarea'))return
   if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.value=el.text
   apply(node,'text',node.data,v=>node.data=v)
  }else if(node.nodeType===1&&!node.matches('script,style,[data-literal]')){
   for(const attr of attrs)if(node.hasAttribute(attr))apply(node,attr,node.getAttribute(attr),v=>node.setAttribute(attr,v))
   if(!node.matches('svg:not(.bot),.robot,.appIcon'))for(const child of node.childNodes)render(child)
  }
 }
 window.originalLabel=node=>original.get(node)?.text?.source??node.textContent
 window.translate=translate
 const observer=new MutationObserver(list=>{
  for(const m of list){
   if(m.type==='childList'){for(const n of m.addedNodes)render(n)}
   else if(m.type==='attributes'){
    const el=m.target,k=m.attributeName
    apply(el,k,el.getAttribute(k),v=>el.setAttribute(k,v))
   }else render(m.target)
  }
 })
 observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attrs})
 function change(k,persist=true){
  if(!known(k))return
  locale=k
  document.documentElement.lang=k
  document.documentElement.dir=k==='ar'?'rtl':'ltr'
  if(persist)save('locale',k)
  document.querySelectorAll('[data-locale]').forEach(el=>el.value=k)
  render(document.body)
  window.dispatchEvent(new Event('localechanged'))
 }
 for(const key of ['alert','confirm','prompt']){
  const fn=window[key]
  window[key]=(message,...args)=>fn.call(window,translate(message),...args)
 }
 window.localeUI={names,initial,system,known,change,get current(){return locale}}
 change(locale,false)
})()
