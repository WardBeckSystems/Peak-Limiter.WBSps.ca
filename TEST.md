# Test: M466P Peak Limiter Module

## Automated

DSP (`rust/`, its own workspace; in the Audio Tap it is `modules/Peak-Limiter.WBSps.ca`): `cargo test` in `rust/`, or
`cargo test -p wbs-peak-limiter` from a workspace that patches it in. Known answers:

- **programme_never_exceeds_the_ceiling_by_more_than_a_tenth** (the done-when of XTM.WBSps.ca#118): four seconds of
  programme with inter-sample overs (a quarter-rate sine at 45°, +3 dBTP on 0 dBFS samples; high chords; a 10 kHz
  square in bursts; noise), stereo, in 256-frame blocks. At CEILING −1 / −1 / −6 / 0 / −12 dBTP, LOOK-AHEAD 1.5 / 0.5 /
  5 / 2 / 1 ms, LINK in and out, DRIVE 0 … +20 dB, the output's true peak (BS.1770-4, 4× oversampled) is never above
  CEILING + 0.1 dBTP. It reads CEILING to the thousandth of a dB.
- **latency_is_the_look_ahead_to_the_sample**: a click under the ceiling leaves round(LOOK-AHEAD × 48) samples later,
  untouched, at 0.5, 1.5, 2.7 and 5 ms; the meters report that latency.
- **quiet_programme_passes_untouched_and_out_is_straight_through**: under the ceiling only the delay; IN out: the same
  samples, no delay, latency 0.
- **release_brings_the_gain_back**, **settings_are_checked**, and the oversampler's own
  **quarter_rate_sine_at_45_degrees_reads_plus_3** (+3.0 ± 0.1 dBTP).

The insert wrapper and its golden file (`tests/golden/M466P.json`): `cargo test -p wbs-inserts` in
Ward-Beck-Plugin-Core.

Face, from the XTM ([XTM.WBSps.ca](https://github.com/WardBeckSystems/XTM.WBSps.ca), where this repo is a submodule):

```sh
node tools/module-test.mjs Peak-Limiter.WBSps.ca
```

It runs what [test/module-test.json](test/module-test.json) lists: links, the XTM opened headless on PROCESSING ▸
LEVEL (ten modules, M466P shown, nothing spilling out of a module), and `/api/racks` when the Tap answers.

## By hand

Start the Audio Tap and open the XTM, PROCESSING ▸ LEVEL.

1. On an M466P pick a flow on the RECEIVER (a ROUTER output, a PA zone). Its output is `<source>.PeakLimited`.
2. Turn DRIVE up: the GR VU goes down and the LIM lamp lights at 1 dB; a true peak meter (POD-22 in dBTP, XTM#116)
   on the output never reads above CEILING.
3. Turn CEILING: the red screen follows to 0.1 dB.
4. LOOK-AHEAD: the output is late by exactly that (the meters' `latency_samples`).
5. LINK out: each channel limited alone (a loud left no longer ducks the right).
6. IN off: straight through, no delay.
7. Click the yellow label: write a name, 8 letters.
