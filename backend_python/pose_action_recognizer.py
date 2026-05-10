# pose_action_recognizer.py
import cv2
import numpy as np

class PoseActionRecognizer:
    def __init__(self):
        self.ready = True
        self.use_mediapipe = False
        self._try_mediapipe()

    def _try_mediapipe(self):
        try:
            import mediapipe as mp
            # mediapipe 0.10.30+ uses new API — check for it
            if not hasattr(mp, 'solutions'):
                raise ImportError("mediapipe.solutions not available in this version")
            if not hasattr(mp.solutions, 'pose'):
                raise ImportError("mediapipe.solutions.pose not available")
            self.mp_pose = mp.solutions.pose
            self.pose = self.mp_pose.Pose(
                static_image_mode=False,
                model_complexity=0,
                enable_segmentation=False,
                min_detection_confidence=0.4,
                min_tracking_confidence=0.4
            )
            self.use_mediapipe = True
            print("✅ MediaPipe Pose ready.")
        except Exception as e:
            print(f"✅ Action recognizer ready (optical flow mode — MediaPipe: {e})")

    def _to_gray(self, frame):
        if frame.ndim == 3:
            return cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        return frame

    def _optical_flow_action(self, frames):
        """Full optical flow analysis — direction, speed, pattern."""
        if len(frames) < 2:
            return "standing still", 0.5

        grays = [self._to_gray(f) for f in frames]

        # Compute flow between first and last frame for overall motion
        flow = cv2.calcOpticalFlowFarneback(
            grays[0], grays[-1], None,
            pyr_scale=0.5, levels=3, winsize=15,
            iterations=3, poly_n=5, poly_sigma=1.2, flags=0
        )
        fx, fy     = flow[..., 0], flow[..., 1]
        magnitude  = np.sqrt(fx**2 + fy**2)
        mean_mag   = float(magnitude.mean())
        mean_fx    = float(fx.mean())
        mean_fy    = float(fy.mean())

        # Frame-to-frame diffs for temporal variance
        diffs = []
        for i in range(1, len(grays)):
            diffs.append(float(np.mean(cv2.absdiff(grays[i-1], grays[i]))))
        avg_diff = float(np.mean(diffs))
        std_diff = float(np.std(diffs))

        # Region analysis — where is the motion?
        h, w = magnitude.shape
        top_mag    = float(magnitude[:h//2, :].mean())
        bottom_mag = float(magnitude[h//2:, :].mean())
        left_mag   = float(magnitude[:, :w//2].mean())
        right_mag  = float(magnitude[:, w//2:].mean())

        # High variance across frames = erratic = fighting/running
        # Directional flow = walking/running
        # Minimal motion = standing/sitting

        direction = ""
        if abs(mean_fx) > abs(mean_fy):
            direction = "rightward" if mean_fx > 0 else "leftward"
        elif abs(mean_fy) > 1.0:
            direction = "downward" if mean_fy > 0 else "upward"

        if mean_mag < 0.8 and avg_diff < 1.5:
            return "standing still", 0.88

        if mean_mag < 2.0 and avg_diff < 3.0:
            return "standing or seated", 0.75

        if std_diff > 8.0 and mean_mag > 8.0:
            return "fighting or violent struggle", 0.72

        if std_diff > 5.0 and mean_mag > 5.0:
            return "running" + (f" ({direction})" if direction else ""), 0.70

        if mean_mag > 10.0 and avg_diff > 8.0:
            return "rapid aggressive movement", 0.68

        if top_mag > bottom_mag * 1.5 and mean_mag > 2.0:
            return "upper body active (reaching/grabbing)", 0.65

        if mean_mag > 3.0:
            action = "walking" + (f" ({direction})" if direction else "")
            return action, 0.72

        return "slow movement", 0.60

    def _mediapipe_action(self, frames):
        landmark_seq = []
        step = max(1, len(frames) // 8)
        for frame in frames[::step]:
            if frame.ndim == 2:
                frame = cv2.cvtColor(frame, cv2.COLOR_GRAY2BGR)
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            try:
                result = self.pose.process(rgb)
            except Exception:
                continue
            if result.pose_landmarks:
                lm  = result.pose_landmarks.landmark
                PL  = self.mp_pose.PoseLandmark
                landmark_seq.append({
                    'ls':   lm[PL.LEFT_SHOULDER],
                    'rs':   lm[PL.RIGHT_SHOULDER],
                    'lh':   lm[PL.LEFT_HIP],
                    'rh':   lm[PL.RIGHT_HIP],
                    'lk':   lm[PL.LEFT_KNEE],
                    'rk':   lm[PL.RIGHT_KNEE],
                    'la':   lm[PL.LEFT_ANKLE],
                    'ra':   lm[PL.RIGHT_ANKLE],
                    'lw':   lm[PL.LEFT_WRIST],
                    'rw':   lm[PL.RIGHT_WRIST],
                    'nose': lm[PL.NOSE],
                })

        if not landmark_seq:
            return self._optical_flow_action(frames)

        frame_states = []
        for j in landmark_seq:
            sh_y  = (j['ls'].y + j['rs'].y) / 2
            hip_y = (j['lh'].y + j['rh'].y) / 2
            kn_y  = (j['lk'].y + j['rk'].y) / 2
            an_y  = (j['la'].y + j['ra'].y) / 2
            wr_y  = (j['lw'].y + j['rw'].y) / 2
            torso = abs(sh_y - hip_y)
            legs  = abs(hip_y - an_y)
            wrist_spread = abs(j['lw'].x - j['rw'].x)

            if torso < 0.08:
                frame_states.append("fallen")
            elif kn_y > hip_y + 0.15 and legs < 0.15:
                frame_states.append("sitting")
            elif wr_y < sh_y - 0.05:
                frame_states.append("hands_raised")
            elif wrist_spread > 0.35:
                frame_states.append("arms_wide")
            else:
                frame_states.append("upright")

        if len(landmark_seq) >= 2:
            dx = abs((landmark_seq[-1]['lh'].x + landmark_seq[-1]['rh'].x) / 2 -
                     (landmark_seq[0]['lh'].x  + landmark_seq[0]['rh'].x)  / 2)
            dy = ((landmark_seq[-1]['lh'].y + landmark_seq[-1]['rh'].y) / 2 -
                  (landmark_seq[0]['lh'].y  + landmark_seq[0]['rh'].y)  / 2)
            avg_wrist = float(np.mean([
                abs(j['lw'].x - j['rw'].x) + abs(j['lw'].y - j['rw'].y)
                for j in landmark_seq]))

            if "fallen" in frame_states:
                return "fallen or collapsed", 0.88
            if "sitting" in frame_states and dx < 0.05:
                return "sitting", 0.85
            if "hands_raised" in frame_states:
                return "hands raised — possible surrender or threat", 0.80
            if avg_wrist > 0.5 and dx > 0.08:
                return "fighting or struggling", 0.75
            if dx > 0.25:
                return "running", 0.80
            if dx > 0.08:
                return "walking", 0.78
            if dy > 0.12:
                return "falling" if dy > 0 else "jumping", 0.75

        from collections import Counter
        common = Counter(frame_states).most_common(1)
        label  = common[0][0].replace('_', ' ') if common else "standing"
        return label, 0.65

    def predict_action(self, frames):
        if not frames:
            return "unknown", 0.0
        try:
            if self.use_mediapipe:
                return self._mediapipe_action(frames)
            return self._optical_flow_action(frames)
        except Exception as e:
            print(f"⚠️ Action recognition error: {e}")
            try:
                return self._optical_flow_action(frames)
            except Exception:
                return "unknown", 0.0