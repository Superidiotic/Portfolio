/**
 * HERO CANVAS ENGINE
 * Handles:
 *  - Subtle crimson paper grain texture (pre-rendered offscreen)
 *  - Scratch / speckled tile reveal grid hiding tagline typography
 *  - Dotted / halftone brush trail following pointer drags
 *  - Multi-part 3D-tilted cartoon avatar with spring physics, cursor tracking,
 *    blinking, boil jitter, and "O" surprised mouth during interaction.
 */

export class HeroCanvasEngine {
  constructor(canvas, config, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.config = config;
    this.callbacks = callbacks;

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    // Offscreen canvases for 60fps compositing
    this.revealCanvas = document.createElement("canvas");
    this.revealCtx = this.revealCanvas.getContext("2d");
    this.grainPattern = null;

    // Tile grid for scratch-to-reveal
    this.tileSize = config.tiles.size;
    this.cols = 0;
    this.rows = 0;
    this.tiles = []; // Float32Array of intensity [0..1]
    this.tileAges = []; // Timestamp of last touch

    // Halftone trail dots
    this.trailDots = [];

    // Pointer & interaction state
    this.pointer = { x: this.width * 0.5, y: this.height * 0.5, active: false, down: false };
    this.lastPointer = { x: 0, y: 0 };
    this.mode = "idle"; // "idle" | "grab-avatar" | "scratch"
    this.isPullingHand = false;
    this.drawerProgress = 0; // 0 closed -> 1 open
    this.drawerTarget = 0;

    // Avatar spring physics state (offset from center)
    this.avatar = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 112,
      grabOffsetX: 0,
      grabOffsetY: 0,
      yaw: 0,
      pitch: 0,
      squash: 1,
      blinkTimer: 2.2,
      blinkAmount: 0,
    };

    // Boil animation state
    this.boilFrame = 0;
    this.boilAccum = 0;
    this.rafId = null;
    this.lastTime = performance.now();

    this._createGrainPattern();
    this.resize();
    this._bindEvents();
    this._loop(this.lastTime);
  }

  _createGrainPattern() {
    const g = document.createElement("canvas");
    g.width = 140;
    g.height = 140;
    const gctx = g.getContext("2d");
    const img = gctx.createImageData(g.width, g.height);
    for (let i = 0; i < img.data.length; i += 4) {
      const dark = Math.random() > 0.5;
      const alpha = Math.random() < 0.3 ? Math.floor(Math.random() * 18) : 0;
      img.data[i] = dark ? 60 : 255;
      img.data[i + 1] = dark ? 0 : 190;
      img.data[i + 2] = dark ? 10 : 200;
      img.data[i + 3] = alpha;
    }
    gctx.putImageData(img, 0, 0);
    this.grainPattern = this.ctx.createPattern(g, "repeat");
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Responsive avatar size
    this.avatar.radius = Math.max(76, Math.min(138, Math.min(this.width, this.height) * 0.165));

    // Recompute scratch tile grid
    this.tileSize = this.width < 600 ? 22 : this.config.tiles.size;
    this.cols = Math.ceil(this.width / this.tileSize) + 1;
    this.rows = Math.ceil(this.height / this.tileSize) + 1;
    this.tiles = new Float32Array(this.cols * this.rows);
    this.tileAges = new Float64Array(this.cols * this.rows);

    this._buildRevealLayer();
  }

  _buildRevealLayer() {
    this.revealCanvas.width = Math.max(1, Math.round(this.width));
    this.revealCanvas.height = Math.max(1, Math.round(this.height));
    const r = this.revealCtx;

    // Deep ink + crimson speckled halftone base
    r.fillStyle = "#160205";
    r.fillRect(0, 0, this.width, this.height);

    // Diagonal bold red halftone stripe texture
    r.fillStyle = "#B80B19";
    const step = 12;
    for (let y = 0; y < this.height; y += step) {
      for (let x = 0; x < this.width; x += step) {
        const wave = Math.sin(x * 0.015 + y * 0.015) * 0.5 + 0.5;
        const dotR = 1.6 + wave * 2.8;
        r.beginPath();
        r.arc(x + ((y / step) % 2) * (step * 0.5), y, dotR, 0, Math.PI * 2);
        r.fill();
      }
    }

    // Scattered comic speckles
    for (let i = 0; i < 420; i++) {
      r.fillStyle = i % 3 === 0 ? "#FA1428" : "#000000";
      const sx = Math.random() * this.width;
      const sy = Math.random() * this.height;
      const sr = 1 + Math.random() * 4.5;
      r.fillRect(sx, sy, sr, sr);
    }

    // Hidden bold tagline text revealed under scratched tiles
    const lines = this.config.revealText || ["CREATIVE DEV"];
    const fontSize = Math.max(38, Math.min(116, this.width * 0.088));
    r.save();
    r.translate(this.width * 0.5, this.height * 0.5);
    r.rotate(-0.08);
    r.font = `900 ${fontSize}px "Permanent Marker", "Space Grotesk", sans-serif`;
    r.textAlign = "center";
    r.textBaseline = "middle";

    const lineHeight = fontSize * 1.12;
    const startY = -((lines.length - 1) * lineHeight) * 0.5;
    lines.forEach((line, idx) => {
      const ly = startY + idx * lineHeight;
      r.lineWidth = Math.max(6, fontSize * 0.1);
      r.strokeStyle = "#000000";
      r.strokeText(line, 0, ly);
      r.fillStyle = "#FFFFFF";
      r.fillText(line, 0, ly);
    });
    r.restore();
  }

  setDrawerTarget(value) {
    this.drawerTarget = Math.max(0, Math.min(1, value));
  }

  setPullingHand(flag) {
    this.isPullingHand = flag;
  }

  triggerBounce() {
    this.avatar.vx += (Math.random() - 0.5) * 42;
    this.avatar.vy -= 26;
    this.avatar.squash = 1.16;
  }

  _getAvatarCenter() {
    // When drawer opens, avatar gently shifts left into the crimson strip
    const drawerShiftX = -this.drawerProgress * Math.min(this.width * 0.36, 390);
    return {
      cx: this.width * 0.5 + this.avatar.x + drawerShiftX,
      cy: this.height * 0.5 + this.avatar.y,
    };
  }

  _hitTestAvatar(px, py) {
    const { cx, cy } = this._getAvatarCenter();
    const dx = px - cx;
    const dy = py - cy;
    return dx * dx + dy * dy <= (this.avatar.radius * 1.18) ** 2;
  }

  _stampReveal(x, y, now) {
    const radius = this.config.tiles.brushRadius;
    const minC = Math.max(0, Math.floor((x - radius) / this.tileSize));
    const maxC = Math.min(this.cols - 1, Math.floor((x + radius) / this.tileSize));
    const minR = Math.max(0, Math.floor((y - radius) / this.tileSize));
    const maxR = Math.min(this.rows - 1, Math.floor((y + radius) / this.tileSize));

    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const tx = c * this.tileSize + this.tileSize * 0.5;
        const ty = r * this.tileSize + this.tileSize * 0.5;
        const dist = Math.hypot(tx - x, ty - y);
        if (dist <= radius) {
          const idx = r * this.cols + c;
          const strength = 1 - (dist / radius) * 0.55;
          if (strength > this.tiles[idx]) {
            this.tiles[idx] = Math.min(1, strength);
          }
          this.tileAges[idx] = now;
        }
      }
    }

    // Spawn halftone trail dots
    const dotCount = 3;
    for (let i = 0; i < dotCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = Math.random() * 24;
      this.trailDots.push({
        x: x + Math.cos(ang) * spd,
        y: y + Math.sin(ang) * spd,
        r: 4 + Math.random() * 7,
        life: 1,
        color: Math.random() > 0.35 ? "#000000" : "#7B0712",
      });
    }
    if (this.trailDots.length > 260) {
      this.trailDots.splice(0, this.trailDots.length - 260);
    }
  }

  _bindEvents() {
    this._onPointerDown = (e) => {
      if (this.drawerTarget > 0.5 || this.isPullingHand) return;
      if (e.target !== this.canvas) return;
      this.pointer.down = true;
      this.pointer.active = true;
      this.pointer.x = e.clientX;
      this.pointer.y = e.clientY;
      this.lastPointer.x = e.clientX;
      this.lastPointer.y = e.clientY;

      if (this._hitTestAvatar(e.clientX, e.clientY)) {
        this.mode = "grab-avatar";
        const { cx, cy } = this._getAvatarCenter();
        this.avatar.grabOffsetX = e.clientX - cx;
        this.avatar.grabOffsetY = e.clientY - cy;
        this.canvas.parentElement?.classList.add("is-grabbing");
      } else {
        this.mode = "scratch";
        this._stampReveal(e.clientX, e.clientY, performance.now());
      }

      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch (_) {
        /* ignore synthetic events */
      }
    };

    this._onPointerMove = (e) => {
      this.pointer.active = true;
      this.pointer.x = e.clientX;
      this.pointer.y = e.clientY;

      if (this.mode === "grab-avatar") {
        const maxD = this.config.physics.maxDragDistance;
        const targetX = e.clientX - this.width * 0.5 - this.avatar.grabOffsetX;
        const targetY = e.clientY - this.height * 0.5 - this.avatar.grabOffsetY;
        const dist = Math.hypot(targetX, targetY);
        if (dist > maxD) {
          const k = maxD / dist;
          this.avatar.x += (targetX * k - this.avatar.x) * 0.55;
          this.avatar.y += (targetY * k - this.avatar.y) * 0.55;
        } else {
          this.avatar.x += (targetX - this.avatar.x) * 0.65;
          this.avatar.y += (targetY - this.avatar.y) * 0.65;
        }
        this.avatar.vx = (e.clientX - this.lastPointer.x) * 0.45;
        this.avatar.vy = (e.clientY - this.lastPointer.y) * 0.45;
      } else if (this.mode === "scratch") {
        // Interpolate along fast pointer strokes so scratch lines stay continuous
        const dx = e.clientX - this.lastPointer.x;
        const dy = e.clientY - this.lastPointer.y;
        const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 14));
        const now = performance.now();
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          this._stampReveal(this.lastPointer.x + dx * t, this.lastPointer.y + dy * t, now);
        }
      } else if (this.drawerTarget < 0.2) {
        const hovering = this._hitTestAvatar(e.clientX, e.clientY);
        this.canvas.parentElement?.classList.toggle("is-hover-avatar", hovering);
      }

      this.lastPointer.x = e.clientX;
      this.lastPointer.y = e.clientY;
    };

    this._onPointerUp = () => {
      this.pointer.down = false;
      this.mode = "idle";
      this.canvas.parentElement?.classList.remove("is-grabbing");
    };

    this.canvas.addEventListener("pointerdown", this._onPointerDown);
    window.addEventListener("pointermove", this._onPointerMove, { passive: true });
    window.addEventListener("pointerup", this._onPointerUp);
    window.addEventListener("pointercancel", this._onPointerUp);
  }

  _update(dt, now) {
    // Line-boil frame tick (~7.5 fps)
    this.boilAccum += dt;
    if (this.boilAccum >= 0.133) {
      this.boilAccum = 0;
      this.boilFrame = (this.boilFrame + 1) % 3;
    }

    // Smooth drawer transition value for avatar gaze & slide
    this.drawerProgress += (this.drawerTarget - this.drawerProgress) * Math.min(1, dt * 8.5);

    // Avatar spring back to center when not grabbed
    if (this.mode !== "grab-avatar") {
      const k = this.config.physics.springStiffness;
      const damp = this.config.physics.springDamping;
      this.avatar.vx = (this.avatar.vx - this.avatar.x * k) * damp;
      this.avatar.vy = (this.avatar.vy - this.avatar.y * k) * damp;
      this.avatar.x += this.avatar.vx;
      this.avatar.y += this.avatar.vy;
    }

    // Squash & stretch recovery
    const speed = Math.hypot(this.avatar.vx, this.avatar.vy);
    const targetSquash = 1 + Math.min(0.14, speed * 0.004);
    this.avatar.squash += (targetSquash - this.avatar.squash) * 0.18;

    // 3D-like head rotation tracking cursor or drawer state
    let targetYaw = ((this.pointer.x / Math.max(1, this.width)) - 0.5) * 2;
    let targetPitch = ((this.pointer.y / Math.max(1, this.height)) - 0.5) * 2;
    if (this.isPullingHand || this.drawerProgress > 0.15) {
      // Turn to watch the drawer sliding in from the right!
      targetYaw = 0.85 * Math.max(0.4, this.drawerProgress);
      targetPitch = -0.06;
    }
    this.avatar.yaw += (targetYaw - this.avatar.yaw) * Math.min(1, dt * 9);
    this.avatar.pitch += (targetPitch - this.avatar.pitch) * Math.min(1, dt * 9);

    // Natural eye blinking
    this.avatar.blinkTimer -= dt;
    if (this.avatar.blinkTimer <= 0) {
      this.avatar.blinkAmount = 1;
      this.avatar.blinkTimer = 2.6 + Math.random() * 2.8;
    }
    this.avatar.blinkAmount = Math.max(0, this.avatar.blinkAmount - dt * 7.5);

    // Decay scratch tiles after holdMs
    const holdMs = this.config.tiles.holdMs;
    const fade = this.config.tiles.fadeSpeed;
    for (let i = 0; i < this.tiles.length; i++) {
      if (this.tiles[i] > 0 && now - this.tileAges[i] > holdMs) {
        this.tiles[i] = Math.max(0, this.tiles[i] - fade);
      }
    }

    // Decay halftone trail dots
    for (let i = this.trailDots.length - 1; i >= 0; i--) {
      this.trailDots[i].life -= dt * 1.35;
      if (this.trailDots[i].life <= 0) {
        this.trailDots.splice(i, 1);
      }
    }
  }

  _drawTilesAndTrail(ctx) {
    const ts = this.tileSize;
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const idx = r * this.cols + c;
        const val = this.tiles[idx];
        if (val <= 0.02) continue;

        const x = c * ts;
        const y = r * ts;
        const s = ts * (0.28 + val * 0.72);
        const pad = (ts - s) * 0.5;

        ctx.save();
        ctx.beginPath();
        ctx.rect(x + pad, y + pad, s, s);
        ctx.clip();
        ctx.drawImage(this.revealCanvas, x, y, ts, ts, x, y, ts, ts);
        ctx.restore();

        // Crisp ink micro-border on active tiles for comic collage feel
        if (val > 0.35) {
          ctx.strokeStyle = "rgba(0,0,0,0.45)";
          ctx.lineWidth = 1;
          ctx.strokeRect(x + pad, y + pad, s, s);
        }
      }
    }

    // Halftone trail dots
    for (const d of this.trailDots) {
      ctx.fillStyle = d.color;
      ctx.globalAlpha = Math.max(0, d.life * 0.85);
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r * d.life, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _jitter(seed) {
    // Deterministic per-boil-frame hand-drawn micro jitter
    return Math.sin(seed * 12.9898 + this.boilFrame * 4.71) * 1.4;
  }

  _drawAvatar(ctx) {
    const { cx, cy } = this._getAvatarCenter();
    const R = this.avatar.radius;
    const yaw = this.avatar.yaw;
    const pitch = this.avatar.pitch;
    const surprised = this.mode === "scratch" || this.mode === "grab-avatar" || this.isPullingHand;

    const strokeW = Math.max(4.5, R * 0.056);
    const tiltAngle = yaw * 0.12 + this.avatar.vx * 0.008;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tiltAngle);
    ctx.scale(this.avatar.squash, 2 - this.avatar.squash);

    // Subtle ground/sticker shadow when dragged
    const dragDist = Math.hypot(this.avatar.x, this.avatar.y);
    if (dragDist > 4) {
      ctx.save();
      ctx.translate(-this.avatar.x * 0.08 + 10, -this.avatar.y * 0.08 + 14);
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.96, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 1. Back hair mass (shifts opposite to yaw for 3D depth)
    const backHairX = -yaw * R * 0.16;
    const backHairY = -pitch * R * 0.1 - R * 0.22;
    ctx.fillStyle = "#000000";
    ctx.beginPath();
    const puffs = [
      [-0.74, -0.22, 0.36],
      [-0.84, 0.08, 0.28],
      [0.74, -0.22, 0.36],
      [0.84, 0.08, 0.28],
      [-0.45, -0.58, 0.4],
      [0, -0.68, 0.44],
      [0.45, -0.58, 0.4],
    ];
    for (const [px, py, pr] of puffs) {
      ctx.moveTo(backHairX + px * R + pr * R, backHairY + py * R);
      ctx.arc(
        backHairX + px * R + this._jitter(px * 10),
        backHairY + py * R + this._jitter(py * 10),
        pr * R,
        0,
        Math.PI * 2
      );
    }
    ctx.fill();

    // 2. Big cartoon ears (opposite depth shift)
    const earOffsetX = -yaw * R * 0.18;
    const earOffsetY = -pitch * R * 0.08;
    const drawEar = (side) => {
      const ex = earOffsetX + side * R * 0.88;
      const ey = earOffsetY + R * 0.04;
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = strokeW;
      ctx.beginPath();
      ctx.ellipse(ex, ey, R * 0.22, R * 0.28, side * -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner ear curve
      ctx.lineWidth = strokeW * 0.65;
      ctx.beginPath();
      ctx.arc(ex - side * R * 0.03, ey + R * 0.02, R * 0.1, side > 0 ? 0.8 : -0.6, side > 0 ? 2.4 : 2.3);
      ctx.stroke();
    };
    drawEar(-1);
    drawEar(1);

    // 3. Chunky rounded head face
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = strokeW * 1.1;
    ctx.beginPath();
    ctx.roundRect(
      -R * 0.82 + this._jitter(1),
      -R * 0.82 + this._jitter(2),
      R * 1.64,
      R * 1.72,
      R * 0.72
    );
    ctx.fill();
    ctx.stroke();

    // 4. Front curly hair crown (shifts slightly forward)
    const fhX = yaw * R * 0.06;
    const fhY = -R * 0.52 + pitch * R * 0.04;
    ctx.fillStyle = "#000000";
    const curls = [
      [-0.58, 0.08, 0.28],
      [-0.32, -0.12, 0.31],
      [0.0, -0.2, 0.34],
      [0.34, -0.11, 0.31],
      [0.58, 0.09, 0.27],
      [-0.18, 0.06, 0.24],
      [0.2, 0.06, 0.24],
    ];
    ctx.beginPath();
    for (const [cxOff, cyOff, cr] of curls) {
      const gx = fhX + cxOff * R + this._jitter(cxOff * 7);
      const gy = fhY + cyOff * R + this._jitter(cyOff * 9);
      ctx.moveTo(gx + cr * R, gy);
      ctx.arc(gx, gy, cr * R, 0, Math.PI * 2);
    }
    ctx.fill();

    // Playful white ink highlight curl inside hair
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = strokeW * 0.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(fhX - R * 0.14, fhY - R * 0.18, R * 0.12, Math.PI * 1.05, Math.PI * 1.68);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(fhX + R * 0.26, fhY - R * 0.1, R * 0.09, Math.PI * 1.2, Math.PI * 1.82);
    ctx.stroke();

    // 5. Facial features (stronger 3D parallax offset!)
    const fX = yaw * R * 0.24;
    const fY = pitch * R * 0.18;

    // Eyebrows
    const browRaise = surprised ? -R * 0.13 : 0;
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = strokeW * 1.05;
    ctx.lineCap = "round";
    // Left brow
    ctx.beginPath();
    ctx.moveTo(fX - R * 0.44, fY - R * 0.2 + browRaise);
    ctx.quadraticCurveTo(fX - R * 0.27, fY - R * 0.31 + browRaise, fX - R * 0.11, fY - R * 0.21 + browRaise);
    ctx.stroke();
    // Right brow
    ctx.beginPath();
    ctx.moveTo(fX + R * 0.11, fY - R * 0.21 + browRaise);
    ctx.quadraticCurveTo(fX + R * 0.27, fY - R * 0.32 + browRaise, fX + R * 0.44, fY - R * 0.19 + browRaise);
    ctx.stroke();

    // Eyes
    const drawEye = (side) => {
      const ex = fX + side * R * 0.27;
      const ey = fY - R * 0.01;
      const eyeRx = R * 0.17;
      const eyeRy = (surprised ? R * 0.21 : R * 0.17) * (1 - this.avatar.blinkAmount * 0.88);

      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = strokeW * 0.85;
      ctx.beginPath();
      ctx.ellipse(ex, ey, eyeRx, Math.max(2, eyeRy), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (this.avatar.blinkAmount < 0.7) {
        const pupilX = ex + yaw * R * 0.065;
        const pupilY = ey + pitch * R * 0.055;
        ctx.fillStyle = "#000000";
        ctx.beginPath();
        ctx.arc(pupilX, pupilY, surprised ? R * 0.062 : R * 0.078, 0, Math.PI * 2);
        ctx.fill();

        // Catchlight
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(pupilX - R * 0.025, pupilY - R * 0.025, R * 0.024, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    drawEye(-1);
    drawEye(1);

    // Nose (highest parallax)
    const nX = yaw * R * 0.31;
    const nY = pitch * R * 0.2 + R * 0.14;
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = strokeW * 0.85;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(nX - R * 0.02, nY - R * 0.08);
    ctx.quadraticCurveTo(nX + R * 0.12, nY + R * 0.06, nX - R * 0.06, nY + R * 0.09);
    ctx.stroke();

    // Mouth: wide toothy grin OR surprised "O" during interaction!
    const mX = fX * 0.96;
    const mY = fY + R * 0.41;

    if (surprised) {
      ctx.fillStyle = "#000000";
      ctx.beginPath();
      ctx.ellipse(mX, mY + R * 0.04, R * 0.18, R * 0.23, 0, 0, Math.PI * 2);
      ctx.fill();

      // Little tongue inside O mouth
      ctx.fillStyle = "#FA1428";
      ctx.beginPath();
      ctx.ellipse(mX, mY + R * 0.17, R * 0.11, R * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#000000";
      ctx.lineWidth = strokeW * 0.7;
      ctx.beginPath();
      ctx.ellipse(mX, mY + R * 0.04, R * 0.18, R * 0.23, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Wide chunky toothy grin
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(mX - R * 0.36, mY - R * 0.06);
      ctx.quadraticCurveTo(mX, mY - R * 0.01, mX + R * 0.36, mY - R * 0.06);
      ctx.quadraticCurveTo(mX + R * 0.3, mY + R * 0.28, mX, mY + R * 0.28);
      ctx.quadraticCurveTo(mX - R * 0.3, mY + R * 0.28, mX - R * 0.36, mY - R * 0.06);
      ctx.closePath();

      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.clip();

      // Horizontal teeth divider
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = strokeW * 0.55;
      ctx.beginPath();
      ctx.moveTo(mX - R * 0.38, mY + R * 0.1);
      ctx.quadraticCurveTo(mX, mY + R * 0.14, mX + R * 0.38, mY + R * 0.1);
      ctx.stroke();

      // Vertical tooth dividers
      for (const tx of [-0.18, 0, 0.18]) {
        ctx.beginPath();
        ctx.moveTo(mX + tx * R, mY - R * 0.08);
        ctx.lineTo(mX + tx * R, mY + R * 0.3);
        ctx.stroke();
      }
      ctx.restore();

      // Outer thick smile outline
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = strokeW * 0.9;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(mX - R * 0.36, mY - R * 0.06);
      ctx.quadraticCurveTo(mX, mY - R * 0.01, mX + R * 0.36, mY - R * 0.06);
      ctx.quadraticCurveTo(mX + R * 0.3, mY + R * 0.28, mX, mY + R * 0.28);
      ctx.quadraticCurveTo(mX - R * 0.3, mY + R * 0.28, mX - R * 0.36, mY - R * 0.06);
      ctx.closePath();
      ctx.stroke();
    }

    ctx.restore();
  }

  _loop = (now) => {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    this._update(dt, now);

    const ctx = this.ctx;
    ctx.fillStyle = this.config.theme.crimson;
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.grainPattern) {
      ctx.fillStyle = this.grainPattern;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    this._drawTilesAndTrail(ctx);
    this._drawAvatar(ctx);

    this.rafId = requestAnimationFrame(this._loop);
  };

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.canvas.removeEventListener("pointerdown", this._onPointerDown);
    window.removeEventListener("pointermove", this._onPointerMove);
    window.removeEventListener("pointerup", this._onPointerUp);
    window.removeEventListener("pointercancel", this._onPointerUp);
  }
}
