// Gobble Run — the farmer: patrol, suspicion, chase, search, corner.
// One clear job: the chaser's brain. He knows the turkey's position and
// whether she is hidden; the world decides what a catch costs.

import { VIEW, FARMER } from './config.js';

export const FARMER_STATE = { OFF: 'off', PATROL: 'patrol', SUSPICIOUS: 'suspicious', CHASE: 'chase', SEARCH: 'search' };

export class Farmer {
  constructor() {
    this.state = FARMER_STATE.OFF;
    this.x = -200;
    this.y = VIEW.groundY;
    this.vx = 0;
    this.dir = 1;
    this.stateTime = 0;
    this.chaseTime = 0;
    this.searchTime = 0;
    this.lastSeenX = 0;
    this.spotFlash = 0;
    this.walkPhase = 0;
    this.angry = 0;
  }

  // Called by the world when a chase should start (timer / trigger).
  summon(turkeyX, aggression) {
    if (this.state !== FARMER_STATE.OFF) return;
    this.state = FARMER_STATE.PATROL;
    this.x = turkeyX - 420 - Math.random() * 120; // walks in from the left
    this.dir = 1;
    this.stateTime = 0;
    this.aggression = aggression;
  }

  dismiss() {
    this.state = FARMER_STATE.OFF;
    this.x = -200;
  }

  update(dt, turkey, visible) {
    if (this.state === FARMER_STATE.OFF) return;
    this.stateTime += dt;
    this.spotFlash = Math.max(0, this.spotFlash - dt);
    this.angry = Math.max(0, this.angry - dt * 0.4);
    const dx = turkey.x - this.x;
    const adx = Math.abs(dx);
    const sees = visible && adx < FARMER.spotRange && !turkey.hidden;

    switch (this.state) {
      case FARMER_STATE.PATROL: {
        this.walkPhase += dt * 6;
        this.x += FARMER.patrolSpeed * this.dir * dt;
        if (sees) { this._becomeSuspicious(turkey); }
        else if (this.x > turkey.x + 60) this.dir = -1;
        else if (this.x < turkey.x - 460) this.dir = 1;
        if (this.stateTime > 9) this.dismiss(); // gives up patrolling, walks off
        break;
      }
      case FARMER_STATE.SUSPICIOUS: {
        // Stops, stares, exclamation — a fair warning before the chase.
        if (sees && this.stateTime > 0.55) this._becomeChase(turkey);
        else if (!sees && this.stateTime > 1.2) { this.state = FARMER_STATE.PATROL; this.stateTime = 0; }
        break;
      }
      case FARMER_STATE.CHASE: {
        this.walkPhase += dt * 13;
        this.chaseTime += dt;
        this.dir = dx >= 0 ? 1 : -1;
        const speed = FARMER.chaseSpeed * (0.92 + 0.16 * (this.aggression || 0.6));
        this.x += speed * this.dir * dt;
        if (turkey.hidden) { // lost her — go search where she was last seen
          this.state = FARMER_STATE.SEARCH;
          this.stateTime = 0;
          this.searchTime = 0;
        } else {
          this.lastSeenX = turkey.x;
        }
        if (this.chaseTime > FARMER.chaseTime || adx > 560) this.dismiss();
        break;
      }
      case FARMER_STATE.SEARCH: {
        this.walkPhase += dt * 7;
        this.searchTime += dt;
        const target = this.lastSeenX;
        const sdx = target - this.x;
        this.dir = sdx >= 0 ? 1 : -1;
        this.x += FARMER.searchSpeed * this.dir * dt;
        if (Math.abs(sdx) < 24) {
          // Stands at the haystack, scratches his head, then gives up.
          this.x += Math.sin(this.searchTime * 3) * 8 * dt;
          if (this.searchTime > FARMER.searchTime) this.dismiss();
        }
        if (sees && adx < FARMER.spotRange * 0.7) this._becomeChase(turkey);
        break;
      }
    }
    // Cornered: farmer close behind while the turkey is up against a fence.
    if (this.state === FARMER_STATE.CHASE && adx < FARMER.catchRange && turkey.onGround) {
      this.angry = 1;
    }
  }

  _becomeSuspicious(turkey) {
    this.state = FARMER_STATE.SUSPICIOUS;
    this.stateTime = 0;
    this.lastSeenX = turkey.x;
    this.spotFlash = 0.9;
  }

  _becomeChase(turkey) {
    this.state = FARMER_STATE.CHASE;
    this.stateTime = 0;
    this.chaseTime = 0;
    this.angry = 1;
  }

  get box() {
    return { x: this.x - 26, y: this.y - 96, w: 52, h: 96 };
  }

  get chasing() { return this.state === FARMER_STATE.CHASE; }
  get active() { return this.state !== FARMER_STATE.OFF; }
}
