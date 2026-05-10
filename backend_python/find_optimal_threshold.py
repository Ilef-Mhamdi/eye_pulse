# find_optimal_threshold.py
# Run this BEFORE changing anything else.
# It finds the threshold that maximizes F1 on your actual data.

import requests
import pandas as pd
import numpy as np
from sklearn.metrics import f1_score, precision_score, recall_score, roc_curve
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

NODE_URL = "http://localhost:5001/api/historique"
GT_CSV   = "data/ucf_ground_truth.csv"

# ── fetch predictions ──────────────────────────────────────────────────────
resp = requests.get(NODE_URL, params={"limit": 5000}, timeout=15)
events = resp.json()

records = []
for ev in events:
    if not isinstance(ev, dict) or ev.get("conversationType") == "chat":
        continue
    vname = str(ev.get("videoName", "")).strip()
    score = ev.get("score")
    try:
        score = float(score)
    except (TypeError, ValueError):
        score = 0.0
    records.append({"video_name": vname, "score": score})

pred_df = pd.DataFrame(records)
pred_df = pred_df[pred_df["video_name"] != ""]
agg     = pred_df.groupby("video_name")["score"].max().reset_index().rename(columns={"score": "max_score"})

# ── load ground truth ──────────────────────────────────────────────────────
gt_df = pd.read_csv(GT_CSV)
gt_df.columns = [c.strip().lower() for c in gt_df.columns]
gt_df["video_name"]   = gt_df["video_name"].astype(str).str.strip()
gt_df["true_anomaly"] = (gt_df["label"] != "Normal").astype(int)

merged = pd.merge(agg, gt_df[["video_name", "true_anomaly"]], on="video_name")
print(f"Matched {len(merged)} videos  |  "
      f"Anomaly={merged['true_anomaly'].sum()}  Normal={(merged['true_anomaly']==0).sum()}")

y_true  = merged["true_anomaly"].values
y_score = merged["max_score"].values

# ── sweep thresholds ───────────────────────────────────────────────────────
thresholds = np.arange(0.0, 1.01, 0.01)
results = []
for t in thresholds:
    y_pred = (y_score >= t).astype(int)
    f1   = f1_score(y_true, y_pred, zero_division=0)
    prec = precision_score(y_true, y_pred, zero_division=0)
    rec  = recall_score(y_true, y_pred, zero_division=0)
    results.append({"threshold": t, "f1": f1, "precision": prec, "recall": rec})

df_res = pd.DataFrame(results)
best   = df_res.loc[df_res["f1"].idxmax()]

print(f"\n{'='*50}")
print(f"  OPTIMAL THRESHOLD : {best['threshold']:.2f}")
print(f"  F1 at optimal     : {best['f1']:.4f}")
print(f"  Precision         : {best['precision']:.4f}")
print(f"  Recall            : {best['recall']:.4f}")
print(f"{'='*50}")
print(f"\n  Current threshold (0.75):")
cur = df_res[df_res["threshold"] == 0.75].iloc[0]
print(f"  F1={cur['f1']:.4f}  Precision={cur['precision']:.4f}  Recall={cur['recall']:.4f}")

# ── plot ───────────────────────────────────────────────────────────────────
fig, ax = plt.subplots(figsize=(9, 5))
ax.plot(df_res["threshold"], df_res["f1"],        label="F1",        color="steelblue", linewidth=2)
ax.plot(df_res["threshold"], df_res["precision"], label="Precision", color="darkorange", linewidth=1.5, linestyle="--")
ax.plot(df_res["threshold"], df_res["recall"],    label="Recall",    color="green",      linewidth=1.5, linestyle="--")
ax.axvline(x=best["threshold"], color="red",   linestyle="-",  linewidth=1.5, label=f"Optimal = {best['threshold']:.2f}")
ax.axvline(x=0.75,              color="black", linestyle=":",  linewidth=1.2, label="Current = 0.75")
ax.set_xlabel("Threshold")
ax.set_ylabel("Score")
ax.set_title("F1 / Precision / Recall vs Threshold")
ax.legend()
ax.grid(alpha=0.3)
import os; os.makedirs("eval_plots", exist_ok=True)
fig.savefig("eval_plots/threshold_sweep.png", bbox_inches="tight", dpi=120)
plt.close(fig)
print("\n✅ Plot saved: eval_plots/threshold_sweep.png")
print(f"\n👉 Update ANOMALY_THRESHOLD={best['threshold']:.2f} in your .env file")
