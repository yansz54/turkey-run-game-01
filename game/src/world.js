// Gobble Run — the world: stages, obstacles, items, hide spots, spawning.
// One clear job: everything the turkey runs through, and what it does when
// she touches it. It knows the stage list from config and nothing else.

import { VIEW, STAGES, TUNING, DOG } from './config.js';

export function aabb(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function rand(a, b) { return a + Math.random() * (b - a); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

export class World {
  constructor() {
    this.reset();
  }

  reset() {
    this.stageIdx = 0;
    this.stageDist = 0; // px run inside this stage
    this.totalDist = 0; // px run overall
    this.obstacles = [];
    this.items = [];
    this.hideSpots = [];
    this.nextSpawnAt = 700; // first obstacle after a clear opening stretch
    this.nextFarmerAt = 1500; // px until the first farmer visit
    this.nextCornAt = 420;
    this.nextFeatherAt = 2600;
    this.banner = null; // { text, sub, t }
    this.speedFactor = 1;
    this._seedStage();
  }

  get stage() { return STAGES[this.stageIdx]; }
  get distanceM() { return Math.floor(this.totalDist * TUNING.meterPerPx); }

  _seedStage() {
    // A couple of hide spots early so hiding is learnable in stage 1.
    const s = this.stage;
    let x = 900;
    for (const kind of s.hideSpots) {
      this.hideSpots.push({ kind, x, w: kind === 'cupboard' ? 80 : 92, t: 0 });
      x += 1400;
    }
  }

  _spawnPattern() {
    const s = this.stage;
    const kind = pick(s.hazards);
    const x = VIEW.width + 60;
    if (kind === 'fence') {
      this.obstacles.push({ kind, x, w: 30, h: 48, t: 0 });
      if (Math.random() < 0.5) this._cornArc(x + 40);
    } else if (kind === 'dog') {
      this.obstacles.push({ kind, x, w: 64, h: 34, t: 0, vx: DOG.speed });
    } else if (kind === 'puddle') {
      this.obstacles.push({ kind, x, w: 110, h: 12, t: 0 });
    } else if (kind === 'bale') {
      this.obstacles.push({ kind, x, w: 56, h: 52, t: 0, state: 'falling', y: -80, vy: 0 });
    } else if (kind === 'lantern') {
      this.obstacles.push({ kind, x, w: 40, h: 40, t: rand(0, 6), pivotY: 96 });
    } else if (kind === 'oven') {
      this.obstacles.push({ kind, x, w: 96, h: 74, t: 0 });
      if (Math.random() < 0.4) this._cornArc(x + 130);
    } else if (kind === 'knife') {
      this.obstacles.push({ kind, x, w: 26, h: 90, t: rand(0, 6), pivotY: 40 });
    } else if (kind === 'pot') {
      this.obstacles.push({ kind, x, w: 46, h: 40, t: 0, vx: 300 });
    }
    // A hide spot now and then so hiding stays an option.
    if (Math.random() < 0.3) {
      this.hideSpots.push({ kind: pick(s.hideSpots), x: x + rand(260, 420), w: 92, t: 0 });
    }
  }

  _cornArc(cx) {
    const ys = [VIEW.groundY - 60, VIEW.groundY - 110, VIEW.groundY - 60];
    for (let i = 0; i < 3; i++) {
      this.items.push({ kind: 'corn', x: cx + (i - 1) * 46, y: ys[i], t: Math.random() * 6, taken: false });
    }
  }

  _cornRow() {
    const y = VIEW.groundY - 46;
    for (let i = 0; i < 4; i++) {
      this.items.push({ kind: 'corn', x: VIEW.width + 60 + i * 44, y, t: Math.random() * 6, taken: false });
    }
  }

  // dt seconds; speedPx is the world scroll speed this frame.
  // Returns events: [{type:'corn'|'feather'|'hit'|'stageClear'|'escaped'|'farmer', ...}]
  update(dt, speedPx, turkey, farmer) {
    const events = [];
    const s = this.stage;
    this.speedFactor = 1;

    // Advance distance; a hidden turkey waits the world out (scroll pauses).
    const moving = !turkey.hidden && !turkey.dead;
    const scroll = moving ? speedPx * dt : 0;
    if (moving) {
      this.stageDist += scroll;
      this.totalDist += scroll;
    }
    if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }

    // Stage clear / escape.
    if (this.stageDist >= s.lengthPx) {
      if (this.stageIdx >= STAGES.length - 1) {
        events.push({ type: 'escaped' });
        return events;
      }
      this.stageIdx += 1;
      this.stageDist = 0;
      this.obstacles = [];
      this.items = [];
      this.hideSpots = [];
      this.nextSpawnAt = 700;
      this.nextFarmerAt = 1400;
      farmer.dismiss();
      this._seedStage();
      this.banner = { text: STAGES[this.stageIdx].name, sub: STAGES[this.stageIdx].sub, t: 2.2 };
      events.push({ type: 'stageClear', stage: this.stageIdx });
      return events;
    }

    // Spawning by distance.
    if (moving) {
      if (this.totalDist >= this.nextSpawnAt) {
        this._spawnPattern();
        this.nextSpawnAt = this.totalDist + rand(s.spawnGap[0], s.spawnGap[1]);
      }
      if (this.totalDist >= this.nextCornAt) {
        this._cornRow();
        this.nextCornAt = this.totalDist + rand(900, 1500);
      }
      if (this.totalDist >= this.nextFeatherAt) {
        if (Math.random() < 0.55) {
          this.items.push({ kind: 'feather', x: VIEW.width + 80, y: VIEW.groundY - 120, t: 0, taken: false });
        }
        this.nextFeatherAt = this.totalDist + rand(2200, 3200);
      }
      if (this.totalDist >= this.nextFarmerAt) {
        events.push({ type: 'farmer' });
        this.nextFarmerAt = this.totalDist + rand(2400, 3600);
      }
    }

    // Move everything left with the scroll.
    const move = (o) => { o.x -= scroll; };
    for (const o of this.obstacles) {
      move(o);
      o.t += dt;
      if (o.kind === 'dog') o.x -= o.vx * dt;
      if (o.kind === 'pot') o.x -= o.vx * dt;
      if (o.kind === 'bale' && o.state === 'falling') {
        o.vy += 2600 * dt;
        o.y += o.vy * dt;
        if (o.y >= VIEW.groundY - o.h) {
          o.y = VIEW.groundY - o.h;
          o.state = 'landed';
          o.t = 0;
          // A bale that lands on the turkey hurts — the shadow warned her.
          if (!turkey.hidden && turkey.invuln <= 0) {
            const tb = turkey.box;
            if (aabb(tb, { x: o.x - 26, y: VIEW.groundY - o.h, w: 52, h: o.h })) {
              this._landedHit = true;
            }
          }
        }
      }
      if (o.kind === 'bale' && o.state === 'landed' && o.t > 3.2) o.gone = true;
    }
    for (const it of this.items) { move(it); it.t += dt; }
    for (const hs of this.hideSpots) { move(hs); hs.t += dt; }
    this.obstacles = this.obstacles.filter((o) => !o.gone && o.x > -160);
    this.items = this.items.filter((it) => !it.taken && it.x > -80);
    this.hideSpots = this.hideSpots.filter((hs) => hs.x > -160);

    // A bale that landed on the turkey this frame.
    if (this._landedHit) {
      this._landedHit = false;
      events.push({ type: 'hit', kind: 'bale' });
    }

    if (turkey.dead) return events;

    // Puddle slows the turkey.
    const tb = turkey.box;
    for (const o of this.obstacles) {
      if (o.kind === 'puddle' && aabb(tb, { x: o.x, y: VIEW.groundY - 12, w: o.w, h: 12 })) {
        this.speedFactor = 0.55;
      }
    }

    // Hazard collisions (skip while invulnerable; hidden turkey is safe from
    // hazards but the farmer may still drag her out — handled in main).
    if (turkey.invuln <= 0 && !turkey.hidden) {
      for (const o of this.obstacles) {
        const box = this._obstacleBox(o);
        if (!box) continue;
        if (aabb(tb, box)) { events.push({ type: 'hit', kind: o.kind }); break; }
      }
    }

    // Item pickups.
    for (const it of this.items) {
      if (it.taken) continue;
      const box = { x: it.x - 16, y: it.y - 16, w: 32, h: 32 };
      if (aabb(tb, box)) {
        it.taken = true;
        events.push({ type: it.kind === 'feather' ? 'feather' : 'corn', item: it });
      }
    }

    // Farmer contact (not while hidden).
    if (farmer.active && farmer.chasing && !turkey.hidden && turkey.invuln <= 0) {
      if (aabb(tb, farmer.box)) events.push({ type: 'hit', kind: 'farmer' });
    }
    return events;
  }

  // The box the turkey can actually hit, per obstacle kind.
  _obstacleBox(o) {
    const g = VIEW.groundY;
    switch (o.kind) {
      case 'fence': return { x: o.x - 14, y: g - o.h, w: 28, h: o.h };
      case 'dog': return { x: o.x - 30, y: g - o.h, w: 60, h: o.h };
      case 'pot': return { x: o.x - 22, y: g - o.h, w: 44, h: o.h };
      case 'bale':
        if (o.state !== 'landed') return null;
        return { x: o.x - 26, y: g - o.h, w: 52, h: o.h };
      case 'oven': return { x: o.x - 44, y: g - o.h, w: 88, h: o.h };
      case 'lantern': {
        // Long chain from the ceiling: the lantern only threatens near the
        // bottom of its swing, so the dodge is a timing read.
        const ang = Math.sin(o.t * 1.7) * 0.55;
        const lx = o.x + Math.sin(ang) * 430 * 0.55;
        const ly = Math.cos(ang) * 430;
        return { x: lx - 18, y: ly - 18, w: 36, h: 36 };
      }
      case 'knife': {
        // Hanging blade on a long chain: it sweeps through the turkey's
        // space only near the bottom of its swing.
        const ang = Math.sin(o.t * 1.9 + 1) * 0.6;
        const kx = o.x + Math.sin(ang) * 430 * 0.6;
        const ky = 40 + Math.cos(ang) * 430;
        return { x: kx - 12, y: ky - 40, w: 24, h: 84 };
      }
      default: return null;
    }
  }

  // Nearest hide spot the turkey can duck into right now (screen coords).
  hideSpotNear(turkey) {
    for (const hs of this.hideSpots) {
      if (Math.abs((hs.x + hs.w / 2) - turkey.x) < hs.w / 2 + 26) return hs;
    }
    return null;
  }
}
