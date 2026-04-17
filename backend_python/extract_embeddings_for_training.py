"""
extract_embeddings_for_training.py - Extract CLIP embeddings from videos for training
"""

import os
import torch
import numpy as np
import pickle
from PIL import Image
import cv2
from feature_extractor import FeatureExtractor
from frame_extractor import FrameExtractor

def extract_embeddings_from_video(video_path, feature_extractor, frame_extractor, clip_length=16):
    """
    Extract CLIP embeddings from all clips in a video.
    
    Args:
        video_path: Path to video file
        feature_extractor: CLIP feature extractor
        frame_extractor: Video frame extractor
        clip_length: Number of frames per clip
    
    Returns:
        List of embeddings (each is average of clip frames)
    """
    embeddings = []
    
    # Get video info
    video_info = frame_extractor.get_video_info(video_path)
    fps = video_info["fps"]
    total_frames = video_info["total_frames"]
    
    print(f"Processing video: {video_path}")
    print(f"  Frames: {total_frames}, FPS: {fps}")
    
    # Extract clips
    clips = []
    for clip_frames, clip_time in frame_extractor.extract_clips(video_path, start_frame=0, end_frame=total_frames):
        clips.append(clip_frames)
    
    print(f"  Extracted {len(clips)} clips")
    
    # Extract embeddings for each clip
    for i, clip_frames in enumerate(clips):
        # Get per-frame embeddings
        embeddings_result = feature_extractor.get_batch_embeddings_per_frame(clip_frames)
        
        # Handle HuggingFace output
        if hasattr(embeddings_result, 'pooler_output'):
            frame_embeddings = embeddings_result.pooler_output
        elif hasattr(embeddings_result, 'last_hidden_state'):
            frame_embeddings = embeddings_result.last_hidden_state.mean(dim=1)
        elif torch.is_tensor(embeddings_result):
            frame_embeddings = embeddings_result
        else:
            continue
        
        # Average frames to get clip embedding
        clip_embedding = frame_embeddings.mean(dim=0).numpy()
        embeddings.append(clip_embedding)
        
        if (i + 1) % 10 == 0:
            print(f"  Processed {i+1}/{len(clips)} clips")
    
    return embeddings


def main():
    # Initialize
    device = "cpu"
    feature_extractor = FeatureExtractor(device=device)
    frame_extractor = FrameExtractor(clip_length=16)
    
    # Paths to your videos
    # Put normal videos in one folder, anomaly videos in another
    normal_videos_folder = "C:/Users/ilefm/Downloads/Anomalens-main (1)/Anomalens-main/backend_python/training_data/normal"
    anomaly_videos_folder = "C:/Users/ilefm/Downloads/Anomalens-main (1)/Anomalens-main/backend_python/training_data/anomaly"
    
    # Create folders if they don't exist
    os.makedirs(normal_videos_folder, exist_ok=True)
    os.makedirs(anomaly_videos_folder, exist_ok=True)
    
    print("=" * 50)
    print("EXTRACTING CLIP EMBEDDINGS FOR TRAINING")
    print("=" * 50)
    print("\n📁 Place normal videos in:", normal_videos_folder)
    print("📁 Place anomaly videos in:", anomaly_videos_folder)
    print("\n⚠️ You need to manually copy videos to these folders first!")
    print("   Normal videos = safe, non-anomalous content")
    print("   Anomaly videos = burglary, fighting, vandalism, etc.")
    print("\n" + "=" * 50)
    
    # Check if folders have videos
    normal_videos = [f for f in os.listdir(normal_videos_folder) if f.endswith(('.mp4', '.avi', '.mov'))]
    anomaly_videos = [f for f in os.listdir(anomaly_videos_folder) if f.endswith(('.mp4', '.avi', '.mov'))]
    
    print(f"\n📊 Found {len(normal_videos)} normal videos")
    print(f"📊 Found {len(anomaly_videos)} anomaly videos")
    
    if len(normal_videos) == 0 and len(anomaly_videos) == 0:
        print("\n❌ No videos found! Please add videos to the folders and run again.")
        return
    
    # Extract normal embeddings
    normal_embeddings = []
    for video in normal_videos:
        video_path = os.path.join(normal_videos_folder, video)
        embeddings = extract_embeddings_from_video(video_path, feature_extractor, frame_extractor)
        normal_embeddings.extend(embeddings)
    
    # Extract anomaly embeddings
    anomaly_embeddings = []
    for video in anomaly_videos:
        video_path = os.path.join(anomaly_videos_folder, video)
        embeddings = extract_embeddings_from_video(video_path, feature_extractor, frame_extractor)
        anomaly_embeddings.extend(embeddings)
    
    # Combine
    all_embeddings = normal_embeddings + anomaly_embeddings
    all_labels = [0] * len(normal_embeddings) + [1] * len(anomaly_embeddings)
    
    # Save
    data = {
        'embeddings': all_embeddings,
        'labels': all_labels,
        'normal_count': len(normal_embeddings),
        'anomaly_count': len(anomaly_embeddings)
    }
    
    with open('training_data.pkl', 'wb') as f:
        pickle.dump(data, f)
    
    print("\n" + "=" * 50)
    print("✅ TRAINING DATA EXTRACTED!")
    print(f"   Normal embeddings: {len(normal_embeddings)}")
    print(f"   Anomaly embeddings: {len(anomaly_embeddings)}")
    print(f"   Total: {len(all_embeddings)}")
    print("\n📁 Saved to: training_data.pkl")
    print("=" * 50)


if __name__ == "__main__":
    main()