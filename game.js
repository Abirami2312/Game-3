const $=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d');
let driver='OPERATOR',level=1,running=false,paused=false,elapsed=0,last=0,score=0,integrity=100,repairs=0,car={x:450,y:455,v:0},keys={},obstacles=[],anim=0;
const railX=450,railW=150,finishY=72;
$('loginForm').addEventListener('submit',e=>{e.preventDefault();driver=$('username').value.trim()||'OPERATOR';$('driverName').textContent=driver.toUpperCase();$('loginScreen').classList.add('hidden');$('gameScreen').classList.remove('hidden');draw();});
$('logoutBtn').onclick=()=>{running=false;$('gameScreen').classList.add('hidden');$('loginScreen').classList.remove('hidden');};
$('startBtn').onclick=start;$('restartBtn').onclick=()=>{if(running){start()}else{ready()}};
$('nextBtn').onclick=()=>{level=2;ready()};
function ready(){running=false;paused=false;$('overlay').classList.remove('hidden');$('overlayTitle').textContent=level===1?'Level 1 · Training Yard':'Level 2 · Blocker Run';$('overlayText').textContent=level===1?'Drive the maintenance vehicle along the damaged track. Collect all three repair markers. There is no time limit.':'Moving blockers now cross the rail line. Watch your timing, avoid collisions and reach the end before the shift timer expires.';$('startBtn').textContent='START SHIFT →';$('nextBtn').classList.add('hidden');draw();}
function start(){car={x:450,y:490,v:0};elapsed=0;score=0;integrity=100;repairs=0;anim=0;obstacles=level===2?[{x:370,y:300,w:55,h:24,phase:0},{x:520,y:170,w:55,h:24,phase:2}]:[];running=true;paused=false;last=performance.now();$('overlay').classList.add('hidden');$('vehicleStatus').textContent='IN OPERATION';$('nextBtn').classList.add('hidden');update();requestAnimationFrame(loop);}
window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();keys[e.key.toLowerCase()]=true;if(e.code==='Space'&&running){paused=!paused;if(!paused){last=performance.now();requestAnimationFrame(loop);}}});
window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
function loop(now){if(!running||paused)return;let dt=Math.min((now-last)/1000,.035);last=now;elapsed+=dt;anim+=dt;
 let up=keys.w||keys.arrowup,down=keys.s||keys.arrowdown,left=keys.a||keys.arrowleft,right=keys.d||keys.arrowright;
 if(up)car.v=Math.min(car.v+250*dt,240);else car.v*=Math.pow(.985,dt*60);if(down)car.v=Math.max(0,car.v-350*dt);
 if(left)car.x-=190*dt*(.4+car.v/180);if(right)car.x+=190*dt*(.4+car.v/180);car.x=Math.max(railX-railW/2+18,Math.min(railX+railW/2-18,car.x));
 // Damaged sleepers create small jolts; blockers move side-to-side in level 2.
 let roadOffset=(elapsed*car.v*.65)%90;
 if(level===2){obstacles.forEach(o=>{o.x=railX+Math.sin(anim*1.7+o.phase)*57;if(Math.abs(o.y-car.y)<25&&Math.abs(o.x-car.x)<42){integrity-=22*dt;car.v*=.97;}});if(elapsed>65){finish(false);return;}}
 // Repair points at fixed progress markers.
 let progress=Math.min(1,elapsed*(car.v/240)/13);
 let targetRepairs=Math.min(3,Math.floor(progress*3.2));if(targetRepairs>repairs){score+=250;repairs=targetRepairs;}
 score+=Math.max(0,Math.floor(car.v*dt*.12));if(integrity<=0){finish(false);return;}
 if(progress>=1){finish(true);return;}update();draw();requestAnimationFrame(loop);
}
function finish(win){running=false;$('overlay').classList.remove('hidden');$('overlayTitle').textContent=win?'ROUTE CLEARED!':'VEHICLE DISABLED';$('overlayText').textContent=win?`Great work, ${driver}. You completed the route with ${score} points and ${integrity.toFixed(0)}% vehicle integrity.`:'The vehicle took too much damage or the shift timer expired. Restart and try a safer line.';$('startBtn').textContent=win?'RUN AGAIN →':'TRY AGAIN →';$('vehicleStatus').textContent=win?'SHIFT COMPLETE':'NEEDS SERVICE';if(win&&level===1)$('nextBtn').classList.remove('hidden');update();}
function update(){$('level').textContent=String(level).padStart(2,'0');$('time').textContent=level===1?clock(elapsed):clock(Math.max(0,65-elapsed));$('score').textContent=String(score).padStart(4,'0');$('trackStatus').textContent=`${repairs} / 3`;$('healthBar').style.width=Math.max(0,integrity)+'%';$('healthText').textContent=`Vehicle integrity: ${Math.max(0,integrity).toFixed(0)}%`;}
function clock(t){let m=Math.floor(t/60),s=Math.floor(t%60);return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;}
function draw(){
 ctx.clearRect(0,0,900,560);ctx.fillStyle='#18271f';ctx.fillRect(0,0,900,560);
 // ground texture
 ctx.strokeStyle='#26392d';ctx.lineWidth=1;for(let x=0;x<900;x+=45){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,560);ctx.stroke()}for(let y=0;y<560;y+=45){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(900,y);ctx.stroke()}
 // ballast and rail bed
 ctx.fillStyle='#424943';ctx.fillRect(railX-105,0,210,560);ctx.fillStyle='#69716b';ctx.fillRect(railX-75,0,150,560);
 // sleepers
 let off=(elapsed*car.v*.65)%42;for(let y=-42+off;y<600;y+=42){ctx.fillStyle='#332b24';ctx.fillRect(railX-83,y,166,10);ctx.fillStyle='#75604a';ctx.fillRect(railX-83,y,166,3);}
 // rails
 ctx.fillStyle='#d1d6c9';ctx.fillRect(railX-57,0,8,560);ctx.fillRect(railX+49,0,8,560);ctx.fillStyle='#89958b';ctx.fillRect(railX-55,0,3,560);ctx.fillRect(railX+51,0,3,560);
 // damaged rail gaps and hazard warning
 [[railX-57,190],[railX+49,365]].forEach(([x,y],i)=>{ctx.fillStyle='#18271f';ctx.fillRect(x-3,y,14,35);ctx.strokeStyle='#ffb454';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x-7,y);ctx.lineTo(x+18,y+35);ctx.moveTo(x+18,y);ctx.lineTo(x-7,y+35);ctx.stroke();});
 // repair markers
 [440,310,180].forEach((y,i)=>{ctx.fillStyle=i<repairs?'#c6f36a':'#ffb454';ctx.beginPath();ctx.arc(railX,y,9,0,Math.PI*2);ctx.fill();ctx.fillStyle='#18231d';ctx.font='bold 9px Inter';ctx.fillText(String(i+1),railX-3,y+3);});
 if(level===2)obstacles.forEach(o=>{ctx.fillStyle='#e36d4e';ctx.fillRect(o.x-o.w/2,o.y-o.h/2,o.w,o.h);ctx.fillStyle='#ffd7a1';ctx.fillRect(o.x-o.w/2+6,o.y-3,o.w-12,6);ctx.fillStyle='#6a3025';ctx.font='9px Inter';ctx.fillText('BLOCKER',o.x-22,o.y+4);});
 // vehicle sprite
 ctx.save();ctx.translate(car.x,car.y);ctx.fillStyle='#111';ctx.fillRect(-23,-20,8,15);ctx.fillRect(15,-20,8,15);ctx.fillRect(-23,6,8,15);ctx.fillRect(15,6,8,15);ctx.fillStyle='#c6f36a';ctx.beginPath();ctx.roundRect(-20,-25,40,50,7);ctx.fill();ctx.fillStyle='#31443a';ctx.fillRect(-13,-16,26,12);ctx.fillStyle='#e7f5d1';ctx.fillRect(-11,-13,22,5);ctx.fillStyle='#ffb454';ctx.fillRect(-15,17,8,4);ctx.fillRect(7,17,8,4);ctx.fillStyle='#fff';ctx.fillRect(-3,-23,6,3);ctx.restore();
 // HUD canvas hints
 ctx.fillStyle='#edf4ed';ctx.font='bold 12px Inter';ctx.fillText(level===1?'TRAINING YARD · NO TIME PRESSURE':'BLOCKER RUN · SHIFT DEADLINE 01:05',22,28);
 ctx.fillStyle='#c6f36a';ctx.font='11px Inter';ctx.fillText('TRACK ROUTE →',railX+72,48);
}
ready();