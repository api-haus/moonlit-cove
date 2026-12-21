# The sound of the cove

The instrument has three layers. A slow-moving chord hangs over distant surf. When you drag across the water, floating wood excites a separate layer of knocks, wake and spray. Every layer is synthesized as the browser plays.

## The recipe

| Layer | Construction | Where to tune it |
| --- | --- | --- |
| Harmonic bed | Continuously running wavetable oscillators. A wet-rim voice colours the opening fifth. Four reflections and a faint stereo pair bypass the tape path. | [`score` and `tape`](../water.c), [rim modes](../rim.h) |
| Beach | Three stretches of sand share a seeded swell. Overlap rolling turbulence, a bright lip, a delayed fold and a longer, darker backwash. Lower the surf between 1:19 and 3:30. | [`beachScore` and `beachFrame`](../shore.h) |
| Wood and water | Advance 16 floating discs at 120 Hz. Use the relative velocity, angle and mass of a contact to excite damped wood and glass modes. Keep separate states for wake, film and compression. | [`poolStep`, `knock` and `wetWood`](../bowl.h) |

Keep the oscillators running while their gains change. The score updates targets every 64 samples and interpolates gains between updates. Slow arcs last 80–100 minutes and share dark seams. Shorter swells can cross those seams. The default surf control scales its own layer while the swell continues to shape the opening overtones. The tape model uses shared speed variation, filtered memory, soft saturation and pressure-dependent grain. The output master applies a soft ceiling.

The receding surf also borrows a breath-shaped envelope. The small [`purr.h`](../purr.h) model alternates inward and outward pressure curves with separate durations and pulse rates. The shore uses its slow pressure to move an existing noise bed, with the pulse contribution set to zero. The parameter values come from measured phase averages. [Schötz and Eklund, Table 1](https://roberteklund.info/pdf/Schotz_Eklund_2011_Purring_DomesticCats.pdf)

**Purr depth** scales that breath envelope from 0 to 1.1. For a linear slider position $x$ from 0 to 1, the depth is $1.1(2^x-1)$, rounded to three decimals. The default depth of 1.0 keeps the original mix. The depth moves smoothly on the sample clock, and at 0 the wash plays without breath modulation.

**Drone volume** attenuates the whole harmonic bed, including the dry reflections and rubbed rim, after the tape coloration. The control defaults to the original mix at 100% and reaches silence at 0%. A short audio-clock ramp smooths changes. **Volume** controls the whole mix and **Opening surf** controls the distant beach.

### Bowl tuning

| Control | Effect |
| --- | --- |
| Wood volume / Water volume | Separate gains before the bowl's shared reflections and output curve. Water volume affects the interactive bubbles, spray and bed. **Opening surf** controls the distant beach. |
| Wood median pitch | Transposes the wood modes by up to an octave in either direction, relative to their seed-specific median pitch. |
| Wood pitch spread | Widens or narrows the differences between the pieces in semitones. At 0%, all body modes meet at the selected median. Each piece retains its own internal mode ratios. |
| Bed volume / Bed tone | Set the continuous wash level and transpose its resonances by up to an octave. |
| Bed bandwidth / Bed texture | Set the width of those resonances and the amount of motion-driven eddy texture mixed into the wash. |

## How a gesture becomes liquid sound

The hand entrains a current. Relative motion across each disc draws up a film and creates a continuous wash. At impact, a shared impulse is split according to the inertias of the two bodies. Each local patch has a damped vertical return model, with larger pieces bobbing more slowly. Sliding, spin and resurfacing feed different parts of the resulting sound.

Film drains into a fragment budget. As displaced volume crosses a seeded threshold, a fragment takes an effective radius and flight delay from the local state. Its nominal ballistic flight time is `2 × vertical speed / 9.81`. The resulting pocket rings at roughly `3260 / radius_mm` Hz, the Minnaert scale for a spherical air bubble in water near atmospheric pressure. A separate, wider spray resonance grows relative to the pitched component as shear rises. Damping, pitch motion, film rates and excitation levels are tuned by ear. The discs and local patches form a reduced model suited to an audio callback. [Moss et al., *Sounding Liquids*](https://doi.org/10.1145/1805964.1805965)

A pool of 40 pocket voices bounds active spray polyphony. Each pocket has its own clock and envelope, so many overlapping excitations can read as one splash. Repeating the same circle produces different timing as the discs and wet state evolve. Resetting the seed and replaying the same inputs reproduces the performance.

The [bowl methodology](bowl.md) maps the contact, wetting and synthesis equations to their implementation and references.

## How it reaches the speakers

[`build.sh`](../build.sh) compiles the freestanding C source to WebAssembly. The page ships the binary inline as base64. [`player.js`](../player.js) starts the audio context on a gesture and passes the compiled module to the [worklet in the page template](../page.html.in). The processor renders stereo blocks from preallocated Wasm memory. Its sample clock drives the score, stop fades and the physics ticks between blocks. The picture consumes downsampled state and can stop drawing when the screen darkens while the worklet continues to synthesize. [MDN AudioWorklet](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet)

The [experiments](../simulations/) run the same kernel in Node, separate the touch layer by subtracting a synchronized dry run, and let you compare the earlier water model against the shipped one.
