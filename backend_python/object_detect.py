"""
object_detect.py - YOLOv8 object detection + ByteTrack tracking for extracted frames.
"""

from __future__ import annotations

from typing import Any, Dict, List, Tuple
import hashlib

from PIL import Image, ImageDraw

try:
    import numpy as np
except Exception:
    np = None

try:
    from ultralytics import YOLO
except Exception:
    YOLO = None


class ObjectDetector:
    def __init__(
        self,
        model_name: str = "yolov8n.pt",
        conf: float = 0.25,
        iou: float = 0.45,
        device: str | None = None,
        tracker: str | None = "bytetrack.yaml",
        enabled: bool = True,
    ) -> None:
        self.model_name = model_name
        self.conf = conf
        self.iou = iou
        self.device = device
        self.tracker = tracker
        self.enabled = bool(enabled)
        self.model = None
        self.names: Dict[int, str] = {}

        if not self.enabled:
            return

        if YOLO is None or np is None:
            print("⚠️ YOLOv8 disabled: missing dependencies (ultralytics/numpy).")
            self.enabled = False
            return

        try:
            self.model = YOLO(self.model_name)
            self.names = getattr(self.model, "names", {}) or {}
            print(f"✅ YOLOv8 loaded: {self.model_name}")
        except Exception as exc:
            print(f"⚠️ YOLOv8 init failed ({self.model_name}): {exc}")
            self.enabled = False
            self.model = None

    @staticmethod
    def _to_list(x: Any) -> List[Any]:
        if x is None:
            return []
        try:
            return x.tolist()
        except Exception:
            return []

    def detect(self, image: Image.Image) -> List[Dict[str, Any]]:
        if not self.enabled or self.model is None or np is None:
            return []

        try:
            image_rgb = image.convert("RGB")
            array = np.array(image_rgb)
            height, width = array.shape[:2]
            w = float(max(1, width))
            h = float(max(1, height))

            track_kwargs: Dict[str, Any] = {
                "source": array,
                "conf": self.conf,
                "iou": self.iou,
                "device": self.device,
                "persist": True,
                "verbose": False,
            }
            if self.tracker:
                track_kwargs["tracker"] = self.tracker

            try:
                results = self.model.track(**track_kwargs)
            except TypeError:
                track_kwargs.pop("tracker", None)
                results = self.model.track(**track_kwargs)
            except Exception:
                if self.tracker:
                    track_kwargs.pop("tracker", None)
                    results = self.model.track(**track_kwargs)
                else:
                    raise

            if not results:
                return []

            result0 = results[0] if isinstance(results, (list, tuple)) else results
            boxes = getattr(result0, "boxes", None)
            if boxes is None:
                return []

            xyxy = self._to_list(getattr(boxes, "xyxy", None))
            confs = self._to_list(getattr(boxes, "conf", None))
            classes = self._to_list(getattr(boxes, "cls", None))
            ids = self._to_list(getattr(boxes, "id", None))

            detections: List[Dict[str, Any]] = []
            for idx in range(len(xyxy)):
                bbox = xyxy[idx]
                if not isinstance(bbox, (list, tuple)) or len(bbox) < 4:
                    continue

                class_id = int(classes[idx]) if idx < len(classes) else -1
                confidence = float(confs[idx]) if idx < len(confs) else 0.0
                track_id = int(ids[idx]) if idx < len(ids) else -1

                x1, y1, x2, y2 = [float(v) for v in bbox[:4]]
                class_name = str(self.names.get(class_id, class_id))

                detections.append(
                    {
                        "trackId": track_id,
                        "classId": class_id,
                        "className": class_name,
                        "confidence": confidence,
                        "bbox": [x1, y1, x2, y2],
                        "bboxNormalized": [x1 / w, y1 / h, x2 / w, y2 / h],
                    }
                )

            detections.sort(key=lambda d: d["confidence"], reverse=True)
            return detections

        except Exception as exc:
            print(f"⚠️ YOLO detect failed: {exc}")
            return []

    def annotate(self, image: Image.Image, detections: List[Dict[str, Any]]) -> Image.Image:
        annotated = image.convert("RGB").copy()
        draw = ImageDraw.Draw(annotated)

        for det in detections:
            x1, y1, x2, y2 = [int(v) for v in det.get("bbox", [0, 0, 0, 0])]
            class_name = str(det.get("className", "obj"))
            confidence = float(det.get("confidence", 0.0))
            track_id = int(det.get("trackId", -1))
            color = self._color_for_label(class_name)
            label = f"ID {track_id} | {class_name} {confidence:.2f}"

            draw.rectangle([x1, y1, x2, y2], outline=color, width=3)

            try:
                text_bbox = draw.textbbox((x1, y1), label)
                text_w = text_bbox[2] - text_bbox[0]
                text_h = text_bbox[3] - text_bbox[1]
            except Exception:
                text_w = max(50, len(label) * 6)
                text_h = 14

            text_y = max(0, y1 - text_h - 4)
            draw.rectangle([x1, text_y, x1 + text_w + 6, text_y + text_h + 4], fill=color)
            draw.text((x1 + 3, text_y + 2), label, fill=(255, 255, 255))

        return annotated

    def detect_and_annotate(self, image: Image.Image) -> Tuple[Image.Image, List[Dict[str, Any]]]:
        detections = self.detect(image)
        if not detections:
            return image, []
        return self.annotate(image, detections), detections

    @staticmethod
    def _color_for_label(label: str) -> Tuple[int, int, int]:
        digest = hashlib.md5(label.encode("utf-8")).digest()
        return (55 + digest[0] % 200, 55 + digest[1] % 200, 55 + digest[2] % 200)