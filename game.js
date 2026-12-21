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
function record(player,total,stamp,name){
 const index=online?2:Number(count>1),ms=stamp??Math.floor(clock()/10)*10
 lastBoard=index
 const entry={id:runId,name:name||names[player],player:player+1,total,ms}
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
function showScores(index){
 ;['solo','race','netScores','oldSolo','oldRace'].forEach((id,i)=>$('#'+id).classList.toggle('chosen',index===i))
 $('thead th:nth-child(3)').textContent=index===0?'Série':'Traversées'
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
 const body=$('tbody');body.replaceChildren()
 $('#board').scrollTop=0
 for(let i=0;i<50;i++){
  const e=scores[i],row=body.insertRow()
  for(const v of [i+1,e?e.name||'J'+e.player:'—',e?.total??'—',e?format(e.ms):'—'])row.insertCell().textContent=v
 }
 $('#info').textContent=['Meilleure série sans accident par partie. À égalité, la série la plus rapide gagne.','Course locale · Temps du vainqueur pour 10 traversées.','Temps total hors décomptes. Traversées des manches gagnées uniquement.','Archives · Ancien cumul solo sur trois vies.','Archives · Anciennes courses en une traversée.'][index]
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
let slots=[],pending=[],sim,flashUntil=0
const tint=i=>colors[slots[i]??i]
function hud(){
 $('#score').textContent=(count===1?'Série '+streak+' | ':'')+format(clock()).split(',')[0]
}
function buttons(){
 $('footer').replaceChildren()
 for(const i of online?[me]:Array.from({length:count},(_,i)=>i)){
  const el=document.createElement('button'),c=slots[i]??i
  el.style.background=colors[c]
  el.textContent=labels[c]+' ↑'
  if(c===0)el.textContent='↑'
  el.setAttribute('aria-label',colorNames[c]+' · Avancer')
  el.onpointerdown=e=>{e.preventDefault();control(i)}
  el.onclick=e=>{if(!e.detail)control(i)}
  $('footer').append(el)
 }
}
function choose(n){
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
function screen(s,title=''){
 if(mode==='play')elapsed=clock()
 if(s==='play')started=performance.now()
 if(s==='menu')elapsed=0
 $('#online').hidden=s!=='menu'&&s!=='end'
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
  const picked=slots.slice()
  choose(count);slots=picked;buttons()
  $('p').textContent='Une pression par saut · Attends que la canne se lève'
 }
 screen('play')
}
$('#menu').onclick=()=>{choose(lastBoard===2?1:count);screen('menu','Nombre de joueurs')}
$('#hold').onclick=()=>online?exitNet():screen('pause','Pause')
document.onvisibilitychange=()=>{if(document.hidden){resumeGame=false;if(mode==='play'&&!online)$('#hold').click()}audio()}
function control(i){
 if(mode!=='play')return
 if(online){if(netTime>=0)send({d:1});return}
 if(players[i]?.lives)pending[i]=true
}
function colorButtons(where,selected,used){
 const area=$(where);area.replaceChildren()
 colors.forEach((c,j)=>{
  const b=document.createElement('button')
  b.type='button';b.style.background=c;b.textContent=(selected.includes(j)?'✓ ':'')+labels[j]
  b.title=colorNames[j];b.setAttribute('aria-label',colorNames[j]+' '+labels[j])
  b.disabled=used.includes(j)&&!selected.includes(j)
  b.onclick=()=>pick(j);area.append(b)
 })
}
function pick(j){
 if(profile.open){
  if(slots.includes(j))slots.splice(slots.indexOf(j),1)
  else if(slots.length<count)slots.push(j)
  else return
  colorButtons('#localColors',slots,[])
  $('#ready').disabled=slots.length!==count
  document.querySelectorAll('#names label').forEach((el,i)=>{
   const c=slots[i]
   el.querySelector('span').textContent=c===undefined?'J'+(i+1):labels[c]
   el.style.color=colors[c]||'white'
  })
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
 if(mode!=='play'||j<0)return
 e.preventDefault()
 const i=slots.indexOf(j)
 if(!e.repeat&&i>=0&&(!online||i===me))control(i)
}
canvas.onpointerdown=()=>{if(online||count===1)control(online?me:0)}
function feedback(events){
 for(const [type,i] of events){
  if(type==='blocked'){flashUntil=performance.now()+700;continue}
  if(type==='out')continue
  effect({hop:0,finish:3,water:2,crash:1}[type])
 }
}
function localStep(dt){
 const events=advance(sim,dt,pending);pending=[]
 feedback(events)
 for(const [type,i] of events){
  if(type==='out'){
   screen('end',count===1?'Meilleure série · '+peak:'Plus de vies · Fin de la course')
   if(count>1)$('p').textContent=summary()
   break
  }
  if(count===1&&(type==='water'||type==='crash')){streak=0;seriesStart=clock();soloMessage()}
  if(type!=='finish')continue
  totals[i]++
  if(count===1){
   streak++
   const ms=Math.floor((clock()-seriesStart)/10)*10
   if(streak>peak||(streak===peak&&ms<peakMs)){
    peak=streak;peakMs=ms;best=Math.max(best,peak);record(0,peak,ms)
   }
   soloMessage()
  }else if(totals[i]===target){
   screen('end',(names[i]||'J'+(i+1))+' gagne · '+record(i,target))
   $('p').textContent=summary();break
  }
 }
}
function summary(){return totals.map((v,k)=>(names[k]||'J'+(k+1))+' '+v+'/'+target).join(' · ')}
function oval(x,y,w,h,color){
 ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()
}
function box(x,y,w,h,r,color){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill()
}
function platform(l,x,y){
 ctx.save();ctx.translate(x,y)
 oval(0,6,l.width/2,18,'#085879')
 if(l.row===6){
  box(-76,-17,152,36,13,'#67391f')
  box(-75,-15,147,26,10,'#b76832')
  box(-71,-14,140,9,5,'#df9951')
  for(let j=0;j<9;j++)box(-62+(j*39)%104,-12+j*3,15+j%3*6,2,1,j%2?'#894420':'#f1ab61')
  for(const [w,h,c] of [[10,18,'#703b23'],[8,15,'#ffc77a'],[5,10,'#b56534'],[3,7,'#ffb85b']])oval(68,1,w,h,c)
  oval(-30,1,7,5,'#824424');oval(-30,1,4,2,'#e7a458')
 }else{
  ctx.beginPath();ctx.moveTo(-71,0);ctx.quadraticCurveTo(-52,-24,-8,-20);ctx.lineTo(59,-19);ctx.quadraticCurveTo(76,0,59,19);ctx.lineTo(-8,20);ctx.quadraticCurveTo(-52,24,-71,0)
  ctx.fillStyle='#ff6238';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#ffedbb';ctx.stroke()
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
  const name=(online||lastBoard===2?remoteNames[i]:names[i])||'J'+(i+1)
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
function bike(x,y,d,side){
 ctx.save();ctx.translate(x,y);ctx.scale(d,1)
 oval(0,5,34,14,'#1c253477')
 for(const a of [-24,24]){
  box(a-10,-6,20,12,5,'#18212c');box(a-7,-3,14,3,1,'#667180')
 }
 if(side){
  box(-20,10,39,14,7,'#ffb83c');box(-14,12,17,10,5,'#51313b')
  oval(-5,17,5,5,'#ede7d6');box(-14,23,17,4,2,'#263143')
 }
 box(-23,-9,45,18,8,'#ff7024');box(-20,-6,23,12,5,'#303440')
 box(12,-16,4,32,2,'#252434');box(20,-5,6,10,3,'#fff6ab')
 oval(-2,0,11,12,'#273b50');oval(2,0,9,9,'#ffec57');box(5,-6,5,12,3,'#364550')
 ctx.restore()
}
function fisher(l,y){
 const angle=rod(l,sim.t),open=angle===1
 ctx.save();ctx.translate(l.side?640:0,y);ctx.scale(l.side?-1:1,1)
 for(let x=0;x<640;x+=32)box(x,-18,30,36,4,'#b5844a')
 ctx.strokeStyle=open?'#92ff7a':'#ff7162';ctx.lineWidth=4
 ctx.setLineDash([12,7]);ctx.beginPath();ctx.moveTo(55,0);ctx.lineTo(640,0);ctx.stroke();ctx.setLineDash([])
 oval(25,4,24,17,'#553e2d');oval(27,0,15,14,'#18475e')
 oval(32,-10,11,11,'#ffd3a0');box(15,-19,36,7,3,'#ffba3a');box(19,-27,22,10,4,'#ffdc7f')
 oval(39,-9,2,2,'#182129')
 const end=152-angle*84,tip=-angle*70
 ctx.strokeStyle='#30222a';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(36,5);ctx.lineTo(end,tip);ctx.stroke()
 ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(end,tip);ctx.lineTo(end+14,tip+12);ctx.stroke()
 oval(end+14,tip+12,5,5,'#ff4426')
 ctx.restore()
 box(258,y-14,124,28,8,open?'#105332':'#712e23')
 ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 16px system-ui'
 ctx.fillText(open?'↑ PASSE':'× ATTENDS',320,y+6)
}
function terrain(){
 const gates=[]
 for(let a=Math.floor(sim.cam)-3;a<=Math.ceil(sim.cam)+11;a++){
  const y=Math.round(501+(sim.cam-a)*50),l=a<0?{kind:'grass'}:sim.tiles[a%PATH]
  if(l.kind==='grass'){
   ctx.drawImage(sprites[a%PATH===0&&a>0?206:200],0,y-25)
  }else if(l.kind==='gate'||l.kind==='water'){
   ctx.fillStyle='#088da6';ctx.fillRect(0,y-25,640,50)
   for(let j=0;j<39;j++)box((j*79+sim.t*25)%665-20,y-24+j*17%46,7+j%15,2,1,'#99f4ff99')
   if(l.kind==='gate')gates.push([l,y])
   else obstacles(l,sim.t,x=>platform(l,x,y))
  }else{
   ctx.drawImage(sprites[a%2?201:203],0,y-25)
   obstacles(l,sim.t,(x,w,id,k)=>{
    if(l.kind==='bike')bike(x,y,Math.sign(l.v),k%2)
    else{
     const car=sprites[id];ctx.save();ctx.translate(x,y);ctx.scale(Math.sign(l.v),1)
     ctx.drawImage(car,-w/2,-car.height/2);ctx.restore()
    }
   })
  }
 }
 for(const pair of gates)fisher(...pair)
}
function hearts(){
 ctx.save();ctx.textAlign='left';ctx.font='bold 22px system-ui'
 const cols=Math.ceil(count/3),rows=Math.min(3,count)
 box(634-112*cols,5,112*cols,rows*27+6,10,'#09221fdf')
 players.forEach((p,i)=>{
  const x=640-112*cols+112*Math.floor(i/3),y=29+i%3*27
  ctx.fillStyle=tint(i);ctx.fillText(labels[slots[i]],x,y)
  ctx.fillStyle=p.delay>0?'#fff':'#ff686e'
  ctx.fillText('♥'.repeat(p.lives)+'♡'.repeat(3-p.lives),x+27,y)
 })
 ctx.restore()
}
function frame(now){
 const dt=Math.max(0,Math.min(.045,(now-last)/1000));last=now
 if(mode==='play'&&!online)localStep(dt)
 terrain()
 players.forEach((p,i)=>{
  if(!p.lives&&!p.delay)return
  const c=slots[i],jump=p.jump>0,h=jump?59:42
  p.row=Math.min(10.98,(501+(sim.cam-p.pos)*50-25)/50)
  ctx.save()
  if(p.delay>0)accident(p,c)
  else{
   const y=p.row*50+25
   if(p.shield>0){
    oval(p.x,y,27,24,'#cffffc85')
    if(Math.floor(p.shield*9)%2)ctx.globalAlpha=.27
   }
   ctx.drawImage(sprites[900],p.x-21,y-18,46,42)
   ctx.drawImage(sprites[50+2*c+Number(jump)],p.x-22,y-h/2,44,h)
  }
  ctx.restore()
 })
 nameTags();hearts();hud()
 if(now<flashUntil){box(193,555,254,36,10,'#771d17');ctx.fillStyle='white';ctx.textAlign='center';ctx.fillText('Attends la canne levée',320,578)}
 requestAnimationFrame(frame)
}
let preference=0,roomSlots=[],session=null,online=false,me=0,netTime=0,remoteNames=[],code=''
const lobby=$('#lobby'),profile=$('#profile')
function profiles(){
 slots=[];$('#ready').disabled=true;colorButtons('#localColors',[],[])
 const list=$('#names');list.replaceChildren()
 for(let i=0;i<count;i++){
  const input=document.createElement('input')
  input.maxLength=16;input.placeholder='Joueur '+(i+1);input.value=names[i]||''
  const label=document.createElement('label')
  const span=document.createElement('span');span.textContent='J'+(i+1);label.append(span,input);list.append(label)
 }
 profile.showModal()
}
function saveNames(){
 try{localStorage.pixNames=JSON.stringify(names)}catch{}
}
$('#profile').onsubmit=e=>{
 e.preventDefault()
 if(slots.length!==count)return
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
 disconnect();online=false
 choose(1);screen('menu','Nombre de joueurs')
}
function openLobby(){
 if(mode==='play'||online)return
 $('#nickname').value=names[0]||''
 colorButtons('#preferred',[preference],[]);message('');lobby.showModal()
}
$('#online').onclick=openLobby
$('#leave').onclick=()=>lobby.close()
lobby.onclose=()=>{if(!online)disconnect()}
function fail(text){
 if(online)exitNet()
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
   roomSlots=m.slots
   colorButtons('#netColors',[roomSlots[me]],roomSlots)
   goal=m.goal;distance=m.distance
   $('#goal').value=goal;$('#distance').value=distance
   $('#goal').disabled=$('#distance').disabled=me!==0
   $('#entry').hidden=true;$('#waiting').hidden=false
   $('#roomCode').textContent=code
   $('#capacity').textContent=m.names.length+' / 6 joueurs';$('#roster').replaceChildren()
   m.names.forEach((name,i)=>{
    const line=document.createElement('div')
    line.textContent='J'+(i+1)+' · '+name+(i===me?' (toi)':'')
    line.textContent+=' · '+labels[roomSlots[i]];line.style.color=colors[roomSlots[i]];$('#roster').append(line)
   })
   $('#launch').hidden=me!==0;$('#launch').disabled=m.names.length<2
   message(me?'En attente du départ…':m.names.length<2?'Invite au moins un joueur.':'Prêt à lancer la course.')
  }
  if(m.type==='state'){
   if(!online){
    match=null;online=true;lobby.close();choose(1);count=remoteNames.length
    screen('play');$('#hold').textContent='Quitter'
    slots=roomSlots.slice();buttons()
   }
   if(match&&m.round!==match.round)effect(3)
   match=m
   netTime=m.t
   sim=m.world;players=sim.frogs
   feedback(m.events)
   const title=netTime<0?(m.previous>=0?remoteNames[m.previous]+' remporte la manche ! · ':m.previous===-2?'Manche nulle · ':'')+'Départ dans '+Math.ceil(-netTime):'Manche '+m.round+' · '+distance+' traversées'
   $('p').textContent=title+' · ⚑ '+goal+' manches gagnantes'
  }
  if(m.type==='win'){
   const winner=remoteNames[m.winner]
   record(m.winner,goal*distance,m.ms,winner);effect(3)
   disconnect();online=false;elapsed=m.ms
   screen('end',winner+' gagne · '+format(m.ms))
   elapsed=m.ms;$('#go').hidden=true
   $('p').textContent=m.wins.map((n,i)=>remoteNames[i]+' '+n).join(' · ')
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
