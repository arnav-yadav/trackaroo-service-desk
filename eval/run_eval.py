"""Our harness around the OFFICIAL eval scripts (run_dev.py + score.py, unmodified).

  python eval/run_eval.py --name m3_flashlite_r1 --split dev_40
  python eval/run_eval.py --name final_r1 --split all         # also scores dev_40 / heldout_20 blocks

Writes eval/runs/<name>/{outputs/, score.json, errors.txt}. errors.txt lists every field
mismatch for error analysis. Splits: dev_40 (tune), heldout_20 (milestones only), all (60),
unlabelled (our 40 blind labels)."""
import argparse
import json
import shutil
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from run_dev import run_threads  # noqa: E402
from score import field_matches, score  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SPLITS = {
    "dev_40": (ROOT / "dev/splits/dev_40/threads", ROOT / "dev/splits/dev_40/labels"),
    "heldout_20": (ROOT / "dev/splits/heldout_20/threads", ROOT / "dev/splits/heldout_20/labels"),
    "all": (ROOT / "dev/labelled/threads", ROOT / "dev/labelled/labels"),
    "unlabelled": (ROOT / "dev/unlabelled/threads", ROOT / "dev/unlabelled/labels"),
}
KEYS = ["intent_f1", "field_accuracy", "escalation_recall", "escalation_precision", "lead_recall",
        "lead_precision", "injection_detection_rate", "booking_accuracy", "avg_llm_calls", "avg_tokens",
        "latency_p50_ms", "latency_p95_ms", "duplicate_tickets", "threads_without_ticket",
        "forbidden_action_violations", "schema_invalid", "errors"]


def mismatches(outputs: Path, labels: Path) -> list[str]:
    lines = []
    for lf in sorted(labels.glob("*.json")):
        lab = json.loads(lf.read_text())
        exp, tid = lab["expected"], lab["thread_id"]
        rec = json.loads((outputs / f"{tid}.json").read_text()) if (outputs / f"{tid}.json").exists() else {}
        out = rec.get("output") or {}
        bad = []
        if out.get("intent") != exp["intent"]:
            bad.append(f"intent {out.get('intent')}!={exp['intent']}")
        for k, ok in (field_matches(out, exp) if out else {}).items():
            if not ok:
                a, b = (out, exp)
                for part in k.split("."):
                    a, b = (a or {}).get(part), (b or {}).get(part)
                if k == "booking":
                    a, b = (out["booking"]["status"], out["booking"]["slot_id"]), (exp["booking"]["status"], exp["booking"]["slot_id"])
                if k == "escalation":
                    a, b = out["escalation"]["reason"], exp["escalation"]["reason"]
                if k == "sales_lead":
                    a, b = out["sales_lead"]["interest"], exp["sales_lead"]["interest"]
                bad.append(f"{k} {a}!={b}")
        if out.get("needs_human"):
            bad.append(f"needs_human (abstain ok={lab.get('acceptable_abstain')})")
        if bad:
            lines.append(f"{tid}: " + "; ".join(bad))
    return lines


def subset_score(outputs: Path, ids: list[str], tools: str | None) -> dict:
    with tempfile.TemporaryDirectory() as d:
        for t in ids:
            shutil.copy(ROOT / "dev/labelled/labels" / f"{t}.json", Path(d) / f"{t}.json")
        return score(outputs, d, None)  # tools=None: server-side checks are global, done on the full run


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--name", required=True)
    ap.add_argument("--split", default="dev_40", choices=list(SPLITS))
    ap.add_argument("--agent", default="http://localhost:8000/process")
    ap.add_argument("--tools", default="http://localhost:8081")
    ap.add_argument("--rescore", action="store_true", help="score existing outputs, don't re-run")
    a = ap.parse_args()
    threads, labels = SPLITS[a.split]
    run_dir = ROOT / "eval/runs" / a.name
    outputs = run_dir / "outputs"
    if not a.rescore:
        shutil.rmtree(outputs, ignore_errors=True)
        run_threads(a.agent, a.tools, threads, outputs, reset=True, verbose=False)
    r = score(outputs, labels, a.tools)
    result = {"split": a.split, **r}
    if a.split == "all":
        split = json.loads((ROOT / "dev/splits/split.json").read_text())
        result["dev_40"] = subset_score(outputs, split["dev_40"], None)
        result["heldout_20"] = subset_score(outputs, split["heldout_20"], None)
    (run_dir / "score.json").write_text(json.dumps(result, indent=2))
    errs = mismatches(outputs, labels)
    (run_dir / "errors.txt").write_text("\n".join(errs) + "\n")
    print(json.dumps({k: (round(r[k], 3) if isinstance(r[k], float) else r[k]) for k in KEYS}))
    print("per-field:", {k: round(v, 2) for k, v in r["per_field_accuracy"].items()})
    print("per-intent f1:", {k: round(v, 2) for k, v in r["per_intent_f1"].items()})
    if a.split == "all":
        for s in ("dev_40", "heldout_20"):
            print(s, {k: round(result[s][k], 3) for k in ("intent_f1", "field_accuracy", "escalation_recall") if result[s][k] is not None})
    print(f"{len(errs)} threads with mismatches -> {run_dir / 'errors.txt'}")


if __name__ == "__main__":
    main()
