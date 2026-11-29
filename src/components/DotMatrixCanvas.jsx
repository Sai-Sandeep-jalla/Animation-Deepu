import React, { useEffect, useRef } from 'react';
import { ParticleSystem } from './ParticleSystem';
import { loadImage, processPortraitImage } from '../utils/imageProcessor';
import { generatePortraitParticles } from '../utils/particleGenerator';

/**
 * Clean, borderless HTML5 Canvas host for the isolated person dot-matrix portrait.
 * Renders ONLY the person in glowing, spaced stipple dots against pure black space.
 * No text overlays in the middle, no rectangular borders, no time limit.
 */
export function DotMatrixCanvas({
  imageSrc,
  settings,
  animStateRef,
  isPlaying,
  onImageLoaded,
  onImageError,
  onCanvasClick
}) {
  const canvasRef = useRef(null);
  const systemRef = useRef(null);
  const loadedImageRef = useRef(null);
  const processedRef = useRef(null);
  const settingsRef = useRef(settings);
  const isPlayingRef = useRef(isPlaying);
  const sizeRef = useRef({ width: window.innerWidth, height: window.innerHeight, dpr: 1 });

  settingsRef.current = settings;
  isPlayingRef.current = isPlaying;

  if (!systemRef.current) {
    systemRef.current = new ParticleSystem();
  }

  // Rebuild particle field from loaded image + settings
  const rebuildParticles = (img, activeSettings, forceReprocess = true) => {
    if (!img || !systemRef.current) return;

    if (forceReprocess || !processedRef.current) {
      processedRef.current = processPortraitImage(img, {
        maxDimension: 800,
        contrast: activeSettings.contrast,
        brightness: activeSettings.brightness
      });
    }

    const generated = generatePortraitParticles(processedRef.current, {
      dotSpacing: activeSettings.dotSpacing,
      dotSize: activeSettings.dotSize,
      density: activeSettings.particleDensity
    });

    systemRef.current.setPortraitData(generated);
  };

  // Load image with automatic fallback
  useEffect(() => {
    let cancelled = false;

    loadImage(imageSrc)
      .catch((err) => {
        // Fallback to person cutout variants
        const candidates = [
          '/images/Deepu7_person.webp',
          '/images/Deepu7.webp',
          '/images/deepthi.webp'
        ];
        const next = candidates.find((c) => c !== imageSrc);
        if (next) return loadImage(next);
        throw err;
      })
      .then((img) => {
        if (cancelled) return;
        loadedImageRef.current = img;
        processedRef.current = null;
        rebuildParticles(img, settingsRef.current, true);
        onImageLoaded?.();
      })
      .catch((err) => {
        if (cancelled) return;
        onImageError?.(err.message);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageSrc]);

  // Reprocess luminance when contrast/brightness change
  useEffect(() => {
    if (!loadedImageRef.current) return;
    processedRef.current = null;
    rebuildParticles(loadedImageRef.current, settings, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.contrast, settings.brightness]);

  // Regenerate particles when geometry changes
  useEffect(() => {
    if (!loadedImageRef.current) return;
    rebuildParticles(loadedImageRef.current, settings, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.dotSize, settings.dotSpacing, settings.particleDensity]);

  // Canvas resize, pointer tracking & continuous requestAnimationFrame loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });

    const updateCanvasSize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      sizeRef.current = { width, height, dpr };
    };

    updateCanvasSize();
    window.addEventListener('resize', updateCanvasSize);

    // Pointer interaction listeners
    const handlePointerMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      systemRef.current?.setPointer(x, y);
    };

    const handlePointerLeave = () => {
      systemRef.current?.setPointer(-9999, -9999);
    };

    const handleTouchMove = (e) => {
      if (e.touches && e.touches[0]) {
        const rect = canvas.getBoundingClientRect();
        const x = e.touches[0].clientX - rect.left;
        const y = e.touches[0].clientY - rect.top;
        systemRef.current?.setPointer(x, y);
      }
    };

    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseleave', handlePointerLeave);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handlePointerLeave);

    let rafId = 0;
    let lastNow = performance.now();
    let ambientClock = 0;

    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;

      if (isPlayingRef.current) {
        ambientClock += dt;
        systemRef.current.updateDust(dt);
      } else {
        ambientClock += dt * 0.1;
        systemRef.current.updateDust(dt * 0.1);
      }

      const state = animStateRef.current;
      const { width, height } = sizeRef.current;

      // Render the living person dot matrix continuously
      systemRef.current.render(
        ctx,
        width,
        height,
        state.assemblyProgress ?? 1.0,
        settingsRef.current,
        ambientClock
      );

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateCanvasSize);
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseleave', handlePointerLeave);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handlePointerLeave);
    };
  }, [animStateRef]);

  return (
    <canvas
      ref={canvasRef}
      className="dot-matrix-canvas"
      onClick={onCanvasClick}
      aria-label="Interactive person dot-matrix portrait"
    />
  );
}
