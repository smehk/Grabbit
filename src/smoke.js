window.addEventListener('error',e=>window.ipc.postMessage(JSON.stringify({cmd:'trace',text:e.message+' '+e.lineno})))
window.addEventListener('load',async()=>{
window.ipc.postMessage(JSON.stringify({cmd:'trace',text:'loaded '+location.href}))
const report=text=>window.ipc.postMessage(JSON.stringify({cmd:'report',text}))
let stage='init'
setTimeout(()=>report('TIMEOUT '+stage+' '+document.body.innerText.slice(-400)),35000)
try{
 const snap=async name=>{
  await new Promise(r=>setTimeout(r,450))
  window.ipc.postMessage(JSON.stringify({cmd:'trace',text:'SCREEN '+name}))
  await new Promise(r=>setTimeout(r,1400))
 }
 await snap('accueil')
 document.querySelector('nav button:last-child').click()
 await snap('reglages')
 document.querySelector('#settings').close()
 const [f,voice]=await native('fixture')
 document.querySelectorAll('.toolLink')[2].click()
 window.nativeDrop([f])
 stage='video'
 const wait=ms=>new Promise(r=>setTimeout(r,ms))
 while(!document.querySelector('#film'))await wait(100)
 stage='timeline'
 const video=document.querySelector('video'),film=document.querySelector('#film')
 const scrub=t=>{video.currentTime=t;video.dispatchEvent(new Event('timeupdate'))}
 scrub(2);document.querySelector('#point').click();scrub(4);document.querySelector('#cutRange').click()
 scrub(5);document.querySelector('#point').click();scrub(6);document.querySelector('#muteRange').click()
 film.dispatchEvent(new WheelEvent('wheel',{deltaY:-1}))
 const stamp=video.currentTime
 if(Math.abs(stamp-6.01)>.001)throw Error('Wheel '+stamp)
 const edits=document.querySelector('#timeline').edits
 for(let n=0;n<40&&document.querySelectorAll('#frames canvas').length<12;n++)await wait(70)
 await snap('couper')
 document.querySelectorAll('.toolLink')[1].click()
 window.nativeDrop([f])
 await snap('compresser')
 for(const [n,label] of [[0,'convertir'],[3,'gif'],[4,'transcrire'],[5,'separer']]){
  document.querySelectorAll('.toolLink')[n].click()
  window.nativeDrop([f])
  if(n===3)for(let k=0;k<40&&document.querySelectorAll('#frames canvas').length<12;k++)await wait(70)
  await snap(label)
 }
 const results=[document.querySelectorAll('.transfer').length,stamp,edits]
 for(const ext of ['mp4','gif','txt','mp3','mkv']){
 stage=ext
 const output=(await native('test_dir'))+'/check'+Date.now()+'.'+ext
 try{results.push(await native('run',{source:ext==='txt'?voice.id:f.id,language:'Français',edits:['mp3','txt'].includes(ext)?[]:results[2],output,gif:ext==='gif',width:240,size:ext==='mkv'?1:0,track:ext==='mp3'?'Centre':''}))}catch(e){results.push(e.message)}
 }
 report(JSON.stringify(results))
}catch(e){report(stage+' '+e.stack)}
})
