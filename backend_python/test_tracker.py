from PIL import Image
from object_detect import ObjectDetector

detector = ObjectDetector(tracker="bytetrack.yaml", enabled=True)

# Use a real frame from your output_clips folder
img = Image.open(r"C:\Users\ilefm\Downloads\Anomalens-main (1)\Anomalens-main\backend_python\output_clips\any_real_frame.jpg")

for i in range(3):
    detections = detector.detect(img)
    print(f"Frame {i+1}:")
    for d in detections:
        print(f"  trackId={d['trackId']} class={d['className']} conf={d['confidence']:.2f}")