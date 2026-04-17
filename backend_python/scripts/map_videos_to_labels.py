#!/usr/bin/env python3
"""
map_videos_to_labels.py - Associe les vidéos uploadées à leurs labels
"""

import os
import json
from pathlib import Path

def map_videos_manually():
    """
    Permet d'associer manuellement chaque vidéo uploadée à son label
    """
    
    output_clips_dir = "output_clips"
    annotations = {}
    
    # Lister toutes les vidéos traitées
    video_ids = []
    for video_id in os.listdir(output_clips_dir):
        video_path = os.path.join(output_clips_dir, video_id)
        tg_file = os.path.join(video_path, "temporal_graph.json")
        if os.path.isdir(video_path) and os.path.exists(tg_file):
            video_ids.append(video_id)
    
    print(f"📹 Found {len(video_ids)} videos in output_clips")
    print("="*60)
    print("\n⚠️  Tu vas maintenant associer chaque vidéo à son label.")
    print("   Tape 1 si la vidéo est une ANOMALIE")
    print("   Tape 0 si la vidéo est NORMALE")
    print("   Tape s pour SKIP")
    print("="*60)
    
    for i, video_id in enumerate(video_ids):
        # Lire le graphe pour connaître les segments
        tg_file = os.path.join(output_clips_dir, video_id, "temporal_graph.json")
        with open(tg_file, 'r') as f:
            tg_data = json.load(f)
        
        nodes = tg_data.get("temporal_graph", {}).get("nodes", [])
        num_segments = len(nodes)
        
        print(f"\n[{i+1}/{len(video_ids)}] Video ID: {video_id}")
        print(f"   Segments: {num_segments}")
        print(f"   Preview path: {output_clips_dir}/{video_id}")
        
        label = input("   Label (1=anomalie, 0=normal, s=skip): ").strip()
        
        if label.lower() == 's':
            print("   ⏭️ Skipped")
            continue
        
        try:
            label_int = int(label)
            if label_int not in [0, 1]:
                raise ValueError
        except ValueError:
            print("   ❌ Invalid input, skipping...")
            continue
        
        # Annoter tous les segments de cette vidéo
        video_annotations = {}
        for node in nodes:
            segment_id = node.get("id")
            video_annotations[segment_id] = label_int
        
        annotations[video_id] = video_annotations
        print(f"   ✅ Annotated: {label_int} (ANOMALY)" if label_int == 1 else f"   ✅ Annotated: {label_int} (NORMAL)")
    
    # Sauvegarder
    os.makedirs("data/annotations", exist_ok=True)
    with open("data/annotations/segment_labels.json", "w") as f:
        json.dump(annotations, f, indent=2)
    
    print("\n" + "="*60)
    print(f"✅ Annotations saved to data/annotations/segment_labels.json")
    print(f"   Videos annotated: {len(annotations)}")
    
    total_segments = sum(len(v) for v in annotations.values())
    normal_segments = sum(sum(1 for label in v.values() if label == 0) for v in annotations.values())
    anomaly_segments = sum(sum(1 for label in v.values() if label == 1) for v in annotations.values())
    
    print(f"\n📊 Segment statistics:")
    print(f"   Total segments: {total_segments}")
    print(f"   Normal segments: {normal_segments}")
    print(f"   Anomaly segments: {anomaly_segments}")

if __name__ == "__main__":
    map_videos_manually()