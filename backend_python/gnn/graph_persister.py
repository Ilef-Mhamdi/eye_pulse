"""
graph_persister.py - Sauvegarde des scene_graph et temporal_graph pour entraînement GNN
À intégrer dans pipeline_multiagent.py
"""

import json
import os
from datetime import datetime
from typing import Dict, Any, Optional

class GraphPersister:
    """Sauvegarde automatique des graphes dans output_clips/"""
    
    def __init__(self, output_dir: str = "output_clips"):
        self.output_dir = output_dir
    
    def save_scene_graph(self, 
                         video_id: str, 
                         segment_id: str, 
                         scene_graph: Dict[str, Any],
                         metadata: Optional[Dict] = None) -> str:
        """
        Sauvegarde un scene_graph dans output_clips/{video_id}/{segment_id}/
        """
        # Créer le dossier
        segment_dir = os.path.join(self.output_dir, video_id, segment_id)
        os.makedirs(segment_dir, exist_ok=True)
        
        # Préparer les données
        data = {
            "video_id": video_id,
            "segment_id": segment_id,
            "timestamp": datetime.now().isoformat(),
            "scene_graph": scene_graph,
            "metadata": metadata or {}
        }
        
        # Sauvegarder
        filepath = os.path.join(segment_dir, "scene_graph.json")
        with open(filepath, 'w') as f:
            json.dump(data, f, indent=2, default=str)
        
        print(f"✅ Scene graph saved: {filepath}")
        return filepath
    
    def save_temporal_graph(self,
                           video_id: str,
                           temporal_graph: Dict[str, Any],
                           segment_labels: Optional[Dict] = None) -> str:
        """
        Sauvegarde le temporal_graph complet de la vidéo
        """
        # Dossier vidéo
        video_dir = os.path.join(self.output_dir, video_id)
        os.makedirs(video_dir, exist_ok=True)
        
        # Préparer les données
        data = {
            "video_id": video_id,
            "timestamp": datetime.now().isoformat(),
            "temporal_graph": temporal_graph,
            "segment_labels": segment_labels or {}
        }
        
        # Sauvegarder
        filepath = os.path.join(video_dir, "temporal_graph.json")
        with open(filepath, 'w') as f:
            json.dump(data, f, indent=2, default=str)
        
        print(f"✅ Temporal graph saved: {filepath}")
        return filepath
    
    def load_temporal_graph(self, video_id: str) -> Optional[Dict]:
        """Charge un temporal_graph sauvegardé"""
        filepath = os.path.join(self.output_dir, video_id, "temporal_graph.json")
        if os.path.exists(filepath):
            with open(filepath, 'r') as f:
                return json.load(f)
        return None
    
    def load_scene_graph(self, video_id: str, segment_id: str) -> Optional[Dict]:
        """Charge un scene_graph sauvegardé"""
        filepath = os.path.join(self.output_dir, video_id, segment_id, "scene_graph.json")
        if os.path.exists(filepath):
            with open(filepath, 'r') as f:
                return json.load(f)
        return None