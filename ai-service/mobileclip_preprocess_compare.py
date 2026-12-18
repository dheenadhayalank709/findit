
import numpy as np
import onnxruntime as ort

from PIL import Image
from pathlib import Path

MODEL_PATH = Path(__file__).parent / "models" / "mobileclip2_vision.onnx"
IMAGE_SIZE = 256

# Current script's CLIP normalization
CLIP_MEAN = np.array(
    [0.48145466, 0.4578275, 0.40821073],
    dtype=np.float32
)

CLIP_STD = np.array(
    [0.26862954, 0.26130258, 0.27577711],
    dtype=np.float32
)

print("Loading MobileCLIP2 ONNX model...")

session = ort.InferenceSession(
    str(MODEL_PATH),
    providers=["CPUExecutionProvider"]
)

input_name = session.get_inputs()[0].name
output_name = session.get_outputs()[0].name

print("Model loaded successfully.")


def preprocess_image(image_path, method):
    image = Image.open(image_path).convert("RGB")

    width, height = image.size
    scale = IMAGE_SIZE / min(width, height)

    new_width = round(width * scale)
    new_height = round(height * scale)

    image = image.resize(
        (new_width, new_height),
        Image.Resampling.BICUBIC
    )

    left = (new_width - IMAGE_SIZE) // 2
    top = (new_height - IMAGE_SIZE) // 2

    image = image.crop((
        left,
        top,
        left + IMAGE_SIZE,
        top + IMAGE_SIZE
    ))

    array = np.asarray(image, dtype=np.float32) / 255.0

    if method == "clip":
        array = (array - CLIP_MEAN) / CLIP_STD

    elif method == "original":
        # No additional normalization
        pass

    array = np.transpose(array, (2, 0, 1))

    return np.expand_dims(array, axis=0).astype(np.float32)


def get_embedding(image_path, method):
    tensor = preprocess_image(image_path, method)

    output = session.run(
        [output_name],
        {input_name: tensor}
    )[0]

    embedding = output[0].astype(np.float32)

    norm = np.linalg.norm(embedding)

    if norm == 0 or not np.isfinite(norm):
        raise ValueError("Invalid model embedding.")

    return embedding / norm


def compare(first_path, second_path, method):
    first = get_embedding(first_path, method)
    second = get_embedding(second_path, method)

    return float(np.dot(first, second))


if __name__ == "__main__":

    print("\nMOBILECLIP2 PREPROCESSING COMPARISON")

    first_path = input(
        "\nEnter first image path: "
    ).strip().strip('"')

    second_path = input(
        "Enter second image path: "
    ).strip().strip('"')

    try:
        print("\nTesting CLIP normalization...")
        clip_score = compare(
            first_path,
            second_path,
            "clip"
        )

        print("Testing original no-normalization input...")
        original_score = compare(
            first_path,
            second_path,
            "original"
        )

        print("\n========== RESULTS ==========")
        print(f"CLIP normalization: {clip_score:.4f}")
        print(f"No normalization:   {original_score:.4f}")
        print("=============================")

    except Exception as error:
        print("\nError:", error)
