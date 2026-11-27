// Gobble Run — the turkey (Pip): movement, jumping, hiding, dashing, lives.
// One clear job: the player's body and its physics. It knows nothing about
// the farmer, the stages, or the screen it is drawn on.

import { VIEW, TUNING } from './config.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = 150; // screen x (the world scrolls under her)
    this.y = VIEW.groundY;
    this.vy = 0;
    this.onGround = true;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.facing = 1;
    this.runPhase = 0;
    this.lives = TUNING.lives;
    this.invuln = 0;
    this.stamina = 100;
    this.dashing = false;
    this.hidden = false;
    this.hideSpot = null;
    this.dead = false;
    this.gobbled = false;
  }

  // dt in seconds. input is the Input instance; speedPx is the world speed.
  // Returns the effective scroll speed after steering and dash, and sets
  // this.jumpEvent on the frame a jump starts (main.js plays the sound).
  update(dt, input, speedPx) {
    if (this.dead) return 0;
    this.invuln = Math.max(0, this.invuln - dt);
    this.runPhase += dt * (speedPx / 24);
    this.jumpEvent = false;

    // Steering: left slows, right pushes toward max speed.
    let speed = speedPx;
    if (input.left) speed = Math.max(120, speedPx - 90);
    if (input.right) speed = Math.min(TUNING.maxSpeed, speedPx + 70);

    // Dash: Shift, drains stamina, needs some stamina banked.
    this.dashing = false;
    if (input.dash && this.stamina > 5 && !this.hidden) {
      speed *= TUNING.dashMultiplier;
      this.stamina = Math.max(0, this.stamina - TUNING.dashDrain * dt);
      this.dashing = true;
    } else {
      this.stamina = Math.min(100, this.stamina + TUNING.dashRegen * dt);
    }

    // Jump with coyote time + input buffering, variable height.
    this.coyote = this.onGround ? TUNING.coyoteTime : Math.max(0, this.coyote - dt);
    if (input.jump) this.jumpBuf = TUNING.jumpBuffer;
    else this.jumpBuf = Math.max(0, this.jumpBuf - dt);
    if (this.jumpBuf > 0 && this.coyote > 0 && !this.hidden) {
      this.vy = TUNING.jumpVelocity;
      this.onGround = false;
      this.coyote = 0;
      this.jumpBuf = 0;
      this.hidden = false;
      this.hideSpot = null;
      this.jumpEvent = true;
    }
    if (!input.jumpHeld && this.vy < -260) this.vy = -260; // short hop on tap
    this.vy += TUNING.gravity * dt;
    this.y += this.vy * dt;
    if (this.y >= VIEW.groundY) {
      this.y = VIEW.groundY;
      this.vy = 0;
      this.onGround = true;
    }
    return speed;
  }

  hideIn(spot) {
    this.hidden = true;
    this.hideSpot = spot;
    this.x = spot.x + spot.w / 2;
  }

  unhide() { this.hidden = false; this.hideSpot = null; }

  hurt() {
    if (this.invuln > 0 || this.dead) return false;
    this.lives -= 1;
    this.invuln = TUNING.invulnTime;
    this.hidden = false;
    this.hideSpot = null;
    if (this.lives <= 0) { this.dead = true; return 'dead'; }
    return 'hurt';
  }

  // AABB used by the world for collisions (feet at y, body above).
  get box() {
    const w = this.hidden ? 46 : 52;
    const h = this.hidden ? 26 : 58;
    return { x: this.x - w / 2, y: this.y - h, w, h };
  }
}
