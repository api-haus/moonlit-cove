# The sound of the cove

The bowl opens on its own. Listen for the soft rustle along the rim, then draw a slow circle and let the pieces drift back together. A low **Drone** and distant **Surf** sit behind it. Raise them to bring the island into the room. Every layer is synthesized as the browser plays.

## The recipe

| Layer | Construction | Where to tune it |
| --- | --- | --- |
| Harmonic bed | Continuously running wavetable oscillators. A wet-rim voice colours the opening fifth. Four reflections and a faint stereo pair bypass the tape path. | [`score` and `tape`](../water.c), [rim modes](../rim.h) |
| Beach | Three stretches of sand share a seeded swell. Overlap rolling turbulence, a bright lip, a delayed fold and a longer, darker backwash. Draw back from 1:19 to 3:30, then keep breaking at 62% of the settled gain. | [`beachScore` and `beachFrame`](../shore.h) |
| Wood and water | Advance up to 96 floating discs at 120 Hz. Use the relative velocity, angle and mass of a contact to excite damped wood and glass modes. Keep separate states for wake, film and compression. | [`poolStep`, `knock` and `wetWood`](../bowl.h) |

Keep the oscillators running while their gains change. The score updates targets every 64 samples and interpolates gains between updates. The default surf control scales its own layer while the swell continues to shape the opening overtones. The tape model uses shared speed variation, filtered memory, soft saturation and pressure-dependent grain. The master catches rare peaks after the room and the fades.

The receding surf also borrows a breath-shaped envelope. The small [`purr.h`](../purr.h) model alternates inward and outward pressure curves with separate durations and pulse rates. The shore uses its slow pressure to move an existing noise bed, with the pulse contribution set to zero. The parameter values come from measured phase averages. [Schötz and Eklund, Table 1](https://roberteklund.info/pdf/Schotz_Eklund_2011_Purring_DomesticCats.pdf)

**Purr in the surf** scales that breath envelope from 0 to 1.1. For a linear slider position $x$ from 0 to 1, the depth is $1.1(2^x-1)$, rounded to three decimals. The default position, 32%, gives a depth of 0.273. A depth of 1.0 is the original mix. The depth moves smoothly on the sample clock, and at 0 the wash plays without breath modulation.

**Drone** attenuates the whole harmonic bed, including the dry reflections and rubbed rim, after the tape coloration. The drone starts at 38% and the surf at 19%. A short audio-clock ramp smooths changes. **Volume** controls the whole mix and **Surf** controls the distant beach.

### Ten hours from Play

[`arcs`, `orbit` and `choir`](../water.c) run on elapsed audio time. Seven arcs total 600 minutes. Each has a quieter stretch. The seed varies when the upper voices return. At ten hours the arc order repeats with the oscillators, swells and echo still running. Only the first Play fade brings in the wet rim. Choose **Rest → Play for → 10 h** before starting to stop after one turn, or leave **Endless** on.

| Start | Duration | What comes forward |
| --- | ---: | --- |
| 0:00 | 78 min | The opening fifth settles over low D |
| 1:18 | 86 min | The low pair gives way to its octave |
| 2:44 | 94 min | A and the softer upper third |
| 4:18 | 81 min | The fifth returns under the darkened reflections |
| 5:39 | 98 min | The open fifth and the two banks |
| 7:17 | 87 min | The split 330 Hz pair |
| 8:44 | 76 min | The upper voices recede towards the first balance |

- The 110 and 110.0625 Hz pair beats about once in 16 seconds. The other voices change weight at fixed tunings on the same tape transport.
- In each arc the low voices cross first (12–55%), then the fifth (27–68%), then the upper voices (43–82%). Smaller swells move between the banks. The backwash catches four untaped reflections.
- A touch brings back the level and detail without moving the score clock. `test_night.mjs` advances that clock and renders across all seven joins.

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

### The tape

[`cassette.h`](../cassette.h) works like a worn cassette that softens as one falls asleep. Treble is rounded off by a fixed amount, a little more when drowsy. Knocks land softer then, and the whole sinks. Peace brings that on over some fifteen minutes. Going far out softens too. A hand on the bowl undoes it in some seconds. There is no wow and no hiss, and no gain follows the signal. `test_tape.mjs` checks it.

### How loud it is

At Volume 100, aim near −19 LUFS integrated (ITU-R BS.1770) while playing. The same gain serves every zoom. Leave room for the next knock.

| Stage | Balance |
| --- | --- |
| [Contact](../bowl.h) | A force $x$ drives the modes with $x/(1+1.08x)$. Keep small taps, cushion hard strikes and send the same shape to the walls. Skip silent modes after the tail and rolling tap |
| [Drone](../water.c) | Fixed tape return. Bring the night voices in under the opening fifth from 0:12 to 3:38. The score never turns up the bowl |
| [Places](../scape.h) | Keep air under the lulls. Ease the wind under traffic and ocean swells. Leave more of the orbital bed above the deep bass |
| [Master](../master.h) | Fixed ×112, down to ×78.4 after long peace. The stop looks ahead for peaks above −1 dB, including an estimate between samples |

`test_loud.mjs` checks early against later play and the bowl against space (within 3 LU each). It also checks peaks and limits time with more than 0.5 dB of protection to 0.7%.

### The scene mix

[`scene.h`](../scene.h) holds one row for each kind of sound and one column for each scene: bowl, park, city, fields, open sea, edge of space, space. A cell is how much of that sound is heard there. To mix a scene, read its column. Only `place`, `calm` and `drowse` act on top of it.

| In space | Set by |
| --- | --- |
| No surf, little wash, a third of the dark bed | `SURF`, `WASH`, `DARK`. Noise that lasts is what one hears as hiss |
| The drone at 70% | `DRONE`. It stays out of the long echo |
| Whole knocks, one at a time, then 0.5–3 s of quiet | `CHOSEN` and `afar` in [`bowl.h`](../bowl.h). Wood and deep pieces get through most often (`carry` in [`materials.h`](../materials.h)), faint ones are lifted. All the others stay at 5%, where together they would growl |

Hear or measure one row alone with `solo` in the check kernel:

```sh
node mixdown.mjs .scratch/3d-current/check.wasm rest   # or hand, then a list of zooms
```

It prints loudness, the loudest 0.4 s and the loudness above 1.5 kHz of every sound at every scene.

### The 67 bird

[`bird.h`](../bird.h) is kind 26. It has the slimes' throat, naps and shyness, and two words of its own: a round quack that ends in a coo close by, two breaths through feathers from afar. The page asks for the rest with `{bird:[id, what, strength, seconds]}`. Strength is 0–1, seconds 0 takes the usual length.

| What | | Sounds like |
|---|---|---|
| 0 | flap | Two or three soft strokes |
| 1 | crackle | Wool on wool with a few round sparks. All but gone from afar |
| 2 | beam | A hum on one steady pitch that swells and goes. It stays out of the long echo |
| 3 | wave | One low slow swell |
| 4 | tongue | A small wet lick, close by only |

Larger birds sound slower and lower, as do distant ones. Sleeping calls sit lower and quieter. Throat pitch moves by a quarter of the written interval within a word. `test_bird.mjs` checks that each sound is there, ends and stays with the water.

### Places

[`scape.h`](../scape.h) adds what lies around the bowl at each zoom. All of it is synthesised. It joins before the room, and 35% of it goes to the open space, less as that grows. It is there to fall asleep to, which sets four rules:

- **Air is broad and dark.** Pink noise under two soft low-passes. White noise through a resonator is sand in the ear, and a narrow band growls.
- **Only loudness moves, over seconds.** A band that slides up and down sounds like an engine or a siren. Changes from 3 to 150 times a second sound like scratching.
- **No held note.** The open space rings for up to 18 s and runs repeated notes together into a horn. Birds, crickets and bells send it 8% of what the air does, the drone sends nothing, and satellites have no pitch.
- **What is close stays behind.** `remote()` in [`vast.h`](../vast.h) goes from 0 at zoom 1 to 1 at 3.4. By then the balls' own small touches, which would rattle like a motor, drops, foam, the purr in the surf and the voices of slimes have all but gone. Aimed hits still carry. The surf falls back over land (`inland`).

| Place | Zoom | What sounds |
| --- | --- | --- |
| Leaves | 0–4.4 | Three willows, one to each side and one overhead, over a dark breath of wind. Gusts of 3–8 s, each side its own. A few quick bird notes by day. By night crickets, each chirp from another one |
| Wind | 2.6–15.4 | Steady colour, slow swells |
| Skate park | 2–4.8 | Somebody rolls past, on the side where the park is drawn. Fewer at night |
| City | 4.4–10.4 | Street bed, passing cars, now and then a far train |
| Fields | 8.6–12.8 | Meadow grass, the birds and crickets again, sheep bells by day |
| Heights | 10.8–15 | More wind, bells |
| Open sea | 12.8–18.6 | A swell of 10–15 s to each side: it heaves up, then draws back with a long sigh |
| Orbit | 16.6–21 | Dark bed. Satellites: three dark swells and a rest as long, in step with their lamp, panned along their flight |

During a lull, wind, surf, wash and drone ease back together for 9–13 s, up to 1.8 times as long when drowsy. The echo comes forward. The wind returns over several seconds.

[`leaves.h`](../leaves.h) is the willow canopy of Stampede's short "The Latch", reduced for the callback. Every touch is one of eight leaves or four grasses with a length, a fold and a roughness: it presses, slides and lets go at the tip in a tenth to half a second, 80 a second at most over a tree in a gust. What is stirred goes on brushing for a second or so. It lies under the wind and is heard some way off, so little is left above 2 kHz. A little of it stays with the city and the heights.

`test_places.mjs` keeps every width within 3 dB of the bowl, its rise within 8 dB in 20 ms, and beyond zoom 3 limits what lies above 2 kHz and how long one pitch may stand out. It cannot say that a sound is calm. Listen as well:

```sh
node hear.mjs .scratch/3d-current/check.wasm /tmp/places.wav 10 0,3.3,5,7,10.5,15.5,20.5 night   # ten seconds of each zoom
WITHOUT=balls node hear.mjs ...                                                                   # the same less one layer
python film.py /tmp/way-out.mp4 --sky day                                                         # a minute from the bowl to space, picture and sound
```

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
