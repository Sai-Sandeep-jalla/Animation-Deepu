import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

/**
 * Continuous Living Animation Hook
 * No time frame / no countdown limit:
 * Particles smoothly assemble from space into the person's portrait,
 * and then stay active and alive indefinitely in an ongoing ambient loop.
 */
export function useAnimation() {
  const animStateRef = useRef({
    assemblyProgress: 0,
    isPlaying: true
  });

  const tweenRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(true);

  const startAssembly = useCallback((duration = 2.4) => {
    if (tweenRef.current) {
      tweenRef.current.kill();
    }

    const s = animStateRef.current;
    s.assemblyProgress = 0;
    s.isPlaying = true;
    setIsPlaying(true);

    tweenRef.current = gsap.to(s, {
      assemblyProgress: 1.0,
      duration,
      ease: 'power3.out',
      onComplete: () => {
        // Keeps running continuously in living mode - NO TIME FRAME LIMIT
        s.assemblyProgress = 1.0;
      }
    });
  }, []);

  useEffect(() => {
    startAssembly(2.5);
    return () => {
      if (tweenRef.current) tweenRef.current.kill();
    };
  }, [startAssembly]);

  const togglePlay = useCallback(() => {
    const s = animStateRef.current;
    s.isPlaying = !s.isPlaying;
    setIsPlaying(s.isPlaying);
    if (tweenRef.current) {
      if (s.isPlaying) tweenRef.current.play();
      else tweenRef.current.pause();
    }
  }, []);

  const reassemble = useCallback(() => {
    startAssembly(2.2);
  }, [startAssembly]);

  return {
    animStateRef,
    isPlaying,
    togglePlay,
    reassemble
  };
}
