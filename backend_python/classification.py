import os
from huggingface_hub import login
import torch
import cv2
import numpy as np
from transformers import VideoMAEForVideoClassification

_HF_TOKEN = os.getenv("HUGGINGFACE_HUB_TOKEN", "").strip() or os.getenv("HF_TOKEN", "").strip()
if _HF_TOKEN:
    login(token=_HF_TOKEN)

FRAME_SIZE = (224, 224)
BUFFER_SIZE = 16
DEVICE = "cpu"

# UCF-Crime dataset class order (index 0 = Normal)
UCF_CRIME_CLASSES = [
    "Normal", "Abuse", "Arrest", "Arson", "Assault", "Burglary",
    "Explosion", "Fighting", "RoadAccident", "Robbery", "Shooting",
    "Shoplifting", "Stealing", "Vandalism"
]


class GuaranteedClassifier:
    """
    Video classifier based on VideoMAE with proper confidence thresholding.
    """

    def __init__(self, video_path, stride=1, confidence_threshold=0.70):
        self.confidence_threshold = confidence_threshold
        self.model = None
        self.video_path = video_path
        self.cap = None
        self.total_frames = 0
        self.fps = 0
        self.stride = stride
        self.model_loaded = False
        self._load_model()

    def _load_model(self):
        """Load the model - separate to handle errors gracefully"""
        try:
            self.model = VideoMAEForVideoClassification.from_pretrained(
                "OPear/videomae-large-finetuned-UCF-Crime"
            ).to(DEVICE).eval()
            self.model_loaded = True
            print("✅ VideoMAE classifier loaded successfully")
        except Exception as e:
            print(f"⚠️ Could not load VideoMAE model: {e}")
            print("⚠️ Using anomaly-score based classification only")
            self.model_loaded = False

    def _init_cap(self):
        """Initialize video capture and get properties"""
        if self.cap is not None:
            self.cap.release()
        self.cap = cv2.VideoCapture(self.video_path)
        self.total_frames = int(self.cap.get(cv2.CAP_PROP_FRAME_COUNT))
        self.fps = self.cap.get(cv2.CAP_PROP_FPS)
        if self.fps <= 0:
            self.fps = 30.0

    def process_video(self, start_frame: int = 0) -> dict:
        """
        Classify a segment of the video.
        Returns "Normal" if confidence is below threshold or model not loaded.
        """
        # If model not loaded, return "Pending" (will be determined by anomaly score)
        if not self.model_loaded:
            return {
                "class": "Pending",
                "confidence": "0.00%",
                "processed_frames": 0,
                "stride_used": self.stride,
                "segmentPredictedClass": "Pending",
                "raw_probs": {},
                "model_loaded": False
            }
        
        if self.cap is None:
            self._init_cap()
        
        # Jump to start frame
        self.cap.set(cv2.CAP_PROP_POS_FRAMES, start_frame)

        frames = []
        frames_read = 0
        for _ in range(BUFFER_SIZE * self.stride):
            ret, frame = self.cap.read()
            if not ret:
                break
            frames_read += 1
            frames.append(
                cv2.resize(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB), FRAME_SIZE)
            )

        # If not enough frames, return Normal
        if len(frames) < BUFFER_SIZE // 2:
            return {
                "class": "Normal",
                "confidence": "100.00%",
                "processed_frames": frames_read,
                "stride_used": self.stride,
                "segmentPredictedClass": "Normal",
                "raw_probs": {"Normal": 1.0},
                "model_loaded": True
            }

        # Sample frames with stride
        clip = np.stack(frames[::self.stride])
        
        # Ensure exactly BUFFER_SIZE frames
        if len(clip) < BUFFER_SIZE:
            pad_count = BUFFER_SIZE - len(clip)
            padding = np.stack([clip[-1]] * pad_count)
            clip = np.concatenate([clip, padding], axis=0)
        clip = clip[:BUFFER_SIZE]

        # Prepare tensor
        tensor = (
            torch.tensor(clip, dtype=torch.float32)
            .permute(0, 3, 1, 2)
            .unsqueeze(0)
            / 255.0
        )

        with torch.no_grad():
            outputs = self.model(tensor.to(DEVICE))
            probs = torch.nn.functional.softmax(outputs.logits, dim=-1)
            conf, pred_id = torch.max(probs, dim=-1)
            conf_value = conf.item()
            
            # Get all probabilities
            all_probs = {UCF_CRIME_CLASSES[i]: float(probs[0][i]) for i in range(len(UCF_CRIME_CLASSES))}
            
            # Get predicted class
            predicted_class = UCF_CRIME_CLASSES[pred_id.item()]
            
            # Get Normal class probability (index 0)
            normal_confidence = all_probs.get("Normal", 0.0)
            
            # Decision logic:
            # 1. If Normal probability > 0.5 → Normal
            # 2. If confidence < threshold → Normal (low confidence)
            # 3. Otherwise → predicted anomaly class
            if predicted_class == "Normal" or normal_confidence > 0.5:
                final_class = "Normal"
                confidence_pct = normal_confidence  # Store as FLOAT, not string
            elif conf_value < self.confidence_threshold:
                final_class = "Normal"
                confidence_pct = conf_value  # Store as FLOAT, not string
            else:
                final_class = predicted_class
                confidence_pct = conf_value  # Store as FLOAT, not string

        return {
            "class": final_class,
            "confidence": confidence_pct,
            "processed_frames": len(frames[::self.stride]),
            "stride_used": self.stride,
            "segmentPredictedClass": final_class,
            "raw_probs": all_probs,
            "raw_confidence": conf_value,
            "normal_confidence": normal_confidence,
            "model_loaded": True
        }

    def __del__(self):
        try:
            if hasattr(self, "cap") and self.cap is not None:
                self.cap.release()
        except Exception:
            pass


if __name__ == "__main__":
    import sys
    classifier = GuaranteedClassifier(sys.argv[1])
    results = classifier.process_video()
    print("\n=== RÉSULTATS GARANTIS ===")
    print(f"Classe prédite: {results['class']}")
    print(f"Confiance: {results['confidence']}")
    print(f"Frames analysés: {results['processed_frames']}")