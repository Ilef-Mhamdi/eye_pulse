#!/usr/bin/env python3
"""
inspect_data.py - Examine les features réelles dans temporal_graph.json
"""

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import json
import numpy as np

def inspect_data():
    print("="*60)
    print("🔍 Inspection des données dans temporal_graph.json")
    print("="*60)
    
    output_dir = "output_clips"
    annotations_file = "data/annotations/segment_labels.json"
    
    # Charger les annotations
    annotations = {}
    if os.path.exists(annotations_file):
        with open(annotations_file, 'r') as f:
            annotations = json.load(f)
        print(f"📝 Annotations chargées: {len(annotations)} vidéos")
    else:
        print("❌ Fichier d'annotations non trouvé!")
        return
    
    # Trouver toutes les vidéos
    videos = []
    for item in os.listdir(output_dir):
        video_path = os.path.join(output_dir, item)
        tg_file = os.path.join(video_path, "temporal_graph.json")
        if os.path.isdir(video_path) and os.path.exists(tg_file):
            videos.append(item)
    
    print(f"📹 Vidéos trouvées dans output_clips: {len(videos)}")
    
    normal_features = []
    anomaly_features = []
    videos_without_annotations = []
    
    for video_id in videos:
        tg_path = os.path.join(output_dir, video_id, "temporal_graph.json")
        with open(tg_path, 'r') as f:
            data = json.load(f)
        
        temporal_graph = data.get("temporal_graph", {})
        nodes = temporal_graph.get("nodes", [])
        
        # Vérifier si cette vidéo a des annotations
        if video_id not in annotations:
            videos_without_annotations.append(video_id)
            continue
        
        video_annotations = annotations[video_id]
        
        for node in nodes:
            segment_id = node.get("id")
            label = video_annotations.get(segment_id, -1)  # -1 = pas d'annotation
            
            if label == -1:
                continue  # Ignorer les segments non annotés
            
            features = {
                "video_id": video_id[:20] + "...",
                "segment_id": segment_id,
                "label": "ANOMALIE" if label == 1 else "NORMAL",
                "vision_score": node.get("vision_score", 0),
                "temporal_score": node.get("temporal_score", 0),
                "semantic_score": node.get("semantic_score", 0),
                "anomaly_score": node.get("anomaly_score", 0),
                "num_clips": node.get("num_clips", 0),
                "anomalous_clips": node.get("anomalous_clips", 0),
                "duration": node.get("duration", 0),
                "predicted_class": node.get("predicted_class", "Unknown")
            }
            
            if label == 0:
                normal_features.append(features)
            else:
                anomaly_features.append(features)
    
    print(f"\n📊 Vidéos sans annotations: {len(videos_without_annotations)}")
    if videos_without_annotations:
        print(f"   Exemple: {videos_without_annotations[:3]}")
    
    print(f"\n📊 Segments normaux: {len(normal_features)}")
    print(f"📊 Segments anomalies: {len(anomaly_features)}")
    
    # Afficher quelques exemples
    print("\n" + "="*60)
    print("📋 Exemples de segments NORMAUX:")
    print("="*60)
    for i, f in enumerate(normal_features[:5]):
        print(f"\n--- Normal {i+1} ---")
        print(f"  video: {f['video_id']}")
        print(f"  vision_score: {f['vision_score']:.4f}")
        print(f"  temporal_score: {f['temporal_score']:.4f}")
        print(f"  semantic_score: {f['semantic_score']:.4f}")
        print(f"  anomaly_score: {f['anomaly_score']:.4f}")
        print(f"  num_clips: {f['num_clips']}")
        print(f"  anomalous_clips: {f['anomalous_clips']}")
        print(f"  predicted_class: {f['predicted_class']}")
    
    print("\n" + "="*60)
    print("📋 Exemples de segments ANOMALIES:")
    print("="*60)
    for i, f in enumerate(anomaly_features[:5]):
        print(f"\n--- Anomalie {i+1} ---")
        print(f"  video: {f['video_id']}")
        print(f"  vision_score: {f['vision_score']:.4f}")
        print(f"  temporal_score: {f['temporal_score']:.4f}")
        print(f"  semantic_score: {f['semantic_score']:.4f}")
        print(f"  anomaly_score: {f['anomaly_score']:.4f}")
        print(f"  num_clips: {f['num_clips']}")
        print(f"  anomalous_clips: {f['anomalous_clips']}")
        print(f"  predicted_class: {f['predicted_class']}")
    
    # Statistiques comparatives
    if normal_features and anomaly_features:
        print("\n" + "="*60)
        print("📊 STATISTIQUES COMPARATIVES:")
        print("="*60)
        
        normal_vision = np.mean([f['vision_score'] for f in normal_features])
        anomaly_vision = np.mean([f['vision_score'] for f in anomaly_features])
        
        normal_temporal = np.mean([f['temporal_score'] for f in normal_features])
        anomaly_temporal = np.mean([f['temporal_score'] for f in anomaly_features])
        
        normal_semantic = np.mean([f['semantic_score'] for f in normal_features])
        anomaly_semantic = np.mean([f['semantic_score'] for f in anomaly_features])
        
        print(f"\nvision_score:")
        print(f"  Normaux: {normal_vision:.4f}")
        print(f"  Anomalies: {anomaly_vision:.4f}")
        print(f"  Différence: {abs(normal_vision - anomaly_vision):.4f}")
        
        print(f"\ntemporal_score:")
        print(f"  Normaux: {normal_temporal:.4f}")
        print(f"  Anomalies: {anomaly_temporal:.4f}")
        print(f"  Différence: {abs(normal_temporal - anomaly_temporal):.4f}")
        
        print(f"\nsemantic_score:")
        print(f"  Normaux: {normal_semantic:.4f}")
        print(f"  Anomalies: {anomaly_semantic:.4f}")
        print(f"  Différence: {abs(normal_semantic - anomaly_semantic):.4f}")
    else:
        print("\n⚠️ Pas assez de données pour faire des statistiques comparatives.")
        print(f"   Normaux: {len(normal_features)}, Anomalies: {len(anomaly_features)}")

if __name__ == "__main__":
    inspect_data()