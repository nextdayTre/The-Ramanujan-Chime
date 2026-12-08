/* ===== Harmony.Presets — curated spatial-synth & mathematical patches =====
   Every preset drives the same Float32 Harmony.engine formulas x(t), y(t), z(t).
   Presets can also suggest view hints (e.g. enabling the internal 2D f(x)/x
   slice plane or circular zoom magnifier for Weierstrass / Morlet). */
(function () {
  'use strict';

  var PRESETS = [
    {
      name: 'Great Circle — 90° Quadrature Carrier',
      group: 'Sphere & Carrier',
      formulas: {
        x: 'r*cos(TAU*f*t+phase)',
        y: 'r*sin(TAU*f*t+phase)',
        z: '0'
      },
      params: { r: 1, rIn: 0.45, amp: 1, f: 1, n: 3, m: 2, k: 1, K: 6, a: 0.5, b: 3, phaseDeg: 0 },
      hints: { sliceGrid: true, cutaway: false, magnifier: false, twinMode: 'both' },
      note: 'Cosine + Sine in 90° quadrature: x²+y²=R² traces the exact equatorial slice of the sphere. Compare Antipodal (−P, null flip) vs Conjugate (P̄, collapsing to real 2·cos on X).'
    },
    {
      name: 'Hollow Shell Carrier — 3D Radial Wavetable (R³ − r³)',
      group: 'Sphere & Carrier',
      formulas: {
        x: 'lerp(rIn,r,0.5+0.5*cos(TAU*n*t))*cos(TAU*m*t*3+phase)*sin(PI*t)',
        y: 'lerp(rIn,r,0.5+0.5*cos(TAU*n*t))*cos(PI*t)',
        z: 'lerp(rIn,r,0.5+0.5*cos(TAU*n*t))*sin(TAU*m*t*3+phase)*sin(PI*t)'
      },
      params: { r: 1, rIn: 0.50, amp: 1, f: 1, n: 6, m: 3, k: 1, K: 6, a: 0.5, b: 3, phaseDeg: 0 },
      hints: { sliceGrid: false, cutaway: true, magnifier: false, twinMode: 'antipodal' },
      note: 'A 3D spherical wavetable whose radius breathes sinusoidally between inner cavity r and outer carrier R — living strictly inside the hollow shell V = 4/3·π(R³ − r³).'
    },
    {
      name: 'Weierstrass Fractal — Internal 2D f(x) Slice',
      group: '2D f(x) Slice Inside Sphere',
      formulas: {
        x: 'r*u',
        y: 'r*0.5*weierstrass(2*u, a, b, K)',
        z: '0'
      },
      params: { r: 1, rIn: 0.45, amp: 1, f: 1, n: 3, m: 2, k: 1, K: 8, orderN: 19, a: 0.5, b: 3, phaseDeg: 0 },
      hints: { sliceGrid: true, cutaway: false, magnifier: true, magFocus: 'trough', twinMode: 'off', strobeN: false },
      note: 'W(x) = Σ aᵏ·cos(bᵏπx) plotted on the sphere\'s internal f(x)/x grid! Drag Harmonics K from 0 (pure cosine) to 14 (continuous everywhere, differentiable nowhere) and inspect the Zoom Lens.'
    },
    {
      name: 'Weierstrass Curve y² = x³ + 7 — secp256k1 2D Slice',
      group: '2D f(x) Slice Inside Sphere',
      formulas: {
        x: 'r*0.32*cbrt(pow(3.12*u, 2) - 7)',
        y: 'r*u',
        z: '0'
      },
      params: { r: 1, rIn: 0.52, amp: 1, f: 1, n: 3, m: 2, k: 1, K: 6, orderN: 19, a: 0.5, b: 3, phaseDeg: 0 },
      hints: { sliceGrid: true, cutaway: false, magnifier: false, twinMode: 'conjugate', strobeN: true },
      note: 'Short Weierstrass cubic y² = x³ + 7 (secp256k1\'s real locus) on the 2D slice! Conjugate Twin P̄ = (x, −y) is literal elliptic-curve point negation P + (−P) = O along the vertical chord.'
    },
    {
      name: 'Morlet Wavelet Ψ(x) — 2D Gabor Slice (§4.2)',
      group: '2D f(x) Slice Inside Sphere',
      formulas: {
        x: 'r*u',
        y: 'r*morlet(u*3.5, 6*f, phase, 1)',
        z: '0'
      },
      params: { r: 1, rIn: 0.45, amp: 1, f: 1.5, n: 3, m: 2, k: 1, K: 6, a: 0.5, b: 3, phaseDeg: 0 },
      hints: { sliceGrid: true, cutaway: false, magnifier: true, magFocus: 'playhead', twinMode: 'conjugate' },
      note: 'Real Morlet atom Ψ(x) = cos(ω₀x + φ)·e^(−x²/2) on the 2D f(x) grid. Sweep the Phase slider to watch the sine carrier glide through the stationary Gaussian window.'
    },
    {
      name: 'Analytic Morlet ψ(t) — 3D Conjugate Helix (§4.4)',
      group: '3D Wavelets & Knots',
      formulas: {
        x: 'r*morlet(u*3.2, 6*f, phase, 1)',
        y: 'r*morletIm(u*3.2, 6*f, phase, 1)',
        z: 'r*u'
      },
      params: { r: 1, rIn: 0.45, amp: 1, f: 1.5, n: 3, m: 2, k: 1, K: 6, a: 0.5, b: 3, phaseDeg: 0 },
      hints: { sliceGrid: false, cutaway: true, magnifier: false, twinMode: 'conjugate' },
      note: 'Complex analytic Morlet ψ(t) spiraling along Z. With Conjugate Twin (P̄) active, the counter-rotating helix cancels its imaginary Y part so (ψ + ψ̄)/2 collapses into the real Morlet wave!'
    },
    {
      name: 'Fourier Square Wave — Odd Harmonics K',
      group: '2D f(x) Slice Inside Sphere',
      formulas: {
        x: 'r*u',
        y: 'r*0.78*fourierSquare(PI*f*2*u + phase, K)',
        z: '0'
      },
      params: { r: 1, rIn: 0.45, amp: 1, f: 1, n: 3, m: 2, k: 1, K: 5, a: 0.5, b: 3, phaseDeg: 0 },
      hints: { sliceGrid: true, cutaway: false, magnifier: true, magFocus: 'playhead', twinMode: 'off' },
      note: 'Additive synthesis of odd sine harmonics 1/(2k+1). Slide K from 0 (fundamental sine) up to 14 to sculpt a square wave and zoom into the Gibbs ringing ears.'
    },
    {
      name: 'Ellipse — Sub-Carrier Inside Shell',
      group: 'Sphere & Carrier',
      formulas: {
        x: 'r*0.82*cos(TAU*f*t+phase)',
        y: 'r*0.52*sin(TAU*f*t+phase)',
        z: '0'
      },
      params: { r: 1, rIn: 0.55, amp: 1, f: 1, n: 3, m: 2, k: 1, K: 6, a: 0.5, b: 3, phaseDeg: 0 },
      hints: { sliceGrid: true, cutaway: false, magnifier: false, twinMode: 'both' },
      note: 'Unequal quadrature amplitudes trace an ellipse oscillating between the inner cavity r and outer shell R — watch the zone readout alternate between Shell and Cavity.'
    },
    {
      name: 'Lissajous 3D Harmonic Knot (n : m : k)',
      group: '3D Wavelets & Knots',
      formulas: {
        x: 'r*0.75*sin(TAU*n*t)',
        y: 'r*0.75*sin(TAU*m*t+phase)',
        z: 'r*0.55*cos(TAU*k*t)'
      },
      params: { r: 1, rIn: 0.45, amp: 1, f: 1, n: 3, m: 2, k: 4, K: 6, orderN: 19, a: 0.5, b: 3, phaseDeg: 90 },
      hints: { sliceGrid: false, cutaway: false, magnifier: false, twinMode: 'antipodal', strobeN: false },
      note: 'Integer musical frequency ratios n:m:k weave a closed 3D harmonic knot through the sphere, poking outside R (coral) at simultaneous peaks.'
    },
    {
      name: 'Finite Field Torus Knot — Order N Cavity',
      group: '3D Wavelets & Knots',
      formulas: {
        x: 'rIn*(0.62+0.32*cos(TAU*m*t+phase))*cos(TAU*n*t)',
        y: 'rIn*0.32*sin(TAU*m*t+phase)',
        z: 'rIn*(0.62+0.32*cos(TAU*m*t+phase))*sin(TAU*n*t)'
      },
      params: { r: 1.55, rIn: 0.85, amp: 1, f: 1, n: 3, m: 5, k: 1, K: 6, orderN: 19, a: 0.5, b: 3, phaseDeg: 0 },
      hints: { sliceGrid: false, cutaway: false, magnifier: false, twinMode: 'antipodal', strobeN: true },
      note: 'Modulo wrapping glues a 2D finite field into a 3D Torus nested strictly inside the red N-cavity (|P| < r). Order N Strobe quantizes it into N cyclic generator steps (try prime N=19 vs composite N=12)!'
    },
    {
      name: 'Sawtooth Wrap — Finite Modulo (±1)',
      group: 'Sentinels & Discontinuities',
      formulas: {
        x: 'r*saw(TAU*f*t+phase)',
        y: 'r*saw(TAU*f*t+phase+PI/2)',
        z: '0'
      },
      params: { r: 1, rIn: 0.45, amp: 1, f: 1, n: 3, m: 2, k: 1, K: 6, a: 0.5, b: 3, phaseDeg: 0 },
      hints: { sliceGrid: true, cutaway: false, magnifier: false, twinMode: 'antipodal' },
      note: 'saw() wraps cleanly at ±1 via modulo — a finite phase reset with zero division-by-zero, just like a hardware/VST wavetable accumulator.'
    },
    {
      name: 'TANGENT — The #DIV/0! Sentinel Explosion',
      group: 'Sentinels & Discontinuities',
      formulas: {
        x: 'r*sin(TAU*t)',
        y: 'r*tan(TAU*t)',
        z: '0'
      },
      params: { r: 1, rIn: 0.45, amp: 1, f: 1, n: 3, m: 2, k: 1, K: 6, a: 0.5, b: 3, phaseDeg: 0 },
      hints: { sliceGrid: true, cutaway: false, magnifier: false, twinMode: 'antipodal' },
      note: 'tan() explodes past the sphere toward ±∞ at vertical asymptotes, whereas pure quadrature sphere geometry stays bounded forever.'
    },
    {
      name: 'Four-Bit Orbit — 1000 (8) ↔ 0001 (1) Palindrome & Quadray',
      group: 'Sphere & Carrier',
      formulas: {
        x: 'r*cos(TAU*f*t+phase)',
        y: 'r*sin(TAU*f*t+phase)',
        z: '0'
      },
      params: { r: 1, rIn: 0.45, amp: 1, f: 1, n: 3, m: 2, k: 1, K: 6, orderN: 16, a: 0.5, b: 3, phaseDeg: 0 },
      hints: { sliceGrid: true, cutaway: false, magnifier: false, twinMode: 'both', fourBitOrbit: true },
      note: 'Four-Bit Orbit: 1000 (8) and 0001 (1) binary palindrome duality! In Front f(x) view, 8 and 1 orbit in harmony across the sphere; in Top XZ view, 1111/F (max nibble 15) crowns the center (0000 at bottom) while the 8 ↔ 1 equatorial orbit continues around the inscribed Quadray Tetrahedron.'
    },
    {
      name: 'Custom Formula Patch',
      group: 'Custom',
      formulas: null,
      params: null,
      hints: null,
      note: 'Free modular patch bay — write any x(t), y(t), z(t) expression using u, r, rIn, K, a, b, weierstrass, morlet, fourierSquare, sin, cos, etc.'
    },
    {
      name: 'Supergolden_Oscillation — 8^+32 · T ↔ ψ Self-Similar Breather',
      group: 'State-Space & Modulated Patches',
      formulas: {
        x: 'rIn*(0.62+0.32*cos(TAU*m*t+phase))*cos(TAU*n*t)',
        y: 'rIn*0.32*sin(TAU*m*t+phase)',
        z: 'rIn*(0.62+0.32*cos(TAU*m*t+phase))*sin(TAU*n*t)'
      },
      params: { r: 1.52, rIn: 1.35, amp: 1, f: 1, n: 3, m: 5, k: 1, K: 6, orderN: 19, a: 0.5, b: 3, phaseDeg: 0 },
      stateSpace: { sentinelOctave: 32, floorTimeOct: -32, xiLock: true, floorZoomLog: 0.7295 },
      hints: {
        sliceGrid: false,
        cutaway: false,
        surface: false,
        wireframe: false,
        conductiveMesh: true,
        grid: true,
        axes: false,
        radiusVec: false,
        realTrace: false,
        magnifier: false,
        fourBitOrbit: false,
        resonanceMode: true,
        seedFormula: true,
        strobeN: false,
        twinMode: 'antipodal'
      },
      mod: {
        clockMode: 'playT',
        routes: [
          { src: 'tap_bitwave', dst: 'r',   op: 'linear', depth: 1.0, enabled: true },
          { src: 'tap_bitwave', dst: 'n',   op: 'linear', depth: 1.0, enabled: true },
          { src: 'tap_eta2',    dst: 'rIn', op: 'linear', depth: 1.0, enabled: true },
          { src: 'tap_detune',  dst: 'm',   op: 'linear', depth: 1.0, enabled: true }
        ]
      },
      note: 'Supergolden_Oscillation: 8^+32 Observer-Locked (Ξ = 1.00×, T = 466ps) Conductive Mesh torus breather. BitWave Reg drives Outer R & Ratio n while the Lock-V Jacobian (η²) feeds Cavity r and Tuner Δ¢ steers Ratio m — sweeping the maximized cavity right onto Supergolden ψ (1 − η³ = η, α ≈ 1.4656) at every apex!'
    },
    {
      name: 'ItWave Slice — 3D Collapse λ ↔ Plasma-Orb Morph μ',
      group: 'State-Space & Modulated Patches',
      formulas: {
        x: 'r*morlet(u*3.2, 6*f, phase, 1)',
        y: 'r*morletIm(u*3.2, 6*f, phase, 1)',
        z: 'r*u'
      },
      params: { r: 1.15, rIn: 0.45, amp: 1, f: 1.5, n: 3, m: 2, k: 1, K: 6, orderN: 19, a: 0.5, b: 3, phaseDeg: 0, collapseLambda: 1.0, attractKappa: 0.0, itwaveMorph: 1.0 },
      itwave: {
        enabled: true,
        profile: 'physical-archive',
        axis: 'auto',
        slotDur: 0.25,
        frameMode: 'paged',
        sourceMode: 'stft',
        outline: true,
        palette: 'demod',
        aspect: 'disc',
        floorWt: false,
        floorMode: 'spectrogram',
        floorScopeView: 'itwave',
        tab: 'scopes'
      },
      hints: {
        sliceGrid: true,
        cutaway: true,
        surface: true,
        wireframe: true,
        conductiveMesh: false,
        grid: true,
        axes: true,
        radiusVec: false,
        realTrace: true,
        magnifier: false,
        fourBitOrbit: false,
        resonanceMode: false,
        seedFormula: true,
        strobeN: false,
        twinMode: 'off'
      },
      note: 'ItWave Slice Endomorphism (Plasma-Orb): Opens at λ = 1, μ = 1 with the live Cross-Dimensional Harmonic Monad S_d(N) = A_d(cos θ, sin θ) ribbon and Plasma-Orb animation on the z = 0 slice while 1 · Scopes shows the live Fourier sine/cosine synthesis. Drag ItWave Morph μ (1 → 0) for exact quadrature endomorphism cos²(πμ/2) + sin²(πμ/2) = 1 into the collapsed 2D waveform, toggle Twin + Phase φ for continuous Klein V₄ inside the 2D spectrogram, or pull Collapse λ (1 → 0) to lift active partials into 3D!'
    },
    {
      name: 'Seed ↔ Barrel Unfolding — N(d) = 4^d (whatgoinon)',
      group: 'Rosetta Demos (Two-Way & 4^d)',
      formulas: {
        x: 'rIn*(0.62+0.32*cos(TAU*m*t+phase))*cos(TAU*n*t)',
        y: 'rIn*0.32*sin(TAU*m*t+phase)',
        z: 'rIn*(0.62+0.32*cos(TAU*m*t+phase))*sin(TAU*n*t)'
      },
      params: { r: 2.05, rIn: 0.85, amp: 1, f: 1, n: 3, m: 5, k: 2, K: 6, orderN: 34, a: 0.5, b: 3, phaseDeg: 0, collapseLambda: 0.50, attractKappa: 0.50 },
      pde: {
        foldCoupling: -0.35,
        conductiveModeBlend: 0.25,
        conductiveViscosity: 0.026,
        conductiveCoupling: 0.09
      },
      hints: {
        sliceGrid: true,
        cutaway: false,
        surface: false,
        wireframe: false,
        conductiveMesh: true,
        grid: true,
        axes: false,
        radiusVec: false,
        realTrace: false,
        magnifier: false,
        fourBitOrbit: false,
        resonanceMode: false,
        seedFormula: true,
        strobeN: true,
        twinMode: 'both'
      },
      mod: {
        clockMode: 'playT',
        lfos: [
          { id: 'lfo1', wave: 'sine', ratio: 0.5, clef: 0, phaseOff: 0 },
          { id: 'lfo2', wave: 'tri',  ratio: 0.5, clef: 0, phaseOff: 0.25 },
          { id: 'lfo3', wave: 'saw',  ratio: 2,   clef: 0, phaseOff: 0 }
        ],
        routes: [
          { src: 'lfo1', dst: 'collapseLambda', op: 'linear', depth: -1.0, enabled: true },
          { src: 'lfo1', dst: 'orderN',         op: 'dim4d',  depth:  1.0, enabled: true },
          { src: 'lfo1', dst: 'attractKappa',   op: 'linear', depth: -0.95, enabled: true },
          { src: 'lfo2', dst: 'phaseDeg',       op: 'linear', depth:  0.50, enabled: true },
          { src: 'lfo2', dst: 'foldCoupling',   op: 'linear', depth: -0.55, enabled: true }
        ]
      },
      note: 'Rosetta Demo 1 (Seed ↔ Barrel Unfolding): Couples Collapse dimension d = 3 − 2λ directly to holographic resolution N(d) = 4^d (4¹ spine → 4² hex slice → 4³ = 64 R₆₄ cylindrical barrel) while two-way Nodal Fold χ gently sculpts the Conductive Laplacian Mesh around the blooming lattice.'
    },
    {
      name: 'DNA Supercoil & Nodal Fold — Klein Cos ↔ χ',
      group: 'Rosetta Demos (Two-Way & 4^d)',
      formulas: {
        x: 'r*0.85*cos(TAU*f*t+phase)',
        y: 'r*0.85*sin(TAU*f*t+phase)',
        z: 'rIn*sin(TAU*2*f*t)'
      },
      params: { r: 1.25, rIn: 0.48, amp: 1, f: 1.5, n: 3, m: 2, k: 1, K: 6, orderN: 19, a: 0.5, b: 3, phaseDeg: 0, collapseLambda: 0.45 },
      pde: {
        foldCoupling: 0.0,
        conductiveModeBlend: 0.15,
        conductiveViscosity: 0.024,
        conductiveCoupling: 0.11,
        kleinMorph: 3.0,
        kleinCosMorph: 1.5
      },
      hints: {
        sliceGrid: true,
        cutaway: false,
        surface: false,
        wireframe: false,
        conductiveMesh: true,
        grid: true,
        axes: false,
        radiusVec: false,
        realTrace: false,
        magnifier: false,
        fourBitOrbit: false,
        resonanceMode: true,
        seedFormula: true,
        strobeN: true,
        twinMode: 'both'
      },
      mod: {
        clockMode: 'playT',
        lfos: [
          { id: 'lfo1', wave: 'sine', ratio: 1,   clef: 0, phaseOff: 0 },
          { id: 'lfo2', wave: 'tri',  ratio: 0.5, clef: 0, phaseOff: 0 },
          { id: 'lfo3', wave: 'saw',  ratio: 1,   clef: 0, phaseOff: 0 }
        ],
        routes: [
          { src: 'lfo1', dst: 'r',             op: 'linear', depth: 0.30, enabled: true },
          { src: 'lfo2', dst: 'rIn',           op: 'linear', depth: 0.35, enabled: true },
          { src: 'lfo3', dst: 'collapseLambda',op: 'linear', depth: 0.80, enabled: true },
          { src: 'lfo1', dst: 'kleinCosMorph', op: 'cos',    depth: 1.00, enabled: true },
          { src: 'lfo2', dst: 'foldCoupling',  op: 'linear', depth: 0.85, enabled: true }
        ]
      },
      note: 'Rosetta Demo 2 (DNA Supercoil & Nodal Fold): Breathing hollow cavity + two-clef Klein Cos double-helix threading the pinched Conductive Laplacian Mesh. LFO 2 sweeps bipolar Fold χ across 0 (Subtractive Nodal-Valley Folding ↔ Additive Crest Locking) while the unwarped ghost orbit reveals the exact displacement vector.'
    },
    {
      name: 'Unified PDE Anneal — Mesh ⇄ Eikonal Tank ⇄ Slice',
      group: 'Rosetta Demos (Two-Way & 4^d)',
      formulas: {
        x: 'r*morlet(u*3.2, 6*f, phase, 1)',
        y: 'r*morletIm(u*3.2, 6*f, phase, 1)',
        z: 'r*u'
      },
      params: { r: 1.18, rIn: 0.48, amp: 1, f: 1.5, n: 3, m: 2, k: 1, K: 6, orderN: 19, a: 0.5, b: 3, phaseDeg: 0 },
      pde: {
        foldCoupling: 0.0,
        conductiveModeBlend: 0.45,
        conductiveBoundaryBlend: 0.35,
        conductiveViscosity: 0.028,
        conductiveCoupling: 0.10,
        meshExcite: 0.0,
        floorWt: true,
        floorMode: 'tank',
        tankRefractMix: 0.85,
        tankBoundaryBlend: 0.25,
        tankExcite: 0.0,
        archSpec: true,
        archDiffMorph: 0.0
      },
      hints: {
        sliceGrid: true,
        cutaway: true,
        surface: false,
        wireframe: false,
        conductiveMesh: true,
        grid: true,
        axes: false,
        radiusVec: false,
        realTrace: true,
        magnifier: false,
        fourBitOrbit: false,
        resonanceMode: true,
        seedFormula: true,
        strobeN: true,
        twinMode: 'conjugate'
      },
      mod: {
        clockMode: 'playT',
        lfos: [
          { id: 'lfo1', wave: 'sine', ratio: 1,   clef: 0, phaseOff: 0 },
          { id: 'lfo2', wave: 'tri',  ratio: 1,   clef: 0, phaseOff: 0 },
          { id: 'lfo3', wave: 'sine', ratio: 2,   clef: 0, phaseOff: 0 }
        ],
        routes: [
          { src: 'lfo1',           dst: 'foldCoupling',        op: 'linear', depth: 0.85, enabled: true },
          { src: 'lfo2',           dst: 'conductiveModeBlend', op: 'linear', depth: 0.90, enabled: true },
          { src: 'lfo3',           dst: 'meshExcite',          op: 'gate8',  depth: 0.70, enabled: true },
          { src: 'tap_meshEnergy', dst: 'tankExcite',          op: 'linear', depth: 0.70, enabled: true },
          { src: 'tap_domModeL',   dst: 'archDiffMorph',       op: 'linear', depth: 1.00, enabled: true }
        ]
      },
      note: 'Rosetta Demo 3 (Unified PDE Anneal — Zero Manual Clicks): Full two-way 3D Conductive Mesh ⇄ 2D Viscoelastic Eikonal Tank ⇄ Archimedes Differential Slice feedback loop. LFOs sweep Fold χ and Wave↔Heat annealing, Gate == 0x8 bows Mesh Excite, Mesh uᵀLu drives 2D Tank ripples, and dominant spherical-harmonic mode ℓ steers Archimedes Null↔Sum interferometry.'
    }
  ];

  var Presets = { list: PRESETS };

  // Dual export: the browser page keeps window.Harmony.Presets; Node's CLI, MCP
  // server, generator and tests require() this exact file (one implementation).
  var root = (typeof window !== 'undefined') ? window
    : (typeof globalThis !== 'undefined' ? globalThis : null);
  if (root) {
    root.Harmony = root.Harmony || {};
    root.Harmony.Presets = Presets;
  }
  if (typeof module !== 'undefined' && module && module.exports) {
    module.exports = Presets;
  }
})();
