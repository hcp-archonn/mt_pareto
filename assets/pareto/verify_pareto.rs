// Independent, type-safe brute-force verifier for the Mario Tennis (GBC)
// 11-substat Pareto frontier.
//
// Compile & run:
//   rustc -O verify_pareto.rs && ./verify_pareto

use std::collections::HashSet;
use std::time::Instant;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Character {
    Alex,
    Harry,
    Nina,
    Kate,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Racket {
    Normal,
    Large,
    Small,
    Iron,
    Gold,
    Silver,
    Drive,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Shoes {
    Normal,
    Iron,
    Light,
}

const ALL_RACKETS: &[Racket] = &[
    Racket::Normal,
    Racket::Large,
    Racket::Small,
    Racket::Iron,
    Racket::Gold,
    Racket::Silver,
    Racket::Drive,
];

const ALL_SHOES: &[Shoes] = &[Shoes::Normal, Shoes::Iron, Shoes::Light];

#[derive(Debug, Clone, Copy)]
struct CharacterThresholds {
    top: [i16; 9],
    slice: [i16; 9],
    angle: [i16; 9],
    placement: [i16; 9],
    serve: [i16; 9],
    stroke: [i16; 9],
    volley: [i16; 9],
    speed: [i16; 9],
    dash: [i16; 9],
    reaction: [i16; 9],
    stop: [i16; 9],
}

#[derive(Debug, Clone, Copy)]
struct StatDeltas {
    top: i8,
    slice: i8,
    angle: i8,
    placement: i8,
    serve: i8,
    stroke: i8,
    volley: i8,
    speed: i8,
    dash: i8,
    reaction: i8,
    stop: i8,
}

impl StatDeltas {
    const ZERO: Self = Self {
        top: 0,
        slice: 0,
        angle: 0,
        placement: 0,
        serve: 0,
        stroke: 0,
        volley: 0,
        speed: 0,
        dash: 0,
        reaction: 0,
        stop: 0,
    };
}

// Per-category fixed-size wrappers prevent accidentally mixing stat groups.
#[derive(Debug, Clone, Copy)]
struct SpinStats(u8, u8);

#[derive(Debug, Clone, Copy)]
struct ControlStats(u8, u8);

#[derive(Debug, Clone, Copy)]
struct PowerStats(u8, u8, u8);

#[derive(Debug, Clone, Copy)]
struct SpeedStats(u8, u8, u8, u8);

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
struct StatVector([u8; 11]);

impl StatVector {
    fn from_groups(
        spin: SpinStats,
        ctrl: ControlStats,
        pwr: PowerStats,
        spd: SpeedStats,
    ) -> Self {
        Self([
            spin.0, spin.1,
            ctrl.0, ctrl.1,
            pwr.0, pwr.1, pwr.2,
            spd.0, spd.1, spd.2, spd.3,
        ])
    }

    fn total(&self) -> u16 {
        self.0.iter().map(|&v| v as u16).sum()
    }

    /// True iff every sub-stat in `self` is >= `other` and at least one is strictly >.
    fn dominates(&self, other: &Self) -> bool {
        let mut strictly_greater = false;
        for i in 0..11 {
            if self.0[i] < other.0[i] {
                return false;
            }
            if self.0[i] > other.0[i] {
                strictly_greater = true;
            }
        }
        strictly_greater
    }
}

impl Character {
    fn can_equip(self) -> bool {
        match self {
            Character::Alex | Character::Nina => true,
            Character::Harry | Character::Kate => false,
        }
    }

    /// Exact 9-threshold tables from mario-tennis-gbc-disasm (`equip_02.asm`).
    const fn thresholds(self) -> &'static CharacterThresholds {
        match self {
            Character::Alex => &CharacterThresholds {
                top:       [2, 5, 8, 11, 13, 16, 19, 23, 28],
                slice:     [4, 7, 10, 13, 15, 18, 21, 25, 30],
                angle:     [3, 8, 11, 14, 18, 21, 25, 31, 37],
                placement: [4, 9, 13, 16, 20, 23, 28, 33, 40],
                serve:     [3, 8, 11, 15, 18, 22, 26, 31, 38],
                stroke:    [-3, 2, 6, 9, 13, 17, 21, 27, 34],
                volley:    [2, 7, 11, 14, 18, 21, 26, 31, 38],
                speed:     [2, 5, 8, 10, 12, 15, 18, 21, 26],
                dash:      [-6, -2, 1, 4, 7, 10, 14, 18, 24],
                reaction:  [4, 7, 10, 13, 15, 18, 21, 25, 30],
                stop:      [3, 8, 11, 15, 18, 22, 26, 31, 38],
            },
            Character::Harry => &CharacterThresholds {
                top:       [-3, 2, 6, 10, 14, 18, 23, 29, 36],
                slice:     [2, 8, 12, 16, 20, 24, 29, 35, 42],
                angle:     [-2, 4, 8, 13, 17, 21, 27, 33, 41],
                placement: [3, 9, 13, 17, 21, 25, 30, 36, 44],
                serve:     [-8, -2, 3, 8, 12, 17, 23, 29, 38],
                stroke:    [1, 7, 11, 15, 19, 24, 29, 35, 43],
                volley:    [3, 9, 14, 18, 22, 27, 32, 39, 47],
                speed:     [-4, 3, 9, 14, 19, 24, 31, 38, 48],
                dash:      [2, 9, 14, 19, 24, 29, 35, 43, 52],
                reaction:  [3, 9, 13, 17, 21, 26, 31, 37, 45],
                stop:      [6, 14, 20, 26, 32, 38, 45, 54, 65],
            },
            Character::Nina => &CharacterThresholds {
                top:       [4, 8, 11, 14, 17, 20, 24, 28, 34],
                slice:     [3, 7, 9, 12, 15, 17, 21, 25, 30],
                angle:     [2, 6, 9, 12, 15, 17, 21, 25, 31],
                placement: [-3, 1, 4, 7, 10, 13, 17, 21, 27],
                serve:     [5, 10, 14, 17, 21, 25, 29, 35, 42],
                stroke:    [3, 7, 10, 13, 16, 20, 23, 28, 34],
                volley:    [2, 6, 9, 12, 15, 18, 22, 26, 32],
                speed:     [3, 6, 9, 12, 14, 17, 20, 24, 29],
                dash:      [4, 7, 9, 11, 13, 16, 18, 22, 26],
                reaction:  [-4, 1, 5, 9, 13, 16, 21, 27, 34],
                stop:      [2, 6, 10, 13, 16, 20, 24, 29, 35],
            },
            Character::Kate => &CharacterThresholds {
                top:       [2, 8, 12, 16, 20, 24, 29, 35, 42],
                slice:     [-4, 2, 6, 10, 14, 19, 24, 30, 38],
                angle:     [-10, -2, 4, 10, 16, 21, 29, 37, 48],
                placement: [2, 8, 12, 16, 20, 24, 29, 35, 42],
                serve:     [-2, 4, 9, 14, 18, 23, 29, 35, 44],
                stroke:    [4, 10, 14, 18, 22, 27, 32, 38, 46],
                volley:    [2, 7, 11, 15, 19, 22, 27, 33, 40],
                speed:     [3, 9, 14, 18, 22, 27, 32, 39, 47],
                dash:      [-3, 4, 9, 13, 18, 23, 29, 36, 45],
                reaction:  [4, 10, 15, 19, 23, 28, 33, 40, 48],
                stop:      [6, 11, 15, 18, 22, 25, 30, 35, 42],
            },
        }
    }
}

impl Racket {
    const fn deltas(self) -> StatDeltas {
        match self {
            Racket::Normal => StatDeltas::ZERO,
            Racket::Large => StatDeltas {
                top: -2,
                slice: -2,
                serve: -1,
                stroke: -1,
                angle: 2,
                placement: 1,
                ..StatDeltas::ZERO
            },
            Racket::Small => StatDeltas {
                top: 1,
                slice: 1,
                serve: 2,
                stroke: 1,
                angle: -2,
                placement: -2,
                ..StatDeltas::ZERO
            },
            Racket::Iron => StatDeltas {
                serve: -2,
                stroke: -2,
                volley: -2,
                ..StatDeltas::ZERO
            },
            Racket::Gold => StatDeltas {
                serve: 2,
                stroke: 2,
                volley: -1,
                angle: -1,
                ..StatDeltas::ZERO
            },
            Racket::Silver => StatDeltas {
                serve: -1,
                stroke: -1,
                volley: 3,
                angle: 1,
                placement: 1,
                ..StatDeltas::ZERO
            },
            Racket::Drive => StatDeltas {
                top: 3,
                serve: -2,
                stroke: -2,
                ..StatDeltas::ZERO
            },
        }
    }
}

impl Shoes {
    const fn deltas(self) -> StatDeltas {
        match self {
            Shoes::Normal => StatDeltas::ZERO,
            Shoes::Iron => StatDeltas {
                speed: -2,
                dash: -2,
                reaction: -2,
                stop: -2,
                ..StatDeltas::ZERO
            },
            Shoes::Light => StatDeltas {
                speed: 2,
                dash: 2,
                reaction: -2,
                stop: -2,
                ..StatDeltas::ZERO
            },
        }
    }
}

fn eval_substat(thresholds: &[i16; 9], raw: i16, delta: i8) -> u8 {
    let mut bar: i16 = 0;
    for &threshold in thresholds {
        if raw > threshold {
            bar += 1;
        } else {
            break;
        }
    }
    (bar + 1 + delta as i16).clamp(1, 10) as u8
}

struct Config<'a> {
    label: &'a str,
    characters: &'a [Character],
    start_level: u16,
    end_level: u16,
    rackets: &'a [Racket],
    shoes: &'a [Shoes],
}

struct FrontierSummary {
    unique_count: usize,
    frontier_count: usize,
    elapsed_secs: f64,
}

fn compute_pareto_frontier(cfg: &Config) -> FrontierSummary {
    let start = Instant::now();
    let mut unique_vectors: HashSet<StatVector> = HashSet::new();

    for &character in cfg.characters {
        let thresholds = character.thresholds();
        let loadouts: Vec<(Racket, Shoes)> = if character.can_equip() {
            cfg.rackets
                .iter()
                .flat_map(|&r| cfg.shoes.iter().map(move |&s| (r, s)))
                .collect()
        } else {
            vec![(Racket::Normal, Shoes::Normal)]
        };

        for (racket, shoes) in loadouts {
            let rd = racket.deltas();
            let sd = shoes.deltas();

            for level in cfg.start_level..=cfg.end_level {
                let tot = level - 1;

                // Each stat group depends only on points spent in that group + gear + level.
                let mut spin_tbl = Vec::with_capacity((tot + 1) as usize);
                let mut ctrl_tbl = Vec::with_capacity((tot + 1) as usize);
                let mut pwr_tbl = Vec::with_capacity((tot + 1) as usize);
                let mut spd_tbl = Vec::with_capacity((tot + 1) as usize);

                for p in 0..=tot {
                    let raw = (5 * p as i16 - tot as i16).clamp(-127, 127);
                    spin_tbl.push(SpinStats(
                        eval_substat(&thresholds.top, raw, rd.top),
                        eval_substat(&thresholds.slice, raw, rd.slice),
                    ));
                    ctrl_tbl.push(ControlStats(
                        eval_substat(&thresholds.angle, raw, rd.angle),
                        eval_substat(&thresholds.placement, raw, rd.placement),
                    ));
                    pwr_tbl.push(PowerStats(
                        eval_substat(&thresholds.serve, raw, rd.serve),
                        eval_substat(&thresholds.stroke, raw, rd.stroke),
                        eval_substat(&thresholds.volley, raw, rd.volley),
                    ));
                    spd_tbl.push(SpeedStats(
                        eval_substat(&thresholds.speed, raw, sd.speed),
                        eval_substat(&thresholds.dash, raw, sd.dash),
                        eval_substat(&thresholds.reaction, raw, sd.reaction),
                        eval_substat(&thresholds.stop, raw, sd.stop),
                    ));
                }

                // Enumerate every valid composition p_spin + p_ctrl + p_pwr + p_spd == level - 1.
                for p_spin in 0..=tot as usize {
                    let spin = spin_tbl[p_spin];
                    for p_ctrl in 0..=(tot as usize - p_spin) {
                        let ctrl = ctrl_tbl[p_ctrl];
                        let rem = tot as usize - p_spin - p_ctrl;
                        for p_pwr in 0..=rem {
                            let p_spd = rem - p_pwr;
                            unique_vectors.insert(StatVector::from_groups(
                                spin,
                                ctrl,
                                pwr_tbl[p_pwr],
                                spd_tbl[p_spd],
                            ));
                        }
                    }
                }
            }
        }
    }

    // Sort by sub-stat sum descending. Since a dominates b => sum(a) > sum(b),
    // every candidate capable of dominating `c` appears earlier in `candidates`.
    let mut candidates: Vec<StatVector> = unique_vectors.into_iter().collect();
    let unique_count = candidates.len();
    candidates.sort_unstable_by(|a, b| b.total().cmp(&a.total()));

    let mut frontier: Vec<StatVector> = Vec::new();
    for candidate in candidates {
        if !frontier.iter().any(|f| f.dominates(&candidate)) {
            frontier.push(candidate);
        }
    }

    FrontierSummary {
        unique_count,
        frontier_count: frontier.len(),
        elapsed_secs: start.elapsed().as_secs_f64(),
    }
}

const CONFIGS: &[Config<'static>] = &[
    Config {
        label: "Alex | Lv 10-13 | All gear",
        characters: &[Character::Alex],
        start_level: 10,
        end_level: 13,
        rackets: ALL_RACKETS,
        shoes: ALL_SHOES,
    },
    Config {
        label: "Harry + Kate | Lv 35-38 | Base stats only",
        characters: &[Character::Harry, Character::Kate],
        start_level: 35,
        end_level: 38,
        rackets: &[Racket::Normal],
        shoes: &[Shoes::Normal],
    },
    Config {
        label: "Alex + Nina | Lv 22-25 | Normal, Gold, Silver + Normal, Light",
        characters: &[Character::Alex, Character::Nina],
        start_level: 22,
        end_level: 25,
        rackets: &[Racket::Normal, Racket::Gold, Racket::Silver],
        shoes: &[Shoes::Normal, Shoes::Light],
    },
    Config {
        label: "Alex | Lv 96-99 | Normal only",
        characters: &[Character::Alex],
        start_level: 96,
        end_level: 99,
        rackets: &[Racket::Normal],
        shoes: &[Shoes::Normal],
    },
    Config {
        label: "All 4 | Lv 60-63 | Normal, Silver, Drive + Normal, Light",
        characters: &[Character::Alex, Character::Nina, Character::Harry, Character::Kate],
        start_level: 60,
        end_level: 63,
        rackets: &[Racket::Normal, Racket::Silver, Racket::Drive],
        shoes: &[Shoes::Normal, Shoes::Light],
    },
    Config {
        label: "All 4 | Lv 96-99 | Normal, Gold, Drive + Normal, Iron",
        characters: &[Character::Alex, Character::Nina, Character::Harry, Character::Kate],
        start_level: 96,
        end_level: 99,
        rackets: &[Racket::Normal, Racket::Gold, Racket::Drive],
        shoes: &[Shoes::Normal, Shoes::Iron],
    },
];

fn main() {
    println!(
        "{:<58} | {:>7} | {:>8} | {:>6}",
        "Configuration", "Unique", "Frontier", "Time"
    );
    println!("{}", "-".repeat(88));

    for cfg in CONFIGS {
        let res = compute_pareto_frontier(cfg);
        println!(
            "{:<58} | {:>7} | {:>8} | {:>5.2}s",
            cfg.label, res.unique_count, res.frontier_count, res.elapsed_secs
        );
    }
}
