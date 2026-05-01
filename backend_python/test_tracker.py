from PIL import Image
from object_detect import ObjectDetector

detector = ObjectDetector(
    model_name="yolov8s.pt",
    conf=0.4,
    allowed_class_ids=[0],  # person uniquement
)

img = Image.open("test.jpg")

for i in range(5):
    detections = detector.detect(img)

    print(f"\nFrame {i+1}")
    for d in detections:
        print(f"ID={d['trackId']}, class={d['className']}")