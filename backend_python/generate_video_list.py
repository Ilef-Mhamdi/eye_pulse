import os
import pandas as pd

# Adjust this path if your uploads folder is elsewhere
UPLOAD_FOLDER = "uploads"   # relative to where you run the script

# Get all video files in the uploads folder
videos = []
for f in os.listdir(UPLOAD_FOLDER):
    if f.lower().endswith(('.mp4', '.avi', '.mov', '.mkv', '.webm')):
        videos.append(f)

# Create a DataFrame and save as CSV
df = pd.DataFrame(videos, columns=["video_name"])
os.makedirs("data", exist_ok=True)  # ensure data/ folder exists
df.to_csv("data/my_videos_list.csv", index=False)

print(f"✅ Found {len(videos)} videos. Saved to data/my_videos_list.csv")