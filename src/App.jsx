import React, { useCallback, useEffect, useRef, useState } from 'react';

const VIDEO_SRC = '/videos/dream_portrait_animation.mp4';

export default function App() {
  const rootRef = useRef(null);
  const videoRef = useRef(null);
  const [cursorHidden, setCursorHidden] = useState(false);
  const idleTimerRef = useRef(null);

  // Auto-hide cursor when mouse is idle so there are no distractions
  useEffect(() => {
    const onActivity = () => {
      setCursorHidden(false);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => {
        setCursorHidden(true);
      }, 1500);
    };

    window.addEventListener('mousemove', onActivity);
    window.addEventListener('touchstart', onActivity, { passive: true });
    window.addEventListener('keydown', onActivity);

    // Initial timeout
    idleTimerRef.current = setTimeout(() => {
      setCursorHidden(true);
    }, 2000);

    return () => {
      window.removeEventListener('mousemove', onActivity);
      window.removeEventListener('touchstart', onActivity);
      window.removeEventListener('keydown', onActivity);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, []);

  // Ensure video plays immediately on mount even if browser delayed autoplay
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  }, []);

  const handleTogglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await (rootRef.current || document.documentElement).requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen not supported or blocked
    }
  }, []);

  // Keyboard controls for convenience without any UI clutter
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        handleToggleFullscreen();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        if (videoRef.current) {
          videoRef.current.currentTime = 0;
          videoRef.current.play().catch(() => {});
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, handleToggleFullscreen]);

  return (
    <main
      ref={rootRef}
      className={`experience-root ${cursorHidden ? 'cursor-hidden' : ''}`}
      onClick={handleTogglePlay}
      onDoubleClick={handleToggleFullscreen}
    >
      <video
        ref={videoRef}
        src={VIDEO_SRC}
        className="portrait-video cover"
        autoPlay
        loop
        muted
        playsInline
        aria-label="Cinematic raindrop dot matrix portrait animation"
      />
    </main>
  );
}
