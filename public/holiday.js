(()=>{const $=s=>document.querySelector(s)
const lights=$('.lights'),snow=$('.snow')
lights.innerHTML='<svg viewBox="0 0 100 36" preserveAspectRatio="none"><path d="M0 0 Q25 34 50 0 Q75 34 100 0" fill="none" stroke="#183c31" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>'
const bulbs=innerWidth<620?12:28
for(let i=0;i<bulbs;i++){
  const x=(i+.5)/bulbs,t=x*2%1
  const bulb=document.createElement('i')
  bulb.style.cssText='left:calc('+x*100+'% - 4px);top:'+(68*t*(1-t)+3)+'px;color:'+['#ffde65','#fff7ee','#78f2c1','#ffad90'][i%4]+';animation-delay:-'+(i%5)*.63+'s'
  lights.append(bulb)
}
for(let i=0;i<66;i++){
  const flake=document.createElement('i'),size=2+Math.random()*5
  flake.style.cssText='left:'+Math.random()*100+'%;width:'+size+'px;height:'+size+'px;opacity:'+(.25+Math.random()*.56)+';animation-duration:'+(21-size*1.8)+'s;animation-delay:-'+Math.random()*20+'s'
  snow.append(flake)
}
function effects(on){
  document.body.classList.toggle('effects-off',!on)
  $('#effects').textContent=on?'❄ Effects on':'❄ Effects off'
  $('#effects').setAttribute('aria-pressed',String(on))
}
effects(localStorage.holidayEffects?localStorage.holidayEffects==='on':!matchMedia('(prefers-reduced-motion: reduce)').matches)
$('#effects').onclick=()=>{
  const on=document.body.classList.contains('effects-off')
  effects(on);localStorage.holidayEffects=on?'on':'off'
}
// A looping arrangement for bells and soft plucked chords.
function carol(ctx){
  const beat=.56, rate=24000
  const buffer=ctx.createBuffer(1,Math.round(rate*64*beat),rate), samples=buffer.getChannelData(0)
  function note(start,midi,gain,decay){
    const phase=2*Math.PI*440*2**((midi-69)/12)/rate
    const offset=Math.round(start*beat*rate)
    for(let j=0;j<rate*decay*7;j++){
      const t=j/rate,a=j*phase
      samples[(offset+j)%samples.length]+=gain*Math.min(1,t*120)*Math.exp(-t/decay)*(Math.sin(a)+.24*Math.sin(2.002*a)+.09*Math.sin(3.01*a))
    }
  }
  const A=[79,null,null,77,76,null,74,null,72,null,74,null,76,null,72,null]
  const B=[74,76,77,74,76,null,null,74,72,null,71,null,72,null,null,null]
  const melody=[...A,...B,...A,...B,74,null,null,76,77,null,74,null,76,null,null,77,79,null,74,null,76,78,79,81,83,null,84,null,83,null,81,null,79,null,null,null,...A,81,81,81,81,79,null,null,77,76,null,74,null,72,null,null,null]
  melody.forEach((pitch,i)=>{if(pitch)note(i/2,pitch,.19,.34)})
  const chords={C:[48,55,64],G:[43,55,59],F:[41,57,60],D:[50,57,66],A:[45,52,60]}
  Array.from('CGCCGCGCCGCCGCGCGGCGDGGCCGCCFGGC').forEach((key,i)=>{
    chords[key].forEach((pitch,j)=>note(i*2+[0,.53,1][j],pitch,j?.075:.13,.42))
  })
  return buffer
}
let audioContext,master,playing=false
const music=$('#music'),volume=$('#volume')
volume.oninput=()=>{if(master)master.gain.setTargetAtTime(volume.value/100,audioContext.currentTime,.04)}
const gestures=['click','touchend','keydown']
function stopAutoStart(){
  for(const event of gestures)document.removeEventListener(event,autoStart,true)
}
function syncMusic(){
  playing=audioContext?.state==='running'
  if(playing)stopAutoStart()
  music.textContent=playing?'Ⅱ Pause music':'♫ Play music'
  music.setAttribute('aria-pressed',String(playing))
}
function autoStart(event){
  if(event&&(music.contains(event.target)||event.repeat))return
  startMusic()
}
async function startMusic() {
  try{
    if(!audioContext){
      audioContext=new (window.AudioContext||window.webkitAudioContext)()
      audioContext.onstatechange=syncMusic
      master=audioContext.createGain()
      master.gain.value=volume.value/100
      master.connect(audioContext.destination)
      const source=audioContext.createBufferSource()
      source.buffer=carol(audioContext);source.loop=true;source.connect(master);source.start()
    }
    syncMusic()
    if(!playing)await audioContext.resume()
    syncMusic()
  }catch{syncMusic()}
}
music.onclick=async()=>{
  stopAutoStart()
  if(audioContext?.state==='running'){
    try{await audioContext.suspend()}finally{syncMusic()}
  }else await startMusic()
}
for(const event of gestures)document.addEventListener(event,autoStart,true)
autoStart()



})()
