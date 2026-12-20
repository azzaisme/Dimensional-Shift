# Shape Up review and verification

Two independent panels of six reviewers examined the game. The second panel received the revised game without the first panel’s notes. Findings below combine duplicate reports. Some reviewers ran focused simulations and others traced code paths. Browser tests ran in isolated Chromium profiles.

## Round one

- Prevented a zero-vertex player from completing a wave or reviving through a clear bonus. A Haste boss killed in time now counts even if the clear animation crosses the deadline. The boss HUD shows seconds left.
- Daily Anomaly scores exclude pickups and only finished runs set a daily record. Boss Rush provides a recovery node if a dot has no remaining ammo or return path.
- A plate consumes a shot once. Thieves no longer lose health from picking up a node. Guardians leave spawn before active combat and radial attacks warn with a ring distinct from laser walls.
- Hot Capacitor and Surge Shell now apply at the trigger. Boss flashes honor the flash setting, high contrast shades only the readouts, and static screens avoid repeated WebGL uploads.
- Controller aim persists after stick release, repeated setting changes preserve focus, and trial prompts reflect disabled abilities.
- Menu rendering no longer writes the profile. Save validation runs before import and local load. Unreadable saves and changed data from another tab block automatic overwrites. Checkpoints retain Last Stand eligibility.

## Round two

- Save & Exit persists field notes. Restored runs use elapsed time for movement and pickup timing. Imported volume settings stay in range.
- Trial rewards exclude unavailable actions. Lean bonuses requiring 3D activate in the lightest compatible form. Dashes, landings and extrusions preserve longer protection. Gravity Well only damages inside the visible impact. Full hulls and renewable supplies no longer generate free pickup points.
- Gate travel requires leaving the destination before reentry. Aim assistance compares every target to the original heading. Holding a direction through a pause or choice preserves movement, while focus loss clears it.
- D-pad focus remains visible after mouse use. Records prevents interaction with the title controls behind it. Muting attenuates active and scheduled audio through one output gain.

## Checks and limits

- tests/review.py exercises save conflicts, damaged data, menu isolation, checkpoint clocks, AI, hazards, modifiers and combat boundaries.
- tests/input.py simulates a gamepad and checks backup export and restore. tests/seven.py checks arcade abilities, boss, achievements and saved cosmetics.
- tests/story.py advances the 24 story missions, 40 trials, 16 hidden encounters and 20 Ascension tiers using accelerated clears. It also checks the standalone build starts.
- tests/pace.py simulates combat without human reaction or decision time. These checks do not establish real-world difficulty or total playtime.

No physical gamepad, Steam client or cross-browser hardware testing was performed.
