// Simulation commune. Les distances sont exprimées en rangées.
const PATH=12
const PAD_SECONDS=3,TRUCK_LENGTH=198
function laneOrder(tiles){
 return tiles.map(l=>l.kind==='water'?l.row:l.kind).join(',')
}
function course(previous=[]){
 const int=n=>Math.floor(Math.random()*n)
 const n=3+int(4),fast=int(n),water=2
 const road=Array.from({length:n},(_,i)=>({
  kind:i===fast?'bike':'road',v:(int(2)?1:-1)*(i===fast?158+int(16):70+int(60)),seed:int(7),offset:int(900)
 }))
 const streams=Array.from({length:water},(_,i)=>({
  kind:'water',row:i%2?5:6,widths:[110+int(18),138+int(16),166+int(20),124+int(36)],variant:int(4),v:(i%2?-1:1)*(37+int(22)),offset:int(900)
 }))
 streams.splice(int(3),0,{kind:'water',now:0,row:7,v:(int(2)?1:-1)*(32+int(24)),offset:int(850),
  pads:Array.from({length:8},()=>({start:Math.random()*(PAD_SECONDS+1)-PAD_SECONDS}))})
 if(int(2))streams.reverse()
 const grass=()=>({kind:'grass'})
 const gate={kind:'gate',down:1+Math.random()*1.8,up:1.2+Math.random()*2,epoch:0,side:int(2)}
 // Un espace sûr précède la canne. Le départ sert de berge si nécessaire.
 const roads=road.filter(l=>l.kind==='road')
 roads[int(roads.length)].trailer=int(4)
 const pool=[...road,...streams]
 while(pool.length<PATH-3)pool.push(grass())
 for(let i=pool.length-1;i>0;i--){
  const j=int(i+1)
  ;[pool[i],pool[j]]=[pool[j],pool[i]]
 }
 const gateIndex=int(pool.length+1)
 const tiles=[grass(),...pool]
 if(gateIndex===0){tiles.splice(1,0,gate);tiles.push(grass())}
 else tiles.splice(gateIndex+1,0,grass(),gate)
 if(laneOrder(tiles)===laneOrder(previous)){
  const a=tiles.indexOf(streams[0]),b=tiles.indexOf(road[0])
  ;[tiles[a],tiles[b]]=[tiles[b],tiles[a]]
 }
 const available=tiles.filter(l=>['road','bike','water'].includes(l.kind))
 for(const l of available)l.paint=int(9)
 for(const type of ['fly','heart']){
  const l=available.splice(int(available.length),1)[0]
  l.reward={type,slot:int(l.pads?8:4),x:46+int(548),lap:0}
 }
 return tiles
}
function rod(l,t){
 const a=t-l.epoch-l.down
 return Math.max(0,Math.min(1,a/.32,(l.up+.64-a)/.32))
}
function updateRod(l,t){
 if(t-l.epoch>=l.down+l.up+.64){
  l.epoch=t;l.down=.85+Math.random()*1.95;l.up=1.15+Math.random()*2.2
  return true
 }
 return false
}
function padState(l,k){
 const age=l.now-l.pads[k].start
 const solid=age>=0&&age<PAD_SECONDS
 return {solid,remaining:Math.max(0,PAD_SECONDS-age),alpha:Math.max(0,Math.min(1,1+age/.38,(PAD_SECONDS+.38-age)/.38))}
}
function obstacles(l,t,draw,preview=false){
 const water=l.kind==='water',gap=l.pads?108:water?225:278
 for(let k=0;k<(l.pads?8:4);k++){
  if(l.pads&&!preview&&!padState(l,k).solid)continue
  const id=100+(k+l.seed)%7
  const w=l.trailer===k?TRUCK_LENGTH:l.pads?74:water?l.widths[k]:l.kind==='bike'?68:[79,79,85,86,86,130,108][id-100]
  const cycle=gap*(l.pads?8:4)
  const x=((l.offset+l.v*t+k*gap)%cycle+cycle)%cycle-(l.pads?100:water?180:218)+w/2
  draw(x,w,id,k)
 }
}
function rewardX(l,t,pos){
 const r=l.reward
 if(!r||Math.floor(pos/PATH)!==r.lap)return null
 if(l.kind!=='water')return r.x
 let at=null
 obstacles(l,t,(x,width,id,k)=>{if(k===r.slot)at=x})
 return at
}
function timers(l,dt,lap){
 if(l.pads){
  l.now+=dt
  for(const pad of l.pads)if(l.now>=pad.start+PAD_SECONDS+.38)pad.start+=PAD_SECONDS+.76+Math.random()*1.05
 }
 if(l.reward&&l.reward.lap<lap){
  l.reward={type:l.reward.type,slot:Math.floor(Math.random()*(l.pads?8:4)),x:46+Math.random()*548,lap}
 }
}
function world(n,tiles=course()){
 return {tiles,cam:0,t:0,started:false,frogs:Array.from({length:n},(_,i)=>({
  pos:0,x:320+(i-(n-1)/2)*Math.min(140,556/n),lives:3,shield:0,jump:0,delay:0,points:0,clean:0,fault:false,water:false
 }))}
}
function damage(p,water){
 if(!p.lives||p.shield>0)return
 p.fault=true;p.golden=false;p.lives--;p.water=water;p.shield=1;p.delay=.34;p.jump=0
}
function advance(w,dt,keys,humanCount=w.frogs.length){
 const events=[]
 const speed=w.frogs.length===1?Math.min(1.7,1+.06*w.frogs[0].points):1
 w.t+=dt*speed
 w.tiles.forEach((lane,i)=>timers(lane,dt,Math.max(0,Math.ceil((w.cam-2-i)/PATH))))
 const dropped=w.tiles.map(l=>l.kind==='gate'&&updateRod(l,w.t))
 if(w.started){
  const front=Math.max(...w.frogs.map(p=>p.lives?p.pos:0))
  w.cam+=dt*(.52+Math.min(6,Math.max(0,front-w.cam-5.8)*4))
 }
 for(const [i,p] of w.frogs.entries()){
  p.delay=Math.max(0,p.delay-dt)
  if(!p.lives)continue
  p.jump=Math.max(0,p.jump-dt)
  p.shield=Math.max(0,p.shield-dt)
  const before=p.lives,originX=p.x,originPos=p.pos
  if(dropped[p.pos%PATH])damage(p,false)
  if(keys[i]&&!p.jump&&!p.delay&&keys[i]!==1&&keys[i]!==true){
   p.x+=keys[i]===2?-42:42;p.jump=.14;w.started=true;events.push(['hop',i])
  }else if(keys[i]&&!p.jump&&!p.delay&&p.pos-w.cam<7.2){
   const next=w.tiles[(p.pos+1)%PATH]
   if(next.kind!=='gate'||rod(next,w.t)===1){
    w.started=true;p.pos++;p.jump=.15
    events.push(['hop',i])
    if(!(p.pos%PATH)){p.points++;if(!p.fault)p.clean++;events.push(['finish',i,p.fault]);p.fault=false}
   }else events.push(['blocked',i])
  }
  const lane=w.tiles[p.pos%PATH]
  const prize=rewardX(lane,w.t,p.pos)
  if(prize!==null&&p.lives&&!p.delay&&Math.abs(prize-p.x)<23){
   const r=lane.reward
   if(r.type==='heart')p.lives++
   else {p.shield=2;p.golden=true}
   p.bonus=r.type;p.pop=.7
   p.catchX=prize-p.x
   p.catchSide=Math.sign(prize-originX)||1
   p.catchForward=p.pos!==originPos
   events.push([r.type,i])
   r.lap=Math.floor(p.pos/PATH)+1
   r.slot=Math.floor(Math.random()*(lane.pads?8:4));r.x=40+Math.random()*560
  }
  p.pop=Math.max(0,(p.pop||0)-dt)
  if(w.cam-p.pos>1.45)damage(p,false)
  if(lane.kind==='water'){
   let safe=false
   obstacles(lane,w.t,(x,width)=>{if(Math.abs(x-p.x)<width/2)safe=true})
   if(safe&&!p.delay)p.x+=lane.v*dt*speed
   if(!safe)damage(p,true)
  }else if(lane.kind==='road'||lane.kind==='bike'){
   obstacles(lane,w.t,(x,width)=>{if(Math.abs(x-p.x)<width/2+9)damage(p,false)})
  }
  if(p.x<0||p.x>640){
   damage(p,lane.kind==='water')
   p.x=p.x<0?36:604
  }
  if(before>p.lives)events.push([p.water?'water':'crash',i])
 }
 if(w.frogs.slice(0,humanCount).every(p=>!p.lives))return [...events.filter(e=>e[0]!=='finish'),['out',0]]
 return events
}

// Les adversaires choisissent uniquement de sauter ou d’attendre.
function botInputs(w,first,inputs){
 for(let i=first;i<w.frogs.length;i++){
  const p=w.frogs[i]
  if(!p.lives||p.jump||p.delay||w.t<(p.think??(.8+i*.17)))continue
  const next=w.tiles[(p.pos+1)%PATH]
  const wait=.22+.055*(i%3)
  p.think=w.t+.07
  if(next.kind==='gate'&&(rod(next,w.t)<1||rod(next,w.t+wait+.13)<1))continue
  let safe=true
  if(next.kind==='water'){
   safe=false
   obstacles(next,w.t,(x,width,id,k)=>{
    if(next.pads&&padState(next,k).remaining<wait+.1)return
    if(Math.abs(x-p.x)<width/2-5&&p.x+next.v*wait>20&&p.x+next.v*wait<620)safe=true
   })
  }else if(next.kind==='road'||next.kind==='bike'){
   obstacles(next,w.t,(x,width,id,k)=>{
    if(next.pads&&padState(next,k).remaining<wait+.1)return
    const end=x+next.v*(wait+.1)
    if(p.x>Math.min(x,end)-width/2-13&&p.x<Math.max(x,end)+width/2+13)safe=false
   })
  }
  if(!safe&&p.shield<wait+.15&&w.cam-p.pos<1)continue
  inputs[i]=true
  p.think=w.t+wait+Math.random()*.06
 }
}
