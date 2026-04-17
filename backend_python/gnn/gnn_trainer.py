"""
gnn_trainer.py - Boucle d'entraînement complète (avec gestion petits datasets)
"""

import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import random_split
from torch_geometric.loader import DataLoader
import os
from datetime import datetime

class GNNTrainer:
    def __init__(self, 
                 model,
                 dataset,
                 learning_rate=0.001,
                 batch_size=8,
                 epochs=100,
                 device="cpu"):
        
        self.model = model.to(device)
        self.dataset = dataset
        self.device = device
        self.batch_size = batch_size
        self.epochs = epochs
        
        dataset_size = len(dataset)
        
        # Gestion des petits datasets
        if dataset_size >= 4:
            train_size = int(0.8 * dataset_size)
            val_size = dataset_size - train_size
            self.train_dataset, self.val_dataset = random_split(
                dataset, [train_size, val_size]
            )
        elif dataset_size >= 2:
            # Si on a 2 ou 3 vidéos, on met 1 en validation
            self.train_dataset = dataset
            self.val_dataset = []
            print(f"⚠️ Small dataset ({dataset_size} videos) - no validation split")
        else:
            # Si 1 seule vidéo, tout en entraînement
            self.train_dataset = dataset
            self.val_dataset = []
            print(f"⚠️ Very small dataset ({dataset_size} video) - training only, no validation")
        
        # Créer les loaders uniquement si les datasets ne sont pas vides
        if len(self.train_dataset) > 0:
            self.train_loader = DataLoader(self.train_dataset, batch_size=batch_size, shuffle=True)
        else:
            self.train_loader = []
            print("❌ No training data available!")
        
        if len(self.val_dataset) > 0:
            self.val_loader = DataLoader(self.val_dataset, batch_size=batch_size, shuffle=False)
        else:
            self.val_loader = []
        
        # Optimiseur et loss
        self.optimizer = optim.Adam(model.parameters(), lr=learning_rate)
        self.criterion = nn.CrossEntropyLoss()
        
        # Métriques
        self.best_val_acc = 0.0
        self.checkpoint_dir = "checkpoints"
        os.makedirs(self.checkpoint_dir, exist_ok=True)
    
    def train_epoch(self):
        if not self.train_loader:
            return 0.0, 0.0
        
        self.model.train()
        total_loss = 0
        correct = 0
        total = 0
        
        for batch in self.train_loader:
            batch = batch.to(self.device)
            
            self.optimizer.zero_grad()
            out = self.model(batch)
            loss = self.criterion(out, batch.y)
            loss.backward()
            self.optimizer.step()
            
            total_loss += loss.item()
            pred = out.argmax(dim=1)
            correct += (pred == batch.y).sum().item()
            total += batch.y.size(0)
        
        train_acc = correct / total if total > 0 else 0.0
        return total_loss / len(self.train_loader), train_acc
    
    def validate(self):
        if not self.val_loader:
            return 0.0, 0.0
        
        self.model.eval()
        total_loss = 0
        correct = 0
        total = 0
        
        with torch.no_grad():
            for batch in self.val_loader:
                batch = batch.to(self.device)
                out = self.model(batch)
                loss = self.criterion(out, batch.y)
                
                total_loss += loss.item()
                pred = out.argmax(dim=1)
                correct += (pred == batch.y).sum().item()
                total += batch.y.size(0)
        
        val_acc = correct / total if total > 0 else 0.0
        return total_loss / len(self.val_loader), val_acc
    
    def train(self):
        print(f"🚀 Starting training on {self.device}")
        print(f"📊 Train samples: {len(self.train_dataset)}")
        print(f"📊 Val samples: {len(self.val_dataset)}")
        
        if len(self.train_dataset) == 0:
            print("❌ Cannot train: no training data!")
            return
        
        for epoch in range(self.epochs):
            train_loss, train_acc = self.train_epoch()
            val_loss, val_acc = self.validate()
            
            print(f"Epoch {epoch+1}/{self.epochs}")
            print(f"  Train Loss: {train_loss:.4f}, Acc: {train_acc:.4f}")
            
            if self.val_loader:
                print(f"  Val Loss: {val_loss:.4f}, Acc: {val_acc:.4f}")
            
            # Sauvegarder meilleur modèle (basé sur validation ou train si pas de val)
            current_acc = val_acc if self.val_loader else train_acc
            if current_acc > self.best_val_acc:
                self.best_val_acc = current_acc
                self.save_checkpoint()
                print(f"  ✅ New best model! (acc={current_acc:.4f})")
        
        print(f"\n🏆 Training complete. Best accuracy: {self.best_val_acc:.4f}")
    
    def save_checkpoint(self):
        checkpoint = {
            'model_state_dict': self.model.state_dict(),
            'optimizer_state_dict': self.optimizer.state_dict(),
            'best_val_acc': self.best_val_acc,
            'timestamp': datetime.now().isoformat()
        }
        path = os.path.join(self.checkpoint_dir, 'gnn_best.pth')
        torch.save(checkpoint, path)
        print(f"  💾 Checkpoint saved: {path}")
    
    def load_checkpoint(self, checkpoint_path):
        if os.path.exists(checkpoint_path):
            checkpoint = torch.load(checkpoint_path, map_location=self.device)
            self.model.load_state_dict(checkpoint['model_state_dict'])
            self.optimizer.load_state_dict(checkpoint['optimizer_state_dict'])
            self.best_val_acc = checkpoint['best_val_acc']
            print(f"✅ Loaded checkpoint from {checkpoint_path}")
            return True
        return False