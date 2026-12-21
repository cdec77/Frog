// Simulation commune. Les distances sont exprimées en rangées.
const PATH=12
function course(){
 const int=n=>Math.floor(Math.random()*n)
 const n=3+int(4),split=1+int(n-1),fast=int(n),water=2+int(2)
 const road=Array.from({length:n},(_,i)=>({
  kind:i===fast?'bike':'road',v:(int(2)?1:-1)*(i===fast?158+int(16):70+int(60)),seed:int(7),offset:int(900)
 }))
 const streams=Array.from({length:water},(_,i)=>({
  kind:'water',row:i%2?5:6,widths:[110+int(18),138+int(16),166+int(20),124+int(36)],variant:int(3),v:(i%2?-1:1)*(37+int(22)),offset:int(900)
 }))
 if(int(2))streams.reverse()
 const grass=()=>({kind:'grass'})
 const gate={kind:'gate',down:1+Math.random()*1.8,up:1.2+Math.random()*2,epoch:0,side:int(2)}
 const river=int(2)?[gate,...streams]:[...streams.slice(0,1),gate,...streams.slice(1)]
 const tiles=[grass(),...road.slice(0,split),grass(),...river,...road.slice(split)]
 while(tiles.length<PATH)tiles.splice(int(2)?1:tiles.length-split,0,grass())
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
function obstacles(l,t,draw){
 const water=l.kind==='water',gap=water?225:278
 for(let k=0;k<4;k++){
  const id=100+(k+l.seed)%7
  const w=water?l.widths[k]:l.kind==='bike'?68:[79,79,85,86,86,130,108][id-100]
  const x=((l.offset+l.v*t+k*gap)%(gap*4)+gap*4)%(gap*4)-180+w/2
  draw(x,w,id,k)
 }
}
function world(n,tiles=course()){
 return {tiles,cam:0,t:0,started:false,frogs:Array.from({length:n},(_,i)=>({
  pos:0,x:320+(i-(n-1)/2)*Math.min(140,556/n),lives:3,shield:0,jump:0,delay:0,points:0,water:false
 }))}
}
function damage(p,water){
 if(!p.lives||p.shield>0)return
 p.lives--;p.water=water;p.shield=2;p.delay=.34;p.jump=0
}
function advance(w,dt,keys){
 const events=[]
 const speed=w.frogs.length===1?Math.min(1.7,1+.06*w.frogs[0].points):1
 w.t+=dt*speed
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
  const before=p.lives
  if(dropped[p.pos%PATH])damage(p,false)
  if(keys[i]&&!p.jump&&!p.delay&&p.pos-w.cam<7.2){
   const next=w.tiles[(p.pos+1)%PATH]
   if(next.kind!=='gate'||rod(next,w.t)===1){
    w.started=true;p.pos++;p.jump=.15
    events.push(['hop',i])
    if(!(p.pos%PATH)){p.points++;events.push(['finish',i])}
   }else events.push(['blocked',i])
  }
  const lane=w.tiles[p.pos%PATH]
  if(w.cam-p.pos>1.45)damage(p,false)
  if(lane.kind==='water'){
   let safe=false
   obstacles(lane,w.t,(x,width)=>{if(Math.abs(x-p.x)<width/2)safe=true})
   if(safe&&!p.delay)p.x+=lane.v*dt*speed
   if(!safe||p.x<14||p.x>626)damage(p,true)
   p.x=Math.min(616,Math.max(24,p.x))
  }else if(lane.kind==='road'||lane.kind==='bike'){
   obstacles(lane,w.t,(x,width)=>{if(Math.abs(x-p.x)<width/2+9)damage(p,false)})
  }
  if(before!==p.lives)events.push([p.water?'water':'crash',i])
 }
 if(w.frogs.every(p=>!p.lives&&!p.delay))events.push(['out',0])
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
   obstacles(next,w.t,(x,width)=>{
    if(Math.abs(x-p.x)<width/2-5&&p.x+next.v*wait>20&&p.x+next.v*wait<620)safe=true
   })
  }else if(next.kind==='road'||next.kind==='bike'){
   obstacles(next,w.t,(x,width)=>{
    const end=x+next.v*(wait+.1)
    if(p.x>Math.min(x,end)-width/2-13&&p.x<Math.max(x,end)+width/2+13)safe=false
   })
  }
  if(!safe&&p.shield<wait+.15&&w.cam-p.pos<1)continue
  inputs[i]=true
  p.think=w.t+wait+Math.random()*.06
 }
}
