import React from 'react';
import { X, RotateCcw } from 'lucide-react';

const SLIDER_CONFIG = [
  { key: 'dotSize', label: 'Dot Size', min: 0.5, max: 2.4, step: 0.05, format: (v) => v.toFixed(2) },
  { key: 'dotSpacing', label: 'Dot Spacing', min: 4, max: 12, step: 0.5, format: (v) => `${v.toFixed(1)}px` },
  { key: 'contrast', label: 'Contrast', min: 0.6, max: 2.2, step: 0.04, format: (v) => v.toFixed(2) },
  { key: 'brightness', label: 'Brightness', min: -0.35, max: 0.35, step: 0.02, format: (v) => (v >= 0 ? `+${v.toFixed(2)}` : v.toFixed(2)) },
  { key: 'glowIntensity', label: 'Glow Intensity', min: 0, max: 2.0, step: 0.05, format: (v) => v.toFixed(2) },
  { key: 'zoomIntensity', label: 'Zoom Intensity', min: 1.0, max: 1.8, step: 0.02, format: (v) => `${v.toFixed(2)}x` },
  { key: 'particleDensity', label: 'Particle Density', min: 0.35, max: 1.0, step: 0.05, format: (v) => `${Math.round(v * 100)}%` }
];

export function SettingsPanel({ isOpen, settings, onChangeSetting, onResetDefaults, onClose }) {
  if (!isOpen) return null;

  return (
    <aside className="settings-panel" role="dialog" aria-label="Dot Matrix Settings">
      <div className="settings-header">
        <span className="settings-title">DOT MATRIX PARAMETERS</span>
        <div className="settings-header-actions">
          <button
            type="button"
            className="settings-icon-btn"
            onClick={onResetDefaults}
            title="Reset Defaults"
            aria-label="Reset settings to default"
          >
            <RotateCcw size={13} strokeWidth={1.6} />
          </button>
          <button
            type="button"
            className="settings-icon-btn"
            onClick={onClose}
            title="Close Settings"
            aria-label="Close settings"
          >
            <X size={15} strokeWidth={1.6} />
          </button>
        </div>
      </div>

      <div className="settings-list">
        <div className="setting-row">
          <div className="setting-meta">
            <span className="setting-label">Screen Framing</span>
            <span className="setting-value">
              {settings.screenFit === 'fill' ? 'Fill Screen' : settings.screenFit === 'fit' ? 'Fit Whole' : 'Cinematic'}
            </span>
          </div>
          <div className="framing-toggle-group">
            {[
              { id: 'auto', label: 'Cinematic' },
              { id: 'fill', label: 'Full Fill' },
              { id: 'fit', label: 'Fit Whole' }
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                className={`framing-btn ${(settings.screenFit || 'auto') === m.id ? 'active' : ''}`}
                onClick={() => onChangeSetting('screenFit', m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {SLIDER_CONFIG.map((item) => {
          const val = settings[item.key];
          return (
            <label key={item.key} className="setting-row">
              <div className="setting-meta">
                <span className="setting-label">{item.label}</span>
                <span className="setting-value">{item.format(val)}</span>
              </div>
              <input
                type="range"
                className="setting-slider"
                min={item.min}
                max={item.max}
                step={item.step}
                value={val}
                onChange={(e) => onChangeSetting(item.key, parseFloat(e.target.value))}
              />
            </label>
          );
        })}
      </div>
    </aside>
  );
}
