#!/usr/bin/env python3
"""
evaluate_gnn.py - Compare les scores AVANT et APRÈS le GNN
Avec recherche du meilleur seuil
"""

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import json
import torch
import numpy as np
from gnn.gnn_model import AnomalyGNN
from gnn.gnn_dataset import AnomalyGraphDataset
from gnn.feature_builder import FeatureBuilder

def evaluate_with_thresholds():
    print("="*60)
    print("📊 Évaluation du modèle GNN avec recherche de seuil")
    print("="*60)
    
    # 1. Charger le modèle
    checkpoint_path = "checkpoints/gnn_best.pth"
    if not os.path.exists(checkpoint_path):
        print(f"❌ Checkpoint non trouvé: {checkpoint_path}")
        return
    
    checkpoint = torch.load(checkpoint_path, map_location="cpu")
    model = AnomalyGNN(node_features=8, edge_features=6, hidden_dim=64, num_layers=2)
    model.load_state_dict(checkpoint['model_state_dict'])
    model.eval()
    print("✅ Modèle GNN chargé")
    
    # 2. Charger le dataset
    dataset = AnomalyGraphDataset(
        data_dir="output_clips",
        annotations_file="data/annotations/segment_labels.json"
    )
    
    # 3. Collecter toutes les prédictions
    all_probs = []
    all_labels = []
    
    for i in range(len(dataset)):
        data = dataset[i]
        with torch.no_grad():
            logits = model(data)
            probs = torch.softmax(logits, dim=1)
            anomaly_probs = probs[:, 1]
        
        all_probs.extend(anomaly_probs.numpy())
        all_labels.extend(data.y.numpy())
    
    all_probs = np.array(all_probs)
    all_labels = np.array(all_labels)
    
    print(f"\n📊 Statistiques des probabilités d'anomalie:")
    print(f"   Min: {all_probs.min():.3f}")
    print(f"   Max: {all_probs.max():.3f}")
    print(f"   Moyenne: {all_probs.mean():.3f}")
    
    # 4. Tester différents seuils
    print("\n🔍 Recherche du meilleur seuil:")
    print("-" * 60)
    print(f"{'Seuil':<10} {'Accuracy':<12} {'Normal recall':<15} {'Anomalie recall':<15}")
    print("-" * 60)
    
    best_threshold = 0.5
    best_accuracy = 0
    
    for threshold in np.arange(0.1, 0.91, 0.05):
        preds = (all_probs >= threshold).astype(int)
        
        # Calculer les métriques
        correct = (preds == all_labels).sum()
        accuracy = correct / len(all_labels)
        
        # Recall par classe
        normal_mask = all_labels == 0
        anomaly_mask = all_labels == 1
        
        normal_recall = (preds[normal_mask] == 0).sum() / normal_mask.sum() if normal_mask.sum() > 0 else 0
        anomaly_recall = (preds[anomaly_mask] == 1).sum() / anomaly_mask.sum() if anomaly_mask.sum() > 0 else 0
        
        print(f"{threshold:.2f}       {accuracy:.4f}      {normal_recall:.4f}           {anomaly_recall:.4f}")
        
        if accuracy > best_accuracy:
            best_accuracy = accuracy
            best_threshold = threshold
    
    print("-" * 60)
    print(f"\n🏆 Meilleur seuil: {best_threshold:.2f} (Accuracy: {best_accuracy:.2%})")
    
    # 5. Évaluation avec le meilleur seuil
    preds = (all_probs >= best_threshold).astype(int)
    correct = (preds == all_labels).sum()
    
    print(f"\n📊 Résultats avec seuil optimal ({best_threshold:.2f}):")
    print(f"   ✅ Accuracy: {correct}/{len(all_labels)} = {best_accuracy:.2%}")
    
    # Matrice de confusion
    normal_mask = all_labels == 0
    anomaly_mask = all_labels == 1
    
    tn = ((preds[normal_mask] == 0).sum())  # Vrais Normaux
    fp = ((preds[normal_mask] == 1).sum())  # Faux Anomalies
    fn = ((preds[anomaly_mask] == 0).sum())  # Faux Normaux
    tp = ((preds[anomaly_mask] == 1).sum())  # Vraies Anomalies
    
    print(f"\n📊 Matrice de confusion:")
    print(f"   Vrais Normaux: {tn}")
    print(f"   Faux Anomalies: {fp}")
    print(f"   Faux Normaux: {fn}")
    print(f"   Vraies Anomalies: {tp}")

if __name__ == "__main__":
    evaluate_with_thresholds()