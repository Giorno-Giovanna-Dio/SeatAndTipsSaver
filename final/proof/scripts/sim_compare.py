"""Compare fresh simulation output (logs/) with the repo files and the numbers on the slides/FACTS."""
import json
from pathlib import Path
P = Path(__file__).resolve().parents[1]; R = P.parents[1]
fresh = json.load(open(P / "logs/sim-scenarios.json")); repo = json.load(open(R / "tests/sim_results.json"))
sw_f = json.load(open(P / "logs/sim-sweep.json")); sw_r = json.load(open(R / "tests/sim_sweep.json"))
slide = {"normal_stay_then_leave": 100.0, "restroom_break_within_grace": 99.9, "bag_left_nobody_returns": 99.9,
         "seat_saved_with_bag_only": 98.5, "group_of_3": 100.0, "lights_dimmed_more_misses": 99.9, "noisy_false_detections": 98.3}
L = ["| Scenario | Slide says | Repo file | Fresh run (this Mac) | Wrong releases (fresh) | Leave -> Away (fresh) |", "|---|---|---|---|---|---|"]
runs = 0; wrong = 0
for f, r in zip(fresh["scenarios"], repo["scenarios"]):
    runs += fresh["runs_per_scenario"]; wrong += f["wrong_releases"]
    a = f["mean_s_leave_to_away"]
    L.append(f"| {f['name']} | {slide[f['name']]:.1f}% | {r['state_accuracy']*100:.1f}% | {f['state_accuracy']*100:.1f}% | {f['wrong_releases']} | {'-' if a < 0 else f'{a} s'} |")
L.append(f"| **Total** | 700 runs, 0 wrong | | **{runs} runs, {wrong} wrong releases** | | |")
L += ["", "| Occupied-after | Slide says | Repo file | Fresh run |", "|---|---|---|---|"]
for f, r in zip(sw_f["occupy_confirm"], sw_r["occupy_confirm"]):
    s = {3: "59%", 5: "3%"}.get(f["occupy_confirm_s"], "")
    L.append(f"| {f['occupy_confirm_s']} s | {s} | {r['walk_past_shown_occupied_pct']}% | {f['walk_past_shown_occupied_pct']}% |")
L += ["", "| Release with no belongings | Repo file: step-outs wrongly released | Fresh run |", "|---|---|---|"]
for f, r in zip(sw_f["leave_no_items"], sw_r["leave_no_items"]):
    L.append(f"| {f['leave_no_items_min']} min | {r['wrongly_released_pct']}% | {f['wrongly_released_pct']}% |")
out = "\n".join(L) + "\n"
(P / "logs/sim-comparison.md").write_text(out); print(out)
