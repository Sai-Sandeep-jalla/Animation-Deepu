"""
MY DREAM AT 2 AM — RAINDROP DOT MATRIX PORTRAIT EXPERIENCE
Real-Time Interactive Python Raindrop Animation (Full Screen Edition)
Physics: Thousands of luminous starlight droplets fall from the clouds,
cascading into the crisp, spaced portrait of Deepthi.
"""

import sys
import time
import math
import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

WINDOW_NAME = "MY DREAM AT 2 AM — Raindrop Portrait"
DEFAULT_IMAGE = "public/images/Deepu7_person.webp"
DEFAULT_FALLBACK = "public/images/Deepu7.webp"
DOT_SPACING = 8.0
MAX_RADIUS_RATIO = 0.35
BLOOM_STRENGTH = 0.55

class RaindropPortraitExperience:
    def __init__(self, image_path=DEFAULT_IMAGE, width=1920, height=1080):
        self.width = width
        self.height = height
        self.image_path = image_path
        self.is_fullscreen = False
        
        # Mouse state
        self.mouse_x = -9999
        self.mouse_y = -9999
        self.mouse_radius = 120.0
        
        # Load and sample portrait
        self.load_portrait()
        
        # Ambient falling rain streaks
        self.n_ambient = 160
        self.amb_x = np.random.uniform(0, self.width, self.n_ambient).astype(np.float32)
        self.amb_y = np.random.uniform(-self.height, self.height, self.n_ambient).astype(np.float32)
        self.amb_speed = np.random.uniform(18.0, 36.0, self.n_ambient).astype(np.float32)
        self.amb_length = np.random.uniform(14.0, 32.0, self.n_ambient).astype(np.float32)
        self.amb_alpha = np.random.uniform(0.08, 0.32, self.n_ambient).astype(np.float32)
        
        self.start_time = time.perf_counter()
        self.rain_start = time.perf_counter()
        self.running = True

    def load_portrait(self):
        try:
            img = Image.open(self.image_path).convert('RGBA')
        except Exception:
            img = Image.open(DEFAULT_FALLBACK).convert('RGBA')

        # Crop top 190px of empty space so her portrait fills the screen
        cropped = img.crop((0, 190, 1440, 1920))
        cw, ch = cropped.size
        aspect = cw / ch
        
        target_h = int(self.height * 1.04) # 1123px
        target_w = int(target_h * aspect) # 936px
        resized = cropped.resize((target_w, target_h), Image.Resampling.LANCZOS)
        
        arr = np.array(resized)
        alpha = arr[:, :, 3]
        rgb = arr[:, :, :3].astype(np.float32) / 255.0
        
        lum = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
        person_mask = alpha > 35
        
        blurred = gaussian_filter(lum, sigma=1.2)
        detail = lum - blurred
        enhanced = lum + detail * 0.82
        enhanced = (enhanced - 0.5) * 1.35 + 0.5
        enhanced = np.clip(enhanced, 0.05, 1.0)
        enhanced = np.power(enhanced, 0.94)
        enhanced[~person_mask] = 0.0
        
        step = DOT_SPACING
        max_r = step * MAX_RADIUS_RATIO
        offset_x = (self.width - target_w) // 2
        offset_y = (self.height - target_h) // 2
        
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
                        if 0 <= gx < self.width and 0 <= gy < self.height:
                            tx_list.append(gx)
                            ty_list.append(gy)
                            r_list.append(r)
                            b_list.append(brightness)
                            bright_list.append(l > 0.62)
                        
        self.n_dots = len(tx_list)
        self.tx = np.array(tx_list, dtype=np.float32)
        self.ty = np.array(ty_list, dtype=np.float32)
        self.radii = np.array(r_list, dtype=np.float32)
        self.brightness = np.array(b_list, dtype=np.uint8)
        self.is_bright = np.array(bright_list, dtype=bool)
        
        np.random.seed(42)
        self.sy = -np.random.uniform(60, 450, self.n_dots).astype(np.float32)
        wind_drift = np.random.uniform(15, 60, self.n_dots).astype(np.float32)
        self.sx = self.tx - wind_drift
        
        self.fall_duration = np.random.uniform(0.85, 1.25, self.n_dots).astype(np.float32)
        
        norm_y = (self.ty - np.min(self.ty)) / (np.max(self.ty) - np.min(self.ty))
        cluster_jitter = np.random.uniform(0.0, 1.1, self.n_dots)
        self.delays = (norm_y * 1.8 + cluster_jitter * 1.2).astype(np.float32)
        
        h1 = np.sin(self.tx * 12.9898 + self.ty * 78.233) * 43758.5453
        h1 = h1 - np.floor(h1)
        self.phase = (h1 * math.pi * 2.0).astype(np.float32)
        self.freq = (0.35 + h1 * 0.45).astype(np.float32)
        self.amp = (0.35 + (1.0 - h1) * 0.55).astype(np.float32)

    def trigger_rain(self):
        self.rain_start = time.perf_counter()

    def on_mouse(self, event, x, y, flags, param):
        self.mouse_x = float(x)
        self.mouse_y = float(y)
        if event == cv2.EVENT_LBUTTONDOWN:
            self.trigger_rain()

    def run(self):
        cv2.namedWindow(WINDOW_NAME, cv2.WINDOW_NORMAL)
        cv2.resizeWindow(WINDOW_NAME, min(1400, self.width), min(900, self.height))
        cv2.setMouseCallback(WINDOW_NAME, self.on_mouse)
        
        print("\n" + "=" * 60)
        print("MY DREAM AT 2 AM — Full Screen Raindrop Portrait")
        print("Controls:")
        print("  [Space] or [R] or Left-Click : Rain down drops again")
        print("  [F] : Toggle Fullscreen")
        print("  [Q] or [Esc] : Exit")
        print("=" * 60 + "\n")
        
        while self.running:
            now = time.perf_counter()
            elapsed = now - self.start_time
            rain_t = now - self.rain_start
            
            frame = np.zeros((self.height, self.width, 3), dtype=np.uint8)
            glow = np.zeros((self.height, self.width, 3), dtype=np.uint8)
            
            # Ambient falling rain
            self.amb_y += self.amb_speed
            self.amb_x += self.amb_speed * 0.06
            reset_mask = self.amb_y > self.height + 40
            self.amb_y[reset_mask] = -self.amb_length[reset_mask] - np.random.uniform(0, 50, np.sum(reset_mask))
            self.amb_x[reset_mask] = np.random.uniform(0, self.width, np.sum(reset_mask))
            
            for ax, ay, al, aa in zip(self.amb_x, self.amb_y, self.amb_length, self.amb_alpha):
                c = int(255 * aa)
                p1 = (int(ax - al * 0.06), int(ay - al))
                p2 = (int(ax), int(ay))
                cv2.line(frame, p1, p2, (c, c, c), 1, cv2.LINE_AA)
                
            p_t = rain_t - self.delays
            in_flight = (p_t > 0.0) & (p_t < self.fall_duration)
            has_landed = p_t >= self.fall_duration
            
            # Falling raindrops
            if np.any(in_flight):
                flight_prog = p_t[in_flight] / self.fall_duration[in_flight]
                fall_ease = np.power(flight_prog, 1.85)
                
                fx = self.sx[in_flight] + (self.tx[in_flight] - self.sx[in_flight]) * fall_ease
                fy = self.sy[in_flight] + (self.ty[in_flight] - self.sy[in_flight]) * fall_ease
                
                streak_len = np.clip(22.0 * (1.0 - flight_prog * 0.65), 5.0, 26.0)
                f_radii = self.radii[in_flight] * np.clip(0.4 + 0.6 * flight_prog, 0.4, 1.0)
                f_bright = (self.brightness[in_flight] * np.clip(0.5 + 0.5 * flight_prog, 0.5, 1.0)).astype(np.uint8)
                
                for d_x, d_y, s_len, d_r, d_b in zip(fx, fy, streak_len, f_radii, f_bright):
                    col = int(d_b)
                    p_tail = (int(d_x - s_len * 0.08), int(d_y - s_len))
                    p_head = (int(d_x), int(d_y))
                    cv2.line(frame, p_tail, p_head, (col, col, col), max(1, int(d_r * 0.75)), cv2.LINE_AA)
                    cv2.circle(frame, p_head, max(1, int(d_r)), (col, col, col), -1, cv2.LINE_AA)
                    
            # Landed raindrops
            if np.any(has_landed):
                l_pt = p_t[has_landed] - self.fall_duration[has_landed]
                settle_t = np.clip(l_pt / 0.35, 0.0, 1.0)
                settle_bounce = np.sin(settle_t * np.pi) * (1.0 - settle_t) * 2.8
                
                b_x = np.sin(elapsed * self.freq[has_landed] + self.phase[has_landed]) * self.amp[has_landed] * 0.75
                b_y = np.cos(elapsed * self.freq[has_landed] * 0.9 + self.phase[has_landed] * 1.3) * self.amp[has_landed] * 0.75
                
                lx = self.tx[has_landed] + b_x
                ly = self.ty[has_landed] + b_y - settle_bounce
                
                # Interactive mouse reaction
                if self.mouse_x > 0:
                    mdx = lx - self.mouse_x
                    mdy = ly - self.mouse_y
                    m_dist = np.hypot(mdx, mdy)
                    repel = (m_dist < self.mouse_radius) & (m_dist > 0.1)
                    if np.any(repel):
                        force = (1.0 - m_dist[repel] / self.mouse_radius)
                        push = force * 18.0
                        lx[repel] += (mdx[repel] / m_dist[repel]) * push
                        ly[repel] += (mdy[repel] / m_dist[repel]) * push
                
                lr = self.radii[has_landed]
                lb = self.brightness[has_landed]
                l_bright = self.is_bright[has_landed]
                
                ixs = np.clip(np.round(lx).astype(np.int32), 0, self.width - 1)
                iys = np.clip(np.round(ly).astype(np.int32), 0, self.height - 1)
                irs = np.maximum(1, np.round(lr).astype(np.int32))
                
                for d_x, d_y, d_r, d_b, is_br in zip(ixs, iys, irs, lb, l_bright):
                    col = int(d_b)
                    cv2.circle(frame, (int(d_x), int(d_y)), int(d_r), (col, col, col), -1, cv2.LINE_AA)
                    if is_br:
                        cv2.circle(glow, (int(d_x), int(d_y)), int(d_r * 2.2), (180, 180, 180), -1, cv2.LINE_AA)
                        
            if np.any(has_landed):
                glow = cv2.GaussianBlur(glow, (15, 15), 0)
                frame = cv2.addWeighted(frame, 1.0, glow, BLOOM_STRENGTH, 0)
                
            cv2.imshow(WINDOW_NAME, frame)
            
            key = cv2.waitKey(1) & 0xFF
            if key == 27 or key == ord('q'):
                self.running = False
            elif key == ord(' ') or key == ord('r'):
                self.trigger_rain()
            elif key == ord('f'):
                self.is_fullscreen = not self.is_fullscreen
                prop = cv2.WINDOW_FULLSCREEN if self.is_fullscreen else cv2.WINDOW_NORMAL
                cv2.setWindowProperty(WINDOW_NAME, cv2.WND_PROP_FULLSCREEN, prop)
                
        cv2.destroyAllWindows()

if __name__ == "__main__":
    app = RaindropPortraitExperience()
    app.run()
