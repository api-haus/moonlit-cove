<p align="center">
  <a href="https://moonlit.zori.is/"><img src="cover.jpg" width="720" alt="Moonlit tropical cove with floating wooden beads in blue and violet shallows"></a>
</p>

<h1 align="center">Moonlit Cove</h1>

<p align="center"><em>The sand is still warm beneath the palms.</em></p>

<p align="center">
  <a href="https://moonlit.zori.is/">Listen ↗</a> ·
  <a href="docs/synthesis.md">Sound recipe</a> ·
  <a href="simulations/">Experiments</a> ·
  <a href="docs/build.md">Build & deploy</a>
</p>

An endless island nocturne. The browser plays a small C instrument as WebAssembly, drawing its surf, wooden knocks and wavering harmonics from the same clock.

### The bowl

Tap **Play** and the cove opens into a wooden pool of balls in a tropical lagoon, by day or under ultraviolet lamps at night. Sun and moon move, and when the moon is down only what glows lights the water. Everything in it is yours to touch.

| Do this | To |
| --- | --- |
| Drag a ball, or drag the water | Swing it on a spring, knock it against another to hear that one, throw it; or stir. Most balls weigh about the same, one in three is much lighter or heavier |
| Pull a ball out of the tray at the bottom | Drop it wherever you let go |
| Pick a ball in the tray, then tap, hold or drag on the water | Add one, grow a big one, or pour a trail |
| **Scoop**, then sweep | Take balls out |
| Tap a ball | Change its size, material, gem, colour, glowing mark, weight, bounce, note or magnet, hold it still, copy it, or do the same to all like it or to every ball |
| Scroll, pinch, press `-` and `+`, or drag **Zoom out** under **Bowl** | Widen the picture, from a fishing hole to a planet. The balls stay where they are and come to look and sound enormous |
| Scroll over the chosen ball, or pull its ring | Resize it |
| **Shake**, **New**, **Undo** | Rattle the bowl, deal another, take back the last thing |

The two small buttons under **Pause** clear the controls off the water, and put the lights out until the next press.

The five buttons at the side open **Bowl**, **Water**, **Light**, **Sound** and **Rest**. Drag anywhere on a bar to set it and double-click to put it back. **Bowl** has six ready-made bowls. The bowl and the settings stay on your device for the next visit. `Ctrl`/`⌘` + `Z` undoes, `Delete` takes out the chosen ball and `Escape` puts the tool down.

The scene needs WebGL2. Without it the sound still plays over the cove.

A new bowl holds 41 to 51 pieces with open water between them. One in five is fuller, with up to 58. Squeezed pieces ride up over their neighbours and slide back. Lower **Balls** for open water, or fill the bowl up to 96.

It is Christmas in the cove. Some slimes wear a top hat or a Santa hat, chosen under **Hat** when you tap one. Wrapped gifts of all sizes and glass tree ornaments float among the balls. Snow falls, settles on calm pieces, the rim and the beach, and is shaken off by a knock. Ice reaches in from the edges, shards of it drift about, and lamps burn along the rim. **Light** has **Snow and ice** and **Fairy lights**, each down to nothing.

The pieces roll as they drift, so grain, drilled holes and facets turn into view. Light falls through a rippled surface to a sand bed, turning from turquoise to azure with depth. It climbs and drains from each piece, leaving foam and a wet, pitted skin. Many pieces carry raised fluorescent marks, scattered by the bowl's seed. They glow at night and look like plain paint by day. On some the marks are carved in, with light in the cut. A few pieces are slimes, big and full of glitter, which light the water and the mist over it. **Light → Mist** clears the air.

**Rest → Detail** adjusts the work spent on light and water. Automatic targets 60 frames per second. Saver targets 30. High raises the pixel budget. The [renderer notes and verification tracker](docs/3d-goal.md) cover hardware measurements and limitations.

Stir the bowl and listen as the beads settle. Under **Sound**, set the **Echo** of the room and the **Water**, or bring in a distant shore or a chord with **Surf** and **Drone**.

Floating wood uses a 120 Hz disc simulation, contact-driven resonators and air-pocket acoustics. The [methodology](docs/bowl.md) follows each stage through `bowl.h` and identifies the ear-tuned parts. [Mirtich & Canny, rigid-body impulses](https://people.eecs.berkeley.edu/~jfc/mirtich/impulse.html) · [van den Doel, Kry & Pai, *FoleyAutomatic*](https://www.cs.ubc.ca/labs/lci/papers/docs2001/van-foleyautomatic.pdf) · [Minnaert, bubble resonance](https://doi.org/10.1080/14786443309462277) · [Moss et al., *Sounding Liquids*](https://doi.org/10.1145/1805964.1805965)
