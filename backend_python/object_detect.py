from __future__ import annotations

import hashlib
from typing import Any, Dict, List, Optional

from PIL import Image, ImageDraw
import numpy as np
import torch

# ✅ FIX PyTorch 2.6+
_original_load = torch.load
def patched_load(*args, **kwargs):
    kwargs['weights_only'] = False
    return _original_load(*args, **kwargs)
torch.load = patched_load

from ultralytics import YOLO
from deep_sort_realtime.deepsort_tracker import DeepSort


class ObjectDetector:
    def __init__(
        self,
        model_name: str = "yolov8s.pt",
        conf: float = 0.4,
        allowed_class_ids: Optional[List[int]] = None,
        enabled: bool = True,   # ✅ FIX IMPORTANT
    ):
        self.enabled = enabled  # ← 🔥 corrige ton erreur pipeline

        self.model = YOLO(model_name)
        self.conf = conf
        self.allowed_class_ids = allowed_class_ids
        self.names = self.model.names

        self._init_tracker()

        print("✅ YOLO + DeepSORT initialisé")

    # ✅ tracker init séparé (meilleur contrôle)
    def _init_tracker(self):
        self.tracker = DeepSort(
           max_age=45,              # garde un track perdu plus longtemps (occlusion)
            n_init=2,                # confirme après 2 frames (bon équilibre)
            nms_max_overlap=0.6,     # supprime mieux les doublons
            max_cosine_distance=0.3, # plus strict sur l'apparence = moins de fantômes
            nn_budget=200,   
        )

    def reset_tracker(self):
        """Réinitialise le tracker entre chaque vidéo."""
        self._init_tracker()

    def detect(self, image: Image.Image) -> List[Dict[str, Any]]:
        if not self.enabled:
            return []

        frame = np.array(image.convert("RGB"))

        results = self.model.predict(frame, conf=self.conf, verbose=False)[0]

        if results.boxes is None:
            return []

        boxes   = results.boxes.xyxy.cpu().numpy()
        scores  = results.boxes.conf.cpu().numpy()
        classes = results.boxes.cls.cpu().numpy()

        detections = []
        for box, score, cls in zip(boxes, scores, classes):
            class_id = int(cls)

            # ✅ Filtrer uniquement certaines classes
            if self.allowed_class_ids and class_id not in self.allowed_class_ids:
                continue

            x1, y1, x2, y2 = box
            w = x2 - x1
            h = y2 - y1

            # ✅ ignorer bbox invalides
            if w <= 0 or h <= 0:
                continue

            detections.append((
                [float(x1), float(y1), float(w), float(h)],
                float(score),
                class_id
            ))

        # ✅ tracking
        tracks = self.tracker.update_tracks(detections, frame=frame)

        results_list = []
        for track in tracks:
            if not track.is_confirmed():
                continue

            l, t, r, b = track.to_ltrb()

            if r <= l or b <= t:
                continue

            class_id = track.det_class if track.det_class is not None else -1
            class_name = self.names.get(class_id, "person")

            results_list.append({
                "trackId": track.track_id,
                "classId": class_id,
                "className": class_name,
                "confidence": float(track.det_conf) if track.det_conf else 1.0,
                "bbox": [float(l), float(t), float(r), float(b)],
            })

        return results_list

    def annotate(self, image: Image.Image, detections: List[Dict[str, Any]]):
        draw = ImageDraw.Draw(image)
        for det in detections:
            x1, y1, x2, y2 = map(int, det["bbox"])
            track_id = det["trackId"]

            color = self._color(track_id)

            draw.rectangle([x1, y1, x2, y2], outline=color, width=3)
            draw.text((x1, max(0, y1 - 10)), f"ID {track_id}", fill=color)

        return image

    def detect_and_annotate(self, image: Image.Image):
        dets = self.detect(image)
        return self.annotate(image, dets), dets

    @staticmethod
    def _color(track_id):
        digest = hashlib.md5(str(track_id).encode()).digest()
<<<<<<< HEAD
        return (digest[0], digest[1], digest[2])
=======
        return (digest[0], digest[1], digest[2])
>>>>>>> c8339b58007bff0e0b1081f01784a4a7c0586713
