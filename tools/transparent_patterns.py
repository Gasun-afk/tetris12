from pathlib import Path
from PIL import Image

root = Path('assets')
for i in range(1, 5):
    src = root / f'pattern-{i}-source.png'
    out = root / f'pattern-{i}.png'
    image = Image.open(src).convert('RGBA')
    pixels = []
    for r, g, b, _ in image.getdata():
        luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
        darkness = max(0.0, 255.0 - luminance)
        alpha = 0 if darkness < 18 else min(255, int(darkness * 1.65))
        pixels.append((0, 0, 0, alpha))
    image.putdata(pixels)
    bbox = image.getchannel('A').getbbox()
    if bbox:
        image = image.crop(bbox)
    image.save(out, optimize=True)
    print(out, image.size)
