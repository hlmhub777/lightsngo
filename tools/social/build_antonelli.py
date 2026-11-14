import subprocess, numpy as np, os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps, ImageEnhance

FD = '/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf'
SRC = '/mnt/user-data/uploads/Downloads/'
OUT = '/mnt/user-data/outputs/LightsNGo_driver_antonelli/'
os.makedirs(OUT, exist_ok=True)
W, H, FPS = 1080, 1920, 30
RED = (230, 30, 40)

def F(s): return ImageFont.truetype(FD, s)

def wrap(d, text, font, maxw):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=font) <= maxw: cur = t
        else: lines.append(cur); cur = w
    lines.append(cur); return lines

def bg(name, mirror=False, grade=None, blur=0):
    im = Image.open(SRC + name).convert('RGB')
    if mirror: im = ImageOps.mirror(im)
    # cover 1080x1920 at 1.12 scale for Ken Burns headroom
    s = max(W * 1.12 / im.width, H * 1.12 / im.height)
    im = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
    if grade == 'cool':
        r, g, b = im.split(); b = b.point(lambda v: min(255, int(v * 1.08))); r = r.point(lambda v: int(v * 0.94)); im = Image.merge('RGB', (r, g, b))
    if grade == 'warm':
        r, g, b = im.split(); r = r.point(lambda v: min(255, int(v * 1.07))); b = b.point(lambda v: int(v * 0.92)); im = Image.merge('RGB', (r, g, b))
    im = ImageEnhance.Contrast(im).enhance(1.12)
    if blur: im = im.filter(ImageFilter.GaussianBlur(blur))
    return im

def overlay(tag, head, red_words, sub=None, src=None, tag_red=True, headsize=92, y0=520, dark=True, extra=None):
    L = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(L)
    if dark:
        # dark gradient band behind text area
        g = np.zeros((H, W, 4), np.uint8)
        for y in range(H):
            a = 0
            if 250 < y < 1400: a = 145
            elif 150 <= y <= 250: a = int(145 * (y - 150) / 100)
            elif 1400 <= y < 1560: a = int(145 * (1560 - y) / 160)
            g[y, :, 3] = a
        L = Image.alpha_composite(L, Image.fromarray(g, 'RGBA')); d = ImageDraw.Draw(L)
    y = y0
    if tag:
        ft = F(44); tw = d.textlength(tag, font=ft)
        d.rounded_rectangle(((W - tw) / 2 - 28, y - 10, (W + tw) / 2 + 28, y + 66), 14, fill=RED if tag_red else (255, 255, 255))
        d.text((W / 2, y + 28), tag, font=ft, fill='white' if tag_red else RED, anchor='mm')
        y += 120
    fh = F(headsize)
    for ln in wrap(d, head, fh, W - 160):
        # draw word by word to colour key words red
        words = ln.split(); tot = d.textlength(ln, font=fh); x = (W - tot) / 2
        for w in words:
            col = RED if w.strip('.,?!:"\'').upper() in red_words else 'white'
            d.text((x + 4, y + 4), w, font=fh, fill=(0, 0, 0, 200))
            d.text((x, y), w, font=fh, fill=col)
            x += d.textlength(w + ' ', font=fh)
        y += int(headsize * 1.18)
    if sub:
        y += 30; fs = F(50)
        for ln in wrap(d, sub, fs, W - 180):
            d.text((W / 2 + 3, y + 3), ln, font=fs, fill=(0, 0, 0, 200), anchor='ma')
            d.text((W / 2, y), ln, font=fs, fill=(235, 235, 235), anchor='ma'); y += 66
    if extra:
        for (txt, size, col, yy) in extra:
            fe = F(size)
            for ln in wrap(d, txt, fe, W - 160):
                d.text((W / 2 + 3, yy + 3), ln, font=fe, fill=(0, 0, 0, 200), anchor='ma')
                d.text((W / 2, yy), ln, font=fe, fill=col, anchor='ma'); yy += int(size * 1.25)
    if src:
        d.text((W / 2, 1560), 'Source: ' + src, font=F(34), fill=(210, 210, 210), anchor='ma')
    return L

SEARCH = "5 THINGS YOU DIDN'T KNOW ABOUT KIMI ANTONELLI"
segs = [
    # (bg, dur, overlay, zoom from, zoom to, pan)
    (bg('lng_radio1_A.png', mirror=True, grade='warm'), 1.3,
     overlay("F1'S YOUNGEST CHAMPION", 'HE WON MONZA FROM 19TH ON THE GRID', {'19TH', 'MONZA'}, sub='Italian GP 2026, at his home race', src='formula1.com', headsize=104, y0=430,
             extra=[("5 THINGS YOU DIDN'T KNOW ABOUT", 44, (255, 255, 255), 1170), ('KIMI ANTONELLI', 64, (255, 255, 255), 1230)]), 1.16, 1.03, (0.5, 0.5)),
    (bg('lng_senna_C.png', grade='warm'), 1.8,
     overlay('DID YOU KNOW?', 'HE ACTED IN AN ITALIAN RACING FILM AS A KID', {'FILM'}, sub='"Veloce come il vento" (Italian Race), 2016', src='GPFans'), 1.03, 1.07, (0.5, 0.45)),
    (bg('lng_senna_A.png', mirror=True, grade='cool'), 1.8,
     overlay('DID YOU KNOW?', '"KIMI" IS ONLY HIS MIDDLE NAME', {'MIDDLE'}, sub='Full name: Andrea Kimi Antonelli', src='Mercedes-AMG F1'), 1.07, 1.03, (0.45, 0.5)),
    (bg('lng_verst_A.png', grade='cool'), 1.8,
     overlay('DID YOU KNOW?', 'FIRST DRIVER EVER TO TURN HIS FIRST 3 POLES INTO 3 WINS', {'3', 'WINS'}, sub='China, Japan and Miami 2026', src='formula1.com', headsize=86), 1.03, 1.07, (0.55, 0.5)),
    (bg('lng_celeb_A.png', grade='warm'), 1.8,
     overlay('DID YOU KNOW?', 'HE CLINCHED THE TITLE FINISHING 3RD', {'3RD'}, sub='Mexico City 2026 - then Verstappen and Hamilton lifted him onto their shoulders', src='formula1.com'), 1.07, 1.03, (0.5, 0.5)),
    (bg('lng_celeb_C.png', mirror=True, blur=6), 1.6,
     overlay(None, 'WHICH ONE SURPRISED YOU MOST? 1-5', {'1-5'}, headsize=88, y0=520,
             extra=[('Tomorrow: 5 Las Vegas GP facts', 54, (255, 255, 255), 960), ('Follow @lightsngo.app', 58, RED, 1120)]), 1.04, 1.07, (0.5, 0.5)),
]

def ease(t): return 1 - (1 - t) ** 3

def frames():
    for si, (im, dur, ov, z0, z1, (px, py)) in enumerate(segs):
        n = int(round(dur * FPS))
        ovn = np.array(ov).astype(np.float32); a = ovn[:, :, 3:4] / 255.0; rgb = ovn[:, :, :3]
        for k in range(n):
            t = k / max(1, n - 1)
            z = z0 + (z1 - z0) * (ease(min(1, t * 2.5)) * 0.7 + 0.3 * t if si == 0 else t)
            cw, ch = W * 1.12 / z, H * 1.12 / z
            x0 = (im.width - cw) * px; y0 = (im.height - ch) * py
            fr = im.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + cw, y0 + ch))
            f = np.array(fr).astype(np.float32)
            f = f * (1 - a) + rgb * a
            yield f.astype(np.uint8)

def render(path, music):
    total = sum(s[1] for s in segs)
    cmd = ['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-']
    if music:
        cmd += ['-ss', '9.98', '-t', f'{total:.2f}', '-i', music,
                '-filter_complex', f'[1:a]afade=t=out:st={total-0.7:.2f}:d=0.7,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100[a]', '-map', '0:v', '-map', '[a]', '-c:a', 'aac', '-b:a', '160k']
    else:
        cmd += ['-f', 'lavfi', '-t', f'{total:.2f}', '-i', 'anullsrc=r=44100:cl=stereo', '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '160k']
    cmd += ['-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-shortest', path]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in frames(): p.stdin.write(f.tobytes())
    p.stdin.close(); p.wait()

if __name__ == '__main__':
    render(OUT + 'LightsNGo_driver_antonelli_REEL_music.mp4', '/mnt/user-data/uploads/Videos/LightsNGo_kit/music/phonk_drift.mp3')
    render(OUT + 'LightsNGo_driver_antonelli_REEL_silent.mp4', None)
    # carousel slides 1080x1350 (archive)
    for i, (im, dur, ov, *_r) in enumerate(segs):
        fr = im.resize((W, int(im.height * W / im.width)))
        c = Image.new('RGB', (W, H)); c.paste(fr, (0, (H - fr.height) // 2))
        c = Image.alpha_composite(c.convert('RGBA'), ov).convert('RGB')
        c.crop((0, 285, W, 285 + 1350)).save(OUT + f'slide{i+1:02d}.jpg', quality=90)
    # slide 7 = cover duplicate of hook
    Image.open(OUT + 'slide01.jpg').save(OUT + 'slide07.jpg', quality=90)
