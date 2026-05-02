# emotion_recognition.py
import cv2
import numpy as np
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

class EmotionRecognizer:
    def __init__(self):
        self.ready  = False
        self.method = None
        self.session = None
        self._load()

    def _load(self):
        model_path = os.path.join(BASE_DIR, "emotion_ferplus.onnx")
        if os.path.exists(model_path) and os.path.getsize(model_path) > 50000:
            try:
                import onnxruntime as ort
                self.session = ort.InferenceSession(model_path, providers=["CPUExecutionProvider"])
                self.emotion_labels = ["neutral","happy","surprise","sad","angry","disgust","fear","contempt"]
                self.ready  = True
                self.method = "onnx"
                print("✅ Emotion (ONNX FER+) ready.")
                return
            except Exception as e:
                print(f"⚠️ ONNX load failed: {e}")
        self.ready  = True
        self.method = "heuristic"
        print("✅ Emotion ready (heuristic mode).")

    def _heuristic(self, face_img):
        gray    = cv2.cvtColor(face_img, cv2.COLOR_BGR2GRAY)
        small   = cv2.resize(gray, (48, 48))
        bright  = float(np.mean(small))
        edges   = cv2.Canny(small, 50, 150)
        density = float(np.mean(edges)) / 255.0
        var     = float(np.var(small))
        upper_e = float(np.mean(cv2.Canny(small[:24,:], 50, 150)))
        lower_e = float(np.mean(cv2.Canny(small[24:,:], 50, 150)))
        ratio   = upper_e / max(lower_e, 1.0)
        if density > 0.15 and ratio > 1.3:
            return "angry", 0.60
        if density > 0.12 and ratio > 1.1 and bright > 130:
            return "surprise", 0.55
        if bright > 150 and density < 0.10:
            return "happy", 0.58
        if bright < 90:
            return "sad", 0.52
        if density > 0.10 and ratio < 0.9:
            return "fear", 0.48
        if density < 0.06 and var < 800:
            return "neutral", 0.72
        return "neutral", 0.50

    def predict(self, face_img):
        default = {"dominant_emotion": "neutral", "scores": {}, "confidence": 0.0}
        if not self.ready or face_img is None or face_img.size == 0:
            return default
        try:
            if self.method == "onnx":
                gray    = cv2.cvtColor(face_img, cv2.COLOR_BGR2GRAY)
                resized = cv2.resize(gray, (64, 64)).astype(np.float32) / 255.0
                inp     = resized[np.newaxis, np.newaxis, :, :]
                name    = self.session.get_inputs()[0].name
                logits  = self.session.run(None, {name: inp})[0][0]
                exp     = np.exp(logits - logits.max())
                probs   = exp / exp.sum()
                idx     = int(probs.argmax())
                return {
                    "dominant_emotion": self.emotion_labels[idx],
                    "scores": {self.emotion_labels[i]: float(probs[i]) for i in range(len(self.emotion_labels))},
                    "confidence": float(probs[idx])
                }
            else:
                emotion, conf = self._heuristic(face_img)
                return {"dominant_emotion": emotion, "scores": {emotion: conf}, "confidence": conf}
        except Exception as e:
            print(f"⚠️ Emotion error: {e}")
        return default