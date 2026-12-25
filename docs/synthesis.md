# The sound of the cove

The bowl opens on its own. Listen for the soft rustle along the rim, then draw a slow circle and let the pieces drift back together. A low **Drone** and distant **Surf** sit behind it. Raise them to bring the island into the room. Every layer is synthesized as the browser plays.

## The recipe

| Layer | Construction | Where to tune it |
| --- | --- | --- |
| Harmonic bed | Continuously running wavetable oscillators. A wet-rim voice colours the opening fifth. Four reflections and a faint stereo pair bypass the tape path. | [`score` and `tape`](../water.c), [rim modes](../rim.h) |
| Beach | Three stretches of sand share a seeded swell. Overlap rolling turbulence, a bright lip, a delayed fold and a longer, darker backwash. Lower the surf between 1:19 and 3:30. | [`beachScore` and `beachFrame`](../shore.h) |
| Wood and water | Advance up to 96 floating discs at 120 Hz. Use the relative velocity, angle and mass of a contact to excite damped wood and glass modes. Keep separate states for wake, film and compression. | [`poolStep`, `knock` and `wetWood`](../bowl.h) |

Keep the oscillators running while their gains change. The score updates targets every 64 samples and interpolates gains between updates. Slow arcs last 80–100 minutes and share dark seams. Shorter swells can cross those seams. The default surf control scales its own layer while the swell continues to shape the opening overtones. The tape model uses shared speed variation, filtered memory, soft saturation and pressure-dependent grain. The output master applies a soft ceiling.

The receding surf also borrows a breath-shaped envelope. The small [`purr.h`](../purr.h) model alternates inward and outward pressure curves with separate durations and pulse rates. The shore uses its slow pressure to move an existing noise bed, with the pulse contribution set to zero. The parameter values come from measured phase averages. [Schötz and Eklund, Table 1](https://roberteklund.info/pdf/Schotz_Eklund_2011_Purring_DomesticCats.pdf)

**Purr in the surf** scales that breath envelope from 0 to 1.1. For a linear slider position $x$ from 0 to 1, the depth is $1.1(2^x-1)$, rounded to three decimals. The default position, 32%, gives a depth of 0.273. A depth of 1.0 is the original mix. The depth moves smoothly on the sample clock, and at 0 the wash plays without breath modulation.

**Drone** attenuates the whole harmonic bed, including the dry reflections and rubbed rim, after the tape coloration. The drone starts at 38% and the surf at 19%. For the earlier balance, set the drone to 100% and surf to 57%. A short audio-clock ramp smooths changes. **Volume** controls the whole mix and **Surf** controls the distant beach.

### One room

The [fixed room kernel](../room.h) places the bowl about a metre from the listener in a 4.6 × 3.8 × 2.75 m enclosure. Six first reflections arrive 3.8–11.7 ms after the direct sound. The diffuse return loses high frequencies faster than low ones. The geometry, reflection strengths and decay are design choices for this scene.

Each sound keeps its direct stereo image. The [room send](../ambience.h) takes the sum of both channels after the individual volume controls. The return joins the direct sound before sleep and stop fades. Both the optional surf and the drone share the bowl's space. The room has no external audio files.

### Open space

[`vast.h`](../vast.h) surrounds the bowl once the picture is zoomed out. It is a live port of the echo paths and diffuse network of the Stampede acoustics engine, which the fixed room was also baked from. **Echo** scales both.

| Part | With zoom |
| --- | --- |
| Shores | Seven echo paths. The nearest shore moves from 5 m to about 190 m, so the first echo arrives after 0.03 to 1.1 s. A path that changes length fades to a new read position over 70 ms |
| Field | Sixteen feedback delays of 61 to 164 ms with an orthogonal mix. Low decay time grows from 1.1 s to about 13 s. High frequencies decay faster, and faster still with size |
| Air | The input loses high frequencies as the shores move away |
| Fixed room | Draws back by 14 dB by the sixth doubling |
| Space | From 17 to 19 doublings the shores fade out and the whole mix loses highs. The field remains, and rings a third longer |

Only the pieces, the drops and 5% of the rest enter this space. A bed of water in a 13-second field would turn to noise.

### Places

[`scape.h`](../scape.h) adds what lies around the bowl at each zoom. All of it is synthesised. It joins before the room, and 35% of it goes to the open space, less as that grows.

| Place | Zoom | What sounds |
| --- | --- | --- |
| Leaves | 0–4.2, 8.6–12.8 | Two noise bands per side, moved by gusts. Birds by day. Three crickets and an owl by night |
| Wind | 0–17.6 | Wide noise band at 150–370 Hz, strongest over the roof and along cliffs |
| Skate park | 2–4.6 | Wheels over slab joints, a board set down, on the side where the park is drawn |
| City | 4.2–10.4 | Street bed, passing cars, a far train, a clock tower |
| Fields | 8.8–12.4 | Herd bells |
| Heights | 10.8–14.4 | Higher wind, higher bells |
| Open sea | 12.8–18.2 | Two swells of 11.5 s out of step, foam, a buoy |
| Orbit | 16.8–21 | Deep bed. Satellites: three beeps and a rest as long, panned along their flight |

No note glides. `test_places.mjs` keeps every place no more than 2 dB above the water, and limits its rise to 14 dB in 20 ms.

### Sound controls

| Control | Effect |
| --- | --- |
| Echo | Adjust the reflected sound across the whole mix. At zero only the direct signals remain. |
| Balls | The knocks, before the bowl's output curve and the shared room. |
| Water | Bubbles, spray, the wash of the bed and the filtered friction along the rim, together. |
| Ball pitch | Transposes the wood modes by up to an octave in either direction, relative to their seed-specific median pitch. |
| Spread of notes | Widens or narrows the differences between the pieces in semitones. At 0%, all body modes meet at the selected median. Each piece retains its own internal mode ratios. |
| Places around | What lies around the bowl at each zoom. At zero it is quiet. |
| Water tone | Moves the wash and the rim from dark to bright, by up to an octave. |

## How a gesture becomes liquid sound

The hand entrains a current. Relative motion across each disc draws up a film and creates a continuous wash. At impact, a shared impulse is split according to the inertias of the two bodies. Each local patch has a damped vertical return model, with larger pieces bobbing more slowly. Sliding, spin and resurfacing feed different parts of the resulting sound.

Film drains into a fragment budget. As displaced volume crosses a seeded threshold, a fragment takes an effective radius and flight delay from the local state. Its nominal ballistic flight time is `2 × vertical speed / 9.81`. The resulting pocket rings at roughly `3260 / radius_mm` Hz, the Minnaert scale for a spherical air bubble in water near atmospheric pressure. A separate, wider spray resonance grows relative to the pitched component as shear rises. Damping, pitch motion, film rates and excitation levels are tuned by ear. The discs and local patches form a reduced model suited to an audio callback. [Moss et al., *Sounding Liquids*](https://doi.org/10.1145/1805964.1805965)

A pool of 40 pocket voices bounds active spray polyphony. Each pocket has its own clock and envelope, so many overlapping excitations can read as one splash. Repeating the same circle produces different timing as the discs and wet state evolve. Resetting the seed and replaying the same inputs reproduces the performance.

The [bowl methodology](bowl.md) maps the contact, wetting and synthesis equations to their implementation and references.

## How it reaches the speakers

[`build.sh`](../build.sh) compiles the freestanding C source to WebAssembly. The page ships the binary inline as base64. [`player.js`](../player.js) starts the audio context on a gesture and passes the compiled module to the [worklet in the page template](../page.html.in). The processor renders stereo blocks from preallocated Wasm memory. Its sample clock drives the score, stop fades and the physics ticks between blocks. The picture consumes downsampled state and can stop drawing when the screen darkens while the worklet continues to synthesize. [MDN AudioWorklet](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet)

The [experiments](../simulations/) run the same kernel in Node, separate the touch layer by subtracting a synchronized dry run, and let you compare the earlier water model against the shipped one.
