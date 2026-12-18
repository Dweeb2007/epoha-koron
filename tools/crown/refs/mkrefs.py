# Собирает картинки-образцы для ChatGPT: ref_gates.png (два перевала + образец стиля) и ref_sites.png (площади + образец стиля)
from PIL import Image, ImageDraw, ImageFont
def font(sz):
    for p in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf','/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf']:
        try: return ImageFont.truetype(p, sz)
        except Exception: pass
    return ImageFont.load_default()
def badge(d, x, y, t):
    d.ellipse((x, y, x + 84, y + 84), fill=(20, 20, 24), outline=(255, 255, 255), width=5)
    f = font(56); w = d.textlength(t, font=f); d.text((x + 42 - w / 2, y + 10), t, fill=(255, 255, 255), font=f)
def R(n): return Image.open(f'/tmp/ref_{n}.png').convert('RGB')
MAG = (255, 0, 255)
# ---------- врата ----------
W, H = 2016, 1344
o = Image.new('RGB', (W, H), (40, 40, 44)); d = ImageDraw.Draw(o)
fr = R('front').resize((1344, 896), Image.LANCZOS); o.paste(fr, (0, 0))
sd = R('side').resize((672, 1344), Image.LANCZOS); o.paste(sd, (1344, 0))
st = R('st2').crop((250, 150, 922, 486)).resize((896, 448), Image.LANCZOS); o.paste(st, (0, 896))          # лес, горы, луг
brs = Image.open('/tmp/ref_br.png').convert('RGB'); o.paste(brs.crop((252, 84, 756, 588)).resize((448, 448), Image.LANCZOS), (896, 896))   # мост и река
k = 1344 / 1008
# стена поперёк перевала: в кадре front линия на 2 клетки ниже середины, длина 15 клеток
y = round((336 + 112) * k); x0 = round((504 - 7.5 * 56) * k); x1 = round((504 + 7.5 * 56) * k)
d.line((x0, y, x1, y), fill=(255, 255, 255), width=22); d.line((x0, y, x1, y), fill=MAG, width=14)
k2 = 672 / 560
x = 1344 + round(280 * k2); yc = (560 + 28) * k2; y0 = round(yc - 8 * 56 * k2); y1 = round(yc + 8 * 56 * k2)
d.line((x, y0, x, y1), fill=(255, 255, 255), width=22); d.line((x, y0, x, y1), fill=MAG, width=14)
d.line((1344, 0, 1344, H), fill=(255, 255, 255), width=6); d.line((0, 896, 1344, 896), fill=(255, 255, 255), width=6)
badge(d, 18, 18, '1'); badge(d, 1344 + 18, 18, '2'); badge(d, 18, 896 + 18, '3')
o.save('ref_gates.png'); print('gates', o.size)
# ---------- Трон и святилище ----------
o = Image.new('RGB', (W, H), (40, 40, 44)); d = ImageDraw.Draw(o)
o.paste(R('thr').resize((1344, 1344), Image.LANCZOS), (0, 0))
o.paste(R('gem').resize((672, 672), Image.LANCZOS), (1344, 0))
s3 = R('st2').crop((250, 0, 922, 400)); o.paste(s3, (1344, 672))
o.paste(brs.crop((168, 196, 840, 468)), (1344, 672 + 400))
d.line((1344, 0, 1344, H), fill=(255, 255, 255), width=6); d.line((1344, 672, W, 672), fill=(255, 255, 255), width=6)
badge(d, 18, 18, '1'); badge(d, 1344 + 18, 18, '2'); badge(d, 1344 + 18, 672 + 18, '3')
o.save('ref_sites.png'); print('sites', o.size)
for n in ['ref_gates', 'ref_sites']:
    im = Image.open(n + '.png'); im.resize((1008, 672), Image.LANCZOS).save(f'/tmp/{n}_small.png')
