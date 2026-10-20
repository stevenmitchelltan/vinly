"""Regenerate the static social preview with Pillow and local Noto/DejaVu fonts."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

SCALE = 3
canvas = Image.new('RGB', (1200*SCALE, 630*SCALE), '#faf7f2')
draw = ImageDraw.Draw(canvas)
def box(coords, fill, radius=0):
    coords = tuple(round(n*SCALE) for n in coords)
    if radius:
        draw.rounded_rectangle(coords, radius=round(radius*SCALE), fill=fill)
    else:
        draw.rectangle(coords, fill=fill)
def ellipse(coords, fill):
    draw.ellipse(tuple(round(n*SCALE) for n in coords), fill=fill)
def text(x, y, value, size, color, serif=False):
    font = '/usr/share/fonts/truetype/noto/NotoSerif-Bold.ttf' if serif else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
    draw.text((x*SCALE, y*SCALE), value, font=ImageFont.truetype(font, size*SCALE), fill=color)

# An editorial wine illustration, built from simple vector shapes.
ellipse((690, 87, 1164, 561), '#efe8dd')
def bottle(x, y, height, color, foil, label_color):
    width = height * .26
    neck = width * .34
    box((x+(width-neck)/2, y, x+(width+neck)/2, y+height*.3), color, 6)
    ellipse((x, y+height*.19, x+width, y+height*.48), color)
    box((x, y+height*.32, x+width, y+height), color, 13)
    box((x+(width-neck)/2-2, y, x+(width+neck)/2+2, y+height*.13), foil, 3)
    box((x+7, y+height*.49, x+width-7, y+height*.78), label_color, 2)
    ellipse((x+width*.38, y+height*.53, x+width*.62, y+height*.53+width*.24), foil)
    box((x+width*.23, y+height*.66, x+width*.77, y+height*.666), foil)
    box((x+width*.3, y+height*.7, x+width*.7, y+height*.706), foil)

ellipse((755, 511, 1117, 536), '#ded5c6')
bottle(773, 170, 341, '#7a853e', '#c4a56e', '#f8f1df')
bottle(989, 184, 327, '#bc7d7d', '#794346', '#f7eee6')
bottle(876, 116, 409, '#373c32', '#762e38', '#f8f1df')

text(76, 131, 'Vinly', 112, '#ab2f2f', serif=True)
text(82, 310, 'Vind de beste', 39, '#1c1917')
text(82, 365, 'supermarktwijnen.', 39, '#1c1917')
box((82, 473, 130, 476), '#ab2f2f')
text(82, 499, 'Wijntips, verzameld op één plek.', 21, '#57534e')
output = Path(__file__).resolve().parents[1] / 'public/images/vinly-share.png'
canvas.resize((1200, 630), Image.Resampling.LANCZOS).save(output, optimize=True)
print(output)
