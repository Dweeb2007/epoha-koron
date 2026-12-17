# Текстуры земли: лист от ChatGPT (world_map_textures.png, 1536x1024, шесть квадратов 512x512: трава, лесная подстилка, камень / снег, песок, вода)
# -> docs/img/map/tx_<имя>.webp. Края каждой текстуры смешиваются с её же сдвинутой копией, чтобы плитка повторялась без швов.
import sys, numpy as np
from PIL import Image
src = sys.argv[1] if len(sys.argv) > 1 else 'world_map_textures.png'; out = sys.argv[2] if len(sys.argv) > 2 else '../../docs/img/map/'
a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
def tile_x(t, band=72):
    n = t.shape[1]; x = np.arange(n); d = np.minimum(x, n - 1 - x).astype(np.float32); w = np.clip(d / band, 0, 1); w = w * w * (3 - 2 * w)
    return t * w[None, :, None] + np.roll(t, n // 2, axis=1) * (1 - w)[None, :, None]
for i, nm in enumerate(['grass', 'forest', 'rock', 'snow', 'sand', 'water']):
    r, c = divmod(i, 3); t = a[r * 512:(r + 1) * 512, c * 512:(c + 1) * 512]
    t = np.asarray(Image.fromarray(t[3:-3, 3:-3].astype(np.uint8)).resize((512, 512), Image.LANCZOS)).astype(np.float32)   # по 3 px с краёв: на стыках квадратов бывает чужой цвет
    u = tile_x(t); u = np.transpose(tile_x(np.transpose(u, (1, 0, 2))), (1, 0, 2))
    Image.fromarray(np.clip(u, 0, 255).astype(np.uint8)).save(f'{out}tx_{nm}.webp', quality=86, method=6)
