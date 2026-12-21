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

Stir the bowl and listen as the beads settle. Open **Settings → Bowl tuning** to adjust **Room reverb** and **Water rustle**. Bring in a distant shore or a chord with **Opening surf** and **Drone volume**.

Floating wood uses a 120 Hz disc simulation, contact-driven resonators and air-pocket acoustics. The [methodology](docs/bowl.md) follows each stage through `bowl.h` and identifies the ear-tuned parts. [Mirtich & Canny, rigid-body impulses](https://people.eecs.berkeley.edu/~jfc/mirtich/impulse.html) · [van den Doel, Kry & Pai, *FoleyAutomatic*](https://www.cs.ubc.ca/labs/lci/papers/docs2001/van-foleyautomatic.pdf) · [Minnaert, bubble resonance](https://doi.org/10.1080/14786443309462277) · [Moss et al., *Sounding Liquids*](https://doi.org/10.1145/1805964.1805965)
