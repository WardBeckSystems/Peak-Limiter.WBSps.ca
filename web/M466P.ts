/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/**
 * The face of the M466P Peak Limiter Module (DSP Modules Audit 2026-12-13, 2026|59, item 1.3; XTM.WBSps.ca#118; was
 * LIM-1): a look-ahead limiter on the true peak, the last thing before a transmitter, the feed to air, an encoder or
 * the PA. The DSP is this repo's rust/ (wbs-peak-limiter), the insert "M466P" of Ward-Beck-Plugin-Core, run by the
 * Audio Tap (/api/racks); its output flow is `<source>.PeakLimited`.
 *
 *   the yellow label    8 letters the user writes (click: the dot keyboard)
 *   -1.0 dBTP           the red screen: CEILING, exact (the knob is coarse)
 *   CEILING             −12 … 0 dBTP, the big knob
 *   LOOK-AHEAD · RELEASE   0.5 … 5 ms (the latency, to the sample) · 10 … 1000 ms
 *   DRIVE · LINK        0 … +20 dB into the ceiling · the channels limited together (lit) or each alone
 *   GR                  the square VU on the gain reduction (0 = none, down while it works), LIM lamp at 1 dB
 *   IN                  the red key: in / out (out: straight through, no delay)
 *
 * Why a separate file: each module face has its own file. Used by: XTM src/views/level-view.ts (the LEVEL rack).
 */

import type { InsertFace, Panel, Setting } from '../../src/modules/insert-rack';
import type { TapeStore } from '../../src/modules/masking-tape';
import { dotName } from '../../src/views/xtm/lib/dot-name';

/** The width of the panel and its centre line, mm; the left and right columns. Why: one module wide, as the M466. */
const W = 55.49, C = W / 2, L = 15, R = 40.5;

/** The M466P panel. Why: the faces are data (src/modules/insert-face.ts). */
const PANEL: Panel = {
  w: W, top: 196, bottom: 20,
  items: [
    { kind: 'html', key: 'label', at: [C, 186], w: 52 },
    { kind: 'html', key: 'ceil', at: [C, 174], w: 52 },
    { kind: 'knob', key: 'ceiling_dbtp', label: 'CEILING', at: [C, 149], d: 18, barrel: true, min: -12, max: 0, step: 0.1, unit: 'dBTP', ticks: 7, scale: [[-12, '-12'], [-9, '-9'], [-6, '-6'], [-3, '-3'], [-1, '-1'], [0, '0']] },
    { kind: 'text', at: [C, 129], s: 'CEILING dBTP' },
    { kind: 'knob', key: 'lookahead_ms', label: 'LOOK-AHEAD', at: [L, 113], d: 12, min: 0.5, max: 5, step: 0.1, unit: 'ms', ticks: 5, scale: [[0.5, '.5'], [2, '2'], [5, '5']] },
    { kind: 'text', at: [L, 101], s: 'AHEAD ms', size: 2 },
    { kind: 'knob', key: 'release_ms', label: 'RELEASE', at: [R, 113], d: 12, min: 10, max: 1000, log: true, step: 1, unit: 'ms', ticks: 5, scale: [[10, '10'], [100, '100'], [1000, '1k']] },
    { kind: 'text', at: [R, 101], s: 'RLS ms', size: 2 },
    { kind: 'knob', key: 'drive_db', label: 'DRIVE', at: [L, 87], d: 12, min: 0, max: 20, step: 0.5, unit: 'dB', ticks: 5, scale: [[0, '0'], [10, '10'], [20, '20']] },
    { kind: 'text', at: [L, 75], s: 'DRIVE dB', size: 2 },
    { kind: 'led', label: 'LINK (the channels limited together)', at: [R, 93], colour: 'green', when: ['link'] },
    { kind: 'wire', from: [R, 93], to: [R, 85] },
    { kind: 'push', key: 'link', label: 'LINK (lit: the channels together)', at: [R, 85], d: 8, colour: 'white' },
    { kind: 'text', at: [R, 77], s: 'LINK', size: 2.2 },
    // the gain reduction on the small square VU, the module's width (as the M466M's GR bus)
    { kind: 'vu', at: [C, 52], w: 40, h: 28, meter: 'vu', square: true },
    { kind: 'led', label: 'LIM (taking 1 dB or more)', at: [L, 33], colour: 'red', meter: 'lim' },
    { kind: 'text', at: [L, 27], s: 'LIM', size: 2.2 },
    { kind: 'led', label: 'IN', at: [R, 40], colour: 'red', meter: 'lamp' },
    { kind: 'wire', from: [R, 40], to: [R, 31] },
    { kind: 'push', key: 'insert', label: 'IN (lit: limiting)', at: [R, 31], d: 9, colour: 'red' },
    { kind: 'text', at: [R - 9, 27], s: 'IN', size: 2.4 },
  ],
};

/** Gives a ceiling as the screen shows it (-1.0 dBTP). Why: the knob is coarse; the screen is exact. */
const tp = (v: number) => `${v < 0 ? '-' : ' '}${Math.abs(v).toFixed(1)} dBTP`;

/**
 * Makes an M466P face with id `id`; `labels` keeps the yellow labels (the rack's store, kept in the statebase).
 * Why: the LEVEL rack puts ten in its first rack.
 */
export function m466p(id: string, labels: TapeStore, rackBreak = false): InsertFace {
  return {
    id, label: 'PEAK LIMITER', groups: [], panel: PANEL, rackBreak,
    // GR on the VU as the M466M reads it: 0 VU = none, −20 = 20 dB taken.
    meters: (live) => (live ? { ...live.meters, vu: -(+(live.meters.gr_db ?? 0)) } : {}),
    html: (s: Record<string, Setting>) => ({
      // The user's name for the module (user, yellow = user label, 8 letters); blank shows the model.
      label: `<span class="pl-label" data-pl-label="${id}" role="button" tabindex="0" title="Click: name it (8 letters)">${dotName(labels.text[id] || id, 8, 'pl-dm', 'yellow')}</span>`,
      ceil: dotName(tp(+(s.ceiling_dbtp ?? -1)), 9, 'pl-dm'),
    }),
  };
}
