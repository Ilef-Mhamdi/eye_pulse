# check_events.py – FINAL VERSION

import requests

def fetch_all_events():
    """Paginate through Node backend."""
    all_events = []
    skip = 0
    limit = 200
    while True:
        try:
            url = f"http://localhost:5001/api/historique?skip={skip}&limit={limit}"
            resp = requests.get(url, timeout=15)
            if resp.status_code != 200:
                break
            events = resp.json()
            if not isinstance(events, list):
                events = events.get("events", [])
            if not events:
                break
            all_events.extend(events)
            if len(events) < limit:
                break
            skip += limit
        except Exception as e:
            print(f"Pagination error: {e}")
            break
    return all_events

def main():
    events = fetch_all_events()
    print(f"Total events fetched: {len(events)}")

    # Group by video name (remove .mp4)
    video_names = set()
    for ev in events:
        vname = ev.get("videoName", "")
        if vname:
            video_names.add(vname.replace(".mp4", ""))

    # Load ground truth to know expected names
    try:
        import pandas as pd
        gt = pd.read_csv("data/ucf_ground_truth.csv")
        if "stored_name" in gt.columns:
            col = "stored_name"
        elif "video_name" in gt.columns:
            col = "video_name"
        else:
            col = gt.columns[0]
        gt_names = set(gt[col].astype(str).str.replace(".mp4", "").str.strip())
        print(f"\nGround truth videos: {len(gt_names)}")
        matched = gt_names.intersection(video_names)
        print(f"Matched in Node: {len(matched)} / {len(gt_names)}")
        if len(matched) == len(gt_names):
            print("✅ All videos processed! Ready for evaluation.")
        else:
            missing = gt_names - video_names
            print(f"⚠️ Missing videos: {list(missing)[:10]}")
    except Exception as e:
        print(f"Could not load ground truth: {e}")

if __name__ == "__main__":
    main()