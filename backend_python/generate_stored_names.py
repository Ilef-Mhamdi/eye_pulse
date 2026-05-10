import os
import pandas as pd

upload_folder = "uploads"   # adjust if needed
stored_files = [f for f in os.listdir(upload_folder) if f.endswith('.mp4')]
df = pd.DataFrame(stored_files, columns=["stored_name"])
df.to_csv("data/stored_names.csv", index=False)
print(f"✅ Saved {len(stored_files)} stored names to data/stored_names.csv")