# MY DREAM AT 2 AM — Raindrop Dot Matrix Portrait Experience

A cinematic, full-screen interactive portrait experience. Thousands of luminous starlight raindrops cascade down from the night sky and condense into the dot-matrix portrait of Deepthi against a pure black canvas.

---

## Architecture & Codebase Overview

### 1. Web Application (React + Vite + Fullscreen Canvas/Video)
- **Zero Distractions**: All UI controls, title overlays, and border margins have been removed. The screen is 100% dedicated to edge-to-edge visuals.
- **Auto-Hiding Cursor**: The cursor automatically disappears after 1.5s of inactivity.
- **Cross-Device Responsiveness**: Configured with `object-fit: cover` and viewport units (`100vw`, `100dvh`), optimized with responsive media queries for mobile, tablet, and desktop aspect ratios.
- **Dev Server**:
  ```bash
  npm run dev
  ```
  Open `http://localhost:5173/` in your browser.
- **Controls & Gestures**:
  - `Click` anywhere: Toggle Play / Pause.
  - `Double-click` anywhere or press `F`: Toggle Fullscreen.
  - Press `Space`: Play / Pause.
  - Press `R`: Replay from the beginning.

---

### 2. Python Real-Time Animation (`run_animation.py`)
An interactive desktop app utilizing **OpenCV**, **NumPy**, and **SciPy**:
```bash
python run_animation.py
```
- **Physics**: Over 10,000 starlight raindrops falling with gravity acceleration, velocity streaks, impact bounce settling, and continuous shimmering stardust.
- **Interactive Mouse Repulsion**: Moving the mouse over the portrait creates magnetic deflection waves across the raindrops.
- **Shortcuts**:
  - `Space` / `R`: Re-trigger the raindrop fall from the sky.
  - `F`: Toggle full screen.
  - `Q` / `Esc`: Exit.

---

### 3. Video Renderer (`render_video.py`)
Renders broadcast-quality 1080p Full HD 60 FPS H.264 video (`dream_portrait_animation.mp4`) with sub-pixel anti-aliasing and optical bloom glow:
```bash
python render_video.py
```
Output video is automatically placed in `public/videos/dream_portrait_animation.mp4`.
