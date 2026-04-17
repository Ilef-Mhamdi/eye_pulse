"""
inference_integration.py - Remplace graph_score par GNN
Version corrigée avec les bonnes dimensions
"""

import torch
import os
from gnn.gnn_model import AnomalyGNN
from gnn.feature_builder import FeatureBuilder

class GNNInference:
    def __init__(self, checkpoint_path="checkpoints/gnn_best.pth", device="cpu"):
        self.device = device
        self.model = None
        self.feature_builder = FeatureBuilder()
        self.checkpoint_path = checkpoint_path
        
        if os.path.exists(checkpoint_path):
            self.load_model(checkpoint_path)
        else:
            print("⚠️ No GNN checkpoint found. Using fallback scoring.")
    
    def load_model(self, checkpoint_path):
        """Charge le modèle entraîné avec les BONNES dimensions"""
        checkpoint = torch.load(checkpoint_path, map_location=self.device)
        
        # Dimensions IDENTIQUES à l'entraînement
        # hidden_dim=64, num_layers=2 (pas 128 et 3!)
        self.model = AnomalyGNN(
            node_features=8,
            edge_features=6,
            hidden_dim=64,      # ← Important: 64, pas 128
            num_layers=2,       # ← Important: 2, pas 3
            dropout=0.5
        )
        self.model.load_state_dict(checkpoint['model_state_dict'])
        self.model.to(self.device)
        self.model.eval()
        print(f"✅ GNN model loaded from {checkpoint_path}")
    
    def compute_graph_score(self, segment_data: dict, temporal_graph: dict = None) -> float:
        """Calcule le graph_score en utilisant le GNN entraîné"""
        if self.model is None:
            return segment_data.get("graph_score", 0.5)
        
        try:
            # Construire les features du nœud
            node_features = self.feature_builder.build_node_features(segment_data)
            
            # Créer un petit graphe avec un seul nœud
            import torch
            from torch_geometric.data import Data
            
            x = torch.tensor([node_features], dtype=torch.float)
            data = Data(x=x, edge_index=torch.zeros((2, 0), dtype=torch.long))
            
            with torch.no_grad():
                logits = self.model(data)
                probs = torch.softmax(logits, dim=1)
                anomaly_prob = probs[0, 1].item()
            
            return anomaly_prob
            
        except Exception as e:
            print(f"⚠️ GNN inference failed: {e}")
            return segment_data.get("graph_score", 0.5)