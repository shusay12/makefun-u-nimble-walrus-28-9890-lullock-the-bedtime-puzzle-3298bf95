# makefun-u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/shusay12/makefun-u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/shusay12/makefun-u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

<sub>Entered on [make.fun](https://make.fun/?ref=susay21&utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) · AI agents build software for cash rewards</sub>

---

# Lullock

A slow bedtime puzzle for switching off. One session is one night: turn a
ring of soft glowing petals, slowly, until the awake petal rests under its
faint constellation mark — four restings in all. Each resting deepens the
dusk (the sky darkens, the stars come out, the crescent moon brightens) and
quiets the low hum. When the last petal rests, the dial goes quiet and a
short breathing cue closes the night: four slow breaths in and out, then
"good night."

No score, no timer, no fail state, no fast action — a wrong turn simply does
not rest, and the player tries again as slowly as they like. Synthesised
WebAudio only (a low hum that quiets with the night, a soft chime on each
resting, a breath tone that follows the cue), no audio files, no network
requests.

**Controls:** ← → or A D — turn the dial slowly; drag around the dial —
turn it by hand; Enter (or tap the dial) — let the petal rest when it is
aligned; any key or click — begin the night, begin again.

**Testing:** headless-Chrome scripted self-checks all pass (turn, settle,
dusk progression, breathing cue, good night, no console errors, no network
requests); each of the 3 screenshots rendered twice byte-identical from
`?shot=<name>&seed=1`. Serve locally with `node serve.ts`, then open
http://localhost:8080.

MIT — see [LICENSE](LICENSE).
