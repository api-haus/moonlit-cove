# Moonlit Cove · 3D bowl

A single fixed light and a gently tilted perspective make the beads float on luminous water. Playback starts at night. Day is the brighter alternative. The original 2D bowl was removed once this one replaced it.

## Motion and sound
- [x] Locate the authoritative 120 Hz simulation, independent magnet flips, contacts and audio in `bowl.h`.
- [x] Expose wet film and heave without changing the five-float poses, forces, seeds or clocks.
- [x] Drive a surface PIC/FLIP solver one way from poses and strokes. Keep height variations small.
- [x] Compare motion, polarity changes and audio against the original kernel over identical input.
- [x] Verify stereo placement, early reflections, room decay and zero wet gain with isolated impulses.
- [x] Use the same camera for stereo projection, the visible bowl and picking.

## Picture and interaction
- [x] Start playback at night. If WebGL2 fails or its context is lost, keep the sound going over the cove, say so, and return when the context does.
- [x] Prepare the bowl while the cove is on screen and the sound plays, then show its first complete frame without a loading screen.
- [x] Add, remove and change any piece by hand while it plays, up to 96.
- [x] Fit a locked perspective to portrait and landscape. Unproject drag and stir input.
- [x] Light rotating material detail and a wet coat for all 11 finishes.
- [x] Render depth gradients, caustics, refraction, contact shadows, menisci and wakes.
- [x] Implement projected volumetric HRC with emission, absorption and directional light.
- [x] Reproject light into coloured reflections and responsive mist with occlusion.
- [x] Feed diffuse light reflected by each material back into the cascades. Test all four directions, the bounce and history reset at mobile light resolutions.
- [x] Inspect representative portrait and landscape renders, including motion.

## Performance and verification
- [x] Adapt resolution and update rates, handle reduced motion, pause, background and context loss.
- [x] Exercise 3D touch, resize, night and day, context loss and all existing browser checks.
- [x] Build and verify standalone and packaged releases. Document use and limitations.
- [x] Profile frame pacing under sustained movement and at rest. Identify test hardware.
- [ ] Verify sustained phone performance, thermal behaviour and power use on physical hardware.

## Evidence

The original Canvas bowl averaged 30 draws/s in a short desktop Chromium run at 390 × 844 CSS pixels, DPR 3, with 22 beads. This is a desktop baseline. At initial inspection the Mac had an M3 Pro and Xcode listed all paired mobile devices offline.

Compared CHECK builds from `0b6108c` and the snapshot extension over two 30-second runs (48 kHz, 22 beads, seed 82487, magnet chances 42% and 100%). At each 120 Hz tick, all five pose fields and all stereo samples matched byte for byte. All magnet polarities matched, including 49 and 153 flips respectively. The surface solver has no feedback path into the worklet.

## Stereo specification

Use the projected water-plane x coordinate for bead bodies, magnet snaps, impacts and local water. Nearer sources get up to 12% more direct level, farther sources send up to 32% more to the room. Early wall returns arrive at 3.2, 6.7 and 10.3 ms, with a quieter opposite-side return. Keep the late room diffuse. Room reverb at zero must silence all returns.

`test_spatial.mjs` measures the shared mixer and room at 44.1, 48 and 96 kHz. At 48 kHz the lateral probes gave a 7.7 dB direct channel difference, with early energy biased to the same side. This is a stereo speaker mix, without headphone-specific HRTFs.

## How the picture works

Night is the darker look, with blue light at the waterline, violet wood and a warm carved rim. Day uses the same single fixed lighting arrangement with brighter water. **Light** switches between them.

- [Camera and frame scheduling](../bowl-view.js) fit the current rectangular simulation to the viewport. The camera tilts 0.29 radians away from vertical. The pointer ray intersects spheres for picking and the water plane for stirring. The shared mixer uses the horizontal coordinate of this projection.
- [Forward shading](../bowl-shading.js) writes linear HDR colour at canvas resolution. Each piece carries a full orientation: it rolls with travel, rocks with the water slope and settles over 0.22 seconds. Grain, bores, facets and marks are cut from solid space, so rolling brings the far side into view.  Jade, ivory and glass march the lamp through their volume. Pieces are drawn from back to front as twelve-sided outlines. Balls and cut stones have programs of their own and take turns in layers.
- **Cut stones** share 13 pairs of facet directions. Each stone cuts every pair to its own depth. A clear diamond traces one ray and splits it into colours where it leaves. The other seven skins (cactus, watermelon tourmaline, amethyst, wulfenite, rhodochrosite, blue tear, bismuth) come from the Raycat quarry and are listed in [bead-art.js](../bead-art.js): a heart with facets of its own, a clear band and a rind, each with its own absorption. The depth of glass crossed sets the colour, and light scattered between the two surfaces comes back as milk. Bismuth is opaque, with square terraces under an oxide film. A piece's number picks its skin unless one is chosen.
- **Lagoon** ([shore-shading.js](../shore-shading.js)) surrounds the pool. Ground, stones and weed are laid out once for each window and seed, with their shadows. Tide, caustics, glitter and lace move over them; each frame refreshes a third of the window. Sand sparkles under sun and moon.
- **Wear** is one 512 × 512 single-channel height map ([textures/wear.avif](../textures/wear.avif), 63 KB): hair scratches, prints and wipes. Its slope bends normals, mirror images and lamp highlights, and its height dulls mirrors and scatters light, on balls, on each facet of a gem and on the rim. It arrives after the first frame. Until then nothing is worn.
- **Rim** is one piece of worn wood with low openings in its sides, traced once for each light. Tide, waves and drift pass through it.
- **Water** has a wave surface with exact slopes, a refracted view of a sand bed, and shadows, caustics and rainbows projected along the bent lamp rays. A pass at 36% of the resolution draws all that lies below the surface. A quarter-resolution pass marches six steps for shafts of shade and light. Subsurface light crosses thin crests as turquoise and falls to azure with distance.
- **Surface and foam** come from the fluid solver. A third-resolution pass turns its height into slopes and ripples round moving pieces. Reflections and glints have a stylised hard edge. Foam rides the flow and fades with a 1.1-second time constant.
- **Foam pattern** is baked once: films between bubbles of uneven size, bent by noise and gathered into rafts. Two patches of it cross-fade every 1.7 seconds. Each is turned and placed differently, so the 2.1-unit tile does not show.
- **Waterlines** are simulated at eight points round every piece. Water climbs the leading side, sloshes, and sinks. It leaves foam and a wet film that drains. Wood, jade and ivory have pores: dull pits when dry, glossy drops when wet.
- **Crowding** past 22 pieces grows the radii, and 76% cover is the most any bowl gets: more could not lie side by side. Pieces squeezed from both sides rise over their neighbours, up to 0.85 of their radius, and sink back when there is room. Bowls of 22 or fewer stay flat.
- **Per-piece data** lives in one 96 × 27 float texture, with eight nearest neighbours for shadows and mirror images. A depth-only pass skips water hidden behind pieces.
- **Cards** hold the soft part of each piece at 0.3 of its size on screen: mirror images, bounced light and the light inside clear stones. A third of the pieces are redrawn each frame. Mirrored neighbours are stored as a colour and a smooth field that crosses zero at their outline, and cut at canvas resolution, so their edges stay crisp. Grain, marks, waterlines, the lamp's reflection and the strands inside a marble are drawn at canvas resolution. The shapes of the marks are drawn once per piece.
- **Alternate frames** share the slow, soft work. One draws contact shadows, the water's mirror map and stars, the next the light inside the water. A light solve takes four frames and blends in.
- **Water mirror** is a map of the lit pieces at a sixth of the resolution. A tilted wave follows its mirrored ray into it, and shows an uneven sky where the ray misses. Flat water skips the lookup.
- **Marbles** hold broken strands of colour on a twisted sheet. The thickness each ray crosses is worked out exactly for six straight stretches, and red, green and blue part with depth.
- **Gems** are one crystal of thirteen facet pairs in eight materials: clear stone, six zoned glasses and bismuth. A zoned glass has a coloured shell, a clear band and a faceted heart that mirrors the lamp by itself.
- **Slimes** are solids of revolution whose squared width is a cubic in height, so a ray's way in, and once bent its way out, need no marching. Colour deepens with the jelly crossed. A lamp inside glows through it, the key lamp gathers into a crescent on the far side, and their colour enters the light cascades. Five beads hang on springs in each: they lag when it moves, slosh and settle. Glitter lies on two sheets through the body that swirl slowly, one flake to a cell of a tile baked at the start. Each flake rocks and flashes when it turns either light to the eye. In space a little frost creeps in from the outline.
- **Soap** is a rounded box found by stepping to it, with a crest pressed into both faces.
- **Suds** are a depth kept by [their own solver](../suds.js) on a floor that is flat but for the rim, over pool, rim and open water. A bar feeds it, the flow carries it, stirring whips it. What is steeper than it can hold slides to all eight cells round it. Foam that rises past the rim goes over it, drifts out with a slow current and dissolves, by a third every six seconds. Puffs on billows are laid over the depth at twice the grid. Every other frame, at a third of the canvas, each eye ray falls through that relief in up to 11 steps to the first foam it meets, and finds its light, shade and the height of the piece in front. At full size a baked tile of small bubbles on large ones breaks up the surface and its edges. It is laid on from the side where the foam is steep. Without soap none of this runs.
- **Stain** in [`bath.js`](../bath.js) is one field of colour times amount, 384 by 240 over 2.5 times the bowl each way, stepped with the water. The flow of the pool carries it. By the rim it runs out on every side, and the tide takes it on. Strong colour spreads fast and thin colour slowly, and all of it halves in 14 seconds, past the rim in 32.
  - **Sources**: a bath bomb always, a repainted piece for 14 seconds, and one painted newcomer in six for 6 to 16. Each lays a ragged ring of streaks, one per ink of its layers and flag.
  - **Seen in**: the bed of the pool, the lagoon, the suds and the light cascades, through `stained`. Without colour in the water `bath` is 0 and none of it runs. On the Deck it costs about .04 ms.
- **Bath bombs** are powder pressed in two halves: a band where they meet, crumbs of salt, a soaked foot and fizz along the waterline. They feed the suds 1.3 times as fast as a bar of soap, and foam near one stands almost three times as steep (`holds`), so it towers up to 1.2 radii with the bomb on top. The dye goes on up there.
- **Tools** in [`rays.js`](../rays.js). `ray` holds the place, the strength and which of the eleven it is. Its colour feeds the light cascades as a sixth drifting light. The dryer and the vacuum thin the suds, and the vacuum takes up stain. With no tool held none of it runs.

  | Part | What it is |
  | --- | --- |
  | `jets` | A ribbon of 36 parts from below the picture to the pointer. One look each, and its end frays |
  | `spatter` | Up to 130 bits where it lands: crystals, motes, goo, drops, embers |
  | `puff`, `plumes` | A grid of colour carried by the air of the fire, torn finer as it is drawn. `rayWinds` says how each tool moves that air |

- **Sprinkles** in [`sprinkles.js`](../sprinkles.js): up to 512 rods, moved by the page, one draw.

  | State | What happens | Ends |
  | --- | --- | --- |
  | Falling | Drops from above the pointer, bounces once off what is hard, slides off what is steep | On a piece or the water |
  | Lying | Turns with the piece. Sinks into the living, clear of their faces, and melts on things | After 3.5–10 s. The living grow by 0.15% each |
  | Floating | Goes with the flow, pushed aside by pieces, and gives its colour to the bath (`leach`) | After 5–11 s |

- **Fire** in [`burning.js`](../burning.js), with its rules in [`fire.js`](../fire.js):

  | Step | What it holds | When it runs |
  | --- | --- | --- |
  | Row 32 of the pieces | Where the fire began, how far round it is, how much is eaten, how hot. Below zero eaten: only glows | Each frame |
  | `charred`, in `stored` | Scorch, coal with glowing cracks, ash, holes, the core. Three-sided grain, so nothing is drawn out | Burnt pieces only |
  | `stoke`, `fuel` | A grid of heat, smoke and speed that carries itself, on the room of the birds' fire. Heat rises and pushes outwards; water turns it to steam | While something burns, and 6 s after |
  | `fires` | The grid, torn finer by climbing grain, smoke, sparks | The same |

  The light cascades and the clouds read the same grid. The living get a speed thirty times a second through `beadDash` in [`sandbox.h`](../sandbox.h): away from every flame, along the rim when pinned, over it after 0.45 s, back once nothing burns.
- **Large bubbles**, up to 14, swell in the foam and press it down to a thin raft. Some burst and some let go and drift off. Each mirrors the sky on both its faces, tinted by the interference of light in its draining film.
- **Glow and Nightlight** share one program. Glow plastic is star stickers, a cratered moon or an urchin shell, and takes up light by day and gives it back in the dark. Both feed the light cascades. Five lights drift over the pool once it is dark, and are sources in the solver like any lamp.
- **Hats** are traced in the space of the slime below, right after each run of slimes, within a ball that just holds them. About half the top hats are taller. In the height map a hat stands clear of all clouds and foam, and so does a slime's face.
- **Hair** in [`hair-shading.js`](../hair-shading.js) is one distance field in the slime's space, melted into its head and stepped 40 times, with a milky interior by the depth of slime behind each point. Seven cuts. One in eight bare heads has one.
- **Frost** on a slime creeps in from its outline in space and covers it in ferns, all but the face, after two minutes there. It thaws in ten seconds.
- **Faces** look out through whatever is stuck on: `faced` clears the paper there. What a slime or fluff is dealt never lies on its face, and no pattern is glued on it.
- **Flyers** in [`flyby.js`](../flyby.js) are a snowflake, raindrop, leaf, bird, plane, saucer and satellite: distance-field solids stepped in 34 steps, with their own shade, shadow and height for the light. One is aloft at a time, now and then two, 9–22 s apart. Each is there for a band of zoom only. They strike pieces, push them and bounce off. A slime takes one in: it is drawn into a small atlas that the slime's shader reads through its bent ray, and crumbles by a frame-varying dither averaged over four frames.
- **Sleepers** are two slimes in five. The kernel keeps their breath (`nap`), so eyes, body, nose bubble and sound keep step, and the sound goes on with the picture off. It is a sleepy bird's murmur: a few short round notes, slower and lower with size and zoom, like a dove far out. No note is held for 0.7 s. No slime's pitch climbs or sinks by more than a semitone: a gliding note is a siren. `test_spatial.mjs` checks it. `jelly.w` below zero is the bubble's radius. A hand or a hard knock wakes one for 9 s.
- **Outlines in the clouds**: `stand` holds, at a third of the canvas, how far each spot lies inside the outline of a slime, hat, hair or flyer. Clouds run on under that outline, and `finish` cuts them there at full size.
- **Pace** falls evenly from 1 close up to .55 in space, in the picture (`slowness`) and in the bowl (`bowlGiant`) alike. Zooming, melting, freezing and snowfall settling keep real time.
- **Gifts** are a box and a wider lid found by stepping, within the block that holds them. Width, depth and height come from the piece's number. The bow swings on a spring.
- **Ornaments** are spheres silvered inside: crazed, ribbed, grape, pressed star and banded. They mirror the sky above and the water's mirror map below.
- **Snow** on rim, beach and hills is laid with the ground, level places first, so it costs nothing per frame. It deepens with each sweep of the shadows. Row 26 of the piece table holds how much lies on each piece: it gathers while the piece is calm. Row 28 holds about which spot of its own, so snow turns with a piece and dissolves where it dips into the water. Up to 600 flakes are placed from their number and the clock alone.
- **Ice** at the edges is part of the ground plan: plates split by the nearest of scattered points. Frost is painted on the lagoon's kept picture, a third at a time. Up to 18 shards drift, a third of them in the bowl, where pieces push them.
- **Liveries** are `schemes` in [`bead-art.js`](../bead-art.js): stripes, and for some flags chevrons, a ring or a wedge, drawn once into one picture by `flagSheet`. `schemeOf` and `wayOf` choose by the piece's own number, or take what was chosen. Row 29 holds both. `worn2` gives the colour at a spot of the piece's own block, one lookup, and each material takes it as its pigment: jelly and glass all through, drinks in layers, hair by the root. `thrown` gives the same colour towards any way in the room, so each stripe lights the water, the mist and its neighbours in its own colour, in the light field as in mirrors.
- **Layers** in [`stencils.js`](../stencils.js): up to sixteen a piece, two texels each in the `layers` texture, uploaded only when a piece changes. `layered` in [`bowl-shading.js`](../bowl-shading.js) blends them in the piece's own space: patterns are solid functions, emblems come from one sheet drawn at start. `zone` tells body, hair, hat, ribbon, cap, stalk, cup and ears apart. A sticker is lit as paper in `stored`, over whatever the material did.
- **Mixing** ([`mixing.js`](../mixing.js)). A piece keeps its shape and wears the surface of any other kind: `mix` = {kind, stone, ink, much}. `remade` lights each spot anew in `stored`, the last step of every kind, so 26 shapes take 26 surfaces from one function, and costs nothing where nothing is mixed in. `outward1` is the way the surface looks where that is no ball. Where it lies is up to its merge. Jelly and drink let what is under them through, fur keeps its tufts, faces stay clear. `leading` picks who goes on in a merge: the living, then what once lived, then the larger. One newcomer in 6 to 20, by the day, comes mixed.
- **Ascension** ([`ascend.js`](../ascend.js)). After 2.5 s at the far end each bird that is not loved has a chance of 0.6, and one of them goes. Not with reduced motion.
  1. CUT-IN, 3.6 s: `portray` draws the bird alone, large. `cutin` lays it in a band over everything, clouds too. Lines and words are on a page layer above.
  2. DUST, from 5 to 13 s: `dust2` eats the solid from the feet up. 20,000 grains leave from one picture of it, each when its spot goes, along the way the bird rose.
  3. AFTER: about one grain in thirty stays. Each bird that has gone adds 120 faint grains to the far sky, kept in the browser for up to 40 birds.
- **Giants** ([`gadgets.js`](../gadgets.js), [`bowl.h`](../bowl.h)). `outgrow` splits growth past 0.48 between the way out and the piece: the view widens as far as it can, and the piece takes the rest, up to `spanR`.

  | Part | Rule |
  | --- | --- |
  | Radius in the kernel | Up to 76% of the pond covered, see `crowding` |
  | Walls | `berth`: 0.98 the short way, r² / 0.98 the long way |
  | Small pieces | `high`: they go in under the curve of a giant |
  | Picture | Row 33 of the piece presses it flat. `pulled` applies it in every pass that draws a piece, its height or its contact |

- **Merging** ([`merging.js`](../merging.js)). What moves is where each spot came from, not its colour, so any surface flows and stays sharp.
  1. IMPACT: the piece that stays as seen, on one equal-area disc. Its rim is one spot at the back, so nothing moves there. The smaller is a cap on the ball, at the side it came from.
  2. FLUID: `createBowlFlow`, the solver of the pool, 40 cells across, struck by three jets. 150 steps, shown in 2.5 s. Thick as chocolate: each step spreads the picture by a texel, so strands stay fat.
  3. TRANSPORT: `carried` and `eddies`, shared with the dye of the bath, move a 128-texel tile of `mingle`.
  4. OUTCOME: the one taken in leaves a patch. Its share of the surface is its share of the stuff (`much`, `discOf`), and it is never less wide than the ball was: equal sizes give a half each. Two of about a size, 30–70%, may also mix both colours into one (`blended`), in the stuff of either. One in fourteen of those is stirred into a swirl. Who wears a flag or stickers keeps to patches, so they stay in sight. A body with patches never takes a bare colour, which would not show: it takes a coat. There is no last merge: of more than four patches those of which least is in sight shrink away in 0.55 s (`thinned`), and `tidied` lets go of them and of what lies under a finished coat. Coats and flags do not shrink.
  5. UNION: `unions` holds one entry for each body on its way in, any number at once, and into one that is itself on its way. Thirty times a second `flow` moves a part of each into who takes it, so their sum never changes. The larger, the longer it takes. When a taker is itself used up, what was running into it goes on into the next. The view draws each one only ever nearer, right under its taker, from where it was last drawn. Pulls from several sides add up in row 33, and rings run from each spot of contact. Ears come out and go in by row 34.
  6. SURFACE: the last tile stays. `mingled` walks back through up to eight merges, withering ones included, each with a fluid of its own. The disc of a newcomer swells in over 0.8 s from the spot of contact, and what was there is mostly pushed out of its way (`back1`), so a merge during a merge is one more place of injection. It tells `remade` which kind, its colour and its own spot. That lights the material anew, rounds its edge by the distance to it, and shades what lies under. `since` does it for layers and flags. Each sticker and pattern keeps the number it was laid out by (`own`), so those already there stay put when others come.
  7. STORE: `way`, `came`, `seed`, `under` and `within` in the mix. The same numbers give the same fluid, so a saved bowl runs it again, 24 steps a frame.
- **Sweets** ([`sweets.js`](../sweets.js)) are stuffs, not kinds: `mix.kind` = 64 + row, so any shape takes them, and a plain one is an ivory ball all over in it. `poured` sets how far the coat has run down, `piled` its height, and the slope of that lights the folds, the scoop marks and the lip of the coat. `bits1` sets chips into cells on the ball.
- **Fur on what is no fluff** is the coat of [`fluff-shading.js`](../fluff-shading.js) grown on a slime or a ball: `pelted`, drawn after the piece itself, only for layers that hold such a piece. `furry` tells where hair grows, `bare1` keeps a slime's face free. A slime also takes the ears: `listen1`.
- **Outlines** in foam, mist and clouds come from `stand`, a small picture of how high things reach. Balls and soap bars have a formula, slimes and hats draw their own, and every other shape is drawn by its own shader with `asked` = 2, so foam meets it where it is seen. The height falls away within a texel or two, never by the size of the piece. What stands upright sits in the water: `contact` lays a ring about it, `immersed` finds the line on its own axes, and `drowned`, the same as on balls, draws the lip and tints what is below, which fades into the pool.
- **Where a sticker lands** is asked of the picture. `answer` in [`bowl-view.js`](../bowl-view.js) draws the pieces once more, 9 × 9 pixels about the pointer, with `asked` set: `shown` then writes the spot on the piece's own ball, its part and its number instead of light. A fence tells when to read it, so no frame waits. It runs only while a sticker is carried.
- **Tides** in [`tides.js`](../tides.js): slow noise by name and day weighs every choice from 0.35 to 3.5. A piece keeps its `day`, so it never changes. [`characters.js`](../characters.js) builds persons from the same draws.
- **Occasions** in [`occasions.js`](../occasions.js) are one row a day: when, how long, how strong, and what it calls for. `occasionsOn` gives what is on with its strength. `scaleOf` in [`tides.js`](../tides.js) adds that to the weights of the tides, with at most half the sum. `almanac` passes it on, so `guise` brings its things and `scenery` its lights.
  - **Dates**: fixed days, the nth weekday of a month, days from either Easter, or a list up to 2032 for those that follow the moon. Lists that end earlier: Loy Krathong and Dark Sky Week in 2028, Astronomy Day in 2031.
  - **New stickers and flags** go to the end of their lists, as what people saved holds their numbers.
- **Seasons** live in [`seasons.js`](../seasons.js). `almanac` gives each feast a weight from 0 to 1 for a date, `scenery` turns the weights into snow, leaves, mist, fence, sparks and lamp colours, and `guise` says what a dealt piece becomes. Its own number decides, so pieces turn one by one. A piece changed by hand keeps its shape.
- **The year** in [`calendar.js`](../calendar.js) reads `feasts` from [`seasons.js`](../seasons.js), with a `day` to count to, and `days/COUNTRY.json`. [`days.py`](../days.py) fetches those once a year, now to 2029, with the country of every time zone. Easter follows the country's own list. Feasts, occasions and holidays share one list and one size; the seasons are tints behind them. The first minute of a feast sets `burst`, for fireworks.
- **Fluff** in [`fluff-shading.js`](../fluff-shading.js) has five skins in `pelts` and `fluffs`: one cushion, with ears or without, and a slime's face painted on a plate of felt. The eye ray takes up to 22 steps through a coat over a simple body, fewer for a small one. Each step follows the bent, tufted hair back to its root and reads one mip-mapped picture, `pelt`, filtered along the step, so hairs neither shimmer nor show the steps. What the steps meet is averaged and lit once: the lamp through the coat above and beside, pieces overhead, and the cascade's light at the surface and past the edge. No history is kept: the site has no TAA. In the radiance field the cover has a wide soft edge, and starfluff is a lamp.
- **Birds** in [`bird.js`](../bird.js), kind 26. `birdPose` steps a pose on springs, one act after another, and fills rows 18–25 of the piece; `posed` reads it for every shader. Size is `full` × `birdSize` of the zoom, set by `raise`, outside undo. **Fire**: `blaze`, a colour on the grid of the clouds, up to four birds. `kindle` carries it with the cloud's flow in space and the water's elsewhere, and feeds it from outline (`figure`), eyes and beams in one pass; `medium`, `vapors` and `flames` read it. Beams, bolts and the ring are too thin for the grid and are drawn in `flames`. One new bowl in fifteen has a bird. **Grown**, it is a stepped solid, `titans`; the duckling stays flat layers, `birds1`, and they cross over at 0.2–0.34. Joints have soft ends (`birdLimits`), arms are two bones that stretch and slide over belly and head (`armOf`), both blades of the beak lie on the skin round one mouth (`headOf`), ears hinge at the head, grow a step with each `beckon` and are gone otherwise. A full bowl of 96 grown birds costs 2.6 ms on an RTX workstation, one about 0.03 ms.
- **Its hair moves** on two springs in `bowl-view.js`, the tips behind the middle, by place and by turn. It trails, whips over and settles, ears too, and is pressed down on the side that leads. A knock raises it. From zoom 15.5 it loses its weight: slacker springs, no combing, ears up, and a slow drift.
- **Upright pieces** in [`festive-shading.js`](../festive-shading.js) are pumpkins, eggs, tombstones, moai, leaf lanterns, drinks and specimens. Each is a distance field stepped inside its ball, stands up from the water, swings back from a push, and takes light from the side it faces. A pumpkin's candle shines through its flesh by the thickness left, leans in a draught and recovers.
- **Blocks of ice** are drawn over the piece they hold, right after its run. Row 26 of the piece table holds how much ice is left, below zero. The piece's number picks one of six colours, how broken the block is, and whether it is clear, bubbly, crackled or cloudy. One in seven has a clump of white ice on a corner. In the light field each block absorbs part of the light that passes and scatters some back in its colour. Cloudy ice absorbs 2.5 times as much. The field carries one transmission value per cell, so the tint is in the scattered light only.
- **Fence** is one strip of 132 panels round the rim. **Fireworks** are five shells of 64 sparks placed from the clock, and light the water as the drifting lights do.
- **Fairy lights** need no list. `along` in [`shore-shading.js`](../shore-shading.js) gives the nearest lamp, to draw it and to feed the light cascades.
- **Moon and sun** go round in seven minutes, and `heavens` in [`bowl-view.js`](../bowl-view.js) sets their place, colour and the share of the open sky's light. Shadows on shore and rim are cast again a strip at a time, a round of the window every seven seconds. The less sky there is, the further the lamps reach.
- **Mist** is five sheets at five heights, drawn at a sixth of the canvas, every other frame. Each sheet reads the solved light, softer the higher it lies. The star pass folds it in, so **Finish** reads one texture for both.
- **[Air](../air.js)** lies under those sheets, over the pool only, and thins by a fixed scale height, so at every zoom feet are drowned and heads stand clear. Heights come from the map the suds use. Light is thrown to the eye by [the fit of Jendersie and d'Eon](https://research.nvidia.com/labs/rtr/approximate-mie/) to Mie scattering in water drops: 20 micrometres near by, 5 from the sky, then partly the blue of clear air.
- **[Vapor](../vapor.js)** runs past zoom 13.5: velocity, depth and spin on a grid 352 cells long, two short steps a frame at half of real time. Three banks well up, a draught carries each over the rim, eddies curl it, pieces part it, and outside it rushes away, falls down the picture and comes apart into wisps. It is seen as clouds through seven levels at a third of the resolution: lumps on broad billows, a lifted dark base, shade from the side of the lamp, and a shadow on what lies below.
- **Gloom** (in [air.js](../air.js)) comes in between zoom 5 and 11, at a sixth of the resolution, every other frame. Each piece is a ball drawn over all it may darken, at the height the map gives. One channel keeps the least light any ball lets through from sun or moon, held low, with a penumbra that widens on the way. The other multiplies up the sky each ball hides, most at its foot. Clouds and vapor read it.
- **The way out** ([`way.js`](../way.js)) is the zoom as a slider that ends where one has been.

| Input | Goes |
| --- | --- |
| Wheel notch | 4 of 210 |
| Two fingers, twice as wide | 60 |
| Key | 5 |
| Slider | Anywhere up to the edge of what is known |

  Nothing is stored up: the picture follows with a time constant of .07 s and stops with the hand. How far one has been is kept in local storage and in IndexedDB. The greater one counts, and putting everything back leaves it.
- **Pixels** follow the GPU clock (`createMeter`): 1.1 million to begin with, then as many as fit in 2.2 ms, or 5 ms on High, up to the size of the screen. A browser that does not share the clock stays at 1.1 million. The canvas has the pixels of the screen, up to four for each of the scene.
- **Edges**: `smooth` follows each stair to its ends and moves the colour across by as much as the edge lies there. `enlarge` then fits a smaller scene to the canvas with twelve texels under a cubic kernel turned along the edge. Neither looks at earlier frames, so nothing ghosts.

| 3510 × 2053 on an RTX 5080, 50 pieces, zoom 17 | GPU per frame |
| --- | --- |
| Before: 1371 × 802, stretched by the browser | 0.24 ms |
| 1371 × 802, smoothed and enlarged | 0.34 ms |
| 3510 × 2053, smoothed | 0.80 ms |

On the Deck at 1280 × 800 smoothing takes 0.18 ms, and the whole frame went from 2.44–2.56 to 2.54–2.55 ms.

- **Resizing** keeps the light solver, the light, the water with its foam, and every piece in its place, stretched to the new shape. Only targets whose size changed are made again. A change of detail does the same.
- **Pieces past the rim** are moved by `roam` in [the kernel](../bowl.h). A piece goes over when it hits the edge faster than 1.2 bowl radii a second while thrown, shaken or stirred hard, or when it is held past the rim. It rolls over the top, then drifts outwards on the water. From 17 to 19 doublings the water gives way to space, where nothing slows it. At 1.5 times the half width or height, plus its diameter, the audio thread drops it and the page records one Undo step. **Stray** draws shade, foam and lamp glow round such pieces, only while there are any.
- **Zoom** counts how often the width of the picture has doubled: 0 is 3 metres, 21 a planet. Pieces and rim never move. [Terrain and Nation](../shore-shading.js) lay out the ground in place of **Land** and **Strand**, only while the zoom moves: the ground in one frame, its light in the next. **Land** is kept and blends over in the first 1.2. What lies where is fixed in the world and made at the scale of how far out it lies (`reach`), so a zoom step never reshapes it: land draws together and goes under the rim, larger shapes come in from the edges. Boulders, parasols, palms, huts and towns each have a size in metres and show while they span a readable number of pixels. The rim turns from wood to reef, wooded hills and a snowy range.
- **The camera** draws back .16 once the picture widens (`restingPull`) and up to .12 more while the zoom moves: .12 s going out, .18 s settling. The ground is laid at half size while it moves, sharp when it slows, and once more when the camera rests. In between, `ashore` finds the laid ground under the camera of the moment, so settling lays nothing.
- **Tall ground** is a height map seen along the eye: Nation steps down through Terrain (`steep`, up to 40 steps and 6 halvings) and takes what it meets first. Heights lean 3 times as far as the pool's perspective, always away from the pool. `hang` hollows walls out under their tops. The Lagoon lights a wall from the nearest part of the pool.

  | Zoom | Ground |
  |---|---|
  | 2.4–4.2 | Skate park, true size: pool, quarter pipe, steps, ledges, rail, lamps |
  | 3.7–8.5 | Roof of a skyscraper: the deck grows out from the rim, then its edge comes in |
  | 4.3–10.5 | City below: streets, squares, towers, a ring road on pillars |
  | 8.2–11 | One cliff with overhangs, on one side |
  | 9–11.8 | Fields |
  | 11.2–14 | One long coast, one mountain wall |
  | 13.4–17.9 | Open sea, tall waves |

  The city is drawn as from 330 metres per half pool further off (`fallen1`), and its heights are flattened to match, so it holds still under the roof and grows true as the eye climbs.

  Everything else is flat land and water. `walls` holds one height for each doubling: few are not zero. The seed of a bowl picks the sides.
- **Waves** (`rolling`) are three doublings of narrow-crested waves kept by their true size, followed along the eye in three steps, for the Lagoon only.
- **Costs** on the Deck with 33 pieces: 2.68 ms in the lagoon at rest and 2.62 before this ground, 2.25 on the roof, 4.76 while the zoom moves between 4 and 8 and 6.18 before. Ground under a roof or a street is not worked out.
- **Far water** fades from the bed to the deep between 1.5 and 5. Past 5 the bed, its shafts of light and the mist are not drawn. **Clouds** start at 6: two sheets at a third of the resolution, every other frame, folded in by a **Finish** of its own. Pieces that stand higher rise out of them, by the height map the suds use. **Boats** keep their true length and steer round the pieces. Past 17 the horizon closes in on the rim, with stars beyond it. These programs are compiled after the first picture.
- **Fluorescent marks** are chosen by the bowl seed: seven sites per piece, seven shapes, five dyes. About one marked piece in four has them cut in instead: a faceted wall that glows from its foot, down to a floor that keeps the skin. The gel has thickness and slope. A key lamp and a circling tube light it through a moving film of water, and its glow feeds the cascades. By day the marks are nearly plain paint.
- [Frame](../bowl-frame.js) turns the scene into the picture. **Glisten and star** draw diagonal rainbow crosses from what exceeds the display range. **Finish** applies the grade, a hue-preserving highlight roll-off, sRGB encoding and half a step of noise. Output is SDR. There is no temporal pass: it left ghosts behind moving pieces.
- **Start**: [`bowl-gl.js`](../bowl-gl.js) builds the programs somebody asks for, from the title page on. A fence tells when the driver is done, so nothing blocks the page. What a frame lacks is skipped and goes first, and the first picture waits until nothing lacks. See [Arriving without a loading screen](#arriving-without-a-loading-screen). Tray pictures are one file, made by [`faces.py`](../faces.py).
- **Waves** count every rate per thirtieth of a second, so they run the same at any step and in slowed time. The waves run on ticks of one length, 0.4 of a cell, and the picture glides between them: ticks that changed length with the frames fed waves one cell long until they covered the water. A moving piece presses the water along its whole path.
- **Lean**: soap, gifts, fluff and upright pieces follow a slow average of the water's slope, held in `lean`. Ripples do not rock them.
- [Surface flow](../flip.js) uses particles and a staggered grid, seven pressure iterations, 91% FLIP velocity transfer and a damped height field. The renderer combines the surface and acoustic heave, bounded to 0.025 bowl radii of vertical displacement. Motion and sound continue at their original cadence when visual quality changes.
- [Projected HRC](../radiance.js) packs four directional fields into a half-float atlas. It extends dyadic rays, then merges angular cones, drawing only the part of each quadrant in view, shore included. It solves in linear light. The rim and the pieces let part of the light through. A moving piece is placed ahead by the age its light will have when shown, about 100 ms. Sources are never narrower than the grid can carry and every lookup is a cubic B-spline, so light follows a bead without stepping between texels. The transport domain is a water-plane cross-section. It cannot resolve stacked, off-plane occluders or mirror images. See [Freeman, Sannikov and Margel](https://arxiv.org/abs/2505.02041) and [Yaazarai's volumetric HRC](https://github.com/Yaazarai/Volumetric-HRC).
- **Diffuse bounce** uses the previous light update. Each bead samples the flow-adjusted irradiance just outside its surface, tints it with its material colour and returns a bounded fraction to the next solve. A cold start or long gap clears this contribution. Extinction scales with cell length so a bead stays similarly opaque as resolution changes.
- **Lighting budget** ranges from 64 × 64 at 30 Hz to 256 × 256 at 60 Hz, touched or not. The default tier solves 128 × 128 on every displayed frame.
- The [stereo mixer](../spatial.h) applies perspective only to the listening mix. The app sends one snapshot per worklet update and interpolates poses on the display clock.

- **Paint, marks and size** belong to the piece, by number. What the view remembers, such as roll and wetness, follows the piece when others come and go. The pictures in the tray are taken from this renderer.

## Reproduce

Use the [build setup](build.md) and the Python environment for the browser tests.

```sh
npm run build
CHECK_OUT=.scratch/3d-current KERNEL_ONLY=1 bash build.sh
node test_spatial.mjs
node test_places.mjs
node test_bird.mjs
node test_tape.mjs
node test_loud.mjs
node test_seasons.mjs
python test_radiance.py
python test_switch.py
python test_lagoon.py 'Moonlit Cove.html'
python test_lagoon.py dist/index.html --profile
```

The profile uses headless Chromium with a 390 × 844 CSS viewport at DPR 3, 22 beads and a scripted stir. On macOS the test requests ANGLE Metal. It records JavaScript draw submissions and pose arrival times. Hardware presentation timing and power require device instrumentation.

## Results on the Steam Deck

`bench_bowl.py` draws a fixed path of poses, clock and strokes, so two source trees can be compared. `deck_bench.sh` runs it in headless Chrome 154 on the Deck at 1280 × 800, Adaptive tier, 22 beads except where stated. Per-pass GPU timers on 200 to 300 frames, one run per tree. JavaScript is the range of medians over three runs. The GPU clock was left to the Deck.

| Renderer | GPU ms per frame, lower is better | JavaScript ms per frame, lower is better | Paced Hz | Late frames |
| --- | ---: | ---: | ---: | ---: |
| Before, light at 15 Hz, no antialiasing | 1.21 | 2.1–3.0 | 60.0 | 0 |
| HDR, light every frame, temporal resolve (removed) | 2.91 | 1.3–2.0 | 60.0 | 0 |
| Rolling pieces, water volume, wave surface, fluorescent marks | 4.37 | 1.3–1.5 | 60.0 | 0 |
| 64 pieces, foam, waterlines, stacking | 6.50 | 2.0 | 60.0 | 0 |
| 96 pieces, the most the sandbox allows | 7.18 | 2.3–2.4 | 60.0 | 0 |

With the GPU clock held at 1.6 GHz by untimed filler work and one timer round the whole frame, 96 pieces at night:

| Renderer | Whole frame, median GPU ms | 95th percentile GPU ms | Pieces, GPU ms | Water, GPU ms |
| --- | ---: | ---: | ---: | ---: |
| Every piece shaded in full | 6.09 | 6.15 | 3.53 | 0.92 |
| Cards, stored marks, alternate frames | 1.90 | 1.98 | 0.72 | 0.21 |

58 pieces take 1.82 ms and 22 take 1.4 ms. The later foam pattern brings 96 pieces to 1.94 ms, and to 1.98 ms with foam all over the water. Crisp mirror images, marble strands and the three-frame light solve leave it at 1.95 ms at night and 1.94 ms by day. The lagoon, the carved rim and eight kinds of cut stone, nine of them in the bowl, bring it to 1.96 ms at night and 1.95 ms by day. Wear on every surface, four ball programs and an opaque lagoon leave it at 1.98 ms at night and 1.97 ms by day. Slimes full of glitter, carved marks and mist bring it to 1.97 ms by night and by day. The first of three runs has a 95th percentile up to 2.7 ms while the clock settles, and is left out of that column. Late frames count intervals over 25 ms in 12 seconds of paced drawing. The fluid step returns the same surface as its earlier version over 400 steps. Pieces and sky mirrored in the waves, paid for by the four-frame light solve, measure 1.97–2.01 ms at night against 1.98–2.00 ms without them in the same session. With the moving moon, drifting lights, glow plastic and nightlights it is 2.00–2.01 ms by night and by day, against 1.97–2.03 ms before them. Light solved over all that is in view takes 1.98–1.99 ms at night, against 1.99–2.01 ms before it in the same session. Zoomed out and at rest, 96 pieces at night take 1.86–2.04 ms between 2 and 21 doublings, against 1.97–2.01 ms at the pool. While the zoom moves a frame takes 3.7–7.2 ms, as the ground is laid out again. Foam over the whole pool, past the rim and full of large bubbles takes 2.35 ms. Hats, gifts, ornaments, snow, ice and fairy lights bring 96 pieces to 2.23–2.26 ms at night and 2.22–2.24 ms by day, over the 2 ms goal; snow and fairy lights are 0.1 ms of that. While the zoom moves a frame then takes 7.6–7.8 ms.

With seasons and blocks of ice, 96 pieces at night exceed the 2 ms goal:

| Season | Whole frame, median GPU ms |
| --- | ---: |
| None | 2.31 |
| Christmas | 2.55–2.60 |
| Halloween | 2.71–2.73 |

```sh
processqueue deck:1 bash deck_bench.sh profile
processqueue deck:1 bash deck_bench.sh pace --src ../older-checkout
```

## Results on the M3 Pro before the HDR renderer

The packaged build ran in Chromium with ANGLE Metal. The active test held a stroke for 30 seconds on Adaptive and 10 seconds each on Battery saver and High detail. The rest measurement ran for seven seconds after the idle transition.

| Mode | Draws per second | 95th percentile interval | Active tier |
| --- | ---: | ---: | ---: |
| Adaptive | 60.0 | 18.6 ms | 2 |
| Battery saver | 30.0 | 35.4 ms | 1 |
| High detail | 60.0 | 22.1 ms | 3 |
| High detail at rest, when it still slowed down | 24.0 | 54.5 ms | 3 |

- Pose snapshots averaged 28.7–28.8 Hz across active profiles. A separate 30-second switch test preserved 153 magnet flips, contact count and the five pose fields at each physics tick.
- Injecting 42 ms display intervals stepped the adaptive backing store from 652 × 1411 to 500 × 1081 and then 378 × 819. Forcing WebGL2 unavailable selected the painted view and kept audio playing.
- The directional light test gave red-channel values of 1, 34 and 92 behind an opaque, partially transmitting and clear obstacle respectively. The vertical probes detected the emitter from above and below. A blue bead raised the blue channel on its shadowed side by 11.5–12.4 levels out of 255 across the 64, 128 and 256 grids. Resetting the light history restored the original readings.
- Inspected the two lighting setups in portrait and landscape, including the moving beads during a stroke and their settling motion. Seeds 82487 and 8821 with 22 pieces covered all 11 finishes.
- Touch tests in both builds verified picking after the controls dimmed, dragging and releasing, surface disturbance, resize, view switching, reduced motion, pause, background suspension, restoration and WebGL context loss.
- The standalone and minified builds passed `test_lagoon.py` on Chromium. All existing browser checks passed, including both shoreline resize paths, playback and activation, touch, background audio and offline recovery. Desktop WebKit 27.2 rendered the packaged scene under a mobile viewport, resized it and switched to the painted view.
- The headless `compare`, `water-test`, `stir-test`, `room-test` and `materials-test` runs passed. The stereo and HRC probes passed separately.

## Arriving without a loading screen

A shader costs time twice: the driver builds it, and finishes it the first time it draws, once for each kind of target and blending. So only shaders that somebody asks for are built, and each draws a single pixel in every state it will be used in before it is needed.

| Pace | When | What |
| --- | --- | --- |
| `gentle` | title page | one program at a time, resting as long as each one took: SCENE, then the pieces of the saved bowl or the likeliest of this season, then the rest |
| `full` | after **Play** | three programs at a time, only what the real bowl lacks; wrong guesses are dropped. Six drops fill up |
| `seen` | bowl shows | one leftover step every 300 ms |
| `still` | resting | only what a piece asks for |

The bowl shows after four frames in time, or 2.5 s.

Each piece shader has three builds. A piece takes the least one that can draw it:

| Build | Leaves out | For |
| --- | --- | --- |
| `PLAIN` + `BARE` | layers, mixing, burning | a piece as it comes |
| `PLAIN` | mixing, burning | stickers and flags |
| whole | nothing | merged or burnt pieces |

A piece whose shader is not ready is drawn as a PEARL in its own colour and melts into its real look over 600 ms.

On a MacBook with an empty cache, before and after:

| Measure | Before | After |
| --- | --- | --- |
| Title page, processor time in the graphics driver | 29.4 s | 9.4 s |
| Title page, most cores busy at once | 6.3 | 0.9 |
| Title page, time lost in a page beside it | 10.0 s | 1.4 s |
| **Play** at once, time lost in a page beside it | 4.2 s | 1.9 s |
| **Play** at once, until the bowl shows | 6.4 s | 4.9 s |
| Longest frame after it shows | | 23 ms |

`test_page.py` checks that all the first bowl needs was ready before it showed, that later shaders do not come in bursts (never three within 200 ms), and that no piece leaves a dark hole. `test_switch.py` holds back the grain worker and checks that sound keeps running, that nothing shows before the first draw, and that pausing and playing again builds nothing twice.

## Physical phone verification remaining

No phone was available for this run. Keep display brightness, ambient conditions and the audio mix fixed. On a connected phone, set **Rest → When left alone, go dark** to **Never** and compare the same number of balls and gestures across the **Detail** settings. Record model, OS, browser, refresh rate, elapsed time, frame intervals, thermal state and measured power for an active segment and an idle segment. Compare early and late samples after the device warms up. Check stereo placement and audible dropouts during the same run. Keep these results separate from the desktop table.
