// PiX Frogger • GPL-2.0-or-later. Seul l’hôte simule les collisions.
class RaceRoom {
 constructor(host,key,name,notify,preferred=0){
  this.host=host
  this.bots=0;this.goal=2;this.distance=3
  this.name=name
  this.notify=notify
  this.members=[{name,color:preferred}]
  this.key=host?Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v%32]).join(''):key
  const id='pixfrogger17-'+this.key
  this.peer=new Peer(host?id:undefined,{secure:true,debug:0})
  this.timeout=setTimeout(()=>this.error('Connexion impossible. Vérifie le code ou le réseau.'),20000)
  this.peer.on('error',e=>{
   if(e.type==='peer-unavailable'&&host)return
   this.error(e.type==='peer-unavailable'?'Salon introuvable. Vérifie le code.':'Connexion WebRTC impossible. Réessaie.')
  })
  this.peer.on('connection',c=>{
   if(!host||this.done)return c.close()
   const timer=setTimeout(()=>{if(!c.open)c.close()},15000)
   c.on('open',()=>{
    clearTimeout(timer)
    if(this.running||this.members.length+this.bots>=6){
     c.send({type:'error',message:'Salon complet ou course déjà lancée.'})
     setTimeout(()=>c.close(),500);return
    }
    const member={name:String(c.metadata?.name||'Invité').slice(0,16),c}
    member.color=[c.metadata?.preferred,0,1,2,3,4,5].find(v=>Number.isInteger(v)&&v>=0&&v<6&&!this.members.some(m=>m.color===v))
    this.members.push(member)
    c.on('data',data=>data?.type==='color'?this.color(member,data.color):this.move(member,data?.d))
    c.on('close',()=>{
     if(this.done)return
     if(this.running)return this.error('Un participant a quitté la course.')
     this.members=this.members.filter(m=>m!==member)
     this.lobby()
    })
    this.lobby()
   })
  })
  this.peer.on('open',()=>{
   if(host)return this.lobby()
   const c=this.link=this.peer.connect(id,{metadata:{name,preferred},serialization:'json',reliable:true})
   c.on('data',data=>{
    if(this.done||!data)return
    if(data.type==='room')clearTimeout(this.timeout)
    this.notify(data)
   })
   c.on('close',()=>this.error('Le salon a été fermé.'))
   c.on('error',()=>this.error('Connexion au salon interrompue.'))
  })
 }
 error(message){if(!this.done)this.notify({type:'error',message})}
 close(){
  this.done=true
  clearTimeout(this.timeout);clearInterval(this.interval)
  this.peer.destroy()
 }
 lobby(){
  clearTimeout(this.timeout)
  const names=this.members.map(m=>m.name),slots=this.members.map(m=>m.color)
  for(let i=0;i<this.bots;i++){
   names.push('Ordi '+(i+1))
   slots.push([0,1,2,3,4,5].find(c=>!slots.includes(c)))
  }
  this.members.forEach(({c},me)=>{
   const data={type:'room',names,slots,bots:this.bots,me,code:this.key,goal:this.goal,distance:this.distance}
   if(c)c.send(data);else this.notify(data)
  })
 }
 broadcast(data){
  for(const {c} of this.members)if(c?.open)c.send(data)
  this.notify(data)
 }
 color(member,color){
  if(this.running||!Number.isInteger(color)||color<0||color>5||this.members.some(m=>m.color===color))return
  member.color=color;this.lobby()
 }
 move(member,d){
  if(this.running&&performance.now()>=this.start&&Number.isInteger(d)&&d>=0&&d<=3)member.d=d
 }
 send(data){
  if(!this.host){if(this.link?.open)this.link.send(data);return}
  if(data.type==='bots'){
   if(!this.running&&Number.isInteger(data.n)&&data.n>=0&&data.n<=6-this.members.length){
    this.bots=data.n;this.lobby()
   }
   return
  }
  if(data.type==='color')return this.color(this.members[0],data.color)
  if(data.type==='rules'){
   if(!this.running&&[data.goal,data.distance].every(n=>Number.isInteger(n)&&n>=2&&n<=10)){
    this.goal=data.goal;this.distance=data.distance;this.lobby()
   }
   return
  }
  if(data.type!=='start')return this.move(this.members[0],data.d)
  if(this.running||this.members.length+this.bots<2)return
  this.running=true
  this.passages=Array(this.members.length+this.bots).fill(0)
  this.wins=Array(this.members.length+this.bots).fill(0)
  this.played=0
  this.round=0
  this.nextRound(-1)
  this.interval=setInterval(()=>this.tick(),40)
  this.tick()
 }
 nextRound(previous){
  this.round++
  this.previous=previous
  this.start=performance.now()+(previous<0?3000:5700)
  this.prev=0
  this.sim=world(this.members.length+this.bots,course(this.sim?.tiles))
  this.members.forEach(member=>delete member.d)
 }
 finish(winner,seconds){
  clearInterval(this.interval)
  this.running=false
  this.broadcast({type:'win',winner,ms:Math.floor(seconds*100)*10,wins:this.wins,world:this.sim,passages:this.passages,round:this.round})
  this.lobby()
 }
 tick(){
  const t=(performance.now()-this.start)/1000
  const dt=Math.max(0,Math.min(.08,t-this.prev))
  this.prev=Math.max(0,t)
  const keys=this.members.map(m=>{const hop=m.d;delete m.d;return hop})
  if(t>=0)botInputs(this.sim,this.members.length,keys)
  const events=t<0?[]:advance(this.sim,dt,keys,this.members.length)
  for(const [type,i] of events)if(type==='finish')this.passages[i]++
  for(const [type,i] of events){
   if(type==='out')return this.finish(-1,this.played+t)
   if(type!=='finish'||this.sim.frogs[i].points<this.distance)continue
   this.played+=t
   if(++this.wins[i]===this.goal)return this.finish(i,this.played)
   this.nextRound(i);return this.tick()
  }
  this.broadcast({type:'state',round:this.round,previous:this.previous,played:this.played,
   progress:this.sim.frogs.map(p=>p.points),wins:this.wins,world:this.sim,events,t})
 }
}
