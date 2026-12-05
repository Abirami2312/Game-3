const $ = id => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height, CX = W / 2;
const tracks = [
  { name: 'Training Yard', time: 0, hazards: 0, weather: 'Clear', target: 3 },
  { name: 'Signal Sprint', time: 75, hazards: 2, weather: 'Clear', target: 4 },
  { name: 'Storm Tunnels', time: 85, hazards: 3, weather: 'Rain', target: 5 },
  { name: 'Night Express', time: 90, hazards: 4, weather: 'Night', target: 6 }
];
const save = (() => { try { return JSON.parse(localStorage.getItem('railRunnerSave')) || {}; } catch { return {}; } })();
let driver = 'OPERATOR', level = 0, running = false, paused = false, elapsed = 0, last = 0;
let score = 0, integrity = 100, repairs = 0, distance = 0, combo = 0, coins = 0;
let car = { x: CX, y: 465, v: 0 }, keys = {}, hazards = [], pickups = [], particles = [];
let anim = 0, audio = null, soundOn = true, shield = 0, boost = 0, invincible = 0;

$('loginForm').addEventListener('submit', e => {
  e.preventDefault(); driver = $('username').value.trim().slice(0, 18) || 'OPERATOR';
  $('driverName').textContent = driver.toUpperCase(); $('loginScreen').classList.add('hidden');
  $('gameScreen').classList.remove('hidden'); update(); ready();
});
$('logoutBtn').onclick = () => { running = false; paused = false; $('gameScreen').classList.add('hidden'); $('loginScreen').classList.remove('hidden'); };
$('startBtn').onclick = () => paused ? togglePause() : start();
$('restartBtn').onclick = () => start();
$('nextBtn').onclick = () => { level = (level + 1) % tracks.length; ready(); };
$('pauseBtn').onclick = togglePause;
$('soundBtn').onclick = () => { soundOn = !soundOn; $('soundBtn').textContent = soundOn ? '♫ SOUND ON' : '♫ SOUND OFF'; if (soundOn) beep(440, .06); };
$('upgradeBtn').onclick = buyUpgrade;
function ready() {
  running = paused = false;
  const mission = tracks[level];
  $('overlay').classList.remove('hidden'); $('overlayTitle').textContent = `Stage ${level + 1} · ${mission.name}`;
  $('overlayText').textContent = `${mission.weather} conditions. Collect ${mission.target} repair kits, avoid hazards, and reach the end${mission.time ? ` within ${mission.time} seconds` : ''}.`;
  $('startBtn').textContent = 'START SHIFT →'; $('nextBtn').classList.add('hidden');
  $('vehicleStatus').textContent = 'READY FOR DUTY'; update(); draw();
}
function start() {
  const mission = tracks[level]; car = { x: CX, y: 465, v: 0 }; elapsed = score = repairs = distance = combo = coins = anim = 0;
  integrity = 100; shield = Math.min(1, (save.shield || 0) * 1.5); boost = 0; invincible = 0;
  hazards = Array.from({ length: mission.hazards }, (_, i) => ({ x: CX, y: 125 + i * 115, phase: i * 1.8, speed: 1 + i * .13, hit: false }));
  pickups = Array.from({ length: mission.target }, (_, i) => ({ x: CX + Math.sin(i * 2.3) * 50, y: 420 - i * 72, type: i % 4 === 3 ? 'boost' : 'repair', taken: false }));
  particles = []; running = true; paused = false; last = performance.now();
  $('overlay').classList.add('hidden'); $('vehicleStatus').textContent = 'IN OPERATION'; $('nextBtn').classList.add('hidden');
  update(); requestAnimationFrame(loop);
}
function togglePause() {
  if (!running) return; paused = !paused;
  $('pauseBtn').textContent = paused ? '▶ RESUME' : 'Ⅱ PAUSE';
  if (paused) { $('overlay').classList.remove('hidden'); $('overlayTitle').textContent = 'SHIFT PAUSED'; $('overlayText').textContent = 'Take a breath. Your progress is saved for this run.'; $('startBtn').textContent = 'RESUME SHIFT →'; }
  else { $('overlay').classList.add('hidden'); last = performance.now(); requestAnimationFrame(loop); }
}
window.addEventListener('keydown', e => {
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
  keys[e.key.toLowerCase()] = true; if (e.code === 'Space' && !e.repeat) togglePause();
});
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
window.addEventListener('blur', () => { keys = {}; if (running && !paused) togglePause(); });
function loop(now) {
  if (!running || paused) return;
  const dt = Math.min((now - last) / 1000, .035); last = now; elapsed += dt; anim += dt;
  const mission = tracks[level], up = keys.w || keys.arrowup, down = keys.s || keys.arrowdown;
  if (up) car.v = Math.min(car.v + 320 * dt, 270 + (save.engine || 0) * 18); else car.v *= Math.pow(.982, dt * 60);
  if (down) car.v = Math.max(0, car.v - 410 * dt);
  if (keys.shift && car.v > 70 && boost < 1.5) { car.v = Math.min(340, car.v + 185 * dt); boost += dt; }
  else boost = Math.max(0, boost - dt * .65);
  const steer = (keys.a || keys.arrowleft ? -1 : 0) + (keys.d || keys.arrowright ? 1 : 0);
  car.x += steer * 220 * dt * (.45 + car.v / 180);
  car.x = Math.max(CX - 74, Math.min(CX + 74, car.x));
  distance += car.v * dt; invincible = Math.max(0, invincible - dt); shield = Math.max(0, shield - dt);
  hazards.forEach(h => {
    h.x = CX + Math.sin(anim * h.speed + h.phase) * 58; h.y += (car.v * .17 + 15) * dt;
    if (h.y > H + 20) { h.y = -30; h.hit = false; }
    if (invincible <= 0 && !h.hit && Math.abs(h.y - car.y) < 29 && Math.abs(h.x - car.x) < 33) {
      h.hit = true; combo = 0; invincible = 1.05; if (shield) shield = 0; else integrity -= 16;
      car.v *= .58; burst(car.x, car.y, '#ff765d', 12); beep(130, .12);
    }
  });
  pickups.forEach(p => {
    p.y += car.v * .16 * dt;
    if (p.y > H + 15 && !p.taken) p.y = -20;
    if (!p.taken && Math.abs(p.y - car.y) < 28 && Math.abs(p.x - car.x) < 31) {
      p.taken = true; combo++; coins++; score += 175 * Math.min(combo, 6);
      if (p.type === 'repair') { repairs++; integrity = Math.min(100, integrity + 9); }
      else { car.v = Math.min(350, car.v + 90); }
      burst(p.x, p.y, p.type === 'repair' ? '#c6f36a' : '#70d9ff', 14); beep(620 + combo * 40, .07);
    }
  });
  particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }); particles = particles.filter(p => p.life > 0);
  score += Math.floor(car.v * dt * .09); if (integrity <= 0) return finish(false);
  if (mission.time && elapsed >= mission.time) return finish(false);
  if (distance >= 1800) return finish(true);
  update(); draw(); requestAnimationFrame(loop);
}
function finish(win) {
  running = false; save.best = Math.max(save.best || 0, score); save.coins = (save.coins || 0) + coins;
  save.stages = Math.max(save.stages || 0, win ? level + 1 : level); localStorage.setItem('railRunnerSave', JSON.stringify(save));
  $('overlay').classList.remove('hidden'); $('overlayTitle').textContent = win ? 'ROUTE CLEARED!' : 'VEHICLE DISABLED';
  $('overlayText').textContent = win ? `Great run, ${driver}! ${score} points, ${repairs} repairs and ${coins} bolts collected. Your best: ${save.best}.` : 'The shift ended before the route was clear. Upgrade your cart or try a safer line.';
  $('startBtn').textContent = win ? 'RUN AGAIN →' : 'TRY AGAIN →'; $('vehicleStatus').textContent = win ? 'SHIFT COMPLETE' : 'NEEDS SERVICE';
  if (win) $('nextBtn').classList.remove('hidden'); update();
}
function buyUpgrade() {
  const price = 8 + (save.engine || 0) * 8;
  if ((save.coins || 0) < price) { $('upgradeBtn').textContent = `NEED ${price} BOLTS`; setTimeout(updateUpgradeLabel, 1300); return; }
  save.coins -= price; save.engine = (save.engine || 0) + 1; localStorage.setItem('railRunnerSave', JSON.stringify(save));
  beep(700, .1); updateUpgradeLabel();
}
function updateUpgradeLabel() { $('upgradeBtn').textContent = `ENGINE UPGRADE · ${8 + (save.engine || 0) * 8} BOLTS`; }
function update() {
  const mission = tracks[level]; $('level').textContent = String(level + 1).padStart(2, '0');
  $('time').textContent = mission.time ? clock(Math.max(0, mission.time - elapsed)) : clock(elapsed);
  $('score').textContent = String(score).padStart(5, '0'); $('trackStatus').textContent = `${repairs} / ${mission.target}`;
  $('healthBar').style.width = `${Math.max(0, integrity)}%`; $('healthText').textContent = `Vehicle integrity: ${Math.max(0, integrity).toFixed(0)}%`;
  $('bestScore').textContent = String(save.best || 0).padStart(5, '0'); $('boltCount').textContent = String(save.coins || 0);
  $('stageName').textContent = mission.name.toUpperCase(); updateUpgradeLabel();
}
function clock(t) { return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`; }
function burst(x, y, color, n) { for (let i = 0; i < n; i++) particles.push({ x, y, vx: (Math.random() - .5) * 180, vy: (Math.random() - .5) * 180, life: .45 + Math.random() * .4, color }); }
function beep(freq, duration) {
  if (!soundOn) return; try { audio ||= new AudioContext(); const osc = audio.createOscillator(), gain = audio.createGain();
    osc.frequency.value = freq; gain.gain.setValueAtTime(.045, audio.currentTime); gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + duration);
    osc.connect(gain); gain.connect(audio.destination); osc.start(); osc.stop(audio.currentTime + duration);
  } catch { /* Sound is optional when browser audio is unavailable. */ }
}
function draw() {
  const mission = tracks[level]; ctx.clearRect(0, 0, W, H);
  const night = mission.weather === 'Night', rain = mission.weather === 'Rain';
  ctx.fillStyle = night ? '#101a28' : '#18271f'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = night ? '#202d3a' : '#26392d'; ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 45) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 45) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.fillStyle = '#424943'; ctx.fillRect(CX - 105, 0, 210, H); ctx.fillStyle = '#69716b'; ctx.fillRect(CX - 75, 0, 150, H);
  const off = (anim * (car.v * .55 + 25)) % 42;
  for (let y = -42 + off; y < H; y += 42) { ctx.fillStyle = '#332b24'; ctx.fillRect(CX - 83, y, 166, 10); ctx.fillStyle = '#75604a'; ctx.fillRect(CX - 83, y, 166, 3); }
  ctx.fillStyle = '#d1d6c9'; ctx.fillRect(CX - 57, 0, 8, H); ctx.fillRect(CX + 49, 0, 8, H);
  ctx.fillStyle = '#89958b'; ctx.fillRect(CX - 55, 0, 3, H); ctx.fillRect(CX + 51, 0, 3, H);
  pickups.forEach(p => { if (p.taken) return; ctx.fillStyle = p.type === 'repair' ? '#c6f36a' : '#70d9ff'; ctx.beginPath(); ctx.arc(p.x, p.y, 10 + Math.sin(anim * 5) * 2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#17231d'; ctx.font = 'bold 10px Inter'; ctx.fillText(p.type === 'repair' ? '+' : '»', p.x - 3, p.y + 4); });
  hazards.forEach(h => { ctx.fillStyle = '#e36d4e'; ctx.fillRect(h.x - 26, h.y - 11, 52, 22); ctx.fillStyle = '#ffd7a1'; ctx.fillRect(h.x - 19, h.y - 3, 38, 6); });
  particles.forEach(p => { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 4, 4); }); ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(car.x, car.y); if (invincible > 0 && Math.floor(anim * 18) % 2) ctx.globalAlpha = .4;
  ctx.fillStyle = '#111'; ctx.fillRect(-23, -20, 8, 15); ctx.fillRect(15, -20, 8, 15); ctx.fillRect(-23, 6, 8, 15); ctx.fillRect(15, 6, 8, 15);
  ctx.fillStyle = shield > 0 ? '#70d9ff' : '#c6f36a'; ctx.beginPath(); ctx.roundRect(-20, -25, 40, 50, 7); ctx.fill();
  ctx.fillStyle = '#31443a'; ctx.fillRect(-13, -16, 26, 12); ctx.fillStyle = '#e7f5d1'; ctx.fillRect(-11, -13, 22, 5);
  ctx.fillStyle = '#ffb454'; ctx.fillRect(-15, 17, 8, 4); ctx.fillRect(7, 17, 8, 4); ctx.restore();
  if (rain) { ctx.strokeStyle = '#9dc7e455'; for (let i = 0; i < 65; i++) { const x = (i * 97 + anim * 185) % W, y = (i * 59 + anim * 320) % H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 12); ctx.stroke(); } }
  if (night) { const g = ctx.createRadialGradient(car.x, car.y, 45, car.x, car.y, 330); g.addColorStop(0, '#ffe3a522'); g.addColorStop(1, '#000a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  ctx.fillStyle = '#edf4ed'; ctx.font = 'bold 12px Inter'; ctx.fillText(`${mission.weather.toUpperCase()} · ${mission.name.toUpperCase()}`, 22, 28);
  ctx.fillStyle = '#c6f36a'; ctx.font = '11px Inter'; ctx.fillText(`ROUTE ${Math.min(100, Math.floor(distance / 18.5))}%`, CX + 72, 48);
}
ready();
