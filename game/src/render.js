// Gobble Run — rendering: every pixel the game draws, in one place.
// One clear job: canvas drawing only. It reads game state and draws it;
// it never changes state, never plays sound, never handles input.

import { VIEW, PALETTE, STAGES } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, s, x, y, size, color, align = 'left', font = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${font} ${size}px 'Trebuchet MS', Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.shake = 0;
  }

  addShake(v) { this.shake = Math.max(this.shake, v); }

  clear() {
    const { ctx } = this;
    ctx.save();
    if (this.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
      this.shake *= 0.86;
    }
    return ctx;
  }

  done() { this.ctx.restore(); }

  drawBackground(stage, scroll, time) {
    const { ctx } = this;
    const pal = PALETTE[stage.palette];
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.groundY);
    g.addColorStop(0, pal[0]); g.addColorStop(0.6, pal[1]); g.addColorStop(1, pal[2]);
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, VIEW.width + 40, VIEW.groundY + 20);

    // Low autumn sun + drifting clouds.
    ctx.fillStyle = '#fff3c4';
    ellipse(ctx, 830, 74, 34, 34);
    ctx.fillStyle = 'rgba(255,244,214,0.55)';
    for (let i = 0; i < 3; i++) {
      const cx = ((time * 12 + i * 420) % 1100) - 80;
      ellipse(ctx, cx, 66 + i * 34, 46, 15);
      ellipse(ctx, cx + 30, 72 + i * 34, 34, 12);
    }

    // Distant hills / barn silhouette, parallax.
    ctx.fillStyle = 'rgba(122,74,32,0.5)';
    for (let i = 0; i < 4; i++) {
      const hx = ((i * 340 - scroll * 0.15) % 1200 + 1200) % 1200 - 120;
      ellipse(ctx, hx, VIEW.groundY + 6, 190, 56);
    }
    if (stage.id <= 1) {
      // A red barn on the horizon, farmyard + barn stages.
      const bx = 700 - ((scroll * 0.25) % 1400);
      ctx.fillStyle = PALETTE.barnRed;
      ctx.fillRect(bx, VIEW.groundY - 86, 130, 86);
      ctx.fillStyle = PALETTE.barnDark;
      ctx.beginPath();
      ctx.moveTo(bx - 8, VIEW.groundY - 86);
      ctx.lineTo(bx + 65, VIEW.groundY - 126);
      ctx.lineTo(bx + 138, VIEW.groundY - 86);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff6e3';
      ctx.fillRect(bx + 52, VIEW.groundY - 58, 26, 58);
    }
    if (stage.id === 2) {
      // Kitchen windows glow on the horizon.
      ctx.fillStyle = 'rgba(255,190,90,0.85)';
      for (let i = 0; i < 5; i++) {
        const wx = 120 + i * 180 - ((scroll * 0.2) % 900);
        ctx.fillRect(wx, VIEW.groundY - 120, 54, 70);
      }
    }

    // Ground.
    ctx.fillStyle = PALETTE[stage.ground];
    ctx.fillRect(-20, VIEW.groundY, VIEW.width + 40, VIEW.height - VIEW.groundY + 20);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(-20, VIEW.groundY, VIEW.width + 40, 6);
    // Grass tufts / floor boards scrolling past.
    ctx.fillStyle = 'rgba(255,220,150,0.35)';
    const step = stage.id === 2 ? 90 : 70;
    for (let x = -((scroll % step) + step) % step; x < VIEW.width; x += step) {
      if (stage.id === 2) ctx.fillRect(x, VIEW.groundY + 26, 46, 4);
      else { ctx.beginPath(); ctx.moveTo(x, VIEW.groundY + 12); ctx.lineTo(x + 6, VIEW.groundY + 2); ctx.lineTo(x + 12, VIEW.groundY + 12); ctx.closePath(); ctx.fill(); }
    }
  }

  drawHideSpot(ctx, hs) {
    const g = VIEW.groundY;
    if (hs.kind === 'haystack') {
      ctx.fillStyle = PALETTE.hayDark;
      ellipse(ctx, hs.x + hs.w / 2, g - 8, hs.w / 2 + 6, 34);
      ctx.fillStyle = PALETTE.hay;
      ellipse(ctx, hs.x + hs.w / 2, g - 16, hs.w / 2, 36);
      ctx.strokeStyle = 'rgba(120,85,20,0.6)';
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(hs.x + hs.w / 2 + i * 14, g - 44);
        ctx.lineTo(hs.x + hs.w / 2 + i * 18, g - 10);
        ctx.stroke();
      }
    } else if (hs.kind === 'bush') {
      ctx.fillStyle = PALETTE.leafGreen;
      ellipse(ctx, hs.x + 20, g - 22, 26, 22);
      ellipse(ctx, hs.x + 46, g - 30, 30, 26);
      ellipse(ctx, hs.x + 70, g - 20, 24, 20);
      ctx.fillStyle = '#c0392b';
      ellipse(ctx, hs.x + 34, g - 34, 4, 4);
      ellipse(ctx, hs.x + 58, g - 26, 4, 4);
    } else { // cupboard (kitchen hide)
      ctx.fillStyle = '#7a4a22';
      rr(ctx, hs.x, g - 112, hs.w, 112, 6); ctx.fill();
      ctx.fillStyle = '#935c2c';
      ctx.fillRect(hs.x + 6, g - 106, hs.w - 12, 48);
      ctx.fillRect(hs.x + 6, g - 52, hs.w - 12, 46);
      ctx.fillStyle = PALETTE.gold;
      ellipse(ctx, hs.x + hs.w - 14, g - 80, 4, 4);
      ellipse(ctx, hs.x + hs.w - 14, g - 28, 4, 4);
    }
  }

  drawObstacle(ctx, o) {
    const g = VIEW.groundY;
    if (o.kind === 'fence') {
      ctx.fillStyle = '#7a4a22';
      ctx.fillRect(o.x - 14, g - 46, 6, 46);
      ctx.fillRect(o.x + 8, g - 46, 6, 46);
      ctx.fillStyle = '#96602e';
      ctx.fillRect(o.x - 20, g - 44, 40, 7);
      ctx.fillRect(o.x - 20, g - 26, 40, 7);
    } else if (o.kind === 'dog') {
      const run = Math.sin(o.t * 18) * 6;
      ctx.fillStyle = '#8a5a2e';
      ellipse(ctx, o.x, g - 20, 30, 15);
      ellipse(ctx, o.x + 26, g - 32, 12, 11); // head
      ctx.fillStyle = '#5d3a1a';
      ctx.beginPath(); ctx.moveTo(o.x + 34, g - 40); ctx.lineTo(o.x + 40, g - 50); ctx.lineTo(o.x + 42, g - 38); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2b1a0e';
      ellipse(ctx, o.x + 32, g - 30, 3, 3); // eye
      ctx.strokeStyle = '#5d3a1a';
      ctx.lineWidth = 5;
      for (const lx of [-18, -4, 10, 22]) {
        ctx.beginPath(); ctx.moveTo(o.x + lx, g - 8); ctx.lineTo(o.x + lx + run, g); ctx.stroke();
      }
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(o.x - 26, g - 34, 18, 6); // collar
    } else if (o.kind === 'puddle') {
      ctx.fillStyle = 'rgba(90,140,200,0.75)';
      ellipse(ctx, o.x + o.w / 2, g - 2, o.w / 2, 7);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ellipse(ctx, o.x + o.w / 2 - 18, g - 4, 16, 3);
    } else if (o.kind === 'bale') {
      if (o.state === 'falling') {
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ellipse(ctx, o.x, g - 2, 34, 7);
        ctx.fillStyle = PALETTE.hay;
        ellipse(ctx, o.x, o.y + 26, 28, 26);
        ctx.strokeStyle = '#8a6d1f';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(o.x - 20, o.y + 10); ctx.lineTo(o.x + 20, o.y + 40); ctx.stroke();
      } else {
        ctx.fillStyle = PALETTE.hayDark;
        ellipse(ctx, o.x, g - 8, 30, 26);
        ctx.fillStyle = PALETTE.hay;
        ellipse(ctx, o.x, g - 16, 28, 26);
      }
    } else if (o.kind === 'lantern') {
      const ang = Math.sin(o.t * 1.7) * 0.55;
      const lx = o.x + Math.sin(ang) * 430 * 0.55;
      const ly = Math.cos(ang) * 430;
      ctx.strokeStyle = '#3a2a18';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(o.x, 0); ctx.lineTo(lx, ly); ctx.stroke();
      ctx.fillStyle = 'rgba(255,190,80,0.35)';
      ellipse(ctx, lx, ly, 44, 44);
      ctx.fillStyle = '#2b1a0e';
      rr(ctx, lx - 14, ly - 18, 28, 36, 4); ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ellipse(ctx, lx, ly, 9, 12);
    } else if (o.kind === 'oven') {
      ctx.fillStyle = '#3d3d46';
      rr(ctx, o.x - 48, g - 76, 96, 76, 6); ctx.fill();
      ctx.fillStyle = '#23232b';
      ctx.fillRect(o.x - 48, g - 76, 96, 10);
      const flick = 0.75 + Math.sin(o.t * 9) * 0.25;
      ctx.fillStyle = `rgba(255,${Math.floor(110 + 60 * flick)},20,${0.85})`;
      rr(ctx, o.x - 34, g - 56, 68, 44, 4); ctx.fill();
      ctx.fillStyle = '#1c1c22';
      ctx.fillRect(o.x - 34, g - 34, 68, 5);
      text(ctx, 'HOT!', o.x, g - 84, 13, '#ff5a1a', 'center');
    } else if (o.kind === 'knife') {
      const ang = Math.sin(o.t * 1.9 + 1) * 0.6;
      const kx = o.x + Math.sin(ang) * 430 * 0.6;
      const ky = 40 + Math.cos(ang) * 430;
      ctx.strokeStyle = '#5a4632';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(o.x, 0); ctx.lineTo(kx, ky - 40); ctx.stroke();
      ctx.save();
      ctx.translate(kx, ky);
      ctx.rotate(ang);
      ctx.fillStyle = PALETTE.knifeSteel;
      ctx.beginPath();
      ctx.moveTo(-11, -40); ctx.lineTo(11, -40); ctx.lineTo(9, 34); ctx.lineTo(0, 46); ctx.lineTo(-9, 34);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a2d12';
      ctx.fillRect(-12, -52, 24, 14);
      ctx.restore();
    } else if (o.kind === 'pot') {
      ctx.fillStyle = '#2e2e36';
      ellipse(ctx, o.x, g - 18, 23, 19);
      ctx.fillStyle = '#454550';
      ellipse(ctx, o.x, g - 30, 18, 7);
      ctx.fillStyle = '#ff8f3d';
      ellipse(ctx, o.x - 6, g - 32, 5, 4);
      ellipse(ctx, o.x + 8, g - 34, 4, 3);
    }
  }

  drawItem(ctx, it) {
    const bob = Math.sin(it.t * 3) * 4;
    if (it.kind === 'corn') {
      ctx.fillStyle = '#2e7d32';
      ctx.beginPath(); ctx.moveTo(it.x - 12, it.y + 8); ctx.lineTo(it.x - 2, it.y - 14); ctx.lineTo(it.x + 6, it.y + 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f5c542';
      ellipse(ctx, it.x, it.y + bob, 9, 13);
      ctx.fillStyle = '#d9a41f';
      ctx.fillRect(it.x - 1, it.y - 6 + bob, 2, 12);
    } else { // golden feather
      ctx.save();
      ctx.translate(it.x, it.y + bob);
      ctx.rotate(Math.sin(it.t * 2) * 0.25);
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath(); ctx.ellipse(0, 0, 8, 18, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.ellipse(-2, -4, 3, 10, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  drawTurkey(ctx, turkey, time) {
    const g = VIEW.groundY;
    if (turkey.invuln > 0 && Math.floor(time * 14) % 2 === 0 && !turkey.hidden) return; // blink
    const x = turkey.x;
    const y = turkey.y;
    if (turkey.hidden) {
      // Only her head peeks out of the haystack / cupboard.
      const spot = turkey.hideSpot;
      const hx = spot ? spot.x + spot.w / 2 : x;
      ctx.fillStyle = '#8a5a2e';
      ellipse(ctx, hx, g - 58, 13, 12);
      ctx.fillStyle = '#c0392b';
      ellipse(ctx, hx + 10, g - 50, 5, 8);
      ctx.fillStyle = '#f5b301';
      ctx.beginPath(); ctx.moveTo(hx + 11, g - 60); ctx.lineTo(hx + 24, g - 56); ctx.lineTo(hx + 11, g - 52); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2b1a0e';
      ellipse(ctx, hx + 6, g - 62, 2.5, 2.5);
      return;
    }
    const run = turkey.onGround ? Math.sin(turkey.runPhase) : 0;
    const squash = turkey.onGround ? 1 : 1.06;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, squash);
    // Tail fan.
    const fan = ['#c0392b', '#e67e22', '#f5b301', '#e67e22', '#c0392b'];
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.32);
      ctx.fillStyle = fan[i + 2];
      ctx.beginPath(); ctx.ellipse(-30, -34, 9, 24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff6e3';
      ctx.beginPath(); ctx.ellipse(-30, -48, 4, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // Legs.
    ctx.strokeStyle = '#e67e22';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(-6 + run * 6, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -8); ctx.lineTo(6 - run * 6, 0); ctx.stroke();
    // Body.
    ctx.fillStyle = '#8a5a2e';
    ellipse(ctx, 0, -28, 30, 24);
    ctx.fillStyle = '#a06a35';
    ellipse(ctx, 4, -30, 22, 17);
    // Wing.
    ctx.fillStyle = '#6e4522';
    ctx.beginPath(); ctx.ellipse(-2, -26, 16, 11, -0.4, 0, Math.PI * 2); ctx.fill();
    // Head + beak + wattle + eye.
    ctx.fillStyle = '#8a5a2e';
    ellipse(ctx, 26, -52, 13, 12);
    ctx.fillStyle = '#f5b301';
    ctx.beginPath(); ctx.moveTo(36, -54); ctx.lineTo(50, -50); ctx.lineTo(36, -46); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c0392b';
    ellipse(ctx, 34, -42, 4, 8);
    ctx.fillStyle = '#2b1a0e';
    ellipse(ctx, 30, -55, 2.5, 2.5);
    // Dash streak.
    if (turkey.dashing) {
      ctx.strokeStyle = 'rgba(255,246,227,0.7)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(-34 - i * 10, -20 - i * 8); ctx.lineTo(-52 - i * 10, -20 - i * 8); ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawFarmer(ctx, farmer, time) {
    if (!farmer.active) return;
    const g = VIEW.groundY;
    const x = farmer.x;
    const bob = farmer.state === 'chase' ? Math.abs(Math.sin(farmer.walkPhase)) * -6 : 0;
    ctx.save();
    ctx.translate(x, g + bob);
    ctx.scale(farmer.dir, 1);
    // Legs.
    ctx.strokeStyle = '#2e4a6b';
    ctx.lineWidth = 7;
    const lp = Math.sin(farmer.walkPhase) * 8;
    ctx.beginPath(); ctx.moveTo(-8, -44); ctx.lineTo(-8 + lp, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -44); ctx.lineTo(8 - lp, 0); ctx.stroke();
    // Overalls + shirt.
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(-20, -88, 40, 34);
    ctx.fillStyle = '#2e4a6b';
    ctx.fillRect(-20, -62, 40, 20);
    ctx.fillRect(-20, -62, 12, 34);
    ctx.fillRect(8, -62, 12, 34);
    ctx.fillStyle = '#f5b301';
    ctx.fillRect(-4, -58, 8, 8);
    // Arms + pitchfork.
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(14, -80); ctx.lineTo(34, -58); ctx.stroke();
    ctx.strokeStyle = '#7a5a34';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(30, -100); ctx.lineTo(48, -30); ctx.stroke();
    ctx.strokeStyle = '#d7dee8';
    ctx.lineWidth = 3;
    for (const px of [42, 48, 54]) {
      ctx.beginPath(); ctx.moveTo(px, -30); ctx.lineTo(px + 6, -14); ctx.stroke();
    }
    // Head + straw hat.
    ctx.fillStyle = '#f2c89b';
    ellipse(ctx, 0, -96, 13, 13);
    ctx.fillStyle = '#e8c25a';
    ellipse(ctx, 0, -106, 24, 6);
    ctx.fillRect(-12, -122, 24, 16);
    ctx.fillStyle = '#2b1a0e';
    ellipse(ctx, 6, -98, 2.5, 2.5);
    ctx.fillStyle = '#7a4a22';
    ctx.beginPath(); ctx.moveTo(-2, -88); ctx.lineTo(4, -88); ctx.lineTo(2, -80); ctx.closePath(); ctx.fill();
    ctx.restore();
    // State callouts.
    if (farmer.state === 'suspicious') {
      text(ctx, '!', x, g - 128, 34, '#c0392b', 'center');
    } else if (farmer.state === 'chase') {
      text(ctx, 'GOBBLE?!', x, g - 128, 20, '#c0392b', 'center');
    } else if (farmer.state === 'search') {
      text(ctx, '?', x, g - 128, 30, '#5d7a2e', 'center');
    }
  }

  drawHUD(ctx, game) {
    const { ctx: c } = this;
    // Top bar.
    c.fillStyle = 'rgba(43,26,14,0.55)';
    rr(c, 10, 10, 940, 44, 10); c.fill();
    // Hearts.
    for (let i = 0; i < 3; i++) {
      const hx = 30 + i * 30;
      c.fillStyle = i < game.turkey.lives ? '#e74c3c' : 'rgba(255,255,255,0.25)';
      c.beginPath();
      c.moveTo(hx, 40);
      c.bezierCurveTo(hx - 11, 28, hx - 20, 36, hx, 46);
      c.bezierCurveTo(hx + 20, 36, hx + 11, 28, hx, 40);
      c.fill();
    }
    text(c, `SCORE ${game.score}`, 130, 40, 20, '#fff6e3');
    text(c, `${game.distanceM} m`, 330, 40, 20, '#fff6e3');
    text(c, STAGES[game.world.stageIdx].name, 470, 40, 20, PALETTE.gold, 'center');
    text(c, `CORN ${game.corn}  x${game.combo}`, 620, 40, 20, '#fff6e3');
    // Stamina bar.
    c.fillStyle = 'rgba(255,255,255,0.25)';
    rr(c, 800, 24, 130, 14, 7); c.fill();
    c.fillStyle = game.turkey.stamina > 25 ? '#7ed957' : '#e74c3c';
    rr(c, 800, 24, 130 * (game.turkey.stamina / 100), 14, 7); c.fill();
    text(c, 'DASH', 800, 54, 11, '#fff6e3');
    // Stage progress.
    const p = game.world.stageDist / game.world.stage.lengthPx;
    c.fillStyle = 'rgba(255,255,255,0.25)';
    rr(c, 10, 60, 940, 6, 3); c.fill();
    c.fillStyle = PALETTE.gold;
    rr(c, 10, 60, 940 * Math.min(1, p), 6, 3); c.fill();
    // Danger vignette while chased.
    if (game.farmer.chasing) {
      const pulse = 0.12 + 0.08 * Math.sin(game.time * 8);
      c.strokeStyle = `rgba(192,57,43,${pulse + 0.25})`;
      c.lineWidth = 14;
      c.strokeRect(4, 4, VIEW.width - 8, VIEW.height - 8);
      text(c, 'THE FARMER IS CHASING YOU — HIDE OR DASH!', VIEW.width / 2, 92, 18, '#c0392b', 'center');
    }
    if (game.banner) {
      c.fillStyle = 'rgba(43,26,14,0.75)';
      rr(c, 280, 130, 400, 74, 12); c.fill();
      text(c, game.banner.text, VIEW.width / 2, 164, 30, PALETTE.gold, 'center');
      text(c, game.banner.sub, VIEW.width / 2, 188, 14, '#fff6e3', 'center');
    }
    if (game.flashText) {
      text(c, game.flashText.text, VIEW.width / 2, 130, 26, game.flashText.color, 'center');
    }
  }

  drawTitle(ctx, best) {
    const { ctx: c } = this;
    c.fillStyle = 'rgba(43,26,14,0.72)';
    c.fillRect(0, 0, VIEW.width, VIEW.height);
    text(c, 'GOBBLE RUN', VIEW.width / 2, 130, 72, PALETTE.gold, 'center');
    text(c, 'THE GREAT THANKSGIVING ESCAPE', VIEW.width / 2, 168, 24, '#fff6e3', 'center');
    text(c, 'Pip the turkey is on the menu tonight. She disagrees.', VIEW.width / 2, 206, 17, '#ffd9a0', 'center');
    // How to play card.
    c.fillStyle = 'rgba(255,246,227,0.92)';
    rr(c, 230, 232, 500, 150, 14); c.fill();
    text(c, 'HOW TO PLAY', VIEW.width / 2, 264, 18, PALETTE.ink, 'center');
    text(c, '← → / A D ....... run (steer your speed)', 260, 292, 15, PALETTE.ink);
    text(c, 'SPACE / ↑ / CLICK ....... jump (hold = higher)', 260, 316, 15, PALETTE.ink);
    text(c, 'SHIFT ....... dash (uses stamina)', 260, 340, 15, PALETTE.ink);
    text(c, '↓ / H near hay ........ hide from the farmer', 260, 364, 15, PALETTE.ink);
    text(c, 'P pause ....... M mute ....... R restart', VIEW.width / 2, 404, 14, '#fff6e3', 'center');
    // Start button.
    const hov = this._hover(380, 428, 200, 52);
    c.fillStyle = hov ? '#d35400' : '#e67e22';
    rr(c, 380, 428, 200, 52, 12); c.fill();
    text(c, '▶  START', VIEW.width / 2, 464, 24, '#fff6e3', 'center');
    if (best > 0) text(c, `BEST SCORE: ${best}`, VIEW.width / 2, 512, 16, PALETTE.gold, 'center');
    text(c, 'Farmyard → Barn → Kitchen → the forest window. 3 lives. Good luck, Pip.', VIEW.width / 2, 530, 13, '#ffd9a0', 'center');
    return { start: { x: 380, y: 428, w: 200, h: 52 } };
  }

  drawPaused(ctx) {
    const { ctx: c } = this;
    c.fillStyle = 'rgba(43,26,14,0.6)';
    c.fillRect(0, 0, VIEW.width, VIEW.height);
    text(c, 'PAUSED', VIEW.width / 2, 250, 54, '#fff6e3', 'center');
    text(c, 'P to resume — M to mute', VIEW.width / 2, 300, 18, '#ffd9a0', 'center');
  }

  drawCaught(ctx, score, distanceM, corn) {
    const { ctx: c } = this;
    c.fillStyle = 'rgba(60,10,5,0.78)';
    c.fillRect(0, 0, VIEW.width, VIEW.height);
    text(c, 'CAUGHT!', VIEW.width / 2, 150, 72, '#ff6b4a', 'center');
    text(c, 'The farmer has you. Thanksgiving dinner is served...', VIEW.width / 2, 196, 19, '#fff6e3', 'center');
    text(c, '...unless you run it back.', VIEW.width / 2, 224, 19, '#ffd9a0', 'center');
    text(c, `SCORE ${score}    •    ${distanceM} m    •    ${corn} corn`, VIEW.width / 2, 280, 20, PALETTE.gold, 'center');
    const hov = this._hover(380, 320, 200, 52);
    c.fillStyle = hov ? '#d35400' : '#e67e22';
    rr(c, 380, 320, 200, 52, 12); c.fill();
    text(c, '↻  RUN AGAIN', VIEW.width / 2, 356, 22, '#fff6e3', 'center');
    text(c, 'Press R or click the button', VIEW.width / 2, 408, 14, '#ffd9a0', 'center');
    return { restart: { x: 380, y: 320, w: 200, h: 52 } };
  }

  drawEscaped(ctx, score, distanceM, corn) {
    const { ctx: c } = this;
    c.fillStyle = 'rgba(20,50,20,0.72)';
    c.fillRect(0, 0, VIEW.width, VIEW.height);
    text(c, 'ESCAPED!', VIEW.width / 2, 150, 72, '#7ed957', 'center');
    text(c, 'Pip burst through the kitchen window and into the forest.', VIEW.width / 2, 196, 19, '#fff6e3', 'center');
    text(c, 'No turkey was served this Thanksgiving.', VIEW.width / 2, 224, 19, '#ffd9a0', 'center');
    text(c, `SCORE ${score}    •    ${distanceM} m    •    ${corn} corn`, VIEW.width / 2, 280, 20, PALETTE.gold, 'center');
    const hov = this._hover(380, 320, 200, 52);
    c.fillStyle = hov ? '#d35400' : '#e67e22';
    rr(c, 380, 320, 200, 52, 12); c.fill();
    text(c, '↻  RUN AGAIN', VIEW.width / 2, 356, 22, '#fff6e3', 'center');
    text(c, 'Press R or click the button', VIEW.width / 2, 408, 14, '#ffd9a0', 'center');
    return { restart: { x: 380, y: 320, w: 200, h: 52 } };
  }

  _hover(x, y, w, h) {
    const m = this._mouse;
    if (!m) return false;
    return m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h;
  }
}
