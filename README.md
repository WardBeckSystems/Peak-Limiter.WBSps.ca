# M466P Peak Limiter Module

> **Retired 2026-12-13|59: consolidated into the [M466L](https://github.com/WardBeckSystems/Compressor.WBSps.ca)**
> (the limiter of the M466 family; its face `web/M466parts.ts` in Compressor.WBSps.ca, its DSP in
> [Ward-Beck-Plugin-Core](https://github.com/WardBeckSystems/Ward-Beck-Plugin-Core) `inserts/src/truepeak.rs` and
> `m466parts.rs`). The M466L's TRUE PEAK key does everything this module did: CEILING dBTP, LOOK-AHEAD (the latency,
> to the sample), RELEASE, DRIVE, LINK; a saved M466P loads as an M466L in TRUE PEAK with the same settings. The XTM's
> LEVEL rack holds ten M466Ls (M466L.11 … M466L.20) where the M466Ps stood. This repository is archived and kept for
> its history; nothing builds from it any more.

A look-ahead limiter on the **true peak**, for the Ward-Beck XTM and the Ward-Beck Audio Tap. The last thing before a
transmitter, the programme feed to air, a streaming encoder or the PA: it catches every peak, measured as true peak
(ITU-R BS.1770-4 Annex 2, 4× oversampled), so a delivery rule of −1 dBTP, or any CEILING, is met.

The M466 Limiter Compressor family, P for peak. From the DSP Modules Audit of 2026-12-13 (2026|59), item 1.3
([XTM.WBSps.ca#118](https://github.com/WardBeckSystems/XTM.WBSps.ca/issues/118)); it stands in the XTM's LEVEL rack
(PROCESSING ▸ LEVEL).

## Controls

| Control    | Range                | What it does |
|------------|----------------------|--------------|
| IN         | in / out             | out: straight through, no delay |
| CEILING    | −12 … 0 dBTP         | the highest true peak that leaves (default −1) |
| LOOK-AHEAD | 0.5 … 5 ms           | how far it sees ahead; the latency, to the sample (default 1.5) |
| RELEASE    | 10 … 1000 ms         | how fast the gain comes back (default 100) |
| DRIVE      | 0 … +20 dB           | more level into the same ceiling |
| LINK       | in / out             | the channels limited together (default), or each alone |

Meters: `gr_db` (the GR VU), `lim` (1 dB or more), `out_dbtp`, `latency_samples`, `latency_ms`.

## How it works

1. The detector takes each channel's true peak (the BS.1770 interpolator, the same table as the XTM's meters) and the
   gain it needs: CEILING / peak.
2. That gain falls at once and comes back with RELEASE.
3. The look-ahead: the lowest gain of the last L + 11 samples, smoothed over L samples, on the audio delayed by
   L + 10 samples = LOOK-AHEAD. The ramp down is done before the peak arrives, so no clip is needed.
4. A hard ceiling last (the venues' zone limiter's): no sample leaves above CEILING.

## Layout

- `rust/`: the DSP, crate `wbs-peak-limiter` (its own workspace). Ward-Beck-Plugin-Core's inserts take it by git URL
  as the insert `M466P`; the Audio Tap runs it in its racks (`/api/racks`, ids `M466P` … `M466P.10`, output
  `<source>.PeakLimited`).
- `web/M466P.ts`: the face, for the XTM's LEVEL rack (`src/views/level-view.ts` in the XTM).
- [TEST.md](TEST.md), [test/module-test.json](test/module-test.json): the tests.

## Licence

Apache License 2.0. Copyright (c) 2016 Tony Kuzub, contributor and maintainer. Ward-Beck Systems is a trademark.
