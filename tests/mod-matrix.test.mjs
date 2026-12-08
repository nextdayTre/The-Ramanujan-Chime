import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { engine: Engine } = require('../js/engine.js');
const ModMatrix = require('../js/mod-matrix.js');

// Ensure Engine is exposed on globalThis.Harmony for ModMatrix.evaluate
globalThis.Harmony = globalThis.Harmony || {};
globalThis.Harmony.engine = Engine;

test('ModMatrix waveform primitives are deterministic and bounded in [-1, 1]', () => {
  for (const wave of ['sine', 'tri', 'saw', 'sq']) {
    for (const p of [0, 0.125, 0.25, 0.5, 0.75, 0.999]) {
      const v = ModMatrix.evalWave(wave, p);
      assert.ok(Number.isFinite(v), `${wave}(${p}) should be finite`);
      assert.ok(v >= -1.0001 && v <= 1.0001, `${wave}(${p})=${v} out of [-1,1]`);
    }
  }
  assert.ok(Math.abs(ModMatrix.evalWave('sine', 0.25) - 1) < 1e-12);
  assert.ok(Math.abs(ModMatrix.evalWave('tri', 0.25) - 1) < 1e-12);
  assert.ok(Math.abs(ModMatrix.evalWave('tri', 0.75) - (-1)) < 1e-12);
});

test('ModMatrix logical operators shape signals deterministically', () => {
  assert.ok(Math.abs(ModMatrix.applyOperator('cos', 0, {}) - 1) < 1e-12);
  assert.ok(Math.abs(ModMatrix.applyOperator('cos', 1, {}) - (-1)) < 1e-12);
  assert.ok(Math.abs(ModMatrix.applyOperator('jacobian', -0.5, {}) - (-0.25)) < 1e-12);
  assert.equal(ModMatrix.applyOperator('gate8', 0, { nibble: 8 }), 1);
  assert.equal(ModMatrix.applyOperator('gatePlat', 0.7, { sliceZ: 0.2, eta: 0.45 }), 0.7);
  assert.equal(ModMatrix.applyOperator('gatePlat', 0.7, { sliceZ: 0.8, eta: 0.45 }), 0);
});

test('ModMatrix two-pass entanglement chains LFO -> Phase -> Slice z/R and restores base cleanly on clear', () => {
  const st = {
    r: 1.0,
    rIn: 0.45,
    archimedesZNorm: 0,
    orderN: 19,
    phaseRad: 0,
    f: 1.0,
    amp: 1.0,
    K: 6,
    a: 0.5,
    b: 3,
    n: 3,
    lockVolume: false,
    lockedR0: 0.96868,
    archimedesAuto: true,
    toggles: { animate: false, strobeN: false }
  };

  ModMatrix.clearRoutes();
  ModMatrix.captureBase(st);

  // Zero routes = zero mutation
  const idle = ModMatrix.evaluate(st, 0.25, 0.016);
  assert.equal(idle.active, false);
  assert.equal(st.phaseRad, 0);
  assert.equal(st.archimedesZNorm, 0);

  // Chain: LFO1 (sine at playT=0.25 -> +1) -> phaseDeg (+90 deg) -> tap_phase (+0.5) -> cos(pi*0.5)=0 -> sliceZ
  ModMatrix.addRoute('lfo1', 'phaseDeg', 'linear', 0.5);
  ModMatrix.addRoute('tap_phase', 'archimedesZNorm', 'sin', 1.0);

  const res = ModMatrix.evaluate(st, 0.25, 0.016);
  assert.equal(res.active, true);
  assert.equal(res.changed, true);
  assert.ok(Math.abs((st.phaseRad * 180 / Math.PI) - 90) < 1e-6, 'LFO1 at t=0.25 with 0.5 depth drives phase to +90 deg');
  assert.ok(Math.abs(st.archimedesZNorm - 1.0) < 1e-6, 'Phase +90 deg (tap_phase=0.5) entangled via sin(pi*0.5)=1 drives sliceZ to +1.0');

  // Clearing routes restores exact base values
  ModMatrix.clearRoutes();
  ModMatrix.evaluate(st, 0.25, 0.016);
  assert.ok(Math.abs(st.phaseRad) < 1e-9, 'phaseRad restored to base 0');
  assert.ok(Math.abs(st.archimedesZNorm) < 1e-9, 'archimedesZNorm restored to base 0');
});

test('ModMatrix Auto z(t) slice tap drives target parameters deterministically', () => {
  const st = {
    r: 1.0,
    rIn: 0.5,
    archimedesZNorm: 0,
    orderN: 19,
    phaseRad: 0,
    f: 1.0,
    amp: 1.0,
    K: 6,
    a: 0.5,
    b: 3,
    n: 3,
    lockVolume: false,
    lockedR0: 0.96868,
    archimedesAuto: true,
    toggles: { animate: false, strobeN: false }
  };

  ModMatrix.clearRoutes();
  ModMatrix.captureBase(st);
  ModMatrix.addRoute('tap_sliceZ', 'phaseDeg', 'linear', 0.5);

  const expectedZNorm = Engine.sphereResonance(st, 0.25).slice.zNorm;
  const res = ModMatrix.evaluate(st, 0.25, 0.016);
  assert.equal(res.active, true);
  const expectedDeg = expectedZNorm * 0.5 * 180;
  assert.ok(Math.abs((st.phaseRad * 180 / Math.PI) - expectedDeg) < 1e-5, 'tap_sliceZ drives phaseDeg from live Auto z(t)');

  ModMatrix.clearRoutes();
  ModMatrix.evaluate(st, 0.25, 0.016);
  assert.ok(Math.abs(st.phaseRad) < 1e-9, 'base phase restored');
});

test('ModMatrix q12 and fifths operators walk exact chromatic and Circle-of-Fifths (+7 mod 12) permutations', () => {
  const chromaticSeen = [];
  const fifthsSeen = [];
  for (let k = 0; k < 12; k++) {
    // Midpoint of bin k in [-1, 1]
    const x = ((k + 0.5) / 12) * 2 - 1;
    const deg12 = Math.round(ModMatrix.applyOperator('q12', x, {}) * 180);
    const deg5  = Math.round(ModMatrix.applyOperator('fifths', x, {}) * 180);
    const pc12 = ((deg12 / 30) % 12 + 12) % 12;
    const pc5  = ((deg5 / 30) % 12 + 12) % 12;
    chromaticSeen.push(pc12);
    fifthsSeen.push(pc5);
  }
  assert.deepEqual(chromaticSeen, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.deepEqual(fifthsSeen, [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5]);
});

test('Stage 0: ModMatrix routes LFOs to Ratio m and Ratio k and restores base cleanly', () => {
  const st = {
    r: 1.0,
    rIn: 0.45,
    archimedesZNorm: 0,
    orderN: 19,
    phaseRad: 0,
    f: 1.0,
    amp: 1.0,
    K: 6,
    a: 0.5,
    b: 3,
    n: 3,
    m: 4,
    k: 2,
    lockVolume: false,
    lockedR0: 0.96868,
    archimedesAuto: true,
    toggles: { animate: false, strobeN: false }
  };

  assert.ok(ModMatrix.TARGETS.m && ModMatrix.TARGETS.m.isInt === true);
  assert.ok(ModMatrix.TARGETS.k && ModMatrix.TARGETS.k.isInt === true);

  ModMatrix.clearRoutes();
  ModMatrix.captureBase(st);
  // LFO1 sine at playT=0.25 => +1; span for [1..8] is 3.5; depth=1.0 => m: 4+3.5=7.5->8, k: 2+3.5=5.5->6
  ModMatrix.addRoute('lfo1', 'm', 'linear', 1.0);
  ModMatrix.addRoute('lfo1', 'k', 'linear', 1.0);

  const res = ModMatrix.evaluate(st, 0.25, 0.016);
  assert.equal(res.active, true);
  assert.equal(res.changed, true);
  assert.equal(st.m, 8);
  assert.equal(st.k, 6);

  ModMatrix.clearRoutes();
  ModMatrix.evaluate(st, 0.25, 0.016);
  assert.equal(st.m, 4);
  assert.equal(st.k, 2);
});

test('ModMatrix exportState and importState round-trip LFOs, routes, and baseValues cleanly', () => {
  const st = {
    r: 1.55,
    rIn: 0.85,
    archimedesZNorm: 0,
    orderN: 27,
    phaseRad: 0,
    f: 1.0,
    amp: 0.75,
    K: 7,
    a: 0.5,
    b: 3,
    n: 2,
    m: 2,
    k: 1,
    lockVolume: false,
    lockedR0: 0.96868,
    archimedesAuto: true,
    toggles: { animate: false, strobeN: true }
  };

  ModMatrix.clearRoutes();
  ModMatrix.captureBase(st);
  ModMatrix.addRoute('lfo1', 'm', 'linear', 0.75);
  ModMatrix.addRoute('lfo2', 'phaseDeg', 'cos', 0.5);
  ModMatrix.evaluate(st, 0.25, 0.016);

  const exported = ModMatrix.exportState();
  assert.equal(exported.routes.length, 2);
  assert.equal(exported.baseValues.m, 2);

  // Wipe and mutate state, then restore from exported snapshot
  ModMatrix.clearRoutes();
  st.m = 7;
  st.orderN = 19;
  ModMatrix.importState(exported, st);
  assert.equal(ModMatrix.getRoutes().length, 2);
  assert.equal(st.m, 2, 'importState restores true unmodulated base value of m');
  assert.equal(st.orderN, 27, 'importState restores true base orderN');

  // Re-evaluating at t=0.25 reproduces the routed m modulation identically
  ModMatrix.evaluate(st, 0.25, 0.016);
  assert.ok(st.m > 2, 'imported LFO1->m route actively modulates m again');

  ModMatrix.clearRoutes();
});

test('Stage 2: Per-LFO Clef register (2^clef) scales LFO phase rate and persists in exportState/importState', () => {
  const st = {
    r: 1.0, rIn: 0.5, archimedesZNorm: 0, orderN: 19, phaseRad: 0,
    f: 1, amp: 1, K: 6, a: 0.5, b: 3, n: 3, m: 2, k: 1,
    lockVolume: false, lockedR0: 0.96868, archimedesAuto: true,
    toggles: { animate: false, strobeN: false }
  };

  ModMatrix.clearRoutes();
  ModMatrix.captureBase(st);
  // Set LFO1 (sine, ratio=1) to Clef +2 (4x speed): at playT=1/16, phase=4*(1/16)=0.25 => sin(pi/2)=+1 => phaseDeg=+90°
  ModMatrix.setLfoClef('lfo1', 2);
  ModMatrix.addRoute('lfo1', 'phaseDeg', 'linear', 0.5);
  ModMatrix.evaluate(st, 1 / 16, 0);
  assert.ok(Math.abs((st.phaseRad * 180 / Math.PI) - 90) < 1e-6, 'Clef +2 quadruples LFO1 rate');

  // Export & import preserves clef = +2 and restores cleanly
  const snap = ModMatrix.exportState();
  assert.equal(snap.lfos[0].clef, 2);
  ModMatrix.setLfoClef('lfo1', 0);
  ModMatrix.importState(snap, st);
  assert.equal(ModMatrix.getLfos()[0].clef, 2);

  // Reset LFO1 clef to 0
  ModMatrix.setLfoClef('lfo1', 0);
  ModMatrix.clearRoutes();
});

test('Stage 2: Target-aware Key-Signature operators (Prime Key, Divisor Key, Just / Modal) land dead-center on exact lattices', () => {
  const st = {
    r: 1.0, rIn: 0.5, archimedesZNorm: 0, orderN: 19, phaseRad: 0,
    f: 1, amp: 1, K: 6, a: 0.5, b: 3, n: 3, m: 2, k: 1,
    lockVolume: false, lockedR0: 0.96868, archimedesAuto: true,
    toggles: { animate: false, strobeN: true }
  };

  // 1. Prime Key on Order N: every sampled point across full cycle is strictly prime!
  ModMatrix.clearRoutes();
  ModMatrix.setLfoClef('lfo1', 0);
  ModMatrix.captureBase(st);
  ModMatrix.addRoute('lfo1', 'orderN', 'qPrime', 0.8);
  const seenPrimes = new Set();
  for (let i = 0; i < 32; i++) {
    ModMatrix.evaluate(st, i / 32, 0);
    assert.equal(Engine.isPrimeInt(st.orderN), true, `orderN=${st.orderN} must be strictly prime`);
    seenPrimes.add(st.orderN);
  }
  assert.ok(seenPrimes.size >= 5, 'Prime Key walks multiple distinct prime orders');

  // 2. Divisor Key on Ratio m with composite Order N = 12: lands strictly on divisors of 12 in [1..8]
  ModMatrix.clearRoutes();
  st.orderN = 12;
  st.m = 3;
  ModMatrix.captureBase(st);
  ModMatrix.addRoute('lfo1', 'm', 'qDivisor', 1.0);
  const seenDivs = new Set();
  for (let j = 0; j < 24; j++) {
    ModMatrix.evaluate(st, j / 24, 0);
    assert.equal(12 % st.m, 0, `m=${st.m} must divide Order N=12`);
    seenDivs.add(st.m);
  }
  assert.ok(seenDivs.size >= 4, 'Divisor Key walks multiple exact divisors of 12');

  // 3. Just / Modal Key on Cavity r: every step locks the Guitar Tuner dead-center (0¢ ★ LOCK)!
  ModMatrix.clearRoutes();
  st.r = 1.0;
  st.rIn = 0.5;
  ModMatrix.captureBase(st);
  ModMatrix.addRoute('lfo1', 'rIn', 'qJust', 0.4);
  for (let q = 0; q < 24; q++) {
    ModMatrix.evaluate(st, q / 24, 0);
    const tun = Engine.tunerReadout(st, q / 24, { mode: 'ratio' });
    assert.equal(tun.locked, true, `qJust step rIn=${st.rIn} should lock tuner (cents=${tun.cents})`);
    assert.ok(Math.abs(tun.cents) < 0.5, `qJust step detuneCents=${tun.cents} near 0¢`);
  }

  ModMatrix.clearRoutes();
});

test('Stage 2: Vessel Calculus taps (tap_detune & tap_dV) and Tuner Sweep / Prime Gears presets work deterministically', () => {
  const st = {
    r: 1.0, rIn: 0.45, archimedesZNorm: 0, orderN: 19, phaseRad: 0,
    f: 1, amp: 1, K: 6, a: 0.5, b: 3, n: 3, m: 2, k: 1,
    lockVolume: false, lockedR0: Engine.cbrt(1 - 0.45 ** 3), archimedesAuto: true,
    toggles: { animate: false, strobeN: false }
  };

  // At default R=1.0, rIn=0.45 (+182¢ detuned), tap_detune saturates to +1.0 and drives Phase sympathetically
  ModMatrix.clearRoutes();
  ModMatrix.captureBase(st);
  ModMatrix.addRoute('tap_detune', 'phaseDeg', 'linear', 0.5);
  ModMatrix.evaluate(st, 0.25, 0);
  assert.ok(Math.abs((st.phaseRad * 180 / Math.PI) - 90) < 1e-4, 'tap_detune (+1.0) at 50% depth bends phase to +90°');

  // Unlocked breathing LFO1 -> rIn produces nonzero tap_dV; enabling Lock V zeros dV/V and tap_dV!
  ModMatrix.clearRoutes();
  st.r = 1.0; st.rIn = 0.5; st.phaseRad = 0; st.lockVolume = false;
  ModMatrix.captureBase(st);
  ModMatrix.addRoute('lfo1', 'rIn', 'linear', 0.25);
  ModMatrix.addRoute('tap_dV', 'phaseDeg', 'linear', 0.5);
  ModMatrix.evaluate(st, 0.0, 0); // sine derivative at t=0 is +2*pi (max expansion velocity!)
  assert.ok(Math.abs(ModMatrix.getLiveRates().dVOverV) > 0.5, 'unlocked LFO->rIn generates live nonzero dV/V');
  assert.ok(Math.abs(ModMatrix.getSourceValues().tap_dV) > 0.4, 'tap_dV carries live bounded vessel rate');

  // Enable Lock V => analytical dR = eta^2 * dr cancels dV to 0!
  st.lockVolume = true;
  st.lockedR0 = Engine.cbrt(1 - 0.5 ** 3);
  ModMatrix.evaluate(st, 0.0, 0);
  assert.equal(ModMatrix.getLiveRates().isLockedV, true);
  assert.ok(Math.abs(ModMatrix.getSourceValues().tap_dV) < 1e-6, 'Lock V zeros tap_dV analytically');

  // Verify new Matrix Presets: primeGears and tunerSweep
  ModMatrix.applyPreset('primeGears');
  ModMatrix.evaluate(st, 0.2, 0);
  assert.equal(Engine.isPrimeInt(st.orderN), true, 'primeGears keeps Order N prime');

  ModMatrix.setLfoClef('lfo1', 0);
  ModMatrix.setLfoClef('lfo2', 0);
  ModMatrix.clearRoutes();
});

test('Stage 5A: Collapse λ and Attract κ are routable ModMatrix targets with bwCollapse preset & clean base restore', () => {
  assert.ok(ModMatrix.TARGETS.collapseLambda, 'collapseLambda target registered');
  assert.ok(ModMatrix.TARGETS.attractKappa, 'attractKappa target registered');

  const st = {
    r: 1.0, rIn: 0.45, archimedesZNorm: 0, orderN: 19, phaseRad: 0,
    f: 1, amp: 1, K: 6, a: 0.5, b: 3, n: 3, m: 2, k: 1,
    collapseLambda: 0, attractKappa: 0,
    lockVolume: false, lockedR0: Engine.cbrt(1 - 0.45 ** 3), archimedesAuto: true,
    toggles: { animate: false, strobeN: false }
  };

  ModMatrix.clearRoutes();
  ModMatrix.setLfoClef('lfo1', 0);
  ModMatrix.captureBase(st);
  ModMatrix.applyPreset('bwCollapse');
  // Seed base collapse values explicitly as the preset does when wired to appHooks
  st.collapseLambda = 0.5;
  st.attractKappa = 0.35;
  ModMatrix.captureBase(st, 'collapseLambda');
  ModMatrix.captureBase(st, 'attractKappa');

  const seenLam = new Set();
  const seenKap = new Set();
  for (let i = 0; i < 16; i++) {
    ModMatrix.evaluate(st, i / 16, 0);
    assert.ok(st.collapseLambda >= 0 && st.collapseLambda <= 1, 'collapseLambda stays in [0, 1]');
    assert.ok(st.attractKappa >= 0 && st.attractKappa <= 1, 'attractKappa stays in [0, 1]');
    seenLam.add(st.collapseLambda.toFixed(2));
    seenKap.add(st.attractKappa.toFixed(2));
  }
  assert.ok(seenLam.size >= 4, 'bwCollapse sweeps Collapse λ dynamically across [0, 1]');
  assert.ok(seenKap.size >= 4, 'bwCollapse sweeps Attract κ dynamically across [0, 1]');

  // Export & import preserve collapse routes cleanly
  const snap = ModMatrix.exportState();
  ModMatrix.clearRoutes();
  ModMatrix.importState(snap, st);
  assert.equal(ModMatrix.getRoutes().some(r => r.dst === 'collapseLambda'), true);
  assert.equal(ModMatrix.getRoutes().some(r => r.dst === 'attractKappa'), true);

  ModMatrix.setLfoClef('lfo1', 0);
  ModMatrix.clearRoutes();
});

test('Free-Compute Vantage Taps & Resonant Q Bell operator observe 1·Scopes, Collapse, Floor WT, Mesh & Tank without mutating idle state', () => {
  const formulas = { x: 'r*cos(TAU*f*t+phase)', y: 'r*sin(TAU*f*t+phase)', z: '0' };
  const baseState = {
    r: 1.0, rIn: 0.45, archimedesZNorm: 0, orderN: 19, phaseRad: 0,
    f: 1.0, amp: 1.4, K: 6, a: 0.5, b: 3, n: 3, m: 2, k: 1,
    collapseLambda: 0.5, attractKappa: 0.2,
    lockVolume: false, lockedR0: Engine.cbrt(1 - 0.45 ** 3), archimedesAuto: true,
    toggles: { animate: false, strobeN: false },
    formulas,
    points: Engine.sample({ r: 1.0, rIn: 0.45, amp: 1.4, f: 1.0, n: 3, m: 2, k: 1, K: 6, orderN: 19, a: 0.5, b: 3, phaseRad: 0, formulas }, 256).points,
    _lastFloorInfo: { mode: 'spectrogram', peakFreqHz: 1960, peakMag: 0.85, bwRms: 0.5 },
    _lastConductiveInfo: { metrics: { dirichletEnergy: 2.0, kineticEnergy: 0.4 } },
    _lastTankInfo: { metrics: { peakVel: 0.35, totalEnergy: 0.8 } }
  };

  // 1. All 7 new free-compute vantage taps & conductive mesh targets are registered
  const tapIds = new Set(ModMatrix.TAPS.map(t => t.id));
  for (const id of ['tap_barrier', 'tap_quadVel', 'tap_collapseZ', 'tap_specPeak', 'tap_meshEnergy', 'tap_meshKinetic', 'tap_tankEnergy']) {
    assert.ok(tapIds.has(id), `${id} should be registered in ModMatrix.TAPS`);
  }
  assert.ok(ModMatrix.TARGETS.conductiveViscosity, 'conductiveViscosity target registered');
  assert.ok(ModMatrix.TARGETS.conductiveCoupling, 'conductiveCoupling target registered');

  // 2. Idle evaluation (0 routes) populates read-only tap telemetry without mutating state
  ModMatrix.clearRoutes();
  ModMatrix.captureBase(baseState);
  const idleRes = ModMatrix.evaluate(baseState, 0.25, 0);
  assert.equal(idleRes.active, false);
  assert.equal(baseState.amp, 1.4, 'idle evaluate must not mutate amp');
  const sv = ModMatrix.getSourceValues();
  assert.ok(Math.abs(sv.tap_barrier - 0.4) < 0.02, `tap_barrier should report (+0.40) for amp=1.4 over R=1.0, got ${sv.tap_barrier}`);
  assert.ok(sv.tap_quadVel > 0.35 && sv.tap_quadVel <= 1.0, `tap_quadVel should report positive CCW angular rate, got ${sv.tap_quadVel}`);
  assert.ok(sv.tap_specPeak > 0.3 && sv.tap_specPeak <= 1.0, `tap_specPeak at 1960 Hz should sit in upper log range, got ${sv.tap_specPeak}`);
  assert.ok(sv.tap_meshEnergy > 0.2 && sv.tap_meshEnergy <= 1.0, `tap_meshEnergy should reflect nonzero u^T L u potential, got ${sv.tap_meshEnergy}`);
  assert.ok(sv.tap_meshKinetic > 0.2 && sv.tap_meshKinetic <= 1.0, `tap_meshKinetic should reflect nonzero kinetic velocity, got ${sv.tap_meshKinetic}`);
  assert.ok(sv.tap_tankEnergy > 0.5 && sv.tap_tankEnergy <= 1.0, `tap_tankEnergy should reflect nonzero tank velocity, got ${sv.tap_tankEnergy}`);

  // 2b. Verify Hold vs Release Potential/Kinetic separation + routing onto conductiveViscosity & conductiveCoupling
  baseState._lastConductiveInfo = { metrics: { dirichletEnergy: 40.0, kineticEnergy: 0.0 } };
  ModMatrix.evaluate(baseState, 0.25, 0);
  const svHold = ModMatrix.getSourceValues();
  assert.ok(svHold.tap_meshEnergy > 0.95 && svHold.tap_meshKinetic === 0, 'Hold state reports high potential tension and zero kinetic energy');

  baseState.conductiveViscosity = 0.028;
  baseState.conductiveCoupling = 0.09;
  ModMatrix.captureBase(baseState);
  ModMatrix.addRoute('tap_meshEnergy', 'conductiveViscosity', 'linear', 0.5);
  ModMatrix.addRoute('tap_barrier', 'conductiveCoupling', 'linear', 0.5);
  ModMatrix.evaluate(baseState, 0.25, 0);
  assert.ok(baseState.conductiveViscosity > 0.028, 'tap_meshEnergy modulates conductiveViscosity');
  assert.ok(baseState.conductiveCoupling > 0.09, 'tap_barrier modulates conductiveCoupling');
  ModMatrix.clearRoutes();
  ModMatrix.evaluate(baseState, 0.25, 0);
  assert.ok(Math.abs(baseState.conductiveViscosity - 0.028) < 1e-6, 'restores base conductiveViscosity');
  assert.ok(Math.abs(baseState.conductiveCoupling - 0.09) < 1e-6, 'restores base conductiveCoupling');

  // 3. Resonant Q Bell operator peaks at 1.0 on x=0 and sharpens as hollow shell eta -> 0.75
  assert.equal(ModMatrix.applyOperator('resQ', 0, { eta: 0.45 }), 1);
  const broad = ModMatrix.applyOperator('resQ', 0.2, { eta: 0.0 });
  const sharp = ModMatrix.applyOperator('resQ', 0.2, { eta: 0.75 });
  assert.ok(broad > sharp && sharp > 0, `Higher shell eta (Q=4) must narrow bell compared to solid ball (Q=1): broad=${broad}, sharp=${sharp}`);

  // 4. Barrier Q preset routes tap_barrier -> amp (resQ), tap_specPeak -> f, tap_quadVel -> orderN (qPrime) and restores cleanly
  ModMatrix.applyPreset('barrierQ');
  const activeRes = ModMatrix.evaluate(baseState, 0.25, 0);
  assert.equal(activeRes.active, true);
  assert.ok(baseState.amp > 1.4, 'barrierQ positive resQ depth boosts amp near barrier resonance');
  assert.ok(baseState.f > 1.0, 'barrierQ specPeak nudges Freq f upward at 1960 Hz');
  assert.equal(Engine.isPrimeInt(baseState.orderN), true, 'barrierQ keeps Order N strictly prime');

  ModMatrix.clearRoutes();
  ModMatrix.evaluate(baseState, 0.25, 0);
  assert.ok(Math.abs(baseState.amp - 1.4) < 1e-6, 'clearing barrierQ restores exact base amp');
  assert.ok(Math.abs(baseState.f - 1.0) < 1e-6, 'clearing barrierQ restores exact base f');
  assert.equal(baseState.orderN, 19, 'clearing barrierQ restores exact base orderN');

  // 5. tap_itwave vantage tap: registered, 0 when idle, responsive to live _lastItWaveFrame, routable to Freq f & Phase φ
  assert.ok(tapIds.has('tap_itwave'), 'tap_itwave should be registered in ModMatrix.TAPS');
  baseState._lastItWaveFrame = null;
  ModMatrix.evaluate(baseState, 0.25, 0);
  assert.equal(ModMatrix.getSourceValues().tap_itwave, 0, 'tap_itwave reports 0 when no ItWave frame is active');

  baseState._lastItWaveFrame = {
    fMin: 16.35,
    fMax: 8000,
    peakFreqHz: 2400,
    rms: 0.42,
    scanFrac: 0.0,
    activeColMag: new Float32Array([0.1, 0.4, 0.7, 0.5])
  };
  ModMatrix.captureBase(baseState);
  ModMatrix.addRoute('tap_itwave', 'f', 'linear', 0.5);
  ModMatrix.addRoute('tap_itwave', 'phaseDeg', 'linear', 0.5);
  ModMatrix.evaluate(baseState, 0.25, 0);
  const iwTapVal = ModMatrix.getSourceValues().tap_itwave;
  assert.ok(iwTapVal > 0.2 && iwTapVal <= 1.0, `tap_itwave should reflect active high-centroid STFT frame, got ${iwTapVal}`);
  assert.ok(baseState.f > 1.0, 'tap_itwave modulates Freq f');
  assert.ok(baseState.phaseRad > 0, 'tap_itwave modulates Phase φ');

  ModMatrix.clearRoutes();
  ModMatrix.evaluate(baseState, 0.25, 0);
  assert.ok(Math.abs(baseState.f - 1.0) < 1e-6, 'clearing tap_itwave route restores base f');
  assert.ok(Math.abs(baseState.phaseRad) < 1e-6, 'clearing tap_itwave route restores base phaseRad');
});

test('Klein V4 continuous dial & ModMatrix LFO routing (kleinMorph)', () => {
  // 1. Exact cardinal detents match Off / -P / P̄ / Both
  const k0 = Engine.kleinV4State(0);
  const k1 = Engine.kleinV4State(1);
  const k2 = Engine.kleinV4State(2);
  const k3 = Engine.kleinV4State(3);
  assert.equal(k0.mode, 'off');
  assert.equal(k0.antiWeight, 0);
  assert.equal(k0.conjWeight, 0);
  assert.equal(k1.mode, 'antipodal');
  assert.equal(k1.antiWeight, 1);
  assert.equal(k1.conjWeight, 0);
  assert.equal(k1.antiScale, -1);
  assert.equal(k2.mode, 'conjugate');
  assert.equal(k2.antiWeight, 0);
  assert.equal(k2.conjWeight, 1);
  assert.equal(k2.conjYScale, -1);
  assert.equal(k3.mode, 'both');
  assert.equal(k3.antiWeight, 1);
  assert.equal(k3.conjWeight, 1);
  assert.equal(k3.antiScale, -1);
  assert.equal(k3.conjYScale, -1);

  // 2. Midpoints: origin null at 0.5 / 2.5, Parseval quadrature + Real Trace fold at 1.5
  const kHalf = Engine.kleinV4State(0.5);
  assert.equal(kHalf.antiScale, 0, 'k=0.5 collapses antipodal twin through exact origin null');
  const kMid = Engine.kleinV4State(1.5);
  assert.ok(Math.abs(kMid.antiWeight * kMid.antiWeight + kMid.conjWeight * kMid.conjWeight - 1) < 1e-5, 'Parseval quadrature holds on [1,2]');
  assert.equal(kMid.conjYScale, 0, 'k=1.5 folds conjugate twin onto Real Trace y=0');
  const pt = { x: Math.fround(0.6), y: Math.fround(0.8), z: Math.fround(-0.2) };
  const twMid = Engine.twinOf(pt, 'both', 1.5);
  assert.equal(twMid.conjugate.y, 0, 'twinOf at k=1.5 lies on real plane y=0');
  const twFull = Engine.twinOf(pt, 'both', 3);
  const twDisc = Engine.twinOf(pt, 'both');
  assert.deepEqual(twFull.antipodal, twDisc.antipodal, 'k=3 matches discrete antipodal bit-for-bit');
  assert.deepEqual(twFull.conjugate, twDisc.conjugate, 'k=3 matches discrete conjugate bit-for-bit');

  // 3. ModMatrix LFO -> kleinMorph sweeps across all 4 modes deterministically
  assert.ok(ModMatrix.TARGETS.kleinMorph, 'kleinMorph is registered in ModMatrix.TARGETS');
  const st = {
    r: 1.0, rIn: 0.45, archimedesZNorm: 0, orderN: 19, phaseRad: 0,
    f: 1, amp: 1, K: 6, a: 0.5, b: 3, n: 3, m: 2, k: 1,
    twinMode: 'both', kleinMorph: 1.5,
    lockVolume: false, lockedR0: Engine.cbrt(1 - 0.45 ** 3), archimedesAuto: false,
    toggles: { animate: false, strobeN: false, syzygy: true }
  };
  ModMatrix.clearRoutes();
  ModMatrix.setLfoClef('lfo1', 0);
  ModMatrix.captureBase(st);
  ModMatrix.addRoute('lfo1', 'kleinMorph', 'linear', 1.0);
  const seenModes = new Set();
  for (let i = 0; i < 32; i++) {
    ModMatrix.evaluate(st, i / 32, 0);
    seenModes.add(st.twinMode);
  }
  assert.equal(seenModes.has('off'), true, 'LFO sweep visits off');
  assert.equal(seenModes.has('antipodal'), true, 'LFO sweep visits antipodal');
  assert.equal(seenModes.has('conjugate'), true, 'LFO sweep visits conjugate');
  assert.equal(seenModes.has('both'), true, 'LFO sweep visits both');

  // 4. kleinOrbit preset activates cleanly and restores base on clear
  ModMatrix.applyPreset('kleinOrbit');
  assert.ok(ModMatrix.getRoutes().some(r => r.dst === 'kleinMorph'), 'kleinOrbit routes an LFO to kleinMorph');
  ModMatrix.clearRoutes();
  ModMatrix.evaluate(st, 0.25, 0);
  assert.ok(Math.abs(st.kleinMorph - 1.5) < 1e-6, 'clearing routes restores base kleinMorph');
});

test('Klein_State mod Cosine (+¼T Bass Clef) & Order N mod 4 intervalic guarantees (kleinCosMorph)', () => {
  // 1. Order N mod 4 intervalic alignment: 4|N exact lock, 2|N half lock, prime/odd interleaving
  const kc16 = Engine.kleinCosineState(3, 16, 1);
  assert.equal(kc16.active, true);
  assert.equal(kc16.clefLock, true, 'N=16 (4|N) locks quarter-cycle shift onto exact Order-N vertex');
  assert.equal(kc16.alignmentTag, '4|N LOCK');
  assert.equal(kc16.shiftSteps, 4);

  const kc14 = Engine.kleinCosineState(2, 14, 1);
  assert.equal(kc14.halfLock, true, 'N=14 (N ≡ 2 mod 4) lands on half-step mirror');
  assert.equal(kc14.alignmentTag, '2|N HALF');

  const kc19 = Engine.kleinCosineState(1, 19, 3);
  assert.equal(kc19.interleaved, true, 'Prime N=19 interleaves strictly between primary vertices');
  assert.equal(kc19.alignmentTag, 'INTERLEAVE');

  const kcOff = Engine.kleinCosineState(0, 19, 1);
  assert.equal(kcOff.active, false);
  assert.equal(kcOff.label, 'Off');

  // 2. ModMatrix LFO -> kleinMorph + kleinCosMorph (kleinClefs preset) leaves R & rIn untouched!
  assert.ok(ModMatrix.TARGETS.kleinCosMorph, 'kleinCosMorph is registered in ModMatrix.TARGETS');
  const st = {
    r: 1.0, rIn: 0.45, archimedesZNorm: 0, orderN: 19, phaseRad: 0,
    f: 1, amp: 1, K: 6, a: 0.5, b: 3, n: 3, m: 2, k: 1,
    twinMode: 'both', kleinMorph: 1.5, kleinCosMorph: 0,
    lockVolume: false, lockedR0: Engine.cbrt(1 - 0.45 ** 3), archimedesAuto: false,
    toggles: { animate: false, strobeN: false, syzygy: true }
  };
  ModMatrix.clearRoutes();
  ModMatrix.captureBase(st);
  ModMatrix.applyPreset('kleinClefs');
  assert.ok(ModMatrix.getRoutes().some(r => r.dst === 'kleinMorph'), 'kleinClefs routes LFO1 -> kleinMorph');
  assert.ok(ModMatrix.getRoutes().some(r => r.dst === 'kleinCosMorph'), 'kleinClefs routes LFO2 -> kleinCosMorph');

  const seenCosLabels = new Set();
  for (let i = 0; i < 64; i++) {
    ModMatrix.evaluate(st, i / 32, 0);
    assert.equal(st.r, 1.0, 'kleinClefs never mutates Outer R');
    assert.equal(st.rIn, 0.45, 'kleinClefs never mutates Cavity r');
    seenCosLabels.add(Engine.kleinCosineState(st.kleinCosMorph, st.orderN, st.n).mode);
  }
  assert.ok(seenCosLabels.size >= 3, 'LFO sweeps kleinCosMorph across multiple Klein V4 quadrants');
  ModMatrix.clearRoutes();
});

test('Archimedes Slice Spectrogram & Differential Frequency Analysis (archimedesSliceSpec)', () => {
  const rows = 16, cols = 24;
  const plane = new Float32Array(rows * cols);
  for (let p = 0; p < rows; p++) {
    for (let c = 0; c < cols; c++) {
      plane[p * cols + c] = Math.fround(0.5 + 0.5 * Math.sin((p + 1) * 0.4 + c * 0.25));
    }
  }
  const specFrame = { rows, cols, plane };
  const baseSt = {
    r: 1.0, rIn: 0.45, orderN: 19, K: 6, phaseRad: 0,
    archimedesAuto: false, archimedesZNorm: 0, helicalTurbine: false,
    archSpecMode: 'null',
    toggles: { resonanceMode: true, archSpec: true }
  };

  // 1. Exact -Infinity dB differential null at z=0, hAng=0 (clean/blank identity cancels identically!)
  const resNull0 = Engine.archimedesSliceSpec(baseSt, 0, specFrame, { mode: 'null' });
  assert.equal(resNull0.alpha, 1, 'axial coupling alpha(0) === 1 at z=0');
  assert.equal(resNull0.proportion, 1, 'proportion p(0) === 1 at z=0');
  assert.equal(resNull0.outRms, 0, 'matching Archimedes & Cartesian slices cancel to exact 0 RMS at z=0');
  assert.equal(resNull0.nullDb, -Infinity, 'exact -Infinity dB null at z=0');

  // 2. Sweeping off z=0 reveals non-zero differential derivative residual
  const offSt = Object.assign({}, baseSt, { archimedesZNorm: 0.55 });
  const resNullOff = Engine.archimedesSliceSpec(offSt, 0, specFrame, { mode: 'null' });
  assert.ok(resNullOff.alpha < 0.5 && resNullOff.alpha > 0, 'axial coupling decays smoothly off equator');
  assert.ok(resNullOff.outRms > 0.1, 'non-zero differential derivative residual appears off z=0');

  // 3. Constructive Sum (+) boosts energy at z=0
  const resSum0 = Engine.archimedesSliceSpec(baseSt, 0, specFrame, { mode: 'sum' });
  assert.ok(resSum0.outRms > resSum0.cartRms * 1.25, 'Constructive Sum boosts RMS on crossing');

  // 4. Quadrature Modulation (x) modulates amplitude cleanly without NaN or blowup
  const resMod0 = Engine.archimedesSliceSpec(baseSt, 0, specFrame, { mode: 'mod', helixAngleRad: 0.7 });
  assert.ok(resMod0.outRms > 0 && resMod0.outRms <= resMod0.cartRms, 'Ring/quadrature modulation stays bounded');

  // 5. Zero-FFT analytic fallback works when no ItWave audio frame is loaded
  const resAnalytic = Engine.archimedesSliceSpec(baseSt, 0, null, { mode: 'null', rows: 16, cols: 24 });
  assert.equal(resAnalytic.outRms, 0, 'Analytic seed-expression plane also nulls identically at z=0');
  assert.ok(resAnalytic.cartRms > 0.2, 'Analytic seed-expression plane has non-trivial spectral energy');

  // 6. Gestalt Monad Score accounts for both Klein cos and Archimedes Slice Spec
  const monad = Engine.gestaltMonadScore({
    r: 1.0, rIn: 0.45, orderN: 16, K: 6, phaseRad: 0,
    twinMode: 'both', kleinMorph: 2, kleinCosMorph: 3,
    archimedesAuto: false, archimedesZNorm: 0, archSpecMode: 'null',
    toggles: { resonanceMode: true, archSpec: true }
  }, { playT: 0, itwaveFrame: specFrame });
  assert.ok(monad.archSpec && monad.archSpec.nullDb === -Infinity, 'Monad exposes live archSpec exact null');
  assert.ok(monad.kleinCos && monad.kleinCos.alignmentTag === '4|N LOCK', 'Monad exposes live kleinCos alignment');
  const v3Key = monad.keys.find(k => k.id === 'V3');
  const conjKey = monad.keys.find(k => k.id === 'conj');
  assert.equal(v3Key.parts.hasArchSpec, true, 'V3 key reflects active Archimedes Slice Spec');
  assert.equal(v3Key.parts.archDb, '−∞dB', 'V3 key reports exact −∞dB differential null');
  assert.equal(conjKey.parts.hasKleinCos, true, 'Conjugate key reflects active Klein cos clef');
  assert.equal(conjKey.parts.alignmentTag, '4|N LOCK', 'Conjugate key carries Order N mod 4 alignment tag');
});
