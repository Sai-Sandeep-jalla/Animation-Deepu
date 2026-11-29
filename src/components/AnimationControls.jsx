import React, { useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Upload,
  SlidersHorizontal,
  Undo2,
  Scan,
  EyeOff
} from 'lucide-react';

const SPEEDS = [
  { id: 'slow', label: 'Slow', short: '0.6x' },
  { id: 'normal', label: 'Normal', short: '1.0x' },
  { id: 'fast', label: 'Fast', short: '1.6x' }
];

export function AnimationControls({
  isPlaying,
  isComplete,
  currentScene,
  speedMode,
  screenFit = 'auto',
  isSoundOn,
  isFullscreen,
  isSettingsOpen,
  isCustomImage,
  progressFillRef,
  onTogglePlay,
  onReplay,
  onSpeedChange,
  onCycleScreenFit,
  onToggleSound,
  onToggleFullscreen,
  onToggleSettings,
  onToggleUi,
  onUploadFile,
  onResetDefaultImage,
  onSeekProgress
}) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
    }
    e.target.value = '';
  };

  const handleTrackClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeekProgress(ratio * 16);
  };

  const handleCycleSpeed = () => {
    const nextIdx = (SPEEDS.findIndex((s) => s.id === speedMode) + 1) % SPEEDS.length;
    onSpeedChange(SPEEDS[nextIdx].id);
  };

  const fitModeLabel =
    screenFit === 'fill' ? 'Screen: Full Fill' : screenFit === 'fit' ? 'Screen: Fit Whole' : 'Screen: Cinematic';

  return (
    <div className="controls-dock" role="region" aria-label="Playback controls">
      {/* Hairline progress scrubber */}
      <div
        className="timeline-track"
        onClick={handleTrackClick}
        role="slider"
        aria-label="Animation progress"
        aria-valuemin={1}
        aria-valuemax={5}
        aria-valuenow={currentScene}
        title="Click to seek timeline"
      >
        <div ref={progressFillRef} className="timeline-fill" />
      </div>

      <div className="controls-bar">
        {/* Left group: Playback */}
        <div className="controls-group">
          <button
            type="button"
            className="ctrl-btn"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
            title={isPlaying ? 'Pause (Space)' : isComplete ? 'Play again' : 'Play (Space)'}
          >
            {isPlaying ? <Pause size={15} strokeWidth={1.8} /> : <Play size={15} strokeWidth={1.8} />}
          </button>

          <button
            type="button"
            className="ctrl-btn"
            onClick={onReplay}
            aria-label="Replay animation"
            title="Replay (R)"
          >
            <RotateCcw size={14} strokeWidth={1.8} />
          </button>

          <span className="scene-indicator" aria-live="polite">
            0{currentScene}/05
          </span>
        </div>

        {/* Center group: Speed controls (Desktop full list, Mobile compact cycle) */}
        <div className="speed-group desktop-only" role="group" aria-label="Animation speed">
          {SPEEDS.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`speed-btn ${speedMode === s.id ? 'active' : ''}`}
              onClick={() => onSpeedChange(s.id)}
              aria-pressed={speedMode === s.id}
            >
              {s.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="speed-btn-mobile mobile-only"
          onClick={handleCycleSpeed}
          title="Animation Speed"
          aria-label={`Animation speed: ${speedMode}`}
        >
          {speedMode === 'slow' ? '0.6x' : speedMode === 'fast' ? '1.6x' : '1.0x'}
        </button>

        {/* Right group: Screen Fit, Sound, Upload, Settings, Fullscreen, Hide UI */}
        <div className="controls-group">
          {/* Screen Fit Mode Toggle */}
          <button
            type="button"
            className={`ctrl-btn ${screenFit !== 'auto' ? 'active' : ''}`}
            onClick={onCycleScreenFit}
            aria-label={fitModeLabel}
            title={fitModeLabel}
          >
            <Scan size={14} strokeWidth={1.8} />
          </button>

          <button
            type="button"
            className={`ctrl-btn ${isSoundOn ? 'active' : ''}`}
            onClick={onToggleSound}
            aria-label={isSoundOn ? 'Mute sound (M)' : 'Enable sound (M)'}
            title={isSoundOn ? 'Sound On' : 'Sound Off'}
          >
            {isSoundOn ? <Volume2 size={15} strokeWidth={1.8} /> : <VolumeX size={15} strokeWidth={1.8} />}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="visually-hidden"
            onChange={handleFileChange}
            aria-label="Upload portrait photograph"
          />

          <button
            type="button"
            className="ctrl-btn"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Upload another photograph"
            title="Upload Photo (JPG, PNG, WEBP)"
          >
            <Upload size={14} strokeWidth={1.8} />
          </button>

          {isCustomImage && (
            <button
              type="button"
              className="ctrl-btn"
              onClick={onResetDefaultImage}
              aria-label="Restore Deepthi portrait"
              title="Restore Default Portrait"
            >
              <Undo2 size={14} strokeWidth={1.8} />
            </button>
          )}

          <button
            type="button"
            className={`ctrl-btn ${isSettingsOpen ? 'active' : ''}`}
            onClick={onToggleSettings}
            aria-label="Toggle dot matrix settings"
            aria-expanded={isSettingsOpen}
            title="Dot Matrix Settings"
          >
            <SlidersHorizontal size={14} strokeWidth={1.8} />
          </button>

          <button
            type="button"
            className="ctrl-btn"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen (F)' : 'Enter fullscreen (F)'}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? (
              <Minimize2 size={14} strokeWidth={1.8} />
            ) : (
              <Maximize2 size={14} strokeWidth={1.8} />
            )}
          </button>

          <button
            type="button"
            className="ctrl-btn hide-ui-btn"
            onClick={onToggleUi}
            aria-label="Hide controls for pure full screen (H)"
            title="Hide UI (H)"
          >
            <EyeOff size={14} strokeWidth={1.8} />
          </button>
        </div>
      </div>
    </div>
  );
}
