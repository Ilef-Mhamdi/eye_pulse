# person_analyzer.py
import cv2
import numpy as np
from face_analysis import FairFaceAnalyzer
from emotion_recognition import EmotionRecognizer
from pose_action_recognizer import PoseActionRecognizer




class PersonAnalyzer:
    def __init__(self):
        self.face_analyzer      = FairFaceAnalyzer()
        self.emotion_recognizer = EmotionRecognizer()
        self.pose_recognizer    = PoseActionRecognizer()
        self.face_cascade       = cv2.CascadeClassifier(
            cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
        )

    def _to_bgr(self, frame):
        if hasattr(frame, 'convert'):
            rgb = np.array(frame.convert('RGB'))
            return cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
        if isinstance(frame, np.ndarray):
            return frame
        return None

    def _best_face(self, frame_arrays):
        best_face = None
        best_area = 0
        for bgr in frame_arrays:
            if bgr is None:
                continue
            gray  = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
            faces = self.face_cascade.detectMultiScale(
                gray, scaleFactor=1.1, minNeighbors=4, minSize=(30, 30)
            )
            for (x, y, w, h) in faces:
                area = w * h
                if area > best_area:
                    best_area = area
                    # Add padding around face for better model input
                    pad = int(0.15 * max(w, h))
                    x1  = max(0, x - pad)
                    y1  = max(0, y - pad)
                    x2  = min(bgr.shape[1], x + w + pad)
                    y2  = min(bgr.shape[0], y + h + pad)
                    best_face = bgr[y1:y2, x1:x2]
        return best_face

    def analyze_person_clip(self, frames):
        result = {
            'action':             'unknown',
            'action_confidence':  0.0,
            'age_group':          'unknown',
            'age_value':          None,
            'gender':             'unknown',
            'gender_confidence':  0.0,
            'emotion':            'neutral',
            'emotion_confidence': 0.0,
            'emotion_scores':     {},
            'face_detected':      False,
        }

        if not frames or len(frames) < 3:
            return result

        frame_arrays = [self._to_bgr(f) for f in frames]
        frame_arrays = [f for f in frame_arrays if f is not None]
        if not frame_arrays:
            return result

        # Action
        try:
            action, conf = self.pose_recognizer.predict_action(frame_arrays)
            result['action']            = action
            result['action_confidence'] = round(conf, 3)
        except Exception as e:
            print(f"⚠️ Action failed: {e}")

        # Face detection
        best_face = self._best_face(frame_arrays)

        if best_face is not None and best_face.size > 0:
            result['face_detected'] = True

            try:
                info = self.face_analyzer.predict(best_face)
                result['age_group']         = info.get('age_group', 'unknown')
                result['age_value']         = info.get('age_value')
                result['gender']            = info.get('gender', 'unknown')
                result['gender_confidence'] = round(info.get('gender_confidence', 0.0), 3)
            except Exception as e:
                print(f"⚠️ Age/gender failed: {e}")

            try:
                emo = self.emotion_recognizer.predict(best_face)
                result['emotion']            = emo.get('dominant_emotion', 'neutral')
                result['emotion_confidence'] = round(emo.get('confidence', 0.0), 3)
                result['emotion_scores']     = emo.get('scores', {})
            except Exception as e:
                print(f"⚠️ Emotion failed: {e}")
        else:
            result['age_group'] = 'no_face_detected'
            result['gender']    = 'no_face_detected'

        return result