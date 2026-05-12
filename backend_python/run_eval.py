"""
run_eval.py — AnomaLens CLI evaluation runner
==============================================
Usage:
    python run_eval.py                          # metrics table only
    python run_eval.py --plots                  # + save 6 PNG plots
    python run_eval.py --plots --out eval_plots/
    python run_eval.py --host http://localhost:5000 --plots
"""

import argparse, base64, json, os, sys
import requests


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--host",  default="http://localhost:5000")
    p.add_argument("--plots", action="store_true")
    p.add_argument("--out",   default="eval_plots")
    args = p.parse_args()

    endpoint = f"{args.host}/api/evaluate/plots" if args.plots else f"{args.host}/api/evaluate"

    print(f"\n{'='*62}")
    print("  AnomaLens — Evaluation")
    print(f"{'='*62}")
    print(f"  Endpoint : {endpoint}\n")

    try:
        r = requests.post(endpoint, timeout=180)
        r.raise_for_status()
        data = r.json()
    except requests.exceptions.ConnectionError:
        sys.exit(f"[ERROR] Cannot connect to Flask at {args.host}\n"
                 "        Start it with:  python main.py")
    except Exception as e:
        sys.exit(f"[ERROR] {e}")

    if "error" in data:
        print(f"[ERROR] {data['error']}")
        if "debug" in data:
            print("\nDebug info:")
            for k, v in data["debug"].items():
                print(f"  {k}: {v}")
        sys.exit(1)

    # ── Coverage ──
    print(f"  Videos matched  : {data.get('n_videos_matched')} / {data.get('n_videos_total')}")
    print(f"  Videos missing  : {data.get('n_videos_missing')}")
    print(f"  Optimal threshold: {data.get('optimal_threshold')}")
    print(f"  Calibration      : {data.get('calibration_applied')}")

    if data.get("unmatched_videos"):
        print(f"\n  Unmatched videos (not yet processed):")
        for v in data["unmatched_videos"][:8]:
            print(f"    • {v}")
        if len(data["unmatched_videos"]) > 8:
            print(f"    … and {len(data['unmatched_videos'])-8} more")

    # ── Binary metrics table ──
    bm = data.get("binary_metrics", {})
    print(f"\n{'─'*62}")
    print(f"  {'Metric':<26} {'Value':>8}  {'Bar'}")
    print(f"{'─'*62}")
    for key, label in [
        ("accuracy",          "Accuracy"),
        ("balanced_accuracy", "Balanced Accuracy"),
        ("precision",         "Precision"),
        ("recall",            "Recall"),
        ("f1_score",          "F1 Score"),
        ("roc_auc",           "ROC-AUC"),
        ("pr_auc",            "PR-AUC"),
    ]:
        v = bm.get(key)
        if v is None:
            continue
        bar = "█" * int(v * 25) + "░" * (25 - int(v * 25))
        flag = "✓" if v >= 0.8 else "△" if v >= 0.6 else "✗"
        print(f"  {label:<26} {v:>7.1%}  {bar}  {flag}")

    print(f"\n  Hierarchical accuracy : {data.get('hierarchical_accuracy', 0):.1%}")

    # ── Per-class table ──
    strict = data.get("per_class_strict", {})
    classes = [k for k in strict if k not in ("accuracy", "macro avg", "weighted avg")]
    if classes:
        print(f"\n{'─'*62}")
        print(f"  {'Class':<18} {'Prec':>7} {'Recall':>7} {'F1':>7} {'N':>5}")
        print(f"{'─'*62}")
        for cls in sorted(classes):
            m = strict[cls]
            flag = "✓" if m['f1-score'] >= 0.8 else "△" if m['f1-score'] >= 0.6 else "✗"
            print(f"  {cls:<18} {m['precision']:>7.1%} {m['recall']:>7.1%} "
                  f"{m['f1-score']:>7.1%} {int(m['support']):>5}  {flag}")
        print(f"{'─'*62}")
        for avg in ("macro avg", "weighted avg"):
            if avg in strict:
                m = strict[avg]
                print(f"  {avg:<18} {m['precision']:>7.1%} {m['recall']:>7.1%} "
                      f"{m['f1-score']:>7.1%}")

    print(f"\n{'='*62}\n")

    # ── Save JSON ──
    clean = {k: v for k, v in data.items() if k != "plots"}
    with open("eval_results.json", "w") as f:
        json.dump(clean, f, indent=2)
    print(f"  Full results → eval_results.json")

    # ── Save plots ──
    if args.plots and "plots" in data:
        os.makedirs(args.out, exist_ok=True)
        for name, b64str in data["plots"].items():
            path = os.path.join(args.out, f"{name}.png")
            with open(path, "wb") as f:
                f.write(base64.b64decode(b64str))
            print(f"  Plot saved  → {path}")
    print()


if __name__ == "__main__":
    main()
