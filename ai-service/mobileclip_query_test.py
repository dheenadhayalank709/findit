
from pathlib import Path
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps

BASE = Path(__file__).parent
UPLOADS = BASE.parent / "backend" / "uploads"
SYNTHETIC = BASE / "mobileclip_synthetic_test_images"
MODEL = BASE / "models" / "mobileclip2_vision.onnx"

# =========================================================
# IMAGE DATASET: 20 ORIGINAL + 3 SYNTHETIC IMAGES
# =========================================================

images = {
    1: ("1796923436066-659856076.jpg", "Bolt earbuds", "bolt"),
    2: ("1796923856545-322445221.jpg", "Bolt earbuds", "bolt"),
    3: ("1796968123117-7ff581cc-4d0d-41de-8ad7-4e0c17f0d7f9.jpg", "Bolt earbuds", "bolt"),
    4: ("1796969275644-617a71ba-ae7a-4b75-ae01-63d3e336410d.jpg", "Water flask", "other"),
    5: ("1796970576167-f5939766-9ca8-416c-9079-885a9c8490ea.jpg", "Wallet", "other"),
    6: ("1796980765988-6fe2698b-8a7f-44a1-a1e4-27135c3a8404.jpg", "Cleaning kit", "other"),
    7: ("1796981030529-4b9ab105-d429-4f37-8ce7-bf50318b1f00.jpg", "Backpack", "other"),
    8: ("1796981620454-ab799051-014d-4383-9c03-865f1c0dd2ad.jpg", "Wallet", "other"),
    9: ("1797216732957-e05fb88e-e698-4f69-ba4d-d81682bb78b6.jpg", "Watch", "other"),
    10: ("1797217412407-41e8ff71-0d24-4ee6-940b-45cc41676c1c.jpg", "Wired earphones", "other"),
    11: ("1797218165677-2e4569c9-5ce8-4fac-9f16-f66922c133e9.jpg", "Power bank", "other"),
    12: ("1797219099608-b974dc70-f759-4cdc-be13-1d8198e050b5.jpg", "Watch", "other"),
    13: ("1797220659097-0cc59973-f43b-40ff-aa66-84b0bb936e9f.jpg", "Wired earphones", "other"),
    14: ("1797221292442-3541a9eb-7d6c-4438-88de-f1460f53a7de.jpg", "Power bank", "other"),
    15: ("1797224326619-0ee94c5f-4880-4b54-b762-cafd57206c74.jpg", "Water flask", "other"),
    16: ("1797224484631-0523be24-7d9e-4247-ae92-fa7b3252420b.jpg", "Laptop", "other"),
    17: ("1797233199761-e8888631-923b-4cc4-8dcf-e3f7477e0437.jpg", "Bolt earbuds", "bolt"),
    18: ("1797233756200-97be9ac9-0ace-40ba-a279-a0902f6a0ad4.jpg", "Bolt earbuds", "bolt"),
    19: ("1797233916116-d0ab95d7-7cef-4a17-8011-0bbe5f0e8a8f.jpg", "Yellow vehicle", "other"),
    20: ("1797233986258-93b49267-44c8-4753-a45e-f16bd0c926a4.jpg", "Unknown product", "other"),

    # Synthetic navy earbuds
    21: ("21_navy_earbuds_front.webp", "Navy earbuds", "navy"),
    22: ("22_navy_earbuds_side.webp", "Navy earbuds", "navy"),
    23: ("23_navy_earbuds_open_case.webp", "Navy earbuds", "navy"),
}

groups = {
    "bolt": [1, 2, 3, 17, 18],
    "navy": [21, 22, 23],
}

# =========================================================
# FILE VALIDATION
# =========================================================

print("Checking image files...")

missing = []

for number, (filename, category, group) in images.items():
    folder = SYNTHETIC if number >= 21 else UPLOADS
    path = folder / filename

    if not path.is_file():
        missing.append((number, path))

if missing:
    print("\nMISSING IMAGES:")
    for number, path in missing:
        print(f"Image {number}: {path}")

    raise FileNotFoundError(
        f"\n{len(missing)} image(s) are missing. "
        "Check the filenames and folders above."
    )

print(f"All {len(images)} images found.")

if not MODEL.is_file():
    raise FileNotFoundError(f"Model missing: {MODEL}")

# =========================================================
# LOAD MODEL
# =========================================================

print("\nLoading MobileCLIP2 model...")

session = ort.InferenceSession(
    str(MODEL),
    providers=["CPUExecutionProvider"]
)

input_name = session.get_inputs()[0].name
output_name = session.get_outputs()[0].name

print("Model loaded successfully.")


def get_image_path(number):
    filename = images[number][0]
    folder = SYNTHETIC if number >= 21 else UPLOADS
    return folder / filename


# =========================================================
# PREPROCESSING
# =========================================================

def preprocess(path):
    image = Image.open(path)
    image = ImageOps.exif_transpose(image).convert("RGB")

    width, height = image.size
    scale = 256 / min(width, height)

    new_size = (
        round(width * scale),
        round(height * scale)
    )

    image = image.resize(
        new_size,
        Image.Resampling.BICUBIC
    )

    left = (image.width - 256) // 2
    top = (image.height - 256) // 2

    image = image.crop((
        left, top, left + 256, top + 256
    ))

    array = np.asarray(image, dtype=np.float32) / 255.0
    array = np.transpose(array, (2, 0, 1))

    return np.expand_dims(array, axis=0).astype(np.float32)


def get_embedding(path):
    tensor = preprocess(path)

    output = session.run(
        [output_name],
        {input_name: tensor}
    )[0][0]

    norm = np.linalg.norm(output)

    if norm == 0:
        raise ValueError(f"Zero embedding: {path}")

    return output / norm


# =========================================================
# GENERATE EMBEDDINGS
# =========================================================

print("\nGenerating embeddings for all images...")

embeddings = {}

for number in images:
    embeddings[number] = get_embedding(get_image_path(number))

print(f"All {len(embeddings)} embeddings generated.")


# =========================================================
# INDIVIDUAL PRODUCT VALIDATION
# =========================================================

print("\n" + "=" * 80)
print("MOBILECLIP2 - TWO PRODUCT VALIDATION")
print("=" * 80)

all_ranks = {}
top4_success = {}

for group_name, reference_numbers in groups.items():

    print(f"\nPRODUCT GROUP: {group_name.upper()}")
    print("=" * 80)

    group_ranks = []
    group_success = 0

    for query_number in reference_numbers:

        query_embedding = embeddings[query_number]
        scores = []

        for candidate_number in images:

            if candidate_number == query_number:
                continue

            score = float(np.dot(
                query_embedding,
                embeddings[candidate_number]
            ))

            scores.append((candidate_number, score))

        scores.sort(key=lambda item: item[1], reverse=True)

        positive_ranks = []

        for rank, (candidate_number, score) in enumerate(
            scores, start=1
        ):
            if candidate_number in reference_numbers:
                positive_ranks.append(rank)

        group_ranks.extend(positive_ranks)

        top4_count = sum(rank <= 4 for rank in positive_ranks)

        if top4_count == len(reference_numbers) - 1:
            group_success += 1

        print(f"\nQUERY IMAGE: {query_number}")
        print("-" * 80)
        print("Rank  Image  Category              Similarity")

        for rank, (candidate_number, score) in enumerate(
            scores, start=1
        ):

            filename, category, candidate_group = images[candidate_number]

            if candidate_group == group_name:
                marker = " <-- SAME PRODUCT"
            elif candidate_group in groups:
                marker = " <-- DIFFERENT EARBUDS"
            else:
                marker = ""

            print(
                f"{rank:<6}{candidate_number:<7}"
                f"{category:<22}{score:.4f}{marker}"
            )

        print("\nMatching product ranks:", sorted(positive_ranks))
        print(
            f"Matching products in top 4: "
            f"{top4_count}/{len(reference_numbers)-1}"
        )

    all_ranks[group_name] = group_ranks
    top4_success[group_name] = group_success

    print("\nGROUP SUMMARY")
    print(f"Queries tested: {len(reference_numbers)}")
    print(
        f"All matching images in top 4: "
        f"{group_success}/{len(reference_numbers)}"
    )

    if group_ranks:
        print(
            "Average matching-image rank:",
            round(np.mean(group_ranks), 2)
        )


# =========================================================
# CROSS-PRODUCT SEPARATION TEST
# =========================================================

print("\n" + "=" * 80)
print("CROSS-PRODUCT SEPARATION TEST")
print("=" * 80)

for query_group, query_numbers in groups.items():

    other_group = "navy" if query_group == "bolt" else "bolt"

    print(f"\n{query_group.upper()} QUERIES vs {other_group.upper()}")

    correct_top1 = 0

    for query_number in query_numbers:

        query_embedding = embeddings[query_number]

        same_group_scores = []
        different_group_scores = []

        for candidate_number in groups[query_group]:

            if candidate_number == query_number:
                continue

            score = float(np.dot(
                query_embedding,
                embeddings[candidate_number]
            ))

            same_group_scores.append(score)

        for candidate_number in groups[other_group]:

            score = float(np.dot(
                query_embedding,
                embeddings[candidate_number]
            ))

            different_group_scores.append(score)

        best_same = max(same_group_scores)
        best_different = max(different_group_scores)

        predicted_group = (
            query_group if best_same > best_different
            else other_group
        )

        if predicted_group == query_group:
            correct_top1 += 1

        print(
            f"Query {query_number}: "
            f"Best same={best_same:.4f} | "
            f"Best different={best_different:.4f} | "
            f"Prediction={predicted_group}"
        )

    print(
        f"Correct product separation: "
        f"{correct_top1}/{len(query_numbers)}"
    )


# =========================================================
# FINAL SUMMARY
# =========================================================

print("\n" + "=" * 80)
print("FINAL VALIDATION SUMMARY")
print("=" * 80)

print(f"Total images tested: {len(images)}")
print("Original images: 20")
print("Synthetic images: 3")

for group_name in groups:

    print(f"\n{group_name.upper()} EARBUDS")

    print(f"Queries tested: {len(groups[group_name])}")

    print(
        f"All matching images in top 4: "
        f"{top4_success[group_name]}/{len(groups[group_name])}"
    )

    print(
        f"Average matching rank: "
        f"{np.mean(all_ranks[group_name]):.2f}"
    )

print("\nTesting complete.")
print("Similarity scores are NOT percentages.")
print("Synthetic images must be evaluated separately.")
