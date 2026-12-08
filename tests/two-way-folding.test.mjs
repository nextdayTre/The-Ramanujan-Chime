import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Harmony = require('../js/engine.js');
const Engine = Harmony.engine;
globalThis.Harmony = Harmony;
require('../js/mod-matrix.js');
const ModMatrix = Harmony.ModMatrix;

test('Two-Way Phase 1: sampleFieldAndGrad computes exact tangent-plane gradient on S^2', () => {
  const g = Engine.createSphericalWireframeGraph({ subdivisions: 2 });
  const u = g.getField();
  const pos = g.positions;

  // Constant field -> zero gradient
  u.fill(0.75);
  const cSample = g.sampleFieldAndGrad(1, 0, 0);
  assert.ok(Math.abs(cSample.u - 0.75) < 1e-4, 'constant field value preserved');
  assert.ok(Math.hypot(cSample.gx, cSample.gy, cSample.gz) < 1e-4, 'constant field has zero gradient');

  // Dipole field u = z -> at equator (1, 0, 0), u ~ 0, grad points along +z and is strictly orthogonal to r_hat
  for (let i = 0; i < g.vertexCount; i++) {
    u[i] = pos[i * 3 + 2];
  }
  const dEq = g.sampleFieldAndGrad(1, 0, 0);
  assert.ok(Math.abs(dEq.u) < 0.05, 'dipole field vanishes at equator');
  assert.ok(dEq.gz > 0.3, 'dipole tangent gradient points toward +z pole');
  const dotEq = dEq.gx * 1 + dEq.gy * 0 + dEq.gz * 0;
  assert.ok(Math.abs(dotEq) < 1e-5, 'gradient is orthogonal to r_hat at equator');

  // Arbitrary oblique direction -> orthogonality invariant holds everywhere
  const rx = 0.36, ry = -0.48, rz = 0.8;
  const dObl = g.sampleFieldAndGrad(rx, ry, rz);
  const dotObl = dObl.gx * rx + dObl.gy * ry + dObl.gz * rz;
  assert.ok(Math.abs(dotObl) < 1e-5, 'gradient is strictly tangent to S^2 at oblique point');
});

test('Two-Way Phase 1: decomposeSH identifies Monopole (l=0), Dipole (l=1), Quadrupole (l=2) & Quadray Octupole (l=3)', () => {
  const g = Engine.createSphericalWireframeGraph({ subdivisions: 2 });
  const u = g.getField();
  const pos = g.positions;

  // l = 0 Monopole
  u.fill(1.0);
  let m = g.decomposeSH();
  assert.equal(m.dominantL, 0);
  assert.ok(m.dominantShare > 0.95);

  // l = 1 Dipole (z)
  for (let i = 0; i < g.vertexCount; i++) u[i] = pos[i * 3 + 2];
  m = g.decomposeSH();
  assert.equal(m.dominantL, 1);
  assert.ok(m.dominantShare > 0.95);

  // l = 2 Quadrupole (3z^2 - 1)
  for (let i = 0; i < g.vertexCount; i++) {
    const z = pos[i * 3 + 2];
    u[i] = 3 * z * z - 1;
  }
  m = g.decomposeSH();
  assert.equal(m.dominantL, 2);
  assert.ok(m.dominantShare > 0.90);

  // l = 3 Octupole / Quadray (x*y*z)
  for (let i = 0; i < g.vertexCount; i++) {
    u[i] = pos[i * 3] * pos[i * 3 + 1] * pos[i * 3 + 2];
  }
  m = g.decomposeSH();
  assert.equal(m.dominantL, 3);
  assert.ok(m.dominantShare > 0.85);
});

test('Two-Way Phase 1: bipolar foldTrajectoryOnMesh separates Subtractive Nodal-Fold (chi<0) vs Additive Crest-Lock (chi>0)', () => {
  const g = Engine.createSphericalWireframeGraph({ subdivisions: 2 });
  const u = g.getField();
  const pos = g.positions;
  // Clean quadrupole field with strong valleys and crests
  for (let i = 0; i < g.vertexCount; i++) {
    const z = pos[i * 3 + 2];
    u[i] = 0.9 * (3 * z * z - 1);
  }

  const st = {
    r: 1.0, rIn: 0.45, amp: 1, f: 1, n: 3, m: 2, k: 1, phaseRad: 0,
    formulas: {
      x: 'r*0.85*cos(TAU*t)*cos(0.6*sin(TAU*2*t))',
      y: 'r*0.85*sin(TAU*t)*cos(0.6*sin(TAU*2*t))',
      z: 'r*0.85*sin(0.6*sin(TAU*2*t))'
    }
  };
  const sampled = Engine.sample(st, 96);

  // chi = 0 -> zero-allocation passthrough
  const free = Engine.foldTrajectoryOnMesh(g, st, sampled.points, { foldCoupling: 0 });
  assert.equal(free.active, false);
  assert.equal(free.points, sampled.points);
  assert.equal(free.polarity, 'FREE');

  // chi < 0 -> Subtractive Nodal Fold: moves strand toward lower |u| valleys
  const nodal = Engine.foldTrajectoryOnMesh(g, st, sampled.points, { foldCoupling: -0.85 });
  assert.equal(nodal.active, true);
  assert.equal(nodal.polarity, 'NODAL-FOLD');
  assert.equal(nodal.unwarpedPoints, sampled.points);
  assert.ok(nodal.foldLock.rmsDisplacement > 0.01, 'nodal fold displaces trajectory');
  assert.ok(nodal.foldLock.uFoldedRms < nodal.foldLock.uRawRms, 'nodal fold lowers RMS |u| toward nodal valleys');
  assert.ok(nodal.foldLock.score >= 0 && nodal.foldLock.score <= 1);

  // chi > 0 -> Additive Crest Lock: climbs toward higher |u| crests
  const crest = Engine.foldTrajectoryOnMesh(g, st, sampled.points, { foldCoupling: 0.85 });
  assert.equal(crest.active, true);
  assert.equal(crest.polarity, 'CREST-LOCK');
  assert.ok(crest.foldLock.rmsDisplacement > 0.01, 'crest lock displaces trajectory');
  assert.ok(crest.foldLock.uFoldedRms > crest.foldLock.uRawRms, 'crest lock increases RMS |u| toward resonant crests');
});

test('Two-Way Phase 1: forward Trace->Mesh drive, continuous modeBlend annealing & 3D<->2D Tank bridge stay CFL-stable', () => {
  const g = Engine.createSphericalWireframeGraph({ subdivisions: 2 });
  const tank = Engine.createViscoelasticTank({ size: 48 });
  const st = {
    r: 1.15, rIn: 0.5, amp: 1, f: 1, n: 3, m: 5, k: 1, phaseRad: 0,
    kleinMorph: 3,
    foldCoupling: -0.75,
    archimedesZNorm: 0.0,
    archSpecMode: 'null',
    conductiveMode: 'wave',
    conductiveBoundary: 'osmosis',
    conductiveViscosity: 0.028,
    conductiveCoupling: 0.09,
    formulas: {
      x: 'rIn*(0.62+0.32*cos(TAU*m*t))*cos(TAU*n*t)',
      y: 'rIn*0.32*sin(TAU*m*t)',
      z: 'rIn*(0.62+0.32*cos(TAU*m*t))*sin(TAU*n*t)'
    }
  };
  const sampled = Engine.sample(st, 128);

  let info = null;
  for (let s = 0; s < 12; s++) {
    info = Engine.conductiveMeshFrame(g, st, s / 12, {
      points: sampled.points,
      tank: tank,
      step: true
    });
    tank.step({ eta: 0.5 / 1.15, viscosity: 0.03, boundary: 'osmosis', refractive: true });
  }
  assert.ok(info.traceDriveRms > 0.01, 'forward trajectory drive excites mesh');
  assert.ok(info.tankBridge && info.tankBridge.active, '3D<->2D tank bridge active');
  assert.ok(info.tankBridge.meshToTankInjections > 0, '3D crossings inject ripples into 2D Eikonal Tank');
  assert.ok(tank.metrics(0.45).energyTotal > 1e-4, '2D Eikonal Tank gained wave energy from 3D crossings');
  assert.ok(info.metrics.peakAbs <= 2.5, 'mesh PDE stays CFL-bounded');
  assert.ok(info.modes && info.modes.dominantLabel.length > 0, 'dominant SH mode reported');

  // Now switch off drive and anneal under pure diffusion (modeBlend = 1.0)
  const eBefore = info.metrics.totalEnergy;
  let afterInfo = null;
  for (let s = 0; s < 15; s++) {
    afterInfo = Engine.conductiveMeshFrame(g, Object.assign({}, st, { foldCoupling: 0, conductiveCoupling: 0 }), 0, {
      modeBlend: 1.0,
      step: true
    });
  }
  assert.ok(afterInfo.metrics.totalEnergy < eBefore, 'diffusion annealing dissipates total energy');
  assert.ok(afterInfo.regime === 'ANNEALING' || afterInfo.regime === 'LOCKED', 'regime reports annealing or locked');
});

test('Two-Way Phase 1: ModMatrix routes LFO across bipolar foldCoupling [-1, +1] and reads tap_foldLock', () => {
  assert.ok(ModMatrix.TARGETS.foldCoupling, 'foldCoupling registered in ModMatrix.TARGETS');
  assert.ok(ModMatrix.TAPS.some(t => t.id === 'tap_foldLock'), 'tap_foldLock registered in ModMatrix.TAPS');

  ModMatrix.clearRoutes();
  ModMatrix.setLfoClef('lfo1', 0);
  const st = {
    r: 1, rIn: 0.45, phaseDeg: 0, phaseRad: 0, orderN: 19, f: 1, amp: 1, K: 6, a: 0.5, b: 3, n: 3, m: 2, k: 1,
    foldCoupling: 0,
    lockVolume: false, lockedR0: Engine.cbrt(1 - 0.45 ** 3), archimedesAuto: true,
    toggles: { animate: false, strobeN: false },
    _lastFoldInfo: { active: true, foldLock: { score: 0.82 } }
  };
  ModMatrix.captureBase(st);
  ModMatrix.addRoute('lfo1', 'foldCoupling', 'linear', 0.9);

  let minChi = 1, maxChi = -1;
  for (let i = 0; i < 32; i++) {
    ModMatrix.evaluate(st, i / 32, 0);
    if (st.foldCoupling < minChi) minChi = st.foldCoupling;
    if (st.foldCoupling > maxChi) maxChi = st.foldCoupling;
  }
  assert.ok(minChi < -0.5, 'LFO sweeps foldCoupling into negative Nodal-Fold polarity');
  assert.ok(maxChi > 0.5, 'LFO sweeps foldCoupling into positive Crest-Lock polarity');

  // Verify tap_foldLock reads live score into another parameter
  ModMatrix.clearRoutes();
  ModMatrix.evaluate(st, 0, 0);
  assert.equal(st.foldCoupling, 0, 'clearing routes restores foldCoupling base to 0');
  ModMatrix.captureBase(st, 'r');
  ModMatrix.addRoute('tap_foldLock', 'r', 'linear', 0.5);
  ModMatrix.evaluate(st, 0.25, 0);
  assert.ok(st.r > 1.2, 'tap_foldLock drives target parameter from live foldLock.score');
  ModMatrix.clearRoutes();
});

test('Phase 2: Eikonal Tank continuous boundaryBlend, refractMix & automated tankExcite stay CFL-stable', () => {
  const tank = Engine.createViscoelasticTank({ size: 48 });
  const st = {
    r: 1.0, rIn: 0.45, f: 1, phaseRad: 0, floorSmooth: 0.25, floorDepth: 0.7,
    tankBoundary: 'osmosis', tankBoundaryBlend: 0.5, tankRefractive: true, tankRefractMix: 0.6,
    tankExcite: 0.75,
    formulas: { x: 'r*cos(TAU*t)', y: 'r*sin(TAU*t)', z: '0' }
  };
  st.points = Engine.sample(st, 64).points;
  let field = null;
  for (let i = 0; i < 10; i++) {
    field = Engine.projectTankToFloorField(tank, st, i / 10, { step: true });
  }
  assert.ok(field.tankMetrics.energyTotal > 1e-3, 'automated tankExcite injects energy without manual clicks');
  assert.ok(field.tankMetrics.peakAbs <= 2.5, 'blended Osmosis<->Wavefold & refractMix remain CFL-bounded');
});

test('Phase 2: Conductive Mesh automated meshExcite stacks potential under Hold Gate and rings on release', () => {
  const g = Engine.createSphericalWireframeGraph({ subdivisions: 2 });
  const st = {
    r: 1.0, rIn: 0.45, f: 1, phaseRad: 0,
    conductiveMode: 'wave', conductiveModeBlend: 0.0,
    conductiveBoundary: 'osmosis', conductiveBoundaryBlend: 0.5,
    conductiveHold: false, conductiveHoldGate: 1.0,
    conductiveViscosity: 0.02, conductiveCoupling: 0.05,
    meshExcite: 0.8,
    formulas: { x: 'r*cos(TAU*t)', y: 'r*sin(TAU*t)', z: '0' }
  };
  const pts = Engine.sample(st, 64).points;

  // Hold Gate >= 0.5 freezes stepping while meshExcite stacks static Dirichlet potential
  let held = null;
  for (let i = 0; i < 4; i++) {
    held = Engine.conductiveMeshFrame(g, st, i / 4, { points: pts });
  }
  assert.equal(held.hold, true, 'conductiveHoldGate >= 0.5 engages hold');
  assert.equal(held.metrics.steps, 0, 'mesh does not step while held');
  assert.ok(held.metrics.dirichletEnergy > 0.05, 'meshExcite stacks Dirichlet potential while held');

  // Release Hold Gate -> mesh steps and converts stored potential into kinetic ringing
  st.conductiveHoldGate = 0.0;
  st.meshExcite = 0.0;
  const released = Engine.conductiveMeshFrame(g, st, 0.5, { points: pts });
  assert.equal(released.hold, false);
  assert.ok(released.metrics.steps >= 1);
  assert.ok(released.metrics.kineticEnergy > 1e-4, 'releasing Hold Gate snaps stored tension into kinetic energy');
});

test('Phase 2: Archimedes continuous archDiffMorph sweeps exact Null (-1) <-> Mod (0) <-> Sum (+1) with residualNorm', () => {
  const base = { r: 1, rIn: 0.45, orderN: 19, K: 6, phaseRad: 0, archimedesAuto: false, archimedesZNorm: 0 };
  const spNull = Engine.archimedesSliceSpec(Object.assign({}, base, { archDiffMorph: -1 }), 0, null);
  const spMod  = Engine.archimedesSliceSpec(Object.assign({}, base, { archDiffMorph: 0 }), 0, null);
  const spSum  = Engine.archimedesSliceSpec(Object.assign({}, base, { archDiffMorph: 1 }), 0, null);

  assert.equal(spNull.mode, 'null');
  assert.equal(spMod.mode, 'mod');
  assert.equal(spSum.mode, 'sum');
  assert.equal(spNull.nullDb, -Infinity, 'archDiffMorph = -1 at z=0 preserves exact -Infinity dB null');
  assert.equal(spNull.residualNorm, 0);
  assert.ok(spSum.outRms > spMod.outRms && spMod.outRms > spNull.outRms, 'continuous morph monotonically increases output energy from Null -> Mod -> Sum');
});

test('Phase 2: ModMatrix unifies all Tank, Mesh & Slice PDE targets, taps (tap_domModeL, tap_archDiff) & pdeFold preset', () => {
  const requiredTargets = [
    'conductiveModeBlend', 'conductiveBoundaryBlend', 'conductiveHoldGate', 'meshExcite',
    'floorSmooth', 'floorDepth', 'tankBoundaryBlend', 'tankRefractMix', 'tankExcite',
    'archDiffMorph'
  ];
  for (const k of requiredTargets) {
    assert.ok(ModMatrix.TARGETS[k], `ModMatrix target registered: ${k}`);
  }
  assert.ok(ModMatrix.TAPS.some(t => t.id === 'tap_domModeL'), 'tap_domModeL registered');
  assert.ok(ModMatrix.TAPS.some(t => t.id === 'tap_archDiff'), 'tap_archDiff registered');

  ModMatrix.clearRoutes();
  const st = {
    r: 1, rIn: 0.45, phaseDeg: 0, phaseRad: 0, orderN: 19, f: 1, amp: 1, K: 6, a: 0.5, b: 3, n: 3, m: 2, k: 1,
    foldCoupling: 0, conductiveModeBlend: 0, conductiveBoundaryBlend: 0, conductiveHoldGate: 0, meshExcite: 0,
    floorSmooth: 0.52, floorDepth: 0.68, tankBoundaryBlend: 0, tankRefractMix: 1, tankExcite: 0, archDiffMorph: -1,
    conductiveMode: 'wave', conductiveBoundary: 'osmosis', conductiveHold: false,
    tankBoundary: 'osmosis', tankRefractive: true, archSpecMode: 'null',
    lockVolume: false, lockedR0: Engine.cbrt(1 - 0.45 ** 3), archimedesAuto: true,
    toggles: { animate: false, strobeN: false, conductiveMesh: true },
    _lastConductiveInfo: { potentialNorm: 0.65, kineticNorm: 0.2, modes: { dominantL: 2 } },
    _lastArchSpec: { residualNorm: 0.72 }
  };
  ModMatrix.captureBase(st);
  ModMatrix.applyPreset('pdeFold');
  const rts = ModMatrix.getRoutes();
  assert.ok(rts.some(r => r.dst === 'foldCoupling'));
  assert.ok(rts.some(r => r.dst === 'conductiveModeBlend'));
  assert.ok(rts.some(r => r.dst === 'meshExcite'));
  assert.ok(rts.some(r => r.dst === 'tankExcite'));

  // Evaluate across phase and verify discrete mode sync + live tap driving
  let sawHeat = false, sawWave = false, sawTankDrive = false;
  for (let i = 0; i < 32; i++) {
    ModMatrix.evaluate(st, i / 32, 0);
    if (st.conductiveMode === 'diffusion') sawHeat = true;
    if (st.conductiveMode === 'wave') sawWave = true;
    if (Math.abs(st.tankExcite) > 0.1) sawTankDrive = true;
  }
  assert.ok(sawHeat && sawWave, 'LFO sweeps conductiveModeBlend smoothly across Wave <-> Diffusion');
  assert.ok(sawTankDrive, 'tap_meshEnergy feeds tankExcite in pdeFold preset');

  // Verify tap_domModeL and tap_archDiff drive destinations cleanly
  ModMatrix.clearRoutes();
  ModMatrix.captureBase(st, 'tankRefractMix');
  ModMatrix.captureBase(st, 'archDiffMorph');
  ModMatrix.addRoute('tap_domModeL', 'archDiffMorph', 'linear', 1.0);
  ModMatrix.evaluate(st, 0.25, 0);
  assert.ok(st.archDiffMorph > -0.9, 'tap_domModeL modulates archDiffMorph from live dominant L mode');
  ModMatrix.clearRoutes();
});

test('Phase 3: dimensionalOrderN & ModMatrix dim4d operator enforce exact N(d) = 4^d (4^1->5, 4^2->16, 4^3->64)', () => {
  const d1 = Engine.dimensionalOrderN(1.0);
  const d2 = Engine.dimensionalOrderN(0.5);
  const d3 = Engine.dimensionalOrderN(0.0);

  assert.equal(d1.d, 1);
  assert.equal(d1.exactN, 4);
  assert.equal(d1.orderN, 5); // clamped to orderN slider min 5
  assert.equal(d2.d, 2);
  assert.equal(d2.exactN, 16);
  assert.equal(d2.orderN, 16);
  assert.equal(d3.d, 3);
  assert.equal(d3.exactN, 64);
  assert.equal(d3.orderN, 64);

  // Verify dim4d operator in ModMatrix hits 5 (x=-1), 16 (x=0), 64 (x=+1) on Order N
  assert.ok(ModMatrix.OPERATORS.some(o => o.id === 'dim4d'), 'dim4d operator registered');
  assert.ok(Math.abs(ModMatrix.applyOperator('dim4d', -1) - (-1)) < 1e-6);
  assert.ok(Math.abs(ModMatrix.applyOperator('dim4d',  0) - (-0.6)) < 1e-6);
  assert.ok(Math.abs(ModMatrix.applyOperator('dim4d',  1) - ( 1)) < 1e-6);

  // Verify all 3 Rosetta Showcase presets exist and evaluate cleanly via Presets.list
  const Presets = require('../js/presets.js');
  for (const idx of [16, 17, 18]) {
    const p = Presets.list[idx];
    assert.ok(p && p.formulas && p.mod && p.pde, `Rosetta preset ${idx} has formulas, pde, and mod routes`);
    assert.ok(Array.isArray(p.mod.routes) && p.mod.routes.length >= 4, `Rosetta preset ${idx} has rich LFO routes`);
    const sampled = Engine.sample(Object.assign({}, p.params, { formulas: p.formulas, phaseRad: 0 }), 64);
    const validN = sampled.points.filter(pt => pt && pt.valid).length;
    assert.ok(validN > 50, `Rosetta preset ${idx} samples cleanly in float32`);
  }
});

test('Phase 4D: hilbertQuadrature computes exact 90-deg analytic partner H{cos}=+sin, H{sin}=-cos', () => {
  const N = 256;
  const cosArr = new Float32Array(N);
  const sinArr = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const th = (Math.PI * 2 * 3 * i) / N;
    cosArr[i] = Math.cos(th);
    sinArr[i] = Math.sin(th);
  }
  const hCos = Engine.hilbertQuadrature(cosArr);
  const hSin = Engine.hilbertQuadrature(sinArr);

  let maxErrCos = 0, maxErrSin = 0;
  for (let i = 0; i < N; i++) {
    maxErrCos = Math.max(maxErrCos, Math.abs(hCos[i] - sinArr[i]));
    maxErrSin = Math.max(maxErrSin, Math.abs(hSin[i] - (-cosArr[i])));
  }
  assert.ok(maxErrCos < 1e-4, `H{cos} === +sin (err=${maxErrCos})`);
  assert.ok(maxErrSin < 1e-4, `H{sin} === -cos (err=${maxErrSin})`);
});

test('Phase 4D: rotatePhase4D conserves 4D unitary norm, hits quadrature at 90° and exact polarity inversion at ±180°', () => {
  const st = {
    r: 1.0, rIn: 0.45, amp: 1, f: 2, phaseRad: 0,
    formulas: {
      x: 'r*cos(TAU*t)',
      y: 'r*sin(TAU*f*t)',
      z: 'r*0.6*cos(TAU*3*t)'
    }
  };
  const basePts = Engine.sample(st, 256).points;

  // beta = 0 -> zero-allocation passthrough
  const r0 = Engine.rotatePhase4D(basePts, 0);
  assert.equal(r0.active, false);
  assert.equal(r0.points, basePts);
  assert.equal(r0.polarityLabel, '+POLAR');

  // beta = 90 -> orthogonal quadrature frame with exact 4D norm conservation
  const r90 = Engine.rotatePhase4D(basePts, 90);
  assert.equal(r90.active, true);
  assert.equal(r90.polarityLabel, 'QUAD 90°');
  assert.ok(r90.norm4DDrift < 1e-5, `4D norm conserved at 90° (drift=${r90.norm4DDrift})`);

  // beta = 180 -> exact polarity inversion (y' === -y, z' === -z)
  const r180 = Engine.rotatePhase4D(basePts, 180);
  assert.equal(r180.active, true);
  assert.equal(r180.polarityLabel, '−INVERT');
  assert.ok(r180.norm4DDrift < 1e-5, `4D norm conserved at 180° (drift=${r180.norm4DDrift})`);
  let maxInvErr = 0;
  for (let i = 0; i < basePts.length; i++) {
    maxInvErr = Math.max(maxInvErr, Math.abs(r180.points[i].y + basePts[i].y));
    maxInvErr = Math.max(maxInvErr, Math.abs(r180.points[i].z + basePts[i].z));
  }
  assert.ok(maxInvErr < 1e-4, `exact polarity inversion at 180° (err=${maxInvErr})`);
});

test('Phase 4D: Monad S_d(N; β) updates orthogonal plane in C^2 & ModMatrix routes phase4dDeg + tap_polarity4d', () => {
  const m = Engine.crossDimensionalMonad({ r: 1, rIn: 0.45, orderN: 16, phase4dDeg: 180 });
  assert.equal(m.plane4d.active, true);
  assert.equal(m.plane4d.polarityLabel, '−INVERT');
  assert.ok(Math.abs(m.plane4d.identitySum - 1) < 1e-5, 'cos²β + sin²β === 1');

  const gm = Engine.gestaltMonadScore({ r: 1, rIn: 0.45, orderN: 19, phase4dDeg: 90, toggles: {} });
  assert.equal(gm.activeKeyId, 'collapse', '4D phase auto-selects S_d(N; β) Monad key');
  assert.equal(gm.activeKey.parts.hasBeta4D, true);
  assert.equal(gm.activeKey.parts.betaPol, 'QUAD 90°');

  // Verify ModMatrix phase4dDeg target + tap_polarity4d feedback tap
  assert.ok(ModMatrix.TARGETS.phase4dDeg, 'phase4dDeg registered in ModMatrix.TARGETS');
  assert.ok(ModMatrix.TAPS.some(t => t.id === 'tap_polarity4d'), 'tap_polarity4d registered in ModMatrix.TAPS');
  ModMatrix.clearRoutes();
  const st = {
    r: 1, rIn: 0.45, phaseDeg: 0, phaseRad: 0, phase4dDeg: 0, orderN: 19, f: 1, amp: 1, K: 6, a: 0.5, b: 3, n: 3, m: 2, k: 1,
    lockVolume: false, lockedR0: Engine.cbrt(1 - 0.45 ** 3), archimedesAuto: true,
    toggles: { animate: false, strobeN: false }
  };
  ModMatrix.captureBase(st);
  ModMatrix.addRoute('lfo1', 'phase4dDeg', 'linear', 1.0);
  ModMatrix.addRoute('tap_polarity4d', 'amp', 'linear', 0.5);
  let sawNeg = false, sawPos = false;
  for (let i = 0; i < 32; i++) {
    ModMatrix.evaluate(st, i / 32, 0);
    if (st.phase4dDeg < -120) sawNeg = true;
    if (st.phase4dDeg > 120) sawPos = true;
  }
  assert.ok(sawNeg && sawPos, 'LFO sweeps phase4dDeg across full [-180°, +180°] cycle');
  ModMatrix.clearRoutes();
});

test('Phase 4D Detrend: 3D Analytic Morlet linear ramp z=R*u stays strictly bounded inside outer shell at β=±90° (zero edge horn)', () => {
  const st = {
    r: 1.0, rIn: 0.45, amp: 1, f: 1.5, phaseRad: 0,
    formulas: {
      x: 'r*morlet(u*3.2, 6*f, phase, 1)',
      y: 'r*morletIm(u*3.2, 6*f, phase, 1)',
      z: 'r*u'
    }
  };
  const pts = Engine.sample(st, 256).points;
  const r90 = Engine.rotatePhase4D(pts, 90);
  const r180 = Engine.rotatePhase4D(pts, 180);

  let maxAbsZ90 = 0;
  for (const p of r90.points) {
    maxAbsZ90 = Math.max(maxAbsZ90, Math.abs(p.z));
  }
  assert.ok(maxAbsZ90 < 0.05, `linear ramp z=R*u has zero Hilbert edge horn at β=90° (maxAbsZ=${maxAbsZ90})`);

  // At β=180°, linear ramp cleanly inverts (-R -> +R becomes +R -> -R)
  assert.ok(Math.abs(r180.points[0].z - (+1.0)) < 1e-3, 'ramp start inverts cleanly to +R at 180°');
  assert.ok(Math.abs(r180.points[r180.points.length - 1].z - (-1.0)) < 1e-3, 'ramp end inverts cleanly to -R at 180°');
});

test('Stage 5K: hollowSphereInertiaRatio & Fluid Trackball Roll couple Eikonal Tank slope <-> SU(2) rolling + dipole wake across octaves', () => {
  // Exact classical hollow-sphere inertia ratio (1-eta^5)/(1-eta^3) without 0/0 singularity at eta=1
  assert.ok(Math.abs(Engine.hollowSphereInertiaRatio(0) - 1.0) < 1e-5, 'solid ball inertia ratio === 1.0');
  assert.ok(Math.abs(Engine.hollowSphereInertiaRatio(1) - (5 / 3)) < 1e-5, 'thin hollow shell inertia ratio === 5/3');
  assert.ok(Engine.hollowSphereInertiaRatio(0.6) > 1.0 && Engine.hollowSphereInertiaRatio(0.6) < (5 / 3));

  const tank = Engine.createViscoelasticTank({ size: 48 });
  // Drop an off-center wave pulse to create a real surface slope nabla u_tank(0,0) beneath the epicenter
  tank.injectPulse(0.28, 0.0, 1.4, 0.16);
  for (let s = 0; s < 5; s++) tank.step({ eta: 0.45, viscosity: 0.02, boundary: 'osmosis', refractive: true });

  const tb = Engine.createTrackballRoll();
  const st = {
    r: 1.0, rIn: 0.45, amp: 1.2, floorDepth: 0.85, floorSmooth: 0.3,
    sentinelOctave: 8, floorTimeOct: -8, floorZoomLog: 0.7295,
    fluidRoll: 0.85, phase4dDeg: 45, staticMode: false
  };
  let info = null;
  for (let i = 0; i < 8; i++) {
    info = Engine.stepTrackballRoll(tb, tank, st);
    tank.step({ eta: 0.45, viscosity: 0.02, boundary: 'osmosis', refractive: true });
  }
  assert.equal(info.active, true);
  assert.ok(info.rollSpeed > 1e-3, `fluid slope torques hollow sphere into rolling motion (rollSpeed=${info.rollSpeed})`);
  const qNorm = Math.hypot(info.q[0], info.q[1], info.q[2], info.q[3]);
  assert.ok(Math.abs(qNorm - 1.0) < 1e-4, 'SU(2) trackball quaternion remains unit norm');
  assert.ok(info.radiancePotential > 1.0, 'positive Sentinel octave boosts surface radiance scaling');
  assert.ok(info.wakeAmp > 0, 'rolling sphere injects odd-parity dipole wake back into Eikonal Tank');

  // Verify ModMatrix fluidRoll target & tap_rollSpeed tap
  assert.ok(ModMatrix.TARGETS.fluidRoll, 'fluidRoll registered in ModMatrix.TARGETS');
  assert.ok(ModMatrix.TAPS.some(t => t.id === 'tap_rollSpeed'), 'tap_rollSpeed registered in ModMatrix.TAPS');
});
