"""
batch_process_subset.py
=======================
Processes only the 20-video subset defined in data/ucf_ground_truth_subset20.csv.
Skips videos already in Node. Saves progress to resume_subset.json.

Run from backend_python/:
    python batch_process_subset.py
"""

import os, sys, json, time, glob, re, csv, requests
from pathlib import Path

FLASK_URL      = os.environ.get("FLASK_URL",        "http://localhost:5000")
NODE_URL       = os.environ.get("NODE_BACKEND_URL",  "http://localhost:5001/api/historique")
SUBSET_CSV     = os.environ.get("GT_CSV",            os.path.join("data", "ucf_ground_truth_subset20.csv"))
UPLOADS_DIR    = os.environ.get("UPLOADS",           "uploads")
RESUME_FILE    = "resume_subset.json"
DELAY_S        = 1
STREAM_TIMEOUT = 600


def check_flask():
    for route in ["/api/runtime_status", "/"]:
        try:
            r = requests.get(f"{FLASK_URL}{route}", timeout=5)
            if r.status_code < 500:
                return True
        except Exception:
            pass
    return False


def load_subset_names():
    try:
        with open(SUBSET_CSV, newline="", encoding="utf-8") as f:
            return [row["video_name"].strip()
                    for row in csv.DictReader(f) if row.get("video_name")]
    except FileNotFoundError:
        sys.exit(f"[ERROR] Subset CSV not found: {SUBSET_CSV}\n"
                 "Run create_subset_gt.py first.")


def get_processed_stems():
    UUID = re.compile(
        r'_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',
        re.IGNORECASE)
    def strip(fn):
        stem = os.path.splitext(os.path.basename(fn))[0]
        hits = list(UUID.finditer(stem))
        if len(hits) >= 2:
            stem = stem[:hits[-1].start()]
        return stem

    for limit in [99999, 9999, 5000]:
        try:
            r = requests.get(NODE_URL, params={"limit": limit}, timeout=10)
            if r.ok:
                data   = r.json()
                events = data if isinstance(data, list) else data.get("events", [])
                stems  = set()
                for ev in events:
                    raw = (ev.get("videoName") or ev.get("video_name") or "").strip()
                    if raw and ev.get("eventName") != "chat_conversation":
                        stems.add(strip(raw))
                return stems
        except Exception:
            pass
    return set()


def load_resume():
    if os.path.exists(RESUME_FILE):
        with open(RESUME_FILE) as f:
            return set(json.load(f).get("done", []))
    return set()


def save_resume(done):
    with open(RESUME_FILE, "w") as f:
        json.dump({"done": sorted(done)}, f, indent=2)


def _base_stem(filename):
    UUID = re.compile(
        r'_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',
        re.IGNORECASE)
    stem = os.path.splitext(os.path.basename(filename))[0]
    return UUID.sub('', stem).rstrip("_")


def find_file(video_name):
    for folder in [UPLOADS_DIR, "data/uploads", "videos", "."]:
        p = os.path.join(folder, video_name)
        if os.path.exists(p):
            return p
    return None


def upload_video(video_path, video_name):
    try:
        with open(video_path, "rb") as f:
            r = requests.post(f"{FLASK_URL}/upload",
                              files={"video": (video_name, f, "video/mp4")},
                              timeout=120)
        if r.ok:
            data  = r.json()
            saved = data.get("filename") or data.get("video_url","").rsplit("/",1)[-1]
            return saved or None
        print(f"UPLOAD HTTP {r.status_code}: {r.text[:80]}")
        return None
    except Exception as e:
        print(f"UPLOAD ERR: {e}")
        return None


def consume_stream(saved_filename):
    try:
        with requests.get(f"{FLASK_URL}/stream_results",
                          params={"filename": saved_filename},
                          stream=True, timeout=STREAM_TIMEOUT) as r:
            if not r.ok:
                print(f"STREAM HTTP {r.status_code}")
                return False
            for raw in r.iter_lines(decode_unicode=True):
                if not raw or not raw.startswith("data:"):
                    continue
                payload = raw[5:].strip()
                try:
                    obj = json.loads(payload)
                    if obj.get("type") in ("done","end","complete","finished","analysis_error"):
                        return True
                except json.JSONDecodeError:
                    if payload in ("done","end","complete"):
                        return True
            return True
    except requests.exceptions.Timeout:
        print("(timeout — pipeline still running)")
        return True
    except Exception as e:
        print(f"STREAM ERR: {e}")
        return False


def main():
    print("\n" + "="*62)
    print("  AnomaLens — Subset Batch Processor (20 videos)")
    print("="*62)

    print(f"\n[Step 1] Checking Flask at {FLASK_URL}...")
    if not check_flask():
        print(f"\n  ✗ Flask not running. Start with: python main.py")
        sys.exit(1)
    print("  ✓ Flask is running")

    print("\n[Step 2] Loading subset video list...")
    subset_names    = load_subset_names()
    processed_stems = get_processed_stems()
    resumed         = load_resume()
    done_stems      = processed_stems | resumed

    missing  = [v for v in subset_names if _base_stem(v) not in done_stems]
    normal   = [v for v in missing if v.lower().startswith("normal")]
    anomaly  = [v for v in missing if not v.lower().startswith("normal")]
    queue    = normal + anomaly

    print(f"  Subset total   : {len(subset_names)}")
    print(f"  Already done   : {len(done_stems)}")
    print(f"  Queue          : {len(queue)}  (Normal={len(normal)}, Anomaly={len(anomaly)})")

    if not queue:
        print("\n  ✓ All subset videos processed!")
        print("  → Run: python run_eval.py --plots --out eval_plots/")
        return

    print(f"\n[Step 3] Processing {len(queue)} videos...\n")
    ok, failed = 0, []
    resumed_set = set(resumed)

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

        if consume_stream(saved):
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

    print(f"\n{'─'*62}")
    print(f"  Processed : {ok} / {len(queue)}")
    if failed:
        print(f"  Failed    : {len(failed)}")
        with open("failed_subset.txt","w") as f:
            f.write("\n".join(failed))
    if ok > 0 or not queue:
        print(f"\n  ✓ Next: python run_eval.py --plots --out eval_plots/")
    print("="*62+"\n")


if __name__ == "__main__":
    main()