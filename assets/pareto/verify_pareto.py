"""
Independent brute-force verifier for the Mario Tennis (GBC)
11-substat Pareto frontier.

Run with:  python3 verify_pareto.py
Requires:  Python 3.8+ (standard library only)
"""

import time

# Exact 9-threshold tables from mario-tennis-gbc-disasm (equip_02.asm).
# Display stat (1..10) = (count of thresholds < raw) + 1,
# where raw = clamp(5 * points_spent - (level - 1), -127, 127),
# plus equipment delta clamped back to [1, 10].
THRESHOLDS = {
    "alex": {
        "top":       [2, 5, 8, 11, 13, 16, 19, 23, 28],
        "slice":     [4, 7, 10, 13, 15, 18, 21, 25, 30],
        "angle":     [3, 8, 11, 14, 18, 21, 25, 31, 37],
        "placement": [4, 9, 13, 16, 20, 23, 28, 33, 40],
        "serve":     [3, 8, 11, 15, 18, 22, 26, 31, 38],
        "stroke":    [-3, 2, 6, 9, 13, 17, 21, 27, 34],
        "volley":    [2, 7, 11, 14, 18, 21, 26, 31, 38],
        "speed":     [2, 5, 8, 10, 12, 15, 18, 21, 26],
        "dash":      [-6, -2, 1, 4, 7, 10, 14, 18, 24],
        "reaction":  [4, 7, 10, 13, 15, 18, 21, 25, 30],
        "stop":      [3, 8, 11, 15, 18, 22, 26, 31, 38],
    },
    "harry": {
        "top":       [-3, 2, 6, 10, 14, 18, 23, 29, 36],
        "slice":     [2, 8, 12, 16, 20, 24, 29, 35, 42],
        "angle":     [-2, 4, 8, 13, 17, 21, 27, 33, 41],
        "placement": [3, 9, 13, 17, 21, 25, 30, 36, 44],
        "serve":     [-8, -2, 3, 8, 12, 17, 23, 29, 38],
        "stroke":    [1, 7, 11, 15, 19, 24, 29, 35, 43],
        "volley":    [3, 9, 14, 18, 22, 27, 32, 39, 47],
        "speed":     [-4, 3, 9, 14, 19, 24, 31, 38, 48],
        "dash":      [2, 9, 14, 19, 24, 29, 35, 43, 52],
        "reaction":  [3, 9, 13, 17, 21, 26, 31, 37, 45],
        "stop":      [6, 14, 20, 26, 32, 38, 45, 54, 65],
    },
    "nina": {
        "top":       [4, 8, 11, 14, 17, 20, 24, 28, 34],
        "slice":     [3, 7, 9, 12, 15, 17, 21, 25, 30],
        "angle":     [2, 6, 9, 12, 15, 17, 21, 25, 31],
        "placement": [-3, 1, 4, 7, 10, 13, 17, 21, 27],
        "serve":     [5, 10, 14, 17, 21, 25, 29, 35, 42],
        "stroke":    [3, 7, 10, 13, 16, 20, 23, 28, 34],
        "volley":    [2, 6, 9, 12, 15, 18, 22, 26, 32],
        "speed":     [3, 6, 9, 12, 14, 17, 20, 24, 29],
        "dash":      [4, 7, 9, 11, 13, 16, 18, 22, 26],
        "reaction":  [-4, 1, 5, 9, 13, 16, 21, 27, 34],
        "stop":      [2, 6, 10, 13, 16, 20, 24, 29, 35],
    },
    "kate": {
        "top":       [2, 8, 12, 16, 20, 24, 29, 35, 42],
        "slice":     [-4, 2, 6, 10, 14, 19, 24, 30, 38],
        "angle":     [-10, -2, 4, 10, 16, 21, 29, 37, 48],
        "placement": [2, 8, 12, 16, 20, 24, 29, 35, 42],
        "serve":     [-2, 4, 9, 14, 18, 23, 29, 35, 44],
        "stroke":    [4, 10, 14, 18, 22, 27, 32, 38, 46],
        "volley":    [2, 7, 11, 15, 19, 22, 27, 33, 40],
        "speed":     [3, 9, 14, 18, 22, 27, 32, 39, 47],
        "dash":      [-3, 4, 9, 13, 18, 23, 29, 36, 45],
        "reaction":  [4, 10, 15, 19, 23, 28, 33, 40, 48],
        "stop":      [6, 11, 15, 18, 22, 25, 30, 35, 42],
    },
}

CAN_EQUIP = {"alex": True, "nina": True, "harry": False, "kate": False}

RACKET_DELTAS = {
    "normal": {},
    "large":  {"top": -2, "slice": -2, "serve": -1, "stroke": -1, "angle": 2, "placement": 1},
    "small":  {"top": 1, "slice": 1, "serve": 2, "stroke": 1, "angle": -2, "placement": -2},
    "iron":   {"serve": -2, "stroke": -2, "volley": -2},
    "gold":   {"serve": 2, "stroke": 2, "volley": -1, "angle": -1},
    "silver": {"serve": -1, "stroke": -1, "volley": 3, "angle": 1, "placement": 1},
    "drive":  {"top": 3, "serve": -2, "stroke": -2},
}

SHOES_DELTAS = {
    "normal": {},
    "iron":   {"speed": -2, "dash": -2, "reaction": -2, "stop": -2},
    "light":  {"speed": 2, "dash": 2, "reaction": -2, "stop": -2},
}

GROUPS = [
    ("top", "slice"),
    ("angle", "placement"),
    ("serve", "stroke", "volley"),
    ("speed", "dash", "reaction", "stop"),
]


def eval_substat(char_id, stat_name, points_spent, level, delta):
    raw = max(-127, min(127, 5 * points_spent - (level - 1)))
    bar = 0
    for threshold in THRESHOLDS[char_id][stat_name]:
        if raw > threshold:
            bar += 1
        else:
            break
    return max(1, min(10, bar + 1 + delta))


def dominates(a, b):
    """True iff every sub-stat in 'a' is >= 'b' and at least one is strictly >."""
    strictly_greater = False
    for x, y in zip(a, b):
        if x < y:
            return False
        if x > y:
            strictly_greater = True
    return strictly_greater


def compute_pareto_frontier(chars, start_lv, end_lv, rackets, shoes):
    t0 = time.time()
    unique_vectors = set()

    # 1. Enumerate every valid (char, loadout, level, p_spin, p_ctrl, p_pwr, p_spd)
    for char_id in chars:
        loadouts = (
            [(r, s) for r in rackets for s in shoes]
            if CAN_EQUIP[char_id]
            else [("normal", "normal")]
        )
        for racket, shoe in loadouts:
            r_delta = RACKET_DELTAS[racket]
            s_delta = SHOES_DELTAS[shoe]
            for lv in range(start_lv, end_lv + 1):
                tot = lv - 1
                # Each group's sub-stats depend only on points in that group + gear + level
                spin_tbl = [
                    tuple(eval_substat(char_id, k, p, lv, r_delta.get(k, 0)) for k in GROUPS[0])
                    for p in range(tot + 1)
                ]
                ctrl_tbl = [
                    tuple(eval_substat(char_id, k, p, lv, r_delta.get(k, 0)) for k in GROUPS[1])
                    for p in range(tot + 1)
                ]
                pwr_tbl = [
                    tuple(eval_substat(char_id, k, p, lv, r_delta.get(k, 0)) for k in GROUPS[2])
                    for p in range(tot + 1)
                ]
                spd_tbl = [
                    tuple(eval_substat(char_id, k, p, lv, s_delta.get(k, 0)) for k in GROUPS[3])
                    for p in range(tot + 1)
                ]

                for p_spin in range(tot + 1):
                    v_spin = spin_tbl[p_spin]
                    for p_ctrl in range(tot - p_spin + 1):
                        v_ctrl = ctrl_tbl[p_ctrl]
                        rem = tot - p_spin - p_ctrl
                        for p_pwr in range(rem + 1):
                            p_spd = rem - p_pwr
                            unique_vectors.add(
                                v_spin + v_ctrl + pwr_tbl[p_pwr] + spd_tbl[p_spd]
                            )

    # 2. Sort by total sub-stat sum descending.
    # Because a dominates b => sum(a) > sum(b), any build that can dominate 'c'
    # is guaranteed to have already been visited before 'c'.
    candidates = sorted(unique_vectors, key=sum, reverse=True)
    frontier = []
    for c in candidates:
        if not any(dominates(f, c) for f in frontier):
            frontier.append(c)

    return len(unique_vectors), len(frontier), time.time() - t0


CONFIGS = [
    (
        "Alex | Lv 10-13 | All gear",
        ["alex"], 10, 13, list(RACKET_DELTAS), list(SHOES_DELTAS),
    ),
    (
        "Harry + Kate | Lv 35-38 | Base stats only",
        ["harry", "kate"], 35, 38, ["normal"], ["normal"],
    ),
    (
        "Alex + Nina | Lv 22-25 | Normal, Gold, Silver + Normal, Light",
        ["alex", "nina"], 22, 25, ["normal", "gold", "silver"], ["normal", "light"],
    ),
    (
        "Alex | Lv 96-99 | Normal only",
        ["alex"], 96, 99, ["normal"], ["normal"],
    ),
    (
        "All 4 | Lv 60-63 | Normal, Silver, Drive + Normal, Light",
        ["alex", "nina", "harry", "kate"], 60, 63, ["normal", "silver", "drive"], ["normal", "light"],
    ),
    (
        "All 4 | Lv 96-99 | Normal, Gold, Drive + Normal, Iron",
        ["alex", "nina", "harry", "kate"], 96, 99, ["normal", "gold", "drive"], ["normal", "iron"],
    ),
]

if __name__ == "__main__":
    print(f"{'Configuration':58s} | {'Unique':>7s} | {'Frontier':>8s} | {'Time':>6s}")
    print("-" * 88)
    for label, chars, s_lv, e_lv, rackets, shoes in CONFIGS:
        unique_cnt, frontier_cnt, secs = compute_pareto_frontier(
            chars, s_lv, e_lv, rackets, shoes
        )
        print(f"{label:58s} | {unique_cnt:7d} | {frontier_cnt:8d} | {secs:5.2f}s")
