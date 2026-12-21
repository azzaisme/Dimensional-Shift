# Shape Up • Dimensional Shift

Run `python -m http.server 3000 --directory game` from the project root and visit http://localhost:3000 in a desktop browser with WebGL 2. Run `python build.py` to generate the self-contained Shape-Up.html. No game libraries, downloads, or network calls are needed to play.

## The Nexus

Enter Nexus, select the first lit chapter, and launch First Light. Read the objective at the top of the arena. The central map gains geometry as chapters are restored. Each chapter has three sequential expeditions. Each expedition contains 30 waves. Fight a guardian on waves 15 and 30. The final mission offers two endings, and replaying it allows the other choice.

- Touch the moving ring for relay objectives, hold a fixed ring for capture, and visit the three successive beacons for a circuit. Clear all enemy formations, including the gold commanders.
- Pick a safer route or hunt elites after five waves. Investigate unmarked signals after waves 10 and 20 to discover secret guardians. Exchange temporary credits for repairs or extra upgrades.
- Each modifier pairs one of 20 effects with an activation condition. The same effect can stack. Ability cards are permanent only for the current run. Pause to review your build.
- Invest banked cores in ten research tracks with six ranks each. Unlock a starting loadout every two missions. Lost runs pay out the cores from cleared waves except in The Void.
- Find five trials in each chapter. The Archive tracks discoveries, 16 campaign achievements and endings. Records & Styles on the title screen has the original arcade leaderboard, six additional achievements and four palettes.

## Overdrive

Chain five kills with no more than 2.5 seconds between them. A Recall kill counts twice, and pulling a vertex back through a guardian earns one charge per hit. Watch the gold meter below your score. If you let the thin white timer expire, the chain resets.

When the meter fills, nearby enemy bullets disappear. Hold fire and sweep through enemies for 2.6 seconds of free piercing shots and 5× kill points, even at one vertex. You can still be hit. Charge becomes available again after a 9.4-second recovery. Starting a new campaign wave resets the meter.

## Controls

Press **V**, tap the view button, or use **Y** on a gamepad to switch between the top-down 2D and angled 3D cameras. The choice is saved. Choose Auto in Nexus → Settings → Camera to follow your shape again. Your abilities always follow your vertex count.

Shoot enemies marked with a red chevron. White brackets show the first target in your sights, including breakable plates. Moving targets can dodge. Collect mint diamonds for ammo and enter the double cyan rings for objectives.

Move with WASD or arrows. Aim with the mouse and left click to fire. Space or right click dashes in line form and jumps in 3D. Press again in the air to slam. E recalls your shots and ringed spent vertices. Try to put enemies in the path of the returning shards. A dot must collect or recall to regain a shot. M toggles audio. Esc or P pauses. Use number keys or click cards to make choices.

Standard gamepad mapping uses the left stick to move, right stick to aim, RT to shoot, X to recall, A to dash or jump, Start to pause, B to back out or resume, and D-pad and A in menus. A browser may require a click or keypress for audio. Settings offers camera shake, flashes, HUD contrast, aim assist and volume.

## Saving

Automatic saves use the current browser's local storage. Save & Exit resumes at the beginning of the current wave with its starting loadout, points and equipment. Only one expedition can be suspended. Starting another prompts before replacing it. Export saves in Nexus → Settings before switching browsers, preview domains or standalone file locations. Import replaces the local profile after confirmation. Browser storage limits and private browsing can prevent persistence. The standalone file and hosted game do not automatically share saves.

## Endgame

Ascension opens after the story and has 20 tiers. Infinite Fractal rotates chapters indefinitely. Daily Anomaly uses a UTC date seed, standard gear and a local best. Boss Rush cycles through all 16 chapter guardians. In The Void, cash out every five waves or risk the entire haul. The original endless Arcade remains available directly on the title screen.

## Development status

This is a browser build. There is no Steamworks SDK, app ID, native launcher, Steam Cloud sync, online leaderboard, or Steam achievement binding. A Steam release requires a registered app, desktop runtime and platform integration, plus hardware, performance and human balancing tests. Playtime targets are design goals.

Tests require Python Playwright and Chromium at /usr/bin/chromium. Run from the project root with the local server running and a writable scratch directory. Each test uses an isolated browser profile.

- `python tests/story.py` accelerates progression by removing enemies and completing objectives. It also tests save/resume and the standalone title.
- `python tests/input.py` uses a simulated gamepad and tests exporting and restoring a save.
- `python tests/seven.py` exercises the original arcade mechanics, boss and records.
- `python tests/pace.py` runs a scripted combat strategy in five expeditions with no rendering delay or time spent choosing cards. Its times are simulation seconds, not human playtimes.
- `python tests/review.py` runs the two review rounds' regression cases in an isolated profile.

## Save and combat notes

If a second tab has changed your save, automatic writes in the stale tab are blocked. Export any changes you want to keep before reloading. The same protection applies to unreadable data. Restoring a validated backup explicitly replaces the saved profile.

Daily Anomaly counts combat points on completed runs. Renewable supply nodes and pickups at capacity do not award points. Boss Rush provides a last-resort node when a dot is stranded. In The Impossible, leave the arrival gate before using it to travel back.

## Story balance

Low-hull ships start with supplies within reach. In Story, a dot automatically recalls spent shards when stranded. A ready Nexus rescue blocks a fatal hit, restores seven vertices and grants a brief shield. The HUD displays its recharge. The first three waves have a shorter cooldown. Clearing a wave advances recharge by eight seconds. Overcharged hulls shed more vertices on impact in later chapters.

Watch for guardian reinforcements at two-thirds and one-third health. Use retracted rail windows to cross The Lattice and watch for portals closing near objective rings. See Playtest.md for simulated run timing, limitations and reproduction instructions.
