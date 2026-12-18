
from pathlib import Path
import csv
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps

BASE = Path(__file__).parent
UPLOADS = BASE.parent / "backend" / "uploads"
MODEL = BASE / "models" / "mobileclip2_vision.onnx"

# Image number, filename, category
images = [
    (1, "1796923436066-659856076.jpg", "bolt_mustang_earbuds"),
    (2, "1796923856545-322445221.jpg", "bolt_mustang_earbuds"),
    (3, "1796968123117-7ff581cc-4d0d-41de-8ad7-4e0c17f0d7f9.jpg", "bolt_mustang_earbuds"),
    (4, "1796969275644-617a71ba-ae7a-4b75-ae01-63d3e336410d.jpg", "water_flask"),
    (5, "1796970576167-f5939766-9ca8-416c-9079-885a9c8490ea.jpg", "wallet"),
    (6, "1796980765988-6fe2698b-8a7f-44a1-a1e4-27135c3a8404.jpg", "cleaning_kit"),
    (7, "1796981030529-4b9ab105-d429-4f37-8ce7-bf50318b1f00.jpg", "backpack"),
    (8, "1796981620454-ab799051-014d-4383-9c03-865f1c0dd2ad.jpg", "wallet"),
    (9, "1797216732957-e05fb88e-e698-4f69-ba4d-d81682bb78b6.jpg", "watch"),
    (10, "1797217412407-41e8ff71-0d24-4ee6-940b-45cc41676c1c.jpg", "wired_earphones"),
    (11, "1797218165677-2e4569c9-5ce8-4fac-9f16-f66922c133e9.jpg", "power_bank"),
    (12, "1797219099608-b974dc70-f759-4cdc-be13-1d8198e050b5.jpg", "watch"),
    (13, "1797220659097-0cc59973-f43b-40ff-aa66-84b0bb936e9f.jpg", "wired_earphones"),
    (14, "1797221292442-3541a9eb-7d6c-4438-88de-f1460f53a7de.jpg", "power_bank"),
    (15, "1797224326619-0ee94c5f-4880-4b54-b762-cafd57206c74.jpg", "water_flask"),
    (16, "1797224484631-0523be24-7d9e-4247-ae92-fa7b3252420b.jpg", "laptop"),
    (17, "1797233199761-e8888631-923b-4cc4-8dcf-e3f7477e0437.jpg", "bolt_mustang_earbuds"),
    (18, "1797233756200-97be9ac9-0ace-40ba-a279-a0902f6a0ad4.jpg", "bolt_mustang_earbuds"),
    (19, "1797233916116-d0ab95d7-7cef-4a17-8011-0bbe5f0e8a8f.jpg", "yellow_vehicle"),
    (20, "1797233986258-93b49267-44c8-4753-a45e-f16bd0c926a4.jpg", "unknown_product"),
]

CLIP_MEAN = np.array(
    [0.48145466, 0.4578275, 0.40821073], dtype=np.float32
)
CLIP_STD = np.array(
    [0.26862954, 0.26130258, 0.27577711], dtype=np.float32
)

session = ort.InferenceSession(
    str(MODEL), providers=["CPUExecutionProvider"]
)
input_name = session.get_inputs()[0].name
output_name = session.get_outputs()[0].name

def prepare_image(path, use_clip_normalization):
    image = Image.open(path)
    image = ImageOps.exif_transpose(image).convert("RGB")

    width, height = image.size
    scale = 256 / min(width, height)
    new_size = (round(width * scale), round(height * scale))

    image = image.resize(new_size, Image.Resampling.BICUBIC)

    left = (image.width - 256) // 2
    top = (image.height - 256) // 2
    image = image.crop((left, top, left + 256, top + 256))

    array = np.asarray(image, dtype=np.float32) / 255.0

    if use_clip_normalization:
        array = (array - CLIP_MEAN) / CLIP_STD

    array = np.transpose(array, (2, 0, 1))
    return np.expand_dims(array, axis=0).astype(np.float32)

def get_embedding(path, use_clip_normalization):
    tensor = prepare_image(path, use_clip_normalization)
    output = session.run(
        [output_name], {input_name: tensor}
    )[0][0]

    norm = np.linalg.norm(output)
    if norm == 0:
        raise ValueError(f"Zero embedding for {path.name}")

    return output / norm

# Check that all files exist before testing.
for number, filename, category in images:
    path = UPLOADS / filename
    if not path.exists():
        raise FileNotFoundError(
            f"Image {number} is missing: {path}"
        )

print("All 20 images found.")
print("Loading MobileCLIP2 model...")

def run_test(use_clip_normalization, method_name):
    embeddings = {}

    for number, filename, category in images:
        path = UPLOADS / filename
        embeddings[number] = get_embedding(
            path, use_clip_normalization
        )

    reference_numbers = [1, 2, 3, 17, 18]
    results = []

    for number, filename, category in images:
        comparisons = [
            float(np.dot(embeddings[number], embeddings[ref]))
            for ref in reference_numbers
            if ref != number
        ]

        average_score = float(np.mean(comparisons))
        results.append(
            (number, category, average_score)
        )

    results.sort(key=lambda item: item[2], reverse=True)

    print("\n" + "=" * 65)
    print(method_name)
    print("=" * 65)
    print(f"{'Image':<10}{'Category':<27}{'Average similarity':>20}")

    for number, category, score in results:
        print(f"{number:<10}{category:<27}{score:>20.4f}")

    # Calculate category separation for the five reference images.
    positive = []
    negative = []

    for number, category, score in results:
        if number not in reference_numbers:
            if category == "bolt_mustang_earbuds":
                positive.append(score)
            else:
                negative.append(score)

    print("\nReference-group evaluation:")
    if positive:
        print(f"Other reference photos average: {np.mean(positive):.4f}")
    if negative:
        print(f"Other objects average:           {np.mean(negative):.4f}")

    return results

clip_results = run_test(True, "METHOD A — CLIP NORMALIZATION")
plain_results = run_test(False, "METHOD B — NO NORMALIZATION")

output_csv = BASE / "mobileclip_batch_results.csv"

with open(output_csv, "w", newline="", encoding="utf-8") as file:
    writer = csv.writer(file)
    writer.writerow([
        "Image number", "Category",
        "CLIP normalization score",
        "No normalization score"
    ])

    clip_scores = {n: score for n, _, score in clip_results}
    plain_scores = {n: score for n, _, score in plain_results}
    categories = {n: cat for n, _, cat in images}

    for number, filename, category in images:
        writer.writerow([
            number,
            category,
            round(clip_scores[number], 4),
            round(plain_scores[number], 4)
        ])

print("\nTesting complete!")
print("Results saved to:", output_csv)
print("Remember: similarity scores are NOT percentages.")
