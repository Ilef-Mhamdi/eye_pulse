from dataclasses import dataclass
from typing import Any, Callable, Dict, List, Optional, Tuple

import requests
from neo4j import GraphDatabase
import re
import os



JsonDict = Dict[str, Any]


@dataclass
class ChatAgentConfig:
    openrouter_api_key: str
    openrouter_base_url: str
    openrouter_models: List[str]
    llm_db_context_limit: int
    rag_candidate_limit: int
    rag_top_k: int
    rag_image_top_k: int
    temperature: float = 0.3
    timeout_sec: int = 45
    http_referer: str = "http://localhost:5000"
    app_title: str = "Anomalens Backend"
    fallback_providers: list = None  

@dataclass
class ChatAgentDeps:
    extract_target_video_name: Callable[[JsonDict, JsonDict], Optional[str]]
    format_context_for_prompt: Callable[[JsonDict], str]
    fetch_recent_historique_events: Callable[..., List[JsonDict]]
    retrieve_relevant_events: Callable[[str, List[JsonDict], int], List[JsonDict]]
    rerank_events_by_timestamps: Callable[[str, List[JsonDict]], List[JsonDict]]
    format_historique_for_prompt: Callable[[List[JsonDict]], str]
    collect_evidence_frames: Callable[[List[JsonDict]], List[JsonDict]]
    collect_user_message_images: Callable[[str], Tuple[List[Any], List[str]]]
    should_send_multimodal: Callable[[str, List[JsonDict]], bool]
    normalize_user_image_item: Callable[[Any], Optional[JsonDict]]
    image_url_to_base64: Callable[[str], Optional[str]]
    to_public_url: Callable[[str], str]
    safe_float: Callable[..., float]
    model_supports_images: Callable[[str], bool]
    local_rag_fallback_answer: Callable[[str, List[JsonDict]], str]


@dataclass
class ChatPrepState:
    data: JsonDict
    user_message: str
    history: List[JsonDict]
    context: JsonDict
    target_video_name: Optional[str]
    context_summary: str
    rag_events: List[JsonDict]
    db_context_summary: str
    evidence_frames: List[JsonDict]
    user_message_images: List[Any]
    image_input_errors: List[str]
    explicit_image_query: bool
    want_multimodal: bool


class BaseAgent:
    name = "base"

    def run(self, *args, **kwargs):
        raise NotImplementedError


class ChatPreparationAgent(BaseAgent):
    name = "chat_preparation"

    def __init__(self, config: ChatAgentConfig, deps: ChatAgentDeps):
        self.config = config
        self.deps = deps

    def run(self, data: JsonDict) -> ChatPrepState:
        user_message = str((data or {}).get("message") or "").strip()
        raw_history = (data or {}).get("history", [])
        raw_context = (data or {}).get("context") or {}
        history = raw_history if isinstance(raw_history, list) else []
        context = raw_context if isinstance(raw_context, dict) else {}

        target_video_name = self.deps.extract_target_video_name(data or {}, context)
        context_summary = self.deps.format_context_for_prompt(context)

        # ========== NEW: Graph RAG Retrieval ==========
        graph_events = []
        if self._is_visual_query(user_message):
            graph_events = self._query_neo4j_graph(user_message, target_video_name)
        
        # Traditional DB events (fallback)
        db_events = self.deps.fetch_recent_historique_events(
            limit=max(self.config.llm_db_context_limit, self.config.rag_candidate_limit),
            video_name=target_video_name,
        )
        
        # Merge: Graph events get priority for visual queries
        if graph_events:
            rag_events = graph_events + [e for e in db_events if e not in graph_events][:self.config.rag_top_k]
        else:
            rag_events = self.deps.retrieve_relevant_events(
                user_message, db_events, top_k=self.config.rag_top_k
            )
        
        rag_events = self.deps.rerank_events_by_timestamps(user_message, rag_events)
        db_context_summary = self.deps.format_historique_for_prompt(rag_events)
        evidence_frames = self.deps.collect_evidence_frames(rag_events)
        
        # ========== NEW: Extract track-specific video clips ==========
        track_match = re.search(r'(?:show|find|get|track|person).*?(?:track|id|person)[\s:]*(\d+)', user_message, re.IGNORECASE)
        clothing_match = re.search(r'(red|blue|green|yellow|black|white|gray|grey|pink|purple|orange|brown)\s*(?:shirt|tshirt|hoodie|jacket|clothing)', user_message, re.IGNORECASE)
        
        if track_match:
            track_id = int(track_match.group(1))
            clip_path = self._extract_track_clip(track_id, target_video_name)
            if clip_path:
                evidence_frames.append({
                    "frameUrl": f"/output_clips/tracks/track_{track_id}_clip.mp4",
                    "type": "video_clip",
                    "trackId": track_id,
                    "isVideo": True
                })
        elif clothing_match:
            clothing_color = clothing_match.group(1)
            clothing_type = clothing_match.group(2)
            track_results = self._find_tracks_by_clothing(clothing_color, clothing_type, target_video_name)
            for track in track_results[:3]:
                evidence_frames.append({
                    "frameUrl": track.get("thumbnail"),
                    "trackId": track.get("trackId"),
                    "color": clothing_color,
                    "type": "track_thumbnail"
                })

        user_message_images, image_input_errors = self.deps.collect_user_message_images(user_message)
        explicit_image_query = bool(user_message_images)
        want_multimodal = self.deps.should_send_multimodal(user_message, rag_events) or explicit_image_query

        return ChatPrepState(
            data=data or {},
            user_message=user_message,
            history=history,
            context=context,
            target_video_name=target_video_name,
            context_summary=context_summary,
            rag_events=rag_events,
            db_context_summary=db_context_summary,
            evidence_frames=evidence_frames,
            user_message_images=user_message_images,
            image_input_errors=image_input_errors,
            explicit_image_query=explicit_image_query,
            want_multimodal=want_multimodal,
        )

    def _is_visual_query(self, message):
        visual_keywords = ['wears', 'wearing', 'tshirt', 'shirt', 'color', 'clothing', 
                        'person', 'track', 'doing', 'action', 'movement', 'red', 'blue', 'green']
        return any(kw in message.lower() for kw in visual_keywords)

    def _query_neo4j_graph(self, query, video_name):
        """Execute Cypher query against Neo4j for visual attribute search"""
        try:
            driver = GraphDatabase.driver(
                os.getenv("NEO4J_URI", "bolt://localhost:7687"),
                auth=(os.getenv("NEO4J_USER", "neo4j"), os.getenv("NEO4J_PASSWORD", "password"))
            )
            
            with driver.session() as session:
                # Extract colors from query
                colors = re.findall(r'(red|blue|green|yellow|black|white|gray|pink|purple)', query.lower())
                color = colors[0] if colors else None
                
                if color:
                    result = session.run("""
                        MATCH (t:Track {videoName: $video_name})-[:HAS_ATTRIBUTE]->(a:Attribute {type: 'clothing_color', value: $color})
                        MATCH (t)-[:APPEARS_IN]->(f:Frame)
                        MATCH (c:Clip {videoName: $video_name})-[:CONTAINS_FRAME]->(f)
                        RETURN t.trackId as trackId, 
                            collect(DISTINCT f.timestamp) as timestamps,
                            collect(DISTINCT c.clipId) as clipIds,
                            t.firstThumbnail as thumbnail,
                            count(f) as frameCount
                        ORDER BY frameCount DESC
                        LIMIT 5
                    """, {"video_name": video_name, "color": color})
                    
                    events = []
                    for record in result:
                        events.append({
                            "eventName": f"Person_Track_{record['trackId']}",
                            "classification": "Tracked_Person",
                            "caption": f"Person wearing {color} clothing, appears at {len(record['timestamps'])} frames",
                            "description": f"Tracked person {record['trackId']} wearing {color} colored clothing",
                            "clipTimestampSec": record['timestamps'][0] if record['timestamps'] else 0,
                            "score": 0.85,
                            "frameUrls": [record['thumbnail']] if record['thumbnail'] else [],
                            "trackId": record['trackId'],
                            "videoName": video_name,
                            "clipIds": record['clipIds'],
                            "_graph_result": True
                        })
                    return events
        except Exception as e:
            print(f"⚠️ Neo4j query failed: {e}")
        return []

    def _extract_track_clip(self, track_id, video_name):
        """Extract video clip for a specific tracked person"""
        import subprocess
        import os
        
        # Find the original video path
        video_path = os.path.join(UPLOAD_FOLDER, video_name) if video_name else None
        if not video_path or not os.path.exists(video_path):
            return None
        
        # Get track timestamps from Neo4j
        try:
            driver = GraphDatabase.driver(
                os.getenv("NEO4J_URI", "bolt://localhost:7687"),
                auth=(os.getenv("NEO4J_USER", "neo4j"), os.getenv("NEO4J_PASSWORD", "password"))
            )
            with driver.session() as session:
                result = session.run("""
                    MATCH (t:Track {trackId: $track_id, videoName: $video_name})-[:APPEARS_IN]->(f:Frame)
                    RETURN min(f.timestamp) as start_ts, max(f.timestamp) as end_ts
                """, {"track_id": track_id, "video_name": video_name})
                record = result.single()
                if record:
                    start_ts = max(0, record['start_ts'] - 2)  # 2 sec buffer
                    end_ts = record['end_ts'] + 2
                    
                    output_path = os.path.join(OUTPUT_CLIP_FOLDER, "tracks", f"track_{track_id}_clip.mp4")
                    os.makedirs(os.path.dirname(output_path), exist_ok=True)
                    
                    cmd = [
                        'ffmpeg', '-y', '-i', video_path,
                        '-ss', str(start_ts), '-to', str(end_ts),
                        '-c', 'copy', output_path
                    ]
                    subprocess.run(cmd, capture_output=True)
                    return output_path if os.path.exists(output_path) else None
        except Exception as e:
            print(f"⚠️ Track clip extraction failed: {e}")
        return None

    def _find_tracks_by_clothing(self, color, clothing_type, video_name):
        """Find tracks by clothing color and type"""
        try:
            driver = GraphDatabase.driver(
                os.getenv("NEO4J_URI", "bolt://localhost:7687"),
                auth=(os.getenv("NEO4J_USER", "neo4j"), os.getenv("NEO4J_PASSWORD", "password"))
            )
            with driver.session() as session:
                result = session.run("""
                    MATCH (t:Track {videoName: $video_name})-[:HAS_ATTRIBUTE]->(a:Attribute)
                    WHERE (a.type = 'clothing_color' AND a.value CONTAINS $color)
                    OR (a.type = 'clothing_type' AND a.value CONTAINS $clothing)
                    RETURN DISTINCT t.trackId as trackId, 
                        t.firstThumbnail as thumbnail,
                        collect(DISTINCT a.value) as attributes
                    LIMIT 5
                """, {"video_name": video_name, "color": color, "clothing": clothing_type})
                
                return [{"trackId": r['trackId'], "thumbnail": r['thumbnail'], "attributes": r['attributes']} for r in result]
        except Exception as e:
            print(f"⚠️ Clothing search failed: {e}")
        return []


class ChatPromptBuilderAgent(BaseAgent):
    name = "chat_prompt_builder"

    def __init__(self, config: ChatAgentConfig, deps: ChatAgentDeps):
        self.config = config
        self.deps = deps

    def run(self, state: ChatPrepState) -> List[JsonDict]:
        system_prompt = (
            "You are EyePulse AI, a professional surveillance video analysis assistant.\n\n"
            "RULES:\n"
            "- Always ground answers in the provided detection data (clips, scores, timestamps, captions)\n"
            "- Never say there is no information if detection events exist in context\n"
            "- Describe events chronologically with specific timestamps (e.g. 'at 12.3s')\n"
            "- Classify risk level: score <0.4 = Low, 0.4-0.7 = Medium, >0.7 = High\n"
            "- Mention clip IDs, classifications, and detected objects when available\n"
            "- Respond in the user's language (French if they write French, English if English)\n"
            "- Use short paragraphs or bullet lists when describing multiple events\n"
            "- End anomaly summaries with a concrete recommended action\n"
            "- Tone: precise, professional, confident — like a senior security analyst\n"
        )
        if state.explicit_image_query:
            system_prompt += (
                " IMPORTANT: user provided one or more explicit images. "
                "You MUST analyze those images visually first. "
                "Do NOT answer only from historical context. "
                "Do NOT say you cannot access the image if an image was attached in the request."
            )

        messages: List[JsonDict] = [{"role": "system", "content": system_prompt}]
        if state.explicit_image_query:
            messages.append(
                {
                    "role": "system",
                    "content": (
                        "Mode image-only: prioritize direct visual analysis of attached images. "
                        "Use historical context only as secondary support."
                    ),
                }
            )
        else:
            messages.append({"role": "system", "content": state.context_summary})
            messages.append({"role": "system", "content": state.db_context_summary})

        if not state.explicit_image_query:
            for item in state.history[-20:]:
                if not isinstance(item, dict):
                    continue
                role = item.get("role")
                content = item.get("content")
                if role in {"user", "assistant"} and isinstance(content, str) and content.strip():
                    messages.append({"role": role, "content": content.strip()})

        if not messages or messages[-1].get("role") != "user":
            messages.append({"role": "user", "content": state.user_message})

        if state.want_multimodal:
            last_message = messages[-1] if messages else None
            if (
                isinstance(last_message, dict)
                and last_message.get("role") == "user"
                and last_message.get("content") == state.user_message
            ):
                messages.pop()

            multimodal_instruction = (
                "Question utilisateur: "
                f"{state.user_message}\n\n"
                "Instruction: fais une analyse visuelle des images fournies. "
                "Base ta réponse d'abord sur ce que tu vois réellement dans les images. "
                "Considère que les images sont déjà jointes au message."
            )
            if not state.explicit_image_query:
                multimodal_instruction += f"\n\nScènes récupérées (RAG):\n{state.db_context_summary}"

            multimodal_parts: List[JsonDict] = [{"type": "text", "text": multimodal_instruction}]

            for img in state.user_message_images:
                normalized_img = self.deps.normalize_user_image_item(img)
                if not normalized_img:
                    continue
                source_url = normalized_img.get("sourceUrl")
                image_url = normalized_img.get("imageUrl")
                if not isinstance(image_url, str) or not image_url.strip():
                    continue
                multimodal_parts.append(
                    {
                        "type": "text",
                        "text": f"Image fournie par l'utilisateur: {source_url}",
                    }
                )
                multimodal_parts.append(
                    {
                        "type": "image_url",
                        "image_url": {"url": image_url},
                    }
                )

            if not state.explicit_image_query:
                added_images = 0
                for ev_frame in state.evidence_frames:
                    if added_images >= self.config.rag_image_top_k:
                        break
                    if not isinstance(ev_frame, dict):
                        continue
                    raw_frame_url = str(ev_frame.get("frameUrl") or "").strip()
                    if not raw_frame_url:
                        continue

                    image_payload_url = raw_frame_url
                    if raw_frame_url.startswith(("http://", "https://")):
                        inline_b64 = self.deps.image_url_to_base64(raw_frame_url)
                        if inline_b64:
                            image_payload_url = f"data:image/jpeg;base64,{inline_b64}"
                    elif not raw_frame_url.startswith("data:image/"):
                        candidate_public = self.deps.to_public_url(raw_frame_url)
                        inline_b64 = self.deps.image_url_to_base64(candidate_public)
                        image_payload_url = (
                            f"data:image/jpeg;base64,{inline_b64}" if inline_b64 else candidate_public
                        )

                    multimodal_parts.append(
                        {
                            "type": "text",
                            "text": (
                                f"Scene video={ev_frame.get('videoName')} | "
                                f"video_clip_id={ev_frame.get('videoClipId')} | clip_id={ev_frame.get('clipId')} | "
                                f"t={self.deps.safe_float(ev_frame.get('timestampSec')):.2f}s | "
                                f"score={self.deps.safe_float(ev_frame.get('score')):.4f} | "
                                f"class={ev_frame.get('classification')}\n"
                                f"caption={ev_frame.get('caption')}"
                            ),
                        }
                    )
                    multimodal_parts.append(
                        {
                            "type": "image_url",
                            "image_url": {"url": image_payload_url},
                        }
                    )
                    added_images += 1

            messages.append({"role": "user", "content": multimodal_parts})

        return messages


@dataclass
class LLMRunResult:
    ok: bool
    payload: Optional[JsonDict]
    last_error: Optional[str]
    attempted_models: List[str]
class MultiProviderChatAgent(BaseAgent):
    """Essaie OpenRouter, puis Groq, puis Gemini dans l'ordre."""
    name = "multi_provider_chat"

    def __init__(self, config: ChatAgentConfig, deps: ChatAgentDeps):
        self.config = config
        self.deps = deps

    def _build_providers(self) -> list:
        providers = []
        if self.config.openrouter_api_key:
            providers.append({
                "name": "openrouter",
                "base_url": self.config.openrouter_base_url,
                "api_key": self.config.openrouter_api_key,
                "models": self.config.openrouter_models,
                "headers_extra": {
                    "HTTP-Referer": self.config.http_referer,
                    "X-Title": self.config.app_title,
                },
            })
        for p in (self.config.fallback_providers or []):
            if p.get("api_key") and p.get("base_url") and p.get("models"):
                providers.append(p)
        return providers

    def _try_provider(self, provider: dict, state, messages: list) -> LLMRunResult:
        base_url = provider["base_url"].rstrip("/")
        headers = {
            "Authorization": f"Bearer {provider['api_key']}",
            "Content-Type": "application/json",
            **provider.get("headers_extra", {}),
        }
        last_error = None
        attempted = []

        for model_name in provider["models"]:
            attempted.append(model_name)
            payload_messages = messages

            if state.want_multimodal and not self.deps.model_supports_images(model_name):
                if state.explicit_image_query:
                    last_error = f"Model {model_name} ne supporte pas les images"
                    continue
                payload_messages = [
                    m for m in messages
                    if not (m.get("role") == "user" and isinstance(m.get("content"), list))
                ]
                payload_messages.append({
                    "role": "user",
                    "content": f"{state.user_message}\n\nUtilise le contexte pour décrire les scènes.",
                })

            payload = {
                "model": model_name,
                "messages": payload_messages,
                "temperature": self.config.temperature,
            }

            try:
                response = requests.post(
                    f"{base_url}/chat/completions",
                    headers=headers,
                    json=payload,
                    timeout=self.config.timeout_sec,
                )
            except Exception as e:
                last_error = str(e)
                print(f"⚠️ [{provider['name']}] {model_name}: {e}")
                continue

            try:
                resp_data = response.json()
            except ValueError:
                resp_data = {"raw": response.text}

            if 200 <= response.status_code < 300:
                choices = resp_data.get("choices") if isinstance(resp_data, dict) else None
                if choices:
                    content = choices[0].get("message", {}).get("content", "").strip()
                    if content:
                        return LLMRunResult(
                            ok=True,
                            payload={
                                "response": content,
                                "model": f"{provider['name']}/{model_name}",
                                "evidence_frames": state.evidence_frames,
                                "used_multimodal": any(
                                    m.get("role") == "user" and isinstance(m.get("content"), list)
                                    for m in payload_messages
                                ),
                            },
                            last_error=None,
                            attempted_models=attempted,
                        )
                last_error = "Format de réponse inattendu"
                continue

            error_msg = (resp_data.get("error", {}).get("message") if isinstance(resp_data, dict) else None)
            last_error = f"{response.status_code} {error_msg or str(resp_data)[:200]}"
            if response.status_code in {400, 404, 408, 429, 500, 502, 503, 504}:
                continue
            break

        return LLMRunResult(ok=False, payload=None, last_error=last_error, attempted_models=attempted)

    def run(self, state, messages: list) -> LLMRunResult:
        all_attempted = []
        last_error = "Aucun provider configuré"

        for provider in self._build_providers():
            print(f"🔄 Essai provider: {provider['name']}")
            result = self._try_provider(provider, state, messages)
            all_attempted.extend(result.attempted_models)
            if result.ok:
                print(f"✅ Succès: {provider['name']}")
                return result
            last_error = result.last_error
            print(f"⚠️ {provider['name']} échoué: {last_error}")

        return LLMRunResult(ok=False, payload=None, last_error=last_error, attempted_models=all_attempted)

class OpenRouterChatAgent(BaseAgent):
    name = "openrouter_chat"

    def __init__(self, config: ChatAgentConfig, deps: ChatAgentDeps):
        self.config = config
        self.deps = deps

    def run(self, state: ChatPrepState, messages: List[JsonDict]) -> LLMRunResult:
        headers = {
            "Authorization": f"Bearer {self.config.openrouter_api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": self.config.http_referer,
            "X-Title": self.config.app_title,
        }

        last_error = None
        attempted_models: List[str] = []

        try:
            for model_name in self.config.openrouter_models:
                attempted_models.append(model_name)
                payload_messages = messages

                if state.want_multimodal and not self.deps.model_supports_images(model_name):
                    if state.explicit_image_query:
                        last_error = f"Model does not support image input: {model_name}"
                        continue

                    payload_messages = [
                        m
                        for m in messages
                        if not (m.get("role") == "user" and isinstance(m.get("content"), list))
                    ]
                    payload_messages.append(
                        {
                            "role": "user",
                            "content": (
                                f"{state.user_message}\n\n"
                                "Use the retrieved context summaries and captions to describe scenes chronologically."
                            ),
                        }
                    )

                payload = {
                    "model": model_name,
                    "messages": payload_messages,
                    "temperature": self.config.temperature,
                }
                response = requests.post(
                    f"{self.config.openrouter_base_url}/chat/completions",
                    headers=headers,
                    json=payload,
                    timeout=self.config.timeout_sec,
                )

                try:
                    resp_data = response.json()
                except ValueError:
                    resp_data = {"raw": response.text}

                if 200 <= response.status_code < 300:
                    choices = resp_data.get("choices") if isinstance(resp_data, dict) else None
                    if choices and len(choices) > 0:
                        content = choices[0].get("message", {}).get("content", "").strip()
                        if content:
                            return LLMRunResult(
                                ok=True,
                                payload={
                                    "response": content,
                                    "model": model_name,
                                    "evidence_frames": state.evidence_frames,
                                    "used_multimodal": bool(
                                        any(
                                            m.get("role") == "user" and isinstance(m.get("content"), list)
                                            for m in payload_messages
                                        )
                                    ),
                                },
                                last_error=None,
                                attempted_models=attempted_models,
                            )
                    last_error = "Unexpected response format from OpenRouter"
                    continue

                error_message = (
                    resp_data.get("error", {}).get("message")
                    if isinstance(resp_data, dict)
                    else None
                )
                last_error = f"{response.status_code} {error_message or str(resp_data)}"

                if response.status_code in {400, 404, 408, 409, 429, 500, 502, 503, 504}:
                    continue
                break

            return LLMRunResult(
                ok=False,
                payload=None,
                last_error=last_error or "Unknown OpenRouter error",
                attempted_models=attempted_models,
            )
        except Exception as exc:
            return LLMRunResult(
                ok=False,
                payload=None,
                last_error=str(exc),
                attempted_models=attempted_models,
            )


class ChatFallbackAgent(BaseAgent):
    name = "chat_fallback"

    def __init__(self, deps: ChatAgentDeps):
        self.deps = deps

    def run(self, state: ChatPrepState, last_error: str, attempted_models=None):
        response = self._build_professional_answer(state)
        if state.explicit_image_query:
            response = (
                "Je n'ai pas pu effectuer l'analyse visuelle (LLM indisponible). "
                "Voici ce que je sais à partir des données détectées :\n\n" + response
            )
        payload = {
            "response": response,
            "fallback": True,
            "fallback_reason": f"LLM unavailable: {last_error}",
            "evidence_frames": state.evidence_frames,
        }
        if attempted_models:
            payload["models_tried"] = attempted_models
        return payload

    def _build_professional_answer(self, state: ChatPrepState) -> str:
        events = state.rag_events
        user_msg = state.user_message.lower()
        sf = self.deps.safe_float

        if not events:
            return (
                "Aucun événement détecté n'est disponible pour cette vidéo. "
                "Lancez d'abord l'analyse vidéo via le pipeline de détection."
            )

        ordered = sorted(
            [ev for ev in events if isinstance(ev, dict)],
            key=lambda ev: sf(ev.get("clipTimestampSec"), 1e9),
        )

        # Detect intent
        is_count   = any(k in user_msg for k in ["combien", "how many", "nombre", "count"])
        is_worst   = any(k in user_msg for k in ["worst", "pire", "dangerous", "highest", "plus élevé", "most"])
        is_summary = any(k in user_msg for k in ["résumé", "summary", "happened", "passé", "quoi", "what", "latest", "récent"])
        specific_class = next(
            (c for c in ["Fighting","Assault","Robbery","Vandalism","Shoplifting","Arson","Shooting","Burglary","Normal"]
             if c.lower() in user_msg), None
        )

        lines = []

        if is_count:
            high = sum(1 for e in ordered if sf(e.get("score")) > 0.70)
            med  = sum(1 for e in ordered if 0.40 < sf(e.get("score")) <= 0.70)
            low  = sum(1 for e in ordered if sf(e.get("score")) <= 0.40)
            lines += [
                f"**{len(ordered)} clips analysés au total :**",
                f"- 🔴 Risque élevé  (score > 0.70) : **{high} clips**",
                f"- 🟠 Risque modéré (score 0.40–0.70) : **{med} clips**",
                f"- 🟢 Normal        (score ≤ 0.40) : **{low} clips**",
            ]

        elif is_worst:
            top3 = sorted(ordered, key=lambda e: sf(e.get("score"), 0), reverse=True)[:3]
            lines.append("**Top 3 anomalies les plus critiques :**\n")
            for i, ev in enumerate(top3, 1):
                score = sf(ev.get("score"))
                ts    = sf(ev.get("clipTimestampSec"))
                cls   = ev.get("classification") or ev.get("eventName") or "Inconnu"
                cap   = ev.get("caption") or ""
                desc  = (ev.get("description") or "")[:200]
                risk  = "🔴 ÉLEVÉ" if score > 0.7 else "🟠 MODÉRÉ" if score > 0.4 else "🟢 FAIBLE"
                lines.append(f"**{i}. {cls}** — t={ts:.1f}s | Score: {score:.2f} | Risque: {risk}")
                if cap:  lines.append(f"   Scène: {cap}")
                if desc: lines.append(f"   Analyse: {desc}{'...' if len(ev.get('description',''))>200 else ''}")
                lines.append("")

        elif specific_class:
            matches = [e for e in ordered
                       if (e.get("classification") or e.get("eventName") or "").lower() == specific_class.lower()]
            if matches:
                lines.append(f"**{len(matches)} clip(s) classifié(s) « {specific_class} » :**\n")
                for ev in matches[:6]:
                    score = sf(ev.get("score"))
                    ts    = sf(ev.get("clipTimestampSec"))
                    cap   = ev.get("caption") or ""
                    icon  = "🔴" if score > 0.7 else "🟠" if score > 0.4 else "🟢"
                    lines.append(f"{icon} t={ts:.1f}s | Score: {score:.2f}  {cap}")
            else:
                found = list({e.get("classification") or e.get("eventName") or "?" for e in ordered[:15]})
                lines.append(f"Aucun clip « {specific_class} » détecté dans cette vidéo.")
                lines.append(f"\nClasses effectivement détectées : {', '.join(found)}")

        else:
            # Default: chronological professional summary
            lines.append("**Rapport d'analyse — événements détectés :**\n")
            for ev in ordered[:8]:
                score = sf(ev.get("score"))
                ts    = sf(ev.get("clipTimestampSec"))
                cls   = ev.get("classification") or ev.get("eventName") or "Inconnu"
                cap   = ev.get("caption") or ""
                desc  = (ev.get("description") or "")[:180]
                icon  = "🔴" if score > 0.7 else "🟠" if score > 0.4 else "🟢"

                lines.append(f"{icon} **{cls}** — {ts:.1f}s | Score: {score:.2f}")
                if cap:  lines.append(f"   → {cap}")
                if desc: lines.append(f"   → {desc}{'...' if len(ev.get('description',''))>180 else ''}")

                for fc in (ev.get("frameCaptions") or [])[:2]:
                    if isinstance(fc, dict) and fc.get("caption"):
                        lines.append(f"   · {sf(fc.get('timestampSec')):.1f}s: {fc['caption']}")
                lines.append("")

            if len(ordered) > 8:
                lines.append(f"*+ {len(ordered)-8} autres clips. Demandez « résumé complet » pour tout voir.*")

        # Risk footer
        high_risk = [e for e in ordered if sf(e.get("score")) > 0.7]
        if high_risk and not is_count:
            lines.append(f"\n⚠️ **{len(high_risk)} clip(s) à risque élevé — vérification recommandée.**")

        return "\n".join(lines)


class ChatOrchestrator:
    def __init__(self, config: ChatAgentConfig, deps: ChatAgentDeps):
        self.config = config
        self.deps = deps
        self.preparation_agent = ChatPreparationAgent(config, deps)
        self.prompt_builder_agent = ChatPromptBuilderAgent(config, deps)
        self.llm_agent = MultiProviderChatAgent(config, deps)
        self.fallback_agent = ChatFallbackAgent(deps)

    def handle_request(self, data):
        payload = data if isinstance(data, dict) else {}
        user_message = str(payload.get("message") or "").strip()

        if not user_message:
            return {"error": "Missing message"}, 400

        state = self.preparation_agent.run(payload)

        if state.image_input_errors and not state.user_message_images:
            return ({
                "response": (
                    "Je n'ai pas pu charger l'image. Vérifie que l'URL est complète.\n- "
                    + "\n- ".join(state.image_input_errors)
                ),
                "fallback": True,
                "evidence_frames": state.evidence_frames,
            }, 200)

        messages = self.prompt_builder_agent.run(state)

        llm_result = self.llm_agent.run(state, messages)  # ✅ essaie tous les providers
        if llm_result.ok and llm_result.payload is not None:
            return llm_result.payload, 200
        print(f"⚠️ Tous les providers échoués: {llm_result.last_error}")
        attempted = llm_result.attempted_models
        last_err = llm_result.last_error

        # Smart structured fallback — works without any LLM
        fallback_payload = self.fallback_agent.run(
            state, last_error=last_err, attempted_models=attempted
        )
        return fallback_payload, 200
    

   
