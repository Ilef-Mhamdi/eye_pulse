import pandas as pd
import os

# Paths
STORED_NAMES_FILE = "data/stored_names.csv"   # from step 1
OUTPUT_CSV = "data/ucf_ground_truth.csv"

# Prefix → label mapping (based on your stored_names.csv)
PREFIX_TO_LABEL = {
    "Abuse": "Abuse",
    "Arrest": "Arrest",
    "Arson": "Arson",
    "Assault": "Assault",
    "RoadAccidents": "RoadAccident",
    "Robbery": "Robbery",
    "Normal_Videos": "Normal",
    # Add more if you have other prefixes
}

# 1. Load stored names
df = pd.read_csv(STORED_NAMES_FILE)
df['stored_name'] = df['stored_name'].str.strip()

# 2. Infer label from prefix
def infer_label(filename):
    for prefix, label in PREFIX_TO_LABEL.items():
        if filename.startswith(prefix):
            return label
    # For any other file (e.g., "uploaded_video_..."), we set label = "Unknown"
    # You can choose to drop them or keep as "Normal"
    return "Unknown"

df['label'] = df['stored_name'].apply(infer_label)

# 3. Keep only videos with known labels (remove "Unknown")
df_known = df[df['label'] != "Unknown"].copy()
df_known['video_name'] = df_known['stored_name']   # for evaluation engine
df_known['start_frame'] = -1
df_known['end_frame'] = -1

# 4. Save ground truth CSV
df_known[['video_name', 'label', 'start_frame', 'end_frame']].to_csv(OUTPUT_CSV, index=False)

print(f"✅ Ground truth saved to {OUTPUT_CSV}")
print(f"Total videos with known labels: {len(df_known)}")
print("\nLabel distribution:")
print(df_known['label'].value_counts())