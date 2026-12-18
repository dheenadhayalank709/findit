
import cv2
import numpy as np
import onnxruntime as ort
from pathlib import Path


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

MODEL_PATH = Path(__file__).parent / "models" / "yolov8n.onnx"

INPUT_SIZE = 640
CONFIDENCE_THRESHOLD = 0.25
IOU_THRESHOLD = 0.45

# COCO class labels used by YOLOv8
COCO_CLASSES = [
    "person", "bicycle", "car", "motorcycle", "airplane",
    "bus", "train", "truck", "boat", "traffic light",
    "fire hydrant", "stop sign", "parking meter", "bench",
    "bird", "cat", "dog", "horse", "sheep", "cow",
    "elephant", "bear", "zebra", "giraffe", "backpack",
    "umbrella", "handbag", "tie", "suitcase", "frisbee",
    "skis", "snowboard", "sports ball", "kite",
    "baseball bat", "baseball glove", "skateboard",
    "surfboard", "tennis racket", "bottle", "wine glass",
    "cup", "fork", "knife", "spoon", "bowl", "banana",
    "apple", "sandwich", "orange", "broccoli", "carrot",
    "hot dog", "pizza", "donut", "cake", "chair", "couch",
    "potted plant", "bed", "dining table", "toilet",
    "tv", "laptop", "mouse", "remote", "keyboard",
    "cell phone", "microwave", "oven", "toaster", "sink",
    "refrigerator", "book", "clock", "vase", "scissors",
    "teddy bear", "hair drier", "toothbrush"
]


# --------------------------------------------------
# LOAD YOLO MODEL
# --------------------------------------------------

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"YOLO model not found: {MODEL_PATH}"
    )

session = ort.InferenceSession(
    str(MODEL_PATH),
    providers=["CPUExecutionProvider"]
)

input_name = session.get_inputs()[0].name


# --------------------------------------------------
# IMAGE PREPROCESSING
# --------------------------------------------------

def preprocess_image(image):
    """
    Resize image while preserving aspect ratio.
    Add padding to create a 640x640 image.
    """

    original_height, original_width = image.shape[:2]

    scale = min(
        INPUT_SIZE / original_width,
        INPUT_SIZE / original_height
    )

    new_width = int(round(original_width * scale))
    new_height = int(round(original_height * scale))

    resized = cv2.resize(
        image,
        (new_width, new_height),
        interpolation=cv2.INTER_LINEAR
    )

    canvas = np.full(
        (INPUT_SIZE, INPUT_SIZE, 3),
        114,
        dtype=np.uint8
    )

    pad_x = (INPUT_SIZE - new_width) // 2
    pad_y = (INPUT_SIZE - new_height) // 2

    canvas[
        pad_y:pad_y + new_height,
        pad_x:pad_x + new_width
    ] = resized

    rgb = cv2.cvtColor(
        canvas,
        cv2.COLOR_BGR2RGB
    )

    tensor = rgb.astype(np.float32) / 255.0

    tensor = np.transpose(
        tensor,
        (2, 0, 1)
    )

    tensor = np.expand_dims(
        tensor,
        axis=0
    )

    return tensor, scale, pad_x, pad_y


# --------------------------------------------------
# NON-MAXIMUM SUPPRESSION
# --------------------------------------------------

def apply_nms(boxes, scores):
    if not boxes:
        return []

    indices = cv2.dnn.NMSBoxes(
        boxes,
        scores,
        CONFIDENCE_THRESHOLD,
        IOU_THRESHOLD
    )

    if len(indices) == 0:
        return []

    return np.array(indices).reshape(-1).tolist()


# --------------------------------------------------
# OBJECT DETECTION
# --------------------------------------------------

def detect_objects(image_path):
    """
    Detect objects in an image.

    Returns a list containing:
    - object class
    - confidence
    - bounding box
    """

    image_path = Path(image_path)

    if not image_path.exists():
        raise FileNotFoundError(
            f"Image not found: {image_path}"
        )

    image = cv2.imread(str(image_path))

    if image is None:
        raise ValueError(
            "Could not read image. Check its format."
        )

    original_height, original_width = image.shape[:2]

    tensor, scale, pad_x, pad_y = preprocess_image(image)

    outputs = session.run(
        None,
        {input_name: tensor}
    )

    predictions = outputs[0][0]

    # YOLO output: 84 x 8400
    # Transpose to: 8400 x 84
    if predictions.shape[0] == 84:
        predictions = predictions.T

    boxes = []
    scores = []
    class_ids = []
    original_boxes = []

    for prediction in predictions:

        class_scores = prediction[4:]

        class_id = int(np.argmax(class_scores))
        confidence = float(class_scores[class_id])

        if confidence < CONFIDENCE_THRESHOLD:
            continue

        center_x, center_y, width, height = prediction[:4]

        x1 = (center_x - width / 2 - pad_x) / scale
        y1 = (center_y - height / 2 - pad_y) / scale
        x2 = (center_x + width / 2 - pad_x) / scale
        y2 = (center_y + height / 2 - pad_y) / scale

        x1 = max(0, min(original_width, int(x1)))
        y1 = max(0, min(original_height, int(y1)))
        x2 = max(0, min(original_width, int(x2)))
        y2 = max(0, min(original_height, int(y2)))

        box_width = x2 - x1
        box_height = y2 - y1

        if box_width <= 0 or box_height <= 0:
            continue

        boxes.append([
            int(center_x - width / 2),
            int(center_y - height / 2),
            int(width),
            int(height)
        ])

        scores.append(confidence)
        class_ids.append(class_id)

        original_boxes.append([
            x1, y1, x2, y2
        ])

    selected_indices = apply_nms(boxes, scores)

    detections = []

    for index in selected_indices:

        class_id = class_ids[index]

        detections.append({
            "label": COCO_CLASSES[class_id],
            "confidence": round(scores[index], 4),
            "box": original_boxes[index]
        })

    return detections


# --------------------------------------------------
# TESTING
# --------------------------------------------------

if __name__ == "__main__":

    print("FindIt YOLO Object Detector")
    print("Model loaded successfully.")
    print("Model:", MODEL_PATH)

    image_path = input(
        "\nEnter the full image path to test: "
    ).strip().strip('"')

    try:
        results = detect_objects(image_path)

        print("\nDetected objects:")

        if not results:
            print("No objects detected.")
        else:
            for result in results:
                print(
                    f"- {result['label']} "
                    f"| Confidence: {result['confidence']:.2%} "
                    f"| Box: {result['box']}"
                )

        print("\nDetection test completed.")

    except Exception as error:
        print("\nDetection error:", error)
