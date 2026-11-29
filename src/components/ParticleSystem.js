/**
 * High-performance Canvas 2D Particle & Dot-Matrix Rendering Engine.
 * Renders ONLY the person in glowing, perfectly spaced, crisp stipple dots.
 * Features an organic infinite living animation with subtle breathing drift,
 * interactive cursor deflection, and luminous ambient dust motes.
 */

const TAU = Math.PI * 2;
const BUCKETS = 16;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function easeOutCubic(t) {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.portraitWidth = 600;
    this.portraitHeight = 800;
    this.focusOffsetX = 0;
    this.focusOffsetY = 0;

    // Pre-allocated bucket buffers
    this.bucketCap = 0;
    this.bucketX = [];
    this.bucketY = [];
    this.bucketR = [];
    this.bucketCounts = new Int32Array(BUCKETS);

    // Glow halo bucket buffers
    this.glowCap = 0;
    this.glowX = null;
    this.glowY = null;
    this.glowR = null;
    this.glowA = null;
    this.glowCount = 0;

    // Ambient floating dust motes
    this.dust = this._createDust(48);

    // Subtle film grain
    this.grainCanvas = this._createFilmGrainTile(128);
    this.grainPattern = null;
    this.grainTick = 0;
    this.grainOffsetX = 0;
    this.grainOffsetY = 0;

    // Mouse / Touch interaction coordinates
    this.pointerX = -9999;
    this.pointerY = -9999;
    this.pointerRadius = 110;
  }

  _createDust(count) {
    const motes = [];
    for (let i = 0; i < count; i++) {
      motes.push({
        nx: Math.random(),
        ny: Math.random(),
        vx: (Math.random() - 0.5) * 0.005,
        vy: -0.003 - Math.random() * 0.008,
        radius: 0.6 + Math.random() * 1.2,
        alpha: 0.06 + Math.random() * 0.22,
        phase: Math.random() * TAU
      });
    }
    return motes;
  }

  _createFilmGrainTile(size) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const imgData = ctx.createImageData(size, size);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const v = Math.floor(Math.random() * 255);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 16;
    }
    ctx.putImageData(imgData, 0, 0);
    return c;
  }

  setPointer(x, y) {
    this.pointerX = x;
    this.pointerY = y;
  }

  setPortraitData(data) {
    this.particles = data.particles || [];
    this.portraitWidth = data.width || 600;
    this.portraitHeight = data.height || 800;
    this.focusOffsetX = data.focusOffsetX || 0;
    this.focusOffsetY = data.focusOffsetY || 0;

    const needed = Math.max(256, this.particles.length);
    if (needed > this.bucketCap) {
      this.bucketCap = needed;
      for (let b = 0; b < BUCKETS; b++) {
        this.bucketX[b] = new Float32Array(needed);
        this.bucketY[b] = new Float32Array(needed);
        this.bucketR[b] = new Float32Array(needed);
      }
      this.glowCap = needed;
      this.glowX = new Float32Array(needed);
      this.glowY = new Float32Array(needed);
      this.glowR = new Float32Array(needed);
      this.glowA = new Float32Array(needed);
    }
  }

  updateDust(dt) {
    for (let i = 0; i < this.dust.length; i++) {
      const m = this.dust[i];
      m.nx += m.vx * dt;
      m.ny += m.vy * dt;
      if (m.ny < -0.04) m.ny = 1.04;
      if (m.ny > 1.04) m.ny = -0.04;
      if (m.nx < -0.04) m.nx = 1.04;
      if (m.nx > 1.04) m.nx = -0.04;
    }
  }

  /**
   * Renders the person dot-matrix animation.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} viewW - Viewport width
   * @param {number} viewH - Viewport height
   * @param {number} assemblyProgress - 0 to 1 assembly progress
   * @param {object} settings - Configuration settings
   * @param {number} elapsed - Continuous elapsed time in seconds
   */
  render(ctx, viewW, viewH, assemblyProgress, settings, elapsed) {
    // Pure pitch black background (#000000)
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, viewW, viewH);

    const glowIntensity = settings.glowIntensity ?? 0.85;

    // 1. Ambient floating dust motes
    this._renderDust(ctx, viewW, viewH, elapsed);

    // 2. Render person dot matrix
    if (this.particles.length > 0) {
      const viewAspect = viewW / viewH;
      const portraitAspect = this.portraitWidth / this.portraitHeight;
      const fitMode = settings.screenFit || 'auto';

      let baseScale;
      if (fitMode === 'fill') {
        baseScale = Math.max(viewW / this.portraitWidth, viewH / this.portraitHeight);
      } else if (fitMode === 'fit') {
        baseScale = Math.min((viewW * 0.94) / this.portraitWidth, (viewH * 0.94) / this.portraitHeight);
      } else {
        // 'auto' - Perfect responsive cinematic framing
        if (viewAspect >= portraitAspect) {
          // Landscape / Desktop / Laptop: Fill 95% of viewport height
          baseScale = (viewH * 0.95) / this.portraitHeight;
          if (this.portraitWidth * baseScale > viewW * 0.96) {
            baseScale = (viewW * 0.96) / this.portraitWidth;
          }
        } else {
          // Portrait / Mobile / Tall screens: Fill width with 98% presence, while ensuring her face and presence
          // fill up to 88% of screen height
          const fitW = (viewW * 0.98) / this.portraitWidth;
          const fitH = (viewH * 0.88) / this.portraitHeight;
          baseScale = Math.max(fitW, Math.min(fitH, fitW * 1.25));
        }
      }

      // Continuous subtle camera breathing (infinite living motion)
      const slowPanX = Math.sin(elapsed * 0.18) * 4;
      const slowPanY = Math.cos(elapsed * 0.14) * 5;
      const breatheZoom = 1 + Math.sin(elapsed * 0.12) * 0.015;
      const totalScale = baseScale * breatheZoom;

      const centerX = viewW * 0.5 + slowPanX;
      // Position slightly higher than center to frame face and hand gorgeously
      const centerY = viewH * 0.49 + slowPanY;

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.scale(totalScale, totalScale);

      // Reset bucket counters
      this.bucketCounts.fill(0);
      this.glowCount = 0;

      const pCount = this.particles.length;
      const progress = clamp(assemblyProgress, 0, 1);
      const easedProgress = easeOutCubic(progress);

      // Mouse position in portrait coordinate space
      const localMouseX = (this.pointerX - centerX) / totalScale;
      const localMouseY = (this.pointerY - centerY) / totalScale;
      const mouseRadius = this.pointerRadius / totalScale;

      for (let i = 0; i < pCount; i++) {
        const p = this.particles[i];

        // Progressive radial formation from center out
        const localAssembly = clamp((easedProgress * 1.35 - (p.distFromCenter / 450) * 0.35) / 0.65, 0, 1);
        if (localAssembly <= 0.001) continue;

        const assembleEase = easeOutCubic(localAssembly);
        const invT = 1 - assembleEase;

        // Living micro-drift breathing (infinite organic stardust motion)
        const breatheX = Math.sin(elapsed * p.driftFreq + p.phase) * p.driftAmp * 0.75;
        const breatheY = Math.cos(elapsed * p.driftFreq * 0.88 + p.phase * 1.3) * p.driftAmp * 0.75;

        // Base assembled coordinate
        let px = p.tx + (p.sx - p.tx) * invT + breatheX;
        let py = p.ty + (p.sy - p.ty) * invT + breatheY;

        // Interactive cursor reaction (gentle magnetic repulsion & shimmer)
        let mouseGlowBoost = 0;
        if (this.pointerX > 0 && assembleEase > 0.8) {
          const mdx = px - localMouseX;
          const mdy = py - localMouseY;
          const mDist = Math.hypot(mdx, mdy);
          if (mDist < mouseRadius && mDist > 0.1) {
            const force = (1 - mDist / mouseRadius);
            const push = force * 16;
            px += (mdx / mDist) * push;
            py += (mdy / mDist) * push;
            mouseGlowBoost = force * 0.35;
          }
        }

        // Periodic shimmer wave across jewelry and highlights
        const shimmerPhase = (p.tx * 0.003 - p.ty * 0.004 + elapsed * 0.5) % 1.0;
        const shimmer = (shimmerPhase > 0 && shimmerPhase < 0.15) ? Math.sin(shimmerPhase / 0.15 * Math.PI) * 0.18 : 0;

        const r = p.radius * (0.35 + 0.65 * assembleEase) * (1 + mouseGlowBoost * 0.4 + shimmer * 0.2);
        if (r <= 0.2) continue;

        const effectiveAlpha = clamp(p.alpha * assembleEase + mouseGlowBoost + shimmer, 0.05, 1.0);

        const b = Math.min(BUCKETS - 1, Math.floor(effectiveAlpha * BUCKETS));
        const idx = this.bucketCounts[b];
        this.bucketX[b][idx] = px;
        this.bucketY[b][idx] = py;
        this.bucketR[b][idx] = r;
        this.bucketCounts[b] = idx + 1;

        if (glowIntensity > 0.04 && (p.isBright || mouseGlowBoost > 0.1) && assembleEase > 0.5) {
          const gi = this.glowCount;
          this.glowX[gi] = px;
          this.glowY[gi] = py;
          this.glowR[gi] = r;
          this.glowA[gi] = effectiveAlpha;
          this.glowCount = gi + 1;
        }
      }

      // Pass A: Soft optical glow around jewelry and bright face highlights
      if (this.glowCount > 0 && glowIntensity > 0.04) {
        const outerAlpha = clamp(0.065 * glowIntensity, 0, 0.25);
        const innerAlpha = clamp(0.13 * glowIntensity, 0, 0.38);

        ctx.fillStyle = `rgba(255, 255, 255, ${outerAlpha.toFixed(3)})`;
        ctx.beginPath();
        for (let i = 0; i < this.glowCount; i++) {
          const hr = this.glowR[i] * 2.4;
          const gx = this.glowX[i];
          const gy = this.glowY[i];
          ctx.moveTo(gx + hr, gy);
          ctx.arc(gx, gy, hr, 0, TAU);
        }
        ctx.fill();

        ctx.fillStyle = `rgba(255, 255, 255, ${innerAlpha.toFixed(3)})`;
        ctx.beginPath();
        for (let i = 0; i < this.glowCount; i++) {
          const hr = this.glowR[i] * 1.5;
          const gx = this.glowX[i];
          const gy = this.glowY[i];
          ctx.moveTo(gx + hr, gy);
          ctx.arc(gx, gy, hr, 0, TAU);
        }
        ctx.fill();
      }

      // Pass B: Crisp white/silver dots batched by brightness
      // Guaranteed clean spacing between dots so they never blend into white blobs
      for (let b = 0; b < BUCKETS; b++) {
        const count = this.bucketCounts[b];
        if (count === 0) continue;

        const level = (b + 0.6) / BUCKETS;
        // From secondary silvery dots (#d0d0d0) to pure white (#ffffff)
        const channel = Math.round(208 + (255 - 208) * level);
        const alpha = clamp(level * 0.94 + 0.06, 0.08, 1.0);

        ctx.fillStyle = `rgba(${channel}, ${channel}, ${channel}, ${alpha.toFixed(3)})`;
        ctx.beginPath();

        const xs = this.bucketX[b];
        const ys = this.bucketY[b];
        const rs = this.bucketR[b];

        for (let i = 0; i < count; i++) {
          const x = xs[i];
          const y = ys[i];
          const r = rs[i];
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, TAU);
        }
        ctx.fill();
      }

      ctx.restore();
    }

    // 3. Subtle atmospheric film grain
    this._renderFilmGrain(ctx, viewW, viewH);
  }

  _renderDust(ctx, viewW, viewH, elapsed) {
    const count = this.dust.length;
    ctx.save();
    for (let i = 0; i < count; i++) {
      const m = this.dust[i];
      const x = m.nx * viewW;
      const y = m.ny * viewH;
      const twinkle = 0.6 + 0.4 * Math.sin(elapsed * 1.2 + m.phase);
      const alpha = m.alpha * twinkle;
      if (alpha <= 0.015) continue;

      ctx.fillStyle = `rgba(240, 240, 240, ${clamp(alpha, 0, 0.5).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, m.radius, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderFilmGrain(ctx, viewW, viewH) {
    this.grainTick = (this.grainTick + 1) % 3;
    if (this.grainTick === 0) {
      this.grainOffsetX = Math.floor(Math.random() * 128);
      this.grainOffsetY = Math.floor(Math.random() * 128);
    }

    if (!this.grainPattern) {
      this.grainPattern = ctx.createPattern(this.grainCanvas, 'repeat');
    }
    if (!this.grainPattern) return;

    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.translate(this.grainOffsetX, this.grainOffsetY);
    ctx.fillStyle = this.grainPattern;
    ctx.fillRect(-this.grainOffsetX, -this.grainOffsetY, viewW, viewH);
    ctx.restore();
  }
}
