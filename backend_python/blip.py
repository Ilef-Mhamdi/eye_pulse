from transformers import BlipProcessor, BlipForConditionalGeneration
from PIL import Image
import torch
import hashlib
import io
import time

print("Loading BLIP model...")
processor = BlipProcessor.from_pretrained("Salesforce/blip-image-captioning-base")
model = BlipForConditionalGeneration.from_pretrained("Salesforce/blip-image-captioning-base")
model.eval()
print("BLIP model loaded")

_cache = {}

def _get_image_hash(image: Image.Image) -> str:
    buf = io.BytesIO()
    # Resize to small thumbnail before hashing for speed
    thumb = image.copy()
    thumb.thumbnail((64, 64))
    thumb.save(buf, format="JPEG", quality=50)
    return hashlib.md5(buf.getvalue()).hexdigest()

def generate_caption(image: Image.Image, detailed: bool = True):
    """
    Generate detailed or concise caption.
    Returns tuple (caption, None) for compatibility.
    """
    image = image.convert('RGB')
    img_hash = _get_image_hash(image)
    cache_key = f"{img_hash}_detailed_{detailed}"
    if cache_key in _cache:
        return (_cache[cache_key], None)

    try:
        inputs = processor(images=image, return_tensors="pt")
        with torch.no_grad():
            if detailed:
                output = model.generate(
                    **inputs,
                    max_new_tokens=60,
                    min_new_tokens=10,
                    num_beams=3,
                    repetition_penalty=1.3,
                    length_penalty=1.0,
                )
            else:
                output = model.generate(
                    **inputs,
                    max_new_tokens=30,
                    num_beams=2,
                )
        caption = processor.decode(output[0], skip_special_tokens=True).strip()
        if not caption:
            caption = "surveillance scene with activity"
        _cache[cache_key] = caption
        return (caption, None)
    except Exception as e:
        print(f"⚠️ BLIP caption generation failed: {e}")
        return ("surveillance scene with activity", None)

def get_caption(image: Image.Image, detailed: bool = True) -> str:
    """Simple function that returns just the caption string"""
    result, _ = generate_caption(image, detailed)
    return result

def generate_structured_description(image: Image.Image) -> dict:
    """Returns structured description: caption, objects, actions, scene type, anomaly hints."""
    image = image.convert('RGB')
    img_hash = _get_image_hash(image)
    cache_key = f"{img_hash}_structured"

    if cache_key in _cache:
        return _cache[cache_key]

    try:
        caption, _ = generate_caption(image, detailed=True)
    except Exception as e:
        print(f"⚠️ Structured description failed: {e}")
        caption = "Unable to analyze image"

    caption_lower = caption.lower()

    result = {
        "caption": caption,
        "objects": [],
        "actions": [],
        "scene_type": "unknown",
        "has_people": any(p in caption_lower for p in ["person", "people", "man", "woman", "child", "individual"]),
        "has_vehicle": any(v in caption_lower for v in ["car", "truck", "bicycle", "motorcycle", "vehicle", "bus", "van", "suv"]),
        "is_crowded": any(c in caption_lower for c in ["crowd", "group", "many", "several", "multiple", "crowd"]),
        "anomaly_hints": []
    }

    # Extract objects
    common_objects = [
        "person", "people", "man", "woman", "child", "car", "truck", "bike",
        "dog", "cat", "bag", "backpack", "phone", "laptop", "chair", "table",
        "door", "window", "fence", "gate", "sign", "light", "camera",
        "gun", "knife", "weapon", "bottle", "box", "counter", "desk",
        "hood", "mask", "glove", "tool", "monitor", "computer"
    ]
    for obj in common_objects:
        if obj in caption_lower:
            result["objects"].append(obj)
    result["objects"] = list(dict.fromkeys(result["objects"]))

    # Extract actions
    common_actions = [
        "walking", "running", "standing", "sitting", "lying", "falling", "fighting",
        "talking", "looking", "watching", "entering", "exiting", "climbing", "jumping",
        "crawling", "dragging", "pushing", "pulling", "carrying", "holding",
        "breaking", "smashing", "throwing", "grabbing", "hiding", "crouching",
        "fleeing", "chasing", "attacking", "stealing", "vandalizing"
    ]
    for action in common_actions:
        if action in caption_lower:
            result["actions"].append(action)
    result["actions"] = list(dict.fromkeys(result["actions"]))

    # Anomaly hints from BLIP are low-confidence — only flag very explicit terms
    # VLM scoring in the pipeline handles real anomaly detection
    high_confidence_anomaly_keywords = [
        "fighting", "fire", "smoke", "weapon", "gun", "knife", "explosion",
        "unconscious", "collapsed", "blood",
    ]
    for kw in high_confidence_anomaly_keywords:
        if kw in caption_lower:
            result["anomaly_hints"].append(kw)

    # Scene type
    if result["has_people"]:
        result["scene_type"] = "crowded_scene" if result["is_crowded"] else "few_people"
    elif result["has_vehicle"]:
        result["scene_type"] = "traffic_scene"
    else:
        result["scene_type"] = "empty_scene"

    _cache[cache_key] = result
    return result

def clear_cache():
    """Clear the caption cache"""
    _cache.clear()