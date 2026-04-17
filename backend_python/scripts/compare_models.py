#!/usr/bin/env python3
"""
compare_models.py - Comparaison RÉELLE entre AVEC GNN et SANS GNN
Version corrigée - gère les cas sans anomalies
"""

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import json
import torch
import torch.nn as nn
import numpy as np

# ============================================================
# 1. MODÈLE SANS GNN (MLP simple non entraîné)
# ============================================================
class MLPWithoutGNN(nn.Module):
    def __init__(self, input_dim=8):
        super().__init__()
        self.model = nn.Sequential(
            nn.Linear(input_dim, 32),
            nn.ReLU(),
            nn.Linear(32, 2)
        )
    
    def forward(self, x):
        if hasattr(x, 'x'):
            x = x.x
        return self.model(x)
    
    def predict_score(self, x):
        if hasattr(x, 'x'):
            x = x.x
        logits = self.forward(x)
        probs = torch.softmax(logits, dim=1)
        return probs[:, 1]

# ============================================================
# 2. MODÈLE AVEC GNN (entraîné)
# ============================================================
from gnn.gnn_model import AnomalyGNN
from gnn.gnn_dataset import AnomalyGraphDataset

# ============================================================
# 3. CHARGEMENT DES DONNÉES
# ============================================================
print("="*80)
print("📊 COMPARAISON RÉELLE: AVEC GNN vs SANS GNN")
print("="*80)

# Charger le dataset
dataset = AnomalyGraphDataset(
    data_dir="output_clips",
    annotations_file="data/annotations/segment_labels.json"
)

if len(dataset) == 0:
    print("❌ Aucune donnée trouvée!")
    exit()

# Collecter tous les segments
all_features = []
all_labels = []

for i in range(len(dataset)):
    data = dataset[i]
    all_features.append(data.x)
    all_labels.append(data.y)

X = torch.cat(all_features, dim=0)
y = torch.cat(all_labels, dim=0)

# Compter les classes
normal_count = (y == 0).sum().item()
anomaly_count = (y == 1).sum().item()

print(f"\n📊 Dataset:")
print(f"   Nombre de vidéos: {len(dataset)}")
print(f"   Nombre total de segments: {len(X)}")
print(f"   Segments normaux (label=0): {normal_count}")
print(f"   Segments anomalies (label=1): {anomaly_count}")

if anomaly_count == 0:
    print("\n⚠️ ATTENTION: Aucun segment anomalie dans le dataset!")
    print("   La comparaison ne sera pas significative.")
    print("   Upload des vidéos d'anomalies et ré-entraîne le modèle.")

# ============================================================
# 4. MODÈLE SANS GNN (MLP)
# ============================================================
print("\n" + "="*80)
print("🔹 1. MODÈLE SANS GNN (MLP simple)")
print("="*80)

model_without_gnn = MLPWithoutGNN(input_dim=X.shape[1])
model_without_gnn.eval()

scores_without_gnn = []
preds_without_gnn = []

with torch.no_grad():
    for i in range(len(dataset)):
        data = dataset[i]
        scores = model_without_gnn.predict_score(data)
        scores_without_gnn.extend(scores.numpy())
        preds_without_gnn.extend((scores >= 0.5).int().numpy())

scores_without_gnn = np.array(scores_without_gnn)
preds_without_gnn = np.array(preds_without_gnn)
y_np = y.numpy()

# Métriques SANS GNN
acc_without = (preds_without_gnn == y_np).mean()
normal_recall_without = ((preds_without_gnn[y_np == 0] == 0).sum() / normal_count) if normal_count > 0 else 0
anomaly_recall_without = ((preds_without_gnn[y_np == 1] == 1).sum() / anomaly_count) if anomaly_count > 0 else 0

print(f"\n📊 Résultats:")
print(f"   Accuracy: {acc_without:.4f} ({acc_without:.2%})")
print(f"   Recall (normaux): {normal_recall_without:.4f} ({normal_recall_without:.2%})")
print(f"   Recall (anomalies): {anomaly_recall_without:.4f} ({anomaly_recall_without:.2%})")
print(f"   Scores: min={scores_without_gnn.min():.4f}, max={scores_without_gnn.max():.4f}, mean={scores_without_gnn.mean():.4f}")

# ============================================================
# 5. MODÈLE AVEC GNN (entraîné)
# ============================================================
print("\n" + "="*80)
print("🔹 2. MODÈLE AVEC GNN (GCN entraîné)")
print("="*80)

checkpoint_path = "checkpoints/gnn_best.pth"
if not os.path.exists(checkpoint_path):
    print("❌ Checkpoint non trouvé! Lance d'abord: python scripts/train_gnn.py")
    exit()

checkpoint = torch.load(checkpoint_path, map_location="cpu")
model_with_gnn = AnomalyGNN(node_features=X.shape[1], hidden_dim=64, num_layers=2)
model_with_gnn.load_state_dict(checkpoint['model_state_dict'])
model_with_gnn.eval()

scores_with_gnn = []
preds_with_gnn = []

with torch.no_grad():
    for i in range(len(dataset)):
        data = dataset[i]
        logits = model_with_gnn(data)
        probs = torch.softmax(logits, dim=1)
        scores = probs[:, 1]
        scores_with_gnn.extend(scores.numpy())
        preds_with_gnn.extend((scores >= 0.5).int().numpy())

scores_with_gnn = np.array(scores_with_gnn)
preds_with_gnn = np.array(preds_with_gnn)

# Métriques AVEC GNN
acc_with = (preds_with_gnn == y_np).mean()
normal_recall_with = ((preds_with_gnn[y_np == 0] == 0).sum() / normal_count) if normal_count > 0 else 0
anomaly_recall_with = ((preds_with_gnn[y_np == 1] == 1).sum() / anomaly_count) if anomaly_count > 0 else 0

print(f"\n📊 Résultats:")
print(f"   Accuracy: {acc_with:.4f} ({acc_with:.2%})")
print(f"   Recall (normaux): {normal_recall_with:.4f} ({normal_recall_with:.2%})")
print(f"   Recall (anomalies): {anomaly_recall_with:.4f} ({anomaly_recall_with:.2%})")
print(f"   Scores: min={scores_with_gnn.min():.4f}, max={scores_with_gnn.max():.4f}, mean={scores_with_gnn.mean():.4f}")

# ============================================================
# 6. TABLEAU COMPARATIF
# ============================================================
print("\n" + "="*80)
print("📊 TABLEAU COMPARATIF")
print("="*80)

print(f"""
┌─────────────────────────────────┬───────────────────┬───────────────────┐
│ Métrique                        │ SANS GNN          │ AVEC GNN          │
├─────────────────────────────────┼───────────────────┼───────────────────┤
│ Accuracy                        │ {acc_without:.4f} ({acc_without:.2%})    │ {acc_with:.4f} ({acc_with:.2%})    │
├─────────────────────────────────┼───────────────────┼───────────────────┤
│ Recall (normaux)                │ {normal_recall_without:.4f} ({normal_recall_without:.2%})    │ {normal_recall_with:.4f} ({normal_recall_with:.2%})    │
├─────────────────────────────────┼───────────────────┼───────────────────┤
│ Recall (anomalies)              │ {anomaly_recall_without:.4f} ({anomaly_recall_without:.2%})    │ {anomaly_recall_with:.4f} ({anomaly_recall_with:.2%})    │
├─────────────────────────────────┼───────────────────┼───────────────────┤
│ Score moyen                     │ {scores_without_gnn.mean():.4f}          │ {scores_with_gnn.mean():.4f}          │
├─────────────────────────────────┼───────────────────┼───────────────────┤
│ Utilisation graphe temporel     │ NON               │ OUI               │
├─────────────────────────────────┼───────────────────┼───────────────────┤
│ Modèle entraîné                 │ NON               │ OUI               │
└─────────────────────────────────┴───────────────────┴───────────────────┘
""")

# ============================================================
# 7. EXEMPLES DE PRÉDICTIONS
# ============================================================
print("\n" + "="*80)
print("📋 EXEMPLES DE PRÉDICTIONS")
print("="*80)

print("\n┌─────┬─────────────┬──────────────────────┬──────────────────────┬─────┐")
print("│  #  │ Vérité      │ SANS GNN             │ AVEC GNN             │ GNN │")
print("├─────┼─────────────┼──────────────────────┼──────────────────────┼─────┤")

for i in range(min(10, len(y_np))):
    true = "ANOMALIE" if y_np[i] == 1 else "NORMAL"
    pred_without = "ANOMALIE" if preds_without_gnn[i] == 1 else "NORMAL"
    pred_with = "ANOMALIE" if preds_with_gnn[i] == 1 else "NORMAL"
    score_without = scores_without_gnn[i]
    score_with = scores_with_gnn[i]
    
    correct = "✅" if preds_with_gnn[i] == y_np[i] else "❌"
    
    print(f"│ {i+1:2} │ {true:9} │ {pred_without:5} ({score_without:.3f}) │ {pred_with:5} ({score_with:.3f}) │ {correct}   │")

print("└─────┴─────────────┴──────────────────────┴──────────────────────┴─────┘")

# ============================================================
# 8. CONCLUSION
# ============================================================
print("\n" + "="*80)
print("📝 CONCLUSION")
print("="*80)

if anomaly_count == 0:
    print("""
   ⚠️ Données insuffisantes pour une comparaison valide.
   
   Pour une vraie comparaison:
   1. Upload des vidéos d'anomalies (shooting, burglary, abuse)
   2. Annote-les dans data/annotations/segment_labels.json
   3. Relance python scripts/train_gnn.py
   4. Relance python scripts/compare_models.py
    """)
elif acc_with > acc_without:
    print("""
   ✅ Le modèle AVEC GNN est SUPÉRIEUR au modèle SANS GNN !
   """)
else:
    print("""
   ⚠️ Ajoute plus de données d'entraînement pour améliorer le GNN.
   """)

print("="*80)
print("✨ Comparaison terminée !")
print("="*80)