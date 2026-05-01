import os
from dataclasses import dataclass
from typing import Any, Callable, Dict, Generator, List, Optional
from PIL import Image
import torch
import json
from kafka import KafkaProducer

from blip import generate_structured_description
from blip import get_caption as blip_get_caption

from neo4j_graph_writer import get_neo4j_writer

def _to_public_url(path_or_url, base_url=None):
    """Convert local path to public URL - copied from main.py to avoid circular import"""
    if not isinstance(path_or_url, str):
        return path_or_url
    value = path_or_url.strip()
    if not value:
        return value
    if value.startswith("data:image/"):
        return value
    if value.startswith(("http://", "https://")):
        return value
    rel = value.lstrip("/").replace("\\", "/")
    if base_url:
        return f"{base_url.rstrip('/')}/{rel}"
    return f"http://localhost:5000/{rel}"

JsonDict = Dict[str, Any]

def get_dominant_color_hex(image, colors=6):
    """Extract dominant color from PIL Image without extra dependencies"""
    try:
        # Resize for speed
        small = image.copy()
        small.thumbnail((64, 64))
        # Use quantization to reduce colors
        quantized = small.convert("P", palette=Image.ADAPTIVE, colors=colors)
        palette = quantized.getpalette()
        # Get most frequent color index
        color_counts = sorted(quantized.getcolors(), reverse=True)
        if color_counts:
            idx = color_counts[0][1]
            r, g, b = palette[idx*3:(idx*3)+3]
            return f"#{r:02x}{g:02x}{b:02x}"
    except Exception:
        pass
    return "#808080"  # Default gray

@dataclass
class PipelineAgentConfig:
    device: str
    anomaly_model_fallback_path: Optional[str]
    openrouter_api_key: str
    vlm_scoring_enabled: bool
    vlm_scoring_fallback_local: bool
    vlm_scoring_fail_limit: int
    anomaly_threshold: float
    debug_pipeline: bool
    persist_preview_base64: bool
    persist_frame_base64_samples: bool
    frame_base64_sample_count: int
    frame_caption_sample_count: int
    yolo_model: str


@dataclass
class PipelineAgentDeps:
    fetch_clip_parameters: Callable[[], Any]
    frame_extractor_cls: Any
    feature_extractor_cls: Any
    clip_selector_cls: Any
    guaranteed_classifier_cls: Any
    load_model: Callable[..., Any]
    compute_anomaly_score: Callable[..., float]
    score_clip_with_vlm: Callable[..., Any]
    encode_image: Callable[[Any], str]
    generate_caption: Callable[[Any], str]
    generate_description: Callable[..., str]
    save_abnormal_event: Callable[..., bool]
    to_public_url: Callable[..., str]
    get_public_backend_base_url: Callable[[], str]
    object_detector: Any


@dataclass
class PipelineRuntimeState:
    video_path: str
    anomaly_model_path: str
    output_dir: str
    segment_duration_sec: int
    clip_length: int
    stride: int
    top_k: int
    frame_extractor: Any
    feature_extractor: Any
    anomaly_model: Any
    clip_selector: Any
    classifier: Any
    classification_results: JsonDict
    video_name: str
    video_stem: str
    video_output_dir: str
    public_base_url: str
    video_info: JsonDict
    fps: float
    total_frames: int
    duration: float
    segment_length_frames: int
    total_segments: int
    vlm_scoring_active: bool
    vlm_failure_count: int
    attention_pool: Any = None
    # GNN additions
    video_id: str = ""
    temporal_graph: Dict = None
    kafka_producer: Any = None


@dataclass
class SegmentContext:
    segment_start: int
    segment_end: int
    segment_time: float
    top_clips: List[JsonDict]
    segment_predicted_class: str
    anomalous_clip_count: int
    segment_summary_class: str
    representative_clips: List[JsonDict]
    adaptive_threshold: float = 0.5
    # GNN additions
    segment_id: str = ""
    vision_score: float = 0.0
    temporal_score: float = 0.0
    semantic_score: float = 0.0
    anomaly_score: float = 0.0
    scene_graph: Dict = None


class BaseAgent:
    name = "base"

    def run(self, *args, **kwargs):
        raise NotImplementedError


class PipelineBootstrapAgent(BaseAgent):
    name = "pipeline_bootstrap"

    def __init__(self, config: PipelineAgentConfig, deps: PipelineAgentDeps):
        self.config = config
        self.deps = deps

    def run(
        self,
        video_path: str,
        anomaly_model_path: str,
        output_dir: str,
        segment_duration_sec: int,
    ) -> PipelineRuntimeState:
        parameters = self.deps.fetch_clip_parameters()
        if not parameters:
            raise ValueError("No parameters found in database")

        clip_length = int(parameters[0]["clip_length"])
        stride = int(parameters[0]["stride"])
        top_k = int(parameters[0]["top_k"])

        # Force stride to be at least 4 for speed, but respect user if set higher
        if stride < 4:
            print(f"⚠️ Adjusting stride from {stride} to 4 for speed (still accurate). To keep original, set stride>=4 in DB.")
            stride = 4

        print("=== Parameters ===")
        print(f"📌 clip_length: {clip_length}")
        print(f"📌 stride: {stride}")
        print(f"📌 top_k: {top_k}")
        print(f"📌 scoring_mode: {'VLM (only for top clips)' if self.config.vlm_scoring_enabled else 'LocalModel'}")

        frame_extractor = self.deps.frame_extractor_cls(clip_length=clip_length)
        feature_extractor = self.deps.feature_extractor_cls(self.config.device)

        anomaly_model = None
        if not self.config.vlm_scoring_enabled or self.config.vlm_scoring_fallback_local:
            anomaly_model = self.deps.load_model(
                anomaly_model_path,
                device=self.config.device,
                fallback_local_path=self.config.anomaly_model_fallback_path,
            )

        clip_selector = self.deps.clip_selector_cls(output_dir=output_dir, top_k=top_k)
        video_name = os.path.basename(video_path)
        video_stem = os.path.splitext(video_name)[0]
        video_output_dir = os.path.join(output_dir, video_stem)
        public_base_url = self.deps.get_public_backend_base_url()
        os.makedirs(video_output_dir, exist_ok=True)

        # ===== KAFKA PRODUCER INITIALIZATION =====
        kafka_producer = None
        try:
            from kafka import KafkaProducer
            kafka_producer = KafkaProducer(
                bootstrap_servers=os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092"),
                value_serializer=lambda v: json.dumps(v).encode('utf-8')
            )
            print("✅ Kafka producer initialized")
        except Exception as e:
            print(f"⚠️ Kafka producer failed: {e}")
        # ===========================================

        video_info = frame_extractor.get_video_info(video_path)
        fps = video_info["fps"]
        total_frames = video_info["total_frames"]
        duration = total_frames / fps if fps > 0 else 0
        segment_length_frames = int(fps * segment_duration_sec)
        total_segments = (
            max(1, (total_frames + segment_length_frames - 1) // max(1, segment_length_frames))
            if total_frames > 0
            else 1
        )

        print("=== Video Info ===")
        print(f"📽️ FPS: {fps}, Total Frames: {total_frames}, Duration: {duration:.2f}s")

        # Initialize classifier properly
        try:
            classifier = self.deps.guaranteed_classifier_cls(video_path, stride=stride)
            # Check if model loaded successfully
            if hasattr(classifier, 'model_loaded') and not classifier.model_loaded:
                print("⚠️ VideoMAE classifier not available, using fallback classification")
            else:
                print("✅ VideoMAE classifier ready")
        except Exception as e:
            print(f"⚠️ Failed to initialize VideoMAE classifier: {e}")
            classifier = None

        classification_results = {
            "class": "Pending",  # Start as Pending until we get real classification
            "confidence": "0%",
            "processed_frames": 0,
            "stride_used": stride,
            "segmentPredictedClass": "Pending",
        }

        # Initialize temporal attention pooling module
        attention_pool = None
        try:
            from temporal_pooling import TemporalAttentionPooling
            attention_pool = TemporalAttentionPooling(embed_dim=768)
            attention_pool.eval()
            print("✅ Temporal attention pooling initialized")
        except ImportError:
            print("⚠️ TemporalAttentionPooling not available - using simple averaging")
        except Exception as e:
            print(f"⚠️ Attention pooling init failed: {e} - using simple averaging")

        # GNN: Generate video ID
        video_id = video_stem

        return PipelineRuntimeState(
            video_path=video_path,
            anomaly_model_path=anomaly_model_path,
            output_dir=output_dir,
            segment_duration_sec=segment_duration_sec,
            clip_length=clip_length,
            stride=stride,
            top_k=top_k,
            frame_extractor=frame_extractor,
            feature_extractor=feature_extractor,
            anomaly_model=anomaly_model,
            clip_selector=clip_selector,
            classifier=classifier,
            classification_results=classification_results,
            video_name=video_name,
            video_stem=video_stem,
            video_output_dir=video_output_dir,
            public_base_url=public_base_url,
            video_info=video_info,
            fps=fps,
            total_frames=total_frames,
            duration=duration,
            segment_length_frames=segment_length_frames,
            total_segments=total_segments,
            vlm_scoring_active=self.config.vlm_scoring_enabled,
            vlm_failure_count=0,
            attention_pool=attention_pool,
            video_id=video_id,
            temporal_graph={"nodes": [], "edges": []},
            kafka_producer=kafka_producer,
        )


class SegmentScoringAgent(BaseAgent):
    name = "segment_scoring"

    def __init__(self, config: PipelineAgentConfig, deps: PipelineAgentDeps):
        self.config = config
        self.deps = deps

    def _compute_adaptive_threshold(self, all_scores, percentile=85):
        """
        Automatically determine threshold based on score distribution.
        Args:
            all_scores: List of all anomaly scores from current segment
            percentile: Use Nth percentile as threshold (85 = top 15% are anomalies)
        Returns:
            adaptive_threshold: float between 0.3 and 0.8
        """
        if not all_scores:
            return self.config.anomaly_threshold

        scores_tensor = torch.tensor(all_scores)
        threshold = torch.quantile(scores_tensor, percentile / 100.0).item()

        min_threshold = 0.3
        max_threshold = 0.8
        adaptive = max(min_threshold, min(max_threshold, threshold))

        if self.config.debug_pipeline:
            print(f"📊 Adaptive threshold: {adaptive:.3f} (original: {self.config.anomaly_threshold})")

        return adaptive

    def run(
        self,
        state: PipelineRuntimeState,
        segment_start: int,
    ) -> Generator[JsonDict, None, SegmentContext]:
        fps = state.fps
        segment_end = min(segment_start + state.segment_length_frames, state.total_frames)
        segment_time = segment_start / fps if fps > 0 else 0.0
        segment_index = segment_start // max(1, state.segment_length_frames)
        segment_id = f"segment_{segment_index}"
        
        # Classify THIS segment
        if state.classifier is not None:
            try:
                segment_classification = state.classifier.process_video(
                    start_frame=segment_start
                )
                
                predicted_class = segment_classification.get('class', 'Pending')
                raw_confidence = segment_classification.get('raw_confidence', 0)
                
                # Store classification for now, we'll override after we have anomaly scores
                state.classification_results = segment_classification
                
                print(f"🏷️ Segment {segment_index} VideoMAE predicts: {predicted_class} ({raw_confidence:.2f})")
                
            except Exception as exc:
                print(f"⚠️ Per-segment classification failed at frame {segment_start}: {exc}")
                state.classification_results = {
                    "class": "Pending",
                    "confidence": "0%",
                    "segmentPredictedClass": "Pending",
                    "model_loaded": False
                }
        else:
            print(f"⚠️ No classifier available for segment {segment_index}")
            state.classification_results = {
                "class": "Normal",
                "confidence": "100%",
                "segmentPredictedClass": "Normal",
                "model_loaded": False
            }

        yield {
            "type": "segment_start",
            "segmentNumber": int(segment_index + 1),
            "startTime": float(segment_time),
            "endTime": float(segment_end / fps if fps > 0 else segment_time),
            "segment_start": segment_start,
            "segment_end": segment_end,
            "segment_time": segment_time,
            "fps": fps,
            "segmentClass": state.classification_results.get("class", "Normal"),
        }

        # Extract clips with safety cap
        clips = []
        max_clips_per_segment = 100
        clip_count = 0

        try:
            for clip_frames, clip_start_time in state.frame_extractor.extract_clips(
                state.video_path,
                start_frame=segment_start,
                end_frame=segment_end,
            ):
                clips.append((clip_frames, clip_start_time))
                clip_count += 1
                if clip_count >= max_clips_per_segment:
                    print(f"⚠️ Reached max clips limit ({max_clips_per_segment}) for segment")
                    break
        except Exception as e:
            print(f"❌ Error extracting clips: {e}")
            yield {"type": "error", "message": f"Clip extraction failed: {e}"}
            return

        print(f"✅ Extracted {len(clips)} clips for segment")

        yield {
            "type": "clips_extracted",
            "count": len(clips),
            "segment_start": segment_start,
            "segment_end": segment_end,
        }

        clips_metadata: List[JsonDict] = []
        all_scores = []

        # --------------------------------------------------------------
        # PHASE 1: Compute local model scores for all clips (fast)
        # --------------------------------------------------------------
        for i, (clip_frames, clip_start_time) in enumerate(clips):
            clip_start_frame = segment_start + (i * state.stride)
            clip_end_frame = clip_start_frame + state.clip_length
            clip_center_frame = clip_start_frame + (state.clip_length // 2)
            timestamp = clip_start_time

            # Get per-frame embeddings
            embeddings_result = state.feature_extractor.get_batch_embeddings_per_frame(clip_frames)

            if hasattr(embeddings_result, 'pooler_output'):
                embeddings_per_frame = embeddings_result.pooler_output
            elif hasattr(embeddings_result, 'last_hidden_state'):
                embeddings_per_frame = embeddings_result.last_hidden_state.mean(dim=1)
            elif torch.is_tensor(embeddings_result):
                embeddings_per_frame = embeddings_result
            else:
                embeddings_per_frame = torch.tensor(embeddings_result)

            # Apply temporal attention pooling
            if state.attention_pool is not None and embeddings_per_frame.dim() == 2:
                with torch.no_grad():
                    embeddings_batch = embeddings_per_frame.unsqueeze(0)
                    weighted_embedding, frame_importance = state.attention_pool(embeddings_batch)
                    clip_embedding = weighted_embedding.squeeze(0)
            else:
                if embeddings_per_frame.dim() == 2:
                    clip_embedding = embeddings_per_frame.mean(dim=0)
                else:
                    clip_embedding = embeddings_per_frame

            clip_id = f"segment_{segment_index}_clip_{i}"
            video_clip_id = f"{state.video_stem}__{clip_id}"

            # Compute anomaly score using local model only (fast)
            try:
                from anomaly_detector import get_scorer
                
                score_result = self.deps.compute_anomaly_score(
                    state.anomaly_model,
                    clip_embedding=clip_embedding,
                    clip_frames=clip_frames,
                    segment_data={
                        "num_clips": len(clips),
                        "predicted_class": state.classification_results.get("class", "Unknown"),
                        "clip_index": i,
                    },
                    temporal_graph=state.temporal_graph,
                    frame_descriptions=[],          # skip frame desc for speed
                    timestamp=clip_start_time,
                    vlm_description=None,            # no VLM yet
                )

                if isinstance(score_result, dict):
                    score = score_result["score"]
                    is_anomaly = score_result.get("is_anomaly", score > 0.75)
                    explanation = score_result.get("explanation", "")
                    adaptive_threshold_used = score_result.get("adaptive_threshold", 0.75)
                else:
                    score = score_result
                    is_anomaly = score > 0.75
                    explanation = f"Score: {score:.3f}"
                    adaptive_threshold_used = 0.75

            except Exception as e:
                print(f"❌ Score computation failed: {e}")
                score = 0.5
                is_anomaly = False
                explanation = f"Error: {str(e)}"
                adaptive_threshold_used = 0.75

            clip_meta = {
                "id": clip_id,
                "video_clip_id": video_clip_id,
                "frames": clip_frames,
                "embedding": clip_embedding,
                "score": score,
                "score_source": "local_model",
                "score_meta": {"explanation": explanation, "adaptive_threshold": adaptive_threshold_used},
                "timestamp": timestamp,
                "frame_index": clip_center_frame,
                "start_frame": clip_start_frame,
                "end_frame": clip_end_frame,
                "anomaly_explanation": explanation,
                "anomaly_confidence": score,
                "is_anomaly": is_anomaly,
                "frame_descriptions": [],
            }
            clips_metadata.append(clip_meta)
            all_scores.append(score)

            yield {
                "type": "clip_scored",
                "clip_id": clip_id,
                "video_clip_id": video_clip_id,
                "score": score,
                "score_source": "local_model",
                "timestamp": timestamp,
                "frame_index": clip_center_frame,
                "start_frame": clip_start_frame,
                "end_frame": clip_end_frame,
            }

        yield {
            "type": "clips_scored",
            "count": len(clips_metadata),
            "segment_start": segment_start,
            "segment_end": segment_end,
        }

        # --------------------------------------------------------------
        # PHASE 2: Select top_k candidate clips (based on local scores)
        # --------------------------------------------------------------
        adaptive_threshold = self._compute_adaptive_threshold(all_scores)
        candidate_clips = state.clip_selector.select_diverse_clips(
            clips_metadata,
            score_threshold=adaptive_threshold,   # use adaptive threshold
        )
        # Ensure we have at least top_k clips
        candidate_clips = candidate_clips[:state.top_k]

        print(f"📌 Selected {len(candidate_clips)} candidate clips for post-processing (VLM / YOLO / descriptions)")

        # --------------------------------------------------------------
        # PHASE 3: Heavy processing (VLM, YOLO, captions) ONLY for candidates
        # --------------------------------------------------------------
        for clip_meta in candidate_clips:
            # 3a: VLM scoring (if enabled) – only for these top clips
            vlm_score = None
            vlm_event_description = None
            if state.vlm_scoring_active and state.vlm_failure_count < self.config.vlm_scoring_fail_limit:
                try:
                    vlm_score, vlm_meta = self.deps.score_clip_with_vlm(
                        clip_meta["frames"],
                        self.config.openrouter_api_key,
                        clip_id=clip_meta["id"],
                    )
                    if vlm_score is not None:
                        vlm_score = max(0.0, min(1.0, vlm_score))
                        clip_meta["score"] = vlm_score          # override with VLM score
                        clip_meta["score_source"] = "vlm"
                        clip_meta["score_meta"]["vlm_model"] = vlm_meta.get("model", "unknown")
                        vlm_event_description = vlm_meta.get("event_description") or vlm_meta.get("reason")
                        clip_meta["anomaly_explanation"] = vlm_event_description or clip_meta["anomaly_explanation"]
                    else:
                        state.vlm_failure_count += 1
                except Exception as vlm_err:
                    print(f"⚠️ VLM scoring error for {clip_meta['id']}: {vlm_err}")
                    state.vlm_failure_count += 1

            # 3b: Frame descriptions (BLIP) – only for top clips
            frame_descriptions = []
            if clip_meta["frames"]:
                # only sample first and last frame for speed
                indices = [0, len(clip_meta["frames"])-1] if len(clip_meta["frames"])>1 else [0]
                for idx in indices:
                    try:
                        desc = blip_get_caption(clip_meta["frames"][idx], detailed=True)
                        frame_descriptions.append(desc)
                    except:
                        pass
            clip_meta["frame_descriptions"] = frame_descriptions

        # --------------------------------------------------------------
        # OVERRIDE CLASSIFICATION based on anomaly scores
        # --------------------------------------------------------------
        max_score = max([c["score"] for c in candidate_clips]) if candidate_clips else 0.0
        video_mae_class = state.classification_results.get('class', 'Normal')
        video_mae_conf  = state.classification_results.get('raw_confidence', 0.0)

        # VLM classification (only on first candidate clip)
        vlm_class = None
        vlm_class_conf = 0.0
        if candidate_clips and self.config.openrouter_api_key:
            try:
                first_clip = candidate_clips[0]
                mid_frames = first_clip.get("frames", [])
                if mid_frames:
                    import base64
                    from io import BytesIO
                    representative_frame = mid_frames[len(mid_frames) // 2]
                    buf = BytesIO()
                    representative_frame.convert("RGB").save(buf, format="JPEG")
                    frame_b64 = base64.b64encode(buf.getvalue()).decode("utf-8")

                    POSSIBLE = [
                        "Abuse", "Arrest", "Arson", "Assault", "Burglary",
                        "Explosion", "Fighting", "Normal", "RoadAccident",
                        "Robbery", "Shooting", "Shoplifting", "Stealing", "Vandalism"
                    ]
                    prompt = (
                        "You are a surveillance analyst. Look at this frame and classify it.\n"
                        f"Choose EXACTLY ONE from: {', '.join(POSSIBLE)}\n"
                        "Reply with ONLY the class name, nothing else."
                    )
                    import requests as _requests
                    headers = {
                        "Authorization": f"Bearer {self.config.openrouter_api_key}",
                        "Content-Type": "application/json",
                    }
                    for model_name in ["mistralai/mistral-small-3.1-24b-instruct:free",
                                        "google/gemma-3-12b-it:free",
                                        "qwen/qwen3-vl-30b-a3b-thinking"]:
                        try:
                            resp = _requests.post(
                                "https://openrouter.ai/api/v1/chat/completions",
                                headers=headers,
                                json={
                                    "model": model_name,
                                    "messages": [{"role": "user", "content": [
                                        {"type": "text", "text": prompt},
                                        {"type": "image_url", "image_url": {
                                            "url": f"data:image/jpeg;base64,{frame_b64}"
                                        }}
                                    ]}],
                                    "temperature": 0.0,
                                    "max_tokens": 20,
                                },
                                timeout=30,
                            )
                            if resp.status_code == 200:
                                raw = resp.json()["choices"][0]["message"]["content"].strip()
                                for cls in POSSIBLE:
                                    if cls.lower() in raw.lower():
                                        vlm_class = cls
                                        vlm_class_conf = 0.85
                                        break
                                if vlm_class:
                                    print(f"🔍 VLM classification: {vlm_class}")
                                    break
                        except Exception:
                            continue
            except Exception as e:
                print(f"⚠️ VLM classification failed: {e}")

<<<<<<< HEAD
        # Decision: VLM > VideoMAE > score-based
        if max_score < 0.30:
            # Score très bas → Normal sans hésitation
            final_class    = "Normal"
            override_reason = f"low anomaly scores (max={max_score:.3f})"
        elif video_mae_class != "Normal" and video_mae_conf >= 0.75:
            # VideoMAE très confiant → priorité sur VLM (évite les hallucinations VLM)
            final_class    = video_mae_class
            override_reason = f"VideoMAE confident ({video_mae_conf:.2f})"
        elif vlm_class and vlm_class != "Normal" and max_score >= 0.45:
            # VLM seulement si le score confirme l'anomalie (évite faux positifs VLM)
            final_class    = vlm_class
            override_reason = f"VLM classification ({vlm_class}) confirmed by score={max_score:.3f}"
        elif max_score >= 0.65:
            # Score élevé mais pas de consensus → Anomaly générique
            final_class    = video_mae_class if video_mae_class != "Normal" else "Anomaly"
            override_reason = f"high anomaly score ({max_score:.3f})"
        elif max_score >= 0.40:
            # Score moyen → même si VideoMAE dit Normal, on passe à Anomaly
            final_class    = video_mae_class if video_mae_class != "Normal" else "Anomaly"
=======
        # Decision
        if max_score < 0.30:
            final_class = "Normal"
            override_reason = f"low anomaly scores (max={max_score:.3f})"
        elif video_mae_class != "Normal" and video_mae_conf >= 0.75:
            final_class = video_mae_class
            override_reason = f"VideoMAE confident ({video_mae_conf:.2f})"
        elif vlm_class and vlm_class != "Normal" and max_score >= 0.45:
            final_class = vlm_class
            override_reason = f"VLM classification ({vlm_class}) confirmed by score={max_score:.3f}"
        elif max_score >= 0.65:
            final_class = video_mae_class if video_mae_class != "Normal" else "Anomaly"
            override_reason = f"high anomaly score ({max_score:.3f})"
        elif max_score >= 0.40:
            final_class = video_mae_class if video_mae_class != "Normal" else "Anomaly"
>>>>>>> c8339b58007bff0e0b1081f01784a4a7c0586713
            override_reason = f"medium score ({max_score:.3f}), VideoMAE={video_mae_class}"
        else:
            final_class = "Normal"
            override_reason = f"uncertain (max={max_score:.3f}, VideoMAE={video_mae_conf:.2f})"

        state.classification_results['class'] = final_class
        state.classification_results['segmentPredictedClass'] = final_class
        state.classification_results['override_reason'] = override_reason
        print(f"🎯 Final segment classification: {final_class} ({override_reason})")

        # --------------------------------------------------------------
        # Build final segment context (only with candidate clips as "top")
        # --------------------------------------------------------------
        anomalous_clip_count = sum(1 for c in candidate_clips if c["score"] >= adaptive_threshold)
        segment_summary_class = "Normal" if anomalous_clip_count == 0 else final_class

        vision_score = sum(c["score"] for c in candidate_clips) / max(1, len(candidate_clips))
        temporal_score = adaptive_threshold
        semantic_score = 0.9 if final_class != "Normal" else 0.1
        anomaly_score = vision_score * 0.4 + temporal_score * 0.3 + semantic_score * 0.3

        # Build scene graph placeholder
        scene_graph = {"segment_id": segment_id, "objects": [], "relations": []}

        # Add node to temporal graph
        node = {
            "id": segment_id,
            "start_frame": segment_start,
            "end_frame": segment_end,
            "timestamp": segment_time,
            "vision_score": vision_score,
            "temporal_score": temporal_score,
            "semantic_score": semantic_score,
            "anomaly_score": anomaly_score,
            "predicted_class": final_class,
            "num_clips": len(candidate_clips),
            "anomalous_clips": anomalous_clip_count,
            "scene_graph": scene_graph
        }
        state.temporal_graph["nodes"].append(node)

        if len(state.temporal_graph["nodes"]) > 1:
            prev_node = state.temporal_graph["nodes"][-2]
            edge = {
                "source": prev_node["id"],
                "target": segment_id,
                "type": "continuation",
                "time_gap": segment_time - prev_node["timestamp"],
                "similarity": 0.5
            }
            state.temporal_graph["edges"].append(edge)

        return SegmentContext(
            segment_start=segment_start,
            segment_end=segment_end,
            segment_time=segment_time,
            top_clips=candidate_clips,
            segment_predicted_class=final_class,
            anomalous_clip_count=anomalous_clip_count,
            segment_summary_class=segment_summary_class,
            representative_clips=[],
            adaptive_threshold=adaptive_threshold,
            segment_id=segment_id,
            vision_score=vision_score,
            temporal_score=temporal_score,
            semantic_score=semantic_score,
            anomaly_score=anomaly_score,
            scene_graph=scene_graph,
        )


class ClipPostprocessAgent(BaseAgent):
    name = "clip_postprocess"

    def __init__(self, config: PipelineAgentConfig, deps: PipelineAgentDeps):
        self.config = config
        self.deps = deps
        self.graph_persister = None

    def run(
        self,
        state: PipelineRuntimeState,
        segment_ctx: SegmentContext,
    ) -> Generator[JsonDict, None, SegmentContext]:
        fps = state.fps
        representative_clips: List[JsonDict] = []

        for clip_meta in segment_ctx.top_clips:
            # Use segment class for classification
            clip_classification = segment_ctx.segment_predicted_class
            if clip_meta["score"] < segment_ctx.adaptive_threshold:
                clip_classification = "Normal"

            # Determine risk level
<<<<<<< HEAD
            # Determine risk level — prend en compte la classe, pas juste le score
=======
>>>>>>> c8339b58007bff0e0b1081f01784a4a7c0586713
            HIGH_RISK_CLASSES = {"Assault", "Shooting", "Explosion", "Arson", "Robbery"}
            MEDIUM_RISK_CLASSES = {"Vandalism", "Fighting", "Abuse", "Burglary", "Stealing", "Shoplifting", "Arrest"}

            if clip_classification == "Normal":
                risk_level = "Low Risk"
            elif clip_classification in HIGH_RISK_CLASSES:
                risk_level = "High Risk"
            elif clip_classification in MEDIUM_RISK_CLASSES:
                risk_level = "Medium Risk"
            elif clip_meta["score"] >= 0.7:
                risk_level = "High Risk"
            elif clip_meta["score"] >= 0.5:
                risk_level = "Medium Risk"
            else:
                risk_level = "Low Risk"

            folder = os.path.join(state.video_output_dir, clip_meta["id"])
            os.makedirs(folder, exist_ok=True)

            # Save score information
            with open(os.path.join(folder, "score.txt"), "w") as f:
                f.write(f"Anomaly score: {clip_meta['score']:.4f}\n")
                f.write(f"Threshold used: {segment_ctx.adaptive_threshold:.4f}\n")
                f.write(f"Timestamp: {clip_meta['timestamp']:.2f}s\n")
                f.write(f"Frame range: {clip_meta['start_frame']}-{clip_meta['end_frame']}\n")
                f.write(f"Center frame: {clip_meta['frame_index']}\n")
                f.write(f"Vision score: {segment_ctx.vision_score:.4f}\n")
                f.write(f"Temporal score: {segment_ctx.temporal_score:.4f}\n")
                f.write(f"Semantic score: {segment_ctx.semantic_score:.4f}\n")
                f.write(f"Anomaly score (combined): {segment_ctx.anomaly_score:.4f}\n")

            preview_base64 = None
            caption = "No caption"
            description = "No description"
            frame_paths: List[str] = []
            frame_base64_samples: List[str] = []
            frame_captions: List[JsonDict] = []
            object_detections: List[JsonDict] = []
            object_class_counts: JsonDict = {}
            object_total_count = 0
            unique_track_ids = set()
            bounding_boxes: List[JsonDict] = []
            first_frame = None

            clip_start_sec = float(clip_meta["start_frame"] / fps) if fps > 0 else float(clip_meta["timestamp"])
            clip_end_sec = float(clip_meta["end_frame"] / fps) if fps > 0 else float(clip_meta["timestamp"])
            segment_start_sec = float(segment_ctx.segment_time)
            segment_end_sec = float(segment_ctx.segment_end / fps) if fps > 0 else float(segment_ctx.segment_time)

            temporal_context_summary = {
                "segmentWindowSec": {"start": segment_start_sec, "end": segment_end_sec},
                "clipWindowSec": {"start": clip_start_sec, "center": float(clip_meta["timestamp"]), "end": clip_end_sec},
                "beforeContextSec": {"start": max(0.0, clip_start_sec - 3.0), "end": clip_start_sec},
                "afterContextSec": {"start": clip_end_sec, "end": min(float(state.duration), clip_end_sec + 3.0)},
            }
<<<<<<< HEAD
            class_track_ids: dict = {}   # {"person": {1, 2, 3}, "car": {5}}
            # Process all frames: YOLO detection + save
=======

            # Process frames: YOLO detection only for top clips
            class_track_ids: dict = {}
>>>>>>> c8339b58007bff0e0b1081f01784a4a7c0586713
            for idx, frame in enumerate(clip_meta["frames"]):
                frame_timestamp = float(clip_meta["timestamp"] + (idx / fps if fps > 0 else 0))
                annotated_frame, frame_objects = self.deps.object_detector.detect_and_annotate(frame)
                frame_path = os.path.join(folder, f"frame_{idx}.jpg")
                annotated_frame.save(frame_path)
                rel_frame_path = os.path.relpath(frame_path, start=os.getcwd()).replace("\\", "/")
                frame_paths.append(rel_frame_path)

                if first_frame is None:
                    first_frame = frame

                if self.config.persist_frame_base64_samples and idx < self.config.frame_base64_sample_count:
                    frame_base64_samples.append(self.deps.encode_image(annotated_frame))

                if idx == 0:
                    preview_base64 = self.deps.encode_image(annotated_frame)

<<<<<<< HEAD
                frame_obj_count = len(frame_objects)

                for obj in frame_objects:
                    track_id = obj.get("trackId", -1)
                    cls_name = str(obj.get("className", "unknown"))

=======
                # Collect object info
                for obj in frame_objects:
                    track_id = obj.get("trackId", -1)
                    cls_name = str(obj.get("className", "unknown"))
>>>>>>> c8339b58007bff0e0b1081f01784a4a7c0586713
                    if track_id is not None and track_id != -1:
                        unique_track_ids.add(track_id)
                        if cls_name not in class_track_ids:
                            class_track_ids[cls_name] = set()
                        class_track_ids[cls_name].add(track_id)
<<<<<<< HEAD

                    bbox = obj.get("bbox") or [0.0, 0.0, 0.0, 0.0]
                    bbox_norm = obj.get("bboxNormalized") or [0.0, 0.0, 0.0, 0.0]
                    if not isinstance(bbox, list) or len(bbox) != 4:
                        bbox = [0.0, 0.0, 0.0, 0.0]
                    if not isinstance(bbox_norm, list) or len(bbox_norm) != 4:
                        bbox_norm = [0.0, 0.0, 0.0, 0.0]

                    bounding_boxes.append({
                        "frameIndex": int(idx),
                        "globalFrameIndex": int(clip_meta["start_frame"] + idx),
                        "timestampSec": float(frame_timestamp),
                        "classId": int(obj.get("classId", -1)),
                        "className": cls_name,
                        "confidence": float(obj.get("confidence", 0.0)),
                        "trackId": int(obj.get("trackId", -1)),
                        "bbox": [float(v) for v in bbox],
                        "bboxNormalized": [float(v) for v in bbox_norm],
                    })

                object_detections.append(
                    {
                        "frameIndex": int(idx),
                        "globalFrameIndex": int(clip_meta["start_frame"] + idx),
=======
                    bounding_boxes.append({
                        "frameIndex": idx,
                        "globalFrameIndex": clip_meta["start_frame"] + idx,
>>>>>>> c8339b58007bff0e0b1081f01784a4a7c0586713
                        "timestampSec": frame_timestamp,
                        "classId": obj.get("classId", -1),
                        "className": cls_name,
                        "confidence": obj.get("confidence", 0.0),
                        "trackId": track_id,
                        "bbox": obj.get("bbox", [0,0,0,0]),
                        "bboxNormalized": obj.get("bboxNormalized", [0,0,0,0]),
                    })
                object_detections.append({
                    "frameIndex": idx,
                    "globalFrameIndex": clip_meta["start_frame"] + idx,
                    "timestampSec": frame_timestamp,
                    "objectCount": len(frame_objects),
                    "objects": frame_objects,
                })

<<<<<<< HEAD
            # ✅ Calculer les counts uniques APRÈS la boucle
            object_class_counts = {cls: len(ids) for cls, ids in class_track_ids.items()}

            # ✅ CAPTION: Generate once from first frame using structured BLIP
            # Then generate full description using OpenRouter (no duplicate caption calls)
=======
            object_class_counts = {cls: len(ids) for cls, ids in class_track_ids.items()}
            unique_track_count = len(unique_track_ids)

            # Structured vision (BLIP or VLM) for caption
>>>>>>> c8339b58007bff0e0b1081f01784a4a7c0586713
            structured_vision = {}
            try:
                if first_frame is not None:
                    structured_vision = generate_structured_description(first_frame)
                    caption = structured_vision["caption"]
            except Exception as e:
                print(f"⚠️ Caption generation failed: {e}")
                caption = "surveillance scene"

<<<<<<< HEAD
            # ✅ Frame captions: only first 2 frames, reuse BLIP cache (very fast if already cached)
            for idx, frame in enumerate(clip_meta["frames"][: self.config.frame_caption_sample_count]):
                try:
                    fc = self.deps.generate_caption(frame)
                    frame_captions.append(
                        {
                            "frameIndex": int(idx),
                            "globalFrameIndex": int(clip_meta["start_frame"] + idx),
                            "timestampSec": float(
                                clip_meta["timestamp"] + (idx / fps if fps > 0 else 0)
                            ),
                            "caption": fc,
                        }
                    )
                except Exception:
                    continue

            # Calculate unique track count for this clip
            unique_track_count = len(unique_track_ids)



            # ===== ADD PER-TRACK THUMBNAILS =====
            tracks_dir = os.path.join(folder, "tracks")
            os.makedirs(tracks_dir, exist_ok=True)
            
            # Find first occurrence of each track from bounding_boxes
            first_bbox_per_track = {}
            for bb in bounding_boxes:
                tid = bb.get("trackId", -1)
                if tid >= 0 and tid not in first_bbox_per_track:
                    first_bbox_per_track[tid] = bb
            
            # Save thumbnails
            track_entries = []
        

            # ===== NEO4J WRITING =====
=======
            # Generate detailed description with OpenRouter
>>>>>>> c8339b58007bff0e0b1081f01784a4a7c0586713
            try:
                # Use VLM explanation if already available, else generate fresh
                existing_vlm_explanation = clip_meta.get("anomaly_explanation", "")
                if existing_vlm_explanation and len(existing_vlm_explanation) > 30 and "score:" not in existing_vlm_explanation.lower():
                    description = self.deps.generate_description(
                        caption=existing_vlm_explanation,
                        score=clip_meta["score"],
                        classification=clip_classification,
                        preview_base64=preview_base64 or "",
                        api_key=self.config.openrouter_api_key,
                        temporal_context=temporal_context_summary,
                        structured_vision=structured_vision,
                    )
                else:
                    description = self.deps.generate_description(
                        caption=caption,
                        score=clip_meta["score"],
                        classification=clip_classification,
                        preview_base64=preview_base64 or "",
                        api_key=self.config.openrouter_api_key,
                        temporal_context=temporal_context_summary,
                        structured_vision=structured_vision,
                    )
            except Exception as e:
                description = caption

            # Save event to Node backend
            event_payload = {
                "clipId": clip_meta["id"],
                "videoClipId": clip_meta.get("video_clip_id"),
                "videoName": state.video_name,
                "scoreSource": clip_meta.get("score_source", "local_model"),
                "scoreMeta": clip_meta.get("score_meta", {}),
                "classification": clip_classification,
                "caption": caption,
                "detailed_description": structured_vision.get("caption", caption),
                "anomaly_explanation": clip_meta.get("anomaly_explanation", ""),
                "anomaly_confidence": clip_meta.get("anomaly_confidence", clip_meta["score"]),
                "visual_objects": structured_vision.get("objects", []),
                "visual_actions": structured_vision.get("actions", []),
                "anomaly_hints": structured_vision.get("anomaly_hints", []),
                "frame_descriptions": clip_meta.get("frame_descriptions", []),
                "clipTimestampSec": float(clip_meta["timestamp"]),
                "segmentStartFrame": int(segment_ctx.segment_start),
                "segmentEndFrame": int(segment_ctx.segment_end),
                "segmentStartSec": segment_start_sec,
                "segmentEndSec": segment_end_sec,
                "startFrame": int(clip_meta["start_frame"]),
                "endFrame": int(clip_meta["end_frame"]),
                "centerFrame": int(clip_meta["frame_index"]),
                "clipStartSec": clip_start_sec,
                "clipEndSec": clip_end_sec,
                "fps": float(fps),
                "clipLength": int(state.clip_length),
                "stride": int(state.stride),
                "topK": int(state.top_k),
                "videoDurationSec": float(state.duration),
                "videoTotalFrames": int(state.total_frames),
                "frameCountSaved": len(clip_meta["frames"]),
                "framePaths": frame_paths,
                "frameUrls": [self.deps.to_public_url(p, base_url=state.public_base_url) for p in frame_paths],
                "frameBase64Samples": frame_base64_samples if self.config.persist_frame_base64_samples else [],
                "frameCaptions": frame_captions,
                "objectDetections": object_detections,
                "boundingBoxes": bounding_boxes,
                "objectDetectionSummary": {"totalDetections": unique_track_count, "classes": object_class_counts},
                "temporalContext": temporal_context_summary,
<<<<<<< HEAD
                "objectDetectorModel": (
                    self.config.yolo_model if hasattr(self.deps.object_detector, "model") else None
                ),
=======
                "objectDetectorModel": self.config.yolo_model,
>>>>>>> c8339b58007bff0e0b1081f01784a4a7c0586713
                "previewBase64": preview_base64 if self.config.persist_preview_base64 else None,
                "isAnomalousClip": bool(clip_meta["score"] >= segment_ctx.adaptive_threshold),
                "gnn_scores": {
                    "vision_score": segment_ctx.vision_score,
                    "temporal_score": segment_ctx.temporal_score,
                    "semantic_score": segment_ctx.semantic_score,
                    "anomaly_score": segment_ctx.anomaly_score,
                },
                "risk_level": risk_level,
            }

            self.deps.save_abnormal_event(
                video_name=state.video_name,
                event_name=clip_classification,
                description=description,
                score=clip_meta["score"],
                extra_data=event_payload,
            )

            representative = {
                "id": clip_meta["id"],
                "video_clip_id": clip_meta.get("video_clip_id"),
                "score": clip_meta["score"],
                "score_source": clip_meta.get("score_source", "local_model"),
                "score_meta": clip_meta.get("score_meta", {}),
                "caption": caption,
                "description": description,
                "timestamp": clip_meta["timestamp"],
                "frame_index": clip_meta["frame_index"],
                "start_frame": clip_meta["start_frame"],
                "end_frame": clip_meta["end_frame"],
                "frame_paths": frame_paths,
                "frame_captions": frame_captions,
                "object_detections": object_detections,
                "bounding_boxes": bounding_boxes,
                "object_detection_summary": {"totalDetections": unique_track_count, "classes": object_class_counts},
                "preview_base64": preview_base64,
                "classification": clip_classification,
                "fps": fps,
                "temporal_context": temporal_context_summary,
            }
            representative_clips.append(representative)

            yield {
                "type": "clip_result",
                "clip_id": clip_meta["id"],
                "video_clip_id": clip_meta.get("video_clip_id"),
                "score": clip_meta["score"],
                "score_source": clip_meta.get("score_source", "local_model"),
                "caption": caption,
                "description": description,
                "image_url": f"data:image/jpeg;base64,{preview_base64}" if preview_base64 else None,
                "preview_base64": preview_base64,
                "classification": clip_classification,
                "timestamp": clip_meta["timestamp"],
                "frame_index": clip_meta["frame_index"],
                "start_frame": clip_meta["start_frame"],
                "end_frame": clip_meta["end_frame"],
                "frame_paths": frame_paths,
                "frame_captions": frame_captions,
                "object_detections": object_detections,
                "bounding_boxes": bounding_boxes,
                "object_detection_summary": {"totalDetections": unique_track_count, "classes": object_class_counts},
                "fps": fps,
                "temporal_context": temporal_context_summary,
                "is_anomalous_clip": bool(clip_meta["score"] >= segment_ctx.adaptive_threshold),
                "adaptive_threshold": float(segment_ctx.adaptive_threshold),
                "segment_summary_class": segment_ctx.segment_summary_class,
                "segment_predicted_class": segment_ctx.segment_predicted_class,
                "fixed_threshold": float(self.config.anomaly_threshold),
                "anomalous_clips_in_segment": int(segment_ctx.anomalous_clip_count),
                "gnn_vision_score": segment_ctx.vision_score,
                "gnn_temporal_score": segment_ctx.temporal_score,
                "gnn_semantic_score": segment_ctx.semantic_score,
                "gnn_anomaly_score": segment_ctx.anomaly_score,
            }

        segment_ctx.representative_clips = representative_clips

        print("\n=== Classification Results ===")
        print({
            "class": segment_ctx.segment_summary_class,
            "segmentPredictedClass": segment_ctx.segment_predicted_class,
            "anomalousClips": segment_ctx.anomalous_clip_count,
            "adaptive_threshold": segment_ctx.adaptive_threshold,
            "fixed_threshold": self.config.anomaly_threshold,
            "vision_score": segment_ctx.vision_score,
            "temporal_score": segment_ctx.temporal_score,
            "semantic_score": segment_ctx.semantic_score,
            "anomaly_score": segment_ctx.anomaly_score,
        })
        print("\n=== Top Clips ===")
        for clip in representative_clips:
            print(f"📌 Clip {clip['id']}")
            print(f"⏱️ Timestamp: {clip['timestamp']:.2f}s")
            print(f"📊 Score: {clip['score']:.4f}")
            print(f"🧠 Score source: {clip.get('score_source', 'local_model')}")
            print(f"🎞️ Frame range: {clip['start_frame']}-{clip['end_frame']}")
            print(f"🎯 Center frame: {clip['frame_index']}")
            print(f"🏷️ Classification: {clip['classification']}")
            print(f"📝 Caption: {clip['caption']}")
            print(f"📋 Description:\n{clip['description']}")
            print("----------")
        print("\n====================\n")

        return segment_ctx


class VideoPipelineOrchestrator:
    def __init__(self, config: PipelineAgentConfig, deps: PipelineAgentDeps):
        self.config = config
        self.deps = deps
        self.bootstrap_agent = PipelineBootstrapAgent(config, deps)
        self.segment_scoring_agent = SegmentScoringAgent(config, deps)
        self.clip_postprocess_agent = ClipPostprocessAgent(config, deps)

    def run(
        self,
        video_path: str,
        anomaly_model_path: str,
        output_dir: str,
        segment_duration_sec: int = 30,
    ) -> Generator[JsonDict, None, None]:
        state = self.bootstrap_agent.run(
            video_path=video_path,
            anomaly_model_path=anomaly_model_path,
            output_dir=output_dir,
            segment_duration_sec=segment_duration_sec,
        )

        yield {
            "type": "video_metadata",
            "fps": state.fps,
            "total_frames": state.total_frames,
            "duration": state.duration,
            "width": state.video_info.get("width", 0),
            "height": state.video_info.get("height", 0),
            "total_segments": state.total_segments,
        }

        processed_segments = 0
        processed_clips = 0
        anomalous_clips = 0

        for segment_index, segment_start in enumerate(
            range(0, state.total_frames, max(1, state.segment_length_frames)),
            start=1,
        ):
            yield {
                "type": "segment_progress",
                "phase": "started",
                "segment_index": segment_index,
                "total_segments": state.total_segments,
                "progress_ratio": float((segment_index - 1) / max(1, state.total_segments)),
                "progress_percent": float(100.0 * (segment_index - 1) / max(1, state.total_segments)),
            }
            segment_ctx = yield from self.segment_scoring_agent.run(state, segment_start)
            segment_ctx = yield from self.clip_postprocess_agent.run(state, segment_ctx)
            processed_segments += 1
            processed_clips += len(segment_ctx.representative_clips)
            anomalous_clips += sum(
                1
                for clip in segment_ctx.representative_clips
                if float(clip.get("score", 0.0)) >= segment_ctx.adaptive_threshold
            )
            yield {
                "type": "segment_done",
                "segment_start": segment_ctx.segment_start,
                "segment_end": segment_ctx.segment_end,
            }
            yield {
                "type": "segment_progress",
                "phase": "completed",
                "segment_index": segment_index,
                "total_segments": state.total_segments,
                "progress_ratio": float(processed_segments / max(1, state.total_segments)),
                "progress_percent": float(100.0 * processed_segments / max(1, state.total_segments)),
                "processed_segments": processed_segments,
                "processed_clips": processed_clips,
                "anomalous_clips": anomalous_clips,
            }

        yield {
            "type": "analysis_complete",
            "success": True,
            "video_name": state.video_name,
            "processed_segments": processed_segments,
            "total_segments": state.total_segments,
            "processed_clips": processed_clips,
            "anomalous_clips": anomalous_clips,
            "vlm_scoring_active_final": bool(state.vlm_scoring_active),
            "vlm_failures": int(state.vlm_failure_count),
        }