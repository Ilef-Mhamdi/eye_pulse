from ultralytics import YOLO

model = YOLO("yolov8s.pt")   
results = model.track(
    source="video.mp4",
    persist=True,
    tracker="custom_bytetrack.yaml"   
)

for r in results:
    boxes = r.boxes
    if boxes is not None:
        ids = boxes.id
        classes = boxes.cls
        confs = boxes.conf

        for i in range(len(ids)):
            print(f"trackId={int(ids[i])} class={int(classes[i])} conf={float(confs[i]):.2f}")