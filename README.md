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

Playback starts in **Midnight · 3D**. Tap **2D** in the upper left to switch to the painted bowl and **3D** to switch back. The current bowl keeps moving while the next view prepares. Tap the water to reveal hidden controls.

Under **Settings → Bowl view**, choose **Midnight · 3D** for a violet bowl under ultraviolet lamps, **Azure · 3D** for bright shallows, or **Painted · 2D** for the original scene. The quick switch remembers your last 3D look until you reload. Append `#2d` to the page URL to start in the painted view. Both 3D looks use WebGL2 and fall back to the painted view if needed.

The bowl starts nearly full, with 58 pieces and water in the gaps. Squeezed pieces ride up over their neighbours and slide back. Lower **Bead count** under **Bowl tuning** for open water.

In 3D the pieces roll as they drift, so grain, drilled holes and facets turn into view. Light falls through a rippled surface to a sand bed, turning from turquoise to azure with depth. It climbs and drains from each piece, leaving foam and a wet, pitted skin. Many pieces carry raised fluorescent marks, scattered by the bowl's seed. They glow in Midnight and look like plain paint in Azure.

**3D quality** adjusts the work spent on light and water. Adaptive targets 60 frames per second during interaction. Battery saver targets 30. High detail raises the pixel budget. All three slow down when untouched. The [renderer notes and verification tracker](docs/3d-goal.md) cover hardware measurements and limitations.

Stir the bowl and listen as the beads settle. Open **Settings → Bowl tuning** to adjust **Room reverb** and **Water rustle**. Bring in a distant shore or a chord with **Opening surf** and **Drone volume**.

Floating wood uses a 120 Hz disc simulation, contact-driven resonators and air-pocket acoustics. The [methodology](docs/bowl.md) follows each stage through `bowl.h` and identifies the ear-tuned parts. [Mirtich & Canny, rigid-body impulses](https://people.eecs.berkeley.edu/~jfc/mirtich/impulse.html) · [van den Doel, Kry & Pai, *FoleyAutomatic*](https://www.cs.ubc.ca/labs/lci/papers/docs2001/van-foleyautomatic.pdf) · [Minnaert, bubble resonance](https://doi.org/10.1080/14786443309462277) · [Moss et al., *Sounding Liquids*](https://doi.org/10.1145/1805964.1805965)
