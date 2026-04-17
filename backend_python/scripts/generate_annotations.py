#!/usr/bin/env python3
"""
generate_annotations.py - Génère automatiquement les annotations à partir des dossiers
"""

import os
import json
from pathlib import Path

def generate_annotations_from_folders(
    normal_folder: str, 
    anomaly_folder: str,
    output_clips_dir: str = "output_clips",
    output_file: str = "data/annotations/segment_labels.json"
):
    """
    Génère les annotations en fonction du dossier d'origine de chaque vidéo
    """
    
    # Dictionnaire pour stocker les annotations
    annotations = {}
    
    # Vérifier que output_clips existe
    if not os.path.exists(output_clips_dir):
        print(f"❌ Output clips directory not found: {output_clips_dir}")
        print(f"   Assure-toi d'avoir traité des vidéos d'abord!")
        return
    
    # Récupérer tous les noms de fichiers des dossiers normal et anomaly
    normal_videos = set()
    anomaly_videos = set()
    
    if normal_folder and os.path.exists(normal_folder):
        for f in os.listdir(normal_folder):
            if f.endswith(('.mp4', '.avi', '.mov', '.mkv')):
                # Enlever l'extension pour comparer
                name = Path(f).stem
                normal_videos.add(name)
                print(f"📹 Normal video found: {name}")
    
    if anomaly_folder and os.path.exists(anomaly_folder):
        for f in os.listdir(anomaly_folder):
            if f.endswith(('.mp4', '.avi', '.mov', '.mkv')):
                name = Path(f).stem
                anomaly_videos.add(name)
                print(f"📹 Anomaly video found: {name}")
    
    print(f"\n📊 Statistics:")
    print(f"   Normal videos: {len(normal_videos)}")
    print(f"   Anomaly videos: {len(anomaly_videos)}")
    print("="*50)
    
    # Parcourir output_clips pour trouver toutes les vidéos traitées
    videos_processed = 0
    videos_annotated = 0
    
    for video_id in os.listdir(output_clips_dir):
        video_path = os.path.join(output_clips_dir, video_id)
        tg_file = os.path.join(video_path, "temporal_graph.json")
        
        if not os.path.isdir(video_path) or not os.path.exists(tg_file):
            continue
        
        videos_processed += 1
        
        # Déterminer si la vidéo est normale ou anormale
        # On cherche si l'ID de la vidéo (sans extension) est dans normal_videos ou anomaly_videos
        is_normal = False
        is_anomaly = False
        
        # Comparaison exacte ou partielle
        for normal_name in normal_videos:
            if normal_name in video_id or video_id in normal_name:
                is_normal = True
                break
        
        for anomaly_name in anomaly_videos:
            if anomaly_name in video_id or video_id in anomaly_name:
                is_anomaly = True
                break
        
        # Déterminer le label
        if is_anomaly:
            label = 1
            label_name = "ANOMALY"
        elif is_normal:
            label = 0
            label_name = "NORMAL"
        else:
            # Si non trouvé, demander à l'utilisateur
            print(f"\n⚠️  Video not found in normal/anomaly folders: {video_id}")
            user_input = input(f"   Est-ce une anomalie? (1=oui, 0=non, s=skip): ")
            if user_input.lower() == 's':
                continue
            label = int(user_input)
            label_name = "ANOMALY" if label == 1 else "NORMAL"
        
        # Charger temporal_graph pour connaître les segments
        with open(tg_file, 'r') as f:
            tg_data = json.load(f)
        
        temporal_graph = tg_data.get("temporal_graph", {})
        nodes = temporal_graph.get("nodes", [])
        
        if not nodes:
            print(f"⚠️  No nodes found in {video_id}, skipping...")
            continue
        
        # Annoter chaque segment
        video_annotations = {}
        for node in nodes:
            segment_id = node.get("id")
            video_annotations[segment_id] = label
        
        annotations[video_id] = video_annotations
        videos_annotated += 1
        print(f"✅ {video_id}: {len(nodes)} segments -> {label_name}")
    
    # Sauvegarder le fichier d'annotations
    os.makedirs(os.path.dirname(output_file), exist_ok=True)
    with open(output_file, 'w') as f:
        json.dump(annotations, f, indent=2)
    
    print("\n" + "="*50)
    print(f"✅ Annotations saved to {output_file}")
    print(f"   Videos processed in output_clips: {videos_processed}")
    print(f"   Videos annotated: {videos_annotated}")
    
    # Statistiques
    total_segments = sum(len(v) for v in annotations.values())
    normal_segments = sum(sum(1 for label in v.values() if label == 0) for v in annotations.values())
    anomaly_segments = sum(sum(1 for label in v.values() if label == 1) for v in annotations.values())
    
    print(f"\n📊 Segment statistics:")
    print(f"   Total segments: {total_segments}")
    print(f"   Normal segments (label=0): {normal_segments}")
    print(f"   Anomaly segments (label=1): {anomaly_segments}")
    print("="*50)

if __name__ == "__main__":
    # ⚠️ IMPORTANT: Modifie ces chemins selon ton installation !
    normal_folder = r"C:\Users\ilefm\Downloads\ucf_crime_videos\normal"
    anomaly_folder = r"C:\Users\ilefm\Downloads\ucf_crime_videos\anomaly"
    
    generate_annotations_from_folders(normal_folder, anomaly_folder)