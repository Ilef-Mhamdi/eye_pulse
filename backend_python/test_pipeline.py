import urllib.request
import urllib.parse
import json
import os

BASE_URL = "http://127.0.0.1:5000"

def http_get(path):
    url = f"{BASE_URL}{path}"
    req = urllib.request.Request(url)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.status, resp.read().decode("utf-8")

def http_post_json(path, data):
    url = f"{BASE_URL}{path}"
    body = json.dumps(data).encode("utf-8")
    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.status, resp.read().decode("utf-8")

def http_post_file(path, filepath):
    import uuid
    boundary = uuid.uuid4().hex
    filename = os.path.basename(filepath)
    with open(filepath, "rb") as f:
        file_data = f.read()
    body = (
        f"--{boundary}\r\n"
        f'Content-Disposition: form-data; name="video"; filename="{filename}"\r\n'
        f"Content-Type: video/mp4\r\n\r\n"
    ).encode("utf-8") + file_data + f"\r\n--{boundary}--\r\n".encode("utf-8")
    req = urllib.request.Request(
        f"{BASE_URL}{path}",
        data=body,
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.status, resp.read().decode("utf-8")

# ── Step 1: Check server ───────────────────────────────────────────────────
print("\n🔍 Step 1: Checking server...")
try:
    status, body = http_get("/")
    print(f"✅ Server is running! Response: {body}")
except Exception as e:
    print(f"❌ Server is NOT running: {e}")
    exit()

# ── Step 2: Check runtime status ──────────────────────────────────────────
print("\n🔍 Step 2: Checking runtime status...")
try:
    status, body = http_get("/api/runtime_status")
    data = json.loads(body)
    print(f"✅ OpenRouter API key configured: {data.get('openrouterApiKeyConfigured')}")
    print(f"✅ Caption provider: {data.get('captionProvider')}")
    print(f"✅ VLM scoring enabled: {data.get('vlmScoringEnabled')}")
except Exception as e:
    print(f"❌ Runtime status failed: {e}")

# ── Step 3: Upload a video ─────────────────────────────────────────────────
print("\n🔍 Step 3: Looking for a video to test with...")

uploads_dir = os.path.join(os.path.dirname(__file__), "uploads")
test_video = None
if os.path.exists(uploads_dir):
    for f in os.listdir(uploads_dir):
        if f.endswith(".mp4") and not f.startswith("temp_"):
            test_video = os.path.join(uploads_dir, f)
            break

if not test_video:
    print("❌ No .mp4 found in uploads/ folder.")
    print("   Please upload a video through the frontend first, then re-run.")
    exit()

print(f"   Using video: {os.path.basename(test_video)}")
try:
    status, body = http_post_file("/upload", test_video)
    result = json.loads(body)
    filename = result["filename"]
    print(f"✅ Video uploaded! Filename: {filename}")
except Exception as e:
    print(f"❌ Upload failed: {e}")
    exit()

# ── Step 4: Stream results ─────────────────────────────────────────────────
print("\n🔍 Step 4: Running pipeline and checking for ByteTrack trackIds...")
print("   (This may take a minute...)\n")

track_ids_found = []
clips_processed = 0
anomalies_found = 0

try:
    url = f"{BASE_URL}/stream_results?filename={urllib.parse.quote(filename)}"
    req = urllib.request.Request(url)
    with urllib.request.urlopen(req, timeout=300) as resp:
        for raw_line in resp:
            line = raw_line.decode("utf-8").strip()
            if not line.startswith("data:"):
                continue
            try:
                data = json.loads(line[5:].strip())
            except Exception:
                continue

            event_type = data.get("type", "")

            if event_type == "segment_start":
                print(f"📦 Segment #{data.get('segmentNumber')} ({data.get('startTime')}s → {data.get('endTime')}s)")

            elif event_type == "clip_result":
                clips_processed += 1
                score = data.get("score", 0)
                classification = data.get("classification", "?")

                clip_str = json.dumps(data)
                if "trackId" in clip_str:
                    import re
                    ids = re.findall(r'"trackId":\s*(-?\d+)', clip_str)
                    track_ids_found.extend([int(i) for i in ids if int(i) >= 0])

                if score > 0.5:
                    anomalies_found += 1
                    print(f"  🚨 Anomaly! score={score:.2f} class={classification}")
                else:
                    print(f"  ✅ Normal clip. score={score:.2f} class={classification}")

            elif event_type == "analysis_complete":
                print(f"\n🏁 Pipeline complete!")
                break

            elif event_type == "analysis_error":
                print(f"\n❌ Pipeline error: {data.get('error')}")
                break

except Exception as e:
    print(f"❌ Streaming failed: {e}")

# ── Step 5: Summary ────────────────────────────────────────────────────────
print("\n" + "="*50)
print("📊 SUMMARY")
print("="*50)
print(f"✅ Clips processed:     {clips_processed}")
print(f"🚨 Anomalies detected:  {anomalies_found}")
if track_ids_found:
    unique_ids = sorted(set(track_ids_found))
    print(f"✅ ByteTrack WORKING! Unique track IDs: {unique_ids}")
else:
    print(f"⚠️  No trackIds found — no objects detected or video too short.")
print("="*50)