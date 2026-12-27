
let v=+(new URLSearchParams(location.search).get('v'))||1,compare=!location.search,nameApp='Grabbit',empty=false
const paths={down:'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',link:'M9 14l6-6M7 10l-3 3a5 5 0 0 0 7 7l3-3m-4-10 3-3a5 5 0 0 1 7 7l-3 3',folder:'M2 6q0-2 2-2h6l2 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z',sliders:'M3 6h5m4 0h9M3 17h10m4 0h4M8 3v6m8 5v6',video:'M3 5h18v14H3zM10 9l5 3-5 3z',audio:'M9 17V6l11-3v12M9 17a3 3 0 1 1-3-3h3m11 1a3 3 0 1 1-3-3h3',paste:'M8 5H4v17h16V5h-4M8 3h8v5H8z',pause:'M9 6v12m6-12v12',close:'M6 6l12 12M18 6 6 18',clock:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l3 2',list:'M3 6h1m4 0h13M3 12h1m4 0h13M3 18h1m4 0h13',bolt:'M14 2 4 14h7l-1 8 10-12h-7z',mark:'M3 4l9 9 9-9M3 12l9 9 9-9',play:'M7 4v16l12-8z',minus:'M5 12h14',square:'M6 6h12v12H6z'}
function i(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k=='mark'?3:1.7)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'}
function btn(k,t='',c='plain'){return '<button class="'+c+'">'+i(k)+t+'</button>'}
// Dessin du robot assis. Les deux côtés partagent le même motif en miroir.
function seatedBody(){
 const palette={d:'#232333',s:'#363748',m:'#4b4d60',a:'#73768a',b:'#999bac',c:'#ccccd8'}
 const parts={}
 function pixels(rows,x,y,u,part){
  rows.split('\n').forEach((line,j)=>[...line].forEach((c,i)=>{
   if(!palette[c])return
   const id=part(i,j)
   parts[id]=(parts[id]||'')+'<rect x="'+(x+i*u)+'" y="'+(y+j*u)+'" width="'+u+'" height="'+u+'" fill="'+palette[c]+'"/>'
  }))
 }
 // Une seule silhouette continue pour éviter une couture pendant la respiration.
 const torso='<g class="torso">'+
  '<path fill="#363748" d="M19 31h6v1h-6z"/>'+
  '<path fill="#999bac" d="M17 32h10v1h2v4H15v-4h2z"/>'+
  '<path fill="#73768a" d="M18 32h8v1h1v5H17v-5h1z"/>'+
  '<path fill="#4b4d60" d="M18 33h8v2h1v4H17v-4h1z"/>'+
  '<path fill="#232333" d="M18 39h8v2h-8z"/></g>'
 pixels(`...........
...........
........bba
.......cba.
.......bam.
.......amm.
.......sam.
.....bbbds.
...bcbaabs.
...badddds.
...badmmds.
...badmmdss
...maddddm.
....maaaam.
.....ssss..`,7,31,1,(i,j)=>j>=7&&i<11?(i===10&&j<9?'leg':i===9&&j===7?'knee':'shoe'):'shoulder')
 pixels(`..bbbbbs..........
..bbaaams.........
..baaaams.........
..aaaamms.........
..saaammms........
...smaabbbs.......
....smbbbaas......
.....sbaaamms.....
......saaammsssss.
.......smmmsbbbbbs
........sssbccbbbs
.........sbbaaaaas
.........sbaaaaaas
.........saaaaamms
.........sammmmmms
..........smmmmms.
...........sssss..`,13,35,.5,(i,j)=>j<5||j===5&&i<6?'arm':'elbow')
 function side(suffix){
  function layer(id,origin,inner=''){
   const paths=parts[id]||''
   return '<g class="'+id+suffix+'" style="transform-origin:'+origin+'">'+paths+inner+'</g>'
  }
  return layer('shoulder','15px 35px')+
   layer('leg','18px 38px',layer('knee','17px 39px',layer('shoe','16px 40px')))+
   layer('arm','15px 35px',layer('elbow','16px 38px'))
 }
 return '<path fill="#363748" d="M19 27h6v6h-6z"/>'+torso+side('L')+'<g transform="translate(44 0) scale(-1 1)">'+side('R')+'</g>'
}
const bot=`<svg class="bot" viewBox="0 0 44 48" shape-rendering="crispEdges"><g class="robot">${seatedBody()}
<g class="breath"><g class="skull"><g><path fill="#363748" d="M5 14h34v11H5z"/><path fill="#747687" d="M4 16h2v7H4zm34 0h2v7h-2z"/>
<g class="antenna"><path fill="#737589" d="M21 3h2v6h-2z"/><path fill="#ff514a" d="M20 1h4v3h-4z"/></g>
<path fill="#999bac" d="M12 7h20v1h3v2h2v17h-2v2h-3v2H12v-2H9v-2H7V10h2V8h3z"/>
<path fill="#4b4d60" d="M11 9h22v1h3v17h-2v2H10v-2H8V11h3z"/>
<path fill="#73768a" d="M11 9h22v2H11z"/>
</g><g class="visor"><g><path fill="#252635" d="M11 11h22v2h2v13h-2v2H11v-2H9V13h2z"/>
<path fill="#06060b" d="M13 12h18v1h2v2h1v9h-2v2H12v-2h-2v-9h1v-2h2z"/>
<path fill="#ccccd8" d="M13 8h9v1h-9zM9 11h1v4H9z"/>
</g><g class="eyes"><path fill="#741c27" d="M14 16h6v8h-6zm10 0h6v8h-6z"/><path fill="#ff433e" d="M15 17h4v6h-4zm10 0h4v6h-4z"/><path fill="#ffaaa0" d="M16 17h2v4h-2zm10 0h2v4h-2z"/>
</g>
<g class="face grin">
 <path fill="#741c27" d="M13 22v-5h2v-2h5v2h1v5h-3v-2h-1v2zm10 0v-5h1v-2h5v2h2v5h-4v-2h-1v2z"/>
 <path fill="#ff433e" d="M14 21v-3h2v-2h3v2h2v3h-2v-2h-3v2zm9 0v-3h2v-2h3v2h2v3h-2v-2h-3v2z"/>
 <path fill="#ffaaa0" d="M16 16h2v2h-2zm9 0h2v2h-2zM15 18h1v1h-1zm9 0h1v1h-1z"/>
 <path fill="#b92e38" d="M13 23h4v1h-4zm14 0h4v1h-4z"/>
</g>
<path class="face cross" stroke="#ff4747" stroke-width="3" d="M18 15l8 8m0-8-8 8"/>
<g class="face shut"><path fill="#741c27" d="M14 19h7v3h-7zm10 0h7v3h-7z"/><path fill="#ff433e" d="M15 20h5v1h-5zm10 0h5v1h-5z"/><path fill="#ffaaa0" d="M16 20h2v1h-2zm10 0h2v1h-2z"/></g>
<g class="face meter"><path stroke="#ff6058" fill="none" stroke-width="2" d="M19 16l2 2 4-4"/><path fill="#532127" d="M13 21h18v2H13z"/><path class="fill" fill="#ff524d" d="M13 21h18v2H13z"/></g>
</g><path class="spark" fill="#ffd179" d="M1 7h2v3h2v2H3v3H1v-3h-2v-2h2zM41 3h1v2h2v1h-2v2h-1V6h-2V5h2zM44 17h2v2h-2z"/>
</g></g></g>
<g class="hicBubble" aria-hidden="true">
 <path fill="#efeff5" d="M33 -3h14v1h1v7h-1v1h-10v1h-2v1h-2V6h-1V5h-1v-7h2z"/>
 <path fill="#1a1b24" d="M33 -1h1v2h1v-2h1v5h-1V2h-1v2h-1zM37 -1h1v5h-1zM40 -1h2v1h-2v3h2v1h-2V3h-1V0h1z"/>
 <path fill="#ec403d" d="M44 -1h1v3h-1zM44 3h1v1h-1z"/>
</g><path class="zz" fill="none" stroke="#bbbcd1" stroke-width="1.5" d="M6 9h4l-4 4h4m3-12h6l-6 6h6"/></svg>`
function pic(n){let [a,b,c,d]=[['#397bb4','#f9d7aa','#436281','#142838'],['#854673','#ffad6a','#87384e','#2a203c'],['#397578','#c7e8bf','#37726d','#10353c']][n]
return `<svg class="pic" viewBox="0 0 100 60" preserveAspectRatio="none"><defs><linearGradient id="s${n}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".7" stop-color="${b}"/></linearGradient></defs><path fill="url(#s${n})" d="M0 0h100v60H0z"/><circle cx="${n?65:22}" cy="23" r="${n?12:6}" fill="#fff4ca"/>${n==1?'<path fill="#994564" d="M0 22h9v12h9V19h8v10h8v9h10V26h7v10h20v-8h8v-8h9v8h12v32H0z"/><path fill="#281c38" d="M0 12h13v31h10V32h9v6h7v7h11V35h8v10h16V33h9V13h17v47H0z"/><path stroke="#ff9973" stroke-dasharray="3 2" d="M2 20h10M2 25h10M86 23h12M85 27h12M24 37h7M53 39h4M85 34h12M18 49h11"/>':`<path fill="${c}" d="M0 35 20 23 27 28 44 12 55 23 61 19 84 38 100 24V45H0z"/><path fill="#fff4ea" d="M28 27 44 12 55 23 47 20 49 26 42 19 39 23 38 21z"/><path fill="${a}" d="M0 43h100v17H0z"/><path fill="${d}" d="M0 25 19 37 42 43 14 46 49 60H0zM100 19 78 36 60 43 91 45 72 60h28z"/><path stroke="${b}" d="M36 45h29M45 48h13M52 51h14"/>`}</svg>`}
const data=[['Traversée des Alpes','YouTube','4K','18,6 Mo/s',72],['Tokyo après minuit','Instagram','1080p','6,2 Mo/s',38],['Les fjords de Norvège','YouTube','1440p','En attente',0]]
function quality(q){return '<select>'+[q,'Meilleure qualité','4K','1440p','1080p','720p'].filter((x,j,l)=>l.indexOf(x)==j).map(x=>'<option>'+x+'</option>').join('')+'</select>'}
function row([title,site,q,s,p],n){let track='<div class="track"><div style="width:'+p+'%"></div></div>',meta=site+' · '+q+' · MP4',action=btn(p?'pause':'play')+btn('close'),pct='<span class="percent">'+(p?p+' %':'En attente')+'</span>'
if(v==1)return `<div class="row">${pic(n)}<div class="info"><b>${title}</b><small>${meta}${p?' · '+s:''}</small>${track}</div>${p?pct:quality(q)+pct}${action}</div>`
return `<div class="row"><div class="flex">${pic(n)}<div class="info"><b>${title}</b><small>${meta}</small></div>${btn(p?'pause':'play')}</div>${track}<div class="flex">${pct}<small class="right">${p?s:quality(q)}</small>${btn('close')}</div></div>`}
function draw(){
document.body.className='v'+v+(compare?' compare':'')
const menu=''
let nav=v==1?`<nav>${i('mark')}<br>${btn('down','Télécharger','on')}<div style="flex:1"></div>${btn('clock','Historique')}${btn('sliders','Réglages')}</nav>`:''
let head=`<header><div class="brand">${v==1?'':i('mark')}${v==3?"":nameApp}</div><div class="right"></div>${v==1?'':btn('clock','Historique')+btn('sliders')}<div class="flex chrome dim" style="gap:23px">${i('minus')+i('square')+i('close')}</div></header>`
let queue=empty?'':`<div class="queue"><div class="flex qhead">${i('list')} File d’attente <small>3</small><small class="right">24,8 Mo/s</small>${btn('pause',v==2?'':'Tout suspendre')}</div><div class="rows"></div></div>`
let modes='<div class="tabs">'+btn('video','Vidéo','on')+btn('audio','Audio','')+'</div>'
let field=`<div class="field">${i('link')}<input placeholder="Colle ou dépose tes liens ici" readonly>${v==3?btn('bolt','Télécharger','primary'):'<button class="primary" title="Coller" aria-label="Coller">'+i('paste')+'</button>'}</div>`
let bar=`<div class="bar">${modes}${quality('Meilleure qualité')}<select><option>MP4</option><option>MKV</option></select>${btn('sliders','','')}${v==1?btn('down','Grab','right'):''}</div>`
let folder=`<aside>${btn('folder','Vidéos  /  '+nameApp)}<span class="right"></span>${v==2?btn('down','Grab'):''}</aside>`
let center=`<article>${v==3?'<div class="word">'+bot+'<h1>'+nameApp+'</h1></div>':bot}${field+bar+(v==3?'':folder)}${v==1?queue:''}</article>`
document.body.innerHTML=menu+nav+head+'<main '+(empty?'style="display:block"':'')+'><section>'+center+'</section>'+(v==1?'':queue)+'</main>'
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{document.querySelector('.tabs .on').className='';b.className='on'})
}
v=1;compare=false;draw()
const $=s=>document.querySelector(s)
const states={idle:'Au repos',hiccup:'Hoquet',surprise:'Surprise',happy:'Joie',scan:'Analyse',progress:'Téléchargement',smile:'Sourire',hop:'Petit saut',cheer:'Fête',error:'Erreur',sleep:'Sommeil'}
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('robot.'+k))??d}catch{return d}}
function save(k,x){try{localStorage.setItem('robot.'+k,JSON.stringify(x))}catch{$('#note').textContent='Stockage local indisponible'}}
$('header').innerHTML='<div class="brand">Grabbit</div><small></small><select id="state" aria-label="Expression"></select><button id="demo">Démo</button><button id="end">Fin aléatoire</button><button class="right plain" id="prefs">Réglages</button>'
for(let [id,t] of Object.entries(states))$('#state').add(new Option(t,id))
document.body.insertAdjacentHTML('beforeend','<dialog id="settings"><form method="dialog"><h3>Réglages</h3><label><input id="motion" type="checkbox"> Animations du robot</label><p id="reduce"></p><label>Sommeil après <select id="delay"><option value="1">1 min</option><option value="5">5 min</option><option value="15">15 min</option></select></label><p>File d’attente <select id="position"><option value="auto">Auto · à droite dès 3 vidéos</option><option value="side">À droite</option><option value="below">Sous le champ</option></select></p><p>Tester le robot</p><div id="demoBox"></div><button>Fermer</button></form></dialog>')
$('#prefs').onclick=$('nav button:last-child').onclick=()=>$('#settings').showModal()
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
$('#motion').checked=read('motion',true)
$('#delay').value=read('delay','5')
let slept=0,current='idle',timer,nap,last='',playing=false
// Angles locaux autour des épaules, coudes, hanches, genoux et chevilles.
// Temps en ms, déplacement du bassin, buste, tête, cou, bras G/D, jambes G/D.
const rest=[0,0,0,0,0,0, 12,7,-12,-7, 0,0,0,0]
function pose(t,values=[]){return rest.map((x,i)=>i===0?t:values[i-1]??x)}
// La main gauche est plantée entre les deux poses d'appui.
// Le bassin suit l'épaule, puis le poids revient sur les pieds.
const squat=[0,1,0,0,1, 42,7,-42,-7, 36,-70,-36,70]
const left=[-1,.25,-3,9,0, 92,32,-38,18, -5,10,-32,25]
const right=[1,.25,3,-9,0, 38,-18,-92,-32, 32,-25,5,-10]
const lying=[0,0,-68,-14,0, 122,7,-20,50, 35,-34,-25,58]
const brace=[0,0,-8,-5,1, 62,7,-28,18, 20,-32,-28,36]
const sleep=[
 pose(0),pose(300,[0,.4,0,-6,1, 23,7,-18,7]),pose(520,brace),
 pose(820,[0,0,-27,-10,1, 83,7,-26,25, 22,-36,-38,52]),
 pose(1230,[0,0,-60,-16,0, 114,7,-18,40, 35,-34,-25,58]),
 pose(1440,lying),pose(1550,lying)]
const wake=[
 pose(0,lying),pose(125,lying),
 pose(300,[0,0,-66,1,0, 120,7,-36,7, 36,-34,-30,58]),
 pose(415,[0,0,-68,4,1, 122,7,-42,5, 38,-50,-45,70]),
 pose(670,[0,0,-44,6,0, 98,7,-57,0, 24,-42,-52,55]),
 pose(940,[0,0,-13,5,-.5, 67,7,-46,8, 12,-25,-20,40]),
 pose(1030,brace),pose(1190,[.4,0,0,4,-.5, 31,7,-17,3]),pose(1380)]
const moves={
 hiccup:[pose(0),pose(125,[0,.35,0,-1,.4]),pose(235,[0,-1.15,0,3,-.65,24,9,-24,-9]),pose(395,[0,.35,0,-1,.4]),pose(620)],
 surprise:[pose(0),pose(155,[0,.6,0,0,.6, 2,12,-2,-12, 30,-60,-30,60]),pose(380,[0,0,0,6,-1, 57,48,-67,-43]),pose(610,[0,0,0,-5,-1, 40,18,-38,-28]),pose(900)],
 happy:[pose(0),pose(220,[0,0,0,9,-1, 60,62,-78,-52]),pose(440,[0,0,0,-7,0, 79,46,-55,-70]),pose(680,[0,0,0,4,-1, 55,65,-72,-48]),pose(920)],
 scan:[pose(0,[0,0,0,-4,0, 9,-24,-20,-18]),pose(700,[0,0,0,4,0, 20,18,-9,24]),pose(1400,[0,0,0,-4,0, 9,-24,-20,-18])],
 progress:[pose(0),pose(220,[0,0,0,4,1, 26,-43,-28,46]),pose(500)],
 smile:[pose(0),pose(270,[0,0,0,10,.8, 8,-26,-17,9]),pose(480,[0,0,0,6,-1, 4,-15,-22,12]),pose(770,[0,0,0,9,.5, 7,-19,-16,3]),pose(1080)],
 hop:[pose(0),pose(165,[0,0,0,-3,0, 32,7,-32,-7]),pose(315,squat),pose(390,squat),
  pose(480,[0,-1,0,-3,0, 55,8,-55,-8]),pose(630,[0,-6,0,-5,-1, 100,32,-92,-32, 35,-50,-42,52]),
  pose(710,[0,-6.5,0,1,0, 108,32,-102,-31, 54,-52,-48,55]),pose(895,[0,0,0,3,-1, 57,14,-57,-14]),
  pose(990,squat),pose(1080,squat),pose(1210,[0,0,0,-3,-.5, 26,7,-26,-7]),pose(1370)],
 cheer:[pose(0),pose(225,left),pose(410,[0,1,0,6,0, 70,-40,-61,34, 34,-68,-34,68]),pose(595,right),pose(780,[0,1,0,-6,0, 61,-34,-70,40, 34,-68,-34,68]),pose(960,left),pose(1130,[0,0,0,7,-1, 95,46,-95,-46]),pose(1390)],
 error:[pose(0),pose(160,[0,0,0,-7,-1, 41,28,-37,-25]),pose(320,[0,0,0,6,0, 29,17,-33,-21]),pose(480,[0,0,0,-4,0, 12,7,-12,-7]),pose(750,[0,0,0,0,1, 4,-13,-4,13]),pose(1060)],
 sleep,wake
}
let active=[],previous=''
const gaze={
 hiccup:[0,0,0,0,0],
 scan:[-1,1,-1],surprise:[0,-.2,.85,.55,0],happy:[0,.72,-.65,.45,0],smile:[0,.85,.65,.35,0],
 hop:[0,-.15,-.35,-.35,-.5,-.8,.1,.55,.35,.35,-.25,0],cheer:[0,-.81,0,.81,0,-.81,.3,0],
 sleep:[0,-.25,-.7,-.85,-.45,-.45,-.45],wake:[-.45,-.45,-.75,-.8,-.6,-.3,-.2,.2,0],error:[0,-.65,.65,-.3,0,0],progress:[0,.6,0]
}
// Les poignets se rejoignent au repos. Les axes à droite sont inversés.
function seatedAngles([l,le,r,re,hip,knee,rhip,rknee],tilt){
 const a=Math.max(0,l-12),b=Math.max(0,-r-12)
 const bend=(arm,elbow)=>Math.max(-6,Math.min(52,arm*.45+elbow*.32))
 return [a,bend(a,le-7),b,bend(b,-re-7),
  hip*.23,knee*.12,-rhip*.23,-rknee*.12,
  -hip*.13-knee*.09-tilt*.3,rhip*.13+rknee*.09+tilt*.3]
}
// Pose tenue comme un sprite. Le bras pivote autour de la paume (20,43.5).
function support(key,t){
 if(key==='sleep')return Math.min(1,t/520)
 if(key==='wake')return Math.min(1,(1380-t)/350)
 return 0
}
function planted(tilt,arm){
 const a=tilt*Math.PI/180,b=(tilt+arm)*Math.PI/180
 return [12-22+7*Math.cos(a)-4*Math.sin(a)-5*Math.cos(b)+8.5*Math.sin(b),
         46-39+7*Math.sin(a)+4*Math.cos(a)-5*Math.sin(b)-8.5*Math.cos(b)]
}
function motionFrames(key){
 const points=moves[key].map((row,i)=>[...row,gaze[key][i]])
 const duration=points.at(-1)[0]
 const slopes=points.map((row,i)=>row.map((v,j)=>{
  const prev=points[i-1],next=points[i+1]
  if(!prev||!next)return 0
  const a=(v-prev[j])/(row[0]-prev[0]),b=(next[j]-v)/(next[0]-row[0])
  return a*b>0?2*a*b/(a+b):0
 }))
 const count=Math.round(duration*12/1000)
 let k=0
 return Array.from({length:count+1},(_,i)=>{
  const t=duration*i/count
  while(k<points.length-2&&points[k+1][0]<t)k++
  const a=points[k],b=points[k+1],dt=b[0]-a[0],u=(t-a[0])/dt
  const row=a.map((v,j)=>v+(b[j]-v)*u*u*(3-2*u)+dt*u*(1-u)*((1-u)*slopes[k][j]-u*slopes[k+1][j]))
  const look=row.pop()
  let [,x,y,tilt,h,n,...angles]=row
  const limbs=seatedAngles(angles,tilt)
  const weight=support(key,t)
  if(weight){
   limbs[0]+=18*weight
   limbs[1]*=1-weight
   const [px,py]=planted(tilt,limbs[0])
   x+=(px-x)*weight
   y+=(py-y)*weight
  }
  // Pieds en contact pendant la préparation et l'amorti, libres en vol.
  const jump=key==='hop'&&t>390&&t<895
  if(key==='hop'){
   const press=Math.max(0,y)
   limbs[1]*=1-press
   limbs[3]*=1-press
  }
  const turns=limbs.map(a=>'rotate('+a+'deg)')
  if(!jump){
   for(const side of [0,1]){
    const dir=side?1:-1
    const a=tilt*Math.PI/180
    const gap=-y-dir*8*Math.sin(a)+7*(1-Math.cos(a))
    const lift=weight?Math.min(0,gap)*Math.cos(a):gap
    const shift=weight?Math.min(0,gap)*Math.sin(a):0
    turns[4+side]='translate('+shift+'px,'+lift+'px) '+turns[4+side]
   }
  }
  const frame=[
   'translate('+x+'px,'+y+'px) rotate('+tilt+'deg)',
   'translateY('+n+'px) rotate('+h+'deg)',
   ...turns,
   // La visière glisse sur le dessin sans changer de largeur. La coque reste fixe.
   'translateX('+look+'px)'
  ]
  frame.pose=[x,y,tilt,h,n,...limbs]
  return frame
 })
}
// Entre deux dessins, limiter les grands écarts des bras et de la tête.
function ticks(frame,next){
 if(!next)return 1
 const [x,y,tilt,h,n,l,el,r,er]=frame.pose.map((v,i)=>Math.abs(next.pose[i]-v))
 const travel=Math.hypot(x,y)+.76*tilt
 return Math.ceil(Math.max(1,(travel+.65*h+n)/3.75,(travel+.20*Math.max(l+el,r+er))/3.75))
}
const clips=new Map()
const joints=['robot','skull','armL','elbowL','armR','elbowR','legL','kneeL','legR','kneeR','shoeL','shoeR','visor']
const features=['eyes','grin','cross','meter','shut','spark','zz','fill','hicBubble']
let faceAnimations=[],bridgeTime=0
function expression(state,still,delay){
 const target={happy:'grin',smile:'grin',hop:'grin',cheer:'grin',error:'cross',progress:'meter',sleep:'shut'}[state]||'eyes'
 const layers=features.map(name=>$('.bot .'+name))
 const live=layers.map(node=>{
  const style=getComputedStyle(node)
  return {opacity:+style.opacity,transform:style.transform}
 })
 faceAnimations.forEach(a=>a.cancel());faceAnimations=[]
 layers.forEach((node,i)=>{
  const id=features[i],from=live[i]
  const visible=id===target||id==='fill'||id==='spark'&&['cheer','happy'].includes(state)
  const fade=visible?1:0
  node.style.opacity=fade
  node.style.transform='none'
  if(still){if(id==='fill')node.style.transform='scaleX(.7)';return}
  const play=(frames,options)=>faceAnimations.push(node.animate(frames,{fill:'both',...options}))
  if(id==='hicBubble'&&state==='hiccup'){
   play([{opacity:from.opacity,transform:from.opacity?from.transform:'translateY(1px)'},{opacity:1,offset:.12,transform:'translateY(0px)'},{opacity:1,offset:.72,transform:'translateY(-1px)'},{opacity:0,transform:'translateY(-2px)'}],{duration:750,delay:delay+185})
   return
  }
  if(id==='hicBubble')node.style.transform=from.transform
  if(id==='zz'&&state==='sleep'){
   play([{opacity:0,transform:'translateY(3px)'},{opacity:1,offset:.35},{opacity:1,offset:.7},{opacity:0,transform:'translateY(-4px)'}],{duration:2000,delay:delay+1500,iterations:Infinity})
   return
  }
  if(id==='fill'){
   if(state==='progress')play([{transform:'scaleX(.02)'},{transform:'scaleX(1)'}],{duration:4000,delay})
   else node.style.transform=from.transform
   return
  }
  if(visible||from.opacity>0){
   const wait=visible&&id==='spark'?delay+140:0
   play([{opacity:from.opacity},{opacity:fade}],{duration:140,delay:wait,easing:'steps(1,end)'})
  }
  if(id!=='eyes')return
  const start={transform:from.transform}
  if(state==='scan'){
   play([start,{transform:'translateX(-2px)'}],{duration:delay+260,fill:'backwards',easing:'ease-in-out'})
   play([{transform:'translateX(-2px)'},{transform:'translateX(2px)'},{transform:'translateX(-2px)'}],{duration:1400,delay:delay+260,iterations:Infinity,fill:'forwards',easing:'steps(8,end)'})
  }else if(state==='surprise'){
   play([start,{transform:'scale(1.12,1.32)',offset:.42},{transform:'scale(1)'}],{duration:610,delay,easing:'steps(8,end)'})
  }else{
   play([start,{transform:'none'}],{duration:200,fill:'backwards',easing:'ease-in-out'})
   if(state==='idle')play([{transform:'none'},{transform:'none',offset:.673},{transform:'scaleY(.12)',offset:.68},{transform:'none',offset:.687},{transform:'none'}],{duration:13000,delay:200,fill:'forwards',iterations:Infinity})
  }
 })
}
function articulate(state,still){
 const nodes=joints.map(joint=>$('.bot .'+joint))
 const live=nodes.map(node=>getComputedStyle(node).transform)
 const elapsed=active.at(-1)?.currentTime||0
 // Si le repos est interrompu, repartir du dessin visible sur le même appui.
 const sleeping=previous==='sleep'&&elapsed>bridgeTime
 const fullyAsleep=sleeping&&elapsed>=bridgeTime+sleep.at(-1)[0]
 const rising=sleeping&&state!=='sleep'&&!still
 let recovery
 if(rising){
  if(fullyAsleep)recovery=motionFrames('wake')
  else{
   const descent=clips.get('sleep')
   const index=Math.floor((elapsed-bridgeTime)*(descent.length-1)/sleep.at(-1)[0])
   recovery=[live,...descent.slice(0,index+1).reverse()]
  }
 }
 const key=state
 const unfinished=active.some(a=>(a.currentTime??0)<a.effect.getComputedTiming().endTime)
 const fromSleep=previous==='sleep'||previous==='wake'&&unfinished
 const transition=rising?(fullyAsleep?moves.wake.at(-1)[0]:(recovery.length-1)*80):fromSleep?900:previous==='hop'?450:360
 active.forEach(a=>a.cancel());active=[]
 bridgeTime=!still&&key!=='idle'&&(unfinished||fromSleep)?transition:0
 previous=still?'':rising&&state==='idle'?'wake':key
 expression(state,still,bridgeTime)
 if(still)return
 if(!moves[key]&&!unfinished&&!fromSleep)return
 if(!clips.has(key)&&moves[key])clips.set(key,motionFrames(key))
 const frames=clips.get(key)
 nodes.forEach((node,i)=>{
  const rest=getComputedStyle(node).transform
  const play=(keys,options)=>active.push(node.animate(keys,options))
  const poses=clip=>clip.map((frame,k)=>({transform:frame[i],easing:frame.pose?'steps('+ticks(frame,clip[k+1])+',end)':'linear'}))
  if(recovery){
   play(poses(recovery),{duration:transition,fill:'backwards'})
   if(!frames)return
  }else if(!frames||bridgeTime){
   play([{transform:live[i]},{transform:rest}],{duration:bridgeTime||transition,fill:'backwards',easing:'ease-in-out'})
   if(!frames)return
  }
  const intro=key==='scan'?260:0
  if(intro)play([{transform:rest},{transform:frames[0][i]}],{delay:bridgeTime,duration:intro,easing:'ease-in-out'})
  play(poses(frames),{
   duration:moves[key].at(-1)[0],delay:bridgeTime+intro,
   iterations:key==='scan'?Infinity:1,fill:key==='sleep'?'forwards':'none'
  })
 })
}

// Le compteur du hoquet ne consomme que du temps de repos visible.
let breaths=[],hicTimer,hicStarted=0,hicRemaining=rareDelay(),sleepAt=0
function rareDelay(){return (12+Math.random()*12)*60000}
function idleVisible(){
 return current==='idle'&&!document.hidden&&!document.body.classList.contains('using-tool')&&
  !document.querySelector('dialog[open]')&&$('#motion').checked&&!reduce.matches
}
function syncIdle(){
 clearTimeout(hicTimer)
 if(hicStarted)hicRemaining-=performance.now()-hicStarted
 hicStarted=0
 const enabled=idleVisible()
 if(enabled){
  hicStarted=performance.now()
  hicTimer=setTimeout(()=>{
   hicStarted=0
   if(!idleVisible()||busy||playing){hicRemaining=30000;syncIdle();return}
   hicRemaining=rareDelay()
   if(sleepAt-performance.now()<1600){hicRemaining=15000;syncIdle();return}
   const deadline=sleepAt
   sequence([['hiccup',1000]],deadline)
  },Math.max(8000,hicRemaining))
 }
 const still=!$('#motion').checked||reduce.matches
 const parts=['breath','torso'].map(id=>$('.bot .'+id))
 const offsets=parts.map(node=>new DOMMatrix(getComputedStyle(node).transform.replace('none','')).f)
 breaths.forEach(a=>a.cancel());breaths=[]
 if(still)return
 parts.forEach((node,i)=>{
  const y=offsets[i]
  if(Math.abs(y)>.001)breaths.push(node.animate([{transform:'translateY('+y+'px)'},{transform:'translateY(0px)'}],{duration:240,easing:'ease-out',fill:'backwards'}))
  if(!enabled)return
  const rise=i===0?-.5:-.35
  breaths.push(node.animate([
   {transform:'translateY(0px)',easing:'ease-in-out'},
   {transform:'translateY('+rise+'px)',offset:.42,easing:'ease-in-out'},
   {transform:'translateY(0px)',offset:.93},
   {transform:'translateY(0px)'}
  ],{duration:5600,delay:1500,iterations:Infinity}))
 })
}
document.addEventListener('visibilitychange',syncIdle)
new MutationObserver(syncIdle).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']})


function paint(){
 const still=!$('#motion').checked||reduce.matches
 $('#reduce').textContent=reduce.matches?'Mouvements réduits par le système.':''
 const pose=still&&!['error','progress'].includes(current)?'idle':current
 $('.bot').setAttribute('class','bot '+pose+(still?' still':''))
 $('.bot').setAttribute('aria-label',states[current]);articulate(pose,still);syncIdle()
}
$('#motion').onchange=()=>{save('motion',$('#motion').checked);paint()}
reduce.onchange=paint
function arm(deadline=0){
 clearTimeout(nap)
 if(current!=='idle')return
 sleepAt=deadline||performance.now()+60000*Number($('#delay').value)
 nap=setTimeout(()=>show('sleep'),Math.max(0,sleepAt-performance.now()))
}
$('#delay').onchange=()=>{save('delay',$('#delay').value);arm()}
function show(s){
 if(s==='sleep')slept=Date.now();current=s;$('#state').value=s;paint();arm()
}
let busy=false,nextReaction=0,nextLink=0,successCount=0
function restRobot(){const state=busy?'progress':'idle';if(current!==state)show(state)}
function stop(){clearTimeout(timer);playing=false;$('#demo').textContent='Démo'}
function sequence(items,deadline=0){
 stop();playing=true;$('#demo').textContent='Arrêter'
 function next(){if(!items.length){stop();restRobot();if(deadline&&current==='idle')arm(deadline);return}
 let [s,t]=items.shift();show(s);timer=setTimeout(next,t+bridgeTime)}
 next()
}
function choose(arr){let pool=arr.filter(x=>x!==last);last=pool[Math.floor(Math.random()*pool.length)];return last}
const ends=['smile','hop','cheer']
function transferReaction(active,outcome){
 busy=active
 if(playing)return
 if(active||!outcome||document.hidden||document.body.classList.contains('using-tool')){restRobot();return}
 const now=performance.now()
 if(outcome==='error'){sequence([['error',1400]]);return}
 if(now<nextReaction){restRobot();return}
 nextReaction=now+45000
 successCount++
 const reaction=successCount%10===0?'cheer':successCount%4===0?'hop':'smile'
 sequence([[reaction,1400]])
}
$('#end').onclick=()=>sequence([[choose(ends),1700]])
$('#demo').onclick=()=>{if(playing){stop();show('idle');return}
 sequence([['surprise',900],['scan',2000],['progress',4000],...ends.map(x=>[x,1500]),['error',1600],['sleep',3200]])}
$('#state').onchange=e=>{stop();if(e.target.value==='hiccup')sequence([['hiccup',1000]]);else show(e.target.value)}
for(let e of ['pointermove','pointerdown','keydown','wheel'])addEventListener(e,()=>{if(!playing&&current==='sleep'&&Date.now()-slept>700)show('idle');else if(current==='idle')arm()},{passive:true})
let input=$('.field input')
input.readOnly=false
input.oninput=()=>{
 if(!input.value||busy||playing||performance.now()<nextLink)return
 if(/^https?:\/\/\S+/.test(input.value.trim())){
  nextLink=performance.now()+30000
  sequence([['surprise',900]])
 }
}
$('.field button').onclick=async()=>{try{input.value=await navigator.clipboard.readText();input.oninput()}catch{input.focus();input.placeholder='Utilise Ctrl + V'}}
$('.bar .right').onclick=()=>sequence([['scan',1500],['progress',4000],[choose(ends),1800]])
show('idle')
$('aside').innerHTML=i('folder')+'<select id="dest" aria-label="Dossier de destination"></select><button id="once">Parcourir…</button><small id="note"></small>'
document.body.insertAdjacentHTML('beforeend',`<dialog id="folders"><h3>Dossiers favoris</h3><div id="list"></div>
<form id="new"><input id="alias" placeholder="Nom du favori" required maxlength="40"><input id="path" placeholder="Chemin complet du dossier" required><button>Ajouter</button></form>
<p><label>Destination par défaut <select id="default"></select></label></p>
<small>Chemins enregistrés sur ce PC.</small>
<form method="dialog"><button>Fermer</button></form></dialog>`)
let fav=read('fav',[]),def=read('def','ask'),selected=def,temp=''
const dest=$('#dest')
function refresh(){
 $('#list').replaceChildren()
 for(let sel of [dest,$('#default')]){
 sel.replaceChildren(new Option(sel===dest?'Demander':'Toujours demander','ask'))
 for(let f of fav)sel.add(new Option(sel===dest?f.name:f.name+'  ·  '+f.path,f.path))
 if(temp&&sel===dest)sel.add(new Option(temp,'once'))
 if(sel===dest){sel.add(new Option('Parcourir…','browse'))}
 sel.value=sel===dest?selected:def
 if(sel.selectedIndex<0)sel.value='ask'
 sel.title=sel.value==='ask'?'Toujours demander':sel.value==='once'?temp:sel.value
 }
 for(let f of fav){
 let line=document.createElement('p'),remove=document.createElement('button')
 line.className='flex';line.append(f.name+' · '+f.path);remove.textContent='Retirer';remove.className='right'
 remove.onclick=()=>{fav=fav.filter(a=>a!==f);if(selected===f.path)selected='ask';if(def===f.path)def='ask';save('fav',fav);save('def',def);refresh()}
 line.append(remove);$('#list').append(line)
 }
}
dest.onchange=()=>{if(dest.value==="browse"){dest.value=selected;$("#once").click();return}selected=dest.value;dest.title=selected==='ask'?'Toujours demander':selected==='once'?temp:selected}
$('#default').onchange=e=>{def=selected=e.target.value;save('def',def);refresh()}
$('#new').onsubmit=e=>{
 e.preventDefault()
 let path=$('#path').value.trim(),name=$('#alias').value.trim()
 if(!name||!path||['ask','once','browse','manage'].includes(path))return
 if(def.toLowerCase()===path.toLowerCase()){def=path;save('def',def)}
 fav=fav.filter(f=>f.path.toLowerCase()!==path.toLowerCase())
 fav.push({name,path});selected=path;save('fav',fav);refresh();e.target.reset()
}
refresh()
const queue=$('.queue'),article=$('article'),rows=$('.rows'),wide=matchMedia('(min-width:1050px)')
const position=$('#position')
position.value=read('position','auto')
const demoBox=$('#demoBox')
for(let id of ['state','demo','end'])demoBox.append($('#'+id))
$('#state').addEventListener('change',()=>$('#settings').close())
for(let id of ['demo','end'])$('#'+id).addEventListener('click',()=>$('#settings').close())
$('.bot').onclick=()=>{if(!playing&&!busy)sequence([['smile',1100]])}
$('.bot').setAttribute('role','button');$('.bot').setAttribute('tabindex','0')
$('.bot').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('.bot').click()}}
$('.bot').insertAdjacentHTML('afterbegin','<title>Faire sourire le robot</title>')
$('.bar').innerHTML='<select id="format" aria-label="Format"><optgroup label="Vidéo"><option>Vidéo · MP4</option><option>Vidéo · MKV</option><option>Vidéo · WebM</option></optgroup><optgroup label="Audio"><option>Audio · MP3</option><option>Audio · M4A</option></optgroup></select>'+quality('Meilleure qualité')+btn('down','Grab','right')
$('#format').onchange=()=>{$('#format').nextElementSibling.hidden=$('#format').selectedIndex>2}
$('.bar .right').onclick=()=>sequence([['scan',1500],['progress',4000],[choose(ends),1800]])

