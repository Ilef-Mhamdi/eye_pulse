"""
gnn_model.py - Architecture du GNN pour scoring d'anomalies
Version avec dropout élevé pour généralisation
"""

import torch
import torch.nn as nn
import torch.nn.functional as F
from torch_geometric.nn import GCNConv

class AnomalyGNN(nn.Module):
    def __init__(self, 
                 node_features=8,
                 edge_features=6,
                 hidden_dim=64,
                 num_layers=2,
                 dropout=0.5):
        super().__init__()
        
        self.dropout = dropout
        self.num_layers = num_layers
        
        # Première couche
        self.conv1 = GCNConv(node_features, hidden_dim)
        
        # Deuxième couche (si num_layers >= 2)
        if num_layers >= 2:
            self.conv2 = GCNConv(hidden_dim, hidden_dim)
        
        # Couche de sortie
        self.classifier = nn.Sequential(
            nn.Linear(hidden_dim, 32),
            nn.ReLU(),
            nn.Dropout(dropout),
            nn.Linear(32, 2)
        )
    
    def forward(self, data):
        x, edge_index = data.x, data.edge_index
        
        # Première couche
        x = self.conv1(x, edge_index)
        x = F.relu(x)
        x = F.dropout(x, p=self.dropout, training=self.training)
        
        # Deuxième couche (si disponible)
        if self.num_layers >= 2:
            x = self.conv2(x, edge_index)
            x = F.relu(x)
            x = F.dropout(x, p=self.dropout, training=self.training)
        
        # Classification
        out = self.classifier(x)
        return out
    
    def predict_anomaly_score(self, data):
        logits = self.forward(data)
        probs = F.softmax(logits, dim=-1)
        return probs[:, 1]