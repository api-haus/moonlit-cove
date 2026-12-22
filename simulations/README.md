# Experiments at the waterline

These headless runs compile the same instrument as the webpage and exercise it through its Wasm exports. They need the build toolchain and Node. Each run keeps its generated modules and WAVs in `simulations/out/` by default. Pass an output directory as the final argument to save elsewhere.

| Run with `npm run simulate -- …` | What it does |
| --- | --- |
| `compare` | Builds this directory's earlier [sparse model](bowl-sparse.h) and the [current model](../bowl.h) against the same surrounding code, then counts audio pocket excitations for identical gesture paths and seeds. |
| `water-test` | Checks the response to still, slow and fast water and compares the timing and energy envelopes of repeated, identical circles. |
| `stir-test` | Isolates the optional layer with a synchronized dry run. Checks output and decay below one 24-bit step after switch-off at 44.1, 48 and 96 kHz. |
| `room` | Renders a continuous 36-second stereo WAV of the bowl alone with two stirs, water rustle and the shared room. |
| `room-test` | Compares soft, firm and grazing strikes and probes the first reflection, stereo tail and decay at 44.1, 48, 96 and 192 kHz. |
| `materials-test` | Measures pitch and magnet coverage over 128 default bowls, probes a large bead’s decay, tests both ends of the magnet slider and checks seeded material coverage, uniform sizes, polarity changes and magnetic contact across three audio rates. |
| `materials` | Renders a 36-second stereo audition of a mixed-material bowl with two stirs. |
| `bowl` | Prints a 36-second stereo WAV with stirs from 6–12 and 17–24 seconds, wood switched off at 30 seconds, and a final fade. |
| `night` | Prints the opening and three later excerpts. Also sweeps 72 hours of score control time and checks timer and stop behavior. |

The later excerpts fast-forward the control clock and start fresh audio state at each excerpt. The 72-hour sweep exercises score bounds and transitions. The WAVs contain the kernel output before the browser's volume control.

## From sparse triggers to running water

The earlier version shared a single displacement across a contact and thinned the spray aggressively. This made slow touches less splashy, but long gestures could feel dry. The current model keeps that shared contact and gives each piece a wet patch with its own heave, film and release state. Small fragments can overlap into an audible trickle, while the independent wood modes keep individual edges clear.

Pocket allocations at 48 kHz for seeds 739451, 517 and 114. The first three paths run for 12 seconds. The preview path runs for 30 seconds. These counts measure constituents of the sound. They are sensitive to allocation limits and should be read alongside the WAV and the repeat-gesture envelope test.

| Path | Sparse | Current |
| --- | --- | --- |
| Drift | 2, 0, 1 | 157, 147, 149 |
| Slow stir | 7, 7, 3 | 304, 314, 321 |
| Fast stir | 25, 32, 24 | 1027, 1034, 1082 |
| Preview gestures | 41, 37, 48 | 1561, 1594, 1535 |
