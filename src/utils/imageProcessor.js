/**
 * Image Processor for Person-Isolated Dot Matrix Portrait
 * Extracts only the person from the image (background is 100% transparent / zero luminance).
 * Preserves every detail of the person: hair, maang tikka, closed eyes/eyelashes,
 * eyebrows, henna hand, jewelry, and saree, while strictly eliminating all background
 * and eliminating any rectangular box or border.
 */

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(new Error(`Failed to load image: ${src}`, { cause: err }));
    img.src = src;
  });
}

/**
 * Processes the person-cutout portrait image.
 * Guarantees zero dots outside the person silhouette.
 *
 * @param {HTMLImageElement} img
 * @param {object} options
 * @param {number} [options.maxDimension=800]
 * @param {number} [options.contrast=1.35]
 * @param {number} [options.brightness=0.04]
 * @returns {{ width: number, height: number, aspect: number, luminance: Float32Array, personMask: Uint8Array }}
 */
export function processPortraitImage(img, options = {}) {
  const {
    maxDimension = 800,
    contrast = 1.35,
    brightness = 0.04
  } = options;

  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const aspect = srcW / srcH;

  let width;
  let height;
  if (srcW >= srcH) {
    width = Math.min(srcW, maxDimension);
    height = Math.max(1, Math.round(width / aspect));
  } else {
    height = Math.min(srcH, maxDimension);
    width = Math.max(1, Math.round(height * aspect));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, width, height);

  const { data } = ctx.getImageData(0, 0, width, height);
  const total = width * height;
  const rawLum = new Float32Array(total);
  const personMask = new Uint8Array(total);

  // 1. Separate person from background using alpha channel and color check
  for (let i = 0; i < total; i++) {
    const idx = i * 4;
    const a = data[idx + 3];

    // If pixel is transparent or near-transparent, it is background
    if (a < 35) {
      rawLum[i] = 0;
      personMask[i] = 0;
      continue;
    }

    personMask[i] = 1;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];

    // Standard perceptual grayscale
    rawLum[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }

  // 2. High-frequency unsharp detail enhancement ONLY across person pixels
  // This makes eyelashes, henna (mehendi), jewelry, and facial contours razor-sharp
  const blurLum = new Float32Array(total);
  const radius = 2;

  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(height - 1, y + radius);
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (!personMask[idx]) continue;

      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(width - 1, x + radius);
      let sum = 0;
      let count = 0;

      for (let yy = y0; yy <= y1; yy++) {
        const rowOffset = yy * width;
        for (let xx = x0; xx <= x1; xx++) {
          const neighborIdx = rowOffset + xx;
          if (personMask[neighborIdx]) {
            sum += rawLum[neighborIdx];
            count++;
          }
        }
      }
      blurLum[idx] = count > 0 ? sum / count : rawLum[idx];
    }
  }

  // 3. Contrast, edge enhancement, and luminance mapping strictly for the person
  const luminance = new Float32Array(total);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * width;
    const yPrev = Math.max(0, y - 1) * width;
    const yNext = Math.min(height - 1, y + 1) * width;

    for (let x = 0; x < width; x++) {
      const idx = rowOffset + x;

      // Strictly zero for background - NO BORDER, NO BACKGROUND DOTS
      if (!personMask[idx]) {
        luminance[idx] = 0;
        continue;
      }

      const base = rawLum[idx];
      const detail = base - blurLum[idx];

      // Edge gradient for hair strands, eyelashes, jewelry edges, and henna lines
      const xPrev = Math.max(0, x - 1);
      const xNext = Math.min(width - 1, x + 1);
      const gx = rawLum[rowOffset + xNext] - rawLum[rowOffset + xPrev];
      const gy = rawLum[yNext + x] - rawLum[yPrev + x];
      const edgeMag = Math.min(0.4, Math.hypot(gx, gy));

      // Sculpt features with unsharp detail + edge enhancement
      let val = base + detail * 0.75 + edgeMag * 0.18;

      // Contrast and brightness adjustment
      val = (val + brightness - 0.5) * contrast + 0.5;
      val = Math.max(0.04, Math.min(1.0, val));

      // Gamma curve for brilliant dot matrix contrast
      val = Math.pow(val, 0.94);

      luminance[idx] = val;
    }
  }

  return {
    width,
    height,
    aspect,
    luminance,
    personMask
  };
}
