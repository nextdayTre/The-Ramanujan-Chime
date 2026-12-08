/* ===== Harmony.ModMatrix — Deterministic Parent-Clock LFO & Logical Entanglement Matrix =====
   Zero-build classic script (shared browser + Node compatible).
   Implements FabFilter Volcano-style click-and-drag modulation routing with:
     - Deterministic Parent Clock (synced to state.playT or optional Free Hz)
     - Child LFOs (Sine, Triangle/Ping-Pong, Saw/Repeat, Square) at harmonic ratios
     - Geometric & State Entanglement Taps (eta, eta^2 Jacobian, alpha, Phase phi, 4-Bit Nibble, Order N)
     - Logical Transfer Operators (Linear, cos, sin, Jacobian x^2, Quant 4-Bit, Snap Syzygy, Gate == 0x8, Gate |z|<=r)
     - Two-pass topological evaluation so cross-parameter chains (e.g. LFO1 -> Phase -> Slice z) stay zero-drift
     - Clean base vs. effective separation so clearing/muting routes restores exact user values. */
(function (root) {
  'use strict';

  var Harmony = root.Harmony = root.Harmony || {};

  var LFO_COLORS = ['#36d6c8', '#6ee7a0', '#ffb04d', '#ff5ca8'];

  var OPERATORS = [
    { id: 'linear',   label: 'Linear',       desc: 'Direct bipolar modulation around base value.' },
    { id: 'cos',      label: 'cos(pi*x)',    desc: 'Phase-locked cosine entanglement (zero drift).' },
    { id: 'sin',      label: 'sin(pi*x)',    desc: 'Quadrature sine entanglement (90 deg shift).' },
    { id: 'jacobian', label: 'Jacobian x^2', desc: 'Constant-volume radial expansion warp (dR/dr = eta^2).' },
    { id: 'qPrime',   label: 'Prime Key',    desc: 'Target-aware key signature: snap strictly onto prime orders/ratios (cofactor 1, zero subgroup collapse).', targetAware: true },
    { id: 'qDivisor', label: 'Divisor Key',  desc: 'Target-aware lattice: snap onto divisors of active composite Order N / 60 (shared LCS clockwork gears).', targetAware: true },
    { id: 'qJust',    label: 'Just / Modal', desc: 'Target-aware harmonic key: snap Cavity r to exact 0-cent Consonant Ratio locks or 5-limit musical steps.', targetAware: true },
    { id: 'dim4d',    label: 'Dim 4^d',      desc: 'Holographic dimensional scaling N(d) = 4^d (4¹=4 spine → 4²=16 hex slice → 4³=64 R₆₄ barrel). Invert to lock inversely with Collapse λ!' },
    { id: 'qNibble',  label: 'Quant 4-Bit',  desc: 'Quantize signal onto 16 discrete 4-bit nibble steps (0x0..0xF).' },
    { id: 'q12',      label: 'Quant 12-Tone',desc: 'Quantize onto the 12 chromatic pitch classes (30 deg steps on Phase).' },
    { id: 'fifths',   label: 'Fifths (+7)',  desc: 'Step around the Circle of Fifths (+7 mod 12); Invert for Circle of Fourths (+5).' },
    { id: 'qSyzygy',  label: 'Snap Syzygy',  desc: 'Lock modulation onto modal ratios (0, .50, 2/3, -3dB, .75).' },
    { id: 'resQ',     label: 'Resonant Q Bell', desc: 'Pro-Q 4 style second-order resonant bell centered at x=0 (Q = 1/(1−η) from hollow shell sharpness; Invert to notch/cut).' },
    { id: 'gate8',    label: 'Gate == 0x8',  desc: 'Logical highlight / pulse on 1000_2 (8) zero-crossing.' },
    { id: 'gatePlat', label: 'Gate |z|<=r',  desc: 'Pass signal only inside Archimedes constant-area plateau.' }
  ];

  var TAPS = [
    { id: 'tap_sliceZ',     label: 'Slice z(t)',    short: 'z(t)', color: '#6ee7a0', desc: 'Archimedes axial slice height z/R ∈ [−1, +1] sweeping across the constant-area cavity plateau.' },
    { id: 'tap_eta',        label: 'eta = r/R',     short: 'eta',  color: '#36d6c8', desc: 'Cavity-to-carrier radius ratio η = r/R mapped bipolarly across [−1, +1].' },
    { id: 'tap_eta2',       label: 'eta^2 Jacobian',short: 'eta2', color: '#4df3dd', desc: 'Isochoric Lock-V radial Jacobian dR/dr|_V = η² = A_in / A_out.' },
    { id: 'tap_phase',      label: 'Phase phi',     short: 'phi',  color: '#9d8cff', desc: 'Current oscillator phase φ normalized across [−180°, +180°] → [−1, +1].' },
    { id: 'tap_polarity4d', label: '4D Polarity',   short: 'cosβ', color: '#ff5ca8', desc: 'Unitary 4D Phase polarity cos(β) ∈ [−1, +1] (+1 normal, 0 orthogonal quadrature 90°, −1 inverted polarity).' },
    { id: 'tap_nibble',     label: '4-Bit Nibble',  short: '4b',   color: '#ffb04d', desc: 'Four-Bit Orbit elevation nibble (0x0..0xF centered on 0x8 palindrome).' },
    { id: 'tap_bitwave',    label: 'BitWave Reg',   short: 'bw',   color: '#4af28a', desc: 'Live BitWave monotone-cubic register waveform sampled at master clock Φ.' },
    { id: 'tap_detune',     label: 'Tuner Δ¢',      short: 'Δ¢',   color: '#ffd166', desc: 'Vessel Calculus V⁽²⁾ modal detuning residual relative to nearest simple ratio lock.' },
    { id: 'tap_dV',         label: 'Vessel V̇/V',    short: 'V̇/V',  color: '#38bdf8', desc: 'Normalized volumetric breathing rate V̇/V (real part of Laplace frequency s = V̇/V + iω).' },
    { id: 'tap_barrier',    label: '|P|−R Barrier', short: '|P|R', color: '#ff6b7a', desc: 'Epicenter vector signed crossing (|P| − R)/R: 0 sits ON SPHERE, negative inside shell/cavity, positive pierces OUTSIDE.' },
    { id: 'tap_quadVel',    label: 'Quad dθ/dt',    short: 'dθ',   color: '#60a5fa', desc: 'Instantaneous 2D quadrature angular velocity (x·ẏ − y·ẋ)/(x²+y²) from 1 · Scopes (zero FFT).' },
    { id: 'tap_collapseZ',  label: 'Collapse Z',    short: 'Z',    color: '#4af28a', desc: 'Dual-quadrature Collapse error voltage Z = A − K (drops to 0 at exact κ=1 −∞ dB null lock).' },
    { id: 'tap_specPeak',   label: 'Spec Peak Hz',  short: 'fPk',  color: '#ff5ca8', desc: 'Dominant log-frequency spectrogram peak (32 Hz – 12 kHz) from 6 · Floor WT / ItWave.' },
    { id: 'tap_meshEnergy', label: 'Mesh uᵀLu',     short: 'uLu',  color: '#4df3dd', desc: 'Conductive Icosphere Dirichlet potential tension (½ uᵀLu): rises while sculpted/held, drops on snap-back release.' },
    { id: 'tap_meshKinetic',label: 'Mesh Kinetic',  short: 'Kin',  color: '#ff8c42', desc: 'Conductive Icosphere wave velocity energy (½‖u̇‖²): 0 while held/paused, spikes on Ping & snap-back release!' },
    { id: 'tap_foldLock',   label: 'Fold Lock',     short: 'Fold', color: '#a78bfa', desc: 'Two-Way Mesh ↔ Trace Fold Lock fidelity [0..1] (how tightly the folded orbit settles into nodal valleys or resonant crests).' },
    { id: 'tap_domModeL',   label: 'Mesh Mode ℓ',   short: 'ℓ',    color: '#38bdf8', desc: 'Dominant Spherical Harmonic degree ℓ/4 ∈ [0..1] of the Conductive Laplacian Mesh (0=Monopole, .25=Dipole, .50=Quadrupole, .75=Quadray, 1=Hexadecapole).' },
    { id: 'tap_archDiff',   label: 'Arch ΔΦ',       short: 'ΔΦ',   color: '#6ee7a0', desc: 'Archimedes Differential Slice residual energy [0..1] (drops to 0 at −∞ dB Null lock, rises on constructive mismatch).' },
    { id: 'tap_tankEnergy', label: 'Tank ∂u/∂t',    short: '∂u',   color: '#ffb04d', desc: 'Eikonal 2D Tank wave velocity |∂u/∂t| & ripple energy across the refractive cavity ring.' },
    { id: 'tap_rollSpeed',  label: 'Roll |ω|',      short: '|ω|',  color: '#36d6c8', desc: 'Fluid-driven Trackball angular roll speed |ω| around the fixed epicenter (scaled by hollow-sphere inertia μ_I(η) & Radiance Φ).' },
    { id: 'tap_itwave',     label: 'ItWave STFT',   short: 'IW',   color: '#67e8f9', desc: 'Live ItWave STFT spectrogram scanhead & spectral centroid [-1..+1]: route to Freq f, Phase φ, Cavity r, or Collapse λ!' }
  ];

  function evalBitWaveTap(phase, state, playT) {
    var feed = Harmony.BitWaveFeed;
    if (feed && typeof feed.getLfoNibbles === 'function' && typeof feed.sampleMonotone === 'function') {
      return clamp(feed.sampleMonotone(feed.getLfoNibbles(state, playT), phase), -1, 1);
    }
    var u = ((phase % 1) + 1) % 1;
    var nib = Math.round((Math.sin(u * Math.PI * 2) * 0.5 + 0.5) * 15);
    return (nib - 8) / 8;
  }

  // Routable target parameters mapped directly onto Harmony.App live state
  var TARGETS = {
    r:               { key: 'r',               label: 'Outer R',    min: 0.3,  max: 2.6,  isInt: false, inputId: 'radius',          outId: 'radiusOut',          fmt: function (v) { return v.toFixed(2); } },
    rIn:             { key: 'rIn',             label: 'Cavity r',   min: 0.0,  max: 2.4,  isInt: false, inputId: 'innerRadius',     outId: 'innerRadiusOut',     fmt: function (v) { return v.toFixed(2); } },
    archimedesZNorm: { key: 'archimedesZNorm', label: 'Slice z/R',  min: -1.0, max: 1.0,  isInt: false, inputId: 'rackSliceZ',      outId: 'rackSliceZOut',      fmt: function (v) { return (v >= 0 ? '+' : '') + v.toFixed(2); } },
    orderN:          { key: 'orderN',          label: 'Order N',    min: 5,    max: 64,   isInt: true,  inputId: 'orderN',          outId: 'orderNOut',          fmt: function (v) { return String(Math.round(v)); } },
    phaseDeg:        { key: 'phaseDeg',        label: 'Phase phi',  min: -180, max: 180,  isInt: false, inputId: 'phaseSlider',     outId: 'phaseOut',           fmt: function (v) { return Math.round(v) + '\u00B0'; } },
    phase4dDeg:      { key: 'phase4dDeg',      label: 'Phase 4D β', min: -180, max: 180,  isInt: false, def: 0, inputId: 'phase4dSlider', outId: 'phase4dOut',      fmt: function (v) { var r = Math.round(v); return (r > 0 ? '+' : '') + r + '\u00B0'; } },
    kleinMorph:      { key: 'kleinMorph',      label: 'Klein V4',   min: 0.0,  max: 3.0,  isInt: false, def: 3.0, inputId: 'kleinMorphSlider', outId: 'kleinMorphOut', fmt: function (v) { var E = Harmony.engine; return (E && E.kleinV4State) ? E.kleinV4State(v).label : v.toFixed(2); } },
    kleinCosMorph:   { key: 'kleinCosMorph',   label: 'Klein cos',  min: 0.0,  max: 3.0,  isInt: false, def: 0.0, inputId: 'kleinCosSlider',   outId: 'kleinCosOut',   fmt: function (v) { var E = Harmony.engine; return (E && E.kleinCosineState) ? E.kleinCosineState(v).label : v.toFixed(2); } },
    f:               { key: 'f',               label: 'Freq f',     min: 0.5,  max: 8.0,  isInt: false, inputId: 'freq',            outId: 'freqOut',            fmt: function (v) { return v.toFixed(1); } },
    amp:             { key: 'amp',             label: 'Gain amp',   min: 0.1,  max: 2.5,  isInt: false, inputId: 'amp',             outId: 'ampOut',             fmt: function (v) { return v.toFixed(2); } },
    K:               { key: 'K',               label: 'Partials K', min: 0,    max: 14,   isInt: true,  inputId: 'harmonicsK',      outId: 'harmonicsKOut',      fmt: function (v) { return String(Math.round(v)); } },
    a:               { key: 'a',               label: 'Decay a',    min: 0.15, max: 0.85, isInt: false, inputId: 'fractalA',        outId: 'fractalAOut',        fmt: function (v) { return v.toFixed(2); } },
    b:               { key: 'b',               label: 'Lacunarity b', min: 2,  max: 9,    isInt: true,  inputId: 'fractalB',        outId: 'fractalBOut',        fmt: function (v) { return String(Math.round(v)); } },
    n:               { key: 'n',               label: 'Ratio n',    min: 1,    max: 8,    isInt: true,  inputId: 'ratioN',          outId: 'ratioNOut',          fmt: function (v) { return String(Math.round(v)); } },
    m:               { key: 'm',               label: 'Ratio m',    min: 1,    max: 8,    isInt: true,  inputId: 'ratioM',          outId: 'ratioMOut',          fmt: function (v) { return String(Math.round(v)); } },
    k:               { key: 'k',               label: 'Ratio k',    min: 1,    max: 8,    isInt: true,  inputId: 'ratioK',          outId: 'ratioKOut',          fmt: function (v) { return String(Math.round(v)); } },
    collapseLambda:  { key: 'collapseLambda',  label: 'Collapse λ', min: 0.0,  max: 1.0,  isInt: false, inputId: 'collapseLambdaSlider', outId: 'collapseLambdaOut', fmt: function (v) { return v.toFixed(2); } },
    attractKappa:    { key: 'attractKappa',    label: 'Attract κ',  min: 0.0,  max: 1.0,  isInt: false, inputId: 'attractKappaSlider',   outId: 'attractKappaOut',   fmt: function (v) { return v.toFixed(2); } },
    itwaveMorph:     { key: 'itwaveMorph',     label: 'ItWave μ',   min: 0.0,  max: 1.0,  isInt: false, inputId: 'itwaveMorphSlider',    outId: 'itwaveMorphOut',    fmt: function (v) { return v.toFixed(2); } },
    conductiveViscosity:     { key: 'conductiveViscosity',     label: 'Mesh Damp γ',    min: 0.002, max: 0.16, isInt: false, def: 0.028, inputId: 'condViscSlider',    outId: 'condViscOut',    fmt: function (v) { return v.toFixed(3); } },
    conductiveCoupling:      { key: 'conductiveCoupling',      label: 'Strut Coup g',   min: 0.0,   max: 0.18, isInt: false, def: 0.09,  inputId: 'condCoupSlider',    outId: 'condCoupOut',    fmt: function (v) { return Math.round(v * 100) + '%'; } },
    foldCoupling:            { key: 'foldCoupling',            label: 'Fold χ',         min: -1.0,  max: 1.0,  isInt: false, def: 0.0,   inputId: 'condFoldSlider',    outId: 'condFoldOut',    fmt: function (v) { if (Math.abs(v) < 0.01) return '0.00'; return (v > 0 ? '+' : '−') + Math.abs(v).toFixed(2); } },
    conductiveModeBlend:     { key: 'conductiveModeBlend',     label: 'Mesh Wave↔Heat', min: 0.0,   max: 1.0,  isInt: false, def: 0.0,   inputId: 'condModeSlider',    outId: 'condModeOut',    fmt: function (v) { return v < 0.25 ? 'Wave' : (v > 0.75 ? 'Heat' : (Math.round(v * 100) + '%H')); } },
    conductiveBoundaryBlend: { key: 'conductiveBoundaryBlend', label: 'Mesh Osm↔Fold',  min: 0.0,   max: 1.0,  isInt: false, def: 0.0,   fmt: function (v) { return v >= 0.5 ? ('Fold ' + Math.round(v * 100) + '%') : ('Osm ' + Math.round((1 - v) * 100) + '%'); } },
    conductiveHoldGate:      { key: 'conductiveHoldGate',      label: 'Mesh Hold Gate', min: 0.0,   max: 1.0,  isInt: false, def: 0.0,   fmt: function (v) { return v >= 0.5 ? 'HOLD' : 'LIVE'; } },
    meshExcite:              { key: 'meshExcite',              label: 'Mesh Excite',    min: -1.0,  max: 1.0,  isInt: false, def: 0.0,   inputId: 'condExciteSlider',  outId: 'condExciteOut',  fmt: function (v) { return (v >= 0 ? '+' : '') + v.toFixed(2); } },
    floorSmooth:             { key: 'floorSmooth',             label: 'Tank Visc / Sm', min: 0.0,   max: 1.0,  isInt: false, def: 0.52,  inputId: 'floorSmoothSlider', outId: 'floorSmoothOut', fmt: function (v) { return Math.round(v * 100) + '%'; } },
    floorDepth:              { key: 'floorDepth',              label: 'Tank Depth',     min: 0.15,  max: 1.25, isInt: false, def: 0.68,  inputId: 'floorDepthSlider',  outId: 'floorDepthOut',  fmt: function (v) { return Math.round(v * 100) + '%'; } },
    tankBoundaryBlend:       { key: 'tankBoundaryBlend',       label: 'Tank Osm↔Fold',  min: 0.0,   max: 1.0,  isInt: false, def: 0.0,   fmt: function (v) { return v >= 0.5 ? ('Fold ' + Math.round(v * 100) + '%') : ('Osm ' + Math.round((1 - v) * 100) + '%'); } },
    tankRefractMix:          { key: 'tankRefractMix',          label: 'Tank Refract α', min: 0.0,   max: 1.0,  isInt: false, def: 1.0,   fmt: function (v) { return Math.round(v * 100) + '%'; } },
    tankExcite:              { key: 'tankExcite',              label: 'Tank Excite',    min: -1.0,  max: 1.0,  isInt: false, def: 0.0,   fmt: function (v) { return (v >= 0 ? '+' : '') + v.toFixed(2); } },
    fluidRoll:               { key: 'fluidRoll',               label: 'Fluid Roll',     min: 0.0,   max: 1.0,  isInt: false, def: 0.0,   fmt: function (v) { return Math.round(v * 100) + '%'; } },
    archDiffMorph:           { key: 'archDiffMorph',           label: 'Arch Null↔Sum',  min: -1.0,  max: 1.0,  isInt: false, def: -1.0,  fmt: function (v) { return v < -0.33 ? 'Null' : (v > 0.33 ? 'Sum' : 'Mod'); } },
    floorZoomLog:    { key: 'floorZoomLog',    label: 'Floor Zoom', min: 0.0,  max: 1.0,  isInt: false, inputId: 'floorZoomSlider', outId: 'floorZoomOut',       fmt: function (v) { var E = Harmony.engine; return (E && E.fmtZoomSec && E.floorZoomSec) ? E.fmtZoomSec(E.floorZoomSec(v)) : v.toFixed(2); } }
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function evalWave(wave, phase) {
    var u = ((phase % 1) + 1) % 1;
    if (wave === 'sine') return Math.sin(u * Math.PI * 2);
    if (wave === 'tri')  return u < 0.25 ? u * 4 : (u < 0.75 ? 2 - u * 4 : u * 4 - 4);
    if (wave === 'saw')  return u * 2 - 1;
    if (wave === 'sq')   return u < 0.5 ? 1 : -1;
    return Math.sin(u * Math.PI * 2);
  }

  // Exact analytical derivative d(evalWave)/d(phase) for deterministic Vessel Calculus rates (dR, dr)
  function evalWaveDeriv(wave, phase) {
    var u = ((phase % 1) + 1) % 1;
    if (wave === 'sine') return Math.PI * 2 * Math.cos(u * Math.PI * 2);
    if (wave === 'tri')  return (u < 0.25 || u >= 0.75) ? 4 : -4;
    if (wave === 'saw')  return 2;
    if (wave === 'sq')   return 0;
    return Math.PI * 2 * Math.cos(u * Math.PI * 2);
  }

  function isTargetAwareOp(op) {
    return op === 'qPrime' || op === 'qDivisor' || op === 'qJust';
  }

  function lfoEffectiveRate(lfo) {
    var clef = (lfo && typeof lfo.clef === 'number' && isFinite(lfo.clef)) ? clamp(Math.round(lfo.clef), -4, 4) : 0;
    return (lfo && lfo.ratio ? lfo.ratio : 1) * Math.pow(2, clef);
  }

  function applyOperator(op, x, ctx) {
    if (op === 'linear')   return x;
    if (op === 'cos')      return Math.cos(x * Math.PI);
    if (op === 'sin')      return Math.sin(x * Math.PI);
    if (op === 'jacobian') return (x < 0 ? -1 : 1) * x * x;
    if (isTargetAwareOp(op)) {
      // Normalized preview staircase when called standalone (e.g. Entanglement Scope or unit tests)
      var Engine = Harmony.engine;
      if (ctx && ctx.targetKey && TARGETS[ctx.targetKey] && Engine && typeof Engine.snapToKeySignature === 'function') {
        var m = TARGETS[ctx.targetKey];
        var baseV = ctx.baseVal != null ? ctx.baseVal : (m.min + m.max) * 0.5;
        var spanV = (m.max - m.min) * 0.5;
        var depV = ctx.depth != null ? ctx.depth : 1;
        var candV = clamp(baseV + x * depV * spanV, m.min, m.max);
        var snappedV = Engine.snapToKeySignature(op, ctx.targetKey, candV, m, ctx.state || {});
        return spanV > 0 ? clamp((snappedV - baseV) / (Math.max(1e-6, Math.abs(depV)) * spanV), -1, 1) * (depV < 0 ? -1 : 1) : x;
      }
      var steps = op === 'qPrime' ? 8 : (op === 'qDivisor' ? 6 : 9);
      var idxK = clamp(Math.round(((x + 1) * 0.5) * (steps - 1)), 0, steps - 1);
      return (idxK / (steps - 1)) * 2 - 1;
    }
    if (op === 'dim4d') {
      // Exact exponential scaling 4^(1 + 2u) in [4, 64] mapped to [-1, +1] so u=0->4^1, u=0.5->4^2=16, u=1->4^3=64
      var u4 = clamp((x + 1) * 0.5, 0, 1);
      var n4 = Math.pow(4, 1 + 2 * u4);
      return clamp((n4 - 34) / 30, -1, 1);
    }
    if (op === 'qNibble')  return Math.round(((x + 1) * 0.5) * 15) / 7.5 - 1;
    if (op === 'q12') {
      var k12 = clamp(Math.floor(((x + 1) * 0.5) * 12), 0, 11);
      return (k12 >= 6 ? k12 - 12 : k12) / 6;
    }
    if (op === 'fifths') {
      var kf = clamp(Math.floor(((x + 1) * 0.5) * 12), 0, 11);
      var step5 = (kf * 7) % 12;
      return (step5 >= 6 ? step5 - 12 : step5) / 6;
    }
    if (op === 'qSyzygy') {
      var snaps = [0, 0.5, 2 / 3, Math.SQRT1_2, 0.75];
      var idx = clamp(Math.floor(((x + 1) * 0.5) * snaps.length), 0, snaps.length - 1);
      return snaps[idx] * 2 - 1;
    }
    if (op === 'resQ') {
      var etaQ = (ctx && typeof ctx.eta === 'number' && isFinite(ctx.eta)) ? clamp(ctx.eta, 0, 0.92) : 0.45;
      var qFactor = clamp(1 / Math.max(0.125, 1 - etaQ), 1, 8);
      var uDet = 2 * qFactor * x;
      return 1 / Math.sqrt(1 + uDet * uDet);
    }
    if (op === 'gate8') {
      return (ctx && ctx.nibble === 8) ? 1 : (((ctx ? ctx.nibble : 8) / 7.5) - 1) * 0.65;
    }
    if (op === 'gatePlat') {
      var inside = ctx && Math.abs(ctx.sliceZ) <= ctx.eta;
      return inside ? x : 0;
    }
    return x;
  }

  // ---- Free-Compute Vantage Point Evaluators (zero-FFT, read-only) ----
  var LOG_SPEC_MIN = Math.log(32);
  var LOG_SPEC_SPAN = Math.log(12000 / 32);

  function samplePointAt(state, playT, Engine) {
    var tNorm = ((playT || 0) % 1 + 1) % 1;
    var pts = state && state.points;
    if (pts && pts.length > 2) {
      var idx = Math.round(tNorm * (pts.length - 1));
      var p = pts[clamp(idx, 0, pts.length - 1)];
      if (p && p.valid) {
        var iPrev = (idx - 1 + pts.length) % pts.length;
        var iNext = (idx + 1) % pts.length;
        var pPrev = pts[iPrev];
        var pNext = pts[iNext];
        var dt = 2 / Math.max(1, pts.length - 1);
        return { p: p, pPrev: pPrev, pNext: pNext, dt: dt };
      }
    }
    if (Engine && typeof Engine.point === 'function' && state && state.formulas && state.formulas.x && state.formulas.y) {
      var eps = 0.002;
      var pc = Engine.point(state, tNorm);
      var pp = Engine.point(state, (tNorm - eps + 1) % 1);
      var pn = Engine.point(state, (tNorm + eps) % 1);
      if (pc && pc.valid) return { p: pc, pPrev: pp, pNext: pn, dt: 2 * eps };
    }
    return null;
  }

  function evalVantageTaps(state, playT, curR, curEta, curPhaseDeg, Engine) {
    var tNorm = ((playT || 0) % 1 + 1) % 1;
    var safeR = Math.max(0.05, curR || 1);
    var sp = samplePointAt(state, tNorm, Engine);

    // 1. Epicenter |P| - R Barrier Crossing: 0 = ON SPHERE, <0 inside, >0 piercing outside
    var barrierVal = 0;
    var quadVelVal = 0;
    if (sp && sp.p && sp.p.valid) {
      var px = sp.p.x, py = sp.p.y, pz = sp.p.z || 0;
      var mag = Math.sqrt(px * px + py * py + pz * pz);
      barrierVal = clamp((mag - safeR) / safeR, -1, 1);

      if (sp.pPrev && sp.pNext && sp.pPrev.valid && sp.pNext.valid && sp.dt > 0) {
        var dx = (sp.pNext.x - sp.pPrev.x) / sp.dt;
        var dy = (sp.pNext.y - sp.pPrev.y) / sp.dt;
        var r2 = px * px + py * py;
        var omega = r2 > 1e-8 ? ((px * dy - py * dx) / r2) : 0;
        quadVelVal = isFinite(omega) ? clamp(Math.tanh(omega / (Math.PI * 4)), -1, 1) : 0;
      }
    } else {
      var ampFallback = (state && typeof state.amp === 'number' && isFinite(state.amp)) ? state.amp : 1;
      barrierVal = clamp(ampFallback - 1, -1, 1);
      var fFallback = (state && typeof state.f === 'number' && isFinite(state.f)) ? state.f : 1;
      quadVelVal = clamp(Math.tanh(fFallback * 0.5), -1, 1);
    }

    // 3. Collapse Z = A - K residual error voltage (0 at exact κ=1 null lock or λ=κ=0)
    var collapseVal = 0;
    var cp = state && state._lastCollapseProfile;
    if (cp && cp.residual && cp.residual.length > 0) {
      var cIdx = clamp(Math.floor(tNorm * cp.residual.length), 0, cp.residual.length - 1);
      collapseVal = clamp(Number(cp.residual[cIdx]) || 0, -1, 1);
    } else if (state && ((state.collapseLambda || 0) > 1e-4 || (state.attractKappa || 0) > 1e-4) &&
               Engine && typeof Engine.cavityCollapseProfile === 'function') {
      var cpLive = Engine.cavityCollapseProfile(state, {
        lambda: state.collapseLambda || 0,
        kappa: state.attractKappa || 0,
        bins: 64
      });
      if (cpLive && cpLive.residual && cpLive.residual.length > 0) {
        var cIdx2 = clamp(Math.floor(tNorm * cpLive.residual.length), 0, cpLive.residual.length - 1);
        collapseVal = clamp(Number(cpLive.residual[cIdx2]) || 0, -1, 1);
      }
    }

    // 4. Spectrogram Peak Frequency (log-Hz across 32 Hz .. 12 kHz -> [-1, +1])
    var fi = state && state._lastFloorInfo;
    var fHz = (fi && typeof fi.peakFreqHz === 'number' && fi.peakFreqHz > 0)
      ? fi.peakFreqHz
      : (98.0 * Math.max(0.25, (state && state.f) || 1) * Math.pow(2, ((curPhaseDeg || 0) / 180) * 0.5));
    var specNorm = (Math.log(clamp(fHz, 32, 12000)) - LOG_SPEC_MIN) / LOG_SPEC_SPAN;
    var specPeakVal = clamp(specNorm * 2 - 1, -1, 1);

    // 5. Conductive Mesh Potential Tension (u^T L u) & Kinetic Snap-Back (1/2 ||du/dt||^2)
    var meshPotVal = 0;
    var meshKinVal = 0;
    var ci = state && state._lastConductiveInfo;
    if (ci) {
      if (typeof ci.potentialNorm === 'number' && isFinite(ci.potentialNorm)) {
        meshPotVal = clamp(ci.potentialNorm, 0, 1);
      } else if (ci.metrics) {
        meshPotVal = clamp(Math.tanh(Math.max(0, Number(ci.metrics.dirichletEnergy) || 0) * 0.14), 0, 1);
      }
      if (typeof ci.kineticNorm === 'number' && isFinite(ci.kineticNorm)) {
        meshKinVal = clamp(ci.kineticNorm, 0, 1);
      } else if (ci.metrics) {
        meshKinVal = clamp(Math.tanh(Math.max(0, Number(ci.metrics.kineticEnergy) || 0) * 0.70), 0, 1);
      }
    }

    // 6. Eikonal 2D Tank velocity |du/dt| + wave energy (0 at rest -> +1 on ripples)
    var tankVal = 0;
    var ti = state && state._lastTankInfo;
    if (ti && ti.metrics) {
      var tVel = Number(ti.metrics.velRms != null ? ti.metrics.velRms : (ti.metrics.peakVel != null ? ti.metrics.peakVel : (ti.metrics.rmsVel || 0))) || 0;
      var tE = Number(ti.metrics.energyTotal != null ? ti.metrics.energyTotal : (ti.metrics.totalEnergy || 0)) || 0;
      tankVal = clamp(Math.tanh(Math.max(0, tVel * 2.5 + tE * 0.35)), 0, 1);
    }
    var foldLockVal = (state && state._lastFoldInfo && state._lastFoldInfo.active && state._lastFoldInfo.foldLock)
      ? clamp(Number(state._lastFoldInfo.foldLock.score) || 0, 0, 1)
      : 0;
    var domModeLVal = (ci && ci.modes && typeof ci.modes.dominantL === 'number')
      ? clamp(ci.modes.dominantL / 4, 0, 1)
      : 0;
    var archDiffVal = (state && state._lastArchSpec && typeof state._lastArchSpec.residualNorm === 'number')
      ? clamp(state._lastArchSpec.residualNorm, 0, 1)
      : 0;
    var pol4dVal = Math.cos(((Number(state && state.phase4dDeg) || 0) * Math.PI) / 180);
    var rollSpdVal = (state && state._lastTrackball && typeof state._lastTrackball.rollSpeed === 'number')
      ? clamp(Math.tanh(state._lastTrackball.rollSpeed * 1.4), 0, 1)
      : 0;

    // 7. Live ItWave STFT spectrogram energy + spectral centroid + scanhead phase (bipolar [-1..+1], 0 when idle)
    var itwaveVal = 0;
    var iwf = state && state._lastItWaveFrame;
    if (iwf) {
      var iwMin = Math.max(1, iwf.fMin || 16.35);
      var iwMax = Math.max(iwMin + 1, iwf.fMax || 8000);
      var iwPeakN = (iwf.peakFreqHz > 0)
        ? clamp(Math.log(Math.max(iwMin, iwf.peakFreqHz) / iwMin) / Math.max(1e-6, Math.log(iwMax / iwMin)), 0, 1)
        : 0.5;
      var iwColRms = 0;
      if (iwf.activeColMag && iwf.activeColMag.length) {
        var iwSq = 0;
        for (var iwc = 0; iwc < iwf.activeColMag.length; iwc++) {
          var iwv = iwf.activeColMag[iwc];
          iwSq += iwv * iwv;
        }
        iwColRms = Math.sqrt(iwSq / iwf.activeColMag.length);
      } else {
        iwColRms = clamp(iwf.rms || 0, 0, 1);
      }
      var iwColE = clamp(iwColRms * 2.4, 0, 1);
      var iwScan = isFinite(iwf.scanFrac) ? clamp(iwf.scanFrac, 0, 1) : 0;
      itwaveVal = clamp((iwPeakN * 2 - 1) * (0.35 + 0.65 * iwColE) + 0.45 * iwColE * Math.cos(Math.PI * 2 * iwScan), -1, 1);
    }

    return {
      tap_barrier: barrierVal,
      tap_quadVel: quadVelVal,
      tap_collapseZ: collapseVal,
      tap_specPeak: specPeakVal,
      tap_meshEnergy: meshPotVal,
      tap_meshKinetic: meshKinVal,
      tap_foldLock: foldLockVal,
      tap_domModeL: domModeLVal,
      tap_archDiff: archDiffVal,
      tap_polarity4d: pol4dVal,
      tap_rollSpeed: rollSpdVal,
      tap_tankEnergy: tankVal,
      tap_itwave: itwaveVal
    };
  }

  // ---- Module Instance State ----
  var clockMode = 'playT'; // 'playT' | 'free'
  var freePhi = 0;
  var freeRate = 0.14;     // cycles per second in free mode
  var lastMasterPhi = 0;
  var routeSeq = 1;
  var selectedRouteId = null;
  var inspectedSourceId = null;

  var lfos = [
    { id: 'lfo1', name: 'LFO 1', short: 'L1', wave: 'sine', ratio: 1,   clef: 0, phaseOff: 0, color: LFO_COLORS[0] },
    { id: 'lfo2', name: 'LFO 2', short: 'L2', wave: 'tri',  ratio: 0.5, clef: 0, phaseOff: 0, color: LFO_COLORS[1] },
    { id: 'lfo3', name: 'LFO 3', short: 'L3', wave: 'saw',  ratio: 2,   clef: 0, phaseOff: 0, color: LFO_COLORS[2] }
  ];

  // Start with 0 routes on fresh mount so default view & agent contract snapshots stay 100% pristine
  var routes = [];
  var baseValues = {};
  var effValues = {};
  var srcValues = {};
  var srcDerivs = {};
  var liveRates = { dR: 0, dr: 0, dV: 0, dVOverV: 0, isLockedV: true };
  var hadActiveRoutes = false;

  var appHooks = null;
  var domBound = false;
  var dragState = null;

  function getSourceMeta(srcId) {
    for (var i = 0; i < lfos.length; i++) {
      if (lfos[i].id === srcId) {
        return { label: lfos[i].name, short: lfos[i].short, color: lfos[i].color };
      }
    }
    for (var j = 0; j < TAPS.length; j++) {
      if (TAPS[j].id === srcId) {
        return { label: TAPS[j].label, short: TAPS[j].short, color: TAPS[j].color, desc: TAPS[j].desc || '' };
      }
    }
    return { label: srcId, short: srcId, color: '#36d6c8', desc: '' };
  }

  function hasActiveRoutes() {
    for (var i = 0; i < routes.length; i++) {
      if (routes[i].enabled) return true;
    }
    return false;
  }

  function isTargetRouted(key) {
    for (var i = 0; i < routes.length; i++) {
      if (routes[i].enabled && routes[i].dst === key) return true;
    }
    return false;
  }

  function readStateParam(state, key) {
    if (key === 'phaseDeg') return (state.phaseRad || 0) * 180 / Math.PI;
    return state[key];
  }

  function writeStateParam(state, key, val) {
    if (key === 'phaseDeg') {
      state.phaseRad = val * Math.PI / 180;
    } else if (key === 'kleinMorph') {
      state.kleinMorph = val;
      var E = Harmony.engine;
      var kv = (E && typeof E.kleinV4State === 'function') ? E.kleinV4State(val, state.twinMode) : null;
      if (kv) {
        state.twinMode = kv.mode;
        if (state.toggles) state.toggles.syzygy = (kv.mode !== 'off');
        if (typeof document !== 'undefined') {
          var btns = document.querySelectorAll('.seg-btn[data-twin]');
          for (var bi = 0; bi < btns.length; bi++) {
            btns[bi].classList.toggle('active', btns[bi].getAttribute('data-twin') === kv.mode);
          }
        }
      }
    } else if (key === 'conductiveModeBlend') {
      state.conductiveModeBlend = val;
      state.conductiveMode = val >= 0.5 ? 'diffusion' : 'wave';
      if (typeof document !== 'undefined') {
        var cmBtns = document.querySelectorAll('.cond-mode-btn[data-cmode]');
        for (var cmi = 0; cmi < cmBtns.length; cmi++) {
          cmBtns[cmi].classList.toggle('active', cmBtns[cmi].getAttribute('data-cmode') === state.conductiveMode);
        }
      }
    } else if (key === 'conductiveBoundaryBlend') {
      state.conductiveBoundaryBlend = val;
      state.conductiveBoundary = val >= 0.5 ? 'wavefold' : 'osmosis';
      if (typeof document !== 'undefined') {
        var cbBtns = document.querySelectorAll('.cond-bnd-btn[data-cbnd]');
        for (var cbi = 0; cbi < cbBtns.length; cbi++) {
          cbBtns[cbi].classList.toggle('active', cbBtns[cbi].getAttribute('data-cbnd') === state.conductiveBoundary);
        }
      }
    } else if (key === 'conductiveHoldGate') {
      state.conductiveHoldGate = val;
      state.conductiveHold = val >= 0.5;
      if (typeof document !== 'undefined') {
        var hBtn = document.getElementById('btnCondHold');
        if (hBtn) {
          hBtn.classList.toggle('is-hold', state.conductiveHold);
          hBtn.textContent = state.conductiveHold ? 'Hold' : 'Live';
        }
      }
    } else if (key === 'tankBoundaryBlend') {
      state.tankBoundaryBlend = val;
      state.tankBoundary = val >= 0.5 ? 'wavefold' : 'osmosis';
      if (typeof document !== 'undefined') {
        var tbBtns = document.querySelectorAll('.floor-tank-bnd[data-tbnd]');
        for (var tbi = 0; tbi < tbBtns.length; tbi++) {
          tbBtns[tbi].classList.toggle('active', tbBtns[tbi].getAttribute('data-tbnd') === state.tankBoundary);
        }
      }
    } else if (key === 'tankRefractMix') {
      state.tankRefractMix = val;
      state.tankRefractive = val >= 0.5;
      if (typeof document !== 'undefined') {
        var trBtn = document.getElementById('btnFloorTankRefract');
        if (trBtn) trBtn.classList.toggle('active', state.tankRefractive);
      }
    } else if (key === 'fluidRoll') {
      state.fluidRoll = val;
      if (typeof document !== 'undefined') {
        var frBtn = document.getElementById('btnFloorTankRoll');
        if (frBtn) frBtn.classList.toggle('active', val > 0.05);
      }
    } else if (key === 'archDiffMorph') {
      state.archDiffMorph = val;
      state.archSpecMode = val < -0.33 ? 'null' : (val > 0.33 ? 'sum' : 'mod');
      if (typeof document !== 'undefined') {
        var adBtns = document.querySelectorAll('.arch-diff-btn[data-archdiff]');
        for (var adi = 0; adi < adBtns.length; adi++) {
          adBtns[adi].classList.toggle('active', adBtns[adi].getAttribute('data-archdiff') === state.archSpecMode);
        }
      }
    } else {
      state[key] = val;
    }
  }

  function captureBaseFromState(state, onlyKey) {
    if (!state) return;
    if (onlyKey && TARGETS[onlyKey]) {
      var v = readStateParam(state, onlyKey);
      if (typeof v === 'number' && isFinite(v)) baseValues[onlyKey] = v;
      return;
    }
    for (var k in TARGETS) {
      if (!Object.prototype.hasOwnProperty.call(TARGETS, k)) continue;
      var val = readStateParam(state, k);
      if (typeof val === 'number' && isFinite(val)) baseValues[k] = val;
    }
  }

  function restoreBaseToState(state) {
    if (!state) return false;
    var changed = false;
    for (var k in TARGETS) {
      if (!Object.prototype.hasOwnProperty.call(TARGETS, k)) continue;
      if (typeof baseValues[k] !== 'number') continue;
      var cur = readStateParam(state, k);
      if (Math.abs(cur - baseValues[k]) > 1e-6) {
        writeStateParam(state, k, baseValues[k]);
        changed = true;
      }
    }
    return changed;
  }

  // Pure deterministic evaluation step called from Harmony.App frame loop
  function evaluate(state, playT, dt) {
    var Engine = Harmony.engine;
    if (clockMode === 'free' && state && state.toggles && state.toggles.animate && !state.staticMode) {
      freePhi = (freePhi + (dt || 0) * freeRate) % 1;
    }
    var phi = (clockMode === 'free') ? freePhi : (playT || 0);
    lastMasterPhi = phi;

    // Always compute LFO source waveforms & analytical derivatives (Clef = 2^clef multiplier)
    for (var i = 0; i < lfos.length; i++) {
      var l = lfos[i];
      var effRate = lfoEffectiveRate(l);
      var lPhase = phi * effRate + (l.phaseOff || 0);
      srcValues[l.id] = evalWave(l.wave, lPhase);
      srcDerivs[l.id] = evalWaveDeriv(l.wave, lPhase) * effRate;
    }

    // Read 4-bit nibble and live Auto z(t) slice position from single-source Engine
    var nibble = 8;
    if (Engine && typeof Engine.fourBitOrbit === 'function') {
      var fb = Engine.fourBitOrbit(state, playT || 0);
      nibble = fb ? fb.nibbleVal : 8;
    }
    var liveSliceZ = (typeof state.archimedesZNorm === 'number') ? state.archimedesZNorm : 0;
    if (state.archimedesAuto !== false && Engine && typeof Engine.sphereResonance === 'function') {
      var resNow = Engine.sphereResonance(state, playT || 0);
      if (resNow && resNow.slice) liveSliceZ = resNow.slice.zNorm;
    }

    var active = hasActiveRoutes();
    if (!active) {
      liveRates = { dR: 0, dr: 0, dV: 0, dVOverV: 0, isLockedV: true };
      var restored = false;
      if (hadActiveRoutes) {
        restored = restoreBaseToState(state);
        hadActiveRoutes = false;
        syncRackOverlays(state);
        if (restored && appHooks && appHooks.onParamsRestored) {
          appHooks.onParamsRestored();
        }
      }
      // Populate read-only tap telemetry even at 0 routes for progressive ModMatrix awareness
      var idleR = Math.max(0.05, (state && state.r != null) ? state.r : 1);
      var idleRIn = clamp((state && state.rIn != null) ? state.rIn : 0, 0, idleR);
      var idleEta = clamp(idleRIn / idleR, 0, 0.98);
      var idlePhaseDeg = readStateParam(state, 'phaseDeg') || 0;
      srcValues.tap_sliceZ = clamp(liveSliceZ, -1, 1);
      srcValues.tap_eta = idleEta * 2 - 1;
      srcValues.tap_eta2 = (idleEta * idleEta) * 2 - 1;
      srcValues.tap_phase = clamp(idlePhaseDeg / 180, -1, 1);
      srcValues.tap_nibble = (nibble - 8) / 8;
      srcValues.tap_bitwave = evalBitWaveTap(phi, state, playT);
      if (Engine && typeof Engine.tunerReadout === 'function') {
        var idleProbe = Engine.tunerReadout({
          r: idleR, rIn: idleRIn, f: (state && state.f) || 1,
          phaseRad: (state && state.phaseRad) || 0,
          sentinelOctave: (state && state.sentinelOctave) || 0,
          lockVolume: !!(state && state.lockVolume), tunerMode: 'ratio'
        }, playT || 0, { dR: 0, dr: 0 });
        srcValues.tap_detune = idleProbe.detuneSignal;
        srcValues.tap_dV = idleProbe.dVSignal;
      } else {
        srcValues.tap_detune = 0;
        srcValues.tap_dV = 0;
      }
      var idleVant = evalVantageTaps(state, playT, idleR, idleEta, idlePhaseDeg, Engine);
      srcValues.tap_barrier = idleVant.tap_barrier;
      srcValues.tap_quadVel = idleVant.tap_quadVel;
      srcValues.tap_collapseZ = idleVant.tap_collapseZ;
      srcValues.tap_specPeak = idleVant.tap_specPeak;
      srcValues.tap_meshEnergy = idleVant.tap_meshEnergy;
      srcValues.tap_meshKinetic = idleVant.tap_meshKinetic;
      srcValues.tap_foldLock = idleVant.tap_foldLock;
      srcValues.tap_domModeL = idleVant.tap_domModeL;
      srcValues.tap_archDiff = idleVant.tap_archDiff;
      srcValues.tap_polarity4d = idleVant.tap_polarity4d;
      srcValues.tap_rollSpeed = idleVant.tap_rollSpeed;
      srcValues.tap_tankEnergy = idleVant.tap_tankEnergy;
      srcValues.tap_itwave = idleVant.tap_itwave;
      return { active: false, changed: restored, phi: phi };
    }

    hadActiveRoutes = true;

    // Seed any missing base values safely
    for (var tk in TARGETS) {
      if (!Object.prototype.hasOwnProperty.call(TARGETS, tk)) continue;
      if (typeof baseValues[tk] !== 'number') {
        var curSeed = readStateParam(state, tk);
        baseValues[tk] = (typeof curSeed === 'number' && isFinite(curSeed))
          ? curSeed
          : (TARGETS[tk].def != null ? TARGETS[tk].def : TARGETS[tk].min);
      }
      effValues[tk] = baseValues[tk];
    }

    // Check upfront whether archimedesZNorm is a destination of any active route
    var sliceIsDest = false;
    for (var ds = 0; ds < routes.length; ds++) {
      if (routes[ds].enabled && routes[ds].dst === 'archimedesZNorm') { sliceIsDest = true; break; }
    }

    // Two-pass topological evaluation so cross-parameter chains resolve in one frame
    var estDR = 0, estDr = 0;
    for (var pass = 0; pass < 2; pass++) {
      var accum = {};
      var snapOps = {};
      for (var k0 in TARGETS) accum[k0] = 0;

      var curR = Math.max(0.05, effValues.r);
      var curRIn = clamp(effValues.rIn, 0, curR);
      var curEta = clamp(curRIn / curR, 0, 0.98);
      var curSlice = sliceIsDest ? effValues.archimedesZNorm : liveSliceZ;
      srcValues.tap_sliceZ = clamp(curSlice, -1, 1);
      srcDerivs.tap_sliceZ = (!sliceIsDest && state.archimedesAuto !== false) ? (Math.PI * 2 * Math.cos(Math.PI * 2 * (playT || 0))) : 0;
      srcValues.tap_eta = curEta * 2 - 1;
      srcValues.tap_eta2 = (curEta * curEta) * 2 - 1;
      srcValues.tap_phase = clamp(effValues.phaseDeg / 180, -1, 1);
      srcValues.tap_nibble = (nibble - 8) / 8;
      srcValues.tap_bitwave = evalBitWaveTap(phi, state, playT);

      // Free-compute vantage taps from 1 · Scopes, Collapse, 6 · Floor WT, Conductive Mesh & Tank
      var vant = evalVantageTaps(state, playT, curR, curEta, effValues.phaseDeg, Engine);
      srcValues.tap_barrier = vant.tap_barrier;
      srcValues.tap_quadVel = vant.tap_quadVel;
      srcValues.tap_collapseZ = vant.tap_collapseZ;
      srcValues.tap_specPeak = vant.tap_specPeak;
      srcValues.tap_meshEnergy = vant.tap_meshEnergy;
      srcValues.tap_meshKinetic = vant.tap_meshKinetic;
      srcValues.tap_foldLock = vant.tap_foldLock;
      srcValues.tap_domModeL = vant.tap_domModeL;
      srcValues.tap_archDiff = vant.tap_archDiff;
      srcValues.tap_polarity4d = vant.tap_polarity4d;
      srcValues.tap_rollSpeed = vant.tap_rollSpeed;
      srcValues.tap_tankEnergy = vant.tap_tankEnergy;
      srcValues.tap_itwave = vant.tap_itwave;

      // Compute Vessel Calculus live Tuner Δ¢ and V̇/V taps deterministically
      if (Engine && typeof Engine.tunerReadout === 'function') {
        var tProbe = Engine.tunerReadout({
          r: curR,
          rIn: curRIn,
          f: effValues.f,
          phaseRad: effValues.phaseDeg * Math.PI / 180,
          sentinelOctave: state.sentinelOctave || 0,
          lockVolume: !!state.lockVolume,
          tunerMode: 'ratio'
        }, playT || 0, { dR: estDR, dr: estDr });
        srcValues.tap_detune = tProbe.detuneSignal;
        srcValues.tap_dV = tProbe.dVSignal;
        liveRates = {
          dR: estDR,
          dr: estDr,
          dV: tProbe.vessel.dV,
          dVOverV: tProbe.vessel.dVOverV,
          isLockedV: tProbe.vessel.isLockedV
        };
      } else {
        srcValues.tap_detune = 0;
        srcValues.tap_dV = 0;
      }

      var ctx = {
        nibble: nibble,
        sliceZ: curSlice,
        eta: curEta
      };

      var nextEstDR = 0, nextEstDr = 0;
      for (var ri = 0; ri < routes.length; ri++) {
        var rt = routes[ri];
        if (!rt.enabled) continue;
        var meta = TARGETS[rt.dst];
        if (!meta) continue;
        var raw = (typeof srcValues[rt.src] === 'number') ? srcValues[rt.src] : 0;
        var span = (meta.max - meta.min) * 0.5;
        if (isTargetAwareOp(rt.op)) {
          // Target-aware key signatures use raw linear excursion, then snap onto the exact lattice below
          accum[rt.dst] += raw * rt.depth * span;
          snapOps[rt.dst] = rt.op;
        } else {
          var shaped = applyOperator(rt.op, raw, ctx);
          accum[rt.dst] += shaped * rt.depth * span;
          // Propagate analytical time derivative for Vessel Calculus dV/V telemetry
          var rawD = (typeof srcDerivs[rt.src] === 'number') ? srcDerivs[rt.src] : 0;
          if (rawD !== 0 && (rt.dst === 'r' || rt.dst === 'rIn')) {
            var opSlope = 1;
            if (rt.op === 'cos') opSlope = -Math.PI * Math.sin(raw * Math.PI);
            else if (rt.op === 'sin') opSlope = Math.PI * Math.cos(raw * Math.PI);
            else if (rt.op === 'jacobian') opSlope = 2 * Math.abs(raw);
            else if (rt.op === 'resQ') {
              var qS = clamp(1 / Math.max(0.125, 1 - curEta), 1, 8);
              var uS = 2 * qS * raw;
              opSlope = -(4 * qS * qS * raw) / Math.pow(1 + uS * uS, 1.5);
            } else if (rt.op !== 'linear') opSlope = 0;
            var contrib = rawD * opSlope * rt.depth * span;
            if (rt.dst === 'r') nextEstDR += contrib;
            else nextEstDr += contrib;
          }
        }
      }

      var snapCtxState = {
        r: curR,
        rIn: curRIn,
        orderN: effValues.orderN,
        n: effValues.n,
        m: effValues.m,
        k: effValues.k
      };

      for (var k1 in TARGETS) {
        if (!Object.prototype.hasOwnProperty.call(TARGETS, k1)) continue;
        var pMeta = TARGETS[k1];
        var nextVal = clamp(baseValues[k1] + accum[k1], pMeta.min, pMeta.max);
        if (snapOps[k1] && Engine && typeof Engine.snapToKeySignature === 'function') {
          nextVal = Engine.snapToKeySignature(snapOps[k1], k1, nextVal, pMeta, snapCtxState);
        }
        if (pMeta.isInt) nextVal = Math.round(nextVal);
        effValues[k1] = nextVal;
      }

      // Constant-Volume Lock-V coupling if enabled
      if (state.lockVolume && Engine && typeof Engine.solveConstantVolumeR === 'function') {
        var lockedR = clamp(Engine.solveConstantVolumeR(effValues.rIn, state.lockedR0), TARGETS.r.min, TARGETS.r.max);
        effValues.r = lockedR;
        var lockEta = lockedR > 1e-4 ? clamp(effValues.rIn / lockedR, 0, 1) : 0;
        nextEstDR = (lockEta * lockEta) * nextEstDr;
      } else if (effValues.rIn > effValues.r) {
        effValues.rIn = effValues.r;
      }
      estDR = nextEstDR;
      estDr = nextEstDr;
    }

    // Final sync of liveRates after pass 2 so UI & Vessel Calculus telemetry agree bit-for-bit
    if (Engine && typeof Engine.vesselCalculus === 'function') {
      var vcFinal = Engine.vesselCalculus({ r: effValues.r, rIn: effValues.rIn }, { dR: estDR, dr: estDr });
      liveRates = {
        dR: estDR,
        dr: estDr,
        dV: vcFinal.dynamics.dV,
        dVOverV: vcFinal.dynamics.dVOverV,
        isLockedV: vcFinal.dynamics.isLockedV
      };
    }

    // Apply effective values to live state and detect whether geometry/curve needs resampling
    var changed = false;
    var sliceRouted = false;
    var orderNRouted = false;
    for (var ri2 = 0; ri2 < routes.length; ri2++) {
      if (!routes[ri2].enabled) continue;
      if (routes[ri2].dst === 'archimedesZNorm') sliceRouted = true;
      if (routes[ri2].dst === 'orderN') orderNRouted = true;
    }

    if (sliceRouted && state.archimedesAuto) {
      state.archimedesAuto = false;
      if (typeof document !== 'undefined') {
        var autoBtn = document.getElementById('btnArchAuto');
        if (autoBtn) autoBtn.classList.remove('active');
      }
    }
    if (orderNRouted && state.toggles && !state.toggles.strobeN) {
      state.toggles.strobeN = true;
      if (appHooks && appHooks.syncHudToggles) appHooks.syncHudToggles();
    }

    for (var k2 in TARGETS) {
      if (!Object.prototype.hasOwnProperty.call(TARGETS, k2)) continue;
      var prev = readStateParam(state, k2);
      var eff = effValues[k2];
      if (typeof eff !== 'number' || !isFinite(eff)) continue;
      if (typeof prev !== 'number' && !isTargetRouted(k2)) continue;
      var diff = typeof prev === 'number' ? Math.abs(prev - eff) : 1;
      if (diff > 1e-12) {
        writeStateParam(state, k2, eff);
        if (diff > 1e-5) changed = true;
      }
    }

    syncRackOverlays(state);
    return { active: true, changed: changed, phi: phi };
  }

  // ---- Sync Volcano-style Modulation Bars & Live Readouts on the Left Rack ----
  function syncRackOverlays(state) {
    if (typeof document === 'undefined') return;
    var active = hasActiveRoutes();

    for (var k in TARGETS) {
      if (!Object.prototype.hasOwnProperty.call(TARGETS, k)) continue;
      var meta = TARGETS[k];
      var firstRoute = null;
      for (var i = 0; i < routes.length; i++) {
        if (routes[i].enabled && routes[i].dst === k) { firstRoute = routes[i]; break; }
      }

      var bars = document.querySelectorAll('[data-mod-bar="' + k + '"]');
      var dots = document.querySelectorAll('[data-mod-dot="' + k + '"]');
      var outEl = document.getElementById(meta.outId);
      var valNow = active && typeof effValues[k] === 'number' ? effValues[k] : readStateParam(state, k);

      if (firstRoute && active) {
        var sm = getSourceMeta(firstRoute.src);
        var bVal = typeof baseValues[k] === 'number' ? baseValues[k] : valNow;
        var basePct = clamp((bVal - meta.min) / (meta.max - meta.min), 0, 1) * 100;
        var effPct = clamp((valNow - meta.min) / (meta.max - meta.min), 0, 1) * 100;
        bars.forEach(function (bar) {
          bar.style.opacity = '1';
          bar.style.background = sm.color;
          bar.style.left = Math.min(basePct, effPct).toFixed(2) + '%';
          bar.style.width = Math.max(1.2, Math.abs(effPct - basePct)).toFixed(2) + '%';
        });
        dots.forEach(function (dot) {
          dot.hidden = false;
          dot.style.left = effPct.toFixed(2) + '%';
          dot.style.background = sm.color;
          dot.style.color = sm.color;
        });
        if (outEl && typeof valNow === 'number') {
          outEl.textContent = meta.fmt(valNow);
        }
        if (k === 'archimedesZNorm') {
          var resSlider = document.getElementById('archimedesZSlider');
          if (resSlider && document.activeElement !== resSlider) {
            resSlider.value = valNow.toFixed(2);
          }
        }
        if (k === 'phaseDeg') {
          var radEl = document.getElementById('phaseRad');
          if (radEl) radEl.textContent = (valNow * Math.PI / 180).toFixed(4) + ' rad';
        }
        if (k === 'K') {
          var hk = document.getElementById('harmTabKOut');
          if (hk) hk.textContent = String(Math.round(valNow));
        }
      } else {
        bars.forEach(function (bar) { bar.style.opacity = '0'; });
        dots.forEach(function (dot) { dot.hidden = true; });
      }
    }

    // Update Master Phase scrubber & readout in Mod & Logic tab
    var phiOut = document.getElementById('modMasterPhiOut');
    if (phiOut) phiOut.textContent = lastMasterPhi.toFixed(2);
    var scrub = document.getElementById('modMasterScrub');
    if (scrub && document.activeElement !== scrub) {
      scrub.value = String(lastMasterPhi);
    }

    // Update dock tab live pulse indicator
    var tabDot = document.getElementById('modTabDot');
    if (tabDot) tabDot.classList.toggle('active', active);
  }

  function renderRackBadges() {
    if (typeof document === 'undefined') return;
    var count = 0;
    for (var i = 0; i < routes.length; i++) if (routes[i].enabled) count++;

    var badgeEl = document.getElementById('rackRouteCount');
    if (badgeEl) {
      badgeEl.textContent = count + (count === 1 ? ' route' : ' routes');
      badgeEl.classList.toggle('has-routes', count > 0);
    }

    for (var k in TARGETS) {
      if (!Object.prototype.hasOwnProperty.call(TARGETS, k)) continue;
      var wraps = document.querySelectorAll('[data-mod-badges="' + k + '"]');
      if (!wraps.length) continue;
      wraps.forEach(function (wrap) {
        wrap.innerHTML = '';
        for (var r = 0; r < routes.length; r++) {
          var rt = routes[r];
          if (!rt.enabled || rt.dst !== k) continue;
          (function (route) {
            var sm = getSourceMeta(route.src);
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'mod-pill-badge mono';
            btn.textContent = sm.short;
            btn.style.color = sm.color;
            btn.style.borderColor = sm.color;
            btn.title = 'Routed from ' + sm.label + ' (' + route.op + ') — click to inspect in Mod & Logic';
            btn.addEventListener('click', function (ev) {
              ev.stopPropagation();
              selectedRouteId = route.id;
              if (appHooks && appHooks.setActiveTab) appHooks.setActiveTab('modlogic');
              renderMatrixUI();
            });
            wrap.appendChild(btn);
          })(rt);
        }
      });
    }
  }

  // ---- Render the Bottom-Dock Mod & Logic Tab UI ----
  function renderSourcesUI() {
    if (typeof document === 'undefined') return;
    var lfoWrap = document.getElementById('modLfoList');
    if (lfoWrap) {
      lfoWrap.innerHTML = '';
      for (var i = 0; i < lfos.length; i++) {
        (function (lfo) {
          var row = document.createElement('div');
          row.className = 'mod-src-row';
          row.innerHTML =
            '<div class="mod-src-left">' +
              '<i class="mod-src-dot" style="background:' + lfo.color + ';box-shadow:0 0 6px ' + lfo.color + '"></i>' +
              '<span class="mod-src-name">' + lfo.name + '</span>' +
              '<select class="mod-mini-sel" data-lfo-wave="' + lfo.id + '" aria-label="' + lfo.name + ' waveform">' +
                '<option value="sine"' + (lfo.wave === 'sine' ? ' selected' : '') + '>Sine</option>' +
                '<option value="tri"'  + (lfo.wave === 'tri'  ? ' selected' : '') + '>Tri/Ping</option>' +
                '<option value="saw"'  + (lfo.wave === 'saw'  ? ' selected' : '') + '>Saw/Rep</option>' +
                '<option value="sq"'   + (lfo.wave === 'sq'   ? ' selected' : '') + '>Square</option>' +
              '</select>' +
              '<select class="mod-mini-sel mono" data-lfo-ratio="' + lfo.id + '" aria-label="' + lfo.name + ' ratio">' +
                '<option value="0.25"' + (lfo.ratio === 0.25 ? ' selected' : '') + '>1/4x</option>' +
                '<option value="0.5"'  + (lfo.ratio === 0.5  ? ' selected' : '') + '>1/2x</option>' +
                '<option value="1"'    + (lfo.ratio === 1    ? ' selected' : '') + '>1x</option>' +
                '<option value="2"'    + (lfo.ratio === 2    ? ' selected' : '') + '>2x</option>' +
                '<option value="3"'    + (lfo.ratio === 3    ? ' selected' : '') + '>3x</option>' +
                '<option value="4"'    + (lfo.ratio === 4    ? ' selected' : '') + '>4x</option>' +
              '</select>' +
              '<select class="mod-mini-sel mod-clef-sel mono" data-lfo-clef="' + lfo.id + '" aria-label="' + lfo.name + ' Clef octave" title="LFO Clef Register (2^σ): ÷16 climate drift → ×16 FM sweep">' +
                '<option value="-4"' + ((lfo.clef || 0) === -4 ? ' selected' : '') + '>2⁻⁴</option>' +
                '<option value="-3"' + ((lfo.clef || 0) === -3 ? ' selected' : '') + '>2⁻³</option>' +
                '<option value="-2"' + ((lfo.clef || 0) === -2 ? ' selected' : '') + '>2⁻²</option>' +
                '<option value="-1"' + ((lfo.clef || 0) === -1 ? ' selected' : '') + '>2⁻¹</option>' +
                '<option value="0"'  + ((lfo.clef || 0) === 0  ? ' selected' : '') + '>2⁰</option>' +
                '<option value="1"'  + ((lfo.clef || 0) === 1  ? ' selected' : '') + '>2⁺¹</option>' +
                '<option value="2"'  + ((lfo.clef || 0) === 2  ? ' selected' : '') + '>2⁺²</option>' +
                '<option value="3"'  + ((lfo.clef || 0) === 3  ? ' selected' : '') + '>2⁺³</option>' +
                '<option value="4"'  + ((lfo.clef || 0) === 4  ? ' selected' : '') + '>2⁺⁴</option>' +
              '</select>' +
            '</div>' +
            '<button type="button" class="mod-drag-handle" data-drag-src="' + lfo.id + '" data-drag-color="' + lfo.color + '" ' +
              'style="border-color:' + lfo.color + ';color:' + lfo.color + '" title="Drag onto any slider in the Left Rack">' +
              '<i style="background:' + lfo.color + '"></i>' +
            '</button>';
          lfoWrap.appendChild(row);
        })(lfos[i]);
      }

      lfoWrap.querySelectorAll('[data-lfo-wave]').forEach(function (sel) {
        sel.addEventListener('change', function () {
          var id = sel.getAttribute('data-lfo-wave');
          for (var j = 0; j < lfos.length; j++) if (lfos[j].id === id) lfos[j].wave = sel.value;
        });
      });
      lfoWrap.querySelectorAll('[data-lfo-ratio]').forEach(function (sel) {
        sel.addEventListener('change', function () {
          var id = sel.getAttribute('data-lfo-ratio');
          for (var j = 0; j < lfos.length; j++) if (lfos[j].id === id) lfos[j].ratio = parseFloat(sel.value) || 1;
        });
      });
      lfoWrap.querySelectorAll('[data-lfo-clef]').forEach(function (sel) {
        sel.addEventListener('change', function () {
          var id = sel.getAttribute('data-lfo-clef');
          var c = clamp(parseInt(sel.value, 10) || 0, -4, 4);
          for (var j = 0; j < lfos.length; j++) if (lfos[j].id === id) lfos[j].clef = c;
        });
      });
    }

    var tapWrap = document.getElementById('modTapGrid');
    if (tapWrap) {
      tapWrap.innerHTML = '';
      for (var t = 0; t < TAPS.length; t++) {
        (function (tap) {
          var item = document.createElement('div');
          var isInsp = inspectedSourceId === tap.id;
          item.className = 'mod-tap-chip' + (isInsp ? ' inspected' : '');
          item.setAttribute('data-tap-chip', tap.id);
          item.title = (tap.desc ? tap.desc + ' — ' : '') + 'Click to inspect live in Scope, or drag (•) onto any slider.';
          if (isInsp) item.style.borderColor = tap.color;
          item.innerHTML =
            '<span class="mod-tap-lbl mono" style="color:' + tap.color + '">' + tap.label + '</span>' +
            '<span class="mod-tap-right">' +
              '<em class="mod-tap-val mono" data-tap-val="' + tap.id + '">0.00</em>' +
              '<button type="button" class="mod-drag-handle small" data-drag-src="' + tap.id + '" data-drag-color="' + tap.color + '" ' +
                'style="border-color:' + tap.color + ';color:' + tap.color + '" title="Drag ' + tap.label + ' onto any slider">' +
                '<i style="background:' + tap.color + '"></i>' +
              '</button>' +
            '</span>';
          item.addEventListener('click', function (ev) {
            if (ev.target && ev.target.closest && ev.target.closest('.mod-drag-handle')) return;
            inspectedSourceId = (inspectedSourceId === tap.id) ? null : tap.id;
            renderSourcesUI();
            renderInspectorUI();
          });
          tapWrap.appendChild(item);
        })(TAPS[t]);
      }
    }

    bindDragHandles();
  }

  function renderRoutesUI() {
    if (typeof document === 'undefined') return;
    var listEl = document.getElementById('modRouteList');
    if (!listEl) return;
    listEl.innerHTML = '';

    if (!routes.length) {
      listEl.innerHTML =
        '<div class="mod-empty">' +
          'No active routes &mdash; drag any <b style="color:var(--accent-bright)">(&bull;)</b> handle onto a Left Rack slider, or click a Matrix Preset above.' +
        '</div>';
      renderInspectorUI();
      renderRackBadges();
      return;
    }

    for (var i = 0; i < routes.length; i++) {
      (function (rt) {
        var sm = getSourceMeta(rt.src);
        var pm = TARGETS[rt.dst] || { label: rt.dst };
        var isSel = rt.id === selectedRouteId;

        var row = document.createElement('div');
        row.className = 'mod-route-row' + (isSel ? ' selected' : '') + (rt.enabled ? '' : ' muted');
        if (isSel) row.style.borderColor = sm.color;

        var opHtml = '';
        for (var o = 0; o < OPERATORS.length; o++) {
          opHtml += '<option value="' + OPERATORS[o].id + '"' + (OPERATORS[o].id === rt.op ? ' selected' : '') + '>' + OPERATORS[o].label + '</option>';
        }

        var dstHtml = '';
        for (var dk in TARGETS) {
          if (!Object.prototype.hasOwnProperty.call(TARGETS, dk)) continue;
          dstHtml += '<option value="' + dk + '"' + (dk === rt.dst ? ' selected' : '') + '>' + TARGETS[dk].label + '</option>';
        }

        var pctText = (rt.depth >= 0 ? '+' : '') + Math.round(rt.depth * 100) + '%';
        row.innerHTML =
          '<button type="button" class="mod-rt-toggle" data-rt-toggle="' + rt.id + '" title="Mute / Enable route" ' +
            'style="background:' + (rt.enabled ? sm.color : '#485468') + '"></button>' +
          '<span class="mod-rt-src mono" style="color:' + sm.color + ';border-color:' + sm.color + '55">' + sm.label + '</span>' +
          '<select class="mod-mini-sel mono" data-rt-op="' + rt.id + '" aria-label="Route operator">' + opHtml + '</select>' +
          '<span class="mod-rt-arrow">&rarr;</span>' +
          '<select class="mod-mini-sel mod-dst-sel" data-rt-dst="' + rt.id + '" aria-label="Destination target">' + dstHtml + '</select>' +
          '<div class="mod-rt-depth">' +
            '<input type="range" min="-1" max="1" step="0.05" value="' + rt.depth + '" data-rt-depth="' + rt.id + '" aria-label="Modulation depth" />' +
            '<span class="mono mod-rt-pct">' + pctText + '</span>' +
          '</div>' +
          '<button type="button" class="mod-rt-del" data-rt-del="' + rt.id + '" title="Delete route">&times;</button>';

        row.addEventListener('click', function (ev) {
          if (ev.target && ev.target.closest && ev.target.closest('button, select, input')) return;
          inspectedSourceId = null;
          selectedRouteId = rt.id;
          renderSourcesUI();
          renderRoutesUI();
        });

        listEl.appendChild(row);
      })(routes[i]);
    }

    listEl.querySelectorAll('[data-rt-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var id = btn.getAttribute('data-rt-toggle');
        for (var j = 0; j < routes.length; j++) {
          if (routes[j].id === id) routes[j].enabled = !routes[j].enabled;
        }
        renderMatrixUI();
      });
    });

    listEl.querySelectorAll('[data-rt-op]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        var id = sel.getAttribute('data-rt-op');
        for (var j = 0; j < routes.length; j++) {
          if (routes[j].id === id) {
            routes[j].op = sel.value;
            selectedRouteId = id;
          }
        }
        renderInspectorUI();
      });
    });

    listEl.querySelectorAll('[data-rt-dst]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        var id = sel.getAttribute('data-rt-dst');
        var nextDst = sel.value;
        if (!TARGETS[nextDst]) return;
        var st = appHooks && appHooks.getState ? appHooks.getState() : null;
        if (st) {
          restoreBaseToState(st);
          captureBaseFromState(st, nextDst);
        }
        for (var j = 0; j < routes.length; j++) {
          if (routes[j].id === id) {
            routes[j].dst = nextDst;
            selectedRouteId = id;
          }
        }
        renderMatrixUI();
      });
    });

    listEl.querySelectorAll('[data-rt-depth]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var id = inp.getAttribute('data-rt-depth');
        var v = parseFloat(inp.value);
        for (var j = 0; j < routes.length; j++) {
          if (routes[j].id === id) {
            routes[j].depth = v;
            selectedRouteId = id;
            var pct = inp.nextElementSibling;
            if (pct) pct.textContent = (v >= 0 ? '+' : '') + Math.round(v * 100) + '%';
          }
        }
        renderInspectorUI();
      });
    });

    listEl.querySelectorAll('[data-rt-del]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var id = btn.getAttribute('data-rt-del');
        routes = routes.filter(function (r) { return r.id !== id; });
        if (selectedRouteId === id) selectedRouteId = routes.length ? routes[0].id : null;
        renderMatrixUI();
      });
    });

    renderInspectorUI();
    renderRackBadges();
  }

  function renderInspectorUI() {
    if (typeof document === 'undefined') return;
    var box = document.getElementById('modRouteInspector');
    var leg = document.getElementById('modScopeLegend');
    if (!box) return;

    // If user clicked a vantage tap chip, inspect that live source directly (even with 0 routes)
    if (inspectedSourceId) {
      var ism = getSourceMeta(inspectedSourceId);
      var liveVal = (typeof srcValues[inspectedSourceId] === 'number' && isFinite(srcValues[inspectedSourceId]))
        ? srcValues[inspectedSourceId] : 0;
      if (leg) {
        leg.textContent = 'tap · ' + ism.label;
        leg.style.color = ism.color;
      }
      box.innerHTML =
        '<div class="mod-insp-top">' +
          '<span class="mono" style="color:' + ism.color + ';font-weight:600">' + ism.label + '</span>' +
          '<span class="mini-tag mono" id="modInspLiveVal">' + (liveVal >= 0 ? '+' : '') + liveVal.toFixed(2) + '</span>' +
        '</div>' +
        '<div class="mod-insp-desc">' + (ism.desc || 'Free-compute vantage tap — drag its handle (•) onto any Left Rack slider.') + '</div>' +
        '<div class="mod-insp-foot mono">' +
          '<span>Drag (•) to Gain, Freq, Order N, or Collapse λ</span>' +
        '</div>';
      return;
    }

    var rt = null;
    for (var i = 0; i < routes.length; i++) {
      if (routes[i].id === selectedRouteId) { rt = routes[i]; break; }
    }
    if (!rt && routes.length) {
      rt = routes[0];
      selectedRouteId = rt.id;
    }
    if (!rt) {
      if (leg) { leg.textContent = 'idle'; leg.style.color = 'var(--muted)'; }
      box.innerHTML = '<div class="mod-insp-empty">Click any Tap to observe its live vantage signal, or drag a (&bull;) handle onto a slider.</div>';
      return;
    }

    var sm = getSourceMeta(rt.src);
    var pm = TARGETS[rt.dst] || { label: rt.dst };
    var opObj = OPERATORS[0];
    for (var o = 0; o < OPERATORS.length; o++) {
      if (OPERATORS[o].id === rt.op) { opObj = OPERATORS[o]; break; }
    }

    if (leg) {
      leg.textContent = sm.short + ' \u2192 ' + pm.label;
      leg.style.color = sm.color;
    }

    var pct = (rt.depth >= 0 ? '+' : '') + Math.round(rt.depth * 100) + '%';
    box.innerHTML =
      '<div class="mod-insp-top">' +
        '<span class="mono" style="color:' + sm.color + ';font-weight:600">' + sm.label + ' &rarr; ' + pm.label + '</span>' +
        '<span class="mini-tag mono">' + opObj.label + '</span>' +
      '</div>' +
      '<div class="mod-insp-desc">' + opObj.desc + '</div>' +
      '<div class="mod-insp-foot mono">' +
        '<span>Depth <b>' + pct + '</b></span>' +
        '<div class="mod-insp-btns">' +
          '<button type="button" id="modInspInvert" class="mini-btn">Invert</button>' +
          '<button type="button" id="modInspMute" class="mini-btn">' + (rt.enabled ? 'Active' : 'Muted') + '</button>' +
        '</div>' +
      '</div>';

    var invBtn = document.getElementById('modInspInvert');
    if (invBtn) invBtn.addEventListener('click', function () { rt.depth = -rt.depth; renderMatrixUI(); });
    var muteBtn = document.getElementById('modInspMute');
    if (muteBtn) muteBtn.addEventListener('click', function () { rt.enabled = !rt.enabled; renderMatrixUI(); });
  }

  function renderMatrixUI() {
    renderRoutesUI();
    if (appHooks && appHooks.getState) {
      syncRackOverlays(appHooks.getState());
    }
  }

  // ---- Live Entanglement Oscilloscope inside Mod & Logic Tab ----
  function drawScope(state) {
    if (typeof document === 'undefined') return;
    var cv = document.getElementById('modScopeCanvas');
    if (!cv) return;
    var w = cv.clientWidth;
    var h = cv.clientHeight;
    if (!w || !h) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    }
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var harmor = !!(state && state.toggles && state.toggles.harmorVoid);
    ctx.fillStyle = harmor ? '#000000' : '#080c12';
    ctx.fillRect(0, 0, w, h);

    // Subtle grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5);
    ctx.moveTo(w * 0.25, 0); ctx.lineTo(w * 0.25, h);
    ctx.moveTo(w * 0.5, 0); ctx.lineTo(w * 0.5, h);
    ctx.moveTo(w * 0.75, 0); ctx.lineTo(w * 0.75, h);
    ctx.stroke();

    // Update live numeric awareness readouts on every tap chip (zero extra math)
    for (var ti = 0; ti < TAPS.length; ti++) {
      var tid = TAPS[ti].id;
      var tv = (typeof srcValues[tid] === 'number' && isFinite(srcValues[tid])) ? srcValues[tid] : 0;
      var vEl = document.querySelector('[data-tap-val="' + tid + '"]');
      if (vEl) {
        vEl.textContent = (tv >= 0 ? '+' : '') + tv.toFixed(2);
        vEl.classList.toggle('is-hot', Math.abs(tv) > 0.04);
      }
    }
    if (inspectedSourceId) {
      var ivEl = document.getElementById('modInspLiveVal');
      if (ivEl) {
        var ivNow = (typeof srcValues[inspectedSourceId] === 'number' && isFinite(srcValues[inspectedSourceId]))
          ? srcValues[inspectedSourceId] : 0;
        ivEl.textContent = (ivNow >= 0 ? '+' : '') + ivNow.toFixed(2);
      }
    }

    var rt = null;
    if (!inspectedSourceId) {
      for (var i = 0; i < routes.length; i++) {
        if (routes[i].id === selectedRouteId) { rt = routes[i]; break; }
      }
      if (!rt && routes.length) rt = routes[0];
    }

    var lfo = null;
    var color = '#36d6c8';
    var srcId = inspectedSourceId || (rt ? rt.src : 'lfo1');
    var sm = getSourceMeta(srcId);
    color = sm.color;
    for (var j = 0; j < lfos.length; j++) {
      if (lfos[j].id === srcId) { lfo = lfos[j]; break; }
    }

    var Engine = Harmony.engine;
    function evalPreview(p) {
      if (lfo) return evalWave(lfo.wave, p * lfoEffectiveRate(lfo) + (lfo.phaseOff || 0));
      if (srcId === 'tap_bitwave') return evalBitWaveTap(p, state, state ? state.playT : 0);
      if (srcId === 'tap_sliceZ') return Math.sin(p * Math.PI * 2);
      if (srcId === 'tap_nibble') return (Math.round(((Math.sin(p * Math.PI * 2) + 1) * 0.5) * 15) - 8) / 8;
      if (srcId === 'tap_phase')  return Math.sin(p * Math.PI * 2);
      if (srcId === 'tap_detune') return typeof srcValues.tap_detune === 'number' ? Math.sin(p * Math.PI * 2) * 0.5 + srcValues.tap_detune * 0.5 : Math.sin(p * Math.PI * 2);
      if (srcId === 'tap_dV')     return Math.cos(p * Math.PI * 2) * 0.7;
      if (srcId === 'tap_barrier') {
        var spB = samplePointAt(state, p, Engine);
        if (spB && spB.p && spB.p.valid) {
          var rB = Math.max(0.05, (state && state.r) || 1);
          var mB = Math.sqrt(spB.p.x * spB.p.x + spB.p.y * spB.p.y + (spB.p.z || 0) * (spB.p.z || 0));
          return clamp((mB - rB) / rB, -1, 1);
        }
        return typeof srcValues.tap_barrier === 'number' ? srcValues.tap_barrier : 0;
      }
      if (srcId === 'tap_quadVel') {
        var spQ = samplePointAt(state, p, Engine);
        if (spQ && spQ.p && spQ.pPrev && spQ.pNext && spQ.p.valid && spQ.pPrev.valid && spQ.pNext.valid && spQ.dt > 0) {
          var qdx = (spQ.pNext.x - spQ.pPrev.x) / spQ.dt;
          var qdy = (spQ.pNext.y - spQ.pPrev.y) / spQ.dt;
          var qr2 = spQ.p.x * spQ.p.x + spQ.p.y * spQ.p.y;
          var qOm = qr2 > 1e-8 ? ((spQ.p.x * qdy - spQ.p.y * qdx) / qr2) : 0;
          return isFinite(qOm) ? clamp(Math.tanh(qOm / (Math.PI * 4)), -1, 1) : 0;
        }
        return typeof srcValues.tap_quadVel === 'number' ? srcValues.tap_quadVel : 0;
      }
      if (srcId === 'tap_collapseZ') {
        var cpP = state && state._lastCollapseProfile;
        if (cpP && cpP.residual && cpP.residual.length > 0) {
          var ciP = clamp(Math.floor(p * cpP.residual.length), 0, cpP.residual.length - 1);
          return clamp(Number(cpP.residual[ciP]) || 0, -1, 1);
        }
        return 0;
      }
      if (srcId === 'tap_specPeak' || srcId === 'tap_meshEnergy' || srcId === 'tap_meshKinetic' || srcId === 'tap_foldLock' || srcId === 'tap_domModeL' || srcId === 'tap_archDiff' || srcId === 'tap_polarity4d' || srcId === 'tap_rollSpeed' || srcId === 'tap_tankEnergy' || srcId === 'tap_itwave') {
        var sv = typeof srcValues[srcId] === 'number' ? srcValues[srcId] : 0;
        return sv;
      }
      return Math.sin(p * Math.PI * 2) * 0.65;
    }

    // Raw source curve (solid when inspecting a tap directly, dashed when previewing a route)
    ctx.strokeStyle = inspectedSourceId ? color : (color + '66');
    ctx.lineWidth = inspectedSourceId ? 2 : 1.2;
    if (!inspectedSourceId) ctx.setLineDash([3, 3]);
    ctx.beginPath();
    for (var s = 0; s <= 120; s++) {
      var p = s / 120;
      var v = evalPreview(p);
      var x = p * w;
      var y = h * 0.5 - v * (h * 0.36);
      if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Shaped output curve (solid)
    if (rt) {
      var eta = state ? clamp((state.rIn || 0) / Math.max(0.05, state.r || 1), 0, 0.98) : 0.45;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (var s2 = 0; s2 <= 120; s2++) {
        var p2 = s2 / 120;
        var raw = evalPreview(p2);
        var nib = clamp(Math.round(((Math.sin(p2 * Math.PI * 2) + 1) * 0.5) * 15), 0, 15);
        var opCtx = {
          nibble: nib,
          sliceZ: Math.cos(p2 * Math.PI * 2) * 0.85,
          eta: eta,
          targetKey: rt.dst,
          baseVal: baseValues[rt.dst],
          depth: rt.depth,
          state: state
        };
        var out = applyOperator(rt.op, raw, opCtx) * rt.depth;
        var x2 = p2 * w;
        var y2 = h * 0.5 - clamp(out, -1, 1) * (h * 0.40);
        if (s2 === 0) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2);
      }
      ctx.stroke();
    }

    // Master phase cursor line
    var px = clamp(lastMasterPhi, 0, 1) * w;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, h);
    ctx.stroke();
  }

  // ---- Volcano-Style Click-and-Drag SVG Cable Patching ----
  function updateDragCable(x1, y1) {
    var path = document.getElementById('modDragCable');
    var tip = document.getElementById('modDragTip');
    if (!dragState || !path || !tip) return;
    var x0 = dragState.x0, y0 = dragState.y0;
    var dx = Math.abs(x1 - x0) * 0.45;
    var dy = Math.max(40, Math.abs(y1 - y0) * 0.35);
    var d = 'M ' + x0 + ' ' + y0 + ' C ' + (x0 - dx * 0.25) + ' ' + (y0 - dy) + ', ' + (x1 + dx * 0.25) + ' ' + (y1 + dy * 0.3) + ', ' + x1 + ' ' + y1;
    path.setAttribute('d', d);
    tip.setAttribute('cx', String(x1));
    tip.setAttribute('cy', String(y1));
  }

  function onPointerMove(ev) {
    if (!dragState) return;
    updateDragCable(ev.clientX, ev.clientY);
    document.querySelectorAll('[data-mod-target].drop-hover').forEach(function (el) {
      el.classList.remove('drop-hover');
    });
    var under = document.elementFromPoint(ev.clientX, ev.clientY);
    var row = under && under.closest ? under.closest('[data-mod-target]') : null;
    if (row) {
      row.classList.add('drop-hover');
      dragState.hoverTarget = row.getAttribute('data-mod-target');
    } else {
      dragState.hoverTarget = null;
    }
  }

  function onPointerUp() {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    document.body.classList.remove('mod-dragging');
    document.querySelectorAll('[data-mod-target].drop-hover').forEach(function (el) {
      el.classList.remove('drop-hover');
    });
    var path = document.getElementById('modDragCable');
    var tip = document.getElementById('modDragTip');
    if (path) path.setAttribute('opacity', '0');
    if (tip) tip.setAttribute('opacity', '0');

    if (dragState && dragState.hoverTarget && TARGETS[dragState.hoverTarget]) {
      addOrActivateRoute(dragState.src, dragState.hoverTarget);
    }
    dragState = null;
  }

  function bindDragHandles() {
    document.querySelectorAll('.mod-drag-handle[data-drag-src]').forEach(function (btn) {
      btn.onpointerdown = function (ev) {
        ev.preventDefault();
        // Auto-expand left panel if it was collapsed so user sees all parameter targets!
        if (document.body.classList.contains('panel-collapsed') && appHooks && appHooks.setPanelCollapsed) {
          appHooks.setPanelCollapsed(false);
        }
        var rect = btn.getBoundingClientRect();
        dragState = {
          src: btn.getAttribute('data-drag-src'),
          color: btn.getAttribute('data-drag-color') || '#36d6c8',
          x0: rect.left + rect.width * 0.5,
          y0: rect.top + rect.height * 0.5,
          hoverTarget: null
        };
        document.body.classList.add('mod-dragging');
        var path = document.getElementById('modDragCable');
        var tip = document.getElementById('modDragTip');
        if (path) { path.setAttribute('stroke', dragState.color); path.setAttribute('opacity', '0.92'); }
        if (tip)  { tip.setAttribute('fill', dragState.color); tip.setAttribute('opacity', '1'); }
        updateDragCable(ev.clientX, ev.clientY);
        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointercancel', onPointerUp);
      };
    });
  }

  function addOrActivateRoute(src, dst, op, depth) {
    if (!TARGETS[dst]) return null;
    if (appHooks && appHooks.getState) {
      captureBaseFromState(appHooks.getState(), dst);
    }
    for (var i = 0; i < routes.length; i++) {
      if (routes[i].src === src && routes[i].dst === dst) {
        routes[i].enabled = true;
        selectedRouteId = routes[i].id;
        inspectedSourceId = null;
        renderMatrixUI();
        return routes[i];
      }
    }
    var id = 'rt-' + (routeSeq++);
    var defaultOp = op || (
      src === 'tap_nibble' ? 'gate8'
      : (src === 'tap_barrier' && dst === 'amp') ? 'resQ'
      : (src === 'tap_phase' && dst === 'archimedesZNorm') ? 'cos'
      : 'linear'
    );
    var rt = {
      id: id,
      src: src,
      dst: dst,
      op: defaultOp,
      depth: (typeof depth === 'number') ? depth : 0.55,
      enabled: true
    };
    routes.push(rt);
    selectedRouteId = id;
    inspectedSourceId = null;
    renderMatrixUI();
    return rt;
  }

  function applyMatrixPreset(presetName) {
    var st = appHooks && appHooks.getState ? appHooks.getState() : null;
    if (st && !hasActiveRoutes()) captureBaseFromState(st);

    if (presetName === 'clear') {
      routes = [];
      selectedRouteId = null;
      if (st) {
        restoreBaseToState(st);
        hadActiveRoutes = false;
        if (appHooks && appHooks.onParamsRestored) appHooks.onParamsRestored();
      }
      renderMatrixUI();
      return;
    }

    if (presetName === 'chimeFifths') {
      routes = [
        { id: 'rt-' + (routeSeq++), src: 'lfo3',       dst: 'phaseDeg',        op: 'fifths', depth: 1.00, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'tap_phase',  dst: 'archimedesZNorm', op: 'cos',    depth: 0.67, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'tap_nibble', dst: 'K',               op: 'gate8',  depth: 0.45, enabled: true }
      ];
      selectedRouteId = routes[0].id;
    } else if (presetName === 'autoZDrive') {
      if (st) {
        st.archimedesAuto = true;
        if (typeof document !== 'undefined') {
          var aBtn = document.getElementById('btnArchAuto');
          if (aBtn) aBtn.classList.add('active');
        }
      }
      routes = [
        { id: 'rt-' + (routeSeq++), src: 'tap_sliceZ', dst: 'phaseDeg', op: 'linear',   depth: 0.70, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'tap_sliceZ', dst: 'orderN',   op: 'gatePlat', depth: 0.45, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'tap_sliceZ', dst: 'K',        op: 'sin',      depth: 0.50, enabled: true }
      ];
      selectedRouteId = routes[0].id;
    } else if (presetName === 'entangled') {
      routes = [
        { id: 'rt-' + (routeSeq++), src: 'lfo1',       dst: 'phaseDeg',        op: 'linear',   depth: 0.65, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'tap_phase',  dst: 'archimedesZNorm', op: 'cos',      depth: 0.85, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'tap_nibble', dst: 'orderN',          op: 'gate8',    depth: 0.45, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'tap_eta2',   dst: 'f',               op: 'jacobian', depth: 0.25, enabled: true }
      ];
      selectedRouteId = routes[1].id;
    } else if (presetName === 'nibbleStep') {
      routes = [
        { id: 'rt-' + (routeSeq++), src: 'tap_nibble', dst: 'orderN',          op: 'qNibble',  depth: 0.60, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'tap_nibble', dst: 'archimedesZNorm', op: 'qNibble',  depth: 0.85, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'lfo3',       dst: 'K',               op: 'gatePlat', depth: 0.55, enabled: true }
      ];
      selectedRouteId = routes[0].id;
    } else if (presetName === 'volBreath') {
      if (st && !st.lockVolume && appHooks && appHooks.setLockVolume) {
        appHooks.setLockVolume(true);
      }
      routes = [
        { id: 'rt-' + (routeSeq++), src: 'lfo2',     dst: 'rIn',             op: 'linear',   depth: 0.35, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'tap_eta',  dst: 'archimedesZNorm', op: 'sin',      depth: 0.80, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'tap_eta2', dst: 'phaseDeg',        op: 'jacobian', depth: 0.45, enabled: true }
      ];
      selectedRouteId = routes[0].id;
    } else if (presetName === 'tunerSweep') {
      if (st && !st.lockVolume && appHooks && appHooks.setLockVolume) {
        appHooks.setLockVolume(true);
      }
      if (lfos[0]) lfos[0].clef = -1;
      routes = [
        { id: 'rt-' + (routeSeq++), src: 'lfo1',       dst: 'rIn',      op: 'linear', depth: 0.22, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'tap_detune', dst: 'phaseDeg', op: 'linear', depth: 0.35, enabled: true }
      ];
      selectedRouteId = routes[0].id;
      if (typeof document !== 'undefined') renderSourcesUI();
    } else if (presetName === 'primeGears') {
      if (lfos[1]) lfos[1].clef = -1;
      routes = [
        { id: 'rt-' + (routeSeq++), src: 'lfo1', dst: 'orderN', op: 'qPrime',   depth: 0.70, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'lfo2', dst: 'm',      op: 'qDivisor', depth: 0.65, enabled: true }
      ];
      selectedRouteId = routes[0].id;
      if (typeof document !== 'undefined') renderSourcesUI();
    } else if (presetName === 'bwCollapse') {
      if (lfos[0]) lfos[0].clef = -1;
      if (st) {
        if (st.collapseLambda == null || st.collapseLambda < 0.05) {
          st.collapseLambda = 0.50;
          baseValues.collapseLambda = 0.50;
        }
        if (st.attractKappa == null || st.attractKappa < 0.05) {
          st.attractKappa = 0.35;
          baseValues.attractKappa = 0.35;
        }
      }
      routes = [
        { id: 'rt-' + (routeSeq++), src: 'lfo1',        dst: 'collapseLambda', op: 'linear', depth: 0.95, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'lfo2',        dst: 'attractKappa',   op: 'linear', depth: 0.65, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'tap_bitwave', dst: 'phaseDeg',       op: 'linear', depth: 0.40, enabled: true }
      ];
      selectedRouteId = routes[0].id;
      inspectedSourceId = null;
      if (typeof document !== 'undefined') renderSourcesUI();
    } else if (presetName === 'barrierQ') {
      routes = [
        { id: 'rt-' + (routeSeq++), src: 'tap_barrier',  dst: 'amp',    op: 'resQ',   depth: 0.35, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'tap_specPeak', dst: 'f',      op: 'linear', depth: 0.25, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'tap_quadVel',  dst: 'orderN', op: 'qPrime', depth: 0.45, enabled: true }
      ];
      selectedRouteId = routes[0].id;
      inspectedSourceId = null;
      if (typeof document !== 'undefined') renderSourcesUI();
    } else if (presetName === 'kleinOrbit') {
      if (lfos[0]) lfos[0].clef = -1;
      if (st) {
        st.kleinMorph = 1.5;
        baseValues.kleinMorph = 1.5;
        if (typeof document !== 'undefined') {
          var kmEl = document.getElementById('kleinMorphSlider');
          if (kmEl) kmEl.value = '1.5';
        }
      }
      routes = [
        { id: 'rt-' + (routeSeq++), src: 'lfo1',       dst: 'kleinMorph', op: 'linear', depth: 1.00, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'lfo2',       dst: 'phaseDeg',   op: 'sin',    depth: 0.35, enabled: true }
      ];
      selectedRouteId = routes[0].id;
      inspectedSourceId = null;
      if (typeof document !== 'undefined') renderSourcesUI();
    } else if (presetName === 'kleinClefs') {
      if (lfos[0]) lfos[0].clef = -1;
      if (lfos[1]) lfos[1].clef = -1;
      if (st) {
        st.kleinMorph = 1.5;
        baseValues.kleinMorph = 1.5;
        st.kleinCosMorph = 1.5;
        baseValues.kleinCosMorph = 1.5;
        if (typeof document !== 'undefined') {
          var kmEl2 = document.getElementById('kleinMorphSlider');
          if (kmEl2) kmEl2.value = '1.5';
          var kcEl2 = document.getElementById('kleinCosSlider');
          if (kcEl2) kcEl2.value = '1.5';
        }
      }
      routes = [
        { id: 'rt-' + (routeSeq++), src: 'lfo1', dst: 'kleinMorph',    op: 'linear', depth: 1.00, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'lfo2', dst: 'kleinCosMorph', op: 'cos',    depth: 1.00, enabled: true }
      ];
      selectedRouteId = routes[0].id;
      inspectedSourceId = null;
      if (typeof document !== 'undefined') renderSourcesUI();
    } else if (presetName === 'pdeFold') {
      if (lfos[0]) { lfos[0].wave = 'sine'; lfos[0].ratio = 1; lfos[0].clef = 0; }
      if (lfos[1]) { lfos[1].wave = 'tri';  lfos[1].ratio = 1; lfos[1].clef = 0; }
      if (lfos[2]) { lfos[2].wave = 'sine'; lfos[2].ratio = 2; lfos[2].clef = 0; }
      baseValues.foldCoupling = 0.0;
      baseValues.conductiveModeBlend = 0.45;
      baseValues.meshExcite = 0.0;
      baseValues.tankExcite = 0.0;
      if (st) {
        if (st.toggles) st.toggles.conductiveMesh = true;
        st.foldCoupling = 0.0;
        st.conductiveModeBlend = 0.45;
        st.meshExcite = 0.0;
        st.tankExcite = 0.0;
        if (typeof document !== 'undefined') {
          var cb = document.getElementById('conductiveMeshBar');
          if (cb) cb.hidden = false;
          var hb = document.querySelector('.hud-pill[data-toggle="conductiveMesh"]');
          if (hb) hb.classList.add('active');
          var cmS = document.getElementById('condModeSlider');
          if (cmS) cmS.value = '0.45';
        }
      }
      routes = [
        { id: 'rt-' + (routeSeq++), src: 'lfo1',           dst: 'foldCoupling',        op: 'linear', depth: 0.85, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'lfo2',           dst: 'conductiveModeBlend', op: 'linear', depth: 0.90, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'lfo3',           dst: 'meshExcite',          op: 'gate8',  depth: 0.70, enabled: true },
        { id: 'rt-' + (routeSeq++), src: 'tap_meshEnergy', dst: 'tankExcite',          op: 'linear', depth: 0.65, enabled: true }
      ];
      selectedRouteId = routes[0].id;
      inspectedSourceId = null;
      if (typeof document !== 'undefined') renderSourcesUI();
    }

    renderMatrixUI();
  }

  function clearRoutes() {
    applyMatrixPreset('clear');
  }

  // Full deterministic state export/import for persistent User Presets
  function exportState() {
    var lfoCopies = [];
    for (var i = 0; i < lfos.length; i++) {
      var l = lfos[i];
      lfoCopies.push({
        id: l.id,
        name: l.name,
        short: l.short,
        wave: l.wave,
        ratio: l.ratio,
        clef: clamp(Math.round(l.clef || 0), -4, 4),
        phaseOff: l.phaseOff || 0,
        color: l.color
      });
    }
    var routeCopies = [];
    for (var j = 0; j < routes.length; j++) {
      var r = routes[j];
      routeCopies.push({
        src: r.src,
        dst: r.dst,
        op: r.op,
        depth: r.depth,
        enabled: !!r.enabled
      });
    }
    var baseCopy = {};
    for (var k in baseValues) {
      if (Object.prototype.hasOwnProperty.call(baseValues, k) && typeof baseValues[k] === 'number' && isFinite(baseValues[k])) {
        baseCopy[k] = baseValues[k];
      }
    }
    return {
      clockMode: clockMode,
      freeRate: freeRate,
      lfos: lfoCopies,
      routes: routeCopies,
      baseValues: baseCopy
    };
  }

  function importState(saved, state) {
    if (!saved || typeof saved !== 'object') {
      routes = [];
      selectedRouteId = null;
      hadActiveRoutes = false;
      if (state) captureBaseFromState(state);
      if (typeof document !== 'undefined') {
        renderSourcesUI();
        renderMatrixUI();
        if (state) syncRackOverlays(state);
      }
      return;
    }

    clockMode = (saved.clockMode === 'free') ? 'free' : 'playT';
    if (typeof saved.freeRate === 'number' && isFinite(saved.freeRate) && saved.freeRate > 0) {
      freeRate = saved.freeRate;
    }

    if (Array.isArray(saved.lfos) && saved.lfos.length > 0) {
      var nextLfos = [];
      var maxL = Math.min(4, saved.lfos.length);
      for (var i = 0; i < maxL; i++) {
        var sl = saved.lfos[i] || {};
        nextLfos.push({
          id: typeof sl.id === 'string' && sl.id ? sl.id : ('lfo' + (i + 1)),
          name: typeof sl.name === 'string' && sl.name ? sl.name : ('LFO ' + (i + 1)),
          short: typeof sl.short === 'string' && sl.short ? sl.short : ('L' + (i + 1)),
          wave: (sl.wave === 'sine' || sl.wave === 'tri' || sl.wave === 'saw' || sl.wave === 'sq') ? sl.wave : 'sine',
          ratio: (typeof sl.ratio === 'number' && isFinite(sl.ratio) && sl.ratio > 0) ? sl.ratio : 1,
          clef: (typeof sl.clef === 'number' && isFinite(sl.clef)) ? clamp(Math.round(sl.clef), -4, 4) : 0,
          phaseOff: (typeof sl.phaseOff === 'number' && isFinite(sl.phaseOff)) ? sl.phaseOff : 0,
          color: typeof sl.color === 'string' && sl.color ? sl.color : LFO_COLORS[i % LFO_COLORS.length]
        });
      }
      lfos = nextLfos;
    }

    var nextRoutes = [];
    if (Array.isArray(saved.routes)) {
      for (var j = 0; j < saved.routes.length; j++) {
        var sr = saved.routes[j];
        if (!sr || !TARGETS[sr.dst] || typeof sr.src !== 'string') continue;
        nextRoutes.push({
          id: 'rt-' + (routeSeq++),
          src: sr.src,
          dst: sr.dst,
          op: typeof sr.op === 'string' ? sr.op : 'linear',
          depth: clamp(typeof sr.depth === 'number' && isFinite(sr.depth) ? sr.depth : 0.5, -1, 1),
          enabled: sr.enabled !== false
        });
      }
    }
    routes = nextRoutes;
    selectedRouteId = routes.length ? routes[0].id : null;
    hadActiveRoutes = hasActiveRoutes();

    if (state) {
      if (saved.baseValues && typeof saved.baseValues === 'object') {
        for (var bk in TARGETS) {
          if (!Object.prototype.hasOwnProperty.call(TARGETS, bk)) continue;
          var bv = saved.baseValues[bk];
          if (typeof bv === 'number' && isFinite(bv)) {
            var meta = TARGETS[bk];
            var clamped = clamp(bv, meta.min, meta.max);
            if (meta.isInt) clamped = Math.round(clamped);
            writeStateParam(state, bk, clamped);
            baseValues[bk] = clamped;
          }
        }
      }
      captureBaseFromState(state);
    }

    if (typeof document !== 'undefined') {
      document.querySelectorAll('.mod-clk-btn[data-clk]').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-clk') === clockMode);
      });
      var spd = document.getElementById('modMasterSpeed');
      if (spd) spd.value = String(freeRate);
      renderSourcesUI();
      renderMatrixUI();
      if (state) syncRackOverlays(state);
    }
  }

  function init(hooks) {
    appHooks = hooks || {};
    if (appHooks.getState) captureBaseFromState(appHooks.getState());
    if (typeof document === 'undefined' || domBound) return;
    domBound = true;

    // Bind clock mode toggle
    document.querySelectorAll('.mod-clk-btn[data-clk]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        clockMode = btn.getAttribute('data-clk') || 'playT';
        document.querySelectorAll('.mod-clk-btn[data-clk]').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
      });
    });

    // Bind deterministic master scrubber
    var scrub = document.getElementById('modMasterScrub');
    if (scrub) {
      scrub.addEventListener('input', function () {
        var v = clamp(parseFloat(scrub.value) || 0, 0, 1);
        if (clockMode === 'free') {
          freePhi = v;
        } else if (appHooks && appHooks.setPlayhead) {
          appHooks.setPlayhead(v);
        }
      });
    }

    // Bind free-clock speed selector
    var spd = document.getElementById('modMasterSpeed');
    if (spd) {
      spd.addEventListener('change', function () {
        var s = parseFloat(spd.value);
        if (isFinite(s) && s > 0) freeRate = s;
      });
    }

    // Bind + Add LFO button
    var addBtn = document.getElementById('btnModAddLfo');
    if (addBtn) {
      addBtn.addEventListener('click', function () {
        if (lfos.length >= 4) return;
        var idx = lfos.length;
        lfos.push({
          id: 'lfo' + (idx + 1),
          name: 'LFO ' + (idx + 1),
          short: 'L' + (idx + 1),
          wave: 'sq',
          ratio: 3,
          clef: 0,
          phaseOff: 0,
          color: LFO_COLORS[idx % LFO_COLORS.length]
        });
        renderSourcesUI();
      });
    }

    // Bind Matrix Preset buttons
    document.querySelectorAll('.mod-preset-btn[data-mpreset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyMatrixPreset(btn.getAttribute('data-mpreset'));
      });
    });

    // Click route count footer badge to jump straight to Mod & Logic tab
    var countBadge = document.getElementById('rackRouteCount');
    if (countBadge) {
      countBadge.addEventListener('click', function () {
        if (appHooks && appHooks.setActiveTab) appHooks.setActiveTab('modlogic');
      });
    }

    renderSourcesUI();
    renderMatrixUI();
  }

  function setLfoClef(lfoId, clef) {
    var c = clamp(Math.round(Number(clef) || 0), -4, 4);
    for (var i = 0; i < lfos.length; i++) {
      if (lfos[i].id === lfoId) {
        lfos[i].clef = c;
        if (typeof document !== 'undefined') renderSourcesUI();
        return c;
      }
    }
    return 0;
  }

  Harmony.ModMatrix = {
    TARGETS: TARGETS,
    OPERATORS: OPERATORS,
    TAPS: TAPS,
    init: init,
    evaluate: evaluate,
    drawScope: drawScope,
    captureBase: captureBaseFromState,
    clearRoutes: clearRoutes,
    hasActiveRoutes: hasActiveRoutes,
    isTargetRouted: isTargetRouted,
    addRoute: addOrActivateRoute,
    applyPreset: applyMatrixPreset,
    getRoutes: function () { return routes.slice(); },
    getLfos: function () { return lfos.map(function (l) { return Object.assign({}, l); }); },
    setLfoClef: setLfoClef,
    getLiveRates: function () { return Object.assign({}, liveRates); },
    getSourceValues: function () { return Object.assign({}, srcValues); },
    exportState: exportState,
    importState: importState,
    evalWave: evalWave,
    evalWaveDeriv: evalWaveDeriv,
    applyOperator: applyOperator
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Harmony.ModMatrix;
  }
})(typeof window !== 'undefined' ? window : globalThis);
