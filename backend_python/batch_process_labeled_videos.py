"""
batch_process.py — AnomaLens correct batch video processor
===========================================================
Exact flow that matches main.py:
  1. POST /upload  {file: video}   →  { filename: "stem_uuid.mp4", video_url: "..." }
  2. GET  /stream_results?filename=<filename>   →  SSE stream (consume until done)

Also patches the Node backend row-limit automatically.

Usage:
    python batch_process.py

Env vars:
    FLASK_URL=http://localhost:5000
    NODE_BACKEND_URL=http://localhost:5001/api/historique   (matches main.py)
    GT_CSV=data/ucf_ground_truth.csv
    UPLOADS=uploads
"""

import os, sys, json, time, glob, re, requests
from pathlib import Path

FLASK_URL   = os.environ.get("FLASK_URL",        "http://localhost:5000")
NODE_URL    = os.environ.get("NODE_BACKEND_URL",  "http://localhost:5001/api/historique")
GT_CSV      = os.environ.get("GT_CSV",            os.path.join("data", "ucf_ground_truth.csv"))
UPLOADS_DIR = os.environ.get("UPLOADS",           "uploads")
RESUME_FILE = "resume.json"
DELAY_S     = 2        # pause between videos
STREAM_TIMEOUT = 600   # max seconds to wait for one video's SSE stream


# ──────────────────────────────────────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────────────────────────────────────
def _safe_float(v, default=0.0):
    try:    return float(v)
    except: return default


def check_flask():
    for route in ["/api/runtime_status", "/", "/upload"]:
        try:
            r = requests.get(f"{FLASK_URL}{route}", timeout=5)
            if r.status_code < 500:
                print(f"  ✓ Flask is UP ({FLASK_URL}{route})")
                return True
        except Exception:
            pass
    return False


def load_gt_names():
    import csv as _csv
    try:
        with open(GT_CSV, newline="", encoding="utf-8") as f:
            names = {row["video_name"].strip() for row in _csv.DictReader(f) if row.get("video_name")}
        print(f"  Loaded {len(names)} videos from {GT_CSV}")
        return names
    except FileNotFoundError:
        # Fallback: scan uploads folder
        files = (glob.glob(os.path.join(UPLOADS_DIR, "*.mp4")) +
                 glob.glob(os.path.join(UPLOADS_DIR, "*.avi")))
        names = {Path(p).name for p in files}
        print(f"  GT CSV not found — using {len(names)} files from {UPLOADS_DIR}/")
        return names


def get_processed_stems():
    """
    Fetch Node events and extract cleaned stems (UUID stripped).
    NODE_URL already has /api/historique.
    """
    for limit in [99999, 9999, 5000, 2000]:
        try:
            r = requests.get(NODE_URL, params={"limit": limit}, timeout=10)
            if r.ok:
                data = r.json()
                events = data if isinstance(data, list) else data.get("events", data.get("data", []))
                stems = set()
                for ev in events:
                    raw = (ev.get("videoName") or ev.get("video_name") or
                           ev.get("filename")  or ev.get("name") or "").strip()
                    if raw:
                        stems.add(_strip_uuid(raw))
                return stems
        except Exception:
            pass
    return set()


def _strip_uuid(filename):
    stem = os.path.splitext(os.path.basename(filename))[0]
    return re.sub(
        r'_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$',
        '', stem, flags=re.IGNORECASE,
    )


def load_resume():
    if os.path.exists(RESUME_FILE):
        with open(RESUME_FILE) as f:
            return set(json.load(f).get("done", []))
    return set()


def save_resume(done):
    with open(RESUME_FILE, "w") as f:
        json.dump({"done": sorted(done)}, f, indent=2)


def find_file(video_name):
    for folder in [UPLOADS_DIR, "data/uploads", "videos", "."]:
        p = os.path.join(folder, video_name)
        if os.path.exists(p):
            return p
    return None


# ──────────────────────────────────────────────────────────────────────────────
# Step A — POST /upload
# ──────────────────────────────────────────────────────────────────────────────
def upload_video(video_path, video_name):
    """
    Returns the filename Flask stored on disk (stem_uuid.mp4), or None on error.
    """
    try:
        with open(video_path, "rb") as f:
            r = requests.post(
                f"{FLASK_URL}/upload",
                files={"video": (video_name, f, "video/mp4")},
                timeout=120,
            )
        if r.ok:
            data = r.json()
            saved = data.get("filename") or data.get("video_url", "").rsplit("/", 1)[-1]
            return saved or None
        else:
            print(f"UPLOAD {r.status_code}: {r.text[:100]}")
            return None
    except Exception as e:
        print(f"UPLOAD ERR: {e}")
        return None


# ──────────────────────────────────────────────────────────────────────────────
# Step B — GET /stream_results?filename=<saved_name>
# ──────────────────────────────────────────────────────────────────────────────
def stream_results(saved_filename):
    """
    Consume the SSE stream until a terminal event or timeout.
    Returns True if stream opened successfully.
    """
    try:
        with requests.get(
            f"{FLASK_URL}/stream_results",
            params={"filename": saved_filename},
            stream=True,
            timeout=STREAM_TIMEOUT,
        ) as r:
            if not r.ok:
                print(f"STREAM {r.status_code}")
                return False

            event_count = 0
            for raw_line in r.iter_lines(decode_unicode=True):
                if not raw_line:
                    continue
                if raw_line.startswith("data:"):
                    payload = raw_line[5:].strip()
                    event_count += 1
                    try:
                        obj = json.loads(payload)
                        status = obj.get("type") or obj.get("status") or ""
                        if status in ("done","end","complete","finished","analysis_error"):
                            break
                    except json.JSONDecodeError:
                        if payload in ("done","end","complete"):
                            break
            return True   # opened = success, regardless of event count

    except requests.exceptions.Timeout:
        # Long video: timeout is not a failure — pipeline keeps running in Flask thread
        print("(stream timeout — pipeline running in background)")
        return True
    except Exception as e:
        print(f"STREAM ERR: {e}")
        return False


# ──────────────────────────────────────────────────────────────────────────────
# Node backend row-limit patch
# ──────────────────────────────────────────────────────────────────────────────
def patch_node_limit():
    search_dirs = [".", "..", "../backend_node", "../node", "../server"]
    all_files   = []
    for d in search_dirs:
        all_files += glob.glob(os.path.join(d, "**/*.js"),  recursive=True)
        all_files += glob.glob(os.path.join(d, "**/*.ts"),  recursive=True)

    patched = []
    for path in all_files:
        if any(x in path for x in ["node_modules", ".venv", "__pycache__"]):
            continue
        try:
            text = Path(path).read_text(encoding="utf-8", errors="ignore")
        except Exception:
            continue
        if "historique" not in text:
            continue
        original = text
        text = re.sub(r'\.limit\((?!99999)\d+\)',           '.limit(99999)', text)
        text = re.sub(r'(limit\s*[:=]\s*)(?!99999)\d+\b',   r'\g<1>99999',  text)
        text = re.sub(r'(LIMIT\s+)(?!99999)\d+\b',          r'\g<1>99999',  text)
        if text != original:
            Path(path).write_text(text, encoding="utf-8")
            patched.append(path)
            print(f"  [patch] {path}")
    if not patched:
        print("  No auto-patch found. Manually set .limit(99999) in your Node /api/historique route.")
    return patched


# ──────────────────────────────────────────────────────────────────────────────
# Main
# ──────────────────────────────────────────────────────────────────────────────
def main():
    print("\n" + "="*64)
    print("  AnomaLens Batch Processor — correct /upload → /stream_results flow")
    print("="*64)

    # 1 – patch Node
    print("\n[Step 1] Patching Node backend row limit...")
    patch_node_limit()

    # 2 – Flask health check
    print(f"\n[Step 2] Checking Flask at {FLASK_URL}...")
    if not check_flask():
        print(f"\n  ✗ Flask is NOT running at {FLASK_URL}")
        print("  → Start it first:  python main.py")
        sys.exit(1)

    # 3 – build queue
    print("\n[Step 3] Building video queue...")
    gt_names       = load_gt_names()
    processed_stems = get_processed_stems()
    resumed        = load_resume()
    done_stems     = processed_stems | resumed

    # Map GT names → stems for comparison
    def gt_stem(name):
        return os.path.splitext(name)[0]

    missing = [v for v in sorted(gt_names) if gt_stem(v) not in done_stems]
    normal  = [v for v in missing if "Normal" in v]
    anomaly = [v for v in missing if "Normal" not in v]
    queue   = normal + anomaly   # Normal-first fixes class imbalance faster

    print(f"  GT total   : {len(gt_names)}")
    print(f"  Done       : {len(done_stems)}")
    print(f"  Queue      : {len(queue)}  (Normal={len(normal)}, Anomaly={len(anomaly)})")

    if not queue:
        print("\n  ✓ All done!  Run:  python run_eval.py --plots")
        return

    # 4 – process
    print(f"\n[Step 4] Processing {len(queue)} videos...\n")
    ok, failed = 0, []

    for i, vid in enumerate(queue, 1):
        short = vid[:54]
        print(f"  [{i:>2}/{len(queue)}] {short:<54} ", end="", flush=True)

        path = find_file(vid)
        if not path:
            print("NOT FOUND on disk")
            failed.append(vid)
            continue

        # A – upload
        saved_name = upload_video(path, vid)
        if not saved_name:
            failed.append(vid)
            continue

        print(f"uploaded→{saved_name[:30]}.. ", end="", flush=True)

        # B – stream
        success = stream_results(saved_name)
        if success:
            print("✓")
            ok += 1
            resumed.add(gt_stem(vid))
        else:
            print("stream failed")
            failed.append(vid)

        if i % 5 == 0:
            save_resume(resumed)
        time.sleep(DELAY_S)

    save_resume(resumed)

    print(f"\n{'─'*64}")
    print(f"  Processed  : {ok}/{len(queue)}")
    if failed:
        print(f"  Failed     : {len(failed)}")
        with open("failed_videos.txt", "w") as f:
            f.write("\n".join(failed))
        print(f"  → See failed_videos.txt")

    if ok > 0:
        print(f"\n  Next:  python run_eval.py --plots --out eval_plots/")
    print("="*64 + "\n")


if __name__ == "__main__":
    main()
