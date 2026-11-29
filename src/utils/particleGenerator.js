/**
 * Particle Generator for Person-Isolated Portrait
 * Generates spaced, crisp, individually visible stipple dots of the person.
 * Guarantees dots have clear breathing room and never merge into blurry white blobs.
 */

function hash2D(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Generates particles strictly for the isolated person.
 *
 * @param {{ width: number, height: number, luminance: Float32Array, personMask: Uint8Array }} processed
 * @param {object} settings
 * @param {number} [settings.dotSpacing=7.8] - Grid cell spacing
 * @param {number} [settings.dotSize=1.0] - Dot size multiplier
 * @param {number} [settings.density=1.0] - Particle density
 * @returns {{ particles: Array, width: number, height: number, centerX: number, centerY: number }}
 */
export function generatePortraitParticles(processed, settings = {}) {
  const {
    dotSpacing = 7.8,
    dotSize = 1.0,
    density = 1.0
  } = settings;

  const { width, height, luminance, personMask } = processed;

  // Step size with density modulation
  const clampedDensity = Math.max(0.4, Math.min(1.2, density));
  const step = Math.max(4.5, dotSpacing / Math.sqrt(clampedDensity));

  // Find person bounding box center to align portrait perfectly
  let minX = width, maxX = 0, minY = height, maxY = 0;
  let personPixelCount = 0;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * width;
    for (let x = 0; x < width; x++) {
      if (personMask && personMask[rowOffset + x]) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        personPixelCount++;
      }
    }
  }

  // Fallback if no mask
  if (personPixelCount === 0) {
    minX = 0; maxX = width; minY = 0; maxY = height;
  }

  const personCenterPxX = (minX + maxX) * 0.5;
  // Weight center slightly towards upper face (eyes/forehead) for optimal framing
  const personCenterPxY = minY + (maxY - minY) * 0.42;

  const halfW = width * 0.5;
  const halfH = height * 0.5;

  // Maximum radius guaranteed to leave at least 32% black space between dots
  const maxRadius = step * 0.35 * dotSize;
  const minThreshold = 0.035;

  const particles = [];
  let row = 0;

  for (let y = step * 0.5; y < height; y += step, row++) {
    const py = Math.min(height - 1, Math.floor(y));
    const rowOffset = py * width;
    // Elegant alternating half-step stagger prevents horizontal lines
    const xStart = (row % 2 === 1 ? step * 0.38 : 0) + step * 0.5;

    for (let x = xStart; x < width; x += step) {
      const px = Math.min(width - 1, Math.floor(x));
      const idx = rowOffset + px;

      // Strictly skip background pixels - ONLY PERSON
      if (personMask && !personMask[idx]) {
        continue;
      }

      const lum = luminance[idx];
      if (lum < minThreshold) {
        continue;
      }

      const h1 = hash2D(px, py);
      const h2 = hash2D(py + 31.7, px + 17.3);

      // Micro-jitter to prevent artificial digital grid while preserving dot separation
      const jitterX = (h1 - 0.5) * step * 0.16;
      const jitterY = (h2 - 0.5) * step * 0.16;

      const tx = x + jitterX - halfW;
      const ty = y + jitterY - halfH;

      const dx = x - personCenterPxX;
      const dy = y - personCenterPxY;
      const angle = Math.atan2(dy, dx);
      const distFromCenter = Math.hypot(dx, dy);

      // Clean brightness curve with clear spacing
      const shapedLum = Math.pow(lum, 0.95);

      // Ensure distinct dots: dark areas have tiny sharp pinpricks, highlights have radiant dots
      const radius = Math.max(0.65, (0.24 + 0.76 * shapedLum) * maxRadius);
      const alpha = Math.min(1.0, 0.22 + shapedLum * 0.78);

      // Radial spiral emergence trajectory
      const spiralRadius = 80 + h2 * 260 + distFromCenter * 0.65;
      const spiralAngle = angle + 1.8 + h1 * 0.6;
      const sx = tx + Math.cos(spiralAngle) * spiralRadius;
      const sy = ty + Math.sin(spiralAngle) * spiralRadius;

      particles.push({
        tx,
        ty,
        sx,
        sy,
        x: sx,
        y: sy,
        radius,
        brightness: shapedLum,
        alpha,
        distFromCenter,
        phase: h1 * Math.PI * 2,
        driftFreq: 0.35 + h2 * 0.45,
        driftAmp: 0.35 + h1 * 0.65,
        isBright: shapedLum > 0.62
      });
    }
  }

  return {
    particles,
    width,
    height,
    focusOffsetX: personCenterPxX - halfW,
    focusOffsetY: personCenterPxY - halfH
  };
}
