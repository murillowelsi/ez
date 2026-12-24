"""App and browser icons from the EZ logo. Run: python3 scripts/make-icons.py (needs Pillow).
Same letters as src/components/EzMark.tsx, centred on a square."""
from PIL import Image, ImageDraw

GOLD, DARK = (180, 131, 60, 255), (22, 23, 24, 255)
E = [(0, 0), (70, 0), (70, 23), (26, 23), (26, 37.5), (60, 37.5), (60, 60.5), (26, 60.5), (26, 77), (70, 77), (70, 100), (0, 100)]
Z = [(82, 0), (162, 0), (162, 23), (119, 77), (162, 77), (162, 100), (82, 100), (82, 77), (125, 23), (82, 23)]


def icon(size, letters=0.66, radius=0.22, plate=GOLD, ink=DARK):
    """letters: width of EZ as a share of the icon; radius 0 = full square (the system rounds it)"""
    big = size * 8
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw.rounded_rectangle((0, 0, big - 1, big - 1), big * radius, fill=plate)
    k = big * letters / 162
    x0, y0 = (big - 162 * k) / 2, (big - 100 * k) / 2
    for shape in (E, Z):
        draw.polygon([(x0 + x * k, y0 + y * k) for x, y in shape], fill=ink)
    return img.resize((size, size), Image.LANCZOS)


icon(512).save("public/pwa-512x512.png", optimize=True)
icon(192).save("public/pwa-192x192.png", optimize=True)
# iPhone: gold letters on dark, the other way round. With dark home screen icons iOS paints the
# background black, and dark letters would vanish into it.
icon(180, radius=0, plate=DARK, ink=GOLD).convert("RGB").save("public/apple-touch-icon-180x180.png", optimize=True)
# Browser tab: larger letters, they are read at 16px
icon(192, letters=0.78).save("public/favicon.png", optimize=True)
icon(64, letters=0.78).save("public/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
open("public/favicon.svg", "w").write(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 208 208"><rect width="208" height="208" rx="46" fill="#b4833c"/>'
    '<path transform="translate(23 54)" fill="#161718" d="M0 0h70v23H26v14.5h34v23H26V77h44v23H0ZM82 0h80v23l-43 54h43v23H82V77l43-54H82Z"/></svg>\n'
)
