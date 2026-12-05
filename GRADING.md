# Variant grading — STARLIGHT CHART (5 Dec 2026)

Graded against the bounty judge's five criteria, in the judge's own order,
from the real screenshots (1280×720 renders of the game's own code).

## The three variants

Identical mechanics, map, code and staging; only the palette differs
(`game/src/config.js` THEMES). Each was shot 4× (title / survey / discovery /
complete) with the headless shell; all 12 probes clean, no JS errors.

| Criterion (judge order) | Ember | Verdant | Abyssal |
|---|---|---|---|
| 1. Complete space game shown (ship, map, planets, resource figure, log) | 5 | 5 | 5 |
| 2. Fun/depth (fuel + time force route decisions; discoveries change the next move; far worlds pay more) | 5 | 5 | 5 |
| 3. Feel/polish (thrust + drift visible, scan answers, discovery lands) | 5 | 4 | 4 |
| 4. Look/originality (places read in one frame, ship silhouette, fitting UI) | 5 | 5 | 3 |
| 5. Structure (source split by job, named for what it does) | 5 | 5 | 5 |
| **Total /25** | **25** | **24** | **22** |

## Why Ember wins

- **Criterion 3:** the amber engine flame and exhaust trail read brightest
  against ember's near-black sky — thrust and drift are unmistakable even at
  contact-sheet size. Verdant's green flame is good; abyssal's pale-blue
  flame is the weakest.
- **Criterion 4:** warm amber/orange is the least generic of the three —
  most space entries will be blue. Verdant is the most unusual hue but its
  mint-green title reads slightly "toxic" next to the lava/desert planets;
  abyssal is clean but the closest to a default blue space game, and its HUD
  accent (#9db4ff) has the lowest contrast against its own sky.
- **Legibility at small size:** all three HUDs read at 768×480, but ember's
  amber-on-black has the highest contrast of the three.

## Runner-up notes

- Verdant would be the pick if the judge rewarded novelty of hue alone; it
  stays in `config.js` as a one-line default change.
- Abyssal is kept for the same reason; it is not shipped.

## Fixes made during grading (all verified by re-shoot)

1. Planet/station/anomaly labels collided with the HUD and the log panel —
   labels now sit below a planet under the HUD and never over the log/minimap.
2. Off-screen planet labels leaked into frame (float-boundary case) — label
   margins now keep text fully inside the viewport.
3. Duplicate "SECTOR CHARTED" log line on the end screen — removed.
4. End-screen backdrop labels fought the score table — labels suppressed on
   the end screen; overlay deepened to 0.88.

## Play-test evidence (headless probes, `?shot=`)

- title: state=title, fuel=100, timeLeft=360, no error
- survey: ship flew 1.6s toward Thessa, fuel 100→88, scan fired, Thessa
  appraised (DATA 20), log entries written, score 536
- discovery: beacon found, map lit, charted 1/9, data 10, score 710
- complete: state=end, charted 9/9, data 230/230, discoveries 3/3,
  fuel 61%, timeLeft 96s, score 3168
