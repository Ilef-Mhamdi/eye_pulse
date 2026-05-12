"""
fix_and_process_v2.py — Fixed video processor for AnomaLens
=============================================================
Fixes:
  - Detects if Flask is running before attempting
  - Tries multiple upload strategies (multipart form, raw bytes, base64 JSON)
  - Handles HTTP 415 by auto-detecting correct content-type
  - Graceful retry on connection abort (WinError 10053)
  - Progress saved to resume.json so you can restart without reprocessing

Run:
    python fix_and_process_v2.py

Optional env vars:
    FLASK_URL=http://localhost:5000
    NODE_URL=http://localhost:5001
    GT_CSV=data/ucf_ground_truth.csv
    UPLOADS=uploads
"""

import os, sys, json, time, glob, re, requests
from pathlib import Path

FLASK_URL  = os.environ.get("FLASK_URL",  "http://localhost:5000")
NODE_URL   = os.environ.get("NODE_URL",   "http://localhost:5001")
GT_CSV     = os.environ.get("GT_CSV",     "data/ucf_ground_truth.csv")
UPLOADS    = os.environ.get("UPLOADS",    "uploads")
RESUME_FILE = "resume.json"
DELAY_S    = 1
MAX_RETRIES = 2


# ──────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────
def check_flask():
    """Return True if Flask is reachable."""
    for route in ["/", "/api/evaluation_status", "/health", "/status"]:
        try:
            r = requests.get(f"{FLASK_URL}{route}", timeout=5)
            if r.status_code < 500:
                print(f"  Flask is UP at {FLASK_URL} (route {route})")
                return True
        except Exception:
            pass
    return False


def discover_upload_endpoint():
    """
    Probe the Flask app to find the correct upload route and content-type.
    Returns (url, strategy) where strategy is 'multipart' | 'json_path' | 'json_b64'.
    """
    candidates = [
        "/stream_results",
        "/api/stream_results",
        "/upload",
        "/api/upload",
        "/analyze",
        "/api/analyze",
        "/process",
        "/api/process",
    ]
    # Try a tiny fake upload to each route to see which one doesn't 404
    dummy = b"\x00" * 10
    for route in candidates:
        url = f"{FLASK_URL}{route}"
        # Try multipart
        try:
            r = requests.post(url, files={"video": ("test.mp4", dummy, "video/mp4")}, timeout=5)
            if r.status_code not in (404, 405):
                print(f"  Found upload route: {route} (multipart) → HTTP {r.status_code}")
                return url, "multipart"
        except Exception:
            pass
        # Try JSON with path
        try:
            r = requests.post(url, json={"video_path": "test.mp4"}, timeout=5)
            if r.status_code not in (404, 405):
                print(f"  Found upload route: {route} (json_path) → HTTP {r.status_code}")
                return url, "json_path"
        except Exception:
            pass
    return f"{FLASK_URL}/stream_results", "multipart"  # fallback


def load_gt_names():
    import csv
    try:
        with open(GT_CSV, newline="") as f:
            return {row["video_name"].strip() for row in csv.DictReader(f)}
    except FileNotFoundError:
        # Try to discover videos from uploads folder
        print(f"  [warn] GT CSV not found at {GT_CSV}, scanning {UPLOADS}/ instead")
        return {Path(p).name for p in glob.glob(os.path.join(UPLOADS, "*.mp4"))
                + glob.glob(os.path.join(UPLOADS, "*.avi"))}


def get_processed_videos():
    for limit in [99999, 9999, 5000, 2000]:
        try:
            r = requests.get(f"{NODE_URL}/api/historique",
                             params={"limit": limit}, timeout=10)
            if r.ok:
                data = r.json()
                events = data if isinstance(data, list) else data.get("events", data.get("data", []))
                return {
                    (e.get("video_name") or e.get("filename") or e.get("name") or "").strip()
                    for e in events
                }
        except Exception:
            pass
    return set()


def load_resume():
    if os.path.exists(RESUME_FILE):
        with open(RESUME_FILE) as f:
            return set(json.load(f).get("done", []))
    return set()


def save_resume(done_set):
    with open(RESUME_FILE, "w") as f:
        json.dump({"done": sorted(done_set)}, f, indent=2)


# ──────────────────────────────────────────────
# Upload strategies
# ──────────────────────────────────────────────
def try_multipart(url, video_path, video_name):
    """Standard multipart/form-data upload."""
    with open(video_path, "rb") as f:
        data = f.read()
    # Try different field names the Flask endpoint might expect
    for field in ["video", "file", "upload", "video_file"]:
        try:
            r = requests.post(
                url,
                files={field: (video_name, data, "video/mp4")},
                timeout=300,
                stream=True,
            )
            if r.status_code == 415:
                continue  # wrong field name or content-type, try next
            # Consume streaming response
            for _ in r.iter_content(chunk_size=8192):
                pass
            return r.status_code, r.status_code < 400
        except Exception as e:
            return None, False
    return 415, False


def try_json_path(url, video_path, video_name):
    """Send absolute path as JSON — Flask reads from disk."""
    abs_path = os.path.abspath(video_path)
    payloads = [
        {"video_path": abs_path},
        {"path": abs_path},
        {"filename": video_name, "filepath": abs_path},
        {"video": abs_path},
    ]
    for payload in payloads:
        try:
            r = requests.post(url, json=payload, timeout=300, stream=True)
            if r.status_code not in (400, 415, 422):
                for _ in r.iter_content(chunk_size=8192):
                    pass
                return r.status_code, r.status_code < 400
        except Exception:
            pass
    return None, False


def try_form_path(url, video_path, video_name):
    """Send path as form data (some Flask apps use request.form instead of request.files)."""
    abs_path = os.path.abspath(video_path)
    for field in ["video_path", "path", "filename", "filepath"]:
        try:
            r = requests.post(url, data={field: abs_path}, timeout=300, stream=True)
            if r.status_code not in (400, 415, 422):
                for _ in r.iter_content(chunk_size=8192):
                    pass
                return r.status_code, r.status_code < 400
        except Exception:
            pass
    return None, False


def process_video(url, video_name, strategy="multipart", attempt=1):
    video_path = os.path.join(UPLOADS, video_name)
    if not os.path.exists(video_path):
        # Try common alternative locations
        for folder in ["uploads", "data/uploads", "videos", "data/videos", "."]:
            candidate = os.path.join(folder, video_name)
            if os.path.exists(candidate):
                video_path = candidate
                break
        else:
            print(f"FILE NOT FOUND (searched uploads/, data/uploads/, videos/)")
            return False

    # Try strategies in order
    for strat, fn in [
        ("multipart",  lambda: try_multipart(url, video_path, video_name)),
        ("json_path",  lambda: try_json_path(url, video_path, video_name)),
        ("form_path",  lambda: try_form_path(url, video_path, video_name)),
    ]:
        code, ok = fn()
        if ok:
            if strat != strategy:
                print(f"ok via {strat} (HTTP {code})")
            else:
                print(f"ok (HTTP {code})")
            return True
        elif code == 415:
            continue  # try next strategy
        elif code is None and attempt < MAX_RETRIES:
            time.sleep(3)
            return process_video(url, video_name, strat, attempt + 1)
        else:
            print(f"HTTP {code}")
            return False

    print("all strategies returned 415 — see note below")
    return False


# ──────────────────────────────────────────────
# Node backend limit patch
# ──────────────────────────────────────────────
def patch_node_limit():
    patched = []
    search_dirs = [".", "..", "../backend_node", "../node_backend", "../server"]
    all_js = []
    for d in search_dirs:
        all_js += glob.glob(os.path.join(d, "**/*.js"), recursive=True)
        all_js += glob.glob(os.path.join(d, "**/*.ts"), recursive=True)

    for path in all_js:
        if "node_modules" in path or ".venv" in path:
            continue
        try:
            text = Path(path).read_text(encoding="utf-8", errors="ignore")
        except Exception:
            continue
        if "historique" not in text and "historique" not in path:
            continue

        original = text
        text = re.sub(r'\.limit\((\b(?!99999)\d+\b)\)', '.limit(99999)', text)
        text = re.sub(r'(limit\s*[:=]\s*)(\b(?!99999)\d+\b)', r'\g<1>99999', text)
        text = re.sub(r'(LIMIT\s+)(\b(?!99999)\d+\b)', r'\g<1>99999', text)  # SQL

        if text != original:
            Path(path).write_text(text, encoding="utf-8")
            patched.append(path)
            print(f"  [patch] {path}")

    return patched


# ──────────────────────────────────────────────
# Main
# ──────────────────────────────────────────────
def main():
    print("\n" + "="*60)
    print("  AnomaLens — Fix & Process (v2)")
    print("="*60)

    # ── Patch Node ──
    print("\n[Step 1] Patching Node backend limit...")
    patched = patch_node_limit()
    if not patched:
        print("  No auto-patch applied.")
        print("  → Open your Node backend files and search for 'historique'")
        print("    then change any .limit(N) or limit:N to 99999 manually.")

    # ── Check Flask ──
    print(f"\n[Step 2] Checking Flask at {FLASK_URL}...")
    flask_up = check_flask()
    if not flask_up:
        print(f"\n  ✗ Flask is NOT running at {FLASK_URL}")
        print("  → Start it first:  python app.py")
        print("    (or: flask run --port 5000)")
        print("\n  Once Flask is running, re-run this script.")
        sys.exit(1)

    # ── Discover upload endpoint ──
    print("\n[Step 3] Discovering upload endpoint...")
    upload_url, strategy = discover_upload_endpoint()
    print(f"  Using: {upload_url}  strategy={strategy}")

    # ── Load video lists ──
    print("\n[Step 4] Checking which videos need processing...")
    gt_names  = load_gt_names()
    processed = get_processed_videos()
    resumed   = load_resume()
    done      = processed | resumed

    missing_all = gt_names - done
    normal  = sorted(v for v in missing_all if "Normal" in v)
    anomaly = sorted(v for v in missing_all if "Normal" not in v)
    to_do   = normal + anomaly  # Normal first

    print(f"  Ground truth total : {len(gt_names)}")
    print(f"  Already processed  : {len(done)}")
    print(f"  Remaining          : {len(to_do)}  (Normal={len(normal)}, Anomaly={len(anomaly)})")

    if not to_do:
        print("\n  All videos processed! Run:  python run_eval.py --plots")
        return

    # ── Process ──
    print(f"\n[Step 5] Processing {len(to_do)} videos...\n")
    ok_count = 0
    fail_415 = []

    for i, vid in enumerate(to_do, 1):
        print(f"  [{i:>2}/{len(to_do)}] {vid[:55]:<55} ", end="", flush=True)
        success = process_video(upload_url, vid, strategy)
        if success:
            ok_count += 1
            resumed.add(vid)
            if i % 5 == 0:
                save_resume(resumed)
        else:
            fail_415.append(vid)
        time.sleep(DELAY_S)

    save_resume(resumed)

    print(f"\n{'─'*60}")
    print(f"  Done: {ok_count}/{len(to_do)} succeeded")

    if fail_415:
        print(f"\n  {len(fail_415)} video(s) returned persistent errors.")
        print("  This usually means /stream_results expects a different request format.")
        print("\n  → Check your Flask route definition. Look for one of:")
        print("      request.files['video']    ← multipart upload")
        print("      request.json['video_path'] ← JSON path")
        print("      request.form['path']       ← form field")
        print("\n  → Then set FLASK_URL and re-run, or open an issue with the route code.")
        print(f"\n  Failed videos saved to: failed_videos.txt")
        with open("failed_videos.txt", "w") as f:
            f.write("\n".join(fail_415))

    if ok_count > 0:
        print(f"\n  Next step: python run_eval.py --plots --out eval_plots/")
    print("="*60 + "\n")


if __name__ == "__main__":
    main()
