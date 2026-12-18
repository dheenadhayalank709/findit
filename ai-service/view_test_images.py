
from pathlib import Path
from PIL import Image, ImageDraw
import math

UPLOADS = Path(__file__).parent.parent / "backend" / "uploads"

files = sorted(UPLOADS.glob("*.jpg"))

thumb_w = 180
thumb_h = 170
label_h = 45
columns = 4
rows = math.ceil(len(files) / columns)

sheet = Image.new(
    "RGB",
    (columns * thumb_w, rows * (thumb_h + label_h)),
    "white"
)

draw = ImageDraw.Draw(sheet)

for index, path in enumerate(files):
    try:
        image = Image.open(path).convert("RGB")
        image.thumbnail((thumb_w - 12, thumb_h - 12))

        x = (index % columns) * thumb_w
        y = (index // columns) * (thumb_h + label_h)

        px = x + (thumb_w - image.width) // 2
        py = y + (thumb_h - image.height) // 2

        sheet.paste(image, (px, py))

        draw.text(
            (x + 5, y + thumb_h + 3),
            f"{index + 1}. {path.name[:22]}",
            fill="black"
        )

    except Exception as error:
        print("Could not open:", path.name, error)

output = Path(__file__).parent / "test_images_contact_sheet.jpg"
sheet.save(output, quality=90)

print("Images found:", len(files))
print("Contact sheet saved:", output)
