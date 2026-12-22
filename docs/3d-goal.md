# Moonlit Cove · 3D bowl

Keep the original 2D scene selectable. A single fixed light and a gently tilted perspective should make the same floating beads feel tangible in luminous azure water.

## Motion and sound
- [x] Locate the authoritative 120 Hz simulation, independent magnet flips, contacts and audio in `bowl.h`.
- [x] Expose wet film and heave without changing the five-float poses, forces, seeds or clocks.
- [x] Drive a surface PIC/FLIP solver one way from poses and strokes. Keep height variations small.
- [x] Compare motion, polarity changes and audio against the original kernel over identical input.

- [x] Verify stereo placement, early reflections, room decay and zero wet gain with isolated impulses.
- [ ] Use the same camera for stereo projection, the visible bowl and picking.

## Picture and interaction
- [ ] Add a selectable WebGL2 bowl with Canvas 2D fallback and live switching.
- [ ] Fit a locked perspective to portrait and landscape. Unproject drag and stir input.
- [ ] Light rotating material detail with fixed matcaps and a wet coat for all 11 finishes.
- [ ] Render depth gradients, caustics, refraction, contact shadows, menisci and wakes.
- [x] Implement projected volumetric HRC with emission, absorption and directional light.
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

## Stereo specification

Use the projected water-plane x coordinate for bead bodies, magnet snaps, impacts and local water. Nearer sources get up to 12% more direct level, farther sources send up to 32% more to the room. Early wall returns arrive at 3.2, 6.7 and 10.3 ms, with a quieter opposite-side return. Keep the late room diffuse. Room reverb at zero must silence all returns. The 2D mix stays unchanged.

`test_spatial.mjs` measures the shared mixer and room at 44.1, 48 and 96 kHz. At 48 kHz the lateral probes gave a 7.7 dB direct channel difference, with early energy biased to the same side. This is a stereo speaker mix, without headphone-specific HRTFs.
