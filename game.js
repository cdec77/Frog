// Adaptation web de PiX Frogger 1.1 • GPL-2.0-or-later
const $=s=>document.querySelector(s), canvas=$('canvas'),ctx=canvas.getContext('2d')
const sprites={},colors=['#bcf27c','#ffe879','#86dafa','#ff9487','#e8a4ff','#74ffef']
let count=1,players=[],mode='menu',time=0,last=0,level=1,hp=3,best=0
const target=10
let totals=[],streak=0,peak=0,peakMs=Infinity,seriesStart=0,lastBoard=0
function soloMessage(){
 $('p').textContent='Meilleure série de la partie · '+peak+'  |  Record · '+best
}
let names=['','','','']
try{const a=JSON.parse(localStorage.pixNames);if(Array.isArray(a)&&a.length===4)names=a}catch{}
let boards=[[],[]],runId,started=0,elapsed=0
boards=[[],[],[],[],[]]
try{
 const saved=JSON.parse(localStorage.pixScores9||'null')
 if(saved?.length===5&&saved.every(Array.isArray))boards=saved
 else{
  const old=JSON.parse(localStorage.pixTop50||localStorage.pixTop10||'null')
  if(old?.length===2&&old.every(Array.isArray)){boards[3]=old[0];boards[4]=old[1]}
 }
}catch{}
boards=boards.map(rows=>rows.filter(e=>e.human||!/^Ordi [1-5]$/.test(e.name)))
best=boards[0][0]?.total||0
$('#oldSolo').hidden=!boards[3].length
$('#oldRace').hidden=!boards[4].length
let goal=2,distance=3,match=null,selectedFormat=''
for(const field of [$('#goal'),$('#distance')]){
 for(let i=2;i<=10;i++)field.add(new Option(i,i))
 field.onchange=()=>send({type:'rules',goal:Number($('#goal').value),distance:Number($('#distance').value)})
}
$('#formatFilter').onchange=e=>{selectedFormat=e.target.value;showScores(2)}
function clock(){if(online)return ((match?.played||0)+Math.max(0,netTime))*1000;return elapsed+(mode==='play'?performance.now()-started:0)}
function format(ms){
 const cs=Math.floor(ms/10)
 return Math.floor(cs/6000)+':'+String(Math.floor(cs/100)%60).padStart(2,'0')+','+String(cs%100).padStart(2,'0')
}
function record(player,total,stamp,name,rounds=1){
 const index=online?2:Number(count>1),ms=stamp??Math.floor(clock()/10)*10
 lastBoard=index
 if(player>=(online?netHumans:humans))return format(ms)
 const entry={human:true,id:runId,name:name||names[player],player:player+1,total,ms}
 if(index===0){
  entry.crossings=players[0].points
  entry.clean=players[0].clean
 }else entry.rounds=rounds
 if(online){
  entry.rules=selectedFormat=goal+' × '+distance
  const others=boards[2].filter(e=>e.rules!==entry.rules)
  const scores=boards[2].filter(e=>e.rules===entry.rules)
  boards[2]=[...[...scores,entry].sort((a,b)=>a.ms-b.ms).slice(0,50),...others]
 }else boards[index]=[...boards[index].filter(e=>e.id!==runId),entry]
  .sort((a,b)=>b.total-a.total||a.ms-b.ms).slice(0,50)
 try{localStorage.pixScores9=JSON.stringify(boards)}catch{}
 return format(ms)
}
function headings(selector,columns){
 const row=$(selector);row.replaceChildren()
 for(const text of columns){const cell=document.createElement('th');cell.textContent=text;row.append(cell)}
}
function values(row,items){
 for(const item of items)row.insertCell().textContent=item??'—'
}
function showScores(index){
 ;['solo','race','netScores','oldSolo','oldRace'].forEach((id,i)=>$('#'+id).classList.toggle('chosen',index===i))
 const metrics=index===0?['Total','Sans accident','Avec accident','Série']:index<=2?['Passages','Manches gagnées']:['Passages']
 headings('#board thead tr',['#','Joueur',...metrics,'Temps'])
 const filter=$('#formatFilter')
 filter.hidden=index!==2
 let scores=boards[index]
 if(index===2){
  const formats=[...new Set(scores.map(e=>e.rules||'1 × 1'))]
  if(!formats.length)formats.push('2 × 3')
  if(!formats.includes(selectedFormat))selectedFormat=formats[0]
  filter.replaceChildren(...formats.map(f=>new Option(f==='1 × 1'?'Anciennes courses':f.replace(' × ',' manches × ')+' traversées',f)))
  filter.value=selectedFormat
  scores=scores.filter(e=>(e.rules||'1 × 1')===selectedFormat)
 }
 const body=$('#board tbody');body.replaceChildren()
 $('#board').scrollTop=0
 for(let i=0;i<50;i++){
  const e=scores[i],row=body.insertRow()
  const data=index===0?[e?.crossings,e?.clean,e?.crossings==null?null:e.crossings-e.clean,e?.total]:
   index<=2?[e?.total,e?.rounds??(e&&index===1?1:null)]:[e?.total]
  values(row,[i+1,e?e.name||'J'+e.player:null,...data,e?format(e.ms):null])
 }
 $('#info').textContent=['Le total inclut les passages avec et sans accident. Classement par meilleure série sans accident, puis par temps de cette série.','Course locale · Temps du vainqueur pour 10 traversées.','Passages de toutes les manches, même perdues. Temps total hors décomptes. Les anciens scores ne comptaient que les manches gagnées.','Archives · Ancien cumul solo sur trois vies.','Archives · Anciennes courses en une traversée.'][index]
}
$('#records').onclick=()=>{
 if(mode==='play')$('#hold').click()
 showScores(lastBoard);$('dialog').showModal()
}
$('#solo').onclick=()=>showScores(0)
$('#race').onclick=()=>showScores(1)
$('#netScores').onclick=()=>showScores(2)
$('#oldSolo').onclick=()=>showScores(3)
$('#oldRace').onclick=()=>showScores(4)
$('#close').onclick=()=>$('dialog').close()
const panel=$('#audioPanel')
let volumes=[0,55],context,gains=[],tracks=[],loop,resumeGame=false,position=0
try{
 const saved=JSON.parse(localStorage.pixVolumes)
 if(saved?.length===2&&saved.every(v=>Number.isInteger(v)&&v>=0&&v<=100))volumes=saved
}catch{}
function unlock(){
 if(!context){
  context=new AudioContext()
  gains=volumes.map(v=>{
   const node=context.createGain()
   node.gain.value=v/100
   node.connect(context.destination)
   return node
  })
  tracks=['music.mp3','1.wav','splash.wav','plouf.wav','4.wav'].map(file=>
   fetch('assets/'+file).then(r=>r.arrayBuffer()).then(b=>context.decodeAudioData(b))
    .catch(()=>{ $('#warning').hidden=false;return null }))
 }
 if(context.state!=='running')context.resume().catch(()=>$('#warning').hidden=false)
}
function audio(){
 const active=volumes[0]&&!document.hidden&&(mode==='play'||panel.open)
 if(!active){
  if(loop){position=(context.currentTime-loop.startTime)%loop.buffer.duration;loop.stop();loop=null}
  return
 }
 unlock()
 tracks[0].then(buffer=>{
  if(!buffer||loop||!volumes[0]||document.hidden||!(mode==='play'||panel.open))return
  loop=context.createBufferSource()
  loop.buffer=buffer;loop.loop=true;loop.connect(gains[0])
  loop.startTime=context.currentTime-position
  loop.start(0,position)
 })
}
function effect(i){
 if(!volumes[1])return
 unlock()
 tracks[i+1].then(buffer=>{
  if(!buffer||!volumes[1]||document.hidden)return
  const source=context.createBufferSource()
  source.buffer=buffer;source.connect(gains[1]);source.start()
 })
}
function displayVolumes(){
 $('#sound').textContent=volumes.some(Boolean)?'♫':'♫ ×'
 panel.querySelectorAll('input').forEach((input,i)=>{
  input.value=volumes[i]
  input.previousElementSibling.textContent=volumes[i]+' %'
 })
}
panel.querySelectorAll('input').forEach((input,i)=>{
 input.oninput=()=>{
  volumes[i]=input.valueAsNumber
  displayVolumes()
  try{localStorage.pixVolumes=JSON.stringify(volumes)}catch{}
  unlock()
  gains[i].gain.setTargetAtTime(volumes[i]/100,context.currentTime,.01)
  if(i===0)audio()
 }
 if(i===1)input.onchange=()=>effect(0)
})
displayVolumes()
$('#sound').onclick=()=>{
 resumeGame=mode==='play'
 panel.showModal()
 if(resumeGame)$('#hold').click()
 unlock();audio()
}
$('#done').onclick=()=>panel.close()
panel.onclose=()=>{
 if(resumeGame&&!document.hidden)$('#go').click()
 resumeGame=false;audio()
}
const keys=['ArrowUp','z','o','g','j','p']
const labels=['↑','Z','O','G','J','P']
const colorNames=['Vert','Jaune','Bleu','Rouge','Violet','Turquoise']
const touchOnly=matchMedia('(pointer:coarse)').matches||(/Android|iPhone|iPad|iPod/.test(navigator.userAgent))||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
const sides=[['ArrowLeft','ArrowRight'],['q','d'],['k','m'],['v','b']]
function mapping(i){const [left,right]=sides[i%4];return [left,bindings[i]||keys[i],right]}
const options=[...keys,'ArrowDown',' ',...'abcdefghijklmnopqrstuvwxyz0123456789'].filter((v,i,a)=>a.indexOf(v)===i)
const keyText=k=>({ArrowUp:'↑',ArrowLeft:'←',ArrowRight:'→',ArrowDown:'↓',' ':'Espace'})[k]||k.toUpperCase()
let draft=[],bindings=keys.slice(),netKey='ArrowUp'
function keySelect(k,changed){
 const sel=document.createElement('select')
 sel.setAttribute('aria-label','Touche pour avancer')
 for(const v of options)sel.add(new Option(keyText(v),v))
 sel.value=k;sel.onchange=()=>changed(sel.value)
 return sel
}
function validate(){
 const selected=Array.from(document.querySelectorAll('#names select'),s=>s.value)
 const duplicate=new Set(selected).size!==selected.length||selected.some(v=>sides.slice(0,humans).flat().includes(v))
 $('#ready').disabled=draft.length!==humans||duplicate
 $('#duplicate').hidden=!duplicate
}
let slots=[],pending=[],sim,flashUntil=0
const tint=i=>colors[slots[i]??i]
function hud(){
 $('#score').textContent=(count===1?'Série '+streak+' | ':'')+format(clock()).split(',')[0]
}
function buttons(){
 const area=$('footer')
 area.replaceChildren()
 const list=online?[me]:Array.from({length:humans},(_,i)=>i)
 area.dataset.size=list.length
 for(const i of list){
  const c=slots[i]??i,group=document.createElement('div')
  group.className='pad'
  const controls=online?['ArrowLeft',netKey,'ArrowRight']:mapping(i)
  for(const [j,d] of [2,1,3].entries()){
   const el=document.createElement('button')
   el.style.backgroundColor=colors[c]
   const arrow=['←','↑','→'][j]
   el.textContent=touchOnly?arrow:keyText(controls[j])
   el.setAttribute('aria-label',colorNames[c]+' '+['gauche','avancer','droite'][j])
   el.onpointerdown=e=>{e.preventDefault();control(i,d)}
   el.onclick=e=>{if(!e.detail)control(i,d)}
   group.append(el)
  }
  area.append(group)
 }
}
let humans=1
function localName(i){return i>=humans?'Ordi '+(i-humans+1):names[i]||'J'+(i+1)}
function botOptions(select,max,value){
 select.replaceChildren()
 for(let n=0;n<=max;n++)select.add(new Option(String(n),n))
 select.value=Math.min(value,max)
 select.disabled=max===0
}
$('#netBots').onchange=()=>send({type:'bots',n:Number($('#netBots').value)})
$('#localBots').onchange=()=>{$('p').textContent=humans+Number($('#localBots').value)>1?'Course locale · Premier à 10 traversées':'Solo · Meilleure série'}
function choose(n){
 humans=n
 botOptions($('#localBots'),4-n,Number($('#localBots').value))
 slots=Array.from({length:n},(_,i)=>i)
 totals=Array(n).fill(0);streak=peak=seriesStart=0;peakMs=Infinity;lastBoard=Number(n>1)
 elapsed=0;runId=Date.now();count=n;time=0;pending=[]
 sim=world(n);players=sim.frogs
 document.querySelectorAll('nav button').forEach((el,i)=>el.className=i===n-1?'chosen':'')
 buttons()
 $('p').textContent=n===1?'Enchaîne les traversées sans accident • Record '+best:'Premier à 10 traversées • 3 vies chacun'
 hud()
}
for(let n=1;n<=4;n++){
 const el=document.createElement('button');el.textContent=n;el.onclick=()=>choose(n);$('nav').append(el)
}
let celebrationTimer,postMatch=false
function celebrate(name,caption,detail=''){
 $('#victory span').textContent=caption
 $('#victory strong').textContent=name
 $('#victory small').textContent=detail
 $('#victory').hidden=false
}
function finalScores(title){
 const network=lastBoard===2,solo=lastBoard===0
 const results=network?mResults:players.slice(0,humans).map((p,i)=>({
  name:localName(i),passages:p.points,rounds:Number(p.points>=target),clean:p.clean
 }))
 $('#resultTitle').textContent=title
 const body=$('#results');body.replaceChildren()
 headings('#final thead tr',solo?['Joueur','Passages','Sans accident','Avec accident','Série']:['Joueur','Passages','Manches gagnées'])
 for(const r of results.slice().sort((a,b)=>b.rounds-a.rounds||b.passages-a.passages)){
  values(body.insertRow(),solo?[r.name,r.passages,r.clean,r.passages-r.clean,peak]:[r.name,r.passages,r.rounds])
 }
 $('#close').textContent=postMatch?'Retour au salon':'Fermer'
 if(postMatch&&session&&!lobby.open)lobby.showModal()
 $('#final').hidden=false
 showScores(lastBoard);$('dialog').showModal()
 pending=[];flashUntil=0
 if('serviceWorker' in navigator)navigator.serviceWorker.ready.then(r=>r.active?.postMessage('round-finished')).catch(()=>{})
}
let mResults=[]
function screen(s,title='',champion=''){
 clearTimeout(celebrationTimer)
 $('#victory').hidden=true
 if(s==='end'){
  if(champion){
   celebrate(champion,'Victoire de la partie',lastBoard===2?'Dernière manche remportée · '+goal+' manches gagnées':target+' passages')
   celebrationTimer=setTimeout(()=>{$('#victory').hidden=true;finalScores(title)},2900)
  }else queueMicrotask(()=>{if(mode==='end')finalScores(title)})
 }else $('#final').hidden=true
 if(mode==='play')elapsed=clock()
 if(s==='play')started=performance.now()
 if(s==='menu')elapsed=0
 $('#online').hidden=s!=='menu'&&s!=='end'
 $('#localBotRow').hidden=s!=='menu'
 $('#records').hidden=online
 $('#sound').disabled=online
 $('#hold').textContent=online?'Quitter':'Ⅱ'
 $('#hold').setAttribute('aria-label',online?'Quitter':'Pause')
 $('#go').hidden=false
 mode=s;audio();$('aside').hidden=s==='play';$('nav').hidden=s!=='menu'
 $('#menu').hidden=s==='menu';$('#hold').disabled=s!=='play'
 $('h1').textContent=title;$('#go').textContent=s==='pause'?'Reprendre':s==='end'?'Rejouer':'Jouer'
}
$('#go').onclick=()=>mode==='pause'?begin():profiles()
function begin(){
 if(volumes.some(Boolean))unlock()
 if(mode!=='pause'){
  const picked=draft.slice()
  choose(humans)
  count=humans+Number($('#localBots').value)
  slots=picked.concat([0,1,2,3,4,5].filter(c=>!picked.includes(c))).slice(0,count)
  totals=Array(count).fill(0);lastBoard=Number(count>1)
  sim=world(count);players=sim.frogs;buttons()
  $('p').textContent='Une pression par saut · Attends que la canne se lève'
 }
 screen('play')
}
$('#menu').onclick=()=>{choose(lastBoard===2?1:humans);screen('menu','Joueurs sur cet écran')}
$('#hold').onclick=()=>online?exitNet():screen('pause','Pause')
document.onvisibilitychange=()=>{if(document.hidden){resumeGame=false;if(mode==='play'&&!online)$('#hold').click()}audio()}
function control(i,d=1){
 if(mode!=='play')return
 if(online){if(netTime>=0)send({d});return}
 if(players[i]?.lives)pending[i]=d
}
function colorButtons(where,selected,used){
 const area=$(where);area.replaceChildren()
 colors.forEach((c,j)=>{
  const b=document.createElement('button')
  b.type='button';b.style.background=c;b.textContent=(selected.includes(j)?'✓ ':'')+colorNames[j]
  b.title=colorNames[j];b.setAttribute('aria-label',colorNames[j])
  b.disabled=used.includes(j)&&!selected.includes(j)
  b.onclick=()=>pick(j);area.append(b)
 })
}
function pick(j){
 if(profile.open){
  if(humans===1)draft=[j]
  else if(draft.includes(j))draft.splice(draft.indexOf(j),1)
  else if(draft.length<humans)draft.push(j)
  else return
  colorButtons('#localColors',draft,[])
  document.querySelectorAll('#names label').forEach((el,i)=>{
   const c=draft[i]
   el.querySelector('span').textContent=c===undefined?'J'+(i+1):'●'
   el.style.color=colors[c]||'white'
   const sel=el.querySelector('select')
   if(sel&&!sel.dataset.edited)sel.value=keys[c??i]
  })
  validate()
 }else if(lobby.open){
  if(!$('#waiting').hidden)send({type:'color',color:j})
  else{preference=j;colorButtons('#preferred',[j],[])}
 }
}
onkeydown=e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.target?.matches?.('input,select,textarea'))return
 const j=keys.indexOf(e.key.length===1?e.key.toLowerCase():e.key)
 if(j>=0&&(profile.open||lobby.open)){
  e.preventDefault();if(!e.repeat)pick(j);return
 }
 if(document.querySelector('dialog[open]'))return
 if(e.key==='Escape'&&!online){if(mode==='pause')begin();else if(mode==='play')$('#hold').click();return}
 if(mode!=='play')return
 const pressed=e.key.length===1?e.key.toLowerCase():e.key
 for(const i of online?[me]:Array.from({length:humans},(_,j)=>j)){
  const dir=(online?['ArrowLeft',netKey,'ArrowRight']:mapping(i)).indexOf(pressed)
  if(dir<0)continue
  e.preventDefault()
  if(!e.repeat)control(i,[2,1,3][dir])
  break
 }
}
let finger=null
canvas.onpointerdown=e=>{
 if(!online&&humans!==1)return
 finger={id:e.pointerId,x:e.clientX,y:e.clientY}
 canvas.setPointerCapture?.(e.pointerId)
}
canvas.onpointercancel=()=>finger=null
canvas.onpointerup=e=>{
 if(!finger||finger.id!==e.pointerId)return
 const dx=e.clientX-finger.x,dy=e.clientY-finger.y
 control(online?me:0,Math.abs(dx)>Math.max(14,Math.abs(dy))?(dx<0?2:3):1)
 finger=null
}
function feedback(events){
 for(const [type,i] of events){
  if(type==='blocked'){flashUntil=performance.now()+700;continue}
  if(type==='out')continue
  effect({hop:0,finish:3,water:2,crash:1,fly:3,heart:3}[type])
 }
}
function localStep(dt){
 botInputs(sim,humans,pending)
 const events=advance(sim,dt,pending,humans);pending=[]
 feedback(events)
 for(const [type,i,dirty] of events){
  if(type==='out'){
   screen('end',count===1?'Meilleure série · '+peak:'Plus de vies · Fin de la course')
   if(count>1)$('p').textContent=summary()
   break
  }
  if(count===1&&(type==='water'||type==='crash')){streak=0;seriesStart=clock();soloMessage()}
  if(type!=='finish')continue
  totals[i]++
  if(count===1){
   streak=dirty?0:streak+1
   const ms=Math.floor((clock()-seriesStart)/10)*10
   if(streak>peak||(streak===peak&&ms<peakMs)){peak=streak;peakMs=ms;best=Math.max(best,peak)}
   if(dirty)seriesStart=clock()
   record(0,peak,peak?peakMs:clock())
   soloMessage()
  }else if(totals[i]===target){
   screen('end',localName(i)+' gagne · '+record(i,target,undefined,localName(i)),localName(i))
   $('p').textContent=summary();break
  }
 }
}
function summary(){return totals.slice(0,humans).map((v,k)=>localName(k)+' '+v+'/'+target).join(' · ')}
function oval(x,y,w,h,color){
 ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()
}
function box(x,y,w,h,r,color){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill()
}
const paint=['#f05065','#4abac8','#af81e7','#f8aa36','#55cd83','#507ee8','#fd8550','#da599e','#c5dc40']
function painted(l,k){return paint[(l.paint+k*2)%paint.length]}
const carColors=new Map()
function paintedCar(id,color){
 const key=id+color
 if(carColors.has(key))return carColors.get(key)
 const original=sprites[id],copy=document.createElement('canvas')
 copy.width=original.width;copy.height=original.height
 const c=copy.getContext('2d');c.drawImage(original,0,0)
 const pixels=c.getImageData(0,0,copy.width,copy.height),d=pixels.data
 const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16))
 for(let i=0;i<d.length;i+=4){
  const high=Math.max(d[i],d[i+1],d[i+2]),low=Math.min(d[i],d[i+1],d[i+2])
  if(high<65||!d[i+3]||high-low<25&&high<135)continue
  const glint=low>225?.56:0
  for(let n=0;n<3;n++)d[i+n]=high*(glint+(1-glint)*rgb[n]/235)
 }
 c.putImageData(pixels,0,0);carColors.set(key,copy);return copy
}
function platform(l,x,y,w,k){
 const color=painted(l,k)
 ctx.save();ctx.translate(x,y)
 const shape=(k+l.variant)%4
 oval(0,6,w/2,18,'#085879')
 ctx.scale(w/(l.row===6?155:141),1)
 if(shape===3&&l.row===5){
  for(const z of [-14,14]){
   box(-70,z-6,139,12,6,'#fffce7');box(-62,z-4,106,7,3,color)
  }
  box(-41,-15,75,30,6,'#f2ba6e');box(-23,-12,37,24,7,'#e7fcff')
  box(3,-9,9,18,3,'#1a475c')
  ctx.restore();return
 }
 if(shape===1){
  if(l.row===6){
   for(const dy of [-13,0,13]){
    box(-76,dy-6,151,12,6,'#733919')
    box(-74,dy-5,147,7,4,'#db9247')
    oval(70,dy,5,5,'#ffcc7b')
   }
   for(const a of [-45,40])box(a,-20,6,40,2,'#f9d991')
  }else{
   box(-70,-18,140,36,6,color)
   box(-67,-15,134,30,4,'#f3c677')
   for(let a=-53;a<50;a+=18)box(a,-14,2,28,1,'#ae7038')
   box(17,-17,35,34,5,'#fff5cd');box(21,-12,9,24,3,'#377b91')
   oval(-38,0,12,12,'#ff5432');oval(-38,0,6,6,'#fff3cd')
  }
  ctx.restore();return
 }
 if(shape===2){
  if(l.row===6){
   ctx.rotate(.045)
   box(-24,-24,15,20,5,'#87512b');oval(-17,-21,8,4,'#ffc079')
   ctx.scale(1,.70)
  }else{
   ctx.beginPath();ctx.moveTo(-70,0);ctx.quadraticCurveTo(0,-38,70,0);ctx.quadraticCurveTo(0,38,-70,0)
   ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#844322';ctx.lineWidth=3;ctx.stroke()
   oval(0,0,41,12,'#703b24')
   for(const a of [-27,0,27])box(a,-12,6,24,2,'#f1ba68')
   ctx.restore();return
  }
 }
 if(l.row===6){
  box(-76,-17,152,36,13,'#67391f')
  box(-75,-15,147,26,10,'#b76832')
  box(-71,-14,140,9,5,'#df9951')
  for(let j=0;j<9;j++)box(-62+(j*39)%104,-12+j*3,15+j%3*6,2,1,j%2?'#894420':'#f1ab61')
  for(const [w,h,c] of [[10,18,'#703b23'],[8,15,'#ffc77a'],[5,10,'#b56534'],[3,7,'#ffb85b']])oval(68,1,w,h,c)
  oval(-30,1,7,5,'#824424');oval(-30,1,4,2,'#e7a458')
 }else{
  ctx.beginPath();ctx.moveTo(-71,0);ctx.quadraticCurveTo(-52,-24,-8,-20);ctx.lineTo(59,-19);ctx.quadraticCurveTo(76,0,59,19);ctx.lineTo(-8,20);ctx.quadraticCurveTo(-52,24,-71,0)
  ctx.fillStyle=color;ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#ffedbb';ctx.stroke()
  box(-44,-14,99,28,10,'#813b28')
  for(let j=-38;j<=43;j+=16)box(j,-12,13,24,3,'#edac61')
  box(-31,-14,7,28,2,'#fff0c1');box(28,-14,7,28,2,'#fff0c1')
  box(59,-7,14,14,3,'#34465b')
  for(let j=0;j<3;j++)box(75+j*3,j*9-10,13,2,1,'#b8f5ff')
 }
 ctx.restore()
}
function accident(p,i){
 const t=1-p.delay/.34
 ctx.save();ctx.translate(p.x,p.row*50+25)
 ctx.globalAlpha=Math.min(1,(1-t)*3)
 if(p.water){
  for(let j=0;j<2;j++){
   ctx.strokeStyle='#e7ffff';ctx.lineWidth=3;ctx.beginPath()
   ctx.ellipse(0,0,12+t*37-j*8,6+t*18-j*4,0,0,Math.PI*2);ctx.stroke()
  }
  for(let j=0;j<9;j++)oval((j-4)*12*t,-Math.sin(Math.PI*t)*(22+j%3*14),3,5,'#b4ffff')
 }else{
  ctx.beginPath()
  for(let j=0;j<24;j++){
   const r=(j%2?24:49)*(1+t*.3)
   ctx.lineTo(Math.cos(j*Math.PI/12)*r,Math.sin(j*Math.PI/12)*r*.76)
  }
  ctx.closePath();ctx.fillStyle='#ffce37';ctx.fill();ctx.strokeStyle='#bb341d';ctx.lineWidth=3;ctx.stroke()
  ctx.drawImage(sprites[50+2*i],-37,-10,74,20)
  for(const x of [-10,10]){
   ctx.font='bold 20px sans-serif';ctx.fillStyle='#182a1c';ctx.fillText('×',x-6,1)
  }
 }
 ctx.restore()
}
function nameTags(){
 if(count===1)return
 const used=[]
 ctx.save()
 ctx.font='bold 15px system-ui'
 ctx.textAlign='center'
 for(const [i,p] of players.entries()){
  if(!p.lives)continue
  const name=(online||lastBoard===2?remoteNames[i]:localName(i))||'J'+(i+1)
  const mine=online&&me===i
  const label=(mine?'★ ':'')+name+(online?' · '+match.progress[i]+'/'+distance+' ⚑'+match.wins[i]:lastBoard===2?'':' · '+totals[i]+'/'+target)
  const w=Math.min(176,ctx.measureText(label).width+14)
  const x=Math.max(w/2+2,Math.min(638-w/2,p.x))
  const base=Math.max(2,p.row*50-(p.jump>0?33:22))
  let y=base
  for(let n=0;n<28;n++){
   const attempt=base+(n%2?1:-1)*Math.ceil(n/2)*24
   if(attempt>=1&&attempt<578&&!used.some(a=>Math.abs(a.y-attempt)<23&&Math.abs(a.x-x)<(a.w+w)/2+2)){
    y=attempt;break
   }
  }
  used.push({x,y,w})
  if(y!==base||x!==p.x){
   ctx.strokeStyle=tint(i);ctx.lineWidth=1.5;ctx.beginPath()
   ctx.moveTo(x,y+11);ctx.lineTo(p.x,p.row*50+4);ctx.stroke()
  }
  box(x-w/2,y,w,21,7,mine?tint(i):'#081f1df2')
  ctx.fillStyle=mine?'#081f1d':tint(i)
  ctx.fillText(label,x,y+16,w-8)
 }
 ctx.restore()
}
function bike(x,y,d,side,color){
 ctx.save();ctx.translate(x,y);ctx.scale(d,1)
 oval(0,5,34,14,'#1c253477')
 for(const a of [-24,24]){
  box(a-10,-6,20,12,5,'#18212c');box(a-7,-3,14,3,1,'#667180')
 }
 if(side){
  box(-20,10,39,14,7,'#ffb83c');box(-14,12,17,10,5,'#51313b')
  oval(-5,17,5,5,'#ede7d6');box(-14,23,17,4,2,'#263143')
 }
 box(-23,-9,45,18,8,color);box(-20,-6,23,12,5,'#303440')
 box(12,-16,4,32,2,'#252434');box(20,-5,6,10,3,'#fff6ab')
 oval(-2,0,11,12,'#273b50');oval(2,0,9,9,'#ffec57');box(5,-6,5,12,3,'#364550')
 ctx.restore()
}
function trace(path,fill,edge,width=1.6){
 const shape=new Path2D(path)
 if(fill){ctx.fillStyle=fill;ctx.fill(shape)}
 if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke(shape)}
}
function lily(l,x,y,k){
 const {solid,remaining,alpha}=padState(l,k)
 if(alpha<=0)return
 ctx.save();ctx.translate(x,y)
 ctx.globalAlpha=solid?1:alpha*.71
 const size=.32+.68*alpha
 ctx.scale(size,size)
 oval(0,4,38,19,'#035b69')
 trace('M0 0 L32 -10 C11 -32 -47 -17 -35 6 C-28 25 37 25 36 -1 Z','#65c947','#296a34',2)
 trace('M-29 -6 Q-9 -21 19 -12 M-24 8 L0 0 L-12 -13 M0 0 L9 14 M0 0 L-31 -1',null,'#b1eb69',1.8)
 if(k%2===0){
  for(let i=0;i<5;i++){
   ctx.save();ctx.translate(-9,-5);ctx.rotate(i*1.257)
   oval(0,-5,3.8,6,'#ffe7f3');oval(0,-4,2,4,'#ff95bd');ctx.restore()
  }
  oval(-9,-5,3,3,'#ffcf33')
 }
 if(solid){
  ctx.beginPath();ctx.ellipse(0,0,36,19,0,-Math.PI/2,Math.PI*2*remaining/1.5-Math.PI/2)
  ctx.strokeStyle=remaining<.4?'#ff8b38':'#ecff94';ctx.lineWidth=3;ctx.stroke()
 }
 ctx.restore()
}
function prize(x,y,type){
 if(x===null)return
 ctx.save();ctx.translate(x,y+Math.sin(sim.t*5)*2)
 oval(0,1,16,16,'#0e333fd1')
 if(type==='fly'){
  const flap=3+Math.abs(Math.sin(sim.t*24))*4
  oval(-8,-3,6,flap,'#e1fffc');oval(8,-3,6,flap,'#e1fffc')
  oval(0,2,6,9,'#ffb300');oval(-1,0,4,6,'#ffed50')
  box(-5,3,10,2,1,'#975209');oval(0,-7,5,5,'#ffec70')
  for(const a of [-3,3])oval(a,-8,2,2,'#432609')
  trace('M9 -17 L10 -13 L15 -12 L10 -11 L9 -7 L8 -11 L4 -12 L8 -13 Z','#fff87b')
 }else{
  trace('M0 11 C-25 -4 -7 -17 0 -7 C7 -17 25 -4 0 11Z','#ff3658','#fff3e4',2)
  oval(-6,-5,2.4,1.5,'white')
 }
 ctx.restore()
}
function angler(angle){
 const ink='#382934'
 ctx.save();ctx.translate(8,0)
 ctx.lineJoin='round';ctx.lineCap='round'
 oval(24,16,32,8,'#442e2477')
 trace('M5 10 L7 -8 Q16 -22 31 -15 L42 5 L35 17 Z','#27627b',ink,2)
 trace('M13 -10 L25 -10 L31 8 L39 -1 L42 14 L12 13Z','#ef8733',ink)
 trace('M11 7 Q17 -1 31 5 L43 11 L39 19 L19 18 Q9 18 11 7Z','#405438',ink,2)
 trace('M35 10 L45 9 L47 14 Q59 14 54 21 L35 21Z','#573e30',ink)
 box(35,19,20,3,1,ink)
 trace('M8 -24 Q4 -49 27 -47 Q45 -46 43 -28 Q54 -23 44 -18 Q42 -4 23 -6 Q4 -7 8 -24Z','#f4ac70',ink,2)
 oval(13,-23,6,7,'#ffc386');oval(12,-23,3,4,'#d67550')
 trace('M14 -26 Q18 -9 30 -18 Q35 -13 45 -19 Q47 -4 32 -1 L29 -4 Q12 1 11 -18Z','#eae1cb',ink,1.5)
 trace('M19 -12 Q25 -20 36 -16 Q42 -20 48 -13 Q41 -11 35 -13 Q26 -9 19 -12Z','#fffbea',ink,1.1)
 oval(36,-27,6,8,'#fffdf7');oval(39,-26-angle*3,3,4,ink);oval(40,-28-angle*3,1,1,'white')
 trace('M28 -34 Q33 -38 40 -35',null,ink,2.6)
 oval(43,-21,6,4,'#ffae79');oval(24,-22,5,3,'#ed865e')
 trace('M4 -38 L8 -50 Q10 -57 27 -55 Q38 -55 40 -39Z','#53846e',ink,2)
 trace('M6 -44 L40 -47 L42 -39 L5 -35Z','#ed9e39',ink)
 trace('M-2 -37 Q21 -43 50 -40 Q56 -35 44 -34 Q7 -27 -2 -37Z','#9ec274',ink,2)
 trace('M9 -46 Q-2 -52 3 -60 Q13 -59 9 -46Z','#f04442',ink)
 ctx.translate(27,0);ctx.rotate(-angle*.76)
 trace('M-8 -7 Q-16 0 -7 5 L8 7 L13 -3Z','#5489a4',ink,2)
 oval(13,1,7,6,ink);oval(13,1,5,5,'#ffc389')
 oval(18,9,6,6,ink);oval(18,9,4,4,'#ffb53b')
 ctx.restore()
}
function vehicle(x,y,w,id,k,l){
 ctx.save();ctx.translate(x,y);ctx.scale(l.v>0?1:-1,1)
 const color=painted(l,k),style=(k+l.seed)%6
 if(l.kind==='bike'){
  ctx.restore()
  if(style%3!==2){bike(x,y,Math.sign(l.v),style%3===1,color);return}
  ctx.save();ctx.translate(x,y);ctx.scale(l.v>0?1:-1,1)
  for(const end of [-24,24])box(end-9,-6,18,12,4,'#142234')
  trace('M-28 0 L-17 -12 L8 -11 L27 0 L8 11 L-17 12Z',color,'#132b46',2)
  box(-20,-6,20,12,5,'#245274');box(11,-15,4,30,2,'#223041')
  oval(-2,0,10,10,'#ed3763');box(1,-8,6,16,3,'#102634');oval(22,0,4,4,'#fffad1')
 }else if(style===0||style===3){
  ctx.scale(w/88,1)
  box(-44,-19,88,41,9,'#293648')
  for(const a of [-30,18])for(const b of [-22,16])box(a,b,13,6,2,'#172235')
  box(-43,-19,86,37,8,style?color:'#f3ede1')
  box(6,-16,18,31,5,'#203653');box(9,-12,9,22,4,'#4e8d9f')
  if(style){
   box(-39,-15,39,29,4,'#70443c')
   for(let q=-11;q<=11;q+=7)box(-36,q,33,4,1,'#cc8950')
  }else{
   box(-26,-4,22,8,1,'#ea3546');box(-19,-11,8,22,1,'#ea3546')
   box(0,-14,6,14,2,'#3685ff');box(0,0,6,14,2,'#ff3045')
  }
  for(const b of [-14,9])box(38,b,5,6,2,'#fffdab')
 }else ctx.drawImage(paintedCar(id,color),-w/2,-sprites[id].height/2)
 ctx.restore()
}
function fisher(l,y){
 const angle=rod(l,sim.t),open=angle===1
 ctx.save();ctx.translate(l.side?640:0,y);ctx.scale(l.side?-1:1,1)
 for(let x=0;x<640;x+=32)box(x,-18,30,36,4,'#b5844a')
 ctx.strokeStyle=open?'#92ff7a':'#ff7162';ctx.lineWidth=4
 ctx.setLineDash([12,7]);ctx.beginPath();ctx.moveTo(55,0);ctx.lineTo(640,0);ctx.stroke();ctx.setLineDash([])
 angler(angle)
 const end=152-angle*84,tip=-angle*70
 ctx.strokeStyle='#30222a';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(35+13*Math.cos(angle*.76),1-13*Math.sin(angle*.76));ctx.quadraticCurveTo(end-35,tip-15,end,tip);ctx.stroke()
 ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(end,tip);ctx.lineTo(end+14,tip+12);ctx.stroke()
 if(angle<1){ctx.strokeStyle='#fff4cd';ctx.beginPath();ctx.moveTo(end,tip);ctx.lineTo(640,tip);ctx.stroke()}
 oval(end+14,tip+12,5,5,'#ff4426')
 ctx.restore()
 box(258,y-14,124,28,8,open?'#105332':'#712e23')
 ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 16px system-ui'
 ctx.fillText(open?'↑ PASSE':'× ATTENDS',320,y+6)
}
function terrain(){
 const gates=[]
 for(let a=Math.floor(sim.cam)-3;a<=Math.ceil(sim.cam)+11+Math.ceil(extra/50);a++){
  const y=Math.round(501+(sim.cam-a)*50),l=a<0?{kind:'grass'}:sim.tiles[a%PATH]
  if(l.kind==='grass'){
   ctx.drawImage(sprites[200],0,y-25)
   if(a>0&&a%PATH===0){
    for(let n=0;n<64;n++)box(n*10,y-23,10,7,0,n%2?'#203425':'#f9ffe4')
    box(234,y-16,172,34,14,'#10372b');ctx.textAlign='center';ctx.font='bold 20px system-ui';ctx.fillStyle='#edffb1'
    ctx.fillText('Passage '+(a/PATH),320,y+8)
   }
  }else if(l.kind==='gate'||l.kind==='water'){
   ctx.fillStyle='#088da6';ctx.fillRect(0,y-25,640,50)
   for(let j=0;j<39;j++)box((j*79+sim.t*25)%665-20,y-24+j*17%46,7+j%15,2,1,'#99f4ff99')
   if(l.kind==='gate')gates.push([l,y])
   else obstacles(l,sim.t,(x,w,id,k)=>l.pads?lily(l,x,y,k):platform(l,x,y,w,k),true)
  }else{
   ctx.drawImage(sprites[a%2?201:203],0,y-25)
   obstacles(l,sim.t,(x,w,id,k)=>vehicle(x,y,w,id,k,l))
  }
  if(l.reward)prize(rewardX(l,sim.t,a),y,l.reward.type)
 }
 for(const pair of gates)fisher(...pair)
}
function hearts(){
 ctx.save();ctx.textAlign='left';ctx.font='bold 22px system-ui'
 const cols=Math.ceil(count/3),rows=Math.min(3,count)
 box(634-112*cols,5,112*cols,rows*27+6,10,'#09221fdf')
 players.forEach((p,i)=>{
  const x=640-112*cols+112*Math.floor(i/3),y=29+i%3*27
  ctx.fillStyle=tint(i);ctx.fillText(touchOnly||online||i>=humans?'●':keyText(bindings[i]||'↑'),x,y,24)
  ctx.fillStyle=p.delay>0?'#fff':'#ff686e'
  ctx.fillText(p.lives>3?'♥ × '+p.lives:'♥'.repeat(p.lives)+'♡'.repeat(3-p.lives),x+27,y,78)
 })
 ctx.restore()
}
let extra=0
function fitBoard(){
 const r=canvas.getBoundingClientRect()
 if(!r.width||!r.height)return
 extra=Math.max(0,Math.round(640*r.height/r.width)-600)
 const ratio=Math.max(1,Math.min(2,Math.ceil(r.width/640)))
 if(canvas.width!==640*ratio||canvas.height!==(600+extra)*ratio){
  canvas.width=640*ratio;canvas.height=(600+extra)*ratio
 }
 ctx.setTransform(ratio,0,0,ratio,0,0)
}
new ResizeObserver(fitBoard).observe(canvas)
fitBoard()
function frame(now){
 const dt=Math.max(0,Math.min(.045,(now-last)/1000));last=now
 if(mode==='play'&&!online)localStep(dt)
 ctx.save();ctx.translate(0,extra);terrain()
 players.forEach((p,i)=>{
  if(!p.lives&&!p.delay)return
  const c=slots[i],jump=p.jump>0,h=jump?59:42
  p.row=Math.min(10.98,(501+(sim.cam-p.pos)*50-25)/50)
  ctx.save()
  if(p.delay>0)accident(p,c)
  else{
   const y=p.row*50+25
   if(p.shield>0){
    oval(p.x,y,27,24,p.golden?'#ffde47ba':'#cffffc85')
    if(Math.floor(p.shield*9)%2)ctx.globalAlpha=.27
   }
   ctx.drawImage(sprites[900],p.x-21,y-18,46,42)
   ctx.drawImage(sprites[50+2*c+Number(jump)],p.x-22,y-h/2,44,h)
  }
  if(p.pop>0){
   ctx.globalAlpha=1;ctx.font='bold 17px system-ui';ctx.textAlign='center'
   const msg=p.bonus==='heart'?'+1 ♥':'★ 2 s'
   box(p.x-28,p.row*50-36,56,24,9,'#122333');ctx.fillStyle='#ffec84';ctx.fillText(msg,p.x,p.row*50-18)
  }
  ctx.restore()
 })
 nameTags();ctx.restore();hearts();hud()
 if(now<flashUntil){box(193,555+extra,254,36,10,'#771d17');ctx.fillStyle='white';ctx.textAlign='center';ctx.fillText('Attends la canne levée',320,578+extra)}
 requestAnimationFrame(frame)
}
let netHumans=0,preference=0,roomSlots=[],session=null,online=false,me=0,netTime=0,remoteNames=[],code=''
const lobby=$('#lobby'),profile=$('#profile')
function profiles(){
 draft=[];$('#duplicate').hidden=true;$('#ready').disabled=true;colorButtons('#localColors',[],[])
 const list=$('#names');list.replaceChildren()
 for(let i=0;i<humans;i++){
  const input=document.createElement('input')
  input.maxLength=16;input.placeholder='Joueur '+(i+1);input.value=names[i]||''
  const label=document.createElement('label')
  const span=document.createElement('span');span.textContent='J'+(i+1);label.append(span,input)
  if(!touchOnly){
   const select=keySelect(keys[i],()=>{select.dataset.edited='1';validate()})
   for(const opt of Array.from(select.options))if(sides.slice(0,humans).flat().includes(opt.value))opt.remove()
   label.append(sides[i][0]==='ArrowLeft'?'←':sides[i][0].toUpperCase(),select,sides[i][1]==='ArrowRight'?'→':sides[i][1].toUpperCase())
  }
  list.append(label)
 }
 profile.showModal()
}
function saveNames(){
 try{localStorage.pixNames=JSON.stringify(names)}catch{}
}
$('#profile').onsubmit=e=>{
 e.preventDefault()
 if(draft.length!==humans||$('#ready').disabled)return
 bindings=touchOnly?draft.map(c=>keys[c]):Array.from(document.querySelectorAll('#names select'),s=>s.value)
 document.querySelectorAll('#names input').forEach((el,i)=>names[i]=el.value.trim())
 saveNames();profile.close();begin()
}
$('#back').onclick=()=>profile.close()
function message(text){$('#status').textContent=text}
function disconnect(){
 const s=session;session=null;s?.close()
 $('#entry').hidden=false;$('#waiting').hidden=true
 $('#create').disabled=$('#join').disabled=false
}
function exitNet(){
 disconnect();online=false;postMatch=false
 choose(1);screen('menu','Joueurs sur cet écran')
}
$('#helpColor').textContent=touchOnly?'Choisis une couleur par joueur.':'Choisis une couleur et une touche par joueur.'
if(!touchOnly)$('#networkKey').append('Ma touche ',keySelect(netKey,v=>netKey=v))
function openLobby(){
 if(mode==='play'||online)return
 $('#nickname').value=names[0]||''
 colorButtons('#preferred',[preference],[]);message('');lobby.showModal()
}
$('#online').onclick=openLobby
$('#leave').onclick=()=>lobby.close()
lobby.onclose=()=>{
 if(!online){
  if(postMatch)exitNet()
  else disconnect()
 }
}
function fail(text){
 if(online||postMatch)exitNet()
 else disconnect()
 if(!lobby.open)lobby.showModal()
 message(text)
}
function send(data){session?.send(data)}
function connect(type){
 const name=$('#nickname').value.trim(),key=$('#key').value.trim().toUpperCase()
 if(!name)return message('Entre ton nom.')
 if(type==='join'&&!/^[A-Z2-9]{6}$/.test(key))return message('Entre les 6 caractères du code.')
 names[0]=name;saveNames()
 if(!/^https?:$/.test(location.protocol))return message('Ouvre le jeu depuis GitHub Pages.')
 $('#create').disabled=$('#join').disabled=true;message('Connexion…')
 try{
  const room=new RaceRoom(type==='create',key,name,m=>{
   if(session===room)receive(m)
  },preference)
  session=room
 }catch{fail('WebRTC indisponible sur ce navigateur.')}
}
function receive(m){
  if(m.type==='error')return fail(m.message)
  if(m.type==='room'){
   code=m.code;me=m.me;remoteNames=m.names
   netHumans=m.names.length-m.bots
   roomSlots=m.slots
   botOptions($('#netBots'),6-m.names.length+m.bots,m.bots)
   if(me!==0)$('#netBots').disabled=true
   colorButtons('#netColors',[roomSlots[me]],roomSlots.slice(0,roomSlots.length-m.bots))
   goal=m.goal;distance=m.distance
   $('#goal').value=goal;$('#distance').value=distance
   $('#goal').disabled=$('#distance').disabled=me!==0
   $('#entry').hidden=true;$('#waiting').hidden=false
   $('#roomCode').textContent=code
   $('#capacity').textContent=m.names.length+' / 6 joueurs';$('#roster').replaceChildren()
   m.names.forEach((name,i)=>{
    const line=document.createElement('div')
    line.textContent='J'+(i+1)+' · '+name+(i===me?' (toi)':'')
    line.textContent+=' · '+colorNames[roomSlots[i]];line.style.color=colors[roomSlots[i]];$('#roster').append(line)
   })
   $('#launch').textContent=postMatch?'Rejouer dans ce salon':'Lancer la course'
   $('#leave').textContent='Quitter le salon'
   $('#launch').hidden=me!==0;$('#launch').disabled=m.names.length<2
   message(me?'En attente du départ…':m.names.length<2?'Invite un joueur ou ajoute un ordinateur.':'Prêt à lancer la course.')
  }
  if(m.type==='state'){
   if(!online){
    match=null;online=true;postMatch=false
    if($('dialog').open)$('dialog').close()
    lobby.close();choose(1);count=remoteNames.length
    screen('play');$('#hold').textContent='Quitter'
    slots=roomSlots.slice();buttons()
   }
   if(match&&m.round!==match.round)effect(3)
   if(m.previous>=0&&m.t< -3)celebrate(remoteNames[m.previous],'Victoire de la manche '+(m.round-1),m.wins[m.previous]+' / '+goal+' manches gagnées')
   else $('#victory').hidden=true
   match=m
   netTime=m.t
   sim=m.world;players=sim.frogs
   feedback(m.events)
   const title=netTime<0?(m.previous>=0?remoteNames[m.previous]+' remporte la manche ! · ':m.previous===-2?'Manche nulle · ':'')+'Départ dans '+Math.ceil(-netTime):'Manche '+m.round+' · '+distance+' traversées'
   $('p').textContent=title+' · ⚑ '+goal+' manches gagnantes'
  }
  if(m.type==='win'){
   if(m.world){sim=m.world;players=sim.frogs}
   lastBoard=2;selectedFormat=goal+' × '+distance
   mResults=m.wins.slice(0,netHumans).map((rounds,i)=>({name:remoteNames[i],rounds,passages:m.passages[i]}))
   const winner=remoteNames[m.winner]
   if(m.winner>=0){record(m.winner,m.passages[m.winner],m.ms,winner,m.wins[m.winner]);effect(3)}
   postMatch=true;online=false;elapsed=m.ms
   screen('end',m.winner<0?'Tous les joueurs sont éliminés':winner+' gagne · '+format(m.ms),winner)
   elapsed=m.ms;$('#go').hidden=true;$('#menu').hidden=true;$('#online').hidden=true
   $('p').textContent=m.wins.slice(0,netHumans).map((n,i)=>remoteNames[i]+' '+n).join(' · ')
  }
}
$('#create').onclick=()=>connect('create')
$('#join').onclick=()=>connect('join')
$('#launch').onclick=()=>{if(volumes.some(Boolean))unlock();send({type:'start'})}
$('#copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(code);message('Code copié.')}catch{message('Copie ce code : '+code)}
}
$('#share').onclick=async()=>{
 const url=location.origin+location.pathname+'#salon='+code
 try{
  if(navigator.share)await navigator.share({text:'PiX Frogger · Code '+code,url})
  else{await navigator.clipboard.writeText(url);message('Lien copié.')}
 }catch(e){if(e.name!=='AbortError')message(url)}
}
function invitation(){
 const match=location.hash.match(/^#salon=([A-Z2-9]{6})$/i)
 if(match&&!online&&mode==='menu'){
  $('#key').value=match[1].toUpperCase()
  history.replaceState(null,'',location.pathname);openLobby()
 }
}
window.addEventListener('hashchange',invitation)

choose(1);$('#hold').disabled=true
Promise.all([50,51,52,53,54,55,56,57,100,101,102,103,104,105,106,200,201,202,203,205,206,900].map(id=>{
 const img=sprites[id]=new Image();img.src='assets/'+id+'.png';return img.decode()
})).then(()=>{
 for(let i=0;i<4;i++){
  const source=sprites[50+i%2],copy=document.createElement('canvas')
  copy.width=source.width;copy.height=source.height
  const g=copy.getContext('2d');g.drawImage(source,0,0)
  const pixels=g.getImageData(0,0,copy.width,copy.height),d=pixels.data
  for(let k=0;k<d.length;k+=4){
   const green=d[k+1]
   if(green>d[k]&&green>d[k+2]){
    d[k+2]=green
    if(i<2){d[k+1]=d[k];d[k]=green*.82}
   }
  }
  g.putImageData(pixels,0,0);sprites[58+i]=copy
 }
 $('#online').disabled=false;invitation();$('#go').disabled=false;$('#go').textContent='Jouer';requestAnimationFrame(frame)})
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js')
