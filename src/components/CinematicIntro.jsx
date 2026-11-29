import React from 'react';

/**
 * Renders the Scene 1 title/subtitle and Scene 5 closing caption.
 * Opacity and transform are updated directly via DOM refs from the rAF loop
 * for zero-re-render 60 FPS transitions.
 */
export function CinematicIntro({ titleRef, subtitleRef, captionRef }) {
  return (
    <div className="cinematic-overlays" aria-hidden="true">
      {/* Scene 1: Title & Quote */}
      <div className="intro-stage">
        <h1 ref={titleRef} className="intro-title">
          MY DREAM AT 2 AM
        </h1>
        <p ref={subtitleRef} className="intro-subtitle">
          &ldquo;Some moments are too beautiful to remain ordinary.&rdquo;
        </p>
      </div>

      {/* Scene 5: Closing Caption */}
      <div className="closing-stage">
        <p ref={captionRef} className="closing-caption">
          &ldquo;Made of a thousand little moments.&rdquo;
        </p>
      </div>
    </div>
  );
}
