# From gesture to splash

The bowl is a reduced acoustic model. Up to 96 discs move in a plane while each disc carries a small state for vertical motion and wetting. The hand has a separate film state. The model advances at 120 Hz and the resonators render at the audio sample rate. Follow the functions below in [`bowl.h`](../bowl.h).

## Motion and contact

[`poolStep`](../bowl.h#L468) smooths the pointer movement into a current. A distance-weighted push, a persistent swirl and size-dependent drag move the discs. For an overlapping pair, it separates the centers in inverse proportion to their masses. For approaching discs, the normal impulse follows $J = (1+e)v_n/(1/m_1+1/m_2)$, where $v_n$ is closing speed. The code applies the equivalent mass-weighted velocity changes with $e=0.46$. The walls reflect the normal velocity with a factor of 0.52. Tangential relative motion and spin inform the sound and wetting. The current field, drag and restitution values are settings for this instrument. Mirtich and Canny give the broader rigid-body impulse framework. [*Impulse-based Simulation of Rigid Bodies*, 1995](https://people.eecs.berkeley.edu/~jfc/mirtich/impulse.html)

Dragging a bead adds a short, damped spring that preserves where you grabbed it. See the pointer target in [the bowl's gestures](../sandbox.js) and the constraint in [`grabBead`](../bowl.h#L268). The spring adjusts velocity on the physics tick, with a bounded pull and wall-clamped target. Contact resolution and water excitation still run, so the held piece can knock its neighbors aside and leave a wake. On release the spring drops away and the bead carries its momentum into the water. Dragging open water still entrains the current.

## Wood, glass and a wet film

Before playback, [voiceBowl](../bowl.h#L327) ranks the pieces by their natural body frequencies. It spreads the low end by limiting the pitch of the lowest ranks, scaling all three modes of each affected bead together. The second pass follows radius. From 0.17 to 0.225 bowl radii, the body falls by up to 32% and its bandwidth narrows by up to 28% for a longer ring. The edge and grain drop less, keeping the initial tap distinct. Smaller beads keep their existing voicing. The **Ball pitch** and **Spread of notes** controls act on this starting range.

[`knock`](../bowl.h#L403) turns closing speed into a short excitation and uses slip, wetness and grain angle to change its brightness. A fast, square strike drives the resonators harder than a grazing touch. Grain and a seeded variation in contact strength change the level even at the same speed. The film and delayed rolling tap share that level, while displacement and spray keep following the motion. [`bowlFrame`](../bowl.h#L613) drives three damped resonators per piece and two shared glass modes when a piece hits the edge. The mode frequencies and widths are selected by size and tuned by ear. This follows the contact-driven modal synthesis principle described by van den Doel, Kry and Pai. [*FoleyAutomatic*, 2001](https://www.cs.ubc.ca/labs/lci/papers/docs2001/van-foleyautomatic.pdf)

[`displace`](../bowl.h#L145) sends a shared contact disturbance into the two local wet patches. In [`wetWood`](../bowl.h#L166), the heave $h$ follows a damped return with acceleration $13u - 0.48\omega\dot h - \omega^2h$, where $u$ is a shove derived from disc motion and $\omega=8/\sqrt r$ uses the disc radius in normalized coordinates. Velocity updates first, followed by displacement, at a fixed step of 1/120 second. Spin, slip and bobbing feed a wet film that drains into a fragment budget. The film, drainage and breakup coefficients are perceptual heuristics. The implementation tracks local acoustic proxies for surface motion and entrainment.

## From a fragment to a sound

[`shed`](../bowl.h#L134) emits a fragment when the accumulated flux exceeds a seeded threshold. It chooses an effective bubble radius from the local state, and a ballistic delay of roughly $2v/g$. [`detach`](../bowl.h#L100) assigns its nominal frequency from the Minnaert approximation,

$$
f_0 = \frac{1}{2\pi R}\sqrt{\frac{3\gamma P_0}{\rho}}
    \approx \frac{3260}{R_{\mathrm{mm}}}\ \mathrm{Hz}.
$$

Here $R$ is the equilibrium radius, $P_0$ the ambient pressure, $\rho$ the water density and $\gamma$ the gas's adiabatic exponent. The coefficient is approximate for air in water near atmospheric pressure. A 1 mm bubble rings near 3.26 kHz and a 2 mm bubble near 1.63 kHz. [Minnaert, 1933](https://doi.org/10.1080/14786443309462277)

Each active pocket has a decaying voiced component, a brief lower component, a small rising pitch sweep and a separately filtered noise component for spray. The local shear controls their balance, with a fixed pool of 40 voices. Moss et al. describe the wider approach of driving bubble acoustics from a fluid simulation, including damping and pitch variation. Moonlit Cove borrows the acoustical principle and uses its own disc and film model to decide when pockets are excited. [Moss, Yeh, Hong, Lin & Manocha, *Sounding Liquids*, 2010](https://doi.org/10.1145/1805964.1805965) · [Author-hosted manuscript](https://gamma.cs.unc.edu/SoundingLiquids/soundingliquids.pdf)

## Materials, fluid and palette

Past 22 pieces the bowl packs, and pieces lean on each other all the time. The sound then changes with `packed`, from 0 at 22 pieces to 1 at 58. Pressure below a small closing speed makes no splash, and only a real plunge lets go of an air pocket. The water bed drops and loses its bright half, the current slows by 40%, magnet clicks are spaced out, and the wood strikes lower and softer. The Water rustle layer breathes more slowly and hardly crackles. Bowls of 22 or fewer sound as before.

Pieces past 22 also grow towards the size at which 64 would cover 87% of the water. Fewer pieces keep that size, so 58 cover 79% and leave water between them.

Bath bombs are light, with a dull, short knock. The page dissolves them: twice a second it takes a little off the radius of each and tells the kernel, and at .055 the piece is dropped.

Tools push pieces with `beadNudge`, silently: its `gulp` is below zero. Only feeding makes a sound, the same as a slime that swallows a snowflake.

Soap is dealt to no bowl. It comes from the tray, light and slippery with a dull, low knock. The page lifts every piece in the suds by its weight, light ones on top and heavy ones deep, and the sound does not change. Foam that fills the pool washes over the rim and dissolves in the lagoon.

One piece in eleven is dealt as glow plastic and one in twenty as a nightlight. What a feast brings is not dealt. The page turns dealt pieces into it and tells the kernel, so a gift sounds dull and low, an ornament or an egg light and high, a tombstone short and heavy.

Slimes are dealt at least twice the middle size of the other pieces, by `fatten` in [`bowl.h`](../bowl.h). After that they take any size, like the rest.

| Water alone, sea and drone off | Level, dB | Air pockets per second | Audible drips per second | Spectral centroid, Hz |
| --- | ---: | ---: | ---: | ---: |
| 64 pieces at rest, first retune | -51.4 | 11.7 | 3.6 | 1623 |
| 64 pieces at rest, now | -55.3 | 0.6 | 0.6 | 1245 |
| 64 pieces stirred, first retune | -49.8 | 15.4 | 1.6 | 1808 |
| 64 pieces stirred, now | -53.7 | 1.1 | 0.8 | 1406 |
| 58 pieces at rest, the fullest new bowl | -57.3 | 0.5 | 0.6 | 1324 |
| 58 pieces stirred, the fullest new bowl | -55.1 | 0.6 | 0.4 | 1388 |
| 22 pieces at rest, unchanged | -50.7 | 31.6 | 5.8 | 2213 |

One seed (82487), twenty seconds at 48 kHz after a four-second start, page defaults. An audible drip is a sudden rise above 700 Hz. Three more seeds gave 0.1 drips per second at rest and 0.1–0.3 stirred.

## Changing the bowl while it plays

[`sandbox.h`](../sandbox.h) adds, removes and reshapes pieces between two physics ticks. The last piece moves into the gap a removed one leaves, so the pieces in use always sit together. A new size is approached over a few tenths of a second, and the neighbours are pushed aside by the ordinary contacts. A piece taken out lets go of one air pocket.

| Part | Job |
| --- | --- |
| [`toybox.js`](../toybox.js) | The list of pieces by lasting number, undo, saved bowls and the six ready-made ones |
| [`sandbox.js`](../sandbox.js) | Tray, tools, gestures, the ring and the card on a chosen ball |
| [`album.js`](../album.js) | The pieces changed by hand, with their pictures, newest first |
| [`dresser.js`](../dresser.js) | The layers of the chosen ball on its card |
| [`sweets.js`](../sweets.js) | Milks, chocolates and ice creams: colour, chips and ripple of each |
| [`ascend.js`](../ascend.js) | A bird that ascends: when, for how long, the words and the lines |
| [`merging.js`](../merging.js) | What a merge does to two surfaces: a small fluid stirs one into the other |
| [`mixing.js`](../mixing.js) | Any kind's surface on any other, and who leads when two become one |
| [`stickers.js`](../stickers.js) | The drawer of stickers: search, names, labels, own ones, and sticking them on |
| [`gadgets.js`](../gadgets.js) | The twelve tools of the drawer: what each does to the pieces in its reach, thirty times a second |
| [`upgrades.js`](../upgrades.js) | What matter turns into when it is worked on: one table of paths, and how far each piece has come on its own |
| [`bursts.js`](../bursts.js) | How that looks: rings, bolts and bursts, all out of one sheet and one program |
| [`fire.js`](../fire.js) | What burns, how fast, what it jumps to, and where the living run |
| [`burning.js`](../burning.js) | How that looks: coal and ash on a piece, and flames |
| [`rays.js`](../rays.js) | How each tool looks: its stream, what flies about, and its plume |
| [`sprinkles.js`](../sprinkles.js) | What the jar pours: how it falls, floats, melts and is taken in |
| [`controls.js`](../controls.js) | One table of settings. The panels are drawn from it |
| [`sandbox.h`](../sandbox.h) | The same operations inside the audio thread |

A bowl holds 0–96 pieces. A new one starts with 41–51, or with 51–58 one time in five. At 1280 × 800, 46 pieces cover about 46% of the water and 58 cover 64%. They are drawn from weighted material populations. **New** takes another seed for material, size, grain and layout. **Magnets** gives each piece its own chance of being a magnet, 42% at the start, and a single ball can be set to flip or to hold one pole. **Ball size** scales every piece. **Thickness**, **Current** and **Floor** act on the water at once.

[Material profiles](../materials.h) couple each finish to relative mass, mobility, modal frequency, damping, contact brightness and restitution. Blackwood has heavier, darker knocks and lower mobility. Cocobolo, golden burl and redwood have different grain and voicing. Jade has a green rim glow, ivory-look resin has a bright clank, ceramic has longer modes, and obsidian is dark with a hard attack. Faceted glass uses colored interior polygons and a concise ring. The profiles are artistic coefficients. [African blackwood](https://www.wood-database.com/african-blackwood/) · [Cocobolo](https://www.wood-database.com/cocobolo/) · [Jensen et al., *A Practical Model for Subsurface Light Transport*](https://graphics.stanford.edu/~srm/publications/SG01-subsurf-abstract.html)

The fluid uses a bounded viscosity-dependent current and velocity damping. Floor relief maps shallow shelves and deeper channels to local drag. The picture reads the same height field: shelves are turquoise and channels fall to deep blue. **Colour** turns the hue of the water and its lamps. A painted ball keeps its own colour under them.

Magnetic pairs attract or repel according to their current polarity. Each magnet draws a strength and reach at startup. A pair shares the mean reach, and the two strengths multiply. Independent seeded clocks give each magnet a mixture of quick flips and longer holds. An approaching opposite pair loses bounce on impact and excites two short, damped modes, inspired by the reference's quick snaps and clustered contacts. The magnetic sound is synthesized. [Reference video](https://www.youtube.com/shorts/usk91NB-A4M?feature=share)

## Zoom

`bowlGiant(size)` takes 0 at the pool to 1 at the planet. The page sets the rest beside it.

| Part | At the pool | At the planet |
| --- | ---: | ---: |
| Pitch of every ball | 1 | 0.33 |
| Width of each resonance, the inverse of its ring | 1 | 0.32 |
| Pace of the 120 Hz steps | 1 | 0.62 |
| Water thickness | 1 | 1.5 |
| Pitch of the water bed | 1 | 0.5 |
| Drips | 1 | 0.25 |
| Surf | as set | 30 points more |

Two bowls of 40 pieces, stirred for ten seconds: level rises 1.3 to 2.1 dB, and the share of energy below 250 Hz goes from 0.44 to 0.72. At the pool every sample equals that of the kernel without a zoom.

## Reproduce the checks

Run [the simulations](../simulations/) with fixed seeds and pointer paths. The sparse-model comparison counts accepted pocket excitations. The repeated-circle test compares timing and energy envelopes within a continuing run. The fast-stir test isolates the interactive layer by subtracting a synchronized dry render and checks that it falls silent after switch-off. These are functional and listening checks of the instrument.

## Hand

| Part | Rule |
| --- | --- |
| Mass | Fourth root of the natural mass, times the piece's weight. Weight is 0.86 to 1.16 for two in three, 0.32 to 0.57 for one in six and 1.9 to 3.2 for one in six. |
| Spring | From the pointer to the grip. Frequency 42 / mass, between 17 and 62 rad/s, damping ratio 0.65. A held ball pushes with three times its mass. |
| Water | With a ball in hand the pointer stirs at 12%. |
| Aim | 1 for a held ball. Fades over a second once thrown. A hit hands 30% on. |
| Hit | Counts when the two were apart for 0.1 s. Pressing is silent. |
| Emphasis | Up to 1.75 times the force before cushioning and 1.55 times the edge. Falls with slip and with the number of recent aimed hits. Other knocks drop by up to 55% meanwhile. |
