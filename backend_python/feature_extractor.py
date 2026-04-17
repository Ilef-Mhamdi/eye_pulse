from transformers import ViTModel, AutoImageProcessor
from PIL import Image
import torch

class FeatureExtractor:
    def __init__(self, device="cpu"):
        self.device = device
        print("Loading ViT feature extractor...")
        self.processor = AutoImageProcessor.from_pretrained(
            "google/vit-base-patch16-224", use_fast=True
        )
        self.model = ViTModel.from_pretrained(
            "google/vit-base-patch16-224"
        ).to(device).eval()
        print("✅ ViT feature extractor ready (768-dim)")

    def get_batch_embeddings_per_frame(self, frames):
        """
        Takes a list of PIL Images, returns a (N, 768) tensor of CLS embeddings.
        One embedding per frame — the pipeline will pool them into a clip embedding.
        """
        if not frames:
            return torch.zeros(1, 768)

        pil_frames = []
        for f in frames:
            if isinstance(f, Image.Image):
                pil_frames.append(f.convert("RGB"))
            else:
                # If it's a numpy array
                pil_frames.append(Image.fromarray(f).convert("RGB"))

        try:
            inputs = self.processor(
                images=pil_frames, return_tensors="pt"
            ).to(self.device)
            with torch.no_grad():
                out = self.model(**inputs)
                # CLS token per frame: shape (N, 768)
                cls_tokens = out.last_hidden_state[:, 0, :]
            return cls_tokens.cpu()
        except Exception as e:
            print(f"⚠️ FeatureExtractor error: {e}")
            return torch.zeros(len(pil_frames), 768)