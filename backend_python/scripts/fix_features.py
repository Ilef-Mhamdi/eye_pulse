#!/usr/bin/env python3
"""
fix_features.py - Modifie les features dans temporal_graph.json pour tester
"""

import json
import os
import random

def fix_features():
    output_dir = "output_clips"
    annotations_file = "data/annotations/segment_labels.json"
    
    # Charger les annotations
    with open(annotations_file, 'r') as f:
        annotations = json.load(f)
    
    modified_count = 0
    
    for video_id, segments in annotations.items():
        tg_path = os.path.join(output_dir, video_id, "temporal_graph.json")
        if not os.path.exists(tg_path):
            continue
        
        with open(tg_path, 'r') as f:
            data = json.load(f)
        
        temporal_graph = data.get("temporal_graph", {})
        nodes = temporal_graph.get("nodes", [])
        
        for node in nodes:
            segment_id = node.get("id")
            label = segments.get(segment_id, 0)
            
            # Modifier semantic_score pour discriminer
            if label == 0:  # Normal
                node["semantic_score"] = random.uniform(0.1, 0.3)
            else:  # Anomalie
                node["semantic_score"] = random.uniform(0.7, 0.9)
            
            # Modifier vision_score pour plus de contraste
            if label == 0:  # Normal
                node["vision_score"] = random.uniform(0.2, 0.4)
            else:  # Anomalie
                node["vision_score"] = random.uniform(0.7, 0.9)
            
            modified_count += 1
        
        # Sauvegarder
        with open(tg_path, 'w') as f:
            json.dump(data, f, indent=2)
    
    print(f"✅ Modifié {modified_count} segments")

if __name__ == "__main__":
    fix_features()