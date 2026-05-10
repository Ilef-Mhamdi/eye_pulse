"""
multilabel_classifier.py — Hierarchical multi-label classifier for AnomaLens
==============================================================================
Replaces forced single-label predictions with group-aware soft predictions.

Usage:
    from multilabel_classifier import HierarchicalClassifier
    clf = HierarchicalClassifier()
    result = clf.classify("Arson_001.mp4", raw_score=0.92, raw_label="Vandalism")
    # → {"label": "Arson", "group": "Destructive", "score": 0.92,
    #    "hierarchical_score": 0.5, "exact_match": False, "group_match": True}
"""

from dataclasses import dataclass, asdict
from typing import Optional

# ──────────────────────────────────────────────
# Class hierarchy
# ──────────────────────────────────────────────
CLASS_HIERARCHY = {
    "Violence":         ["Abuse", "Assault", "Fighting", "Stabbing"],
    "Theft":            ["Robbery", "Shoplifting", "Burglary", "Stealing"],
    "Destructive":      ["Arson", "Vandalism", "Explosion", "Bombing"],
    "Law_Enforcement":  ["Arrest", "Shooting", "Trespassing"],
    "Traffic":          ["RoadAccident", "CarJacking", "DrivingUnderInfluence"],
    "Normal":           ["Normal"],
}

LABEL_TO_GROUP: dict[str, str] = {
    lbl: grp
    for grp, lbls in CLASS_HIERARCHY.items()
    for lbl in lbls
}

# UCF-Crime filename prefix → canonical label
PREFIX_MAP = {
    "Abuse":            "Abuse",
    "Arrest":           "Arrest",
    "Arson":            "Arson",
    "Assault":          "Assault",
    "RoadAccidents":    "RoadAccident",
    "Robbery":          "Robbery",
    "Normal_Videos":    "Normal",
    "Fighting":         "Fighting",
    "Shooting":         "Shooting",
    "Shoplifting":      "Shoplifting",
    "Explosion":        "Explosion",
    "Vandalism":        "Vandalism",
    "Stealing":         "Stealing",
}


@dataclass
class ClassificationResult:
    video_name: str
    true_label: Optional[str]       # from ground truth if available
    pred_label: str                  # model's hard prediction
    pred_group: str                  # hierarchical group
    true_group: Optional[str]        # ground truth group
    anomaly_score: float
    exact_match: bool
    group_match: bool
    hierarchical_score: float        # 1.0 exact, 0.5 group, 0.0 miss

    def to_dict(self):
        return asdict(self)


class HierarchicalClassifier:
    def __init__(self, hierarchy: dict = None):
        self.hierarchy = hierarchy or CLASS_HIERARCHY
        self.label_to_group = {
            lbl: grp
            for grp, lbls in self.hierarchy.items()
            for lbl in lbls
        }

    def group_of(self, label: str) -> str:
        return self.label_to_group.get(label, "Unknown")

    def true_label_from_filename(self, filename: str) -> Optional[str]:
        """Infer ground truth from UCF-Crime filename prefix."""
        name = filename.replace(".mp4", "").replace(".avi", "")
        for prefix, label in PREFIX_MAP.items():
            if name.startswith(prefix):
                return label
        return None

    def hierarchical_score(self, true_label: str, pred_label: str) -> float:
        if true_label == pred_label:
            return 1.0
        if self.group_of(true_label) == self.group_of(pred_label):
            return 0.5
        return 0.0

    def classify(
        self,
        video_name: str,
        raw_score: float,
        raw_label: str,
        gt_label: Optional[str] = None,
    ) -> ClassificationResult:
        """
        Parameters
        ----------
        video_name : str    filename (used for prefix-based GT inference if gt_label is None)
        raw_score  : float  anomaly_score from the model (0–1)
        raw_label  : str    model's predicted class
        gt_label   : str    ground truth label (optional; inferred from filename if omitted)
        """
        true_label = gt_label or self.true_label_from_filename(video_name)
        pred_group = self.group_of(raw_label)
        true_group = self.group_of(true_label) if true_label else None

        exact = (true_label == raw_label) if true_label else None
        grp_match = (true_group == pred_group) if true_group else None
        h_score = self.hierarchical_score(true_label, raw_label) if true_label else None

        return ClassificationResult(
            video_name=video_name,
            true_label=true_label,
            pred_label=raw_label,
            pred_group=pred_group,
            true_group=true_group,
            anomaly_score=raw_score,
            exact_match=exact,
            group_match=grp_match,
            hierarchical_score=h_score,
        )

    def batch_evaluate(self, records: list[dict]) -> dict:
        """
        records: list of dicts with keys:
            video_name, anomaly_score, predicted_class, [gt_label]

        Returns summary metrics dict.
        """
        results = []
        for rec in records:
            r = self.classify(
                video_name=rec["video_name"],
                raw_score=rec.get("anomaly_score", 0.0),
                raw_label=rec.get("predicted_class", "Unknown"),
                gt_label=rec.get("gt_label"),
            )
            results.append(r)

        matched = [r for r in results if r.true_label is not None]
        if not matched:
            return {"error": "No ground truth labels available for any video"}

        exact_acc = sum(r.exact_match for r in matched) / len(matched)
        hier_acc  = sum(r.hierarchical_score for r in matched) / len(matched)
        grp_acc   = sum(r.group_match for r in matched) / len(matched)

        from collections import Counter
        per_class = Counter(r.true_label for r in matched)
        per_class_hier = {}
        for r in matched:
            if r.true_label:
                per_class_hier.setdefault(r.true_label, []).append(r.hierarchical_score)
        per_class_avg = {cls: round(sum(v)/len(v), 3)
                         for cls, v in per_class_hier.items()}

        return {
            "n_evaluated":           len(matched),
            "exact_accuracy":        round(exact_acc, 4),
            "hierarchical_accuracy": round(hier_acc, 4),
            "group_accuracy":        round(grp_acc, 4),
            "per_class_support":     dict(per_class),
            "per_class_hier_score":  per_class_avg,
            "detailed":              [r.to_dict() for r in matched],
        }


# ──────────────────────────────────────────────
# Quick self-test
# ──────────────────────────────────────────────
if __name__ == "__main__":
    clf = HierarchicalClassifier()

    tests = [
        ("Arson_001.mp4",           0.93, "Vandalism"),   # group match (Destructive)
        ("Abuse_001.mp4",           0.88, "Abuse"),        # exact match
        ("Normal_Videos_001.mp4",   0.15, "Normal"),       # exact match
        ("RoadAccidents_001.mp4",   0.91, "RoadAccident"), # exact match
        ("Robbery_001.mp4",         0.78, "Shoplifting"),  # group match (Theft)
        ("Assault_001.mp4",         0.82, "Arrest"),       # miss (diff group)
    ]

    print(f"\n{'Video':<30} {'True':>12} {'Pred':>12} {'Group':>12} {'HScore':>8}")
    print("─"*76)
    for vid, score, pred in tests:
        r = clf.classify(vid, score, pred)
        print(f"{vid:<30} {r.true_label or '?':>12} {r.pred_label:>12} "
              f"{'✓' if r.group_match else '✗':>12} {r.hierarchical_score:>8.1f}")
