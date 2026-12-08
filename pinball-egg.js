(() => {
'use strict';
const M=window.Matter;
if(!M)return;
const {Engine,World,Bodies,Body,Events}=M;
const $=id=>document.getElementById(id);
const dialog=$('pinballEgg'),canvas=$('pinballCanvas'),ctx=canvas.getContext('2d');
if(!dialog||!canvas)return;
const W=360,H=540,stageSpecs=[{hp:3,speed:8},{hp:4,speed:10},{hp:5,speed:12}];
const engine=Engine.create({enableSleeping:false,gravity:{x:0,y:1,scale:.001}});
engine.positionIterations=8;engine.velocityIterations=6;
const world=engine.world;
let game=null,raf=0,last=0,leftHeld=false,rightHeld=false;
const bumpersSpec=[{x:78,y:150,r:19},{x:179,y:118,r:20},{x:250,y:180,r:19},{x:112,y:248,r:16},{x:226,y:270,r:16}];
const slingshotSpec=[{a:{x:25,y:348},b:{x:78,y:402},c:{x:93,y:356}},{a:{x:335,y:348},b:{x:282,y:402},c:{x:267,y:356}}];
function seg(function seg(x1,y1,x2,y2,t,label){
 const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy);
 return Bodies.rectangle((x1+x2)/2,(y1+y2)/2,len,t,{isStatic:true,label,angle:Math.atan2(dy,dx),friction:0,restitution:.82});
}
function addTable(){
 const walls=[
  Bodies.rectangle(8,270,16,540,{isStatic:true,label:'wall',friction:0,restitution:.88}),
  Bodies.rectangle(352,270,16,540,{isStatic:true,label:'wall',friction:0,restitution:.88}),
  Bodies.rectangle(150,8,276,16,{isStatic:true,label:'wall',friction:0,restitution:.88}),
  seg(294,82,294,450,9,'shooter-rail'),
  seg(17,352,82,420,10,'outlane-rail'),
  seg(343,352,278,420,10,'outlane-rail'),
  seg(76,420,112,468,8,'inlane-rail'),
  seg(284,420,248,468,8,'inlane-rail'),
  seg(25,348,78,402,10,'slingshot'),
  seg(78,402,93,356,10,'slingshot'),
  seg(335,348,282,402,10,'slingshot'),
  seg(282,402,267,356,10,'slingshot'),
  seg(296,82,310,64,7,'shooter-guide'),
  seg(310,64,338,50,7,'shooter-guide')
 ];
 const bumpers=bumpersSpec.map(p=>Bodies.circle(p.x,p.y,p.r,{isStatic:true,label:'bumper',friction:0,restitution:1.05}));
 const flippers=[
  {side:'left',pivot:{x:105,y:472},len:86,rest:-.17,active:-.72,angle:-.17},
  {side:'right',pivot:{x:255,y:472},len:86,rest:Math.PI+.17,active:Math.PI+.72,angle:Math.PI+.17}
 ];
 for(const f of flippers){
  const cx=f.pivot.x+Math.cos(f.angle)*f.len/2,cy=f.pivot.y+Math.sin(f.angle)*f.len/2;
  f.body=Bodies.rectangle(cx,cy,f.len,13,{isStatic:true,label:'flipper-'+f.side,friction:0,restitution:.86});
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
 game={stage:1,lives:3,score:0,hp:stageSpecs[0].hp,elapsed:0,monster:null,monsterX:180,monsterY:66,ball:null,ended:false,lastMonsterHit:0,pendingMonsterHits:0,bumpers:[],walls:[],flippers:[],plungerPull:0,bumperFlash:new Map()};
 leftHeld=false;rightHeld=false;addTable();newMonster();last=0;updateHud('오른쪽 슈터 레인에 공이 대기 중 · A/D 플리퍼 · 스페이스 발사');
 cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);
}
function openGame(){if(dialog.open)return;dialog.showModal();startGame()}
 $('closePinball').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{cancelAnimationFrame(raf);raf=0;game=null;leftHeld=false;rightHeld=false});
 function launch(){
  if(!game)return;
  if(game.ended){startGame();return}
  if(game.ball)return;
  game.ball=Bodies.circle(321,448,8,{label:'ball',friction:.001,frictionAir:.0005,restitution:.78,density:.004});
  game.ball.inShooterLane=true;
  game.plungerPull=1;
  World.add(world,game.ball);
  Body.setVelocity(game.ball,{x:0,y:-15});
  updateHud('플런저 발사! A/D 플리퍼로 공을 살려 몬스터를 맞혀.');
 }
 $('eggLaunch').addEventListener('click',launch);
 function bindHold(id,side){
  const el=$(id),set=v=>{if(side==='left')leftHeld=v;else rightHeld=v};
  el.addEventListener('pointerdown',e=>{e.preventDefault();set(true);try{el.setPointerCapture(e.pointerId)}catch{}});
  ['pointerup','pointercancel','lostpointercapture'].forEach(n=>el.addEventListener(n,()=>set(false)));
 }
 bindHold('eggLeft','left');bindHold('eggRight','right');
 document.addEventListener('keydown',e=>{
  if(!dialog.open)return;
  const k=e.key.toLowerCase();
  if(k==='a'){leftHeld=true;e.preventDefault()}
  if(k==='d'){rightHeld=true;e.preventDefault()}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)launch()}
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
   if(labels.includes('ball')&&labels.includes('bumper')){
    const bumper=labels[0]==='bumper'?a:b;
    let dx=game.ball.position.x-bumper.position.x,dy=game.ball.position.y-bumper.position.y;
    const mag=Math.hypot(dx,dy)||1,nx=dx/mag,ny=dy/mag;
    Body.setVelocity(game.ball,{x:nx*12.5,y:ny*12.5});
    game.score+=25;
    game.bumperFlash.set(bumper,performance.now()+150);
    $('eggScore').textContent=game.score+'점';
   }
   if(labels.includes('ball')&&labels.includes('monster')&&performance.now()-game.lastMonsterHit>260){game.pendingMonsterHits++;game.lastMonsterHit=performance.now()}
   if(labels.includes('ball')&&(labels.includes('flipper-left')||labels.includes('flipper-right'))){
    const flipper=game.flippers.find(f=>labels.includes(f.body.label));
    if(flipper&&(flipper.side==='left'?leftHeld:rightHeld)){
     const horizontal=flipper.side==='left'?3.4:-3.4;
     Body.setVelocity(game.ball,{x:game.ball.velocity.x+horizontal,y:-Math.max(11,Math.abs(game.ball.velocity.y)+3)});
    }
   }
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
  if(game.ball&&game.ball.inShooterLane&&game.ball.position.y<77){game.ball.inShooterLane=false;Body.setVelocity(game.ball,{x:-5.5,y:Math.min(game.ball.velocity.y,-8)});}
  game.plungerPull=Math.max(0,game.plungerPull-dt*4.5);
  damageMonster();
  if(game.ball){
   if(game.ball.position.y>548||game.ball.position.x<0||game.ball.position.x>W)loseLife('공을 놓쳤어.');
  }
  if(game.monsterY>394&&!game.ended)loseLife('몬스터가 배수구까지 내려왔어.');
 }
 draw();
 raf=requestAnimationFrame(tick);
}
function draw(){
 if(!game)return;
 ctx.clearRect(0,0,W,H);ctx.fillStyle='#e9eee5';ctx.fillRect(0,0,W,H);
 ctx.fillStyle='#f1f3ed';ctx.fillRect(14,14,332,512);
 ctx.strokeStyle='#84917f';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();
 ctx.moveTo(16,16);ctx.lineTo(288,16);ctx.moveTo(16,16);ctx.lineTo(16,352);ctx.lineTo(82,420);ctx.moveTo(344,16);ctx.lineTo(344,352);ctx.lineTo(278,420);ctx.stroke();
 ctx.strokeStyle='#9aa692';ctx.lineWidth=2;ctx.beginPath();
 ctx.moveTo(294,82);ctx.lineTo(294,450);ctx.moveTo(296,82);ctx.lineTo(310,64);ctx.lineTo(338,50);
 ctx.moveTo(76,420);ctx.lineTo(112,468);ctx.moveTo(284,420);ctx.lineTo(248,468);ctx.stroke();
 ctx.fillStyle='#f7f5ef';ctx.fillRect(300,86,40,364);ctx.strokeStyle='#aeb9a8';ctx.lineWidth=1;ctx.strokeRect(300,86,40,364);
 ctx.fillStyle='#7f8b78';ctx.font='8px system-ui';ctx.textAlign='center';ctx.fillText('SHOOTER LANE',320,101);
 ctx.strokeStyle='#899581';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(320,461);ctx.lineTo(320,490-game.plungerPull*14);ctx.stroke();
 ctx.strokeStyle='#9da995';ctx.lineWidth=1;ctx.beginPath();for(let y=473;y<497-game.plungerPull*12;y+=5)ctx.lineTo(y%2?314:326,y);ctx.stroke();
 ctx.fillStyle='#6d7968';ctx.fillRect(309,496-game.plungerPull*14,22,5);
 for(const s of slingshotSpec){ctx.beginPath();ctx.moveTo(s.a.x,s.a.y);ctx.lineTo(s.b.x,s.b.y);ctx.lineTo(s.c.x,s.c.y);ctx.closePath();ctx.fillStyle='#d9dfd3';ctx.fill();ctx.strokeStyle='#8b9983';ctx.lineWidth=2;ctx.stroke();}
 ctx.fillStyle='#768370';ctx.font='8px system-ui';ctx.textAlign='center';ctx.fillText('DRAIN',180,517);
 for(const p of bumpersSpec){
  const body=game.bumpers.find(b=>Math.abs(b.position.x-p.x)<1&&Math.abs(b.position.y-p.y)<1);
  const hot=body&&game.bumperFlash.get(body)>performance.now();
  ctx.beginPath();ctx.arc(p.x,p.y,p.r+4,0,Math.PI*2);ctx.fillStyle=hot?'#f6d7a7':'#dfe5da';ctx.fill();
  ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fillStyle=hot?'#d5ad70':'#a8b49f';ctx.fill();ctx.strokeStyle='#74816f';ctx.lineWidth=1.5;ctx.stroke();
  ctx.beginPath();ctx.arc(p.x-5,p.y-6,3,0,Math.PI*2);ctx.fillStyle='#f6f3ed';ctx.fill();
 }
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
 })();
