"""
gnn_dataset.py - Dataset PyTorch Geometric pour entraînement GNN
Avec équilibrage des classes pour éviter le biais "tout anomalie"
"""

import json
import os
import random
from typing import List, Dict, Any, Optional
import torch
from torch_geometric.data import Data, Dataset
import numpy as np

class AnomalyGraphDataset(Dataset):
    """Dataset pour classification d'anomalies sur graphes temporels"""
    
    def __init__(self, 
                 data_dir: str = "output_clips",
                 annotations_file: Optional[str] = None,
                 transform=None,
                 balance_classes: bool = False,
                 balance_ratio: float = 1.0):
        """
        Args:
            data_dir: Dossier contenant les vidéos avec temporal_graph.json
            annotations_file: Fichier JSON avec labels manuels des segments
            balance_classes: Si True, équilibre les classes (normal vs anomalie)
            balance_ratio: Ratio pour l'équilibrage (1.0 = parfaitement équilibré)
        """
        super().__init__()
        
        self.data_dir = data_dir
        self.transform = transform
        self.balance_classes = balance_classes
        self.balance_ratio = balance_ratio
        
        # Charger les annotations manuelles
        self.annotations = {}
        if annotations_file and os.path.exists(annotations_file):
            with open(annotations_file, 'r') as f:
                self.annotations = json.load(f)
        
        # Scanner toutes les vidéos disponibles
        self.videos = self._scan_videos()
        
        # Si équilibrage demandé, créer une liste équilibrée
        self.balanced_indices = None
        if balance_classes:
            self._create_balanced_indices()
        
        print(f"📊 Found {len(self.videos)} videos with temporal graphs")
        if balance_classes and self.balanced_indices:
            print(f"⚖️  Balanced mode: {len(self.balanced_indices)} segments (normal/anomalie équilibré)")
    
    def _scan_videos(self) -> List[str]:
        """Trouve toutes les vidéos avec temporal_graph.json"""
        videos = []
        if not os.path.exists(self.data_dir):
            return videos
        for item in os.listdir(self.data_dir):
            video_path = os.path.join(self.data_dir, item)
            tg_file = os.path.join(video_path, "temporal_graph.json")
            if os.path.isdir(video_path) and os.path.exists(tg_file):
                videos.append(item)
        return videos
    
    def _create_balanced_indices(self):
        """Crée une liste d'indices équilibrée (même nombre de normaux et anomalies)"""
        normal_indices = []
        anomaly_indices = []
        
        # Parcourir toutes les vidéos pour collecter les indices par classe
        for video_idx, video_id in enumerate(self.videos):
            tg_path = os.path.join(self.data_dir, video_id, "temporal_graph.json")
            with open(tg_path, 'r') as f:
                tg_data = json.load(f)
            
            nodes = tg_data.get("temporal_graph", {}).get("nodes", [])
            
            for node_idx, node in enumerate(nodes):
                segment_id = node.get("id")
                label = 0
                if video_id in self.annotations:
                    label = self.annotations[video_id].get(segment_id, 0)
                
                if label == 0:
                    normal_indices.append((video_idx, node_idx))
                else:
                    anomaly_indices.append((video_idx, node_idx))
        
        # Équilibrer
        normal_count = len(normal_indices)
        anomaly_count = len(anomaly_indices)
        
        print(f"📊 Classes originales: Normal={normal_count}, Anomalie={anomaly_count}")
        
        # Prendre le même nombre de chaque
        target_count = int(min(normal_count, anomaly_count) * self.balance_ratio)
        
        normal_balanced = random.sample(normal_indices, target_count) if target_count <= normal_count else normal_indices
        anomaly_balanced = random.sample(anomaly_indices, target_count) if target_count <= anomaly_count else anomaly_indices
        
        self.balanced_indices = normal_balanced + anomaly_balanced
        random.shuffle(self.balanced_indices)
        
        print(f"⚖️  Classes équilibrées: Normal={len(normal_balanced)}, Anomalie={len(anomaly_balanced)}")
    
    def _get_segment_from_indices(self, video_idx: int, node_idx: int) -> tuple:
        """Récupère un segment spécifique par ses indices"""
        video_id = self.videos[video_idx]
        tg_path = os.path.join(self.data_dir, video_id, "temporal_graph.json")
        
        with open(tg_path, 'r') as f:
            tg_data = json.load(f)
        
        nodes = tg_data.get("temporal_graph", {}).get("nodes", [])
        
        if node_idx >= len(nodes):
            return None, None
        
        node = nodes[node_idx]
        segment_id = node.get("id")
        
        # Construire les features
        features = self._build_node_features(segment_id, node)
        
        # Récupérer le label
        label = 0
        if video_id in self.annotations:
            label = self.annotations[video_id].get(segment_id, 0)
        
        return features, label
    
    def _build_node_features(self, 
                            segment_id: str, 
                            segment_data: Dict) -> torch.Tensor:
        """
        Construit les features pour un nœud (segment)
        Version ROBUSTE - toujours 8 features
        """
        features = []
        
        # 1. Vision score
        features.append(float(segment_data.get("vision_score", 0.0)))
        
        # 2. Temporal score
        features.append(float(segment_data.get("temporal_score", 0.0)))
        
        # 3. Semantic score
        features.append(float(segment_data.get("semantic_score", 0.0)))
        
        # 4. Anomaly score
        features.append(float(segment_data.get("anomaly_score", 0.0)))
        
        # 5. Nombre de clips (normalisé)
        num_clips = segment_data.get("num_clips", 0)
        if isinstance(num_clips, (list, dict)):
            num_clips = 0
        features.append(min(float(num_clips) / 50.0, 1.0))
        
        # 6. Nombre de clips anormaux (normalisé)
        anomalous_clips = segment_data.get("anomalous_clips", 0)
        if isinstance(anomalous_clips, (list, dict)):
            anomalous_clips = 0
        features.append(min(float(anomalous_clips) / 20.0, 1.0))
        
        # 7. Durée du segment (normalisée)
        duration = segment_data.get("duration", 30.0)
        if isinstance(duration, (list, dict)):
            duration = 30.0
        features.append(min(float(duration) / 60.0, 1.0))
        
        # 8. Classe prédite (0=Normal, 1=Anormal)
        predicted_class = segment_data.get("predicted_class", "Normal")
        if isinstance(predicted_class, (list, dict)):
            predicted_class = "Normal"
        features.append(1.0 if predicted_class != "Normal" else 0.0)
        
        # Debug: afficher les features une fois
        if not hasattr(self, '_debug_shown'):
            print(f"🔧 Node features: {features}")
            print(f"   Shape: {len(features)} features")
            self._debug_shown = True
        
        return torch.tensor(features, dtype=torch.float)
    
    def _build_edge_features(self, edge_data: Dict) -> torch.Tensor:
        """
        Construit les features pour une arête (relation entre segments)
        """
        features = []
        
        # Type de relation (one-hot)
        rel_type = edge_data.get("type", "after")
        rel_map = {"after": 0, "continuation": 1, "interaction": 2}
        one_hot = [0, 0, 0]
        if rel_type in rel_map:
            one_hot[rel_map[rel_type]] = 1
        features.extend(one_hot)
        
        # Écart temporel (normalisé)
        time_gap = edge_data.get("time_gap", 0.0)
        features.append(min(time_gap / 60.0, 1.0))
        
        # Similarité (si disponible)
        similarity = edge_data.get("similarity", 0.5)
        features.append(similarity)
        
        return torch.tensor(features, dtype=torch.float)
    
    def len(self) -> int:
        """Nombre d'éléments dans le dataset"""
        if self.balance_classes and self.balanced_indices:
            return len(self.balanced_indices)
        return len(self.videos)
    
    def get(self, idx: int) -> Data:
        """Construit un graphe PyTorch Geometric pour une vidéo ou un segment équilibré"""
        
        # Mode équilibré : retourner un segment individuel
        if self.balance_classes and self.balanced_indices:
            video_idx, node_idx = self.balanced_indices[idx]
            features, label = self._get_segment_from_indices(video_idx, node_idx)
            
            if features is None:
                return Data(x=torch.zeros((1, 8)), y=torch.tensor([0]))
            
            # Créer un Data object avec un seul nœud (pas de graphe)
            x = features.unsqueeze(0)  # (1, 8)
            y = torch.tensor([label], dtype=torch.long)
            edge_index = torch.zeros((2, 0), dtype=torch.long)
            edge_attr = torch.zeros((0, 6))
            
            return Data(x=x, edge_index=edge_index, edge_attr=edge_attr, y=y)
        
        # Mode normal : retourner le graphe complet de la vidéo
        video_id = self.videos[idx]
        tg_path = os.path.join(self.data_dir, video_id, "temporal_graph.json")
        
        with open(tg_path, 'r') as f:
            tg_data = json.load(f)
        
        temporal_graph = tg_data.get("temporal_graph", {})
        nodes = temporal_graph.get("nodes", [])
        edges = temporal_graph.get("edges", [])
        
        # Construire features des nœuds
        node_features = []
        node_labels = []
        
        for node in nodes:
            segment_id = node.get("id")
            features = self._build_node_features(segment_id, node)
            node_features.append(features)
            
            # Récupérer label depuis annotations manuelles
            label = 0
            if video_id in self.annotations:
                segment_label = self.annotations[video_id].get(segment_id, 0)
                label = int(segment_label)
            node_labels.append(label)
        
        # Construire edge_index et edge_attr
        edge_index = []
        edge_attr = []
        
        for edge in edges:
            source = edge.get("source")
            target = edge.get("target")
            
            src_idx = next((i for i, n in enumerate(nodes) if n.get("id") == source), None)
            tgt_idx = next((i for i, n in enumerate(nodes) if n.get("id") == target), None)
            
            if src_idx is not None and tgt_idx is not None:
                edge_index.append([src_idx, tgt_idx])
                edge_attr.append(self._build_edge_features(edge))
        
        # Convertir en tensors
        if node_features:
            x = torch.stack(node_features)
        else:
            x = torch.zeros((0, 8))
        
        y = torch.tensor(node_labels, dtype=torch.long)
        
        if edge_index:
            edge_index = torch.tensor(edge_index, dtype=torch.long).t().contiguous()
        else:
            edge_index = torch.zeros((2, 0), dtype=torch.long)
        
        # Gérer edge_attr avec dimensions variables
        if edge_attr:
            valid_attrs = [e for e in edge_attr if e.size(0) == 6]
            if valid_attrs:
                edge_attr = torch.stack(valid_attrs)
            else:
                edge_attr = torch.zeros((0, 6))
        else:
            edge_attr = torch.zeros((0, 6))
        
        data = Data(x=x, edge_index=edge_index, edge_attr=edge_attr, y=y)
        data.video_id = video_id
        
        return data