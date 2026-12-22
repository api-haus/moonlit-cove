# Moonlit Cove · 3D bowl

Keep the original 2D scene selectable. A single fixed light and a gently tilted perspective should make the same floating beads feel tangible in luminous azure water.

## Motion and sound
- [x] Locate the authoritative 120 Hz simulation, independent magnet flips, contacts and audio in `bowl.h`.
- [ ] Expose wet film and heave without changing the five-float poses, forces, seeds or clocks.
- [ ] Drive a surface PIC/FLIP solver one way from poses and strokes. Keep height variations small.
- [ ] Compare motion, polarity changes and audio against the original kernel over identical input.

## Picture and interaction
- [ ] Add a selectable WebGL2 bowl with Canvas 2D fallback and live switching.
- [ ] Fit a locked perspective to portrait and landscape. Unproject drag and stir input.
- [ ] Light rotating material detail with fixed matcaps and a wet coat for all 11 finishes.
- [ ] Render depth gradients, caustics, refraction, contact shadows, menisci and wakes.
- [ ] Implement projected volumetric HRC with emission, absorption and directional light.
- [ ] Reproject light into coloured reflections and responsive mist with occlusion.
- [ ] Inspect representative portrait and landscape renders, including motion.

## Performance and verification
- [ ] Adapt resolution and update rates, handle reduced motion, pause, background and context loss.
- [ ] Exercise 3D touch, resize, mode switching, fallback and all existing browser checks.
- [ ] Build and verify standalone and packaged releases. Document use and limitations.
- [ ] Profile frame pacing under sustained movement and at rest. Identify test hardware.
- [ ] Verify sustained phone performance, thermal behaviour and power use on physical hardware.

## Evidence

The original Canvas bowl averaged 30 draws/s in a short desktop Chromium run at 390 × 844 CSS pixels, DPR 3, with 22 beads. This is a desktop baseline. At initial inspection the Mac had an M3 Pro and Xcode listed all paired mobile devices offline.

Compared CHECK builds from `0b6108c` and the snapshot extension over two 30-second runs (48 kHz, 22 beads, seed 82487, magnet chances 42% and 100%). At each 120 Hz tick, all five pose fields and all stereo samples matched byte for byte. All magnet polarities matched, including 49 and 153 flips respectively. The surface solver has no feedback path into the worklet.
