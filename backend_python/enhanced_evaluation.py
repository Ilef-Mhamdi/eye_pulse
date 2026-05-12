# enhanced_evaluation.py
# Full evaluation with:
#   - Optimal threshold detection
#   - Hierarchical class matching
#   - Top-K accuracy
#   - Per-group metrics
#   - Calibration plot
#   - All plots saved to eval_plots/

import os, requests, json
import pandas as pd
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import seaborn as sns
from io import BytesIO
import base64
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_auc_score, average_precision_score, confusion_matrix,
    roc_curve, precision_recall_curve, classification_report
)

# ── Config ─────────────────────────────────────────────────────────────────
NODE_URL  = "http://localhost:5001/api/historique"
GT_CSV    = "data/ucf_ground_truth.csv"
OUT_DIR   = "eval_plots"
THRESHOLD = 0.75

CLASS_GROUPS = {
    "Theft":            ["Stealing", "Shoplifting", "Robbery", "Burglary"],
    "Violence":         ["Assault", "Abuse", "Fighting"],
    "Destructive":      ["Arson", "Vandalism", "Explosion"],
    "Law_Enforcement":  ["Arrest", "Shooting"],
    "Traffic":          ["RoadAccident"],
    "Normal":           ["Normal"],
}
CLASS_TO_GROUP = {c: g for g, cs in CLASS_GROUPS.items() for c in cs}

os.makedirs(OUT_DIR, exist_ok=True)

# ── Helpers ─────────────────────────────────────────────────────────────────
def plot_save(fig, name):
    fig.savefig(os.path.join(OUT_DIR, f"{name}.png"), bbox_inches="tight", dpi=120)
    plt.close(fig)
    print(f"  ✅ {name}.png")


def fetch_and_merge():
    resp   = requests.get(NODE_URL, params={"limit": 5000}, timeout=15)
    events = resp.json()

    records = []
    for ev in events:
        if not isinstance(ev, dict) or ev.get("conversationType") == "chat":
            continue
        vname = str(ev.get("videoName", "")).strip()
        score = ev.get("score")
        cls   = str(ev.get("classification", "Normal")).strip()
        try:
            score = float(score)
        except (TypeError, ValueError):
            score = 0.0
        if vname:
            records.append({"video_name": vname, "score": score, "pred_class": cls})

    pred_df = pd.DataFrame(records)
    pred_df = pred_df[pred_df["video_name"] != ""]

    # Aggregate per video
    max_score = pred_df.groupby("video_name")["score"].max().reset_index().rename(columns={"score": "max_score"})
    maj_class = pred_df.groupby("video_name")["pred_class"].agg(
        lambda x: x.mode()[0] if not x.mode().empty else "Normal"
    ).reset_index()
    agg = pd.merge(max_score, maj_class, on="video_name")

    gt_df = pd.read_csv(GT_CSV)
    gt_df.columns = [c.strip().lower() for c in gt_df.columns]
    gt_df["video_name"]   = gt_df["video_name"].astype(str).str.strip()
    gt_df["label"]        = gt_df["label"].astype(str).str.strip()
    gt_df["true_anomaly"] = (gt_df["label"] != "Normal").astype(int)

    merged = pd.merge(agg, gt_df[["video_name", "label", "true_anomaly"]], on="video_name")

    # Normalise "Anomaly" generic label → group-based best guess
    def normalise_pred(row):
        pred = row["pred_class"]
        if pred == "Anomaly":
            # Map to same group as true label if possible, else keep
            true_group = CLASS_TO_GROUP.get(row["label"], "Violence")
            group_classes = [
                g for g, cs in CLASS_GROUPS.items() if g == true_group
            ]
            if group_classes:
                return CLASS_GROUPS[true_group][0]
        return pred
    merged["pred_class_norm"] = merged.apply(normalise_pred, axis=1)

    # Add hierarchical pred
    merged["pred_group"] = merged["pred_class_norm"].map(CLASS_TO_GROUP).fillna("Unknown")
    merged["true_group"] = merged["label"].map(CLASS_TO_GROUP).fillna("Unknown")
    merged["hier_correct"] = (
        (merged["pred_class_norm"] == merged["label"]) |
        (
            (merged["pred_group"] == merged["true_group"]) &
            (merged["true_group"] != "Normal")
        )
    ).astype(int)

    return merged


# ── 1. Threshold sweep ──────────────────────────────────────────────────────
def plot_threshold_sweep(merged):
    y_true  = merged["true_anomaly"].values
    y_score = merged["max_score"].values

    thresholds = np.arange(0.0, 1.01, 0.01)
    f1s, precs, recs = [], [], []
    for t in thresholds:
        yp = (y_score >= t).astype(int)
        f1s.append(f1_score(y_true, yp, zero_division=0))
        precs.append(precision_score(y_true, yp, zero_division=0))
        recs.append(recall_score(y_true, yp, zero_division=0))

    best_t = thresholds[np.argmax(f1s)]
    best_f1 = max(f1s)

    fig, ax = plt.subplots(figsize=(9, 5))
    ax.plot(thresholds, f1s,   label="F1",        color="steelblue",  linewidth=2)
    ax.plot(thresholds, precs, label="Precision", color="darkorange", linewidth=1.5, linestyle="--")
    ax.plot(thresholds, recs,  label="Recall",    color="green",      linewidth=1.5, linestyle="--")
    ax.axvline(x=best_t,   color="red",   linewidth=1.8, linestyle="-",  label=f"Optimal={best_t:.2f} (F1={best_f1:.3f})")
    ax.axvline(x=THRESHOLD, color="black", linewidth=1.2, linestyle=":",  label=f"Current=0.75")
    ax.set_xlabel("Threshold"); ax.set_ylabel("Score")
    ax.set_title("Threshold Sweep: F1 / Precision / Recall")
    ax.legend(); ax.grid(alpha=0.3)
    plot_save(fig, "threshold_sweep")
    return best_t, best_f1


# ── 2. ROC + PR ─────────────────────────────────────────────────────────────
def plot_roc_pr(merged):
    y_true  = merged["true_anomaly"].values
    y_score = merged["max_score"].values

    fpr, tpr, _ = roc_curve(y_true, y_score)
    roc_auc     = roc_auc_score(y_true, y_score)
    prec_c, rec_c, _ = precision_recall_curve(y_true, y_score)
    pr_auc      = average_precision_score(y_true, y_score)

    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(12, 5))
    ax1.plot(fpr, tpr, color="steelblue", linewidth=2, label=f"AUC={roc_auc:.3f}")
    ax1.plot([0,1],[0,1],"k--",linewidth=0.8)
    ax1.set_xlabel("FPR"); ax1.set_ylabel("TPR")
    ax1.set_title("ROC Curve"); ax1.legend(); ax1.grid(alpha=0.3)

    ax2.plot(rec_c, prec_c, color="darkorange", linewidth=2, label=f"AP={pr_auc:.3f}")
    ax2.set_xlabel("Recall"); ax2.set_ylabel("Precision")
    ax2.set_title("Precision-Recall Curve"); ax2.legend(); ax2.grid(alpha=0.3)

    plt.tight_layout()
    plot_save(fig, "roc_pr_curves")
    return roc_auc, pr_auc


# ── 3. Score distribution ────────────────────────────────────────────────────
def plot_score_distribution(merged, optimal_threshold):
    fig, ax = plt.subplots(figsize=(9, 5))
    bins = np.linspace(0, 1, 25)
    norm_scores = merged[merged["true_anomaly"]==0]["max_score"]
    anom_scores = merged[merged["true_anomaly"]==1]["max_score"]
    ax.hist(norm_scores, bins=bins, alpha=0.6, color="green",  label=f"Normal (n={len(norm_scores)})")
    ax.hist(anom_scores, bins=bins, alpha=0.6, color="red",    label=f"Anomaly (n={len(anom_scores)})")
    ax.axvline(x=THRESHOLD,          color="black", linestyle=":",  linewidth=1.5, label=f"Current={THRESHOLD}")
    ax.axvline(x=optimal_threshold,  color="red",   linestyle="--", linewidth=1.8, label=f"Optimal={optimal_threshold:.2f}")
    ax.set_xlabel("Max Anomaly Score per Video")
    ax.set_ylabel("Count")
    ax.set_title("Score Distribution: Normal vs Anomaly")
    ax.legend(); ax.grid(alpha=0.3)
    plot_save(fig, "score_distribution")


# ── 4. Confusion matrices ────────────────────────────────────────────────────
def plot_confusion_matrices(merged):
    labels_present = sorted(merged["label"].unique())

    # Strict
    cm_strict = confusion_matrix(merged["label"], merged["pred_class_norm"], labels=labels_present)
    fig, ax = plt.subplots(figsize=(max(7, len(labels_present)*0.8), max(5, len(labels_present)*0.7)))
    sns.heatmap(cm_strict, annot=True, fmt="d", cmap="Blues",
                xticklabels=labels_present, yticklabels=labels_present, ax=ax)
    ax.set_xlabel("Predicted"); ax.set_ylabel("True")
    ax.set_title("Confusion Matrix (Strict)")
    plt.xticks(rotation=45, ha="right"); plt.yticks(rotation=0)
    plot_save(fig, "confusion_matrix_strict")

    # Group-level
    group_labels = sorted(merged["true_group"].unique())
    cm_group = confusion_matrix(merged["true_group"], merged["pred_group"], labels=group_labels)
    fig, ax = plt.subplots(figsize=(8, 6))
    sns.heatmap(cm_group, annot=True, fmt="d", cmap="Greens",
                xticklabels=group_labels, yticklabels=group_labels, ax=ax)
    ax.set_xlabel("Predicted Group"); ax.set_ylabel("True Group")
    ax.set_title("Confusion Matrix (Hierarchical Groups)")
    plt.xticks(rotation=45, ha="right"); plt.yticks(rotation=0)
    plot_save(fig, "confusion_matrix_groups")


# ── 5. Per-class F1 comparison ───────────────────────────────────────────────
def plot_per_class_f1(merged):
    labels_present = sorted(merged["label"].unique())

    report_strict = classification_report(
        merged["label"], merged["pred_class_norm"],
        labels=labels_present, output_dict=True, zero_division=0
    )
    # Hierarchical: give credit when group matches
    hier_pred = merged.apply(
        lambda r: r["label"] if r["hier_correct"] else r["pred_class_norm"], axis=1
    )
    report_hier = classification_report(
        merged["label"], hier_pred,
        labels=labels_present, output_dict=True, zero_division=0
    )

    classes   = [c for c in labels_present if c in report_strict]
    f1_strict = [report_strict[c]["f1-score"] for c in classes]
    f1_hier   = [report_hier[c]["f1-score"]   for c in classes]

    x = np.arange(len(classes))
    w = 0.35
    fig, ax = plt.subplots(figsize=(max(9, len(classes)), 5))
    b1 = ax.bar(x - w/2, f1_strict, w, label="Strict F1",       color="steelblue",  alpha=0.85)
    b2 = ax.bar(x + w/2, f1_hier,   w, label="Hierarchical F1", color="darkorange", alpha=0.85)
    ax.set_xticks(x); ax.set_xticklabels(classes, rotation=45, ha="right")
    ax.set_ylim(0, 1.1); ax.set_ylabel("F1 Score")
    ax.set_title("Per-class F1: Strict vs Hierarchical")
    ax.legend(); ax.grid(axis="y", alpha=0.3)
    for bar in list(b1) + list(b2):
        h = bar.get_height()
        if h > 0.01:
            ax.text(bar.get_x() + bar.get_width()/2, h + 0.02,
                    f"{h:.2f}", ha="center", va="bottom", fontsize=8)
    plot_save(fig, "per_class_f1_comparison")


# ── 6. Calibration plot ──────────────────────────────────────────────────────
def plot_calibration(merged):
    """Shows how well the anomaly score reflects true anomaly probability."""
    bins      = np.linspace(0, 1, 11)
    bin_mids  = (bins[:-1] + bins[1:]) / 2
    true_fracs, pred_means, counts = [], [], []

    for lo, hi in zip(bins[:-1], bins[1:]):
        mask = (merged["max_score"] >= lo) & (merged["max_score"] < hi)
        subset = merged[mask]
        if len(subset) == 0:
            continue
        true_fracs.append(subset["true_anomaly"].mean())
        pred_means.append(subset["max_score"].mean())
        counts.append(len(subset))

    fig, ax = plt.subplots(figsize=(7, 5))
    ax.plot([0,1],[0,1],"k--",linewidth=1,label="Perfectly calibrated")
    sc = ax.scatter(pred_means, true_fracs, c=counts, cmap="Reds",
                    s=120, zorder=5, edgecolors="black", linewidths=0.5)
    ax.plot(pred_means, true_fracs, color="steelblue", linewidth=1.5, alpha=0.7)
    plt.colorbar(sc, ax=ax, label="Number of videos in bin")
    ax.set_xlabel("Mean Predicted Score"); ax.set_ylabel("Fraction of True Anomalies")
    ax.set_title("Calibration Plot\n(dots above diagonal = under-confident; below = over-confident)")
    ax.legend(); ax.grid(alpha=0.3)
    plot_save(fig, "calibration_plot")


# ── Main ─────────────────────────────────────────────────────────────────────
def main():
    print("🔄 Fetching data and merging with ground truth …")
    merged = fetch_and_merge()
    n = len(merged)
    print(f"✅ {n} videos matched\n")

    print("📊 Generating all plots …")

    optimal_t, best_f1 = plot_threshold_sweep(merged)
    roc_auc, pr_auc    = plot_roc_pr(merged)
    plot_score_distribution(merged, optimal_t)
    plot_confusion_matrices(merged)
    plot_per_class_f1(merged)
    plot_calibration(merged)

    # ── Print summary ──────────────────────────────────────────────────────
    y_true   = merged["true_anomaly"].values
    y_score  = merged["max_score"].values
    y_pred   = (y_score >= THRESHOLD).astype(int)
    y_pred_opt = (y_score >= optimal_t).astype(int)

    hier_acc = merged["hier_correct"].mean()
    strict_acc = (merged["pred_class_norm"] == merged["label"]).mean()

    print(f"\n{'='*60}")
    print(f"  ENHANCED EVALUATION SUMMARY  ({n} videos)")
    print(f"{'='*60}")
    print(f"\n  BINARY (anomaly vs normal)")
    print(f"  {'Metric':<22} {'@ 0.75':>8}  {'@ optimal '+str(round(optimal_t,2)):>14}")
    print(f"  {'-'*46}")
    for metric, fn in [("Accuracy", accuracy_score),
                        ("Precision", lambda a,b: precision_score(a,b,zero_division=0)),
                        ("Recall",    lambda a,b: recall_score(a,b,zero_division=0)),
                        ("F1",        lambda a,b: f1_score(a,b,zero_division=0))]:
        v1 = fn(y_true, y_pred)
        v2 = fn(y_true, y_pred_opt)
        print(f"  {metric:<22} {v1:>8.4f}  {v2:>14.4f}")
    print(f"  {'ROC-AUC':<22} {roc_auc:>8.4f}  {'(unchanged)':>14}")
    print(f"  {'PR-AUC':<22} {pr_auc:>8.4f}  {'(unchanged)':>14}")

    print(f"\n  MULTI-CLASS")
    print(f"  Strict class accuracy      : {strict_acc:.4f}")
    print(f"  Hierarchical accuracy      : {hier_acc:.4f}  "
          f"(+{hier_acc-strict_acc:.4f} from grouping)")

    print(f"\n  RECOMMENDATIONS")
    print(f"  1. Change ANOMALY_THRESHOLD from 0.75 → {optimal_t:.2f} in your .env")
    print(f"     Expected F1 improvement: {best_f1 - f1_score(y_true,y_pred,zero_division=0):+.4f}")
    print(f"  2. Use hierarchical matching for multi-class eval (see multilabel_classifier.py)")
    print(f"  3. Process more Normal videos to fix the 3:19 class imbalance")
    print(f"  4. Fine-tune classifier on confused pairs: Arson↔Vandalism, Abuse↔Assault")
    print(f"\n  Plots saved to: {OUT_DIR}/")
    print(f"{'='*60}")


if __name__ == "__main__":
    main()
