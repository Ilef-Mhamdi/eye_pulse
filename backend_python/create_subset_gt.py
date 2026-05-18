"""
create_subset_gt.py
===================
Reads your full data/ucf_ground_truth.csv and creates a balanced
20-video subset CSV at data/ucf_ground_truth_subset20.csv.

Run from backend_python/:
    python create_subset_gt.py
"""

import csv, os, random

FULL_CSV   = os.path.join("data", "ucf_ground_truth.csv")
SUBSET_CSV = os.path.join("data", "ucf_ground_truth_subset20.csv")

# How many per class to include
SUBSET_PLAN = {
    "Normal":       8,
    "Abuse":        2,
    "Arrest":       2,
    "Arson":        2,
    "Assault":      2,
    "RoadAccident": 2,
    "Robbery":      2,
}

random.seed(42)   # reproducible selection

def main():
    # Load full GT
    rows = []
    with open(FULL_CSV, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            rows.append(row)

    # Group by label
    by_label = {}
    for row in rows:
        lbl = row["label"].strip()
        by_label.setdefault(lbl, []).append(row)

    print("Full dataset distribution:")
    for lbl, vids in sorted(by_label.items()):
        print(f"  {lbl:<15} {len(vids)} videos")

    # Sample subset
    subset = []
    print("\nSubset selection:")
    for lbl, n in SUBSET_PLAN.items():
        pool = by_label.get(lbl, [])
        if len(pool) < n:
            print(f"  ⚠️  {lbl}: only {len(pool)} available, taking all")
            n = len(pool)
        selected = random.sample(pool, n)
        subset.extend(selected)
        names = [s["video_name"] for s in selected]
        print(f"  {lbl:<15} {n} videos → {[v[:30] for v in names]}")

    # Write subset CSV
    os.makedirs("data", exist_ok=True)
    fieldnames = list(subset[0].keys())
    with open(SUBSET_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(subset)

    print(f"\n✓ Subset CSV written: {SUBSET_CSV}  ({len(subset)} videos)")
    print("\nSubset distribution:")
    sub_labels = {}
    for row in subset:
        sub_labels[row["label"]] = sub_labels.get(row["label"], 0) + 1
    for lbl, n in sorted(sub_labels.items()):
        print(f"  {lbl:<15} {n}")

if __name__ == "__main__":
    main()
