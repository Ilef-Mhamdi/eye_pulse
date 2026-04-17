#!/usr/bin/env python3
"""
train_gnn.py - Lance l'entraînement du modèle GNN (version optimisée)
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from gnn.gnn_dataset import AnomalyGraphDataset
from gnn.gnn_model import AnomalyGNN
from gnn.gnn_trainer import GNNTrainer
import torch

def main():
    print("="*60)
    print("🎯 GNN Training for Anomaly Detection (OPTIMIZED)")
    print("="*60)
    
    # 1. Charger le dataset
    print("\n📂 Loading dataset...")
    dataset = AnomalyGraphDataset(
        data_dir="output_clips",
        annotations_file="data/annotations/segment_labels.json",
        balance_classes=True,   # Active l'équilibrage
        balance_ratio=1.0       # Parfaitement équilibré
    )
    
    if len(dataset) == 0:
        print("❌ No videos found with temporal graphs!")
        return
    
    print(f"✅ Loaded {len(dataset)} videos")
    
    # 2. Créer le modèle (avec dropouts plus élevés pour éviter overfitting)
    print("\n🏗️  Creating GNN model...")
    model = AnomalyGNN(
        node_features=8,
        edge_features=6,
        hidden_dim=64,      # Réduit pour éviter overfitting
        num_layers=2,       # Moins de couches
        dropout=0.5         # Plus de dropout
    )
    
    # 3. Entraîner avec meilleurs paramètres
    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"💻 Using device: {device}")
    
    trainer = GNNTrainer(
        model=model,
        dataset=dataset,
        learning_rate=0.0005,   # Plus petit
        batch_size=8,
        epochs=100,              # Plus d'époques
        device=device
    )
    
    trainer.train()
    
    print("\n✨ Training script completed!")

if __name__ == "__main__":
    main()