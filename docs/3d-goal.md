# Moonlit Cove · 3D bowl

Keep the original 2D scene selectable. A single fixed light and a gently tilted perspective make the same beads float on luminous water. Midnight is the first 3D choice. Azure is the brighter alternative.

## Motion and sound
- [x] Locate the authoritative 120 Hz simulation, independent magnet flips, contacts and audio in `bowl.h`.
- [x] Expose wet film and heave without changing the five-float poses, forces, seeds or clocks.
- [x] Drive a surface PIC/FLIP solver one way from poses and strokes. Keep height variations small.
- [x] Compare motion, polarity changes and audio against the original kernel over identical input.
- [x] Verify stereo placement, early reflections, room decay and zero wet gain with isolated impulses.
- [x] Use the same camera for stereo projection, the visible bowl and picking.

## Picture and interaction
- [x] Add a selectable WebGL2 bowl with Canvas 2D fallback and live switching.
- [x] Toggle between 2D and the last 3D look in one tap. Prepare the destination asynchronously while the current bowl keeps moving, then show its first complete frame without a loading screen. Keep audio and magnet timing continuous, respect rapid changes of mind and retain the painted view if preparation fails.
- [x] Fit a locked perspective to portrait and landscape. Unproject drag and stir input.
- [x] Light rotating material detail with fixed matcaps and a wet coat for all 11 finishes.
- [x] Render depth gradients, caustics, refraction, contact shadows, menisci and wakes.
- [x] Implement projected volumetric HRC with emission, absorption and directional light.
- [x] Reproject light into coloured reflections and responsive mist with occlusion.
- [x] Inspect representative portrait and landscape renders, including motion.

## Performance and verification
- [x] Adapt resolution and update rates, handle reduced motion, pause, background and context loss.
- [x] Exercise 3D touch, resize, mode switching, fallback and all existing browser checks.
- [x] Build and verify standalone and packaged releases. Document use and limitations.
- [x] Profile frame pacing under sustained movement and at rest. Identify test hardware.
- [ ] Verify sustained phone performance, thermal behaviour and power use on physical hardware.

## Evidence

The original Canvas bowl averaged 30 draws/s in a short desktop Chromium run at 390 × 844 CSS pixels, DPR 3, with 22 beads. This is a desktop baseline. At initial inspection the Mac had an M3 Pro and Xcode listed all paired mobile devices offline.

Compared CHECK builds from `0b6108c` and the snapshot extension over two 30-second runs (48 kHz, 22 beads, seed 82487, magnet chances 42% and 100%). At each 120 Hz tick, all five pose fields and all stereo samples matched byte for byte. All magnet polarities matched, including 49 and 153 flips respectively. The surface solver has no feedback path into the worklet.

## Stereo specification

Use the projected water-plane x coordinate for bead bodies, magnet snaps, impacts and local water. Nearer sources get up to 12% more direct level, farther sources send up to 32% more to the room. Early wall returns arrive at 3.2, 6.7 and 10.3 ms, with a quieter opposite-side return. Keep the late room diffuse. Room reverb at zero must silence all returns. The 2D mix stays unchanged.

`test_spatial.mjs` measures the shared mixer and room at 44.1, 48 and 96 kHz. At 48 kHz the lateral probes gave a 7.7 dB direct channel difference, with early energy biased to the same side. This is a stereo speaker mix, without headphone-specific HRTFs.

## How the picture works

While the bowl is playing, tap **3D** in the upper left to enter Midnight, or **2D** to return to the painted bowl. The button remembers the last 3D look for this page session. Tap the water to bring back hidden controls. Use **Settings → Bowl view** to choose the look.

Midnight is the darker 3D look with blue light at the waterline, violet wood and a warm carved rim. Azure uses the same single fixed lighting arrangement with brighter water. The 2D view stays available during playback. The `#3d` URL fragment selects Midnight directly.

- [Camera and frame scheduling](../bowl-view.js) fit the current rectangular simulation to the viewport. The camera tilts 0.29 radians away from vertical. The pointer ray intersects spheres for picking and the water plane for stirring. The shared mixer uses the horizontal coordinate of this projection.
- [Forward shading](../bowl-shading.js) intersects analytic spheres inside instanced quads. A fixed matcap stores irradiance, gloss and grazing reflections. Grain, bores, mineral veins, facets and magnet bands turn in object space. Magnet bands read the existing polarity. The material responses approximate a wet surface under one lighting setup.
- [Surface flow](../flip.js) uses particles and a staggered grid, seven pressure iterations, 91% FLIP velocity transfer and a damped height field. The renderer combines the surface and acoustic heave, bounded to 0.025 bowl radii of vertical displacement. Motion and sound continue at their original cadence when visual quality changes.
- [Projected HRC](../radiance.js) packs four directional fields into a texture atlas. It extends dyadic rays, merges angular cones, rejects history when transmission changes and retains direction for broad reflections. A thin layer of mist samples light along the viewing ray above each visible surface. The transport domain is a water-plane cross-section. It cannot resolve arbitrary stacked, off-plane occluders or mirror images. See [Freeman, Sannikov and Margel](https://arxiv.org/abs/2505.02041) and [Yaazarai's volumetric HRC](https://github.com/Yaazarai/Volumetric-HRC).
- The [stereo mixer](../spatial.h) applies perspective only to the listening mix. The app sends one snapshot per worklet update and interpolates poses on the display clock. Switching the view never reseeds the bowl.

## Reproduce

Use the [build setup](build.md) and the Python environment for the browser tests.

```sh
npm run build
CHECK_OUT=.scratch/3d-current KERNEL_ONLY=1 bash build.sh
node test_spatial.mjs
python test_radiance.py
python test_switch.py
python test_lagoon.py 'Moonlit Cove.html'
python test_lagoon.py dist/index.html --profile
```

The profile uses headless Chromium with a 390 × 844 CSS viewport at DPR 3, 22 beads and a scripted stir. On macOS the test requests ANGLE Metal. It records JavaScript draw submissions and pose arrival times. Hardware presentation timing and power require device instrumentation.

## Results on the M3 Pro

The packaged build ran in Chromium with ANGLE Metal. The active test held a stroke for 30 seconds on Adaptive and 10 seconds each on Battery saver and High detail. The rest measurement ran for seven seconds after the idle transition.

| Mode | Draws per second | 95th percentile interval | Active tier |
| --- | ---: | ---: | ---: |
| Adaptive | 60.0 | 20.5 ms | 2 |
| Battery saver | 30.0 | 36.1 ms | 1 |
| High detail | 60.0 | 22.3 ms | 3 |
| High detail at rest | 24.0 | 55.4 ms | 3 |

- Pose snapshots averaged 28.7 Hz in all active profiles. A separate 30-second switch test preserved 153 magnet flips, contact count and the five pose fields at each physics tick.
- Injecting 42 ms display intervals stepped the adaptive backing store from 652 × 1411 to 500 × 1081 and then 378 × 819. Forcing WebGL2 unavailable selected the painted view and kept audio playing.
- The directional light test gave red-channel values of 1, 34 and 92 behind an opaque, partially transmitting and clear obstacle respectively.
- Inspected the two lighting setups in portrait and landscape, including the moving beads during a stroke and their settling motion. Seeds 82487 and 8821 with 22 pieces covered all 11 finishes.
- Touch tests in both builds verified picking after the controls dimmed, dragging and releasing, surface disturbance, resize, view switching, reduced motion, pause, background suspension, restoration and WebGL context loss.
- The standalone and minified builds passed `test_lagoon.py` on Chromium. All existing browser checks passed, including both shoreline resize paths, playback and activation, touch, background audio and offline recovery. Desktop WebKit 27.2 rendered the packaged scene under a mobile viewport, resized it and switched to the painted view.
- The headless `compare`, `water-test`, `stir-test`, `room-test` and `materials-test` runs passed. The stereo and HRC probes passed separately.

## Switching without a loading screen

The first 3D request starts shader compilation and bakes the matcap and grain in a worker. Browsers without workers can bake in short batches. The first return to 2D builds any missing bead and lamp textures across frames. Subsequent switches reuse these assets. The visible canvas, picking and stereo projection change together after the destination draws the current poses. An active drag stays in its original view through release.

In desktop tests at 390 × 844 CSS pixels and DPR 2, the packaged page took 76 ms in Chromium and 60 ms in WebKit to switch from 2D to 3D for the first time. Starting from Midnight, the first switch to 2D took 68 ms and 66 ms respectively. With workers disabled, the 3D switch took 209 ms and 207 ms. These measurements cover the click through the canvas visibility change on this Mac.

`test_switch.py` holds back the worker response and verifies that the painted bowl and audio keep advancing, a canceled request stays canceled, and each destination has drawn before it becomes visible. Both builds passed with one audio worklet and one texture bake. Repeat switches measured 14–34 ms in the final Chromium run. Blocking WebGL2 separately left the painted view and audio running in both browsers.

## Physical phone verification remaining

No phone was available for this run. Keep display brightness, ambient conditions and the audio mix fixed. On a connected phone, set **Picture → Keep cove visible** and compare the same bead count and gesture sequence across the painted view and each 3D profile. Record model, OS, browser, refresh rate, elapsed time, frame intervals, thermal state and measured power for an active segment and an idle segment. Compare early and late samples after the device warms up. Check stereo placement and audible dropouts during the same run. Keep these results separate from the desktop table.
