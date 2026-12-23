// SUNSET HARBOR GP — pure race logic (no DOM). Deterministic, testable.
export const RACERS = [
  { name: 'YOU', color: '#ffd23f', skill: 1.0 },
  { name: 'MARINA', color: '#ff5d8f', skill: 0.985 },
  { name: 'CAPTAIN', color: '#4cc9f0', skill: 0.975 },
  { name: 'PEARL', color: '#f1fa8c', skill: 0.965 },
  { name: 'DIESEL', color: '#90e0a8', skill: 0.955 },
  { name: 'CORAL', color: '#ff9770', skill: 0.945 },
  { name: 'ANCHOR', color: '#b8b8ff', skill: 0.935 },
  { name: 'GULL', color: '#ffffff', skill: 0.92 },
];
export const ITEMS = ['turbo', 'shell', 'banana', 'star', 'bolt'];
export const TRACKS = [
  { id: 'harbor', name: 'Sunset Harbor', laps: 3, seed: 7,
    blurb: 'Cranes, containers and a dock shortcut at golden hour.',
    sections: [[26,0,0],[18,0.6,10],[14,-1.4,-6],[22,0,14],[16,2.2,4],[12,-0.8,20],[20,0,-12],[15,-2.4,2],[24,0.4,8],[13,1.6,-18],[18,-0.4,0],[16,0,6]] },
  { id: 'lighthouse', name: 'Lighthouse Loop', laps: 3, seed: 23,
    blurb: 'Cliff bends above the bay, gulls on the racing line.',
    sections: [[22,0,6],[15,-2.0,16],[18,1.2,-4],[12,2.6,22],[20,-0.6,-14],[14,-2.8,8],[24,0,0],[13,1.8,18],[17,-1.2,-20],[21,0.8,4],[12,-2.2,10],[19,0,-6]] },
];
export const SEG_LEN = 200, RUMBLE = 3, ROAD_W = 2100;
export function buildTrack(track) {
  const segs = []; let y = 0;
  const add = (curve, dy) => {
    const n = segs.length;
    segs.push({ index: n, curve, y1: y, y2: y + dy, sprites: [], cars: [],
      color: Math.floor(n / RUMBLE) % 2 ? 'dark' : 'light' });
    y += dy;
  };
  for (const [len, curve, hill] of track.sections) {
    const enter = Math.floor(len / 3), leave = len - enter * 2;
    for (let i = 0; i < enter; i++) add(curve * i / enter, hill * i / enter / SEG_LEN * 10);
    for (let i = 0; i < leave; i++) add(curve, hill / SEG_LEN * 10);
    for (let i = 0; i < enter; i++) add(curve * (1 - i / enter), hill * (1 - i / enter) / SEG_LEN * 10);
  }
  // start/finish paint + item boxes + shortcut gate markers
  for (let i = 0; i < 4; i++) segs[i].color = 'start';
  const rng = mulberry(track.seed);
  for (let i = 30; i < segs.length; i += 26) {
    segs[i].itemBox = true;
    segs[i].sprites.push({ kind: 'box', offset: (rng() - 0.5) * 1.2 });
  }
  for (let i = 8; i < segs.length; i += 5) {
    const side = i % 10 < 5 ? -1 : 1;
    segs[i].sprites.push({ kind: ['palm','lamp','crate','crane','buoy'][Math.floor(rng()*5)],
      offset: side * (1.7 + rng() * 1.6) });
  }
  return { segments: segs, length: segs.length * SEG_LEN };
}
export function mulberry(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function createRace(trackId = 'harbor') {
  const track = TRACKS.find(t => t.id === trackId) || TRACKS[0];
  const built = buildTrack(track);
  const karts = RACERS.map((r, i) => ({
    ...r, id: i, z: -i * SEG_LEN * 2.2, x: (i % 2 ? 0.45 : -0.45),
    speed: 0, lap: 1, finished: false, finishTime: 0, item: null,
    boost: 0, spin: 0, drift: 0, driftTier: 0, shield: 0,
    aiPhase: i * 1.7, progress: -i * SEG_LEN * 2.2,
  }));
  return { track, segments: built.segments, trackLength: built.length,
    karts, time: 0, state: 'countdown', countdown: 3.6, shells: [], bananas: [],
    message: '', messageT: 0, rng: mulberry(track.seed * 31 + 5) };
}
export const MAX_SPEED = SEG_LEN * 15;
export function segmentAt(race, z) {
  const n = race.segments.length;
  const idx = ((Math.floor(z / SEG_LEN) % n) + n) % n;
  return race.segments[idx];
}
export function rankKarts(race) {
  return [...race.karts].sort((a, b) =>
    (b.finished - a.finished) || (a.finishTime && b.finishTime ? a.finishTime - b.finishTime : 0) ||
    (b.progress - a.progress));
}
export function playerRank(race) { return rankKarts(race).findIndex(k => k.id === 0) + 1; }
// Comeback-weighted item roll: leaders get defense, trailers get rockets.
export function rollItem(race, kart) {
  const rank = rankKarts(race).findIndex(k => k.id === kart.id) + 1;
  const r = race.rng();
  if (rank === 1) return r < 0.55 ? 'banana' : 'shell';
  if (rank <= 3) return r < 0.4 ? 'shell' : r < 0.7 ? 'turbo' : 'banana';
  if (rank <= 6) return r < 0.45 ? 'turbo' : r < 0.75 ? 'shell' : 'star';
  return r < 0.4 ? 'bolt' : r < 0.75 ? 'star' : 'turbo';
}
export function useItem(race, kart) {
  if (!kart.item || kart.finished) return null;
  const item = kart.item; kart.item = null;
  if (item === 'turbo') kart.boost = Math.max(kart.boost, 1.6);
  if (item === 'star') { kart.boost = Math.max(kart.boost, 2.6); kart.shield = 3; }
  if (item === 'shell') race.shells.push({ z: kart.progress + SEG_LEN * 2, x: kart.x, owner: kart.id, speed: MAX_SPEED * 1.35 });
  if (item === 'banana') race.bananas.push({ z: kart.progress - SEG_LEN * 1.5, x: kart.x, owner: kart.id });
  if (item === 'bolt') for (const k of race.karts) if (k.id !== kart.id && !k.shield) { k.spin = Math.max(k.spin, 1.1); k.speed *= 0.45; }
  return item;
}
function wrapDelta(race, a, b) { // signed shortest delta a-b on loop
  let d = a - b; const L = race.trackLength;
  if (d > L / 2) d -= L; if (d < -L / 2) d += L; return d;
}
export function stepRace(race, input, dt) {
  if (race.state === 'countdown') {
    race.countdown -= dt;
    if (race.countdown <= 0) { race.state = 'racing'; race.message = 'GO!'; race.messageT = 1; }
    return race;
  }
  if (race.state === 'finished') return race;
  race.time += dt;
  if (race.messageT > 0) race.messageT -= dt;
  const ranks = rankKarts(race);
  for (const kart of race.karts) {
    const seg = segmentAt(race, kart.progress);
    const isPlayer = kart.id === 0;
    let steer = 0, throttle = 1, braking = false, drifting = false;
    if (isPlayer) {
      steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      throttle = input.up ? 1 : 0.25; braking = !!input.down; drifting = !!input.drift;
      if (input.item) { const used = useItem(race, kart); if (used) { race.message = used.toUpperCase() + '!'; race.messageT = 1; } input.item = false; }
    } else {
      // AI: aim at a wandering line, brake for sharp curves, rubber-band gently.
      const target = Math.sin(race.time * 0.35 + kart.aiPhase) * 0.55 - seg.curve * 0.12;
      steer = Math.max(-1, Math.min(1, (target - kart.x) * 1.6));
      const rank = ranks.findIndex(k => k.id === kart.id) + 1;
      const gap = ranks[0].progress - kart.progress;
      const band = rank > 4 ? 1.03 : rank === 1 ? 0.985 : 1.0;
      kart.band = band + Math.min(0.02, Math.max(0, gap) / race.trackLength * 0.05);
      drifting = Math.abs(seg.curve) > 1.7 && kart.speed > MAX_SPEED * 0.55;
      if (kart.item && race.rng() < dt * 0.25) useItem(race, kart);
    }
    const offroad = Math.abs(kart.x) > 1.05;
    let top = MAX_SPEED * (isPlayer ? 1 : kart.skill * (kart.band || 1));
    if (kart.boost > 0) { top *= 1.45; kart.boost -= dt; }
    if (kart.shield > 0) kart.shield -= dt;
    if (offroad && !kart.shield) top = Math.min(top, MAX_SPEED * 0.42);
    if (kart.spin > 0) { kart.spin -= dt; top = MAX_SPEED * 0.18; steer = 0; }
    const accel = braking ? -MAX_SPEED * 1.1 : throttle > 0.5 ? MAX_SPEED * 0.42 : -MAX_SPEED * 0.18;
    kart.speed += accel * dt * (kart.speed < top || braking ? 1 : 0.4);
    kart.speed = Math.max(0, Math.min(kart.speed, top * 1.02));
    // drift: hold through a bend to charge two boost tiers
    if (drifting && steer !== 0 && kart.speed > MAX_SPEED * 0.38 && !kart.spin) {
      kart.drift += dt;
      kart.driftTier = kart.drift > 1.6 ? 2 : kart.drift > 0.7 ? 1 : 0;
      steer *= 1.55;
    } else {
      if (kart.driftTier > 0) kart.boost = Math.max(kart.boost, kart.driftTier === 2 ? 1.5 : 0.8);
      kart.drift = 0; kart.driftTier = 0;
    }
    const speedPct = kart.speed / MAX_SPEED;
    kart.x += steer * dt * 2.1 * (0.35 + speedPct);
    kart.x -= seg.curve * speedPct * dt * 0.62; // centrifugal push
    kart.x = Math.max(-2.4, Math.min(2.4, kart.x));
    const prevLap = Math.floor(kart.progress / race.trackLength);
    kart.progress += kart.speed * dt;
    kart.z = kart.progress;
    const newLap = Math.floor(kart.progress / race.trackLength);
    kart.lap = Math.min(race.track.laps, newLap + 1);
    if (newLap > prevLap && isPlayer && newLap < race.track.laps) {
      race.message = newLap === race.track.laps - 1 ? 'FINAL LAP!' : 'LAP ' + (newLap + 1);
      race.messageT = 1.6;
    }
    if (!kart.finished && kart.progress >= race.trackLength * race.track.laps) {
      kart.finished = true; kart.finishTime = race.time;
      if (isPlayer) { race.state = 'finished'; }
    }
    // item boxes
    const segNow = segmentAt(race, kart.progress);
    if (segNow.itemBox && !kart.item && Math.abs(kart.x) < 1.1) {
      kart.item = rollItem(race, kart);
      if (isPlayer) { race.message = 'GOT ' + kart.item.toUpperCase(); race.messageT = 1.2; }
    }
    // kart-kart bumps
    for (const other of race.karts) {
      if (other === kart) continue;
      const dz = wrapDelta(race, other.progress, kart.progress);
      if (Math.abs(dz) < SEG_LEN * 0.8 && Math.abs(other.x - kart.x) < 0.34) {
        if (kart.shield && !other.shield) { other.spin = Math.max(other.spin, 0.9); other.speed *= 0.5; }
        else if (dz > 0 && kart.speed > other.speed) kart.speed = other.speed * 0.96;
        kart.x += (kart.x < other.x ? -1 : 1) * dt * 1.4;
      }
    }
  }
  // shells hunt the kart ahead of their owner
  race.shells = race.shells.filter(sh => {
    sh.z += sh.speed * dt;
    for (const k of race.karts) {
      if (k.id === sh.owner || k.finished) continue;
      if (Math.abs(wrapDelta(race, k.progress, sh.z)) < SEG_LEN * 0.7 && Math.abs(k.x - sh.x) < 0.45) {
        if (!k.shield) { k.spin = Math.max(k.spin, 1.2); k.speed *= 0.4; }
        return false;
      }
    }
    return sh.z < race.trackLength * (race.track.laps + 1);
  });
  race.bananas = race.bananas.filter(b => {
    for (const k of race.karts) {
      if (k.id === b.owner) continue;
      if (Math.abs(wrapDelta(race, k.progress, b.z)) < SEG_LEN * 0.6 && Math.abs(k.x - b.x) < 0.4) {
        if (!k.shield) { k.spin = Math.max(k.spin, 1.0); k.speed *= 0.45; }
        return false;
      }
    }
    return true;
  });
  return race;
}
export function simulate(trackId, seconds, inputFn) {
  const race = createRace(trackId);
  const dt = 1 / 60;
  for (let t = 0; t < seconds; t += dt) {
    stepRace(race, inputFn ? inputFn(race, t) : { up: true }, dt);
    if (race.state === 'finished') break;
  }
  return race;
}
export function formatTime(s) {
  if (!s && s !== 0) return '--:--.-';
  const m = Math.floor(s / 60), sec = s - m * 60;
  return m + ':' + sec.toFixed(1).padStart(4, '0');
}
