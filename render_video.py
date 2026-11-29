"""
MY DREAM AT 2 AM — RAINDROP DOT MATRIX PORTRAIT
Video Renderer (60 FPS, 1080p Full HD, H.264 MP4)
Full Screen Cinema Edition: The portrait fills the entire screen,
with thousands of luminous starlight raindrops cascading down from the sky.
"""

import sys
import time
import math
import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
import imageio

OUTPUT_PATH = "dream_portrait_animation.mp4"
INPUT_IMAGE = "public/images/Deepu7_person.webp"
WIDTH = 1920
HEIGHT = 1080
FPS = 60
DURATION_SEC = 12.5
TOTAL_FRAMES = int(FPS * DURATION_SEC)
DOT_SPACING = 8.0
MAX_RADIUS_RATIO = 0.35

def render_rain_animation():
    print(f"Loading portrait: {INPUT_IMAGE}...")
    try:
        img = Image.open(INPUT_IMAGE).convert('RGBA')
    except Exception:
        img = Image.open("public/images/Deepu7.webp").convert('RGBA')

    # Crop the 190px empty space above hair so the person fills the full screen height
    cropped = img.crop((0, 190, 1440, 1920))
    cw, ch = cropped.size
    aspect = cw / ch
    
    # Scale to fill 100% of the screen height
    target_h = int(HEIGHT * 1.04) # 1123px
    target_w = int(target_h * aspect) # 936px
    resized = cropped.resize((target_w, target_h), Image.Resampling.LANCZOS)
    
    arr = np.array(resized)
    alpha = arr[:, :, 3]
    rgb = arr[:, :, :3].astype(np.float32) / 255.0
    
    # Perceptual luminance & person mask
    lum = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
    person_mask = alpha > 35
    
    # High-frequency detail boost for lashes, henna, jewelry
    blurred = gaussian_filter(lum, sigma=1.2)
    detail = lum - blurred
    enhanced = lum + detail * 0.82
    enhanced = (enhanced - 0.5) * 1.35 + 0.5
    enhanced = np.clip(enhanced, 0.05, 1.0)
    enhanced = np.power(enhanced, 0.94)
    enhanced[~person_mask] = 0.0
    
    # Grid sampling
    step = DOT_SPACING
    max_r = step * MAX_RADIUS_RATIO
    offset_x = (WIDTH - target_w) // 2
    offset_y = (HEIGHT - target_h) // 2
    
    tx_list, ty_list, r_list, b_list, bright_list = [], [], [], [], []
    row = 0
    for y in np.arange(step * 0.5, target_h, step):
        py = int(y)
        x_start = (step * 0.38 if row % 2 == 1 else 0) + step * 0.5
        row += 1
        for x in np.arange(x_start, target_w, step):
            px = int(x)
            if person_mask[py, px]:
                l = enhanced[py, px]
                if l > 0.035:
                    r = max(0.65, (0.22 + 0.78 * l) * max_r)
                    brightness = int(min(255, 195 + 60 * l))
                    gx = offset_x + px
                    gy = offset_y + py
                    if 0 <= gx < WIDTH and 0 <= gy < HEIGHT:
                        tx_list.append(gx)
                        ty_list.append(gy)
                        r_list.append(r)
                        b_list.append(brightness)
                        bright_list.append(l > 0.62)
                    
    n_dots = len(tx_list)
    tx = np.array(tx_list, dtype=np.float32)
    ty = np.array(ty_list, dtype=np.float32)
    radii = np.array(r_list, dtype=np.float32)
    brightness = np.array(b_list, dtype=np.uint8)
    is_bright = np.array(bright_list, dtype=bool)
    
    # Raindrop physics parameters
    np.random.seed(42)
    sy = -np.random.uniform(60, 450, n_dots).astype(np.float32)
    wind_drift = np.random.uniform(15, 60, n_dots).astype(np.float32)
    sx = tx - wind_drift
    
    fall_duration = np.random.uniform(0.85, 1.25, n_dots).astype(np.float32)
    
    norm_y = (ty - np.min(ty)) / (np.max(ty) - np.min(ty))
    cluster_jitter = np.random.uniform(0.0, 1.1, n_dots)
    delays = (norm_y * 1.8 + cluster_jitter * 1.2).astype(np.float32)
    
    # Stardust breathing parameters once landed
    h1 = np.sin(tx * 12.9898 + ty * 78.233) * 43758.5453
    h1 = h1 - np.floor(h1)
    phase = (h1 * math.pi * 2.0).astype(np.float32)
    freq = (0.35 + h1 * 0.45).astype(np.float32)
    amp = (0.35 + (1.0 - h1) * 0.55).astype(np.float32)
    
    # Ambient falling rain across the entire screen
    n_ambient = 160
    amb_x = np.random.uniform(0, WIDTH, n_ambient).astype(np.float32)
    amb_y = np.random.uniform(-HEIGHT, HEIGHT, n_ambient).astype(np.float32)
    amb_speed = np.random.uniform(18.0, 36.0, n_ambient).astype(np.float32)
    amb_length = np.random.uniform(14.0, 32.0, n_ambient).astype(np.float32)
    amb_alpha = np.random.uniform(0.08, 0.32, n_ambient).astype(np.float32)
    
    cx = WIDTH * 0.5
    cy = HEIGHT * 0.5
    face_focus_x = cx
    face_focus_y = cy - 70.0
    
    print(f"Total raindrop dots: {n_dots}. Rendering {TOTAL_FRAMES} frames ({DURATION_SEC}s @ {FPS} FPS)...")
    
    writer = imageio.get_writer(
        OUTPUT_PATH,
        fps=FPS,
        codec='libx264',
        quality=9,
        pixelformat='yuv420p',
        macro_block_size=None
    )
    
    t0 = time.time()
    
    for f in range(TOTAL_FRAMES):
        t = f / FPS
        
        # Smooth camera breathing & gentle zoom (6.2s to 10.5s)
        zoom_t = 0.0
        if t > 6.2:
            zoom_prog = min(1.0, (t - 6.2) / 3.8)
            zoom_t = zoom_prog * zoom_prog * (3.0 - 2.0 * zoom_prog)
            
        zoom_factor = 1.0 + zoom_t * 0.22
        pan_shift_x = -(face_focus_x - cx) * zoom_t * 0.4
        pan_shift_y = -(face_focus_y - cy) * zoom_t * 0.4
        
        frame = np.zeros((HEIGHT, WIDTH, 3), dtype=np.uint8)
        glow = np.zeros((HEIGHT, WIDTH, 3), dtype=np.uint8)
        
        # Update and draw ambient rain
        amb_y += amb_speed
        amb_x += amb_speed * 0.06
        reset_mask = amb_y > HEIGHT + 40
        amb_y[reset_mask] = -amb_length[reset_mask] - np.random.uniform(0, 50, np.sum(reset_mask))
        amb_x[reset_mask] = np.random.uniform(0, WIDTH, np.sum(reset_mask))
        
        for ax, ay, al, aa in zip(amb_x, amb_y, amb_length, amb_alpha):
            c = int(255 * aa)
            p1 = (int(ax - al * 0.06), int(ay - al))
            p2 = (int(ax), int(ay))
            cv2.line(frame, p1, p2, (c, c, c), 1, cv2.LINE_AA)
            
        # Compute raindrop positions
        p_t = t - delays
        in_flight = (p_t > 0.0) & (p_t < fall_duration)
        has_landed = p_t >= fall_duration
        
        # 1. Drops in flight: falling streaks
        if np.any(in_flight):
            flight_prog = p_t[in_flight] / fall_duration[in_flight]
            fall_ease = np.power(flight_prog, 1.85)
            
            fx = sx[in_flight] + (tx[in_flight] - sx[in_flight]) * fall_ease
            fy = sy[in_flight] + (ty[in_flight] - sy[in_flight]) * fall_ease
            
            fx = cx + (fx - cx) * zoom_factor + pan_shift_x
            fy = cy + (fy - cy) * zoom_factor + pan_shift_y
            
            streak_len = np.clip(22.0 * (1.0 - flight_prog * 0.65), 5.0, 26.0)
            f_radii = radii[in_flight] * np.clip(0.4 + 0.6 * flight_prog, 0.4, 1.0) * zoom_factor
            f_bright = (brightness[in_flight] * np.clip(0.5 + 0.5 * flight_prog, 0.5, 1.0)).astype(np.uint8)
            
            for d_x, d_y, s_len, d_r, d_b in zip(fx, fy, streak_len, f_radii, f_bright):
                col = int(d_b)
                p_tail = (int(d_x - s_len * 0.08), int(d_y - s_len))
                p_head = (int(d_x), int(d_y))
                cv2.line(frame, p_tail, p_head, (col, col, col), max(1, int(d_r * 0.75)), cv2.LINE_AA)
                cv2.circle(frame, p_head, max(1, int(d_r)), (col, col, col), -1, cv2.LINE_AA)
                
        # 2. Landed raindrops: glowing crystalline matrix
        if np.any(has_landed):
            l_pt = p_t[has_landed] - fall_duration[has_landed]
            settle_t = np.clip(l_pt / 0.35, 0.0, 1.0)
            settle_bounce = np.sin(settle_t * np.pi) * (1.0 - settle_t) * 2.8
            
            b_x = np.sin(t * freq[has_landed] + phase[has_landed]) * amp[has_landed] * 0.75
            b_y = np.cos(t * freq[has_landed] * 0.9 + phase[has_landed] * 1.3) * amp[has_landed] * 0.75
            
            lx = tx[has_landed] + b_x
            ly = ty[has_landed] + b_y - settle_bounce
            
            lx = cx + (lx - cx) * zoom_factor + pan_shift_x
            ly = cy + (ly - cy) * zoom_factor + pan_shift_y
            
            lr = radii[has_landed] * zoom_factor
            lb = brightness[has_landed]
            l_bright = is_bright[has_landed]
            
            ixs = np.clip(np.round(lx).astype(np.int32), 0, WIDTH - 1)
            iys = np.clip(np.round(ly).astype(np.int32), 0, HEIGHT - 1)
            irs = np.maximum(1, np.round(lr).astype(np.int32))
            
            for d_x, d_y, d_r, d_b, is_br in zip(ixs, iys, irs, lb, l_bright):
                col = int(d_b)
                cv2.circle(frame, (int(d_x), int(d_y)), int(d_r), (col, col, col), -1, cv2.LINE_AA)
                if is_br:
                    cv2.circle(glow, (int(d_x), int(d_y)), int(d_r * 2.2), (180, 180, 180), -1, cv2.LINE_AA)
                    
        # Optical bloom pass for glistening raindrops on jewelry and highlights
        if np.any(has_landed):
            glow = cv2.GaussianBlur(glow, (15, 15), 0)
            frame = cv2.addWeighted(frame, 1.0, glow, 0.55, 0)
            
        frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        writer.append_data(frame_rgb)
        
        if (f + 1) % 75 == 0 or f == TOTAL_FRAMES - 1:
            fps_actual = (f + 1) / (time.time() - t0)
            pct = int((f + 1) / TOTAL_FRAMES * 100)
            print(f"Rendered: {f + 1}/{TOTAL_FRAMES} frames ({pct}%) [{fps_actual:.1f} FPS]...")
            
    writer.close()
    print(f"\n[DONE] Successfully rendered Full-Screen Rain Drop video to {OUTPUT_PATH}")

if __name__ == "__main__":
    render_rain_animation()
