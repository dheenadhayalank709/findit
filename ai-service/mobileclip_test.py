
import numpy as np
import onnxruntime as ort

from PIL import Image
from pathlib import Path


MODEL_PATH = Path(__file__).parent / "models" / "mobileclip2_vision.onnx"

IMAGE_SIZE = 256

MEAN = np.array(
    [0.48145466, 0.4578275, 0.40821073],
    dtype=np.float32
)

STD = np.array(
    [0.26862954, 0.26130258, 0.27577711],
    dtype=np.float32
)


print("Loading MobileCLIP2...")
session = ort.InferenceSession(
    str(MODEL_PATH),
    providers=["CPUExecutionProvider"]
)

input_name = session.get_inputs()[0].name

print("MobileCLIP2 loaded successfully.")


def preprocess_image(image_path):
    image = Image.open(image_path).convert("RGB")

    width, height = image.size

    scale = IMAGE_SIZE / min(width, height)

    new_width = round(width * scale)
    new_height = round(height * scale)

    image = image.resize(
        (new_width, new_height),
        Image.Resampling.BILINEAR
    )

    left = (new_width - IMAGE_SIZE) // 2
    top = (new_height - IMAGE_SIZE) // 2

    image = image.crop((
        left,
        top,
        left + IMAGE_SIZE,
        top + IMAGE_SIZE
    ))

    array = np.asarray(
        image,
        dtype=np.float32
    ) / 255.0

    array = (array - MEAN) / STD

    array = np.transpose(array, (2, 0, 1))

    return np.expand_dims(array, axis=0).astype(np.float32)


def get_image_embedding(image_path):
    tensor = preprocess_image(image_path)

    output = session.run(
        None,
        {input_name: tensor}
    )[0]

    embedding = output[0]

    norm = np.linalg.norm(embedding)

    if norm == 0:
        raise ValueError("Model returned an empty embedding.")

    return embedding / norm


def compare_images(first_path, second_path):
    first_embedding = get_image_embedding(first_path)
    second_embedding = get_image_embedding(second_path)

    similarity = float(
        np.dot(first_embedding, second_embedding)
    )

    return similarity


if __name__ == "__main__":

    print("\nMOBILECLIP2 IMAGE COMPARISON TEST")

    first_path = input(
        "\nEnter first image path: "
    ).strip().strip('"')

    second_path = input(
        "Enter second image path: "
    ).strip().strip('"')

    try:
        similarity = compare_images(
            first_path,
            second_path
        )

        print("\nComparison completed.")
        print("Embedding size: 512")
        print(
            f"Cosine similarity: {similarity:.4f}"
        )

    except Exception as error:
        print("\nError:", error)
