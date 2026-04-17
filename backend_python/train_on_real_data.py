"""
train_on_real_data.py - Train anomaly model on REAL CLIP embeddings
"""

import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader
import numpy as np
import pickle
from sklearn.model_selection import train_test_split
import os

# Force CPU (since you're on CPU)
device = 'cpu'
print(f"Using device: {device}")


class ImprovedAnomalyMLP(nn.Module):
    """
    Improved MLP for anomaly detection.
    Trained on real CLIP embeddings from your videos.
    """
    def __init__(self, input_dim=512):
        super().__init__()
        self.model = nn.Sequential(
            # Layer 1: Expand to 1024
            nn.Linear(input_dim, 1024),
            nn.BatchNorm1d(1024),
            nn.ReLU(),
            nn.Dropout(0.3),
            
            # Layer 2: Compress to 512
            nn.Linear(1024, 512),
            nn.BatchNorm1d(512),
            nn.ReLU(),
            nn.Dropout(0.3),
            
            # Layer 3: Compress to 256
            nn.Linear(512, 256),
            nn.BatchNorm1d(256),
            nn.ReLU(),
            nn.Dropout(0.2),
            
            # Layer 4: Compress to 128
            nn.Linear(256, 128),
            nn.BatchNorm1d(128),
            nn.ReLU(),
            
            # Layer 5: Output (anomaly score)
            nn.Linear(128, 1),
            nn.Sigmoid()
        )
    
    def forward(self, x):
        return self.model(x)


class EmbeddingDataset(Dataset):
    """Dataset for CLIP embeddings"""
    def __init__(self, embeddings, labels):
        self.embeddings = torch.tensor(embeddings, dtype=torch.float32)
        self.labels = torch.tensor(labels, dtype=torch.float32).unsqueeze(1)  # Add dimension
    
    def __len__(self):
        return len(self.labels)
    
    def __getitem__(self, idx):
        return self.embeddings[idx], self.labels[idx]


def train_model(model, train_loader, val_loader, epochs=100, lr=0.001):
    """
    Train the anomaly detection model on real data.
    """
    model = model.to(device)
    criterion = nn.BCELoss()
    optimizer = optim.Adam(model.parameters(), lr=lr, weight_decay=1e-5)
    scheduler = optim.lr_scheduler.ReduceLROnPlateau(optimizer, mode='min', patience=10, factor=0.5)
    
    best_val_loss = float('inf')
    best_val_acc = 0.0
    
    print("=" * 60)
    print("STARTING TRAINING ON REAL DATA")
    print("=" * 60)
    
    for epoch in range(epochs):
        # Training phase
        model.train()
        train_loss = 0.0
        train_correct = 0
        train_total = 0
        
        for embeddings, labels in train_loader:
            embeddings = embeddings.to(device)
            labels = labels.to(device)
            
            # Forward pass
            outputs = model(embeddings)
            loss = criterion(outputs, labels)
            
            # Backward pass
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
            
            train_loss += loss.item()
            predicted = (outputs > 0.5).float()
            train_correct += (predicted == labels).sum().item()
            train_total += labels.size(0)
        
        # Validation phase
        model.eval()
        val_loss = 0.0
        val_correct = 0
        val_total = 0
        
        with torch.no_grad():
            for embeddings, labels in val_loader:
                embeddings = embeddings.to(device)
                labels = labels.to(device)
                
                outputs = model(embeddings)
                loss = criterion(outputs, labels)
                
                val_loss += loss.item()
                predicted = (outputs > 0.5).float()
                val_correct += (predicted == labels).sum().item()
                val_total += labels.size(0)
        
        # Calculate averages
        train_loss /= len(train_loader)
        val_loss /= len(val_loader)
        train_acc = train_correct / train_total
        val_acc = val_correct / val_total
        
        # Update learning rate
        scheduler.step(val_loss)
        
        # Print progress every 10 epochs
        if (epoch + 1) % 10 == 0 or epoch == 0:
            print(f"Epoch {epoch+1:3d}/{epochs} | Train Loss: {train_loss:.4f} | Train Acc: {train_acc:.4f} | Val Loss: {val_loss:.4f} | Val Acc: {val_acc:.4f} | LR: {optimizer.param_groups[0]['lr']:.6f}")
        
        # Save best model
        if val_acc > best_val_acc:
            best_val_acc = val_acc
            best_val_loss = val_loss
            torch.save(model.state_dict(), 'trained_anomaly_model_real.pth')
            if (epoch + 1) % 10 == 0:
                print(f"  ✅ New best model! Val Acc: {val_acc:.4f} ({val_acc*100:.1f}%) | Val Loss: {val_loss:.4f}")
    
    print("=" * 60)
    print(f"✅ TRAINING COMPLETE!")
    print(f"   Best Validation Accuracy: {best_val_acc:.4f} ({best_val_acc*100:.1f}%)")
    print(f"   Best Validation Loss: {best_val_loss:.4f}")
    print("=" * 60)
    
    return model


# ============================================
# MAIN TRAINING
# ============================================

print("=" * 60)
print("ANOMALY DETECTION TRAINING")
print("Using REAL CLIP embeddings from your videos")
print("=" * 60)

# Check if training data exists
if not os.path.exists('training_data.pkl'):
    print("\n❌ training_data.pkl not found!")
    print("Please run extract_embeddings_for_training.py first")
    exit()

# Load training data
print("\n📂 Loading training data...")
with open('training_data.pkl', 'rb') as f:
    data = pickle.load(f)

embeddings = np.array(data['embeddings'])
labels = np.array(data['labels'])

print(f"✅ Loaded {len(embeddings)} samples")
print(f"   Normal clips (label 0): {sum(labels == 0)}")
print(f"   Anomaly clips (label 1): {sum(labels == 1)}")
print(f"   Normal/Anomaly ratio: {sum(labels == 0) / sum(labels == 1):.2f}")

# Split into train and validation (80% train, 20% validation)
print("\n📊 Splitting data...")
train_emb, val_emb, train_labels, val_labels = train_test_split(
    embeddings, labels, test_size=0.2, random_state=42, stratify=labels
)

train_dataset = EmbeddingDataset(train_emb, train_labels)
val_dataset = EmbeddingDataset(val_emb, val_labels)

train_loader = DataLoader(train_dataset, batch_size=64, shuffle=True)
val_loader = DataLoader(val_dataset, batch_size=64, shuffle=False)

print(f"   Training samples: {len(train_dataset)}")
print(f"   Validation samples: {len(val_dataset)}")

# Create model
print("\n🔧 Creating improved MLP model...")
model = ImprovedAnomalyMLP(input_dim=512)
print(f"✅ Model created with {sum(p.numel() for p in model.parameters()):,} parameters")

# Train
print("\n🏋️ Starting training (this will take 5-10 minutes)...")
print("=" * 60)
trained_model = train_model(model, train_loader, val_loader, epochs=100)

# Save final model
torch.save(trained_model.state_dict(), 'trained_anomaly_model_real.pth')
print("\n✅ Final model saved as: trained_anomaly_model_real.pth")

# Test on a few samples
print("\n📊 Testing on validation samples:")
trained_model.eval()
with torch.no_grad():
    # Pick 10 random validation samples
    indices = np.random.choice(len(val_emb), min(10, len(val_emb)), replace=False)
    
    print("   Sample predictions:")
    for idx in indices:
        emb = torch.tensor(val_emb[idx], dtype=torch.float32).unsqueeze(0)
        score = trained_model(emb).item()
        true_label = "ANOMALY" if val_labels[idx] == 1 else "NORMAL"
        # Show more detail for anomalies
        if true_label == "ANOMALY":
            print(f"   🔴 Score: {score:.3f} | True: {true_label}")
        else:
            print(f"   🟢 Score: {score:.3f} | True: {true_label}")

print("\n" + "=" * 60)
print("✅ TRAINING COMPLETE!")
print("📁 Model saved as: trained_anomaly_model_real.pth")
print("")
print("Next steps:")
print("1. Update your .env to use this model:")
print('   ANOMALY_MODEL_REF=C:\\Users\\ilefm\\Downloads\\Anomalens-main (1)\\Anomalens-main\\backend_python\\trained_anomaly_model_real.pth')
print("2. Restart your server: python main.py")
print("3. Upload a video and test!")
print("=" * 60)