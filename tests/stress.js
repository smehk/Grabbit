(()=>{
const data=new Map()
Storage.prototype.getItem=k=>data.get(k)??null
Storage.prototype.setItem=(k,v)=>data.set(k,v)
Storage.prototype.removeItem=k=>data.delete(k)
const report={passed:[],failed:[],timings:{}}
const send=(cmd,text)=>window.ipc.postMessage(JSON.stringify({cmd,text}))
const end=()=>send('report',JSON.stringify(report))
const check=(name,ok,detail='')=>ok?report.passed.push(name):report.failed.push([name,detail])
window.onerror=(msg,file,line)=>report.failed.push([msg,line])
window.onunhandledrejection=e=>report.failed.push(String(e.reason))
window.addEventListener('load',async()=>{
 setTimeout(()=>{report.failed.push('timeout');end()},140000)
 try{
 const wait=t=>new Promise(r=>setTimeout(r,t))
 const $=q=>document.querySelector(q),all=q=>Array.from(document.querySelectorAll(q))
 const [clip,voice]=await native('fixture')
 const dir=await native('test_dir'),tag=Date.now()
 const run=window.native
 const tool=n=>all('.toolLink')[n].click()
 const t0=performance.now()
 // Vérifier les données réellement envoyées par les six formulaires.
 let captured
 window.native=(cmd,args)=>{
 if(cmd==='save')return Promise.resolve(dir+'/'+args.name)
 if(cmd==='run'){captured=args;return Promise.resolve(args.output)}
 throw Error(cmd)
 }
 for(let n=0;n<6;n++){
  tool(n);window.nativeDrop([n===4?voice:clip]);captured=null
  if(n===0){$('#family').value='Animation';$('#family').onchange();$('#extensions select').value='WebP'}
  if(n===1){$('#size').value='1,5';$('#size').oninput()}
  if(n===3){$('#operation').selectedIndex=4;$('#operation').onchange()}
  await $('#options').onsubmit({preventDefault(){}})
  check('Formulaire '+n,!!captured&&[captured?.animated&&captured.output.endsWith('.webp'),captured?.size===1.5,captured?.output.endsWith('.mp4'),captured?.colors===128,captured?.output.endsWith('.txt'),captured?.track?.startsWith('Centre')][n],captured?.track)
 }
 window.native=run
 for(let k=0;k<15;k++)for(let n=0;n<6;n++){tool(n);if(!$('#drop')||$('#tools').hidden)throw Error('outil '+n)}
 check('90 navigations',true)
 tool(1)
 for(const v of ['0','-1','abc','1,5','12.6']){
 const input=$('#size');input.value=v;input.oninput()
 check('Mo '+v,input.checkValidity()===['1,5','12.6'].includes(v))
 }
 window.nativeDrop([voice]);check('Refus audio compression',!$('#tools').classList.contains('loaded')&&!!$('#out').textContent&&!!$('#drop b'))
 tool(2);window.nativeDrop([clip])
 for(let k=0;k<50&&!$('#film');k++)await wait(100)
 check('Timeline',!!$('#film'))
 if($('#film')){
 const film=$('#film'),video=$('video')
 const seek=t=>{video.currentTime=t;video.dispatchEvent(new Event('timeupdate'))}
 seek(1);for(let k=0;k<100;k++)film.dispatchEvent(new WheelEvent('wheel',{deltaY:-1}))
 check('100 pas molette',Math.abs(video.currentTime-2)<.001,video.currentTime)
 for(let k=0;k<8;k++){seek(k);$('#point').click();seek(k+.3);$(k%2?'#muteRange':'#cutRange').click()}
 check('8 edits',$('#timeline').edits.length===8)
 $('#full').click();check('Reset edits',!$('#timeline').edits.length)
 }
 for(let n=0;n<6;n++){tool(n);window.nativeDrop([n>=4?voice:clip]);await wait(110);check('Aperçu '+n,!!$('#viewer video,#viewer audio'))}
 $('nav button').click()
 $('#prefs').click()
 for(let k=0;k<10;k++)for(const b of all('.categories button'))b.click()
 check('Réglages 80 visites',all('.categories button').length===8)
 for(const e of all('[name=theme]'))e.click()
 $('#settings').close()
 save('preferences',{history:true})
 for(let n=0;n<250;n++)historyAdd('clip'+n+'.mp4')
 check('Plafond historique',read('recent',[]).length===200)
 $('nav button:nth-last-child(2)').click();$('.recentRow button:last-child').click()
 check('Retrait historique',read('recent',[]).length===199)
 $('#recentFiles').close();save('preferences',{})
 report.timings.ui=performance.now()-t0
 let folders=0,calls=0,active=0,peak=0,fail=true
 window.native=(cmd,args,notify)=>{
 if(cmd==='folder'){folders++;return Promise.resolve(dir)}
 if(cmd!=='run')throw Error(cmd)
 let reject,timer
 const p=new Promise((res,rej)=>{
 reject=rej;calls++;active++;peak=Math.max(active,peak)
 timer=setTimeout(()=>{active--;notify({progress:.8});if(fail){fail=false;rej(Error('test'))}else res('test.mp4')},40)
 })
 p.cancel=()=>{if(timer){clearTimeout(timer);timer=null;active--;reject(Error('Annulé'))}}
 return p
 }
 const area=$('.field textarea')
 area.value='pas un lien';area.oninput();await $('.bar .right').onclick()
 check('Rejet du lien invalide',calls===0&&folders===0)
 const batch=async n=>{area.value=Array.from({length:n},(_,j)=>'https://example.invalid/'+j).join('\n');area.oninput();await $('.bar .right').onclick()}
 const slots=n=>{$('#slots').value=n;$('#slots').onchange()}
 const count=state=>all('.transfer[data-state='+state+']').length
 slots(4);const t1=performance.now()
 await batch(100)
 check('1 dossier 100 liens',folders===1,folders)
 check('4 actifs',count('run')===4,count('run'))
 $('#group').click();await wait(20);check('Pause générale',count('pause')===100,count('pause'))
 $('#group').click();$('#cancelAll').click();await wait(50)
 check('Annulation générale',!$('.transfer')&&active===0,active)
 $('#feedback button').click();await wait(40)
 for(let n=0;n<500&&count('done')<99;n++)await wait(40)
 check('File complète',count('done')===99&&count('error')===1,[count('done'),count('error')])
 $('.transfer [title="Réessayer"]')?.click();await wait(300)
 check('Reprise erreur',count('done')===100,count('done'))
 check('Concurrence bornée',peak===4,peak)
 $('#clearDone').click()
 report.timings.queue=performance.now()-t1
 slots('Tous');await batch(32);check('32 parallèles',count('run')===32)
 for(let k=0;k<80&&count('done')<32;k++)await wait(45)
 check('32 terminés',count('done')===32)
 window.native=run
 const edits=[{a:.25,b:.45,type:'cut'},{a:.35,b:.55,type:'cut'},{a:.6,b:.9,type:'mute'}]
 const path=(id,ext)=>dir+'/stress-'+tag+'-'+id+'.'+ext
 const exportOne=async(id,ext,opts={},expected=true)=>{
 const out=path(id,ext)
 try{await run('run',{source:clip.id,output:out,start:0,end:1,ratio:'1:1',preset:'Rapidité',...opts});check(id+' '+ext,expected,'accepté')}
 catch(e){check(id+' '+ext,!expected,e.message.slice(-280))}
 }
 report.tag=tag
 const t2=performance.now()
 for(const ext of 'mp4 webm mkv mov avi flv ts m4v ogv gif webp apng mp3 m4a wav flac ogg opus png jpg avif bmp'.split(' ')){
 send('trace','export '+ext)
 await exportOne('format',ext,{gif:['gif','webp','apng'].includes(ext),width:128,fps:10})
 }
 await exportOne('still','webp')
 await exportOne('animation','webp',{animated:true})
 await exportOne('compress','mp4',{size:1,end:5})
 await exportOne('audio-invalid','mp4',{source:voice.id},false)
 await exportOne('volume','mp4',{end:3,edits:[{type:'mute',a:1,b:2}]})
 await exportOne('centre-full','mp3',{track:'Centre',end:undefined})
 await exportOne('overlap','mp4',{edits})
 await exportOne('crop','mp4',{ratio:'9:16',anchor:'Droite',silent:true})
 await exportOne('gif','gif',{gif:true,edits,reverse:true,boomerang:true,fx:'90°',width:128})
 await exportOne('voice','txt',{source:voice.id,language:'Français'})
 await exportOne('subtitles','srt',{source:voice.id,language:'Français'})
 await exportOne('centre','mp3',{track:'Centre'})
 await exportOne('sides','flac',{track:'Côtés'})
 await exportOne('small','mp4',{size:.0001},false)
 await exportOne('invalid','mp4',{end:.1,start:1},false)
 await exportOne('empty','mp4',{edits:[{type:'cut',a:0,b:5}]},false)
 await exportOne('format','mp4',{},false)
 await exportOne('bad','exe',{},false)
 const cancel=run('run',{source:clip.id,output:path('cancel','mp4')})
 cancel.cancel()
 try{await cancel;check('Annuler export',false)}catch(e){check('Annuler export',e.message==='Annulé',e.message)}
 report.timings.exports=performance.now()-t2
 }catch(e){report.failed.push(e.stack||String(e))}
 end()
})
})()

