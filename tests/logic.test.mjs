import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRace, stepRace, simulate, buildTrack, TRACKS, RACERS, ITEMS,
  rollItem, useItem, rankKarts, playerRank, formatTime, MAX_SPEED, SEG_LEN } from '../game/src/logic.js';

test('two tracks build with sane length and curves', () => {
  for (const t of TRACKS) { const b = buildTrack(t);
    assert.ok(b.segments.length > 150); assert.ok(b.length > 30000);
    assert.ok(b.segments.some(s => Math.abs(s.curve) > 1.5)); }
});
test('eight racers on the grid', () => {
  const r = createRace(); assert.equal(r.karts.length, 8);
  assert.equal(RACERS.length, 8); assert.equal(playerRank(r), 1);
});
test('countdown gates the start', () => {
  const r = createRace(); stepRace(r, { up: true }, 0.5);
  assert.equal(r.state, 'countdown'); assert.equal(r.karts[0].speed, 0);
});
test('player accelerates and moves', () => {
  const r = simulate('harbor', 14, () => ({ up: true }));
  assert.ok(r.karts[0].speed > MAX_SPEED * 0.5);
  assert.ok(r.karts[0].progress > SEG_LEN * 40);
});
test('steering moves the kart sideways', () => {
  const r = simulate('harbor', 10, (race, t) => ({ up: true, right: t > 6 }));
  assert.ok(r.karts[0].x > 0.2);
});
test('offroad caps speed', () => {
  const r = simulate('harbor', 16, () => ({ up: true, right: true }));
  assert.ok(Math.abs(r.karts[0].x) > 1.05);
  assert.ok(r.karts[0].speed < MAX_SPEED * 0.75);
});
test('drift charges then releases a boost', () => {
  const r = createRace(); r.countdown = 0; stepRace(r, {}, 0.01);
  const p = r.karts[0]; p.speed = MAX_SPEED * 0.8;
  for (let i = 0; i < 110; i++) { p.speed = MAX_SPEED * 0.8; stepRace(r, { up: true, right: true, drift: true }, 1/60); }
  assert.equal(p.driftTier, 2);
  stepRace(r, { up: true }, 1/60);
  assert.ok(p.boost > 0);
});
test('item boxes grant comeback items', () => {
  const r = createRace(); r.countdown = 0; stepRace(r, {}, 0.01);
  const p = r.karts[7]; // last place
  const got = new Set();
  for (let i = 0; i < 60; i++) got.add(rollItem(r, p));
  for (const g of got) assert.ok(ITEMS.includes(g));
  assert.ok(got.has('bolt') || got.has('star'));
});
test('leader rolls defensive items only', () => {
  const r = createRace();
  for (let i = 0; i < 60; i++) assert.ok(['banana','shell'].includes(rollItem(r, r.karts[0])));
});
test('turbo and star boost, star shields', () => {
  const r = createRace(); const p = r.karts[0];
  p.item = 'turbo'; assert.equal(useItem(r, p), 'turbo'); assert.ok(p.boost > 0);
  p.item = 'star'; useItem(r, p); assert.ok(p.shield > 0); assert.equal(p.item, null);
});
test('shell spawns and can spin a rival', () => {
  const r = createRace(); r.countdown = 0; stepRace(r, {}, 0.01);
  const p = r.karts[0], rival = r.karts[1];
  rival.progress = p.progress + SEG_LEN * 6; rival.x = p.x; rival.speed = 0;
  p.item = 'shell'; useItem(r, p); assert.equal(r.shells.length, 1);
  for (let i = 0; i < 90 && rival.spin === 0; i++) stepRace(r, { up: true }, 1/60);
  assert.ok(rival.spin > 0);
});
test('banana drops behind and spins followers', () => {
  const r = createRace(); r.countdown = 0; stepRace(r, {}, 0.01);
  const p = r.karts[0], rival = r.karts[1];
  rival.progress = p.progress - SEG_LEN * 1.5; rival.x = p.x;
  p.item = 'banana'; useItem(r, p);
  stepRace(r, { up: true }, 1/60);
  assert.ok(rival.spin > 0); assert.equal(r.bananas.length, 0);
});
test('bolt zaps everyone unshielded', () => {
  const r = createRace(); const p = r.karts[7];
  r.karts[1].shield = 2; p.item = 'bolt'; useItem(r, p);
  assert.ok(r.karts[2].spin > 0); assert.equal(r.karts[1].spin, 0); assert.equal(p.spin, 0);
});
test('AI karts drive themselves', () => {
  const r = simulate('lighthouse', 20, () => ({ up: true }));
  for (const k of r.karts.slice(1)) assert.ok(k.progress > 0, k.name);
});
test('full race finishes with a ranking', () => {
  const r = simulate('harbor', 400, (race) => {
    const seg = race.segments[Math.floor(race.karts[0].progress / SEG_LEN) % race.segments.length];
    return { up: true, left: race.karts[0].x > 0.2, right: race.karts[0].x < -0.2,
             drift: Math.abs(seg.curve) > 1.7, item: !!race.karts[0].item };
  });
  assert.equal(r.state, 'finished');
  assert.ok(r.karts[0].finishTime > 35 && r.karts[0].finishTime < 400);
  assert.equal(rankKarts(r).length, 8);
});
test('deterministic: same seed, same outcome', () => {
  const a = simulate('harbor', 30, () => ({ up: true }));
  const b = simulate('harbor', 30, () => ({ up: true }));
  assert.equal(a.karts[0].progress, b.karts[0].progress);
  assert.equal(a.karts[3].progress, b.karts[3].progress);
});
test('formatTime renders m:ss.t', () => {
  assert.equal(formatTime(0), '0:00.0'); assert.equal(formatTime(142.37), '2:22.4');
});
test('laps advance and final lap is announced', () => {
  const r = createRace(); r.countdown = 0; stepRace(r, {}, 0.01);
  const p = r.karts[0]; p.progress = r.trackLength * 2 - 10; p.speed = MAX_SPEED;
  stepRace(r, { up: true }, 1/60);
  assert.equal(p.lap, 3); assert.match(r.message, /FINAL LAP/);
});
