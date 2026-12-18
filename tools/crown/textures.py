# Текстуры земли: лист от ChatGPT (1536x1024, шесть квадратов 512x512: трава, лесная подстилка, камень / снег, песок, вода)
# -> docs/img/map/tx_<имя>.webp. Края каждой текстуры смешиваются с её же сдвинутой копией, чтобы плитка повторялась без швов.
# С 18.12.2026 лист world_map_textures2.png — в стиле наших героев (до этого world_map_textures.png, «рисованные»).
# На новой траве нарисованы крупные кустики: при повторе плитки они вставали бы ровной сеткой, как обои. Поэтому кустики
# с травы убираются (остаётся ровная трава с мягкими пятнами) и сохраняются отдельными картинками tuft0..2.webp —
# игра рассыпает их по лугам случайно.
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
src = sys.argv[1] if len(sys.argv) > 1 else 'world_map_textures.png'; out = sys.argv[2] if len(sys.argv) > 2 else '../../docs/img/map/'
a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
def tile_x(t, band=72):
    n = t.shape[1]; x = np.arange(n); d = np.minimum(x, n - 1 - x).astype(np.float32); w = np.clip(d / band, 0, 1); w = w * w * (3 - 2 * w)
    return t * w[None, :, None] + np.roll(t, n // 2, axis=1) * (1 - w)[None, :, None]
for i, nm in enumerate(['grass', 'forest', 'rock', 'snow', 'sand', 'water']):
    r, c = divmod(i, 3); t = a[r * 512:(r + 1) * 512, c * 512:(c + 1) * 512]
    t = np.asarray(Image.fromarray(t[3:-3, 3:-3].astype(np.uint8)).resize((512, 512), Image.LANCZOS)).astype(np.float32)   # по 3 px с краёв: на стыках квадратов бывает чужой цвет
    if nm == 'grass':
        med = np.stack([ndi.median_filter(t[..., k], size=41, mode='wrap') for k in range(3)], -1); d = np.abs(t - med).max(-1)
        m = ndi.binary_dilation(ndi.binary_opening(d > 22, iterations=1), iterations=5); lab, n = ndi.label(m)
        tufts = sorted(ndi.find_objects(lab), key=lambda q: -(q[0].stop - q[0].start) * (q[1].stop - q[1].start))[:3]
        for j, q in enumerate(tufts):
            al = np.clip((d[q] - 5) / 13, 0, 1) * (lab[q] > 0); al = ndi.gaussian_filter(al, .7)
            Image.fromarray(np.dstack([t[q], al * 255]).astype(np.uint8), 'RGBA').save(f'{out}tuft{j}.webp', quality=90, method=6); print('tuft', j, t[q].shape[:2])
        t = med
    u = tile_x(t); u = np.transpose(tile_x(np.transpose(u, (1, 0, 2))), (1, 0, 2))
    Image.fromarray(np.clip(u, 0, 255).astype(np.uint8)).save(f'{out}tx_{nm}.webp', quality=86, method=6)
