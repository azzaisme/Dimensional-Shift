# Shape Up · Story balance playtest

## Overdrive update

Six scripted pilots replayed the same eight missions each. They cleared 39 of 48 runs, with 36 clears in 25–40 minutes, a median of 30.07 minutes and a range of 24.63–40.09 minutes. The rookie pilot cleared one mission and the regular pilot cleared six. In successful runs, the median time per Overdrive activation was 12.6 seconds of combat. These timings exclude menu decisions. The simulation measures combat pacing and cannot tell us how satisfying a chain feels to a person.

See `tests/play/results/overdrive.jsonl` for the full sample. Run `node tests/play/check.mjs` for charge, piercing, score and expiry checks and `python tests/drive.py` for browser checks with the local preview running.

## Faster combat and manual camera update

The six existing scripted pilots played eight story missions each with no research or unlocked starting gear. All six cleared the opening mission. They finished 41 of 48 attempts overall, with 39 clears in 25–40 minutes, a median of 31.03 minutes and a range of 24.95–40.10. The rookie pilot cleared two of eight, and the regular pilot cleared seven. Menu decisions were instant. These automated runs measure combat time and exclude human reaction time at menus. They do not measure visual clarity.

Results are in `tests/play/results/surge.jsonl`. Run `node tests/play/run.mjs rookie 0 11 23` and `SEED=589 node tests/play/run.mjs rookie 3 6 14 16 18` for each pilot. Browser checks in `tests/view.py` cover camera persistence, independent shape changes, raised targets and blocking plates.

## Earlier balance pass

Six independent agents wrote controllers representing different skill levels. They received the player guide and a common input interface, without the game source, previous benchmarks or one another’s results. Each agent ran the original and revised game. After the agents’ retest, the same six controllers ran again with final adjustments to rescue cooldowns, overcharge damage and recovery.

## Results

Times include modeled slow motion and the short breaks between enemy formations. Selection screens were resolved immediately. The median successful run had 27 decisions. Five seconds per choice would add about 2 minutes 15 seconds. Real decision times and human difficulty remain unmeasured.

| Final sample | Clears | Clears in 25–40 minutes | Median clear |
|---|---:|---:|---:|
| Starter gear, eight chapters | 44/48 | 43/44 | 31.0 min |
| Bastion with rank 4 research, two late missions | 11/12 | 7/11 | 26.6 min |
| All final runs | 55/60 | 50/55 | 30.3 min |

| Starter profile | Clears | Median clear | Range in minutes |
|---|---:|---:|---:|
| Novice | 4/8 | 38.7 | 38.2–39.2 |
| Casual | 8/8 | 34.0 | 30.9–35.2 |
| Regular | 8/8 | 32.4 | 30.3–34.4 |
| Adept | 8/8 | 31.0 | 28.3–33.6 |
| Veteran | 8/8 | 27.1 | 24.9–28.6 |
| Expert | 8/8 | 26.5 | 25.2–27.7 |

All five losses were novice attempts. No final attempt timed out. Most experienced profiles cleared every mission, so experienced human players could still find the standard campaign forgiving. Fast upgraded players could finish in 21.8 minutes before menus. Slower readers may exceed 40 minutes. The sampling covers one mission per chapter and a second loadout in two late missions. It does not establish a human completion rate or guarantee a run length.

## What changed

The matched 18-run starter comparison used the same pilots and seeds for First Light, Rift Heart and Tomorrow. Clears increased from 8 to 17. Across successful clears, median time without enemies dropped from 438 to 180 simulation seconds, and time facing guardians and their reinforcements rose from 11 to 93 seconds. This comparison includes different sets of successful runs.

- Opening protection, nearby pickups, emergency Recall and a visible Nexus rescue cooldown give a new player time to recover from spending their last vertex. Rescue cooldown carries across waves and drops by eight seconds per clear.
- Shorter gaps make room for more active combat. Commanders resist repeated burst damage. Guardians call in turrets and darts as their health falls.
- High-charge hits cost more vertices later in the campaign. Scavenging is more generous at low hull. Slow motion has a cooldown to prevent repeated dimension changes from dragging out fights.
- Gravity no longer traps heavy hulls away from objectives. Rails retract for crossings, and gates close near capture rings. Formation counts vary by chapter.

## Reproduce

Use Node 24 from the source root. The fixed-step runner loads the production simulation with rendering, sound and persistent storage disconnected. Each controller chooses movement, aim, abilities and cards. The runner stops on victory, death or 60 simulation minutes. Mission IDs are zero-based.

```sh
bash tests/play/panel.sh
SEED=589 MISSIONS='3 6 14 16 18' bash tests/play/panel.sh
RESEARCH=4 ORIGIN=6 SEED=800 MISSIONS='11 23' bash tests/play/panel.sh
node tests/play/check.mjs
python tests/play/summary.py
```

The original and final samples are in tests/play/results. The summary reads those archived samples. The four Chromium regression scripts also passed, covering controls, save recovery, arcade mechanics, accelerated campaign progression and standalone startup.
