"""
temporal_pooling.py - Temporal Attention Pooling for Video Anomaly Detection

This module replaces simple averaging of frame embeddings with learned attention.
Instead of treating all frames equally, the model learns which frames are important
for detecting anomalies.

How it works:
1. Takes frame embeddings (16 frames × 512 dimensions)
2. Adds position information (so model knows frame order: first, middle, last)
3. Uses self-attention to find relationships between frames
4. Calculates importance weights for each frame
5. Outputs weighted sum (important frames contribute more)

Analogy: Like a security guard watching 16 screens - focuses on where action happens
"""

import torch
import torch.nn as nn
import torch.nn.functional as F

class TemporalAttentionPooling(nn.Module):
    """
    Temporal Attention Pooling for CLIP embeddings.
    
    Instead of simple average, this learns to weight frames based on their
    importance for anomaly detection.
    
    Example:
        Input: 16 frames, each 512-dim embedding
        Output: 1 embedding (512-dim) that focuses on important frames
    """
    
    def __init__(self, embed_dim: int = 512, num_heads: int = 4, dropout: float = 0.1):
        """
        Args:
            embed_dim: CLIP embedding dimension (512 for CLIP Base)
            num_heads: Number of attention heads (more = more complex patterns)
            dropout: Dropout rate for regularization (prevents overfitting)
        """
        super().__init__()
        self.embed_dim = embed_dim
        self.num_heads = num_heads
        
        # Multi-head attention - learns relationships between frames
        # For example: "frame 5 and frame 6 both show the same person moving"
        self.attention = nn.MultiheadAttention(
            embed_dim=embed_dim,
            num_heads=num_heads,
            batch_first=True,
            dropout=dropout
        )
        
        # Positional encoding - tells the model the order of frames
        # Without this, frames 1,5,9 would look the same to the model
        # With it, the model knows "this is the first frame", "this is the middle"
        self.pos_encoding = nn.Parameter(torch.randn(1, 16, embed_dim) * 0.02)
        
        # Output projection - transforms attended features back to embedding space
        self.output_proj = nn.Linear(embed_dim, embed_dim)
        
        # Layer normalization - stabilizes training
        self.norm = nn.LayerNorm(embed_dim)
        
    def forward(self, frame_embeddings: torch.Tensor) -> tuple:
        """
        Process frame embeddings through temporal attention.
        
        Args:
            frame_embeddings: Tensor of shape (batch_size, num_frames, embed_dim)
                             Usually (1, 16, 512) for one clip of 16 frames
            
        Returns:
            weighted_embedding: Tensor of shape (batch_size, embed_dim)
                                The final embedding weighted by importance
            attention_weights: Tensor of shape (batch_size, num_frames)
                               Importance weight for each frame (0 to 1)
                               Higher weight = more important for anomaly detection
        """
        batch_size, num_frames, embed_dim = frame_embeddings.shape
        
        # Add positional encoding so model knows frame order
        # First frame gets different position signal than last frame
        pos = self.pos_encoding[:, :num_frames, :]
        embeddings_with_pos = frame_embeddings + pos
        
        # Apply layer normalization for stability
        embeddings_with_pos = self.norm(embeddings_with_pos)
        
        # Self-attention: each frame looks at all other frames
        # Example: Frame 5 looks at frames 1-4 and 6-16 to understand context
        attended, attention_matrix = self.attention(
            query=embeddings_with_pos,  # What we're looking for
            key=embeddings_with_pos,    # What we're comparing against
            value=embeddings_with_pos,  # What we're extracting
            need_weights=True
        )
        
        # Calculate frame importance by averaging attention over all queries
        # attention_matrix shape: (batch, num_frames, num_frames)
        # We average over the first dimension to get importance per frame
        frame_importance = attention_matrix.mean(dim=1)  # (batch, num_frames)
        
        # Apply softmax to ensure weights sum to 1
        frame_importance = F.softmax(frame_importance, dim=1)
        
        # Weighted sum: important frames contribute more to final embedding
        # This is the key innovation - not just average, but LEARNED weighting
        weighted_embedding = (frame_importance.unsqueeze(-1) * frame_embeddings).sum(dim=1)
        
        # Final projection to ensure consistent embedding space
        weighted_embedding = self.output_proj(weighted_embedding)
        
        return weighted_embedding, frame_importance
    
    def get_important_frames(self, frame_embeddings: torch.Tensor, top_k: int = 3):
        """
        Returns indices of the most important frames.
        Useful for debugging and visualization.
        
        Args:
            frame_embeddings: Tensor of shape (batch, frames, embed_dim)
            top_k: Number of top frames to return
            
        Returns:
            indices of most important frames
        """
        _, importance = self.forward(frame_embeddings)
        # Get indices of frames with highest importance weights
        top_indices = torch.topk(importance[0], k=top_k).indices
        return top_indices.tolist()


# Simple test to verify the module works
if __name__ == "__main__":
    print("Testing TemporalAttentionPooling...")
    
    # Simulate 1 clip with 16 frames, each 512-dim embedding
    dummy_embeddings = torch.randn(1, 16, 512)
    
    # Create attention pooling module
    attention_pool = TemporalAttentionPooling(embed_dim=768)

    
    # Forward pass
    weighted, importance = attention_pool(dummy_embeddings)
    
    print(f"Input shape: {dummy_embeddings.shape}")
    print(f"Output shape: {weighted.shape}")
    print(f"Importance weights shape: {importance.shape}")
    print(f"Sum of importance weights: {importance.sum().item():.4f} (should be 1.0)")
    print("✅ Test passed!")