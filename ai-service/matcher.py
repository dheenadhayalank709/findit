
import re
import io
import math
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import quote

import numpy as np
import onnxruntime as ort

from PIL import Image


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

BASE_DIR = Path(__file__).parent

MODEL_PATH = BASE_DIR / "models" / "mobileclip2_vision.onnx"

BACKEND_IMAGE_BASE = "http://127.0.0.1:5000"

IMAGE_SIZE = 256
MAX_IMAGE_BYTES = 8 * 1024 * 1024

TEXT_WEIGHT = 0.60
IMAGE_WEIGHT = 0.40

MEAN = np.array(
    [0.48145466, 0.4578275, 0.40821073],
    dtype=np.float32
)

STD = np.array(
    [0.26862954, 0.26130258, 0.27577711],
    dtype=np.float32
)


# --------------------------------------------------
# LOAD MOBILECLIP2 MODEL
# --------------------------------------------------

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"MobileCLIP2 model not found: {MODEL_PATH}"
    )

print("Loading MobileCLIP2 ONNX model...")

session = ort.InferenceSession(
    str(MODEL_PATH),
    providers=["CPUExecutionProvider"]
)

input_name = session.get_inputs()[0].name

print("MobileCLIP2 loaded successfully.")


# --------------------------------------------------
# TEXT MATCHING USING NUMPY
# --------------------------------------------------

def clean_text(value):
    if not value:
        return ""

    return re.sub(
        r"\s+",
        " ",
        str(value).lower()
    ).strip()


def tokenize(text):
    return re.findall(r"\b\w+\b", text.lower())


def build_item_text(item):
    return " ".join([
        clean_text(item.get("title", "")),
        clean_text(item.get("description", "")),
        clean_text(item.get("category", "")),
        clean_text(item.get("location", ""))
    ])


def calculate_text_similarities(lost_item, found_items):
    lost_text = build_item_text(lost_item)

    found_texts = [
        build_item_text(item)
        for item in found_items
    ]

    documents = [lost_text] + found_texts

    tokenized_documents = [
        tokenize(document)
        for document in documents
    ]

    vocabulary = sorted({
        token
        for document in tokenized_documents
        for token in document
    })

    if not vocabulary:
        return np.zeros(
            len(found_items),
            dtype=np.float32
        )

    word_index = {
        word: index
        for index, word in enumerate(vocabulary)
    }

    document_count = len(documents)

    term_frequency = np.zeros(
        (document_count, len(vocabulary)),
        dtype=np.float32
    )

    document_frequency = np.zeros(
        len(vocabulary),
        dtype=np.float32
    )

    for doc_index, tokens in enumerate(tokenized_documents):

        for token in tokens:
            term_frequency[
                doc_index,
                word_index[token]
            ] += 1

        for token in set(tokens):
            document_frequency[
                word_index[token]
            ] += 1

    # Smooth inverse document frequency
    idf = (
        np.log(
            (1 + document_count)
            / (1 + document_frequency)
        ) + 1
    )

    tfidf = term_frequency * idf

    # L2 normalization
    norms = np.linalg.norm(
        tfidf,
        axis=1,
        keepdims=True
    )

    norms[norms == 0] = 1

    tfidf = tfidf / norms

    # Lost item compared against every found item
    similarities = np.dot(
        tfidf[0],
        tfidf[1:].T
    )

    return np.clip(
        similarities,
        0.0,
        1.0
    )


# --------------------------------------------------
# IMAGE LOADING
# --------------------------------------------------

def load_image(image_url):
    """
    Only load images from FindIt's local uploads folder.
    """

    if (
        not image_url
        or not isinstance(image_url, str)
        or not image_url.startswith("/uploads/")
    ):
        return None

    if (
        ".." in image_url
        or "?" in image_url
        or "#" in image_url
    ):
        return None

    safe_path = quote(
        image_url,
        safe="/"
    )

    url = BACKEND_IMAGE_BASE + safe_path

    try:
        request = Request(
            url,
            headers={
                "User-Agent": "FindIt-AI/2.0"
            }
        )

        with urlopen(request, timeout=5) as response:

            data = response.read(
                MAX_IMAGE_BYTES + 1
            )

        if len(data) > MAX_IMAGE_BYTES:
            return None

        image = Image.open(
            io.BytesIO(data)
        )

        image.load()

        return image.convert("RGB")

    except Exception as error:

        print(
            f"Image loading failed: {error}"
        )

        return None


# --------------------------------------------------
# MOBILECLIP2 IMAGE PREPROCESSING
# --------------------------------------------------

def preprocess_image(image):

    width, height = image.size

    scale = IMAGE_SIZE / min(
        width,
        height
    )

    new_width = round(
        width * scale
    )

    new_height = round(
        height * scale
    )

    image = image.resize(
        (new_width, new_height),
        Image.Resampling.BILINEAR
    )

    left = (
        new_width - IMAGE_SIZE
    ) // 2

    top = (
        new_height - IMAGE_SIZE
    ) // 2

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

    array = (
        array - MEAN
    ) / STD

    array = np.transpose(
        array,
        (2, 0, 1)
    )

    return np.expand_dims(
        array,
        axis=0
    ).astype(np.float32)


# --------------------------------------------------
# MOBILECLIP2 EMBEDDING
# --------------------------------------------------

def get_image_embedding(image):

    if image is None:
        return None

    tensor = preprocess_image(image)

    output = session.run(
        None,
        {
            input_name: tensor
        }
    )[0]

    embedding = output[0].astype(
        np.float32
    )

    norm = np.linalg.norm(
        embedding
    )

    if (
        norm == 0
        or not np.isfinite(norm)
        or not np.all(np.isfinite(embedding))
    ):
        raise ValueError(
            "MobileCLIP2 returned an invalid embedding."
        )

    return embedding / norm


# --------------------------------------------------
# IMAGE SIMILARITY
# --------------------------------------------------

def compare_embeddings(first, second):

    if first is None or second is None:
        return None

    similarity = float(
        np.dot(first, second)
    )

    if not math.isfinite(similarity):
        return None

    return similarity


# --------------------------------------------------
# MAIN FINDIT MATCHING FUNCTION
# --------------------------------------------------

def match_items(lost_item, found_items):

    if not lost_item or not found_items:
        return []

    # Calculate text similarities
    text_scores = calculate_text_similarities(
        lost_item,
        found_items
    )

    # Load lost item image
    lost_image = load_image(
        lost_item.get("imageUrl", "")
    )

    lost_embedding = None

    if lost_image is not None:

        try:
            lost_embedding = get_image_embedding(
                lost_image
            )

        except Exception as error:

            print(
                f"Lost image embedding failed: {error}"
            )

    # Cache found item embeddings
    image_cache = {}

    results = []

    for item, text_score in zip(
        found_items,
        text_scores
    ):

        text_similarity = float(
            np.clip(text_score, 0.0, 1.0)
        )

        image_url = item.get(
            "imageUrl",
            ""
        )

        if image_url not in image_cache:

            found_image = load_image(
                image_url
            )

            try:

                image_cache[image_url] = (
                    get_image_embedding(found_image)
                )

            except Exception as error:

                print(
                    f"Found image embedding failed: {error}"
                )

                image_cache[image_url] = None

        found_embedding = image_cache[
            image_url
        ]

        image_similarity = compare_embeddings(
            lost_embedding,
            found_embedding
        )

        if image_similarity is not None:

            # Cosine similarity is mapped from [-1, 1]
            # into [0, 1] for combined ranking.
            normalized_image_score = (
                image_similarity + 1.0
            ) / 2.0

            normalized_image_score = float(
                np.clip(
                    normalized_image_score,
                    0.0,
                    1.0
                )
            )

            combined_similarity = (
                text_similarity * TEXT_WEIGHT
                + normalized_image_score * IMAGE_WEIGHT
            )

            image_available = True

        else:

            image_similarity = None

            combined_similarity = text_similarity

            image_available = False

        combined_similarity = float(
            np.clip(
                combined_similarity,
                0.0,
                1.0
            )
        )

        results.append({

            "item": item,

            "similarity": round(
                combined_similarity,
                4
            ),

            "text_similarity": round(
                text_similarity,
                4
            ),

            "image_similarity": (
                round(image_similarity, 4)
                if image_similarity is not None
                else None
            ),

            "combined_similarity": round(
                combined_similarity,
                4
            ),

            "image_available": image_available,

            "match_percentage": round(
                combined_similarity * 100,
                2
            )

        })

    results.sort(
        key=lambda result: result["similarity"],
        reverse=True
    )

    return results
