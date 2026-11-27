// Gobble Run — main: boot, game loop, states, scoring, farmer summons.
// One clear job: the game's brain. It wires input, turkey, farmer, world,
// sound and renderer together and owns the title/playing/paused/caught/
// escaped states. Drawing lives in render.js; physics in turkey.js.

import { VIEW, TUNING, STAGES, DOG } from './config.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { World } from './world.js';
import { Renderer } from './render.js';

const BEST_KEY = 'gobble-run-best';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.input = new Input(canvas);
    this.sound = new SoundBank();
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.world = new World();
    this.renderer = new Renderer(canvas);
    this.state = 'title';
    this.score = 0;
    this.corn = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.time = 0;
    this.flashText = null;
    this.flashTimer = 0;
    this.banner = null;
    this.best = 0;
    try { this.best = Number(localStorage.getItem(BEST_KEY) || 0) || 0; } catch { this.best = 0; }
    this._last = 0;
    this._shot = new URLSearchParams(location.search).get('shot');
    this._applyShot();
  }

  get distanceM() { return this.world.distanceM; }

  // Staging hooks used ONLY to take honest screenshots of real game states.
  _applyShot() {
    if (!this._shot) return;
    if (this._shot === 'play') {
      this.startRun();
      this.banner = null; // no stage card over the action shot
      this.world.stageDist = 2400;
      this.world.totalDist = 2400;
      this.score = 1840;
      this.corn = 6;
      // The farmer searches in from the right ("?"), close enough to read
      // as a threat but too far to catch her before the shutter: a clean
      // action frame with Pip visible, mid-run.
      this.farmer.summon(this.turkey.x, 0.8);
      this.farmer.state = 'search';
      this.farmer.stateTime = 0;
      this.farmer.searchTime = 0;
      this.farmer.x = 820;
      this.farmer.lastSeenX = this.turkey.x;
      this.farmer.dir = -1;
      this.world.items.push({ kind: 'corn', x: 620, y: VIEW.groundY - 46, t: 0, taken: false });
      this.world.items.push({ kind: 'corn', x: 664, y: VIEW.groundY - 46, t: 0, taken: false });
      this.world.items.push({ kind: 'corn', x: 700, y: VIEW.groundY - 110, t: 0, taken: false });
      this.world.obstacles.push({ kind: 'fence', x: 780, w: 30, h: 48, t: 0 });
      this.world.obstacles.push({ kind: 'dog', x: 900, w: 64, h: 34, t: 0, vx: DOG.speed });
    } else if (this._shot === 'caught') {
      this.startRun();
      this.banner = null;
      this.flashText = null;
      this.score = 2310; this.corn = 9;
      this.turkey.lives = 0; this.turkey.dead = true;
      this.state = 'caught';
    } else if (this._shot === 'escaped') {
      this.startRun();
      this.banner = null;
      this.flashText = null;
      // A finished run: kitchen stage, near the end, long distance.
      this.world.stageIdx = 2;
      this.world.stageDist = 6700;
      this.world.totalDist = 18200;
      this.score = 7420; this.corn = 21;
      this.state = 'escaped';
    }
  }

  startRun() {
    this.turkey.reset();
    this.farmer.dismiss();
    this.world.reset();
    this.score = 0;
    this.corn = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.flashText = null;
    this.banner = { text: STAGES[0].name, sub: STAGES[0].sub, t: 2.4 };
    this.state = 'playing';
    this.sound.gobble();
  }

  _saveBest() {
    if (this.score > this.best) {
      this.best = this.score;
      try { localStorage.setItem(BEST_KEY, String(this.best)); } catch { /* private mode */ }
    }
  }

  _flash(text, color = '#fff6e3') {
    this.flashText = { text, color };
    this.flashTimer = 1.4;
  }

  frame(now) {
    const dt = Math.min(0.05, (now - this._last) / 1000 || 0.016);
    this._last = now;
    this.time += dt;
    const input = this.input;
    const r = this.renderer;
    r._mouse = input.mouse;

    if (input.mute) this.sound.toggleMute();

    // A click on empty canvas while playing jumps, like Space. Inject the
    // key BEFORE the state machine runs, so this frame's update sees it.
    if (this.state === 'playing' && input.mouse.clicked && !input.jump) {
      this.input.pressed.add('Space');
    }

    if (this.state === 'title') {
      if (input.start) { this.sound.click(); this.startRun(); }
      else if (input.mouse.clicked) {
        const b = r.drawTitle(r.ctx, this.best).start;
        if (this._inButton(b)) { this.sound.click(); this.startRun(); }
      }
    } else if (this.state === 'playing') {
      if (input.pause) { this.state = 'paused'; }
      else this._updatePlaying(dt);
    } else if (this.state === 'paused') {
      if (input.pause || input.start) this.state = 'playing';
    } else if (this.state === 'caught' || this.state === 'escaped') {
      if (input.restart) { this.sound.click(); this.startRun(); }
      else if (input.mouse.clicked) {
        const b = (this.state === 'caught'
          ? r.drawCaught(r.ctx, this.score, this.world.distanceM, this.corn)
          : r.drawEscaped(r.ctx, this.score, this.world.distanceM, this.corn)).restart;
        if (this._inButton(b)) { this.sound.click(); this.startRun(); }
      }
    }
    this._draw();
    input.consume();
  }

  _inButton(b) {
    const m = this.input.mouse;
    return m.x >= b.x && m.x <= b.x + b.w && m.y >= b.y && m.y <= b.y + b.h;
  }

  _updatePlaying(dt) {
    const input = this.input;
    const turkey = this.turkey;
    const world = this.world;
    const farmer = this.farmer;

    // Speed: cruise + steering, slowed by puddles, frozen while hidden.
    let speed = TUNING.baseSpeed + Math.min(60, world.totalDist * 0.004);
    speed *= world.speedFactor;
    if (turkey.hidden) speed = 0;

    // Hiding: press Down/H near a haystack / bush / cupboard.
    const spot = world.hideSpotNear(turkey);
    if (input.hidePressed && spot && turkey.onGround && !turkey.hidden) {
      turkey.hideIn(spot);
      this._flash('HIDDEN — stay quiet...', '#7ed957');
      this.sound.click();
    }
    // Leaving the hide is a fresh press, not a held key: the turkey keeps
    // running with Right held, so holding Right must not cancel a hide
    // the moment it starts.
    if (turkey.hidden && (input.jump || input.wasPressed('ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD', 'ShiftLeft', 'ShiftRight'))) turkey.unhide();

    const res = turkey.update(dt, input, speed);
    const effSpeed = res; // steering + dash included: the world scrolls at this
    if (turkey.jumpEvent) this.sound.jump();
    if (turkey.dashing && Math.random() < dt * 6) this.sound.dash();

    // Farmer summons + AI.
    const visible = !turkey.hidden;
    farmer.update(dt, turkey, visible);

    // Farmer drags a hidden turkey out if he searches her spot too long.
    if (farmer.state === 'search' && turkey.hidden && turkey.hideSpot) {
      const spotX = turkey.hideSpot.x + turkey.hideSpot.w / 2;
      if (Math.abs(farmer.x - spotX) < 40 && farmer.searchTime > 2.5) {
        const out = turkey.hurt();
        this.renderer.addShake(8);
        this.sound.hit();
        this._flash('FOUND YOU!', '#ff6b4a');
        farmer.dismiss();
        if (out === 'dead') return this._endRun(false);
      }
    }

    // World: scroll, spawn, collisions, pickups — at the effective speed.
    const events = world.update(dt, effSpeed, turkey, farmer);
    for (const ev of events) {
      if (ev.type === 'corn') {
        this.corn += 1;
        this.combo = Math.min(5, 1 + Math.floor(this.corn / 5));
        this.comboTimer = 4;
        this.score += TUNING.cornScore * this.combo;
        this.sound.corn();
      } else if (ev.type === 'feather') {
        this.score += TUNING.featherScore;
        if (turkey.lives < TUNING.lives) { turkey.lives += 1; this._flash('+1 LIFE!', '#7ed957'); }
        else this._flash('GOLDEN FEATHER +500', '#f5b301');
        this.sound.feather();
      } else if (ev.type === 'hit') {
        const out = turkey.hurt();
        this.renderer.addShake(10);
        this.sound.hit();
        if (out === 'dead') return this._endRun(false);
        this._flash(ev.kind === 'farmer' ? 'THE FARMER GOT YOU!' : 'OUCH!', '#ff6b4a');
        farmer.dismiss();
      } else if (ev.type === 'farmer') {
        farmer.summon(turkey.x, world.stage.farmerAggression);
        if (farmer.active) { this.sound.alarm(); this._flash('THE FARMER IS COMING!', '#ff6b4a'); }
      } else if (ev.type === 'stageClear') {
        this.score += TUNING.stageBonus;
        this.sound.stageClear();
        this.banner = { text: STAGES[ev.stage].name, sub: STAGES[ev.stage].sub, t: 2.2 };
      } else if (ev.type === 'escaped') {
        return this._endRun(true);
      }
    }

    // Score ticks with distance; combo decays; banner counts down.
    this.score += Math.floor(effSpeed * dt * 0.5);
    this.comboTimer = Math.max(0, this.comboTimer - dt);
    if (this.comboTimer <= 0) this.combo = 1;
    if (this.flashTimer > 0) { this.flashTimer -= dt; if (this.flashTimer <= 0) this.flashText = null; }
    if (world.banner) { this.banner = world.banner; world.banner = null; }
    if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }
  }

  _endRun(escaped) {
    this._saveBest();
    // The end screen stands alone: no banner or flash text ghosting
    // through the overlay.
    this.banner = null;
    this.flashText = null;
    this.flashTimer = 0;
    if (escaped) { this.sound.escaped(); this.state = 'escaped'; }
    else { this.sound.caught(); this.state = 'caught'; }
  }

  _draw() {
    const r = this.renderer;
    const ctx = r.clear();
    const stage = this.world.stage;
    const scroll = this.world.totalDist;
    r.drawBackground(stage, scroll, this.time);

    if (this.state === 'title') {
      // A quiet farm behind the title card: Pip pecks at the ground.
      const peck = Math.sin(this.time * 2) * 4;
      ctx.fillStyle = '#8a5a2e';
      ctx.beginPath(); ctx.ellipse(180, VIEW.groundY - 24 + peck, 26, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(204, VIEW.groundY - 44 + peck * 2, 11, 10, 0, 0, Math.PI * 2); ctx.fill();
      r.drawTitle(ctx, this.best);
      r.done();
      return;
    }

    for (const hs of this.world.hideSpots) r.drawHideSpot(ctx, hs);
    for (const it of this.world.items) r.drawItem(ctx, it);
    for (const o of this.world.obstacles) r.drawObstacle(ctx, o);
    r.drawTurkey(ctx, this.turkey, this.time);
    r.drawFarmer(ctx, this.farmer, this.time);
    r.drawHUD(ctx, this);

    if (this.state === 'paused') r.drawPaused(ctx);
    else if (this.state === 'caught') r.drawCaught(ctx, this.score, this.world.distanceM, this.corn);
    else if (this.state === 'escaped') r.drawEscaped(ctx, this.score, this.world.distanceM, this.corn);
    r.done();
  }
}

function boot() {
  const canvas = document.getElementById('game');
  const game = new Game(canvas);
  const loop = (now) => { game.frame(now); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  // Expose a handle for automated playtests (harmless in normal play).
  window.__gobbleRun = game;
}

document.readyState === 'loading'
  ? document.addEventListener('DOMContentLoaded', boot)
  : boot();
