// Copyright (c) 2016 Tony Kuzub, contributor and maintainer (i@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca).
//! True peak, ITU-R BS.1770-4 Annex 2: 4× oversampling with the standard's 48-tap polyphase interpolator (4 phases ×
//! 12 taps); the true peak of a sample is the largest |y| of the four phases and |x| itself.
//!
//! Why here and not a dependency: this crate stands alone (Plugin-Core takes it by git URL, it takes nothing of the
//! Tap). The same table and the same steps as the meters' oversampler (XTM#116: the XTM's `assembly/core/truePeak.ts`,
//! MXL-Explorer's `rust/src/truepeak.rs`), so what the limiter holds down is what the meters read.
//!
//! The interpolated values of a step lie between the samples 6 and 5 back: a true peak found at sample n belongs to
//! the samples n − 11 … n. The limiter's look-ahead covers that (lib.rs).

/// The 48 coefficients: `COEF[p][k]` = phase p, tap k (tap k multiplies the sample k back).
pub const COEF: [[f32; 12]; 4] = [
    [0.0017089843750, 0.0109863281250, -0.0196533203125, 0.0332031250000, -0.0594482421875, 0.1373291015625, 0.9721679687500, -0.1022949218750, 0.0476074218750, -0.0266113281250, 0.0148925781250, -0.0083007812500],
    [-0.0291748046875, 0.0292968750000, -0.0517578125000, 0.0891113281250, -0.1665039062500, 0.4650878906250, 0.7797851562500, -0.2003173828125, 0.1015625000000, -0.0582275390625, 0.0330810546875, -0.0189208984375],
    [-0.0189208984375, 0.0330810546875, -0.0582275390625, 0.1015625000000, -0.2003173828125, 0.7797851562500, 0.4650878906250, -0.1665039062500, 0.0891113281250, -0.0517578125000, 0.0292968750000, -0.0291748046875],
    [-0.0083007812500, 0.0148925781250, -0.0266113281250, 0.0476074218750, -0.1022949218750, 0.9721679687500, 0.1373291015625, -0.0594482421875, 0.0332031250000, -0.0196533203125, 0.0109863281250, 0.0017089843750],
];

/// The span of one true peak, in samples: the samples n − SPAN + 1 … n make the peak found at n.
pub const SPAN: usize = 12;

/// The interpolator of one channel: the last 12 samples, written twice so a window is always contiguous.
#[derive(Clone, Debug, Default)]
pub struct TruePeak {
    h: [f32; 24],
    pos: usize,
}

impl TruePeak {
    /// Pushes one sample and gives its true peak magnitude (linear). Why: the detector and the tests' meter.
    #[inline]
    pub fn step(&mut self, x: f32) -> f32 {
        let p = self.pos;
        self.h[p] = x;
        self.h[p + 12] = x;
        let mut m = x.abs();
        for c in &COEF {
            let mut y = 0f32;
            for (k, ck) in c.iter().enumerate() {
                y += ck * self.h[p + 12 - k];
            }
            m = m.max(y.abs());
        }
        self.pos = if p == 11 { 0 } else { p + 1 };
        m
    }
}

/// The true peak of a whole signal in dBTP (−200 at silence). Why: the tests measure what leaves the limiter.
pub fn dbtp(x: &[f32]) -> f64 {
    let mut tp = TruePeak::default();
    let m = x.iter().fold(0f32, |m, &v| m.max(tp.step(v)));
    if m > 0.0 {
        20.0 * (m as f64).log10()
    } else {
        -200.0
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The done-when of XTM#116, the same here: √2 sin(πn/2 + π/4) reads +3.0 ± 0.1 dBTP.
    #[test]
    fn quarter_rate_sine_at_45_degrees_reads_plus_3() {
        let x: Vec<f32> = (0..4800).map(|n| (2f64.sqrt() * (std::f64::consts::FRAC_PI_2 * n as f64 + std::f64::consts::FRAC_PI_4).sin()) as f32).collect();
        assert!((dbtp(&x) - 3.0).abs() <= 0.1, "{}", dbtp(&x));
    }
}
