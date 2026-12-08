// Edge-case & theorem verification suite for The Vessel Calculus (docs/VESSEL-CALCULUS.md).
// Tests: spatial derivative ladder V^(0..4), unit-time modulation dV/V, boundary singularities
// (eta -> 0+, eta -> 1-), hypergeometric Lock-V series, exact 3rd-order cubic perturbation,
// telescoping (N+1)V multitudes, base-8 Sentinel shells on secp256k1, Cuban/Taxicab 1729 locks,
// RX 11 Time-Zoom BigInt modular phase entry, parallel perspective bus coherence & null poles,
// bitwise NOT vs Null +1 bridge, and deterministic ModMatrix analytical rate checks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { engine: Engine } = require('../js/engine.js');
const ModMatrix = require('../js/mod-matrix.js');

globalThis.Harmony = globalThis.Harmony || {};
globalThis.Harmony.engine = Engine;

const close = (actual, expected, eps = 1e-9, label = '') =>
  assert.ok(Math.abs(actual - expected) <= eps, `${label} expected ${expected}, got ${actual}`);

test('Vessel Calculus §1: Spatial derivative ladder V^(0..4) derives Jacobian, Archimedes ring, Triad & ±8π null', () => {
  const R = 1.2, rIn = 0.6; // eta = 0.5, alpha = 2.0, delta = 0.6
  const vc = Engine.vesselCalculus({ r: R, rIn });

  // 0th derivative: exact shell volume
  close(vc.V, (4 / 3) * Math.PI * (R ** 3 - rIn ** 3), 1e-12, 'V');

  // 1st derivative: surface areas, Jacobian eta^2, and Archimedes ring = (dR + dr) / 4
  close(vc.d1.dR, 4 * Math.PI * R * R, 1e-12, 'dV/dR');
  close(vc.d1.dr, -4 * Math.PI * rIn * rIn, 1e-12, 'dV/dr');
  close(vc.d1.jacobian, -vc.d1.dr / vc.d1.dR, 1e-12, 'Jacobian = -d1.dr / d1.dR');
  close(vc.d1.archimedesRing, Math.PI * (R * R - rIn * rIn), 1e-12, 'Archimedes ring');

  // 2nd derivative: ratio = alpha, sum/(8π) = wall thickness, reciprocals = full 1/R : 1/r : 1/Delta triad
  close(vc.d2.ratioAlpha, R / rIn, 1e-12, 'alpha from V^(2)');
  close(vc.d2.wallDelta, R - rIn, 1e-12, 'wall delta from V^(2)');
  close(vc.d2.triad.outer, 1 / R, 1e-12, 'triad outer');
  close(vc.d2.triad.inner, 1 / rIn, 1e-12, 'triad inner');
  close(vc.d2.triad.wall, 1 / (R - rIn), 1e-12, 'triad wall');

  // 3rd & 4th derivatives: pure ±8π antipodal null and exact polynomial closure
  close(vc.d3.dR3, 8 * Math.PI, 1e-12, 'd3R');
  close(vc.d3.dr3, -8 * Math.PI, 1e-12, 'd3r');
  assert.equal(vc.d3.antipodalSum, 0);
  assert.equal(vc.d4, 0);
});

test('Vessel Calculus §2: Master unit-time law dV/V = 3(dR/R) - (3η²/(1-η³))dη, exact 3rd-order ΔV & hypergeometric Lock-V', () => {
  const R = 1.0, rIn = 0.5, eta = 0.5;

  // Regime 1: Lock V equilibrium (dR = eta^2 * dr) => dV === 0 and Re(complexFreq) === 0
  const dr = 0.2;
  const dR = (eta * eta) * dr;
  const locked = Engine.vesselCalculus({ r: R, rIn }, { dR, dr, dTheta: Math.PI * 2 });
  assert.equal(locked.dynamics.isLockedV, true);
  close(locked.dynamics.dV, 0, 1e-12, 'Lock V dV = 0');
  close(locked.dynamics.dVOverV, 0, 1e-12, 'Lock V dV/V = 0');
  close(locked.dynamics.complexFreq.re, 0, 1e-12, 'pure imaginary axis under Lock V');
  close(locked.dynamics.complexFreq.im, Math.PI * 2, 1e-12, 'angular freq preserved');

  // Regime 2: Pure Sentinel homothetic scaling (dr/r = dR/R => dEta = 0) => dV/V = 3 * dR/R
  const rate = 0.35;
  const homo = Engine.vesselCalculus({ r: R, rIn }, { dR: R * rate, dr: rIn * rate });
  close(homo.dynamics.dEta, 0, 1e-12, 'dEta = 0 under homothetic scaling');
  close(homo.dynamics.shapeRate, 0, 1e-12, 'shapeRate = 0');
  close(homo.dynamics.dVOverV, 3 * rate, 1e-12, 'dV/V = 3 * rate');

  // Regime 3: General modulation verified against central finite difference of ln V(t)
  const gen = Engine.vesselCalculus({ r: 1.3, rIn: 0.65 }, { dR: 0.17, dr: -0.23 });
  const h = 1e-6;
  const vPlus = Math.log(Engine.vesselCalculus({ r: 1.3 + 0.17 * h, rIn: 0.65 - 0.23 * h }).V);
  const vMinus = Math.log(Engine.vesselCalculus({ r: 1.3 - 0.17 * h, rIn: 0.65 + 0.23 * h }).V);
  close(gen.dynamics.dVOverV, (vPlus - vMinus) / (2 * h), 1e-7, 'analytic dV/V matches central FD');

  // Exact 3rd-order cubic perturbation terminates with zero remainder
  const pert = Engine.vesselPerturbation(1.0, 0.45, 0.37, -0.19);
  assert.ok(pert.residual < 1e-12, `exact 3rd-order ΔV residual=${pert.residual}`);

  // Hypergeometric constant-volume series at default eta = 0.45 converges rapidly
  const hyp = Engine.hypergeometricLockV(1.0, 0.45, 6);
  assert.ok(hyp.terms[2].relError < 2e-4, 'k=0..2 within 0.02% at eta=0.45');
  assert.ok(hyp.terms[6].relError < 1e-8, 'k=0..6 within 1e-8 at eta=0.45');
});

test('Edge Case 1: Boundary singularities at eta -> 0+ (solid ball) and eta -> 1- (zero-thickness shell)', () => {
  // Solid ball (rIn = 0): alpha is +Infinity (0x7F800000), dV/V stays finite = 3*dR/R, no NaN leakage
  const solid = Engine.vesselCalculus({ r: 1.0, rIn: 0 }, { dR: 0.25, dr: 0 });
  assert.equal(solid.boundaryState, 'solid_ball');
  assert.equal(solid.alpha, Infinity);
  assert.equal(Engine.bitInspect(solid.alpha).hex, '0x7F800000');
  close(solid.dynamics.dVOverV, 0.75, 1e-12, 'solid ball dV/V = 3*dR/R');
  assert.equal(solid.dynamics.dVOverVSentinel, null);

  // Zero-thickness shell (rIn -> R): sensitivity & dV/V hit clean ±Infinity sentinel while raw dV remains finite!
  const thin = Engine.vesselCalculus({ r: 1.0, rIn: 1.0 }, { dR: 0.1, dr: -0.05 });
  assert.equal(thin.boundaryState, 'thin_shell_sentinel');
  assert.equal(thin.dynamics.sensitivity, Infinity);
  assert.ok(Number.isFinite(thin.dynamics.dV), 'raw dV remains finite at r = R');
  close(thin.dynamics.dV, 4 * Math.PI * (0.1 + 0.05), 1e-12, 'exact finite raw dV at thin-shell boundary');
  assert.equal(thin.dynamics.dVOverV, Infinity);
  assert.equal(thin.dynamics.dVOverVSentinel, '0x7F800000');

  // Inverted polarity (rIn > R): volume flips sign cleanly, flagged without throwing
  const inv = Engine.vesselCalculus({ r: 0.5, rIn: 0.8 });
  assert.equal(inv.boundaryState, 'inverted_polarity');
  assert.equal(inv.invertedPolarity, true);
  assert.ok(inv.V < 0);
});

test('Vessel Calculus §3: Telescoping (N+1)V multitudes, Base-8 Sentinel secp256k1 & Cuban/Taxicab 1729 locks', () => {
  // Telescoping (N+1)V stack: sum of unit-volume shells equals single outer-minus-inner formula
  const N = 1000;
  const stack = Engine.multitudeShell(0, N + 1);
  close(stack.R ** 3, N + 1, 1e-9, 'R^(3) = N + 1');
  // Adding +1V skin thickness matches 1 / (3 * R^2) = V0 / (dV/dR) asymptotically
  assert.ok(Math.abs(stack.deltaNext - stack.d1InverseApprox) / stack.deltaNext < 1e-3);

  // Base-8 Sentinel shell decomposition of secp256k1's 256-bit prime P = 2^256 - 2^32 - 977
  const secp = Engine.initSecp({});
  const oct = Engine.sentinelOctalDecomp(secp.P);
  assert.equal(oct.valid, true);
  assert.equal(oct.outerSigma, 85, '2^256 = 2 * 8^85 => Sentinel sigma = 85');
  assert.equal(oct.outerMultitude, 2, 'leading multitude is 2V');
  assert.equal(oct.cavityDeficit, String((1n << 32n) + 977n));
  close(oct.etaLog2, (32 - 256) / 3, 1e-4, 'secp256k1 cavity ratio log2(eta) ≈ -74.67');

  // Exact BigInt reconstruction from both unsigned and balanced signed base-8 digits
  let reconUnsigned = 0n;
  for (let i = oct.octalDigits.length - 1; i >= 0; i--) {
    reconUnsigned = reconUnsigned * 8n + BigInt(oct.octalDigits[i]);
  }
  assert.equal(reconUnsigned, secp.P, 'unsigned octal shells reconstruct secp256k1.P bit-exact');

  let reconSigned = 0n;
  for (let i = oct.signedDigits.length - 1; i >= 0; i--) {
    assert.ok(oct.signedDigits[i] >= -4 && oct.signedDigits[i] <= 4);
    reconSigned = reconSigned * 8n + BigInt(oct.signedDigits[i]);
  }
  assert.equal(reconSigned, secp.P, 'balanced signed octal shells reconstruct secp256k1.P bit-exact');

  // Unit-wall Cuban primes & honest boundary for non-Cuban primes
  for (const [p, expR, expInner] of [[7, 2, 1], [19, 3, 2], [37, 4, 3], [61, 5, 4], [127, 7, 6]]) {
    const chk = Engine.cubeLatticeCheck(p);
    assert.equal(chk.isCubanPrime, true, `${p} is a Cuban prime`);
    assert.equal(chk.R, expR);
    assert.equal(chk.r, expInner);
  }
  assert.equal(Engine.cubeLatticeCheck(91).isUnitWallShell, true, '91 = 6^3 - 5^3 is a unit-wall shell');
  assert.equal(Engine.cubeLatticeCheck(91).isCubanPrime, false, '91 = 7*13 is composite, not Cuban prime');
  assert.equal(Engine.cubeLatticeCheck(23).isUnitWallShell, false, '23 is prime but not a Cuban difference of cubes');

  // Taxicab 1729 Lock-V twin vessels share identical volume V = (4/3)*pi*(91/216)
  const tax = Engine.cubeLatticeCheck(1729);
  const vA = Engine.vesselCalculus({ r: tax.taxicabTwins.shellA.R, rIn: tax.taxicabTwins.shellA.rIn }).V;
  const vB = Engine.vesselCalculus({ r: tax.taxicabTwins.shellB.R, rIn: tax.taxicabTwins.shellB.rIn }).V;
  close(vA, vB, 1e-14, 'Taxicab 1729 twin shells have identical Lock-V volume');
});

test('Edge Case 3: RX 11 Time-Zoom exact BigInt modular phase entry on 256-bit secp256k1 prime', () => {
  const secp = Engine.initSecp({});
  const P = secp.P; // 2^256 - 2^32 - 977

  // Dyadic anchor t0 = 5 / 2^256 => M * t0 = 5 * P / 2^256 => frac = (5 * P mod 2^256) / 2^256
  // Note: 5 * P = 5*2^256 - 5*(2^32 + 977), so exact modular remainder is 2^256 - 5*(2^32 + 977)
  // which sits extremely close to 1.0 (zero precision collapse!).
  const micro = Engine.modularZoomPhase(P, 5n, 256, -256, 0.25);
  assert.equal(micro.regime, 'micro');
  close(micro.cyclesInView, 1.0, 1e-12, 'At zoom T = 2^-256, 256-bit prime fills ~1 cycle');
  assert.ok(micro.entryPhase > 0.999999999 && micro.entryPhase < 1.0, 'exact BigInt mod phase avoids float64 cancellation');
  close(micro.phaseAtTau, (micro.entryPhase + 0.25) % 1, 1e-12, 'phase advances cleanly across tau');

  // Exact check on smaller shift where exact decimal is known: t0 = 1/8 (shift 3), P mod 8 = (2^256 - 2^32 - 977) mod 8 = (-977 mod 8) = 7 => entryPhase = 7/8 = 0.875!
  const octPhase = Engine.modularZoomPhase(P, 1n, 3, -256, 0);
  close(octPhase.entryPhase, 0.875, 1e-15, 'P mod 8 === 7 => frac(P * 1/8) === 0.875 exact!');

  // Sub-clef zoom T = 2^-32: macro beyond horizon, yet exact strobe residual = (2^32 - 977)/2^32 preserved!
  const subClef = Engine.modularZoomPhase(P, 0n, 0, -32, 0);
  assert.equal(subClef.regime, 'macro_beyond_horizon');
  close(subClef.strobeResidualFrac, (4294967296 - 977) / 4294967296, 1e-12, 'exact -977 residual preserved at T = 2^-32');
});

test('Edge Case 2 & §5: Parallel perspective bus coherence, Parseval energy, linear delta & exact bus-null pole guard', () => {
  // 1. Orthogonal resolution of identity (E+ + E- = I) & Parseval conservation |E+|^2 + |E-|^2 = V^2
  const baseSend = { R: 1.15, rIn: 0.55, dR: 0.12, dr: -0.07, theta: 0.9, dTheta: 1.7 };
  const dry = Engine.parallelVesselBus([{ ...baseSend, op: 'P' }]);
  const realProj = Engine.parallelVesselBus([{ ...baseSend, op: 'real' }]);
  const imagProj = Engine.parallelVesselBus([{ ...baseSend, op: 'imag' }]);
  const recon = Engine.parallelVesselBus([{ ...baseSend, op: 'real' }, { ...baseSend, op: 'imag' }]);
  close(recon.B.re, dry.B.re, 1e-12, 'E+ + E- reconstructs Re(P)');
  close(recon.B.im, dry.B.im, 1e-12, 'E+ + E- reconstructs Im(P)');
  close(realProj.Vbus ** 2 + imagProj.Vbus ** 2, dry.Vbus ** 2, 1e-11, 'Parseval conservation V^2');

  // 2. Linear delta coherence across K=3 modulated parallel sends verified against finite-difference
  const sendsAt = (dt) => [
    { R: 1.1 + 0.14 * dt, rIn: 0.45 + 0.05 * dt, dR: 0.14, dr: 0.05, theta: 0.4 + 2.1 * dt, dTheta: 2.1, op: 'P', weight: 1.0 },
    { R: 0.95 - 0.08 * dt, rIn: 0.30 + 0.11 * dt, dR: -0.08, dr: 0.11, theta: 1.2 - 1.3 * dt, dTheta: -1.3, op: 'conj', weight: 0.7 },
    { R: 0.80 + 0.04 * dt, rIn: 0.25 - 0.02 * dt, dR: 0.04, dr: -0.02, theta: 2.0 + 0.9 * dt, dTheta: 0.9, op: '-P', weight: 0.5 }
  ];
  const bus0 = Engine.parallelVesselBus(sendsAt(0));
  const h = 1e-6;
  const busP = Engine.parallelVesselBus(sendsAt(h));
  const busM = Engine.parallelVesselBus(sendsAt(-h));
  close(bus0.dB.re, (busP.B.re - busM.B.re) / (2 * h), 1e-7, 'parallel bus dB.re matches central FD');
  close(bus0.dB.im, (busP.B.im - busM.B.im) / (2 * h), 1e-7, 'parallel bus dB.im matches central FD');
  assert.equal(bus0.validity, 'coherent');

  // 3. Exact Bus-Null crossing: P and -P cancel at t=0 while wet send moves (dR != 0) =>
  //    isBusNull=true, validity='null_crossing_pole', raw dB stays strictly finite & exact, no NaN!
  const nullBus = Engine.parallelVesselBus([
    { R: 1.0, rIn: 0.5, dR: 0.2, dr: 0, theta: 0.5, dTheta: 1.0, op: 'P' },
    { R: 1.0, rIn: 0.5, dR: 0.0, dr: 0, theta: 0.5, dTheta: 1.0, op: '-P' }
  ]);
  assert.equal(nullBus.isBusNull, true);
  assert.equal(nullBus.validity, 'null_crossing_pole');
  assert.equal(nullBus.sentinelHex, '0x7F800000');
  assert.ok(Number.isFinite(nullBus.dB.re) && Number.isFinite(nullBus.dB.im), 'raw bus delta stays finite at exact null');
  assert.ok(Math.hypot(nullBus.dB.re, nullBus.dB.im) > 1.0, 'wet-minus-dry delta survives cancellation');

  // 4. Inverted polarity on purely real scalar bus sum (V_bus < 0)
  const negReal = Engine.parallelVesselBus([
    { R: 0.8, rIn: 0.2, theta: 0, op: 'P' },
    { R: 1.0, rIn: 0.2, theta: 0, op: '-P' }
  ]);
  assert.equal(negReal.invertedPolarity, true);
  assert.ok(negReal.B.re < 0);

  // 5. Bitwise NOT (~P) vs Two's-Complement Null (-P) exact +1 unit quantum across 4b, 64b, 256b
  for (const [v, w] of [[8n, 4], [0xA5n, 8], [0x0123456789ABCDEFn, 64], [Engine.initSecp({}).P, 256]]) {
    const br = Engine.bitwiseNotNullBridge(v, w);
    assert.equal(br.saturated, true, `${w}b: P + (~P) === 2^N - 1`);
    assert.equal(br.exactNull, true, `${w}b: P + (-P) === 0 mod 2^N`);
    assert.equal(br.unitDelta, true, `${w}b: (-P) - (~P) === +1 mod 2^N`);
  }
});

test('Edge Case 4: Deterministic ModMatrix LFO -> Cavity r under Lock V satisfies dV/dt === 0 analytically & numerically', () => {
  const st = {
    r: 1.0, rIn: 0.5, archimedesZNorm: 0, orderN: 19, phaseRad: 0,
    f: 1, amp: 1, K: 6, a: 0.5, b: 3, n: 3, m: 2, k: 1,
    lockVolume: true,
    lockedR0: Engine.cbrt(1.0 ** 3 - 0.5 ** 3),
    archimedesAuto: true,
    toggles: { animate: false, strobeN: false }
  };

  ModMatrix.clearRoutes();
  ModMatrix.captureBase(st);
  const depth = 0.2;
  ModMatrix.addRoute('lfo1', 'rIn', 'linear', depth);

  // 1. Exact analytical LFO1 (sine, ratio=1) derivative at frozen ?static=1 playhead t0 = 0.125:
  //    rIn(t) = base + depth * span * sin(2*pi*t) => dr/dt = depth * span * 2*pi * cos(2*pi*t)
  const t0 = 0.125;
  ModMatrix.evaluate(st, t0, 0);
  const r0Now = st.r, rIn0Now = st.rIn;
  const spanRIn = (ModMatrix.TARGETS.rIn.max - ModMatrix.TARGETS.rIn.min) * 0.5;
  const drAnalytic = depth * spanRIn * (2 * Math.PI) * Math.cos(2 * Math.PI * t0);
  const etaNow = rIn0Now / r0Now;
  const dRAnalytic = (etaNow * etaNow) * drAnalytic;
  const vcAnalytic = Engine.vesselCalculus({ r: r0Now, rIn: rIn0Now }, { dR: dRAnalytic, dr: drAnalytic });
  assert.equal(vcAnalytic.dynamics.isLockedV, true);
  close(vcAnalytic.dynamics.dV, 0, 1e-12, 'analytical LFO + Lock V gives exact dV/dt = 0');

  // 2. Central finite difference across ModMatrix.evaluate at t0 ± h matches analytical rates (catches micro-step lag!)
  const h = 1e-5;
  ModMatrix.evaluate(st, t0 - h, 0);
  const rMinus = st.r, rInMinus = st.rIn;
  ModMatrix.evaluate(st, t0 + h, 0);
  const rPlus = st.r, rInPlus = st.rIn;

  const dR = (rPlus - rMinus) / (2 * h);
  const dr = (rInPlus - rInMinus) / (2 * h);
  close(dr, drAnalytic, 1e-6, 'ModMatrix FD dr/dt agrees with analytical LFO derivative');
  close(dR, dRAnalytic, 1e-6, 'ModMatrix FD dR/dt agrees with Lock-V Jacobian rate');
  const vcFd = Engine.vesselCalculus({ r: r0Now, rIn: rIn0Now }, { dR, dr });
  assert.equal(vcFd.dynamics.isLockedV, true, 'Lock-V ModMatrix sweep stays on exact dV/dt = 0 manifold');
  close(vcFd.dynamics.dVOverV, 0, 1e-6, 'dV/V = 0 under live ModMatrix Lock-V modulation');

  ModMatrix.clearRoutes();
});

test('Stage 2: Engine.tunerReadout computes exact Ratio locks, Chromatic Note + Sentinel σ without underflow, and V̇/V rate tags', () => {
  // 1. Exact 2:1 Octave Lock (R=1.0, rIn=0.5) with Lock V => 0.0¢ locked & V̇=0 tag
  const oct = Engine.tunerReadout({ r: 1.0, rIn: 0.5, f: 1, phaseRad: 0, sentinelOctave: 0, lockVolume: true }, 0, { mode: 'ratio', dR: 0.05, dr: 0.2 });
  assert.equal(oct.mode, 'ratio');
  assert.equal(oct.identity, '2:1');
  assert.equal(oct.locked, true);
  close(oct.cents, 0, 1e-4, '2:1 octave has 0¢ detune');
  close(oct.needleNorm, 0, 1e-4, 'needle dead-center');
  assert.equal(oct.saturated, false);
  assert.equal(oct.vessel.rateTag, 'V̇=0');

  // 2. Default vessel (R=1.0, rIn=0.45): +182.4¢ off 2:1 => needle saturated high, not locked
  const def = Engine.tunerReadout({ r: 1.0, rIn: 0.45, f: 1, phaseRad: 0, sentinelOctave: 0 }, 0, { mode: 'ratio' });
  assert.equal(def.locked, false);
  assert.equal(def.saturated, true);
  assert.equal(def.satDir, 1);
  assert.equal(def.needleNorm, 1);

  // 3. Chromatic Note mode at default (R=1, f=1, phase=0, sigma=0) => G2 +0¢; at Sentinel σ=+50 => G-48 +0¢ (zero underflow!)
  const g2 = Engine.tunerReadout({ r: 1.0, rIn: 0.45, f: 1, phaseRad: 0, sentinelOctave: 0 }, 0, { mode: 'note' });
  assert.equal(g2.identity, 'G2');
  assert.equal(g2.locked, true);
  assert.equal(g2.cents, 0);

  const deepSent = Engine.tunerReadout({ r: 1.0, rIn: 0.45, f: 1, phaseRad: 0, sentinelOctave: 50 }, 0, { mode: 'note' });
  assert.equal(deepSent.identity, 'G-48');
  assert.equal(deepSent.locked, true);
  assert.equal(deepSent.cents, 0);
  assert.equal(deepSent.note.octave, -48);
});

test('Stage 3: Diatonic modal Conjugate (P̄) involutions verify Dorian palindrome & Ionian <-> Phrygian', () => {
  const dor = Engine.diatonicModeConjugate('dorian');
  assert.equal(dor.isPalindrome, true);
  assert.equal(dor.conjugateMode, 'dorian');
  assert.deepEqual(dor.steps, dor.reversedSteps);

  const ion = Engine.diatonicModeConjugate('ionian');
  const phr = Engine.diatonicModeConjugate('phrygian');
  assert.equal(ion.conjugateMode, 'phrygian');
  assert.equal(phr.conjugateMode, 'ionian');
  assert.deepEqual(ion.reversedSteps, phr.steps);

  assert.equal(Engine.diatonicModeConjugate('lydian').conjugateMode, 'locrian');
  assert.equal(Engine.diatonicModeConjugate('aeolian').conjugateMode, 'mixolydian');
});

test('Stage 3: Clockwork coupling detects Adler gear-lock vs phase-slip & Osmosis coherence', () => {
  // Two identical in-phase chimes => 100% Osmosis coherence & 2/2 gear lock
  const lockCpl = Engine.clockworkCoupling([
    { key: 'A', r: 1.0, rIn: 0.5, f: 1, orderN: 12, phaseRad: 0, twinMode: 'both' },
    { key: 'B', r: 1.0, rIn: 0.5, f: 2, orderN: 18, phaseRad: 0, twinMode: 'both' }
  ], 0);
  assert.equal(lockCpl.lockedCount, 2);
  assert.equal(lockCpl.orderGcd, 6);
  assert.equal(lockCpl.orderLcm, 36);
  assert.equal(lockCpl.regime, 'osmosis');
  close(lockCpl.coherence, 1.0, 1e-6, 'in-phase chimes yield 100% osmosis coherence');

  // Detuned second chime (R=1.13 => ~211¢ detuned from 1:1) => Adler phase_slip with nonzero slipRate
  const slipCpl = Engine.clockworkCoupling([
    { key: 'A', r: 1.0, rIn: 0.5, f: 1, orderN: 19, phaseRad: 0, twinMode: 'both' },
    { key: 'B', r: 1.13, rIn: 0.5, f: 1, orderN: 23, phaseRad: 0, twinMode: 'both' }
  ], 0, { couplingK: 15 });
  assert.equal(slipCpl.cavities[1].state, 'phase_slip');
  assert.ok(slipCpl.cavities[1].slipRate > 10, 'detuned cavity slips outside Arnold tongue');
  assert.equal(slipCpl.gearedPairs, 0, 'coprime 19 & 23 act as independent CRT tumblers');
  assert.equal(slipCpl.orderLcm, 19 * 23);
});

test('Stage 3: Pollard-ρ 1x/2x cycle-lock detector catches hexagonal poles (t=1/6) & composite Order-N factors', () => {
  // Continuous 1x vs 2x lock: sin(4*pi*t) === sin(2*pi*t) at t = 0, 1/6, 1/2, 5/6
  for (const tLock of [0, 1 / 6, 0.5, 5 / 6]) {
    const rho = Engine.pollardRhoSlice({ r: 1, rIn: 0.5, orderN: 19 }, tLock);
    assert.equal(rho.continuousLock, true, `1x/2x tortoise-hare locks at t=${tLock}`);
    assert.ok(rho.continuousGap < 1e-5);
  }
  // Midpoint t = 0.25: sin(pi/2)=1 vs sin(pi)=0 => gap = 1.0 (not locked)
  const mid = Engine.pollardRhoSlice({ r: 1, rIn: 0.5, orderN: 19 }, 0.25);
  assert.equal(mid.continuousLock, false);
  close(mid.continuousGap, 1.0, 1e-5, 'tortoise-hare gap=1 at t=0.25');

  // Composite Order N = 15 at t = 1/3 => tortoise=5, hare=10 => |10-5|=5 => gcd(5, 15)=5 factor hit!
  const comp = Engine.pollardRhoSlice({ r: 1, rIn: 0.5, orderN: 15 }, 1 / 3);
  assert.equal(comp.hasCompositeFactor, true);
  assert.equal(comp.factorHit, 5);
});

test('Stage 4: sliceCalculus2D dimensional descent matches (dR+dr)V/4, exact dA/A & Cavalieri 3D reconstruction', () => {
  const R = 1.25, rIn = 0.55;
  const vc = Engine.vesselCalculus({ r: R, rIn });
  const s2 = Engine.sliceCalculus2D({ r: R, rIn }, { dR: 0.14, dr: -0.09 });

  // A = pi*(R^2 - r^2) === (1/4)*(dR V + dr V) === Archimedes ring!
  close(s2.A, vc.d1.archimedesRing, 1e-12, '2D slice seed equals 1st directional derivative of 3D seed');
  close(s2.d1.dR, 2 * Math.PI * R, 1e-12, 'dA/dR = 2*pi*R');
  close(s2.d1.dr, -2 * Math.PI * rIn, 1e-12, 'dA/dr = -2*pi*r');
  assert.equal(s2.d2.antipodalSum, 0, '2nd derivative +-TAU antipodal null');
  assert.equal(s2.d3, 0);

  // Analytic dA/A = 2(dR/R) - (2η/(1-η²))dη matches central finite difference
  const h = 1e-6;
  const aP = Math.log(Engine.sliceCalculus2D({ r: R + 0.14 * h, rIn: rIn - 0.09 * h }).A);
  const aM = Math.log(Engine.sliceCalculus2D({ r: R - 0.14 * h, rIn: rIn + 0.09 * h }).A);
  close(s2.dynamics.dAOverA, (aP - aM) / (2 * h), 1e-7, 'analytic dA/A matches FD');

  // Cavalieri / Radon vertical integral of A_ring(z) over [-R, +R] reconstructs exact 3D volume V!
  const cav = Engine.cavalieriVolume(R, rIn, 256);
  assert.ok(cav.relError < 1e-5, `Cavalieri integral reconstructs 3D V (relErr=${cav.relError})`);
});

test('Stage 4: crossChimeSlice computes exact -Infinity dB null on identical chimes & cross-phase coherence', () => {
  const stA = {
    r: 1, rIn: 0.5, amp: 1, f: 1, n: 3, m: 2, k: 1, K: 6, orderN: 19, a: 0.5, b: 3, phaseRad: 0,
    formulas: { x: 'r*cos(TAU*f*t+phase)', y: 'r*sin(TAU*f*t+phase)', z: '0' }
  };

  // Identical chimes -> exact 0x00000000 null (-Infinity dB) & +1.0 coherence
  const same = Engine.crossChimeSlice(stA, stA, 0.25, { bins: 64 });
  assert.equal(same.isExactNull, true);
  assert.equal(same.nullDb, -Infinity);
  assert.equal(same.peakResidualBits.hex, '0x00000000');
  close(same.crossCoherence, 1.0, 1e-5, 'identical chimes have +1.0 coherence');

  // 90° quadrature shift -> coherence ≈ 0, nonzero propagation residual
  const quad = Engine.crossChimeSlice(stA, Object.assign({}, stA, { phaseRad: Math.PI / 2 }), 0, { bins: 64 });
  assert.equal(quad.isExactNull, false);
  close(quad.crossCoherence, 0.0, 1e-4, '90° quadrature chimes have 0 cross-coherence');

  // 180° antipodal shift -> coherence ≈ -1.0, sum cancels while diff doubles!
  const anti = Engine.crossChimeSlice(stA, Object.assign({}, stA, { phaseRad: Math.PI }), 0, { bins: 64 });
  close(anti.crossCoherence, -1.0, 1e-4, '180° antipodal chimes have -1.0 coherence');
});

test('Stage 4: createViscoelasticTank is CFL-stable, dissipates under viscosity & refracts across cavity ring', () => {
  const tank = Engine.createViscoelasticTank({ size: 48 });

  // 1. Zero-input stays identically zero
  tank.step({ eta: 0.5, viscosity: 0.03, refractive: true, boundary: 'osmosis' });
  assert.equal(tank.metrics(0.5).energyTotal, 0);

  // 2. Drop impulse at center -> energy stays strictly finite (no CFL blow-up) & decays under viscosity
  tank.injectPulse(0, 0, 1.2, 0.1);
  const eStart = tank.metrics(0.5).energyTotal;
  assert.ok(eStart > 0.1);

  for (let s = 0; s < 120; s++) {
    tank.step({ eta: 0.5, viscosity: 0.035, refractive: true, boundary: 'wavefold' });
  }
  const mAfter = tank.metrics(0.5);
  assert.ok(Number.isFinite(mAfter.energyTotal) && Number.isFinite(mAfter.peakAbs), 'CFL-stable across 120 wavefold steps');
  assert.ok(mAfter.energyTotal < eStart, 'viscoelastic damping strictly dissipates free-decay energy');
  assert.ok(mAfter.transmissionRatio > 0.05, 'energy propagates across cavity ring into outer shell');

  // 3. Refractive two-medium wave speed differs measurably from uniform speed
  const tankRef = Engine.createViscoelasticTank({ size: 40 });
  const tankUni = Engine.createViscoelasticTank({ size: 40 });
  tankRef.injectPulse(0, 0, 1.0, 0.1);
  tankUni.injectPulse(0, 0, 1.0, 0.1);
  for (let k = 0; k < 25; k++) {
    tankRef.step({ eta: 0.5, viscosity: 0.01, refractive: true, boundary: 'osmosis' });
    tankUni.step({ eta: 0.5, viscosity: 0.01, refractive: false, boundary: 'osmosis' });
  }
  const slRef = tankRef.centerSlice().disp;
  const slUni = tankUni.centerSlice().disp;
  let maxDelta = 0;
  for (let i = 0; i < slRef.length; i++) maxDelta = Math.max(maxDelta, Math.abs(slRef[i] - slUni[i]));
  assert.ok(maxDelta > 0.01, `refractive c_in=alpha*c_out produces distinct wavefield (maxDelta=${maxDelta})`);
});

test('Stage 4b-1: All 25 real Y_l^m (l=0..4) are orthonormal on S^2 (625 inner products) & Y3,-2 peaks on Quadray vertices', () => {
  // Exact 6-point Gauss-Legendre quadrature on [-1, 1] (exact up to polynomial degree 11 >= 8)
  const glNodes = [
    -0.9324695142031521, -0.6612093864662645, -0.2386191860831969,
     0.2386191860831969,  0.6612093864662645,  0.9324695142031521
  ];
  const glWeights = [
    0.1713244923791704, 0.3607615730481386, 0.4679139345726910,
    0.4679139345726910, 0.3607615730481386, 0.1713244923791704
  ];
  const nPhi = 12;
  const dPhi = (2 * Math.PI) / nPhi;

  const gram = new Float64Array(25 * 25);
  const basis = new Float32Array(25);
  for (let ti = 0; ti < glNodes.length; ti++) {
    const w = glNodes[ti];
    const sinT = Math.sqrt(Math.max(0, 1 - w * w));
    const wt = glWeights[ti] * dPhi;
    for (let pi = 0; pi < nPhi; pi++) {
      const phi = pi * dPhi;
      const x = sinT * Math.cos(phi);
      const z = sinT * Math.sin(phi);
      Engine.sphericalHarmonicBasis25(x, w, z, basis);
      for (let a = 0; a < 25; a++) {
        for (let b = 0; b < 25; b++) {
          gram[a * 25 + b] += wt * basis[a] * basis[b];
        }
      }
    }
  }

  let maxDiagErr = 0, maxOffErr = 0;
  for (let a = 0; a < 25; a++) {
    for (let b = 0; b < 25; b++) {
      const val = gram[a * 25 + b];
      if (a === b) maxDiagErr = Math.max(maxDiagErr, Math.abs(val - 1));
      else maxOffErr = Math.max(maxOffErr, Math.abs(val));
    }
  }
  assert.ok(maxDiagErr < 1e-5, `all 25 Y_l^m have unit L2 norm on S^2 (maxDiagErr=${maxDiagErr})`);
  assert.ok(maxOffErr < 1e-5, `all 600 off-diagonal Y_l^m pairs are orthogonal (maxOffErr=${maxOffErr})`);

  // Quadray octupole Y3,-2 proportional to x*y*z hits identical positive maxima on all 4 regular tetrahedron vertices
  const s = 1 / Math.sqrt(3);
  const expectedPeak = 0.5 * Math.sqrt(105 / Math.PI) * (s * s * s);
  const quadVerts = [[s, s, s], [s, -s, -s], [-s, s, -s], [-s, -s, s]];
  for (const [qx, qy, qz] of quadVerts) {
    close(Engine.sphericalHarmonicReal(3, -2, qx, qy, qz), expectedPeak, 1e-6, 'Y3,-2 Quadray vertex peak');
  }
  // Dual (antipodal) tetrahedron vertex hits exact negative peak
  close(Engine.sphericalHarmonicReal(3, -2, -s, -s, -s), -expectedPeak, 1e-6, 'antipodal Quadray vertex negates Y3,-2');
});

test('Stage 4b-1: sphericalHarmonicSpectrum & shellMultipoleTransfer enforce exact eta^l (6*l dB/oct) filter + Zoom-Unpack', () => {
  const st = {
    r: 1, rIn: 0.5, amp: 1, f: 1, n: 3, m: 2, k: 1, K: 6, orderN: 19, a: 0.5, b: 3, phaseRad: 0,
    formulas: { x: 'r*cos(TAU*t)', y: 'r*sin(TAU*t)*cos(TAU*2*t)', z: 'r*sin(TAU*t)*sin(TAU*2*t)' }
  };
  const spec = Engine.sphericalHarmonicSpectrum(st, { maxL: 4, samples: 256 });
  assert.equal(spec.bandCount, 25);
  assert.ok(spec.totalEnergy > 0.1);
  let sumDeg = 0;
  for (let l = 0; l <= 4; l++) sumDeg += spec.degreeEnergy[l];
  close(sumDeg, spec.totalEnergy, 1e-4, 'degree energies partition total SH energy');

  // Exact T_l(eta) = eta^l transfer at eta = 0.5 -> [1, 0.5, 0.25, 0.125, 0.0625] = 0, -6, -12, -18, -24 dB!
  const flat = new Float32Array(25).fill(1.0);
  const tr = Engine.shellMultipoleTransfer(flat, 0.5, 0);
  for (let l = 0; l <= 4; l++) {
    close(tr.transferByDegree[l], Math.pow(0.5, l), 1e-6, `T_${l}(0.5) = 0.5^${l}`);
    close(tr.attenuationDbByDegree[l], -6.0205999 * l, 1e-3, `exact 6*l dB/oct rolloff for l=${l}`);
  }
  assert.ok(tr.transmissionRatio > 0 && tr.transmissionRatio < 0.25);

  // Recursive Multipole Zoom-Unpack at sigma = +1 restores 2^(+1*l) toward unity & scales volume by 2^-3 = 1/8
  const unp = Engine.shellMultipoleTransfer(flat, 0.5, 1);
  close(unp.unpackScale, 0.5, 1e-6);
  close(unp.volumeScale, 0.125, 1e-12);
  close(unp.unpacked[24], 1.0, 1e-6, 'zooming inward +1 oct at eta=0.5 fully unpacks l=4 mode');
});

test('Stage 4b-1: createSphericalWireframeGraph satisfies Euler V-E+F=2, L*1=0 nullspace, diffusion & CFL-stable wavefold', () => {
  const g1 = Engine.createSphericalWireframeGraph({ subdivisions: 1 });
  assert.equal(g1.vertexCount, 42);
  assert.equal(g1.edgeCount, 120);
  assert.equal(g1.vertexCount - g1.edgeCount + g1.faceCount, 2, 'Euler characteristic V-E+F=2 (subdiv 1)');

  const g2 = Engine.createSphericalWireframeGraph({ subdivisions: 2 });
  assert.equal(g2.vertexCount, 162);
  assert.equal(g2.edgeCount, 480);
  assert.equal(g2.vertexCount - g2.edgeCount + g2.faceCount, 2, 'Euler characteristic V-E+F=2 (subdiv 2)');

  // 1. Constant-mode nullspace L*1 = 0: uniform field has 0 Dirichlet tension & preserves mean under pure diffusion
  for (let i = 0; i < g1.vertexCount; i++) g1.injectNode(i, 0.65);
  assert.equal(g1.laplacianEnergy().dirichletEnergy, 0, 'constant mode lies in ker(L)');
  for (let s = 0; s < 20; s++) g1.step({ mode: 'diffusion', viscosity: 0, coupling: 0, diffusion: 0.08 });
  close(g1.laplacianEnergy().meanVal, 0.65, 1e-5, 'pure Graph Laplacian diffusion conserves mean');
  assert.equal(g1.laplacianEnergy().dirichletEnergy, 0);

  // 2. Heat diffusion on localized spike strictly decreases Dirichlet tension while conserving mean
  g1.reset();
  g1.injectDirection(0, 1, 0, 1.2, 0.35);
  const m0 = g1.laplacianEnergy();
  assert.ok(m0.dirichletEnergy > 0.5);
  for (let s = 0; s < 40; s++) g1.step({ mode: 'diffusion', viscosity: 0, coupling: 0, diffusion: 0.08 });
  const mDiff = g1.laplacianEnergy();
  close(mDiff.meanVal, m0.meanVal, 1e-4, 'heat diffusion conserves total charge');
  assert.ok(mDiff.dirichletEnergy < m0.dirichletEnergy * 0.25, 'Dirichlet tension strictly dissipates under diffusion');

  // 3. Conductive wave + passive C1 wavefold is CFL-stable and dissipates under viscosity
  g2.injectDirection(0.577, 0.577, 0.577, 1.4, 0.3);
  const w0 = g2.laplacianEnergy().totalEnergy;
  for (let s = 0; s < 100; s++) {
    g2.step({ mode: 'wave', boundary: 'wavefold', eta: 0.6, viscosity: 0.035, coupling: 0, speed: 0.36 });
  }
  const wEnd = g2.laplacianEnergy();
  assert.ok(Number.isFinite(wEnd.totalEnergy) && Number.isFinite(wEnd.dirichletEnergy), 'CFL-stable conductive wave');
  assert.ok(wEnd.totalEnergy < w0, 'viscous conductive wave strictly dissipates free-decay energy');
});

test('Stage 4b-2 (§5.6): cavityCollapseProfile flattens Delta(lambda)->0 & z->0, honors 0x8 pivot, kappa=1 exact null & S_k->S_{k+1}', () => {
  const st = {
    r: 1.0, rIn: 0.6, amp: 1, f: 1, n: 3, m: 2, k: 1, K: 6, orderN: 19, a: 0.5, b: 3, phaseRad: 0,
    formulas: { x: 'r*cos(TAU*t)', y: 'r*sin(TAU*t)', z: '0.4*sin(TAU*2*t)' }
  };

  // 1. Collapse lambda = 0 vs lambda = 1
  const c0 = Engine.cavityCollapseProfile(st, { hex: '8ADEFEDA85210125', lambda: 0, kappa: 0, bins: 64 });
  const c1 = Engine.cavityCollapseProfile(st, { hex: '8ADEFEDA85210125', lambda: 1, kappa: 0, bins: 64 });
  close(c0.wallThickness, 0.4, 1e-6, 'full 3D wall thickness R - r at lambda=0');
  assert.equal(c1.wallThickness, 0, 'collapsed wall thickness vanishes identically at lambda=1');
  assert.equal(c1.voidFraction, 1);
  let maxZ1 = 0;
  for (let i = 0; i < c1.bins; i++) maxZ1 = Math.max(maxZ1, Math.abs(c1.outZ[i]));
  assert.equal(maxZ1, 0, 'collapsed 2D BitWave contour has z === 0 identically at lambda=1');

  // 2. Zero-crossing pivot: 0x8 (1000) maps to exact 0.0 across entire spline
  const cz = Engine.cavityCollapseProfile(st, { hex: '8888888888888888', lambda: 1, kappa: 0, bins: 64 });
  assert.equal(cz.zeroCrossings, 16);
  for (let i = 0; i < cz.bins; i++) assert.equal(cz.bitWave[i], 0);

  // 3. Resonant Attraction kappa = 1 -> exact -Infinity dB null lock (0x00000000)
  const cLock = Engine.cavityCollapseProfile(st, { hex: '8ADEFEDA85210125', lambda: 0.5, kappa: 1.0, bins: 64 });
  assert.equal(cLock.isExactNull, true);
  assert.equal(cLock.nullDb, -Infinity);
  assert.equal(cLock.peakResidualBits.hex, '0x00000000');

  // 4. Infinite nested sphere register expansion S_k -> S_{k+1} doubles register width (64b -> 128b)
  assert.equal(c0.registerBits, 64);
  assert.equal(c0.nextOuterBits, 128);
  assert.equal(c0.expandedHex.length, 32);
});

test('Stage 4b-2 (§5.7): fourBitLockInYaw verifies bow area, -3 dB (R/sqrt(2)) cavity contact, silence->0x8 & Order-N comb', () => {
  const baseSt = {
    r: 1.0, rIn: 0.65, amp: 1, f: 1, n: 3, m: 2, k: 1, K: 6, orderN: 19, a: 0.5, b: 3, phaseRad: 0,
    formulas: { x: 'r*cos(TAU*t)', y: 'r*sin(TAU*t)', z: '0' }
  };

  // 1. Exact geometry at theta = pi/2 (playT = 0.25): A_tri = 0.5*R^2, L_hyp = sqrt(2)*R, d_mid = R/sqrt(2) (-3 dB)
  const noHit = Engine.fourBitLockInYaw(baseSt, 0.25, { bins: 128, gain: 1.8 });
  close(noHit.bowArea, 0.5, 1e-6, 'bow right-triangle area = R^2/2 at pi/2');
  close(noHit.bowHypotenuse, Math.SQRT2, 1e-6, 'bow hypotenuse = sqrt(2)*R at pi/2');
  close(noHit.dMid, Math.SQRT1_2, 1e-6, 'bow closest approach d_mid = R/sqrt(2) (-3 dB)');
  assert.equal(noHit.etaCrossesHalfPower, false, 'eta=0.65 stays strictly outside -3 dB cavity contact');
  assert.equal(noHit.cavityContact, false);

  // 2. Raising rIn above R/sqrt(2) (eta = 0.76) triggers -3 dB cavity contact at pi/2, silent at 0
  const hitSt = Object.assign({}, baseSt, { rIn: 0.76 });
  const hitAtQuarter = Engine.fourBitLockInYaw(hitSt, 0.25, { bins: 128, gain: 1.8, sweepNibbles: 16 });
  const missAtZero = Engine.fourBitLockInYaw(hitSt, 0.0, { bins: 128, gain: 1.8 });
  assert.equal(hitAtQuarter.etaCrossesHalfPower, true);
  assert.equal(hitAtQuarter.cavityContact, true);
  assert.ok(hitAtQuarter.penetration > 0.05);
  assert.equal(missAtZero.cavityContact, false, 'at theta=0, d_mid=R > rIn so bow is clear of cavity');

  // 3. Single-sweep crystallized 64-bit BitWave register is 16 valid hex nibbles with non-zero modulation
  assert.equal(hitAtQuarter.extractedHex.length, 16);
  assert.match(hitAtQuarter.extractedHex, /^[0-9A-F]{16}$/);
  assert.notEqual(hitAtQuarter.extractedHex, '8888888888888888');

  // 4. Zero-signal silence settles identically on 0x8 (1000 zero-crossing) with 0 yaw
  const silentSt = Object.assign({}, hitSt, { formulas: { x: 'r*cos(TAU*t)', y: '0', z: '0' } });
  const sil = Engine.fourBitLockInYaw(silentSt, 0.25, { bins: 128 });
  assert.equal(sil.lockMag, 0);
  assert.equal(sil.yawNorm, 0);
  assert.equal(sil.nibbleVal, 8);
  assert.equal(sil.nibbleHex, '8');
  assert.equal(sil.nibbleBin, '1000');

  // 5. Order-N modular comb stepping reports exact gcd and subgroup order
  const comb = Engine.fourBitLockInYaw(hitSt, 0.2, { modular: true, orderN: 15, stride: 3, bins: 64 });
  assert.equal(comb.modular, true);
  assert.equal(comb.gcd, 3);
  assert.equal(comb.subOrder, 5);
});

test('Stage 5B: projectTankToFloorField bridges Viscoelastic Tank into 28x72 Floor WT schema & Ghost A-B diff drive', () => {
  const tank = Engine.createViscoelasticTank({ size: 40 });
  tank.injectPulse(0, 0, 1.2, 0.12);
  const st = {
    r: 1.0, rIn: 0.5, f: 1.5, phaseRad: 0,
    floorMode: 'tank', tankBoundary: 'osmosis', tankRefractive: true,
    floorDepth: 0.7, floorSmooth: 0.3, floorSize: 0.94, floorZoomLog: 0.72,
    helicalTurbine: true,
    toggles: { animate: true, floorWt: true, ghostRef: false }
  };

  // Step 1: active synth drive produces 28x72 finite rows + velRows + non-zero tankMetrics
  const f1 = Engine.projectTankToFloorField(tank, st, 0.25, { step: true });
  assert.equal(f1.mode, 'tank');
  assert.equal(f1.slices, 28);
  assert.equal(f1.bins, 72);
  assert.equal(f1.rows.length, 28);
  assert.equal(f1.rows[14].length, 72);
  assert.equal(f1.velRows.length, 28);
  assert.ok(f1.tankMetrics.steps === 1 && f1.tankMetrics.energyTotal > 0.1);
  assert.ok(f1.slice2d && Math.abs(f1.slice2d.A - Math.PI * 0.75) < 1e-6);

  // Step 2: static frame (step: false) does not advance tank step count
  const fStatic = Engine.projectTankToFloorField(tank, st, 0.25, { step: false });
  assert.equal(fStatic.tankMetrics.steps, 1);

  // Step 3: Ghost Ref active switches drive label to cross-Chime A-B Diff
  const ptsA = Array.from({ length: 32 }, (_, i) => ({ x: 0, y: Math.sin((i / 32) * Math.PI * 2), z: 0, valid: true }));
  const ptsB = Array.from({ length: 32 }, (_, i) => ({ x: 0, y: Math.cos((i / 32) * Math.PI * 2), z: 0, valid: true }));
  st.points = ptsA;
  st.ghostPoints = ptsB;
  st.toggles.ghostRef = true;
  const fDiff = Engine.projectTankToFloorField(tank, st, 0.3, { step: true });
  assert.equal(fDiff.sourceLabel, 'TANK · A−B DIFF');
  assert.equal(fDiff.tankMetrics.steps, 2);
});

test('Stage 5C: conductiveMeshFrame couples 25-band Y_l^m + eta^l transfer into Graph Laplacian wireframe', () => {
  const graph = Engine.createSphericalWireframeGraph({ subdivisions: 2 });
  graph.injectDirection(0.577, 0.577, 0.577, 1.2, 0.3);
  const st = {
    r: 1.0, rIn: 0.5, amp: 1, f: 1, n: 3, m: 2, k: 1, K: 6, orderN: 19, a: 0.5, b: 3, phaseRad: 0,
    sentinelOctave: 0, conductiveMode: 'wave', conductiveBoundary: 'osmosis',
    formulas: { x: 'r*cos(TAU*t)', y: 'r*sin(TAU*t)', z: '0' }
  };

  const f1 = Engine.conductiveMeshFrame(graph, st, 0.25, { step: true });
  assert.equal(f1.mode, 'wave');
  assert.equal(f1.boundary, 'osmosis');
  assert.equal(f1.metrics.vertexCount, 162);
  assert.equal(f1.metrics.edgeCount, 480);
  assert.equal(f1.metrics.steps, 1);
  assert.ok(f1.metrics.dirichletEnergy > 0, 'pinged conductive mesh has nonzero Dirichlet surface-tension energy');
  assert.ok(f1.dominantBand && f1.dominantBand.label, 'reports dominant Y_l^m harmonic band');
  assert.ok(f1.transmissionPct >= 0 && f1.transmissionPct <= 100);

  // Static freeze (step: false) does not advance Graph Laplacian step count
  const fStatic = Engine.conductiveMeshFrame(graph, st, 0.25, { step: false, spectrum: f1.spectrum });
  assert.equal(fStatic.metrics.steps, 1);

  // Hold / Sculpt -> Release Snap-Back + Plasma-Orb glassHeat + custom viscosity/coupling
  const g2 = Engine.createSphericalWireframeGraph({ subdivisions: 2 });
  const stHold = Object.assign({}, st, {
    conductiveHold: true,
    conductiveViscosity: 0.012,
    conductiveCoupling: 0.0,
    conductiveBoundary: 'wavefold'
  });
  g2.injectDirection(1, 0, 0, 1.6, 0.32);
  g2.injectDirection(0, 1, 0, 1.6, 0.32);
  const fHold = Engine.conductiveMeshFrame(g2, stHold, 0.25);
  assert.equal(fHold.hold, true);
  assert.equal(fHold.metrics.steps, 0, 'conductiveHold freezes PDE so pings stack static potential');
  assert.equal(fHold.kineticNorm, 0, 'held sculpted mesh has zero kinetic release energy');
  assert.ok(fHold.potentialNorm > 0.5 && fHold.glassHeat > 0.2, 'held sculpted mesh charges glassHeat via potential tension');
  assert.equal(fHold.coupling, 0, 'supports zero strut coupling decoupling');
  assert.ok(Math.abs(fHold.viscosity - 0.012) < 1e-5, 'honors state.conductiveViscosity');

  // Release Hold -> kinetic snap-back spikes immediately!
  stHold.conductiveHold = false;
  const fRel = Engine.conductiveMeshFrame(g2, stHold, 0.25);
  assert.equal(fRel.metrics.steps, 1, 'releasing hold advances PDE step');
  assert.ok(fRel.kineticNorm > 0.2 && fRel.metrics.kineticEnergy > 0, 'releasing sculpted tension triggers kinetic snap-back spike');
  assert.ok(fRel.glassHeat > 0 && fRel.glassHeat <= 1, 'glassHeat remains smoothly bounded in [0, 1]');
});

test('Stage 5D (§5.8): throatCalculus verifies Napkin-Ring seed, Ellis Lock-V hyperbola, dV/V FD & -3 dB area peak', () => {
  const R = 1.25, r0 = 0.75; // H = sqrt(1.5625 - 0.5625) = 1.00 exact, eta = 0.6
  const tc = Engine.throatCalculus({ r: R, rIn: r0 }, { dR: 0.14, dr0: -0.09, dTheta: Math.PI });

  // 0th & 1st derivatives: exact Napkin-Ring volume & zone/pipe areas
  close(tc.H, 1.0, 1e-12, 'H = sqrt(R^2 - r0^2) = 1.0');
  close(tc.V, (4 / 3) * Math.PI, 1e-12, 'V_throat = (4/3)*pi*H^3');
  close(tc.d1.dR, 4 * Math.PI * R * 1.0, 1e-12, 'dV/dR = +A_zone = 4*pi*R*H');
  close(tc.d1.dr0, -4 * Math.PI * r0 * 1.0, 1e-12, 'dV/dr0 = -A_pipe = -4*pi*r0*H');
  close(tc.d1.jacobian, r0 / R, 1e-12, 'Lock-V Jacobian = eta (dipole l=1)');

  // Analytic dV/V = 3(dR/R) - (3*eta/(1-eta^2))*dEta matches central finite difference
  const h = 1e-6;
  const vP = Math.log(Engine.throatCalculus({ r: R + 0.14 * h, rIn: r0 - 0.09 * h }).V);
  const vM = Math.log(Engine.throatCalculus({ r: R - 0.14 * h, rIn: r0 + 0.09 * h }).V);
  close(tc.dynamics.dVOverV, (vP - vM) / (2 * h), 1e-7, 'analytic throat dV/V matches central FD');

  // Lock-V Ellis hyperbola R(r0) = sqrt(H^2 + r0^2) keeps V constant and dV === 0
  const rHyp = Engine.solveThroatLockVR(0.95, 1.0);
  close(Engine.throatCalculus({ r: rHyp, rIn: 0.95 }).V, tc.V, 1e-12, 'Ellis hyperbola preserves exact Napkin-Ring V');
  const lockStep = Engine.throatCalculus({ r: R, rIn: r0 }, { dR: (r0 / R) * 0.2, dr0: 0.2 });
  assert.equal(lockStep.dynamics.isLockedV, true, 'dR = eta * dr0 satisfies exact Lock V');

  // Hypergeometric Lock-V series 1F0(1/2; ; eta^2) converges cleanly
  assert.ok(tc.hypergeometric[6].relError < 1e-3, 'hypergeometric Lock-V converges');

  // Exact -3 dB Violin Bow critical peak at eta = 1/sqrt(2): d2V/dr0^2 === 0, A_pipe = 2*pi*R^2 (50%), aspect 1:1
  const peak = Engine.throatCalculus({ r: 1.0, rIn: Math.SQRT1_2 });
  assert.equal(peak.isHalfPowerPeak, true);
  assert.equal(peak.boundaryState, 'half_power_peak');
  close(peak.d2.dr02, 0, 1e-12, 'd2V/dr0^2 vanishes identically at eta = 1/sqrt(2)');
  close(peak.areaParityRatio, 0.5, 1e-12, 'A_pipe reaches exact 50% (-3.01 dB) of full sphere area');
  close(peak.areaParityDb, -3.0103, 1e-3, '-3.01 dB area parity');
  close(peak.pipeAspect, 1.0, 1e-12, '1:1 square pipe cylinder (H === r0) at -3 dB peak');
  assert.ok(peak.d2.dRdr0 < -10, 'nonzero mixed partial couples throat bore directly to outer rim');
});

test('Stage 5D (§5.8): bitwaveCompactSaw derives exact W(32)->W(16) hex 89ACDEEF00112356 & F->0 sawtooth cliff', () => {
  const bw = Engine.bitwaveCompactSaw({ fullNibbles: 32, bins: 128 });
  assert.equal(bw.fullBits, 128);
  assert.equal(bw.compactBits, 64);
  assert.equal(bw.compactHex, '89ACDEEF00112356', '128b->64b front-hemisphere Sine compaction matches BitWave screenshot bit-exact');
  assert.equal(bw.cliffLeftNibble, 0xF, 'peaks at 0xF (1111) just before midpoint');
  assert.equal(bw.cliffRightNibble, 0x0, 'drops to 0x0 (0000) just after midpoint');
  assert.equal(bw.cliffDrop, 15, 'full 4-bit nibble vertical cliff');
  close(bw.cliffU, 7.5 / 16, 1e-6, 'discrete F->0 cliff sits exactly halfway between nibble 7 and nibble 8');
  assert.ok(bw.sawCorrelation > 0.94, `high correlation with ideal bipolar sawtooth (r=${bw.sawCorrelation})`);
  assert.ok(bw.povCorrelation > 0.96, `near-exact match with +X (0001) front-hemisphere PoV curve (r=${bw.povCorrelation})`);
});

test('Stage 5D (§5.8): createWormholeWindchimeGraph enforces genus, L*1=0, Gauss flux balance & CFL-stable BitWave pump', () => {
  // 1. Topology checks: 6 Hex -> g=5, chi=-8; 4 Quadray -> g=3, chi=-4; 2 Antipodal -> g=1, chi=0; 1 Bore -> g=0, chi=2
  const g6 = Engine.createWormholeWindchimeGraph({ throats: 6, pipeSegs: 6 });
  assert.equal(g6.genus, 5);
  assert.equal(g6.eulerChar, -8);
  assert.equal(Engine.createWormholeWindchimeGraph({ throats: 4 }).eulerChar, -4);
  assert.equal(Engine.createWormholeWindchimeGraph({ throats: 2 }).eulerChar, 0);
  assert.equal(Engine.createWormholeWindchimeGraph({ throats: 1 }).eulerChar, 2);

  // 2. Constant-mode nullspace L*1 = 0: uniform field has exact 0 Dirichlet energy & 0 throat flux
  for (let i = 0; i < g6.vertexCount; i++) g6.injectNode(i, 0.7);
  assert.equal(g6.laplacianEnergy().dirichletEnergy, 0, 'constant mode lies in ker(L)');
  assert.equal(g6.throatFluxes().totalAbsFlux, 0, 'uniform potential produces zero Gauss flux');
  for (let s = 0; s < 20; s++) g6.step({ mode: 'diffusion', viscosity: 0, boundary: 'wavefold' });
  close(g6.laplacianEnergy().meanVal, 0.7, 1e-5, 'pure diffusion conserves total charge on multi-throat graph');

  // 3. Balanced dipole strike on paired +/- throats keeps mean charge near zero & stays CFL-stable under wavefold
  g6.reset();
  g6.pingThroat(0, 1.3); // + polarity
  g6.pingThroat(1, 1.3); // - polarity
  const eStart = g6.laplacianEnergy().totalEnergy;
  assert.ok(eStart > 0.5);
  for (let s = 0; s < 120; s++) {
    g6.step({ mode: 'wave', boundary: 'wavefold', viscosity: 0.03, pipeConductance: 1.0 });
  }
  const eEnd = g6.laplacianEnergy();
  assert.ok(Number.isFinite(eEnd.totalEnergy) && Number.isFinite(eEnd.dirichletEnergy), 'CFL-stable across 120 wavefold steps');
  assert.ok(eEnd.totalEnergy < eStart, 'damped multi-throat wave strictly dissipates free-decay energy');
  assert.ok(Math.abs(eEnd.meanVal) < 1e-4, 'balanced +/- dipole strike preserves zero net charge');

  // 4. BitWave W(N/2) alternating flux pump drives non-zero signed throat fluxes with zero DC drift
  g6.reset();
  const bw = Engine.bitwaveCompactSaw({ fullNibbles: 32, bins: 128 });
  for (let s = 0; s < 40; s++) {
    g6.step({
      mode: 'wave',
      boundary: 'osmosis',
      viscosity: 0.025,
      pipeConductance: 1.0,
      pumpProfile: bw.compactWave,
      pumpAmp: 0.16,
      playT: s / 40,
      phaseSpread: 1.0
    });
  }
  const fl = g6.throatFluxes(1.0);
  assert.ok(fl.totalAbsFlux > 0.05, 'BitWave pump excites active Gauss flux through throats');
  assert.ok(Math.abs(g6.laplacianEnergy().meanVal) < 1e-3, 'zero-DC dipole pump preserves net charge neutrality');
});

test('Stage 5D (§5.8b): Analytic Staff F_n(w) satisfies antipodal null, radial inversion a^2/w, Ramanujan series & V-NOT(Voice)', () => {
  const n = 3, a = 0.62;
  const x = 0.88, z = 0.27;
  const full = Engine.windchimeStaffPotential(x, z, { n, ringRadius: a, rotation: 0, voice: 'all', soloMix: 0 });

  // 1. Exact closed-form identity F_n(w) === ln((w^n - a^n)/(w^n + a^n))
  const r = Math.hypot(x, z), th = Math.atan2(z, x);
  const wnr = (r ** n) * Math.cos(n * th), wni = (r ** n) * Math.sin(n * th);
  const an = a ** n;
  const exactPhi = Math.log(Math.hypot(wnr - an, wni) / Math.hypot(wnr + an, wni));
  close(full.phi, exactPhi, 1e-6, 'pole sum equals closed-form ln|(w^n - a^n)/(w^n + a^n)|');

  // 2. Free Antipodal Null: rotating w by pi/n negates F_n identically => F(w) + F(w*e^{i*pi/n}) === 0
  const rot = Math.PI / n;
  const anti = Engine.windchimeStaffPotential(
    x * Math.cos(rot) - z * Math.sin(rot),
    x * Math.sin(rot) + z * Math.cos(rot),
    { n, ringRadius: a, rotation: 0 }
  );
  close(full.phi + anti.phi, 0, 1e-6, 'F_n(w) + F_n(w*e^{i*pi/n}) === 0 exact antipodal null');

  // 3. Free Radial Cavity<->Carrier Inversion: F_n(a^2/w) = F_n(w) + i*pi => Phi(a^2/w) === Phi(w)
  const invScale = (a * a) / (x * x + z * z);
  const inv = Engine.windchimeStaffPotential(x * invScale, -z * invScale, { n, ringRadius: a, rotation: 0 });
  close(inv.phi, full.phi, 1e-6, 'exact cavity<->carrier conformal mirror Phi(a^2/w) === Phi(w)');

  // 4. Exact Subtractive Voice Closure: VOICE + NOT(Voice) === V & F_mu = V - mu * NOT(Voice)
  for (const voice of ['solo0', 'pair0', 'posChoir', 'harmonic']) {
    const mid = Engine.windchimeStaffPotential(x, z, { n, ringRadius: a, voice, harmonicM: 1, soloMix: 0.65 });
    const pure = Engine.windchimeStaffPotential(x, z, { n, ringRadius: a, voice, harmonicM: 1, soloMix: 1.0 });
    close(mid.voice.phi + mid.complement.phi, mid.all.phi, 1e-12, `${voice}: Voice + NOT(Voice) === V`);
    close(mid.phi, mid.all.phi - 0.65 * mid.complement.phi, 1e-12, `${voice}: linear subtractive fader V - mu*NOT(Voice)`);
    close(pure.phi, pure.voice.phi, 1e-12, `${voice}: mu=1 isolates exact SOLO = V - NOT(Voice)`);
  }

  // 5. Ramanujan / Fourier Odd-Harmonic Series -2 * sum (a/w)^(n*(2m+1))/(2m+1) converges rapidly to exact F_n(w)
  const ser = Engine.windchimeHarmonicSeries({ n: 3, eta: 0.55, angle: 0.4, maxM: 6 });
  assert.equal(ser.terms[0].degreeL, 3);
  assert.equal(ser.terms[1].degreeL, 9);
  assert.equal(ser.terms[2].degreeL, 15);
  assert.ok(ser.absError < 1e-6, `odd-harmonic series converges tightly to closed-form F_3 (err=${ser.absError})`);

  // 6. Analytic RK2 streamline launched from + mouth #0 lands cleanly inside an opposite-polarity - mouth!
  const tr = Engine.windchimeStaffStreamline(0, 0.45, { n: 3, ringRadius: a, mouthRadius: 0.095 });
  assert.equal(tr.sourceIdx, 0);
  assert.ok(tr.sinkIdx >= 0 && tr.sinkIdx % 2 === 1, `streamline from + mouth 0 connects to odd (-) mouth (got ${tr.sinkIdx})`);
  assert.ok(tr.points.length >= 10, 'smooth multi-step RK2 curve traced across conformal sheet');
});

test('Stage 5E (§5.9): bitwaveSineHex, bitwaveNaturalFoldHex & bitwaveSeedLadder match every BITWAVE-SEED-CALCULUS.md vector bit-for-bit', () => {
  // 1. Canonical Sine & Natural Fold generators (64b & 128b)
  assert.equal(Engine.bitwaveSineHex(64), '8ADEFEDA85210125');
  assert.equal(Engine.bitwaveNaturalFoldHex(64), '89ACDEEF00112356');
  assert.equal(Engine.bitwaveNaturalFoldHex(128), '889AABCCDDEEEFFF0000111223345567');

  // 2. Full 5-rung Cyclic Z_4 Phase Ladder on 64-bit Sine
  const lad = Engine.bitwaveSeedLadder('8ADEFEDA85210125');
  assert.equal(lad.widthBits, 64);
  assert.equal(lad.nibbles, 16);
  assert.equal(lad.nyquistCycles, 8);
  assert.equal(lad.closesCyclically, true, 'rol(R_W, W) === R_W exact Z_4 closure');
  assert.equal(lad.rungs.length, 5);
  assert.equal(lad.rungs[0].hex, '8ADEFEDA85210125', '0th rung (+sin)');
  assert.equal(lad.rungs[1].hex, 'FEDA852101258ADE', '1st rung (+cos = rol(16))');
  assert.equal(lad.rungs[2].hex, '852101258ADEFEDA', '2nd rung (-sin = rol(32))');
  assert.equal(lad.rungs[3].hex, '01258ADEFEDA8521', '3rd rung (-cos = ror(16))');
  assert.equal(lad.rungs[4].hex, '8ADEFEDA85210125', '4th rung (+sin Z_4 closure)');

  // 3. Nodal Masks & Klein Four-Group V_4 + Exact +1 Null Bridge
  assert.equal(lad.nodal02Hex, '0FFFFFFF0FFFFFFF', '0th XOR 2nd isolates zero-crossings');
  assert.equal(lad.nodal13Hex, 'FFFF0FFFFFFF0FFF', '1st XOR 3rd quarter-shifted nodal mask');
  assert.equal(lad.twins.compSumHex, 'FFFFFFFFFFFFFFFF', 'P + (~P) = full-scale F...F');
  assert.equal(lad.twins.nullSumHex, '0000000000000000', 'P + (~P + 1) = exact two-complement null');
  assert.equal(lad.twins.swarNullHex, '1111111111101110', 'SWAR P + anti(P) exact bit vector');
  assert.equal(lad.twins.conjP, '52101258ADEFEDA8', 'palindrome nibble reversal P_bar');

  // 4. Spatial Gray Edge Derivative Delta_x & Width Natural Fold Delta_W
  assert.equal(lad.grayDxHex, '27311372D731137D', 'Gray spatial derivative Delta_x(Sine64)');
  assert.equal(lad.naturalFold.hex, '89ACDEEF00112356');
  assert.equal(lad.naturalFold.deltaWXorHex, '0372203585302273', 'Fold64 XOR Sine64');
  assert.equal(lad.naturalFold.deltaWSubHex, 'FECDE0147AF02231', 'Fold64 - Sine64 (mod 2^64)');
  assert.equal(lad.naturalFold.grayDxHex, '1361301F0103163E', 'Delta_x(Fold64) flags F->0 cliff');

  // 5. Inspecting the Fold64 register directly detects peak 0xF exactly at the infinity seam (index 7)
  const foldLad = Engine.bitwaveSeedLadder('89ACDEEF00112356');
  assert.equal(foldLad.grayDxHex, '1361301F0103163E');
  assert.equal(foldLad.grayPeakVal, 0xF);
  assert.equal(foldLad.grayPeakIdx, 7);
});

test('Stage 5E (§5.9): bijectiveSeedState compacts quietly when idle and kinetically unfolds Lock-V, LFO, Collapse, Mesh & Scale clauses', () => {
  // 1. Default idle state -> compact (0 unfolded kinetic clauses), 5 paired Chime <-> BitWave rungs
  const idleSt = { r: 1.0, rIn: 0.45, f: 1, orderN: 19, twinMode: 'both', toggles: {} };
  const idle = Engine.bijectiveSeedState(idleSt, { playT: 0 });
  assert.equal(idle.isCompact, true);
  assert.equal(idle.clauses.length, 0, 'quiet idle state emits zero extra kinetic clauses');
  assert.equal(idle.chimeRungs.length, 5);
  assert.equal(idle.bitwave.rungs.length, 5);
  assert.equal(idle.dEff, 3);
  assert.equal(idle.radixLabel, 'Base-8 (2³)');
  assert.equal(idle.activeNibble.idx, 0);
  assert.equal(idle.activeNibble.hex, '8');
  assert.equal(idle.activeNibble.bin, '1000');

  // 2. Live active state (Lock V + LFO routes + Collapse lambda=0.9 + Attract kappa=1 + Conductive Mesh + Sentinel sigma=2)
  const activeSt = {
    r: 1.0, rIn: 0.5, f: 1, orderN: 19, n: 3, twinMode: 'conjugate',
    lockVolume: true, collapseLambda: 0.9, attractKappa: 1.0, sentinelOctave: 2,
    toggles: { conductiveMesh: true, strobeN: true }
  };
  const active = Engine.bijectiveSeedState(activeSt, {
    playT: 0.25,
    liveRates: { dR: 0.05, dr: 0.2 },
    routes: [
      { enabled: true, src: 'lfo1', srcShort: 'L1', dst: 'rIn' },
      { enabled: true, src: 'lfo2', srcShort: 'L2', dst: 'collapseLambda' }
    ],
    conductiveInfo: { metrics: { dirichletEnergy: 1.42 }, dominantBand: { label: 'Y3,-2' } }
  });
  assert.equal(active.isCompact, false);
  const ids = active.clauses.map(c => c.id);
  assert.deepEqual(ids, ['dynamics', 'collapse', 'tension', 'scale'], 'all 4 kinetic clauses unfold cleanly in order');
  assert.ok(active.clauses[0].text.includes('V̇/V = 0') && active.clauses[0].text.includes('η² = 0.250'));
  assert.ok(active.clauses[1].text.includes('−∞ dB ★'), 'kappa=1 surfaces exact null lock inside collapse clause');
  assert.ok(active.clauses[2].text.includes('1.42') && active.clauses[2].text.includes('Y3,-2'));
  assert.ok(active.clauses[3].text.includes('Sentinel') || active.clauses[3].label.includes('Sentinel σ=2'));
  assert.ok(active.clauses[3].text.includes('Cuban ★'), 'orderN=19 surfaces Cuban prime inside scale clause');
  assert.equal(active.radixLabel, 'Base-16 × 4b');
  close(active.dEff, 1.2, 1e-5);
  assert.equal(active.activeNibble.idx, 4);
  assert.equal(active.activeNibble.hex, 'F');
  assert.ok(active.twinAlgebra.chime.includes('P̄ Conj'));

  // 3. Natural Fold preview mode switches Side B to 89ACDEEF00112356 and unfolds Fold Delta_W clause
  const fold = Engine.bijectiveSeedState(idleSt, { playT: 0.5, foldPreview: true });
  assert.equal(fold.bitwave.hex, '89ACDEEF00112356');
  assert.equal(fold.isCompact, false);
  assert.equal(fold.clauses[0].label, 'Fold Δ_W');
  assert.equal(fold.activeNibble.idx, 8);
  assert.equal(fold.activeNibble.hex, '0', 'index 8 right after infinity cliff is 0x0');
});

test('Stage 5F (§5.10): selfSimilarDimensionState unifies Supergolden ψ (d=3), Golden φ (d=2) & Octave 2 (d=1) under 1 - η^d = η', () => {
  const PHI = (1 + Math.sqrt(5)) / 2;
  const PSI = (1 / 3) + Math.cbrt((29 + 3 * Math.sqrt(93)) / 54) + Math.cbrt((29 - 3 * Math.sqrt(93)) / 54);

  // d = 3 (lambda = 0) -> Supergolden psi: psi^3 = psi^2 + 1, 1 - eta^3 = eta, cavity/shell === eta^2 (Lock-V Jacobian!)
  const s3 = Engine.selfSimilarDimensionState(1.0, 1 / PSI, 0);
  close(s3.dEff, 3, 1e-12);
  close(s3.alphaStar, PSI, 1e-12, 'd=3 root is exact Supergolden psi');
  close(s3.shellFractionStar, s3.etaStar, 1e-12, '1 - eta^3 === eta at Supergolden vessel');
  close(s3.cavityToShellStar, s3.jacobianStar, 1e-12, 'V_cavity / V_shell === eta^2 Lock-V Jacobian');
  assert.equal(s3.isLocked, true);
  assert.equal(s3.nearestAnchor.id, 'd3');
  assert.equal(s3.nearestAnchor.locked, true);

  // d = 2 (lambda = 0.5) -> Golden phi: phi^2 = phi + 1, 1 - eta^2 = eta, cavity/shell === eta
  const s2 = Engine.selfSimilarDimensionState(1.0, 1 / PHI, 0.5);
  close(s2.dEff, 2, 1e-12);
  close(s2.alphaStar, PHI, 1e-12, 'd=2 root is exact Golden phi');
  close(s2.shellFractionStar, s2.etaStar, 1e-12, '1 - eta^2 === eta at Golden ring');
  close(s2.cavityToShellStar, s2.jacobianStar, 1e-12, 'A_cavity / A_ring === eta Jacobian');
  assert.equal(s2.isLocked, true);
  assert.equal(s2.nearestAnchor.id, 'd2');

  // d = 1 (lambda = 1.0) -> Octave 2:1: 1 - eta = eta => eta = 0.5
  const s1 = Engine.selfSimilarDimensionState(1.0, 0.5, 1.0);
  close(s1.dEff, 1, 1e-12);
  close(s1.alphaStar, 2.0, 1e-12, 'd=1 root is exact Octave 2:1');
  close(s1.shellFractionStar, 0.5, 1e-12);
  close(s1.cavityToShellStar, 1.0, 1e-12);
  assert.equal(s1.isLocked, true);
  assert.equal(s1.nearestAnchor.id, 'd1');

  // Intermediate continuous dimension d = 2.5 (lambda = 0.25) satisfies a^d - a^(d-1) - 1 === 0 to machine precision
  const sMid = Engine.selfSimilarDimensionState(1.0, 0.65, 0.25);
  close(sMid.dEff, 2.5, 1e-12);
  close(Math.pow(sMid.alphaStar, 2.5) - Math.pow(sMid.alphaStar, 1.5), 1.0, 1e-12, 'continuous Newton root exact at d=2.5');
  close(sMid.cavityToShellStar, sMid.jacobianStar, 1e-12, 'exact Jacobian conservation holds for all continuous d');
});

test('Stage 5F (§5.10): gestaltMonadScore auto-arranges fewest-accidentals musical keys and honors manual key pins', () => {
  const base = { r: 1.0, rIn: 0.45, f: 1, orderN: 19, twinMode: 'both', toggles: {} };

  // 1. Resting default -> Key V3
  const mV3 = Engine.gestaltMonadScore(base, { playT: 0.25 });
  assert.equal(mV3.isAuto, true);
  assert.equal(mV3.autoKeyId, 'V3');
  assert.equal(mV3.activeKeyId, 'V3');
  assert.equal(mV3.keys.length, 8);
  assert.equal(mV3.activeKey.stream.digits, '8ADEFEDA85210125');
  assert.equal(mV3.activeKey.stream.lockedCount, 5);

  // 2. Lock V active -> Auto Key shifts to lockV
  const mLock = Engine.gestaltMonadScore(Object.assign({}, base, { lockVolume: true }), { playT: 0 });
  assert.equal(mLock.autoKeyId, 'lockV');

  // 3. Conjugate Twin -> Auto Key shifts to conj (P_bar)
  const mConj = Engine.gestaltMonadScore(Object.assign({}, base, { twinMode: 'conjugate' }), { playT: 0 });
  assert.equal(mConj.autoKeyId, 'conj');
  assert.equal(mConj.activeKey.stream.digits, '52101258ADEFEDA8');

  // 4. Antipodal Twin -> Auto Key shifts to null (-P) with all 16 zeros locked
  const mNull = Engine.gestaltMonadScore(Object.assign({}, base, { twinMode: 'antipodal' }), { playT: 0 });
  assert.equal(mNull.autoKeyId, 'null');
  assert.equal(mNull.activeKey.stream.digits, '0000000000000000');
  assert.equal(mNull.activeKey.stream.lockedCount, 16);

  // 5. Supergolden vessel (rIn = 1/psi) -> Auto Key shifts to selfSim (1 - eta^d = eta) with converged psi digits!
  const PSI = (1 / 3) + Math.cbrt((29 + 3 * Math.sqrt(93)) / 54) + Math.cbrt((29 - 3 * Math.sqrt(93)) / 54);
  const mPsi = Engine.gestaltMonadScore(Object.assign({}, base, { rIn: 1 / PSI }), { playT: 0 });
  assert.equal(mPsi.autoKeyId, 'selfSim');
  assert.equal(mPsi.activeKey.stream.symbol, 'ψ');
  assert.equal(mPsi.activeKey.stream.digits, '1.465571231876768');
  assert.equal(mPsi.activeKey.stream.lockedCount, mPsi.activeKey.stream.digits.length, 'exact psi lock illuminates all digits');

  // 6. Collapse lambda = 0.5 -> Auto Key shifts to collapse (d = 2.00)
  const mCol = Engine.gestaltMonadScore(Object.assign({}, base, { collapseLambda: 0.5 }), { playT: 0 });
  assert.equal(mCol.autoKeyId, 'collapse');
  assert.equal(mCol.activeKey.parts.d, '2.00');

  // 7. Sentinel sigma = 2 -> Auto Key shifts to clef (8^+2)
  const mClef = Engine.gestaltMonadScore(Object.assign({}, base, { sentinelOctave: 2 }), { playT: 0 });
  assert.equal(mClef.autoKeyId, 'clef');
  assert.equal(mClef.activeKey.stream.scalar, '0x40490FDB');

  // 8. Conductive Mesh / Fold preview -> Auto Key shifts to delta (delta_0 <-> infinity)
  const mDelta = Engine.gestaltMonadScore(base, { playT: 0, foldPreview: true });
  assert.equal(mDelta.autoKeyId, 'delta');
  assert.equal(mDelta.activeKey.stream.digits, '1361301F0103163E');
  assert.equal(mDelta.activeKey.stream.activeIdx, 7);

  // 9. Manual pinnedKey overrides activeKeyId while preserving autoKeyId detection
  const mPin = Engine.gestaltMonadScore(Object.assign({}, base, { lockVolume: true }), { playT: 0, pinnedKey: 'conj' });
  assert.equal(mPin.isAuto, false);
  assert.equal(mPin.autoKeyId, 'lockV');
  assert.equal(mPin.activeKeyId, 'conj');
});

test('Stage 5G (§5.10.4): mediumTimbreState unifies Oxygen, Eikonal Tank (s = -gamma + i*omega, Q, N_obs) & Conductive Mesh inside Gestalt Monad', () => {
  const base = { r: 1.0, rIn: 0.5, f: 1.0, floorMode: 'tank', floorSmooth: 0.25, tankBoundary: 'wavefold', tankRefractive: true, toggles: {} };

  // 1. Lossless Oxygen vessel (no tank/mesh active) -> gamma = 0, Q = Infinity, observableCycles = Infinity
  const oxy = Engine.mediumTimbreState(base);
  assert.equal(oxy.activeMedium, 'oxygen');
  assert.equal(oxy.gamma, 0);
  assert.equal(oxy.Q, Infinity);
  assert.equal(oxy.overdamped, false);
  assert.equal(oxy.observableCycles, Infinity);

  // 2. Active Eikonal Tank -> finite gamma, exact refractive c_in/c_out = alpha = 2.0, Q > 0.5, wavefold & cycle observability
  const tankSt = Object.assign({}, base, { toggles: { floorWt: true } });
  const tankInfo = {
    viscosity: 0.03,
    refractive: true,
    boundary: 'wavefold',
    metrics: { energyTotal: 4.5, transmissionRatio: 0.64, peakAbs: 1.05 }
  };
  const mTank = Engine.mediumTimbreState(tankSt, { tankInfo });
  assert.equal(mTank.activeMedium, 'tank');
  close(mTank.refractiveIndex, 2.0, 1e-5, 'refractive c_in/c_out equals V^(2) pitch ratio alpha = R/r');
  assert.ok(mTank.gamma > 0.03 && mTank.gamma < 0.05);
  assert.equal(mTank.overdamped, false);
  assert.equal(mTank.wavefolding, true, 'peakAbs > 0.85 triggers passive brass/reed wavefolding');
  assert.ok(mTank.observableCycles > 1, `strong drive completes multiple observable cycles (N_obs=${mTank.observableCycles})`);
  close(mTank.minAmpForOneCycle, 0.0625 * Math.exp(Math.PI / mTank.Q), 1e-4, 'A_min * exp(pi/Q) exact 1-cycle amplitude threshold');

  // 3. Very high viscosity -> overdamped cutoff (Q <= 0.5 => 0 observable cycles & infinite 1-cycle threshold)
  const thickTank = Engine.mediumTimbreState(tankSt, {
    tankInfo: { viscosity: 0.42, refractive: true, boundary: 'osmosis', metrics: { energyTotal: 0.5, transmissionRatio: 0.2, peakAbs: 0.5 } }
  });
  assert.equal(thickTank.overdamped, true);
  assert.equal(thickTank.observableCycles, 0);
  assert.equal(thickTank.minAmpForOneCycle, Infinity);

  // 4. gestaltMonadScore auto-shifts to s = -gamma + i*omega inside delta key when Eikonal Tank is live
  const monadTank = Engine.gestaltMonadScore(
    Object.assign({}, tankSt, { rIn: 0.45 }), // avoid selfSim 2:1 lock so tank key takes priority cleanly
    { playT: 0, tankInfo }
  );
  assert.equal(monadTank.autoKeyId, 'delta');
  assert.equal(monadTank.activeKey.clef, 's=−γ+iω');
  assert.equal(monadTank.activeKey.stream.symbol, 'Q');
  assert.ok(monadTank.activeKey.parts.tank === true && monadTank.activeKey.parts.wavefolding === true);

  // 5. Tank + Conductive Mesh active simultaneously -> activeMedium === 'tank_mesh'
  const both = Engine.gestaltMonadScore(
    Object.assign({}, tankSt, { rIn: 0.45, toggles: { floorWt: true, conductiveMesh: true } }),
    { playT: 0, tankInfo, conductiveInfo: { metrics: { dirichletEnergy: 2.8, peakAbs: 0.4 }, transmissionPct: 35, dominantBand: { label: 'Y3,-2' } } }
  );
  assert.equal(both.medium.activeMedium, 'tank_mesh');
  assert.equal(both.activeKey.parts.tank, true);
  assert.equal(both.activeKey.parts.mesh, true);
  assert.equal(both.activeKey.parts.dirE, '2.80');
});

test('Stage 5H (§5.11): stateSpaceScale couples Ξ = 2^σ·T, Observer Lock (σ + log₂T = 0) across 64 octaves, Radiance Φ & CFL-safe PDEs', () => {
  const base = {
    r: 1.0, rIn: 0.45, amp: 1.0, f: 1.0, n: 3, m: 2, k: 1, K: 6, orderN: 19, a: 0.5, b: 3, phaseRad: 0,
    formulas: { x: 'r*cos(TAU*f*t)', y: 'r*sin(TAU*f*t)', z: '0' },
    floorZoomLog: 0.7295, floorTimeOct: 0, sentinelOctave: 0, toggles: {}
  };

  // 1. Default idle state -> exact 1.0x identity across clock, radiance & PDE step (zero regression)
  const idle = Engine.stateSpaceScale(base);
  assert.equal(idle.isIdle, true);
  assert.equal(idle.floorZoomActive, false);
  assert.equal(idle.xi, 1);
  assert.equal(idle.clockRate, 1);
  assert.equal(idle.radiancePotential, 1);
  assert.equal(idle.pdeStepScale, 1);
  close(idle.radianceFlux, 0.45 * 0.45, 1e-6, 'baseline radianceFlux equals exact eta^2');

  // 2. Dyadic Sentinel octave doubling (σ = +3 -> Ξ = 8x, clockRate = 8x, elevated radiance Φ > 1)
  const oct3 = Engine.stateSpaceScale(Object.assign({}, base, { sentinelOctave: 3 }));
  assert.equal(oct3.xi, 8);
  assert.equal(oct3.clockRate, 8);
  assert.equal(oct3.regime, 'meso');
  assert.ok(oct3.radiancePotential > 1.4, `positive Sentinel elevates radiance potential (got ${oct3.radiancePotential})`);
  assert.ok(oct3.radianceFlux > idle.radianceFlux);

  // 3. Extreme Sentinel (+32 & +64) hits Observer Horizon without blowing up, then exact Observer Lock (σ + log₂T = 0) restores Ξ = 1.00x!
  const hor32 = Engine.stateSpaceScale(Object.assign({}, base, { sentinelOctave: 32 }));
  assert.equal(hor32.regime, 'horizon');
  assert.equal(hor32.beyondHorizon, true);
  assert.ok(Number.isFinite(hor32.clockRate) && hor32.clockRate <= 19, 'horizon clock rate stays bounded against frame aliasing');

  const lock64 = Engine.stateSpaceScale(Object.assign({}, base, { sentinelOctave: 64, floorTimeOct: -64, xiLock: true }));
  assert.equal(lock64.log2Xi, 0);
  assert.equal(lock64.xi, 1);
  assert.equal(lock64.clockRate, 1);
  assert.equal(lock64.isObserverLocked, true);
  assert.equal(lock64.regime, 'locked');
  assert.ok(lock64.radiancePotential > 2.2, 'Observer Lock preserves full 64-octave Sentinel radiance potential Φ');

  // 4. Micro Floor Time-Zoom (T = 100ms, σ = 0) -> micro slow-motion clockRate & fractal grid subdivision without dragging cavity
  const micro = Engine.stateSpaceScale(Object.assign({}, base, { floorZoomLog: Engine.floorZoomLogFromSec(0.1) }));
  assert.equal(micro.regime, 'micro');
  assert.equal(micro.floorZoomActive, true);
  close(micro.xi, 0.05, 1e-3, '100ms / 2.00s reference gives 0.05x micro granularity');
  assert.ok(micro.pdeStepScale < 0.5 && micro.pdeStepScale >= 0.16, 'micro-zoom slows PDE propagation smoothly');
  assert.ok(micro.gridMajorStep >= 0.5 && micro.gridMajorStep <= 1.0);

  // 5. Conductive Laplace Mesh & Eikonal Tank stay 100% CFL-stable under +64 Sentinel radiance & micro-zoom
  const graph = Engine.createSphericalWireframeGraph({ subdivisions: 2 });
  graph.injectDirection(1, 0, 0, 1.0, 0.35);
  let meshInfo;
  const hiSt = Object.assign({}, base, { sentinelOctave: 64, floorTimeOct: -64 });
  for (let i = 0; i < 20; i++) {
    meshInfo = Engine.conductiveMeshFrame(graph, hiSt, i / 20);
  }
  assert.ok(Number.isFinite(meshInfo.metrics.dirichletEnergy) && meshInfo.metrics.peakAbs < 5, 'Laplace mesh remains CFL-stable under +64 radiance');
  assert.ok(meshInfo.radiancePotential > 2.2);

  const tank = Engine.createViscoelasticTank({ size: 32 });
  tank.injectPulse(0, 0, 0.9, 0.16);
  let tankField;
  for (let j = 0; j < 15; j++) {
    tankField = Engine.projectTankToFloorField(tank, hiSt, j / 15, { slices: 12, bins: 24 });
  }
  assert.ok(Number.isFinite(tankField.tankMetrics.energyTotal) && tankField.tankMetrics.peakAbs < 5, 'Eikonal tank remains CFL-stable under +64 radiance');

  // 6. gestaltMonadScore surfaces Ξ = 2^σ·T & LOCK ★ inside the 8^σ·T key while keeping 8 total keys
  const mLock = Engine.gestaltMonadScore(Object.assign({}, base, { sentinelOctave: 32, floorTimeOct: -32, xiLock: true }), { playT: 0 });
  assert.equal(mLock.keys.length, 8);
  assert.equal(mLock.autoKeyId, 'clef');
  assert.equal(mLock.activeKey.clef, '8^32·T');
  assert.equal(mLock.activeKey.parts.hasT, true);
  assert.equal(mLock.activeKey.parts.locked, true);
  assert.equal(mLock.activeKey.stream.symbol, 'Ξ');
  assert.ok(mLock.activeKey.stream.scalar.includes('LOCK ★'));
});

test('Stage 5I (§5.10.6): archimedesSliceState & live Cavalieri seed wiring in gestaltMonadScore', () => {
  const hollow = {
    r: 1.0,
    rIn: 0.5,
    f: 1.0,
    orderN: 19,
    twinMode: 'conjugate',
    archimedesAuto: false,
    archimedesZNorm: 0,
    toggles: { resonanceMode: true, strobeN: true }
  };

  // 1. Exact Cavalieri endpoints & complement conservation (V_swept + V_rem === totalV)
  const atSouth = Engine.archimedesSliceState(Object.assign({}, hollow, { archimedesZNorm: -1 }), 0);
  const atEq = Engine.archimedesSliceState(Object.assign({}, hollow, { archimedesZNorm: 0 }), 0);
  const atNorth = Engine.archimedesSliceState(Object.assign({}, hollow, { archimedesZNorm: 1 }), 0);
  const exactV = (4 / 3) * Math.PI * (1 - 0.125);

  close(atSouth.totalV, exactV, 1e-5);
  close(atSouth.sweptV, 0, 1e-5, 'south pole z=-R has 0 swept volume');
  close(atSouth.remV, exactV, 1e-5, 'south pole complement equals full V');
  assert.equal(atSouth.regime, 'pole');

  close(atEq.sweptV, exactV / 2, 1e-5, 'equator z=0 splits vessel volume exactly 50/50');
  close(atEq.remV, exactV / 2, 1e-5);
  close(atEq.sweptFrac, 0.5, 1e-5);
  assert.equal(atEq.atEquator, true);
  assert.equal(atEq.inCavitySpan, true);
  assert.equal(atEq.regime, 'corridor');
  assert.equal(atEq.regimeLabel, 'z=0');

  close(atNorth.sweptV, exactV, 1e-5, 'north pole z=+R recovers exact 3D seed V');
  close(atNorth.remV, 0, 1e-5);
  close(atNorth.sweptFrac, 1, 1e-5);

  // 2. Archimedes Constant-Area Corridor invariance across |z| <= r & exact dV_swept/dz === A_slice(z)
  const ringArea = Math.PI * (1 - 0.25);
  const corr1 = Engine.archimedesSliceState(Object.assign({}, hollow, { archimedesZNorm: 0.2 }), 0);
  const corr2 = Engine.archimedesSliceState(Object.assign({}, hollow, { archimedesZNorm: -0.35 }), 0);
  close(corr1.areaRing, ringArea, 1e-5);
  close(corr2.areaRing, ringArea, 1e-5);
  close(corr1.areaFrac, 1.0, 1e-5);
  close(corr1.sweptV + corr1.remV, exactV, 1e-5);
  assert.equal(corr1.regime, 'corridor');
  assert.equal(corr1.regimeLabel, 'RING');

  // Exact analytical corridor volume fraction = 3*eta*(1+eta) / (2*(1+eta+eta^2))
  const eta = 0.5;
  const expectedCorrFrac = (3 * eta * (1 + eta)) / (2 * (1 + eta + eta * eta));
  close(corr1.corridorVolFrac, expectedCorrFrac, 1e-5);

  // Finite-difference check of Fundamental Theorem of Calculus: dV_swept/dz == A_slice(z)
  const eps = 1e-3;
  const solid = { r: 1.0, rIn: 0, archimedesAuto: false, archimedesZNorm: 0.46, toggles: { resonanceMode: true } };
  const sMid = Engine.archimedesSliceState(solid, 0);
  const sPlus = Engine.archimedesSliceState(Object.assign({}, solid, { archimedesZNorm: 0.46 + eps }), 0);
  const sMinus = Engine.archimedesSliceState(Object.assign({}, solid, { archimedesZNorm: 0.46 - eps }), 0);
  const fdRate = (sPlus.sweptV - sMinus.sweptV) / (2 * eps);
  close(fdRate, sMid.areaRing, 1e-3, 'dV_swept/dz equals live Archimedes cap area pi*(R^2 - z^2)');
  close(sMid.areaRing, Math.PI * (1 - 0.46 * 0.46), 1e-5);
  assert.equal(sMid.regime, 'cap');
  assert.equal(sMid.inCavitySpan, false);

  // 3. gestaltMonadScore auto-shifts V3 into live A(z) when Resonance is active (even with Order N & Conjugate active)
  const mCap = Engine.gestaltMonadScore(
    Object.assign({}, solid, { twinMode: 'conjugate', toggles: { resonanceMode: true, strobeN: true } }),
    { playT: 0 }
  );
  assert.equal(mCap.keys.length, 8, 'keeps 8 total Gestalt Monad keys');
  assert.equal(mCap.autoKeyId, 'V3');
  assert.equal(mCap.activeKey.clef, 'A(z)');
  assert.equal(mCap.activeKey.parts.hasSlice, true);
  assert.equal(mCap.activeKey.parts.inCavitySpan, false);
  assert.equal(mCap.activeKey.stream.symbol, '∫A');
  assert.ok(mCap.activeKey.formulaText.includes('π(R² − z²)'));
  assert.ok(mCap.activeKey.stream.scalar.includes('CAP'));

  // Default hollow cavity (rIn = 0.45, off self-similar locks) auto-selects V3 -> A(z) RING corridor
  const mRing = Engine.gestaltMonadScore(
    Object.assign({}, hollow, { rIn: 0.45, archimedesZNorm: 0.25 }),
    { playT: 0 }
  );
  assert.equal(mRing.autoKeyId, 'V3');
  assert.equal(mRing.activeKey.clef, 'A(z)');
  assert.equal(mRing.activeKey.parts.inCavitySpan, true);
  assert.ok(mRing.activeKey.formulaText.includes('π(R² − r²)'));
  assert.ok(mRing.activeKey.stream.scalar.includes('RING'));
  assert.equal(mRing.slice.active, true);

  // At exact 2:1 Octave lock (rIn = 0.5), auto key respects selfSim while pinning V3 still exposes A(z) RING
  const mRingPin = Engine.gestaltMonadScore(
    Object.assign({}, hollow, { archimedesZNorm: 0.25 }),
    { playT: 0, pinnedKey: 'V3' }
  );
  assert.equal(mRingPin.autoKeyId, 'selfSim');
  assert.equal(mRingPin.activeKey.clef, 'A(z)');
  assert.equal(mRingPin.activeKey.parts.inCavitySpan, true);

  // 4. With Resonance OFF, V3 remains the classic static volumetric seed
  const mOff = Engine.gestaltMonadScore(
    Object.assign({}, hollow, { toggles: {} }),
    { playT: 0, pinnedKey: 'V3' }
  );
  assert.equal(mOff.activeKey.clef, 'V₃');
  assert.equal(mOff.activeKey.parts.hasSlice, false);
  assert.equal(mOff.activeKey.stream.symbol, 'R64');
  assert.equal(mOff.slice.active, false);
});
