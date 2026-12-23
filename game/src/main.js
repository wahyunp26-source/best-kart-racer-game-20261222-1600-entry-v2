import { createRace, stepRace, segmentAt, rankKarts, playerRank, formatTime,
  SEG_LEN, ROAD_W, MAX_SPEED, TRACKS } from './logic.js';

const cv = document.getElementById('game'), ctx = cv.getContext('2d');
const W = 1280, H = 800;
let screen = 'cover', race = null, trackIdx = 0, last = performance.now(), skyOff = 0;
const keys = {};
const input = { up: false, down: false, left: false, right: false, drift: false, item: false };
const DEMO = new URLSearchParams(location.search).get('demo');

addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
  if (screen === 'cover' && (e.code === 'Enter' || e.code === 'Space')) startRace();
  else if (screen === 'cover' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight'))
    trackIdx = (trackIdx + (e.code === 'ArrowRight' ? 1 : TRACKS.length - 1)) % TRACKS.length;
  else if (screen === 'results' && e.code === 'Enter') { screen = 'cover'; }
  else if (e.code === 'KeyR' && race) startRace();
  else if (e.code === 'Space' || e.code === 'KeyX') input.item = true;
});
addEventListener('keyup', e => keys[e.code] = false);
cv.addEventListener('pointerdown', e => {
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W;
  if (screen === 'cover') { if (x < W * 0.2) trackIdx = (trackIdx + TRACKS.length - 1) % TRACKS.length;
    else if (x > W * 0.8) trackIdx = (trackIdx + 1) % TRACKS.length; else startRace(); }
  else if (screen === 'results') screen = 'cover';
  else input.item = true;
});
function startRace() { race = createRace(TRACKS[trackIdx].id); screen = 'race'; }
function readInput() {
  input.up = !!(keys.ArrowUp || keys.KeyW);
  input.down = !!(keys.ArrowDown || keys.KeyS);
  input.left = !!(keys.ArrowLeft || keys.KeyA);
  input.right = !!(keys.ArrowRight || keys.KeyD);
  input.drift = !!(keys.ShiftLeft || keys.ShiftRight || keys.KeyZ);
  if (DEMO) { // autopilot for screenshots: steer to center, drift bends
    const seg = segmentAt(race, race.karts[0].progress + SEG_LEN * 6);
    input.up = true; input.left = race.karts[0].x > 0.15; input.right = race.karts[0].x < -0.15;
    input.drift = Math.abs(seg.curve) > 1.6;
    if (race.karts[0].item && Math.random() < 0.01) input.item = true;
  }
}
// ---------- drawing helpers ----------
function poly(x1,y1,x2,y2,x3,y3,x4,y4,c){ctx.fillStyle=c;ctx.beginPath();
  ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineTo(x3,y3);ctx.lineTo(x4,y4);ctx.closePath();ctx.fill();}
function text(s,x,y,size,c='#fff',align='center',weight=800){
  ctx.fillStyle=c;ctx.font=`${weight} ${size}px system-ui,sans-serif`;
  ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(s,x,y);}
function shadowText(s,x,y,size,c){ctx.fillStyle='rgba(0,0,0,.45)';
  ctx.font=`900 ${size}px system-ui,sans-serif`;ctx.textAlign='center';
  ctx.fillText(s,x+4,y+5);text(s,x,y,size,c,'center',900);}
function sky() {
  const g = ctx.createLinearGradient(0,0,0,H*0.62);
  g.addColorStop(0,'#2b1055'); g.addColorStop(0.45,'#7597de');
  g.addColorStop(0.75,'#ff9a5a'); g.addColorStop(1,'#ffd23f');
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H*0.62);
  // sun
  const sx = W*0.5 - skyOff*0.4, sy = H*0.46;
  const sg = ctx.createRadialGradient(sx,sy,10,sx,sy,190);
  sg.addColorStop(0,'rgba(255,240,180,.95)'); sg.addColorStop(0.35,'rgba(255,170,80,.75)');
  sg.addColorStop(1,'rgba(255,140,60,0)');
  ctx.fillStyle=sg; ctx.beginPath(); ctx.arc(sx,sy,190,0,7); ctx.fill();
  ctx.fillStyle='#fff3b0'; ctx.beginPath(); ctx.arc(sx,sy,62,0,7); ctx.fill();
  // sea + distant cranes skyline
  ctx.fillStyle='#1d4e6b'; ctx.fillRect(0,H*0.55,W,H*0.09);
  ctx.fillStyle='rgba(255,210,120,.5)';
  for(let i=0;i<40;i++){const y=H*0.56+ (i*37)%60;ctx.fillRect((i*173-skyOff*2)%W,y,44,3);}
  ctx.fillStyle='#241b3a';
  for (let i=0;i<7;i++){ const x=((i*260 - skyOff*1.2)%(W+300)+W+300)%(W+300)-150;
    ctx.fillRect(x,H*0.55-90,14,90); ctx.fillRect(x-10,H*0.55-98,150,12);
    ctx.fillRect(x+118,H*0.55-98,5,44); ctx.fillRect(x+104,H*0.55-56,32,20); }
  ctx.fillStyle='#241b3a'; ctx.fillRect(0,H*0.605,W,H*0.015);
}
function drawKart(x,y,s,color,name,isPlayer,spin,shield) {
  ctx.save(); ctx.translate(x,y); if (spin) ctx.rotate(Math.sin(performance.now()/60)*0.5);
  ctx.fillStyle='rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0,4*s,52*s,11*s,0,0,7); ctx.fill();
  // wheels
  ctx.fillStyle='#14141c';
  for (const [wx,wy,wr] of [[-46,-8,17],[46,-8,17],[-38,-34,12],[38,-34,12]]) {
    ctx.beginPath(); ctx.arc(wx*s,wy*s,wr*s,0,7); ctx.fill();
    ctx.fillStyle='#e8e8f0'; ctx.beginPath(); ctx.arc(wx*s,wy*s,wr*0.42*s,0,7); ctx.fill(); ctx.fillStyle='#14141c';
  }
  // body
  ctx.fillStyle=color;
  ctx.beginPath(); ctx.moveTo(-44*s,-6*s); ctx.lineTo(-30*s,-38*s); ctx.lineTo(30*s,-38*s);
  ctx.lineTo(44*s,-6*s); ctx.closePath(); ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.28)'; ctx.fillRect(-30*s,-38*s,60*s,7*s);
  // spoiler + seat + driver
  ctx.fillStyle='#22223a'; ctx.fillRect(-42*s,-62*s,84*s,9*s); ctx.fillRect(-6*s,-56*s,12*s,16*s);
  ctx.fillStyle=color; ctx.beginPath(); ctx.arc(0,-58*s,21*s,0,7); ctx.fill(); // helmet
  ctx.fillStyle='#fff'; ctx.fillRect(-21*s,-66*s,42*s,7*s);
  ctx.fillStyle='#1b1b2e'; ctx.fillRect(-15*s,-58*s,30*s,8*s); // visor
  if (shield) { ctx.strokeStyle='rgba(120,230,255,.85)'; ctx.lineWidth=4*s;
    ctx.beginPath(); ctx.arc(0,-34*s,58*s,0,7); ctx.stroke(); }
  ctx.restore();
  if (name) { text(name,x,y-92*s,Math.max(13,17*s),'#fff'); }
  if (isPlayer) { ctx.fillStyle='#ffd23f'; ctx.beginPath();
    ctx.moveTo(x-11,y-118*s); ctx.lineTo(x+11,y-118*s); ctx.lineTo(x,y-100*s); ctx.fill(); }
}
function drawSprite(kind,x,y,s) {
  ctx.save(); ctx.translate(x,y);
  if (kind==='palm'){ ctx.strokeStyle='#5b3a29'; ctx.lineWidth=9*s;
    ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(14*s,-90*s,34*s,-150*s); ctx.stroke();
    ctx.strokeStyle='#1e9e6a'; ctx.lineWidth=7*s;
    for(let i=0;i<6;i++){const a=-0.4-i*0.45;ctx.beginPath();ctx.moveTo(34*s,-150*s);
      ctx.quadraticCurveTo(34*s+Math.cos(a)*70*s,-150*s+Math.sin(a)*46*s-24*s,
        34*s+Math.cos(a)*118*s,-150*s+Math.sin(a)*70*s+16*s);ctx.stroke();} }
  else if (kind==='lamp'){ ctx.fillStyle='#2b2b40'; ctx.fillRect(-4*s,-150*s,8*s,150*s);
    ctx.fillRect(-4*s,-150*s,44*s,7*s); ctx.fillStyle='#ffe9a3';
    ctx.beginPath(); ctx.arc(42*s,-138*s,11*s,0,7); ctx.fill(); }
  else if (kind==='crate'){ const cols=['#e4572e','#2a9d8f','#4361ee','#f4a261'];
    ctx.fillStyle=cols[Math.abs(Math.round(x))%4]; ctx.fillRect(-62*s,-64*s,124*s,64*s);
    ctx.strokeStyle='rgba(0,0,0,.35)'; ctx.lineWidth=4*s; ctx.strokeRect(-62*s,-64*s,124*s,64*s);
    for(let i=-2;i<3;i++){ctx.beginPath();ctx.moveTo(i*24*s,-64*s);ctx.lineTo(i*24*s,0);ctx.stroke();} }
  else if (kind==='crane'){ ctx.fillStyle='#31254f'; ctx.fillRect(-8*s,-260*s,16*s,260*s);
    ctx.fillRect(-8*s,-268*s,190*s,14*s); ctx.fillRect(160*s,-268*s,6*s,90*s);
    ctx.fillStyle='#e4572e'; ctx.fillRect(128*s,-180*s,70*s,44*s); }
  else if (kind==='buoy'){ ctx.fillStyle='#e63946'; ctx.beginPath();
    ctx.moveTo(-26*s,0);ctx.lineTo(0,-78*s);ctx.lineTo(26*s,0);ctx.fill();
    ctx.fillStyle='#fff'; ctx.fillRect(-15*s,-46*s,30*s,12*s); }
  else if (kind==='box'){ const bob=Math.sin(performance.now()/280+x)*8*s;
    ctx.translate(0,-52*s+bob); ctx.rotate(performance.now()/900);
    const g=ctx.createLinearGradient(-34*s,-34*s,34*s,34*s);
    g.addColorStop(0,'#7bf1ff');g.addColorStop(0.5,'#ff8fab');g.addColorStop(1,'#ffd23f');
    ctx.fillStyle=g; ctx.fillRect(-34*s,-34*s,68*s,68*s);
    ctx.strokeStyle='#fff'; ctx.lineWidth=4*s; ctx.strokeRect(-34*s,-34*s,68*s,68*s);
    text('?',0,2*s,44*s,'#fff'); }
  ctx.restore();
}
const CAM_H = 1150, CAM_Z = SEG_LEN * 5.2, DRAW = 90;
function project(camX,camY,camZ,x,y,z){
  const dz = Math.max(1, z - camZ), scale = 1 / dz;
  return { x: W/2 + scale*(x-camX)*W*0.62, y: H*0.62 - scale*(y-camY)*H*0.62,
           w: scale*ROAD_W*W*0.62, scale };
}
function renderRace() {
  const player = race.karts[0];
  skyOff = (skyOff + segmentAt(race,player.progress).curve * player.speed/MAX_SPEED * 2.2) % 4000;
  sky();
  const baseSeg = segmentAt(race, player.progress);
  const basePct = (player.progress % SEG_LEN) / SEG_LEN;
  const playerY = baseSeg.y1 + (baseSeg.y2 - baseSeg.y1) * basePct;
  const camZ = player.progress - CAM_Z;
  const camY = playerY + CAM_H;
  let x = 0, dx = -(baseSeg.curve * basePct);
  const projected = [];
  for (let n = 0; n < DRAW; n++) {
    const seg = race.segments[(baseSeg.index + n) % race.segments.length];
    const looped = baseSeg.index + n >= race.segments.length;
    const z1 = (baseSeg.index + n) * SEG_LEN + (looped ? 0 : 0);
    const worldZ = player.progress - (player.progress % SEG_LEN) + n * SEG_LEN;
    const p1 = project(player.x * ROAD_W - x, camY, camZ, -ROAD_W, seg.y1, worldZ);
    const p2 = project(player.x * ROAD_W - x - dx, camY, camZ, ROAD_W, seg.y2, worldZ + SEG_LEN);
    const c1 = project(player.x * ROAD_W - x, camY, camZ, 0, seg.y1, worldZ);
    const c2 = project(player.x * ROAD_W - x - dx, camY, camZ, 0, seg.y2, worldZ + SEG_LEN);
    projected.push({ seg, p1, p2, c1, c2, worldZ });
    x += dx; dx += seg.curve;
  }
  // draw near -> far, clipping segments hidden behind hills (classic racer)
  let maxY = H;
  const drawn = [];
  for (let n = 0; n < DRAW; n++) {
    const { seg, c1, c2 } = projected[n];
    if (c1.y >= maxY) continue;
    const fog = Math.min(0.82, n / DRAW * 1.05);
    const grass = seg.color === 'dark' ? '#0e7c61' : '#12a150';
    const road = seg.color === 'start' ? '#e8e8f0' : seg.color === 'dark' ? '#3d405b' : '#474b6b';
    const rumble = seg.color === 'dark' ? '#e63946' : '#f1faee';
    ctx.fillStyle = grass; ctx.fillRect(0, c2.y, W, c1.y - c2.y + 2);
    poly(c1.x-c1.w*1.18,c1.y, c1.x+c1.w*1.18,c1.y, c2.x+c2.w*1.18,c2.y, c2.x-c2.w*1.18,c2.y, rumble);
    poly(c1.x-c1.w,c1.y, c1.x+c1.w,c1.y, c2.x+c2.w,c2.y, c2.x-c2.w,c2.y, road);
    if (seg.color !== 'start' && Math.floor(seg.index/3)%2===0)
      poly(c1.x-c1.w*0.02,c1.y, c1.x+c1.w*0.02,c1.y, c2.x+c2.w*0.02,c2.y, c2.x-c2.w*0.02,c2.y,'rgba(255,255,255,.75)');
    if (fog > 0.05) { ctx.fillStyle = `rgba(255,154,90,${fog*0.55})`;
      ctx.fillRect(0, c2.y, W, c1.y - c2.y + 2); }
    maxY = Math.min(maxY, c1.y);
    drawn.push(projected[n]);
  }
  // sprites + karts far -> near
  for (const { seg, c1, worldZ } of [...drawn].reverse()) {
    const s = c1.w / ROAD_W * 2.6;
    for (const sp of seg.sprites)
      drawSprite(sp.kind, c1.x + sp.offset * c1.w, c1.y, Math.max(0.02, s));
    for (const kart of race.karts) {
      if (kart.id === 0) continue;
      let dz = kart.progress - worldZ;
      if (dz >= 0 && dz < SEG_LEN) {
        const ks = Math.max(0.06, c1.w / ROAD_W * 2.3);
        drawKart(c1.x + kart.x * c1.w, c1.y, ks, kart.color, ks > 0.28 ? kart.name : '',
          false, kart.spin > 0, kart.shield > 0);
      }
    }
    for (const sh of race.shells) {
      const dz = sh.z - worldZ;
      if (dz >= 0 && dz < SEG_LEN) { ctx.fillStyle = '#2ee66b';
        ctx.beginPath(); ctx.arc(c1.x + sh.x*c1.w, c1.y - 26*s, Math.max(3,26*s), 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(c1.x + sh.x*c1.w, c1.y - 26*s, Math.max(1.5,11*s), 0, 7); ctx.fill(); }
    }
    for (const b of race.bananas) {
      const dz = b.z - worldZ;
      if (dz >= 0 && dz < SEG_LEN) text('🍌', c1.x + b.x*c1.w, c1.y - 14*s, Math.max(10, 40*s));
    }
  }
  // player kart, big at bottom, leaning with steer + drift smoke/flames
  const px = W/2 + (input.right?26:0) - (input.left?26:0), py = H - 66;
  if (player.driftTier > 0 || player.boost > 0) {
    const flame = player.boost > 0 ? '#ff8c42' : player.driftTier === 2 ? '#ff5d8f' : '#4cc9f0';
    for (const fx of [-34, 34]) { ctx.fillStyle = flame; ctx.beginPath();
      ctx.moveTo(px+fx-13, py-6); ctx.lineTo(px+fx+13, py-6);
      ctx.lineTo(px+fx, py+44+Math.random()*26); ctx.fill(); }
  }
  drawKart(px, py, 1.55, player.color, '', true, player.spin > 0, player.shield > 0);
  hud(player);
}
function hud(player) {
  const rank = playerRank(race);
  ctx.fillStyle = 'rgba(16,12,38,.62)';
  ctx.beginPath(); ctx.roundRect(22,20,300,118,18); ctx.fill();
  ctx.beginPath(); ctx.roundRect(W-322,20,300,118,18); ctx.fill();
  text('POSITION', 52, 48, 19, '#ffd6a5', 'left');
  text(rank + ' / 8', 52, 98, 52, '#fff', 'left', 900);
  text('LAP ' + player.lap + '/' + race.track.laps, 300, 104, 27, '#7bf1ff', 'right', 900);
  text('TIME ' + formatTime(race.time), W-52, 48, 24, '#fff', 'right');
  text(Math.round(player.speed/MAX_SPEED*212) + ' km/h', W-52, 98, 46, '#ffd23f', 'right', 900);
  // item slot
  ctx.fillStyle = 'rgba(16,12,38,.62)';
  ctx.beginPath(); ctx.roundRect(W/2-58,22,116,96,18); ctx.fill();
  ctx.strokeStyle = player.item ? '#ffd23f' : 'rgba(255,255,255,.25)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(W/2-58,22,116,96,18); ctx.stroke();
  const icons = { turbo:'🚀', shell:'🐢', banana:'🍌', star:'⭐', bolt:'⚡' };
  text(player.item ? icons[player.item] : '·', W/2, 62, 52);
  text(player.item ? player.item.toUpperCase() + ' [SPACE]' : 'ITEM', W/2, 104, 16, '#ffd6a5');
  // standings strip
  const order = rankKarts(race);
  order.forEach((k,i)=>{ const x = 40 + i*44;
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(x, H-34, 16, 0, 7); ctx.fill();
    text(String(i+1), x, H-33, 17, '#14141c', 'center', 900); });
  // progress bar
  const prog = Math.min(1, player.progress / (race.trackLength * race.track.laps));
  ctx.fillStyle='rgba(255,255,255,.25)'; ctx.fillRect(W-420,H-44,380,14);
  ctx.fillStyle='#ffd23f'; ctx.fillRect(W-420,H-44,380*prog,14);
  text('🏁', W-24, H-36, 26);
  if (player.driftTier > 0) text(player.driftTier === 2 ? 'DRIFT BOOST MAX!' : 'DRIFT…',
    W/2, H-150, 30, player.driftTier === 2 ? '#ff5d8f' : '#4cc9f0', 'center', 900);
  if (race.state === 'countdown')
    shadowText(String(Math.max(1, Math.ceil(race.countdown))), W/2, H*0.4, 170, '#ffd23f');
  else if (race.messageT > 0) shadowText(race.message, W/2, H*0.34, 74, '#fff');
  text('↑ drive · ←→ steer · SHIFT drift · SPACE item · R restart', W/2, H-16, 17, 'rgba(255,255,255,.85)');
}
function renderCover() {
  skyOff += 0.6; sky();
  // fake road wedge
  poly(W*0.06,H, W*0.94,H, W*0.56,H*0.62, W*0.44,H*0.62, '#3d405b');
  poly(W*0.485,H, W*0.515,H, W*0.505,H*0.62, W*0.495,H*0.62, '#ffd23f');
  drawKart(W*0.5, H-96, 1.7, '#ffd23f', '', true, false, false);
  drawKart(W*0.3, H-70, 1.15, '#ff5d8f', 'MARINA', false, false, false);
  drawKart(W*0.7, H-70, 1.15, '#4cc9f0', 'CAPTAIN', false, false, false);
  shadowText('SUNSET HARBOR GP', W/2, 128, 92, '#ffd23f');
  text('8 karts · 3 laps · drift boosts · comeback items · dock shortcut vibes', W/2, 196, 27, '#fff');
  const t = TRACKS[trackIdx];
  ctx.fillStyle='rgba(16,12,38,.72)'; ctx.beginPath(); ctx.roundRect(W/2-360,238,720,132,22); ctx.fill();
  text('◀  ' + t.name.toUpperCase() + '  ▶', W/2, 282, 42, '#7bf1ff', 'center', 900);
  text(t.blurb, W/2, 330, 24, '#ffe9d6');
  shadowText('PRESS ENTER TO RACE', W/2, 452, 44, '#fff');
  text('↑ drive · ←→ steer · SHIFT drift through bends for boost · SPACE use item', W/2, 512, 23, '#fff');
  text('Items favor the back of the pack — last place can still win. 🏆', W/2, 548, 23, '#ffd6a5');
}
function renderResults() {
  sky(); ctx.fillStyle='rgba(16,12,38,.55)'; ctx.fillRect(0,0,W,H);
  const order = rankKarts(race), rank = playerRank(race);
  shadowText(rank === 1 ? '🏆 YOU WIN THE HARBOR!' : 'FINISHED ' + rank + ' / 8', W/2, 110, 72,
    rank === 1 ? '#ffd23f' : '#fff');
  order.forEach((k,i)=>{ const y = 196 + i*62;
    ctx.fillStyle = k.id === 0 ? 'rgba(255,210,63,.9)' : 'rgba(255,255,255,.14)';
    ctx.beginPath(); ctx.roundRect(W/2-330,y-26,660,52,14); ctx.fill();
    text((i+1)+'.', W/2-290, y, 30, k.id===0?'#14141c':'#fff', 'left', 900);
    ctx.fillStyle=k.color; ctx.beginPath(); ctx.arc(W/2-215,y,17,0,7); ctx.fill();
    text(k.name, W/2-180, y, 30, k.id===0?'#14141c':'#fff', 'left', 900);
    text(k.finishTime ? formatTime(k.finishTime) : 'DNF', W/2+290, y, 28,
      k.id===0?'#14141c':'#ffd6a5', 'right'); });
  text('ENTER — back to cover · R — race again', W/2, H-52, 25, '#fff');
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (screen === 'race' && race) {
    readInput();
    stepRace(race, input, dt);
    renderRace();
    if (race.state === 'finished') screen = 'results';
  } else if (screen === 'results') renderResults();
  else renderCover();
  requestAnimationFrame(frame);
}
if (DEMO) { startRace(); race.countdown = 0.01;
  const secs = parseFloat(DEMO) || 8;
  for (let t = 0; t < secs; t += 1/60) { readInput(); stepRace(race, input, 1/60); }
  if (new URLSearchParams(location.search).get('screen') === 'results') {
    race.karts.forEach((k,i)=>{ k.finished = true; k.finishTime = 142 + i*3.7; k.progress = race.trackLength*3 - i*900; });
    screen = 'results';
  }
}
requestAnimationFrame(frame);
