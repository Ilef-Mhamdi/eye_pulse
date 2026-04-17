import os
import torch
import torch.nn as nn
import numpy as np
from collections import deque


class ImprovedAnomalyMLP(nn.Module):
    """Improved MLP anomaly detector with better regularization"""

    def __init__(self, input_dim=768):
        super().__init__()
        self.model = nn.Sequential(
            nn.Linear(input_dim, 1024),
            nn.BatchNorm1d(1024),
            nn.ReLU(),
            nn.Dropout(0.4),
            nn.Linear(1024, 512),
            nn.BatchNorm1d(512),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(512, 256),
            nn.BatchNorm1d(256),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(256, 128),
            nn.BatchNorm1d(128),
            nn.ReLU(),
            nn.Linear(128, 1),
            nn.Sigmoid()
        )

    def forward(self, x):
        return self.model(x)


def load_improved_model(model_path, device="cpu"):
    """Load the trained improved model"""
    model = ImprovedAnomalyMLP(input_dim=768).to(device)
    if os.path.exists(model_path):
        try:
            model.load_state_dict(torch.load(model_path, map_location=device))
            print(f"✅ Loaded improved model from {model_path}")
        except Exception as e:
            print(f"⚠️ Could not load model: {e}")
    else:
        print(f"⚠️ Model not found at {model_path}")
    model.eval()
    return model


def load_model(model_ref, device="cpu", fallback_local_path=None):
    """Load anomaly model"""
    if model_ref and os.path.exists(model_ref):
        return load_improved_model(model_ref, device)
    if fallback_local_path and os.path.exists(fallback_local_path):
        return load_improved_model(fallback_local_path, device)
    print("⚠️ No model found. Using rule-based detection.")
    return None


class AnomalyScorer:
    """Robust anomaly scorer with adaptive thresholds and history tracking"""
    
    def __init__(self, base_threshold=0.75, history_size=20, use_adaptive=True):
        self.base_threshold = base_threshold
        self.history_size = history_size
        self.use_adaptive = use_adaptive
        self.score_history = deque(maxlen=history_size)
        self.timestamp_history = deque(maxlen=history_size)
        
    def compute(self, model, clip_embedding, timestamp=0, vlm_description=None, 
                clip_frames=None, segment_data=None, temporal_graph=None,
                frame_descriptions=None):
        """
        Compute anomaly score with adaptive thresholding.
        """
        if clip_embedding is None:
            raise ValueError("clip_embedding required")

        with torch.no_grad():
            if clip_embedding.dim() == 1:
                clip_embedding = clip_embedding.unsqueeze(0)
            raw_score = model(clip_embedding).item()
        
        # Store history
        self.score_history.append(raw_score)
        self.timestamp_history.append(timestamp)
        
        # Initialize default values
        adaptive_threshold = self.base_threshold
        z_score = 0.0
        
        # Adaptive threshold calculation
        if self.use_adaptive and len(self.score_history) >= 5:
            # Calculate moving statistics
            recent_scores = list(self.score_history)[-10:]
            mean_score = np.mean(recent_scores)
            std_score = max(np.std(recent_scores), 0.05)
            
            # Dynamic threshold: mean + 1.5 * std
            adaptive_threshold = min(0.85, max(0.4, mean_score + 1.2 * std_score))
            
            # Calculate z-score for current prediction
            z_score = (raw_score - mean_score) / std_score
            
            # Anomaly if score exceeds adaptive threshold OR z-score > 2.0
            is_anomalous = raw_score > adaptive_threshold or z_score > 2.0
        else:
            adaptive_threshold = self.base_threshold
            is_anomalous = raw_score > self.base_threshold
        
        # Scale confidence based on how much score exceeds threshold
        if is_anomalous:
            excess = min(1.0, (raw_score - adaptive_threshold) / (1.0 - adaptive_threshold))
            confidence = 0.5 + excess * 0.5
        else:
            # For normal clips, confidence is how far below threshold
            if raw_score < adaptive_threshold:
                confidence = 1.0 - (raw_score / adaptive_threshold)
            else:
                confidence = 0.5
        
        # Use VLM description if provided (ground truth)
        if vlm_description and len(vlm_description.strip()) > 20:
            explanation = vlm_description.strip()
        elif is_anomalous:
            if raw_score > 0.9:
                explanation = f"Highly anomalous activity detected (score: {raw_score:.3f})"
            elif raw_score > 0.75:
                explanation = f"Anomalous activity detected (score: {raw_score:.3f})"
            else:
                explanation = f"Suspicious activity (score: {raw_score:.3f})"
        else:
            explanation = f"Normal activity (score: {raw_score:.3f})"
        
        return {
            "score": raw_score,
            "is_anomaly": is_anomalous,
            "explanation": explanation,
            "confidence": confidence,
            "adaptive_threshold": adaptive_threshold,
            "z_score": z_score,
            "relative_anomaly_score": float(z_score),
            "visual_summary": vlm_description or "No visual description available"
        }


# Global scorer instance (will be initialized per video)
_scorer = None

def get_scorer(base_threshold=0.75):
    global _scorer
    if _scorer is None:
        _scorer = AnomalyScorer(base_threshold=base_threshold)
    return _scorer


def reset_scorer():
    """Reset the scorer for a new video"""
    global _scorer
    _scorer = None


class SimpleRuleBasedScorer:
    """
    Simple but effective rule-based anomaly scorer.
    Normal scenes = low movement, static background
    Anomaly scenes = high movement, many people, sudden changes
    """
    def __init__(self):
        self.last_score = 0.5
        
    def compute(self, clip_frames=None, timestamp=0):
        if clip_frames is None or len(clip_frames) < 2:
            return {
                "score": 0.3,
                "is_anomaly": False,
                "explanation": "Normal scene (insufficient frames)",
                "confidence": 0.7,
                "adaptive_threshold": 0.75,
                "z_score": 0.0
            }
        
        try:
            import numpy as np
            
            # Calculate frame differences
            diffs = []
            prev = np.array(clip_frames[0].convert('L'))  # Convert to grayscale
            
            for frame in clip_frames[1:min(8, len(clip_frames))]:
                curr = np.array(frame.convert('L'))
                diff = np.mean(np.abs(curr - prev))
                diffs.append(diff)
                prev = curr
            
            avg_movement = np.mean(diffs) if diffs else 0
            max_movement = max(diffs) if diffs else 0
            
            # Print for debugging
            print(f"📊 Motion: avg={avg_movement:.1f}, max={max_movement:.1f}")
            
            # IMPROVED DETECTION FOR ACCIDENTS
            if avg_movement < 10:
                score = 0.15
                is_anomaly = False
                explanation = "Static scene - normal"
            elif avg_movement < 20:
                score = 0.30
                is_anomaly = False
                explanation = "Very low movement - normal"
            elif avg_movement < 35:
                score = 0.45
                is_anomaly = False
                explanation = "Normal movement"
            elif avg_movement < 55:
                score = 0.70
                is_anomaly = True
                explanation = "⚠️ Unusual movement detected"
            elif avg_movement < 80:
                score = 0.88
                is_anomaly = True
                explanation = "⚠️ High activity - possible accident!"
            else:
                score = 0.96
                is_anomaly = True
                explanation = "🚨 ACCIDENT DETECTED! Sudden violent movement!"
            
            # Bonus for sudden spikes (car crash, explosion, fight)
            if max_movement > avg_movement * 2.0 and max_movement > 35:
                score = min(0.98, score + 0.12)
                explanation = "🚨 SUDDEN IMPACT DETECTED - Accident likely!"
            
            # Additional check for very high max movement (sudden crash)
            if max_movement > 70:
                score = min(0.99, score + 0.1)
                explanation = "🚨 SEVERE SUDDEN MOVEMENT - Major incident detected!"
            
            return {
                "score": score,
                "is_anomaly": is_anomaly,
                "explanation": explanation,
                "confidence": 1.0 - score if not is_anomaly else score,
                "adaptive_threshold": 0.75,
                "z_score": (score - 0.35) / 0.2 if score > 0.35 else 0.0
            }
            
        except Exception as e:
            return {
                "score": 0.3,
                "is_anomaly": False,
                "explanation": f"Normal scene",
                "confidence": 0.7,
                "adaptive_threshold": 0.75,
                "z_score": 0.0
            }


# MAIN FUNCTION - This is what actually gets called
def compute_anomaly_score(model, clip_embedding=None, clip_frames=None,
                          segment_data=None, temporal_graph=None,
                          frame_descriptions=None, timestamp=0,
                          vlm_description=None):
    """
    Priority: 1) Neural model (if available + embedding), 
              2) Motion heuristic (fallback only)
    """
    # PRIMARY: Use neural model if available
    if model is not None and clip_embedding is not None:
        try:
            with torch.no_grad():
                emb = clip_embedding
                if emb.dim() == 1:
                    emb = emb.unsqueeze(0)
                raw_score = model(emb).item()
                print(f"🔍 Model score: {raw_score:.4f}")
            
            is_anomaly = raw_score > 0.5
            explanation = vlm_description or (
                f"Anomalous activity (score: {raw_score:.3f})" if is_anomaly
                else f"Normal activity (score: {raw_score:.3f})"
            )
            return {
                "score": raw_score,
                "is_anomaly": is_anomaly,
                "explanation": explanation,
                "confidence": raw_score if is_anomaly else 1.0 - raw_score,
                "adaptive_threshold": 0.5,
                "z_score": 0.0,
                "relative_anomaly_score": 0.0,
                "visual_summary": vlm_description or "No visual description"
            }
        except Exception as e:
            print(f"⚠️ Neural model error: {e}")

    # FALLBACK: motion heuristic (only when no model)
    if clip_frames is not None and len(clip_frames) >= 2:
        scorer = SimpleRuleBasedScorer()
        return scorer.compute(clip_frames=clip_frames, timestamp=timestamp)

    return {
        "score": 0.3, "is_anomaly": False,
        "explanation": "Unable to analyze, assuming normal",
        "confidence": 0.7, "adaptive_threshold": 0.5,
        "z_score": 0.0, "relative_anomaly_score": 0.0,
        "visual_summary": "No analysis available"
    }