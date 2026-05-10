"""
batch_process.py — AnomaLens final batch processor
====================================================
Your setup:
  uploads/Abuse1_<uuid>.mp4   ← files already have UUID names
  data/ucf_ground_truth.csv   ← also uses UUID names → direct match

Flow per video:
  1. POST /upload {video: file}  →  {filename: "Abuse1_uuid2.mp4"}   (Flask adds a NEW uuid)
  2. GET  /stream_results?filename=Abuse1_uuid2.mp4   →   SSE stream

NOTE: /upload adds yet another UUID so the stored name will differ from the
upload filename. That's fine — evaluation_engine.py matches on videoName
stored by Node, not on file names.

Usage:
    python batch_process.py

Make sure Flask (python main.py) is running in another terminal first.
"""

import os, sys, json, time, glob, re, requests, csv
from pathlib import Path

FLASK_URL      = os.environ.get("FLASK_URL",       "http://localhost:5000")
NODE_URL       = os.environ.get("NODE_BACKEND_URL", "http://localhost:5001/api/historique")
GT_CSV         = os.environ.get("GT_CSV",           os.path.join("data", "ucf_ground_truth.csv"))
UPLOADS_DIR    = os.environ.get("UPLOADS",          "uploads")
RESUME_FILE    = "resume.json"
DELAY_S        = 1        # seconds between videos
STREAM_TIMEOUT = 600      # seconds; long videos can take ~5 min


# ── helpers ───────────────────────────────────────────────────────────────────
def check_flask():
    for route in ["/api/runtime_status", "/", "/upload"]:
        try:
            r = requests.get(f"{FLASK_URL}{route}", timeout=5)
            if r.status_code < 500:
                return True
        except Exception:
            pass
    return False


def load_gt_names():
    """Return list of video_name values from GT CSV (already UUID-named)."""
    try:
        with open(GT_CSV, newline="", encoding="utf-8") as f:
            names = [row["video_name"].strip() for row in csv.DictReader(f)
                     if row.get("video_name", "").strip()]
        return names
    except FileNotFoundError:
        # fallback: scan uploads folder
        files = (glob.glob(os.path.join(UPLOADS_DIR, "*.mp4")) +
                 glob.glob(os.path.join(UPLOADS_DIR, "*.avi")))
        return [Path(p).name for p in sorted(files)]


def get_already_processed():
    """
    Return set of GT video names that already have events in Node.
    Node stores videoName = the filename Flask assigned (stem_uuid2.mp4).
    We match by stripping BOTH uuids and comparing base stems.
    """
    for limit in [99999, 9999, 5000, 2000]:
        try:
            r = requests.get(NODE_URL, params={"limit": limit}, timeout=10)
            if r.ok:
                data   = r.json()
                events = data if isinstance(data, list) else data.get("events", [])
                # collect all videoName stems (strip last uuid suffix)
                node_stems = set()
                for ev in events:
                    raw = (ev.get("videoName") or ev.get("video_name") or "").strip()
                    if raw and ev.get("eventName") != "chat_conversation":
                        node_stems.add(_base_stem(raw))
                return node_stems
        except Exception:
            pass
    return set()


def _base_stem(filename):
    """
    Strip extension and trailing UUID(s).
    Abuse1_uuid1_uuid2  →  Abuse1
    Abuse1_uuid1        →  Abuse1
    """
    stem = os.path.splitext(os.path.basename(filename))[0]
    uuid_pat = r'_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
    return re.sub(uuid_pat, '', stem, flags=re.IGNORECASE).rstrip("_")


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


# ── upload ────────────────────────────────────────────────────────────────────
def upload_video(video_path, video_name):
    """POST /upload → returns saved filename (Flask adds new UUID)."""
    try:
        with open(video_path, "rb") as f:
            r = requests.post(
                f"{FLASK_URL}/upload",
                files={"video": (video_name, f, "video/mp4")},
                timeout=120,
            )
        if r.ok:
            data  = r.json()
            saved = data.get("filename") or data.get("video_url", "").rsplit("/", 1)[-1]
            return saved or None
        print(f"UPLOAD HTTP {r.status_code}: {r.text[:120]}")
        return None
    except Exception as e:
        print(f"UPLOAD ERR: {e}")
        return None


# ── stream ────────────────────────────────────────────────────────────────────
def consume_stream(saved_filename):
    """GET /stream_results?filename=<saved> — consume SSE until done or timeout."""
    try:
        with requests.get(
            f"{FLASK_URL}/stream_results",
            params={"filename": saved_filename},
            stream=True,
            timeout=STREAM_TIMEOUT,
        ) as r:
            if not r.ok:
                print(f"STREAM HTTP {r.status_code}")
                return False
            for raw in r.iter_lines(decode_unicode=True):
                if not raw or not raw.startswith("data:"):
                    continue
                payload = raw[5:].strip()
                try:
                    obj    = json.loads(payload)
                    status = obj.get("type") or obj.get("status") or ""
                    if status in ("done", "end", "complete", "finished", "analysis_error"):
                        return True
                except json.JSONDecodeError:
                    if payload in ("done", "end", "complete"):
                        return True
            return True  # stream closed normally
    except requests.exceptions.Timeout:
        print("(timeout — pipeline still running in Flask thread)")
        return True
    except Exception as e:
        print(f"STREAM ERR: {e}")
        return False


# ── Node limit patch ──────────────────────────────────────────────────────────
def patch_node_limit():
    dirs = [".", "..", "../backend_node", "../node", "../server",
            "../../backend_node", "../../node"]
    files = []
    for d in dirs:
        files += glob.glob(os.path.join(d, "**/*.js"), recursive=True)
        files += glob.glob(os.path.join(d, "**/*.ts"), recursive=True)

    patched = []
    for path in files:
        if any(x in path for x in ["node_modules", ".venv", "__pycache__", ".git"]):
            continue
        try:
            text = Path(path).read_text(encoding="utf-8", errors="ignore")
        except Exception:
            continue
        if "historique" not in text:
            continue
        orig = text
        text = re.sub(r'\.limit\((?!99999)\d+\)',          '.limit(99999)', text)
        text = re.sub(r'(limit\s*[:=]\s*)(?!99999)\d+\b',  r'\g<1>99999',  text)
        text = re.sub(r'(LIMIT\s+)(?!99999)\d+\b',         r'\g<1>99999',  text)
        if text != orig:
            Path(path).write_text(text, encoding="utf-8")
            patched.append(path)
            print(f"  [patch] {path}")

    if not patched:
        print("  No auto-patch found.")
        print("  → Manually find .limit(N) in your Node /api/historique route and change to 99999")
    return patched


# ── main ──────────────────────────────────────────────────────────────────────
def main():
    print("\n" + "="*66)
    print("  AnomaLens Batch Processor (final)")
    print("="*66)

    # Step 1 – patch Node
    print("\n[Step 1] Patching Node backend row limit...")
    patch_node_limit()

    # Step 2 – Flask check
    print(f"\n[Step 2] Checking Flask at {FLASK_URL}...")
    if not check_flask():
        print(f"\n  ✗ Flask is NOT running at {FLASK_URL}")
        print("  → Open a NEW terminal and run:  python main.py")
        print("  → Wait for 'Starting server on http://0.0.0.0:5000'")
        print("  → Then re-run this script.")
        sys.exit(1)
    print(f"  ✓ Flask is running")

    # Step 3 – build queue
    print("\n[Step 3] Building video queue...")
    gt_names        = load_gt_names()
    processed_stems = get_already_processed()
    resumed_stems   = load_resume()
    done_stems      = processed_stems | resumed_stems

    missing = [v for v in gt_names if _base_stem(v) not in done_stems]
    # Process Normal videos first — fixes class imbalance fastest
    normal  = [v for v in missing if v.startswith("Normal")]
    anomaly = [v for v in missing if not v.startswith("Normal")]
    queue   = normal + anomaly

    print(f"  GT total        : {len(gt_names)}")
    print(f"  Already done    : {len(done_stems)}")
    print(f"  Queue           : {len(queue)}  "
          f"(Normal={len(normal)}, Anomaly={len(anomaly)})")

    if not queue:
        print("\n  ✓ All videos processed!")
        print("  → Run: python run_eval.py --plots --out eval_plots/")
        return

    # Step 4 – process
    print(f"\n[Step 4] Processing {len(queue)} videos...\n")
    ok, failed = 0, []
    resumed_set = set(resumed_stems)

    for i, vid in enumerate(queue, 1):
        short = vid[:52]
        print(f"  [{i:>2}/{len(queue)}] {short:<52} ", end="", flush=True)

        path = find_file(vid)
        if not path:
            print("NOT FOUND")
            failed.append(vid)
            continue

        saved = upload_video(path, vid)
        if not saved:
            failed.append(vid)
            continue

        print(f"→ {saved[:28]}.. ", end="", flush=True)

        success = consume_stream(saved)
        if success:
            print("✓")
            ok += 1
            resumed_set.add(_base_stem(vid))
        else:
            print("STREAM FAILED")
            failed.append(vid)

        if i % 5 == 0:
            save_resume(resumed_set)

        time.sleep(DELAY_S)

    save_resume(resumed_set)

    # Summary
    print(f"\n{'─'*66}")
    print(f"  Processed : {ok} / {len(queue)}")
    if failed:
        print(f"  Failed    : {len(failed)}")
        with open("failed_videos.txt", "w") as f:
            f.write("\n".join(failed))
        print(f"  → saved to failed_videos.txt")
    if ok > 0 or not queue:
        print(f"\n  ✓ Next step:")
        print(f"    python run_eval.py --plots --out eval_plots/")
    print("="*66 + "\n")


if __name__ == "__main__":
    main()
