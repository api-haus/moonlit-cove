# From gesture to splash

The bowl is a reduced acoustic model. Sixteen discs move in a plane while each disc carries a small state for vertical motion and wetting. The hand has a separate film state. The model advances at 120 Hz and the resonators render at the audio sample rate. Follow the functions below in [`bowl.h`](../bowl.h).

## Motion and contact

[`poolStep`](../bowl.h#L270) smooths the pointer movement into a current. A distance-weighted push, a persistent swirl and size-dependent drag move the discs. For an overlapping pair, it separates the centers in inverse proportion to their masses. For approaching discs, the normal impulse follows $J = (1+e)v_n/(1/m_1+1/m_2)$, where $v_n$ is closing speed. The code applies the equivalent mass-weighted velocity changes with $e=0.46$. The walls reflect the normal velocity with a factor of 0.52. Tangential relative motion and spin inform the sound and wetting. The current field, drag and restitution values are settings for this instrument. Mirtich and Canny give the broader rigid-body impulse framework. [*Impulse-based Simulation of Rigid Bodies*, 1995](https://people.eecs.berkeley.edu/~jfc/mirtich/impulse.html)

Dragging a bead adds a short, damped spring that preserves where you grabbed it. See the pointer target in [the drag handler](../player.js) and the constraint in [`grabBead`](../bowl.h#L196). The spring adjusts velocity on the physics tick, with a bounded pull and wall-clamped target. Contact resolution and water excitation still run, so the held piece can knock its neighbors aside and leave a wake. On release the spring drops away and the bead carries its momentum into the water. Dragging open water still entrains the current.

## Wood, glass and a wet film

[`knock`](../bowl.h#L240) turns closing speed into a short excitation and uses slip, wetness and grain angle to change its brightness. It can add a delayed second contact during a roll. [`bowlFrame`](../bowl.h#L366) drives three damped resonators per piece and two shared glass modes when a piece hits the edge. The mode frequencies and widths are selected by size and tuned by ear. This follows the contact-driven modal synthesis principle described by van den Doel, Kry and Pai. [*FoleyAutomatic*, 2001](https://www.cs.ubc.ca/labs/lci/papers/docs2001/van-foleyautomatic.pdf)

[`displace`](../bowl.h#L107) sends a shared contact disturbance into the two local wet patches. In [`wetWood`](../bowl.h#L125), the heave $h$ follows a damped return with acceleration $13u - 0.48\omega\dot h - \omega^2h$, where $u$ is a shove derived from disc motion and $\omega=8/\sqrt r$ uses the disc radius in normalized coordinates. Velocity updates first, followed by displacement, at a fixed step of 1/120 second. Spin, slip and bobbing feed a wet film that drains into a fragment budget. The film, drainage and breakup coefficients are perceptual heuristics. The implementation tracks local acoustic proxies for surface motion and entrainment.

## From a fragment to a sound

[`shed`](../bowl.h#L96) emits a fragment when the accumulated flux exceeds a seeded threshold. It chooses an effective bubble radius from the local state, and a ballistic delay of roughly $2v/g$. [`detach`](../bowl.h#L62) assigns its nominal frequency from the Minnaert approximation,

$$
f_0 = \frac{1}{2\pi R}\sqrt{\frac{3\gamma P_0}{\rho}}
    \approx \frac{3260}{R_{\mathrm{mm}}}\ \mathrm{Hz}.
$$

Here $R$ is the equilibrium radius, $P_0$ the ambient pressure, $\rho$ the water density and $\gamma$ the gas's adiabatic exponent. The coefficient is approximate for air in water near atmospheric pressure. A 1 mm bubble rings near 3.26 kHz and a 2 mm bubble near 1.63 kHz. [Minnaert, 1933](https://doi.org/10.1080/14786443309462277)

Each active pocket has a decaying voiced component, a brief lower component, a small rising pitch sweep and a separately filtered noise component for spray. The local shear controls their balance, with a fixed pool of 40 voices. Moss et al. describe the wider approach of driving bubble acoustics from a fluid simulation, including damping and pitch variation. Moonlit Cove borrows the acoustical principle and uses its own disc and film model to decide when pockets are excited. [Moss, Yeh, Hong, Lin & Manocha, *Sounding Liquids*, 2010](https://doi.org/10.1145/1805964.1805965) · [Author-hosted manuscript](https://gamma.cs.unc.edu/SoundingLiquids/soundingliquids.pdf)

## Reproduce the checks

Run [the simulations](../simulations/) with fixed seeds and pointer paths. The sparse-model comparison counts accepted pocket excitations. The repeated-circle test compares timing and energy envelopes within a continuing run. The fast-stir test isolates the interactive layer by subtracting a synchronized dry render and checks that it falls silent after switch-off. These are functional and listening checks of the instrument.
