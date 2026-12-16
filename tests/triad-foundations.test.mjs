// Slice 1 unit tests — Unified Triad Engine Foundations (Ramanujan Chime ⇌ BitWave ⇌ ItWave)
// Verifies FOURIER-SPEC.md (§1.2, §1.3, §1.5, §4.2, §6.3, §6.5) and SUITE-CAUSALITY.md (§2–§5).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { engine: Engine } = require('../js/engine.js');

const close = (actual, expected, eps = 1e-5, label = '') =>
  assert.ok(Math.abs(actual - expected) <= eps, `${label} expected ${expected}, got ${actual}`);

test('FOURIER-SPEC §6.5: crossDimensionalMonad verifies radial cosine partner sin²ψ+cos²ψ=1 & free Z4/twin algebra', () => {
  const R = 1.25, rIn = 0.75; // exact 3-4-5 triangle: sinPsi = 0.6, cosPsi = 0.8, H = 1.0!
  const m = Engine.crossDimensionalMonad({ r: R, rIn }, { M: 16, N: 3 });

  close(m.radial.sinPsi, 0.6, 1e-6, 'sinPsi = r/R');
  close(m.radial.cosPsi, 0.8, 1e-6, 'cosPsi = H/R');
  close(m.radial.identitySum, 1.0, 1e-6, 'sin^2 + cos^2 = 1');
  close(m.radial.throatHalfH, 1.0, 1e-6, 'H = sqrt(R^2 - r^2)');
  close(m.radial.solidRingArea, Math.PI * (R * R - rIn * rIn), 1e-5, 'A_ring = pi*R^2*cos^2(psi)');
  close(m.radial.throatVolume, (4 / 3) * Math.PI * 1.0, 1e-5, 'V_throat = (4/3)*pi*R^3*cos^3(psi)');

  // Matches Engine.throatCalculus bit-for-bit
  const tc = Engine.throatCalculus({ r: R, rIn });
  close(m.radial.throatHalfH, tc.H, 1e-5, 'H matches throatCalculus');
  close(m.radial.throatVolume, tc.V, 1e-5, 'V_throat matches throatCalculus');

  // Z_4 quarter-turn ladder: step 2 is exact antipodal -P; conjugate mid/side isolate cos and sin
  close(m.z4[0].cos + m.z4[2].cos, 0, 1e-6, 'P + (-P) cos = 0');
  close(m.z4[0].sin + m.z4[2].sin, 0, 1e-6, 'P + (-P) sin = 0');
  close(m.z4[1].cos, -m.z4[0].sin, 1e-6, 'Delta(cos, sin) = (-sin, +cos) x');
  close(m.z4[1].sin, m.z4[0].cos, 1e-6, 'Delta(cos, sin) = (-sin, +cos) y');
  close(m.twins.mid.cos, m.point.cos, 1e-6, 'mid isolates cos');
  close(m.twins.mid.sin, 0, 1e-6, 'mid cancels sin');
  close(m.twins.side.cos, 0, 1e-6, 'side cancels cos');
  close(m.twins.side.sin, m.point.sin, 1e-6, 'side isolates sin');

  // Boundary regimes: solid ball (rIn = 0) and thin shell (rIn = R)
  const solid = Engine.crossDimensionalMonad({ r: 1, rIn: 0 });
  close(solid.radial.sinPsi, 0, 1e-6, 'solid sinPsi');
  close(solid.radial.cosPsi, 1, 1e-6, 'solid cosPsi');
  const thin = Engine.crossDimensionalMonad({ r: 1, rIn: 1 });
  close(thin.radial.sinPsi, 1, 1e-6, 'thin sinPsi');
  close(thin.radial.cosPsi, 0, 1e-6, 'thin cosPsi');
});

test('SUITE-CAUSALITY §2.4: cavityShellSplit enforces lossless s_cavity + s_shell === s & 4-state zones', () => {
  const N = 128;
  const sig = new Float32Array(N);
  for (let i = 0; i < N; i++) sig[i] = Math.sin((2 * Math.PI * i) / N);

  const sp = Engine.cavityShellSplit(sig, { R: 1.0, rIn: 0.5, normalized: true, nibbles: 16 });
  assert.equal(sp.length, N);
  assert.equal(sp.maxReconErr, 0, 'float32 cavity + shell === total bit-for-bit');
  for (let i = 0; i < N; i++) {
    assert.equal(Math.fround(sp.cavity[i] + sp.shell[i]), sp.total[i]);
    assert.ok(Math.abs(sp.cavity[i]) <= sp.rail + 1e-7);
  }
  const zSum = sp.zoneCounts['+shell'] + sp.zoneCounts['+cavity'] + sp.zoneCounts['-cavity'] + sp.zoneCounts['-shell'];
  assert.equal(zSum, N);
  assert.ok(sp.zoneCounts['+shell'] > 0 && sp.zoneCounts['-shell'] > 0);
  assert.ok(sp.zoneCounts['+cavity'] > 0 && sp.zoneCounts['-cavity'] > 0);
  assert.equal(sp.hexTotal.length, 16);
  assert.equal(sp.hexCavity.length, 16);
  assert.equal(sp.hexShell.length, 16);

  // Boundary check: rIn = 0 => 0 cavity energy, 100% shell; rIn = R => 100% cavity, 0 shell
  const zeroCav = Engine.cavityShellSplit(sig, { R: 1.0, rIn: 0, normalized: true });
  assert.equal(zeroCav.rmsCavity, 0);
  close(zeroCav.shellEnergyShare, 1.0, 1e-6, 'r=0 shell share');

  const fullCav = Engine.cavityShellSplit(sig, { R: 1.0, rIn: 1.0, normalized: true });
  assert.equal(fullCav.rmsShell, 0);
  close(fullCav.cavityEnergyShare, 1.0, 1e-6, 'r=R cavity share');
});

test('SUITE-CAUSALITY §§2.1-2.2 & §4: triadGeometryEnvelope distinguishes cylinder/sphere/collapse & bit-depth ladder', () => {
  const N = 64;
  const sig = new Float32Array(N);
  for (let i = 0; i < N; i++) sig[i] = Math.cos((2 * Math.PI * i) / N); // starts at +1.0 at i=0!

  const cyl = Engine.triadGeometryEnvelope(sig, { geometry: 'cylinder', lambda: 0, latticePull: 0 });
  const sph = Engine.triadGeometryEnvelope(sig, { geometry: 'sphere', lambda: 0, latticePull: 0, windowType: 'hann' });
  const col = Engine.triadGeometryEnvelope(sig, { geometry: 'collapse', skeletonHex: '8ADEFEDA85210125' });

  // Cylinder preserves full boundary amplitude; Sphere pinches ends cleanly to 0; Collapse locks onto BitWave skeleton
  close(cyl.out[0], 1.0, 1e-6, 'cylinder unwindowed edge');
  close(sph.out[0], 0.0, 1e-6, 'sphere Hann edge tapers to 0');
  assert.equal(col.skeletonHex, '8ADEFEDA85210125');
  assert.equal(col.out[0], col.skeleton[0], 'collapse locks onto skeleton');

  // Exact lossless residual A = out + residual across all three geometries
  assert.ok(cyl.maxReconErr <= 1e-6);
  assert.ok(sph.maxReconErr <= 1e-6);
  assert.ok(col.maxReconErr <= 1e-6);

  // Analytical bit-depth sweep: 4-bit < 8-bit < 16-bit < 32-bit SNR
  const q4 = Engine.triadGeometryEnvelope(sig, { geometry: 'cylinder', bitDepth: 4 });
  const q8 = Engine.triadGeometryEnvelope(sig, { geometry: 'cylinder', bitDepth: 8 });
  const q16 = Engine.triadGeometryEnvelope(sig, { geometry: 'cylinder', bitDepth: 16 });
  const q32 = Engine.triadGeometryEnvelope(sig, { geometry: 'cylinder', bitDepth: 32 });
  assert.ok(q4.quantSnrDb < q8.quantSnrDb, '4-bit SNR < 8-bit SNR');
  assert.ok(q8.quantSnrDb < q16.quantSnrDb, '8-bit SNR < 16-bit SNR');
  assert.equal(q32.quantSnrDb, Infinity, '32-bit float has zero quantization error');
  for (let i = 0; i < N; i++) {
    const nibStep = Math.round(q4.quantized[i] * 8 + 8);
    close(q4.quantized[i], (nibStep - 8) / 8, 1e-6, '4-bit lies on exact 0x0..0xF nibble grid');
  }
});

test('SUITE-CAUSALITY §5: buildTriadPacket emits complete cross-repo wire payload & all 4 parallel lane modes', () => {
  const baseState = {
    r: 1.0,
    rIn: 0.45,
    f: 2.0,
    orderN: 19,
    twinMode: 'both',
    collapseLambda: 0.75,
    attractKappa: 0.5,
    sentinelOctave: 4,
    floorZoomLog: 0.0,
    playT: 0.25,
    formulas: { x: 'r*cos(TAU*f*t+phase)', y: 'r*sin(TAU*f*t+phase)', z: '0' }
  };

  // 1. Canonical BitWave Sine seed -> exact cos/sin hex pair + full §5 checklist
  const pkt = Engine.buildTriadPacket(baseState, { hex: '8ADEFEDA85210125', widthBits: 64, domain: 'waveform', laneMode: 'collapse' });
  assert.equal(pkt.schema, 'chime-triad/1');
  assert.equal(pkt.type, 'bitwave-chime-out');
  assert.equal(pkt.hex, '8ADEFEDA85210125');
  assert.equal(pkt.sinHex, '8ADEFEDA85210125');
  assert.equal(pkt.cosHex, 'FEDA852101258ADE');
  assert.equal(pkt.widthBits, 64);
  assert.equal(pkt.nibbles, 16);
  assert.equal(pkt.domain, 'waveform');
  assert.equal(pkt.orderN, 19);
  assert.equal(pkt.polarity, 1);
  assert.equal(pkt.lanes.length, 2);
  assert.equal(pkt.lanes[0].op, 'sub');
  assert.equal(pkt.lanes[1].a, '8ADEFEDA85210125');
  assert.equal(pkt.lanes[1].b, 'FEDA852101258ADE');
  assert.equal(pkt.collapse.geometry, 'sphere');
  close(pkt.cavity.eta, 0.45, 1e-6, 'cavity eta');
  close(pkt.cavity.sinPsi ** 2 + pkt.cavity.cosPsi ** 2, 1.0, 1e-5, 'cavity sin^2+cos^2=1');
  assert.ok(pkt.floorSpeed > 0 && pkt.slotDur > 0);
  assert.equal(pkt.lfo.rateHz, 2.0);

  // 2. Cavity lane mode
  const cavPkt = Engine.buildTriadPacket(baseState, { laneMode: 'cavity' });
  assert.equal(cavPkt.lanes.length, 1);
  assert.equal(cavPkt.lanes[0].op, 'add');

  // 3. Quadrature lane mode + antipodal polarity (-1)
  const quadPkt = Engine.buildTriadPacket(
    Object.assign({}, baseState, { twinMode: 'antipodal' }),
    { hex: '8ADEFEDA85210125', laneMode: 'quadrature' }
  );
  assert.equal(quadPkt.polarity, -1);
  assert.equal(quadPkt.lanes.length, 2);
  assert.equal(quadPkt.lanes[1].op, 'add');

  // 4. Parallel ChimeRack lanes mode
  const rackPkt = Engine.buildTriadPacket(baseState, {
    laneMode: 'rack',
    rackLanes: [
      { id: 1, label: 'Chime A', a: '8ADEFEDA85210125', b: 'FFFFFFFF00000000', op: 'xor' },
      { id: 2, label: 'Chime B', a: '0123456789ABCDEF', b: 'FEDCBA9876543210', op: 'xor' }
    ]
  });
  assert.equal(rackPkt.lanes.length, 2);
  assert.equal(rackPkt.lanes[0].z, '7521012585210125');
  assert.equal(rackPkt.lanes[1].z, 'FFFFFFFFFFFFFFFF');
});

test('FOURIER-SPEC §§1.2, 1.3, 1.5, 4.2 & 6.3: exportStpgVec, Schroeder phases & Fourier Tuning Fork are deterministic', () => {
  // Schroeder quadratic phase law phi_p = pi * p * (p - 1) / P
  const ph = Engine.schroederPhases(16);
  assert.equal(ph.length, 16);
  assert.equal(ph[0], 0);
  assert.equal(ph[1], 0);
  close(ph[4], (Math.PI * 4 * 3) / 16, 1e-5, 'Schroeder phi_4');

  // Linear vs log channel frequency grids
  const lin = Engine.channelFreqGrid(128, { profile: 'radio-narrow' });
  assert.equal(lin.freqAxis, 'linear');
  close(lin.freqs[0], 350, 1e-3, 'radio fMin');
  close(lin.freqs[127], 2950, 1e-3, 'radio fMax');
  close(lin.freqs[64] - lin.freqs[63], lin.freqs[2] - lin.freqs[1], 1e-2, 'linear uniform spacing');

  const log = Engine.channelFreqGrid(128, { profile: 'musical-log' });
  assert.equal(log.freqAxis, 'log');
  assert.ok((log.freqs[127] - log.freqs[126]) > 10 * (log.freqs[1] - log.freqs[0]), 'log octave spacing');

  // stpg-vec/1 export + Parseval RMS verification + byte determinism
  const st = {
    r: 1.0, rIn: 0.45, f: 1.0, orderN: 19, collapseLambda: 1.0, attractKappa: 0.95,
    formulas: { x: 'r*cos(TAU*f*t)', y: 'r*sin(TAU*f*t)', z: '0' }
  };
  const expA = Engine.exportStpgVec(st, { profile: 'mobile-air', rows: 64, frameCount: 4, slotDur: 0.25, domain: 'spectrum' });
  const expB = Engine.exportStpgVec(st, { profile: 'mobile-air', rows: 64, frameCount: 4, slotDur: 0.25, domain: 'spectrum' });
  assert.equal(JSON.stringify(expA), JSON.stringify(expB), 'stpg-vec/1 export is byte-deterministic');
  assert.equal(expA.schema, 'stpg-vec/1');
  assert.equal(expA.freqAxis, 'linear');
  assert.equal(expA.channel.gaborCompliant, true);
  assert.equal(expA.frames.length, 4);
  for (const fr of expA.frames) {
    assert.equal(fr.cos.length, 64);
    assert.equal(fr.sin.length, 64);
    close(fr.rms, Engine.parsevalColumnRms(fr.cos, fr.sin), 1e-6, 'Parseval column RMS');
  }

  // Universal Calibration Reference ("Fourier Tuning Fork")
  const cal1 = Engine.fourierTuningFork({ profile: 'radio-narrow', rows: 64, slotDur: 0.25 });
  const cal2 = Engine.fourierTuningFork({ profile: 'radio-narrow', rows: 64, slotDur: 0.25 });
  assert.equal(JSON.stringify(cal1), JSON.stringify(cal2), 'Fourier Tuning Fork is byte-deterministic');
  assert.equal(cal1.schema, 'stpg-vec/1');
  assert.equal(cal1.kind, 'fourier-tuning-fork');
  assert.equal(cal1.frames.length, 5);
  assert.equal(cal1.frames[0].label, 'cal_pilots');
  assert.equal(cal1.frames[0].cos[0], 1);
  assert.equal(cal1.frames[0].cos[63], 1);
  assert.equal(cal1.frames[2].label, 'cal_bitwave_iq');
  assert.equal(cal1.frames[2].sinHex, '8ADEFEDA85210125');
  assert.equal(cal1.frames[2].cosHex, 'FEDA852101258ADE');
  // Broadband Dirac frame has unit total Parseval energy (sum(cos^2+sin^2) === 1 => RMS === sqrt(0.5))
  close(cal1.frames[3].rms, Math.sqrt(0.5), 1e-4, 'Schroeder Dirac Parseval energy');
});

test('Step 1: bitwaveCosineHex, multi-cycle bitwaveWaveHex & bitwaveMatchState close Sine/Cosine bijection', () => {
  // 1-cycle canonical identities: cosine === exact Rung-1 rol(sine, W/4)
  assert.equal(Engine.bitwaveSineHex(64), '8ADEFEDA85210125');
  assert.equal(Engine.bitwaveCosineHex(64), 'FEDA852101258ADE');
  assert.equal(Engine.bitwaveCosineHex(64), Engine.bitwaveSeedLadder('8ADEFEDA85210125').rungs[1].hex);

  // +90 deg phase shift turns sine into cosine bit-for-bit across widths & cycles
  assert.equal(Engine.bitwaveSineHex(64, 1, Math.PI / 2), Engine.bitwaveCosineHex(64, 1, 0));
  assert.equal(Engine.bitwaveSineHex(256, 4, Math.PI / 2), Engine.bitwaveCosineHex(256, 4, 0));

  // All 6 BitWave 03 // OPERATE shapes generate exact target width
  for (const shape of ['sine', 'cosine', 'tri', 'sawUp', 'sawDown', 'square']) {
    const h = Engine.bitwaveWaveHex(shape, 256, 4, 0);
    assert.equal(h.length, 64, `${shape} 256-bit hex length`);
    assert.match(h, /^[0-9A-F]{64}$/);
  }

  // 256-bit Nyquist (32 cycles in 64 nibbles): cosine at phase 0 alternates F0F0... cleanly
  const nyqCos = Engine.bitwaveCosineHex(256, 32, 0);
  assert.equal(nyqCos, 'F0'.repeat(32));

  // bitwaveMatchState maps Chime Freq f + Clef m (x2^clef) + Phase phi -> matched BitWave pair
  const matched = Engine.bitwaveMatchState({ f: 2, clefRoundM: 2, phaseRad: 0 }, { widthBits: 256 });
  assert.equal(matched.cycles, 8);
  assert.equal(matched.nyquistCycles, 32);
  assert.equal(matched.aliased, false);
  assert.equal(matched.sinHex, Engine.bitwaveSineHex(256, 8, 0));
  assert.equal(matched.cosHex, Engine.bitwaveCosineHex(256, 8, 0));
  assert.equal(matched.diffSubHex.length, 64);
  assert.equal(matched.diffXorHex.length, 64);

  // Exceeding discrete Nyquist flags aliased = true cleanly without throwing
  const over = Engine.bitwaveMatchState({ f: 2, clefRoundM: 5, phaseRad: 0 }, { widthBits: 256 }); // 64 > 32
  assert.equal(over.aliased, true);
});

test('Step 1: cavityCollapseProfile preserves dual-quadrature (I_cos, Q_sin) & PARAMS exposes cosPsi/lambda/kappa/sigma/clefM', () => {
  // Analytic Morlet: x(t) = real cosine Morlet, y(t) = imag sine Morlet
  const morletState = {
    r: 1.25, rIn: 0.75, amp: 1, f: 2, n: 3, m: 2, k: 1, K: 6, orderN: 19, a: 0.5, b: 3,
    phaseRad: 0, collapseLambda: 1.0, attractKappa: 1.0, sentinelOctave: 5, clefRoundM: 1,
    formulas: {
      x: 'r*morlet(u*3.2, 6*f, phase, 1)',
      y: 'r*morletIm(u*3.2, 6*f, phase, 1)',
      z: 'r*u'
    }
  };

  // Dual-quadrature collapse at lambda=1, kappa=1 preserves BOTH real cosine (I) and imag sine (Q) with exact null!
  const col = Engine.cavityCollapseProfile(morletState, { lambda: 1, kappa: 1, matchCycles: true, widthBits: 256, bins: 128 });
  assert.equal(col.matchedCycles, 4); // f=2 * 2^1
  assert.equal(col.sinHex, Engine.bitwaveSineHex(256, 4, 0));
  assert.equal(col.cosHex, Engine.bitwaveCosineHex(256, 4, 0));
  close(col.cosPsi, 0.8, 1e-6, 'radial cosine partner cosPsi = H/R');
  assert.equal(col.isExactNull, true, 'Q (sine) hits exact null at kappa=1');
  assert.equal(col.isExactNullI, true, 'I (cosine) hits exact null at kappa=1');
  assert.ok(col.rmsShellI > 0.1, 'cosine Morlet carrier I is preserved (non-zero)');
  assert.ok(col.rmsShell > 0.1, 'sine Morlet carrier Q is preserved (non-zero)');
  assert.ok(col.quadratureRms > 0.1, 'combined quadrature RMS is positive');

  // Verify new Patch Bay PARAMS (cosPsi, lambda, kappa, sigma, clefM) evaluate accurately
  const pt = Engine.point(
    Object.assign({}, morletState, {
      formulas: { x: 'r*cosPsi', y: 'lambda + kappa', z: 'sigma + clefM' }
    }),
    0.5
  );
  assert.equal(pt.valid, true);
  close(pt.x, 1.0, 1e-5, 'r*cosPsi = H = 1.0 for 3-4-5 vessel');
  close(pt.y, 2.0, 1e-5, 'lambda + kappa');
  close(pt.z, 6.0, 1e-5, 'sigma + clefM');
});

test('Step 2: bitwaveOctaveFamily proves exact stride-(2^k) decimation === repunit tiling across all octaves & 256b E7/18/CF vector', () => {
  // 256-bit Sine & Cosine harmonic octave ladder (k = 0..5: 256b -> 128b -> 64b -> 32b -> 16b -> 8b Nyquist)
  const fam = Engine.bitwaveOctaveFamily('sine', 256, 2);
  assert.equal(fam.maxOctave, 5);
  assert.equal(fam.octaves.length, 6);

  for (let k = 0; k <= 5; k++) {
    const rung = fam.octaves[k];
    const cycles = 1 << k;
    assert.equal(rung.cycles, cycles);
    assert.equal(rung.atomBits, 256 / cycles);
    // Pure integer decimation + BigInt repunit multiplication === direct trig multi-cycle generator BIT-FOR-BIT!
    assert.equal(rung.tiledHex, Engine.bitwaveSineHex(256, cycles, 0), `sine octave ${k} bit-exact match`);
    assert.equal(rung.cosTiledHex, Engine.bitwaveCosineHex(256, cycles, 0), `cosine octave ${k} bit-exact match`);
  }

  // Canonical atomic motifs down the octave ladder
  assert.equal(fam.octaves[2].atomHex, '8ADEFEDA85210125');
  assert.equal(fam.octaves[2].cosAtomHex, 'FEDA852101258ADE');
  assert.equal(fam.octaves[3].atomHex, '8DFD8202');
  assert.equal(fam.octaves[3].cosAtomHex, 'FD82028D');
  assert.equal(fam.octaves[4].atomHex, '8F80');
  assert.equal(fam.octaves[4].cosAtomHex, 'F808');
  assert.equal(fam.octaves[5].atomHex, '88');
  assert.equal(fam.octaves[5].cosAtomHex, 'F0');

  // Exact BitWave 256-bit screenshot differential vector: A = E7..., B = ~A = 18..., Z1 = A - B = CF...
  const e7 = Engine.bitwaveOctaveFamily('E7', 256, 5);
  assert.equal(e7.atomHex, 'E7');
  assert.equal(e7.repunitHex, '01'.repeat(32));
  assert.equal(e7.tiledHex, 'E7'.repeat(32));
  assert.equal(e7.complementHex, '18'.repeat(32));
  assert.equal(e7.complementDiffHex, 'CF'.repeat(32));
});

test('Step 2: dyadicScaleState unifies Sentinel σ, Floor T ζ, Clef m (+LCS) & LFO Clef across Mesh, Triad Packet & stpg-vec/1', () => {
  const st = {
    r: 1.52, rIn: 1.35, f: 2.0, n: 4, m: 2, k: 4, orderN: 19,
    sentinelOctave: 32, floorTimeOct: -32, xiLock: true, floorZoomLog: 0.7295,
    clefRoundM: 2, lcsReduce: true, phaseRad: 0,
    formulas: { x: 'r*cos(TAU*f*t)', y: 'r*sin(TAU*f*t)', z: '0' }
  };

  const dy = Engine.dyadicScaleState(st, { widthBits: 256, lfoClef: -1 });
  assert.equal(dy.sigma, 32);
  assert.equal(dy.zeta, -32);
  assert.equal(dy.xiLock, true);
  close(dy.xi, 1.0, 1e-4, 'Observer-Locked Xi = 2^32 * 2^-32 = 1.0');
  assert.equal(dy.clefM, 2);
  assert.equal(dy.harmonicMul, 4);
  assert.equal(dy.lfoClef, -1);
  assert.equal(dy.lfoMul, 0.5);
  assert.equal(dy.lcsGcd, 4); // gcd(4, 2*4=8, 4) = 4
  assert.equal(dy.ratios.nPrim, 1);
  assert.equal(dy.ratios.mPrim, 2);
  assert.equal(dy.ratios.kPrim, 1);
  assert.equal(dy.effectiveCycles, 8); // f=2 * 2^2
  assert.equal(dy.bitwave.recommendedWidthBits, 64); // 8 cycles * 8 bits/cycle = 64b exact Nyquist!
  assert.equal(dy.bitwave.atomHex, '8ADEFEDA85210125'); // 256b at clefM=2 => 64b sine atom tiled 4x!
  assert.equal(dy.bitwave.tiledHex, '8ADEFEDA85210125'.repeat(4));

  // Flows cleanly into buildTriadPacket & exportStpgVec
  const pkt = Engine.buildTriadPacket(st, { widthBits: 256, lfo: { clef: -1 } });
  assert.equal(pkt.dyadic.sigma, 32);
  assert.equal(pkt.dyadic.clefM, 2);
  assert.equal(pkt.dyadic.lcsGcd, 4);
  assert.equal(pkt.dyadic.lfoClef, -1);
  assert.equal(pkt.lfo.clef, -1);
  assert.equal(pkt.dyadic.atomHex, '8ADEFEDA85210125');

  const vec = Engine.exportStpgVec(st, { widthBits: 256, rows: 32, frameCount: 2 });
  assert.equal(vec.dyadic.sigma, 32);
  assert.equal(vec.dyadic.clefM, 2);
  assert.equal(vec.dyadic.lcsGcd, 4);

  // Conductive Mesh accepts high-octave Sentinel σ = +32 without clamping error or NaN
  const graph = Engine.createSphericalWireframeGraph({ subdivisions: 1 });
  const mf = Engine.conductiveMeshFrame(graph, st, 0.1, { step: true });
  assert.ok(Number.isFinite(mf.metrics.dirichletEnergy));
  assert.equal(mf.stateSpace.sigma, 32);
});

test('Step 3: pFamilyPhaseState, effectiveCurveState & BitWaveFeed.broadcastState close live collapse & P-family wire', () => {
  // 1. P-Family Phase Conductor across all 4 cardinal quadrants (0, 90, 180, 270 deg) on 64-bit register
  const p0 = Engine.pFamilyPhaseState({ phaseRad: 0 }, 0, { widthBits: 64 });
  const p90 = Engine.pFamilyPhaseState({ phaseRad: Math.PI / 2 }, 0, { widthBits: 64 });
  const p180 = Engine.pFamilyPhaseState({ phaseRad: Math.PI }, 0, { widthBits: 64 });
  const p270 = Engine.pFamilyPhaseState({ phaseRad: 1.5 * Math.PI }, 0, { widthBits: 64 });

  assert.equal(p0.quadrant, 1);   assert.equal(p0.cosPhi, 1);   assert.equal(p0.sinPhi, 0);   assert.equal(p0.bitShiftK, 0);
  assert.equal(p90.quadrant, 2);  assert.equal(p90.cosPhi, 0);  assert.equal(p90.sinPhi, 1);  assert.equal(p90.bitShiftK, 16);
  assert.equal(p180.quadrant, 3); assert.equal(p180.cosPhi, -1); assert.equal(p180.sinPhi, 0); assert.equal(p180.bitShiftK, 32);
  assert.equal(p270.quadrant, 4); assert.equal(p270.cosPhi, 0); assert.equal(p270.sinPhi, -1); assert.equal(p270.bitShiftK, 48);

  // Unitary 2x2 I/Q rotation determinant === 1 at arbitrary angle
  const pArb = Engine.pFamilyPhaseState({ phaseRad: 0.73 }, 0, { widthBits: 64 });
  const det = pArb.iqMatrix[0][0] * pArb.iqMatrix[1][1] - pArb.iqMatrix[0][1] * pArb.iqMatrix[1][0];
  close(det, 1.0, 1e-6, 'det(iqMatrix) === 1');

  // 2. effectiveCurveState: zero-allocation passthrough at lambda=0, kappa=0; dual I/Q collapse when active
  const basePts = [{ x: 1, y: 0, z: 0.5, valid: true }];
  const idle = Engine.effectiveCurveState({ r: 1, rIn: 0.45, collapseLambda: 0, attractKappa: 0 }, basePts);
  assert.equal(idle.active, false);
  assert.equal(idle.points, basePts);
  assert.equal(idle.profile, null);

  const active = Engine.effectiveCurveState({
    r: 1, rIn: 0.45, f: 1.5, collapseLambda: 1.0, attractKappa: 1.0, phaseRad: 0,
    formulas: { x: 'r*morlet(u*3.2, 6*f, phase, 1)', y: 'r*morletIm(u*3.2, 6*f, phase, 1)', z: 'r*u' }
  }, basePts, { bins: 64 });
  assert.equal(active.active, true);
  assert.equal(active.points.length, 64);
  assert.equal(active.points[0].z, 0, 'z collapsed identically to 0 at lambda=1');
  assert.equal(typeof active.points[32].i, 'number');
  assert.equal(active.points[32].q, active.points[32].y);

  // 3. BitWaveFeed.broadcastState builds full chime-triad/1 packet cleanly with pFamily + dyadic
  globalThis.Harmony = globalThis.Harmony || {};
  globalThis.Harmony.engine = Engine;
  const BitWaveFeed = require('../js/bitwave-feed.js');
  const br = BitWaveFeed.broadcastState({
    r: 1.0, rIn: 0.5, f: 2, orderN: 19, phaseRad: Math.PI / 2,
    collapseLambda: 0.5, attractKappa: 0.8, clefRoundM: 1, sentinelOctave: 4
  }, { hex: '8ADEFEDA85210125' });
  assert.equal(br.ok, true);
  assert.equal(br.packet.schema, 'chime-triad/1');
  assert.equal(br.packet.pFamily.quadrant, 2);
  assert.equal(br.packet.pFamily.bitShiftK, 16);
  assert.equal(br.packet.dyadic.clefM, 1);
  assert.equal(br.packet.dyadic.sigma, 4);

  // 4. exportStpgVec carries pFamily Phase automation lane
  const vec = Engine.exportStpgVec({
    r: 1, rIn: 0.45, f: 1, phaseRad: 0,
    formulas: { x: 'r*cos(TAU*f*t)', y: 'r*sin(TAU*f*t)', z: '0' }
  }, { rows: 32, frameCount: 4 });
  assert.equal(vec.automation.pFamily.length, 4);
  assert.equal(vec.automation.pFamily[1].quadrant, 2);
});

test('ItWave 2D Slice Goal 1: L2 Slot-0 acoustic preamble round-trip & zero-decoder STFT slot paging', () => {
  // 1. Exact 64-byte L2 byte encode/decode + CRC16 tamper rejection
  const rawL2 = Engine.encodeItWaveL2Preamble({
    rows: 128, cols: 32, slotDurS: 0.45, numSlots: 16,
    gain: 0.08, knee: 0.7, linearAxis: true, outline: true, pilots: true
  });
  assert.equal(rawL2.length, 64);
  assert.equal(rawL2[0], 0x53); // 'S'
  assert.equal(rawL2[1], 0x54); // 'T'
  const decBytes = Engine.decodeItWaveL2Bytes(rawL2);
  assert.equal(decBytes.ok, true);
  assert.equal(decBytes.fields.rows, 128);
  assert.equal(decBytes.fields.cols, 32);
  close(decBytes.fields.slotDurS, 0.45, 1e-3, 'L2 slotDurS round-trip');
  assert.equal(decBytes.fields.linearAxis, true);

  const tampered = new Uint8Array(rawL2);
  tampered[5] ^= 0x01;
  assert.equal(Engine.decodeItWaveL2Bytes(tampered).ok, false, 'corrupted L2 byte rejected by CRC16');

  // 2. End-to-end acoustic synthesis (1s Slot-0 L2 preamble + 4 shape slots) -> acoustic L2 decode -> STFT decode
  const demo = Engine.renderItWaveDemoPcm({
    profile: 'radio-narrow',
    rows: 64,
    cols: 32,
    slotDur: 0.4,
    numSlots: 4,
    includePreamble: true,
    sr: 16000
  });
  const decAcoustic = Engine.decodeItWaveL2Preamble(demo.pcm, demo.sr, { profile: 'radio-narrow', rows: 64 });
  assert.equal(decAcoustic.ok, true, 'acoustic Slot-0 L2 preamble decoded from PCM');
  assert.equal(decAcoustic.profile, 'radio-narrow');
  assert.equal(decAcoustic.fields.rows, 64);
  close(decAcoustic.fields.slotDurS, 0.4, 1e-3, 'acoustic L2 slotDurS');

  // 3. Zero-decoder STFT slot paging + Event-Cam delta plane
  const fr0 = Engine.itwaveSpectrogramFrame(demo.pcm, demo.sr, {
    profile: decAcoustic.profile,
    freqAxis: decAcoustic.freqAxis,
    rows: 64,
    cols: 48,
    slotDur: decAcoustic.fields.slotDurS,
    timeSec: 1.10, // 0.10s into Slot 0 (after 1.0s preamble)
    preambleOffsetS: 1.0,
    frameMode: 'paged',
    includePrevSlot: true
  });
  assert.equal(fr0.slotIndex, 0);
  assert.equal(fr0.slotCount, 4);
  close(fr0.scanFrac, 0.25, 1e-3, 'scanFrac at 0.10s / 0.40s === 0.25');
  assert.ok(fr0.rms > 0.1, 'decoded STFT frame carries strong signal energy');
  assert.ok(fr0.deltaPlane && fr0.deltaPlane.length === 64 * 48, 'Event-Cam deltaPlane computed');

  // Verify rankedRows are sorted descending by rowEnergy
  for (let i = 1; i < fr0.rows; i++) {
    assert.ok(
      fr0.rowEnergy[fr0.rankedRows[i - 1]] >= fr0.rowEnergy[fr0.rankedRows[i]] - 1e-6,
      'rankedRows sorted descending by rowEnergy'
    );
  }
});

test('ItWave 2D Slice Goal 2: Progressive Fourier Re-Composition Morph μ & Reversible λ: 1→0 3D Portal + Preset', () => {
  const stBase = {
    r: 1.15, rIn: 0.45, amp: 1, f: 1.5, phaseRad: 0,
    collapseLambda: 1.0, attractKappa: 0.0, itwaveMorph: 0.0,
    formulas: {
      x: 'r*morlet(u*3.2, 6*f, phase, 1)',
      y: 'r*morletIm(u*3.2, 6*f, phase, 1)',
      z: 'r*u'
    }
  };
  const sampled = Engine.sample(stBase, 128).points;
  const colPts = Engine.effectiveCurveState(stBase, sampled, { bins: 128 }).points;
  const demoFr = Engine.itwaveDemoFrame(0.25, { profile: 'mobile-air', rows: 64, cols: 64 });

  // 1. μ = 0 is zero-allocation passthrough
  const m0 = Engine.itwaveMorphCurve(stBase, colPts, demoFr, { mu: 0, bins: 128 });
  assert.equal(m0.active, false);
  assert.equal(m0.points, colPts);

  // 2. μ = 0.5 activates exact K = round(64^0.5) = 8 partials with smooth rowMask
  const mHalf = Engine.itwaveMorphCurve(Object.assign({}, stBase, { itwaveMorph: 0.5 }), colPts, demoFr, { bins: 128 });
  assert.equal(mHalf.active, true);
  assert.equal(mHalf.activePartials, 8);
  assert.equal(mHalf.totalPartials, 64);
  let activeMaskCount = 0;
  for (let p = 0; p < mHalf.rowMask.length; p++) if (mHalf.rowMask[p] > 0) activeMaskCount++;
  assert.equal(activeMaskCount, 8);
  assert.ok(mHalf.parsevalRms > 0);

  // 3. μ = 1, λ = 1 lies flat on z = 0 f(x) over the rendered spectrogram
  const mFlat = Engine.itwaveMorphCurve(Object.assign({}, stBase, { collapseLambda: 1.0, itwaveMorph: 1.0 }), colPts, demoFr, { bins: 128 });
  assert.equal(mFlat.activePartials, 64);
  for (let i = 0; i < mFlat.points.length; i++) {
    assert.equal(mFlat.points[i].z, 0, 'z === 0 identically at λ=1, μ=1');
    assert.ok(Number.isFinite(mFlat.points[i].i) && Number.isFinite(mFlat.points[i].q));
  }

  // 4. Reversible Generative Inverse Portal (Preprint Def. 2): pulling λ: 1 -> 0 at μ = 1 lifts ridges into 3D along Z!
  const m3D = Engine.itwaveMorphCurve(Object.assign({}, stBase, { collapseLambda: 0.0, itwaveMorph: 1.0 }), colPts, demoFr, { bins: 128 });
  let maxAbsZ = 0;
  for (let i = 0; i < m3D.points.length; i++) maxAbsZ = Math.max(maxAbsZ, Math.abs(m3D.points[i].z));
  close(maxAbsZ, stBase.r, 1e-3, 'pulling λ -> 0 expands ItWave partials across z ∈ [-R, +R]');

  // 5. Patch Bay PARAMS exposes `mu` cleanly
  const muCompiled = Engine.compile('mu * r');
  assert.ok(typeof muCompiled === 'function');
  const muVal = muCompiled.apply(null, Engine.paramsFor(0.5, Object.assign({}, stBase, { itwaveMorph: 0.5 })));
  close(muVal, 0.5 * stBase.r, 1e-5, 'PARAMS exposes mu to user formulas');

  // 6. Saved Preset Patch integrity in js/presets.js
  const Presets = require('../js/presets.js');
  const iwPreset = Presets.list.find((p) => p.name && p.name.indexOf('ItWave Slice') >= 0);
  assert.ok(iwPreset, 'Saved ItWave Slice preset exists in Presets.list');
  assert.equal(iwPreset.params.collapseLambda, 1.0);
  assert.equal(iwPreset.params.itwaveMorph, 1.0);
  assert.equal(iwPreset.itwave.enabled, true);
  assert.equal(iwPreset.itwave.floorWt, false);
  assert.equal(iwPreset.hints.twinMode, 'off');
  assert.equal(iwPreset.hints.seedFormula, true);
  assert.equal(iwPreset.itwave.profile, 'physical-archive');
  assert.equal(iwPreset.itwave.sourceMode, 'stft');
  assert.equal(iwPreset.itwave.outline, true);
  assert.equal(iwPreset.itwave.aspect, 'disc');
  assert.equal(iwPreset.itwave.palette, 'demod');
  assert.ok(Engine.compile(iwPreset.formulas.x) && Engine.compile(iwPreset.formulas.y) && Engine.compile(iwPreset.formulas.z));

  // 7. Plasma-Orb 24-frame demo generator + Canny sparse outline conditioning (Preprint Prop. 2)
  const pAct1 = Engine.itwavePlasmaDemoPlane(6, { rows: 64, cols: 64, totalSlots: 24 });
  const pAct2 = Engine.itwavePlasmaDemoPlane(18, { rows: 64, cols: 64, totalSlots: 24 });
  assert.equal(pAct1.tag, 'Plasma_Orb');
  assert.equal(pAct1.isCutPhase, false);
  assert.equal(pAct2.tag, 'Cut_Impact');
  assert.equal(pAct2.isCutPhase, true);
  assert.equal(pAct1.colorRgba.length, 64 * 64 * 4);

  const canny1 = Engine.cannyOutlinePlane(pAct1.plane, 64, 64);
  let denseActive = 0, sparseActive = 0, maxCanny = 0;
  for (let i = 0; i < pAct1.plane.length; i++) {
    if (pAct1.plane[i] > 0.1) denseActive++;
    if (canny1[i] > 0.1) sparseActive++;
    if (canny1[i] > maxCanny) maxCanny = canny1[i];
  }
  assert.ok(sparseActive > 20 && sparseActive < denseActive * 0.5, 'Canny outline sharply reduces active fill while keeping contours');
  assert.ok(maxCanny > 0.8, 'Canny ridges retain high normalized contrast');

  const demoPlasmaFr = Engine.itwaveDemoFrame(0.25, { profile: 'physical-archive', rows: 64, cols: 64, outline: false });
  assert.equal(demoPlasmaFr.source, 'demo-plasma');
  assert.equal(demoPlasmaFr.slotCount, 24);
  assert.ok(demoPlasmaFr.colorRgba && demoPlasmaFr.colorRgba.length === 64 * 64 * 4);

  // 8. Live Cross-Dimensional Harmonic Monad S_d(N) in gestaltMonadScore (ticks dynamically during collapse & ItWave morph, stays 8 keys)
  const gmColA = Engine.gestaltMonadScore(Object.assign({}, stBase, { collapseLambda: 1.0, itwaveMorph: 0.0 }), { playT: 0.10 });
  const gmColB = Engine.gestaltMonadScore(Object.assign({}, stBase, { collapseLambda: 1.0, itwaveMorph: 0.0 }), { playT: 0.60 });
  assert.equal(gmColA.keys.length, 8, 'preserves 8 total Gestalt Monad keys');
  assert.equal(gmColA.autoKeyId, 'collapse');
  assert.notEqual(gmColA.activeKey.formulaText, gmColB.activeKey.formulaText, 'collapsed 2D Σ Seed ticks dynamically with playT');

  const gmIwA = Engine.gestaltMonadScore(Object.assign({}, stBase, { collapseLambda: 1.0, itwaveMorph: 1.0 }), { playT: 0.10, itwaveFrame: demoPlasmaFr, itwaveMorphInfo: mFlat });
  const gmIwB = Engine.gestaltMonadScore(Object.assign({}, stBase, { collapseLambda: 1.0, itwaveMorph: 1.0 }), { playT: 0.65, itwaveFrame: demoPlasmaFr, itwaveMorphInfo: mFlat });
  assert.equal(gmIwA.autoKeyId, 'collapse');
  assert.equal(gmIwA.activeKey.parts.hasItWave, true);
  assert.equal(gmIwA.activeKey.stream.symbol, 'Φ');
  assert.notEqual(gmIwA.activeKey.formulaText, gmIwB.activeKey.formulaText, 'ItWave Morph Σ Seed ticks dynamically with playT');

  // 9. Exact Quadrature Endomorphism cos²(πμ/2) + sin²(πμ/2) === 1 & Klein V4 2D plane operator
  const e0 = Engine.itwaveEndomorphismWeights(1.0, 0.0);
  const eHalf = Engine.itwaveEndomorphismWeights(1.0, 0.5);
  const e1 = Engine.itwaveEndomorphismWeights(1.0, 1.0);
  const e3D = Engine.itwaveEndomorphismWeights(0.0, 1.0);
  close(e0.waveGain, 1.0, 1e-6, 'at λ=1, μ=0: 100% 1D wave');
  close(e0.sliceGain, 0.0, 1e-6, 'at λ=1, μ=0: 0% ItWave slice');
  close(eHalf.waveGain, Math.SQRT1_2, 1e-5, 'at λ=1, μ=0.5: exact 1/√2 quadrature balance');
  close(eHalf.sliceGain, Math.SQRT1_2, 1e-5, 'at λ=1, μ=0.5: exact 1/√2 quadrature balance');
  close(eHalf.quadratureSum, 1.0, 1e-6, 'cos² + sin² === 1');
  close(e1.waveGain, 0.0, 1e-6, 'at λ=1, μ=1: 0% wireframe clutter over ItWave');
  close(e1.sliceGain, 1.0, 1e-6, 'at λ=1, μ=1: 100% crisp ItWave render');
  close(e3D.waveGain, 1.0, 1e-6, 'at λ=0, μ=1: 3D lifted helix stays 100% visible');

  // Klein Four-Group V4 acting on 2D spectrogram plane: Conjugate flips Y, Antipodal flips (X, Y)
  const tinyPlane = new Float32Array([
    1, 0,
    0, 0
  ]); // 2x2: (p=0, c=0) = 1
  const kBoth = Engine.applyKleinV4ToPlane(tinyPlane, 2, 2, { twinMode: 'both', phaseRad: 0 });
  assert.equal(kBoth.conj[2], 1, 'Conjugate reflects (p=0,c=0) -> (p=1,c=0)');
  assert.equal(kBoth.anti[3], 1, 'Antipodal reflects (p=0,c=0) -> (p=1,c=1)');
  close(kBoth.realTrace[0], 0.5, 1e-6, 'E_+ = (P + P̄)/2');
  close(kBoth.realTrace[2], 0.5, 1e-6, 'E_+ symmetric across frequency axis');
  assert.ok(kBoth.cWeight > 0 && kBoth.aWeight > 0, 'continuous oscillator weights from Phase φ');

  // 10. 3D Unwind STFT Coupling: λ < 1 animates 3D Morlet phase/radial envelope from scanFrac,
  //     while λ === 1 remains strictly invariant on z === 0 regardless of scanFrac.
  const frScan0 = Object.assign({}, demoPlasmaFr, { scanFrac: 0.1 });
  const frScan1 = Object.assign({}, demoPlasmaFr, { scanFrac: 0.6 });
  const flatA = Engine.itwaveMorphCurve(Object.assign({}, stBase, { collapseLambda: 1.0, itwaveMorph: 1.0 }), [], frScan0, { bins: 64 });
  const flatB = Engine.itwaveMorphCurve(Object.assign({}, stBase, { collapseLambda: 1.0, itwaveMorph: 1.0 }), [], frScan1, { bins: 64 });
  assert.equal(flatA.points[16].y, flatB.points[16].y, 'λ=1 flat slice stays bit-exact invariant to scanFrac');
  assert.equal(flatA.points[16].z, 0, 'λ=1 flat slice stays strictly on z=0');

  const unwA = Engine.itwaveMorphCurve(Object.assign({}, stBase, { collapseLambda: 0.0, itwaveMorph: 1.0 }), [], frScan0, { bins: 64 });
  const unwB = Engine.itwaveMorphCurve(Object.assign({}, stBase, { collapseLambda: 0.0, itwaveMorph: 1.0 }), [], frScan1, { bins: 64 });
  let unwindDiff = 0;
  for (let wi = 0; wi < 64; wi++) {
    unwindDiff += Math.abs(unwA.points[wi].x - unwB.points[wi].x) + Math.abs(unwA.points[wi].y - unwB.points[wi].y);
  }
  assert.ok(unwindDiff > 1.0, `λ=0 3D unwind must rotate/modulate from live STFT scanFrac (diff=${unwindDiff.toFixed(3)})`);
});

test('Stage 5J-5K Triad Wire: buildTriadPacket emits Klein V4/Cos, Phase 4D, Fold, Fluid Roll, ArchDiff & Dim 4^d', () => {
  const pkt = Engine.buildTriadPacket({
    r: 1.0,
    rIn: 0.5,
    amp: 1.0,
    f: 1.0,
    orderN: 16,
    presetIndex: 17,
    collapseLambda: 0.5,
    attractKappa: 0.25,
    kleinMorph: 1.5,
    kleinCosMorph: 2.0,
    phase4dDeg: 90,
    foldCoupling: -0.5,
    conductiveModeBlend: 0.25,
    fluidRoll: 0.6,
    archDiffMorph: -1.0,
    archimedesZNorm: 0.25,
    twinMode: 'both'
  }, { widthBits: 64, domModeL: 3, regime: 'RINGING', dim4dActive: true });

  assert.equal(pkt.schema, 'chime-triad/1');
  assert.equal(pkt.preset, 17);
  assert.equal(pkt.klein.morph, 1.5);
  assert.equal(pkt.klein.cosMorph, 2.0);
  assert.equal(pkt.klein.label, '−P⇄P̄');
  assert.equal(pkt.klein.cosLabel, 'P̄');
  assert.equal(pkt.klein.alignmentTag, '4|N LOCK');
  assert.equal(pkt.phase4d.betaDeg, 90);
  assert.equal(pkt.phase4d.polarityLabel, 'QUAD 90°');
  assert.equal(pkt.fold.chi, -0.5);
  assert.equal(pkt.fold.domModeL, 3);
  assert.equal(pkt.fold.regime, 'RINGING');
  assert.equal(pkt.fluidRoll.roll, Math.fround(0.6));
  assert.ok(pkt.fluidRoll.inertiaRatio > 1.0 && pkt.fluidRoll.inertiaRatio < 1.7);
  assert.equal(pkt.archDiff.morph, -1.0);
  assert.equal(pkt.archDiff.sliceZNorm, 0.25);
  assert.equal(pkt.dim4d.active, true);
  assert.equal(pkt.dim4d.d, 2);
  assert.equal(pkt.dim4d.targetOrderN, 16);
});
