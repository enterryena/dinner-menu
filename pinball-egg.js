(() => {
'use strict';
const M=window.Matter;
if(!M)return;
const {Engine,World,Bodies,Body,Events,Query}=M;
const $=id=>document.getElementById(id);
const dialog=$('pinballEgg'),canvas=$('pinballCanvas'),ctx=canvas.getContext('2d');
if(!dialog||!canvas)return;
const W=360,H=540,stageSpecs=[{hp:3,speed:8},{hp:4,speed:10},{hp:5,speed:12}];
const engine=Engine.create({enableSleeping:false,gravity:{x:0,y:1,scale:.001}});
engine.positionIterations=8;engine.velocityIterations=6;
const world=engine.world;
let game=null,raf=0,last=0,leftHeld=false,rightHeld=false,catTaps={count:0,since:0};
const bumpersSpec=[{x:92,y:160,r:18},{x:265,y:194,r:19},{x:178,y:270,r:20},{x:105,y:342,r:15},{x:255,y:342,r:15}];
function seg(x1,y1,x2,y2,t,label){
 const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy);
 return Bodies.rectangle((x1+x2)/2,(y1+y2)/2,len,t,{isStatic:true,label,angle:Math.atan2(dy,dx),friction:0,restitution:.82});
}
function addTable(){
 const walls=[
  Bodies.rectangle(8,270,18,540,{isStatic:true,label:'wall',friction:0,restitution:.88}),
  Bodies.rectangle(352,270,18,540,{isStatic:true,label:'wall',friction:0,restitution:.88}),
  Bodies.rectangle(180,8,360,18,{isStatic:true,label:'wall',friction:0,restitution:.88}),
  seg(18,370,94,474,12,'rail'),seg(342,370,266,474,12,'rail')
 ];
 const bumpers=bumpersSpec.map((p,i)=>Bodies.circle(p.x,p.y,p.r,{isStatic:true,label:'bumper',friction:0,restitution:1.12,render:{fillStyle:'#a8b49f'}}));
 const flippers=[
  {side:'left',pivot:{x:96,y:476},len:78,rest:.20,active:-.56,angle:.20},
  {side:'right',pivot:{x:264,y:476},len:78,rest:Math.PI-.20,active:Math.PI+.56,angle:Math.PI-.20}
 ];
 for(const f of flippers){
  const cx=f.pivot.x+Math.cos(f.angle)*f.len/2,cy=f.pivot.y+Math.sin(f.angle)*f.len/2;
  f.body=Bodies.rectangle(cx,cy,f.len,12,{isStatic:true,label:'flipper-'+f.side,friction:0,restitution:.7});
  Body.setAngle(f.body,f.angle);
 }
 World.add(world,[...walls,...bumpers,...flippers.map(f=>f.body)]);
 if(game){game.bumpers=bumpers;game.walls=walls;game.flippers=flippers}
}
function newMonster(){
 const x=180+Math.sin(game.elapsed*.65)*66;
 game.monsterX=x;game.monsterY=66;
 game.monster=Bodies.circle(x,game.monsterY,17,{isStatic:true,label:'monster',friction:0,restitution:.95});
 World.add(world,game.monster);
}
function updateHud(text){
 if(!game)return;
 $('eggStage').textContent='STAGE '+game.stage+'/3';
 $('eggLives').textContent='●'.repeat(game.lives)+'○'.repeat(3-game.lives);
 $('eggScore').textContent=game.score+'점';
 if(text)$('eggMessage').textContent=text;
 $('eggLaunch').textContent=game.ended?'다시 시작':'공 발사';
}
function startGame(){
 World.clear(world,false);Engine.clear(engine);
 game={stage:1,lives:3,score:0,hp:stageSpecs[0].hp,elapsed:0,monster:null,monsterX:180,monsterY:66,ball:null,ended:false,lastMonsterHit:0,pendingMonsterHits:0,bumpers:[],walls:[],flippers:[]};
 leftHeld=false;rightHeld=false;addTable();newMonster();last=0;updateHud('공 발사 · A/D 플리퍼 · 스페이스 발사');
 cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);
}
function openGame(){
 catTaps={count:0,since:0};
 if(dialog.open)return;
 dialog.showModal();startGame();
}
function registerCatTap(){
 const now=Date.now();
 if(!catTaps.since||now-catTaps.since>60000)catTaps={count:0,since:now};
 catTaps.count++;
 if(catTaps.count>=10)openGame();
}
$('loadingCat').addEventListener('click',registerCatTap);
$('closePinball').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{cancelAnimationFrame(raf);raf=0;game=null;leftHeld=false;rightHeld=false});
$('eggLaunch').addEventListener('click',()=>{
 if(!game)return;
 if(game.ended){startGame();return}
 if(game.ball)return;
 game.ball=Bodies.circle(180,430,8,{label:'ball',friction:.001,frictionAir:.001,restitution:.82,density:.004});
 World.add(world,game.ball);
 Body.setVelocity(game.ball,{x:(Math.random()-.5)*1.6,y:-11.5});
 updateHud('공이 발사됐어. A/D 또는 플리퍼 버튼으로 몬스터를 맞혀!');
});
function holdButton(id,side){
 const el=$(id),set=v=>{if(side==='left')leftHeld=v;else rightHeld=v};
 el.addEventListener('pointerdown',e=>{e.preventDefault();set(true);try{el.setPointerCapture(e.pointerId)}catch{}});
 ['pointerup','pointercancel','lostpointercapture'].forEach(n=>el.addEventListener(n,()=>set(false)));
}
holdButton('eggLeft','left');holdButton('eggRight','right');
document.addEventListener('keydown',e=>{
 if(!dialog.open)return;
 const k=e.key.toLowerCase();
 if(k==='a'){leftHeld=true;e.preventDefault()}
 if(k==='d'){rightHeld=true;e.preventDefault()}
 if(e.code==='Space'){e.preventDefault();if(!e.repeat)$('eggLaunch').click()}
});
document.addEventListener('keyup',e=>{
 const k=e.key.toLowerCase();
 if(k==='a')leftHeld=false;
 if(k==='d')rightHeld=false;
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){leftHeld=false;rightHeld=false}});
Events.on(engine,'collisionStart',event=>{
 if(!game||!game.ball)return;
 for(const pair of event.pairs){
  const a=pair.bodyA,b=pair.bodyB,labels=[a.label,b.label];
  if(labels.includes('ball')&&labels.includes('bumper')){game.score+=10;$('eggScore').textContent=game.score+'점'}
  if(labels.includes('ball')&&labels.includes('monster')&&performance.now()-game.lastMonsterHit>260){game.pendingMonsterHits++;game.lastMonsterHit=performance.now()}
 }
});
function moveFlipper(f,held,dt){
 const target=held?f.active:f.rest,diff=target-f.angle,step=Math.sign(diff)*Math.min(Math.abs(diff),8*dt);
 if(step){f.angle+=step;const cx=f.pivot.x+Math.cos(f.angle)*f.len/2,cy=f.pivot.y+Math.sin(f.angle)*f.len/2;Body.setPosition(f.body,{x:cx,y:cy});Body.setAngle(f.body,f.angle)}
}
function loseLife(msg){
 if(!game||game.ended)return;
 if(game.ball){World.remove(world,game.ball);game.ball=null}
 game.lives--;game.monsterY=66;
 if(game.monster)Body.setPosition(game.monster,{x:game.monsterX,y:game.monsterY});
 if(game.lives<=0){game.lives=0;game.ended=true;updateHud(msg+' 게임 오버. 다시 시작할 수 있어.');return}
 updateHud(msg+' 공을 다시 발사해.');
}
function damageMonster(){
 while(game.pendingMonsterHits>0&&!game.ended){
  game.pendingMonsterHits--;game.hp--;game.score+=100;
  if(game.hp<=0){
   if(game.stage===3){game.ended=true;game.hp=0;updateHud('클리어! 구형 몬스터를 물리쳤어.');break}
   game.stage++;game.hp=stageSpecs[game.stage-1].hp;game.monsterY=66;
   updateHud('스테이지 '+game.stage+' 시작! 몬스터가 조금 빨라졌어.');
  }else{
   game.monsterY=Math.max(56,game.monsterY-28);updateHud('명중! 몬스터 체력 '+game.hp);
  }
 }
}
function tick(now){
 if(!game||!dialog.open)return;
 const dt=last?Math.min(.034,(now-last)/1000):0;last=now;
 if(dt&&!game.ended){
  game.elapsed+=dt;
  moveFlipper(game.flippers[0],leftHeld,dt);moveFlipper(game.flippers[1],rightHeld,dt);
  game.monsterX=180+Math.sin(game.elapsed*.65)*66;
  game.monsterY+=stageSpecs[game.stage-1].speed*dt;
  Body.setPosition(game.monster,{x:game.monsterX,y:game.monsterY});
  Engine.update(engine,dt*1000);
  damageMonster();
  if(game.ball){
   for(const f of game.flippers){
    if((f.side==='left'?leftHeld:rightHeld)&&Query.collides(game.ball,[f.body]).length){
     if(now-(game.ball['lastFlip'+f.side]||0)>180){
      game.ball['lastFlip'+f.side]=now;
      Body.setVelocity(game.ball,{x:game.ball.velocity.x+(f.side==='left'?2.2:-2.2),y:-Math.max(9,Math.abs(game.ball.velocity.y)+3)});
     }
    }
   }
   if(game.ball.position.y>548||game.ball.position.x<0||game.ball.position.x>W)loseLife('공을 놓쳤어.');
  }
  if(game.monsterY>394&&!game.ended)loseLife('몬스터가 배수구까지 내려왔어.');
 }
 draw();
 raf=requestAnimationFrame(tick);
}
function draw(){
 if(!game)return;
 ctx.clearRect(0,0,W,H);ctx.fillStyle='#edf0e9';ctx.fillRect(0,0,W,H);
 ctx.strokeStyle='#b5c0b1';ctx.lineWidth=2;ctx.lineCap='round';ctx.beginPath();
 ctx.moveTo(18,20);ctx.lineTo(18,370);ctx.lineTo(94,474);ctx.moveTo(342,20);ctx.lineTo(342,370);ctx.lineTo(266,474);ctx.moveTo(18,20);ctx.lineTo(342,20);ctx.stroke();
 ctx.setLineDash([3,5]);ctx.strokeStyle='#c5cdbf';ctx.beginPath();ctx.moveTo(28,394);ctx.lineTo(332,394);ctx.stroke();ctx.setLineDash([]);
 ctx.fillStyle='#87917f';ctx.font='10px system-ui';ctx.textAlign='left';ctx.fillText('DANGER',29,388);
 for(const p of bumpersSpec){ctx.beginPath();ctx.arc(p.x,p.y,p.r+3,0,Math.PI*2);ctx.fillStyle='#dfe5da';ctx.fill();ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fillStyle='#a8b49f';ctx.fill();ctx.strokeStyle='#899783';ctx.lineWidth=1;ctx.stroke();ctx.beginPath();ctx.arc(p.x-5,p.y-6,3,0,Math.PI*2);ctx.fillStyle='#f6f3ed';ctx.fill()}
 if(game.monster){
  const x=game.monster.position.x,y=game.monster.position.y,g=ctx.createRadialGradient(x-6,y-8,2,x,y,21);
  g.addColorStop(0,'#e7d8b8');g.addColorStop(.6,'#c6a978');g.addColorStop(1,'#96855f');
  ctx.beginPath();ctx.arc(x,y,17,0,Math.PI*2);ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#8d7d5b';ctx.lineWidth=1.2;ctx.stroke();
  ctx.fillStyle='#4e493d';ctx.beginPath();ctx.arc(x-5,y-1,1.5,0,Math.PI*2);ctx.arc(x+5,y-1,1.5,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#75816f';ctx.font='11px system-ui';ctx.textAlign='center';ctx.fillText('HP '+game.hp,x,y-25);
 }
 for(const f of game.flippers){
  ctx.beginPath();ctx.moveTo(f.body.vertices[0].x,f.body.vertices[0].y);
  for(let i=1;i<f.body.vertices.length;i++)ctx.lineTo(f.body.vertices[i].x,f.body.vertices[i].y);
  ctx.closePath();ctx.fillStyle=(f.side==='left'?leftHeld:rightHeld)?'#51684e':'#879581';ctx.fill();
  ctx.beginPath();ctx.arc(f.pivot.x,f.pivot.y,6,0,Math.PI*2);ctx.fillStyle='#81907b';ctx.fill();
 }
 if(game.ball){
  const b=game.ball.position,g=ctx.createRadialGradient(b.x-3,b.y-4,1,b.x,b.y,10);
  g.addColorStop(0,'#fff');g.addColorStop(.45,'#d8ddd5');g.addColorStop(1,'#8b9489');
  ctx.beginPath();ctx.arc(b.x,b.y,8,0,Math.PI*2);ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#697266';ctx.lineWidth=1;ctx.stroke();
 }
 if(game.ended){ctx.fillStyle='#f6f3eddd';ctx.fillRect(24,210,312,105);ctx.fillStyle='#394337';ctx.font='bold 18px system-ui';ctx.textAlign='center';ctx.fillText(game.stage===3&&game.hp<=0?'STAGE CLEAR':'GAME OVER',180,253);ctx.font='12px system-ui';ctx.fillText('공 발사 버튼으로 다시 시작',180,278)}
}
function loadTapCount(){
 try{const d=JSON.parse(sessionStorage.getItem('dinnerCatEgg')||'null');if(d&&Date.now()-d.since<60000)return d.count}catch{}return 0
}
let savedTapCount=loadTapCount();
$('loadingCat').addEventListener('click',()=>{
 savedTapCount++;sessionStorage.setItem('dinnerCatEgg',JSON.stringify({count:savedTapCount,since:Date.now()}));
 if(savedTapCount>=10){sessionStorage.removeItem('dinnerCatEgg');savedTapCount=0;openGame()}
});
$('eggLaunch').addEventListener('click',()=>{
 if(game&&game.ended){startGame();return}
 if(game&&!game.ball){game.ball=Bodies.circle(180,430,8,{label:'ball',friction:.001,frictionAir:.001,restitution:.82,density:.004});World.add(world,game.ball);Body.setVelocity(game.ball,{x:(Math.random()-.5)*1.6,y:-11.5});updateHud('공이 발사됐어. A/D 플리퍼로 몬스터를 맞혀!')}
});
function launch(){if(game&&game.ended)startGame();else if(game&&!game.ball)$('eggLaunch').click()}
function openGame(){if(dialog.open)return;dialog.showModal();startGame()}
function startGame(){World.clear(world,false);Engine.clear(engine);game={stage:1,lives:3,score:0,hp:stageSpecs[0].hp,elapsed:0,monster:null,monsterX:180,monsterY:66,ball:null,ended:false,lastMonsterHit:0,pendingMonsterHits:0,bumpers:[],walls:[],flippers:[]};leftHeld=false;rightHeld=false;addTable();newMonster();last=0;updateHud('공 발사 · A/D 플리퍼 · 스페이스 발사');cancelAnimationFrame(raf);raf=requestAnimationFrame(tick)}
function bindHold(id,side){const el=$(id),set=v=>{if(side==='left')leftHeld=v;else rightHeld=v};el.addEventListener('pointerdown',e=>{e.preventDefault();set(true);try{el.setPointerCapture(e.pointerId)}catch{}});['pointerup','pointercancel','lostpointercapture'].forEach(n=>el.addEventListener(n,()=>set(false)))}
bindHold('eggLeft','left');bindHold('eggRight','right');
document.addEventListener('keydown',e=>{if(!dialog.open)return;const k=e.key.toLowerCase();if(k==='a'){leftHeld=true;e.preventDefault()}if(k==='d'){rightHeld=true;e.preventDefault()}if(e.code==='Space'){e.preventDefault();if(!e.repeat)launch()}});
document.addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k==='a')leftHeld=false;if(k==='d')rightHeld=false});
document.addEventListener('visibilitychange',()=>{if(document.hidden){leftHeld=false;rightHeld=false}});
$('closePinball').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{cancelAnimationFrame(raf);raf=0;game=null;leftHeld=false;rightHeld=false});
})();
