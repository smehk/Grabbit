window.addEventListener('load',async()=>{
 const report=text=>window.ipc.postMessage(JSON.stringify({cmd:'report',text}))
 const wait=ms=>new Promise(r=>setTimeout(r,ms))
 const pick=n=>document.querySelectorAll('.toolLink')[n].click()
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)}
 const $=s=>document.querySelector(s)
 const results=[]
 try{
 const [f,voice]=await native('fixture')
 await wait(500)
 for(const n of [2,4,5,0,1,3]){
  pick(n)
  window.nativeDrop([n===4?voice:f])
  await wait(450)
  if(n===5){$('#method').selectedIndex=1;$('#method').onchange()}
  if(n===2){
   const video=$('#viewer video')
   video.currentTime=2;$('#point').click();video.currentTime=5;video.dispatchEvent(new Event('timeupdate'));$('#cutRange').click()
   assert($('#timeline').edits.length,'cut')
   document.dispatchEvent(new KeyboardEvent('keydown',{ctrlKey:true,key:'z'}))
   assert(!$('#timeline').edits.length,'undo')
   document.dispatchEvent(new KeyboardEvent('keydown',{ctrlKey:true,key:'y'}))
   assert($('#timeline').edits.length,'redo')
  }
  $('.prepare').click()
  pick((n+1)%6)
  for(let j=0;studio.busy()&&j<400;j++)await wait(100)
  pick(n)
  await wait(200)
  const count=document.querySelectorAll('.product,.cue').length
  results.push([n,count,$('#out').textContent.slice(0,160)])
  if(n===4&&count){
   $('.cue textarea').value='modifié'
   const a=$('#viewer audio'),seek=$('.scrubber')
   assert(!a.controls&&a.duration>0,'audio controls')
   seek.value=.6;seek.dispatchEvent(new Event('input'))
   assert(Math.abs(a.currentTime-.6)<.05,'seek')
   $('.studioVolume button').click()
   assert(a.muted,'mute')
   $('.transport').click();await wait(200)
   assert(!a.paused,'play')
   $('.transport').click()
   assert(a.paused,'pause')
  }
  if(n===5)assert([...document.querySelectorAll('.product audio')].every(a=>a.duration>0&&!a.controls),'tracks')
 }
 pick(4);assert($('.cue textarea')?.value==='modifié','transcription')
 const bytes=await studio.cache(false)
 for(let n=0;n<6;n++){pick(n);$('.clear').click()}
 await wait(500)
 results.push([bytes,await studio.cache(true)])
 report(JSON.stringify(results))
 }catch(e){report(JSON.stringify(results)+e.message+e.stack)}
})
