import json
import os
import subprocess
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

FFMPEG = r"C:\Users\alexb\AppData\Local\Programs\Python\Python312\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win-x86_64-v9.0.2.exe"
BASE = Path(r"C:\Users\alexb\Documents\aula-ia\power_site")
VID1 = BASE / "WhatsApp Video 2026-12-27 at 14.56.03.mp4"
VID2 = BASE / "WhatsApp Video 2026-12-27 at 14.57.23.mp4"

SITE = BASE / "site"
DESK_DIR = SITE / "assets" / "frames" / "desktop"
MOB_DIR = SITE / "assets" / "frames" / "mobile"
IMG_DIR = SITE / "assets" / "img"
TMP_DIR = BASE / "fonte" / "tmp_frames"

for d in (DESK_DIR, MOB_DIR, IMG_DIR, TMP_DIR):
    d.mkdir(parents=True, exist_ok=True)

# Clean old frames if any
for d in (DESK_DIR, MOB_DIR, TMP_DIR):
    for f in d.glob("*"):
        if f.is_file():
            f.unlink()

# Extract 140 frames from 20.30s video -> fps = 140 / 20.30 ≈ 6.9
TOTAL = 140
DURATION = 20.30
fps = TOTAL / DURATION

print(f"Extracting {TOTAL} frames at {fps:.3f} fps...")
subprocess.run([
    FFMPEG, "-y", "-i", str(VID1),
    "-vf", f"fps={fps:.4f}",
    "-frames:v", str(TOTAL),
    "-q:v", "2",
    str(TMP_DIR / "f_%04d.png")
], check=True)

files = sorted(TMP_DIR.glob("f_*.png"))
actual_total = len(files)
print(f"Extracted {actual_total} raw frames.")

# Build desktop (1280x720 with dark moody atmospheric background) and mobile (478x850) WebP frames
for idx, fp in enumerate(files, start=1):
    im = Image.open(fp).convert("RGB")
    # Slight cinematic contrast + crispness
    im_clean = ImageEnhance.Contrast(im).enhance(1.08)
    im_clean = ImageEnhance.Color(im_clean).enhance(0.92)

    # Mobile WebP (native vertical 9:16)
    im_clean.save(MOB_DIR / f"f_{idx:04d}.webp", "WEBP", quality=76, method=4)

    # Desktop 1280x720 composition: heavily darkened blurred bg + sharp centered vertical subject
    bg = im_clean.resize((1280, 720), Image.Resampling.LANCZOS)
    bg = bg.filter(ImageFilter.GaussianBlur(radius=38))
    bg = ImageEnhance.Brightness(bg).enhance(0.28)
    # Darken edges into #0a0a0a
    canvas = Image.new("RGB", (1280, 720), (10, 10, 10))
    canvas.paste(bg, (0, 0))

    # Resize vertical video to fit height 720 nicely
    vh = 720
    vw = int(im_clean.width * (vh / im_clean.height))
    fg = im_clean.resize((vw, vh), Image.Resampling.LANCZOS)

    # Feather left and right edges of fg smoothly into the blurred dark bg
    mask = Image.new("L", (vw, vh), 255)
    feather = 54
    px = mask.load()
    for x in range(feather):
        a = int(255 * (x / feather) ** 1.4)
        for y in range(vh):
            px[x, y] = a
            px[vw - 1 - x, y] = a

    canvas.paste(fg, ((1280 - vw) // 2, 0), mask)
    canvas.save(DESK_DIR / f"f_{idx:04d}.webp", "WEBP", quality=76, method=4)

frames_meta = {
    "total": actual_total,
    "desktop": "assets/frames/desktop/f_{n}.webp",
    "mobile": "assets/frames/mobile/f_{n}.webp"
}
(SITE / "assets" / "frames" / "frames.json").write_text(json.dumps(frames_meta, indent=2), encoding="utf-8")

# Extract curated section stills from both videos
stills_spec = [
    (VID1, "00:00:00.50", "sobre.webp"),
    (VID1, "00:00:06.20", "metodologia.webp"),
    (VID2, "00:00:06.50", "modalidades.webp"),
    (VID1, "00:00:12.00", "estrutura.webp"),
    (VID1, "00:00:17.50", "contato.webp"),
]

for vid, ts, out_name in stills_spec:
    tmp_png = TMP_DIR / (out_name + ".png")
    res = subprocess.run([
        FFMPEG, "-y", "-ss", ts, "-i", str(vid),
        "-frames:v", "1", "-q:v", "2", str(tmp_png)
    ], capture_output=True)
    if res.returncode == 0 and tmp_png.exists():
        im = Image.open(tmp_png).convert("RGB")
        # Crop / resize to moody 900px-wide webp suited for dark background blending
        target_w = 900
        target_h = int(im.height * (target_w / im.width))
        im = im.resize((target_w, target_h), Image.Resampling.LANCZOS)
        im = ImageEnhance.Contrast(im).enhance(1.18)
        im = ImageEnhance.Brightness(im).enhance(0.86)
        im = ImageEnhance.Color(im).enhance(0.82)
        im.save(IMG_DIR / out_name, "WEBP", quality=82, method=4)
        print(f"Saved section image: {out_name}")
    else:
        print(f"Warning: could not extract {out_name} at {ts}")

# Cleanup temp raw frames
for f in TMP_DIR.glob("*"):
    if f.is_file():
        f.unlink()

print("DONE! Total frames:", actual_total)
