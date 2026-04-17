"""
feature_builder.py - Construction des features pour les nœuds et arêtes du graphe
"""

import torch
import numpy as np
from typing import Dict, Any, List, Optional
from torch_geometric.data import Data

class FeatureBuilder:
    """
    Construit les features pour les nœuds (segments) et arêtes du graphe temporel
    """
    
    def __init__(self):
        pass
    
    def build_node_features(self, segment_data: Dict[str, Any]) -> List[float]:
        """
        Construit les features pour un segment (nœud)
        
        Args:
            segment_data: Données du segment (vision_score, temporal_score, etc.)
            
        Returns:
            Liste de 8 features
        """
        features = []
        
        # 1. Vision score
        features.append(segment_data.get("vision_score", 0.0))
        
        # 2. Temporal score
        features.append(segment_data.get("temporal_score", 0.0))
        
        # 3. Semantic score
        features.append(segment_data.get("semantic_score", 0.0))
        
        # 4. Anomaly score (combiné)
        features.append(segment_data.get("anomaly_score", 0.0))
        
        # 5. Nombre de clips (normalisé)
        num_clips = segment_data.get("num_clips", 0)
        features.append(min(num_clips / 50.0, 1.0))
        
        # 6. Nombre de clips anormaux (normalisé)
        anomalous_clips = segment_data.get("anomalous_clips", 0)
        features.append(min(anomalous_clips / 20.0, 1.0))
        
        # 7. Durée du segment (normalisée)
        duration = segment_data.get("duration", 30.0)
        features.append(min(duration / 60.0, 1.0))
        
        # 8. Classe prédite (0=Normal, 1=Anormal)
        predicted_class = segment_data.get("predicted_class", "Normal")
        features.append(1.0 if predicted_class != "Normal" else 0.0)
        
        return features
    
    def build_edge_features(self, edge_data: Dict[str, Any]) -> List[float]:
        """
        Construit les features pour une arête entre deux segments
        
        Args:
            edge_data: Données de l'arête (type, time_gap, similarity)
            
        Returns:
            Liste de 6 features (3 one-hot + 3 numériques)
        """
        features = []
        
        # Type de relation (one-hot encoding)
        rel_type = edge_data.get("type", "after")
        rel_map = {"after": 0, "continuation": 1, "interaction": 2}
        one_hot = [0, 0, 0]
        if rel_type in rel_map:
            one_hot[rel_map[rel_type]] = 1
        features.extend(one_hot)
        
        # Écart temporel (normalisé)
        time_gap = edge_data.get("time_gap", 0.0)
        features.append(min(time_gap / 60.0, 1.0))
        
        # Similarité entre segments
        similarity = edge_data.get("similarity", 0.5)
        features.append(similarity)
        
        # Distance sémantique (complément de similarité)
        features.append(1.0 - similarity)
        
        return features
    
    def build_temporal_graph_data(self, 
                                   temporal_graph: Dict[str, Any],
                                   current_segment_data: Optional[Dict] = None) -> Data:
        """
        Construit un objet Data PyTorch Geometric à partir du graphe temporel
        
        Args:
            temporal_graph: Graphe temporel complet
            current_segment_data: Données du segment courant (optionnel)
            
        Returns:
            Data object pour PyTorch Geometric
        """
        nodes = temporal_graph.get("nodes", [])
        edges = temporal_graph.get("edges", [])
        
        # Si on a des données du segment courant, les ajouter/mettre à jour
        if current_segment_data and nodes:
            # Mettre à jour le dernier nœud ou ajouter
            pass
        
        # Construire features des nœuds
        node_features = []
        for node in nodes:
            features = self.build_node_features(node)
            node_features.append(features)
        
        # Construire edge_index et edge_attr
        edge_index = []
        edge_attr = []
        
        for edge in edges:
            source = edge.get("source")
            target = edge.get("target")
            
            # Trouver les indices
            src_idx = None
            tgt_idx = None
            for i, node in enumerate(nodes):
                if node.get("id") == source:
                    src_idx = i
                if node.get("id") == target:
                    tgt_idx = i
            
            if src_idx is not None and tgt_idx is not None:
                edge_index.append([src_idx, tgt_idx])
                edge_attr.append(self.build_edge_features(edge))
        
        # Convertir en tensors
        if node_features:
            x = torch.tensor(node_features, dtype=torch.float)
        else:
            x = torch.zeros((0, 8), dtype=torch.float)
        
        if edge_index:
            edge_index = torch.tensor(edge_index, dtype=torch.long).t().contiguous()
            edge_attr = torch.tensor(edge_attr, dtype=torch.float)
        else:
            edge_index = torch.zeros((2, 0), dtype=torch.long)
            edge_attr = torch.zeros((0, 6), dtype=torch.float)
        
        # Labels par défaut (seront remplacés par les vraies annotations si disponibles)
        y = torch.zeros(len(nodes), dtype=torch.long)
        
        data = Data(x=x, edge_index=edge_index, edge_attr=edge_attr, y=y)
        return data
    
    def extract_segment_features_from_pipeline(self, segment_context) -> Dict[str, Any]:
        """
        Extrait les features d'un segment context du pipeline
        
        Args:
            segment_context: Objet SegmentContext du pipeline
            
        Returns:
            Dictionnaire des features
        """
        return {
            "vision_score": getattr(segment_context, 'vision_score', 0.0),
            "temporal_score": getattr(segment_context, 'temporal_score', 0.0),
            "semantic_score": getattr(segment_context, 'semantic_score', 0.0),
            "anomaly_score": getattr(segment_context, 'anomaly_score', 0.0),
            "num_clips": len(getattr(segment_context, 'top_clips', [])),
            "anomalous_clips": getattr(segment_context, 'anomalous_clip_count', 0),
            "duration": (getattr(segment_context, 'segment_end', 0) - getattr(segment_context, 'segment_start', 0)) / 30.0,
            "predicted_class": getattr(segment_context, 'segment_predicted_class', "Normal"),
            "segment_id": getattr(segment_context, 'segment_id', ""),
            "adaptive_threshold": getattr(segment_context, 'adaptive_threshold', 0.5)
        }