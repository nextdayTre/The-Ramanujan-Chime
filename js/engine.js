/* ===== Harmony.engine — the ONE math core =====
   Every number in the visualizer (the 3D hollow sphere, the internal 2D f(x)/x
   slice, the circular zoom magnifier, the Lissajous projection, the time-domain
   oscilloscope, the Ramanujan/Fourier harmonic series, the Frobenius phasors,
   and the IEEE-754 float32 bit inspector) derives from THIS single module.

   PRECISION: the synth pipeline runs at IEEE-754 FLOAT32 via Math.fround(),
   matching a real DAW / hardware wavetable synth. Sentinels (+∞ = 0x7F800000,
   −∞ = 0xFF800000, NaN = 0x7FC00000) and exact 4-byte patterns are preserved.

   TWINS (HARMONY_ENGINE.md §7):
   - Conjugate twin (P̄): (x, −y, z) = R·e^{−iθ} — negative-frequency reflection
     whose real trace (P + P̄)/2 = (x, 0, z) cancels the imaginary axis.
   - Antipodal twin (−P): (−x, −y, −z) = R·e^{i(θ+π)} — 180° polarity inversion
     whose null sum P + (−P) = 0 cancels at the origin. */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var PI = Math.PI;

  function frac(x) { return x - Math.floor(x); }
  function saw(x)  { return 2 * frac(x / TAU) - 1; }
  function sawUnit(x) { return 2 * frac(x) - 1; }
  function square(x)  { return Math.sign(Math.sin(x)); }
  function triangle(x){ return 2 * Math.abs(2 * frac(x / TAU) - 1) - 1; }
  function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }
  function lerp(a, b, k) { return a + (b - a) * k; }

  // ---- Harmony Engine synthesis primitives ----

  // Classical Weierstrass fractal cosine sum: sum_{j=0..K} a^j * cos(b^j * PI * x)
  function weierstrass(x, a, b, terms) {
    var K = clamp(Math.round(terms == null ? 6 : terms), 0, 20);
    var av = (a == null) ? 0.5 : a;
    var bv = (b == null) ? 3 : b;
    var sum = 0, ampJ = 1, freqJ = 1;
    for (var j = 0; j <= K; j++) {
      sum += ampJ * Math.cos(freqJ * PI * x);
      ampJ *= av;
      freqJ *= bv;
    }
    return sum;
  }

  // Unit-normalized Weierstrass in [-1, 1] so peak amplitude scales cleanly by r
  function weierstrassNorm(x, a, b, terms) {
    var K = clamp(Math.round(terms == null ? 6 : terms), 0, 20);
    var av = (a == null) ? 0.5 : a;
    var bv = (b == null) ? 3 : b;
    var sum = 0, norm = 0, ampJ = 1, freqJ = 1;
    for (var j = 0; j <= K; j++) {
      sum += ampJ * Math.cos(freqJ * PI * x);
      norm += Math.abs(ampJ);
      ampJ *= av;
      freqJ *= bv;
    }
    return norm > 0 ? sum / norm : 0;
  }

  // Gaussian window e^{-0.5 * (x / sigma)^2}
  function gauss(x, sigma) {
    var s = (sigma == null || sigma === 0) ? 1 : sigma;
    var q = x / s;
    return Math.exp(-0.5 * q * q);
  }

  // Real Morlet (Gabor) wavelet atom: cos(w0 * x + ph) * e^{-0.5 * (x/sigma)^2}
  function morlet(x, w0, ph, sigma) {
    var w = (w0 == null) ? 6 : w0;
    var p = ph || 0;
    return Math.cos(w * x + p) * gauss(x, sigma == null ? 1 : sigma);
  }

  // Imaginary quadrature branch of the analytic Morlet wavelet: sin(w0 * x + ph) * gauss
  function morletIm(x, w0, ph, sigma) {
    var w = (w0 == null) ? 6 : w0;
    var p = ph || 0;
    return Math.sin(w * x + p) * gauss(x, sigma == null ? 1 : sigma);
  }

  // Odd-harmonic Fourier square wave partial sum (0..K harmonics)
  function fourierSquare(x, terms) {
    var K = clamp(Math.round(terms == null ? 5 : terms), 0, 40);
    var sum = 0;
    for (var j = 0; j <= K; j++) {
      var h = 2 * j + 1;
      sum += Math.sin(h * x) / h;
    }
    return (4 / PI) * sum;
  }

  // Harmonic Fourier sawtooth partial sum (0..K harmonics)
  function fourierSaw(x, terms) {
    var K = clamp(Math.round(terms == null ? 5 : terms), 0, 40);
    var sum = 0;
    for (var j = 1; j <= K + 1; j++) {
      var sign = (j % 2 === 1) ? 1 : -1;
      sum += sign * Math.sin(j * x) / j;
    }
    return (2 / PI) * sum;
  }

  // Grover amplitude-amplification & 3Blue1Brown colliding-blocks phase-space chords.
  // Both share the exact unit-circle geometry X^2 + Y^2 = 1 with half-angle
  // theta = asin(1 / sqrt(N)), alternating vertical Conjugate (P̄) wall/oracle flips
  // (x, y) -> (x, -y) with slanted diffusion / momentum-conservation chords.
  function groverVertexAngle(j, theta) {
    var m = Math.floor(j / 2);
    var mag = (2 * m + 1) * theta;
    return (j % 2 === 1) ? -mag : mag;
  }

  function groverChord(t, N, K, isY) {
    var nVal = Math.max(2, Number(N) || 16);
    var steps = clamp(Math.round(K == null ? 3 : K), 1, 64);
    var theta = Math.asin(1 / Math.sqrt(nVal));
    var segs = 2 * steps;
    var pos = clamp(t, 0, 1) * segs;
    var j = Math.min(segs - 1, Math.floor(pos));
    var s = pos - j;
    var a0 = groverVertexAngle(j, theta);
    var a1 = groverVertexAngle(j + 1, theta);
    return isY
      ? lerp(Math.sin(a0), Math.sin(a1), s)
      : lerp(Math.cos(a0), Math.cos(a1), s);
  }
  function groverX(t, N, K) { return groverChord(t, N, K, false); }
  function groverY(t, N, K) { return groverChord(t, N, K, true); }

  function blocksVertexAngle(j, theta) {
    if (j <= 0) return 0;
    var pair = Math.ceil(j / 2);
    return ((j % 2 === 1) ? 1 : -1) * 2 * pair * theta;
  }

  function blocksChord(t, N, K, isY) {
    var nVal = Math.max(2, Number(N) || 11);
    var theta = Math.asin(1 / Math.sqrt(nVal));
    var maxBounces = Math.max(1, Math.floor(PI / theta));
    var segs = (K == null || K <= 0)
      ? maxBounces
      : Math.min(maxBounces, Math.max(1, Math.round(K)));
    var pos = clamp(t, 0, 1) * segs;
    var j = Math.min(segs - 1, Math.floor(pos));
    var s = pos - j;
    var a0 = blocksVertexAngle(j, theta);
    var a1 = blocksVertexAngle(j + 1, theta);
    return isY
      ? lerp(Math.sin(a0), Math.sin(a1), s)
      : lerp(Math.cos(a0), Math.cos(a1), s);
  }
  function blocksX(t, N, K) { return blocksChord(t, N, K, false); }
  function blocksY(t, N, K) { return blocksChord(t, N, K, true); }

  function groverMetrics(N, K, playT, mode) {
    var nVal = Math.max(2, Number(N) || 16);
    var theta = Math.asin(1 / Math.sqrt(nVal));
    var thetaDeg = theta * 180 / PI;
    var approxOpt = (PI / 4) * Math.sqrt(nVal);
    var optSteps = Math.max(1, Math.round(approxOpt - 0.5));
    var peakProb = Math.pow(Math.sin((2 * optSteps + 1) * theta), 2);
    var maxBounces = Math.max(1, Math.floor(PI / theta));
    var tClamped = clamp(playT == null ? 0 : playT, 0, 1);

    if (mode === 'blocks') {
      var bSegs = (K == null || K <= 0) ? maxBounces : Math.min(maxBounces, Math.max(1, Math.round(K)));
      var bPos = tClamped * bSegs;
      var bSegIdx = Math.min(bSegs - 1, Math.floor(bPos));
      var bCount = Math.min(bSegs, Math.floor(bPos + 0.5));
      var by = blocksY(tClamped, nVal, K);
      return {
        mode: 'blocks',
        N: nVal,
        massRatio: nVal - 1,
        thetaDeg: thetaDeg,
        stepDeg: 2 * thetaDeg,
        approxOpt: approxOpt,
        optSteps: optSteps,
        peakProb: peakProb,
        maxBounces: maxBounces,
        shownBounces: bSegs,
        currentBounce: bCount,
        phaseLabel: (bSegIdx % 2 === 0) ? 'Block Collision' : 'Wall Bounce (P̄)',
        smallEnergy: clamp(by * by, 0, 1)
      };
    }

    var steps = clamp(Math.round(K == null ? optSteps : K), 1, 64);
    if (mode === 'orbit') {
      var stepFloat = steps * tClamped;
      var ang = (2 * stepFloat + 1) * theta;
      var sVal = Math.sin(ang);
      return {
        mode: 'orbit',
        N: nVal,
        massRatio: nVal - 1,
        thetaDeg: thetaDeg,
        stepDeg: 2 * thetaDeg,
        approxOpt: approxOpt,
        optSteps: optSteps,
        peakProb: peakProb,
        maxBounces: maxBounces,
        steps: steps,
        currentStep: stepFloat,
        phaseLabel: 'Continuous 2θ Rotation',
        targetProb: clamp(sVal * sVal, 0, 1),
        angleDeg: ang * 180 / PI
      };
    }

    // Default: 'chords' (alternating Oracle P̄ vertical flip & Diffusion slanted reflection)
    var gSegs = 2 * steps;
    var gPos = tClamped * gSegs;
    var gSegIdx = Math.min(gSegs - 1, Math.floor(gPos));
    var nearestV = Math.min(gSegs, Math.floor(gPos + 0.5));
    var vAng = groverVertexAngle(nearestV, theta);
    var vSin = Math.sin(vAng);
    return {
      mode: 'chords',
      N: nVal,
      massRatio: nVal - 1,
      thetaDeg: thetaDeg,
      stepDeg: 2 * thetaDeg,
      approxOpt: approxOpt,
      optSteps: optSteps,
      peakProb: peakProb,
      maxBounces: maxBounces,
      steps: steps,
      currentStep: Math.floor(nearestV / 2),
      phaseLabel: (gSegIdx % 2 === 0) ? 'Oracle Flip (P̄: y→−y)' : 'Diffusion (+2θ chord)',
      targetProb: clamp(vSin * vSin, 0, 1),
      angleDeg: Math.abs(vAng) * 180 / PI
    };
  }

  // Note: preserve original saw(x) = 2*frac(x)-1 behavior when users pass TAU*f*t,
  // Wait: in original engine.js, saw(x) was `2 * frac(x) - 1`! Let's keep exact
  // compatibility with original presets (`saw(TAU*f*t+phase)`).
  function sawCompat(x) { return 2 * frac(x) - 1; }
  function triCompat(x) { return 2 * Math.abs(2 * frac(x) - 1) - 1; }
  var cbrtFn = Math.cbrt || function (x) { return x < 0 ? -Math.pow(-x, 1 / 3) : Math.pow(x, 1 / 3); };

  // Parameter names exposed to user formulas, in exact call order
  var PARAMS = [
    't', 'u', 'TAU', 'PI',
    'r', 'rIn', 'amp', 'f', 'n', 'm', 'k', 'K', 'N', 'a', 'b', 'phase',
    'sin', 'cos', 'tan', 'atan2', 'asin', 'acos',
    'sqrt', 'cbrt', 'abs', 'floor', 'ceil', 'pow', 'exp', 'log', 'sign',
    'min', 'max', 'clamp', 'lerp', 'frac',
    'saw', 'square', 'triangle',
    'weierstrass', 'weierstrassNorm', 'morlet', 'morletIm', 'gauss',
    'fourierSquare', 'fourierSaw',
    'groverX', 'groverY', 'blocksX', 'blocksY',
    'eta', 'alpha', 'ringArea',
    'cosPsi', 'lambda', 'kappa', 'sigma', 'clefM', 'mu'
  ];

  var FNS = [
    Math.sin, Math.cos, Math.tan, Math.atan2, Math.asin, Math.acos,
    Math.sqrt, cbrtFn, Math.abs, Math.floor, Math.ceil, Math.pow, Math.exp, Math.log, Math.sign,
    Math.min, Math.max, clamp, lerp, frac,
    sawCompat, square, triCompat,
    weierstrass, weierstrassNorm, morlet, morletIm, gauss,
    fourierSquare, fourierSaw,
    groverX, groverY, blocksX, blocksY
  ];

  function paramsFor(t, s) {
    var u = 2 * t - 1;
    var R = Math.max(0.05, s.r != null ? s.r : 1);
    var rIn = Math.min(s.rIn != null ? s.rIn : 0.45, R);
    var eta = R > 0 ? clamp(rIn / R, 0, 1) : 0;
    var alpha = rIn > 0.005 ? (R / rIn) : 1;
    var ringArea = PI * (R * R - rIn * rIn);
    var K = s.K != null ? s.K : 6;
    var N = s.orderN != null ? s.orderN : 19;
    var a = s.a != null ? s.a : 0.5;
    var b = s.b != null ? s.b : 3;
    var effF = s.f;
    var effN = s.n;
    var effM = s.m;
    var effK = s.k;
    var effPhase = s.phaseRad || 0;
    var fns = FNS;

    // Optional Clef-Identity Round register & Lowest-Common-Structure (LCS) projective reduction
    // (default clefRoundM=0, lcsReduce=false keeps all baseline presets 100% bit-exact)
    var roundM = s.clefRoundM ? clamp(Math.round(s.clefRoundM), 0, 12) : 0;
    if (roundM > 0 || s.lcsReduce) {
      if (s.lcsReduce) {
        var activeAx = detectRatioAxes(s.formulas);
        var lcsRes = lowestCommonStructure(s.n, s.m, s.k, {
          roundM: roundM,
          useN: activeAx.useN,
          useM: activeAx.useM,
          useK: activeAx.useK
        });
        effN = lcsRes.nPrim;
        effM = lcsRes.mPrim;
        effK = lcsRes.kPrim;
      } else if (roundM > 0 && effM != null) {
        effM = effM * Math.pow(2, roundM);
      }
    }

    // Optional §2.2 / §2.3 Time-Stretch Modulation Coupling (default 'off' keeps all baseline presets bit-exact)
    var sm = s.stretchMode;
    if (sm && sm !== 'off') {
      // Reference ratio alpha0 = 1 / 0.45 ≈ 2.2222 so default rIn=0.45 is neutral (1.0x)
      var alphaNorm = rIn > 0.005 ? clamp((0.45 / eta), 0.2, 6.0) : 1.0;
      if (sm === 'tape') {
        // Tape-style resampling (§2.2): ω_0 -> ω_0 / α (pitch drops as stretch increases)
        effF = s.f / alphaNorm;
      } else if (sm === 'jacobian') {
        // Radial Jacobian warp (§2.1 / §2.3): dR/dr|_V = η² modulates phase & harmonic decay
        effPhase = effPhase + (eta * eta) * PI;
      } else if (sm === 'pitchLock') {
        // Pitch-locked DAW time-stretching (§2.2): Gaussian envelope σ -> α·σ while carrier ω_0 stays locked
        var sigScale = alphaNorm;
        var morletStretched = function (x, w0, ph, sigma) {
          return morlet(x, w0, ph, (sigma == null ? 1 : sigma) * sigScale);
        };
        var morletImStretched = function (x, w0, ph, sigma) {
          return morletIm(x, w0, ph, (sigma == null ? 1 : sigma) * sigScale);
        };
        var gaussStretched = function (x, sigma) {
          return gauss(x, (sigma == null ? 1 : sigma) * sigScale);
        };
        fns = [
          Math.sin, Math.cos, Math.tan, Math.atan2, Math.asin, Math.acos,
          Math.sqrt, cbrtFn, Math.abs, Math.floor, Math.ceil, Math.pow, Math.exp, Math.log, Math.sign,
          Math.min, Math.max, clamp, lerp, frac,
          sawCompat, square, triCompat,
          weierstrass, weierstrassNorm, morletStretched, morletImStretched, gaussStretched,
          fourierSquare, fourierSaw,
          groverX, groverY, blocksX, blocksY
        ];
      }
    }

    var cosPsi = Math.sqrt(Math.max(0, 1 - eta * eta));
    var lam = clamp(Number(s.collapseLambda || 0), 0, 1);
    var kap = clamp(Number(s.attractKappa || 0), 0, 1);
    var sig = clamp(Math.round(Number(s.sentinelOctave || 0)), -24, 64);
    var muVal = clamp(Number(s.itwaveMorph || 0), 0, 1);

    return [
      t, u, TAU, PI,
      s.r, rIn, s.amp, effF, effN, effM, effK, K, N, a, b, effPhase
    ].concat(fns, [eta, alpha, ringArea, cosPsi, lam, kap, sig, roundM, muVal]);
  }

  // Compile expression string -> function, or null on syntax/runtime error
  function compile(expr) {
    if (!expr || String(expr).trim() === '') return null;
    var fn;
    try {
      fn = new Function(PARAMS.join(','), 'return (' + expr + ');');
    } catch (e) {
      return null;
    }
    try {
      var p = paramsFor(0.25, {
        r: 1, rIn: 0.45, amp: 1, f: 1, n: 3, m: 2, k: 1,
        K: 4, a: 0.5, b: 3, phaseRad: 0
      });
      fn.apply(null, p);
    } catch (e) {
      return null;
    }
    return fn;
  }

  var cache = {};
  function getEval(axis, expr) {
    var key = axis + '|' + expr;
    if (cache[key] && cache[key].expr === expr) return cache[key].fn;
    var fn = compile(expr);
    cache[key] = { expr: expr, fn: fn };
    return fn;
  }

  function validate(expr) {
    return compile(expr) ? null : 'invalid expression';
  }

  // Sample the whole curve for t in [0, 1] at float32 precision
  function sample(s, SAMPLES) {
    SAMPLES = SAMPLES || 2800;
    var ex = getEval('x', s.formulas.x);
    var ey = getEval('y', s.formulas.y);
    var ez = getEval('z', s.formulas.z);
    var error = {
      x: ex ? null : 'invalid x(t)',
      y: ey ? null : 'invalid y(t)',
      z: ez ? null : 'invalid z(t)'
    };
    var anyBad = !ex || !ey || !ez;
    var pts = new Array(SAMPLES + 1);
    var maxAbs = Math.max(1e-6, Math.abs(s.r), 1);
    var scaleCap = Math.max(2.5 * Math.max(Math.abs(s.r), s.amp), 1.5);
    var i, t, x, y, z, vx, vy, vz, valid, scale = s.amp, cl;

    for (i = 0; i <= SAMPLES; i++) {
      t = i / SAMPLES;
      x = y = z = NaN;
      if (ex) { try { x = ex.apply(null, paramsFor(t, s)); } catch (e) {} }
      if (ey) { try { y = ey.apply(null, paramsFor(t, s)); } catch (e) {} }
      if (ez) { try { z = ez.apply(null, paramsFor(t, s)); } catch (e) {} }
      valid = Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z);
      vx = Math.fround(x * scale);
      vy = Math.fround(y * scale);
      vz = Math.fround(z * scale);
      pts[i] = { x: vx, y: vy, z: vz, valid: valid, t: t };
      if (valid) {
        cl = Math.min(Math.abs(vx), scaleCap); if (cl > maxAbs) maxAbs = cl;
        cl = Math.min(Math.abs(vy), scaleCap); if (cl > maxAbs) maxAbs = cl;
        cl = Math.min(Math.abs(vz), scaleCap); if (cl > maxAbs) maxAbs = cl;
      }
    }
    return { points: pts, error: error, valid: !anyBad, maxAbs: maxAbs };
  }

  // Exact continuous evaluation at arbitrary parameter t (used by the Zoom Magnifier
  // to reveal genuine micro-scale fractal detail at float32 precision, and by sentinels)
  function point(s, t) {
    var ex = getEval('x', s.formulas.x), ey = getEval('y', s.formulas.y), ez = getEval('z', s.formulas.z);
    var x = NaN, y = NaN, z = NaN;
    if (ex) { try { x = ex.apply(null, paramsFor(t, s)); } catch (e) {} }
    if (ey) { try { y = ey.apply(null, paramsFor(t, s)); } catch (e) {} }
    if (ez) { try { z = ez.apply(null, paramsFor(t, s)); } catch (e) {} }
    var scale = s.amp;
    var vx = Math.fround(x * scale), vy = Math.fround(y * scale), vz = Math.fround(z * scale);
    var valid = Number.isFinite(vx) && Number.isFinite(vy) && Number.isFinite(vz);
    return { x: vx, y: vy, z: vz, valid: valid, t: t };
  }

  // Sample a zoomed micro-window [tCenter - halfSpan, tCenter + halfSpan] at N points
  function sampleWindow(s, tCenter, halfSpan, count) {
    count = count || 480;
    var out = new Array(count);
    var t0 = tCenter - halfSpan;
    var span = halfSpan * 2;
    for (var i = 0; i < count; i++) {
      var t = t0 + (i / (count - 1)) * span;
      out[i] = point(s, t);
    }
    return out;
  }

  // Hollow sphere geometry & volume metrics: V = 4/3 * pi * (R^3 - r^3)
  function shellMetrics(state) {
    var R = Math.max(0.05, state.r);
    var rIn = clamp(state.rIn != null ? state.rIn : 0, 0, R);
    var volOuter = (4 / 3) * PI * R * R * R;
    var volCavity = (4 / 3) * PI * rIn * rIn * rIn;
    var volShell = volOuter - volCavity;
    return {
      R: R,
      rIn: rIn,
      thickness: R - rIn,
      volOuter: volOuter,
      volCavity: volCavity,
      volShell: volShell
    };
  }

  // ---- §§1–3 Active Dual-Sphere Time-Stretch, Modal Resonance & Archimedes Slice ----

  // Constant-volume law (§2.1): V_shell = 4/3 * pi * R0^3 => R(r) = (r^3 + R0^3)^(1/3)
  function solveConstantVolumeR(rIn, r0) {
    var r = Math.max(0, rIn || 0);
    var base = Math.max(0.05, r0 || 0.96868);
    return cbrtFn(r * r * r + base * base * base);
  }

  function solveConstantVolumeRIn(R, r0) {
    var outer = Math.max(0.05, R || 1);
    var base = Math.max(0.05, r0 || 0.96868);
    var diff = outer * outer * outer - base * base * base;
    return diff > 0 ? cbrtFn(diff) : 0;
  }

  // Given desired cavity ratio eta = r/R in [0, 0.96] and locked volume radius R0,
  // solve R^3 * (1 - eta^3) = R0^3 => R = R0 / (1 - eta^3)^(1/3), r = eta * R.
  function solveConstantVolumePairForEta(eta, r0) {
    var e = clamp(eta || 0, 0, 0.96);
    var base = Math.max(0.05, r0 || 0.96868);
    var denom = cbrtFn(Math.max(1e-4, 1 - e * e * e));
    var R = base / denom;
    return { R: R, rIn: e * R };
  }

  var CONSONANT_RATIOS = [
    { p: 1, q: 1, name: 'Unison' },
    { p: 6, q: 5, name: 'Minor 3rd' },
    { p: 5, q: 4, name: 'Major 3rd' },
    { p: 4, q: 3, name: 'Perfect 4th' },
    { p: 3, q: 2, name: 'Perfect 5th' },
    { p: 8, q: 5, name: 'Minor 6th' },
    { p: 5, q: 3, name: 'Major 6th' },
    { p: 7, q: 4, name: 'Harmonic 7th' },
    { p: 2, q: 1, name: 'Octave' },
    { p: 5, q: 2, name: 'Major 10th' },
    { p: 3, q: 1, name: 'Twelfth (Oct+5th)' },
    { p: 4, q: 1, name: 'Double Octave' },
    { p: 5, q: 1, name: '2 Oct + Maj 3rd' },
    { p: 6, q: 1, name: '2 Oct + 5th' },
    { p: 8, q: 1, name: 'Triple Octave' }
  ];

  function nearestHarmonicRatio(ratio) {
    if (!ratio || !isFinite(ratio) || ratio <= 0) {
      return { p: 1, q: 0, ratioText: '∞ (Solid Ball)', intervalName: 'OSC B Off', detuneCents: 0, locked: true, tripleLock: false, triadText: '1 : — : 1' };
    }
    var best = CONSONANT_RATIOS[0];
    var bestCents = Infinity;
    for (var i = 0; i < CONSONANT_RATIOS.length; i++) {
      var c = CONSONANT_RATIOS[i];
      var cand = c.p / c.q;
      var cents = 1200 * (Math.log(ratio / cand) / Math.LN2);
      if (Math.abs(cents) < Math.abs(bestCents)) {
        best = c;
        bestCents = cents;
      }
    }
    var bestP = best.p, bestQ = best.q;
    var key = bestP + ':' + bestQ;
    var name = best.name;
    var locked = Math.abs(bestCents) <= 10.0;

    // Coupled modal triad (Outer : Inner : Wall):
    // When locked to a simple rational p:q (p > q), express as exact reduced integers;
    // when detuned (e.g. default R=1.0, r=0.45 => 20/9 = 2.22x, +182.4 cents from 2:1 Octave),
    // show 1 : α : β so the modal beating ratios are immediately clear!
    var wallMult = ratio / Math.max(0.01, ratio - 1);
    var triadText = '1 : ' + ratio.toFixed(2) + ' : ' + wallMult.toFixed(2);
    var tripleLock = false;
    if (locked && bestP > bestQ) {
      var diffPQ = bestP - bestQ;
      var tOut = bestQ * diffPQ;
      var tIn = bestP * diffPQ;
      var tWall = bestP * bestQ;
      var gTri = gcd(gcd(tOut, tIn), tWall);
      tOut = Math.round(tOut / gTri);
      tIn = Math.round(tIn / gTri);
      tWall = Math.round(tWall / gTri);
      triadText = tOut + ' : ' + tIn + ' : ' + tWall;
      tripleLock = true;
    }

    return {
      p: bestP,
      q: bestQ,
      ratioText: key,
      intervalName: name,
      detuneCents: bestCents,
      locked: locked,
      tripleLock: tripleLock,
      triadText: triadText
    };
  }

  function sphereResonance(state, playT) {
    var R = Math.max(0.05, state.r != null ? state.r : 1);
    var rIn = clamp(state.rIn != null ? state.rIn : 0, 0, R);
    var cavityActive = rIn > 0.005;
    var thickness = Math.max(0, R - rIn);
    var eta = R > 0 ? clamp(rIn / R, 0, 1) : 0;
    var eta2 = eta * eta;                          // dR/dr|_V radial Jacobian & A_in / A_out
    var volFrac = Math.max(0, 1 - eta * eta * eta);// V_shell / V_outer
    var stretchRatio = cavityActive ? (R / rIn) : null;
    var stretchOctaves = cavityActive ? (Math.log(R / rIn) / Math.LN2) : 0;
    var wallRatio = thickness > 1e-4 ? (R / thickness) : null;
    var r0ConstVol = cbrtFn(Math.max(0, R * R * R - rIn * rIn * rIn));

    // Radial breathing mode ladders (l = 0, k_q = q * pi / L for q = 1..8, §3.1)
    var modesOuter = [], modesInner = [], modesShell = [];
    for (var q = 1; q <= 8; q++) {
      modesOuter.push(Math.fround((q * PI) / R));
      modesInner.push(cavityActive ? Math.fround((q * PI) / rIn) : 0);
      modesShell.push(thickness > 1e-4 ? Math.fround((q * PI) / thickness) : 0);
    }

    var syz = nearestHarmonicRatio(stretchRatio);

    // -3 dB half-power 4-bit bow tangency threshold (§5.7 preview: rIn >= R / sqrt(2))
    var halfPowerR = R * Math.SQRT1_2;
    var bowTouchesCavity = cavityActive && (rIn >= halfPowerR - 1e-3);
    var bowHalfPowerLock = cavityActive && (Math.abs(eta - Math.SQRT1_2) <= 0.008);

    // Archimedes' Constant-Area Slice Theorem (§3.3) at axial position z in [-R, +R]
    var zNorm;
    if (state.archimedesAuto !== false) {
      // Smooth axial scan driven deterministically by playT (sin(TAU * playT) starts at z=0 equator at t=0)
      zNorm = Math.sin(TAU * (playT || 0));
    } else {
      zNorm = clamp(state.archimedesZNorm != null ? state.archimedesZNorm : 0, -1, 1);
    }
    var sliceZ = zNorm * R;
    var rhoOut = Math.sqrt(Math.max(0, R * R - sliceZ * sliceZ));
    var inCavitySpan = cavityActive && (Math.abs(sliceZ) <= rIn + 1e-5);
    var rhoIn = inCavitySpan ? Math.sqrt(Math.max(0, rIn * rIn - sliceZ * sliceZ)) : 0;
    var areaOut = PI * rhoOut * rhoOut;
    var areaIn = PI * rhoIn * rhoIn;
    var areaRing = areaOut - areaIn;
    var ringAreaConst = PI * (R * R - rIn * rIn);

    return {
      R: Math.fround(R),
      rIn: Math.fround(rIn),
      cavityActive: cavityActive,
      thickness: Math.fround(thickness),
      r0ConstVol: Math.fround(r0ConstVol),
      eta: Math.fround(eta),
      jacobian: Math.fround(eta2),
      volFrac: Math.fround(volFrac),
      stretchRatio: stretchRatio != null ? Math.fround(stretchRatio) : null,
      stretchOctaves: Math.fround(stretchOctaves),
      wallRatio: wallRatio != null ? Math.fround(wallRatio) : null,
      ringAreaConst: Math.fround(ringAreaConst),
      halfPowerR: Math.fround(halfPowerR),
      bowTouchesCavity: bowTouchesCavity,
      bowHalfPowerLock: bowHalfPowerLock,
      mods: {
        eta: Math.fround(eta),
        area: Math.fround(eta2),
        vol: Math.fround(volFrac),
        stretch: stretchRatio != null ? Math.fround(stretchRatio) : 1,
        octaves: Math.fround(stretchOctaves)
      },
      modes: {
        outer: modesOuter,
        inner: modesInner,
        shell: modesShell
      },
      syzygy: {
        ratio: stretchRatio != null ? Math.fround(stretchRatio) : null,
        wallRatio: wallRatio != null ? Math.fround(wallRatio) : null,
        nearestP: syz.p,
        nearestQ: syz.q,
        ratioText: syz.ratioText,
        intervalName: syz.intervalName,
        detuneCents: Math.fround(syz.detuneCents),
        locked: syz.locked,
        tripleLock: syz.tripleLock,
        triadText: syz.triadText
      },
      slice: {
        zNorm: Math.fround(zNorm),
        z: Math.fround(sliceZ),
        rhoOut: Math.fround(rhoOut),
        rhoIn: Math.fround(rhoIn),
        areaOut: Math.fround(areaOut),
        areaIn: Math.fround(areaIn),
        areaRing: Math.fround(areaRing),
        ringAreaConst: Math.fround(ringAreaConst),
        inCavitySpan: inCavitySpan
      }
    };
  }

  // Classify radial distance |P| relative to Hollow Sphere (Cavity rIn .. Outer R)
  function zoneOf(dist, state) {
    var R = state.r;
    var rIn = Math.min(state.rIn != null ? state.rIn : 0, R);
    var tol = R * 0.045;
    if (Math.abs(dist - R) <= tol) return 'ON SPHERE';
    if (dist > R + tol) return 'OUTSIDE';
    if (rIn > 0.02 && dist < rIn - tol * 0.5) return 'IN CAVITY';
    return rIn > 0.02 ? 'IN SHELL' : 'INSIDE';
  }

  // Greatest common divisor, least common multiple & primality check
  function gcd(a, b) {
    a = Math.abs(Math.trunc(Number(a) || 0));
    b = Math.abs(Math.trunc(Number(b) || 0));
    while (b !== 0) { var t = b; b = a % b; a = t; }
    return a || 1;
  }

  function lcm(a, b) {
    a = Math.abs(Math.trunc(Number(a) || 0));
    b = Math.abs(Math.trunc(Number(b) || 0));
    if (a === 0 || b === 0) return 0;
    return (a / gcd(a, b)) * b;
  }

  function isPrimeInt(n) {
    n = n | 0;
    if (n < 2) return false;
    if (n % 2 === 0) return n === 2;
    for (var d = 3; d * d <= n; d += 2) {
      if (n % d === 0) return false;
    }
    return true;
  }

  // ---- Stage 1: Sentinel Outer Register (σ), Clef-Identity (2-adic) & Lowest-Common-Structure ----

  function detectRatioAxes(formulas) {
    if (!formulas || typeof formulas !== 'object') {
      return { useN: true, useM: true, useK: true };
    }
    var joined = String(formulas.x || '') + ' ' + String(formulas.y || '') + ' ' + String(formulas.z || '');
    var useN = /\bn\b/.test(joined);
    var useM = /\bm\b/.test(joined);
    var useK = /\bk\b/.test(joined);
    if (!useN && !useM && !useK) {
      return { useN: true, useM: true, useK: true };
    }
    return { useN: useN, useM: useM, useK: useK };
  }

  // Exact 2-adic Movable C-Clef decomposition: M = M_odd * 2^nu2(M)
  // Plus small prime-limit lattice factors & even-neighbor Clef residual for odd/prime M.
  function clefFactor(val) {
    var M = Math.round(Number(val));
    if (!isFinite(M) || M < 1) {
      return {
        valid: false,
        value: 0,
        oddKernel: 0,
        octave: 0,
        pow2: 1,
        isPowerOfTwo: false,
        isPrime: false,
        primeExponents: {},
        clefLabel: '—',
        evenNeighbor: null
      };
    }

    var odd = M;
    var oct = 0;
    while (odd % 2 === 0) {
      odd = odd / 2;
      oct++;
    }
    var pow2 = Math.pow(2, oct);

    // Compact prime-limit factorization for composite lattice inspection (bounded trial division)
    var primeExp = {};
    if (oct > 0) primeExp['2'] = oct;
    var rem = odd;
    var limit = Math.min(Math.floor(Math.sqrt(rem)), 10000);
    for (var d = 3; d <= limit && rem > 1; d += 2) {
      var cnt = 0;
      while (rem % d === 0) {
        rem = rem / d;
        cnt++;
      }
      if (cnt > 0) {
        primeExp[String(d)] = cnt;
        limit = Math.min(Math.floor(Math.sqrt(rem)), 10000);
      }
    }
    if (rem > 1) {
      primeExp[String(rem)] = (primeExp[String(rem)] || 0) + 1;
    }

    var isPrime = (M <= 1e9) ? isPrimeInt(M) : false;

    // For odd M > 1 (especially primes), find nearest high-clef even neighbor E = odd_E * 2^oct_E
    // Prefer greater even neighbor (M + 1) on ties so M = E - 1 ("uncompleted wavecycle").
    var evenNeighbor = null;
    if (oct === 0 && M > 1) {
      var hi = M + 1, hiOct = 0, hiOdd = hi;
      while (hiOdd % 2 === 0) { hiOdd /= 2; hiOct++; }
      var lo = M - 1, loOct = 0, loOdd = lo;
      while (loOdd > 0 && loOdd % 2 === 0) { loOdd /= 2; loOct++; }
      var pickHi = (hiOct >= loOct);
      var evVal = pickHi ? hi : lo;
      var evOdd = pickHi ? hiOdd : loOdd;
      var evOct = pickHi ? hiOct : loOct;
      var resSign = pickHi ? -1 : 1;
      var baseStr = (evOdd === 1) ? ('2^' + evOct) : (evOdd + '·2^' + evOct);
      evenNeighbor = {
        evenVal: evVal,
        oddKernel: evOdd,
        octave: evOct,
        residual: resSign,
        label: baseStr + (resSign < 0 ? ' − 1' : ' + 1')
      };
    }

    var clefLabel = (odd === 1)
      ? ('1·2^' + oct + ' (C)')
      : (odd + '·2^' + oct);

    return {
      valid: true,
      value: M,
      oddKernel: odd,
      octave: oct,
      pow2: pow2,
      isPowerOfTwo: odd === 1,
      isPrime: isPrime,
      primeExponents: primeExp,
      clefLabel: clefLabel,
      evenNeighbor: evenNeighbor
    };
  }

  // BigInt-safe Pseudo-Mersenne / Solinas Even-Clef decomposition: P = 2^sigma - deficit
  // Connects directly to secp256k1 (2^256 - 2^32 - 977) and Mersenne primes (2^p - 1).
  function pseudoMersenneDecomp(val) {
    var P;
    try {
      P = (typeof val === 'bigint') ? val : BigInt(val);
    } catch (e) {
      return { valid: false };
    }
    if (P < 1n) return { valid: false };
    var bin = P.toString(2);
    var bits = bin.length;
    var lowPow = 1n << BigInt(bits - 1);
    if (P === lowPow) {
      return {
        valid: true,
        value: P.toString(),
        bitLength: bits,
        upperSigma: bits - 1,
        upperDeficit: '0',
        nearestSigma: bits - 1,
        residual: '0',
        isExactPowerOfTwo: true,
        label: '2^' + (bits - 1)
      };
    }
    var highPow = 1n << BigInt(bits);
    var deficit = highPow - P;
    var excess = P - lowPow;
    var useHigh = deficit <= excess;
    var nearSigma = useHigh ? bits : (bits - 1);
    var residualStr = useHigh ? ('-' + deficit.toString()) : ('+' + excess.toString());
    var label = useHigh
      ? ('2^' + bits + ' − ' + deficit.toString())
      : ('2^' + (bits - 1) + ' + ' + excess.toString());
    return {
      valid: true,
      value: P.toString(),
      bitLength: bits,
      upperSigma: bits,
      upperDeficit: deficit.toString(),
      nearestSigma: nearSigma,
      residual: residualStr,
      isExactPowerOfTwo: false,
      label: label
    };
  }

  // Projective gcd-reduction ("Lowest-Common-Structure") + lcm Round closure + Observer Horizon
  function lowestCommonStructure(n, m, k, opts) {
    opts = opts || {};
    var roundM = clamp(Math.round(opts.roundM || 0), 0, 16);
    var samples = Math.max(64, Math.round(opts.samples || 3200));
    var useN = opts.useN !== false;
    var useM = opts.useM !== false;
    var useK = (k != null) ? (opts.useK !== false) : false;

    var nEff = Math.max(1, Math.round(n != null ? n : 1));
    var mBase = Math.max(1, Math.round(m != null ? m : 1));
    var mEff = mBase * Math.pow(2, roundM);
    var kEff = Math.max(1, Math.round(k != null ? k : 1));

    var active = [];
    if (useN) active.push(nEff);
    if (useM) active.push(mEff);
    if (useK) active.push(kEff);
    if (active.length === 0) active = [nEff, mEff];

    var g = active[0];
    for (var i = 1; i < active.length; i++) {
      g = gcd(g, active[i]);
    }
    if (active.length === 1) g = 1;

    var nPrim = useN ? Math.round(nEff / g) : nEff;
    var mPrim = useM ? Math.round(mEff / g) : mEff;
    var kPrim = useK ? Math.round(kEff / g) : kEff;

    var closure = active[0];
    for (var j = 1; j < active.length; j++) {
      closure = lcm(closure, active[j]);
    }
    var primActive = [];
    if (useN) primActive.push(nPrim);
    if (useM) primActive.push(mPrim);
    if (useK) primActive.push(kPrim);
    if (primActive.length === 0) primActive = [nPrim, mPrim];
    var primClosure = primActive[0];
    for (var p = 1; p < primActive.length; p++) {
      primClosure = lcm(primClosure, primActive[p]);
    }

    var maxEff = Math.max.apply(null, active);
    var maxPrim = Math.max.apply(null, primActive);
    var maxObservableCycles = Math.floor(samples / 2);
    var smoothBudget = Math.floor(samples / 32);

    var clefM = clefFactor(mEff);
    var clefShared = clefFactor(g);

    var rawParts = [];
    var primParts = [];
    if (useN) { rawParts.push(String(nEff)); primParts.push(String(nPrim)); }
    if (useM) { rawParts.push(String(mEff)); primParts.push(String(mPrim)); }
    if (useK) { rawParts.push(String(kEff)); primParts.push(String(kPrim)); }

    return {
      nEff: nEff,
      mBase: mBase,
      mEff: mEff,
      kEff: kEff,
      roundM: roundM,
      useN: useN,
      useM: useM,
      useK: useK,
      gcd: g,
      sharedClefOctave: clefShared.octave,
      sharedOddKernel: clefShared.oddKernel,
      nPrim: nPrim,
      mPrim: mPrim,
      kPrim: kPrim,
      roundClosure: closure,
      primClosure: primClosure,
      computeSavingRatio: g,
      rawLabel: rawParts.join(':'),
      reducedLabel: primParts.join(':'),
      clefM: clefM,
      maxEffective: maxEff,
      maxPrimitive: maxPrim,
      maxObservableCycles: maxObservableCycles,
      smoothBudget: smoothBudget,
      exceedsSmoothHorizon: maxEff > smoothBudget,
      exceedsNyquist: maxEff > maxObservableCycles
    };
  }

  // Schmitt-Trigger Clef-Change Hysteresis (Session 1 §6.2):
  // Expands sigma -> sigma+1 above rHi (1.00), compacts sigma -> sigma-1 only below rLo (0.42).
  // Exact 2^(+-1) scaling shifts only the float32 exponent (0-bit mantissa drift).
  function sentinelHysteresisStep(normRadius, sigma, cfg) {
    cfg = cfg || {};
    var rHi = cfg.rHi != null ? cfg.rHi : 1.0;
    var rLo = cfg.rLo != null ? cfg.rLo : 0.42;
    var minOct = cfg.minOct != null ? cfg.minOct : -24;
    var maxOct = cfg.maxOct != null ? cfg.maxOct : 64;
    var curSig = clamp(Math.round(sigma || 0), minOct, maxOct);
    var rVal = Number(normRadius);
    if (!isFinite(rVal) || rVal < 0) rVal = 0;

    if (rVal > rHi && curSig < maxOct) {
      return {
        nextSigma: curSig + 1,
        action: 'clef_up',
        scaledRadius: Math.fround(rVal * 0.5),
        deadband: false,
        rLo: rLo,
        rHi: rHi
      };
    }
    if (rVal > 0 && rVal < rLo && curSig > minOct) {
      return {
        nextSigma: curSig - 1,
        action: 'clef_down',
        scaledRadius: Math.fround(rVal * 2.0),
        deadband: false,
        rLo: rLo,
        rHi: rHi
      };
    }
    return {
      nextSigma: curSig,
      action: 'hold',
      scaledRadius: Math.fround(rVal),
      deadband: true,
      rLo: rLo,
      rHi: rHi
    };
  }

  // Unified Unseen Sentinel Outer Register (σ) + Scale-Frequency Duality + Edge-to-Infinity Telemetry
  function sentinelRegister(state, opts) {
    state = state || {};
    opts = opts || {};
    var samples = Math.max(64, Math.round(opts.samples || 3200));
    var sigma = clamp(Math.round(state.sentinelOctave || 0), -24, 64);
    var Runit = Math.fround(Math.max(0.05, state.r != null ? state.r : 1));
    var rInUnit = Math.fround(clamp(state.rIn != null ? state.rIn : 0, 0, Runit));
    var scalePow2 = Math.pow(2, sigma);
    var Rsent = Runit * scalePow2;
    var rInSent = rInUnit * scalePow2;
    var RsentLog2 = Math.fround((Math.log(Runit) / Math.LN2) + sigma);
    var eta = Math.fround(rInUnit / Runit);
    var compaction = Math.pow(2, -sigma);
    var pitchOctaveShift = -sigma;
    var pitchMultiplier = Math.pow(2, -sigma);

    var sh = shellMetrics({ r: Runit, rIn: rInUnit });
    var volShellLog2 = sh.volShell > 0
      ? Math.fround((Math.log(sh.volShell) / Math.LN2) + 3 * sigma)
      : -Infinity;

    // Verify IEEE-754 float32 mantissa invariance across dyadic Clef jump
    var rScaledF32 = Math.fround(Rsent);
    var mantissaPreserved = Number.isFinite(rScaledF32) && rScaledF32 > 0
      ? (bitInspect(Runit).mantBits === bitInspect(rScaledF32).mantBits)
      : true;

    var roundM = clamp(Math.round(state.clefRoundM || 0), 0, 12);
    var activeAx = detectRatioAxes(state.formulas);
    var lcs = lowestCommonStructure(state.n, state.m, state.k, {
      roundM: roundM,
      useN: activeAx.useN,
      useM: activeAx.useM,
      useK: activeAx.useK,
      samples: samples
    });
    var orderNClef = clefFactor(Math.round(state.orderN != null ? state.orderN : 19));

    var freqCycles = Math.abs(state.f != null ? state.f : 1);
    var effCycles = Math.max(freqCycles, lcs.maxEffective);
    var redCycles = state.lcsReduce ? Math.max(freqCycles, lcs.maxPrimitive) : effCycles;
    var maxObs = Math.floor(samples / 2);
    var smoothBudget = Math.floor(samples / 32);
    var horizonState = redCycles > maxObs
      ? 'beyond_nyquist'
      : (redCycles > smoothBudget ? 'dense' : 'clear');

    var scaleTag = (sigma === 0)
      ? '1×'
      : ('2^' + (sigma > 0 ? '+' + sigma : String(sigma)));

    return {
      sigma: sigma,
      scalePow2: scalePow2,
      scaleTag: scaleTag,
      Runit: Runit,
      rInUnit: rInUnit,
      Rsent: Rsent,
      rInSent: rInSent,
      RsentLog2: RsentLog2,
      eta: eta,
      compaction: compaction,
      pitchOctaveShift: pitchOctaveShift,
      pitchMultiplier: pitchMultiplier,
      volShellLog2: volShellLog2,
      mantissaPreserved: mantissaPreserved,
      roundM: roundM,
      lcsReduce: !!state.lcsReduce,
      lcs: lcs,
      orderNClef: orderNClef,
      horizon: {
        samples: samples,
        maxObservableCycles: maxObs,
        smoothBudget: smoothBudget,
        effectiveCycles: effCycles,
        renderedCycles: redCycles,
        ratio: Math.fround(redCycles / maxObs),
        state: horizonState
      }
    };
  }

  // ---- The Vessel Calculus (docs/VESSEL-CALCULUS.md) ----
  // Pure single-source derivations rooted in V(R, r) = (4/3)*pi*(R^3 - r^3):
  //   1. Spatial Derivative Ladder V^(0..4) & unit-time complex-frequency law dP/P = dV/V + i*dTheta
  //   2. Hypergeometric constant-volume series & exact 3rd-order cubic perturbation
  //   3. Telescoping multitudes (N+1)V, base-8 Sentinel shell decomposition & Cuban/Taxicab locks
  //   4. RX 11 Time-Zoom vector with exact BigInt dyadic modular entry phase
  //   5. Parallel Perspective Bus (P / -P / Conj / -Conj / E+ / E- / ~P) with bus-null pole guard

  var UNIT_SPHERE_V0 = (4 / 3) * PI;

  function log2BigInt(n) {
    if (typeof n !== 'bigint' || n <= 0n) return -Infinity;
    var bl = n.toString(2).length;
    if (bl <= 53) return Math.log(Number(n)) / Math.LN2;
    var top = Number(n >> BigInt(bl - 53));
    return (Math.log(top) / Math.LN2) + (bl - 53);
  }

  function vesselCalculus(state, opts) {
    state = state || {};
    opts = opts || {};
    var R = Math.max(0, Number(state.r != null ? state.r : 1));
    var rInRaw = Math.max(0, Number(state.rIn != null ? state.rIn : 0));
    var inverted = rInRaw > R;
    var rIn = rInRaw;
    var dR = Number(opts.dR || 0);
    var dr = Number(opts.dr || 0);
    var theta = Number(opts.theta != null ? opts.theta : (state.phaseRad || 0));
    var dTheta = Number(opts.dTheta || 0);
    var epsBoundary = opts.epsBoundary != null ? opts.epsBoundary : 1e-6;

    var vUnit = R * R * R - rIn * rIn * rIn;
    var V = UNIT_SPHERE_V0 * vUnit;
    var eta = R > 0 ? (rIn / R) : 0;
    var eta2 = eta * eta;
    var volFrac = 1 - eta * eta * eta;
    var thickness = R - rIn;

    // 1st spatial derivatives: dV/dR = 4*pi*R^2, dV/dr = -4*pi*r^2
    var d1R = 4 * PI * R * R;
    var d1r = -4 * PI * rIn * rIn;
    var archimedesRing = (d1R + d1r) * 0.25; // exact pi*(R^2 - r^2)

    // 2nd spatial derivatives: d2V/dR2 = 8*pi*R, d2V/dr2 = -8*pi*r
    var d2R = 8 * PI * R;
    var d2r = -8 * PI * rIn;
    var wallFromD2 = (d2R + d2r) / (8 * PI);
    var alpha = rIn > epsBoundary ? (-d2R / d2r) : Infinity;

    // 3rd & 4th spatial derivatives: exact +-8*pi antipodal null, exact 0 closure
    var d3R = 8 * PI;
    var d3r = -8 * PI;

    // Boundary classification (Edge Case 1: eta -> 0+ solid ball, eta -> 1- thin shell)
    var boundaryState = 'normal';
    if (R <= epsBoundary) {
      boundaryState = 'degenerate_R0';
    } else if (inverted) {
      boundaryState = 'inverted_polarity';
    } else if (eta <= epsBoundary) {
      boundaryState = 'solid_ball';
    } else if (Math.abs(volFrac) <= epsBoundary || Math.abs(thickness) <= epsBoundary) {
      boundaryState = 'thin_shell_sentinel';
    }

    // Raw unit-time volume derivative dV/dt = 4*pi*(R^2*dR - r^2*dr) is ALWAYS finite!
    var dV = d1R * dR + d1r * dr;
    var dEta = R > epsBoundary ? ((dr - eta * dR) / R) : 0;
    var scaleRate = R > epsBoundary ? (3 * (dR / R)) : 0;
    var sigmaRate = scaleRate / (3 * Math.LN2);

    var sensitivity, shapeRate, dVOverV, tuningOctVel;
    if (boundaryState === 'solid_ball') {
      sensitivity = 0;
      shapeRate = 0;
      dVOverV = scaleRate;
      tuningOctVel = 0;
    } else if (boundaryState === 'thin_shell_sentinel' || Math.abs(V) <= 1e-12) {
      sensitivity = Infinity;
      shapeRate = dEta === 0 ? 0 : (dEta > 0 ? -Infinity : Infinity);
      dVOverV = dV === 0 ? 0 : (dV > 0 ? Infinity : -Infinity);
      tuningOctVel = -dEta / (eta * Math.LN2);
    } else {
      sensitivity = (3 * eta2) / volFrac;
      shapeRate = -sensitivity * dEta;
      dVOverV = scaleRate + shapeRate;
      tuningOctVel = -dEta / (eta * Math.LN2);
    }

    var isLockedV = Math.abs(dV) <= 1e-9 || (Number.isFinite(dVOverV) && Math.abs(dVOverV) <= 1e-7);
    var triadOuter = R > epsBoundary ? (8 * PI) / d2R : Infinity;
    var triadInner = rIn > epsBoundary ? (8 * PI) / (-d2r) : Infinity;
    var triadWall = Math.abs(thickness) > epsBoundary ? (8 * PI) / (d2R + d2r) : Infinity;

    return {
      R: R,
      rIn: rIn,
      eta: eta,
      alpha: alpha,
      thickness: thickness,
      volFrac: volFrac,
      vUnit: vUnit,
      V: V,
      boundaryState: boundaryState,
      invertedPolarity: inverted,
      d1: {
        dR: d1R,
        dr: d1r,
        jacobian: eta2,
        archimedesRing: archimedesRing
      },
      d2: {
        dR2: d2R,
        dr2: d2r,
        mixed: 0,
        wallDelta: wallFromD2,
        ratioAlpha: alpha,
        triad: {
          outer: triadOuter,
          inner: triadInner,
          wall: triadWall
        }
      },
      d3: {
        dR3: d3R,
        dr3: d3r,
        antipodalSum: d3R + d3r
      },
      d4: 0,
      dynamics: {
        dR: dR,
        dr: dr,
        dEta: dEta,
        dV: dV,
        scaleRate: scaleRate,
        sigmaRate: sigmaRate,
        sensitivity: sensitivity,
        shapeRate: shapeRate,
        dVOverV: dVOverV,
        tuningOctVel: tuningOctVel,
        isLockedV: isLockedV,
        theta: theta,
        dTheta: dTheta,
        complexFreq: { re: dVOverV, im: dTheta },
        dVOverVSentinel: Number.isFinite(dVOverV) ? null : bitInspect(dVOverV).hex
      }
    };
  }

  // Exact 3rd-order Taylor perturbation around (R0, r0) — zero truncation remainder!
  function vesselPerturbation(R0, r0, dR, dr) {
    var o1 = 4 * PI * (R0 * R0 * dR - r0 * r0 * dr);
    var o2 = 4 * PI * (R0 * dR * dR - r0 * dr * dr);
    var o3 = UNIT_SPHERE_V0 * (dR * dR * dR - dr * dr * dr);
    var total = o1 + o2 + o3;
    var exact = UNIT_SPHERE_V0 * (Math.pow(R0 + dR, 3) - Math.pow(r0 + dr, 3)) -
                UNIT_SPHERE_V0 * (R0 * R0 * R0 - r0 * r0 * r0);
    return {
      order1: o1,
      order2: o2,
      order3: o3,
      total: total,
      exact: exact,
      residual: Math.abs(total - exact)
    };
  }

  // Hypergeometric constant-volume series: R(eta) = R0 * (1 - eta^3)^(-1/3) = R0 * sum (1/3)_k / k! * eta^(3k)
  function hypergeometricLockV(r0, eta, maxK) {
    var K = clamp(Math.round(maxK == null ? 6 : maxK), 0, 32);
    var x = eta * eta * eta;
    var exact = (1 - x) > 0 ? (r0 / cbrtFn(1 - x)) : Infinity;
    var coeff = 1;
    var xPow = 1;
    var sum = 0;
    var terms = [];
    for (var k = 0; k <= K; k++) {
      var term = r0 * coeff * xPow;
      sum += term;
      terms.push({
        k: k,
        coeff: coeff,
        term: term,
        partialSum: sum,
        relError: Number.isFinite(exact) && exact > 0 ? Math.abs(sum - exact) / exact : NaN
      });
      coeff = coeff * ((k + 1 / 3) / (k + 1));
      xPow *= x;
    }
    return { r0: r0, eta: eta, eta3: x, exact: exact, approx: sum, terms: terms };
  }

  // Telescoping concentric equal-volume multitude stack: m * V0 = (4/3)*pi*(R_m^3 - r0^3)
  function multitudeShell(r0, count) {
    var inner = Math.max(0, Number(r0 || 0));
    var m = Math.max(0, Number(count || 0));
    var R = cbrtFn(inner * inner * inner + m);
    var Rnext = cbrtFn(inner * inner * inner + m + 1);
    var deltaNext = Rnext - R;
    var d1Approx = R > 1e-9 ? (1 / (3 * R * R)) : Infinity;
    return {
      r0: inner,
      count: m,
      R: R,
      Rnext: Rnext,
      volume: m * UNIT_SPHERE_V0,
      deltaNext: deltaNext,
      d1InverseApprox: d1Approx
    };
  }

  // BigInt-safe Base-8 (Octal) Sentinel Volume Shell Decomposition:
  // Stepping Sentinel radius by +1 octave scales volume by 2^3 = 8.
  function sentinelOctalDecomp(val) {
    var P;
    try {
      P = (typeof val === 'bigint') ? val : BigInt(val);
    } catch (e) {
      return { valid: false };
    }
    if (P < 1n) return { valid: false };

    var bits = P.toString(2).length;
    var lowPow = 1n << BigInt(bits - 1);
    var isExactPow2 = (P === lowPow);
    var ceilBits = isExactPow2 ? (bits - 1) : bits;
    var outerSigma = Math.floor(ceilBits / 3);
    var outerMultitude = 1 << (ceilBits % 3); // 1, 2, or 4
    var outerVolume = BigInt(outerMultitude) << BigInt(3 * outerSigma);
    var cavityDeficit = outerVolume - P;

    // Unsigned octal shells (d_sigma in 0..7)
    var octalDigits = [];
    var rem = P;
    while (rem > 0n) {
      octalDigits.push(Number(rem & 7n));
      rem >>= 3n;
    }

    // Balanced signed octal shells (d_sigma in -4..+4; negative = nested cavity)
    var signedDigits = [];
    var sRem = P;
    while (sRem > 0n) {
      var d = Number(sRem & 7n);
      sRem >>= 3n;
      if (d > 4) {
        d -= 8;
        sRem += 1n;
      }
      signedDigits.push(d);
    }

    var etaLog2 = cavityDeficit > 0n ? ((log2BigInt(cavityDeficit) - ceilBits) / 3) : -Infinity;
    var etaApprox = cavityDeficit > 0n ? Math.pow(2, etaLog2) : 0;

    return {
      valid: true,
      value: P.toString(),
      bitLength: bits,
      outerSigma: outerSigma,
      outerMultitude: outerMultitude,
      outerVolume: outerVolume.toString(),
      cavityDeficit: cavityDeficit.toString(),
      etaLog2: etaLog2,
      etaApprox: etaApprox,
      octalDigits: octalDigits,
      signedDigits: signedDigits,
      label: outerMultitude + 'V·8^' + outerSigma + (cavityDeficit > 0n ? (' − ' + cavityDeficit.toString() + 'V') : '')
    };
  }

  // Unit-wall integer-cube shell & Cuban prime detector: R^3 - r^3 = (R - r)(R^2 + Rr + r^2)
  // Plus Ramanujan Taxicab 1729 / Lock-V twin shell (728 = 12^3 - 10^3 = 9^3 - 1^3) recognition.
  function cubeLatticeCheck(val) {
    var n = Math.round(Number(val));
    if (!isFinite(n) || n < 1) return { valid: false };
    var disc = 12 * n - 3;
    var s = Math.round(Math.sqrt(disc));
    var isUnitWall = (s * s === disc) && ((s - 3) % 6 === 0) && ((s - 3) >= 6);
    var r = isUnitWall ? ((s - 3) / 6) : null;
    var R = isUnitWall ? (r + 1) : null;
    var prime = (n <= 1e9) ? isPrimeInt(n) : false;
    var taxicabTwins = (n === 1729 || n === 728)
      ? {
          shellA: { R: 1, rIn: 5 / 6, volUnit: 91 / 216 },
          shellB: { R: 3 / 4, rIn: 1 / 12, volUnit: 91 / 216 },
          diffCubes: 728,
          taxicab: 1729
        }
      : null;
    return {
      valid: true,
      value: n,
      isUnitWallShell: isUnitWall,
      isPrime: prime,
      isCubanPrime: isUnitWall && prime,
      R: R,
      r: r,
      formula: isUnitWall ? (R + '^3 − ' + r + '^3 = ' + n) : null,
      taxicabTwins: taxicabTwins
    };
  }

  // RX 11 Time-Zoom Vector: t(tau) = t0 + T*tau with exact BigInt dyadic t0 = t0Num / 2^t0Shift, T = 2^zoomShift.
  // Eliminates catastrophic float32/float64 phase cancellation even for 256-bit primes!
  function modularZoomPhase(MVal, t0NumVal, t0Shift, zoomShift, tau, opts) {
    opts = opts || {};
    var M = (typeof MVal === 'bigint') ? MVal : BigInt(Math.round(Number(MVal || 0)));
    var t0Num = (typeof t0NumVal === 'bigint') ? t0NumVal : BigInt(Math.round(Number(t0NumVal || 0)));
    var shiftT0 = Math.max(0, Math.round(Number(t0Shift || 0)));
    var zShift = Math.round(Number(zoomShift || 0));
    var tauVal = clamp(Number(tau || 0), 0, 1);
    var samples = Math.max(64, Math.round(opts.samples || 3200));
    var maxObs = Math.floor(samples / 2);

    // 1. Exact modular entry phase: frac(M * t0Num / 2^shiftT0) in [0, 1)
    var entryPhase = 0;
    if (shiftT0 > 0) {
      var maskT0 = (1n << BigInt(shiftT0)) - 1n;
      var prod = M * t0Num;
      var remT0 = prod & maskT0;
      if (remT0 < 0n) remT0 += (maskT0 + 1n);
      if (shiftT0 <= 53) {
        entryPhase = Number(remT0) / Math.pow(2, shiftT0);
      } else {
        entryPhase = Number(remT0 >> BigInt(shiftT0 - 53)) / Math.pow(2, 53);
      }
    }

    // 2. Exact cycles visible in viewport: |M| * 2^zShift + strobe fractional deficit
    var absM = M < 0n ? -M : M;
    var mSign = M < 0n ? -1 : 1;
    var cyclesInView = 0;
    var strobeResidualFrac = 0;
    var cyclesLog2 = absM > 0n ? (log2BigInt(absM) + zShift) : -Infinity;

    if (absM > 0n) {
      if (zShift >= 0) {
        cyclesInView = (cyclesLog2 < 1020) ? (Number(absM) * Math.pow(2, zShift)) : Infinity;
      } else {
        var s = -zShift;
        var q = absM >> BigInt(s);
        var maskZ = (1n << BigInt(s)) - 1n;
        var rZ = absM & maskZ;
        var fracZ = (s <= 53)
          ? (Number(rZ) / Math.pow(2, s))
          : (Number(rZ >> BigInt(s - 53)) / Math.pow(2, 53));
        strobeResidualFrac = fracZ;
        var qBits = q > 0n ? q.toString(2).length : 0;
        cyclesInView = qBits < 1000 ? (Number(q) + fracZ) : Infinity;
      }
    }

    var regime = 'meso';
    if (cyclesInView > maxObs) regime = 'macro_beyond_horizon';
    else if (cyclesInView <= 4) regime = 'micro';

    var signedCycles = mSign * cyclesInView;
    var phaseAtTau = Number.isFinite(signedCycles)
      ? frac(entryPhase + signedCycles * tauVal)
      : frac(entryPhase);

    return {
      entryPhase: entryPhase,
      entryPhaseF32: Math.fround(entryPhase),
      cyclesInView: cyclesInView,
      cyclesLog2: cyclesLog2,
      strobeResidualFrac: strobeResidualFrac,
      phaseAtTau: phaseAtTau,
      phaseAtTauF32: Math.fround(phaseAtTau),
      maxObservableCycles: maxObs,
      regime: regime
    };
  }

  // ---- Stage 5H (§5.11): State-Space Coupling Ξ = 2^σ · T, Observer Lock (σ + log₂T = 0)
  //      & Sentinel Radiance / Propagation Potential Φ_rad ----
  // Keeps cavity / fluid / mesh / Order-N geometry invariant while scaling dynamical state
  // across 64 Sentinel octaves (σ) and logarithmic/dyadic Floor Time-Zoom (T).
  function fmtStateSpaceTime(absLog2Sec) {
    if (!isFinite(absLog2Sec)) return '2.00s';
    if (absLog2Sec >= -29 && absLog2Sec <= 10) {
      var sec = Math.pow(2, absLog2Sec);
      if (sec >= 1.0) return sec.toFixed(sec >= 10 ? 1 : 2) + 's';
      if (sec >= 0.001) {
        var ms = sec * 1000;
        return (ms >= 10 ? Math.round(ms) : ms.toFixed(1)) + 'ms';
      }
      if (sec >= 1e-6) {
        var us = sec * 1e6;
        return (us >= 10 ? Math.round(us) : us.toFixed(1)) + 'µs';
      }
      var ns = sec * 1e9;
      return (ns >= 10 ? Math.round(ns) : ns.toFixed(1)) + 'ns';
    }
    var r = Math.round(absLog2Sec);
    return '2^' + (r >= 0 ? ('+' + r) : ('−' + Math.abs(r))) + 's';
  }

  function stateSpaceScale(state, opts) {
    state = state || {};
    opts = opts || {};
    var sigma = clamp(Math.round(Number(state.sentinelOctave || 0)), -24, 64);
    var timeOct = clamp(Math.round(Number(state.floorTimeOct || 0)), -64, 24);
    var refSec = floorZoomSec(0.7295); // exact default 2.00s (1 Bar @ 120 BPM) => 1.0x baseline
    var fineSec = (state.floorZoomLog != null && isFinite(state.floorZoomLog))
      ? floorZoomSec(state.floorZoomLog)
      : refSec;
    var log2Fine = Math.abs(fineSec - refSec) < 1e-4 ? 0 : (Math.log(fineSec / refSec) / Math.LN2);
    var log2T = timeOct + log2Fine;
    var absLog2Sec = timeOct + (Math.log(fineSec) / Math.LN2);
    var log2Xi = sigma + log2T;

    var xi = (log2Xi >= -1000 && log2Xi <= 1000)
      ? Math.pow(2, log2Xi)
      : (log2Xi > 0 ? Infinity : 0);

    var horizonLog2 = opts.horizonLog2 != null ? Number(opts.horizonLog2) : 4.0; // 16x frame-Nyquist threshold
    var floorZoomActive = (timeOct !== 0) || (Math.abs(log2Fine) > 0.025);
    var isIdle = (sigma === 0) && !floorZoomActive;
    var isObserverLocked = Math.abs(log2Xi) <= 0.08;

    var regime = 'locked';
    if (!isObserverLocked) {
      if (log2Xi < -0.08) regime = 'micro';
      else if (log2Xi <= horizonLog2) regime = 'meso';
      else regime = 'horizon';
    }

    // Visual clock rate: exact 2^(sigma + log2T) inside observable range [2^-12 .. 2^horizonLog2],
    // smoothly saturated beyond display Nyquist so orbits convey high-pressure shimmer without chaotic aliasing.
    var clockRate;
    if (isIdle || Math.abs(log2Xi) < 1e-6) {
      clockRate = 1.0;
    } else if (log2Xi <= horizonLog2) {
      clockRate = Math.pow(2, clamp(log2Xi, -12, horizonLog2));
    } else {
      clockRate = Math.pow(2, horizonLog2) * (1 + 0.15 * Math.tanh((log2Xi - horizonLog2) / 8));
    }

    // Sentinel Radiance / Propagation Potential on the cavity surface & Laplace mesh:
    // Exact 1.0 at sigma = 0, monotonic logarithmic growth across +64 octaves, smooth rarefaction below 0.
    var R = Math.max(0.05, Number(state.r != null ? state.r : 1));
    var rIn = clamp(Number(state.rIn != null ? state.rIn : 0), 0, R);
    var eta = R > 0 ? (rIn / R) : 0;
    var radiancePotential;
    if (sigma === 0) {
      radiancePotential = 1.0;
    } else if (sigma > 0) {
      radiancePotential = 1.0 + (Math.log(1 + sigma) / Math.LN2) * 0.22;
    } else {
      radiancePotential = Math.pow(2, Math.max(-12, sigma) * 0.18);
    }
    var radianceFlux = Math.fround(eta * eta * radiancePotential);

    // CFL-safe PDE time-granularity scale for Eikonal Tank & Conductive Laplace Mesh:
    // Exact 1.0 when log2Xi === 0; slows smoothly for micro-zoom inspection; safely capped above 1.
    var pdeStepScale;
    if (Math.abs(log2Xi) < 1e-6) {
      pdeStepScale = 1.0;
    } else if (log2Xi < 0) {
      pdeStepScale = clamp(Math.pow(2, log2Xi * 0.5), 0.16, 1.0);
    } else {
      pdeStepScale = clamp(1.0 + 0.12 * Math.min(log2Xi, 6), 1.0, 1.72);
    }

    // RX 11-style smooth fractal ruler subdivision on the 3D Floor plane (zero geometry drag on cavity)
    var gridFrac = frac(-log2T);
    var gridMajorStep = 0.5 * Math.pow(2, gridFrac);
    var gridMinorAlpha = 0.04 + 0.22 * gridFrac;

    var timeLabel = fmtStateSpaceTime(absLog2Sec);
    var xiLabel;
    if (isObserverLocked && !isIdle) {
      xiLabel = '1.00× ★';
    } else if (Math.abs(log2Xi) <= 8) {
      xiLabel = (xi >= 10 ? xi.toFixed(1) : (xi >= 1 ? xi.toFixed(2) : (xi >= 0.01 ? xi.toFixed(3) : xi.toExponential(1)))) + '×';
    } else {
      var lr = Math.round(log2Xi);
      xiLabel = '2^' + (lr >= 0 ? ('+' + lr) : ('−' + Math.abs(lr)));
    }

    return {
      sigma: sigma,
      timeOct: timeOct,
      fineSec: Math.fround(fineSec),
      log2Fine: Math.fround(log2Fine),
      log2T: Math.fround(log2T),
      absLog2Sec: Math.fround(absLog2Sec),
      log2Xi: Math.fround(log2Xi),
      xi: xi,
      clockRate: Math.fround(clockRate),
      horizonLog2: horizonLog2,
      beyondHorizon: regime === 'horizon',
      regime: regime,
      isIdle: isIdle,
      floorZoomActive: floorZoomActive,
      isObserverLocked: isObserverLocked,
      xiLockActive: !!state.xiLock,
      radiancePotential: Math.fround(radiancePotential),
      radianceFlux: radianceFlux,
      pdeStepScale: Math.fround(pdeStepScale),
      gridFrac: Math.fround(gridFrac),
      gridMajorStep: Math.fround(gridMajorStep),
      gridMinorAlpha: Math.fround(gridMinorAlpha),
      timeLabel: timeLabel,
      xiLabel: xiLabel
    };
  }

  // Parallel Perspective Bus (docs/VESSEL-CALCULUS.md §5):
  // Sums K parallel modulated sends B(t) = sum w_j * O_j(P_j(t)) and exact linear delta dB/dt,
  // separating always-finite raw delta dB from sentinel-guarded normalized rate dB/B across nulls.
  function parallelVesselBus(sends, opts) {
    opts = opts || {};
    var epsNull = opts.epsNull != null ? opts.epsNull : 1e-9;
    var list = Array.isArray(sends) ? sends : [];
    var bx = 0, by = 0, dbx = 0, dby = 0;
    var realSum = 0;
    var allReal = true;
    var perSend = [];

    for (var i = 0; i < list.length; i++) {
      var s = list[i] || {};
      var w = s.weight != null ? Number(s.weight) : 1;
      var R = Math.max(0, Number(s.R != null ? s.R : (s.r != null ? s.r : 1)));
      var rIn = Math.max(0, Number(s.rIn != null ? s.rIn : 0));
      var dR = Number(s.dR || 0);
      var dr = Number(s.dr || 0);
      var theta = Number(s.theta || 0);
      var dTheta = Number(s.dTheta || 0);
      var op = s.op || 'P';

      var V = UNIT_SPHERE_V0 * (R * R * R - rIn * rIn * rIn);
      var dV = 4 * PI * (R * R * dR - rIn * rIn * dr);
      var c = Math.cos(theta);
      var sn = Math.sin(theta);

      // P = V * e^(i*theta), dP/dt = (dV + i*V*dTheta) * e^(i*theta) — always finite even at V = 0!
      var px = V * c;
      var py = V * sn;
      var dpx = dV * c - V * dTheta * sn;
      var dpy = dV * sn + V * dTheta * c;

      // Apply perspective operator O_j in {P, -P, conj, -conj, real (E+), imag (E-)}
      var ox = px, oy = py, dox = dpx, doy = dpy;
      if (op === '-P' || op === 'antipodal') {
        ox = -px; oy = -py; dox = -dpx; doy = -dpy;
      } else if (op === 'conj' || op === 'Pbar') {
        ox = px; oy = -py; dox = dpx; doy = -dpy;
      } else if (op === '-conj') {
        ox = -px; oy = py; dox = -dpx; doy = dpy;
      } else if (op === 'real' || op === 'E+') {
        ox = px; oy = 0; dox = dpx; doy = 0;
      } else if (op === 'imag' || op === 'E-') {
        ox = 0; oy = py; dox = 0; doy = dpy;
      }

      ox *= w; oy *= w; dox *= w; doy *= w;
      bx += ox; by += oy; dbx += dox; dby += doy;
      if (Math.abs(oy) > 1e-12) allReal = false;
      realSum += ox;

      perSend.push({ op: op, weight: w, V: V, dV: dV, re: ox, im: oy, dre: dox, dim: doy });
    }

    var magSq = bx * bx + by * by;
    var mag = Math.sqrt(magSq);
    var isBusNull = mag <= epsNull;
    var thetaBus = isBusNull ? 0 : Math.atan2(by, bx);
    var validity = 'coherent';
    var rateRe, rateIm, sentinelHex = null;

    if (isBusNull) {
      validity = 'null_crossing_pole';
      var dMag = Math.sqrt(dbx * dbx + dby * dby);
      rateRe = dMag > epsNull ? Infinity : 0;
      rateIm = 0;
      sentinelHex = dMag > epsNull ? bitInspect(Infinity).hex : bitInspect(0).hex;
    } else {
      // Complex division dB / B = (dB * conj(B)) / |B|^2
      rateRe = (dbx * bx + dby * by) / magSq;
      rateIm = (dby * bx - dbx * by) / magSq;
    }

    var invertedReal = allReal && (realSum < -epsNull);
    return {
      B: { re: bx, im: by },
      dB: { re: dbx, im: dby },
      Vbus: mag,
      thetaBus: thetaBus,
      dBOverB: { re: rateRe, im: rateIm },
      isBusNull: isBusNull,
      invertedPolarity: invertedReal,
      validity: validity,
      sentinelHex: sentinelHex,
      sends: perSend
    };
  }

  // Exact +1 unit-quantum bridge between Bitwise NOT (~P) and Two's-Complement Null (-P)
  function bitwiseNotNullBridge(val, bits) {
    var width = clamp(Math.round(Number(bits || 4)), 1, 512);
    var mod = 1n << BigInt(width);
    var mask = mod - 1n;
    var P = ((typeof val === 'bigint' ? val : BigInt(val)) % mod + mod) % mod;
    var notP = mask - P;
    var nullP = (mod - P) & mask;
    return {
      width: width,
      P: P.toString(),
      notP: notP.toString(),
      nullP: nullP.toString(),
      sumNot: (P + notP).toString(),
      sumNullMod: ((P + nullP) & mask).toString(),
      deltaNullMinusNotMod: ((nullP - notP + mod) & mask).toString(),
      saturated: (P + notP) === mask,
      exactNull: ((P + nullP) & mask) === 0n,
      unitDelta: ((nullP - notP + mod) & mask) === 1n
    };
  }

  // ---- Stage 2: Unified Guitar-Tuner Readout & Target-Aware Key-Signature Lattices ----

  // Donner-DT-2-style Vessel & Chromatic Tuner rooted in V^(2) ratio alpha = R/r,
  // Sentinel scale-frequency duality (-sigma octaves), and unit-time rate dV/V.
  function tunerReadout(state, playT, opts) {
    state = state || {};
    opts = opts || {};
    var mode = (opts.mode === 'note' || state.tunerMode === 'note') ? 'note' : 'ratio';
    var res = sphereResonance(state, playT || 0);
    var vc = vesselCalculus(state, {
      dR: opts.dR || 0,
      dr: opts.dr || 0,
      dTheta: opts.dTheta || 0
    });

    // 1. Modal Ratio mode (V^(2) ratio alpha = R/r vs CONSONANT_RATIOS)
    var ratioId = res.cavityActive ? res.syzygy.ratioText : '1:0';
    var ratioName = res.cavityActive ? res.syzygy.intervalName : 'Solid';
    var ratioCents = res.cavityActive ? res.syzygy.detuneCents : 0;
    var ratioLocked = !res.cavityActive || !!res.syzygy.locked || !!res.bowHalfPowerLock;
    var ratioNeedle = clamp(ratioCents / 50, -1, 1);
    var ratioSat = Math.abs(ratioCents) > 50;

    // 2. Chromatic Note mode (G2 = 98 Hz anchor at R=1, f=1, phase=0, sigma=0)
    // Computed directly in logarithmic MIDI space so extreme Sentinel octaves (sigma in [-24..+64]) never underflow!
    var R = Math.max(0.05, state.r != null ? state.r : 1);
    var f = Math.max(0.25, state.f != null ? state.f : 1);
    var semiShift = ((state.phaseRad || 0) / PI) * 6;
    var sigma = clamp(Math.round(state.sentinelOctave || 0), -24, 64);
    var baseHzUnit = (98.0 * f / R) * Math.pow(2, semiShift / 12);
    var midiFloat = 69 + 12 * ((Math.log(baseHzUnit / 440) / Math.LN2) - sigma);
    var midi = Math.round(midiFloat);
    var noteCents = Math.round((midiFloat - midi) * 100);
    var pc = ((midi % 12) + 12) % 12;
    var noteOct = Math.floor(midi / 12) - 1;
    var noteName = NOTE_NAMES[pc] + String(noteOct);
    var noteLocked = Math.abs(noteCents) <= 5;
    var noteNeedle = clamp(noteCents / 50, -1, 1);

    // 3. Vessel rate dV/V telemetry & bounded [-1, 1] modulation taps
    var dV = vc.dynamics.dV;
    var dVOverV = vc.dynamics.dVOverV;
    var hasMotion = Math.abs(opts.dR || 0) > 1e-7 || Math.abs(opts.dr || 0) > 1e-7;
    var rateTag = 'eq';
    if (state.lockVolume && vc.dynamics.isLockedV) {
      rateTag = 'V̇=0';
    } else if (!Number.isFinite(dVOverV)) {
      rateTag = dVOverV > 0 ? '+∞' : '−∞';
    } else if (hasMotion || Math.abs(dVOverV) > 1e-3) {
      rateTag = (dVOverV >= 0 ? '+' : '−') + Math.min(99.9, Math.abs(dVOverV)).toFixed(Math.abs(dVOverV) >= 10 ? 1 : 2);
    }

    var detuneSignal = Math.fround(clamp(ratioCents / 50, -1, 1));
    var dVSignal = Number.isFinite(dVOverV)
      ? Math.fround(Math.tanh(dVOverV))
      : Math.fround(dVOverV > 0 ? 1 : -1);

    var isNote = mode === 'note';
    var activeCents = isNote ? noteCents : ratioCents;
    return {
      mode: mode,
      identity: isNote ? noteName : ratioId,
      subLabel: isNote ? ('σ=' + (sigma >= 0 ? '+' : '−') + Math.abs(sigma)) : ratioName,
      cents: Math.fround(activeCents),
      needleNorm: Math.fround(isNote ? noteNeedle : ratioNeedle),
      saturated: isNote ? false : ratioSat,
      satDir: isNote ? 0 : (ratioSat ? (ratioCents > 0 ? 1 : -1) : 0),
      locked: isNote ? noteLocked : ratioLocked,
      ratio: {
        identity: ratioId,
        name: ratioName,
        cents: Math.fround(ratioCents),
        needleNorm: Math.fround(ratioNeedle),
        saturated: ratioSat,
        locked: ratioLocked
      },
      note: {
        identity: noteName,
        midi: midi,
        octave: noteOct,
        cents: noteCents,
        needleNorm: Math.fround(noteNeedle),
        locked: noteLocked,
        sigma: sigma
      },
      vessel: {
        V: Math.fround(vc.V),
        dV: Math.fround(dV),
        dVOverV: Number.isFinite(dVOverV) ? Math.fround(dVOverV) : dVOverV,
        isLockedV: vc.dynamics.isLockedV,
        lockVolume: !!state.lockVolume,
        rateTag: rateTag,
        boundaryState: vc.boundaryState
      },
      detuneSignal: detuneSignal,
      dVSignal: dVSignal
    };
  }

  function nearestInLattice(val, list) {
    if (!list || !list.length) return val;
    var best = list[0];
    var bestDist = Math.abs(val - best);
    for (var i = 1; i < list.length; i++) {
      var d = Math.abs(val - list[i]);
      if (d < bestDist) {
        best = list[i];
        bestDist = d;
      }
    }
    return best;
  }

  function isFiveLimitSmooth(n) {
    var x = Math.round(n);
    if (x < 1) return false;
    while (x % 2 === 0) x /= 2;
    while (x % 3 === 0) x /= 3;
    while (x % 5 === 0) x /= 5;
    return x === 1;
  }

  // Build deterministic target-aware Key-Signature lattice for Prime Key, Divisor Lattice, and Just / Modal
  function keySignatureLattice(op, targetKey, meta, state) {
    meta = meta || { min: 1, max: 8, isInt: true };
    state = state || {};
    var lo = meta.min;
    var hi = meta.max;
    var R = Math.max(0.2, state.r != null ? state.r : 1);
    var rIn = Math.max(0, state.rIn != null ? state.rIn : 0.45);
    var out = [];

    if (op === 'qPrime') {
      if (meta.isInt) {
        for (var p = Math.max(2, Math.ceil(lo)); p <= Math.floor(hi); p++) {
          if (isPrimeInt(p)) out.push(p);
        }
        return out.length ? out : [Math.round(lo)];
      }
      if (targetKey === 'f') return [0.5, 1, 2, 3, 5, 7];
      if (targetKey === 'phaseDeg') return [-150, -90, -60, -30, 0, 30, 60, 90, 150];
      if (targetKey === 'rIn') {
        var rp = [R / 7, R / 5, R / 3, R / 2, (2 * R) / 3, (3 * R) / 5, (5 * R) / 7];
        return rp.filter(function (v) { return v >= lo && v <= hi; }).sort(function (a, b) { return a - b; });
      }
      return [lo, lo + (hi - lo) * 0.25, lo + (hi - lo) * 0.5, lo + (hi - lo) * 0.75, hi];
    }

    if (op === 'qDivisor') {
      if (targetKey === 'orderN') {
        // 5-limit highly composite Tonnetz orders (divisors of 60 & 48 in [5..64])
        var tonnetz = [5, 6, 8, 10, 12, 15, 16, 20, 24, 30, 48, 60];
        return tonnetz.filter(function (v) { return v >= lo && v <= hi; });
      }
      if (meta.isInt) {
        var refN = Math.max(2, Math.round(state.orderN || 19));
        var divs = [];
        for (var d = Math.max(1, Math.ceil(lo)); d <= Math.floor(hi); d++) {
          if (refN % d === 0) divs.push(d);
        }
        if (divs.length >= 2) return divs;
        // Fallback to highly composite 60 when active Order N is prime
        var divs60 = [];
        for (var d2 = Math.max(1, Math.ceil(lo)); d2 <= Math.floor(hi); d2++) {
          if (60 % d2 === 0) divs60.push(d2);
        }
        return divs60.length ? divs60 : [1, 2, 3, 4, 6];
      }
      if (targetKey === 'rIn') {
        var ds = [12, 10, 8, 6, 5, 4, 3, 2];
        for (var di = 0; di < ds.length; di++) {
          var rv = R / ds[di];
          if (rv >= lo && rv <= hi) out.push(rv);
        }
        return out.length ? out : [0, R * 0.5];
      }
      if (targetKey === 'phaseDeg') {
        var stepN = clamp(Math.round(state.orderN || 12), 4, 24);
        var stepDeg = 360 / stepN;
        for (var k = -Math.floor(180 / stepDeg); k <= Math.floor(180 / stepDeg); k++) {
          out.push(clamp(k * stepDeg, -180, 180));
        }
        return out;
      }
      if (targetKey === 'f') return [0.5, 1, 1.5, 2, 3, 4, 6];
      return [lo, (lo + hi) * 0.5, hi];
    }

    if (op === 'qJust') {
      if (targetKey === 'rIn') {
        // Exact CONSONANT_RATIOS locks: r = R * (q / p) so Tuner needle snaps dead-center 0¢!
        for (var ci = 0; ci < CONSONANT_RATIOS.length; ci++) {
          var cr = CONSONANT_RATIOS[ci];
          if (cr.p <= cr.q) continue;
          var rCand = R * (cr.q / cr.p);
          if (rCand >= lo && rCand <= Math.min(hi, R)) out.push(rCand);
        }
        out.sort(function (a, b) { return a - b; });
        return out.length ? out : [0, R * 0.5];
      }
      if (targetKey === 'r') {
        var baseR = rIn > 0.05 ? rIn : 0.5;
        for (var cj = 0; cj < CONSONANT_RATIOS.length; cj++) {
          var cr2 = CONSONANT_RATIOS[cj];
          var candR = baseR * (cr2.p / cr2.q);
          if (candR >= lo && candR <= hi) out.push(candR);
        }
        out.sort(function (a, b) { return a - b; });
        return out.length ? out : [0.5, 1.0, 1.5, 2.0];
      }
      if (targetKey === 'phaseDeg') {
        // Pentatonic / 5-limit key on Z_12 circle (C, D, E, G, A -> 0, 60, 120, -150, -90, ...)
        return [-180, -120, -90, -30, 0, 60, 90, 150, 180];
      }
      if (targetKey === 'f') {
        return [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8];
      }
      if (meta.isInt) {
        for (var j = Math.max(1, Math.ceil(lo)); j <= Math.floor(hi); j++) {
          if (isFiveLimitSmooth(j)) out.push(j);
        }
        return out.length ? out : [Math.round(lo)];
      }
      return [lo, lo + (hi - lo) / 3, lo + (hi - lo) * 0.5, lo + (hi - lo) * (2 / 3), hi];
    }

    return null;
  }

  function snapToKeySignature(op, targetKey, candVal, meta, state) {
    var lattice = keySignatureLattice(op, targetKey, meta, state);
    if (!lattice || !lattice.length) return candVal;
    return nearestInLattice(candVal, lattice);
  }

  // ---- Stage 3: Clockwork Multi-Cavity Coupling, Diatonic Mirror & Pollard-ρ Helical Turbine ----

  // Diatonic modes under Conjugate Twin (P̄ / Negative Harmony) involution (docs/VESSEL-CALCULUS.md §5.5)
  var DIATONIC_MODES = {
    ionian:     { name: 'Ionian',     steps: [2, 2, 1, 2, 2, 2, 1], conjugate: 'phrygian',   palindrome: false },
    dorian:     { name: 'Dorian',     steps: [2, 1, 2, 2, 2, 1, 2], conjugate: 'dorian',     palindrome: true  },
    phrygian:   { name: 'Phrygian',   steps: [1, 2, 2, 2, 1, 2, 2], conjugate: 'ionian',     palindrome: false },
    lydian:     { name: 'Lydian',     steps: [2, 2, 2, 1, 2, 2, 1], conjugate: 'locrian',    palindrome: false },
    mixolydian: { name: 'Mixolydian', steps: [2, 2, 1, 2, 2, 1, 2], conjugate: 'aeolian',    palindrome: false },
    aeolian:    { name: 'Aeolian',    steps: [2, 1, 2, 2, 1, 2, 2], conjugate: 'mixolydian', palindrome: false },
    locrian:    { name: 'Locrian',    steps: [1, 2, 2, 1, 2, 2, 2], conjugate: 'lydian',     palindrome: false }
  };

  function diatonicModeConjugate(modeKey) {
    var k = String(modeKey || 'dorian').toLowerCase();
    var m = DIATONIC_MODES[k];
    if (!m) return null;
    var rev = m.steps.slice().reverse();
    return {
      mode: k,
      name: m.name,
      steps: m.steps.slice(),
      reversedSteps: rev,
      conjugateMode: m.conjugate,
      conjugateName: DIATONIC_MODES[m.conjugate].name,
      isPalindrome: m.palindrome
    };
  }

  function twinModeToBusOp(twinMode) {
    if (twinMode === 'antipodal') return '-P';
    if (twinMode === 'conjugate') return 'conj';
    return 'P';
  }

  // Clockwork Multi-Cavity Coupling across active ChimeRack slots (A..H):
  //   - Shared LCS gcd / CRT lcm combination-lock closure across cavity Order N values
  //   - Adler injection phase-locking (dphi/dt = dw - K*sin(phi)) -> GEAR LOCK vs PHASE SLIP
  //   - Parallel Master Bus summation via Engine.parallelVesselBus + Harmonic Osmosis coherence
  function clockworkCoupling(chimes, playT, opts) {
    opts = opts || {};
    var list = Array.isArray(chimes) ? chimes : [];
    var t = Number(playT || 0);
    var couplingK = opts.couplingK != null ? Math.max(0.01, Number(opts.couplingK)) : 18.0; // cents Arnold-tongue capture half-width

    if (!list.length) {
      return {
        count: 0,
        orderGcd: 1,
        orderLcm: 1,
        lockedCount: 0,
        gearedPairs: 0,
        coherence: 1,
        regime: 'osmosis',
        bus: parallelVesselBus([]),
        cavities: []
      };
    }

    var refIdx = (opts.refIndex != null && list[opts.refIndex]) ? opts.refIndex : 0;
    var ref = list[refIdx];
    var refR = Math.max(0.05, Number(ref.r != null ? ref.r : 1));
    var refF = Math.max(0.1, Number(ref.f != null ? ref.f : 1));
    var refOmega = refF / refR;

    var orders = [];
    var sends = [];
    var sumVolMag = 0;
    var cavities = [];
    var lockedCount = 0;

    for (var i = 0; i < list.length; i++) {
      var ch = list[i] || {};
      var R = Math.max(0.05, Number(ch.r != null ? ch.r : 1));
      var rIn = clamp(Number(ch.rIn != null ? ch.rIn : 0), 0, R);
      var f = Math.max(0.1, Number(ch.f != null ? ch.f : 1));
      var ordN = Math.max(2, Math.round(Number(ch.orderN != null ? ch.orderN : 16)));
      var ph = Number(ch.phaseRad != null ? ch.phaseRad : (((ch.ph || 0) * PI) / 180));
      var tw = ch.twinMode || ch.tw || 'both';
      var busOp = twinModeToBusOp(tw);

      orders.push(ordN);

      // Relative frequency ratio vs reference cavity (octave-folded into [1, 2) for harmonic gear check)
      var omega = f / R;
      var rawRatio = omega / Math.max(1e-6, refOmega);
      var folded = rawRatio;
      while (folded >= 2.0) folded *= 0.5;
      while (folded < 1.0) folded *= 2.0;
      var nearest = nearestHarmonicRatio(folded);
      var detuneCents = (i === refIdx) ? 0 : nearest.detuneCents;

      // Adler's Equation (Arnold Tongue): |dw| <= K => gear tooth clicks into lock (dphi/dt = 0)
      var absCents = Math.abs(detuneCents);
      var gearLocked = (i === refIdx) || (absCents <= couplingK);
      if (gearLocked) lockedCount++;
      var slipRate = gearLocked ? 0 : Math.sqrt(Math.max(0, absCents * absCents - couplingK * couplingK));
      var osmosis = clamp(Math.exp(-Math.pow(absCents / Math.max(1, couplingK * 2), 2)), 0, 1);

      var V = UNIT_SPHERE_V0 * (R * R * R - rIn * rIn * rIn);
      sumVolMag += Math.abs(V);

      var theta = TAU * f * t + ph;
      sends.push({
        R: R,
        rIn: rIn,
        dR: Number(ch.dR || 0),
        dr: Number(ch.dr || 0),
        theta: theta,
        dTheta: TAU * f,
        weight: 1,
        op: busOp
      });

      cavities.push({
        key: ch.key || String.fromCharCode(65 + i),
        orderN: ordN,
        busOp: busOp,
        twinMode: tw,
        V: Math.fround(V),
        ratioText: (i === refIdx) ? '1:1' : nearest.ratioText,
        detuneCents: Math.fround(detuneCents),
        gearLocked: gearLocked,
        state: gearLocked ? 'gear_lock' : 'phase_slip',
        slipRate: Math.fround(slipRate),
        osmosis: Math.fround(osmosis)
      });
    }

    var orderGcd = orders[0];
    var orderLcm = orders[0];
    for (var j = 1; j < orders.length; j++) {
      orderGcd = gcd(orderGcd, orders[j]);
      orderLcm = lcm(orderLcm, orders[j]);
    }
    var gearedPairs = 0;
    for (var a = 0; a < orders.length; a++) {
      for (var b = a + 1; b < orders.length; b++) {
        if (gcd(orders[a], orders[b]) > 1) gearedPairs++;
      }
    }

    var bus = parallelVesselBus(sends);
    var coherence = sumVolMag > 1e-9 ? clamp(bus.Vbus / sumVolMag, 0, 1) : 1;
    var regime = bus.isBusNull
      ? 'bus_null'
      : (coherence >= 0.72 && lockedCount === list.length ? 'osmosis' : (coherence < 0.35 ? 'wavefold' : 'coupled'));

    return {
      count: list.length,
      orderGcd: orderGcd,
      orderLcm: orderLcm,
      lockedCount: lockedCount,
      gearedPairs: gearedPairs,
      coherence: Math.fround(coherence),
      sumVolMag: Math.fround(sumVolMag),
      regime: regime,
      bus: bus,
      cavities: cavities
    };
  }

  // 1x/2x Pollard-rho Cycle-Lock Detector & Helical Turbine Rotation on Auto z(t):
  //   - Continuous tortoise (1x) vs hare (2x): sin(4*pi*t) === sin(2*pi*t) locks at 0, 1/6, 1/2, 5/6 (60° hexagonal poles!)
  //   - Discrete Order-N ring: tortoise step x_1 vs hare step x_2 detects cycle collisions & composite factors gcd(|x2-x1|, N) > 1
  function pollardRhoSlice(state, playT) {
    state = state || {};
    var t = frac(Number(playT || 0));
    var N = clamp(Math.round(state.orderN != null ? state.orderN : 19), 3, 96);
    var R = Math.max(0.05, Number(state.r != null ? state.r : 1));
    var rIn = clamp(Number(state.rIn != null ? state.rIn : 0), 0, R);
    var alpha = rIn > 0.005 ? (R / rIn) : 1;

    var zTortoise = Math.sin(TAU * t);
    var zHare = Math.sin(TAU * 2 * t);
    var continuousGap = Math.abs(zHare - zTortoise);
    var continuousLock = continuousGap <= 0.085;

    var step1 = Math.floor(t * N) % N;
    var step2 = Math.floor(((t * 2) % 1) * N) % N;
    var diffStep = Math.abs(step2 - step1);
    var discreteCollision = (diffStep === 0);
    var factorHit = (diffStep > 0 && diffStep < N) ? gcd(diffStep, N) : 1;
    var hasCompositeFactor = factorHit > 1 && factorHit < N;

    // Helical turbine twist angle (rotates smoothly with axial scan z(t) and playhead t)
    var zActive = (state.archimedesAuto !== false)
      ? zTortoise
      : clamp(Number(state.archimedesZNorm || 0), -1, 1);
    var twistTurns = clamp(alpha * 0.5, 0.5, 4.0);
    var helixAngleRad = TAU * (t + 0.5 * twistTurns * zActive);

    return {
      t: Math.fround(t),
      N: N,
      zTortoise: Math.fround(zTortoise),
      zHare: Math.fround(zHare),
      continuousGap: Math.fround(continuousGap),
      continuousLock: continuousLock,
      stepTortoise: step1,
      stepHare: step2,
      discreteCollision: discreteCollision,
      factorHit: factorHit,
      hasCompositeFactor: hasCompositeFactor,
      locked: continuousLock || discreteCollision,
      helixAngleRad: Math.fround(helixAngleRad)
    };
  }

  // ---- Stage 4: 2D Slice Dimensional Descent, Cross-Chime Differential & Viscoelastic Eikonal Tank ----

  // Exact 2D Annular Slice Seed A(R, r) = pi*(R^2 - r^2) = (1/4)*(dR + dr)V (1st directional derivative of 3D seed)
  function sliceCalculus2D(state, opts) {
    state = state || {};
    opts = opts || {};
    var R = Math.max(0, Number(state.r != null ? state.r : 1));
    var rIn = Math.max(0, Number(state.rIn != null ? state.rIn : 0));
    var dR = Number(opts.dR || 0);
    var dr = Number(opts.dr || 0);
    var eps = opts.epsBoundary != null ? opts.epsBoundary : 1e-6;

    var A = PI * (R * R - rIn * rIn);
    var eta = R > eps ? (rIn / R) : 0;
    var eta2 = eta * eta;
    var areaFrac = 1 - eta2;

    // 1st spatial derivatives: dA/dR = 2*pi*R, dA/dr = -2*pi*r (exact great circles!)
    var d1R = TAU * R;
    var d1r = -TAU * rIn;
    // 2nd spatial derivatives: exact +-2*pi (+-TAU) antipodal null!
    var d2R = TAU;
    var d2r = -TAU;

    var dA = d1R * dR + d1r * dr;
    var dEta = R > eps ? ((dr - eta * dR) / R) : 0;
    var scaleRate = R > eps ? (2 * (dR / R)) : 0;
    var boundaryState = (R <= eps) ? 'degenerate_R0'
      : (rIn > R ? 'inverted_polarity'
        : (eta <= eps ? 'solid_disc'
          : (Math.abs(areaFrac) <= eps ? 'thin_ring_sentinel' : 'normal')));

    var sensitivity, shapeRate, dAOverA;
    if (boundaryState === 'solid_disc') {
      sensitivity = 0;
      shapeRate = 0;
      dAOverA = scaleRate;
    } else if (boundaryState === 'thin_ring_sentinel' || Math.abs(A) <= 1e-12) {
      sensitivity = Infinity;
      shapeRate = dEta === 0 ? 0 : (dEta > 0 ? -Infinity : Infinity);
      dAOverA = dA === 0 ? 0 : (dA > 0 ? Infinity : -Infinity);
    } else {
      sensitivity = (2 * eta) / areaFrac;
      shapeRate = -sensitivity * dEta;
      dAOverA = scaleRate + shapeRate;
    }

    return {
      R: R,
      rIn: rIn,
      eta: eta,
      areaFrac: areaFrac,
      A: A,
      boundaryState: boundaryState,
      d1: { dR: d1R, dr: d1r, jacobian2D: eta },
      d2: { dR2: d2R, dr2: d2r, antipodalSum: d2R + d2r },
      d3: 0,
      dynamics: {
        dA: dA,
        dEta: dEta,
        scaleRate: scaleRate,
        sensitivity: sensitivity,
        shapeRate: shapeRate,
        dAOverA: dAOverA,
        isLockedA: Math.abs(dA) <= 1e-9
      }
    };
  }

  // Cavalieri / Radon vertical integral of 2D Archimedes slices A_ring(z) over [-R, +R] -> recovers exact 3D V!
  function cavalieriVolume(R, rIn, steps) {
    var outer = Math.max(0, Number(R || 0));
    var inner = clamp(Number(rIn || 0), 0, outer);
    var N = Math.max(16, Math.round(steps || 256));
    if (N % 2 === 1) N++;
    var dz = (2 * outer) / N;
    var sum = 0;
    for (var i = 0; i <= N; i++) {
      var z = -outer + i * dz;
      var aO = PI * Math.max(0, outer * outer - z * z);
      var aI = (Math.abs(z) <= inner) ? (PI * Math.max(0, inner * inner - z * z)) : 0;
      var w = (i === 0 || i === N) ? 1 : (i % 2 === 1 ? 4 : 2);
      sum += w * (aO - aI);
    }
    var integral = (dz / 3) * sum;
    var exactV = UNIT_SPHERE_V0 * (outer * outer * outer - inner * inner * inner);
    return {
      integral: integral,
      exactV: exactV,
      relError: exactV > 1e-12 ? Math.abs(integral - exactV) / exactV : Math.abs(integral)
    };
  }

  // Cross-Chime 2D Slice Differential (A ⊖ B): differentiates Chime A (Front XY) against Chime B (Top XZ slice)
  // Produces Osmosis Sum (A+B), Antipodal Null Propagation Delta (A-B + dBFS), and Conjugate Cross-Phase (A*conj(B))
  function crossChimeSlice(stateA, stateB, playT, opts) {
    opts = opts || {};
    var bins = clamp(Math.round(opts.bins || 128), 16, 512);
    var tShift = Number(playT || 0);
    var sA = sample(stateA, bins);
    var sB = sample(stateB, bins);
    var ptsA = sA.points;
    var ptsB = sB.points;
    var len = bins + 1;

    var profA = new Float32Array(len);
    var profB = new Float32Array(len);
    var sumArr = new Float32Array(len);
    var diffArr = new Float32Array(len);
    var conjRe = new Float32Array(len);
    var conjIm = new Float32Array(len);

    var sqA = 0, sqB = 0, sqDiff = 0, dotRe = 0, normASq = 0, normBSq = 0;
    var peakDiff = 0, peakAbsDiff = -1;
    var shiftIdx = Math.round(frac(tShift) * bins);

    for (var i = 0; i < len; i++) {
      var idx = (i + shiftIdx) % bins;
      var pA = ptsA[idx];
      var pB = ptsB[idx];
      var ax = (pA && pA.valid) ? pA.x : 0;
      var ay = (pA && pA.valid) ? pA.y : 0;
      var bx = (pB && pB.valid) ? pB.x : 0;
      var by = (pB && pB.valid) ? pB.y : 0;

      var sVal = Math.fround(0.5 * (ay + by));
      var dVal = Math.fround(ay - by);
      var cRe = Math.fround(ax * bx + ay * by);
      var cIm = Math.fround(ay * bx - ax * by);

      profA[i] = Math.fround(ay);
      profB[i] = Math.fround(by);
      sumArr[i] = sVal;
      diffArr[i] = dVal;
      conjRe[i] = cRe;
      conjIm[i] = cIm;

      sqA += ay * ay;
      sqB += by * by;
      sqDiff += dVal * dVal;
      dotRe += cRe;
      normASq += ax * ax + ay * ay;
      normBSq += bx * bx + by * by;

      var ad = Math.abs(dVal);
      if (ad > peakAbsDiff) { peakAbsDiff = ad; peakDiff = dVal; }
    }

    var rmsA = Math.sqrt(sqA / len);
    var rmsB = Math.sqrt(sqB / len);
    var rmsDiff = Math.sqrt(sqDiff / len);
    var refRms = Math.max(rmsA, rmsB, 1e-9);
    var nullDb = rmsDiff <= 1e-9 ? -Infinity : (20 * Math.log10(rmsDiff / refRms));
    var denom = Math.sqrt(normASq * normBSq);
    var crossCoherence = denom > 1e-12 ? clamp(dotRe / denom, -1, 1) : 0;

    return {
      bins: len,
      profA: profA,
      profB: profB,
      sum: sumArr,
      diff: diffArr,
      conjRe: conjRe,
      conjIm: conjIm,
      rmsA: Math.fround(rmsA),
      rmsB: Math.fround(rmsB),
      rmsDiff: Math.fround(rmsDiff),
      nullDb: Number.isFinite(nullDb) ? Math.fround(nullDb) : -Infinity,
      isExactNull: rmsDiff <= 1e-9,
      crossCoherence: Math.fround(crossCoherence),
      peakResidual: peakDiff,
      peakResidualBits: bitInspect(peakDiff)
    };
  }

  // Stage 4: CFL-Stable 2D Viscoelastic Eikonal Wave-Tank Solver inside Circular Vessel (rho <= 1)
  // Two-medium refractive wave speed: c_in / c_out = alpha = R/r across cavity ring rho = eta = r/R,
  // viscoelastic shear damping gamma(eta), and Osmosis (open absorbing) vs Wavefold (reflective nonlinear) rim.
  function createViscoelasticTank(opts) {
    opts = opts || {};
    var N = clamp(Math.round(opts.size || 64), 24, 128);
    var total = N * N;
    var u = new Float32Array(total);
    var uPrev = new Float32Array(total);
    var uNext = new Float32Array(total);
    var vel = new Float32Array(total);
    var rhoMap = new Float32Array(total);
    var insideMask = new Uint8Array(total);
    var stepCount = 0;

    for (var j = 0; j < N; j++) {
      var nz = (j / (N - 1)) * 2 - 1;
      for (var i = 0; i < N; i++) {
        var nx = (i / (N - 1)) * 2 - 1;
        var rho = Math.sqrt(nx * nx + nz * nz);
        var idx = j * N + i;
        rhoMap[idx] = rho;
        insideMask[idx] = rho <= 1.0 ? 1 : 0;
      }
    }

    function reset() {
      u.fill(0);
      uPrev.fill(0);
      uNext.fill(0);
      vel.fill(0);
      stepCount = 0;
    }

    function injectPulse(nx, nz, amp, rad) {
      var cx = clamp(Number(nx || 0), -0.95, 0.95);
      var cz = clamp(Number(nz || 0), -0.95, 0.95);
      var a = clamp(Number(amp != null ? amp : 0.9), -2.5, 2.5);
      var r2 = Math.pow(Math.max(0.03, Number(rad || 0.09)), 2);
      for (var j = 1; j < N - 1; j++) {
        var pz = (j / (N - 1)) * 2 - 1;
        var dz = pz - cz;
        for (var i = 1; i < N - 1; i++) {
          var idx = j * N + i;
          if (!insideMask[idx]) continue;
          var px = (i / (N - 1)) * 2 - 1;
          var dx = px - cx;
          var d2 = dx * dx + dz * dz;
          if (d2 < r2 * 9) {
            var g = a * Math.exp(-d2 / (2 * r2));
            u[idx] = Math.fround(clamp(u[idx] + g, -3, 3));
            uPrev[idx] = Math.fround(clamp(uPrev[idx] + g, -3, 3));
          }
        }
      }
    }

    function step(cfg) {
      cfg = cfg || {};
      var eta = clamp(Number(cfg.eta != null ? cfg.eta : 0.5), 0, 0.95);
      var alpha = eta > 0.01 ? clamp(1 / eta, 1.0, 3.2) : 1.0;
      var refractive = cfg.refractive !== false;
      var hasRefractMix = cfg.refractMix != null && isFinite(Number(cfg.refractMix));
      var refractMix = hasRefractMix ? clamp(Number(cfg.refractMix), 0, 1) : (refractive ? 1 : 0);
      var boundary = cfg.boundary === 'wavefold' ? 'wavefold' : 'osmosis';
      var hasBndBlend = cfg.boundaryBlend != null && isFinite(Number(cfg.boundaryBlend));
      var boundaryBlend = hasBndBlend ? clamp(Number(cfg.boundaryBlend), 0, 1) : (boundary === 'wavefold' ? 1 : 0);
      var baseVisc = clamp(Number(cfg.viscosity != null ? cfg.viscosity : 0.028), 0, 0.35);

      // Unconditionally CFL-stable two-medium wave speeds (c_max = 0.48 < 1/sqrt(2) = 0.7071)
      // Optional speedScale in [0.18, 1.0] scales both media equally, preserving c_in / c_out === alpha!
      var spdScale = clamp(Number(cfg.speedScale != null ? cfg.speedScale : 1.0), 0.18, 1.0);
      var cMax = 0.48 * spdScale;
      var cUni = 0.36 * spdScale;
      var cIn = cUni + refractMix * (cMax - cUni);
      var cOut = cUni + refractMix * ((cMax / alpha) - cUni);
      var cIn2 = cIn * cIn;
      var cOut2 = cOut * cOut;

      // Optional continuous line/helix source injection along Front (z=0) or rotated Helix chord
      var driveLine = cfg.driveLine;
      var driveGain = clamp(Number(cfg.driveGain != null ? cfg.driveGain : 0.14), 0, 0.6);
      var helixAng = Number(cfg.helixAngle || 0);
      var hasDrive = !!(driveLine && driveLine.length >= 4 && driveGain > 0);
      var midRow = Math.floor(N * 0.5);

      if (hasDrive) {
        var ca = Math.cos(helixAng), sa = Math.sin(helixAng);
        var dLen = driveLine.length;
        for (var s = 0; s < N; s++) {
          var su = (s / (N - 1)) * 2 - 1; // -1..+1 along chord
          var gx = Math.round(((su * ca * 0.92 + 1) * 0.5) * (N - 1));
          var gz = Math.round(((su * sa * 0.92 + 1) * 0.5) * (N - 1));
          if (gx > 0 && gx < N - 1 && gz > 0 && gz < N - 1) {
            var dIdx = gz * N + gx;
            if (insideMask[dIdx]) {
              var srcIdx = Math.min(dLen - 1, Math.floor((s / (N - 1)) * (dLen - 1)));
              var dVal = driveLine[srcIdx] || 0;
              u[dIdx] = Math.fround(u[dIdx] * (1 - driveGain) + clamp(dVal, -1.5, 1.5) * driveGain);
            }
          }
        }
      }

      for (var j = 1; j < N - 1; j++) {
        var rowOff = j * N;
        for (var i = 1; i < N - 1; i++) {
          var idx = rowOff + i;
          if (!insideMask[idx]) {
            uNext[idx] = 0;
            vel[idx] = 0;
            continue;
          }
          var rho = rhoMap[idx];
          var inCav = eta > 0.01 && rho <= eta;
          var c2 = inCav ? cIn2 : cOut2;

          // Self-adjoint divergence form div(c^2 grad u) across the refractive cavity interface rho = eta,
          // with Neumann zero-flux mirror for Wavefold and Dirichlet zero for Osmosis rim.
          var uC = u[idx];
          var iL = idx - 1, iR = idx + 1, iD = idx - N, iU = idx + N;
          var c2L = (eta > 0.01 && rhoMap[iL] <= eta) ? cIn2 : cOut2;
          var c2R = (eta > 0.01 && rhoMap[iR] <= eta) ? cIn2 : cOut2;
          var c2D = (eta > 0.01 && rhoMap[iD] <= eta) ? cIn2 : cOut2;
          var c2U = (eta > 0.01 && rhoMap[iU] <= eta) ? cIn2 : cOut2;
          var openMul = 1 - boundaryBlend;
          var fluxL = insideMask[iL] ? (0.5 * (c2 + c2L) * (u[iL] - uC)) : (-openMul * c2 * uC);
          var fluxR = insideMask[iR] ? (0.5 * (c2 + c2R) * (u[iR] - uC)) : (-openMul * c2 * uC);
          var fluxD = insideMask[iD] ? (0.5 * (c2 + c2D) * (u[iD] - uC)) : (-openMul * c2 * uC);
          var fluxU = insideMask[iU] ? (0.5 * (c2 + c2U) * (u[iU] - uC)) : (-openMul * c2 * uC);
          var divGrad = fluxL + fluxR + fluxD + fluxU;

          // Viscoelastic shear damping: increases in thin shell walls and in absorbing Osmosis sponge rim
          var shellShear = inCav ? 0.55 : (1.0 + 0.85 * eta * eta);
          var rimSponge = (openMul > 0.01 && rho > 0.84)
            ? (openMul * 0.28 * Math.pow((rho - 0.84) / 0.16, 2))
            : 0;
          var damp = clamp(baseVisc * shellShear + rimSponge, 0, 0.45);

          var nextVal = (2 * uC - (1 - damp) * uPrev[idx] + divGrad) / (1 + damp);

          // Strictly passive C1-smooth sine wavefolding in Wavefold regime (|f(x)| <= |x| everywhere)
          if (boundaryBlend > 0.01 && Math.abs(nextVal) > 0.85) {
            var foldT = 0.85;
            var foldW = 0.40;
            var sgn = nextVal >= 0 ? 1 : -1;
            var exc = Math.abs(nextVal) - foldT;
            var folded = sgn * (foldT + foldW * Math.sin(exc / foldW));
            var clamped = clamp(nextVal, -2.5, 2.5);
            nextVal = clamped + boundaryBlend * (folded - clamped);
          } else {
            nextVal = clamp(nextVal, -2.5, 2.5);
          }

          uNext[idx] = Math.fround(nextVal);
          vel[idx] = Math.fround(nextVal - uC);
        }
      }

      // Rotate buffers cleanly with zero per-frame allocations
      var tmp = uPrev;
      uPrev = u;
      u = uNext;
      uNext = tmp;
      stepCount++;

      return { step: stepCount, midRow: midRow };
    }

    function centerSlice() {
      var mid = Math.floor(N * 0.5);
      var off = mid * N;
      var disp = new Float32Array(N);
      var delta = new Float32Array(N);
      for (var i = 0; i < N; i++) {
        disp[i] = u[off + i];
        delta[i] = vel[off + i];
      }
      return { size: N, disp: disp, delta: delta };
    }

    function metrics(etaVal) {
      var eta = clamp(Number(etaVal != null ? etaVal : 0.5), 0, 0.95);
      var eCav = 0, eShell = 0, velSq = 0, count = 0, peak = 0;
      for (var idx = 0; idx < total; idx++) {
        if (!insideMask[idx]) continue;
        var val = u[idx];
        var av = Math.abs(val);
        if (av > peak) peak = av;
        var e = val * val + vel[idx] * vel[idx];
        if (eta > 0.01 && rhoMap[idx] <= eta) eCav += e;
        else eShell += e;
        velSq += vel[idx] * vel[idx];
        count++;
      }
      var eTot = eCav + eShell;
      return {
        steps: stepCount,
        energyTotal: Math.fround(eTot),
        energyCavity: Math.fround(eCav),
        energyShell: Math.fround(eShell),
        transmissionRatio: Math.fround(eTot > 1e-12 ? (eShell / eTot) : 0),
        velRms: Math.fround(count > 0 ? Math.sqrt(velSq / count) : 0),
        peakAbs: Math.fround(peak)
      };
    }

    return {
      size: N,
      getField: function () { return u; },
      getVelocity: function () { return vel; },
      getMask: function () { return insideMask; },
      getRho: function () { return rhoMap; },
      reset: reset,
      injectPulse: injectPulse,
      step: step,
      centerSlice: centerSlice,
      metrics: metrics
    };
  }

  // Stage 5B: Project a live 2D Viscoelastic Eikonal Tank directly onto the 3D Cutaway Floor schema
  // consumed by Scene3D.updateFloorWt() and FloorView.update().
  function projectTankToFloorField(tank, state, playT, opts) {
    state = state || {};
    opts = opts || {};
    var slices = clamp(Math.round(opts.slices || 28), 8, 48);
    var bins = clamp(Math.round(opts.bins || 72), 24, 128);
    var R = Math.max(0.1, Number(state.r != null ? state.r : 1));
    var rIn = clamp(Number(state.rIn != null ? state.rIn : 0), 0, R * 0.99);
    var eta = rIn / R;
    var alpha = eta > 0.01 ? (R / rIn) : 1;
    var size = clamp(Number(opts.size != null ? opts.size : (state.floorSize != null ? state.floorSize : 0.94)), 0.45, 1.0);
    var depth = clamp(Number(opts.depth != null ? opts.depth : (state.floorDepth != null ? state.floorDepth : 0.68)), 0.15, 1.25);
    var smooth = clamp(Number(opts.smooth != null ? opts.smooth : (state.floorSmooth != null ? state.floorSmooth : 0.52)), 0, 1);
    var rEff = R * size;
    var zSpan = rEff * 0.94;
    var boundary = (opts.boundary || state.tankBoundary) === 'wavefold' ? 'wavefold' : 'osmosis';
    var boundaryBlend = opts.boundaryBlend != null
      ? clamp(Number(opts.boundaryBlend), 0, 1)
      : (state.tankBoundaryBlend != null ? clamp(Number(state.tankBoundaryBlend), 0, 1) : null);
    var refractive = (opts.refractive != null ? opts.refractive : (state.tankRefractive !== false));
    var refractMix = opts.refractMix != null
      ? clamp(Number(opts.refractMix), 0, 1)
      : (state.tankRefractMix != null ? clamp(Number(state.tankRefractMix), 0, 1) : null);
    var tankExcite = clamp(Number(opts.tankExcite != null ? opts.tankExcite : (state.tankExcite || 0)), -1, 1);
    var viscosity = opts.viscosity != null ? Number(opts.viscosity) : (0.004 + smooth * 0.11);
    var driveGain = opts.driveGain != null ? Number(opts.driveGain) : 0.16;

    // Derive continuous chord drive from Collapse/BitWave, Ghost Cross-Chime Diff (A-B), or active trajectory
    var driveLine = opts.driveLine;
    var sourceTag = 'EIKONAL TANK';
    if (!driveLine) {
      driveLine = new Float32Array(64);
      var f = (state.f != null) ? state.f : 1;
      var ph = state.phaseRad || 0;
      var shift = frac(Number(playT || 0));
      var cp = state._lastCollapseProfile;
      var pts = state.points;
      var gPts = (state.toggles && state.toggles.ghostRef) ? state.ghostPoints : null;

      if (cp && cp.attracted && cp.attracted.length >= 16) {
        sourceTag = 'TANK · BITWAVE';
        for (var d0 = 0; d0 < 64; d0++) {
          var ci = Math.floor(((d0 / 64 + shift) % 1) * cp.attracted.length);
          driveLine[d0] = Math.fround(cp.attracted[ci]);
        }
      } else if (gPts && gPts.length >= 16 && pts && pts.length >= 16) {
        sourceTag = 'TANK · A−B DIFF';
        for (var d1 = 0; d1 < 64; d1++) {
          var u1 = (d1 / 64 + shift) % 1;
          var pA = pts[Math.floor(u1 * pts.length)];
          var pB = gPts[Math.floor(u1 * gPts.length)];
          var yA = (pA && pA.valid) ? (pA.y / R) : 0;
          var yB = (pB && pB.valid) ? (pB.y / R) : 0;
          driveLine[d1] = Math.fround(clamp(yA - yB, -1.5, 1.5));
        }
      } else if (pts && pts.length >= 16) {
        for (var d2 = 0; d2 < 64; d2++) {
          var p0 = pts[Math.floor(((d2 / 64 + shift) % 1) * pts.length)];
          driveLine[d2] = Math.fround((p0 && p0.valid) ? clamp(p0.y / R, -1.5, 1.5) : 0);
        }
      } else {
        for (var d3 = 0; d3 < 64; d3++) {
          driveLine[d3] = Math.fround(Math.sin(TAU * (f * (d3 / 63) + shift) + ph));
        }
      }
    }

    var helixAngle = opts.helixAngle != null
      ? Number(opts.helixAngle)
      : (state.helicalTurbine ? (TAU * frac(Number(playT || 0))) : 0);

    var ssTank = stateSpaceScale(state);
    var effDriveGain = clamp(driveGain * ssTank.radiancePotential, 0, 0.48);
    var tankSpeedScale = ssTank.pdeStepScale < 1.0 ? clamp(ssTank.pdeStepScale, 0.18, 1.0) : 1.0;
    var tankSubsteps = ssTank.pdeStepScale > 1.35 ? 2 : 1;

    if (tank && opts.step !== false) {
      // LFO / trajectory-guided automated ripple excitation (replaces manual Drop Ripple clicks)
      if (Math.abs(tankExcite) > 0.02 && typeof tank.injectPulse === 'function') {
        var exX = 0, exY = 0;
        var ptsEx = state.points;
        if (ptsEx && ptsEx.length > 2) {
          var pIdx = clamp(Math.round(frac(Number(playT || 0)) * (ptsEx.length - 1)), 0, ptsEx.length - 1);
          var pEx = ptsEx[pIdx];
          if (pEx && pEx.valid) {
            exX = clamp((pEx.x || 0) / R, -0.88, 0.88);
            exY = clamp((pEx.y || 0) / R, -0.88, 0.88);
          }
        }
        tank.injectPulse(exX, exY, tankExcite * 0.28, 0.11);
      }
      for (var ts = 0; ts < tankSubsteps; ts++) {
        tank.step({
          eta: eta,
          refractive: refractive,
          refractMix: refractMix,
          boundary: boundary,
          boundaryBlend: boundaryBlend,
          viscosity: viscosity,
          driveLine: driveLine,
          driveGain: effDriveGain,
          helixAngle: helixAngle,
          speedScale: tankSpeedScale
        });
      }
    }

    var gridN = tank ? tank.size : 48;
    var uField = tank ? tank.getField() : new Float32Array(gridN * gridN);
    var vField = tank ? tank.getVelocity() : new Float32Array(gridN * gridN);

    function sampleGrid(arr, nx, nz) {
      var gx = clamp((nx + 1) * 0.5 * (gridN - 1), 0, gridN - 1.001);
      var gz = clamp((nz + 1) * 0.5 * (gridN - 1), 0, gridN - 1.001);
      var i0 = Math.floor(gx), j0 = Math.floor(gz);
      var fx = gx - i0, fz = gz - j0;
      var o00 = j0 * gridN + i0;
      var a = arr[o00] * (1 - fx) + arr[o00 + 1] * fx;
      var b = arr[o00 + gridN] * (1 - fx) + arr[o00 + gridN + 1] * fx;
      return a * (1 - fz) + b * fz;
    }

    var rows = new Array(slices);
    var velRows = new Array(slices);
    var rowZ = new Float32Array(slices);
    var rowHalfW = new Float32Array(slices);
    var rowInCavity = new Uint8Array(slices);
    var activeSlice = new Float32Array(bins);
    var activeVel = new Float32Array(bins);
    var eqCenter = new Float32Array(bins);
    var tiltLine = new Float32Array(bins);

    for (var s = 0; s < slices; s++) {
      var vz = slices > 1 ? ((s / (slices - 1)) * 2 - 1) : 0;
      var z = vz * zSpan;
      var halfW = Math.sqrt(Math.max(0.01, rEff * rEff - z * z));
      rowZ[s] = Math.fround(z);
      rowHalfW[s] = Math.fround(halfW);
      rowInCavity[s] = (rIn > 0.01 && Math.abs(z) <= rIn) ? 1 : 0;

      var rRow = new Float32Array(bins);
      var vRow = new Float32Array(bins);
      var nz = z / Math.max(1e-4, rEff);
      for (var b = 0; b < bins; b++) {
        var ux = bins > 1 ? ((b / (bins - 1)) * 2 - 1) : 0;
        var nx = (ux * halfW) / Math.max(1e-4, rEff);
        rRow[b] = Math.fround(sampleGrid(uField, nx, nz) * depth);
        vRow[b] = Math.fround(sampleGrid(vField, nx, nz) * depth);
      }
      rows[s] = rRow;
      velRows[s] = vRow;
    }

    var peakBin = 0, peakAbs = -1;
    for (var ab = 0; ab < bins; ab++) {
      var ux0 = bins > 1 ? ((ab / (bins - 1)) * 2 - 1) : 0;
      var val0 = sampleGrid(uField, ux0, 0) * depth;
      var vel0 = sampleGrid(vField, ux0, 0) * depth;
      activeSlice[ab] = Math.fround(val0);
      activeVel[ab] = Math.fround(vel0);
      eqCenter[ab] = Math.fround(clamp(Math.abs(vel0) * 3.5, 0, 1));
      tiltLine[ab] = Math.fround(clamp(Math.abs(val0), 0, 1));
      if (Math.abs(val0) > peakAbs) { peakAbs = Math.abs(val0); peakBin = ab; }
    }

    var res = sphereResonance(state, playT);
    var slice2d = sliceCalculus2D(state);
    var tankMetrics = tank ? tank.metrics(eta) : { steps: 0, energyTotal: 0, energyCavity: 0, energyShell: 0, transmissionRatio: 0, velRms: 0, peakAbs: 0 };
    var bpm = clamp(opts.bpm || state.floorBpm || 120, 40, 240);
    var windowBeats = clamp(opts.windowBeats || state.floorBeats || 4, 0.25, 16);
    var windowSec = state.floorZoomLog != null ? floorZoomSec(state.floorZoomLog) : ((60 * windowBeats) / bpm);
    var peakFreqHz = 98.0 * Math.max(0.5, state.f || 1);

    return {
      mode: 'tank',
      R: R,
      rIn: rIn,
      rEff: Math.fround(rEff),
      eta: eta,
      alpha: alpha,
      size: size,
      depth: depth,
      smooth: smooth,
      slices: slices,
      bins: bins,
      zSpan: Math.fround(zSpan),
      activeZNorm: 0,
      activeZ: 0,
      rows: rows,
      velRows: velRows,
      rowZ: rowZ,
      rowHalfW: rowHalfW,
      rowInCavity: rowInCavity,
      activeSlice: activeSlice,
      activeVel: activeVel,
      eqCenter: eqCenter,
      tiltLine: tiltLine,
      peakBin: peakBin,
      pitch: freqToNoteCents(peakFreqHz),
      syzygy: res.syzygy,
      bpm: bpm,
      windowBeats: windowBeats,
      windowSec: Math.fround(windowSec),
      cavityWindowSec: Math.fround(windowSec * eta),
      floorVelocity: Math.fround((2 * R) / Math.max(1e-4, windowSec)),
      dynamics: null,
      hasLookahead: false,
      sourceLabel: sourceTag,
      bitwave: null,
      tankBoundary: boundary,
      tankRefractive: refractive,
      tankViscosity: Math.fround(viscosity),
      tankHelixAngle: Math.fround(helixAngle),
      tankMetrics: tankMetrics,
      slice2d: slice2d,
      tankSize: gridN,
      tankGrid: uField,
      tankVelGrid: vField,
      tankMask: tank ? tank.getMask() : null,
      tankRho: tank ? tank.getRho() : null,
      stateSpace: ssTank,
      radiancePotential: ssTank.radiancePotential
    };
  }

  // ---- Stage 4b-1: Real Spherical Harmonics Y_l^m (l = 0..4, 25 Orthonormal Bands),
  //      Hollow-Shell Multipole Transfer (T_l = eta^l) & Graph Laplacian Conductive Wireframe ----

  var SH_BAND_META = [
    { idx: 0,  l: 0, m:  0, label: 'Y0,0',  family: 'Monopole (V)' },
    { idx: 1,  l: 1, m: -1, label: 'Y1,-1', family: 'Dipole Z' },
    { idx: 2,  l: 1, m:  0, label: 'Y1,0',  family: 'Dipole Y (1111/0000)' },
    { idx: 3,  l: 1, m:  1, label: 'Y1,+1', family: 'Dipole X (1000/0001)' },
    { idx: 4,  l: 2, m: -2, label: 'Y2,-2', family: 'Quadrupole XZ' },
    { idx: 5,  l: 2, m: -1, label: 'Y2,-1', family: 'Quadrupole YZ' },
    { idx: 6,  l: 2, m:  0, label: 'Y2,0',  family: 'Quadrupole Zonal (Lock-V)' },
    { idx: 7,  l: 2, m:  1, label: 'Y2,+1', family: 'Quadrupole XY' },
    { idx: 8,  l: 2, m:  2, label: 'Y2,+2', family: 'Quadrupole X²−Z²' },
    { idx: 9,  l: 3, m: -3, label: 'Y3,-3', family: 'Octupole 3-Fold Z' },
    { idx: 10, l: 3, m: -2, label: 'Y3,-2', family: 'Quadray Tetrahedron (xyz)' },
    { idx: 11, l: 3, m: -1, label: 'Y3,-1', family: 'Octupole Polar Z' },
    { idx: 12, l: 3, m:  0, label: 'Y3,0',  family: 'Octupole Zonal Y' },
    { idx: 13, l: 3, m:  1, label: 'Y3,+1', family: 'Octupole Polar X' },
    { idx: 14, l: 3, m:  2, label: 'Y3,+2', family: 'Octupole Saddle' },
    { idx: 15, l: 3, m:  3, label: 'Y3,+3', family: 'Octupole 3-Fold X' },
    { idx: 16, l: 4, m: -4, label: 'Y4,-4', family: 'Octal Bloom (4-Fold Sin)' },
    { idx: 17, l: 4, m: -3, label: 'Y4,-3', family: 'Hexadecapole Z3' },
    { idx: 18, l: 4, m: -2, label: 'Y4,-2', family: 'Hexadecapole XZ' },
    { idx: 19, l: 4, m: -1, label: 'Y4,-1', family: 'Hexadecapole YZ' },
    { idx: 20, l: 4, m:  0, label: 'Y4,0',  family: 'Hexadecapole Zonal Y' },
    { idx: 21, l: 4, m:  1, label: 'Y4,+1', family: 'Hexadecapole XY' },
    { idx: 22, l: 4, m:  2, label: 'Y4,+2', family: 'Hexadecapole X²−Z²' },
    { idx: 23, l: 4, m:  3, label: 'Y4,+3', family: 'Hexadecapole X3' },
    { idx: 24, l: 4, m:  4, label: 'Y4,+4', family: 'Octal Bloom (4-Fold Cos)' }
  ];

  // Exact orthonormal normalization constants for real Y_l^m (integral over S^2 of Y^2 dOmega === 1)
  var SH_C00 = 0.5 * Math.sqrt(1 / PI);
  var SH_C1  = 0.5 * Math.sqrt(3 / PI);
  var SH_C2A = 0.5 * Math.sqrt(15 / PI);
  var SH_C20 = 0.25 * Math.sqrt(5 / PI);
  var SH_C22 = 0.25 * Math.sqrt(15 / PI);
  var SH_C33 = 0.25 * Math.sqrt(35 / (2 * PI));
  var SH_C32N = 0.5 * Math.sqrt(105 / PI);
  var SH_C31 = 0.25 * Math.sqrt(21 / (2 * PI));
  var SH_C30 = 0.25 * Math.sqrt(7 / PI);
  var SH_C32P = 0.25 * Math.sqrt(105 / PI);
  var SH_C44N = 0.75 * Math.sqrt(35 / PI);
  var SH_C43 = 0.75 * Math.sqrt(35 / (2 * PI));
  var SH_C42N = 0.75 * Math.sqrt(5 / PI);
  var SH_C41 = 0.75 * Math.sqrt(5 / (2 * PI));
  var SH_C40 = (3 / 16) * Math.sqrt(1 / PI);
  var SH_C42P = (3 / 8) * Math.sqrt(5 / PI);
  var SH_C44P = (3 / 16) * Math.sqrt(35 / PI);

  // Evaluate all 25 orthonormal real spherical harmonics Y_l^m (l = 0..4) at direction (x, y, z).
  // Polar axis is +Y (1111/F north pole, 0000 south pole); equatorial plane is XZ (Top XZ).
  // Singularity-free pure Cartesian polynomials — zero atan2/acos pole glitches.
  function sphericalHarmonicBasis25(x, y, z, out) {
    var dst = out || new Float32Array(25);
    var len = Math.sqrt(x * x + y * y + z * z);
    var u, v, w;
    if (len > 1e-12) {
      u = x / len;
      v = z / len;
      w = y / len;
    } else {
      u = 0; v = 0; w = 1;
    }
    var u2 = u * u, v2 = v * v, w2 = w * w;
    var uv = u * v, uw = u * w, vw = v * w;
    var u2mv2 = u2 - v2;

    // l = 0
    dst[0] = SH_C00;
    // l = 1
    dst[1] = SH_C1 * v;
    dst[2] = SH_C1 * w;
    dst[3] = SH_C1 * u;
    // l = 2
    dst[4] = SH_C2A * uv;
    dst[5] = SH_C2A * vw;
    dst[6] = SH_C20 * (3 * w2 - 1);
    dst[7] = SH_C2A * uw;
    dst[8] = SH_C22 * u2mv2;
    // l = 3
    dst[9]  = SH_C33 * v * (3 * u2 - v2);
    dst[10] = SH_C32N * u * v * w; // Quadray octupole: maxima on exact regular tetrahedron vertices!
    dst[11] = SH_C31 * v * (5 * w2 - 1);
    dst[12] = SH_C30 * w * (5 * w2 - 3);
    dst[13] = SH_C31 * u * (5 * w2 - 1);
    dst[14] = SH_C32P * w * u2mv2;
    dst[15] = SH_C33 * u * (u2 - 3 * v2);
    // l = 4
    dst[16] = SH_C44N * uv * u2mv2;
    dst[17] = SH_C43 * vw * (3 * u2 - v2);
    dst[18] = SH_C42N * uv * (7 * w2 - 1);
    dst[19] = SH_C41 * vw * (7 * w2 - 3);
    dst[20] = SH_C40 * (35 * w2 * w2 - 30 * w2 + 3);
    dst[21] = SH_C41 * uw * (7 * w2 - 3);
    dst[22] = SH_C42P * u2mv2 * (7 * w2 - 1);
    dst[23] = SH_C43 * uw * (u2 - 3 * v2);
    dst[24] = SH_C44P * (u2 * u2 - 6 * u2 * v2 + v2 * v2);
    return dst;
  }

  function sphericalHarmonicReal(l, m, x, y, z) {
    var li = Math.round(Number(l || 0));
    var mi = Math.round(Number(m || 0));
    if (li < 0 || li > 4 || Math.abs(mi) > li) return 0;
    var basis = sphericalHarmonicBasis25(x, y, z);
    return basis[li * li + (li + mi)];
  }

  // Project any Chime preset trajectory onto the (maxL+1)^2 orthonormal real spherical harmonics
  function sphericalHarmonicSpectrum(state, opts) {
    opts = opts || {};
    var maxL = clamp(Math.round(opts.maxL != null ? opts.maxL : 4), 0, 4);
    var bandCount = (maxL + 1) * (maxL + 1);
    var numSamples = clamp(Math.round(opts.samples || 256), 32, 2048);
    var R = Math.max(1e-6, Number((state && state.r != null) ? state.r : 1));
    var pts = (opts.points && opts.points.length) ? opts.points : sample(state, numSamples).points;

    var acc = new Float64Array(bandCount);
    var basis = new Float32Array(25);
    var validCount = 0;

    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      if (!p || !p.valid) continue;
      var rad = Math.sqrt(p.x * p.x + p.y * p.y + p.z * p.z);
      if (!Number.isFinite(rad)) continue;
      var weight = clamp(rad / R, 0, 3.0);
      sphericalHarmonicBasis25(p.x, p.y, p.z, basis);
      for (var k = 0; k < bandCount; k++) {
        acc[k] += weight * basis[k];
      }
      validCount++;
    }

    var normScale = validCount > 0 ? (Math.sqrt(4 * PI) / validCount) : 0;
    var coeffs = new Float32Array(bandCount);
    var degreeEnergy = new Float32Array(maxL + 1);
    var totalEnergy = 0;
    var peakVal = 0, peakAbs = -1;
    var domIdx = 0, domAbs = -1;

    for (var k2 = 0; k2 < bandCount; k2++) {
      var c = acc[k2] * normScale;
      coeffs[k2] = Math.fround(c);
      var lDeg = SH_BAND_META[k2].l;
      var e = c * c;
      degreeEnergy[lDeg] += e;
      totalEnergy += e;
      var ac = Math.abs(c);
      if (ac > peakAbs) { peakAbs = ac; peakVal = c; }
      if (k2 > 0 && ac > domAbs) { domAbs = ac; domIdx = k2; }
    }
    if (domAbs <= 1e-6) domIdx = 0;

    for (var d = 0; d <= maxL; d++) degreeEnergy[d] = Math.fround(degreeEnergy[d]);
    var quadrayCoeff = bandCount > 10 ? coeffs[10] : 0;
    var quadrayAlignment = totalEnergy > 1e-12 ? Math.abs(quadrayCoeff) / Math.sqrt(totalEnergy) : 0;

    return {
      maxL: maxL,
      bandCount: bandCount,
      validSamples: validCount,
      coeffs: coeffs,
      degreeEnergy: degreeEnergy,
      totalEnergy: Math.fround(totalEnergy),
      quadrayCoeff: Math.fround(quadrayCoeff),
      quadrayAlignment: Math.fround(quadrayAlignment),
      dominantBand: SH_BAND_META[domIdx],
      peakCoeff: Math.fround(peakVal),
      peakBits: bitInspect(peakVal)
    };
  }

  // Exact hollow-shell harmonic multipole filter: T_l(eta) = eta^l = (r/R)^l (6*l dB/octave!)
  // Plus Recursive Multipole Zoom-Unpack across Sentinel Octave sigma (volume scaling 2^(-3*sigma))
  function shellMultipoleTransfer(coeffs, etaVal, sentinelSigma) {
    var n = Math.min(25, (coeffs && coeffs.length) ? coeffs.length : 25);
    var eta = clamp(Number(etaVal != null ? etaVal : 0.5), 0, 1);
    var sigma = clamp(Math.round(Number(sentinelSigma || 0)), -6, 6);

    var inner = new Float32Array(n);
    var outer = new Float32Array(n);
    var unpacked = new Float32Array(n);
    var transferByDegree = new Float32Array(5);
    var attenuationDbByDegree = new Float32Array(5);

    for (var l = 0; l <= 4; l++) {
      var tl = (l === 0) ? 1.0 : Math.pow(eta, l);
      transferByDegree[l] = Math.fround(tl);
      attenuationDbByDegree[l] = (tl <= 1e-12) ? -Infinity : Math.fround(20 * Math.log10(tl));
    }

    var eIn = 0, eOut = 0, eUnpack = 0;
    var zoomBoostBase = Math.pow(2, sigma);
    for (var k = 0; k < n; k++) {
      var cIn = Number(coeffs && coeffs[k] != null ? coeffs[k] : 0);
      var lDeg = SH_BAND_META[k].l;
      var tl2 = transferByDegree[lDeg];
      var cOut = cIn * tl2;
      // Recursive Zoom-Unpack: zooming inward (sigma > 0) restores high-l modes previously
      // coarse-grained behind the hollow shell wall, bounded at unity gain per band.
      var unpackGain = (lDeg === 0) ? 1.0 : clamp(tl2 * Math.pow(zoomBoostBase, lDeg), 0, 1.0);
      var cUn = cIn * unpackGain;

      inner[k] = Math.fround(cIn);
      outer[k] = Math.fround(cOut);
      unpacked[k] = Math.fround(cUn);
      eIn += cIn * cIn;
      eOut += cOut * cOut;
      eUnpack += cUn * cUn;
    }

    return {
      eta: Math.fround(eta),
      sentinelSigma: sigma,
      unpackScale: Math.fround(Math.pow(2, -sigma)),
      volumeScale: Math.pow(2, -3 * sigma),
      activeChildDepth: Math.max(0, sigma),
      transferByDegree: transferByDegree,
      attenuationDbByDegree: attenuationDbByDegree,
      inner: inner,
      outer: outer,
      unpacked: unpacked,
      energyInner: Math.fround(eIn),
      energyOuter: Math.fround(eOut),
      energyUnpacked: Math.fround(eUnpack),
      transmissionRatio: Math.fround(eIn > 1e-12 ? (eOut / eIn) : 0)
    };
  }

  // Deterministic subdivided unit icosphere Graph Laplacian conductive wireframe solver (L = D - A)
  // Supports CFL-stable conductive wave (d2u/dt2 = -c^2 L u - gamma du/dt) & heat/osmosis diffusion
  // (du/dt = -kappa L u), radial inner<->outer conductance, and passive C1 surface wavefolding.
  function createSphericalWireframeGraph(opts) {
    opts = opts || {};
    var subdiv = clamp(Math.round(opts.subdivisions != null ? opts.subdivisions : 2), 1, 3);

    // Base golden-ratio icosahedron (12 vertices, 20 faces)
    var phi = (1 + Math.sqrt(5)) * 0.5;
    var rawV = [
      [-1,  phi, 0], [ 1,  phi, 0], [-1, -phi, 0], [ 1, -phi, 0],
      [ 0, -1,  phi], [ 0,  1,  phi], [ 0, -1, -phi], [ 0,  1, -phi],
      [ phi, 0, -1], [ phi, 0,  1], [-phi, 0, -1], [-phi, 0,  1]
    ];
    var verts = [];
    for (var vi = 0; vi < rawV.length; vi++) {
      var v0 = rawV[vi];
      var vl = Math.sqrt(v0[0] * v0[0] + v0[1] * v0[1] + v0[2] * v0[2]);
      verts.push([v0[0] / vl, v0[1] / vl, v0[2] / vl]);
    }
    var faces = [
      [0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],
      [1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],
      [3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],
      [4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]
    ];

    for (var s = 0; s < subdiv; s++) {
      var midCache = Object.create(null);
      var nextFaces = [];
      function midpoint(a, b) {
        var key = a < b ? (a + '_' + b) : (b + '_' + a);
        if (midCache[key] !== undefined) return midCache[key];
        var va = verts[a], vb = verts[b];
        var mx = (va[0] + vb[0]) * 0.5;
        var my = (va[1] + vb[1]) * 0.5;
        var mz = (va[2] + vb[2]) * 0.5;
        var ml = Math.sqrt(mx * mx + my * my + mz * mz);
        var idx = verts.length;
        verts.push([mx / ml, my / ml, mz / ml]);
        midCache[key] = idx;
        return idx;
      }
      for (var fi = 0; fi < faces.length; fi++) {
        var f = faces[fi];
        var ab = midpoint(f[0], f[1]);
        var bc = midpoint(f[1], f[2]);
        var ca = midpoint(f[2], f[0]);
        nextFaces.push([f[0], ab, ca], [f[1], bc, ab], [f[2], ca, bc], [ab, bc, ca]);
      }
      faces = nextFaces;
    }

    var V = verts.length;
    var positions = new Float32Array(V * 3);
    for (var p = 0; p < V; p++) {
      positions[p * 3]     = verts[p][0];
      positions[p * 3 + 1] = verts[p][1];
      positions[p * 3 + 2] = verts[p][2];
    }

    // Extract unique undirected edges & adjacency lists
    var edgeSeen = Object.create(null);
    var edgeList = [];
    var adj = new Array(V);
    for (var a0 = 0; a0 < V; a0++) adj[a0] = [];
    for (var fj = 0; fj < faces.length; fj++) {
      var fc = faces[fj];
      var pairs = [[fc[0], fc[1]], [fc[1], fc[2]], [fc[2], fc[0]]];
      for (var pe = 0; pe < 3; pe++) {
        var eA = pairs[pe][0], eB = pairs[pe][1];
        var ek = eA < eB ? (eA + '_' + eB) : (eB + '_' + eA);
        if (!edgeSeen[ek]) {
          edgeSeen[ek] = 1;
          edgeList.push(eA < eB ? eA : eB, eA < eB ? eB : eA);
          adj[eA].push(eB);
          adj[eB].push(eA);
        }
      }
    }
    var edges = new Uint16Array(edgeList);
    var E = edgeList.length / 2;

    // Precompute the 25 Y_l^m basis values per vertex for zero-cost inner-cavity SH projection
    var vertexSH = new Float32Array(V * 25);
    var tmpB = new Float32Array(25);
    for (var vk = 0; vk < V; vk++) {
      sphericalHarmonicBasis25(positions[vk * 3], positions[vk * 3 + 1], positions[vk * 3 + 2], tmpB);
      vertexSH.set(tmpB, vk * 25);
    }

    var u = new Float32Array(V);
    var uPrev = new Float32Array(V);
    var uNext = new Float32Array(V);
    var vel = new Float32Array(V);
    var uIn = new Float32Array(V);
    var extDrive = new Float32Array(V);
    var stepCount = 0;
    var prevTotalEnergy = 0;
    var lastDEdt = 0;

    function reset() {
      u.fill(0);
      uPrev.fill(0);
      uNext.fill(0);
      vel.fill(0);
      uIn.fill(0);
      extDrive.fill(0);
      stepCount = 0;
      prevTotalEnergy = 0;
      lastDEdt = 0;
    }

    function clearExternalDrive() {
      extDrive.fill(0);
    }

    function addExternalDrive(arr, scale) {
      if (!arr || !arr.length) return;
      var s = scale != null ? Number(scale) : 1.0;
      var n = Math.min(V, arr.length);
      for (var i = 0; i < n; i++) {
        extDrive[i] = Math.fround(clamp(extDrive[i] + arr[i] * s, -1.5, 1.5));
      }
    }

    // Forward two-way link (Trace -> Mesh): localized geodesic forcing from active
    // trajectory points (BitWave / ItWave / Order-N / Klein V4 twins) onto the icosphere.
    function injectTrajectoryDrive(points, cfg) {
      cfg = cfg || {};
      extDrive.fill(0);
      if (!points || !points.length) return 0;
      var chi = clamp(Number(cfg.foldCoupling != null ? cfg.foldCoupling : 0), -1, 1);
      if (Math.abs(chi) <= 1e-4) return 0;
      var R = Math.max(0.1, Number(cfg.R != null ? cfg.R : 1));
      var rIn = clamp(Number(cfg.rIn != null ? cfg.rIn : 0.45), 0, R);
      var rMid = 0.5 * (R + rIn);
      var sigma = clamp(Number(cfg.spread != null ? cfg.spread : 0.34), 0.12, 0.95);
      var inv2Sig2 = 1 / (2 * sigma * sigma);
      var maxDist2 = sigma * sigma * 9;
      var km = Number(cfg.kleinMorph != null ? cfg.kleinMorph : 0);
      var useAnti = km >= 0.5 && (km < 1.5 || km >= 2.5);
      var useConj = km >= 1.5;
      var maxSamples = clamp(Math.round(cfg.maxSamples || 24), 4, 48);
      var stride = Math.max(1, Math.floor(points.length / maxSamples));
      var normCount = 0;

      for (var p = 0; p < points.length; p += stride) {
        var pt = points[p];
        if (!pt || !pt.valid) continue;
        var px = Number(pt.x || 0), py = Number(pt.y || 0), pz = Number(pt.z || 0);
        var rad = Math.sqrt(px * px + py * py + pz * pz);
        if (rad <= 1e-5) continue;
        var dx = px / rad, dy = py / rad, dz = pz / rad;
        // Signed radial excursion relative to hollow-shell midline (bounded in [-1, 1])
        var deltaR = clamp((rad - rMid) / Math.max(0.1, R), -1, 1);
        // Ensure a non-zero harmonic signature even when orbit sits right on midline
        var ampBase = chi * (Math.abs(deltaR) > 0.08 ? deltaR : (0.35 * (dy >= 0 ? 1 : -1)));
        normCount++;

        for (var i = 0; i < V; i++) {
          var vx = positions[i * 3], vy = positions[i * 3 + 1], vz = positions[i * 3 + 2];
          var d0 = 2 - 2 * (dx * vx + dy * vy + dz * vz);
          if (d0 < maxDist2) {
            extDrive[i] += ampBase * Math.exp(-Math.max(0, d0) * inv2Sig2);
          }
          if (useConj) {
            var dC = 2 - 2 * (dx * vx - dy * vy + dz * vz);
            if (dC < maxDist2) {
              extDrive[i] += 0.65 * ampBase * Math.exp(-Math.max(0, dC) * inv2Sig2);
            }
          }
          if (useAnti) {
            var dA = 2 - 2 * (-dx * vx - dy * vy - dz * vz);
            if (dA < maxDist2) {
              // Antipodal twin injects opposite polarity (epicenter dipole parity)
              extDrive[i] -= 0.65 * ampBase * Math.exp(-Math.max(0, dA) * inv2Sig2);
            }
          }
        }
      }

      if (normCount > 0) {
        var inv = 1 / Math.sqrt(normCount);
        var sumSq = 0;
        for (var j = 0; j < V; j++) {
          var vClamped = clamp(extDrive[j] * inv, -1.35, 1.35);
          extDrive[j] = Math.fround(vClamped);
          sumSq += vClamped * vClamped;
        }
        return Math.fround(Math.sqrt(sumSq / V));
      }
      return 0;
    }

    // Smooth C-infinity field & exact spherical tangent-plane gradient nabla_{S^2} u(r_hat)
    function sampleFieldAndGrad(nx, ny, nz) {
      var len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (len <= 1e-9) return { u: 0, gx: 0, gy: 0, gz: 0 };
      var rx = nx / len, ry = ny / len, rz = nz / len;
      var sig2 = 0.1764; // sigma = 0.42 rad on unit icosphere
      var invSig2 = 1 / sig2;
      var wSum = 0, uSum = 0;
      var wx = 0, wy = 0, wz = 0;
      var ux = 0, uy = 0, uz = 0;
      for (var i = 0; i < V; i++) {
        var vx = positions[i * 3], vy = positions[i * 3 + 1], vz = positions[i * 3 + 2];
        var dot = rx * vx + ry * vy + rz * vz;
        var dist2 = Math.max(0, 2 - 2 * dot);
        if (dist2 > 1.8) continue; // > ~3.2 sigma cutoff
        var w = Math.exp(-dist2 * 0.5 * invSig2);
        var ui = u[i];
        wSum += w;
        uSum += w * ui;
        wx += w * vx; wy += w * vy; wz += w * vz;
        ux += w * ui * vx; uy += w * ui * vy; uz += w * ui * vz;
      }
      if (wSum <= 1e-12) return { u: 0, gx: 0, gy: 0, gz: 0 };
      var uMean = uSum / wSum;
      var invW = 1 / wSum;
      // Exact quotient-rule R^3 gradient: (1/sigma^2) * (sum w_i (u_i - uMean) n_i) / sum w_i
      var gx3 = invSig2 * (ux - uMean * wx) * invW;
      var gy3 = invSig2 * (uy - uMean * wy) * invW;
      var gz3 = invSig2 * (uz - uMean * wz) * invW;
      // Project onto tangent plane orthogonal to r_hat
      var radComp = gx3 * rx + gy3 * ry + gz3 * rz;
      return {
        u: Math.fround(uMean),
        gx: Math.fround(gx3 - radComp * rx),
        gy: Math.fround(gy3 - radComp * ry),
        gz: Math.fround(gz3 - radComp * rz)
      };
    }

    // Exact l = 0..4 spherical-harmonic modal energy decomposition of live mesh field u
    function decomposeSH() {
      var coeffs = new Float32Array(25);
      var quadW = (4 * PI) / V;
      for (var k = 0; k < 25; k++) {
        var acc = 0;
        for (var i = 0; i < V; i++) {
          acc += u[i] * vertexSH[i * 25 + k];
        }
        coeffs[k] = Math.fround(acc * quadW);
      }
      var degE = [0, 0, 0, 0, 0];
      var labels = ['Monopole', 'Dipole', 'Quadrupole', 'Octupole · Quadray', 'Hexadecapole'];
      for (var d = 0; d < 25; d++) {
        var l = SH_BAND_META[d].l;
        degE[l] += coeffs[d] * coeffs[d];
      }
      var total = degE[0] + degE[1] + degE[2] + degE[3] + degE[4];
      var shares = [0, 0, 0, 0, 0];
      var domL = 0, domE = -1;
      for (var li = 0; li < 5; li++) {
        shares[li] = total > 1e-10 ? Math.fround(degE[li] / total) : (li === 0 ? 1 : 0);
        if (degE[li] > domE) {
          domE = degE[li];
          domL = li;
        }
      }
      return {
        coeffs: coeffs,
        energies: degE.map(function (v) { return Math.fround(v); }),
        shares: shares,
        totalEnergy: Math.fround(total),
        dominantL: domL,
        dominantLabel: labels[domL],
        dominantShare: shares[domL],
        dominantPct: Math.round(shares[domL] * 100)
      };
    }

    function injectNode(idx, amp) {
      var i = Math.round(Number(idx || 0));
      if (i < 0 || i >= V) return;
      var a = clamp(Number(amp != null ? amp : 1.0), -2.5, 2.5);
      u[i] = Math.fround(clamp(u[i] + a, -3, 3));
      uPrev[i] = Math.fround(clamp(uPrev[i] + a, -3, 3));
    }

    function injectDirection(nx, ny, nz, amp, spread) {
      var len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (len <= 1e-9) return;
      var dx = nx / len, dy = ny / len, dz = nz / len;
      var a = clamp(Number(amp != null ? amp : 1.0), -2.5, 2.5);
      var sigma2 = Math.pow(clamp(Number(spread != null ? spread : 0.32), 0.08, 1.5), 2);
      for (var i = 0; i < V; i++) {
        var dot = dx * positions[i * 3] + dy * positions[i * 3 + 1] + dz * positions[i * 3 + 2];
        var dist2 = Math.max(0, 2 - 2 * dot); // chord distance squared on unit sphere
        if (dist2 < sigma2 * 9) {
          var g = a * Math.exp(-dist2 / (2 * sigma2));
          u[i] = Math.fround(clamp(u[i] + g, -3, 3));
          uPrev[i] = Math.fround(clamp(uPrev[i] + g, -3, 3));
        }
      }
    }

    function setInnerFromSH(coeffs) {
      var nC = Math.min(25, (coeffs && coeffs.length) ? coeffs.length : 0);
      for (var i = 0; i < V; i++) {
        var off = i * 25;
        var sum = 0;
        for (var k = 0; k < nC; k++) sum += coeffs[k] * vertexSH[off + k];
        uIn[i] = Math.fround(clamp(sum, -2.5, 2.5));
      }
    }

    function step(cfg) {
      cfg = cfg || {};
      var mode = cfg.mode === 'diffusion' ? 'diffusion' : 'wave';
      var boundary = cfg.boundary === 'wavefold' ? 'wavefold' : 'osmosis';
      var hasModeBlend = cfg.modeBlend != null && isFinite(Number(cfg.modeBlend));
      var modeBlend = hasModeBlend ? clamp(Number(cfg.modeBlend), 0, 1) : (mode === 'diffusion' ? 1 : 0);
      var hasBndBlend = cfg.boundaryBlend != null && isFinite(Number(cfg.boundaryBlend));
      var boundaryBlend = hasBndBlend ? clamp(Number(cfg.boundaryBlend), 0, 1) : (boundary === 'wavefold' ? 1 : 0);
      var eta = clamp(Number(cfg.eta != null ? cfg.eta : 0.5), 0, 0.98);
      var visc = clamp(Number(cfg.viscosity != null ? cfg.viscosity : 0.03), 0, 0.4);
      var coupling = clamp(Number(cfg.coupling != null ? cfg.coupling : 0), 0, 0.18);
      var gRad = coupling * clamp(eta * eta, 0.02, 1.0);
      var extGain = clamp(Number(cfg.externalGain != null ? cfg.externalGain : 0.095), 0, 0.16);

      // Guaranteed CFL-stable wave speed (max eigenvalue of degree-6 icosphere Laplacian <= 12)
      var cSpeed = clamp(Number(cfg.speed != null ? cfg.speed : 0.36), 0.05, 0.42);
      var c2 = cSpeed * cSpeed;
      var kappa = clamp(Number(cfg.diffusion != null ? cfg.diffusion : 0.08), 0.005, 0.12);

      var dampOsmosis = 1.15 + 0.45 * eta;
      var dampBlendFactor = dampOsmosis * (1 - boundaryBlend) + 0.65 * boundaryBlend;
      var damp = clamp(visc * dampBlendFactor, 0, 0.45);

      for (var i = 0; i < V; i++) {
        var uC = u[i];
        var nbrs = adj[i];
        var negLu = 0; // -(L u)_i = sum_{j~i} (u_j - u_i)
        for (var m = 0; m < nbrs.length; m++) {
          negLu += u[nbrs[m]] - uC;
        }
        var radialDrive = gRad > 0 ? (gRad * (uIn[i] - uC)) : 0;
        var extTerm = extDrive[i] !== 0 ? (extGain * extDrive[i]) : 0;
        var nextVal;

        if (!hasModeBlend && mode === 'diffusion') {
          nextVal = uC + kappa * negLu + radialDrive + extTerm - (visc * 0.15) * uC;
        } else if (!hasModeBlend && mode === 'wave') {
          nextVal = (2 * uC - (1 - damp) * uPrev[i] + c2 * negLu + radialDrive + extTerm) / (1 + damp);
        } else {
          var diffNext = uC + kappa * negLu + radialDrive + extTerm - (visc * 0.15) * uC;
          var waveNext = (2 * uC - (1 - damp) * uPrev[i] + c2 * negLu + radialDrive + extTerm) / (1 + damp);
          nextVal = (1 - modeBlend) * waveNext + modeBlend * diffNext;
        }

        // Strictly passive C1-smooth sine wavefolding (|f(x)| <= |x| everywhere)
        if (boundaryBlend > 0.01 && Math.abs(nextVal) > 0.85) {
          var foldT = 0.85;
          var foldW = 0.40;
          var sgn = nextVal >= 0 ? 1 : -1;
          var exc = Math.abs(nextVal) - foldT;
          var folded = sgn * (foldT + foldW * Math.sin(exc / foldW));
          var clamped = clamp(nextVal, -2.5, 2.5);
          nextVal = clamped + boundaryBlend * (folded - clamped);
        } else {
          nextVal = clamp(nextVal, -2.5, 2.5);
        }

        uNext[i] = Math.fround(nextVal);
        vel[i] = Math.fround(nextVal - uC);
      }

      var tmp = uPrev;
      uPrev = u;
      u = uNext;
      uNext = tmp;
      stepCount++;

      // Track total energy change for relaxation / pumping regime detection
      var eNow = 0;
      for (var ei = 0; ei < V; ei++) {
        eNow += 0.5 * (u[ei] * u[ei] + vel[ei] * vel[ei]);
      }
      lastDEdt = Math.fround(eNow - prevTotalEnergy);
      prevTotalEnergy = eNow;
      return { step: stepCount, vertexCount: V, edgeCount: E, dEdt: lastDEdt };
    }

    function laplacianEnergy() {
      var dirichlet = 0;
      for (var e = 0; e < E; e++) {
        var diff = u[edges[e * 2]] - u[edges[e * 2 + 1]];
        dirichlet += diff * diff;
      }
      dirichlet *= 0.5; // Exact (1/2) u^T L u

      var kin = 0, pot = 0, sum = 0, peak = 0;
      for (var i = 0; i < V; i++) {
        var ui = u[i], vi = vel[i];
        pot += ui * ui;
        kin += vi * vi;
        sum += ui;
        var au = Math.abs(ui);
        if (au > peak) peak = au;
      }
      var totE = 0.5 * (pot + kin);
      var regime = 'LOCKED';
      if (totE > 1e-4) {
        if (lastDEdt > 0.0025) regime = 'PUMPING';
        else if (lastDEdt < -0.0025) regime = 'ANNEALING';
        else if (0.5 * kin > 0.0015) regime = 'RINGING';
        else regime = 'LOCKED';
      }
      return {
        steps: stepCount,
        vertexCount: V,
        edgeCount: E,
        faceCount: faces.length,
        dirichletEnergy: Math.fround(dirichlet),
        kineticEnergy: Math.fround(0.5 * kin),
        potentialEnergy: Math.fround(0.5 * pot),
        totalEnergy: Math.fround(totE),
        dEdt: lastDEdt,
        regime: regime,
        meanVal: Math.fround(sum / V),
        peakAbs: Math.fround(peak)
      };
    }

    return {
      subdivisions: subdiv,
      vertexCount: V,
      edgeCount: E,
      faceCount: faces.length,
      positions: positions,
      edges: edges,
      adjacency: adj,
      getField: function () { return u; },
      getInnerField: function () { return uIn; },
      getExternalDrive: function () { return extDrive; },
      getVelocity: function () { return vel; },
      reset: reset,
      clearExternalDrive: clearExternalDrive,
      addExternalDrive: addExternalDrive,
      injectTrajectoryDrive: injectTrajectoryDrive,
      sampleFieldAndGrad: sampleFieldAndGrad,
      decomposeSH: decomposeSH,
      injectNode: injectNode,
      injectDirection: injectDirection,
      setInnerFromSH: setInnerFromSH,
      step: step,
      laplacianEnergy: laplacianEnergy
    };
  }

  // Stage 5C-II: Two-way Back-Reaction (Mesh -> Trajectory) with Bipolar Fold Coupling chi in [-1, +1]
  //   chi < 0 : Subtractive / Palindromic Nodal Folding — slides trajectory down -nabla(0.5 u^2) into quiet
  //             nodal valleys (u -> 0) and pinches high-|u| regions inward toward cavity rail rIn.
  //   chi > 0 : Additive / Constructive Crest Lock — climbs +nabla(0.5 u^2) onto antinodal ridges
  //             and expands with the conductive shell surface R*(1 + beta*u).
  //   chi == 0: Zero-allocation passthrough (100% backwards-compatible with free orbits).
  function foldTrajectoryOnMesh(graph, state, points, opts) {
    state = state || {};
    opts = opts || {};
    var chi = clamp(Number(opts.foldCoupling != null ? opts.foldCoupling : (state.foldCoupling || 0)), -1, 1);
    var modes = (graph && typeof graph.decomposeSH === 'function') ? graph.decomposeSH() : null;
    if (!graph || !points || !points.length || Math.abs(chi) <= 1e-4) {
      return {
        active: false,
        points: points || [],
        unwarpedPoints: points || [],
        foldCoupling: 0,
        polarity: 'FREE',
        foldLock: {
          score: 0,
          pct: 0,
          rmsDisplacement: 0,
          maxDisplacement: 0,
          couplingEnergy: 0,
          residualDb: 0,
          uRawRms: 0,
          uFoldedRms: 0,
          polarity: 'FREE'
        },
        modes: modes
      };
    }

    var R = Math.max(0.1, Number(state.r != null ? state.r : 1));
    var rIn = clamp(Number(state.rIn != null ? state.rIn : 0.45), 0, R);
    var lam = clamp(Number(state.collapseLambda || 0), 0, 1);
    var zFlat = Math.max(0.004, 1 - lam);
    var absChi = Math.abs(chi);
    var pol = chi >= 0 ? 1 : -1;
    var polarityLabel = pol > 0 ? 'CREST-LOCK' : 'NODAL-FOLD';
    var minRad = Math.max(0.04, rIn * 0.25);
    var maxRad = R * 1.85;

    var out = new Array(points.length);
    var validCount = 0;
    var sumDisp2 = 0, maxDisp = 0;
    var sumCoupE = 0;
    var sumURaw2 = 0, sumUFold2 = 0;
    var sumRadErr2 = 0;

    for (var i = 0; i < points.length; i++) {
      var pt = points[i];
      if (!pt || !pt.valid) {
        out[i] = pt;
        continue;
      }
      var x = Number(pt.x || 0), y = Number(pt.y || 0), z = Number(pt.z || 0);
      var rad = Math.sqrt(x * x + y * y + z * z);
      if (rad <= 1e-5) {
        out[i] = { x: Math.fround(x), y: Math.fround(y), z: Math.fround(z), valid: true };
        if (pt.i !== undefined) { out[i].i = pt.i; out[i].q = pt.q; }
        continue;
      }
      var rx = x / rad, ry = y / rad, rz = z / rad;
      var s = graph.sampleFieldAndGrad(rx, ry, rz);
      var uVal = s.u;
      sumURaw2 += uVal * uVal;

      // Radial target:
      //   Crest-lock (+): expands with conductive crest R * (1 + 0.16 * u)
      //   Nodal-fold (-): high |u| pinches inward toward cavity rIn, quiet nodes (u ~ 0) stay at shell equilibrium
      var rTarget = pol > 0
        ? (R * (1 + 0.16 * uVal))
        : (rad - Math.min(0.65, Math.abs(uVal) * 0.42) * (rad - rIn));
      var rNew = clamp(rad + absChi * 0.48 * (rTarget - rad), minRad, maxRad);

      // Tangential Chladni folding along +/- nabla_{S^2}(0.5 u^2) = +/- u * nabla_{S^2} u
      var tGain = 0.26 * absChi * pol;
      var tx = rx + tGain * uVal * s.gx;
      var ty = ry + tGain * uVal * s.gy;
      var tz = rz + tGain * uVal * s.gz;
      var tLen = Math.sqrt(tx * tx + ty * ty + tz * tz);
      if (tLen > 1e-9) {
        tx /= tLen; ty /= tLen; tz /= tLen;
      } else {
        tx = rx; ty = ry; tz = rz;
      }

      var nx = Math.fround(tx * rNew);
      var ny = Math.fround(ty * rNew);
      var nz = Math.fround(tz * rNew * (lam > 1e-4 ? zFlat : 1));

      var sAfter = graph.sampleFieldAndGrad(tx, ty, tz);
      sumUFold2 += sAfter.u * sAfter.u;

      var dx = nx - x, dy = ny - y, dz = nz - z;
      var d2 = dx * dx + dy * dy + dz * dz;
      var d = Math.sqrt(d2);
      sumDisp2 += d2;
      if (d > maxDisp) maxDisp = d;
      var rErr = rTarget - rNew;
      sumRadErr2 += rErr * rErr;
      sumCoupE += 0.5 * absChi * (rTarget - rad) * (rTarget - rad);
      validCount++;

      var np = { x: nx, y: ny, z: nz, valid: true };
      if (pt.i !== undefined) { np.i = pt.i; np.q = pt.q; }
      out[i] = np;
    }

    var invN = validCount > 0 ? (1 / validCount) : 0;
    var rmsDisp = Math.sqrt(sumDisp2 * invN);
    var uRawRms = Math.sqrt(sumURaw2 * invN);
    var uFoldRms = Math.sqrt(sumUFold2 * invN);
    var radErrRms = Math.sqrt(sumRadErr2 * invN) / R;

    // Fold Lock score in [0, 1]: rewards low nodal residual (when chi<0) or high crest alignment (when chi>0)
    var fieldGain = pol < 0
      ? (uRawRms > 1e-5 ? clamp(1 - (uFoldRms / (uRawRms + 1e-5)), 0, 1) : 1)
      : (uRawRms > 1e-5 ? clamp(uFoldRms / (uRawRms + 1e-5), 0, 1.5) / 1.5 : 0.5);
    var radialAlign = 1 / (1 + radErrRms * 2.5);
    var score = clamp(0.55 * radialAlign + 0.45 * fieldGain, 0, 1);
    var residualDb = radErrRms > 1e-6 ? (20 * Math.log10(radErrRms)) : -60;

    return {
      active: true,
      points: out,
      unwarpedPoints: points,
      foldCoupling: Math.fround(chi),
      polarity: polarityLabel,
      foldLock: {
        score: Math.fround(score),
        pct: Math.round(score * 100),
        rmsDisplacement: Math.fround(rmsDisp),
        maxDisplacement: Math.fround(maxDisp),
        couplingEnergy: Math.fround(sumCoupE * invN),
        residualDb: Math.fround(clamp(residualDb, -60, 20)),
        uRawRms: Math.fround(uRawRms),
        uFoldedRms: Math.fround(uFoldRms),
        polarity: polarityLabel
      },
      modes: modes
    };
  }

  // Stage 5C-III: Cross-Dimensional Two-Way Bridge (3D Conductive Mesh + Trace <-> 2D Eikonal Tank)
  //   Downward: 3D trajectory crossings near the Archimedes slice plane z0 inject ripples into 2D Tank.
  //   Upward:   2D Tank wavefront along the cavity/shell ring couples into the 3D Mesh latitude band z0.
  function coupleMeshToTank(tank, graph, state, points, opts) {
    state = state || {};
    opts = opts || {};
    var chi = clamp(Number(opts.foldCoupling != null ? opts.foldCoupling : (state.foldCoupling || 0)), -1, 1);
    var tankExcite = clamp(Number(opts.tankExcite != null ? opts.tankExcite : (state.tankExcite || 0)), -1, 1);
    var activeStrength = Math.max(Math.abs(chi), Math.abs(tankExcite));
    if (!tank || !graph || activeStrength <= 1e-4) {
      return { active: false, crossings: 0, meshToTankInjections: 0, tankToMeshRms: 0 };
    }

    var R = Math.max(0.1, Number(state.r != null ? state.r : 1));
    var rIn = clamp(Number(state.rIn != null ? state.rIn : 0.45), 0, R);
    var eta = clamp(rIn / R, 0.05, 0.96);
    var zNorm = clamp(Number(opts.zNorm != null ? opts.zNorm : (state.archimedesZNorm || 0)), -1, 1);
    var z0 = zNorm * R;
    var bandHalf = 0.28 * R;
    var archMode = opts.archSpecMode || state.archSpecMode || 'null';
    var archSign = archMode === 'null' ? -1 : 1;

    // 1. Downward (3D Trace -> 2D Eikonal Tank): crossings near z = z0 drop CFL-safe pulses
    var crossings = 0;
    var injections = 0;
    if (points && points.length && typeof tank.injectPulse === 'function') {
      var stride = Math.max(1, Math.floor(points.length / 32));
      var driveAmp = clamp((chi !== 0 ? chi : tankExcite) * 0.22, -0.35, 0.35);
      for (var i = 0; i < points.length && injections < 6; i += stride) {
        var pt = points[i];
        if (!pt || !pt.valid) continue;
        var dz = Math.abs((pt.z || 0) - z0);
        if (dz <= bandHalf) {
          crossings++;
          var nx = clamp((pt.x || 0) / R, -0.92, 0.92);
          var ny = clamp((pt.y || 0) / R, -0.92, 0.92);
          var weight = 1 - (dz / bandHalf);
          tank.injectPulse(nx, ny, driveAmp * weight, 0.11);
          injections++;
        }
      }
    }

    // 2. Upward (2D Eikonal Tank -> 3D Conductive Mesh latitude band near zNorm)
    var gridN = tank.size || 0;
    var tField = typeof tank.getField === 'function' ? tank.getField() : null;
    var V = graph.vertexCount || 0;
    var pos = graph.positions;
    var tankToMeshRms = 0;
    if (gridN > 4 && tField && V > 0 && pos && typeof graph.addExternalDrive === 'function') {
      var upArr = new Float32Array(V);
      var sumSq = 0, hitV = 0;
      var half = (gridN - 1) * 0.5;
      var rhoSample = clamp(0.5 * (eta + 0.92), 0.25, 0.92);
      for (var v = 0; v < V; v++) {
        var vx = pos[v * 3], vy = pos[v * 3 + 1], vz = pos[v * 3 + 2];
        var latDist = Math.abs(vz - zNorm);
        if (latDist > 0.52) continue;
        var latW = Math.exp(-(latDist * latDist) / (2 * 0.22 * 0.22));
        var phi = Math.atan2(vy, vx);
        var gx = clamp(Math.round(half + rhoSample * Math.cos(phi) * half), 0, gridN - 1);
        var gy = clamp(Math.round(half + rhoSample * Math.sin(phi) * half), 0, gridN - 1);
        var tv = tField[gy * gridN + gx] || 0;
        var contrib = archSign * activeStrength * 0.55 * latW * tv;
        upArr[v] = Math.fround(clamp(contrib, -1.0, 1.0));
        sumSq += upArr[v] * upArr[v];
        hitV++;
      }
      graph.addExternalDrive(upArr, 1.0);
      tankToMeshRms = hitV > 0 ? Math.sqrt(sumSq / hitV) : 0;
    }

    return {
      active: true,
      crossings: crossings,
      meshToTankInjections: injections,
      tankToMeshRms: Math.fround(tankToMeshRms)
    };
  }

  // Stage 5C: Pure single-frame step coupling 25-band Y_l^m spectrum + eta^l hollow-shell filter
  // into the Graph Laplacian conductive icosphere wireframe (shared by Scene3D and Node tests).
  function conductiveMeshFrame(graph, state, playT, opts) {
    state = state || {};
    opts = opts || {};
    var R = Math.max(0.1, Number(state.r != null ? state.r : 1));
    var rIn = clamp(Number(state.rIn != null ? state.rIn : 0), 0, R);
    var eta = rIn / R;
    var sigma = clamp(Math.round(Number(state.sentinelOctave || 0)), -24, 64);
    var transferSigma = clamp(sigma, -12, 12);
    var mode = (opts.mode || state.conductiveMode) === 'diffusion' ? 'diffusion' : 'wave';
    var boundary = (opts.boundary || state.conductiveBoundary) === 'wavefold' ? 'wavefold' : 'osmosis';
    var hold = opts.hold != null
      ? !!opts.hold
      : ((state.conductiveHoldGate != null && Number(state.conductiveHoldGate) >= 0.5) || !!state.conductiveHold);
    var meshExcite = clamp(Number(opts.meshExcite != null ? opts.meshExcite : (state.meshExcite || 0)), -1, 1);
    var viscosity = clamp(
      opts.viscosity != null ? Number(opts.viscosity)
      : (state.conductiveViscosity != null ? Number(state.conductiveViscosity) : 0.028),
      0.002, 0.16
    );
    var coupling = clamp(
      opts.coupling != null ? Number(opts.coupling)
      : (state.conductiveCoupling != null ? Number(state.conductiveCoupling) : 0.09),
      0, 0.18
    );

    var spec = opts.spectrum || sphericalHarmonicSpectrum(state, { maxL: 4, samples: 128, points: opts.points });
    var transfer = shellMultipoleTransfer(spec.coeffs, eta, transferSigma);
    var ssMesh = stateSpaceScale(state);
    var effCoupling = coupling <= 1e-6 ? 0 : clamp(coupling * ssMesh.radiancePotential, 0.005, 0.18);
    var effSpeed = clamp(0.35 * ssMesh.pdeStepScale, 0.06, 0.42);
    var effDiff = clamp(0.075 * ssMesh.pdeStepScale, 0.008, 0.12);
    var shouldStep = opts.step != null ? (opts.step !== false) : (!state.staticMode && !hold);
    var foldCoupling = clamp(
      opts.foldCoupling != null ? Number(opts.foldCoupling) : Number(state.foldCoupling || 0),
      -1, 1
    );
    var modeBlend = opts.modeBlend != null
      ? clamp(Number(opts.modeBlend), 0, 1)
      : (state.conductiveModeBlend != null ? clamp(Number(state.conductiveModeBlend), 0, 1) : null);
    var boundaryBlend = opts.boundaryBlend != null
      ? clamp(Number(opts.boundaryBlend), 0, 1)
      : (state.conductiveBoundaryBlend != null ? clamp(Number(state.conductiveBoundaryBlend), 0, 1) : null);

    var traceDriveRms = 0;
    var tankBridge = null;
    if (graph) {
      graph.setInnerFromSH(transfer.inner);
      if (typeof graph.injectTrajectoryDrive === 'function') {
        if (Math.abs(foldCoupling) > 1e-4 && opts.points && opts.points.length) {
          traceDriveRms = graph.injectTrajectoryDrive(opts.points, {
            R: R,
            rIn: rIn,
            foldCoupling: foldCoupling,
            kleinMorph: state.kleinMorph || 0,
            archSpecMode: state.archSpecMode || 'null'
          });
        } else if (typeof graph.clearExternalDrive === 'function') {
          graph.clearExternalDrive();
        }
      }
      if (opts.tank && (Math.abs(foldCoupling) > 1e-4 || Math.abs(state.tankExcite || 0) > 1e-4)) {
        tankBridge = coupleMeshToTank(opts.tank, graph, state, opts.points, {
          foldCoupling: foldCoupling,
          zNorm: state.archimedesZNorm || 0,
          archSpecMode: state.archSpecMode || 'null'
        });
      }
      // Trajectory-guided automated 3D impulse / virtual bow (replaces manual Shift+Click / Ping;
      // also stacks static Dirichlet tension while Hold Gate is active!)
      if (Math.abs(meshExcite) > 0.02 && typeof graph.injectDirection === 'function') {
        var mx = 0.577, my = 0.577, mz = 0.577;
        var srcPts = opts.points || state.points;
        if (srcPts && srcPts.length > 2) {
          var mIdx = clamp(Math.round(frac(Number(playT || 0)) * (srcPts.length - 1)), 0, srcPts.length - 1);
          var mp = srcPts[mIdx];
          if (mp && mp.valid) {
            var mRad = Math.sqrt((mp.x || 0) * (mp.x || 0) + (mp.y || 0) * (mp.y || 0) + (mp.z || 0) * (mp.z || 0));
            if (mRad > 1e-4) {
              mx = mp.x / mRad; my = mp.y / mRad; mz = mp.z / mRad;
            }
          }
        }
        graph.injectDirection(mx, my, mz, meshExcite * 0.24, 0.30);
      }
      if (shouldStep) {
        graph.step({
          mode: mode,
          boundary: boundary,
          modeBlend: modeBlend,
          boundaryBlend: boundaryBlend,
          eta: eta,
          viscosity: viscosity,
          coupling: effCoupling,
          speed: effSpeed,
          diffusion: effDiff
        });
      }
    }
    var metrics = graph ? graph.laplacianEnergy() : {
      steps: 0, vertexCount: 0, edgeCount: 0, faceCount: 0,
      dirichletEnergy: 0, kineticEnergy: 0, potentialEnergy: 0, totalEnergy: 0,
      dEdt: 0, regime: 'LOCKED', meanVal: 0, peakAbs: 0
    };
    var modes = (graph && typeof graph.decomposeSH === 'function') ? graph.decomposeSH() : null;
    var radialFluxMean = 0;
    if (graph && graph.vertexCount > 0) {
      var uFld = graph.getField();
      var uInFld = graph.getInnerField();
      var fSum = 0;
      for (var fi = 0; fi < graph.vertexCount; fi++) {
        fSum += Math.abs(uInFld[fi] - uFld[fi]);
      }
      radialFluxMean = fSum / graph.vertexCount;
    }
    var potentialNorm = clamp(Math.tanh(Math.max(0, metrics.dirichletEnergy) * 0.14), 0, 1);
    var kineticNorm = clamp(Math.tanh(Math.max(0, metrics.kineticEnergy) * 0.70), 0, 1);
    var fluxNorm = clamp(Math.tanh(Math.max(0, radialFluxMean) * 0.85), 0, 1);
    var glassHeat = clamp(0.42 * potentialNorm + 0.43 * kineticNorm + 0.30 * fluxNorm, 0, 1);
    var glassPolarity = clamp(metrics.meanVal || 0, -1, 1);

    return {
      eta: Math.fround(eta),
      mode: mode,
      boundary: boundary,
      hold: hold,
      viscosity: Math.fround(viscosity),
      coupling: Math.fround(coupling),
      spectrum: spec,
      transfer: transfer,
      metrics: metrics,
      radialFluxMean: Math.fround(radialFluxMean),
      potentialNorm: Math.fround(potentialNorm),
      kineticNorm: Math.fround(kineticNorm),
      fluxNorm: Math.fround(fluxNorm),
      glassHeat: Math.fround(glassHeat),
      glassPolarity: Math.fround(glassPolarity),
      dominantBand: spec.dominantBand,
      modes: modes,
      dEdt: metrics.dEdt != null ? metrics.dEdt : 0,
      regime: metrics.regime || 'LOCKED',
      foldCoupling: Math.fround(foldCoupling),
      traceDriveRms: Math.fround(traceDriveRms),
      tankBridge: tankBridge,
      quadrayPct: Math.round((spec.quadrayAlignment || 0) * 100),
      transmissionPct: Math.round((transfer.transmissionRatio || 0) * 100),
      radiancePotential: ssMesh.radiancePotential,
      radianceFlux: ssMesh.radianceFlux,
      stateSpace: ssMesh
    };
  }

  // ---- Stage 5D (§5.8): Wormhole Windchime Throats, Archimedes' Napkin-Ring Seed,
  //      BitWave W(N)->W(N/2) Sawtooth Compaction & Multi-Throat Graph Laplacian ----

  // Constant-volume hyperbola for a sphere of radius R bored by cylindrical throat r0:
  //   V_throat = (4/3)*pi*(R^2 - r0^2)^(3/2) = (4/3)*pi*H^3  =>  Lock V === Lock Pipe Half-Height H!
  //   R(r0) = sqrt(H^2 + r0^2)  (exact Ellis-Bronnikov wormhole throat flare hyperbola)
  function solveThroatLockVR(r0, lockedH) {
    var rad = Math.max(0, Number(r0 || 0));
    var h0 = Math.max(0.05, Number(lockedH != null ? lockedH : 0.70710678));
    return Math.sqrt(h0 * h0 + rad * rad);
  }

  // §5.8 Archimedes' Napkin-Ring / Wormhole Chime-Pipe Derivative Ladder
  // Seed: V_throat(R, r0) = (4/3)*pi*(R^2 - r0^2)^(3/2) = (4/3)*pi*H^3 = (4/3)*pi*R^3*(1 - eta^2)^(3/2)
  // Key invariants:
  //   - dV/dR = +4*pi*R*H = +A_zone (outer spherical zone area)
  //   - dV/dr0 = -4*pi*r0*H = -A_pipe (inner cylindrical throat wall area)
  //   - Lock-V Jacobian: dR/dr0|_V = r0/R = eta (dipole l=1, matching sliceCalculus2D)
  //   - Exact -3 dB half-power peak at eta = 1/sqrt(2): d^2V/dr0^2 === 0, A_pipe = 2*pi*R^2 (50% of 4*pi*R^2),
  //     and pipe aspect ratio H/r0 === 1.000 (1:1 square chime cylinder)!
  function throatCalculus(state, opts) {
    state = state || {};
    opts = opts || {};
    var R = Math.max(0, Number(state.r != null ? state.r : 1));
    var r0 = Math.max(0, Number(state.rIn != null ? state.rIn : (state.r0 != null ? state.r0 : 0.5)));
    var dR = Number(opts.dR || 0);
    var dr0 = Number(opts.dr0 != null ? opts.dr0 : (opts.dr || 0));
    var dTheta = Number(opts.dTheta || 0);
    var eps = opts.epsBoundary != null ? opts.epsBoundary : 1e-6;

    var eta = R > eps ? (r0 / R) : 0;
    var eta2 = eta * eta;
    var diffSq = R * R - r0 * r0;
    var inverted = r0 > R + eps;
    var H = diffSq > 0 ? Math.sqrt(diffSq) : 0;
    var height = 2 * H;
    var V = inverted
      ? (-UNIT_SPHERE_V0 * Math.pow(-diffSq, 1.5))
      : (UNIT_SPHERE_V0 * H * H * H);

    var aZone = 4 * PI * R * H;
    var aPipe = 4 * PI * r0 * H;
    var aSphere = 4 * PI * R * R;
    var areaParityRatio = (R > eps && !inverted) ? (aPipe / aSphere) : 0;
    var areaParityDb = areaParityRatio > 1e-12 ? (10 * Math.log10(areaParityRatio)) : -Infinity;
    var pipeAspect = (r0 > eps && !inverted) ? (H / r0) : Infinity;

    var d1R = inverted ? 0 : aZone;
    var d1r0 = inverted ? 0 : -aPipe;

    var d2R = H > eps ? (4 * PI * (2 * R * R - r0 * r0) / H) : Infinity;
    var d2r0 = H > eps ? (4 * PI * (2 * r0 * r0 - R * R) / H) : Infinity;
    var d2Mixed = H > eps ? (-4 * PI * R * r0 / H) : -Infinity;

    var dV = d1R * dR + d1r0 * dr0;
    var dEta = R > eps ? ((dr0 - eta * dR) / R) : 0;
    var scaleRate = R > eps ? (3 * (dR / R)) : 0;
    var isHalfPowerPeak = !inverted && Math.abs(eta - Math.SQRT1_2) <= 0.008;

    var boundaryState = (R <= eps) ? 'degenerate_R0'
      : (inverted ? 'inverted_polarity'
        : (eta <= eps ? 'solid_ball'
          : (H <= eps * Math.max(1, R) ? 'pinched_sentinel'
            : (isHalfPowerPeak ? 'half_power_peak' : 'normal'))));

    var sensitivity, shapeRate, dVOverV, sentinelHex = null;
    if (boundaryState === 'solid_ball') {
      sensitivity = 0;
      shapeRate = 0;
      dVOverV = scaleRate;
    } else if (boundaryState === 'pinched_sentinel' || Math.abs(V) <= 1e-12) {
      sensitivity = Infinity;
      shapeRate = dEta === 0 ? 0 : (dEta > 0 ? -Infinity : Infinity);
      dVOverV = dV === 0 ? 0 : (dV > 0 ? Infinity : -Infinity);
      sentinelHex = Number.isFinite(dVOverV) ? null : bitInspect(dVOverV).hex;
    } else {
      sensitivity = (3 * eta) / (1 - eta2);
      shapeRate = -sensitivity * dEta;
      dVOverV = scaleRate + shapeRate;
    }

    // Longitudinal pipe standing-wave modes k_q = q * pi / (2H)
    var pipeModes = [];
    for (var q = 1; q <= 4; q++) {
      pipeModes.push(H > eps ? Math.fround((q * PI) / height) : Infinity);
    }

    // Hypergeometric Lock-V series R(eta) = H * (1 - eta^2)^(-1/2) = H * 1F0(1/2; ; eta^2)
    var hypTerms = [];
    var term = 1.0, sum = 0;
    var maxK = clamp(Math.round(opts.hyperTerms || 6), 1, 10);
    for (var k = 0; k <= maxK; k++) {
      if (k > 0) term *= ((0.5 + (k - 1)) / k) * eta2;
      sum += term;
      var approxR = H * sum;
      hypTerms.push({
        k: k,
        approxR: approxR,
        relError: R > eps ? Math.abs(approxR - R) / R : 0
      });
    }

    return {
      R: R,
      r0: r0,
      H: H,
      height: height,
      eta: eta,
      V: V,
      V0Ratio: V / UNIT_SPHERE_V0,
      boundaryState: boundaryState,
      invertedPolarity: inverted,
      isHalfPowerPeak: isHalfPowerPeak,
      areaZone: aZone,
      areaPipe: aPipe,
      areaSphere: aSphere,
      areaParityRatio: areaParityRatio,
      areaParityDb: areaParityDb,
      pipeAspect: pipeAspect,
      pipeModes: pipeModes,
      d1: {
        dR: d1R,
        dr0: d1r0,
        jacobian: eta
      },
      d2: {
        dR2: d2R,
        dr02: d2r0,
        dRdr0: d2Mixed
      },
      dynamics: {
        dV: dV,
        dEta: dEta,
        scaleRate: scaleRate,
        sensitivity: sensitivity,
        shapeRate: shapeRate,
        dVOverV: dVOverV,
        dVOverVSentinel: sentinelHex,
        isLockedV: Math.abs(dV) <= 1e-9,
        complexFreq: { re: dVOverV, im: dTheta }
      },
      hypergeometric: hypTerms
    };
  }

  // §5.8 BitWave Sine Preset Compaction R = W(N) -> R = W(N/2) & +X (0001) Camera PoV Sawtooth Duality
  // Taking a full N-nibble BitWave Sine (default N=32, 128-bit) and keeping the 0001-facing front
  // hemisphere (cos(theta) >= 0: first quarter [0..N/4) + last quarter [3N/4..N)) compacts W(N)->W(N/2)
  // into exact hex '89ACDEEF00112356' — rising 0x8->0xF, plunging vertically 1111->0000 through infinity
  // at the center seam, and rising 0x0->0x8 — identical to the 4-Bit Orbit + Sawtooth Wrap viewed from +X (0001)!
  function bitwaveCompactSaw(opts) {
    opts = opts || {};
    var fullNibblesCount = clamp(Math.round(opts.fullNibbles || 32), 8, 64);
    fullNibblesCount = Math.max(8, fullNibblesCount - (fullNibblesCount % 4));
    var bins = clamp(Math.round(opts.bins || 128), 32, 512);

    var fullNibbles;
    var fullHex = '';
    if (opts.hex) {
      var p = parseHexNibbles(opts.hex);
      fullNibbles = p.nibbles;
      fullHex = p.hex;
      fullNibblesCount = fullNibbles.length;
    } else {
      fullNibbles = new Uint8Array(fullNibblesCount);
      for (var i = 0; i < fullNibblesCount; i++) {
        var val = Math.round(7.5 * (1 + Math.sin((TAU * i) / fullNibblesCount)));
        var nib = clamp(val, 0, 15);
        fullNibbles[i] = nib;
        fullHex += nib.toString(16).toUpperCase();
      }
    }

    var qLen = Math.max(2, Math.floor(fullNibblesCount / 4));
    var compactLen = qLen * 2;
    var compactNibbles = new Uint8Array(compactLen);
    var compactHex = '';
    for (var j = 0; j < qLen; j++) {
      var nLeft = fullNibbles[j];
      var nRight = fullNibbles[fullNibblesCount - qLen + j];
      compactNibbles[j] = nLeft;
      compactNibbles[qLen + j] = nRight;
    }
    for (var c = 0; c < compactLen; c++) {
      compactHex += compactNibbles[c].toString(16).toUpperCase();
    }

    var fullWave = sampleCyclicMonotoneNibbles(fullNibbles, bins);
    var compactWave = sampleCyclicMonotoneNibbles(compactNibbles, bins);

    // Ideal bipolar wrapped sawtooth & +X (0001) front-hemisphere Bow PoV projection aligned to the
    // exact discrete F->0 midpoint cliff u_cliff = (qLen - 0.5) / compactLen (matches BitWave ∞ cursor!).
    var cliffU = (qLen - 0.5) / compactLen;
    var idealSaw = new Float32Array(bins);
    var povBowSaw = new Float32Array(bins);
    var dotSaw = 0, dotPov = 0, normC = 0, normS = 0, normP = 0;
    for (var b = 0; b < bins; b++) {
      var u = b / bins; // [0, 1)
      var sawVal, povVal;
      if (u < cliffU) {
        var sPos = u / cliffU;
        sawVal = sPos;
        povVal = Math.sin(0.5 * PI * sPos); // 0° -> +90° (+X 0001 upper front quadrant)
      } else {
        var sNeg = (u - cliffU) / (1 - cliffU);
        sawVal = sNeg - 1;
        povVal = -Math.cos(0.5 * PI * sNeg); // -90° -> 0° (+X 0001 lower front quadrant)
      }
      idealSaw[b] = Math.fround(sawVal);
      povBowSaw[b] = Math.fround(povVal);
      dotSaw += compactWave[b] * sawVal;
      dotPov += compactWave[b] * povVal;
      normC += compactWave[b] * compactWave[b];
      normS += sawVal * sawVal;
      normP += povVal * povVal;
    }
    var sawCorrelation = (normC > 1e-9 && normS > 1e-9) ? (dotSaw / Math.sqrt(normC * normS)) : 0;
    var povCorrelation = (normC > 1e-9 && normP > 1e-9) ? (dotPov / Math.sqrt(normC * normP)) : 0;

    return {
      fullBits: fullNibblesCount * 4,
      compactBits: compactLen * 4,
      fullNibbles: fullNibbles,
      fullHex: fullHex,
      compactNibbles: compactNibbles,
      compactHex: compactHex,
      cliffU: Math.fround(cliffU),
      cliffLeftNibble: compactNibbles[qLen - 1],
      cliffRightNibble: compactNibbles[qLen],
      cliffDrop: compactNibbles[qLen - 1] - compactNibbles[qLen],
      bins: bins,
      fullWave: fullWave,
      compactWave: compactWave,
      idealSaw: idealSaw,
      povBowSaw: povBowSaw,
      sawCorrelation: Math.fround(sawCorrelation),
      povCorrelation: Math.fround(povCorrelation)
    };
  }

  // §5.8 Multi-Throat Wormhole Windchime Conductive Graph Laplacian (Genus g = M - 1)
  // Connects two circular conductive sheets (Top +H, Bottom -H) via M discrete resonant throat pipes
  // (M = 6 Hexagonal Windchime, 4 Quadray, 2 Antipodal 1000<->0001, or 1 Axial Napkin-Ring Bore).
  // Strictly symmetric weighted Laplacian (L = D - A, L*1 = 0, Gershgorin degree <= 6.0 => CFL-stable)
  // satisfying Discrete Gauss's Law at every throat mouth with alternating +/- flux balance!
  function createWormholeWindchimeGraph(opts) {
    opts = opts || {};
    var throatCount = clamp(Math.round(opts.throats != null ? opts.throats : 6), 1, 8);
    if (throatCount === 3 || throatCount === 5 || throatCount === 7) throatCount = 6;
    var rings = 4;
    var sectors = 24;
    var pipeSegs = clamp(Math.round(opts.pipeSegs != null ? opts.pipeSegs : 6), 3, 12);
    var ringRadii = [0.28, 0.56, 0.80, 1.0];
    var mouthRingIdx = 1; // r = 0.56: interior ring surrounded cleanly by sheet edges for Gauss loops

    var sheetVerts = 1 + rings * sectors; // 97 vertices per sheet
    var topOffset = 0;
    var botOffset = sheetVerts;
    var pipeOffset = sheetVerts * 2;
    var V = sheetVerts * 2 + throatCount * pipeSegs;

    // Normalized 3D layout metadata: x, z in [-1, 1], yNorm in [-1, +1] (+1 top sheet, -1 bottom sheet)
    var posX = new Float32Array(V);
    var posZ = new Float32Array(V);
    var posY = new Float32Array(V);
    var nodeKind = new Uint8Array(V); // 0 = top sheet, 1 = bottom sheet, 2 = throat pipe

    function sheetIdx(isBot, rIdx, sIdx) {
      var base = isBot ? botOffset : topOffset;
      if (rIdx < 0) return base; // center vertex
      var s = ((sIdx % sectors) + sectors) % sectors;
      return base + 1 + rIdx * sectors + s;
    }

    for (var side = 0; side < 2; side++) {
      var yS = side === 0 ? 1 : -1;
      var cIdx = sheetIdx(side === 1, -1, 0);
      posX[cIdx] = 0; posZ[cIdx] = 0; posY[cIdx] = yS; nodeKind[cIdx] = side;
      for (var r = 0; r < rings; r++) {
        var rad = ringRadii[r];
        for (var s = 0; s < sectors; s++) {
          var ang = (TAU * s) / sectors;
          var idx = sheetIdx(side === 1, r, s);
          posX[idx] = Math.cos(ang) * rad;
          posZ[idx] = Math.sin(ang) * rad;
          posY[idx] = yS;
          nodeKind[idx] = side;
        }
      }
    }

    var edgeA = [];
    var edgeB = [];
    var edgeW = [];
    var edgeKind = []; // 0 = top sheet, 1 = bottom sheet, 2 = throat pipe
    var adj = new Array(V);
    for (var ai = 0; ai < V; ai++) adj[ai] = [];

    function addEdge(a, b, w, kind) {
      edgeA.push(a);
      edgeB.push(b);
      edgeW.push(w);
      edgeKind.push(kind);
      adj[a].push({ to: b, w: w, kind: kind });
      adj[b].push({ to: a, w: w, kind: kind });
    }

    // Build both circular conductive sheet graphs.
    // Center spokes use weight 6/sectors = 0.25 so weighted degree at center is 6.0 (strict Gershgorin bound <= 12).
    var centerSpokeW = 6 / sectors;
    for (var sh = 0; sh < 2; sh++) {
      var isB = sh === 1;
      var centerV = sheetIdx(isB, -1, 0);
      for (var s0 = 0; s0 < sectors; s0++) {
        addEdge(centerV, sheetIdx(isB, 0, s0), centerSpokeW, sh);
      }
      for (var rr = 0; rr < rings; rr++) {
        for (var ss = 0; ss < sectors; ss++) {
          var cur = sheetIdx(isB, rr, ss);
          var nxt = sheetIdx(isB, rr, ss + 1);
          addEdge(cur, nxt, 0.85, sh);
          if (rr < rings - 1) {
            addEdge(cur, sheetIdx(isB, rr + 1, ss), 0.90, sh);
          }
        }
      }
    }

    // Splice M resonant wormhole throat pipes connecting top mouths <-> bottom mouths
    var throats = [];
    var basePipeW = 1.15;
    for (var k = 0; k < throatCount; k++) {
      var topMouth, botMouth, mx, mz, angT;
      if (throatCount === 1) {
        topMouth = sheetIdx(false, -1, 0);
        botMouth = sheetIdx(true, -1, 0);
        mx = 0; mz = 0; angT = 0;
      } else {
        var sec = Math.round((k * sectors) / throatCount) % sectors;
        topMouth = sheetIdx(false, mouthRingIdx, sec);
        botMouth = sheetIdx(true, mouthRingIdx, sec);
        mx = posX[topMouth];
        mz = posZ[topMouth];
        angT = (TAU * sec) / sectors;
      }
      var polarity = (k % 2 === 0) ? 1 : -1;
      var pipeNodes = [];
      var prev = topMouth;
      for (var p = 0; p < pipeSegs; p++) {
        var pIdx = pipeOffset + k * pipeSegs + p;
        var fracY = 1 - (2 * (p + 1)) / (pipeSegs + 1); // +1 .. -1 strictly interior
        posX[pIdx] = mx;
        posZ[pIdx] = mz;
        posY[pIdx] = fracY;
        nodeKind[pIdx] = 2;
        pipeNodes.push(pIdx);
        addEdge(prev, pIdx, basePipeW, 2);
        prev = pIdx;
      }
      addEdge(prev, botMouth, basePipeW, 2);

      throats.push({
        idx: k,
        angle: angT,
        x: mx,
        z: mz,
        polarity: polarity,
        topMouth: topMouth,
        botMouth: botMouth,
        pipeNodes: pipeNodes
      });
    }

    var E = edgeA.length;
    var edges = new Uint16Array(E * 2);
    var edgeWeights = new Float32Array(E);
    var edgeKinds = new Uint8Array(E);
    for (var ei = 0; ei < E; ei++) {
      edges[ei * 2] = edgeA[ei];
      edges[ei * 2 + 1] = edgeB[ei];
      edgeWeights[ei] = edgeW[ei];
      edgeKinds[ei] = edgeKind[ei];
    }

    var u = new Float32Array(V);
    var uPrev = new Float32Array(V);
    var uNext = new Float32Array(V);
    var vel = new Float32Array(V);
    var stepCount = 0;

    function reset() {
      u.fill(0);
      uPrev.fill(0);
      uNext.fill(0);
      vel.fill(0);
      stepCount = 0;
    }

    function injectNode(idx, amp) {
      var i = Math.round(Number(idx || 0));
      if (i < 0 || i >= V) return;
      var a = clamp(Number(amp != null ? amp : 1.0), -2.5, 2.5);
      u[i] = Math.fround(clamp(u[i] + a, -3, 3));
      uPrev[i] = Math.fround(clamp(uPrev[i] + a, -3, 3));
    }

    function pingThroat(throatIdx, amp) {
      var k = ((Math.round(Number(throatIdx || 0)) % throatCount) + throatCount) % throatCount;
      var th = throats[k];
      var a = clamp(Number(amp != null ? amp : 1.25), -2.5, 2.5) * th.polarity;
      // Inject dipole pulse along the pipe (+ at upper half, - at lower half) conserving net graph charge
      var half = Math.floor(th.pipeNodes.length / 2);
      for (var i = 0; i < th.pipeNodes.length; i++) {
        var sgn = i < half ? 1 : -1;
        var ni = th.pipeNodes[i];
        u[ni] = Math.fround(clamp(u[ni] + sgn * a, -3, 3));
        uPrev[ni] = Math.fround(clamp(uPrev[ni] + sgn * a * 0.85, -3, 3));
      }
      u[th.topMouth] = Math.fround(clamp(u[th.topMouth] + 0.65 * a, -3, 3));
      u[th.botMouth] = Math.fround(clamp(u[th.botMouth] - 0.65 * a, -3, 3));
    }

    function pingPoint(nx, ny, nz, amp) {
      var best = 0, bestD2 = Infinity;
      for (var i = 0; i < V; i++) {
        var dx = posX[i] - nx, dy = posY[i] - ny, dz = posZ[i] - nz;
        var d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < bestD2) { bestD2 = d2; best = i; }
      }
      var a = clamp(Number(amp != null ? amp : 1.35), -2.5, 2.5);
      // Smooth Gaussian splash around nearest vertex
      for (var j = 0; j < V; j++) {
        var jx = posX[j] - posX[best], jy = posY[j] - posY[best], jz = posZ[j] - posZ[best];
        var jd2 = jx * jx + jy * jy + jz * jz;
        if (jd2 < 0.22) {
          var g = a * Math.exp(-jd2 / 0.045);
          u[j] = Math.fround(clamp(u[j] + g, -3, 3));
          uPrev[j] = Math.fround(clamp(uPrev[j] + g, -3, 3));
        }
      }
      return best;
    }

    function step(cfg) {
      cfg = cfg || {};
      var mode = cfg.mode === 'diffusion' ? 'diffusion' : 'wave';
      var boundary = cfg.boundary === 'wavefold' ? 'wavefold' : 'osmosis';
      var visc = clamp(Number(cfg.viscosity != null ? cfg.viscosity : 0.025), 0, 0.35);
      var pipeScale = clamp(Number(cfg.pipeConductance != null ? cfg.pipeConductance : 1.0), 0.2, 1.45);
      var cSpeed = clamp(Number(cfg.speed != null ? cfg.speed : 0.34), 0.05, 0.40);
      var c2 = cSpeed * cSpeed;
      var kappa = clamp(Number(cfg.diffusion != null ? cfg.diffusion : 0.07), 0.005, 0.10);

      // Optional zero-DC BitWave alternating dipole flux pump across all M throats
      var pumpProfile = cfg.pumpProfile;
      var pumpAmp = clamp(Number(cfg.pumpAmp || 0), 0, 0.45);
      var playT = Number(cfg.playT || 0);
      var phaseSpread = clamp(Number(cfg.phaseSpread != null ? cfg.phaseSpread : 1.0), 0, 1);

      if (pumpProfile && pumpProfile.length >= 4 && pumpAmp > 1e-6) {
        var pLen = pumpProfile.length;
        for (var tk = 0; tk < throatCount; tk++) {
          var th = throats[tk];
          var phU = frac(playT + phaseSpread * (tk / throatCount));
          var sampleVal = pumpProfile[Math.floor(phU * pLen) % pLen] || 0;
          var drive = sampleVal * pumpAmp * th.polarity;
          var topPipe = th.pipeNodes[0];
          var botPipe = th.pipeNodes[th.pipeNodes.length - 1];
          // Balanced +drive at top throat entry & -drive at bottom throat exit => exact zero DC drift
          u[topPipe] = Math.fround(clamp(u[topPipe] + drive, -2.5, 2.5));
          u[botPipe] = Math.fround(clamp(u[botPipe] - drive, -2.5, 2.5));
        }
      }

      for (var i = 0; i < V; i++) {
        var uC = u[i];
        var nbrs = adj[i];
        var negLu = 0;
        for (var m = 0; m < nbrs.length; m++) {
          var nb = nbrs[m];
          var w = nb.kind === 2 ? (nb.w * pipeScale) : nb.w;
          negLu += w * (u[nb.to] - uC);
        }

        // Gentle absorbing rim on outer sheet ring in Osmosis mode
        var onRim = (nodeKind[i] !== 2) && ((posX[i] * posX[i] + posZ[i] * posZ[i]) > 0.92);
        var nextVal;
        if (mode === 'diffusion') {
          var rimLeak = (boundary === 'osmosis' && onRim) ? (visc * 0.4) : 0;
          nextVal = uC + kappa * negLu - (visc * 0.12 + rimLeak) * uC;
        } else {
          var damp = clamp(visc * (boundary === 'osmosis' ? (onRim ? 2.4 : 1.05) : 0.60), 0, 0.45);
          nextVal = (2 * uC - (1 - damp) * uPrev[i] + c2 * negLu) / (1 + damp);
        }

        if (boundary === 'wavefold' && Math.abs(nextVal) > 0.85) {
          var foldT = 0.85, foldW = 0.40;
          var sgn = nextVal >= 0 ? 1 : -1;
          var exc = Math.abs(nextVal) - foldT;
          nextVal = sgn * (foldT + foldW * Math.sin(exc / foldW));
        } else {
          nextVal = clamp(nextVal, -2.5, 2.5);
        }

        uNext[i] = Math.fround(nextVal);
        vel[i] = Math.fround(nextVal - uC);
      }

      var tmp = uPrev;
      uPrev = u;
      u = uNext;
      uNext = tmp;
      stepCount++;
      return { step: stepCount, vertexCount: V, edgeCount: E };
    }

    function throatFluxes(pipeConductance) {
      var ps = clamp(Number(pipeConductance != null ? pipeConductance : 1.0), 0.2, 1.45);
      var wT = basePipeW * ps;
      var items = [];
      var netTop = 0, netBot = 0, absSum = 0;

      for (var k = 0; k < throatCount; k++) {
        var th = throats[k];
        var pFirst = th.pipeNodes[0];
        var pLast = th.pipeNodes[th.pipeNodes.length - 1];
        // Flux emerging from throat pipe onto top sheet & bottom sheet
        var fTop = wT * (u[pFirst] - u[th.topMouth]);
        var fBot = wT * (u[pLast] - u[th.botMouth]);

        // Discrete Gauss ring sum across all sheet edges leaving the top mouth vertex
        var gTop = 0;
        var tNbrs = adj[th.topMouth];
        for (var j = 0; j < tNbrs.length; j++) {
          if (tNbrs[j].kind !== 2) gTop += tNbrs[j].w * (u[th.topMouth] - u[tNbrs[j].to]);
        }

        netTop += fTop;
        netBot += fBot;
        absSum += Math.abs(fTop);

        items.push({
          idx: k,
          polarity: th.polarity,
          fluxTop: Math.fround(fTop),
          fluxBot: Math.fround(fBot),
          gaussRingTop: Math.fround(gTop),
          uTopMouth: u[th.topMouth],
          uBotMouth: u[th.botMouth],
          pipeProfile: th.pipeNodes.map(function (ni) { return u[ni]; })
        });
      }

      return {
        throats: items,
        netTopFlux: Math.fround(netTop),
        netBotFlux: Math.fround(netBot),
        totalAbsFlux: Math.fround(absSum)
      };
    }

    function laplacianEnergy(pipeConductance) {
      var ps = clamp(Number(pipeConductance != null ? pipeConductance : 1.0), 0.2, 1.45);
      var dirichlet = 0;
      for (var e = 0; e < E; e++) {
        var w = edgeKinds[e] === 2 ? (edgeWeights[e] * ps) : edgeWeights[e];
        var diff = u[edges[e * 2]] - u[edges[e * 2 + 1]];
        dirichlet += w * diff * diff;
      }
      dirichlet *= 0.5;

      var kin = 0, pot = 0, sum = 0, peak = 0;
      for (var i = 0; i < V; i++) {
        var ui = u[i], vi = vel[i];
        pot += ui * ui;
        kin += vi * vi;
        sum += ui;
        var au = Math.abs(ui);
        if (au > peak) peak = au;
      }
      var genus = Math.max(0, throatCount - 1);
      return {
        steps: stepCount,
        throatCount: throatCount,
        genus: genus,
        eulerChar: 2 - 2 * genus,
        vertexCount: V,
        edgeCount: E,
        dirichletEnergy: Math.fround(dirichlet),
        kineticEnergy: Math.fround(0.5 * kin),
        potentialEnergy: Math.fround(0.5 * pot),
        totalEnergy: Math.fround(0.5 * (pot + kin)),
        meanVal: Math.fround(sum / V),
        peakAbs: Math.fround(peak)
      };
    }

    return {
      throatCount: throatCount,
      genus: Math.max(0, throatCount - 1),
      eulerChar: 2 - 2 * Math.max(0, throatCount - 1),
      rings: rings,
      sectors: sectors,
      pipeSegs: pipeSegs,
      sheetVerts: sheetVerts,
      vertexCount: V,
      edgeCount: E,
      posX: posX,
      posY: posY,
      posZ: posZ,
      nodeKind: nodeKind,
      edges: edges,
      edgeKinds: edgeKinds,
      throats: throats,
      getField: function () { return u; },
      getVelocity: function () { return vel; },
      reset: reset,
      injectNode: injectNode,
      pingThroat: pingThroat,
      pingPoint: pingPoint,
      step: step,
      throatFluxes: throatFluxes,
      laplacianEnergy: laplacianEnergy
    };
  }

  // ---- §5.8b Fluid Analytic Staff Seed F_n(w) = ln((w^n - c)/(w^n + c)) & Subtractive Voice Isolation ----
  // Treats V as a continuous musical Staff whose antipodal (-F), conjugate (F_bar), radial cavity<->carrier
  // inversion (w -> a^2/w => F + i*pi), odd-harmonic Ramanujan/Fourier series (-2 * sum (a/w)^(n*(2m+1))/(2m+1)),
  // and subtractive voice solos (SOLO = V - mu * NOT(Voice)) all emerge algebraically for free compute!
  function windchimeStaffPotential(x, z, opts) {
    opts = opts || {};
    var n = clamp(Math.round(opts.n != null ? opts.n : 3), 1, 6); // 2n alternating throats (n=3 => 6 Hex Windchime)
    var M = 2 * n;
    var a = Math.max(0.08, Number(opts.ringRadius != null ? opts.ringRadius : 0.62));
    var rot = Number(opts.rotation || 0);
    var voice = opts.voice || 'all';       // 'all' | 'solo0' | 'posChoir' | 'negChoir' | 'pair0' | 'harmonic'
    var harmonicM = clamp(Math.round(opts.harmonicM != null ? opts.harmonicM : 0), 0, 6);
    var soloMix = clamp(Number(opts.soloMix != null ? opts.soloMix : 0), 0, 1); // mu in [0,1]: V - mu * NOT(Voice)
    var eps2 = 1e-7;

    var phiAll = 0, psiAll = 0, exAll = 0, ezAll = 0;
    var phiVoice = 0, psiVoice = 0, exVoice = 0, ezVoice = 0;

    // Exact closed-form pole sum (identical to ln((w^n - c)/(w^n + c)) for full staff)
    // and simultaneous voice mask so V - NOT(Voice) is exact by construction!
    for (var k = 0; k < M; k++) {
      var ang = (PI * k) / n + rot;
      var wx = a * Math.cos(ang);
      var wz = a * Math.sin(ang);
      var qk = (k % 2 === 0) ? 1 : -1;
      var dx = x - wx;
      var dz = z - wz;
      var r2 = dx * dx + dz * dz + eps2;

      var pK = 0.5 * qk * Math.log(r2);
      var sK = qk * Math.atan2(dz, dx);
      var exK = (qk * dx) / r2;
      var ezK = (qk * dz) / r2;

      phiAll += pK;
      psiAll += sK;
      exAll += exK;
      ezAll += ezK;

      var inVoice = (voice === 'all')
        || (voice === 'solo0' && k === 0)
        || (voice === 'pair0' && (k === 0 || k === 1))
        || (voice === 'posChoir' && qk > 0)
        || (voice === 'negChoir' && qk < 0);
      if (inVoice) {
        phiVoice += pK;
        psiVoice += sK;
        exVoice += exK;
        ezVoice += ezK;
      }
    }

    // Harmonic Overtone Voice: isolates the m-th odd Ramanujan/Fourier term -2/(2m+1) * (a/w)^(n*(2m+1))
    // (exterior |w|>a) or dual interior cavity expansion (|w|<a), using exact radial inversion duality!
    if (voice === 'harmonic') {
      var rho = Math.sqrt(x * x + z * z);
      var phiW = Math.atan2(z, x) - rot;
      var order = n * (2 * harmonicM + 1);
      var coeff = -2 / (2 * harmonicM + 1);
      var inside = rho < a;
      var ratio = inside ? (rho / a) : (a / Math.max(rho, 1e-6));
      var rPow = Math.pow(clamp(ratio, 0, 0.995), order);
      var angH = (inside ? 1 : -1) * order * phiW;
      phiVoice = coeff * rPow * Math.cos(angH);
      psiVoice = (inside && harmonicM === 0 ? PI : 0) + coeff * rPow * Math.sin(angH);
      // Analytic gradient of the single harmonic voice
      var dRad = (inside ? 1 : -1) * coeff * order * (rPow / Math.max(rho, 1e-4));
      var cA = Math.cos(angH), sA = Math.sin(angH);
      var cP = Math.cos(phiW + rot), sP = Math.sin(phiW + rot);
      var er = dRad * cA;
      var et = -dRad * sA * (inside ? 1 : -1);
      exVoice = er * cP - et * sP;
      ezVoice = er * sP + et * cP;
    }

    // Exact Subtractive Closure: NOT(Voice) = V_all - Voice  =>  F_out = V_all - mu * NOT(Voice)
    var phiNot = phiAll - phiVoice;
    var psiNot = psiAll - psiVoice;
    var exNot = exAll - exVoice;
    var ezNot = ezAll - ezVoice;

    var phi = phiAll - soloMix * phiNot;
    var psi = psiAll - soloMix * psiNot;
    var ex = exAll - soloMix * exNot;
    var ez = ezAll - soloMix * ezNot;
    var eMag = Math.sqrt(ex * ex + ez * ez);

    return {
      phi: phi,
      psi: psi,
      ex: ex,
      ez: ez,
      eMag: eMag,
      all: { phi: phiAll, psi: psiAll, ex: exAll, ez: ezAll },
      voice: { phi: phiVoice, psi: psiVoice, ex: exVoice, ez: ezVoice },
      complement: { phi: phiNot, psi: psiNot, ex: exNot, ez: ezNot }
    };
  }

  // Exact Odd-Harmonic Ramanujan / Fourier Series Decomposition of F_n(w) = -2 * sum (1/(2m+1)) * eta^(n*(2m+1))
  // Connects the multi-throat Windchime Staff directly to fourierSquare & shellMultipoleTransfer (eta^l)!
  function windchimeHarmonicSeries(opts) {
    opts = opts || {};
    var n = clamp(Math.round(opts.n != null ? opts.n : 3), 1, 6);
    var eta = clamp(Number(opts.eta != null ? opts.eta : 0.62), 0.02, 0.96); // a / |w| (or |w| / a inside)
    var phiAng = Number(opts.angle || 0);
    var maxM = clamp(Math.round(opts.maxM != null ? opts.maxM : 6), 1, 16);

    var terms = [];
    var sumRe = 0, sumIm = 0;
    for (var m = 0; m <= maxM; m++) {
      var odd = 2 * m + 1;
      var degL = n * odd;
      var amp = (2 / odd) * Math.pow(eta, degL);
      var re = -amp * Math.cos(degL * phiAng);
      var im = amp * Math.sin(degL * phiAng);
      sumRe += re;
      sumIm += im;
      terms.push({
        m: m,
        oddMult: odd,
        degreeL: degL,
        amp: amp,
        re: re,
        im: im,
        partialRe: sumRe,
        partialIm: sumIm
      });
    }

    // Exact closed-form reference at w = (a / eta) * exp(i * phiAng) with a = 1
    var wRad = 1 / eta;
    var exact = windchimeStaffPotential(wRad * Math.cos(phiAng), wRad * Math.sin(phiAng), {
      n: n, ringRadius: 1, rotation: 0, voice: 'all', soloMix: 0
    });
    var errRe = Math.abs(sumRe - exact.phi);
    return {
      n: n,
      eta: eta,
      angle: phiAng,
      terms: terms,
      seriesPhi: sumRe,
      exactPhi: exact.phi,
      absError: errRe
    };
  }

  // Trace one silky analytic electric-field streamline on the Staff F_n(w) from a + mouth across the
  // sheet into a - mouth (using 2nd-order midpoint RK2 on exact normalized E = grad Phi), ready for
  // free 3D dual-sheet + flared-throat loop rendering!
  function windchimeStaffStreamline(mouthIdx, launchAngle, opts) {
    opts = opts || {};
    var n = clamp(Math.round(opts.n != null ? opts.n : 3), 1, 6);
    var M = 2 * n;
    var a = Math.max(0.08, Number(opts.ringRadius != null ? opts.ringRadius : 0.62));
    var rot = Number(opts.rotation || 0);
    var startR = Math.max(0.03, Number(opts.mouthRadius || 0.085));
    var outerCap = Math.max(a + 0.25, Number(opts.outerRadius || 1.12));
    var steps = clamp(Math.round(opts.steps || 72), 16, 160);
    var ds = Number(opts.stepSize || 0.032);
    var dir = Number(opts.direction != null ? opts.direction : 1);

    var mIdx = ((Math.round(mouthIdx || 0) % M) + M) % M;
    var mAng = (PI * mIdx) / n + rot;
    var sx = a * Math.cos(mAng) + startR * Math.cos(launchAngle);
    var sz = a * Math.sin(mAng) + startR * Math.sin(launchAngle);

    var pts = [{ x: sx, z: sz }];
    var cx = sx, cz = sz;
    var sinkIdx = -1;

    for (var s = 0; s < steps; s++) {
      var f1 = windchimeStaffPotential(cx, cz, opts);
      if (f1.eMag < 1e-6) break;
      var vx1 = (dir * f1.ex) / f1.eMag;
      var vz1 = (dir * f1.ez) / f1.eMag;
      // RK2 midpoint step for silky curvature with zero jitter
      var mx = cx + 0.5 * ds * vx1;
      var mz = cz + 0.5 * ds * vz1;
      var f2 = windchimeStaffPotential(mx, mz, opts);
      var vx = f2.eMag > 1e-6 ? ((dir * f2.ex) / f2.eMag) : vx1;
      var vz = f2.eMag > 1e-6 ? ((dir * f2.ez) / f2.eMag) : vz1;
      cx += ds * vx;
      cz += ds * vz;

      var rad = Math.sqrt(cx * cx + cz * cz);
      if (rad > outerCap) {
        cx = (cx / rad) * outerCap;
        cz = (cz / rad) * outerCap;
        pts.push({ x: cx, z: cz });
        break;
      }

      // Check smooth capture into any opposite-polarity mouth
      var captured = false;
      for (var k = 0; k < M; k++) {
        if (k === mIdx) continue;
        var ka = (PI * k) / n + rot;
        var kx = a * Math.cos(ka), kz = a * Math.sin(ka);
        var d2 = (cx - kx) * (cx - kx) + (cz - kz) * (cz - kz);
        if (d2 <= startR * startR * 1.15) {
          pts.push({ x: cx, z: cz });
          sinkIdx = k;
          captured = true;
          break;
        }
      }
      if (captured) break;
      pts.push({ x: cx, z: cz });
    }

    return {
      sourceIdx: mIdx,
      sinkIdx: sinkIdx,
      points: pts
    };
  }

  // ---- §5.9 Bijective Seed Calculus: Chime (V) <-> BitWave (R_W) "a is to b as b is to a" ----
  // Unifies docs/VESSEL-CALCULUS.md (3D nilpotent radial ladder d^4 V = 0, Base-8 Sentinel) with
  // BitWave's BITWAVE-SEED-CALCULUS.md (2D/1D cyclic Z_4 phase ladder rol(R_W, W/4)^4 = R_W,
  // permanent Base-16 (Y) x 4-Bit (X) dual radix, Gray spatial derivative Delta_x & Natural Fold Delta_W).

  // Multi-cycle, phase-aware BitWave wave family generator matching BitWave's 03 // OPERATE presets:
  // shapes: 'sine' | 'cosine' | 'tri' | 'sawUp' | 'sawDown' | 'square' across W in [8..256] bits.
  // Default (shape='sine', cycles=1, phaseRad=0) reproduces canonical 64b '8ADEFEDA85210125' bit-for-bit;
  // default (shape='cosine', cycles=1, phaseRad=0) reproduces exact Rung-1 'FEDA852101258ADE' bit-for-bit.
  function bitwaveWaveHex(shape, widthBits, cycles, phaseRad) {
    var W = clamp(Math.round(Number(widthBits || 64)), 8, 256);
    var M = Math.max(2, Math.floor(W / 4));
    var cyc = (typeof cycles === 'number' && isFinite(cycles)) ? cycles : 1;
    var ph = (typeof phaseRad === 'number' && isFinite(phaseRad)) ? phaseRad : 0;
    var kind = String(shape || 'sine');
    var hex = '';
    for (var j = 0; j < M; j++) {
      var u = j / M;
      var ang = TAU * cyc * u + ph;
      var raw;
      if (kind === 'cosine' || kind === 'cos') {
        raw = Math.cos(ang);
      } else if (kind === 'tri' || kind === 'triangle') {
        raw = triCompat(cyc * u + ph / TAU);
      } else if (kind === 'sawUp' || kind === 'saw_up' || kind === 'saw') {
        raw = sawCompat(cyc * u + ph / TAU);
      } else if (kind === 'sawDown' || kind === 'saw_down') {
        raw = -sawCompat(cyc * u + ph / TAU);
      } else if (kind === 'square' || kind === 'sq') {
        raw = Math.sin(ang) >= 0 ? 1 : -1;
      } else {
        raw = Math.sin(ang);
      }
      // Guard IEEE-754 trig zero-crossing noise (e.g. cos(3π/2) = -1.83e-16) so exact zeros hit 0x8 pivot cleanly
      if (Math.abs(raw) < 1e-12) raw = 0;
      var v = clamp(Math.round(7.5 + 7.5 * raw), 0, 15);
      hex += v.toString(16).toUpperCase();
    }
    return hex;
  }

  function bitwaveSineHex(widthBits, cycles, phaseRad) {
    return bitwaveWaveHex('sine', widthBits, cycles, phaseRad);
  }

  function bitwaveCosineHex(widthBits, cycles, phaseRad) {
    return bitwaveWaveHex('cosine', widthBits, cycles, phaseRad);
  }

  // Matched quadrature + differential BitWave register pair at any cycle speed & phase
  function bitwaveWavePair(widthBits, cycles, phaseRad, opts) {
    opts = opts || {};
    var W = clamp(Math.round(Number(widthBits || 64)), 8, 256);
    W = Math.max(8, Math.floor(W / 4) * 4);
    var M = W / 4;
    var nyq = M / 2;
    var cyc = (typeof cycles === 'number' && isFinite(cycles)) ? cycles : 1;
    var ph = (typeof phaseRad === 'number' && isFinite(phaseRad)) ? phaseRad : 0;
    var sinHex = bitwaveSineHex(W, cyc, ph);
    var cosHex = bitwaveCosineHex(W, cyc, ph);
    var mask = (1n << BigInt(W)) - 1n;
    var sBig = BigInt('0x' + sinHex) & mask;
    var cBig = BigInt('0x' + cosHex) & mask;
    var antiSin = (~sBig) & mask;
    var antiCos = (~cBig) & mask;
    var diffSub = (sBig - cBig + (1n << BigInt(W))) & mask;
    var diffXor = sBig ^ cBig;
    var sumAdd = (sBig + cBig) & mask;
    return {
      widthBits: W,
      nibbles: M,
      nyquistCycles: nyq,
      cycles: Math.fround(cyc),
      aliased: Math.abs(cyc) > nyq,
      phaseRad: Math.fround(ph),
      sinHex: sinHex,
      cosHex: cosHex,
      antiSinHex: bigToHexPad(antiSin, M),
      antiCosHex: bigToHexPad(antiCos, M),
      diffSubHex: bigToHexPad(diffSub, M),
      diffXorHex: bigToHexPad(diffXor, M),
      sumAddHex: bigToHexPad(sumAdd, M)
    };
  }

  // Pure Bitwise Octave-Tiling & Stride-(2^k) Decimation Identity across register widths W in {8,16,32,64,128,256}:
  //   R_W^(2^k)[j] === R_W[(2^k * j) mod M] === R_{W / 2^k} * ((2^W - 1) / (2^(W / 2^k) - 1))
  // Steps any root sine/cosine/shape (or arbitrary hex register) evenly up the harmonic octaves
  // using pure integer decimation & repunit multiplication — zero trig drift, exact root-note coherence.
  var BW_VALID_WIDTHS = [8, 16, 32, 64, 128, 256];

  function snapBitwaveWidth(bits) {
    var b = Number(bits || 64);
    for (var i = 0; i < BW_VALID_WIDTHS.length; i++) {
      if (BW_VALID_WIDTHS[i] >= b) return BW_VALID_WIDTHS[i];
    }
    return 256;
  }

  function bitwaveOctaveFamily(hexOrShape, widthBits, octaveShift, opts) {
    opts = opts || {};
    var W = snapBitwaveWidth(widthBits || 64);
    var M = W / 4;
    var maxOctave = Math.round(Math.log2(W / 8));
    var reqOct = Math.max(0, Math.round(Number(octaveShift || 0)));
    var k = clamp(reqOct, 0, maxOctave);
    var phaseRad = (typeof opts.phaseRad === 'number' && isFinite(opts.phaseRad)) ? opts.phaseRad : 0;

    var shapeNames = { sine: 1, sin: 1, cosine: 1, cos: 1, tri: 1, triangle: 1, sawUp: 1, saw_up: 1, saw: 1, sawDown: 1, saw_down: 1, square: 1, sq: 1 };
    var isShape = typeof hexOrShape === 'string' && !!shapeNames[hexOrShape];
    var shape = isShape ? hexOrShape : 'custom';

    var rootHex, cosRootHex;
    var customAtomHex = null;
    if (isShape) {
      rootHex = bitwaveWaveHex(shape, W, 1, phaseRad);
      // Quadrature +90 deg partner (+pi/2) of the root wave shape
      cosRootHex = bitwaveWaveHex(shape, W, 1, phaseRad + PI * 0.5);
    } else {
      var clean = String(hexOrShape || bitwaveSineHex(W, 1, phaseRad))
        .replace(/^0[xX]/, '').replace(/[^0-9a-fA-F]/g, '').toUpperCase();
      if (!clean.length) clean = bitwaveSineHex(W, 1, phaseRad);
      // If a compact atomic motif (e.g. 'E7' = 8b, '8DFD8202' = 32b) was supplied directly,
      // preserve it as the exact atom at its native width so tiling never aliases it!
      if (clean.length < M && M % clean.length === 0) {
        customAtomHex = clean;
        rootHex = clean.repeat(M / clean.length);
      } else if (clean.length > M) {
        rootHex = clean.slice(0, M);
      } else {
        rootHex = clean.padEnd(M, '8');
      }
      var qBits = Math.max(4, Math.floor(W / 4));
      cosRootHex = bigToHexPad(bigRol(BigInt('0x' + rootHex), qBits, W), M);
    }

    function buildOctaveRung(oct) {
      var stride = 1 << oct;            // 2^oct cycles per W-bit register
      var atomNibbles = M / stride;     // m = M / 2^oct >= 2
      var atomBits = atomNibbles * 4;   // w = W / 2^oct >= 8
      var atomHex = '';
      var cosAtomHex = '';
      if (customAtomHex && customAtomHex.length === atomNibbles) {
        atomHex = customAtomHex;
        var aQBits = Math.max(4, Math.floor(atomBits / 4));
        cosAtomHex = bigToHexPad(bigRol(BigInt('0x' + atomHex), aQBits, atomBits), atomNibbles);
      } else {
        for (var j = 0; j < atomNibbles; j++) {
          var idx = (j * stride) % M;
          atomHex += rootHex.charAt(idx);
          cosAtomHex += cosRootHex.charAt(idx);
        }
      }
      var bigW = BigInt(W);
      var bigAtomW = BigInt(atomBits);
      var repunitBig = ((1n << bigW) - 1n) / ((1n << bigAtomW) - 1n);
      var tiledBig = BigInt('0x' + atomHex) * repunitBig;
      var cosTiledBig = BigInt('0x' + cosAtomHex) * repunitBig;
      var maskW = (1n << bigW) - 1n;
      var notTiledBig = (~tiledBig) & maskW;
      var diffSubBig = (tiledBig - notTiledBig + (1n << bigW)) & maskW;
      return {
        octave: oct,
        cycles: stride,
        atomBits: atomBits,
        atomNibbles: atomNibbles,
        atomHex: atomHex,
        cosAtomHex: cosAtomHex,
        repunitHex: bigToHexPad(repunitBig, M),
        tiledHex: bigToHexPad(tiledBig, M),
        cosTiledHex: bigToHexPad(cosTiledBig, M),
        complementHex: bigToHexPad(notTiledBig, M),
        complementDiffHex: bigToHexPad(diffSubBig, M),
        harmonicValid: atomBits >= 8
      };
    }

    var octaves = [];
    for (var oi = 0; oi <= maxOctave; oi++) {
      octaves.push(buildOctaveRung(oi));
    }
    var active = octaves[k];
    return {
      shape: shape,
      widthBits: W,
      nibbles: M,
      maxOctave: maxOctave,
      requestedOctave: reqOct,
      octave: k,
      overNyquist: reqOct > maxOctave,
      cycles: active.cycles,
      atomBits: active.atomBits,
      atomNibbles: active.atomNibbles,
      rootHex: rootHex,
      atomHex: active.atomHex,
      cosAtomHex: active.cosAtomHex,
      repunitHex: active.repunitHex,
      tiledHex: active.tiledHex,
      cosTiledHex: active.cosTiledHex,
      complementHex: active.complementHex,
      complementDiffHex: active.complementDiffHex,
      octaves: octaves
    };
  }

  // Unified Dyadic Exponent Pipeline: Sentinel σ, Floor T ζ (+ Ξ=1), Clef m (+ LCS), and per-LFO Clef
  // Bridges Chime's 4 independent power-of-2 octave registers -> BitWave octave-tiled family -> ItWave T-window.
  function dyadicScaleState(state, opts) {
    state = state || {};
    opts = opts || {};
    var sss = stateSpaceScale(state, opts);
    var sigma = sss.sigma;
    var zeta = sss.timeOct;
    var clefM = clamp(Math.round(Number(opts.clefRoundM != null ? opts.clefRoundM : (state.clefRoundM || 0))), 0, 12);
    var lfoClef = clamp(Math.round(Number(opts.lfoClef != null ? opts.lfoClef : 0)), -4, 4);
    var lcsReduce = opts.lcsReduce != null ? !!opts.lcsReduce : !!state.lcsReduce;

    var n = Math.max(1, Math.round(Number(state.n != null ? state.n : 3)));
    var m = Math.max(1, Math.round(Number(state.m != null ? state.m : 2)));
    var k = Math.max(1, Math.round(Number(state.k != null ? state.k : 1)));
    var lcs = lowestCommonStructure(n, m, k, { roundM: clefM, useN: true, useM: true, useK: true });

    var f = (typeof state.f === 'number' && isFinite(state.f)) ? state.f : 1.0;
    var harmonicMul = Math.pow(2, clefM);
    var lfoMul = Math.pow(2, lfoClef);
    var effectiveCycles = f * harmonicMul;
    var slotDur = opts.slotDur != null
      ? clamp(Number(opts.slotDur), 0.01, 60)
      : (state.floorZoomLog != null ? floorZoomSec(state.floorZoomLog) : 0.25);

    // Smallest BitWave power-of-2 width whose Nyquist (M/2 = W/8) holds effectiveCycles without aliasing
    var minNeededBits = Math.max(8, Math.ceil(Math.max(1, effectiveCycles)) * 8);
    var recommendedWidthBits = snapBitwaveWidth(minNeededBits);
    var widthBits = snapBitwaveWidth(opts.widthBits || 64);
    var shape = opts.shape || 'sine';
    var phaseRad = (typeof opts.phaseRad === 'number' && isFinite(opts.phaseRad))
      ? opts.phaseRad
      : Number(state.phaseRad || 0);
    var octFam = bitwaveOctaveFamily(shape, widthBits, clefM, { phaseRad: phaseRad });

    return {
      sigma: sigma,
      zeta: zeta,
      xi: sss.xi,
      xiLock: !!sss.xiLockActive,
      log2Xi: sss.log2Xi,
      radiancePotential: sss.radiancePotential,
      clefM: clefM,
      harmonicMul: harmonicMul,
      lfoClef: lfoClef,
      lfoMul: lfoMul,
      lcsReduce: lcsReduce,
      lcsGcd: lcs.gcd,
      ratios: {
        n: n, m: m, k: k,
        mEff: lcs.mEff,
        nPrim: lcs.nPrim, mPrim: lcs.mPrim, kPrim: lcs.kPrim,
        period: lcs.maxPrimitive
      },
      f: Math.fround(f),
      effectiveCycles: Math.fround(effectiveCycles),
      bitwave: {
        widthBits: widthBits,
        recommendedWidthBits: recommendedWidthBits,
        nyquistCycles: widthBits / 8,
        aliased: effectiveCycles > (widthBits / 8),
        octave: octFam.octave,
        maxOctave: octFam.maxOctave,
        atomBits: octFam.atomBits,
        atomHex: octFam.atomHex,
        cosAtomHex: octFam.cosAtomHex,
        repunitHex: octFam.repunitHex,
        tiledHex: octFam.tiledHex,
        cosTiledHex: octFam.cosTiledHex
      },
      itwave: {
        slotDur: Math.fround(slotDur),
        floorSpeed: sss.xi,
        pitchOctaveShift: sigma,
        harmonicMul: harmonicMul,
        lcsPeriod: lcs.maxPrimitive,
        lfoMul: lfoMul
      }
    };
  }

  // Bijective mapping from Chime state (Freq f, Clef m, Phase phi) -> cycle- & phase-matched BitWave pair
  function bitwaveMatchState(state, opts) {
    state = state || {};
    opts = opts || {};
    var W = clamp(Math.round(Number(opts.widthBits || 64)), 8, 256);
    var f = (typeof state.f === 'number' && isFinite(state.f)) ? state.f : 1;
    var clefM = clamp(Math.round(Number(state.clefRoundM || 0)), 0, 12);
    var mul = opts.useClef === false ? 1 : Math.pow(2, clefM);
    var cycles = (opts.cycles != null && isFinite(Number(opts.cycles))) ? Number(opts.cycles) : (f * mul);
    var phaseRad = (typeof opts.phaseRad === 'number' && isFinite(opts.phaseRad))
      ? opts.phaseRad
      : (Number(state.phaseRad || 0));
    var pair = bitwaveWavePair(W, cycles, phaseRad, opts);
    pair.f = Math.fround(f);
    pair.clefRoundM = clefM;
    return pair;
  }

  function bigRol(val, shiftBits, widthBits) {
    var W = BigInt(widthBits);
    var mask = (1n << W) - 1n;
    var s = ((BigInt(shiftBits) % W) + W) % W;
    var v = val & mask;
    if (s === 0n) return v;
    return ((v << s) | (v >> (W - s))) & mask;
  }

  function bigRor(val, shiftBits, widthBits) {
    return bigRol(val, widthBits - (shiftBits % widthBits), widthBits);
  }

  function bigToHexPad(val, nibbles) {
    var mask = (1n << BigInt(nibbles * 4)) - 1n;
    return (val & mask).toString(16).toUpperCase().padStart(nibbles, '0');
  }

  function swarAntiBig(hexStr) {
    var out = '';
    for (var i = 0; i < hexStr.length; i++) {
      var v = parseInt(hexStr[i], 16) & 0xF;
      out += ((16 - v) & 0xF).toString(16).toUpperCase();
    }
    return out;
  }

  function conjPalindromeHex(hexStr) {
    var out = '';
    for (var i = hexStr.length - 1; i >= 0; i--) out += hexStr[i];
    return out;
  }

  function bitwaveNaturalFoldHex(targetWidthBits) {
    // Halve a 2W-bit Sine register around the center seam infinity (W/2):
    // keeps outer MSB quarter [0 .. M/2) and outer LSB quarter [3M/2 .. 2M) of the 2W Sine!
    var W = clamp(Math.round(Number(targetWidthBits || 64)), 16, 128);
    var srcHex = bitwaveSineHex(W * 2);
    var M2 = srcHex.length;
    var q = Math.floor(M2 / 4);
    return srcHex.slice(0, q) + srcHex.slice(M2 - q);
  }

  function bitwaveSeedLadder(hexStr) {
    var clean = String(hexStr || '8ADEFEDA85210125').replace(/^0[xX]/, '').replace(/[^0-9a-fA-F]/g, '').toUpperCase();
    if (!clean.length) clean = '8ADEFEDA85210125';
    if (clean.length < 2) clean = clean.padStart(2, '8');
    if (clean.length > 64) clean = clean.slice(0, 64);

    var M = clean.length;
    var W = M * 4;
    var mask = (1n << BigInt(W)) - 1n;
    var H = BigInt('0x' + clean) & mask;

    var qShift = Math.floor(W / 4);
    var hShift = Math.floor(W / 2);

    // Dual 4-Rung Cyclic Phase Ladder (Z_4): +sin -> +cos -> -sin -> -cos -> +sin
    var r0 = H;
    var r1 = bigRol(H, qShift, W);
    var r2 = bigRol(H, hShift, W);
    var r3 = bigRor(H, qShift, W);
    var r4 = bigRol(H, W, W);

    // Nodal masks (0th ^ 2nd and 1st ^ 3rd)
    var nodal02 = r0 ^ r2;
    var nodal13 = r1 ^ r3;

    // Klein Four-Group V_4 & exact +1 bridge between ~P and -P
    var notP = (~H) & mask;
    var compSum = (H + notP) & mask;
    var twoCompNeg = (notP + 1n) & mask;
    var nullSum = (H + twoCompNeg) & mask;
    var antiHex = swarAntiBig(clean);
    var antiBig = BigInt('0x' + antiHex) & mask;
    var swarNullSum = (H + antiBig) & mask;
    var conjHex = conjPalindromeHex(clean);

    // Spatial Gray Edge Derivative Delta_x = H ^ rol(H, 4)
    var grayDx = H ^ bigRol(H, 4, W);
    var grayHex = bigToHexPad(grayDx, M);
    var grayPeakVal = -1, grayPeakIdx = 0;
    for (var gi = 0; gi < M; gi++) {
      var gv = parseInt(grayHex[gi], 16) & 0xF;
      if (gv > grayPeakVal) { grayPeakVal = gv; grayPeakIdx = gi; }
    }

    // Width Natural Fold Delta_W (2W-bit Sine halved at infinity seam -> W bits)
    var foldW = clamp(W, 16, 128);
    var foldHex = bitwaveNaturalFoldHex(foldW);
    var sineRefHex = bitwaveSineHex(foldW);
    var foldMask = (1n << BigInt(foldW)) - 1n;
    var foldBig = BigInt('0x' + foldHex) & foldMask;
    var sineBig = BigInt('0x' + sineRefHex) & foldMask;
    var deltaWXor = foldBig ^ sineBig;
    var deltaWSub = (foldBig - sineBig + (1n << BigInt(foldW))) & foldMask;
    var foldGrayDx = foldBig ^ bigRol(foldBig, 4, foldW);

    return {
      widthBits: W,
      nibbles: M,
      nyquistCycles: M / 2,
      hex: clean,
      rungs: [
        { order: 0, symbol: '+sin θ', expr: 'R_W',              hex: bigToHexPad(r0, M), label: 'Carrier P' },
        { order: 1, symbol: '+cos θ', expr: 'rol(R_W, W/4)',    hex: bigToHexPad(r1, M), label: '+90° Quadrature' },
        { order: 2, symbol: '−sin θ', expr: 'rol(R_W, W/2)',    hex: bigToHexPad(r2, M), label: '180° Phase Inverse' },
        { order: 3, symbol: '−cos θ', expr: 'ror(R_W, W/4)',    hex: bigToHexPad(r3, M), label: '−90° Anti-Quad' },
        { order: 4, symbol: '+sin θ', expr: 'rol(R_W, W) ≡ R_W',hex: bigToHexPad(r4, M), label: 'Z₄ Cyclic Closure' }
      ],
      closesCyclically: r4 === r0,
      nodal02Hex: bigToHexPad(nodal02, M),
      nodal13Hex: bigToHexPad(nodal13, M),
      twins: {
        P: clean,
        notP: bigToHexPad(notP, M),
        antiP: antiHex,
        conjP: conjHex,
        compSumHex: bigToHexPad(compSum, M),
        nullSumHex: bigToHexPad(nullSum, M),
        swarNullHex: bigToHexPad(swarNullSum, M)
      },
      grayDxHex: grayHex,
      grayPeakVal: grayPeakVal,
      grayPeakIdx: grayPeakIdx,
      naturalFold: {
        widthBits: foldW,
        hex: foldHex,
        sineHex: sineRefHex,
        deltaWXorHex: bigToHexPad(deltaWXor, foldW / 4),
        deltaWSubHex: bigToHexPad(deltaWSub, foldW / 4),
        grayDxHex: bigToHexPad(foldGrayDx, foldW / 4)
      }
    };
  }

  // Unified Kinetic Bijective Seed Projection ("a is to b as b is to a")
  // Drives the main Chime's Manim-style expanding/compacting Seed Formula directly from live state + LFOs.
  function bijectiveSeedState(state, opts) {
    state = state || {};
    opts = opts || {};
    var R = Math.max(0.05, Number(state.r != null ? state.r : 1));
    var rIn = clamp(Number(state.rIn != null ? state.rIn : 0), 0, R * 2.5);
    var lam = clamp(Number(state.collapseLambda != null ? state.collapseLambda : 0), 0, 1);
    var kap = clamp(Number(state.attractKappa != null ? state.attractKappa : 0), 0, 1);
    var mu = clamp(Number(state.itwaveMorph != null ? state.itwaveMorph : 0), 0, 1);
    var endo = itwaveEndomorphismWeights(lam, mu);
    var playT = frac(Number(opts.playT != null ? opts.playT : (state.playT || 0)));
    var sigma = Math.round(Number(state.sentinelOctave || 0));
    var rates = opts.liveRates || { dR: 0, dr: 0 };
    var routes = Array.isArray(opts.routes) ? opts.routes : [];
    var toggles = state.toggles || {};

    var vc = vesselCalculus(state, { dR: rates.dR || 0, dr: rates.dr || 0, dTheta: TAU * (state.f || 1) });
    var s2 = sliceCalculus2D(state, { dR: rates.dR || 0, dr: rates.dr || 0 });
    var res = sphereResonance(state, playT);

    // Side B register selection: live feed hex, Natural Fold preview, or canonical 64-bit Sine
    var baseHex = opts.foldPreview ? bitwaveNaturalFoldHex(64) : (opts.bitwaveHex || '8ADEFEDA85210125');
    var bw = bitwaveSeedLadder(baseHex);
    var col = (lam > 1e-4 || kap > 1e-4)
      ? cavityCollapseProfile(state, { hex: bw.hex, lambda: lam, kappa: kap, bins: 64 })
      : null;

    var activeNibIdx = Math.floor(playT * bw.nibbles) % bw.nibbles;
    var activeNibChar = bw.hex.charAt(activeNibIdx) || '8';
    var activeNibVal = parseInt(activeNibChar, 16) & 0xF;

    // Inspect active LFO modulation routes targeting sphere geometry / collapse
    var activeRouteTags = [];
    var rRouted = false, rInRouted = false, lamRouted = false, kapRouted = false;
    for (var ri = 0; ri < routes.length; ri++) {
      var rt = routes[ri];
      if (!rt || !rt.enabled) continue;
      var srcShort = rt.srcShort || rt.src || 'L';
      if (rt.dst === 'r') { rRouted = true; activeRouteTags.push('R←' + srcShort); }
      else if (rt.dst === 'rIn') { rInRouted = true; activeRouteTags.push('r←' + srcShort); }
      else if (rt.dst === 'collapseLambda') { lamRouted = true; activeRouteTags.push('λ←' + srcShort); }
      else if (rt.dst === 'attractKappa') { kapRouted = true; activeRouteTags.push('κ←' + srcShort); }
      else if (rt.dst === 'itwaveMorph') { activeRouteTags.push('μ←' + srcShort); }
      else if (rt.dst === 'phaseDeg') { activeRouteTags.push('φ←' + srcShort); }
      else if (rt.dst === 'orderN') { activeRouteTags.push('N←' + srcShort); }
    }

    var dEff = 3 - 2 * lam; // Continuous dimensional descent: 3 (V) -> 2 (A) -> 1 (R_W)
    var radixLabel = lam < 0.35 ? 'Base-8 (2³)' : (lam < 0.80 ? 'Base-4 (2²)' : 'Base-16 × 4b');
    var dimFormula = lam < 0.35
      ? ('V₃ = 4/3·π(R³ − r³)')
      : (lam < 0.80
        ? ('V₂ = π(R² − r²) = ' + s2.A.toFixed(2))
        : ('V₁ = 2(R − r) → R_' + bw.widthBits));

    // Kinetic clauses that unfold ONLY when live Chime systems awaken them (and compact back when quiet!)
    var clauses = [];
    var isBreathing = rRouted || rInRouted || Math.abs(rates.dR || 0) > 1e-4 || Math.abs(rates.dr || 0) > 1e-4;
    if (state.lockVolume || isBreathing) {
      if (state.lockVolume) {
        clauses.push({
          id: 'dynamics',
          tone: 'emerald',
          label: 'Lock V',
          text: 'V̇/V = 0  ⇒  dR/dr = η² = ' + (vc.eta * vc.eta).toFixed(3) + (activeRouteTags.length ? ('  [' + activeRouteTags.slice(0, 3).join(' · ') + ']') : '')
        });
      } else {
        var rSign = vc.dynamics.dVOverV >= 0 ? '+' : '';
        clauses.push({
          id: 'dynamics',
          tone: 'cyan',
          label: 'Breathing',
          text: 'V̇/V = 3(Ṙ/R) − [3η²/(1−η³)]η̇ = ' + (Number.isFinite(vc.dynamics.dVOverV) ? (rSign + vc.dynamics.dVOverV.toFixed(2)) : '∞') +
            (activeRouteTags.length ? ('  [' + activeRouteTags.slice(0, 3).join(' · ') + ']') : '')
        });
      }
    }

    if (lam > 0.005 || kap > 0.005 || lamRouted || kapRouted || opts.foldPreview) {
      var nullStr = col ? (col.isExactNull ? '−∞ dB ★' : (col.nullDb.toFixed(1) + ' dB')) : '0x8 pivot';
      clauses.push({
        id: 'collapse',
        tone: 'emerald',
        label: opts.foldPreview ? 'Fold Δ_W' : 'V ⇄ R_W',
        text: 'd=' + dEff.toFixed(2) + ' · ' + dimFormula + ' · Δ=' + ((1 - lam) * Math.max(0, R - rIn)).toFixed(2) +
          (kap > 0.005 ? (' · κ=' + kap.toFixed(2) + ' (' + nullStr + ')') : '')
      });
    }

    var condInfo = opts.conductiveInfo || state._lastConductiveInfo || null;
    if (toggles.conductiveMesh) {
      var dirE = condInfo && condInfo.metrics ? condInfo.metrics.dirichletEnergy : 0;
      var domL = condInfo && condInfo.dominantBand ? condInfo.dominantBand.label : 'Y0,0';
      clauses.push({
        id: 'tension',
        tone: 'cyan',
        label: 'Flux & Tension',
        text: '∂V = ±4π(R²,−r²) · T_ℓ = η^ℓ · ½uᵀLu = ' + dirE.toFixed(2) + ' · ' + domL
      });
    }

    if (sigma !== 0 || toggles.strobeN) {
      var orderN = Math.round(state.orderN || 19);
      var cub = cubeLatticeCheck(orderN);
      clauses.push({
        id: 'scale',
        tone: 'gold',
        label: sigma !== 0 ? ('Sentinel σ=' + sigma) : ('Order N=' + orderN),
        text: (sigma !== 0 ? ('R_sent = R·2^' + sigma + ' · V×8^' + sigma) : '') +
          (sigma !== 0 && toggles.strobeN ? '  ·  ' : '') +
          (toggles.strobeN ? (cub.isCubanPrime ? ('Cuban ★ ' + cub.R + '³−' + cub.r + '³ = ' + orderN) : ('Z_' + orderN + ' · stride ' + Math.round(state.n || 1))) : '')
      });
    }

    var twinMode = state.twinMode || 'both';
    var twinAlgebra = twinMode === 'antipodal'
      ? { chime: '−P Null: P + (−P) = 0', bitwave: 'P + (~P+1) = ' + bw.twins.nullSumHex.slice(0, 8) + '…' }
      : (twinMode === 'conjugate'
        ? { chime: 'P̄ Conj: (P + P̄)/2 = Re(P)', bitwave: 'P̄ = pal(R_W) = ' + bw.twins.conjP.slice(0, 8) + '…' }
        : (twinMode === 'off'
          ? { chime: 'Dry Carrier P · SOLO = V − NOT(P)', bitwave: 'P + (~P) = ' + bw.twins.compSumHex.slice(0, 8) + '…' }
          : { chime: 'V₄ Twins: −P Null & P̄ Conj · V − NOT(Shell)', bitwave: '0th⊕2nd = ' + bw.nodal02Hex.slice(0, 8) + '…' }));

    // Paired 5-row Chime Radial Ladder (A) mirroring BitWave Cyclic Phase Ladder (B)
    var chimeRungs = [
      {
        order: 0,
        name: 'Volume V',
        expr: '4/3·π(R³ − r³)',
        valText: vc.V.toFixed(3) + ' (' + vc.vUnit.toFixed(2) + '·V₀)',
        note: 'Conserved Staff · Lock V'
      },
      {
        order: 1,
        name: 'Surface Flux ∂V',
        expr: '+4πR², −4πr²',
        valText: '+' + vc.d1.dR.toFixed(2) + ', ' + vc.d1.dr.toFixed(2) + ' · η²=' + (vc.eta * vc.eta).toFixed(2),
        note: 'Gauss ±4πq & Lock-V Jacobian'
      },
      {
        order: 2,
        name: 'Circumf. & Tension ∂²V',
        expr: '8πR, −8πr → 2πR',
        valText: 'C=' + (TAU * R).toFixed(2) + ' · Δ=' + Math.max(0, R - rIn).toFixed(2) + ' · 2/R=' + (2 / R).toFixed(2),
        note: 'Triad ' + (res.syzygy ? res.syzygy.triadText : '1:2:2') + ' · Young–Laplace'
      },
      {
        order: 3,
        name: 'Pure π Null ∂³V',
        expr: '+8π, −8π (sum = 0)',
        valText: '±25.133 → 0 · 0x40490FDB',
        note: 'Exact Antipodal π Carrier'
      },
      {
        order: 4,
        name: 'Radial Closure ∂⁴V',
        expr: '∂⁴V ≡ 0',
        valText: '0 (Nilpotent Closure)',
        note: 'Dual to BitWave Z₄ Closure'
      }
    ];

    return {
      R: Math.fround(R),
      rIn: Math.fround(rIn),
      diameter: Math.fround(2 * R),
      circumference: Math.fround(TAU * R),
      wallDelta: Math.fround(Math.max(0, R - rIn)),
      eta: Math.fround(vc.eta),
      lambda: Math.fround(lam),
      kappa: Math.fround(kap),
      dEff: Math.fround(dEff),
      radixLabel: radixLabel,
      dimFormula: dimFormula,
      sigma: sigma,
      lockVolume: !!state.lockVolume,
      isCompact: clauses.length === 0,
      clauses: clauses,
      activeRouteTags: activeRouteTags,
      twinAlgebra: twinAlgebra,
      chimeRungs: chimeRungs,
      bitwave: bw,
      activeNibble: {
        idx: activeNibIdx,
        hex: activeNibChar,
        val: activeNibVal,
        bin: activeNibVal.toString(2).padStart(4, '0')
      },
      vessel: vc,
      slice2d: s2,
      syzygy: res.syzygy,
      foldPreview: !!opts.foldPreview
    };
  }

  // ---- §5.10 The Gestalt Monad, Dimensional Self-Similarity (1 - eta^d = eta) & Musical Key-Change ----
  // Unifies the 3D Supergolden ratio (psi: psi^3 = psi^2 + 1), 2D Golden ratio (phi: phi^2 = phi + 1),
  // and 1D Octave (2: 2^1 = 2^0 + 1) as ONE continuous dimensional equilibrium 1 - eta^d = eta across
  // d = 3 - 2*lambda, and selects the single cleanest ("fewest accidentals") mathematical key for the live Chime.

  var GOLDEN_PHI = (1 + Math.sqrt(5)) / 2;
  var SUPERGOLDEN_PSI = (1 / 3) + cbrtFn((29 + 3 * Math.sqrt(93)) / 54) + cbrtFn((29 - 3 * Math.sqrt(93)) / 54);

  function solveSelfSimilarAlpha(d) {
    var dim = clamp(Number(d != null ? d : 3), 1, 6);
    if (Math.abs(dim - 1) < 1e-12) return 2;
    if (Math.abs(dim - 2) < 1e-12) return GOLDEN_PHI;
    if (Math.abs(dim - 3) < 1e-12) return SUPERGOLDEN_PSI;
    // Solve f(a) = a^d - a^(d-1) - 1 = 0 on (1, 2] via Newton-Raphson (strictly convex for a > 1)
    var a = 1 + 1 / dim;
    for (var i = 0; i < 12; i++) {
      var aDm1 = Math.pow(a, dim - 1);
      var aD = aDm1 * a;
      var f = aD - aDm1 - 1;
      var df = dim * aDm1 - (dim - 1) * Math.pow(a, dim - 2);
      if (Math.abs(df) < 1e-15) break;
      var next = a - f / df;
      if (Math.abs(next - a) < 1e-14) { a = next; break; }
      a = next;
    }
    return a;
  }

  function selfSimilarDimensionState(R, rIn, lambda) {
    var outerR = Math.max(0.05, Number(R != null ? R : 1));
    var innerR = clamp(Number(rIn != null ? rIn : 0), 0, outerR * 2.5);
    var lam = clamp(Number(lambda != null ? lambda : 0), 0, 1);
    var dEff = 3 - 2 * lam;
    var alphaStar = solveSelfSimilarAlpha(dEff);
    var etaStar = 1 / alphaStar;
    var eta = innerR / outerR;
    var alpha = innerR > 1e-6 ? (outerR / innerR) : Infinity;
    var centsFromStar = (isFinite(alpha) && alpha > 0)
      ? (1200 * Math.log(alpha / alphaStar) / Math.LN2)
      : Infinity;

    var anchors = [
      { id: 'd3', d: 3, symbol: 'ψ', name: 'Supergolden', alpha: SUPERGOLDEN_PSI, eta: 1 / SUPERGOLDEN_PSI, cents: 1200 * Math.log(SUPERGOLDEN_PSI) / Math.LN2 },
      { id: 'd2', d: 2, symbol: 'φ', name: 'Golden',      alpha: GOLDEN_PHI,      eta: 1 / GOLDEN_PHI,      cents: 1200 * Math.log(GOLDEN_PHI) / Math.LN2 },
      { id: 'd1', d: 1, symbol: '2', name: 'Octave',      alpha: 2,               eta: 0.5,                 cents: 1200 }
    ];
    var nearest = anchors[0];
    var bestAbs = Infinity;
    for (var i = 0; i < anchors.length; i++) {
      var an = anchors[i];
      an.deltaCents = (isFinite(alpha) && alpha > 0)
        ? (1200 * Math.log(alpha / an.alpha) / Math.LN2)
        : Infinity;
      an.locked = Math.abs(an.deltaCents) <= 18;
      if (Math.abs(an.deltaCents) < bestAbs) {
        bestAbs = Math.abs(an.deltaCents);
        nearest = an;
      }
    }

    var bowDeltaCents = (isFinite(alpha) && alpha > 0)
      ? (1200 * Math.log(alpha / Math.SQRT2) / Math.LN2)
      : Infinity;

    // Exact algebraic invariant at 1 - eta^d = eta: V_cavity / V_shell === eta^(d-1) === Lock-V Jacobian!
    var shellFractionStar = 1 - Math.pow(etaStar, dEff);
    var cavityToShellStar = Math.pow(etaStar, dEff) / shellFractionStar;
    var jacobianStar = Math.pow(etaStar, dEff - 1);

    var isLocked = Math.abs(centsFromStar) <= 22 || bestAbs <= 18;
    var lockSymbol = nearest.locked ? nearest.symbol : (Math.abs(dEff - 3) < 0.08 ? 'ψ' : (Math.abs(dEff - 2) < 0.08 ? 'φ' : (Math.abs(dEff - 1) < 0.08 ? '2' : 'α*')));

    return {
      dEff: dEff,
      alphaStar: alphaStar,
      etaStar: etaStar,
      shellFractionStar: shellFractionStar,
      cavityToShellStar: cavityToShellStar,
      jacobianStar: jacobianStar,
      eta: eta,
      alpha: alpha,
      centsFromStar: centsFromStar,
      bowDeltaCents: bowDeltaCents,
      anchors: anchors,
      nearestAnchor: nearest,
      isLocked: isLocked,
      lockSymbol: lockSymbol
    };
  }

  // Unified Timbral Medium & Observability Projection (Eikonal Tank + Conductive Wireframe Mesh)
  // Both existing surfaces obey one damped wave operator: d2u/dt2 + 2*gamma*du/dt + c^2*L*u = g*eta^2*(u_in - u),
  // dressing the lossless ("Oxygen") chromatic vessel with complex frequency s = -gamma +/- i*sqrt(omega^2 - gamma^2),
  // quality factor Q = omega/(2*gamma), fluid cycle-observability threshold A_0 > A_min * exp(pi*N_obs / Q),
  // and passive C1 brass/reed wavefold threshold |u| > 0.85.
  function mediumTimbreState(state, opts) {
    state = state || {};
    opts = opts || {};
    var toggles = state.toggles || {};
    var R = Math.max(0.05, Number(state.r != null ? state.r : 1));
    var rIn = clamp(Number(state.rIn != null ? state.rIn : 0), 0, R * 2.5);
    var eta = clamp(rIn / R, 0, 0.99);
    var alpha = eta > 0.01 ? (1 / eta) : 1;
    var f = Math.max(0.25, Number(state.f != null ? state.f : 1));
    var tankInfo = opts.tankInfo || state._lastTankInfo || null;
    var condInfo = opts.conductiveInfo || state._lastConductiveInfo || null;

    var tankActive = !!((toggles.floorWt && state.floorMode === 'tank') || (tankInfo && tankInfo.metrics));
    var meshActive = !!(toggles.conductiveMesh || (condInfo && condInfo.metrics));
    var activeMedium = (tankActive && meshActive) ? 'tank_mesh'
      : (tankActive ? 'tank' : (meshActive ? 'mesh' : 'oxygen'));

    var obsFloor = opts.obsFloor != null ? Math.max(1e-4, Number(opts.obsFloor)) : 0.0625; // 1/16 = 1 4-bit nibble (-24 dB)
    var dirE = condInfo && condInfo.metrics ? Number(condInfo.metrics.dirichletEnergy || 0) : 0;
    var domBand = condInfo && condInfo.dominantBand ? condInfo.dominantBand.label : 'Y0,0';
    var meshPeak = condInfo && condInfo.metrics ? Number(condInfo.metrics.peakAbs || 0) : 0;
    var meshTransPct = condInfo && condInfo.transmissionPct != null ? Number(condInfo.transmissionPct) : Math.round(eta * eta * 100);
    var meshBoundary = (condInfo && condInfo.boundary) || state.conductiveBoundary || 'osmosis';
    var meshMode = (condInfo && condInfo.mode) || state.conductiveMode || 'wave';

    var tankPeak = tankInfo && tankInfo.metrics ? Number(tankInfo.metrics.peakAbs || 0) : 0;
    var tankEnergy = tankInfo && tankInfo.metrics ? Number(tankInfo.metrics.energyTotal || 0) : 0;
    var tankTransPct = tankInfo && tankInfo.metrics ? Math.round(Number(tankInfo.metrics.transmissionRatio || 0) * 100) : 0;
    var tankBoundary = (tankInfo && tankInfo.boundary) || state.tankBoundary || 'osmosis';
    var tankRefractive = (tankInfo && tankInfo.refractive != null) ? !!tankInfo.refractive : (state.tankRefractive !== false);
    var smooth = clamp(Number(state.floorSmooth != null ? state.floorSmooth : 0.52), 0, 1);
    var tankVisc = (tankInfo && tankInfo.viscosity != null) ? Number(tankInfo.viscosity) : (0.004 + smooth * 0.11);

    var gamma = 0;
    var omega = (PI * f) / R;
    var peakAbs = 0;
    var wavefolding = false;
    var refractiveIndex = 1;

    if (tankActive) {
      gamma = clamp(tankVisc * (1 + 0.85 * eta * eta), 0.0005, 0.45);
      refractiveIndex = tankRefractive ? clamp(alpha, 1, 3.2) : 1;
      var cOut = tankRefractive ? (0.48 / refractiveIndex) : 0.36;
      omega = (cOut * f) / R; // matched to per-step discrete damping units in createViscoelasticTank
      peakAbs = tankPeak;
      wavefolding = (tankBoundary === 'wavefold' && tankPeak > 0.85) || (meshActive && meshBoundary === 'wavefold' && meshPeak > 0.85);
    } else if (meshActive) {
      var mVisc = 0.028;
      gamma = meshMode === 'diffusion'
        ? clamp(mVisc * 4.0, 0.01, 0.45)
        : clamp(mVisc * (meshBoundary === 'osmosis' ? (1.15 + 0.45 * eta) : 0.65), 0.0005, 0.45);
      omega = meshMode === 'diffusion' ? 0 : ((0.35 * f) / R);
      peakAbs = meshPeak;
      wavefolding = meshBoundary === 'wavefold' && meshPeak > 0.85;
    }

    var Q = gamma > 1e-6 ? (omega / (2 * gamma)) : Infinity;
    var overdamped = activeMedium !== 'oxygen' && (omega <= gamma || Q <= 0.5);
    var omegaDamped = overdamped ? 0 : Math.sqrt(Math.max(0, omega * omega - gamma * gamma));
    var minAmpForOneCycle = activeMedium === 'oxygen'
      ? obsFloor
      : (overdamped ? Infinity : Math.fround(obsFloor * Math.exp(PI / Math.max(0.01, Q))));
    var observableCycles = activeMedium === 'oxygen'
      ? Infinity
      : ((!overdamped && peakAbs > obsFloor) ? Math.fround((Q / PI) * Math.log(peakAbs / obsFloor)) : 0);

    return {
      activeMedium: activeMedium,
      tankActive: tankActive,
      meshActive: meshActive,
      gamma: Math.fround(gamma),
      omega: Math.fround(omega),
      omegaDamped: Math.fround(omegaDamped),
      Q: Number.isFinite(Q) ? Math.fround(Q) : Infinity,
      overdamped: overdamped,
      obsFloor: Math.fround(obsFloor),
      minAmpForOneCycle: minAmpForOneCycle,
      observableCycles: observableCycles,
      peakAbs: Math.fround(peakAbs),
      wavefolding: wavefolding,
      refractiveIndex: Math.fround(refractiveIndex),
      tank: {
        active: tankActive,
        viscosity: Math.fround(tankVisc),
        boundary: tankBoundary,
        refractive: tankRefractive,
        energyTotal: Math.fround(tankEnergy),
        transmissionPct: tankTransPct,
        peakAbs: Math.fround(tankPeak)
      },
      mesh: {
        active: meshActive,
        mode: meshMode,
        boundary: meshBoundary,
        dirichletEnergy: Math.fround(dirE),
        transmissionPct: meshTransPct,
        dominantBand: domBand,
        peakAbs: Math.fround(meshPeak)
      }
    };
  }

  // Live Archimedes Slice & Exact Cavalieri Volume Decomposition:
  //   V(R, r) = integral_{-R}^{+R} A_slice(z) dz = V_swept(z) + V_rem(z)
  // where A_slice(z) = pi * ((R^2 - z^2) - (r^2 - z^2)_+) equals the constant
  // Archimedes ring pi*(R^2 - r^2) = (1/4)*(dR + dr)V across |z| <= r, and the
  // complement V_rem(z) = V - V_swept(z) provides the exact conserved split.
  function archimedesSliceState(state, playT) {
    state = state || {};
    var t = playT != null ? Number(playT) : Number(state.playT || 0);
    var res = sphereResonance(state, t);
    var R = Math.max(0.05, Number(state.r != null ? state.r : 1));
    var rIn = clamp(Number(state.rIn != null ? state.rIn : 0), 0, R);
    var eta = R > 0 ? clamp(rIn / R, 0, 1) : 0;
    var zNorm = clamp(Number(res.slice.zNorm || 0), -1, 1);
    var z = clamp(zNorm * R, -R, R);
    var cavityActive = rIn > 0.005;
    var inCavitySpan = !!res.slice.inCavitySpan;
    var atEquator = Math.abs(zNorm) <= 0.03;
    var atPole = Math.abs(zNorm) >= 0.995;
    var regime = atPole ? 'pole' : (inCavitySpan ? 'corridor' : 'cap');
    var regimeLabel = atEquator ? 'z=0' : (regime === 'corridor' ? 'RING' : (regime === 'pole' ? 'POLE' : 'CAP'));

    var vOutTotal = UNIT_SPHERE_V0 * R * R * R;
    var vInTotal = cavityActive ? (UNIT_SPHERE_V0 * rIn * rIn * rIn) : 0;
    var totalV = Math.max(0, vOutTotal - vInTotal);
    var vOutSwept = PI * ((2 / 3) * R * R * R + R * R * z - (1 / 3) * z * z * z);
    var zr = cavityActive ? clamp(z, -rIn, rIn) : 0;
    var vInSwept = cavityActive ? (PI * ((2 / 3) * rIn * rIn * rIn + rIn * rIn * zr - (1 / 3) * zr * zr * zr)) : 0;
    var sweptV = clamp(vOutSwept - vInSwept, 0, totalV);
    var remV = Math.max(0, totalV - sweptV);
    var sweptFrac = totalV > 1e-12 ? clamp(sweptV / totalV, 0, 1) : 0.5;
    var areaRing = Number(res.slice.areaRing || 0);
    var ringAreaConst = Number(res.slice.ringAreaConst || 0);
    var areaFrac = ringAreaConst > 1e-12 ? clamp(areaRing / ringAreaConst, 0, 1) : 0;
    var corridorVolFrac = (cavityActive && totalV > 1e-12)
      ? clamp((2 * rIn * ringAreaConst) / totalV, 0, 1)
      : 0;
    var active = !!(state.toggles && state.toggles.resonanceMode);

    return {
      active: active,
      R: Math.fround(R),
      rIn: Math.fround(rIn),
      eta: Math.fround(eta),
      cavityActive: cavityActive,
      zNorm: Math.fround(zNorm),
      z: Math.fround(z),
      rhoOut: res.slice.rhoOut,
      rhoIn: res.slice.rhoIn,
      areaOut: res.slice.areaOut,
      areaIn: res.slice.areaIn,
      areaRing: res.slice.areaRing,
      ringAreaConst: res.slice.ringAreaConst,
      dVdz: res.slice.areaRing,
      inCavitySpan: inCavitySpan,
      atEquator: atEquator,
      atPole: atPole,
      regime: regime,
      regimeLabel: regimeLabel,
      equatorProximity: Math.fround(1 - Math.abs(zNorm)),
      totalV: Math.fround(totalV),
      sweptV: Math.fround(sweptV),
      remV: Math.fround(remV),
      sweptFrac: Math.fround(sweptFrac),
      remFrac: Math.fround(1 - sweptFrac),
      areaFrac: Math.fround(areaFrac),
      corridorVolFrac: Math.fround(corridorVolFrac)
    };
  }

  // Differential Spectrogram / Synthesizer Plane on the Sweeping Archimedes Axial Slice:
  //   Zero-compute proportion & derivative transform between the stationary Cartesian z=0 slice
  //   and the sweeping Archimedes slice at z = zNorm * R (with optional Helical Turbine angle hAng):
  //   - Clean/blank identity: proportion p(z) = sqrt(1 - (z/R)^2) = rhoOut / R.
  //   - Axial crossing coupling envelope: alpha(z) = exp(-4.5 * (z/R)^2) ∈ (0, 1], with alpha(0) === 1.
  //   - Three differential interaction modes on the 2D Cartesian plane:
  //     * 'null': I_out = I_cart - alpha(z) * I_arch  (exact -Infinity dB null at z=0, hAng=0!)
  //     * 'sum' : I_out = I_cart + alpha(z) * I_arch  (+6 dB constructive sum on crossing)
  //     * 'mod' : I_out = I_cart * ((1 - alpha) + alpha * carrier(hAng, p) * I_arch)
  function archimedesSliceSpec(state, playT, specFrame, opts) {
    state = state || {};
    opts = opts || {};
    var sl = archimedesSliceState(state, playT);
    var zNorm = clamp(Number(sl.zNorm || 0), -1, 1);
    var proportion = Math.sqrt(Math.max(0, 1 - zNorm * zNorm));
    var alpha = Math.exp(-4.5 * zNorm * zNorm);
    if (Math.abs(zNorm) < 1e-6) alpha = 1;
    var rho = (state.helicalTurbine && typeof pollardRhoSlice === 'function')
      ? pollardRhoSlice(state, playT)
      : null;
    var hAng = (opts.helixAngleRad != null) ? Number(opts.helixAngleRad) : (rho ? (rho.helixAngleRad || 0) : 0);
    var mode = opts.mode || state.archSpecMode || 'null';
    if (mode !== 'null' && mode !== 'sum' && mode !== 'mod') mode = 'null';
    var hasDiffMorph = (opts.diffMorph != null && isFinite(Number(opts.diffMorph))) ||
      (state.archDiffMorph != null && isFinite(Number(state.archDiffMorph)));
    var diffMorph = hasDiffMorph
      ? clamp(Number(opts.diffMorph != null ? opts.diffMorph : state.archDiffMorph), -1, 1)
      : null;
    if (diffMorph != null) {
      mode = diffMorph < -0.33 ? 'null' : (diffMorph > 0.33 ? 'sum' : 'mod');
    }

    var hasFrame = !!(specFrame && specFrame.plane && specFrame.rows > 0 && specFrame.cols > 0);
    var P = hasFrame ? specFrame.rows : clamp(Math.round(opts.rows || 32), 8, 128);
    var C = hasFrame ? specFrame.cols : clamp(Math.round(opts.cols || 48), 8, 128);
    var len = P * C;

    // Source Cartesian z=0 plane (live ItWave STFT plane OR zero-FFT analytic seed harmonic plane)
    var cartPlane;
    if (hasFrame) {
      cartPlane = specFrame.plane;
    } else {
      cartPlane = new Float32Array(len);
      var N = clamp(Math.round(state.orderN || 19), 3, 96);
      var K = clamp(Math.round(state.K != null ? state.K : 6), 1, 14);
      var eta = sl.eta || 0.45;
      var ph0 = Number(state.phaseRad || 0);
      for (var p0 = 0; p0 < P; p0++) {
        var uP = p0 / Math.max(1, P - 1);
        var bandEnv = 0.5 + 0.5 * Math.cos(PI * (uP * K - eta * 2));
        for (var c0 = 0; c0 < C; c0++) {
          var uC = c0 / Math.max(1, C - 1);
          var wave = 0.5 + 0.5 * Math.sin(TAU * (uC * Math.max(1, (N % 7) + 1) + uP * 2) + ph0);
          cartPlane[p0 * C + c0] = Math.fround(bandEnv * wave);
        }
      }
    }

    // Archimedes slice plane: exact proportion p(z) row-scaling + helical column phase shift
    var archPlane = new Float32Array(len);
    var outPlane = new Float32Array(len);
    var colShift = ((Math.round(((hAng / TAU) % 1 + 1) % 1 * C)) % C + C) % C;
    var cartSq = 0, archSq = 0, diffSq = 0;

    for (var p = 0; p < P; p++) {
      var pSrc = clamp(Math.round(p * proportion), 0, P - 1);
      var rowOut = p * C;
      var rowSrc = pSrc * C;
      var modCarrier = 0.5 + 0.5 * Math.cos(hAng + PI * (p / Math.max(1, P - 1)) * 2 + zNorm * PI);
      for (var c = 0; c < C; c++) {
        var cSrc = (c + colShift) % C;
        var vCart = cartPlane[rowOut + c];
        var vArch = cartPlane[rowSrc + cSrc];
        archPlane[rowOut + c] = vArch;

        var vOut;
        if (diffMorph != null) {
          var vNull = vCart - alpha * vArch;
          var modGainM = (1 - alpha) + alpha * modCarrier * (0.35 + 0.65 * Math.abs(vArch));
          var vMod = vCart * modGainM;
          var vSum = clamp(vCart + alpha * vArch, -1, 1);
          if (diffMorph < 0) {
            var kNeg = -diffMorph; // 0 (mod) -> 1 (null)
            vOut = vMod * (1 - kNeg) + vNull * kNeg;
          } else {
            var kPos = diffMorph;  // 0 (mod) -> 1 (sum)
            vOut = vMod * (1 - kPos) + vSum * kPos;
          }
        } else if (mode === 'null') {
          vOut = vCart - alpha * vArch;
        } else if (mode === 'sum') {
          vOut = clamp(vCart + alpha * vArch, -1, 1);
        } else {
          var modGain = (1 - alpha) + alpha * modCarrier * (0.35 + 0.65 * Math.abs(vArch));
          vOut = vCart * modGain;
        }
        outPlane[rowOut + c] = Math.fround(vOut);
        cartSq += vCart * vCart;
        archSq += vArch * vArch;
        diffSq += vOut * vOut;
      }
    }

    var cartRms = Math.sqrt(cartSq / Math.max(1, len));
    var archRms = Math.sqrt(archSq / Math.max(1, len));
    var outRms = Math.sqrt(diffSq / Math.max(1, len));
    var nullDb = (cartRms > 1e-8)
      ? (outRms < 1e-7 ? -Infinity : (20 * Math.log10(outRms / cartRms)))
      : -Infinity;

    return {
      active: !!(state.toggles && state.toggles.resonanceMode && state.toggles.archSpec),
      mode: mode,
      rows: P,
      cols: C,
      zNorm: Math.fround(zNorm),
      proportion: Math.fround(proportion),
      alpha: Math.fround(alpha),
      helixAngleRad: Math.fround(hAng),
      inCorridor: sl.inCavitySpan,
      atEquator: sl.atEquator,
      dAdz: Math.fround(sl.inCavitySpan ? 0 : (-2 * PI * sl.z)),
      cartRms: Math.fround(cartRms),
      archRms: Math.fround(archRms),
      outRms: Math.fround(outRms),
      residualNorm: Math.fround(cartRms > 1e-6 ? clamp(outRms / cartRms, 0, 1) : 0),
      diffMorph: diffMorph != null ? Math.fround(diffMorph) : null,
      nullDb: isFinite(nullDb) ? Math.fround(nullDb) : -Infinity,
      archPlane: archPlane,
      outPlane: outPlane
    };
  }

  // Stage 5J: Holographic Dimensional Resolution Scaling N(d) = 4^d = 2^(2d)
  // Bridges 1D 4-state Klein/V4 spine (4^1 = 4) -> 2D 16-nibble slice (4^2 = 16) -> 3D R_64 barrel (4^3 = 64).
  function dimensionalOrderN(lambda) {
    var lam = clamp(Number(lambda != null ? lambda : 0), 0, 1);
    var d = 3 - 2 * lam;
    var exactN = Math.pow(4, d);
    var orderN = clamp(Math.round(exactN), 5, 64);
    var tier = d < 1.5 ? '4¹ (V₄ Spine)' : (d < 2.5 ? '4² (16-Hex Slice)' : '4³ (R₆₄ Barrel)');
    return {
      lambda: Math.fround(lam),
      d: Math.fround(d),
      exactN: Math.fround(exactN),
      orderN: orderN,
      tier: tier
    };
  }

  function gestaltMonadScore(state, opts) {
    state = state || {};
    opts = opts || {};
    var seed = bijectiveSeedState(state, opts);
    var ss = selfSimilarDimensionState(seed.R, seed.rIn, seed.lambda);
    var med = mediumTimbreState(state, opts);
    var stSpace = stateSpaceScale(state, opts);
    var toggles = state.toggles || {};
    var twinMode = state.twinMode || 'both';
    var playT = frac(Number(opts.playT != null ? opts.playT : (state.playT || 0)));
    var sl = archimedesSliceState(state, playT);
    var orderN = Math.round(state.orderN || 19);
    var kv = kleinV4State(state.kleinMorph, twinMode);
    var kc = kleinCosineState(state.kleinCosMorph, orderN, state.n);
    var archSpec = (sl.active && toggles.archSpec)
      ? (opts.archSpec || state._lastArchSpec || archimedesSliceSpec(state, playT, opts.itwaveFrame || state._lastItWaveFrame || null))
      : null;
    var cub = cubeLatticeCheck(orderN);
    var dirE = med.mesh.dirichletEnergy;
    var domBand = med.mesh.dominantBand;
    var bw = seed.bitwave;
    var vc = seed.vessel;
    var nibIdx = seed.activeNibble.idx;
    var lockedNibbles = clamp(nibIdx + 1, 1, bw.nibbles);

    // Evaluate live real projection Re(P) at playT for the Conjugate P_bar key
    var phPt = (opts.playheadPoint && isFinite(opts.playheadPoint.x))
      ? opts.playheadPoint
      : { x: seed.R * Math.cos(TAU * playT), y: seed.R * Math.sin(TAU * playT), z: 0 };

    // Converging decimal string for self-similar anchor (like Ramanujan's green converged digits of pi!)
    var ssDigits = (ss.nearestAnchor.id === 'd3')
      ? '1.465571231876768'
      : (ss.nearestAnchor.id === 'd2' ? '1.618033988749895' : '2.000000000000000');
    var ssErr = isFinite(ss.nearestAnchor.deltaCents) ? Math.abs(ss.nearestAnchor.deltaCents) : 999;
    var ssLockedChars = ssErr <= 0.5 ? ssDigits.length
      : (ssErr <= 4 ? 11 : (ssErr <= 18 ? 7 : (ssErr <= 60 ? 4 : 2)));
    var ssCentsTxt = isFinite(ss.nearestAnchor.deltaCents)
      ? ((ss.nearestAnchor.deltaCents >= 0 ? '+' : '') + ss.nearestAnchor.deltaCents.toFixed(1) + '¢')
      : '∞';

    var r0Lock = state.lockedR0 != null && isFinite(state.lockedR0)
      ? state.lockedR0
      : cbrtFn(Math.max(0, Math.pow(seed.R, 3) - Math.pow(seed.rIn, 3)));
    var piHex = bitInspect(PI).hex;
    var collapseLockedChars = seed.lambda > 0.01
      ? clamp(Math.round(seed.lambda * bw.nibbles), 1, bw.nibbles)
      : lockedNibbles;
    var condLive = opts.conductiveInfo || state._lastConductiveInfo || null;
    var foldLive = opts.foldInfo || state._lastFoldInfo || null;
    var meshModes = condLive && condLive.modes ? condLive.modes : null;
    var meshRegime = (condLive && condLive.regime) ? condLive.regime : 'LOCKED';
    var foldChi = Number(state.foldCoupling || 0);
    var foldPct = (foldLive && foldLive.active && foldLive.foldLock) ? foldLive.foldLock.pct : 0;
    var foldPol = (foldLive && foldLive.active) ? foldLive.polarity : 'FREE';
    var meshModeTag = meshModes ? ('ℓ=' + meshModes.dominantL + ' ' + meshModes.dominantLabel.split(' ')[0] + ' ' + meshModes.dominantPct + '%') : domBand;
    var deltaHint = opts.foldPreview
      ? ('Fold Δ_W · cliff 0x' + bw.grayPeakVal.toString(16).toUpperCase() + '@' + bw.grayPeakIdx)
      : (med.tankActive
        ? ('γ=' + med.gamma.toFixed(3) + ' · c_in/c_out=' + med.refractiveIndex.toFixed(2) + ' · E_sh ' + med.tank.transmissionPct + '%')
        : (med.meshActive
          ? (Math.abs(foldChi) > 1e-3
            ? (meshModeTag + ' · ' + meshRegime + ' · ' + foldPol + ' ' + foldPct + '%')
            : ('½uᵀLu = ' + dirE.toFixed(2) + ' · ' + meshModeTag + ' · ' + meshRegime))
          : (toggles.strobeN
            ? (cub.isCubanPrime ? ('Cuban ' + cub.R + '³−' + cub.r + '³ = ' + orderN) : ('Z_' + orderN + ' · stride ' + Math.round(state.n || 1)))
            : ('Δₓ pk 0x' + bw.grayPeakVal.toString(16).toUpperCase() + '@' + bw.grayPeakIdx))));

    var qText = Number.isFinite(med.Q) ? med.Q.toFixed(1) : '∞';
    var nObsText = Number.isFinite(med.observableCycles) ? med.observableCycles.toFixed(1) : '∞';
    var deltaStream;
    if (med.tankActive && !opts.foldPreview) {
      var qDigits = (Number.isFinite(med.Q) ? med.Q.toFixed(3) : '0.000') + '  N=' + nObsText;
      var qLocked = med.overdamped ? 1 : clamp(Math.round(Math.min(1, med.observableCycles / 6) * qDigits.length), 2, qDigits.length);
      deltaStream = {
        symbol: 'Q',
        digits: qDigits,
        lockedCount: qLocked,
        activeIdx: clamp(qLocked - 1, 0, qDigits.length - 1),
        scalar: med.wavefolding ? ('fold ' + med.peakAbs.toFixed(2)) : ('E_sh ' + med.tank.transmissionPct + '%'),
        hint: deltaHint
      };
    } else {
      deltaStream = {
        symbol: 'Δₓ',
        digits: bw.grayDxHex,
        lockedCount: clamp(bw.grayPeakIdx + 1, 1, bw.nibbles),
        activeIdx: bw.grayPeakIdx,
        scalar: med.meshActive
          ? ('uᵀLu ' + dirE.toFixed(2) + ' · ' + med.mesh.transmissionPct + '%')
          : ('pk 0x' + bw.grayPeakVal.toString(16).toUpperCase()),
        hint: deltaHint
      };
    }

    // Live Archimedes Slice formatting for key V3 when Resonance is active
    var slZTxt = (sl.z >= 0 ? '+' : '−') + Math.abs(sl.z).toFixed(2);
    var slDigits = sl.sweptV >= 100 ? sl.sweptV.toFixed(3) : sl.sweptV.toFixed(6);
    var slLocked = clamp(Math.round(sl.sweptFrac * slDigits.length), sl.sweptFrac > 0.001 ? 1 : 0, slDigits.length);
    var slPct = Math.round(sl.sweptFrac * 100);

    // Live Cross-Dimensional Harmonic Monad S_d(N) = A_d(cos θ, sin θ) + Quadrature Endomorphism Φ(λ, μ)
    var mu = clamp(Number(state.itwaveMorph != null ? state.itwaveMorph : 0), 0, 1);
    var endo = itwaveEndomorphismWeights(seed.lambda, mu);
    var iwFrame = opts.itwaveFrame || state._lastItWaveFrame || null;
    var iwMorphInfo = opts.itwaveMorphInfo || state._lastItWaveMorph || null;
    var thetaNorm = frac(playT + (Number(state.phaseRad || 0) / TAU));
    var thetaDeg = Math.floor(thetaNorm * 360) % 360;
    var thetaStr = String(thetaDeg).padStart(3, '0');
    var twinTag = (twinMode === 'conjugate') ? 'V₄(P̄)' : (twinMode === 'antipodal' ? 'V₄(−P)' : (twinMode === 'both' ? 'V₄' : ''));
    var totalP = (iwMorphInfo && iwMorphInfo.totalPartials) ? iwMorphInfo.totalPartials : (iwFrame && iwFrame.rows ? iwFrame.rows : 96);
    var activeK = (iwMorphInfo && iwMorphInfo.active)
      ? iwMorphInfo.activePartials
      : (mu > 0.005 ? clamp(Math.round(Math.pow(totalP, mu)), 1, totalP) : 1);
    var slot1 = iwFrame ? ((iwFrame.slotIndex || 0) + 1) : (Math.floor(playT * 24) + 1);
    var slotN = iwFrame ? (iwFrame.slotCount || 24) : 24;
    var peakHz = iwFrame && isFinite(iwFrame.peakFreqHz) ? Math.round(iwFrame.peakFreqHz) : 0;
    var scanFrac = iwFrame && isFinite(iwFrame.scanFrac) ? clamp(iwFrame.scanFrac, 0, 1) : playT;

    // Quantize active ItWave spectrogram column into a live 16-nibble hex energy stream
    var iwHex = bw.hex;
    if (mu > 0.005 && iwFrame && iwFrame.activeColMag && iwFrame.activeColMag.length) {
      var colM = iwFrame.activeColMag;
      var mLen = colM.length;
      var hexOut = '';
      for (var hn = 0; hn < 16; hn++) {
        var b0 = Math.floor((hn / 16) * mLen);
        var b1 = Math.max(b0 + 1, Math.floor(((hn + 1) / 16) * mLen));
        var mx = 0;
        for (var bi2 = b0; bi2 < b1; bi2++) if (colM[bi2] > mx) mx = colM[bi2];
        hexOut += clamp(Math.round(mx * 15), 0, 15).toString(16).toUpperCase();
      }
      iwHex = hexOut;
    }

    var betaDegRaw = Number(state.phase4dDeg != null ? state.phase4dDeg : (opts.betaDeg || 0));
    if (!isFinite(betaDegRaw)) betaDegRaw = 0;
    var betaNormDeg = ((((betaDegRaw + 180) % 360) + 360) % 360) - 180;
    var betaRad = (betaNormDeg * PI) / 180;
    var cosBeta = Math.cos(betaRad);
    var sinBeta = Math.sin(betaRad);
    var hasBeta4D = Math.abs(betaNormDeg) > 0.5;
    var betaStr = (betaNormDeg >= 0 ? '+' : '−') + Math.round(Math.abs(betaNormDeg)) + '°';
    var betaPolLabel = cosBeta > 0.25 ? '+POLAR' : (cosBeta < -0.25 ? '−INVERT' : 'QUAD 90°');

    var isPureItWave = mu >= 0.995;
    var iwMonadFormula = mu > 0.005
      ? (isPureItWave
        ? ('S_' + seed.dEff.toFixed(2) + '(c=' + slot1 + ') = A_d(cos ' + thetaStr + '°, sin ' + thetaStr + '°) · Σ[1..' + activeK + '] I_p' + (twinTag ? (' · ' + twinTag) : ''))
        : ('S_' + seed.dEff.toFixed(2) + '(θ=' + thetaStr + '°) = ' + endo.waveGain.toFixed(2) + '·Z_col ⊕ ' + endo.sliceGain.toFixed(2) + '·Σ[1..' + activeK + '/' + totalP + ']'))
      : (hasBeta4D
        ? ('S_' + seed.dEff.toFixed(2) + '(θ=' + thetaStr + '°, β=' + betaStr + ') = A_d(e^{iθ}, e^{iβ}) ∈ ℂ² [' + betaPolLabel + ']')
        : ('S_' + seed.dEff.toFixed(2) + '(θ=' + thetaStr + '°) = A_d(cos θ, sin θ) ⇄ R_' + bw.widthBits + ' [0x' + seed.activeNibble.hex + ']'));

    var dimScale = dimensionalOrderN(seed.lambda);
    var dimLocked = Math.abs(orderN - dimScale.orderN) <= 3;
    var iwMonadParts = {
      kind: 'collapse',
      hasItWave: mu > 0.005,
      isPureItWave: isPureItWave,
      hasBeta4D: hasBeta4D,
      betaDeg: betaStr,
      betaPol: betaPolLabel,
      cosBeta: Math.fround(cosBeta),
      d: seed.dEff.toFixed(2),
      W: String(bw.widthBits),
      lam: seed.lambda.toFixed(2),
      kap: seed.kappa.toFixed(2),
      mu: mu.toFixed(2),
      gw: endo.waveGain.toFixed(2),
      gs: endo.sliceGain.toFixed(2),
      thetaDeg: thetaStr,
      nibHex: '0x' + seed.activeNibble.hex,
      dimN: dimScale.orderN,
      dimExactN: dimScale.exactN,
      dimTier: dimScale.tier,
      dimLocked: dimLocked,
      K: String(activeK),
      P: String(totalP),
      slot1: String(slot1),
      slotN: String(slotN),
      twinTag: twinTag
    };

    var provTag = iwFrame
      ? (iwFrame.provenance === 'model' ? 'MODEL' : (iwFrame.l2Detected ? 'STFT·L2✓' : 'STFT'))
      : 'STFT';
    var iwMonadStream = mu > 0.005
      ? {
          symbol: 'Φ',
          digits: iwHex,
          lockedCount: clamp(Math.floor(scanFrac * 16) + 1, 1, 16),
          activeIdx: clamp(Math.floor(scanFrac * 16), 0, 15),
          scalar: provTag + ' · Slot ' + slot1 + '/' + slotN + (peakHz > 0 ? (' · ' + peakHz + 'Hz') : ''),
          hint: 'cos²+sin²=1 · K=' + activeK + '/' + totalP + (twinTag ? (' · ' + twinTag) : '')
        }
      : {
          symbol: 'R' + bw.widthBits,
          digits: bw.hex,
          lockedCount: collapseLockedChars,
          activeIdx: nibIdx,
          scalar: hasBeta4D
            ? ('β=' + betaStr + ' · cos β=' + (cosBeta >= 0 ? '+' : '−') + Math.abs(cosBeta).toFixed(2))
            : ('θ=' + thetaStr + '° · ' + (dimLocked ? ('4^d≈' + orderN) : (seed.kappa > 0.005 ? ('κ=' + seed.kappa.toFixed(2)) : ('Δ=' + seed.wallDelta.toFixed(2))))),
          hint: hasBeta4D
            ? ('ℂ² Unitary 4D Phase · ' + betaPolLabel + ' · ' + dimScale.tier)
            : (dimScale.tier + ' · ' + seed.radixLabel + ' · α*=' + ss.alphaStar.toFixed(3))
        };

    var archOpSym = archSpec ? (archSpec.mode === 'sum' ? '⊕' : (archSpec.mode === 'mod' ? '×' : '−')) : '';
    var archDbTxt = archSpec
      ? (!isFinite(archSpec.nullDb) ? '−∞dB' : ((archSpec.nullDb >= 0 ? '+' : '') + archSpec.nullDb.toFixed(1) + 'dB'))
      : '';
    var kleinCosSuffix = kc.active ? (' · cos ' + kc.label + ' [' + kc.alignmentTag + ']') : '';

    // Eight interchangeable musical keys of the exact same live Origin / Chime moment
    var keys = [
      {
        id: 'V3',
        clef: archSpec ? ('A(z)' + archOpSym + 'Φ') : (sl.active ? 'A(z)' : 'V₃'),
        label: archSpec ? 'A(z) · ΔΦ' : (sl.active ? 'A(z) · V' : 'Vessel V'),
        role: archSpec
          ? ('Archimedes Slice Spec (' + archSpec.mode.toUpperCase() + ') · α=' + archSpec.alpha.toFixed(2))
          : (sl.active
            ? ('Archimedes Slice (' + sl.regimeLabel + ') · ∫A(z)dz = V')
            : '3D Hollow Seed'),
        formulaText: archSpec
          ? ('A(' + slZTxt + ') ' + archOpSym + ' α(' + archSpec.alpha.toFixed(2) + ')·I_arch   [' + archDbTxt + ']')
          : (sl.active
            ? (sl.inCavitySpan
              ? ('A(' + slZTxt + ') = π(R² − r²) = ' + sl.areaRing.toFixed(2))
              : ('A(' + slZTxt + ') = π(R² − z²) = ' + sl.areaRing.toFixed(2)))
            : ('V = 4/3·π(' + seed.R.toFixed(2) + '³ − ' + seed.rIn.toFixed(2) + '³)')),
        parts: sl.active
          ? {
              kind: 'V3',
              hasSlice: true,
              hasArchSpec: !!archSpec,
              archMode: archSpec ? archSpec.mode : '',
              archOp: archOpSym,
              archAlpha: archSpec ? archSpec.alpha.toFixed(2) : '',
              archProp: archSpec ? archSpec.proportion.toFixed(2) : '',
              archDb: archDbTxt,
              inCavitySpan: sl.inCavitySpan,
              atEquator: sl.atEquator,
              regime: sl.regime,
              regimeLabel: sl.regimeLabel,
              z: slZTxt,
              zNorm: sl.zNorm.toFixed(2),
              A: sl.areaRing.toFixed(2),
              R: seed.R.toFixed(2),
              r: seed.rIn.toFixed(2),
              V: sl.totalV.toFixed(3),
              sweptV: sl.sweptV.toFixed(3),
              remV: sl.remV.toFixed(3),
              pct: slPct
            }
          : { kind: 'V3', hasSlice: false, hasArchSpec: false, R: seed.R.toFixed(2), r: seed.rIn.toFixed(2), V: vc.V.toFixed(3) },
        stream: archSpec
          ? {
              symbol: 'ΔΦ',
              digits: slDigits,
              lockedCount: slLocked,
              activeIdx: clamp(slLocked - 1, 0, slDigits.length - 1),
              scalar: 'α=' + archSpec.alpha.toFixed(2) + ' · ' + archDbTxt,
              hint: 'p(z)=' + archSpec.proportion.toFixed(2) + ' · ' + archSpec.mode.toUpperCase() + ' · ' + sl.regimeLabel
            }
          : (sl.active
            ? {
                symbol: '∫A',
                digits: slDigits,
                lockedCount: slLocked,
                activeIdx: clamp(slLocked - 1, 0, slDigits.length - 1),
                scalar: slPct + '% V · ' + sl.regimeLabel,
                hint: '∫A dz = ' + sl.sweptV.toFixed(2) + ' / ' + sl.totalV.toFixed(2) + ' · rem ' + sl.remV.toFixed(2)
              }
            : {
                symbol: 'R' + bw.widthBits,
                digits: bw.hex,
                lockedCount: lockedNibbles,
                activeIdx: nibIdx,
                scalar: 'V = ' + vc.V.toFixed(3),
                hint: 'Origin 0 ↔ ∞ · 0x' + seed.activeNibble.hex
              })
      },
      {
        id: 'lockV',
        clef: 'Lock V',
        label: 'Lock V',
        role: 'Isochoric Invariant',
        formulaText: 'R³ − r³ = ' + r0Lock.toFixed(2) + '³   (dR/dr = η²)',
        parts: { kind: 'lockV', R0: r0Lock.toFixed(2), eta2: (vc.eta * vc.eta).toFixed(3), dV: vc.dynamics.dVOverV.toFixed(2) },
        stream: {
          symbol: 'R' + bw.widthBits,
          digits: bw.hex,
          lockedCount: lockedNibbles,
          activeIdx: nibIdx,
          scalar: 'η² = ' + (vc.eta * vc.eta).toFixed(3),
          hint: 'V̇/V = 0 · Conserved Staff'
        }
      },
      {
        id: 'conj',
        clef: kc.active ? 'P̄·cos' : 'P̄',
        label: 'P̄ Conj',
        role: kc.active ? ('Two-Clef V₄ · ' + kc.alignmentTag) : 'Real Trace · xⁿ ± x⁻ⁿ',
        formulaText: '½(P + P̄) = Re(P)   [xⁿ + x̄ⁿ]' + kleinCosSuffix,
        parts: {
          kind: 'conj',
          re: phPt.x.toFixed(3),
          sym: 'xⁿ + x̄ⁿ',
          kleinLabel: kv.label,
          hasKleinCos: kc.active,
          kleinCosLabel: kc.label,
          alignmentTag: kc.alignmentTag
        },
        stream: {
          symbol: 'P̄',
          digits: bw.twins.conjP,
          lockedCount: lockedNibbles,
          activeIdx: nibIdx,
          scalar: kc.active ? ('Re=' + phPt.x.toFixed(2) + ' · ' + kc.alignmentTag) : ('Re = ' + phPt.x.toFixed(3)),
          hint: kc.active ? ('V₄ ' + kv.label + ' ⇄ cos ' + kc.label + ' (iP)') : 'Mirror Trace · Palindrome'
        }
      },
      {
        id: 'null',
        clef: kc.active ? '−P·cos' : '−P',
        label: '−P Null',
        role: kc.active ? ('Antipodal V₄ · ' + kc.alignmentTag) : 'Antipodal Cancellation',
        formulaText: 'P + (−P) = 0   [P + (~P + 1) = 0]' + kleinCosSuffix,
        parts: {
          kind: 'null',
          anti: bw.twins.antiP.slice(0, 8),
          kleinLabel: kv.label,
          hasKleinCos: kc.active,
          kleinCosLabel: kc.label,
          alignmentTag: kc.alignmentTag
        },
        stream: {
          symbol: '0',
          digits: bw.twins.nullSumHex,
          lockedCount: bw.nibbles,
          activeIdx: nibIdx,
          scalar: kc.active ? ('−∞ dB · ' + kc.alignmentTag) : '−∞ dB',
          hint: kc.active ? ('V₄ ' + kv.label + ' ⇄ cos ' + kc.label + ' (iP)') : 'Exact Origin Null (+1 Bridge)'
        }
      },
      {
        id: 'selfSim',
        clef: 'αᵈ',
        label: 'αᵈ Lock',
        role: 'Self-Similar 1 − ηᵈ = η',
        formulaText: '1 − η^' + ss.dEff.toFixed(1) + ' = η   (α = ' + ss.lockSymbol + ')',
        parts: { kind: 'selfSim', d: ss.dEff.toFixed(1), sym: ss.nearestAnchor.symbol, alpha: ss.alphaStar.toFixed(4), eta: ss.eta.toFixed(3) },
        stream: {
          symbol: ss.nearestAnchor.symbol,
          digits: ssDigits,
          lockedCount: ssLockedChars,
          activeIdx: clamp(ssLockedChars - 1, 0, ssDigits.length - 1),
          scalar: 'η = ' + ss.eta.toFixed(3),
          hint: ss.nearestAnchor.name + ' · ' + ssCentsTxt
        }
      },
      {
        id: 'collapse',
        clef: mu > 0.005
          ? ('S_' + seed.dEff.toFixed(1) + '·Φ')
          : ('S_' + seed.dEff.toFixed(1)),
        label: 'S_d(N)',
        role: mu > 0.005
          ? 'Cross-Dim Monad S_d(N) · Quadrature Endomorphism Φ(λ, μ)'
          : 'Cross-Dim Monad S_d(N) = A_d(cos θ, sin θ) ⇄ R_W',
        formulaText: iwMonadFormula,
        parts: iwMonadParts,
        stream: iwMonadStream
      },
      {
        id: 'clef',
        clef: stSpace.floorZoomActive
          ? ('8^' + seed.sigma + '·T')
          : ('8^' + seed.sigma),
        label: '8^σ · T',
        role: stSpace.floorZoomActive
          ? ('State-Space Scale (Ξ = 2^σ·T · Φ=' + stSpace.radiancePotential.toFixed(2) + ')')
          : 'Base-8 Sentinel Scale',
        formulaText: stSpace.floorZoomActive
          ? ('V_σ = 8^' + seed.sigma + '·V₀(R³ − r³) · Ξ = ' + stSpace.xiLabel)
          : ('V_σ = 8^' + seed.sigma + ' · V₀(R³ − r³)'),
        parts: {
          kind: 'clef',
          sigma: (seed.sigma >= 0 ? '+' : '') + seed.sigma,
          R: seed.R.toFixed(2),
          r: seed.rIn.toFixed(2),
          hasT: stSpace.floorZoomActive,
          T: stSpace.timeLabel,
          xi: stSpace.xiLabel,
          locked: stSpace.isObserverLocked && !stSpace.isIdle,
          rad: stSpace.radiancePotential.toFixed(2),
          regime: stSpace.regime
        },
        stream: stSpace.floorZoomActive
          ? {
              symbol: 'Ξ',
              digits: (stSpace.isObserverLocked
                ? '1.000000000000'
                : (Number.isFinite(stSpace.xi) && stSpace.xi >= 1e-4 && stSpace.xi < 1e6
                  ? stSpace.xi.toFixed(8)
                  : ('2^' + (stSpace.log2Xi >= 0 ? '+' : '−') + Math.abs(stSpace.log2Xi).toFixed(2)))),
              lockedCount: stSpace.isObserverLocked ? 12 : clamp(Math.round((1 - Math.min(1, Math.abs(stSpace.log2Xi) / 12)) * 10), 2, 10),
              activeIdx: nibIdx % 10,
              scalar: stSpace.isObserverLocked
                ? ('T=' + stSpace.timeLabel + ' · LOCK ★')
                : ('T=' + stSpace.timeLabel + ' · Φ' + stSpace.radiancePotential.toFixed(2)),
              hint: 'log₂Ξ = ' + stSpace.sigma + (stSpace.log2T >= 0 ? '+' : '') + stSpace.log2T.toFixed(2) + ' · ' + stSpace.regime
            }
          : {
              symbol: 'π',
              digits: '3.14159274',
              lockedCount: 10,
              activeIdx: nibIdx % 10,
              scalar: piHex,
              hint: 'R·2^' + seed.sigma + ' · V·8^' + seed.sigma + ' · Φ=' + stSpace.radiancePotential.toFixed(2)
            }
      },
      {
        id: 'delta',
        clef: (med.tankActive && !opts.foldPreview) ? 's=−γ+iω' : 'δ↔∞',
        label: 'δ ↔ ∞',
        role: (med.tankActive && !opts.foldPreview)
          ? (med.meshActive ? 'Fluid Tank + Conductive Mesh' : 'Eikonal Fluid Medium (s = −γ + iω)')
          : (med.meshActive ? 'Conductive Surface Tension (½uᵀLu)' : 'Dirac Origin ↔ Horizon'),
        formulaText: (med.tankActive && !opts.foldPreview)
          ? ('s = −' + med.gamma.toFixed(3) + ' + i' + med.omegaDamped.toFixed(2) + '   (Q = ' + qText + ')')
          : 'δ₀ ⇄ ∞   (Δₓ · ½uᵀLu)',
        parts: {
          kind: 'delta',
          peak: '0x' + bw.grayPeakVal.toString(16).toUpperCase(),
          idx: String(bw.grayPeakIdx),
          dirE: dirE.toFixed(2),
          mesh: med.meshActive,
          tank: med.tankActive && !opts.foldPreview,
          gamma: med.gamma.toFixed(3),
          omega: med.omegaDamped.toFixed(2),
          Q: qText,
          overdamped: med.overdamped,
          wavefolding: med.wavefolding,
          peakAbs: med.peakAbs.toFixed(2),
          dominantL: meshModes ? meshModes.dominantL : 0,
          dominantMode: meshModeTag,
          regime: meshRegime,
          foldCoupling: Math.fround(foldChi),
          foldPct: foldPct,
          foldPolarity: foldPol
        },
        stream: deltaStream
      }
    ];

    // Automatic "Fewest Accidentals" Musical Key-Change Selector
    var autoKeyId = 'V3';
    if (seed.lambda > 0.02 || seed.kappa > 0.02 || mu > 0.02 || hasBeta4D) autoKeyId = 'collapse';
    else if (ss.isLocked && seed.rIn > 0.05) autoKeyId = 'selfSim';
    else if (state.lockVolume) autoKeyId = 'lockV';
    else if (seed.sigma !== 0 || stSpace.floorZoomActive) autoKeyId = 'clef';
    else if (opts.foldPreview || med.tankActive || med.meshActive) autoKeyId = 'delta';
    else if (sl.active) autoKeyId = 'V3';
    else if (toggles.strobeN) autoKeyId = 'delta';
    else if (twinMode === 'conjugate') autoKeyId = 'conj';
    else if (twinMode === 'antipodal') autoKeyId = 'null';

    var requested = (opts.pinnedKey && opts.pinnedKey !== 'auto') ? String(opts.pinnedKey) : autoKeyId;
    var activeKey = keys[0];
    for (var ki = 0; ki < keys.length; ki++) {
      if (keys[ki].id === requested) { activeKey = keys[ki]; break; }
    }
    var isAuto = (!opts.pinnedKey || opts.pinnedKey === 'auto');

    return {
      isAuto: isAuto,
      autoKeyId: autoKeyId,
      activeKeyId: activeKey.id,
      activeKey: activeKey,
      keys: keys,
      selfSimilar: ss,
      medium: med,
      stateSpace: stSpace,
      slice: sl,
      archSpec: archSpec,
      klein: kv,
      kleinCos: kc,
      endomorphism: endo,
      seed: seed
    };
  }

  // ---- Stage 4b-2 (§§5.6–5.7): Harmor Void Cavity Collapse (lambda), Resonant Attraction (kappa),
  //      & 4-Bit Orbit "Violin Bow" Lock-In / Top-Down Richter-Yaw Extractor ----

  function parseHexNibbles(hexStr) {
    var clean = String(hexStr || '8ADEFEDA85210125').replace(/^0x/i, '').replace(/[^0-9a-fA-F]/g, '').toUpperCase();
    if (!clean.length) clean = '8888888888888888';
    if (clean.length < 4) clean = (clean + '8888').slice(0, 4);
    if (clean.length > 64) clean = clean.slice(0, 64);
    var out = new Uint8Array(clean.length);
    for (var i = 0; i < clean.length; i++) out[i] = parseInt(clean[i], 16) & 0xF;
    return { hex: clean, nibbles: out };
  }

  function nibbleToUnit(n) {
    // §5.6 Zero-crossing pivot: 0x8 (1000) -> exact 0.0, 0xF -> +1.0, 0x0 -> -1.0
    return n >= 8 ? ((n - 8) / 7) : ((n - 8) / 8);
  }

  function unitToNibble(v) {
    var x = clamp(Number(v || 0), -1, 1);
    return x >= 0 ? clamp(Math.round(8 + x * 7), 8, 15) : clamp(Math.round(8 + x * 8), 0, 8);
  }

  // Periodic Fritsch-Carlson monotone-cubic interpolation across cyclic nibble knots
  function sampleCyclicMonotoneNibbles(nibbles, bins) {
    var M = nibbles.length;
    var y = new Float64Array(M);
    for (var i = 0; i < M; i++) y[i] = nibbleToUnit(nibbles[i]);
    var sec = new Float64Array(M);
    for (var j = 0; j < M; j++) sec[j] = y[(j + 1) % M] - y[j];
    var m = new Float64Array(M);
    for (var k = 0; k < M; k++) {
      var dPrev = sec[(k - 1 + M) % M];
      var dNext = sec[k];
      if (dPrev * dNext <= 0) m[k] = 0;
      else m[k] = 0.5 * (dPrev + dNext);
    }
    // Enforce Fritsch-Carlson monotonicity clamp so spline never overshoots knots
    for (var s = 0; s < M; s++) {
      var dk = sec[s];
      if (Math.abs(dk) < 1e-12) {
        m[s] = 0;
        m[(s + 1) % M] = 0;
      } else {
        var a = m[s] / dk;
        var b = m[(s + 1) % M] / dk;
        var h2 = a * a + b * b;
        if (h2 > 9) {
          var tau = 3 / Math.sqrt(h2);
          m[s] = tau * a * dk;
          m[(s + 1) % M] = tau * b * dk;
        }
      }
    }
    var out = new Float32Array(bins);
    for (var bi = 0; bi < bins; bi++) {
      var pos = (bi / bins) * M;
      var idx = Math.floor(pos) % M;
      var nxt = (idx + 1) % M;
      var t = pos - Math.floor(pos);
      var t2 = t * t, t3 = t2 * t;
      var h00 = 2 * t3 - 3 * t2 + 1;
      var h10 = t3 - 2 * t2 + t;
      var h01 = -2 * t3 + 3 * t2;
      var h11 = t3 - t2;
      out[bi] = Math.fround(clamp(h00 * y[idx] + h10 * m[idx] + h01 * y[nxt] + h11 * m[nxt], -1, 1));
    }
    return out;
  }

  // §5.6 Harmor Void Cavity Collapse (lambda in [0,1]) & Resonant Attraction (kappa in [0,1])
  // Smoothly collapses 3D green hollow shell (R, r) into 2D green BitWave spline over #000000 silence
  // and computes next-shell register expansion S_k -> S_{k+1} (M -> 2M nibbles).
  function cavityCollapseProfile(state, opts) {
    state = state || {};
    opts = opts || {};
    var R = Math.max(0.1, Number(state.r != null ? state.r : 1));
    var rIn = clamp(Number(state.rIn != null ? state.rIn : 0.5), 0, R);
    var eta = clamp(rIn / R, 0, 1);
    var cosPsi = Math.sqrt(Math.max(0, 1 - eta * eta));
    var lambda = clamp(Number(opts.lambda != null ? opts.lambda : 0), 0, 1);
    var kappa = clamp(Number(opts.kappa != null ? opts.kappa : 0), 0, 1);
    var bins = clamp(Math.round(opts.bins || 128), 16, 512);

    // Optional multi-cycle & phase-matched BitWave bijection from (f, clefRoundM, phaseRad)
    var matchedPair = null;
    if (opts.matchCycles && !opts.hex) {
      matchedPair = bitwaveMatchState(state, { widthBits: opts.widthBits || 64 });
    }
    var srcSinHex = opts.hex || (matchedPair ? matchedPair.sinHex : undefined);
    var parsed = parseHexNibbles(srcSinHex);
    var nibbles = parsed.nibbles;
    var bitWave = sampleCyclicMonotoneNibbles(nibbles, bins);

    // Paired Cosine (I) BitWave register: explicit opts.cosHex, matched multi-cycle cos, or exact Rung-1 rol(W/4)
    var srcCosHex = opts.cosHex || (matchedPair ? matchedPair.cosHex : bitwaveSeedLadder(parsed.hex).rungs[1].hex);
    var parsedCos = parseHexNibbles(srcCosHex);
    var bitWaveCos = sampleCyclicMonotoneNibbles(parsedCos.nibbles, bins);

    var hasFormulas = !!(state.formulas && state.formulas.x && state.formulas.y);
    var sampleState = (hasFormulas && state.amp == null) ? Object.assign({}, state, { amp: 1 }) : state;
    var sampled = hasFormulas ? sample(sampleState, bins) : null;
    var pts = sampled ? sampled.points : null;

    var sphereX = new Float32Array(bins);
    var sphereY = new Float32Array(bins);
    var sphereZ = new Float32Array(bins);
    var shellCarrier = new Float32Array(bins);
    var attracted = new Float32Array(bins);
    var residual = new Float32Array(bins);
    var shellCarrierI = new Float32Array(bins);
    var attractedI = new Float32Array(bins);
    var residualI = new Float32Array(bins);
    var outX = new Float32Array(bins);
    var outY = new Float32Array(bins);
    var outZ = new Float32Array(bins);
    var outI = new Float32Array(bins);
    var outQ = new Float32Array(bins);

    var sqShell = 0, sqRes = 0, peakRes = 0, peakAbs = -1;
    var sqShellI = 0, sqResI = 0, peakResI = 0, peakAbsI = -1;
    for (var i = 0; i < bins; i++) {
      var uT = i / (bins - 1);
      var sx, sy, sz;
      if (pts && pts[i] && pts[i].valid) {
        sx = pts[i].x; sy = pts[i].y; sz = pts[i].z;
      } else {
        var ang = TAU * uT;
        sx = R * Math.cos(ang);
        sy = R * Math.sin(ang);
        sz = rIn * Math.sin(ang * 2) * 0.5;
      }
      var sc = clamp(sy / R, -1, 1);
      var att = (1 - kappa) * bitWave[i] + kappa * sc;
      var res = sc - att;

      var scI = clamp(sx / R, -1, 1);
      var attI = (1 - kappa) * bitWaveCos[i] + kappa * scI;
      var resI = scI - attI;

      var lineX = (uT * 2 - 1) * R;
      sphereX[i] = Math.fround(sx);
      sphereY[i] = Math.fround(sy);
      sphereZ[i] = Math.fround(sz);
      shellCarrier[i] = Math.fround(sc);
      attracted[i] = Math.fround(att);
      residual[i] = Math.fround(res);
      shellCarrierI[i] = Math.fround(scI);
      attractedI[i] = Math.fround(attI);
      residualI[i] = Math.fround(resI);

      outX[i] = Math.fround(lerp(sx, lineX, lambda));
      outY[i] = Math.fround(lerp(sy, att * R, lambda));
      outZ[i] = lambda >= 1 ? 0 : Math.fround((1 - lambda) * sz);
      outI[i] = Math.fround(lerp(sx, attI * R, lambda));
      outQ[i] = outY[i];

      sqShell += sc * sc;
      sqRes += res * res;
      var ar = Math.abs(res);
      if (ar > peakAbs) { peakAbs = ar; peakRes = res; }

      sqShellI += scI * scI;
      sqResI += resI * resI;
      var arI = Math.abs(resI);
      if (arI > peakAbsI) { peakAbsI = arI; peakResI = resI; }
    }

    var rmsShell = Math.sqrt(sqShell / bins);
    var rmsRes = Math.sqrt(sqRes / bins);
    var nullDb = rmsRes <= 1e-9 ? -Infinity : (20 * Math.log10(rmsRes / Math.max(rmsShell, 1e-9)));

    var rmsShellI = Math.sqrt(sqShellI / bins);
    var rmsResI = Math.sqrt(sqResI / bins);
    var nullDbI = rmsResI <= 1e-9 ? -Infinity : (20 * Math.log10(rmsResI / Math.max(rmsShellI, 1e-9)));
    var quadRms = Math.sqrt(0.5 * (rmsShellI * rmsShellI + rmsShell * rmsShell));

    var zeroCrossings = 0;
    for (var n0 = 0; n0 < nibbles.length; n0++) {
      if (nibbles[n0] === 8) zeroCrossings++;
    }

    // Build next outer sphere S_{k+1} expanded hex (M -> 2M nibbles, capped at 64 nibbles / 256 bits)
    var expHex = '';
    if (nibbles.length <= 32) {
      for (var ei = 0; ei < nibbles.length; ei++) {
        var aN = nibbles[ei];
        var bN = nibbles[(ei + 1) % nibbles.length];
        var midN = clamp(Math.round(0.5 * (aN + bN)), 0, 15);
        expHex += aN.toString(16).toUpperCase() + midN.toString(16).toUpperCase();
      }
    } else {
      expHex = parsed.hex;
    }

    return {
      R: Math.fround(R),
      rIn: Math.fround(rIn),
      eta: Math.fround(eta),
      cosPsi: Math.fround(cosPsi),
      lambda: Math.fround(lambda),
      kappa: Math.fround(kappa),
      wallThickness: Math.fround((1 - lambda) * Math.max(0, R - rIn)),
      voidFraction: Math.fround(lambda),
      hex: parsed.hex,
      sinHex: parsed.hex,
      cosHex: parsedCos.hex,
      matchedCycles: matchedPair ? matchedPair.cycles : 1,
      nibbles: nibbles,
      cosNibbles: parsedCos.nibbles,
      registerBits: nibbles.length * 4,
      nextOuterBits: Math.min(256, nibbles.length * 8),
      expandedHex: expHex,
      zeroCrossings: zeroCrossings,
      bins: bins,
      bitWave: bitWave,
      bitWaveCos: bitWaveCos,
      shellCarrier: shellCarrier,
      attracted: attracted,
      residual: residual,
      shellCarrierI: shellCarrierI,
      attractedI: attractedI,
      residualI: residualI,
      outX: outX,
      outY: outY,
      outZ: outZ,
      outI: outI,
      outQ: outQ,
      rmsShell: Math.fround(rmsShell),
      rmsResidual: Math.fround(rmsRes),
      nullDb: Number.isFinite(nullDb) ? Math.fround(nullDb) : -Infinity,
      isExactNull: rmsRes <= 1e-9,
      peakResidual: Math.fround(peakRes),
      peakResidualBits: bitInspect(peakRes),
      rmsShellI: Math.fround(rmsShellI),
      rmsResidualI: Math.fround(rmsResI),
      nullDbI: Number.isFinite(nullDbI) ? Math.fround(nullDbI) : -Infinity,
      isExactNullI: rmsResI <= 1e-9,
      peakResidualI: Math.fround(peakResI),
      quadratureRms: Math.fround(quadRms)
    };
  }

  // §5.7 Temporal Filtration: 4-Bit Orbit "Violin Bow" Quadrature Lock-In & Top-Down Richter-Yaw Extractor
  // Reuses Engine.fourBitOrbit() for exact right-triangle bow geometry, built-in -3 dB (R/sqrt(2)) cavity contact,
  // continuous or Order-N modular comb stepping, and real-time 4-bit nibble crystallization (0x8 = zero-crossing).
  function fourBitLockInYaw(state, playT, opts) {
    state = state || {};
    opts = opts || {};
    var R = Math.max(0.1, Number(state.r != null ? state.r : 1));
    var rIn = clamp(Number(state.rIn != null ? state.rIn : 0), 0, R);
    var eta = rIn / R;
    var modular = !!opts.modular;
    var orderN = clamp(Math.round(opts.orderN != null ? opts.orderN : (state.orderN != null ? state.orderN : 19)), 3, 96);
    var stride = Math.max(1, Math.round(opts.stride != null ? opts.stride : (state.n != null ? state.n : 1)));
    var g = gcd(stride, orderN);
    var subOrder = Math.floor(orderN / g);
    var bins = clamp(Math.round(opts.bins || 128), 32, 512);
    var gain = clamp(Number(opts.gain != null ? opts.gain : 1.6), 0.2, 6.0);

    var rawT = frac(Number(playT || 0));
    var modStep = Math.floor(rawT * orderN);
    var modSlot = (modStep * stride) % orderN;
    var effT = modular ? (modSlot / orderN) : rawT;

    // Sample cavity signal once (or reuse caller-supplied pre-sampled points)
    var pts = opts.points;
    if (!pts) {
      if (state.formulas && state.formulas.x && state.formulas.y) {
        pts = sample(state, bins).points;
      } else {
        pts = [];
      }
    }
    var pLen = pts.length;
    var sig = new Float32Array(pLen);
    var sigSum = 0;
    for (var s0 = 0; s0 < pLen; s0++) {
      var pt = pts[s0];
      var sv = (pt && pt.valid && Number.isFinite(pt.y)) ? clamp(pt.y / R, -2.5, 2.5) : 0;
      sig[s0] = sv;
      sigSum += sv;
    }
    var sigMean = pLen > 0 ? (sigSum / pLen) : 0;

    function evalAtT(tVal) {
      var orb = fourBitOrbit(state, tVal);
      var theta = orb.theta;
      var scanPhi = TAU * tVal;
      var sinT = Math.sin(theta);
      var sin2 = sinT * sinT;

      // Exact Violin Bow Right-Triangle Area = (1/2)*(R*sin(theta))^2 = (R^2/4)*(1 - cos(2*theta))
      var bowArea = 0.5 * R * R * sin2;
      var bowHypotenuse = Math.SQRT2 * R * Math.abs(sinT);
      // Closest approach of bow hypotenuse midpoint to origin: R * sqrt(1 - 0.5*sin^2(theta)) in [R/sqrt(2), R]
      var dMid = R * Math.sqrt(Math.max(0, 1 - 0.5 * sin2));
      var halfPowerRadius = R * Math.SQRT1_2;
      var cavityContact = rIn > 1e-6 && dMid <= (rIn + 1e-6);
      var penetration = cavityContact ? (rIn - dMid) : 0;

      // Broadband Gaussian Violin-Bow Lock-In Pickup (I = even/local amplitude, Q = quadrature slope)
      // Works across ANY carrier frequency (1x sine, 9-cycle Analytic Morlet burst, Weierstrass, Lissajous)
      // while remaining identically 0 (nibble 0x8) on flat DC or silent cavity signals.
      var accI = 0, accQ = 0, wSum = 0;
      if (pLen > 0) {
        var inv2Sig2 = 1 / (2 * 0.14 * 0.14);
        for (var i = 0; i < pLen; i++) {
          var phi = (i / pLen) * TAU;
          var dPhi = phi - scanPhi;
          if (dPhi > PI) dPhi -= TAU;
          else if (dPhi < -PI) dPhi += TAU;
          var win = Math.exp(-(dPhi * dPhi) * inv2Sig2);
          if (win < 1e-5) continue;
          var sAC = sig[i] - sigMean;
          accI += sAC * Math.cos(dPhi) * win;
          accQ += sAC * Math.sin(dPhi) * win;
          wSum += win;
        }
      }
      var invW = wSum > 1e-9 ? (1.0 / wSum) : 0;
      var lockI = accI * invW;
      var lockQ = accQ * invW;
      var lockMag = Math.sqrt(lockI * lockI + lockQ * lockQ);

      // Cavity contact boost when hypotenuse penetrates past -3 dB boundary into inner cavity
      var contactBoost = cavityContact ? (1 + 0.35 * clamp(penetration / Math.max(0.05, R * (1 - Math.SQRT1_2)), 0, 1)) : 1.0;
      var yawProj = (lockI + 0.65 * lockQ) * gain * contactBoost;
      var yawNorm = clamp(yawProj, -1, 1);
      var yawRad = yawNorm * (PI * 0.25);
      var nib = unitToNibble(yawNorm);

      return {
        orbit: orb,
        effT: effT,
        bowArea: Math.fround(bowArea),
        bowHypotenuse: Math.fround(bowHypotenuse),
        dMid: Math.fround(dMid),
        halfPowerRadius: Math.fround(halfPowerRadius),
        eta: Math.fround(eta),
        etaCrossesHalfPower: eta >= (Math.SQRT1_2 - 1e-6),
        cavityContact: cavityContact,
        penetration: Math.fround(penetration),
        modular: modular,
        orderN: orderN,
        stride: stride,
        gcd: g,
        subOrder: subOrder,
        modSlot: modSlot,
        lockI: Math.fround(lockI),
        lockQ: Math.fround(lockQ),
        lockMag: Math.fround(lockMag),
        yawNorm: Math.fround(yawNorm),
        yawRad: Math.fround(yawRad),
        yawDeg: Math.fround((yawRad * 180) / PI),
        nibbleVal: nib,
        nibbleHex: nib.toString(16).toUpperCase(),
        nibbleBin: nib.toString(2).padStart(4, '0')
      };
    }

    var cur = evalAtT(effT);

    // Optional deterministic full-sweep 16-nibble BitWave extraction
    if (opts.sweepNibbles) {
      var sweepN = clamp(Math.round(opts.sweepNibbles), 4, 64);
      var nibs = new Uint8Array(sweepN);
      var trace = new Float32Array(sweepN);
      var hexOut = '';
      for (var sw = 0; sw < sweepN; sw++) {
        var tSw = modular ? (((sw * stride) % orderN) / orderN) : (sw / sweepN);
        var ev = evalAtT(tSw);
        nibs[sw] = ev.nibbleVal;
        trace[sw] = ev.yawNorm;
        hexOut += ev.nibbleHex;
      }
      cur.extractedNibbles = nibs;
      cur.extractedHex = hexOut;
      cur.yawTrace = trace;
    }

    return cur;
  }

  // Discrete Order N Cyclic Group Strobe:
  // Quantizes the continuous curve into N discrete states P_0 .. P_{N-1},
  // and traces the cyclic subgroup generated by stride g = round(n):
  //   0 -> g mod N -> 2g mod N -> ... -> 0  (size = N / gcd(g, N)).
  // When N is prime (like secp256k1's group order N!), gcd(g, N) = 1 for all
  // 1 <= g < N, so EVERY stride visits all N elements (cofactor 1)!
  function discreteGroup(state, points) {
    var N = clamp(Math.round(state.orderN != null ? state.orderN : 19), 3, 96);
    var stride = Math.max(1, Math.round(state.n != null ? state.n : 1));
    var g = gcd(stride, N);
    var subOrder = Math.floor(N / g);
    var visited = new Array(N).fill(false);
    var orbit = [];
    var cur = 0;
    for (var s = 0; s < subOrder; s++) {
      orbit.push(cur);
      visited[cur] = true;
      cur = (cur + stride) % N;
    }
    orbit.push(0); // close cycle back to identity element 0

    var nodes = new Array(N);
    var hasPts = points && points.length > 1;
    for (var j = 0; j < N; j++) {
      var tj = j / N;
      var pt;
      if (hasPts) {
        var idx = Math.round(tj * (points.length - 1));
        pt = points[idx];
      } else {
        pt = point(state, tj);
      }
      nodes[j] = {
        idx: j,
        t: tj,
        x: pt ? pt.x : NaN,
        y: pt ? pt.y : NaN,
        z: pt ? pt.z : NaN,
        valid: !!(pt && pt.valid),
        inSubgroup: visited[j]
      };
    }

    return {
      N: N,
      stride: stride,
      gcd: g,
      subOrder: subOrder,
      isPrime: isPrimeInt(N),
      nodes: nodes,
      orbit: orbit
    };
  }

  // Continuous Klein Four-Group V4 = {I, -I, C, -C} morph parameter (0..3):
  //   0.00 = Off (I)           | antiWeight = 0, conjWeight = 0
  //   1.00 = -P Null (-I)      | antiWeight = 1, conjWeight = 0, antiScale = -1
  //   2.00 = P̄ Conj (C)        | antiWeight = 0, conjWeight = 1, conjYScale = -1
  //   3.00 = Both (V4)         | antiWeight = 1, conjWeight = 1, antiScale = -1, conjYScale = -1
  // Between detents, Parseval quadrature weights (cos² + sin² ≡ 1) and continuous parity scales
  // breathe through the exact origin null (k = 0.5, 2.5) and Real Trace fold y = 0 (k = 1.5).
  function kleinMorphFromMode(mode) {
    if (mode === 'off') return 0;
    if (mode === 'antipodal') return 1;
    if (mode === 'conjugate') return 2;
    return 3;
  }

  function kleinV4State(kleinMorph, fallbackMode) {
    var k = (typeof kleinMorph === 'number' && isFinite(kleinMorph))
      ? clamp(kleinMorph, 0, 3)
      : kleinMorphFromMode(fallbackMode || 'both');
    var antiWeight = 0;
    var conjWeight = 0;
    var antiScale = -1;
    var conjYScale = -1;
    if (k <= 1) {
      var u0 = k;
      antiWeight = Math.sin(PI * 0.5 * u0);
      conjWeight = 0;
      antiScale = Math.cos(PI * u0);
      conjYScale = 1;
    } else if (k <= 2) {
      var u1 = k - 1;
      antiWeight = Math.cos(PI * 0.5 * u1);
      conjWeight = Math.sin(PI * 0.5 * u1);
      antiScale = -1;
      conjYScale = Math.cos(PI * u1);
    } else {
      var u2 = k - 2;
      conjWeight = 1;
      antiWeight = Math.sin(PI * 0.5 * u2);
      antiScale = Math.cos(PI * u2);
      conjYScale = -1;
    }
    // Snap near-exact cardinal detents to clean floating-point 0 / ±1
    if (antiWeight < 1e-4) antiWeight = 0;
    if (antiWeight > 1 - 1e-4) antiWeight = 1;
    if (conjWeight < 1e-4) conjWeight = 0;
    if (conjWeight > 1 - 1e-4) conjWeight = 1;
    if (Math.abs(antiScale + 1) < 1e-4) antiScale = -1;
    else if (Math.abs(antiScale - 1) < 1e-4) antiScale = 1;
    else if (Math.abs(antiScale) < 1e-4) antiScale = 0;
    if (Math.abs(conjYScale + 1) < 1e-4) conjYScale = -1;
    else if (Math.abs(conjYScale - 1) < 1e-4) conjYScale = 1;
    else if (Math.abs(conjYScale) < 1e-4) conjYScale = 0;

    var mode = k < 0.05 ? 'off' : (k < 1.35 ? 'antipodal' : (k < 2.35 ? 'conjugate' : 'both'));
    var label;
    if (k <= 0.04) label = 'Off';
    else if (Math.abs(k - 1) <= 0.04) label = '\u2212P';
    else if (Math.abs(k - 2) <= 0.04) label = 'P\u0304';
    else if (k >= 2.96) label = 'V\u2084';
    else if (k < 1) label = 'I\u2192\u2212P';
    else if (k < 2) label = '\u2212P\u21C4P\u0304';
    else label = 'P\u0304\u2192V\u2084';

    return {
      kleinMorph: Math.fround(k),
      antiWeight: Math.fround(antiWeight),
      conjWeight: Math.fround(conjWeight),
      antiScale: Math.fround(antiScale),
      conjYScale: Math.fround(conjYScale),
      showAnti: antiWeight > 1e-3,
      showConj: conjWeight > 1e-3,
      mode: mode,
      label: label
    };
  }

  // Klein_State mod Cosine — Deterministic Quarter-Cycle Clef Transposition:
  //   Same arrangement P(t) evaluated at exact quarter-cycle offset t_cos = (t + 1/4) mod 1
  //   (zero-cost index shift on the sampled trajectory — like Bass Clef vs. Treble Clef playing
  //   the same sheet music with deterministic intervalic guarantees on Order N):
  //   - N ≡ 0 (mod 4): exact lattice lock (N/4 lands on an Order-N vertex)
  //   - N ≡ 2 (mod 4): half-step antipodal mirror alignment
  //   - N ≡ 1,3 (mod 4) (including all odd primes): strict quadrature interleaving between vertices
  function kleinCosineState(kleinCosMorph, orderN, stride) {
    var k = (typeof kleinCosMorph === 'number' && isFinite(kleinCosMorph))
      ? clamp(kleinCosMorph, 0, 3)
      : 0;
    var kv = kleinV4State(k, 'off');
    var N = clamp(Math.round(orderN != null ? orderN : 19), 3, 96);
    var st = Math.max(1, Math.round(stride != null ? stride : 1));
    var mod4 = N % 4;
    var clefLock = (mod4 === 0);
    var halfLock = (mod4 === 2);
    var interleaved = (mod4 === 1 || mod4 === 3);
    var shiftSteps = N / 4;
    var alignmentTag = clefLock ? '4|N LOCK' : (halfLock ? '2|N HALF' : 'INTERLEAVE');
    return {
      active: k > 0.01,
      kleinCosMorph: kv.kleinMorph,
      antiWeight: kv.antiWeight,
      conjWeight: kv.conjWeight,
      antiScale: kv.antiScale,
      conjYScale: kv.conjYScale,
      showAnti: kv.showAnti,
      showConj: kv.showConj,
      mode: kv.mode,
      label: kv.label,
      orderN: N,
      stride: st,
      mod4: mod4,
      shiftSteps: shiftSteps,
      clefLock: clefLock,
      halfLock: halfLock,
      interleaved: interleaved,
      alignmentTag: alignmentTag
    };
  }

  // THE single twin truth (HARMONY_ENGINE.md §7). One implementation, shared by
  // playhead() and by the agent layer's eval_point tool so both agree bit-for-bit:
  // - antipodal: (−x, −y, −z) — 180° rotation / audio polarity flip
  // - conjugate: ( x, −y,  z) — negative-frequency reflection across real axis
  // - realTrace: ( x,  0,  z) — midpoint (P + P̄)/2 where imaginary parts cancel
  function twinOf(pt, mode, kleinMorph) {
    var hasMorph = (typeof kleinMorph === 'number' && isFinite(kleinMorph));
    var kv = hasMorph ? kleinV4State(kleinMorph, mode) : null;
    var m = kv ? kv.mode : (mode || 'both');
    var aS = kv ? kv.antiScale : -1;
    var cS = kv ? kv.conjYScale : -1;
    var antipodal = pt ? {
      x: Math.fround(aS * pt.x),
      y: Math.fround(aS * pt.y),
      z: Math.fround(aS * pt.z)
    } : null;
    var conjugate = pt ? {
      x: pt.x,
      y: Math.fround(cS * pt.y),
      z: pt.z
    } : null;
    var realTrace = pt ? { x: pt.x, y: 0, z: pt.z } : null;
    var activeTwin = null;
    if (m === 'antipodal') activeTwin = antipodal;
    else if (m === 'conjugate' || m === 'both') activeTwin = conjugate;
    return {
      twin: activeTwin,
      antipodal: antipodal,
      conjugate: conjugate,
      realTrace: realTrace,
      mode: m,
      klein: kv
    };
  }

  // THE single playhead & twin truth (HARMONY_ENGINE.md §7):
  // - antipodal: (−x, −y, −z) — 180° rotation / audio polarity flip
  // - conjugate: ( x, −y,  z) — negative-frequency reflection across real axis
  // - realTrace: ( x,  0,  z) — midpoint (P + P̄)/2 where imaginary parts cancel
  // When Order N Strobe (toggles.strobeN) is enabled, playT snaps in N discrete
  // cyclic generator steps so 3D, 2D scopes, and Float32 Bit Lab quantize in unison!
  function playhead(state, points, playT) {
    var effT = playT;
    var stepIdx = null;
    if (state.toggles && state.toggles.strobeN) {
      var N = clamp(Math.round(state.orderN != null ? state.orderN : 19), 3, 96);
      var stride = Math.max(1, Math.round(state.n != null ? state.n : 1));
      var rawStep = Math.floor(playT * N) % N;
      if (rawStep < 0) rawStep += N;
      // Walk along generator multiples: k * stride mod N
      stepIdx = (rawStep * stride) % N;
      effT = stepIdx / N;
    }

    var idx = (points && points.length) ? Math.round(effT * (points.length - 1)) : 0;
    var pt = (points && idx >= 0 && idx < points.length) ? points[idx] : null;
    if (pt && !pt.valid) pt = null;

    var mode = state.twinMode || (state.toggles && state.toggles.syzygy === false ? 'off' : 'both');
    var km = (typeof state.kleinMorph === 'number' && isFinite(state.kleinMorph)) ? state.kleinMorph : undefined;
    var tw = twinOf(pt, mode, km);

    var kcm = (typeof state.kleinCosMorph === 'number' && isFinite(state.kleinCosMorph)) ? state.kleinCosMorph : 0;
    var kvCos = kcm > 0.01 ? kleinCosineState(kcm, state.orderN, state.n) : null;
    var cosPt = null, cosTw = null;
    if (kvCos && points && points.length > 3) {
      var cosIdx = (idx + Math.round(points.length * 0.25)) % points.length;
      cosPt = points[cosIdx];
      if (cosPt && !cosPt.valid) cosPt = null;
      if (cosPt) cosTw = twinOf(cosPt, kvCos.mode, kcm);
    }

    return {
      point: pt,
      twin: tw.twin,
      antipodal: tw.antipodal,
      conjugate: tw.conjugate,
      realTrace: tw.realTrace,
      mode: tw.mode,
      klein: tw.klein,
      kleinCos: kvCos,
      cosPoint: cosPt,
      cosAntipodal: cosTw ? cosTw.antipodal : null,
      cosConjugate: cosTw ? cosTw.conjugate : null,
      idx: idx,
      effT: effT,
      stepIdx: stepIdx
    };
  }

  function readout(state, p) {
    if (!p) return { angle: '—', dist: '—', status: 'NO EVAL', distNum: NaN };
    var ang = Math.atan2(p.y, p.x);
    var angDeg = (ang * 180 / PI).toFixed(1);
    var angRad = ang.toFixed(4);
    var angle = angDeg + '° (' + angRad + ' rad)';
    var dist = Math.sqrt(p.x * p.x + p.y * p.y + p.z * p.z);
    var rIn = Math.min(state.rIn != null ? state.rIn : 0, state.r);
    var distText = dist.toFixed(3) + '  [r=' + rIn.toFixed(2) + '..R=' + state.r.toFixed(2) + ']';
    var st = zoneOf(dist, state);
    return { angle: angle, dist: distText, status: st, distNum: dist };
  }

  // ---- IEEE-754 FLOAT32 Bit Inspector ----
  function fmtNum(x) {
    if (Number.isNaN(x)) return 'NaN';
    if (x === Infinity) return '+∞';
    if (x === -Infinity) return '−∞';
    if (x === 0) return Object.is(x, -0) ? '−0' : '0';
    var av = Math.abs(x);
    if (av >= 1e7 || av < 1e-5) return x.toExponential(4);
    return String(parseFloat(x.toPrecision(6)));
  }

  function bitInspect(x) {
    var u32, kind;
    if (Number.isNaN(x)) {
      u32 = 0x7FC00000;
      kind = 'NaN';
    } else if (x === Infinity) {
      u32 = 0x7F800000;
      kind = '+∞';
    } else if (x === -Infinity) {
      u32 = 0xFF800000;
      kind = '−∞';
    } else {
      var buf = new ArrayBuffer(4);
      var dv = new DataView(buf);
      dv.setFloat32(0, x, false);
      u32 = dv.getUint32(0, false);
      kind = 'finite';
    }
    var hex = '0x' + u32.toString(16).toUpperCase().padStart(8, '0');
    var bin = u32.toString(2).padStart(32, '0');
    var signBit = bin.slice(0, 1);
    var expBits = bin.slice(1, 9);
    var mantBits = bin.slice(9, 32);
    var expRaw = parseInt(expBits, 2);
    var expDesc = expRaw === 255 ? 'sentinel (255)' : (expRaw === 0 ? 'subnormal' : '2^' + (expRaw - 127));
    return {
      val: fmtNum(x),
      hex: hex,
      bin: bin,
      signBit: signBit,
      expBits: expBits,
      mantBits: mantBits,
      expDesc: expDesc,
      kind: kind
    };
  }

  // ---- Ramanujan 1914 1/π Series vs. Fourier Odd-Harmonic Series ----
  function fact(n) {
    var res = 1;
    for (var i = 2; i <= n; i++) res *= i;
    return res;
  }

  function ramanujanSeries(maxK) {
    maxK = clamp(maxK == null ? 4 : maxK, 0, 6);
    var coeff = (2 * Math.SQRT2) / 9801;
    var ramSum = 0;
    var fourSum = 0;
    var rows = [];
    var piF32 = Math.fround(PI);
    var targetBits = bitInspect(piF32);

    for (var k = 0; k <= maxK; k++) {
      var num = fact(4 * k) * (1103 + 26390 * k);
      var fk = fact(k);
      var den = Math.pow(fk, 4) * Math.pow(396, 4 * k);
      ramSum += coeff * (num / den);
      var piRam = 1 / ramSum;
      var piRamF32 = Math.fround(piRam);
      var ramBits = bitInspect(piRamF32);
      var errRam = Math.abs(PI - piRam);
      var errRamDb = 20 * Math.log10(Math.max(1e-17, errRam));

      fourSum += ((k % 2 === 0) ? 1 : -1) / (2 * k + 1);
      var piFour = 4 * fourSum;
      var piFourF32 = Math.fround(piFour);
      var fourBits = bitInspect(piFourF32);
      var errFour = Math.abs(PI - piFour);
      var errFourDb = 20 * Math.log10(Math.max(1e-17, errFour));

      rows.push({
        k: k,
        piRam: piRam,
        piRamF32: piRamF32,
        ramHex: ramBits.hex,
        ramLocked: ramBits.hex === targetBits.hex,
        errRam: errRam,
        errRamDb: errRamDb,
        piFour: piFour,
        piFourF32: piFourF32,
        fourHex: fourBits.hex,
        fourLocked: fourBits.hex === targetBits.hex,
        errFour: errFour,
        errFourDb: errFourDb
      });
    }
    return {
      targetPiF32: piF32,
      targetHex: targetBits.hex,
      targetBits: targetBits,
      rows: rows
    };
  }

  // ---- Frobenius & secp256k1 point counting ----
  function fmtBig(x) {
    if (!isFinite(x)) return String(x);
    var a = Math.abs(x);
    if (a >= 1e6) return x.toExponential(3);
    return String(parseFloat(x.toPrecision(6)));
  }
  function fSci(x) {
    if (!isFinite(x)) return String(x);
    var a = Math.abs(x);
    if (a !== 0 && (a >= 1e6 || a < 1e-4)) return x.toExponential(3);
    return String(parseFloat(x.toPrecision(6)));
  }
  function bigSci(x) {
    if (typeof x === 'bigint' && x < 0n) return '-' + bigSci(-x);
    var s = String(x);
    if (s.length <= 18) return s;
    return s[0] + '.' + s.slice(1, 6) + 'e' + (s.length - 1);
  }

  function initSecp(state) {
    var SP = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEFFFFFC2Fn;
    var SN = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141n;
    var ST = SP + 1n - SN;
    var Gx = 0x79BE667EF9DCBBAC55A06295CE870B07029BFCDB2DCE28D959F2815B16F81798n;
    var Gy = 0x483ADA7726A3C4655DA4FBFC0E1108A8FD17B448A68554199C47D08FFB10D4B8n;
    var cosPhi = Number(ST) / (2 * Math.sqrt(Number(SP)));
    state.secp = {
      P: SP, N: SN, T: ST, Gx: Gx, Gy: Gy,
      Phi: Math.acos(cosPhi), Cos: cosPhi,
      SqrtP: Math.sqrt(Number(SP))
    };
    return state.secp;
  }

  function secpSeq(state, k) {
    var SP = state.secp.P, ST = state.secp.T;
    if (k === 0) return 2n;
    if (k === 1) return ST;
    var p2 = 2n, p1 = ST, i;
    for (i = 2; i <= k; i++) { var cur = ST * p1 - SP * p2; p2 = p1; p1 = cur; }
    return p1;
  }

  function secpReadout(state) {
    var k = state.frobK | 0;
    var SP = state.secp.P, SN = state.secp.N, ST = state.secp.T;
    var Sk = secpSeq(state, k);
    var countE = (SP ** BigInt(k)) + 1n - Sk;
    var phi = state.secp.Phi;
    var kdeg = (k * phi) * 180 / PI; if (kdeg < 0) kdeg += 360;
    var prefix = (state.secp.Gy % 2n === 0n) ? '02' : '03';
    var twoSqrt = 2 * state.secp.SqrtP;
    return {
      frobQ: 'q = p (secp256k1)',
      frobPhi: (phi * 180 / PI).toFixed(3) + '° · kφ ' + (kdeg % 360).toFixed(1) + '°',
      frobTrace: bigSci(Sk),
      frobCount: bigSci(countE),
      secpP: bigSci(SP),
      secpN: bigSci(SN),
      secpT: bigSci(ST),
      secpSqrt: fSci(state.secp.SqrtP) + ' (≈ FLT_MAX)',
      secpPhi: (phi * 180 / PI).toFixed(3) + '° · cos = ' + state.secp.Cos.toFixed(6),
      secpHasse: fSci(Math.abs(Number(ST))) + ' ≤ ' + fSci(twoSqrt),
      secpG: prefix + state.secp.Gx.toString(16).padStart(64, '0').slice(0, 20) + '…'
    };
  }

  function frobAngles(state) {
    var secp = state.curveMode === 'secp';
    return {
      secp: secp,
      phi: secp ? state.secp.Phi : state.phaseRad,
      k: state.frobK | 0
    };
  }

  function frobReadout(state) {
    var p = state.frobP, n = state.frobN, k = state.frobK;
    var q = Math.pow(p, n);
    var phi = state.phaseRad;
    var trace = 2 * Math.pow(q, k / 2) * Math.cos(k * phi);
    var count = Math.pow(q, k) + 1 - trace;
    return {
      frobQ: 'q = ' + p + '^' + n + ' = ' + q,
      frobPhi: (phi * 180 / PI).toFixed(1) + '° · kφ ' + ((k * phi) * 180 / PI).toFixed(1) + '°',
      frobTrace: fmtBig(trace),
      frobCount: fmtBig(count)
    };
  }

  // ---- Four-Bit Orbit (1000 ↔ 0001 Palindrome, 1111/F Pole, 0000 Pole & Quadray Tetrahedron) ----
  // Connects the binary palindrome duality of 8 (1000₂) and 1 (0001₂), the maximum
  // 4-bit nibble 15 (1111₂ / 0xF) at the North Pole (+Y), the origin/zero nibble
  // 0 (0000₂ / 0x0) at the South Pole (−Y), and the 4 Quadray tetrahedral basis
  // vectors (1,0,0,0), (0,1,0,0), (0,0,1,0), (0,0,0,1) radiating from (0,0,0,0).
  function fourBitOrbit(state, playT) {
    var R = Math.fround(Math.max(0.1, state.r || 1));
    var f = (state.f != null) ? state.f : 1;
    var ph = state.phaseRad || 0;
    var theta = TAU * f * (playT || 0) + ph;
    var c = Math.cos(theta);
    var s = Math.sin(theta);

    // Meridian (Front f(x) XY slice at z = 0) harmonic pair: 1000 (8) and 0001 (1)
    var m8 = { x: Math.fround(-R * c), y: Math.fround(-R * s), z: 0 };
    var m1 = { x: Math.fround( R * c), y: Math.fround( R * s), z: 0 };

    // Equatorial (Top XZ plane at y = 0) harmonic pair: 1000 (8) and 0001 (1)
    // Shares the exact same X-coordinate (±R·cos θ) as the Meridian orbit,
    // coalescing at (−R, 0, 0) [1000] and (+R, 0, 0) [0001] while orbiting around 1111/F!
    var e8 = { x: Math.fround(-R * c), y: 0, z: Math.fround(-R * s) };
    var e1 = { x: Math.fround( R * c), y: 0, z: Math.fround( R * s) };

    // Shared X-axis real projection (intersection of Front XY and Top XZ planes)
    var x8 = { x: Math.fround(-R * c), y: 0, z: 0 };
    var x1 = { x: Math.fround( R * c), y: 0, z: 0 };

    // Inscribed Regular Quadray Tetrahedron vertices on sphere of radius R:
    // D = (0,0,0,1) [0001] at top apex (+Y), and A=(1,0,0,0) [1000], B=(0,1,0,0) [0100], C=(0,0,1,0) [0010]
    var kFront = (2 * Math.SQRT2) / 3;
    var kBackZ = -Math.SQRT2 / 3;
    var kBackX = Math.sqrt(2 / 3);
    var yBase  = -1 / 3;

    var quadray = {
      D_0001: { x: 0, y: R, z: 0, label: '(0,0,0,1)', bits: '0001', dec: 1 },
      A_1000: { x: 0, y: Math.fround(R * yBase), z: Math.fround(R * kFront), label: '(1,0,0,0)', bits: '1000', dec: 8 },
      B_0100: { x: Math.fround(-R * kBackX), y: Math.fround(R * yBase), z: Math.fround(R * kBackZ), label: '(0,1,0,0)', bits: '0100', dec: 4 },
      C_0010: { x: Math.fround( R * kBackX), y: Math.fround(R * yBase), z: Math.fround(R * kBackZ), label: '(0,0,1,0)', bits: '0010', dec: 2 }
    };

    // Map vertical elevation y in [-R, +R] of the 0001 (1) orbiter to the 16 states of a 4-bit nibble (0000..1111/F)
    var elevNorm = clamp(0.5 * (s + 1), 0, 1); // 0 at bottom pole (-R -> 0000), 1 at top pole (+R -> 1111/F)
    var nibbleVal = clamp(Math.round(elevNorm * 15), 0, 15);
    var nibbleBin = nibbleVal.toString(2).padStart(4, '0');
    var nibbleHex = '0x' + nibbleVal.toString(16).toUpperCase();
    var deg = ((theta * 180 / PI) % 360 + 360) % 360;

    return {
      R: R,
      theta: theta,
      deg: deg,
      meridian8: m8,
      meridian1: m1,
      equator8: e8,
      equator1: e1,
      real8: x8,
      real1: x1,
      quadray: quadray,
      nibbleVal: nibbleVal,
      nibbleBin: nibbleBin,
      nibbleHex: nibbleHex
    };
  }

  // ---- §10 Chromatic Pitch/Cents & Cutaway Floor 3D Wavetable / MiniMeters Spectrogram ----
  var NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  function freqToNoteCents(freqHz) {
    if (!isFinite(freqHz) || freqHz <= 1e-3) {
      return { freqHz: 0, midi: 0, note: '—', octave: 0, cents: 0, label: '—' };
    }
    var midiFloat = 69 + 12 * (Math.log(freqHz / 440) / Math.LN2);
    var midi = Math.round(midiFloat);
    var cents = Math.round((midiFloat - midi) * 100);
    var pc = ((midi % 12) + 12) % 12;
    var octave = Math.floor(midi / 12) - 1;
    var note = NOTE_NAMES[pc] + String(octave);
    var cSign = cents >= 0 ? '+' : '−';
    var label = freqHz.toFixed(2) + 'Hz | ' + note + ' ' + cSign + ' ' + Math.abs(cents) + ' Cents';
    return {
      freqHz: Math.fround(freqHz),
      midi: midi,
      pitchClass: pc,
      note: note,
      octave: octave,
      cents: cents,
      label: label
    };
  }

  function smoothArr1D(arr, passes) {
    var n = arr.length;
    var src = new Float32Array(arr);
    var dst = new Float32Array(n);
    for (var p = 0; p < passes; p++) {
      for (var i = 0; i < n; i++) {
        var a = src[i > 0 ? i - 1 : 0];
        var b = src[i];
        var c = src[i < n - 1 ? i + 1 : n - 1];
        dst[i] = 0.25 * a + 0.5 * b + 0.25 * c;
      }
      var tmp = src; src = dst; dst = tmp;
    }
    return src;
  }

  // Zero-dependency radix-2 Cooley-Tukey FFT (Hann-windowed) for on-demand MP3/PCM spectral slices
  var _fftCache = {};
  function getFftTables(n) {
    if (_fftCache[n]) return _fftCache[n];
    var rev = new Uint16Array(n);
    var bits = Math.round(Math.log(n) / Math.LN2);
    for (var i = 0; i < n; i++) {
      var x = i, r = 0;
      for (var b = 0; b < bits; b++) { r = (r << 1) | (x & 1); x >>= 1; }
      rev[i] = r;
    }
    var hann = new Float32Array(n);
    for (var j = 0; j < n; j++) hann[j] = 0.5 * (1 - Math.cos(TAU * j / (n - 1)));
    var cosT = new Float32Array(n >> 1);
    var sinT = new Float32Array(n >> 1);
    for (var k = 0; k < (n >> 1); k++) {
      var a = -TAU * k / n;
      cosT[k] = Math.cos(a);
      sinT[k] = Math.sin(a);
    }
    var tbl = { rev: rev, hann: hann, cosT: cosT, sinT: sinT, re: new Float32Array(n), im: new Float32Array(n) };
    _fftCache[n] = tbl;
    return tbl;
  }

  // Exact Discrete Hilbert Transform H{s} via cached Radix-2 Cooley-Tukey FFT.
  // Returns the 90-degree quadrature partner w[i] = H{s}[i] for arbitrary-length signal s:
  //   H{cos(wt)} = +sin(wt), H{sin(wt)} = -cos(wt), preserving envelope & 4D norm s^2 + w^2.
  function hilbertQuadrature(signal) {
    var len = signal && signal.length ? signal.length : 0;
    var out = new Float32Array(len);
    if (len < 4) return out;

    // Choose power-of-2 FFT size (preserve exact length if already power-of-2 in [32..1024])
    var n = 256;
    if ((len & (len - 1)) === 0 && len >= 32 && len <= 1024) {
      n = len;
    } else if (len > 256) {
      n = 512;
    } else if (len <= 64) {
      n = 64;
    } else if (len <= 128) {
      n = 128;
    }

    var tbl = getFftTables(n);
    var re = tbl.re, im = tbl.im, rev = tbl.rev;

    // Resample onto uniform power-of-2 grid (exact copy when n === len)
    // Detrend non-periodic endpoint ramps (e.g. z = R*u on 3D Morlet) so periodic FFT Hilbert
    // has zero wrap cliff / logarithmic edge horn while periodic curves stay 100% bit-identical!
    var s0 = Number(signal[0]) || 0;
    var sLast = Number(signal[len - 1]) || 0;
    var sMin = s0, sMax = s0;
    for (var mm = 1; mm < len; mm++) {
      var vm = Number(signal[mm]) || 0;
      if (vm < sMin) sMin = vm;
      if (vm > sMax) sMax = vm;
    }
    var jump = sLast - s0;
    var span = sMax - sMin;
    var detrend = span > 1e-6 && Math.abs(jump) > 0.15 * span;
    var denom = Math.max(1, len - 1);

    for (var i = 0; i < n; i++) {
      var v;
      if (n === len) {
        v = (Number(signal[i]) || 0) - (detrend ? (s0 + jump * (i / denom)) : 0);
      } else {
        var pos = (i / n) * len;
        var i0 = Math.floor(pos) % len;
        var i1 = (i0 + 1) % len;
        var fr = pos - Math.floor(pos);
        var raw0 = (Number(signal[i0]) || 0) - (detrend ? (s0 + jump * (i0 / denom)) : 0);
        var raw1 = (Number(signal[i1]) || 0) - (detrend ? (s0 + jump * (i1 / denom)) : 0);
        v = raw0 * (1 - fr) + raw1 * fr;
      }
      re[rev[i]] = v;
      im[rev[i]] = 0;
    }

    // Forward FFT
    for (var size = 2; size <= n; size <<= 1) {
      var half = size >> 1;
      var step = n / size;
      for (var st = 0; st < n; st += size) {
        for (var k = 0; k < half; k++) {
          var ti = k * step;
          var wr = tbl.cosT[ti], wi = tbl.sinT[ti];
          var i0 = st + k, i1 = i0 + half;
          var tr = wr * re[i1] - wi * im[i1];
          var tiVal = wr * im[i1] + wi * re[i1];
          re[i1] = re[i0] - tr;
          im[i1] = im[i0] - tiVal;
          re[i0] += tr;
          im[i0] += tiVal;
        }
      }
    }

    // Exact analytic Hilbert multiplier:
    //   DC (0) & Nyquist (n/2) -> 0
    //   1..n/2-1 (pos freq)    -> * (-i): (re, im) -> (im, -re)
    //   n/2+1..n-1 (neg freq)  -> * (+i): (re, im) -> (-im, re)
    // Then conjugate im for inverse FFT via the same forward butterfly!
    var halfN = n >> 1;
    var tmpRe = new Float32Array(n);
    var tmpIm = new Float32Array(n);
    tmpRe[0] = 0; tmpIm[0] = 0;
    tmpRe[halfN] = 0; tmpIm[halfN] = 0;
    for (var k1 = 1; k1 < halfN; k1++) {
      tmpRe[k1] = im[k1];
      tmpIm[k1] = re[k1]; // -(-re) for conj(H[k])
    }
    for (var k2 = halfN + 1; k2 < n; k2++) {
      tmpRe[k2] = -im[k2];
      tmpIm[k2] = -re[k2]; // -(re) for conj(H[k])
    }
    for (var b = 0; b < n; b++) {
      re[rev[b]] = tmpRe[b];
      im[rev[b]] = tmpIm[b];
    }

    // Inverse FFT (re[i] / n)
    for (var size2 = 2; size2 <= n; size2 <<= 1) {
      var half2 = size2 >> 1;
      var step2 = n / size2;
      for (var st2 = 0; st2 < n; st2 += size2) {
        for (var k3 = 0; k3 < half2; k3++) {
          var ti2 = k3 * step2;
          var wr2 = tbl.cosT[ti2], wi2 = tbl.sinT[ti2];
          var j0 = st2 + k3, j1 = j0 + half2;
          var tr2 = wr2 * re[j1] - wi2 * im[j1];
          var tiVal2 = wr2 * im[j1] + wi2 * re[j1];
          re[j1] = re[j0] - tr2;
          im[j1] = im[j0] - tiVal2;
          re[j0] += tr2;
          im[j0] += tiVal2;
        }
      }
    }

    var invN = 1 / n;
    for (var o = 0; o < len; o++) {
      if (n === len) {
        out[o] = Math.fround(re[o] * invN);
      } else {
        var posO = (o / len) * n;
        var p0 = Math.floor(posO) % n;
        var p1 = (p0 + 1) % n;
        var frO = posO - Math.floor(posO);
        out[o] = Math.fround((re[p0] * (1 - frO) + re[p1] * frO) * invN);
      }
    }
    return out;
  }

  // Smooth polarity color mapping for 4D Phase Rotation cos(beta) in [-1, +1]:
  //   +1 (normal polarity) -> cyan #36d6c8 | 0 (90 deg quadrature) -> gold #ffd166 | -1 (inverted) -> magenta #ff5ca8
  function phase4dColor(betaDeg) {
    var b = Number(betaDeg || 0);
    if (!isFinite(b)) b = 0;
    var rad = (b * PI) / 180;
    var c = clamp(Math.cos(rad), -1, 1);
    var r, g, bl;
    if (c >= 0) {
      // Gold (255, 209, 102) -> Cyan (54, 214, 200)
      r  = Math.round(255 + c * (54 - 255));
      g  = Math.round(209 + c * (214 - 209));
      bl = Math.round(102 + c * (200 - 102));
    } else {
      // Gold (255, 209, 102) -> Magenta-Coral (255, 92, 168)
      var k = -c;
      r  = 255;
      g  = Math.round(209 + k * (92 - 209));
      bl = Math.round(102 + k * (168 - 102));
    }
    return {
      r: r / 255, g: g / 255, b: bl / 255,
      css: 'rgb(' + r + ',' + g + ',' + bl + ')',
      polarity: Math.fround(c),
      label: c > 0.25 ? '+POLAR' : (c < -0.25 ? '−INVERT' : 'QUAD 90°')
    };
  }

  // Unitary 4D Phase Rotation (Serum-2 style analytic wavetable frame rotation in C^2):
  //   y'(beta) = y * cos(beta) - H{y} * sin(beta),   w_y'(beta) = y * sin(beta) + H{y} * cos(beta)
  //   z'(beta) = z * cos(beta) - H{z} * sin(beta),   w_z'(beta) = z * sin(beta) + H{z} * cos(beta)
  // Strictly preserves pointwise 4D norm y'^2 + w_y'^2 + z'^2 + w_z'^2 === y^2 + H{y}^2 + z^2 + H{z}^2,
  // smoothly inverting polarity at beta = +/-180 deg without energy collapse.
  function rotatePhase4D(points, betaDeg, opts) {
    opts = opts || {};
    var bRaw = Number(betaDeg != null ? betaDeg : 0);
    if (!isFinite(bRaw)) bRaw = 0;
    var normDeg = ((((bRaw + 180) % 360) + 360) % 360) - 180;
    var rad = (normDeg * PI) / 180;
    var cosB = Math.cos(rad);
    var sinB = Math.sin(rad);
    var col = phase4dColor(normDeg);

    if (!points || !points.length || Math.abs(normDeg) <= 0.05) {
      return {
        active: false,
        betaDeg: 0,
        betaRad: 0,
        cosB: 1,
        sinB: 0,
        polarity: 1,
        polarityLabel: '+POLAR',
        color: col,
        norm4DDrift: 0,
        points: points || []
      };
    }

    var len = points.length;
    var ys = new Float32Array(len);
    var zs = new Float32Array(len);
    var zSq = 0;
    for (var i = 0; i < len; i++) {
      var pt = points[i];
      if (pt && pt.valid) {
        ys[i] = Number(pt.y || 0);
        var zv = Number(pt.z || 0);
        zs[i] = zv;
        zSq += zv * zv;
      }
    }
    var wy = hilbertQuadrature(ys);
    var hasZ = zSq > 1e-8;
    var wz = hasZ ? hilbertQuadrature(zs) : null;

    var out = new Array(len);
    var eBefore = 0, eAfter = 0;
    for (var j = 0; j < len; j++) {
      var p0 = points[j];
      if (!p0 || !p0.valid) {
        out[j] = p0;
        continue;
      }
      var x = Number(p0.x || 0);
      var y = ys[j];
      var z = zs[j];
      var hy = wy[j];
      var hz = wz ? wz[j] : 0;

      var yNew = y * cosB - hy * sinB;
      var wYNew = y * sinB + hy * cosB;
      var zNew = hasZ ? (z * cosB - hz * sinB) : z;
      var wZNew = hasZ ? (z * sinB + hz * cosB) : 0;

      eBefore += y * y + hy * hy + z * z + hz * hz;
      eAfter  += yNew * yNew + wYNew * wYNew + zNew * zNew + wZNew * wZNew;

      var wMag = Math.sqrt(wYNew * wYNew + wZNew * wZNew);
      var np = {
        x: Math.fround(x),
        y: Math.fround(yNew),
        z: Math.fround(zNew),
        w: Math.fround(wYNew >= 0 ? wMag : -wMag),
        valid: true
      };
      if (p0.i !== undefined) { np.i = p0.i; np.q = Math.fround(yNew); }
      out[j] = np;
    }

    var drift = eBefore > 1e-10 ? Math.abs(eAfter - eBefore) / eBefore : 0;
    return {
      active: true,
      betaDeg: Math.fround(normDeg),
      betaRad: Math.fround(rad),
      cosB: Math.fround(cosB),
      sinB: Math.fround(sinB),
      polarity: Math.fround(cosB),
      polarityLabel: col.label,
      color: col,
      norm4DDrift: Math.fround(drift),
      points: out
    };
  }

  // Exact classical hollow-sphere moment-of-inertia ratio:
  //   I_hollow(eta) / I_solid = (1 - eta^5) / (1 - eta^3)
  //                           = (1 + eta + eta^2 + eta^3 + eta^4) / (1 + eta + eta^2) in [1, 5/3]
  // Strictly singularity-free at eta -> 1-!
  function hollowSphereInertiaRatio(eta) {
    var e = clamp(Number(eta || 0), 0, 1);
    var e2 = e * e;
    var num = 1 + e + e2 + e2 * e + e2 * e2;
    var den = 1 + e + e2;
    return Math.fround(num / den);
  }

  // Stage 5K: Fluid-Driven Trackball Roll State (SU(2) unit quaternion around fixed epicenter)
  function createTrackballRoll() {
    var st = {
      q: [1, 0, 0, 0],     // [qw, qx, qy, qz]
      omega: [0, 0, 0],    // [wx, wy, wz]
      berryPhase: 0,
      rollSpeed: 0,
      steps: 0,
      reset: function () {
        st.q[0] = 1; st.q[1] = 0; st.q[2] = 0; st.q[3] = 0;
        st.omega[0] = 0; st.omega[1] = 0; st.omega[2] = 0;
        st.berryPhase = 0;
        st.rollSpeed = 0;
        st.steps = 0;
      }
    };
    return st;
  }

  // Two-way Fluid-Driven Trackball Coupling (2D Eikonal Tank slope nabla u <-> Rolling Hollow Sphere omega)
  // Scaled natively by Floor Depth, Gain amp, Hollow-Sphere Inertia mu_I(eta), and State-Space Scale (sigma, T, Phi)!
  function stepTrackballRoll(tb, tank, state, opts) {
    state = state || {};
    opts = opts || {};
    if (!tb) tb = createTrackballRoll();
    var fluidRoll = clamp(Number(opts.fluidRoll != null ? opts.fluidRoll : (state.fluidRoll || 0)), 0, 1);
    var R = Math.max(0.1, Number(state.r != null ? state.r : 1));
    var rIn = clamp(Number(state.rIn != null ? state.rIn : 0.45), 0, R);
    var eta = clamp(rIn / R, 0, 1);
    var inertiaRatio = hollowSphereInertiaRatio(eta);
    var ss = stateSpaceScale(state);

    if (fluidRoll <= 1e-4) {
      // Gently relax back to identity orientation when Fluid Roll is disengaged
      tb.q[0] += (1 - tb.q[0]) * 0.22;
      tb.q[1] *= 0.78; tb.q[2] *= 0.78; tb.q[3] *= 0.78;
      var qn0 = Math.hypot(tb.q[0], tb.q[1], tb.q[2], tb.q[3]) || 1;
      tb.q[0] /= qn0; tb.q[1] /= qn0; tb.q[2] /= qn0; tb.q[3] /= qn0;
      tb.omega[0] *= 0.6; tb.omega[1] *= 0.6; tb.omega[2] *= 0.6;
      tb.rollSpeed = Math.fround(Math.hypot(tb.omega[0], tb.omega[1], tb.omega[2]));
      return {
        active: false,
        q: [Math.fround(tb.q[0]), Math.fround(tb.q[1]), Math.fround(tb.q[2]), Math.fround(tb.q[3])],
        omega: [Math.fround(tb.omega[0]), Math.fround(tb.omega[1]), Math.fround(tb.omega[2])],
        rollSpeed: tb.rollSpeed,
        inertiaRatio: inertiaRatio,
        gradX: 0,
        gradZ: 0,
        berryPhase: Math.fround(tb.berryPhase),
        wakeAmp: 0,
        radiancePotential: ss.radiancePotential
      };
    }

    // 1. Sample 3x3 smoothed surface gradient nabla u_tank(0, 0) right beneath the epicenter
    var gradX = 0, gradZ = 0;
    if (tank && typeof tank.getField === 'function' && tank.size >= 8) {
      var N = tank.size;
      var uT = tank.getField();
      var mid = Math.floor(N * 0.5);
      var gxAcc = 0, gzAcc = 0, gCnt = 0;
      for (var dj = -1; dj <= 1; dj++) {
        for (var di = -1; di <= 1; di++) {
          var ci = mid + di, cj = mid + dj;
          if (ci > 1 && ci < N - 2 && cj > 1 && cj < N - 2) {
            var idx = cj * N + ci;
            gxAcc += 0.5 * (uT[idx + 1] - uT[idx - 1]);
            gzAcc += 0.5 * (uT[idx + N] - uT[idx - N]);
            gCnt++;
          }
        }
      }
      if (gCnt > 0) {
        gradX = clamp((gxAcc / gCnt) * (N * 0.14), -2.5, 2.5);
        gradZ = clamp((gzAcc / gCnt) * (N * 0.14), -2.5, 2.5);
      }
    }

    // 2. Floor / Octave / Gain coupled torque around horizontal floor hinge (omega_x ~ +gradZ, omega_z ~ -gradX)
    var floorDepth = clamp(Number(state.floorDepth != null ? state.floorDepth : 0.68), 0.15, 1.4);
    var floorSmooth = clamp(Number(state.floorSmooth != null ? state.floorSmooth : 0.52), 0, 1);
    var amp = clamp(Number(state.amp != null ? state.amp : 1.0), 0.2, 2.5);
    var betaRad = ((Number(state.phase4dDeg || 0)) * PI) / 180;
    var effGain = fluidRoll * floorDepth * Math.sqrt(amp) * clamp(ss.radiancePotential, 0.35, 2.5) * 0.55;
    var dt = clamp(0.18 * ss.pdeStepScale, 0.04, 0.32);
    var damp = clamp(0.06 + 0.16 * floorSmooth, 0.04, 0.35);

    var tauX = effGain * gradZ;
    var tauZ = -effGain * gradX;
    // 4D chirality couples gently into vertical spin around Y (holonomy / Berry twist)
    var tauY = fluidRoll * 0.12 * Math.sin(betaRad) * clamp(ss.radiancePotential, 0.5, 2.0);

    var shouldStep = opts.step !== false && !state.staticMode;
    var wakeAmp = 0;
    if (shouldStep) {
      tb.omega[0] = clamp((tb.omega[0] + (tauX / inertiaRatio) * dt) * (1 - damp), -2.4, 2.4);
      tb.omega[1] = clamp((tb.omega[1] + (tauY / inertiaRatio) * dt) * (1 - damp), -2.4, 2.4);
      tb.omega[2] = clamp((tb.omega[2] + (tauZ / inertiaRatio) * dt) * (1 - damp), -2.4, 2.4);

      // Exact unit-quaternion kinematics dq/dt = 0.5 * (0, omega) x q
      var qw = tb.q[0], qx = tb.q[1], qy = tb.q[2], qz = tb.q[3];
      var wx = tb.omega[0], wy = tb.omega[1], wz = tb.omega[2];
      var halfDt = 0.5 * dt;
      var nw = qw + halfDt * (-wx * qx - wy * qy - wz * qz);
      var nx = qx + halfDt * ( wx * qw + wy * qz - wz * qy);
      var ny = qy + halfDt * (-wx * qz + wy * qw + wz * qx);
      var nz = qz + halfDt * ( wx * qy - wy * qx + wz * qw);
      var qNorm = Math.hypot(nw, nx, ny, nz) || 1;
      tb.q[0] = nw / qNorm;
      tb.q[1] = nx / qNorm;
      tb.q[2] = ny / qNorm;
      tb.q[3] = nz / qNorm;

      tb.berryPhase += (wx * tb.q[3] - wz * tb.q[1]) * dt;
      tb.steps++;

      // 3. Backward Link (Rolling Sphere omega -> 2D Eikonal Tank odd-parity dipole wake)
      var horizSpd = Math.hypot(wx, wz);
      if (tank && typeof tank.injectPulse === 'function' && horizSpd > 0.004) {
        // Advancing rim velocity direction v = omega x (-y_hat) = (+wz, -wx)
        var vx = wz / horizSpd;
        var vz = -wx / horizSpd;
        var rhoC = clamp(Math.max(0.22, eta * 0.85), 0.22, 0.84);
        wakeAmp = clamp(fluidRoll * horizSpd * 0.14 * clamp(ss.radiancePotential, 0.5, 2.0), 0, 0.16);
        tank.injectPulse( vx * rhoC,  vz * rhoC,  wakeAmp, 0.11);
        tank.injectPulse(-vx * rhoC, -vz * rhoC, -wakeAmp, 0.11);
      }
    }

    tb.rollSpeed = Math.fround(Math.hypot(tb.omega[0], tb.omega[1], tb.omega[2]));
    return {
      active: true,
      q: [Math.fround(tb.q[0]), Math.fround(tb.q[1]), Math.fround(tb.q[2]), Math.fround(tb.q[3])],
      omega: [Math.fround(tb.omega[0]), Math.fround(tb.omega[1]), Math.fround(tb.omega[2])],
      rollSpeed: tb.rollSpeed,
      inertiaRatio: inertiaRatio,
      gradX: Math.fround(gradX),
      gradZ: Math.fround(gradZ),
      berryPhase: Math.fround(tb.berryPhase),
      wakeAmp: Math.fround(wakeAmp),
      radiancePotential: ss.radiancePotential
    };
  }

  function fftMag(pcm, startIdx, fftSize) {
    var n = fftSize || 256;
    var tbl = getFftTables(n);
    var re = tbl.re, im = tbl.im, rev = tbl.rev, hann = tbl.hann;
    var len = pcm ? pcm.length : 0;
    var base = Math.floor(startIdx || 0);
    for (var i = 0; i < n; i++) {
      var idx = base + i;
      var s = (idx >= 0 && idx < len) ? pcm[idx] : 0;
      re[rev[i]] = s * hann[i];
      im[rev[i]] = 0;
    }
    for (var size = 2; size <= n; size <<= 1) {
      var half = size >> 1;
      var step = n / size;
      for (var st = 0; st < n; st += size) {
        for (var k = 0; k < half; k++) {
          var ti = k * step;
          var wr = tbl.cosT[ti], wi = tbl.sinT[ti];
          var i0 = st + k, i1 = i0 + half;
          var tr = wr * re[i1] - wi * im[i1];
          var tiVal = wr * im[i1] + wi * re[i1];
          re[i1] = re[i0] - tr;
          im[i1] = im[i0] - tiVal;
          re[i0] += tr;
          im[i0] += tiVal;
        }
      }
    }
    var halfN = n >> 1;
    var out = new Float32Array(halfN);
    var norm = 2.0 / (n * 0.5); // compensate for Hann coherent gain
    for (var m = 0; m < halfN; m++) {
      var mag = Math.sqrt(re[m] * re[m] + im[m] * im[m]) * norm;
      var db = 20 * Math.log10(Math.max(1e-5, mag));
      // Map [-66 dB .. 0 dB] -> [0 .. 1] cleanly (MiniMeters dynamic window)
      out[m] = Math.fround(clamp((db + 66) / 66, 0, 1));
    }
    return out;
  }

  // Exact RMS, Peak & Crest Factor (Peak/RMS in dB) over a PCM window
  function audioDynamics(pcm, startIdx, windowLen) {
    var len = pcm ? pcm.length : 0;
    var n = Math.max(1, Math.floor(windowLen || 512));
    var base = Math.floor(startIdx || 0);
    var sumSq = 0;
    var peak = 0;
    for (var i = 0; i < n; i++) {
      var idx = base + i;
      var v = (idx >= 0 && idx < len) ? pcm[idx] : 0;
      var av = Math.abs(v);
      if (av > peak) peak = av;
      sumSq += v * v;
    }
    var rms = Math.sqrt(sumSq / n);
    var rmsDb = rms > 1e-6 ? (20 * Math.log10(rms)) : -Infinity;
    var peakDb = peak > 1e-6 ? (20 * Math.log10(peak)) : -Infinity;
    var crestDb = (rms > 1e-6 && peak > 1e-6) ? (peakDb - rmsDb) : 0;
    return {
      rms: Math.fround(rms),
      peak: Math.fround(peak),
      rmsDb: isFinite(rmsDb) ? Math.fround(rmsDb) : -Infinity,
      peakDb: isFinite(peakDb) ? Math.fround(peakDb) : -Infinity,
      crestDb: Math.fround(Math.max(0, crestDb))
    };
  }

  // Continuous logarithmic RX-style Floor Time Zoom: zoomLog in [0..1] <-> T in [16ms .. 12.0s]
  var FLOOR_ZOOM_MIN_SEC = 0.016;
  var FLOOR_ZOOM_MAX_SEC = 12.0;
  var FLOOR_ZOOM_RATIO = FLOOR_ZOOM_MAX_SEC / FLOOR_ZOOM_MIN_SEC;

  function floorZoomSec(zoomLog) {
    var z = clamp(zoomLog == null ? 0.7295 : zoomLog, 0, 1);
    return Math.fround(FLOOR_ZOOM_MIN_SEC * Math.pow(FLOOR_ZOOM_RATIO, z));
  }

  function floorZoomLogFromSec(sec) {
    var s = clamp(sec || 2.0, FLOOR_ZOOM_MIN_SEC, FLOOR_ZOOM_MAX_SEC);
    return Math.fround(Math.log(s / FLOOR_ZOOM_MIN_SEC) / Math.log(FLOOR_ZOOM_RATIO));
  }

  function fmtZoomSec(sec) {
    if (!isFinite(sec)) return '2.00s';
    if (sec < 0.1) return Math.round(sec * 1000) + 'ms';
    if (sec < 1.0) return Math.round(sec * 1000) + 'ms';
    return sec.toFixed(2) + 's';
  }

  // Self-contained cyclic Fritsch-Carlson monotone-cubic sampler for BitWave nibble registers [0..15]
  // Centered on 0x8 (1000_2 = 0.0) to align with the Ramanujan Chime 4-bit zero crossing.
  function nibbleCyclicSlopes(y) {
    var n = y.length;
    var m = new Float64Array(n);
    if (n < 2) return m;
    var d = new Float64Array(n);
    for (var i = 0; i < n; i++) d[i] = y[(i + 1) % n] - y[i];
    for (var j = 0; j < n; j++) {
      var dp = d[(j - 1 + n) % n];
      var dn = d[j];
      m[j] = (dp * dn <= 0) ? 0 : ((2 * dp * dn) / (dp + dn));
    }
    return m;
  }

  function sampleNibbleCyclic(y, slopes, u) {
    var n = y.length;
    if (n < 2) return n === 1 ? (y[0] - 8) / 8 : 0;
    var uu = ((u % 1) + 1) % 1;
    var pos = uu * n;
    var i0 = Math.floor(pos) % n;
    var i1 = (i0 + 1) % n;
    var tf = pos - Math.floor(pos);
    var t2 = tf * tf;
    var t3 = t2 * tf;
    var raw = (2 * t3 - 3 * t2 + 1) * y[i0] +
              (t3 - 2 * t2 + tf) * slopes[i0] +
              (-2 * t3 + 3 * t2) * y[i1] +
              (t3 - t2) * slopes[i1];
    return (clamp(raw, 0, 15) - 8) / 8;
  }

  function floorField(state, playT, opts) {
    opts = opts || {};
    var res = sphereResonance(state, playT || 0);
    var R = Math.fround(Math.max(0.2, res.R));
    var rIn = Math.fround(clamp(res.rIn, 0, R));
    var eta = res.eta;
    var alpha = res.cavityActive && res.stretchRatio ? res.stretchRatio : 1.0;
    var wallMult = res.wallRatio || 1.0;

    var mode = opts.mode || state.floorMode || 'wavetable'; // 'wavetable' | 'spectrogram'
    var slices = clamp(opts.slices || 28, 8, 48) | 0;
    var bins = clamp(opts.bins || 72, 24, 128) | 0;
    var size = clamp(opts.size != null ? opts.size : (state.floorSize != null ? state.floorSize : 0.94), 0.35, 1.0);
    var depth = clamp(opts.depth != null ? opts.depth : (state.floorDepth != null ? state.floorDepth : 0.68), 0.1, 1.35);
    var smooth = clamp(opts.smooth != null ? opts.smooth : (state.floorSmooth != null ? state.floorSmooth : 0.52), 0.0, 1.0);

    var rEff = R * size;
    var zSpan = rEff * 0.92;
    var activeZNorm = clamp(res.slice ? res.slice.zNorm : 0, -1, 1);
    var activeZ = activeZNorm * zSpan;

    var f = Math.max(0.25, state.f || 1);
    var K = clamp(Math.round(state.K != null ? state.K : 6), 1, 14);
    var ph = state.phaseRad || 0;
    var N = clamp(Math.round(state.orderN || 16), 5, 64);
    var amp = clamp(state.amp || 1, 0.1, 2.5);
    var t = playT || 0;

    var rows = new Array(slices);
    var rowZ = new Float32Array(slices);
    var rowHalfW = new Float32Array(slices);
    var rowInCavity = new Uint8Array(slices);
    var eqCenter = new Float32Array(bins);
    var tiltLine = new Float32Array(bins);
    var activeSlice = new Float32Array(bins);
    var peakFreqHz = 0;
    var peakMag = -1;
    var peakBin = 0;

    var minHz = 32;
    var maxHz = 12000;
    var logRatio = Math.log(maxHz / minHz);

    function binToHz(b) {
      return minHz * Math.exp((b / (bins - 1)) * logRatio);
    }

    var bw = (opts.bitwave && opts.bitwave.activeNibbles && opts.bitwave.activeNibbles.length >= 2) ? opts.bitwave : null;
    var bwDyn = null;

    if (mode === 'spectrogram') {
      // ---- Mode 2: MiniMeters-Style 2D Animated Equalizer (z = 0) + 3D Cavity Dispersion / BPM Timeline ----
      var temporalRows = opts.temporalRows; // Optional [slices][bins]: index 0 = fading past (-z), mid = present (0), last = incoming future (+z)
      var audioBins = opts.audioBins;
      var hasTemporal = !!(temporalRows && temporalRows.length === slices);

      if (hasTemporal) {
        var centerRow = opts.presentRow || temporalRows[Math.floor(slices * 0.5)];
        for (var tbi = 0; tbi < bins; tbi++) {
          var vNow = clamp(centerRow[tbi] || 0, 0, 1);
          eqCenter[tbi] = Math.fround(vNow);
          if (vNow > peakMag) { peakMag = vNow; peakBin = tbi; peakFreqHz = binToHz(tbi); }
        }
      } else if (audioBins && audioBins.length >= 16) {
        for (var bi = 0; bi < bins; bi++) {
          var fHz = binToHz(bi);
          var nyq = opts.sampleRate ? opts.sampleRate * 0.5 : 22050;
          var idxF = clamp((fHz / nyq) * (audioBins.length - 1), 0, audioBins.length - 1);
          var i0 = Math.floor(idxF);
          var i1 = Math.min(audioBins.length - 1, i0 + 1);
          var fracI = idxF - i0;
          var rawA = (audioBins[i0] * (1 - fracI) + audioBins[i1] * fracI) / 255;
          var valA = Math.pow(clamp(rawA, 0, 1), 1.15);
          eqCenter[bi] = Math.fround(valA);
          if (valA > peakMag) { peakMag = valA; peakBin = bi; peakFreqHz = fHz; }
        }
      } else if (bw) {
        // Real FFT spectrum of the cyclic BitWave register anchored to the Chime chromatic pitch Z_12
        var bwSemi = (ph / PI) * 6;
        var bwBaseHz = 98.0 * f * Math.pow(2, bwSemi / 12);
        var bwNib = bw.activeNibbles;
        var bwSlopes = nibbleCyclicSlopes(bwNib);
        var bwPcmLen = 512;
        var bwCycles = 4;
        var bwPcm = new Float32Array(bwPcmLen);
        var bwShift = t * 0.25;
        for (var ps = 0; ps < bwPcmLen; ps++) {
          bwPcm[ps] = sampleNibbleCyclic(bwNib, bwSlopes, (ps / bwPcmLen) * bwCycles + bwShift);
        }
        bwDyn = audioDynamics(bwPcm, 0, bwPcmLen);
        var bwFft = fftMag(bwPcm, 0, bwPcmLen);
        var bwPeaks = [];
        var maxH = Math.min(48, Math.floor((bwFft.length - 1) / bwCycles));
        for (var bh = 1; bh <= maxH; bh++) {
          var hHz = bwBaseHz * bh;
          if (hHz > maxHz * 1.15) break;
          var hMag = bwFft[bh * bwCycles] || 0;
          if (hMag > 0.015) {
            bwPeaks.push({ hz: hHz, w: 0.036 + 0.002 * Math.min(bh, 16), a: hMag * (0.85 + 0.35 * amp) });
          }
        }
        if (!bwPeaks.length) {
          bwPeaks.push({ hz: bwBaseHz, w: 0.05, a: 0.25 });
        }
        for (var bwi = 0; bwi < bins; bwi++) {
          var bHz = binToHz(bwi);
          var bLog = Math.log(bHz);
          var bSum = 0;
          for (var bp = 0; bp < bwPeaks.length; bp++) {
            var bd = (bLog - Math.log(Math.max(16, bwPeaks[bp].hz))) / bwPeaks[bp].w;
            if (Math.abs(bd) < 4.2) bSum += bwPeaks[bp].a * Math.exp(-0.5 * bd * bd);
          }
          var bMag = clamp(Math.tanh(bSum * 1.35), 0, 1);
          eqCenter[bwi] = Math.fround(bMag);
          if (bMag > peakMag) { peakMag = bMag; peakBin = bwi; peakFreqHz = bHz; }
        }
      } else {
        // Deterministic harmonic synth spectrum aligned to chromatic Z_12 & dual-sphere radial modes
        var semiShift = (ph / PI) * 6; // Phase phi transposes across chromatic pitch classes!
        var baseHz = 98.0 * f * Math.pow(2, semiShift / 12); // Anchored near G2 (98 Hz)
        var peaks = [];
        // Outer sphere fundamental + K harmonics
        for (var h = 1; h <= Math.min(K + 2, 14); h++) {
          var hAmp = (1.0 / Math.pow(h, 0.58)) * (0.78 + 0.22 * Math.cos(TAU * t * (1 + 0.25 * h) + ph * 0.5 * h));
          peaks.push({ hz: baseHz * h, w: 0.042 + 0.008 * h, a: hAmp * Math.min(1.2, 0.72 + 0.28 * amp) });
        }
        // Inner cavity OSC B coupled modal resonances (alpha = R/r)
        if (res.cavityActive) {
          for (var c = 1; c <= 4; c++) {
            var cAmp = (0.68 / Math.pow(c, 0.65)) * (0.72 + 0.28 * Math.sin(TAU * t * alpha * 0.5 + c));
            peaks.push({ hz: baseHz * alpha * c, w: 0.036, a: cAmp });
          }
          // Shell wall breathing mode (1 / (1 - eta))
          peaks.push({ hz: baseHz * wallMult, w: 0.055, a: 0.52 * (0.8 + 0.2 * Math.cos(TAU * t * 2)) });
        }
        // Order-N high-frequency metallic chime overtones
        var shimmerHz = baseHz * Math.max(4, N * 0.5);
        peaks.push({ hz: shimmerHz, w: 0.085, a: 0.36 + 0.16 * Math.sin(TAU * t * 3 + ph) });
        peaks.push({ hz: shimmerHz * 1.498, w: 0.095, a: 0.28 + 0.14 * Math.cos(TAU * t * 2.5) });

        for (var b = 0; b < bins; b++) {
          var hz = binToHz(b);
          var logHz = Math.log(hz);
          var sum = 0;
          for (var pk = 0; pk < peaks.length; pk++) {
            var d = (logHz - Math.log(Math.max(16, peaks[pk].hz))) / peaks[pk].w;
            if (Math.abs(d) < 4.5) {
              sum += peaks[pk].a * Math.exp(-0.5 * d * d);
            }
          }
          // Gentle high-frequency harmonic shimmer floor (MiniMeters sparkle)
          var hiRatio = b / (bins - 1);
          var sparkle = hiRatio > 0.45
            ? (0.14 + 0.18 * Math.pow(Math.sin(b * 1.7 + TAU * t * 2 + ph), 2)) * (hiRatio - 0.35) * (1 - Math.pow(hiRatio, 5))
            : 0;
          var mag = clamp(Math.tanh((sum + sparkle) * 0.85), 0, 1);
          eqCenter[b] = Math.fround(mag);
          if (mag > peakMag) { peakMag = mag; peakBin = b; peakFreqHz = hz; }
        }
      }

      // Spectral tilt reference line (smooth linear slope across log frequency, MiniMeters style)
      for (var tb = 0; tb < bins; tb++) {
        var uTilt = tb / (bins - 1);
        tiltLine[tb] = Math.fround(clamp(0.14 + 0.56 * uTilt, 0, 1));
      }

      // 3D Cavity Dispersion / Constant-BPM Time Window T across the sphere floor (z = 0 is Present!)
      // When temporalRows are supplied (MP3 / System Audio BPM timeline):
      //   z > 0 = Incoming future approaching the 2D f(x) slice
      //   z = 0 = Exact Present (2D MiniMeters Equalizer)
      //   z < 0 = Fading past dissipating away through the hollow sphere cavity
      var dispSigma = 0.28 + smooth * 0.78;
      for (var s = 0; s < slices; s++) {
        var v = slices > 1 ? (s / (slices - 1)) * 2 - 1 : 0; // -1 (back / past) .. +1 (front / incoming)
        var z = v * zSpan;
        var halfW = Math.sqrt(Math.max(0.01, rEff * rEff - z * z));
        var inCav = res.cavityActive && Math.abs(z) <= rIn;
        rowZ[s] = Math.fround(z);
        rowHalfW[s] = Math.fround(halfW);
        rowInCavity[s] = inCav ? 1 : 0;

        var row = new Float32Array(bins);
        var distZ = Math.abs(v);
        var envZ = hasTemporal
          ? (0.34 + 0.66 * Math.exp(-0.5 * Math.pow(distZ / Math.max(0.35, dispSigma), 2)))
          : Math.exp(-0.5 * Math.pow(distZ / dispSigma, 2));
        var cavityBoost = inCav ? (1.0 + 0.14 * Math.cos(distZ * PI * alpha)) : 1.0;
        var ripplePhase = distZ * 4.5 - TAU * t * 1.5;
        var srcRow = hasTemporal ? temporalRows[s] : eqCenter;

        for (var j = 0; j < bins; j++) {
          var u = j / (bins - 1);
          var travel = hasTemporal ? 1.0 : (0.86 + 0.14 * Math.cos(ripplePhase + u * 5.0));
          var edgeTaper = Math.sin(u * PI);
          var taper = Math.pow(Math.max(0, edgeTaper), 0.14);
          row[j] = Math.fround(clamp((srcRow[j] || 0) * envZ * cavityBoost * travel * taper * depth, 0, 1.35));
        }
        rows[s] = row;
      }

      for (var as = 0; as < bins; as++) activeSlice[as] = eqCenter[as];
    } else {
      // ---- Mode 1: GitWave-Inspired 3D Volumetric Wavetable Floor (Proportional to R, r, Z_12) ----
      var smoothPasses = Math.round(smooth * 5);
      var waveTime = TAU * t;
      var activeRowIdxF = ((activeZNorm + 1) * 0.5) * (slices - 1);
      var bwA = bw ? (bw.nibblesA || bw.activeNibbles) : null;
      var bwMid = bw ? bw.activeNibbles : null;
      var bwB = bw ? (bw.nibblesB || bw.activeNibbles) : null;
      var bwSlA = bwA ? nibbleCyclicSlopes(bwA) : null;
      var bwSlM = bwMid ? nibbleCyclicSlopes(bwMid) : null;
      var bwSlB = bwB ? nibbleCyclicSlopes(bwB) : null;
      if (bwMid) {
        var bwWTpcm = new Float32Array(128);
        for (var bwp = 0; bwp < 128; bwp++) bwWTpcm[bwp] = sampleNibbleCyclic(bwMid, bwSlM, bwp / 128);
        bwDyn = audioDynamics(bwWTpcm, 0, 128);
      }

      for (var si = 0; si < slices; si++) {
        var vz = slices > 1 ? (si / (slices - 1)) * 2 - 1 : 0;
        var zPos = vz * zSpan;
        var hw = Math.sqrt(Math.max(0.01, rEff * rEff - zPos * zPos));
        var inC = res.cavityActive && Math.abs(zPos) <= rIn;
        rowZ[si] = Math.fround(zPos);
        rowHalfW[si] = Math.fround(hw);
        rowInCavity[si] = inC ? 1 : 0;

        var rawRow = new Float32Array(bins);
        if (bwMid) {
          // BitWave Register Stack sculpted onto the 3D Cutaway Floor: A (-z) -> Active/Z (z=0) -> B (+z)
          var bwPhase = t * 0.5 + ph / TAU + vz * 0.08 * eta;
          var cyclesX = Math.max(1, Math.min(3, Math.round(f)));
          for (var bbi = 0; bbi < bins; bbi++) {
            var ub = bbi / (bins - 1);
            var phaseU = ub * cyclesX + bwPhase;
            var yBw;
            if (vz < 0) {
              var wA = -vz;
              yBw = sampleNibbleCyclic(bwA, bwSlA, phaseU) * wA + sampleNibbleCyclic(bwMid, bwSlM, phaseU) * (1 - wA);
            } else {
              var wB = vz;
              yBw = sampleNibbleCyclic(bwMid, bwSlM, phaseU) * (1 - wB) + sampleNibbleCyclic(bwB, bwSlB, phaseU) * wB;
            }
            var bellBw = Math.pow(Math.sin(ub * PI), 0.24);
            rawRow[bbi] = Math.fround(clamp(yBw * bellBw, -1, 1));
          }
        } else {
          var sliceMorph = vz * PI * (0.65 + 0.35 * eta);
          var fmIdx = 0.35 + 0.55 * (K / 14) + (inC ? 0.25 : 0);

          for (var bi2 = 0; bi2 < bins; bi2++) {
            var u2 = bi2 / (bins - 1);
            var theta = u2 * TAU * Math.max(1, Math.min(4, f)) + ph + sliceMorph;
            var modOsc = Math.sin(theta * Math.max(1, alpha * 0.75) - waveTime + vz * 2.4);
            var carrier = Math.sin(theta + fmIdx * modOsc + waveTime * 0.5);
            var oddHarm = Math.sin(theta * 3 - sliceMorph * 1.4) * (0.28 * (K / 14));
            var fifthHarm = Math.sin(theta * 1.5 + waveTime) * (inC ? 0.32 : 0.12);
            var bell = Math.pow(Math.sin(u2 * PI), 0.32); // Clean pinned edges along circular sphere rim
            var yVal = (carrier * 0.68 + oddHarm + fifthHarm) * bell;
            rawRow[bi2] = Math.fround(clamp(yVal, -1, 1));
          }
        }

        var smRow = smoothPasses > 0 ? smoothArr1D(rawRow, smoothPasses) : rawRow;
        for (var k = 0; k < bins; k++) {
          smRow[k] = Math.fround(smRow[k] * depth);
        }
        rows[si] = smRow;
      }

      // Interpolate exact Active WT Pos slice at activeZNorm (synced to Auto z(t)!)
      var r0 = clamp(Math.floor(activeRowIdxF), 0, slices - 1);
      var r1 = Math.min(slices - 1, r0 + 1);
      var rf = activeRowIdxF - r0;
      for (var ak = 0; ak < bins; ak++) {
        activeSlice[ak] = Math.fround(rows[r0][ak] * (1 - rf) + rows[r1][ak] * rf);
      }

      // Fundamental pitch of the active wavetable carrier (chromatic Z_12)
      var wtSemi = (ph / PI) * 6;
      peakFreqHz = 98.0 * f * Math.pow(2, wtSemi / 12);
    }

    var pitchInfo = freqToNoteCents(peakFreqHz);
    var bpm = clamp(opts.bpm || state.floorBpm || 120, 40, 240);
    var windowBeats = clamp(opts.windowBeats || state.floorBeats || 4, 0.25, 16);
    var windowSec = opts.windowSec != null
      ? clamp(opts.windowSec, FLOOR_ZOOM_MIN_SEC, FLOOR_ZOOM_MAX_SEC)
      : (state.floorZoomLog != null ? floorZoomSec(state.floorZoomLog) : ((60 * windowBeats) / bpm));
    var cavityWindowSec = windowSec * eta;
    var floorVelocity = (2 * R) / Math.max(1e-4, windowSec); // sphere diameters/sec past z=0 needle

    return {
      mode: mode,
      R: R,
      rIn: rIn,
      rEff: Math.fround(rEff),
      eta: eta,
      alpha: alpha,
      size: size,
      depth: depth,
      smooth: smooth,
      slices: slices,
      bins: bins,
      zSpan: Math.fround(zSpan),
      activeZNorm: Math.fround(activeZNorm),
      activeZ: Math.fround(activeZ),
      rows: rows,
      rowZ: rowZ,
      rowHalfW: rowHalfW,
      rowInCavity: rowInCavity,
      activeSlice: activeSlice,
      eqCenter: eqCenter,
      tiltLine: tiltLine,
      peakBin: peakBin,
      pitch: pitchInfo,
      syzygy: res.syzygy,
      bpm: bpm,
      windowBeats: windowBeats,
      windowSec: Math.fround(windowSec),
      cavityWindowSec: Math.fround(cavityWindowSec),
      floorVelocity: Math.fround(floorVelocity),
      dynamics: opts.dynamics || bwDyn || null,
      hasLookahead: !!opts.hasLookahead,
      sourceLabel: opts.sourceLabel || (bw ? ('BITWAVE ' + (bw.widthBits || (bw.activeNibbles.length * 4)) + 'b') : 'SYNTH'),
      bitwave: bw || null
    };
  }

  // ---- §6 Unified Triad Foundations (Ramanujan Chime ⇌ BitWave ⇌ ItWave) ----
  // Pure, deterministic primitives implementing FOURIER-SPEC.md (§1.2, §1.3, §1.5, §4.2, §6.3, §6.5)
  // and SUITE-CAUSALITY.md (§2.1-2.4, §3, §4, §5). Zero DOM, zero timestamps, float32-consistent.

  var TRIAD_CHANNEL_PROFILES = {
    'musical-log':      { id: 'musical-log',      freqAxis: 'log',    fMin: 16.35, fMax: 16744.0, defaultRows: 512, defaultColsPerSec: 24, defaultSlotDur: 0.25, condMode: 'raw' },
    'mobile-air':       { id: 'mobile-air',       freqAxis: 'linear', fMin: 300.0, fMax: 8000.0,  defaultRows: 256, defaultColsPerSec: 20, defaultSlotDur: 0.25, condMode: 'outline' },
    'radio-narrow':     { id: 'radio-narrow',     freqAxis: 'linear', fMin: 350.0, fMax: 2950.0,  defaultRows: 128, defaultColsPerSec: 16, defaultSlotDur: 0.25, condMode: 'outline' },
    'physical-archive': { id: 'physical-archive', freqAxis: 'linear', fMin: 200.0, fMax: 12000.0, defaultRows: 256, defaultColsPerSec: 32, defaultSlotDur: 0.25, condMode: 'outline' }
  };

  function nibblesToHexStr(nibbles) {
    var out = '';
    for (var i = 0; i < nibbles.length; i++) {
      out += clamp(Math.round(nibbles[i] || 0), 0, 15).toString(16).toUpperCase();
    }
    return out;
  }

  function combineNibbleArrays(a, b, op) {
    var n = Math.max(a.length, b.length);
    var out = new Array(n);
    var carry = 0;
    if (op === 'add' || op === 'sub') {
      for (var j = n - 1; j >= 0; j--) {
        var va = a[j % a.length] || 0;
        var vb = b[j % b.length] || 0;
        if (op === 'add') {
          var sum = va + vb + carry;
          out[j] = sum & 0xF;
          carry = sum >> 4;
        } else {
          var diff = va - vb - carry;
          if (diff < 0) { out[j] = (diff + 16) & 0xF; carry = 1; }
          else { out[j] = diff & 0xF; carry = 0; }
        }
      }
      return out;
    }
    for (var i = 0; i < n; i++) {
      var xa = a[i % a.length] || 0;
      var xb = b[i % b.length] || 0;
      if (op === 'and') out[i] = xa & xb;
      else if (op === 'or') out[i] = xa | xb;
      else if (op === 'xor') out[i] = xa ^ xb;
      else out[i] = xa;
    }
    return out;
  }

  function quantizeSamplesToHex(samples, nibbleCount, normMax) {
    var M = clamp(Math.round(nibbleCount || 16), 2, 64);
    var scale = (typeof normMax === 'number' && normMax > 1e-9) ? normMax : 1.0;
    var nibs = new Array(M);
    var len = (samples && samples.length) ? samples.length : 0;
    for (var i = 0; i < M; i++) {
      if (!len) {
        nibs[i] = 8;
      } else {
        var idx = Math.floor((i / M) * len) % len;
        nibs[i] = unitToNibble((samples[idx] || 0) / scale);
      }
    }
    return { nibbles: nibs, hex: nibblesToHexStr(nibs), widthBits: M * 4 };
  }

  // Compute Schroeder minimum-crest quadratic phase progression phi_p = pi * p * (p - 1) / P (FOURIER-SPEC §1.5)
  function schroederPhases(rows) {
    var P = clamp(Math.round(rows || 64), 2, 2048);
    var out = new Float32Array(P);
    for (var p = 0; p < P; p++) {
      out[p] = p <= 1 ? 0 : Math.fround((PI * p * (p - 1)) / P);
    }
    return out;
  }

  // Compute frequency axis grid (linear or log) for a channel profile (FOURIER-SPEC §4.1)
  function channelFreqGrid(rows, opts) {
    opts = opts || {};
    var prof = TRIAD_CHANNEL_PROFILES[opts.profile] || TRIAD_CHANNEL_PROFILES['musical-log'];
    var P = clamp(Math.round(rows || prof.defaultRows), 2, 2048);
    var freqAxis = (opts.freqAxis === 'linear' || opts.freqAxis === 'log') ? opts.freqAxis : prof.freqAxis;
    var fMin = Math.max(1, Number(opts.fMin != null ? opts.fMin : prof.fMin));
    var fMax = Math.max(fMin + 1, Number(opts.fMax != null ? opts.fMax : prof.fMax));
    var freqs = new Float32Array(P);
    var ratio = fMax / fMin;
    for (var p = 0; p < P; p++) {
      var u = P > 1 ? p / (P - 1) : 0;
      freqs[p] = Math.fround(freqAxis === 'linear' ? (fMin + u * (fMax - fMin)) : (fMin * Math.pow(ratio, u)));
    }
    return {
      profile: prof.id,
      freqAxis: freqAxis,
      fMin: Math.fround(fMin),
      fMax: Math.fround(fMax),
      bandwidthHz: Math.fround(fMax - fMin),
      rows: P,
      freqs: freqs
    };
  }

  // 1. Unified Cross-Dimensional Monad S_d(N) = A_d * (cos theta_N, sin theta_N)
  //    & Missing Cosine Partner of the Hollow Sphere Radius (FOURIER-SPEC §6.5).
  function crossDimensionalMonad(state, opts) {
    state = state || {};
    opts = opts || {};
    var R = Math.max(0.05, Number(state.r != null ? state.r : 1.0));
    var rawRIn = Number(state.rIn != null ? state.rIn : 0.45);
    var rIn = clamp(rawRIn, 0, R);
    var eta = clamp(rIn / R, 0, 1);

    // Radial cosine complement: sin(psi) = r/R, cos(psi) = sqrt(R^2 - r^2)/R = H/R
    var sinPsi = eta;
    var cosPsi = Math.sqrt(Math.max(0, 1 - eta * eta));
    var psiRad = Math.asin(sinPsi);
    var throatHalfH = R * cosPsi;
    var outerArea = PI * R * R;
    var cavityArea = outerArea * sinPsi * sinPsi;
    var solidRingArea = outerArea * cosPsi * cosPsi;
    var shellVol = (4 / 3) * PI * (R * R * R - rIn * rIn * rIn);
    var throatVol = (4 / 3) * PI * R * R * R * cosPsi * cosPsi * cosPsi;

    // Modular phase wrap theta_N = 2*pi*(N mod M)/M (or continuous playT / phaseRad)
    var M = Math.max(1, Math.round(Number(opts.M != null ? opts.M : (state.orderN || 16))));
    var hasDiscreteN = opts.N != null && isFinite(Number(opts.N));
    var N = hasDiscreteN ? Math.round(Number(opts.N)) : Math.round(((state.playT || 0) * M));
    var nMod = ((N % M) + M) % M;
    var thetaRad = hasDiscreteN
      ? ((TAU * nMod) / M)
      : (TAU * frac((state.playT || 0) + ((state.phaseRad || 0) / TAU)));

    var cosT = Math.cos(thetaRad);
    var sinT = Math.sin(thetaRad);
    var carrier = Number(opts.carrier != null ? opts.carrier : shellVol);

    // Free Z_4 quarter-turn delta ladder: Delta(c, s) = (-s, +c)
    var z4 = [
      { step: 0, label: 'P',   cos: Math.fround(carrier * cosT),  sin: Math.fround(carrier * sinT) },
      { step: 1, label: 'ΔP',  cos: Math.fround(-carrier * sinT), sin: Math.fround(carrier * cosT) },
      { step: 2, label: '−P',  cos: Math.fround(-carrier * cosT), sin: Math.fround(-carrier * sinT) },
      { step: 3, label: '−ΔP', cos: Math.fround(carrier * sinT),  sin: Math.fround(-carrier * cosT) }
    ];

    // Free conjugate / antipodal bus projections
    var pCos = carrier * cosT;
    var pSin = carrier * sinT;
    var conjCos = pCos;
    var conjSin = -pSin;

    var betaDeg4 = Number(opts.betaDeg != null ? opts.betaDeg : (state.phase4dDeg || 0));
    if (!isFinite(betaDeg4)) betaDeg4 = 0;
    var betaRad4 = (betaDeg4 * PI) / 180;
    var cosB4 = Math.cos(betaRad4);
    var sinB4 = Math.sin(betaRad4);

    return {
      R: Math.fround(R),
      rIn: Math.fround(rIn),
      eta: Math.fround(eta),
      radial: {
        psiRad: Math.fround(psiRad),
        psiDeg: Math.fround((psiRad * 180) / PI),
        sinPsi: Math.fround(sinPsi),
        cosPsi: Math.fround(cosPsi),
        identitySum: Math.fround(sinPsi * sinPsi + cosPsi * cosPsi),
        throatHalfH: Math.fround(throatHalfH),
        outerArea: Math.fround(outerArea),
        cavityArea: Math.fround(cavityArea),
        solidRingArea: Math.fround(solidRingArea),
        shellVolume: Math.fround(shellVol),
        throatVolume: Math.fround(throatVol)
      },
      phase: {
        M: M,
        N: N,
        nMod: nMod,
        thetaRad: Math.fround(thetaRad),
        thetaDeg: Math.fround((thetaRad * 180) / PI),
        unitCos: Math.fround(cosT),
        unitSin: Math.fround(sinT)
      },
      plane4d: {
        active: Math.abs(betaDeg4) > 0.5,
        betaDeg: Math.fround(betaDeg4),
        betaRad: Math.fround(betaRad4),
        cosBeta: Math.fround(cosB4),
        sinBeta: Math.fround(sinB4),
        identitySum: Math.fround(cosB4 * cosB4 + sinB4 * sinB4),
        polarityLabel: cosB4 > 0.25 ? '+POLAR' : (cosB4 < -0.25 ? '−INVERT' : 'QUAD 90°')
      },
      carrier: Math.fround(carrier),
      point: { cos: Math.fround(pCos), sin: Math.fround(pSin) },
      z4: z4,
      twins: {
        P:         { cos: Math.fround(pCos),          sin: Math.fround(pSin) },
        conj:      { cos: Math.fround(conjCos),       sin: Math.fround(conjSin) },
        antipodal: { cos: Math.fround(-pCos),         sin: Math.fround(-pSin) },
        mid:       { cos: Math.fround(0.5 * (pCos + conjCos)), sin: Math.fround(0.5 * (pSin + conjSin)) },
        side:      { cos: Math.fround(0.5 * (pCos - conjCos)), sin: Math.fround(0.5 * (pSin - conjSin)) },
        nullSum:   { cos: 0, sin: 0 }
      }
    };
  }

  // 1b. Free-Compute Phase phi "P-Family" Conductor (e^(i*phi) -> Chime V_4, BitWave ROL, ItWave I/Q Lane)
  //     Zero FFT / zero envelope recompute: one scalar angle conducts P, P_bar, -P, -P_bar across the triad.
  function pFamilyPhaseState(state, playT, opts) {
    state = state || {};
    opts = opts || {};
    var phaseRad = Number(state.phaseRad || 0);
    var f = (typeof state.f === 'number' && isFinite(state.f)) ? state.f : 1.0;
    var tVal = (typeof playT === 'number' && isFinite(playT)) ? playT : Number(state.playT || 0);
    var includePlayT = opts.includePlayT === true;
    var totalPhi = includePlayT ? (phaseRad + TAU * f * tVal) : phaseRad;
    var phiNorm = ((totalPhi % TAU) + TAU) % TAU;
    var phiDeg = (phiNorm * 180) / PI;

    var rawCos = Math.cos(phiNorm);
    var rawSin = Math.sin(phiNorm);
    if (Math.abs(rawCos) < 1e-12) rawCos = 0;
    if (Math.abs(rawSin) < 1e-12) rawSin = 0;
    var cosPhi = Math.fround(rawCos);
    var sinPhi = Math.fround(rawSin);
    var negSinPhi = sinPhi === 0 ? 0 : Math.fround(-sinPhi);

    var quadrant = Math.min(4, Math.floor(phiDeg / 90) + 1);
    var qLabels = ['+cos (P \u2248 P\u0304)', '+sin (Quad)', '\u2212cos (P \u2194 \u2212P)', '\u2212sin (Anti-Quad)'];
    var widthBits = snapBitwaveWidth(opts.widthBits || 64);
    var bitShiftK = Math.floor((phiNorm / TAU) * widthBits) % widthBits;

    return {
      phaseRad: Math.fround(phaseRad),
      totalPhiRad: Math.fround(phiNorm),
      phiDeg: Math.fround(phiDeg),
      cosPhi: cosPhi,
      sinPhi: sinPhi,
      quadrant: quadrant,
      quadrantLabel: qLabels[quadrant - 1],
      widthBits: widthBits,
      bitShiftK: bitShiftK,
      iqMatrix: [
        [cosPhi, negSinPhi],
        [sinPhi, cosPhi]
      ]
    };
  }

  // 1c. Unified Effective Curve Projection (zero-allocation passthrough when lambda=0 & kappa=0)
  //     Ensures 3D Stage, Order-N Strobe, Playhead, 1 · Scopes & 4 · Bit Lab stay bit-identical across collapse.
  function effectiveCurveState(state, points, opts) {
    state = state || {};
    opts = opts || {};
    var lam = clamp(Number(state.collapseLambda || 0), 0, 1);
    var kap = clamp(Number(state.attractKappa || 0), 0, 1);
    if (lam <= 1e-4 && kap <= 1e-4) {
      return { active: false, points: points || [], profile: null, lambda: 0, kappa: 0 };
    }
    var colProf = cavityCollapseProfile(state, {
      hex: opts.hex,
      cosHex: opts.cosHex,
      matchCycles: !!opts.matchCycles,
      widthBits: opts.widthBits,
      lambda: lam,
      kappa: kap,
      bins: opts.bins || 256
    });
    var colPts = new Array(colProf.bins);
    for (var i = 0; i < colProf.bins; i++) {
      colPts[i] = {
        x: colProf.outX[i],
        y: colProf.outY[i],
        z: colProf.outZ[i],
        i: colProf.outI[i],
        q: colProf.outQ[i],
        valid: true
      };
    }
    return {
      active: true,
      points: colPts,
      profile: colProf,
      lambda: colProf.lambda,
      kappa: colProf.kappa
    };
  }

  // 2. Lossless Red Cavity Rails (±r) Additive Split (SUITE-CAUSALITY §2.4)
  //    s_cavity(t) = clamp(s(t), -r, +r), s_shell(t) = s(t) - s_cavity(t) => s_cavity + s_shell === s.
  function cavityShellSplit(samples, opts) {
    opts = opts || {};
    var arr = samples && samples.length ? samples : [];
    var len = arr.length;
    var R = Math.max(1e-6, Number(opts.R != null ? opts.R : (opts.r != null ? opts.r : 1.0)));
    var rIn = clamp(Number(opts.rIn != null ? opts.rIn : (opts.eta != null ? Number(opts.eta) * R : 0.45 * R)), 0, R);
    var eta = clamp(rIn / R, 0, 1);
    var rail = opts.normalized ? eta : rIn;

    var total = new Float32Array(len);
    var cavity = new Float32Array(len);
    var shell = new Float32Array(len);
    var zones = new Array(len);
    var zoneCounts = { '+shell': 0, '+cavity': 0, '-cavity': 0, '-shell': 0 };

    var sqTotal = 0, sqCav = 0, sqShell = 0, maxReconErr = 0;
    for (var i = 0; i < len; i++) {
      var s = Math.fround(Number(arr[i]) || 0);
      var c = Math.fround(clamp(s, -rail, rail));
      var sh = Math.fround(s - c);
      total[i] = s;
      cavity[i] = c;
      shell[i] = sh;

      var err = Math.abs(Math.fround(c + sh) - s);
      if (err > maxReconErr) maxReconErr = err;

      var zTag;
      if (s > rail) zTag = '+shell';
      else if (s >= 0) zTag = '+cavity';
      else if (s >= -rail) zTag = '-cavity';
      else zTag = '-shell';
      zones[i] = zTag;
      zoneCounts[zTag]++;

      sqTotal += s * s;
      sqCav += c * c;
      sqShell += sh * sh;
    }

    var invN = len > 0 ? (1 / len) : 0;
    var rmsTotal = Math.sqrt(sqTotal * invN);
    var rmsCavity = Math.sqrt(sqCav * invN);
    var rmsShell = Math.sqrt(sqShell * invN);
    var normScale = opts.normalized ? 1.0 : R;
    var nibs = clamp(Math.round(opts.nibbles || 16), 2, 64);

    return {
      R: Math.fround(R),
      rIn: Math.fround(rIn),
      eta: Math.fround(eta),
      rail: Math.fround(rail),
      length: len,
      total: total,
      cavity: cavity,
      shell: shell,
      zones: zones,
      zoneCounts: zoneCounts,
      rmsTotal: Math.fround(rmsTotal),
      rmsCavity: Math.fround(rmsCavity),
      rmsShell: Math.fround(rmsShell),
      cavityEnergyShare: sqTotal > 1e-12 ? Math.fround(sqCav / sqTotal) : 0,
      shellEnergyShare: sqTotal > 1e-12 ? Math.fround(sqShell / sqTotal) : 0,
      maxReconErr: maxReconErr,
      hexTotal: quantizeSamplesToHex(total, nibs, normScale).hex,
      hexCavity: quantizeSamplesToHex(cavity, nibs, normScale).hex,
      hexShell: quantizeSamplesToHex(shell, nibs, normScale).hex,
      widthBits: nibs * 4
    };
  }

  // 3. Cylinder -> Sphere vs. Cylinder -> Collapse Geometry & Analytical Bit-Depth Lens
  //    (SUITE-CAUSALITY §§2.1-2.2, §4). Preserves lossless A = out + residual & dry = quant + quantErr.
  function classifyTriadGeometry(lambda, opts) {
    opts = opts || {};
    if (opts.geometry === 'cylinder' || opts.geometry === 'sphere' || opts.geometry === 'collapse') {
      return opts.geometry;
    }
    var lam = clamp(Number(lambda != null ? lambda : 0), 0, 1);
    if (lam >= 0.85) return 'collapse';
    if (opts.windowed === false) return 'cylinder';
    return 'sphere';
  }

  function triadWindowWeight(u, windowType) {
    if (windowType === 'gaussian' || windowType === 'morlet') {
      var centered = (u - 0.5) * 6.0;
      return Math.exp(-0.5 * centered * centered);
    }
    if (windowType === 'blackman-harris') {
      return 0.35875 - 0.48829 * Math.cos(TAU * u) + 0.14128 * Math.cos(2 * TAU * u) - 0.01168 * Math.cos(3 * TAU * u);
    }
    // Periodic Hann default
    return 0.5 * (1 - Math.cos(TAU * u));
  }

  function quantizeBitDepthSample(x, bitDepth) {
    var v = clamp(x, -1, 1);
    if (!bitDepth || bitDepth >= 32) return Math.fround(v);
    if (bitDepth === 4) {
      // Exact BitWave 16-level nibble quantization centered on 0x8 (0.0)
      return Math.fround((unitToNibble(v) - 8) / 8);
    }
    var halfLevels = Math.pow(2, bitDepth - 1);
    var q = clamp(Math.round(v * halfLevels), -halfLevels, halfLevels - 1);
    return Math.fround(q / halfLevels);
  }

  function triadGeometryEnvelope(samples, opts) {
    opts = opts || {};
    var arr = samples && samples.length ? samples : [];
    var len = arr.length;
    var lambda = clamp(Number(opts.lambda != null ? opts.lambda : 0), 0, 1);
    var latticePull = clamp(Number(opts.latticePull != null ? opts.latticePull : (opts.kappa != null ? opts.kappa : 0)), 0, 1);
    var geometry = classifyTriadGeometry(lambda, opts);
    var windowType = opts.windowType || 'hann';
    var bitDepth = opts.bitDepth != null ? Number(opts.bitDepth) : 32;
    var nibbleCount = clamp(Math.round(opts.nibbles || 16), 2, 64);

    // Optional target BitWave skeleton K (defaults to 4-bit quantized version of samples)
    var skelNibs;
    if (opts.skeletonHex) {
      skelNibs = parseHexNibbles(opts.skeletonHex).nibbles;
    } else if (Array.isArray(opts.skeletonNibbles) && opts.skeletonNibbles.length >= 2) {
      skelNibs = opts.skeletonNibbles;
    } else {
      skelNibs = quantizeSamplesToHex(arr, nibbleCount, 1.0).nibbles;
    }
    var skelCurve = sampleCyclicMonotoneNibbles(skelNibs, Math.max(1, len));

    var dry = new Float32Array(len);
    var windowed = new Float32Array(len);
    var skeleton = new Float32Array(len);
    var out = new Float32Array(len);
    var residual = new Float32Array(len);
    var quantized = new Float32Array(len);
    var quantError = new Float32Array(len);

    var sqDry = 0, sqRes = 0, sqQErr = 0, maxReconErr = 0;
    for (var i = 0; i < len; i++) {
      var u = len > 1 ? i / len : 0;
      var sDry = Math.fround(clamp(Number(arr[i]) || 0, -1, 1));
      var wVal = (geometry === 'sphere') ? triadWindowWeight(u, windowType) : 1.0;
      var sWin = Math.fround(sDry * wVal);

      // 4-bit nibble lattice / 0x8 midpoint attraction (SUITE-CAUSALITY §2.1)
      var sNib = Math.fround((unitToNibble(sWin) - 8) / 8);
      var sPulled = Math.fround(lerp(sWin, sNib, latticePull));
      var sSkel = Math.fround(skelCurve[i] || 0);

      // Geometry blend: cylinder = unwindowed sPulled, sphere = tapered sPulled, collapse = 1D skeleton K
      var effLam = (geometry === 'collapse' && opts.lambda == null) ? 1.0 : lambda;
      var sOut = Math.fround(lerp(sPulled, sSkel, effLam));
      var sRes = Math.fround(sDry - sOut);
      var sQ = quantizeBitDepthSample(sOut, bitDepth);
      var sQErr = Math.fround(sOut - sQ);

      dry[i] = sDry;
      windowed[i] = sWin;
      skeleton[i] = sSkel;
      out[i] = sOut;
      residual[i] = sRes;
      quantized[i] = sQ;
      quantError[i] = sQErr;

      var rErr = Math.abs(Math.fround(sOut + sRes) - sDry);
      if (rErr > maxReconErr) maxReconErr = rErr;

      sqDry += sDry * sDry;
      sqRes += sRes * sRes;
      sqQErr += sQErr * sQErr;
    }

    var invN = len > 0 ? (1 / len) : 0;
    var rmsDry = Math.sqrt(sqDry * invN);
    var rmsResidual = Math.sqrt(sqRes * invN);
    var rmsQuantErr = Math.sqrt(sqQErr * invN);
    var residualDb = rmsResidual <= 1e-9 ? -Infinity : (20 * Math.log10(rmsResidual / Math.max(rmsDry, 1e-9)));
    var quantSnrDb = rmsQuantErr <= 1e-9 ? Infinity : (20 * Math.log10(Math.max(rmsDry, 1e-9) / rmsQuantErr));

    return {
      geometry: geometry,
      windowType: windowType,
      lambda: Math.fround(lambda),
      latticePull: Math.fround(latticePull),
      bitDepth: bitDepth,
      length: len,
      dry: dry,
      windowed: windowed,
      skeleton: skeleton,
      out: out,
      residual: residual,
      quantized: quantized,
      quantError: quantError,
      rmsDry: Math.fround(rmsDry),
      rmsResidual: Math.fround(rmsResidual),
      rmsQuantErr: Math.fround(rmsQuantErr),
      residualDb: Number.isFinite(residualDb) ? Math.fround(residualDb) : -Infinity,
      quantSnrDb: Number.isFinite(quantSnrDb) ? Math.fround(quantSnrDb) : Infinity,
      maxReconErr: maxReconErr,
      skeletonHex: nibblesToHexStr(skelNibs),
      outHex: quantizeSamplesToHex(out, nibbleCount, 1.0).hex,
      residualHex: quantizeSamplesToHex(residual, nibbleCount, 1.0).hex
    };
  }

  // Extract normalized [-1, +1] quadrature (x/R, y/R) cycle arrays from state
  function sampleNormalizedCycle(state, bins) {
    var N = clamp(Math.round(bins || 64), 8, 512);
    var R = Math.max(0.05, Number(state && state.r != null ? state.r : 1.0));
    var xs = new Float32Array(N);
    var ys = new Float32Array(N);
    var hasFormulas = !!(state && state.formulas && state.formulas.x && state.formulas.y);
    var pts = hasFormulas ? sample(state, N).points : null;
    for (var i = 0; i < N; i++) {
      if (pts && pts[i] && pts[i].valid) {
        xs[i] = Math.fround(clamp(pts[i].x / R, -1, 1));
        ys[i] = Math.fround(clamp(pts[i].y / R, -1, 1));
      } else {
        var ang = TAU * (i / N) + ((state && state.phaseRad) || 0);
        xs[i] = Math.fround(Math.cos(ang));
        ys[i] = Math.fround(Math.sin(ang));
      }
    }
    return { x: xs, y: ys, R: Math.fround(R), bins: N };
  }

  // 4. Cross-Repo Triad Wire Packet Builder (SUITE-CAUSALITY §5 Checklist)
  function buildTriadPacket(state, opts) {
    state = state || {};
    opts = opts || {};
    var widthBits = clamp(Math.round(opts.widthBits || 64), 8, 256);
    widthBits = Math.max(8, Math.floor(widthBits / 8) * 8);
    var M = widthBits / 4;
    var domain = (opts.domain === 'spectrum') ? 'spectrum' : 'waveform';
    var laneMode = opts.laneMode || 'collapse'; // 'collapse' | 'cavity' | 'quadrature' | 'rack'
    var playT = typeof opts.playT === 'number' && isFinite(opts.playT) ? opts.playT : (state.playT || 0);

    var lambda = clamp(Number(opts.lambda != null ? opts.lambda : (state.collapseLambda || 0)), 0, 1);
    var kappa = clamp(Number(opts.kappa != null ? opts.kappa : (state.attractKappa || 0)), 0, 1);
    var geometry = classifyTriadGeometry(lambda, opts);

    var monad = crossDimensionalMonad(state, { M: M, playT: playT });
    var cyc = sampleNormalizedCycle(state, Math.max(64, M * 2));
    var env = triadGeometryEnvelope(cyc.y, {
      lambda: lambda,
      latticePull: opts.latticePull != null ? opts.latticePull : kappa,
      geometry: geometry,
      windowType: opts.windowType || 'hann',
      nibbles: M,
      skeletonHex: opts.hex || null
    });

    // Authoritative primary register & its Z_4 quadrature ladder (sin = R_W, cos = rol(R_W, W/4))
    var primaryHex = opts.hex
      ? parseHexNibbles(opts.hex).hex
      : ((lambda >= 0.5 && env.outHex) ? env.outHex : quantizeSamplesToHex(cyc.y, M, 1.0).hex);
    if (primaryHex.length !== M) {
      primaryHex = primaryHex.length > M ? primaryHex.slice(0, M) : primaryHex.padEnd(M, '8');
    }
    var ladder = bitwaveSeedLadder(primaryHex);
    var sinHex = ladder.rungs[0].hex;
    var cosHex = ladder.rungs[1].hex;

    // Parallel Tracks (lanes[]) for ItWave Slice B DAW Tracklist
    var lanes = [];
    if (laneMode === 'rack' && Array.isArray(opts.rackLanes) && opts.rackLanes.length) {
      for (var ri = 0; ri < opts.rackLanes.length; ri++) {
        var rl = opts.rackLanes[ri] || {};
        var ra = parseHexNibbles(rl.a || primaryHex).nibbles;
        var rb = parseHexNibbles(rl.b || cosHex).nibbles;
        var rOp = rl.op || 'xor';
        var rz = rl.z ? parseHexNibbles(rl.z).nibbles : combineNibbleArrays(ra, rb, rOp);
        lanes.push({
          id: rl.id != null ? rl.id : (ri + 1),
          label: rl.label || ('Chime ' + String.fromCharCode(65 + ri)),
          a: nibblesToHexStr(ra),
          b: nibblesToHexStr(rb),
          op: rOp,
          z: nibblesToHexStr(rz),
          showB: rl.showB !== false,
          bSync: !!rl.bSync
        });
      }
    } else if (laneMode === 'cavity') {
      var split = cavityShellSplit(cyc.y, { R: monad.R, rIn: monad.rIn, normalized: true, nibbles: M });
      lanes.push({
        id: 1,
        label: 'Cavity ⊕ Shell',
        a: split.hexCavity,
        b: split.hexShell,
        op: 'add',
        z: split.hexTotal,
        showB: true,
        bSync: true
      });
    } else if (laneMode === 'quadrature') {
      var sinN = parseHexNibbles(sinHex).nibbles;
      var cosN = parseHexNibbles(cosHex).nibbles;
      var antiN = parseHexNibbles(ladder.twins.antiP).nibbles;
      lanes.push({
        id: 1,
        label: 'Quadrature sin / cos',
        a: sinHex,
        b: cosHex,
        op: 'xor',
        z: nibblesToHexStr(combineNibbleArrays(sinN, cosN, 'xor')),
        showB: true,
        bSync: true
      });
      lanes.push({
        id: 2,
        label: 'Antipodal Null P + (−P)',
        a: sinHex,
        b: ladder.twins.antiP,
        op: 'add',
        z: nibblesToHexStr(combineNibbleArrays(sinN, antiN, 'add')),
        showB: true,
        bSync: true
      });
    } else {
      // Default 'collapse': Track A = dry continuous Chime, Track B = collapsed skeleton K, Bus Z = A − K residual
      var dryHex = quantizeSamplesToHex(cyc.y, M, 1.0).hex;
      var skelHex = opts.hex ? primaryHex : env.skeletonHex;
      if (skelHex.length !== M) skelHex = skelHex.length > M ? skelHex.slice(0, M) : skelHex.padEnd(M, '8');
      lanes.push({
        id: 1,
        label: 'Collapse A → K (Z = A−K)',
        a: dryHex,
        b: skelHex,
        op: 'sub',
        z: env.residualHex,
        showB: true,
        bSync: true
      });
      lanes.push({
        id: 2,
        label: 'Quadrature sin / cos',
        a: sinHex,
        b: cosHex,
        op: 'xor',
        z: nibblesToHexStr(combineNibbleArrays(parseHexNibbles(sinHex).nibbles, parseHexNibbles(cosHex).nibbles, 'xor')),
        showB: true,
        bSync: true
      });
    }

    // State-Space Scale (Xi = 2^sigma * T), Unified Dyadic Exponents & Floor T-window
    var sss = stateSpaceScale(state, opts);
    var slotDur = opts.slotDur != null
      ? clamp(Number(opts.slotDur), 0.01, 60)
      : (state.floorZoomLog != null ? floorZoomSec(state.floorZoomLog) : 0.25);
    var dyadic = dyadicScaleState(state, {
      widthBits: widthBits,
      slotDur: slotDur,
      lfoClef: opts.lfo && opts.lfo.clef != null ? opts.lfo.clef : 0
    });
    var twinMode = state.twinMode || 'both';
    var polarity = opts.polarity != null ? (Number(opts.polarity) < 0 ? -1 : 1) : (twinMode === 'antipodal' ? -1 : 1);
    var pFamily = pFamilyPhaseState(state, playT, { widthBits: widthBits, includePlayT: false });
    var orderN = Math.round(state.orderN || 19);
    var kv = kleinV4State(state.kleinMorph, twinMode);
    var kvCos = kleinCosineState(state.kleinCosMorph, orderN, state.n);
    var betaDeg = (typeof state.phase4dDeg === 'number' && isFinite(state.phase4dDeg)) ? state.phase4dDeg : 0;
    var betaRad = (betaDeg * PI) / 180;
    var p4dCol = phase4dColor(betaDeg);
    var foldChi = clamp(Number(state.foldCoupling || 0), -1, 1);
    var foldModeBlend = clamp(Number(state.conductiveModeBlend || 0), 0, 1);
    var fluidRollVal = clamp(Number(state.fluidRoll || 0), 0, 1);
    var dimInfo = dimensionalOrderN(lambda);

    return {
      schema: 'chime-triad/1',
      type: 'bitwave-chime-out',
      source: 'ramanujan-chime',
      preset: (typeof state.presetIndex === 'number' && isFinite(state.presetIndex)) ? Math.round(state.presetIndex) : null,
      hex: primaryHex,
      width: widthBits,
      widthBits: widthBits,
      nibbles: M,
      domain: domain,
      laneMode: laneMode,
      lanes: lanes,
      collapse: {
        lambda: Math.fround(lambda),
        kappa: Math.fround(kappa),
        latticePull: Math.fround(env.latticePull),
        geometry: geometry,
        residualRms: env.rmsResidual,
        residualDb: env.residualDb
      },
      cavity: {
        r: monad.rIn,
        R: monad.R,
        eta: monad.eta,
        sinPsi: monad.radial.sinPsi,
        cosPsi: monad.radial.cosPsi,
        throatHalfH: monad.radial.throatHalfH,
        solidRingArea: monad.radial.solidRingArea
      },
      dyadic: {
        sigma: dyadic.sigma,
        zeta: dyadic.zeta,
        xi: dyadic.xi,
        xiLock: dyadic.xiLock,
        clefM: dyadic.clefM,
        harmonicMul: dyadic.harmonicMul,
        lcsReduce: dyadic.lcsReduce,
        lcsGcd: dyadic.lcsGcd,
        lfoClef: dyadic.lfoClef,
        effectiveCycles: dyadic.effectiveCycles,
        recommendedWidthBits: dyadic.bitwave.recommendedWidthBits,
        atomBits: dyadic.bitwave.atomBits,
        atomHex: dyadic.bitwave.atomHex,
        cosAtomHex: dyadic.bitwave.cosAtomHex,
        repunitHex: dyadic.bitwave.repunitHex
      },
      floorSpeed: sss.xi,
      sentinelSigma: sss.sigma,
      lfo: {
        mode: (opts.lfo && opts.lfo.mode) || (state.toggles && state.toggles.animate === false ? 'hold' : 'rotcw'),
        rateHz: Math.fround(Number((opts.lfo && opts.lfo.rateHz != null) ? opts.lfo.rateHz : (state.f || 1.0))),
        clef: dyadic.lfoClef
      },
      slotDur: Math.fround(slotDur),
      orderN: orderN,
      cosHex: cosHex,
      sinHex: sinHex,
      polarity: polarity,
      twinMode: twinMode,
      playT: Math.fround(playT),
      pFamily: pFamily,
      klein: {
        morph: kv.kleinMorph,
        cosMorph: kvCos.kleinCosMorph,
        label: kv.label,
        cosLabel: kvCos.label,
        alignmentTag: kvCos.alignmentTag,
        mod4: kvCos.mod4
      },
      phase4d: {
        betaDeg: Math.fround(betaDeg),
        cosB: Math.fround(Math.cos(betaRad)),
        sinB: Math.fround(Math.sin(betaRad)),
        polarityLabel: p4dCol.label
      },
      fold: {
        chi: Math.fround(foldChi),
        modeBlend: Math.fround(foldModeBlend),
        domModeL: clamp(Math.round(Number(opts.domModeL != null ? opts.domModeL : 0)), 0, 4),
        regime: typeof opts.regime === 'string' ? opts.regime : null
      },
      fluidRoll: {
        roll: Math.fround(fluidRollVal),
        rollSpeed: Math.fround(Number(opts.rollSpeed || 0)),
        inertiaRatio: hollowSphereInertiaRatio(monad.eta)
      },
      archDiff: {
        morph: (typeof state.archDiffMorph === 'number' && isFinite(state.archDiffMorph))
          ? Math.fround(clamp(state.archDiffMorph, -1, 1))
          : null,
        sliceZNorm: Math.fround(clamp(Number(state.archimedesZNorm || 0), -1, 1))
      },
      dim4d: {
        active: !!opts.dim4dActive,
        d: dimInfo.d,
        targetOrderN: dimInfo.orderN,
        tier: dimInfo.tier
      }
    };
  }

  // Compute Parseval column RMS = sqrt(0.5 * sum_p (cos_p^2 + sin_p^2)) (FOURIER-SPEC §1.2)
  function parsevalColumnRms(cosArr, sinArr) {
    var P = Math.min(cosArr.length, sinArr.length);
    var acc = 0;
    for (var p = 0; p < P; p++) {
      var c = cosArr[p] || 0;
      var s = sinArr[p] || 0;
      acc += c * c + s * s;
    }
    return Math.fround(Math.sqrt(0.5 * acc));
  }

  // Build one stpg-vec/1 quadrature frame (cos[P], sin[P]) from state at playT
  function buildStpgFrame(state, playT, P, domain, widthBits, label, opts) {
    opts = opts || {};
    var M = widthBits / 4;
    var shifted = Object.assign({}, state, {
      playT: playT,
      phaseRad: (state.phaseRad || 0) + (opts.stepPhaseRad || 0)
    });
    var cyc = sampleNormalizedCycle(shifted, Math.max(P, M * 2));
    var lambda = clamp(Number(opts.lambda != null ? opts.lambda : (state.collapseLambda || 0)), 0, 1);
    var kappa = clamp(Number(opts.kappa != null ? opts.kappa : (state.attractKappa || 0)), 0, 1);
    var geometry = classifyTriadGeometry(lambda, opts);

    var envX = triadGeometryEnvelope(cyc.x, { lambda: lambda, latticePull: kappa, geometry: geometry, nibbles: M, skeletonHex: opts.cosHexOverride });
    var envY = triadGeometryEnvelope(cyc.y, { lambda: lambda, latticePull: kappa, geometry: geometry, nibbles: M, skeletonHex: opts.sinHexOverride });

    var sinHex = opts.sinHexOverride || quantizeSamplesToHex(envY.out, M, 1.0).hex;
    var ladder = bitwaveSeedLadder(sinHex);
    var cosHex = opts.cosHexOverride || ladder.rungs[1].hex;

    var cosVec = new Array(P);
    var sinVec = new Array(P);

    if (domain === 'spectrum') {
      // Frequency-domain partial projection via exact quadrature DFT of (x + i y) across P rows
      var N = cyc.bins;
      var invN = 1 / N;
      for (var p = 0; p < P; p++) {
        var kBin = p + 1;
        var re = 0, im = 0;
        for (var n = 0; n < N; n++) {
          var ang = (TAU * kBin * n) * invN;
          var ca = Math.cos(ang);
          var sa = Math.sin(ang);
          // Complex signal z[n] = envX.out[n] + i * envY.out[n]
          re += envX.out[n] * ca + envY.out[n] * sa;
          im += envY.out[n] * ca - envX.out[n] * sa;
        }
        cosVec[p] = Math.fround(re * invN);
        sinVec[p] = Math.fround(im * invN);
      }
    } else {
      // Waveform-domain: resample monotone-cubic / enveloped quadrature cycle to exact length P
      var cosSrc = opts.cosHexOverride ? sampleCyclicMonotoneNibbles(parseHexNibbles(cosHex).nibbles, P) : envX.out;
      var sinSrc = opts.sinHexOverride ? sampleCyclicMonotoneNibbles(parseHexNibbles(sinHex).nibbles, P) : envY.out;
      for (var i = 0; i < P; i++) {
        var idx = Math.floor((i / P) * cosSrc.length) % cosSrc.length;
        cosVec[i] = Math.fround(cosSrc[idx] || 0);
        sinVec[i] = Math.fround(sinSrc[idx] || 0);
      }
    }

    return {
      label: label,
      t: Math.fround(playT),
      hex: sinHex,
      sinHex: sinHex,
      cosHex: cosHex,
      rms: parsevalColumnRms(cosVec, sinVec),
      cos: cosVec,
      sin: sinVec
    };
  }

  // 5. Register-to-Spectrum stpg-vec/1 Frame Exporter (FOURIER-SPEC §6.3)
  function exportStpgVec(state, opts) {
    state = state || {};
    opts = opts || {};
    var prof = TRIAD_CHANNEL_PROFILES[opts.profile] || TRIAD_CHANNEL_PROFILES['musical-log'];
    var freqAxis = (opts.freqAxis === 'linear' || opts.freqAxis === 'log') ? opts.freqAxis : prof.freqAxis;
    var domain = (opts.domain === 'waveform') ? 'waveform' : 'spectrum';
    var rows = clamp(Math.round(opts.rows || 64), 8, 512);
    var frameCount = clamp(Math.round(opts.frameCount || 4), 1, 64);
    var slotDur = clamp(Number(opts.slotDur != null ? opts.slotDur : prof.defaultSlotDur), 0.01, 60);
    var widthBits = clamp(Math.round(opts.widthBits || 64), 8, 256);
    widthBits = Math.max(8, Math.floor(widthBits / 8) * 8);

    var grid = channelFreqGrid(rows, { profile: prof.id, freqAxis: freqAxis, fMin: opts.fMin, fMax: opts.fMax });
    var colsPerSec = 1 / slotDur;
    var gaborProduct = rows * colsPerSec;
    var gaborCompliant = gaborProduct <= grid.bandwidthHz;

    var lambda = clamp(Number(opts.lambda != null ? opts.lambda : (state.collapseLambda || 0)), 0, 1);
    var kappa = clamp(Number(opts.kappa != null ? opts.kappa : (state.attractKappa || 0)), 0, 1);
    var geometry = classifyTriadGeometry(lambda, opts);
    var sss = stateSpaceScale(state, opts);
    var dyadic = dyadicScaleState(state, { widthBits: widthBits, slotDur: slotDur });
    var monad = crossDimensionalMonad(state, { M: widthBits / 4 });

    var frames = new Array(frameCount);
    var phaseAutomation = new Array(frameCount);
    for (var fi = 0; fi < frameCount; fi++) {
      var tFrac = frameCount > 1 ? (fi / frameCount) : (state.playT || 0);
      var stepPh = fi * (TAU / frameCount);
      var lbl = 'reg_' + String(fi).padStart(3, '0');
      frames[fi] = buildStpgFrame(state, tFrac, rows, domain, widthBits, lbl, {
        lambda: lambda,
        kappa: kappa,
        geometry: geometry,
        stepPhaseRad: stepPh
      });
      phaseAutomation[fi] = pFamilyPhaseState(
        Object.assign({}, state, { phaseRad: (state.phaseRad || 0) + stepPh }),
        tFrac,
        { widthBits: widthBits, includePlayT: false }
      );
    }

    return {
      schema: 'stpg-vec/1',
      source: 'ramanujan-chime',
      profile: grid.profile,
      freqAxis: grid.freqAxis,
      domain: domain,
      slotDur: Math.fround(slotDur),
      rows: rows,
      widthBits: widthBits,
      channel: {
        fMin: grid.fMin,
        fMax: grid.fMax,
        bandwidthHz: grid.bandwidthHz,
        colsPerSec: Math.fround(colsPerSec),
        gaborProduct: Math.fround(gaborProduct),
        gaborCompliant: gaborCompliant
      },
      collapse: {
        lambda: Math.fround(lambda),
        kappa: Math.fround(kappa),
        orderN: Math.round(state.orderN || 19),
        xi: sss.xi,
        geometry: geometry
      },
      cavity: {
        r: monad.rIn,
        R: monad.R,
        eta: monad.eta,
        sinPsi: monad.radial.sinPsi,
        cosPsi: monad.radial.cosPsi
      },
      dyadic: {
        sigma: dyadic.sigma,
        zeta: dyadic.zeta,
        xi: dyadic.xi,
        xiLock: dyadic.xiLock,
        clefM: dyadic.clefM,
        harmonicMul: dyadic.harmonicMul,
        lcsReduce: dyadic.lcsReduce,
        lcsGcd: dyadic.lcsGcd,
        effectiveCycles: dyadic.effectiveCycles,
        recommendedWidthBits: dyadic.bitwave.recommendedWidthBits,
        atomHex: dyadic.bitwave.atomHex,
        repunitHex: dyadic.bitwave.repunitHex
      },
      automation: {
        pFamily: phaseAutomation
      },
      frames: frames
    };
  }

  // 6. Universal Calibration Reference ("Fourier Tuning Fork") (FOURIER-SPEC §6.3)
  //    Emits a canonical stpg-vec/1 calibration sequence: pilot rails, analytic Morlet Gabor-equality
  //    pulse, BitWave 64b cos/sin quadrature pair (FEDA852101258ADE / 8ADEFEDA85210125), Dirac impulse,
  //    45-deg chirp, and sparse hollow-sphere circle contour.
  function fourierTuningFork(opts) {
    opts = opts || {};
    var prof = TRIAD_CHANNEL_PROFILES[opts.profile] || TRIAD_CHANNEL_PROFILES['mobile-air'];
    var rows = clamp(Math.round(opts.rows || 64), 16, 512);
    var slotDur = clamp(Number(opts.slotDur != null ? opts.slotDur : 0.25), 0.02, 10);
    var freqAxis = (opts.freqAxis === 'linear' || opts.freqAxis === 'log') ? opts.freqAxis : prof.freqAxis;
    var grid = channelFreqGrid(rows, { profile: prof.id, freqAxis: freqAxis, fMin: opts.fMin, fMax: opts.fMax });

    var sinHex = bitwaveSineHex(64); // 8ADEFEDA85210125
    var ladder = bitwaveSeedLadder(sinHex);
    var cosHex = ladder.rungs[1].hex; // FEDA852101258ADE
    var sinCurve = sampleCyclicMonotoneNibbles(parseHexNibbles(sinHex).nibbles, rows);
    var cosCurve = sampleCyclicMonotoneNibbles(parseHexNibbles(cosHex).nibbles, rows);

    function makeFrame(label, cosArr, sinArr, hex, cHex, sHex) {
      var cOut = new Array(rows);
      var sOut = new Array(rows);
      for (var p = 0; p < rows; p++) {
        cOut[p] = Math.fround(cosArr[p] || 0);
        sOut[p] = Math.fround(sinArr[p] || 0);
      }
      return {
        label: label,
        hex: hex || sinHex,
        cosHex: cHex || cosHex,
        sinHex: sHex || sinHex,
        rms: parsevalColumnRms(cOut, sOut),
        cos: cOut,
        sin: sOut
      };
    }

    // Frame 0: Boundary pilot tones (fMin at p=0, fMax at p=rows-1)
    var pilotC = new Float32Array(rows), pilotS = new Float32Array(rows);
    pilotC[0] = 1; pilotC[rows - 1] = 1;

    // Frame 1: Analytic Morlet Gabor-equality pulse (psi = exp(-t^2/2) * (cos w0 t + i sin w0 t))
    var morC = new Float32Array(rows), morS = new Float32Array(rows);
    for (var p1 = 0; p1 < rows; p1++) {
      var u1 = (p1 / (rows - 1)) * 2 - 1; // [-1, +1]
      var env1 = Math.exp(-0.5 * (u1 * 3.0) * (u1 * 3.0));
      var w1 = TAU * 3.0 * u1;
      morC[p1] = env1 * Math.cos(w1);
      morS[p1] = env1 * Math.sin(w1);
    }

    // Frame 2: Canonical BitWave 64-bit cos/sin quadrature pair
    var bwC = new Float32Array(rows), bwS = new Float32Array(rows);
    for (var p2 = 0; p2 < rows; p2++) {
      bwC[p2] = cosCurve[p2];
      bwS[p2] = sinCurve[p2];
    }

    // Frame 3: Broadband Dirac vertical impulse (uniform energy across all rows, Schroeder-ready)
    var dirC = new Float32Array(rows), dirS = new Float32Array(rows);
    var dirAmp = 1 / Math.sqrt(rows);
    var phases = schroederPhases(rows);
    for (var p3 = 0; p3 < rows; p3++) {
      dirC[p3] = dirAmp * Math.cos(phases[p3]);
      dirS[p3] = dirAmp * Math.sin(phases[p3]);
    }

    // Frame 4: Sparse hollow-sphere contour (outer rails + inner cavity rails at eta = 0.5)
    var sphC = new Float32Array(rows), sphS = new Float32Array(rows);
    var mid = Math.floor(rows / 2);
    var outerOff = Math.max(2, Math.floor(rows * 0.4));
    var innerOff = Math.max(1, Math.floor(rows * 0.2));
    sphC[clamp(mid - outerOff, 0, rows - 1)] = 1;
    sphC[clamp(mid + outerOff, 0, rows - 1)] = 1;
    sphS[clamp(mid - innerOff, 0, rows - 1)] = 0.70710678;
    sphS[clamp(mid + innerOff, 0, rows - 1)] = 0.70710678;

    return {
      schema: 'stpg-vec/1',
      kind: 'fourier-tuning-fork',
      source: 'ramanujan-chime',
      profile: grid.profile,
      freqAxis: grid.freqAxis,
      domain: 'spectrum',
      slotDur: Math.fround(slotDur),
      rows: rows,
      channel: {
        fMin: grid.fMin,
        fMax: grid.fMax,
        bandwidthHz: grid.bandwidthHz,
        colsPerSec: Math.fround(1 / slotDur),
        gaborProduct: Math.fround(rows / slotDur),
        gaborCompliant: (rows / slotDur) <= grid.bandwidthHz
      },
      collapse: { lambda: 1.0, kappa: 0.0, orderN: 19, xi: 1.0, geometry: 'collapse' },
      cavity: { r: 0.5, R: 1.0, eta: 0.5, sinPsi: 0.5, cosPsi: Math.fround(Math.sqrt(0.75)) },
      frames: [
        makeFrame('cal_pilots', pilotC, pilotS, 'F00000000000000F', 'F00000000000000F', '0000000000000000'),
        makeFrame('cal_morlet', morC, morS, sinHex, cosHex, sinHex),
        makeFrame('cal_bitwave_iq', bwC, bwS, sinHex, cosHex, sinHex),
        makeFrame('cal_dirac_schroeder', dirC, dirS, 'FFFFFFFFFFFFFFFF', 'FFFFFFFFFFFFFFFF', '0000000000000000'),
        makeFrame('cal_vessel_contour', sphC, sphS, sinHex, cosHex, sinHex)
      ]
    };
  }

  // =========================================================================
  // 7. ItWave 2D Slice Spectrogram Pipeline, L2 Slot-0 Preamble & Morph μ
  //    Unifies 3D Vessel -> Collapse λ -> BitWave Attract κ -> ItWave Morph μ
  //    across the central z = 0 f(x) slice, Quadrature Scope & Oscilloscope.
  // =========================================================================
  var ITWAVE_L2_BYTES = 64;
  var ITWAVE_PREAMBLE_ROWS = 32;
  var ITWAVE_PREAMBLE_COLS = 16;
  var ITWAVE_FLAG_TRIM = 1 << 0;
  var ITWAVE_FLAG_BREATHING = 1 << 1;
  var ITWAVE_FLAG_LINEAR_AXIS = 1 << 2;
  var ITWAVE_FLAG_OUTLINE = 1 << 3;
  var ITWAVE_FLAG_QUADRATURE = 1 << 4;
  var ITWAVE_FLAG_PILOTS = 1 << 5;

  var ITWAVE_CRC16_TABLE = (function () {
    var t = new Uint16Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n << 8;
      for (var k = 0; k < 8; k++) c = (c & 0x8000) ? (((c << 1) ^ 0x1021) & 0xffff) : ((c << 1) & 0xffff);
      t[n] = c;
    }
    return t;
  })();

  function crc16Ccitt(bytes, start, end) {
    var s = start || 0;
    var e = (end != null) ? end : bytes.length;
    var c = 0xffff;
    for (var i = s; i < e; i++) {
      c = ((c << 8) & 0xffff) ^ ITWAVE_CRC16_TABLE[((c >> 8) ^ bytes[i]) & 0xff];
    }
    return c;
  }

  function itwavePreambleBandRow(r, P) {
    var guard = Math.max(2, Math.round(P * 0.04));
    var lo = guard;
    var hi = Math.max(lo + ITWAVE_PREAMBLE_ROWS, P - guard);
    var span = hi - lo;
    var r0 = lo + Math.floor((r * span) / ITWAVE_PREAMBLE_ROWS);
    var r1 = Math.max(r0 + 1, lo + Math.floor(((r + 1) * span) / ITWAVE_PREAMBLE_ROWS));
    return clamp(Math.floor((r0 + r1) * 0.5), 1, Math.max(1, P - 2));
  }

  // Exact byte-compatible encoder for ItWave 64-byte L2 header (studio/payload.js)
  function encodeItWaveL2Preamble(p) {
    p = p || {};
    var rows = Math.max(1, Math.round(p.rows != null ? p.rows : 128));
    var cols = Math.max(1, Math.round(p.cols != null ? p.cols : 32));
    var slotDurS = Math.max(0.001, Number(p.slotDurS != null ? p.slotDurS : 1.0));
    var numSlots = Math.max(0, Math.round(p.numSlots != null ? p.numSlots : 16));
    var gain = clamp(Number(p.gain != null ? p.gain : 0.08), 0, 6.5);
    var knee = clamp(Number(p.knee != null ? p.knee : 0.7), 0, 1);
    var brightness = clamp(Number(p.brightness != null ? p.brightness : 0.5), 0, 1);
    var density = clamp(Number(p.density != null ? p.density : 0.5), 0, 1);
    var seed = (Number(p.seed || 0) >>> 0);
    var trim = (p.trim && p.trim.length && p.trim.length <= 24) ? p.trim : null;

    var flags =
      (trim ? ITWAVE_FLAG_TRIM : 0) |
      (p.breathing ? ITWAVE_FLAG_BREATHING : 0) |
      (p.linearAxis ? ITWAVE_FLAG_LINEAR_AXIS : 0) |
      (p.outline ? ITWAVE_FLAG_OUTLINE : 0) |
      (p.quadrature ? ITWAVE_FLAG_QUADRATURE : 0) |
      (p.pilots ? ITWAVE_FLAG_PILOTS : 0);

    var slotMs = clamp(Math.round(slotDurS * 1000), 1, 65535);
    var gain10k = clamp(Math.round(gain * 10000), 0, 65535);
    var bytes = [
      0x53, 0x54, 1, flags,
      rows & 0xff, (rows >> 8) & 0xff,
      cols & 0xff, (cols >> 8) & 0xff,
      slotMs & 0xff, (slotMs >> 8) & 0xff,
      numSlots & 0xff, (numSlots >> 8) & 0xff,
      gain10k & 0xff, (gain10k >> 8) & 0xff,
      clamp(Math.round(knee * 255), 0, 255),
      clamp(Math.round(brightness * 255), 0, 255),
      clamp(Math.round(density * 255), 0, 255),
      seed & 0xff, (seed >>> 8) & 0xff, (seed >>> 16) & 0xff, (seed >>> 24) & 0xff,
      trim ? trim.length : 0
    ];
    if (trim) {
      for (var ti = 0; ti < trim.length; ti++) {
        bytes.push(clamp(Math.round(Number(trim[ti]) * 255), 0, 255));
      }
    }
    var body = new Uint8Array(bytes);
    var sum = crc16Ccitt(body, 0, body.length);
    var out = new Uint8Array(ITWAVE_L2_BYTES);
    out.set(body.subarray(0, ITWAVE_L2_BYTES - 2));
    out[ITWAVE_L2_BYTES - 2] = sum & 0xff;
    out[ITWAVE_L2_BYTES - 1] = (sum >> 8) & 0xff;
    var prng = (sum | 1) >>> 0;
    for (var pi = body.length; pi < ITWAVE_L2_BYTES - 2; pi++) {
      prng = (Math.imul(prng, 1664525) + 1013904223) >>> 0;
      out[pi] = (prng >>> 16) & 0xff;
    }
    return out;
  }

  function decodeItWaveL2Bytes(bytes) {
    if (!bytes || bytes.length < ITWAVE_L2_BYTES) return { ok: false, reason: 'short' };
    if (bytes[0] !== 0x53 || bytes[1] !== 0x54) return { ok: false, reason: 'magic' };
    var flags = bytes[3];
    var trimCount = Math.min(24, bytes[21]);
    var trimBytes = (flags & ITWAVE_FLAG_TRIM) ? trimCount : 0;
    var used = 22 + trimBytes;
    var expected = bytes[ITWAVE_L2_BYTES - 2] | (bytes[ITWAVE_L2_BYTES - 1] << 8);
    var actual = crc16Ccitt(bytes, 0, used);
    if (actual !== expected) return { ok: false, reason: 'crc' };
    var trim = [];
    for (var i = 0; i < trimBytes; i++) trim.push(bytes[22 + i] / 255);
    return {
      ok: true,
      fields: {
        version: bytes[2],
        rows: bytes[4] | (bytes[5] << 8),
        cols: bytes[6] | (bytes[7] << 8),
        slotDurS: (bytes[8] | (bytes[9] << 8)) / 1000,
        numSlots: bytes[10] | (bytes[11] << 8),
        gain: (bytes[12] | (bytes[13] << 8)) / 10000,
        knee: bytes[14] / 255,
        brightness: bytes[15] / 255,
        density: bytes[16] / 255,
        seed: (bytes[17] | (bytes[18] << 8) | (bytes[19] << 16) | (bytes[20] << 24)) >>> 0,
        breathing: !!(flags & ITWAVE_FLAG_BREATHING),
        linearAxis: !!(flags & ITWAVE_FLAG_LINEAR_AXIS),
        outline: !!(flags & ITWAVE_FLAG_OUTLINE),
        quadrature: !!(flags & ITWAVE_FLAG_QUADRATURE),
        pilots: !!(flags & ITWAVE_FLAG_PILOTS),
        trim: trim
      }
    };
  }

  // Decode a 1-second Slot-0 acoustic L2 preamble from mono PCM via matched Hann-DFT cells
  function decodeItWaveL2Preamble(pcm, sr, opts) {
    opts = opts || {};
    if (!pcm || !pcm.length || !sr) return { ok: false, reason: 'empty' };
    var durationS = Number(opts.durationS || 1.0);
    var startSample = Math.max(0, Math.floor(opts.startSample || 0));
    var totalSamps = Math.floor(durationS * sr);
    if (startSample + totalSamps > pcm.length) return { ok: false, reason: 'short_audio' };

    var candidates = opts.profile
      ? [{ profile: opts.profile, rows: opts.rows, fMin: opts.fMin, fMax: opts.fMax, freqAxis: opts.freqAxis }]
      : [
          { profile: 'radio-narrow',     rows: 128 },
          { profile: 'mobile-air',       rows: 256 },
          { profile: 'physical-archive', rows: 256 },
          { profile: 'musical-log',      rows: 512 }
        ];

    var cellSamps = Math.max(8, Math.floor(totalSamps / ITWAVE_PREAMBLE_COLS));
    var innerStart = Math.floor(cellSamps * 0.15);
    var innerLen = Math.max(8, Math.floor(cellSamps * 0.70));
    var hannWin = new Float64Array(innerLen);
    var hannSum = 0;
    for (var wi = 0; wi < innerLen; wi++) {
      var wv = 0.5 * (1 - Math.cos((TAU * wi) / Math.max(1, innerLen - 1)));
      hannWin[wi] = wv;
      hannSum += wv;
    }
    var normScale = hannSum > 0 ? (2 / hannSum) : (1 / innerLen);

    for (var ci = 0; ci < candidates.length; ci++) {
      var cand = candidates[ci];
      var prof = TRIAD_CHANNEL_PROFILES[cand.profile] || TRIAD_CHANNEL_PROFILES['radio-narrow'];
      var P = clamp(Math.round(cand.rows || prof.defaultRows), 40, 512);
      var grid = channelFreqGrid(P, {
        profile: prof.id,
        freqAxis: cand.freqAxis || prof.freqAxis,
        fMin: cand.fMin,
        fMax: cand.fMax
      });

      var energies = new Float64Array(ITWAVE_PREAMBLE_ROWS * ITWAVE_PREAMBLE_COLS);
      var maxE = 0;
      for (var r = 0; r < ITWAVE_PREAMBLE_ROWS; r++) {
        var bandRow = itwavePreambleBandRow(r, P);
        var freqHz = grid.freqs[bandRow];
        var omega = (TAU * freqHz) / sr;
        var cosStep = Math.cos(omega);
        var sinStep = Math.sin(omega);
        for (var col = 0; col < ITWAVE_PREAMBLE_COLS; col++) {
          var s0 = startSample + col * cellSamps + innerStart;
          var re = 0, im = 0;
          var cPh = 1, sPh = 0;
          for (var k = 0; k < innerLen; k++) {
            var x = pcm[s0 + k] * hannWin[k];
            re += x * cPh;
            im -= x * sPh;
            var nc = cPh * cosStep - sPh * sinStep;
            sPh = sPh * cosStep + cPh * sinStep;
            cPh = nc;
          }
          var mag = Math.hypot(re, im) * normScale;
          energies[r * ITWAVE_PREAMBLE_COLS + col] = mag;
          if (mag > maxE) maxE = mag;
        }
      }
      if (maxE <= 1e-6) continue;

      // Try robust threshold levels around half peak (handles channel gain / soft-knee)
      var threshList = [maxE * 0.42, maxE * 0.50, maxE * 0.34, maxE * 0.58];
      for (var ti = 0; ti < threshList.length; ti++) {
        var thr = threshList[ti];
        var bytes = new Uint8Array(ITWAVE_L2_BYTES);
        for (var bi = 0; bi < ITWAVE_L2_BYTES; bi++) {
          var v = 0;
          for (var bit = 0; bit < 8; bit++) {
            var idx = bi * 8 + bit;
            v = (v << 1) | (energies[idx] > thr ? 1 : 0);
          }
          bytes[bi] = v;
        }
        var dec = decodeItWaveL2Bytes(bytes);
        if (dec.ok) {
          return {
            ok: true,
            profile: prof.id,
            freqAxis: dec.fields.linearAxis ? 'linear' : 'log',
            fMin: grid.fMin,
            fMax: grid.fMax,
            preambleDurS: durationS,
            fields: dec.fields
          };
        }
      }
    }
    return { ok: false, reason: 'not_found' };
  }

  // Sparse Canny/Sobel Contour Conditioning (Preprint Proposition 2: +10 to +16 dB per-edge SNR)
  // Extracts crisp gradient ridges with local non-maximum suppression so contours survive PCM -> STFT cleanly.
  function cannyOutlinePlane(plane, P, C, opts) {
    opts = opts || {};
    var out = new Float32Array(P * C);
    if (!plane || P < 3 || C < 3) return out;
    var mag = new Float32Array(P * C);
    var dir = new Uint8Array(P * C);
    var maxG = 0;

    for (var p = 1; p < P - 1; p++) {
      var rM = (p - 1) * C, r0 = p * C, rP = (p + 1) * C;
      for (var c = 1; c < C - 1; c++) {
        var gx =
          -plane[rM + c - 1] + plane[rM + c + 1]
          - 2 * plane[r0 + c - 1] + 2 * plane[r0 + c + 1]
          - plane[rP + c - 1] + plane[rP + c + 1];
        var gy =
          -plane[rM + c - 1] - 2 * plane[rM + c] - plane[rM + c + 1]
          + plane[rP + c - 1] + 2 * plane[rP + c] + plane[rP + c + 1];
        var g = Math.hypot(gx, gy);
        var idx = r0 + c;
        mag[idx] = g;
        if (g > maxG) maxG = g;
        // Quantize gradient direction into 4 compass axes (0, 45, 90, 135 deg)
        var ang = Math.atan2(gy, gx);
        if (ang < 0) ang += PI;
        var sector = Math.round((ang / PI) * 4) % 4;
        dir[idx] = sector;
      }
    }
    if (maxG <= 1e-6) return out;
    var invMax = 1 / maxG;
    var lowThr = Number(opts.lowThreshold != null ? opts.lowThreshold : 0.12);
    var boost = Number(opts.boost != null ? opts.boost : 1.35);

    // Non-maximum suppression along quantized gradient normal + soft ridge preservation
    for (var p2 = 1; p2 < P - 1; p2++) {
      var off = p2 * C;
      for (var c2 = 1; c2 < C - 1; c2++) {
        var idx2 = off + c2;
        var gNorm = mag[idx2] * invMax;
        if (gNorm < lowThr) continue;
        var s = dir[idx2];
        var n1, n2;
        if (s === 0)      { n1 = mag[idx2 - 1];     n2 = mag[idx2 + 1]; }
        else if (s === 1) { n1 = mag[idx2 - C + 1]; n2 = mag[idx2 + C - 1]; }
        else if (s === 2) { n1 = mag[idx2 - C];     n2 = mag[idx2 + C]; }
        else              { n1 = mag[idx2 - C - 1]; n2 = mag[idx2 + C + 1]; }
        var isRidge = (mag[idx2] >= n1 * 0.92) && (mag[idx2] >= n2 * 0.92);
        var v = isRidge ? clamp(Math.pow(gNorm, 0.72) * boost, 0, 1) : (gNorm > 0.45 ? gNorm * 0.25 : 0);
        if (v > 0.03) out[idx2] = Math.fround(v);
      }
    }
    return out;
  }

  // Built-in deterministic 24-frame Plasma Orb + Golden Aura + Impact Cut sequence
  // (faithfully ported from ItWave's buildPlasmaShowreelSequence in js/glyph_grid.js)
  // Returns both scalar luminance `plane` [P*C] (bottom-up freq) and true RGB `colorRgba` [P*C*4].
  function itwavePlasmaDemoPlane(slotIndex, opts) {
    opts = opts || {};
    var P = clamp(Math.round(opts.rows || 96), 16, 256);
    var C = clamp(Math.round(opts.cols || 96), 16, 256);
    var totalSlots = Math.max(8, Math.round(opts.totalSlots || 24));
    var f = ((Math.floor(slotIndex || 0) % totalSlots) + totalSlots) % totalSlots;
    var cutFrame = Math.floor(totalSlots * 0.67);
    var isCutPhase = f >= cutFrame;
    var u = isCutPhase
      ? ((f - cutFrame) / Math.max(1, totalSlots - cutFrame))
      : (f / Math.max(1, cutFrame));

    var plane = new Float32Array(P * C);
    var colorRgba = new Uint8ClampedArray(P * C * 4);
    var scaleRef = 180 / P; // preserves exact spatial ring frequency from ItWave's 320x180 showreel

    if (!isCutPhase) {
      // Act 1: Expanding Cyan Plasma Sphere (bottom-left) + Flickering Golden Starburst Aura (top-right)
      var scx = C * 0.16;
      var scy = P * 0.88;
      var sphereR = P * (0.48 + 0.56 * u);
      var acx = C * (0.74 - 0.04 * u);
      var acy = P * (0.28 + 0.04 * Math.sin(f * 1.1));
      var auraBaseR = P * (0.14 + 0.03 * Math.sin(f * 2.3));

      for (var p = 0; p < P; p++) {
        // p = 0 is bottom (low freq), p = P-1 is top (high freq); map to top-down y for exact visual match
        var y = (P - 1 - p);
        var ny = y / Math.max(1, P - 1);
        var skyShade = 0.06 + 0.10 * ny;
        var rowOff = p * C;

        for (var c = 0; c < C; c++) {
          var r = 6, g = Math.round(skyShade * 64), b = Math.round(skyShade * 175);
          var lum = 0;

          // Expanding Cyan Plasma Orb with concentric shockwave rings
          var ds = Math.hypot((c - scx) * (P / C), y - scy);
          var dsRef = ds * scaleRef;
          var radRef = sphereR * scaleRef;
          if (dsRef < radRef + 14) {
            var rim = Math.exp(-Math.pow((dsRef - radRef) / 5.5, 2));
            var inner = dsRef < radRef ? (0.48 + 0.36 * (dsRef / Math.max(1, radRef))) : 0;
            var ring = dsRef < radRef ? (0.20 * Math.pow(0.5 + 0.5 * Math.sin(dsRef * 0.19 - f * 0.7), 3)) : 0;
            var glow = Math.min(1.0, inner + rim * 0.95 + ring);
            r = Math.min(255, Math.round(r + glow * 115));
            g = Math.min(255, Math.round(g + glow * 240));
            b = Math.min(255, Math.round(b + glow * 255));
            lum = Math.max(lum, glow);
          }

          // Spiky Flickering Golden Plasma Aura (upper-right -> high frequencies!)
          var ax = (c - acx) * (P / C);
          var ay = y - acy;
          var da = Math.hypot(ax, ay);
          if (da < auraBaseR * 2.2) {
            var ang = Math.atan2(ay, ax);
            var spikes = 1.0 + 0.32 * Math.sin(ang * 11 + f * 2.1) + 0.22 * Math.cos(ang * 17 - f * 3.4);
            var rEdge = auraBaseR * spikes;
            if (da < rEdge) {
              var core = da < auraBaseR * 0.32 ? 0.22 : 1.0;
              var edgeFade = Math.min(1.0, ((rEdge - da) * scaleRef) / 8.0);
              var inten = edgeFade * core;
              r = Math.min(255, Math.round(r * (1 - inten) + 255 * inten));
              g = Math.min(255, Math.round(g * (1 - inten) + 225 * inten));
              b = Math.min(255, Math.round(b * (1 - inten) + 35 * inten));
              lum = Math.max(lum, inten * 0.96);
            }
          }

          var idx = rowOff + c;
          plane[idx] = lum > 0.02 ? Math.fround(clamp(lum, 0, 1)) : 0;
          var o = idx * 4;
          colorRgba[o] = r;
          colorRgba[o + 1] = g;
          colorRgba[o + 2] = b;
          colorRgba[o + 3] = lum > 0.02 ? Math.round(Math.min(255, 85 + lum * 170)) : 72;
        }
      }
    } else {
      // Act 2 (Hard Scene Cut!): Crimson/Pink Horizon Shockwave + Bracing Silhouette on Rocky Horizon
      var pulse = 0.5 + 0.5 * Math.sin((f - cutFrame) * 1.4);
      for (var p2 = 0; p2 < P; p2++) {
        var y2 = (P - 1 - p2);
        var ny2 = y2 / Math.max(1, P - 1);
        var rowOff2 = p2 * C;
        for (var c2 = 0; c2 < C; c2++) {
          var nx2 = c2 / Math.max(1, C - 1);
          var hillY = 0.62 - 0.16 * Math.pow(Math.sin(nx2 * 5.2 + 0.4), 2) - 0.08 * Math.cos(nx2 * 13.0);
          var r2 = 14, g2 = 16, b2 = 32;
          var lum2 = 0;
          if (ny2 > hillY) {
            r2 = 55; g2 = 115; b2 = 75;
            lum2 = 0.30;
          } else {
            var wave = Math.exp(-Math.pow((ny2 - (0.55 - 0.35 * u)) / 0.12, 2));
            r2 = Math.min(255, Math.round(r2 + wave * 240));
            g2 = Math.min(255, Math.round(g2 + wave * 95));
            b2 = Math.min(255, Math.round(b2 + wave * 175));
            lum2 = Math.max(lum2, wave * 0.92);
          }

          var fx = (nx2 - 0.32) / 0.11;
          var fy = (ny2 - (0.54 - 0.04 * pulse)) / 0.24;
          var figDist = Math.hypot(fx, fy);
          if (figDist < 1.0) {
            var rim2 = figDist > 0.72 ? 1.0 : 0.85;
            r2 = Math.round(255 * rim2);
            g2 = Math.round((130 + 60 * pulse) * rim2);
            b2 = Math.round(175 * rim2);
            lum2 = Math.max(lum2, 0.92 * rim2);
          }

          var idx2 = rowOff2 + c2;
          plane[idx2] = lum2 > 0.02 ? Math.fround(clamp(lum2, 0, 1)) : 0;
          var o2 = idx2 * 4;
          colorRgba[o2] = r2;
          colorRgba[o2 + 1] = g2;
          colorRgba[o2 + 2] = b2;
          colorRgba[o2 + 3] = lum2 > 0.02 ? Math.round(Math.min(255, 85 + lum2 * 170)) : 72;
        }
      }
    }

    return {
      rows: P,
      cols: C,
      slotIndex: f,
      totalSlots: totalSlots,
      cutFrame: cutFrame,
      isCutPhase: isCutPhase,
      tag: isCutPhase ? 'Cut_Impact' : 'Plasma_Orb',
      plane: plane,
      colorRgba: colorRgba
    };
  }

  // Built-in deterministic 16-frame Triangle -> Reuleaux 3-gon -> Square + Center Dot shape plane
  // (mirrors ItWave's 2d_slice_display demo so the preset works immediately without external files)
  function itwaveShapeDemoPlane(slotIndex, opts) {
    opts = opts || {};
    var P = clamp(Math.round(opts.rows || 96), 16, 256);
    var C = clamp(Math.round(opts.cols || 96), 16, 256);
    var totalSlots = Math.max(4, Math.round(opts.totalSlots || 16));
    var sIdx = ((Math.floor(slotIndex || 0) % totalSlots) + totalSlots) % totalSlots;
    var phase = sIdx / totalSlots; // 0..1 cyclic morph

    // Continuous 3-stage loop: 0..1/3 Triangle -> Reuleaux 3-gon, 1/3..2/3 Reuleaux -> Square, 2/3..1 Square -> Triangle
    function evalPolygonBorder(px, py, sides, bulge, rotRad) {
      var r = Math.hypot(px, py);
      var ang = Math.atan2(py, px) - rotRad;
      var sec = TAU / sides;
      var local = ((ang % sec) + sec) % sec - sec * 0.5;
      var cosL = Math.cos(local);
      var flatDist = cosL > 1e-4 ? (Math.cos(sec * 0.5) / cosL) : 10;
      var radTarget = lerp(flatDist, 1.0, bulge) * 0.72;
      return Math.abs(r - radTarget);
    }

    var strokeW = opts.strokeWidth != null ? opts.strokeWidth : 0.068;
    var dotRad = 0.075;
    var plane = new Float32Array(P * C);

    var stage = phase * 3;
    var s0 = stage < 1 ? stage : (stage < 2 ? stage - 1 : stage - 2);
    // Smoothstep easing
    var ease = s0 * s0 * (3 - 2 * s0);

    for (var p = 0; p < P; p++) {
      var py = (p / (P - 1)) * 2 - 1; // -1 (low freq) .. +1 (high freq)
      var rowOff = p * C;
      for (var c = 0; c < C; c++) {
        var px = (c / (C - 1)) * 2 - 1;
        var dShape;
        if (stage < 1) {
          // Sharp Triangle -> Curved Reuleaux 3-gon
          var dTri = evalPolygonBorder(px, py, 3, 0.0, PI * 0.5);
          var dReu = evalPolygonBorder(px, py, 3, 0.58, PI * 0.5);
          dShape = lerp(dTri, dReu, ease);
        } else if (stage < 2) {
          // Curved Reuleaux 3-gon -> Square
          var dReu2 = evalPolygonBorder(px, py, 3, 0.58, PI * 0.5);
          var dSq2 = evalPolygonBorder(px, py, 4, 0.0, PI * 0.25);
          dShape = lerp(dReu2, dSq2, ease);
        } else {
          // Square -> Sharp Triangle
          var dSq3 = evalPolygonBorder(px, py, 4, 0.0, PI * 0.25);
          var dTri3 = evalPolygonBorder(px, py, 3, 0.0, PI * 0.5);
          dShape = lerp(dSq3, dTri3, ease);
        }
        var ringA = dShape < strokeW ? Math.exp(-Math.pow(dShape / (strokeW * 0.58), 2)) : 0;
        var rDot = Math.hypot(px, py);
        var dotA = rDot < dotRad * 1.45 ? Math.exp(-Math.pow(Math.max(0, rDot - dotRad * 0.55) / (dotRad * 0.45), 2)) : 0;
        var val = Math.max(ringA, dotA);
        plane[rowOff + c] = val > 0.02 ? Math.fround(clamp(val, 0, 1)) : 0;
      }
    }
    return {
      rows: P,
      cols: C,
      slotIndex: sIdx,
      totalSlots: totalSlots,
      plane: plane
    };
  }

  // Synthesize real additive ISTFT PCM audio from a list of [P*C] planes (or the built-in shape demo)
  // Optionally prepends a CRC16-verified 1.0s Slot-0 L2 acoustic preamble.
  function renderItWaveDemoPcm(opts) {
    opts = opts || {};
    var prof = TRIAD_CHANNEL_PROFILES[opts.profile] || TRIAD_CHANNEL_PROFILES['physical-archive'];
    var sr = Math.max(8000, Math.round(opts.sr || 28000));
    var P = clamp(Math.round(opts.rows || 64), 16, 256);
    var C = clamp(Math.round(opts.cols || 48), 8, 256);
    var slotDur = clamp(Number(opts.slotDur != null ? opts.slotDur : 0.25), 0.05, 10);
    var numSlots = clamp(Math.round(opts.numSlots || 24), 1, 32);
    var freqAxis = (opts.freqAxis === 'linear' || opts.freqAxis === 'log') ? opts.freqAxis : prof.freqAxis;
    var useOutline = opts.outline !== false;
    var grid = channelFreqGrid(P, { profile: prof.id, freqAxis: freqAxis, fMin: opts.fMin, fMax: opts.fMax });
    var phases = schroederPhases(P);
    var includePreamble = !!opts.includePreamble;
    var preambleDur = includePreamble ? Number(opts.preambleDurS || 1.0) : 0;

    var slotSamps = Math.max(64, Math.round(slotDur * sr));
    var preSamps = includePreamble ? Math.round(preambleDur * sr) : 0;
    var totalSamps = preSamps + numSlots * slotSamps;
    var pcm = new Float32Array(totalSamps);
    var gain = Number(opts.gain != null ? opts.gain : 0.72);

    var l2Bytes = null;
    if (includePreamble) {
      l2Bytes = encodeItWaveL2Preamble({
        rows: P,
        cols: C,
        slotDurS: slotDur,
        numSlots: numSlots,
        gain: gain * 0.1,
        linearAxis: freqAxis === 'linear',
        outline: true,
        quadrature: false,
        pilots: true
      });
      var cellSamps = Math.floor(preSamps / ITWAVE_PREAMBLE_COLS);
      var activeBands = [];
      for (var br = 0; br < ITWAVE_PREAMBLE_ROWS; br++) {
        activeBands.push({ row: itwavePreambleBandRow(br, P), r: br });
      }
      var preNorm = 1 / Math.sqrt(Math.max(1, ITWAVE_PREAMBLE_ROWS * 0.5));
      for (var col = 0; col < ITWAVE_PREAMBLE_COLS; col++) {
        var cStart = col * cellSamps;
        var cEnd = (col === ITWAVE_PREAMBLE_COLS - 1) ? preSamps : (cStart + cellSamps);
        var fadeLen = Math.min(Math.floor((cEnd - cStart) * 0.08), Math.round(0.004 * sr));
        for (var bi = 0; bi < activeBands.length; bi++) {
          var bitIdx = activeBands[bi].r * ITWAVE_PREAMBLE_COLS + col;
          var byteVal = l2Bytes[bitIdx >> 3];
          var isOn = ((byteVal >> (7 - (bitIdx & 7))) & 1) === 1;
          if (!isOn) continue;
          var fHz = grid.freqs[activeBands[bi].row];
          var om = (TAU * fHz) / sr;
          var ph0 = phases[activeBands[bi].row];
          for (var n = cStart; n < cEnd; n++) {
            var env = 1;
            var rel = n - cStart;
            var rem = cEnd - 1 - n;
            if (fadeLen > 0 && rel < fadeLen) env = rel / fadeLen;
            else if (fadeLen > 0 && rem < fadeLen) env = rem / fadeLen;
            pcm[n] += Math.cos(om * n + ph0) * env * preNorm * 0.65;
          }
        }
      }
    }

    var planes = opts.planes || null;
    var demoKind = opts.demoKind === 'shapes' ? 'shapes' : 'plasma';
    var colSamps = slotSamps / C;
    var rowOmegas = new Float64Array(P);
    for (var rp = 0; rp < P; rp++) rowOmegas[rp] = (TAU * grid.freqs[rp]) / sr;

    for (var s = 0; s < numSlots; s++) {
      var rawPl = (planes && planes[s])
        ? planes[s]
        : (demoKind === 'shapes'
          ? itwaveShapeDemoPlane(s, { rows: P, cols: C, totalSlots: numSlots }).plane
          : itwavePlasmaDemoPlane(s, { rows: P, cols: C, totalSlots: numSlots }).plane);
      var pl = (useOutline && !planes) ? cannyOutlinePlane(rawPl, P, C) : rawPl;
      var base = preSamps + s * slotSamps;
      // Sparse row skip for fast synthesis
      for (var p = 0; p < P; p++) {
        var rOff = p * C;
        var any = false;
        for (var c0 = 0; c0 < C; c0++) { if (pl[rOff + c0] > 0.01) { any = true; break; } }
        if (!any) continue;
        var omP = rowOmegas[p];
        var phP = phases[p];
        for (var n2 = 0; n2 < slotSamps; n2++) {
          var fc = (n2 / colSamps);
          var ci0 = Math.min(C - 1, Math.floor(fc));
          var ci1 = Math.min(C - 1, ci0 + 1);
          var fracC = fc - ci0;
          var amp = pl[rOff + ci0] * (1 - fracC) + pl[rOff + ci1] * fracC;
          if (amp > 0.005) {
            pcm[base + n2] += amp * Math.cos(omP * (base + n2) + phP);
          }
        }
      }
      // Per-slot Parseval RMS normalization
      var sq = 0;
      for (var n3 = 0; n3 < slotSamps; n3++) sq += pcm[base + n3] * pcm[base + n3];
      var rms = Math.sqrt(sq / Math.max(1, slotSamps));
      if (rms > 1e-6) {
        var sc = (gain * 0.32) / rms;
        for (var n4 = 0; n4 < slotSamps; n4++) {
          pcm[base + n4] = Math.tanh(pcm[base + n4] * sc);
        }
      }
    }

    return {
      pcm: pcm,
      sr: sr,
      rows: P,
      cols: C,
      slotDur: slotDur,
      numSlots: numSlots,
      preambleDurS: preambleDur,
      profile: grid.profile,
      freqAxis: grid.freqAxis,
      fMin: grid.fMin,
      fMax: grid.fMax,
      l2Bytes: l2Bytes
    };
  }

  // Helper: compute row energy & descending ranked indices on any [P * C] plane
  function rankSpectrogramRows(plane, P, C, freqs) {
    var rowEnergy = new Float32Array(P);
    var rankedRows = new Int32Array(P);
    var totalSq = 0;
    var bestRow = 0, bestE = -1;
    for (var p = 0; p < P; p++) {
      var off = p * C;
      var sq = 0;
      for (var c = 0; c < C; c++) {
        var v = plane[off + c];
        sq += v * v;
      }
      var e = Math.sqrt(sq / Math.max(1, C));
      rowEnergy[p] = Math.fround(e);
      rankedRows[p] = p;
      totalSq += sq;
      if (e > bestE) { bestE = e; bestRow = p; }
    }
    // Insertion sort descending by rowEnergy (fast for P <= 256 and deterministic)
    for (var i = 1; i < P; i++) {
      var key = rankedRows[i];
      var keyE = rowEnergy[key];
      var j = i - 1;
      while (j >= 0 && rowEnergy[rankedRows[j]] < keyE) {
        rankedRows[j + 1] = rankedRows[j];
        j--;
      }
      rankedRows[j + 1] = key;
    }
    return {
      rowEnergy: rowEnergy,
      rankedRows: rankedRows,
      rms: Math.fround(Math.sqrt(totalSq / Math.max(1, P * C))),
      peakRow: bestRow,
      peakFreqHz: (freqs && freqs[bestRow] != null) ? Math.fround(freqs[bestRow]) : 0
    };
  }

  // Build an ItWave 2D Spectrogram Frame directly from a mono PCM buffer (zero-decoder STFT)
  // Supports both slot-locked video paging ('paged') and continuous rolling windows ('rolling').
  function itwaveSpectrogramFrame(pcm, sr, opts) {
    opts = opts || {};
    var prof = TRIAD_CHANNEL_PROFILES[opts.profile] || TRIAD_CHANNEL_PROFILES['mobile-air'];
    var freqAxis = (opts.freqAxis === 'linear' || opts.freqAxis === 'log') ? opts.freqAxis : prof.freqAxis;
    var P = clamp(Math.round(opts.rows || 96), 16, 256);
    var C = clamp(Math.round(opts.cols || 96), 8, 256);
    var slotDur = clamp(Number(opts.slotDur != null ? opts.slotDur : 1.0), 0.04, 30);
    var frameMode = (opts.frameMode === 'rolling') ? 'rolling' : 'paged';
    var preambleOffsetS = Math.max(0, Number(opts.preambleOffsetS || 0));
    var lowDb = Number(opts.lowDb != null ? opts.lowDb : -66);
    var highDb = Number(opts.highDb != null ? opts.highDb : -4);
    var dbRange = Math.max(6, highDb - lowDb);
    var fftSize = clamp(Math.round(opts.fftSize || 1024), 256, 4096);
    // Ensure power-of-two FFT size
    var p2 = 256;
    while (p2 * 2 <= fftSize) p2 <<= 1;
    fftSize = p2;

    var grid = channelFreqGrid(P, { profile: prof.id, freqAxis: freqAxis, fMin: opts.fMin, fMax: opts.fMax });
    var durationS = (pcm && pcm.length && sr > 0) ? (pcm.length / sr) : 0;
    var activeDur = Math.max(0, durationS - preambleOffsetS);
    var slotCount = Math.max(1, Math.ceil(activeDur / slotDur));
    var timeSec = Math.max(0, Number(opts.timeSec || 0));

    var relT = Math.max(0, timeSec - preambleOffsetS);
    var slotIndex = frameMode === 'paged' ? Math.floor(relT / slotDur) : 0;
    if (slotIndex >= slotCount) slotIndex = slotCount - 1;
    var tStart = frameMode === 'paged'
      ? (preambleOffsetS + slotIndex * slotDur)
      : (timeSec - slotDur);
    var scanFrac = frameMode === 'paged'
      ? clamp((timeSec - tStart) / slotDur, 0, 1)
      : 1.0;

    var nyq = Math.max(1, (sr || 44100) * 0.5);
    var halfFft = fftSize >> 1;
    var binMap = new Float32Array(P);
    for (var p0 = 0; p0 < P; p0++) {
      binMap[p0] = clamp((grid.freqs[p0] / nyq) * halfFft, 1, halfFft - 1.001);
    }

    function computeSlotPlane(winStartSec) {
      var pl = new Float32Array(P * C);
      if (!pcm || !pcm.length || !sr) return pl;
      for (var c = 0; c < C; c++) {
        var colT = winStartSec + ((c + 0.5) / C) * slotDur;
        var centerIdx = Math.floor(colT * sr) - halfFft;
        var mags = fftMag(pcm, centerIdx, fftSize);
        for (var p = 0; p < P; p++) {
          var bf = binMap[p];
          var b0 = Math.floor(bf);
          var fracB = bf - b0;
          var mVal = mags[b0] * (1 - fracB) + mags[Math.min(halfFft - 1, b0 + 1)] * fracB;
          var db = 20 * Math.log10(Math.max(mVal, 1e-9));
          var norm = clamp((db - lowDb) / dbRange, 0, 1);
          pl[p * C + c] = Math.fround(norm);
        }
      }
      return pl;
    }

    var plane = computeSlotPlane(tStart);
    var prevPlane = null;
    var deltaPlane = null;
    if (opts.includePrevSlot) {
      var prevStart = frameMode === 'paged'
        ? (preambleOffsetS + (slotIndex > 0 ? (slotIndex - 1) : (slotCount - 1)) * slotDur)
        : (tStart - slotDur * 0.25);
      prevPlane = computeSlotPlane(prevStart);
      deltaPlane = new Float32Array(P * C);
      for (var di = 0; di < P * C; di++) {
        var d = plane[di] - prevPlane[di];
        deltaPlane[di] = Math.abs(d) > 0.04 ? Math.fround(clamp(d * 1.65, -1, 1)) : 0;
      }
    }

    var ranked = rankSpectrogramRows(plane, P, C, grid.freqs);
    var scanCol = clamp(Math.floor(scanFrac * (C - 1)), 0, C - 1);
    var activeColMag = new Float32Array(P);
    for (var ap = 0; ap < P; ap++) activeColMag[ap] = plane[ap * C + scanCol];

    return {
      source: opts.source || 'audio-stft',
      profile: grid.profile,
      freqAxis: grid.freqAxis,
      fMin: grid.fMin,
      fMax: grid.fMax,
      rows: P,
      cols: C,
      slotDur: Math.fround(slotDur),
      frameMode: frameMode,
      slotIndex: slotIndex,
      slotCount: slotCount,
      scanFrac: Math.fround(scanFrac),
      plane: plane,
      prevPlane: prevPlane,
      deltaPlane: deltaPlane,
      freqs: grid.freqs,
      rowEnergy: ranked.rowEnergy,
      rankedRows: ranked.rankedRows,
      activeColMag: activeColMag,
      rms: ranked.rms,
      peakRow: ranked.peakRow,
      peakFreqHz: ranked.peakFreqHz
    };
  }

  // Build an ItWave Spectrogram Frame from the built-in Plasma-Orb (default, 24f) or Shapes (16f) Demo
  // (so the saved preset works instantaneously with zero external file upload required!)
  function itwaveDemoFrame(playT, opts) {
    opts = opts || {};
    var prof = TRIAD_CHANNEL_PROFILES[opts.profile] || TRIAD_CHANNEL_PROFILES['physical-archive'];
    var freqAxis = (opts.freqAxis === 'linear' || opts.freqAxis === 'log') ? opts.freqAxis : prof.freqAxis;
    var demoKind = opts.demoKind === 'shapes' ? 'shapes' : 'plasma';
    var useOutline = opts.outline !== false;
    var P = clamp(Math.round(opts.rows || 96), 16, 256);
    var C = clamp(Math.round(opts.cols || 96), 16, 256);
    var totalSlots = Math.max(4, Math.round(opts.totalSlots || (demoKind === 'plasma' ? 24 : 16)));
    var slotDur = clamp(Number(opts.slotDur != null ? opts.slotDur : (demoKind === 'plasma' ? 0.25 : 0.45)), 0.05, 10);
    var tNorm = frac(Number(playT || 0));
    var rawSlot = tNorm * totalSlots;
    var slotIndex = Math.floor(rawSlot) % totalSlots;
    var scanFrac = rawSlot - Math.floor(rawSlot);

    var grid = channelFreqGrid(P, { profile: prof.id, freqAxis: freqAxis, fMin: opts.fMin, fMax: opts.fMax });
    var gen = demoKind === 'shapes' ? itwaveShapeDemoPlane : itwavePlasmaDemoPlane;
    var cur = gen(slotIndex, { rows: P, cols: C, totalSlots: totalSlots });
    var prev = gen((slotIndex - 1 + totalSlots) % totalSlots, { rows: P, cols: C, totalSlots: totalSlots });
    var curPlane = useOutline ? cannyOutlinePlane(cur.plane, P, C) : cur.plane;
    var prevPlane = useOutline ? cannyOutlinePlane(prev.plane, P, C) : prev.plane;
    var deltaPlane = new Float32Array(P * C);
    for (var i = 0; i < P * C; i++) {
      var d = curPlane[i] - prevPlane[i];
      deltaPlane[i] = Math.abs(d) > 0.04 ? Math.fround(clamp(d * 1.65, -1, 1)) : 0;
    }

    var ranked = rankSpectrogramRows(curPlane, P, C, grid.freqs);
    var scanCol = clamp(Math.floor(scanFrac * (C - 1)), 0, C - 1);
    var activeColMag = new Float32Array(P);
    for (var ap = 0; ap < P; ap++) activeColMag[ap] = curPlane[ap * C + scanCol];

    return {
      source: demoKind === 'shapes' ? 'demo-shapes' : 'demo-plasma',
      tag: cur.tag || (demoKind === 'shapes' ? 'Shape_Morph' : 'Plasma_Orb'),
      profile: grid.profile,
      freqAxis: grid.freqAxis,
      fMin: grid.fMin,
      fMax: grid.fMax,
      rows: P,
      cols: C,
      slotDur: Math.fround(slotDur),
      frameMode: 'paged',
      slotIndex: slotIndex,
      slotCount: totalSlots,
      scanFrac: Math.fround(scanFrac),
      plane: curPlane,
      colorRgba: useOutline ? null : (cur.colorRgba || null),
      prevPlane: prevPlane,
      deltaPlane: deltaPlane,
      freqs: grid.freqs,
      rowEnergy: ranked.rowEnergy,
      rankedRows: ranked.rankedRows,
      activeColMag: activeColMag,
      rms: ranked.rms,
      peakRow: ranked.peakRow,
      peakFreqHz: ranked.peakFreqHz
    };
  }

  // Exact Quadrature Endomorphism Weights: cos²(π/2·μ) + sin²(π/2·μ) ≡ 1
  // Ensures 1D collapsed waveform (+ Klein V4 traces) and 2D ItWave spectrogram
  // transform endomorphically into one another instead of cluttering the z = 0 slice simultaneously.
  function itwaveEndomorphismWeights(lambda, mu) {
    var lam = clamp(Number(lambda || 0), 0, 1);
    var m = clamp(Number(mu || 0), 0, 1);
    var ang = (PI * 0.5) * m;
    var cosMu = Math.cos(ang);
    var sinMu = Math.sin(ang);
    var invLam = 1 - lam;
    // At λ=1 (collapsed on z=0): waveGain = cos(π/2·μ) (1 -> 0), sliceGain = sin(π/2·μ) (0 -> 1).
    // At λ=0 (full 3D sphere): waveGain = 1.0 (3D helix stays visible), sliceGain = 0.20·sin(π/2·μ) (origin plane).
    var waveGain = Math.sqrt(cosMu * cosMu + invLam * invLam * sinMu * sinMu);
    var sliceGain = sinMu * (0.20 + 0.80 * lam);
    return {
      lambda: Math.fround(lam),
      mu: Math.fround(m),
      cosMu: Math.fround(cosMu),
      sinMu: Math.fround(sinMu),
      waveGain: Math.fround(waveGain),
      sliceGain: Math.fround(sliceGain),
      quadratureSum: Math.fround(cosMu * cosMu + sinMu * sinMu)
    };
  }

  // Klein Four-Group V4 = {I, C, -I, -C} operating continuously on a 2D ItWave spectrogram plane I(c, p)
  // driven by scalar Phase φ, twinMode ('off' | 'conjugate' | 'antipodal' | 'both'), and optional kleinMorph ∈ [0, 3].
  function applyKleinV4ToPlane(plane, P, C, opts) {
    opts = opts || {};
    var hasMorph = (typeof opts.kleinMorph === 'number' && isFinite(opts.kleinMorph));
    var kv = hasMorph ? kleinV4State(opts.kleinMorph, opts.twinMode || 'off') : null;
    var mode = kv ? kv.mode : (opts.twinMode || 'off');
    var phaseRad = Number(opts.phaseRad || 0);
    var showConj = kv ? kv.showConj : (mode === 'conjugate' || mode === 'both');
    var showAnti = kv ? kv.showAnti : (mode === 'antipodal' || mode === 'both');
    var cGain = kv ? kv.conjWeight : (showConj ? 1 : 0);
    var aGain = kv ? kv.antiWeight : (showAnti ? 1 : 0);
    var cWeight = showConj ? cGain * (0.25 + 0.75 * Math.abs(Math.sin(phaseRad * 0.5 + PI * 0.25))) : 0;
    var aWeight = showAnti ? aGain * (0.25 + 0.75 * Math.abs(Math.cos(phaseRad * 0.5))) : 0;
    var len = P * C;
    var conj = showConj ? new Float32Array(len) : null;
    var anti = showAnti ? new Float32Array(len) : null;
    var realTrace = showConj ? new Float32Array(len) : null;
    var nullDiff = showAnti ? new Float32Array(len) : null;

    if (showConj || showAnti) {
      for (var p = 0; p < P; p++) {
        var pFlip = P - 1 - p;
        var rowOff = p * C;
        var flipOff = pFlip * C;
        for (var c = 0; c < C; c++) {
          var v = plane[rowOff + c];
          var idx = rowOff + c;
          if (showConj) {
            var vc = plane[flipOff + c];
            conj[idx] = vc;
            realTrace[idx] = Math.fround(0.5 * (v + vc));
          }
          if (showAnti) {
            var va = plane[flipOff + (C - 1 - c)];
            anti[idx] = va;
            nullDiff[idx] = Math.fround(v - va);
          }
        }
      }
    }
    return {
      twinMode: mode,
      phaseRad: Math.fround(phaseRad),
      cWeight: Math.fround(cWeight),
      aWeight: Math.fround(aWeight),
      primary: plane,
      conj: conj,
      anti: anti,
      realTrace: realTrace,
      nullDiff: nullDiff
    };
  }

  // Goal 2 — Exact Fourier Re-Composition Transition Function (ItWave Morph μ ∈ [0, 1])
  //   Z(t; λ, κ, μ) = (1 − μ)·Z_collapse(t; λ, κ) + μ·Σ_{k=1}^{K(μ)} w_k(μ)·A_{p_k}(t)·e^{i(θ_{p_k}(t) + φ_{p_k} + φ)}
  //   - K(μ) = P^μ progressively activates energy-ranked spectrogram rows from 1 partial -> full image.
  //   - At λ = 1, μ = 1: re-composed quadrature waveform lies flat on z = 0 f(x) over the rendered spectrogram.
  //   - Pulling λ: 1 -> 0 while μ > 0 lifts the active partials into 3D hollow-vessel space (Def. 2 Portal).
  function itwaveMorphCurve(state, basePoints, specFrame, opts) {
    state = state || {};
    opts = opts || {};
    var mu = clamp(Number(opts.mu != null ? opts.mu : (state.itwaveMorph || 0)), 0, 1);
    var lambda = clamp(Number(opts.lambda != null ? opts.lambda : (state.collapseLambda || 0)), 0, 1);
    var endo = itwaveEndomorphismWeights(lambda, mu);
    if (mu <= 1e-4 || !specFrame || !specFrame.plane || !specFrame.rows || !specFrame.cols) {
      return {
        active: false,
        mu: 0,
        lambda: Math.fround(lambda),
        endomorphism: endo,
        activePartials: 0,
        totalPartials: specFrame ? (specFrame.rows || 0) : 0,
        rowMask: null,
        points: basePoints || [],
        parsevalRms: 0,
        dominantHz: specFrame ? (specFrame.peakFreqHz || 0) : 0,
        formulaSummary: 'Z = Z_collapse(λ, κ)'
      };
    }

    var P = specFrame.rows;
    var C = specFrame.cols;
    var plane = specFrame.plane;
    var ranked = specFrame.rankedRows || rankSpectrogramRows(plane, P, C, specFrame.freqs).rankedRows;
    var R = Math.max(0.1, Number(state.r != null ? state.r : 1));
    var bins = clamp(Math.round(opts.bins || (basePoints && basePoints.length ? basePoints.length : 256)), 32, 512);
    var fMin = Math.max(1, specFrame.fMin || 16.35);
    var fMax = Math.max(fMin + 1, specFrame.fMax || 8000);
    var logSpan = Math.log(fMax / fMin);

    // 3D Unwind Coupling (λ: 1 -> 0): let the live STFT scanhead, spectral peak frequency, and
    // active-column spectrogram energy naturally drive 3D Morlet phase/frequency & Klein V4 twins
    // completely independent of monitor mute/gain. At λ = 1 (unwind = 0), terms vanish identically.
    var unwind = 1 - lambda;
    var scanF = isFinite(specFrame.scanFrac) ? clamp(specFrame.scanFrac, 0, 1) : 0;
    var peakNorm = (specFrame.peakFreqHz > 0)
      ? clamp(Math.log(Math.max(fMin, specFrame.peakFreqHz) / fMin) / Math.max(1e-6, logSpan), 0, 1)
      : 0;
    var colRms = 0;
    if (specFrame.activeColMag && specFrame.activeColMag.length) {
      var acSq = 0;
      for (var aci = 0; aci < specFrame.activeColMag.length; aci++) {
        var acv = specFrame.activeColMag[aci];
        acSq += acv * acv;
      }
      colRms = Math.sqrt(acSq / specFrame.activeColMag.length);
    } else {
      colRms = clamp(specFrame.rms || 0, 0, 1);
    }
    var unwindPhase = unwind * TAU * (scanF + 0.5 * peakNorm);
    var phaseShift = Number(state.phaseRad || 0) + Number(opts.phaseOffsetRad || 0) + unwindPhase;
    var freqMul = Math.max(0.25, Number(state.f != null ? state.f : 1)) * (1 + unwind * 0.45 * peakNorm);
    var radialEnv = 1 - unwind * 0.24 + unwind * 0.38 * clamp(colRms * 2.2, 0, 1);

    // Smooth log-spaced partial activation K_float = P^mu in [1, P]
    var kFloat = Math.pow(P, mu);
    var kFull = clamp(Math.floor(kFloat), 1, P);
    var kFrac = kFull < P ? clamp(kFloat - kFull, 0, 1) : 0;
    var activeCount = Math.min(P, kFull + (kFrac > 1e-4 ? 1 : 0));

    var rowMask = new Float32Array(P);
    var activeRows = [];
    var activeWeights = [];
    for (var rk = 0; rk < activeCount; rk++) {
      var rowIdx = ranked[rk];
      var w = (rk < kFull) ? 1.0 : kFrac;
      rowMask[rowIdx] = Math.fround(w);
      activeRows.push(rowIdx);
      activeWeights.push(w);
    }

    var phases = schroederPhases(P);
    var recompI = new Float32Array(bins);
    var recompQ = new Float32Array(bins);
    var sqSum = 0;

    // Precompute readable visual cycle count per partial row (1..maxVisCycles) preserving row frequency order
    var maxVisCycles = Math.min(28, Math.max(8, Math.round(12 * freqMul)));

    for (var i = 0; i < bins; i++) {
      var uT = bins > 1 ? (i / (bins - 1)) : 0;
      var colF = uT * (C - 1);
      var c0 = Math.floor(colF);
      var c1 = Math.min(C - 1, c0 + 1);
      var cf = colF - c0;
      var sumI = 0, sumQ = 0;

      for (var ak = 0; ak < activeRows.length; ak++) {
        var row = activeRows[ak];
        var wRow = activeWeights[ak];
        var rOff = row * C;
        var amp = (plane[rOff + c0] * (1 - cf) + plane[rOff + c1] * cf) * wRow;
        if (amp <= 1e-4) continue;
        var rowFrac = P > 1 ? (row / (P - 1)) : 0;
        var cyc = (specFrame.freqAxis === 'linear')
          ? (1 + rowFrac * (maxVisCycles - 1))
          : (1 + (Math.log(Math.max(fMin, specFrame.freqs ? specFrame.freqs[row] : fMin) / fMin) / Math.max(1e-6, logSpan)) * (maxVisCycles - 1));
        var theta = TAU * cyc * uT + phases[row] + phaseShift;
        sumI += amp * Math.cos(theta);
        sumQ += amp * Math.sin(theta);
      }
      recompI[i] = sumI;
      recompQ[i] = sumQ;
      sqSum += 0.5 * (sumI * sumI + sumQ * sumQ);
    }

    var parsevalRms = Math.sqrt(sqSum / Math.max(1, bins));
    var normGain = parsevalRms > 1e-5 ? (0.62 / parsevalRms) : 0;

    var baseLen = basePoints ? basePoints.length : 0;
    var outPts = new Array(bins);
    for (var bi = 0; bi < bins; bi++) {
      var uB = bins > 1 ? (bi / (bins - 1)) : 0;
      var xLine = (uB * 2 - 1) * R;
      var bp = baseLen > 0 ? basePoints[Math.min(baseLen - 1, Math.round(uB * (baseLen - 1)))] : null;
      var bx = (bp && bp.valid) ? bp.x : xLine;
      var by = (bp && bp.valid) ? bp.y : 0;
      var bz = (bp && bp.valid) ? bp.z : 0;
      var bI = (bp && bp.i !== undefined) ? bp.i : bx;
      var bQ = (bp && bp.q !== undefined) ? bp.q : by;

      // Soft-clamped normalized analytic quadrature of the ItWave partial sum (scaled by STFT radialEnv on 3D unwind)
      var rI = Math.tanh(recompI[bi] * normGain) * R * radialEnv;
      var rQ = Math.tanh(recompQ[bi] * normGain) * R * radialEnv;

      // At λ=1: flat on z=0 (x = line, y = rQ, z = 0). At λ=0: 3D analytic helix (x = rI, y = rQ, z = line)!
      var targetX = lerp(rI, xLine, lambda);
      var targetY = rQ;
      var targetZ = (1 - lambda) * xLine;

      outPts[bi] = {
        x: Math.fround(lerp(bx, targetX, mu)),
        y: Math.fround(lerp(by, targetY, mu)),
        z: lambda >= 1 && mu >= 1 ? 0 : Math.fround(lerp(bz, targetZ, mu)),
        i: Math.fround(lerp(bI, rI, mu)),
        q: Math.fround(lerp(bQ, rQ, mu)),
        valid: true
      };
    }

    return {
      active: true,
      mu: Math.fround(mu),
      lambda: Math.fround(lambda),
      endomorphism: endo,
      activePartials: activeCount,
      totalPartials: P,
      rowMask: rowMask,
      points: outPts,
      parsevalRms: Math.fround(parsevalRms),
      dominantHz: Math.fround(specFrame.peakFreqHz || 0),
      formulaSummary: 'Φ(μ=' + mu.toFixed(2) + ') = cos(πμ/2)·Z_col ⊕ sin(πμ/2)·Σ[1..' + activeCount + '/' + P + ']'
    };
  }

  var Harmony = {
    PRECISION: 'float32',
    engine: {
      TAU: TAU, PI: PI,
      frac: frac, saw: sawCompat, square: square, triangle: triCompat, clamp: clamp, lerp: lerp, cbrt: cbrtFn,
      weierstrass: weierstrass, weierstrassNorm: weierstrassNorm,
      morlet: morlet, morletIm: morletIm, gauss: gauss,
      fourierSquare: fourierSquare, fourierSaw: fourierSaw,
      groverX: groverX, groverY: groverY, blocksX: blocksX, blocksY: blocksY,
      groverMetrics: groverMetrics,
      compile: compile, validate: validate, paramsFor: paramsFor,
      sample: sample, point: point, sampleWindow: sampleWindow,
      shellMetrics: shellMetrics, zoneOf: zoneOf,
      sphereResonance: sphereResonance,
      solveConstantVolumeR: solveConstantVolumeR,
      solveConstantVolumeRIn: solveConstantVolumeRIn,
      solveConstantVolumePairForEta: solveConstantVolumePairForEta,
      gcd: gcd, lcm: lcm, isPrimeInt: isPrimeInt, discreteGroup: discreteGroup,
      clefFactor: clefFactor,
      pseudoMersenneDecomp: pseudoMersenneDecomp,
      lowestCommonStructure: lowestCommonStructure,
      sentinelHysteresisStep: sentinelHysteresisStep,
      sentinelRegister: sentinelRegister,
      vesselCalculus: vesselCalculus,
      vesselPerturbation: vesselPerturbation,
      hypergeometricLockV: hypergeometricLockV,
      multitudeShell: multitudeShell,
      sentinelOctalDecomp: sentinelOctalDecomp,
      cubeLatticeCheck: cubeLatticeCheck,
      modularZoomPhase: modularZoomPhase,
      fmtStateSpaceTime: fmtStateSpaceTime,
      stateSpaceScale: stateSpaceScale,
      parallelVesselBus: parallelVesselBus,
      bitwiseNotNullBridge: bitwiseNotNullBridge,
      tunerReadout: tunerReadout,
      keySignatureLattice: keySignatureLattice,
      snapToKeySignature: snapToKeySignature,
      diatonicModeConjugate: diatonicModeConjugate,
      clockworkCoupling: clockworkCoupling,
      pollardRhoSlice: pollardRhoSlice,
      sliceCalculus2D: sliceCalculus2D,
      cavalieriVolume: cavalieriVolume,
      crossChimeSlice: crossChimeSlice,
      createViscoelasticTank: createViscoelasticTank,
      projectTankToFloorField: projectTankToFloorField,
      SH_BAND_META: SH_BAND_META,
      sphericalHarmonicBasis25: sphericalHarmonicBasis25,
      sphericalHarmonicReal: sphericalHarmonicReal,
      sphericalHarmonicSpectrum: sphericalHarmonicSpectrum,
      shellMultipoleTransfer: shellMultipoleTransfer,
      createSphericalWireframeGraph: createSphericalWireframeGraph,
      conductiveMeshFrame: conductiveMeshFrame,
      foldTrajectoryOnMesh: foldTrajectoryOnMesh,
      coupleMeshToTank: coupleMeshToTank,
      solveThroatLockVR: solveThroatLockVR,
      throatCalculus: throatCalculus,
      bitwaveCompactSaw: bitwaveCompactSaw,
      createWormholeWindchimeGraph: createWormholeWindchimeGraph,
      windchimeStaffPotential: windchimeStaffPotential,
      windchimeHarmonicSeries: windchimeHarmonicSeries,
      windchimeStaffStreamline: windchimeStaffStreamline,
      bitwaveWaveHex: bitwaveWaveHex,
      bitwaveSineHex: bitwaveSineHex,
      bitwaveCosineHex: bitwaveCosineHex,
      bitwaveWavePair: bitwaveWavePair,
      bitwaveOctaveFamily: bitwaveOctaveFamily,
      dyadicScaleState: dyadicScaleState,
      bitwaveMatchState: bitwaveMatchState,
      bitwaveNaturalFoldHex: bitwaveNaturalFoldHex,
      bitwaveSeedLadder: bitwaveSeedLadder,
      bijectiveSeedState: bijectiveSeedState,
      selfSimilarDimensionState: selfSimilarDimensionState,
      mediumTimbreState: mediumTimbreState,
      archimedesSliceState: archimedesSliceState,
      archimedesSliceSpec: archimedesSliceSpec,
      gestaltMonadScore: gestaltMonadScore,
      dimensionalOrderN: dimensionalOrderN,
      cavityCollapseProfile: cavityCollapseProfile,
      fourBitLockInYaw: fourBitLockInYaw,
      kleinMorphFromMode: kleinMorphFromMode,
      kleinV4State: kleinV4State,
      kleinCosineState: kleinCosineState,
      twinOf: twinOf,
      playhead: playhead, readout: readout,
      fourBitOrbit: fourBitOrbit,
      freqToNoteCents: freqToNoteCents,
      hilbertQuadrature: hilbertQuadrature,
      phase4dColor: phase4dColor,
      rotatePhase4D: rotatePhase4D,
      hollowSphereInertiaRatio: hollowSphereInertiaRatio,
      createTrackballRoll: createTrackballRoll,
      stepTrackballRoll: stepTrackballRoll,
      fftMag: fftMag,
      audioDynamics: audioDynamics,
      floorZoomSec: floorZoomSec,
      floorZoomLogFromSec: floorZoomLogFromSec,
      fmtZoomSec: fmtZoomSec,
      floorField: floorField,
      TRIAD_CHANNEL_PROFILES: TRIAD_CHANNEL_PROFILES,
      schroederPhases: schroederPhases,
      channelFreqGrid: channelFreqGrid,
      parsevalColumnRms: parsevalColumnRms,
      crossDimensionalMonad: crossDimensionalMonad,
      pFamilyPhaseState: pFamilyPhaseState,
      effectiveCurveState: effectiveCurveState,
      cavityShellSplit: cavityShellSplit,
      classifyTriadGeometry: classifyTriadGeometry,
      triadGeometryEnvelope: triadGeometryEnvelope,
      buildTriadPacket: buildTriadPacket,
      exportStpgVec: exportStpgVec,
      fourierTuningFork: fourierTuningFork,
      crc16Ccitt: crc16Ccitt,
      encodeItWaveL2Preamble: encodeItWaveL2Preamble,
      decodeItWaveL2Bytes: decodeItWaveL2Bytes,
      decodeItWaveL2Preamble: decodeItWaveL2Preamble,
      cannyOutlinePlane: cannyOutlinePlane,
      itwavePlasmaDemoPlane: itwavePlasmaDemoPlane,
      itwaveShapeDemoPlane: itwaveShapeDemoPlane,
      renderItWaveDemoPcm: renderItWaveDemoPcm,
      itwaveSpectrogramFrame: itwaveSpectrogramFrame,
      itwaveDemoFrame: itwaveDemoFrame,
      itwaveEndomorphismWeights: itwaveEndomorphismWeights,
      applyKleinV4ToPlane: applyKleinV4ToPlane,
      itwaveMorphCurve: itwaveMorphCurve,
      fmtNum: fmtNum, bitInspect: bitInspect,
      ramanujanSeries: ramanujanSeries,
      initSecp: initSecp, secpSeq: secpSeq,
      secpReadout: secpReadout, frobReadout: frobReadout, frobAngles: frobAngles,
      fmtBig: fmtBig, fSci: fSci, bigSci: bigSci
    }
  };

  // Dual export: the browser page keeps window.Harmony; Node's CLI, MCP server,
  // generator and tests require() this exact file (one implementation).
  var root = (typeof window !== 'undefined') ? window
    : (typeof globalThis !== 'undefined' ? globalThis : null);
  if (root) root.Harmony = Harmony;
  if (typeof module !== 'undefined' && module && module.exports) {
    module.exports = Harmony;
  }
})();
