# process_missing_videos.py – Process only videos not yet in Node backend

import os
import sys
import time
import requests
import json
import pandas as pd

FLASK_URL = "http://localhost:5000"
NODE_URL = "http://localhost:5001/api/historique"
UPLOAD_FOLDER = "uploads"
DEFAULT_GT_CSV = "data/ucf_ground_truth.csv"

def get_processed_videos_from_node():
    """Fetch all video names already in Node backend (paginated, with timeout)."""
    processed = set()
    skip = 0
    limit = 200
    while True:
        try:
            url = f"{NODE_URL}?skip={skip}&limit={limit}"
            resp = requests.get(url, timeout=30)   # 30s timeout to avoid hanging
            if resp.status_code != 200:
                print(f"Warning: Node returned {resp.status_code}, stopping pagination.")
                break
            data = resp.json()
            events = data if isinstance(data, list) else data.get("events", [])
            if not events:
                break
            for ev in events:
                vname = ev.get("videoName", "")
                if vname:
                    processed.add(vname.replace(".mp4", "").strip())
            if len(events) < limit:
                break
            skip += limit
        except requests.exceptions.Timeout:
            print("Timeout while fetching from Node. Continuing with what we have...")
            break
        except Exception as e:
            print(f"Error fetching from Node: {e}")
            break
    return processed

def get_ground_truth_videos(csv_path):
    """Read ground truth CSV and return set of video names (without .mp4)."""
    df = pd.read_csv(csv_path)
    if "stored_name" in df.columns:
        col = "stored_name"
    elif "video_name" in df.columns:
        col = "video_name"
    else:
        col = df.columns[0]
    return set(df[col].astype(str).str.replace(".mp4", "").str.strip())

def stream_results(filename, timeout_sec=600):
    """Process a single video via Flask's /stream_results."""
    url = f"{FLASK_URL}/stream_results"
    try:
        with requests.get(url, params={"filename": filename},
                          stream=True, timeout=timeout_sec) as resp:
            if resp.status_code != 200:
                return False
            for line in resp.iter_lines():
                if not line:
                    continue
                decoded = line.decode("utf-8") if isinstance(line, bytes) else line
                if decoded.startswith("data:"):
                    payload_str = decoded[5:].strip()
                    if not payload_str:
                        continue
                    try:
                        payload = json.loads(payload_str)
                    except:
                        continue
                    if payload.get("type") == "processing_complete":
                        return True
                    if payload.get("type") == "analysis_error":
                        return False
        return True
    except Exception as e:
        print(f"  Error: {e}")
        return False

def main():
    # Ground truth CSV location
    if len(sys.argv) > 1:
        csv_path = sys.argv[1]
    else:
        csv_path = DEFAULT_GT_CSV
        if not os.path.exists(csv_path):
            parent = os.path.join("..", "ucf_ground_truth.csv")
            if os.path.exists(parent):
                csv_path = parent
            else:
                print(f"❌ Ground truth CSV not found. Provide path: python process_missing_videos.py /path/to/csv")
                return

    print(f"Using ground truth: {csv_path}")

    # 1. Get already processed videos from Node
    print("Fetching already processed videos from Node backend...")
    processed = get_processed_videos_from_node()
    print(f"Found {len(processed)} videos in Node backend.")

    # 2. Get all ground truth videos
    all_gt = get_ground_truth_videos(csv_path)
    print(f"Ground truth has {len(all_gt)} videos.")

    # 3. Determine missing videos
    missing = all_gt - processed
    if not missing:
        print("✅ All videos are already processed! Run evaluation now.")
        return

    print(f"Missing videos to process: {len(missing)}")

    # Optional: prioritise Normal videos
    missing_normal = [v for v in missing if "Normal" in v]
    missing_anomaly = [v for v in missing if "Normal" not in v]
    to_process = missing_normal + missing_anomaly
    print(f"  Normal missing: {len(missing_normal)} | Anomaly missing: {len(missing_anomaly)}")

    # Check uploads folder
    if not os.path.exists(UPLOAD_FOLDER):
        print(f"❌ Uploads folder '{UPLOAD_FOLDER}' not found.")
        return

    existing_files = set(os.listdir(UPLOAD_FOLDER))
    success = 0
    total = len(to_process)

    for i, vname in enumerate(to_process, 1):
        filename = vname + ".mp4"
        if filename not in existing_files:
            print(f"⚠️ {filename} not found in uploads, skipping.")
            continue

        filepath = os.path.join(UPLOAD_FOLDER, filename)
        size_mb = os.path.getsize(filepath) / 1e6
        print(f"[{i}/{total}] {filename} ({size_mb:.1f} MB)")
        if stream_results(filename, timeout_sec=600):
            success += 1
            print("  ✅ Processed")
        else:
            print("  ❌ Failed")
        time.sleep(2)   # be nice to the server

    print(f"\nDone. Processed {success}/{total} missing videos.")
    print("Now run: python check_events.py   (to verify all 51 are present)")
    print("Then run: python run_eval.py")

if __name__ == "__main__":
    main()