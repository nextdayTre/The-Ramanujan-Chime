/* ===== Harmony.App — Declarative State, Studio Dock & Render Orchestrator =====
   Connects the single Float32 math core (Harmony.engine) to the Hero 3D Hollow
   Sphere, Circular Zoom Magnifier, 2D Slice Scopes, Harmonics/Ramanujan Analyzer,
   Frobenius Phasors, and IEEE-754 Bit Lab — with zero page scroll and URL patch sharing. */
(function () {
  'use strict';

  if (!window.THREE) {
    document.body.innerHTML = '<div style="padding:40px;color:#ff6b6b;font-family:monospace">vendor/three.min.js failed to load — keep the vendor/ folder next to index.html.</div>';
    return;
  }

  var Engine = Harmony.engine,
      Presets = Harmony.Presets,
      Scene3D = Harmony.Scene3D,
      Magnifier2D = Harmony.Magnifier2D,
      Lissajous2D = Harmony.Lissajous2D,
      TimeSeries = Harmony.TimeSeries,
      Harmonics2D = Harmony.Harmonics2D,
      Frobenius = Harmony.Frobenius,
      BitWaveFeed = Harmony.BitWaveFeed,
      FloorView = Harmony.FloorView,
      ModMatrix = Harmony.ModMatrix,
      ChimeRack = Harmony.ChimeRack,
      GroverLens = Harmony.GroverLens,
      SeedFormula = Harmony.SeedFormula,
      AgentCore = Harmony.AgentCore;   // js/agent-core.js — the ONE shared agent layer

  var SAMPLES = 3200;
  var PLAY_SPEED = 0.11;

  // ---- Single Application State ----
  var state = {
    r: 1.0,
    rIn: 0.45,
    amp: 1.0,
    f: 1.0,
    n: 3,
    m: 2,
    k: 1,
    K: 6,
    orderN: 19,
    a: 0.5,
    b: 3,
    phaseRad: 0,
    phase4dDeg: 0,         // Unitary 4D Hilbert Phase Rotation β ∈ [-180°, +180°] (Serum-2 frame inversion)
    frobK: 4,
    frobP: 2,
    frobN: 1,
    curveMode: 'secp',
    secp: null,
    twinMode: 'both',      // 'off' | 'antipodal' | 'conjugate' | 'both'
    kleinMorph: 3,         // Continuous Klein V4 dial ∈ [0, 3] (0=Off, 1=−P, 2=P̄, 3=V4 Both) — LFO routable!
    kleinCosMorph: 0,      // Klein_State mod Cosine (+¼T quadrature clef) ∈ [0, 3] — LFO routable!
    bitSource: 'auto',     // 'auto' | 'main' | 'ramanujan'
    activeTab: 'scopes',   // 'scopes' | 'harmonics' | 'frobenius' | 'bits' | 'agent'
    presetIndex: 12,       // current patch preset index (contract §5 preset.index)
    activeSlot: 'A',       // 'A' | 'B' | 'C' VST sphere slot
    ghostSlot: '',
    ghostPoints: [],
    ghostRev: 0,
    magZoom: 16,
    magFocus: 'trough',    // 'playhead' | 'origin' | 'trough'
    lockVolume: false,     // §2.1 Constant-Volume Time-Stretch Lock: R(r) = (r^3 + R0^3)^(1/3)
    lockedR0: 0.96868,     // Reference solid radius R0 = (R^3 - rIn^3)^(1/3)
    stretchMode: 'off',    // 'off' | 'pitchLock' | 'tape' | 'jacobian' (§2.2 / §2.3)
    sentinelOctave: 0,     // Unseen Sentinel Outer Sphere register σ ∈ [-24, +64] (R_sent = R · 2^σ)
    sentinelAuto: false,   // Schmitt-trigger Clef-change hysteresis on R drags
    clefRoundM: 0,         // Movable C-Clef Round octave for Ratio m (m_eff = m · 2^clefRoundM)
    lcsReduce: false,      // Lowest-Common-Structure Period-1 gcd reduction for active (n, m, k)
    tunerMode: 'ratio',    // Stage 2 hairline vessel tuner mode: 'ratio' (V^(2) alpha) | 'note' (chromatic + Sentinel σ)
    helicalTurbine: false, // Stage 3 optional rotating Helical Turbine & 1x/2x Pollard-rho lock detector on Auto z(t)
    collapseLambda: 0,     // Stage 5A (§5.6) 3D hollow vessel -> 2D BitWave spline collapse λ ∈ [0, 1]
    attractKappa: 0,       // Stage 5A (§5.6) Resonant Attraction κ ∈ [0, 1] (BitWave <-> Shell carrier)
    itwaveMorph: 0,        // Goal 2: Fourier Re-Composition Morph μ ∈ [0, 1] (2D Sine/Cosine <-> ItWave Spectrogram)
    itwaveProfile: 'physical-archive', // Default Vinyl/WAV (200Hz-12kHz linear, max Gabor clarity)
    itwaveAxis: 'auto',    // 'auto' | 'linear' | 'log'
    itwaveSlotDur: 0.25,   // Seconds per video/image slot window T_slot (120 BPM 1/2-beat Plasma-Orb default)
    itwaveFrameMode: 'paged', // 'paged' (slot-locked video) | 'rolling' (live scrolling STFT)
    itwaveSourceMode: 'stft', // 'stft' (genuine PCM->STFT round-trip) | 'model' (pre-synthesis source)
    itwaveOutline: true,   // Canny/Sobel sparse outline conditioning (+10 to +16 dB edge SNR, Prop. 2)
    itwavePalette: 'demod',   // 'demod' (neon green) | 'event' (cyan/orange Δ) | 'spectrum' (MiniMeters) | 'color' (Model RGB)
    itwaveAspect: 'disc',     // 'disc' (full collapsed circle + quadrature wire lattice) | 'square' (inscribed square)
    itwaveAutoL2: true,    // Auto-apply CRC16-verified Slot-0 L2 preamble on imported WAV/MP3
    bowCrystallize: false, // Stage 5A (§5.7) live 4-Bit Violin Bow -> BitWave hex crystallizer
    archimedesAuto: true,  // §3.3 Archimedes axial slice auto-sweep vs manual z scrubber
    archimedesZNorm: 0,    // Manual axial slice z / R in [-1, 1]
    archSpecMode: 'null',  // Differential spectrogram mode on Archimedes slice: 'null' | 'sum' | 'mod'
    archDiffMorph: null,   // Continuous Archimedes interferometry morph [-1=Null .. 0=Mod .. +1=Sum] (null = discrete mode)
    floorMode: 'wavetable',// §10 'wavetable' (GitWave 3D) | 'spectrogram' (MiniMeters 3D) | 'tank' (Stage 5B Eikonal Tank)
    tankBoundary: 'osmosis',// Stage 5B 'osmosis' | 'wavefold'
    tankBoundaryBlend: 0.0, // Stage 5B continuous Osmosis (0) <-> Wavefold (1) blend (LFO routable)
    tankRefractive: true,   // Stage 5B c_in / c_out = alpha = R/r refraction across cavity ring
    tankRefractMix: 1.0,    // Stage 5B continuous refractive contrast [0..1] (LFO routable)
    tankExcite: 0.0,        // Stage 5B trajectory-guided automated Tank ripple excitation [-1..+1] (LFO routable)
    fluidRoll: 0.0,         // Stage 5K Fluid-Driven Trackball Roll coupling [0..1] (Eikonal Tank slope <-> Rolling Hollow Sphere)
    conductiveMode: 'wave', // Stage 5C 'wave' | 'diffusion'
    conductiveModeBlend: 0.0, // Stage 5C continuous Wave (0) <-> Heat Diffusion (1) blend (LFO routable)
    conductiveBoundary: 'osmosis', // Stage 5C 'osmosis' | 'wavefold'
    conductiveBoundaryBlend: 0.0,  // Stage 5C continuous Osmosis (0) <-> Wavefold (1) blend (LFO routable)
    conductiveHold: false,  // Stage 5C false = Live PDE ring (even when playhead paused) | true = Hold/Sculpt static tension
    conductiveHoldGate: 0.0,// Stage 5C continuous Hold Gate [0..1] (>=0.5 holds tension; LFO routable)
    conductiveViscosity: 0.028, // Stage 5C PDE damping γ ∈ [0.002, 0.16]
    conductiveCoupling: 0.09,   // Stage 5C Inner↔Outer radial strut conductance g ∈ [0, 0.18]
    foldCoupling: 0.0,          // Stage 5C-II Bipolar Two-Way Mesh ↔ Trace Folding χ ∈ [-1, +1]
    meshExcite: 0.0,            // Stage 5C-II Trajectory-guided automated 3D Mesh Excite [-1..+1] (LFO routable)
    floorDepth: 0.68,      // §10 3D floor height/amplitude
    floorSmooth: 0.52,     // §10 smoothing (wavetable) or 3D dispersion spread (spectrogram)
    floorSize: 0.94,       // §10 floor footprint proportion inside outer sphere R
    floorBpm: 120,         // §10 tempo (BPM) governing BPM beat snaps
    floorBeats: 4,         // §10 default beat snap (1 Bar = 4 beats)
    floorZoomLog: 0.7295,  // §10.5 continuous logarithmic RX Time Zoom [0..1] <-> [16ms..12s] (routable in Mod & Logic)
    floorTimeOct: 0,       // §5.11 dyadic Floor Time-Zoom octave shift ζ ∈ [-64, +24] (T = T_fine · 2^ζ)
    xiLock: false,         // §5.11 Observer Lock: σ + log₂T = 0 (Ξ = 2^σ·T = 1.00× across all 64 Sentinel octaves)
    floorScopeView: 'eq',  // §10.5 'eq' (MiniMeters EQ / Active Slice) | 'pcm' (RX 11 PCM Needle Groove)
    formulas: {
      x: 'r*cos(TAU*f*t+phase)',
      y: 'r*sin(TAU*f*t+phase)',
      z: '0'
    },
    toggles: {
      cutaway: false,
      sliceGrid: true,
      surface: true,
      wireframe: true,
      grid: true,
      axes: true,
      radiusVec: true,
      realTrace: true,
      archSpec: false,
      autoRotate: true,
      animate: true,
      trace: true,
      strobeN: false,
      fourBitOrbit: true,
      quadrayTetra: true,
      resonanceMode: true,
      floorWt: false,
      itwaveSlice: false,
      conductiveMesh: false,
      harmorVoid: false,
      seedFormula: false,
      magnifier: false,
      ghostRef: false,
      refWaves: false,
      syzygy: true
    },
    maxAbs: 1,
    playT: 0,
    points: [],
    curveValid: true,
    note: ''
  };

  var STATIC_MODE = /[?&]static(?:=1)?(?:&|$)/.test(location.search);
  var IS_POPOUT = /[?&]popout=1(?:&|$)/.test(location.search);
  var START_THEATRE = IS_POPOUT || /[?&]theatre=1(?:&|$)/.test(location.search);
  if (STATIC_MODE) {
    state.toggles.animate = false;
    state.toggles.autoRotate = false;
  }
  state.staticMode = STATIC_MODE;

  var dirty = 0;
  var lastRendered = -1;
  var lastEffectiveSig = '';
  var effectivePoints = [];
  var slots = null;
  var isRestoringSlot = false;
  var copyArmed = false;
  var popoutWin = null;
  var hasOpenerSync = false;
  var isApplyingRemoteSync = false;

  function bumpAnimated() {
    dirty++;
    if (slots && !isRestoringSlot && slots[state.activeSlot]) {
      slots[state.activeSlot] = captureSnapshot();
      syncSlotTooltips();
    }
  }

  function bump() {
    bumpAnimated();
    if (!suppressAgentPublish) publishAgent();
    if (!isApplyingRemoteSync && typeof sendPopoutSync === 'function') sendPopoutSync(true);
  }
  function $(id) { return document.getElementById(id); }

  // =====================================================================
  // AGENT LAYER (additive) — contract §4/§5/§6
  // The page parses the deeplink on mount, projects its state into the hidden
  // `<pre id="ramanujan-sphere-state">` node, publishes to bridge listeners on
  // structural changes, and keeps the URL in sync (debounced replaceState).
  // Animation ticks only refresh the hidden node + body[data-agent-clock].
  // =====================================================================
  var agentListeners = [];
  var appReady = false;
  var readyQueue = [];
  var suppressAgentPublish = false;
  var agentUrlTimer = null;
  var agentFrameSig = '';
  var agentFrameJson = '';
  var AGENT_VERSION = '1.0.0';

  function hasOwn(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }

  function pageBase() {
    try {
      if (location.origin && location.origin !== 'null') {
        return location.origin + location.pathname;
      }
    } catch (e) { /* ignore */ }
    return String(location.href).split('#')[0].split('?')[0];
  }

  function presetIndexNow() {
    var n = (typeof state.presetIndex === 'number') ? state.presetIndex
      : parseInt(presetSelect && presetSelect.value, 10);
    return (n == null || isNaN(n)) ? 12 : n;
  }

  function presetNameNow() {
    var p = Presets.list[presetIndexNow()];
    return p ? p.name : '';
  }

  function agentStaticMode() { return !!(STATIC_MODE || state.staticMode); }

  function agentOpts() {
    var o = {
      presetIndex: presetIndexNow(),
      presetName: presetNameNow(),
      base: pageBase(),
      ready: true,
      staticMode: agentStaticMode(),
      slot: state.activeSlot,
      version: (AgentCore && AgentCore.TOOLSET_VERSION) || AGENT_VERSION
    };
    // Hand the page's own float32 sample buffer to the projection so `derived`
    // matches the visible panels exactly; fall back to the core's deterministic
    // resample when the frame loop has not caught up with a just-applied patch.
    if (dirty === lastRendered && state.points && state.points.length) o.points = state.points;
    return o;
  }

  function buildUiState() {
    if (!AgentCore || typeof AgentCore.projectUiState !== 'function') return null;
    try { return AgentCore.projectUiState(state, agentOpts()); } catch (e) { return null; }
  }

  function deeplinkNow() {
    if (AgentCore && typeof AgentCore.deeplinkForState === 'function') {
      try {
        var d = AgentCore.deeplinkForState(state, agentOpts());
        if (d && typeof d.url === 'string') return d.url;
      } catch (e) { /* ignore — fall through to plain base */ }
    }
    return pageBase();
  }

  function notifyAgentListeners(ui) {
    var list = agentListeners.slice();
    for (var i = 0; i < list.length; i++) {
      try { list[i](ui); } catch (e) { /* isolate throwing subscribers */ }
    }
  }

  function publishAgent() {
    if (!AgentCore || typeof AgentCore.projectUiState !== 'function') return;
    var ui = buildUiState();
    if (!ui) return;
    var json = JSON.stringify(ui);
    var el = $('ramanujan-sphere-state');
    if (el) el.textContent = json;
    scheduleAgentUrlSync();
    notifyAgentListeners(ui);
  }

  function scheduleAgentUrlSync() {
    // Legacy Share-Link mode keeps its #patch= hash and disables URL sync.
    if (location.hash && location.hash.indexOf('#patch=') === 0) return;
    if (agentUrlTimer) clearTimeout(agentUrlTimer);
    agentUrlTimer = setTimeout(function () {
      agentUrlTimer = null;
      if (location.hash && location.hash.indexOf('#patch=') === 0) return;
      var url = deeplinkNow();
      if (!url) return;
      try {
        if (location.href !== url) history.replaceState(null, '', url);
      } catch (e) { /* file:// / sandboxed history — best effort only */ }
    }, 300);
  }

  // Per-frame refresh: clock attribute every frame; hidden JSON only when the
  // projected signature changes (static mode ⇒ no churn, animate ⇒ playT moves).
  function refreshAgentFrame() {
    if (!AgentCore || typeof AgentCore.projectUiState !== 'function') return;
    var clock = (state.playT || 0).toFixed(4);
    if (document.body && document.body.getAttribute('data-agent-clock') !== clock) {
      document.body.setAttribute('data-agent-clock', clock);
    }
    var el = $('ramanujan-sphere-state');
    var sig = dirty + '|' + lastRendered + '|' + clock + '|' + state.activeTab + '|' +
      state.activeSlot + '|' + (agentStaticMode() ? 1 : 0);
    if (sig !== agentFrameSig) {
      agentFrameSig = sig;
      var ui = buildUiState();
      agentFrameJson = ui ? JSON.stringify(ui) : '';
    }
    // Always touch the node so it is "refreshed on render frames" even when stable.
    if (el && el.textContent !== agentFrameJson) el.textContent = agentFrameJson;
  }

  function agentSubscribe(fn) {
    if (typeof fn !== 'function') return function () {};
    agentListeners.push(fn);
    var off = false;
    return function () {
      if (off) return;
      off = true;
      var i = agentListeners.indexOf(fn);
      if (i >= 0) agentListeners.splice(i, 1);
    };
  }

  function agentFailure(code, message, hint) {
    var err = { code: code, message: message };
    if (hint) err.hint = hint;
    return { ok: false, error: err, state: buildUiState() };
  }

  function setBitSourceUI(src) {
    state.bitSource = src;
    document.querySelectorAll('.bit-src-btn[data-bitsrc]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-bitsrc') === src);
    });
    _bitCache = { x: '', y: '', z: '' };
    updateBitInspector();
  }

  // Re-base the live state onto a preset exactly like a deeplink mount does:
  // preset first (its formulas/params/hints/toggles), then any explicit overrides.
  // Transport (animate/autoRotate) is preserved unless a patch sets it explicitly.
  function applyPresetRebase(idx) {
    var n = Number(idx);
    state.presetIndex = n;
    presetSelect.value = String(n);
    applyPreset(n); // legacy DOM + data-default + note + formula drawer behaviour
    var d = (AgentCore && typeof AgentCore.resolveState === 'function') ? AgentCore.resolveState({ preset: n }) : null;
    if (!d) return;
    if (d.formulas) {
      ['x', 'y', 'z'].forEach(function (axis) {
        if (d.formulas[axis] == null) return;
        state.formulas[axis] = String(d.formulas[axis]);
        var inp = $('formula' + axis.toUpperCase());
        if (inp) { inp.value = state.formulas[axis]; inp.classList.remove('invalid'); }
        var err = $('err' + axis.toUpperCase());
        if (err) err.textContent = '';
      });
    }
    ['r', 'rIn', 'amp', 'f', 'K', 'orderN', 'a', 'b', 'n', 'm', 'k'].forEach(function (k) {
      if (typeof d[k] === 'number') state[k] = d[k];
    });
    if (typeof d.phaseDeg === 'number') setPhaseFromDeg(d.phaseDeg);
    if (d.toggles) {
      for (var tk in d.toggles) {
        if (!hasOwn(d.toggles, tk)) continue;
        if (tk === 'animate' || tk === 'autoRotate') continue; // transport is explicit-only
        state.toggles[tk] = !!d.toggles[tk];
      }
    }
    if (d.twinMode) {
      state.twinMode = d.twinMode;
      state.toggles.syzygy = d.twinMode !== 'off';
    }
    if (d.bitSource) state.bitSource = d.bitSource;
    if (typeof d.magZoom === 'number') state.magZoom = d.magZoom;
    if (d.magFocus) state.magFocus = d.magFocus;
    syncParamUI();
    syncHudToggles();
    syncMagChips();
    if (slots && state.activeSlot && !isRestoringSlot) {
      slots[state.activeSlot] = captureSnapshot();
    }
    if (ChimeRack && ChimeRack.refresh) ChimeRack.refresh();
    bump();
  }

  // Apply an AgentCore.validatePatch()-normalized patch to the live UI.
  function applyNormalizedPatch(np) {
    if (!np || typeof np !== 'object') return;
    var needsParamSync = false, needsHudSync = false, needsMagSync = false, phaseDeg = null;

    // Precedence: preset first (re-bases formulas/params/hints/toggles), then overrides.
    if (np.preset != null) {
      applyPresetRebase(np.preset);
    }
    if (np.tab != null) setActiveTab(np.tab);
    if (np.slot != null && np.slot !== state.activeSlot) selectSlot(np.slot);

    if (np.staticMode != null) {
      state.staticMode = !!np.staticMode;
      state.toggles.animate = !np.staticMode;
      state.toggles.autoRotate = !np.staticMode;
      needsHudSync = true;
    }
    if (np.animate != null) { state.toggles.animate = !!np.animate; needsHudSync = true; }
    if (np.autoRotate != null) { state.toggles.autoRotate = !!np.autoRotate; needsHudSync = true; }
    if (np.playT != null) {
      state.playT = Engine.clamp(Number(np.playT), 0, 1);
      // A deeplink `pt` implies a frozen frame unless `anim` explicitly overrides.
      if (np.animate == null) { state.toggles.animate = false; needsHudSync = true; }
    }
    if (np.twinMode != null) setTwinMode(np.twinMode);
    if (np.bitSource != null) setBitSourceUI(np.bitSource);
    if (np.magZoom != null) { state.magZoom = Number(np.magZoom); needsMagSync = true; }
    if (np.magFocus != null) { state.magFocus = np.magFocus; needsMagSync = true; }

    if (np.formulas) {
      ['x', 'y', 'z'].forEach(function (axis) {
        if (np.formulas[axis] == null) return;
        var expr = String(np.formulas[axis]);
        state.formulas[axis] = expr;
        var inp = $('formula' + axis.toUpperCase());
        if (inp) { inp.value = expr; inp.classList.remove('invalid'); }
        var err = $('err' + axis.toUpperCase());
        if (err) err.textContent = '';
      });
    }

    if (np.inputs) {
      for (var key in np.inputs) {
        if (!hasOwn(np.inputs, key)) continue;
        if (key === 'phaseDeg') { phaseDeg = Number(np.inputs[key]); continue; }
        if (['r', 'rIn', 'amp', 'f', 'K', 'orderN', 'a', 'b', 'n', 'm', 'k'].indexOf(key) >= 0) {
          state[key] = Number(np.inputs[key]);
          needsParamSync = true;
        }
      }
    }

    if (np.toggles) {
      for (var tk in np.toggles) {
        if (!hasOwn(np.toggles, tk)) continue;
        state.toggles[tk] = !!np.toggles[tk];
      }
      needsHudSync = true;
    }

    if (needsParamSync) syncParamUI();
    if (phaseDeg != null) setPhaseFromDeg(phaseDeg);
    if (ModMatrix && typeof ModMatrix.captureBase === 'function') ModMatrix.captureBase(state);
    if (needsHudSync) syncHudToggles();
    if (needsMagSync) syncMagChips();
    bump();
  }

  function applyAgentPatch(patch) {
    try {
      if (!AgentCore || typeof AgentCore.validatePatch !== 'function' ||
          typeof AgentCore.changedKeys !== 'function') {
        return agentFailure('E_INTERNAL', 'agent core (js/agent-core.js) is not loaded');
      }
      if (patch === undefined || patch === null) patch = {};
      if (typeof patch !== 'object' || Object.prototype.toString.call(patch) === '[object Array]') {
        return agentFailure('E_BAD_ARGS', 'patch must be a plain object',
          'e.g. window.ramanujanSphere.setState({ tab: "harmonics" })');
      }
      var v = AgentCore.validatePatch(patch);
      if (!v || v.ok !== true) {
        return {
          ok: false,
          error: (v && v.error) ? v.error : { code: 'E_BAD_ARGS', message: 'invalid patch' },
          state: buildUiState()
        };
      }
      var np = v.patch || {};
      var changed = [];
      try { changed = AgentCore.changedKeys(state, presetIndexNow(), np) || []; }
      catch (e) { changed = ['?']; }
      // True no-op: apply nothing, bump nothing, publish no change event.
      if (changed.length === 0) {
        return { ok: true, state: buildUiState(), warnings: v.warnings || [] };
      }
      suppressAgentPublish = true;
      try { applyNormalizedPatch(np); } finally { suppressAgentPublish = false; }
      publishAgent();
      return { ok: true, state: buildUiState(), warnings: v.warnings || [] };
    } catch (e) {
      return agentFailure('E_INTERNAL', 'patch application failed');
    }
  }

  // Reset to the contract default state: preset 12, scopes tab, default toggles, playT 0.
  function resetAgentState() {
    suppressAgentPublish = true;
    try {
      var d = (AgentCore && typeof AgentCore.defaultState === 'function') ? AgentCore.defaultState() : null;
      state.sentinelOctave = 0;
      state.sentinelAuto = false;
      state.floorTimeOct = 0;
      state.floorZoomLog = 0.7295;
      state.xiLock = false;
      state.clefRoundM = 0;
      state.lcsReduce = false;
      state.tunerMode = 'ratio';
      state.helicalTurbine = false;
      state.phase4dDeg = 0;
      state.collapseLambda = 0;
      state.attractKappa = 0;
      state.itwaveMorph = 0;
      state.toggles.itwaveSlice = false;
      state.itwaveProfile = 'physical-archive';
      state.itwaveAxis = 'auto';
      state.itwaveSlotDur = 0.25;
      state.itwaveFrameMode = 'paged';
      state.itwaveSourceMode = 'stft';
      state.itwaveOutline = true;
      state.itwavePalette = 'demod';
      state.itwaveAspect = 'disc';
      state.bowCrystallize = false;
      if ($('btnArchHelix')) $('btnArchHelix').classList.remove('active');
      if ($('btnFloorBwBow')) $('btnFloorBwBow').classList.remove('active');
      if ($('floorBwNullBadge')) $('floorBwNullBadge').hidden = true;
      var targetPreset = (d && d.presetIndex != null) ? d.presetIndex : 12;
      applyPreset(targetPreset);
      if (d) {
        ['r', 'rIn', 'amp', 'f', 'K', 'orderN', 'a', 'b', 'n', 'm', 'k'].forEach(function (k) {
          if (typeof d[k] === 'number') state[k] = d[k];
        });
        if (d.formulas) {
          ['x', 'y', 'z'].forEach(function (axis) {
            if (d.formulas[axis] != null) state.formulas[axis] = String(d.formulas[axis]);
          });
        }
        if (d.phaseDeg != null) setPhaseFromDeg(d.phaseDeg);
        if (d.twinMode) setTwinMode(d.twinMode);
        if (d.bitSource) setBitSourceUI(d.bitSource);
        if (typeof d.magZoom === 'number') state.magZoom = d.magZoom;
        if (d.magFocus) state.magFocus = d.magFocus;
        if (d.toggles) {
          for (var tk in d.toggles) {
            if (hasOwn(d.toggles, tk)) state.toggles[tk] = !!d.toggles[tk];
          }
        }
      }
      // Page-level static mode stays frozen; otherwise default is playing + orbiting.
      state.toggles.animate = agentStaticMode() ? false : true;
      state.toggles.autoRotate = agentStaticMode() ? false : true;
      // contract §6 reset(): defaultState() equivalent — staticMode false.
      state.staticMode = false;
      state.playT = 0;
      state.activeSlot = 'A';
      state.ghostSlot = '';
      state.ghostPoints = [];
      state.ghostRev = (state.ghostRev || 0) + 1;
      if (typeof setAutoMode === 'function') {
        setAutoMode('orderN', 'off', true);
        setAutoMode('phase', 'off', true);
      }
      if (ModMatrix && typeof ModMatrix.clearRoutes === 'function') {
        ModMatrix.clearRoutes();
      }
      state.toggles.floorWt = false;
      state.toggles.conductiveMesh = false;
      state.conductiveMode = 'wave';
      state.conductiveModeBlend = 0.0;
      state.conductiveBoundary = 'osmosis';
      state.conductiveBoundaryBlend = 0.0;
      state.conductiveHold = false;
      state.conductiveHoldGate = 0.0;
      state.conductiveViscosity = 0.028;
      state.conductiveCoupling = 0.09;
      state.foldCoupling = 0.0;
      state.meshExcite = 0.0;
      if (Scene3D && typeof Scene3D.resetConductive === 'function') Scene3D.resetConductive();
      state.floorMode = 'wavetable';
      state.tankBoundary = 'osmosis';
      state.tankBoundaryBlend = 0.0;
      state.tankRefractive = true;
      state.tankRefractMix = 1.0;
      state.tankExcite = 0.0;
      state.fluidRoll = 0.0;
      state.archDiffMorph = null;
      if (floorTank && typeof floorTank.reset === 'function') floorTank.reset();
      if (FloorView && typeof FloorView.stopAudio === 'function') FloorView.stopAudio();
      if (typeof syncFloorUI === 'function') syncFloorUI();
      if (typeof setTheatreMode === 'function' && !IS_POPOUT) {
        setTheatreMode(false);
      }
      setActiveTab('scopes');
      syncParamUI();
      if (ModMatrix && typeof ModMatrix.captureBase === 'function') ModMatrix.captureBase(state);
      syncHudToggles();
      syncMagChips();
      if (window.Harmony && Harmony.Lissajous2D && Harmony.Lissajous2D.clearTrail) {
        Harmony.Lissajous2D.clearTrail();
      }
      slots = null;
      initSlots();
      bump();
    } finally {
      suppressAgentPublish = false;
    }
    publishAgent();
    return buildUiState();
  }

  // Mount-time deeplink parsing (contract §4). AgentCore.parseDeeplink returns
  // { presetIndex, patch, warnings } where `patch` is ALREADY NORMALIZED
  // (staticMode/playT/twinMode/inputs/toggles/...). It is applied directly:
  // the parser is tolerant, so a bad link never crashes the page.
  function parseMountDeeplink() {
    if (!AgentCore || typeof AgentCore.parseDeeplink !== 'function') return null;
    try {
      var parsed = AgentCore.parseDeeplink(location.search || location.href);
      if (!parsed || parsed.ok === false) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function patchHasKeys(patch) {
    if (!patch || typeof patch !== 'object') return false;
    for (var k in patch) { if (hasOwn(patch, k)) return true; }
    return false;
  }


  // ---- Declarative Parameter Schema ----
  var PARAM_DEFS = [
    { id: 'radius',      out: 'radiusOut',      key: 'r',      fmt: function (v) { return v.toFixed(2); } },
    { id: 'innerRadius', out: 'innerRadiusOut', key: 'rIn',    fmt: function (v) { return v.toFixed(2); } },
    { id: 'orderN',      out: 'orderNOut',      key: 'orderN', fmt: function (v) { return String(Math.round(v)); } },
    { id: 'amp',         out: 'ampOut',         key: 'amp',    fmt: function (v) { return v.toFixed(2); } },
    { id: 'freq',        out: 'freqOut',        key: 'f',      fmt: function (v) { return v.toFixed(1); } },
    { id: 'harmonicsK',  out: 'harmonicsKOut',  key: 'K',      fmt: function (v) { return String(Math.round(v)); } },
    { id: 'fractalA',    out: 'fractalAOut',    key: 'a',      fmt: function (v) { return v.toFixed(2); } },
    { id: 'fractalB',    out: 'fractalBOut',    key: 'b',      fmt: function (v) { return String(Math.round(v)); } },
    { id: 'ratioN',               out: 'ratioNOut',         key: 'n',              fmt: function (v) { return String(Math.round(v)); } },
    { id: 'ratioM',               out: 'ratioMOut',         key: 'm',              fmt: function (v) { return String(Math.round(v)); } },
    { id: 'ratioK',               out: 'ratioKOut',         key: 'k',              fmt: function (v) { return String(Math.round(v)); } },
    { id: 'collapseLambdaSlider', out: 'collapseLambdaOut', key: 'collapseLambda', fmt: function (v) { return v.toFixed(2); } },
    { id: 'attractKappaSlider',   out: 'attractKappaOut',   key: 'attractKappa',   fmt: function (v) { return v.toFixed(2); } },
    { id: 'itwaveMorphSlider',    out: 'itwaveMorphOut',    key: 'itwaveMorph',    fmt: function (v) { return v.toFixed(2); } },
    { id: 'kleinMorphSlider',     out: 'kleinMorphOut',     key: 'kleinMorph',     fmt: function (v) { return (Engine && Engine.kleinV4State) ? Engine.kleinV4State(v).label : v.toFixed(2); } },
    { id: 'kleinCosSlider',       out: 'kleinCosOut',       key: 'kleinCosMorph',  fmt: function (v) { return (Engine && Engine.kleinCosineState) ? Engine.kleinCosineState(v, state.orderN, state.n).label : v.toFixed(2); } },
    { id: 'condViscSlider',       out: 'condViscOut',       key: 'conductiveViscosity', fmt: function (v) { return v.toFixed(3); } },
    { id: 'condCoupSlider',       out: 'condCoupOut',       key: 'conductiveCoupling',  fmt: function (v) { return Math.round(v * 100) + '%'; } },
    { id: 'condFoldSlider',       out: 'condFoldOut',       key: 'foldCoupling',        fmt: function (v) { if (Math.abs(v) < 0.01) return '0.00'; return (v > 0 ? 'Crest +' : 'Nodal −') + Math.abs(v).toFixed(2); } },
    { id: 'condModeSlider',       out: 'condModeOut',       key: 'conductiveModeBlend', fmt: function (v) { return v < 0.25 ? 'Wave' : (v > 0.75 ? 'Heat' : (Math.round(v * 100) + '%H')); } },
    { id: 'condExciteSlider',     out: 'condExciteOut',     key: 'meshExcite',          fmt: function (v) { return (v >= 0 ? '+' : '') + v.toFixed(2); } },
    { id: 'phase4dSlider',        out: 'phase4dOut',        key: 'phase4dDeg',          fmt: function (v) { var r = Math.round(v); return (r > 0 ? '+' : '') + r + '\u00B0'; } }
  ];

  function updateOrderNBadge() {
    var badge = $('orderNBadge');
    if (!badge) return;
    var N = Math.round(state.orderN || 19);
    var stride = Math.max(1, Math.round(state.n || 1));
    var g = Engine.gcd(stride, N);
    var sub = Math.floor(N / g);
    var prime = Engine.isPrimeInt(N);
    if (prime) {
      badge.textContent = 'prime';
      var evHint = (Engine.clefFactor && Engine.clefFactor(N).evenNeighbor)
        ? (' · ' + N + ' = ' + Engine.clefFactor(N).evenNeighbor.label)
        : '';
      badge.dataset.hintDetail = sub + '/' + N + ' · prime N (stride ' + stride + ')' + evHint;
      badge.removeAttribute('title');
      badge.style.color = '#ffb04d';
      badge.style.background = 'rgba(255, 176, 77, 0.14)';
    } else if (g === 1) {
      badge.textContent = 'coprime';
      badge.dataset.hintDetail = sub + '/' + N + ' · coprime (stride ' + stride + ')';
      badge.removeAttribute('title');
      badge.style.color = '#6ee7a0';
      badge.style.background = 'rgba(110, 231, 160, 0.12)';
    } else {
      badge.textContent = 'sub/' + g;
      badge.dataset.hintDetail = sub + '/' + N + ' · subgroup gcd(' + stride + ',' + N + ')=' + g;
      badge.removeAttribute('title');
      badge.style.color = '#ff8c98';
      badge.style.background = 'rgba(255, 107, 122, 0.14)';
    }
  }

  function updateSentinelReadout() {
    if (!Engine.sentinelRegister) return;
    var sent = Engine.sentinelRegister(state, { samples: SAMPLES });
    var sig = sent.sigma;
    var sigStr = (sig > 0 ? '+' : (sig < 0 ? '−' : '')) + Math.abs(sig) + ' oct';
    var rSentTxt = (Math.abs(sig) <= 10)
      ? sent.Rsent.toFixed(2)
      : (sent.Runit.toFixed(2) + '·' + sent.scaleTag);
    var kappaTxt = (Math.abs(sig) <= 8)
      ? (sent.compaction.toFixed(sent.compaction < 0.1 ? 3 : 2) + '×')
      : ('2^' + (-sig));

    if ($('sentinelOctOut')) {
      $('sentinelOctOut').textContent = sigStr;
      $('sentinelOctOut').classList.toggle('nonzero', sig !== 0);
      $('sentinelOctOut').dataset.hintDetail =
        'R_sent=' + rSentTxt + ' · Pitch ' + (sent.pitchOctaveShift > 0 ? '+' : '') +
        sent.pitchOctaveShift + ' oct · κ=' + kappaTxt +
        (sent.mantissaPreserved ? ' · 0-bit f32 drift' : '');
    }
    if ($('btnSentinelAuto')) {
      $('btnSentinelAuto').classList.toggle('active', !!state.sentinelAuto);
    }

    if (Engine.stateSpaceScale) {
      var stSp = Engine.stateSpaceScale(state);
      if ($('floorTimeOut')) {
        $('floorTimeOut').textContent = stSp.timeLabel;
        $('floorTimeOut').classList.toggle('nonzero', stSp.floorZoomActive);
        $('floorTimeOut').dataset.hintDetail =
          'Ξ=' + stSp.xiLabel + ' · T=' + stSp.timeLabel +
          ' · Φ=' + stSp.radiancePotential.toFixed(2) +
          ' · ' + (stSp.isObserverLocked && !stSp.isIdle ? 'LOCK (σ+log₂T=0)' : stSp.regime);
      }
      if ($('btnXiLock')) {
        $('btnXiLock').classList.toggle('active', !!state.xiLock);
      }
    }

    var rm = sent.roundM;
    if ($('clefMOut')) {
      $('clefMOut').innerHTML = '&times;2<sup>' + rm + '</sup>';
      $('clefMOut').classList.toggle('nonzero', rm > 0);
      var cm = sent.lcs.clefM;
      var evStr = (cm && cm.evenNeighbor) ? (' · ' + cm.evenNeighbor.label) : '';
      $('clefMOut').dataset.hintDetail =
        'm_eff=' + sent.lcs.mEff + ' (' + (cm ? cm.clefLabel : '—') + ')' + evStr;
    }
    if ($('btnLcsReduce')) {
      $('btnLcsReduce').classList.toggle('active', !!state.lcsReduce);
    }
    if ($('lcsReadout')) {
      var lcs = sent.lcs;
      $('lcsReadout').textContent = (state.lcsReduce && lcs.gcd > 1)
        ? (lcs.reducedLabel + ' ÷' + lcs.gcd)
        : lcs.reducedLabel;
      $('lcsReadout').classList.toggle('reduced', !!(state.lcsReduce && lcs.gcd > 1));
      $('lcsReadout').dataset.hintDetail =
        'Raw ' + lcs.rawLabel + ' → LCS ' + lcs.reducedLabel +
        ' · gcd=' + lcs.gcd + ' · Round lcm=' + lcs.roundClosure;
    }
  }

  function updateShellReadout(changedKey) {
    if (state.sentinelAuto && changedKey === 'r' && Engine.sentinelHysteresisStep) {
      var hStep = Engine.sentinelHysteresisStep(state.r, state.sentinelOctave, { rHi: 2.20, rLo: 0.42 });
      if (hStep.action !== 'hold') {
        var factor = (hStep.action === 'clef_up') ? 0.5 : 2.0;
        state.sentinelOctave = hStep.nextSigma;
        if (state.xiLock) {
          state.floorTimeOct = -state.sentinelOctave;
          state.floorZoomLog = 0.7295;
        }
        state.r = Engine.clamp(hStep.scaledRadius, 0.3, 2.6);
        state.rIn = Engine.clamp(Math.fround((state.rIn || 0) * factor), 0, Math.min(2.4, state.r));
        if (state.lockVolume && state.lockedR0) {
          state.lockedR0 = Math.fround(state.lockedR0 * factor);
        }
        if ($('radius')) $('radius').value = state.r;
        if ($('radiusOut')) $('radiusOut').textContent = state.r.toFixed(2);
        if ($('innerRadius')) $('innerRadius').value = state.rIn;
        if ($('innerRadiusOut')) $('innerRadiusOut').textContent = state.rIn.toFixed(2);
      }
    }

    if (state.lockVolume && Engine.solveConstantVolumeR) {
      if (changedKey === 'rIn') {
        var newR = Engine.clamp(Engine.solveConstantVolumeR(state.rIn, state.lockedR0), 0.3, 2.6);
        state.r = newR;
        if ($('radius')) $('radius').value = newR;
        if ($('radiusOut')) $('radiusOut').textContent = newR.toFixed(2);
      } else if (changedKey === 'r') {
        if (state.r < state.lockedR0) {
          state.lockedR0 = state.r;
          state.rIn = 0;
        } else {
          state.rIn = Engine.clamp(Engine.solveConstantVolumeRIn(state.r, state.lockedR0), 0, Math.min(2.4, state.r));
        }
        if ($('innerRadius')) $('innerRadius').value = state.rIn;
        if ($('innerRadiusOut')) $('innerRadiusOut').textContent = state.rIn.toFixed(2);
      }
    }

    if (state.rIn > state.r) {
      state.rIn = state.r;
      if ($('innerRadius')) $('innerRadius').value = state.rIn;
      if ($('innerRadiusOut')) $('innerRadiusOut').textContent = state.rIn.toFixed(2);
    }

    var m = Engine.shellMetrics(state);
    if ($('shellVolOut')) $('shellVolOut').textContent = m.volShell.toFixed(2);
    if ($('shellWallOut')) $('shellWallOut').textContent = m.thickness.toFixed(2);

    if (Engine.sphereResonance) {
      var res = Engine.sphereResonance(state, state.playT);
      if ($('shellRingAreaOut')) $('shellRingAreaOut').textContent = res.ringAreaConst.toFixed(2);
      if ($('btnLockVol')) $('btnLockVol').classList.toggle('active', !!state.lockVolume);
      if ($('shellFormulaBadge')) {
        $('shellFormulaBadge').innerHTML = state.lockVolume
          ? 'V&#8320; LOCKED &middot; dR/dr=&eta;&sup2;'
          : '4/3&pi;(R&sup3;&minus;r&sup3;)';
      }
      if ($('modEtaOut')) $('modEtaOut').textContent = res.eta.toFixed(2);
      if ($('modStretchOut')) {
        $('modStretchOut').textContent = res.cavityActive
          ? (res.stretchRatio.toFixed(2) + '×')
          : '∞';
      }
      var syzEl = $('syzygyBadge');
      if (syzEl) {
        var centsStr = (res.syzygy.detuneCents >= 0 ? '+' : '') + res.syzygy.detuneCents.toFixed(1) + '¢';
        if (!res.cavityActive) {
          syzEl.textContent = 'solid';
          syzEl.dataset.hintDetail = 'Solid Ball (r = 0) · OSC B Off';
          syzEl.removeAttribute('title');
          syzEl.classList.remove('locked');
        } else if (res.bowHalfPowerLock) {
          syzEl.textContent = '−3dB';
          syzEl.dataset.hintDetail = '−3 dB Bow Tangency (η ≈ 0.707)';
          syzEl.removeAttribute('title');
          syzEl.classList.add('locked');
        } else if (res.syzygy.tripleLock) {
          syzEl.textContent = res.syzygy.triadText + ' ★';
          syzEl.dataset.hintDetail = 'Triple Lock ' + res.syzygy.triadText + ' · ' + res.syzygy.ratioText + ' ' + res.syzygy.intervalName + ' (' + centsStr + ')';
          syzEl.removeAttribute('title');
          syzEl.classList.add('locked');
        } else {
          syzEl.textContent = res.syzygy.locked ? (res.syzygy.ratioText + ' ★') : 'beat';
          syzEl.dataset.hintDetail = 'Modes ' + res.syzygy.triadText + ' · ' + res.syzygy.ratioText + ' ' + res.syzygy.intervalName + ' (' + centsStr + ')';
          syzEl.removeAttribute('title');
          syzEl.classList.toggle('locked', !!res.syzygy.locked);
        }
      }
      document.querySelectorAll('.snap-chip[data-eta]').forEach(function (chip) {
        var targetEta = parseFloat(chip.getAttribute('data-eta'));
        chip.classList.toggle('active', Math.abs(res.eta - targetEta) <= 0.0085);
      });
    }
    document.querySelectorAll('.route-chip[data-stretch]').forEach(function (chip) {
      chip.classList.toggle('active', chip.getAttribute('data-stretch') === (state.stretchMode || 'off'));
    });

    updateOrderNBadge();
    updateSentinelReadout();
  }

  function syncParamUI() {
    PARAM_DEFS.forEach(function (d) {
      var el = $(d.id), out = $(d.out);
      if (el && state[d.key] != null) {
        el.value = state[d.key];
        if (out) out.textContent = d.fmt(state[d.key]);
      }
    });
    if ($('theatreOrderN') && state.orderN != null) {
      $('theatreOrderN').value = Math.round(state.orderN);
      if ($('theatreOrderNOut')) $('theatreOrderNOut').textContent = String(Math.round(state.orderN));
    }
    if ($('harmTabKOut')) $('harmTabKOut').textContent = String(Math.round(state.K));
    updateShellReadout();
  }

  PARAM_DEFS.forEach(function (d) {
    var el = $(d.id), out = $(d.out);
    if (!el) return;
    el.addEventListener('input', function () {
      var v = parseFloat(el.value);
      state[d.key] = v;
      if (out) out.textContent = d.fmt(v);
      if (d.key === 'K' && $('harmTabKOut')) $('harmTabKOut').textContent = d.fmt(v);
      if (d.key === 'r' || d.key === 'rIn') updateShellReadout(d.key);
      if (d.key === 'itwaveMorph') {
        if (v > 0.005 && !state.toggles.sliceGrid) {
          state.toggles.sliceGrid = true;
          syncHudToggles();
        }
        if (typeof syncFloorUI === 'function') syncFloorUI();
      }
      if (d.key === 'kleinMorph') {
        var kvIn = (Engine && Engine.kleinV4State) ? Engine.kleinV4State(v) : null;
        if (kvIn) {
          state.twinMode = kvIn.mode;
          state.toggles.syzygy = (kvIn.mode !== 'off');
          document.querySelectorAll('.seg-btn[data-twin]').forEach(function (b) {
            b.classList.toggle('active', b.getAttribute('data-twin') === kvIn.mode);
          });
        }
      }
      if (d.key === 'orderN') {
        if (!state.toggles.strobeN) {
          state.toggles.strobeN = true;
          syncHudToggles();
        }
        if ($('theatreOrderN')) $('theatreOrderN').value = Math.round(v);
        if ($('theatreOrderNOut')) $('theatreOrderNOut').textContent = String(Math.round(v));
        if (autoLanes && autoLanes.orderN) autoLanes.orderN.acc = 0;
        updateOrderNBadge();
      }
      if (d.key === 'n') updateOrderNBadge();
      if (d.key === 'n' || d.key === 'm' || d.key === 'k' || d.key === 'f' || d.key === 'orderN') {
        updateSentinelReadout();
      }
      if (d.key === 'conductiveModeBlend') {
        state.conductiveMode = v >= 0.5 ? 'diffusion' : 'wave';
        document.querySelectorAll('.cond-mode-btn[data-cmode]').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-cmode') === state.conductiveMode);
        });
      }
      if (ModMatrix && typeof ModMatrix.captureBase === 'function') {
        ModMatrix.captureBase(state, d.key);
        if (d.key === 'r' || d.key === 'rIn') {
          ModMatrix.captureBase(state, 'r');
          ModMatrix.captureBase(state, 'rIn');
        }
      }
      bump();
    });
    // Double-click any slider to reset cleanly to its preset default
    el.addEventListener('dblclick', function () {
      var def = parseFloat(el.getAttribute('data-default'));
      if (!isNaN(def)) {
        el.value = def;
        el.dispatchEvent(new Event('input'));
      }
    });
  });

  // ---- §§1-3 Lock-V Constant-Volume Time-Stretch, Syzygy Snaps & Stretch Mod Coupling ----
  function setLockVolumeMode(nextLocked) {
    state.lockVolume = !!nextLocked;
    if (state.lockVolume) {
      var r3 = state.r * state.r * state.r;
      var rin3 = (state.rIn || 0) * (state.rIn || 0) * (state.rIn || 0);
      state.lockedR0 = Engine.cbrt(Math.max(0.01, r3 - rin3));
    }
    updateShellReadout();
    bump();
  }
  if ($('btnLockVol')) {
    $('btnLockVol').addEventListener('click', function () {
      setLockVolumeMode(!state.lockVolume);
    });
  }

  document.querySelectorAll('.snap-chip[data-eta]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      var targetEta = parseFloat(chip.getAttribute('data-eta'));
      if (!isFinite(targetEta)) return;
      if (state.lockVolume && Engine.solveConstantVolumePairForEta) {
        var pair = Engine.solveConstantVolumePairForEta(targetEta, state.lockedR0);
        state.r = Engine.clamp(pair.R, 0.3, 2.6);
        state.rIn = Engine.clamp(pair.rIn, 0, Math.min(2.4, state.r));
      } else {
        state.rIn = Engine.clamp(state.r * targetEta, 0, Math.min(2.4, state.r));
      }
      if (ModMatrix && typeof ModMatrix.captureBase === 'function') {
        ModMatrix.captureBase(state, 'r');
        ModMatrix.captureBase(state, 'rIn');
      }
      syncParamUI();
      bump();
    });
  });

  document.querySelectorAll('.route-chip[data-stretch]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      state.stretchMode = chip.getAttribute('data-stretch') || 'off';
      updateShellReadout();
      bump();
    });
  });

  // ---- Stage 1 & Stage 5H: Sentinel Outer Register (σ), Floor Time-Zoom (T) & Observer Lock (Ξ=1) ----
  function stepSentinelOctave(delta) {
    state.sentinelOctave = Engine.clamp((state.sentinelOctave || 0) + delta, -24, 64);
    if (state.xiLock) {
      state.floorTimeOct = -state.sentinelOctave;
      state.floorZoomLog = 0.7295;
      if (ModMatrix && ModMatrix.captureBase) ModMatrix.captureBase(state, 'floorZoomLog');
      if (typeof syncFloorUI === 'function') syncFloorUI();
    }
    updateSentinelReadout();
    bump();
  }
  if ($('btnSentinelDown')) $('btnSentinelDown').addEventListener('click', function () { stepSentinelOctave(-1); });
  if ($('btnSentinelUp')) $('btnSentinelUp').addEventListener('click', function () { stepSentinelOctave(1); });
  if ($('sentinelOctOut')) {
    $('sentinelOctOut').addEventListener('dblclick', function () {
      state.sentinelOctave = 0;
      if (state.xiLock) {
        state.floorTimeOct = 0;
        state.floorZoomLog = 0.7295;
        if (typeof syncFloorUI === 'function') syncFloorUI();
      }
      updateSentinelReadout();
      bump();
    });
  }
  if ($('btnSentinelAuto')) {
    $('btnSentinelAuto').addEventListener('click', function () {
      state.sentinelAuto = !state.sentinelAuto;
      updateSentinelReadout();
      bump();
    });
  }

  function stepFloorTimeOctave(delta) {
    state.xiLock = false;
    state.floorTimeOct = Engine.clamp((state.floorTimeOct || 0) + delta, -64, 24);
    updateSentinelReadout();
    if (typeof syncFloorUI === 'function') syncFloorUI();
    bump();
  }
  if ($('btnFloorTimeDown')) $('btnFloorTimeDown').addEventListener('click', function () { stepFloorTimeOctave(-1); });
  if ($('btnFloorTimeUp')) $('btnFloorTimeUp').addEventListener('click', function () { stepFloorTimeOctave(1); });
  if ($('floorTimeOut')) {
    $('floorTimeOut').addEventListener('dblclick', function () {
      state.xiLock = false;
      state.floorTimeOct = 0;
      state.floorZoomLog = 0.7295;
      if (ModMatrix && ModMatrix.captureBase) ModMatrix.captureBase(state, 'floorZoomLog');
      updateSentinelReadout();
      if (typeof syncFloorUI === 'function') syncFloorUI();
      bump();
    });
  }
  if ($('btnXiLock')) {
    $('btnXiLock').addEventListener('click', function () {
      state.xiLock = !state.xiLock;
      if (state.xiLock) {
        state.floorTimeOct = -(state.sentinelOctave || 0);
        state.floorZoomLog = 0.7295;
        if (ModMatrix && ModMatrix.captureBase) ModMatrix.captureBase(state, 'floorZoomLog');
      }
      updateSentinelReadout();
      if (typeof syncFloorUI === 'function') syncFloorUI();
      bump();
    });
  }

  function stepClefRoundM(delta) {
    state.clefRoundM = Engine.clamp((state.clefRoundM || 0) + delta, 0, 12);
    updateSentinelReadout();
    bump();
  }
  if ($('btnClefMDown')) $('btnClefMDown').addEventListener('click', function () { stepClefRoundM(-1); });
  if ($('btnClefMUp')) $('btnClefMUp').addEventListener('click', function () { stepClefRoundM(1); });
  if ($('clefMOut')) {
    $('clefMOut').addEventListener('dblclick', function () {
      state.clefRoundM = 0;
      updateSentinelReadout();
      bump();
    });
  }
  if ($('btnLcsReduce')) {
    $('btnLcsReduce').addEventListener('click', function () {
      state.lcsReduce = !state.lcsReduce;
      updateSentinelReadout();
      bump();
    });
  }
  if ($('btnTunerMode')) {
    $('btnTunerMode').addEventListener('click', function () {
      state.tunerMode = (state.tunerMode === 'note') ? 'ratio' : 'note';
      if (Engine.sphereResonance) updateResonanceWidget(Engine.sphereResonance(state, state.playT));
      bump();
    });
  }

  function setArchimedesSliceZ(val) {
    state.archimedesAuto = false;
    if ($('btnArchAuto')) $('btnArchAuto').classList.remove('active');
    state.archimedesZNorm = Engine.clamp(parseFloat(val) || 0, -1, 1);
    if ($('archimedesZSlider')) $('archimedesZSlider').value = state.archimedesZNorm.toFixed(2);
    if ($('rackSliceZ')) $('rackSliceZ').value = state.archimedesZNorm.toFixed(2);
    if ($('rackSliceZOut')) {
      $('rackSliceZOut').textContent = (state.archimedesZNorm >= 0 ? '+' : '') + state.archimedesZNorm.toFixed(2);
    }
    if (ModMatrix && typeof ModMatrix.captureBase === 'function') {
      ModMatrix.captureBase(state, 'archimedesZNorm');
    }
    bump();
  }

  if ($('btnArchAuto')) {
    $('btnArchAuto').addEventListener('click', function () {
      state.archimedesAuto = !state.archimedesAuto;
      $('btnArchAuto').classList.toggle('active', !!state.archimedesAuto);
      bump();
    });
  }
  if ($('btnArchHelix')) {
    $('btnArchHelix').addEventListener('click', function () {
      state.helicalTurbine = !state.helicalTurbine;
      $('btnArchHelix').classList.toggle('active', !!state.helicalTurbine);
      bump();
    });
  }
  if ($('btnArchSpec')) {
    $('btnArchSpec').addEventListener('click', function () {
      state.toggles.archSpec = !state.toggles.archSpec;
      $('btnArchSpec').classList.toggle('active', !!state.toggles.archSpec);
      if (state.toggles.archSpec && !state.toggles.resonanceMode) {
        state.toggles.resonanceMode = true;
        if (typeof syncHudToggles === 'function') syncHudToggles();
      }
      bump();
    });
  }
  document.querySelectorAll('.arch-diff-btn[data-archdiff]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.archSpecMode = btn.getAttribute('data-archdiff') || 'null';
      state.archDiffMorph = state.archSpecMode === 'sum' ? 1 : (state.archSpecMode === 'mod' ? 0 : -1);
      if (ModMatrix && typeof ModMatrix.captureBase === 'function') ModMatrix.captureBase(state, 'archDiffMorph');
      document.querySelectorAll('.arch-diff-btn[data-archdiff]').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-archdiff') === state.archSpecMode);
      });
      if (!state.toggles.archSpec) {
        state.toggles.archSpec = true;
        if ($('btnArchSpec')) $('btnArchSpec').classList.add('active');
      }
      bump();
    });
  });
  if ($('archimedesZSlider')) {
    $('archimedesZSlider').addEventListener('input', function () {
      setArchimedesSliceZ($('archimedesZSlider').value);
    });
  }
  if ($('rackSliceZ')) {
    $('rackSliceZ').addEventListener('input', function () {
      setArchimedesSliceZ($('rackSliceZ').value);
    });
    $('rackSliceZ').addEventListener('dblclick', function () {
      setArchimedesSliceZ(0);
    });
  }

  // ---- Phase Controls ----
  function setPhaseFromDeg(deg, silentAgent) {
    deg = parseFloat(deg);
    if (!isFinite(deg)) deg = 0;
    deg = Engine.clamp(deg, -180, 180);
    state.phaseRad = deg * Math.PI / 180;
    var disp = Math.round(deg);
    $('phaseSlider').value = disp;
    if (!silentAgent || document.activeElement !== $('phaseDeg')) {
      $('phaseDeg').value = disp;
    }
    $('phaseOut').textContent = disp + '°';
    $('phaseRad').textContent = state.phaseRad.toFixed(4) + ' rad';
    if ($('theatrePhase')) $('theatrePhase').value = disp;
    if ($('theatrePhaseOut')) $('theatrePhaseOut').textContent = disp + '°';
    if (silentAgent) {
      bumpAnimated();
    } else {
      if (autoLanes && autoLanes.phase) autoLanes.phase.cursor = deg;
      if (ModMatrix && typeof ModMatrix.captureBase === 'function') ModMatrix.captureBase(state, 'phaseDeg');
      bump();
    }
  }
  $('phaseSlider').addEventListener('input', function () { setPhaseFromDeg($('phaseSlider').value); });
  $('phaseDeg').addEventListener('input', function () { setPhaseFromDeg($('phaseDeg').value); });
  $('phaseSlider').addEventListener('dblclick', function () {
    setPhaseFromDeg(parseFloat($('phaseSlider').getAttribute('data-default')) || 0);
  });

  // ---- Ping-Pong & Repeat Automation for Order N and Phase ----
  var autoLanes = {
    orderN: {
      key: 'orderN',
      min: 5,
      max: 64,
      isInt: true,
      mode: 'off',       // 'off' | 'pingpong' | 'repeat'
      running: true,
      start: 10,
      end: 48,
      speed: 4,
      dir: 1,
      acc: 0,
      cursor: 19,
      customized: false,
      draggingUser: false,
      sliderId: 'orderN',
      markersId: 'orderNMarkers',
      barId: 'orderNAutoBar',
      playId: 'orderNAutoPlay',
      startId: 'orderNStart',
      endId: 'orderNEnd',
      endDotId: 'orderNEndDot',
      arrowId: 'orderNAutoArrow',
      speedId: 'orderNSpeed',
      getValue: function () { return Math.round(state.orderN || 19); },
      setValue: function (val, silent) {
        var iv = Math.round(Engine.clamp(val, 5, 64));
        state.orderN = iv;
        $('orderN').value = iv;
        $('orderNOut').textContent = String(iv);
        if ($('theatreOrderN')) $('theatreOrderN').value = iv;
        if ($('theatreOrderNOut')) $('theatreOrderNOut').textContent = String(iv);
        updateOrderNBadge();
        if (silent) bumpAnimated(); else bump();
      }
    },
    phase: {
      key: 'phase',
      min: -180,
      max: 180,
      isInt: false,
      mode: 'off',
      running: true,
      start: -180,
      end: 180,
      speed: 60,
      dir: 1,
      acc: 0,
      cursor: 0,
      customized: false,
      draggingUser: false,
      sliderId: 'phaseSlider',
      markersId: 'phaseMarkers',
      barId: 'phaseAutoBar',
      playId: 'phaseAutoPlay',
      startId: 'phaseStart',
      endId: 'phaseEnd',
      endDotId: 'phaseEndDot',
      arrowId: 'phaseAutoArrow',
      speedId: 'phaseSpeed',
      getValue: function () { return (state.phaseRad || 0) * 180 / Math.PI; },
      setValue: function (val, silent) { setPhaseFromDeg(val, silent); }
    }
  };

  function trackPercentCss(lane, val) {
    var p = Engine.clamp((val - lane.min) / (lane.max - lane.min), 0, 1);
    return 'calc(' + (p * 100).toFixed(4) + '% + ' + (8 - p * 16).toFixed(2) + 'px)';
  }

  function syncAutoLaneUI(lane) {
    var active = lane.mode !== 'off';
    var markersEl = $(lane.markersId);
    var barEl = $(lane.barId);
    var playBtn = $(lane.playId);
    var startEl = $(lane.startId);
    var endEl = $(lane.endId);
    var endDot = $(lane.endDotId);
    var arrowEl = $(lane.arrowId);
    var speedEl = $(lane.speedId);

    document.querySelectorAll('.auto-pill[data-auto-target="' + lane.key + '"]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-auto-mode') === lane.mode);
    });
    if (barEl) barEl.hidden = !active;
    if (markersEl) {
      markersEl.hidden = !active;
      markersEl.classList.toggle('mode-pingpong', lane.mode === 'pingpong');
      markersEl.classList.toggle('mode-repeat', lane.mode === 'repeat');
      markersEl.classList.toggle('dir-rev', lane.end < lane.start);
      if (active) {
        var lo = Math.min(lane.start, lane.end);
        var hi = Math.max(lane.start, lane.end);
        var pLo = Engine.clamp((lo - lane.min) / (lane.max - lane.min), 0, 1);
        var pHi = Engine.clamp((hi - lane.min) / (lane.max - lane.min), 0, 1);
        var band = markersEl.querySelector('.auto-band');
        var mStart = markersEl.querySelector('.marker-start');
        var mEnd = markersEl.querySelector('.marker-end');
        if (band) {
          band.style.left = trackPercentCss(lane, lo);
          band.style.width = 'calc(' + ((pHi - pLo) * 100).toFixed(4) + '% - ' + ((pHi - pLo) * 16).toFixed(2) + 'px)';
        }
        if (mStart) mStart.style.left = trackPercentCss(lane, lane.start);
        if (mEnd) mEnd.style.left = trackPercentCss(lane, lane.end);
      }
    }
    if (playBtn) {
      playBtn.classList.toggle('active', lane.running);
      playBtn.innerHTML = lane.running ? '&#10074;&#10074;' : '&#9654;';
    }
    if (startEl && document.activeElement !== startEl) startEl.value = String(lane.start);
    if (endEl && document.activeElement !== endEl) endEl.value = String(lane.end);
    if (endDot) {
      endDot.classList.toggle('green', lane.mode !== 'repeat');
      endDot.classList.toggle('red', lane.mode === 'repeat');
    }
    if (arrowEl) {
      arrowEl.textContent = lane.mode === 'repeat' ? '→' : '↔';
    }
    if (speedEl) speedEl.value = String(lane.speed);
  }

  function setAutoMode(key, mode, quiet) {
    var lane = autoLanes[key];
    if (!lane) return;
    if (IS_POPOUT && hasOpenerSync && window.opener && !window.opener.closed && !isApplyingRemoteSync) {
      sendPopoutCommand('autoMode', { key: key, mode: mode });
      return;
    }
    var wasOff = lane.mode === 'off';
    var nextMode = (lane.mode === mode) ? 'off' : mode;
    lane.mode = nextMode;
    if (nextMode !== 'off') {
      lane.running = true;
      lane.acc = 0;
      if (wasOff && !lane.customized && key === 'orderN') {
        var curN = lane.getValue();
        lane.start = Math.max(lane.min, Math.min(10, curN));
        lane.end = Math.min(lane.max, Math.max(48, curN));
      }
      var lo = Math.min(lane.start, lane.end);
      var hi = Math.max(lane.start, lane.end);
      var cur = lane.getValue();
      if (cur < lo || cur > hi) {
        cur = lane.start;
        lane.setValue(cur, true);
      }
      lane.cursor = cur;
      lane.dir = (lane.end >= lane.start) ? 1 : -1;
      if (cur >= hi) lane.dir = -1;
      else if (cur <= lo) lane.dir = 1;
      if (key === 'orderN' && !state.toggles.strobeN && !quiet) {
        state.toggles.strobeN = true;
        syncHudToggles();
        bump();
      }
    } else if (!quiet) {
      publishAgent();
    }
    syncAutoLaneUI(lane);
  }

  function stepAutoLane(lane, dt) {
    if (!lane || lane.mode === 'off' || !lane.running || lane.draggingUser) return false;
    var lo = Math.min(lane.start, lane.end);
    var hi = Math.max(lane.start, lane.end);
    if (lane.isInt) {
      lane.acc += dt * lane.speed;
      var steps = Math.floor(lane.acc);
      if (steps <= 0) return false;
      lane.acc -= steps;
      steps = Math.min(steps, 16);
      var cur = lane.getValue();
      var orig = cur;
      if (lo === hi) {
        cur = lo;
      } else if (lane.mode === 'pingpong') {
        for (var i = 0; i < steps; i++) {
          if (cur < lo || cur > hi) {
            cur = Engine.clamp(cur, lo, hi);
          } else {
            var next = cur + lane.dir;
            if (next > hi) { lane.dir = -1; next = hi - 1; }
            else if (next < lo) { lane.dir = 1; next = lo + 1; }
            cur = Engine.clamp(next, lo, hi);
          }
        }
      } else {
        var rDir = lane.end >= lane.start ? 1 : -1;
        for (var j = 0; j < steps; j++) {
          if ((rDir > 0 && (cur < lane.start || cur >= lane.end)) ||
              (rDir < 0 && (cur > lane.start || cur <= lane.end))) {
            cur = lane.start;
          } else {
            cur += rDir;
          }
        }
      }
      if (cur !== orig) {
        lane.setValue(cur, true);
        return true;
      }
      return false;
    }

    var span = hi - lo;
    if (span <= 0) {
      if (Math.abs(lane.cursor - lo) > 1e-4) {
        lane.cursor = lo;
        lane.setValue(lo, true);
        return true;
      }
      return false;
    }
    if (lane.mode === 'pingpong') {
      var c = lane.cursor + lane.dir * lane.speed * dt;
      for (var g = 0; g < 8 && (c > hi || c < lo); g++) {
        if (c > hi) { c = hi - (c - hi); lane.dir = -1; }
        else if (c < lo) { c = lo + (lo - c); lane.dir = 1; }
      }
      lane.cursor = Engine.clamp(c, lo, hi);
    } else {
      var delta = lane.end - lane.start;
      var sDir = delta >= 0 ? 1 : -1;
      var nextC = lane.cursor + sDir * lane.speed * dt;
      if (sDir > 0 && nextC > lane.end) {
        nextC = lane.start + ((nextC - lane.end) % Math.abs(delta));
      } else if (sDir < 0 && nextC < lane.end) {
        nextC = lane.start - ((lane.end - nextC) % Math.abs(delta));
      }
      lane.cursor = Engine.clamp(nextC, lo, hi);
    }
    lane.setValue(lane.cursor, true);
    return true;
  }

  function bindAutoLaneControls(lane) {
    var slider = $(lane.sliderId);
    var markersEl = $(lane.markersId);
    var playBtn = $(lane.playId);
    var startEl = $(lane.startId);
    var endEl = $(lane.endId);
    var speedEl = $(lane.speedId);

    if (slider) {
      slider.addEventListener('pointerdown', function () { lane.draggingUser = true; });
      window.addEventListener('pointerup', function () {
        if (lane.draggingUser) {
          lane.draggingUser = false;
          lane.cursor = lane.getValue();
        }
      });
    }
    if (playBtn) {
      playBtn.addEventListener('click', function () {
        lane.running = !lane.running;
        lane.acc = 0;
        syncAutoLaneUI(lane);
      });
    }
    function applyBound(which, raw) {
      var v = parseFloat(raw);
      if (!isFinite(v)) return;
      v = Math.round(Engine.clamp(v, lane.min, lane.max));
      lane[which] = v;
      lane.customized = true;
      var lo = Math.min(lane.start, lane.end);
      var hi = Math.max(lane.start, lane.end);
      var cur = lane.getValue();
      if (cur < lo || cur > hi) {
        var clamped = Engine.clamp(cur, lo, hi);
        lane.cursor = clamped;
        lane.setValue(clamped, false);
      }
      syncAutoLaneUI(lane);
    }
    if (startEl) startEl.addEventListener('change', function () { applyBound('start', startEl.value); });
    if (endEl) endEl.addEventListener('change', function () { applyBound('end', endEl.value); });
    if (speedEl) {
      speedEl.addEventListener('change', function () {
        var s = parseFloat(speedEl.value);
        if (isFinite(s) && s > 0) lane.speed = s;
      });
    }
    if (markersEl && slider) {
      markersEl.querySelectorAll('.auto-marker[data-handle]').forEach(function (handleEl) {
        handleEl.addEventListener('pointerdown', function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          var which = handleEl.getAttribute('data-handle');
          function updateFromClientX(clientX) {
            var rect = slider.getBoundingClientRect();
            var usableLeft = rect.left + 8;
            var usableWidth = Math.max(1, rect.width - 16);
            var p = Engine.clamp((clientX - usableLeft) / usableWidth, 0, 1);
            var val = Math.round(lane.min + p * (lane.max - lane.min));
            applyBound(which, val);
          }
          function onMove(moveEv) { updateFromClientX(moveEv.clientX); }
          function onUp() {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onUp);
          }
          updateFromClientX(ev.clientX);
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
          window.addEventListener('pointercancel', onUp);
        });
      });
    }
    syncAutoLaneUI(lane);
  }

  bindAutoLaneControls(autoLanes.orderN);
  bindAutoLaneControls(autoLanes.phase);
  document.querySelectorAll('.auto-pill[data-auto-target]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      setAutoMode(btn.getAttribute('data-auto-target'), btn.getAttribute('data-auto-mode'));
    });
  });

  // ---- Formula Patch Bay ----
  function debounce(fn, ms) {
    var timer;
    return function () {
      var args = arguments, self = this;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(self, args); }, ms);
    };
  }

  function bindFormula(inputId, errId, axis) {
    var input = $(inputId), errEl = $(errId);
    var apply = debounce(function () {
      var expr = input.value;
      var bad = Engine.validate(expr);
      if (bad) {
        errEl.textContent = bad;
        input.classList.add('invalid');
      } else {
        errEl.textContent = '';
        input.classList.remove('invalid');
        state.formulas[axis] = expr;
        bump();
      }
    }, 140);
    input.addEventListener('input', apply);
  }
  bindFormula('formulaX', 'errX', 'x');
  bindFormula('formulaY', 'errY', 'y');
  bindFormula('formulaZ', 'errZ', 'z');

  // ----HUD Toggle Pills, Twin Segmented Bar, Camera & Magnifier Controls ----
  function syncHudToggles() {
    var btns = document.querySelectorAll('.hud-pill[data-toggle]');
    for (var i = 0; i < btns.length; i++) {
      var key = btns[i].getAttribute('data-toggle');
      btns[i].classList.toggle('active', !!state.toggles[key]);
    }
    var playBtn = $('btnPlay');
    if (playBtn) {
      playBtn.innerHTML = state.toggles.animate ? '&#9654; Animate' : '&#10074;&#10074; Paused';
    }
    var magWidget = $('magWidget');
    if (magWidget) {
      magWidget.hidden = !state.toggles.magnifier;
    }
    var fbWidget = $('fourBitWidget');
    if (fbWidget) {
      fbWidget.hidden = !state.toggles.fourBitOrbit;
    }
    var resWidget = $('resonanceWidget');
    if (resWidget) {
      resWidget.hidden = !state.toggles.resonanceMode;
      resWidget.classList.toggle('shift-left', !!state.toggles.magnifier);
    }
    if (document.body) {
      document.body.classList.toggle('harmor-void', !!state.toggles.harmorVoid);
    }
    var qBtn = $('btnQuadrayTetra');
    if (qBtn) {
      qBtn.classList.toggle('active', state.toggles.quadrayTetra !== false);
    }
    var refBtn = $('btnRefWaves');
    if (refBtn) {
      refBtn.classList.toggle('active', !!state.toggles.refWaves);
    }
    var condBar = $('conductiveMeshBar');
    if (condBar) {
      condBar.hidden = !state.toggles.conductiveMesh;
    }
    var seedDock = $('seedFormulaDock');
    if (seedDock) {
      var showSeed = !!state.toggles.seedFormula;
      seedDock.hidden = !showSeed;
      if (!showSeed && SeedFormula && typeof SeedFormula.setExpanded === 'function' && SeedFormula.isExpanded && SeedFormula.isExpanded()) {
        SeedFormula.setExpanded(false);
      }
    }
    document.querySelectorAll('.cond-mode-btn[data-cmode]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-cmode') === (state.conductiveMode || 'wave'));
    });
    document.querySelectorAll('.cond-bnd-btn[data-cbnd]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-cbnd') === (state.conductiveBoundary || 'osmosis'));
    });
    var holdBtn = $('btnCondHold');
    if (holdBtn) {
      var holding = !!state.conductiveHold;
      holdBtn.classList.toggle('is-hold', holding);
      holdBtn.textContent = holding ? 'Hold' : 'Live';
    }
    if (typeof syncFloorUI === 'function') syncFloorUI();
  }

  document.querySelectorAll('.cond-mode-btn[data-cmode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.conductiveMode = btn.getAttribute('data-cmode') === 'diffusion' ? 'diffusion' : 'wave';
      state.conductiveModeBlend = state.conductiveMode === 'diffusion' ? 1.0 : 0.0;
      if ($('condModeSlider')) $('condModeSlider').value = String(state.conductiveModeBlend);
      if ($('condModeOut')) $('condModeOut').textContent = state.conductiveMode === 'diffusion' ? 'Heat' : 'Wave';
      if (ModMatrix && typeof ModMatrix.captureBase === 'function') ModMatrix.captureBase(state, 'conductiveModeBlend');
      syncHudToggles();
    });
  });
  document.querySelectorAll('.cond-bnd-btn[data-cbnd]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.conductiveBoundary = btn.getAttribute('data-cbnd') === 'wavefold' ? 'wavefold' : 'osmosis';
      state.conductiveBoundaryBlend = state.conductiveBoundary === 'wavefold' ? 1.0 : 0.0;
      if (ModMatrix && typeof ModMatrix.captureBase === 'function') ModMatrix.captureBase(state, 'conductiveBoundaryBlend');
      syncHudToggles();
    });
  });
  if ($('btnCondHold')) {
    $('btnCondHold').addEventListener('click', function () {
      state.conductiveHold = !state.conductiveHold;
      state.conductiveHoldGate = state.conductiveHold ? 1.0 : 0.0;
      if (ModMatrix && typeof ModMatrix.captureBase === 'function') ModMatrix.captureBase(state, 'conductiveHoldGate');
      syncHudToggles();
    });
  }
  if ($('btnCondPing')) {
    $('btnCondPing').addEventListener('click', function () {
      if (Scene3D && typeof Scene3D.pingConductive === 'function') Scene3D.pingConductive();
    });
  }
  if ($('btnCondQuiet')) {
    $('btnCondQuiet').addEventListener('click', function () {
      if (Scene3D && typeof Scene3D.resetConductive === 'function') Scene3D.resetConductive();
    });
  }

  document.querySelectorAll('.hud-pill[data-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-toggle');
      if (IS_POPOUT && hasOpenerSync && window.opener && !window.opener.closed && !isApplyingRemoteSync) {
        sendPopoutCommand('toggle', key);
        return;
      }
      state.toggles[key] = !state.toggles[key];
      if (key === 'floorWt' && state.toggles.floorWt && !state.toggles.cutaway) {
        state.toggles.cutaway = true;
      }
      syncHudToggles();
      bump();
    });
  });

  document.querySelectorAll('.cam-btn[data-cam]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var cam = btn.getAttribute('data-cam');
      Scene3D.setCameraView(cam, state);
      syncHudToggles();
      bump();
    });
  });

  if ($('btnQuadrayTetra')) {
    $('btnQuadrayTetra').addEventListener('click', function () {
      state.toggles.quadrayTetra = state.toggles.quadrayTetra === false;
      syncHudToggles();
      bump();
    });
  }

  function setTwinMode(mode, keepMorph) {
    state.twinMode = mode;
    state.toggles.syzygy = (mode !== 'off');
    if (!keepMorph) {
      var km = (Engine && typeof Engine.kleinMorphFromMode === 'function')
        ? Engine.kleinMorphFromMode(mode)
        : (mode === 'off' ? 0 : (mode === 'antipodal' ? 1 : (mode === 'conjugate' ? 2 : 3)));
      state.kleinMorph = km;
      var kmEl = $('kleinMorphSlider');
      if (kmEl) kmEl.value = String(km);
      var kmOut = $('kleinMorphOut');
      if (kmOut && Engine && Engine.kleinV4State) kmOut.textContent = Engine.kleinV4State(km).label;
      if (ModMatrix && typeof ModMatrix.captureBase === 'function') {
        ModMatrix.captureBase(state, 'kleinMorph');
      }
    }
    document.querySelectorAll('.seg-btn[data-twin]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-twin') === mode);
    });
    bump();
  }
  document.querySelectorAll('.seg-btn[data-twin]').forEach(function (btn) {
    btn.addEventListener('click', function () { setTwinMode(btn.getAttribute('data-twin')); });
  });

  // Magnifier zoom & focus chips
  function syncMagChips() {
    document.querySelectorAll('.mag-chip[data-zoom]').forEach(function (b) {
      b.classList.toggle('active', parseInt(b.getAttribute('data-zoom'), 10) === state.magZoom);
    });
    document.querySelectorAll('.mag-chip[data-focus]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-focus') === state.magFocus);
    });
  }
  document.querySelectorAll('.mag-chip[data-zoom]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.magZoom = parseInt(btn.getAttribute('data-zoom'), 10);
      syncMagChips();
      bump();
    });
  });
  document.querySelectorAll('.mag-chip[data-focus]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.magFocus = btn.getAttribute('data-focus');
      syncMagChips();
      bump();
    });
  });

  // Dock Tabs
  function setActiveTab(tabId) {
    if (tabId !== 'guide') lastNonGuideTab = tabId;
    state.activeTab = tabId;
    // Automation/UX hook: lets CSS give the Agent/Mod/Guide dock its extra height (additive).
    if (document.body) document.body.setAttribute('data-agent-active-tab', tabId);
    if ($('btnThesis')) $('btnThesis').classList.toggle('active', tabId === 'guide');
    document.querySelectorAll('.dock-tab[data-tab]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-tab') === tabId);
    });
    document.querySelectorAll('.dock-pane').forEach(function (pane) {
      pane.classList.toggle('active', pane.id === 'tab-' + tabId);
    });
    bump();
  }
  document.querySelectorAll('.dock-tab[data-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () { setActiveTab(btn.getAttribute('data-tab')); });
  });

  // Bit Lab source selector
  document.querySelectorAll('.bit-src-btn[data-bitsrc]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.bitSource = btn.getAttribute('data-bitsrc');
      document.querySelectorAll('.bit-src-btn[data-bitsrc]').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      _bitCache = { x: '', y: '', z: '' };
      updateBitInspector();
    });
  });

  // Preset '!' Explainer Toggle (hidden by default; expands unclipped on demand)
  if ($('btnPatchNote') && $('patchNote')) {
    $('btnPatchNote').addEventListener('click', function () {
      var open = $('patchNote').hidden;
      $('patchNote').hidden = !open;
      $('btnPatchNote').classList.toggle('active', open);
      $('btnPatchNote').setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Coherent '? Guide' Introduction & 1-Click Live Demo System
  var lastNonGuideTab = 'scopes';
  var activeGuideIdx = 0;

  var GUIDE_CHAPTERS = [
    {
      num: '01',
      title: 'The Hollow Vessel & 4-Bit Orbit',
      sub: 'Invariant carrier V = 4/3·π(R³ − r³) & 1000 ↔ 0001',
      formula: 'V = 4/3·π(R³ − r³)',
      body: '<p><b>The Ramanujan Chime</b> treats the outer sphere <code>R</code> (<code>OSC A</code>) and inner cavity <code>r</code> (<code>OSC B</code>) as an invariant 3D wavetable vessel. Trajectories are classified live into four zones: <code>ON SPHERE</code>, <code>IN SHELL</code>, <code>IN CAVITY</code>, and <code>OUTSIDE</code>.</p>' +
        '<p>On the default <b>Four-Bit Orbit</b> patch, binary palindromes <code>1000₂ (8)</code> and <code>0001₂ (1)</code> orbit in quadrature across the Front <code>f(x)</code> meridian and Top <code>XZ</code> equator around the inscribed Quadray tetrahedron.</p>' +
        '<div class="guide-try-box"><b>Try this:</b> Click <code>Front f(x)</code> or <code>Top XZ</code> in the 4-Bit card, or click the <code>!</code> button beside the preset menu for any patch\'s full note.</div>',
      run: function () {
        if (ModMatrix && ModMatrix.clearRoutes) ModMatrix.clearRoutes();
        setLockVolumeMode(false);
        applyPreset(12);
        state.toggles.cutaway = false;
        state.toggles.fourBitOrbit = true;
        state.toggles.resonanceMode = true;
        state.toggles.strobeN = false;
        state.toggles.animate = true;
        Scene3D.setCameraView('iso', state);
        syncHudToggles();
        bump();
      }
    },
    {
      num: '02',
      title: 'Two Twins & Analytic Morlet Helix',
      sub: 'Polarity null (−P) vs. Conjugate mirror (P̄)',
      formula: 'P + P̄ = 2·Re(P)',
      body: '<p>Every signal carries two distinct symmetries in the topbar <b>Twin</b> bar: <b>Antipodal</b> <code>−P = (−x, −y, −z)</code> is a 180° polarity flip (audio null test <code>P + (−P) = 0</code>), while <b>Conjugate</b> <code>P̄ = (x, −y, z)</code> flips the quadrature axis so <code>P + P̄</code> cancels imaginary phase and isolates the real trace.</p>' +
        '<p>On <b>Analytic Morlet ψ(t)</b>, slicing the cutaway shell reveals the complex Gaussian-windowed carrier spiraling smoothly through the vessel.</p>' +
        '<div class="guide-try-box"><b>Try this:</b> Toggle <code>−P Null</code> vs. <code>P̄ Conj</code> in the topbar, then switch to <b>1 · Scopes</b> to watch the quadrature cancellation live.</div>',
      run: function () {
        if (ModMatrix && ModMatrix.clearRoutes) ModMatrix.clearRoutes();
        setLockVolumeMode(false);
        applyPreset(5);
        state.toggles.cutaway = true;
        state.toggles.fourBitOrbit = false;
        state.toggles.resonanceMode = true;
        state.toggles.animate = true;
        setTwinMode('both');
        Scene3D.setCameraView('iso', state);
        syncHudToggles();
        bump();
      }
    },
    {
      num: '03',
      title: 'Dual-Sphere Resonance & Auto z(t)',
      sub: 'Constant-volume Lock V, 1:2:2 lock & Archimedes slice',
      formula: 'A_ring(z) = π(R² − r²)',
      body: '<p>With <b>Lock V</b> active, expanding Cavity <code>r</code> grows Outer <code>R = (r³ + R₀³)^(1/3)</code> with radial Jacobian <code>dR/dr = η²</code>, behaving like a constant-energy DAW time-stretcher. At <code>η = 0.50</code>, outer, inner, and shell-wall modes lock in an exact <code>1 : 2 : 2</code> triple octave.</p>' +
        '<p>Across <code>|z| ≤ r</code>, Archimedes\' slice theorem guarantees the hollow ring has strictly constant cross-sectional area. Even better: <b>Auto z(t)</b> is now both a <b>drop target</b> and a <b>modulator source</b> inside <code>5 · Mod &amp; Logic</code>!</p>' +
        '<div class="guide-try-box"><b>Try this:</b> Load this demo to let <code>Auto z(t)</code> drive Phase, Order N, and Partials K live—then open <b>5 · Mod &amp; Logic</b> to tweak its depth or drag <code>Slice z(t)</code> to another slider.</div>',
      run: function () {
        applyPreset(12);
        state.r = 1.0;
        state.rIn = 0.5;
        syncParamUI();
        setLockVolumeMode(true);
        state.toggles.cutaway = true;
        state.toggles.resonanceMode = true;
        state.toggles.animate = true;
        state.archimedesAuto = true;
        if ($('btnArchAuto')) $('btnArchAuto').classList.add('active');
        if (ModMatrix && ModMatrix.captureBase) ModMatrix.captureBase(state);
        if (ModMatrix && ModMatrix.applyPreset) ModMatrix.applyPreset('autoZDrive');
        syncHudToggles();
        bump();
      }
    },
    {
      num: '04',
      title: 'Float32 Precision & tan() Sentinels',
      sub: 'IEEE-754 24-bit mantissa, 0x40490FDB & Ramanujan k=0',
      formula: 'π_f32 = 0x40490FDB',
      body: '<p>All formulas run through <code>Math.fround()</code> so the browser and Node share exact 32-bit DSP float precision (~144.5 dB floor). Ramanujan\'s 1914 <code>1/π</code> series converges ~208 dB per term—locking all 32 bits of <code>π</code> on <code>k = 0</code> alone.</p>' +
        '<p>On the <b>TANGENT</b> patch, vertical asymptotes escape the sphere (<code>OUTSIDE</code>) toward <code>±∞</code>, letting you inspect live IEEE-754 sign, exponent, and mantissa bits in real time.</p>' +
        '<div class="guide-try-box"><b>Try this:</b> Jump to <b>4 · Bit Lab</b> and switch between <code>Active (P / Twin)</code> and <code>Ramanujan k=0 vs π</code>, or check <b>2 · Harmonics</b> for the convergence curve.</div>',
      run: function () {
        if (ModMatrix && ModMatrix.clearRoutes) ModMatrix.clearRoutes();
        setLockVolumeMode(false);
        applyPreset(11);
        state.toggles.cutaway = false;
        state.toggles.fourBitOrbit = true;
        state.toggles.animate = true;
        Scene3D.setCameraView('iso', state);
        syncHudToggles();
        bump();
      }
    },
    {
      num: '05',
      title: 'Parent-Clock LFO & Entanglement',
      sub: 'Zero-drift click-and-drag cables & logical gates',
      formula: 'LFO → φ → cos → z(t)',
      body: '<p>In <b>5 · Mod &amp; Logic</b>, every LFO and cross-parameter link runs off a single deterministic <b>Parent Clock</b> (synced to <code>playT</code> by default). Because evaluation runs in two topological passes, chains like <code>LFO 1 → Phase φ → cos(π·x) → Slice z/R</code> stay phase-locked forever—even while scrubbing <code>Φ</code> backward.</p>' +
        '<p>Logical rules like <code>Gate == 0x8</code> and <code>Gate |z|≤r</code> couple discrete 4-bit nibble zero-crossings and Archimedes plateau boundaries straight into synth parameters.</p>' +
        '<div class="guide-try-box"><b>Try this:</b> Open <b>5 · Mod &amp; Logic</b>, drag any glowing <code>(•)</code> handle onto a Left Rack slider or the floating <code>Auto z(t)</code> slider, or collapse panels with <code>«</code> / <code>▾</code> to stretch the 3D stage.</div>',
      run: function () {
        setLockVolumeMode(false);
        applyPreset(12);
        state.toggles.fourBitOrbit = true;
        state.toggles.resonanceMode = true;
        state.toggles.strobeN = true;
        state.toggles.animate = true;
        if (ModMatrix && ModMatrix.captureBase) ModMatrix.captureBase(state);
        if (ModMatrix && ModMatrix.applyPreset) ModMatrix.applyPreset('entangled');
        Scene3D.setCameraView('iso', state);
        syncHudToggles();
        bump();
      }
    },
    {
      num: '06',
      title: 'Why "The Chime" — Circle of Fifths & Observed State',
      sub: 'Chromatic Z_12 cavity, Fifths/Fourths conjugation & key changes',
      formula: 'g = +7 (5ths) ↔ −7 ≡ +5 (4ths)',
      body: '<p>Think of the hollow cavity as <b>chromatic space</b> (<code>Order N = 12</code>): its four vessel snaps <code>.50</code>, <code>2/3</code>, <code>−3dB</code>, and <code>.75</code> are literally <b>Octave (2:1)</b>, <b>Fifth (3:2)</b>, <b>Tritone (√2:1)</b>, and <b>Fourth (4:3)</b>. Stepping clockwise by <code>+7 mod 12</code> walks the <b>Circle of Fifths</b>; its complex conjugate mirror <code>P̄</code> (<code>−7 ≡ +5 mod 12</code>) is the <b>Circle of Fourths</b> (Negative Harmony), while antipodal <code>−P</code> (<code>+6</code>) is the tritone axis.</p>' +
        '<p>Locking your eye onto <b>one moving vector</b> (<code>0001</code>) establishes an <b>Observed State</b> (tonic): modulating <code>Phase φ</code> shifts key signatures around the wheel, switching twins acts like a clef/inversion change, and their standing-wave sum <code>P + P̄</code> rings across the hollow shell like a struck <b>Chime</b>.</p>' +
        '<div class="guide-try-box"><b>Try this:</b> Load this demo (<code>N=12</code>, <code>η=2/3</code> Fifth lock, <code>Chime Fifths</code> matrix), fix your eyes on <code>0001</code> as <code>Phase φ</code> steps through the Circle of Fifths, then click <b>Invert</b> in <b>5 · Mod &amp; Logic</b> to flip into the Circle of Fourths!</div>',
      run: function () {
        setLockVolumeMode(false);
        applyPreset(12);
        state.r = 1.0;
        state.rIn = 0.67;
        state.orderN = 12;
        syncParamUI();
        setTwinMode('both');
        state.toggles.fourBitOrbit = true;
        state.toggles.resonanceMode = true;
        state.toggles.strobeN = true;
        state.toggles.animate = true;
        if (ModMatrix && ModMatrix.captureBase) ModMatrix.captureBase(state);
        if (ModMatrix && ModMatrix.applyPreset) ModMatrix.applyPreset('chimeFifths');
        Scene3D.setCameraView('iso', state);
        syncHudToggles();
        bump();
      }
    },
    {
      num: '07',
      title: 'Cutaway Floor Wavetable & MiniMeters 3D',
      sub: 'Volumetric 3D floor oscillator & 3D spectral dispersion',
      formula: 'Floor y = 0 · 2D EQ at z = 0',
      body: '<p>Seated directly along the equatorial <b>Cutaway Floor</b> (<code>y = 0</code>), the volumetric surface scales proportionally inside Outer <code>R</code> and Inner Cavity <code>r</code>—and swaps between two dual roles in one click inside <b>6 · Floor WT</b>:</p>' +
        '<p><b>1. 3D Wavetable</b> (GitWave aesthetic) sweeps a glowing golden active slice along <code>Auto z(t)</code> / <code>Slice z/R</code>. <b>2. MiniMeters 3D</b> turns the center <code>2D f(x)</code> slice into an animated equalizer with pitch/cents detection while radiating 3D spectral dispersion across the cavity.</p>' +
        '<div class="guide-try-box"><b>Try this:</b> Load this demo, then jump to <b>6 · Floor WT</b> to swap between <code>3D Wavetable</code> and <code>MiniMeters 3D</code>, sculpt <code>Depth / Disp / Size</code>, or click <code>♪ Chime Tone</code> to drive it with live Web Audio!</div>',
      run: function () {
        setLockVolumeMode(false);
        applyPreset(12);
        state.r = 1.0;
        state.rIn = 0.5;
        syncParamUI();
        state.floorMode = 'spectrogram';
        state.toggles.cutaway = true;
        state.toggles.floorWt = true;
        state.toggles.fourBitOrbit = false;
        state.toggles.resonanceMode = true;
        state.toggles.animate = true;
        Scene3D.setCameraView('iso', state);
        syncHudToggles();
        syncFloorUI();
        bump();
      }
    },
    {
      num: '08',
      title: 'Grover\'s Search & Colliding Blocks (π)',
      sub: '2D Hilbert rotation, Oracle P̄ reflection & π-counting bounces',
      formula: 'm* ≈ (π/4)·√N · θ = asin(1/√N)',
      body: '<p>An exact geometric simulation of <b>Grover\'s quantum search</b> and <b>3Blue1Brown\'s colliding blocks</b> on the Chime\'s unit circle (<code>X² + Y² = R²</code>). Flipping the target key\'s sign (or bouncing the small block off the wall) is literally the Chime\'s <b>Conjugate Twin</b> <code>P̄ = (x, −y)</code>; alternating it with diffusion rotates the state by <code>2θ</code> per step until hitting the top pole <code>|k⟩</code> in <code>≈ (π/4)√N</code> steps.</p>' +
        '<p>At <code>Order N = 16</code> (4-bit nibbles <code>0000..1111</code>), step 3 peaks at <b>96.1%</b> before harmonically overshooting. Switch the floating Rosetta Lens to <b>Blocks → π</b> to see <code>10:1</code> (10 hits) and <code>100:1</code> (31 hits → <code>3.1</code>) trace the exact zigzag chords!</p>' +
        '<div class="guide-try-box"><b>Try this:</b> Click <code>Step +1</code> or <code>Jump Peak</code> in the floating Rosetta card, toggle <code>Grover Chords / Orbit / Blocks → π</code>, or switch to <b>1 · Scopes</b> to watch the probability wave peak and overshoot.</div>',
      run: function () {
        if (ModMatrix && ModMatrix.clearRoutes) ModMatrix.clearRoutes();
        setLockVolumeMode(false);
        if (GroverLens && GroverLens.open) {
          GroverLens.open({ mode: 'chords', orderN: 16, K: 4, animate: true });
        }
      }
    }
  ];

  if (GroverLens && GroverLens.attach) {
    GroverLens.attach({
      getState: function () { return state; },
      apply: function (cfg) {
        if (cfg.formulas) {
          state.formulas.x = cfg.formulas.x;
          state.formulas.y = cfg.formulas.y;
          state.formulas.z = cfg.formulas.z;
          if ($('formulaX')) { $('formulaX').value = cfg.formulas.x; $('formulaX').classList.remove('invalid'); }
          if ($('formulaY')) { $('formulaY').value = cfg.formulas.y; $('formulaY').classList.remove('invalid'); }
          if ($('formulaZ')) { $('formulaZ').value = cfg.formulas.z; $('formulaZ').classList.remove('invalid'); }
          if ($('errX')) $('errX').textContent = '';
          if ($('errY')) $('errY').textContent = '';
          if ($('errZ')) $('errZ').textContent = '';
        }
        if (cfg.orderN != null) state.orderN = cfg.orderN;
        if (cfg.K != null) state.K = cfg.K;
        if (cfg.r != null) state.r = cfg.r;
        if (cfg.rIn != null) state.rIn = cfg.rIn;
        if (cfg.amp != null) state.amp = cfg.amp;
        state.presetIndex = Presets.list.length - 1;
        if ($('presetSelect')) $('presetSelect').value = String(state.presetIndex);
        if (cfg.twinMode) setTwinMode(cfg.twinMode);
        ['sliceGrid', 'cutaway', 'fourBitOrbit', 'resonanceMode', 'strobeN', 'magnifier', 'animate'].forEach(function (k) {
          if (cfg[k] != null) state.toggles[k] = !!cfg[k];
        });
        syncParamUI();
        syncHudToggles();
        if (cfg.camera) Scene3D.setCameraView(cfg.camera, state);
        bump();
      },
      setClock: function (t) {
        state.toggles.animate = false;
        state.playT = Engine.clamp(Number(t), 0, 1);
        syncHudToggles();
        bump();
      }
    });
  }

  function runGuideChapter(idx) {
    var ch = GUIDE_CHAPTERS[idx];
    if (!ch || !ch.run) return;
    if (ch.num !== '08' && GroverLens && GroverLens.close) {
      GroverLens.close();
    }
    ch.run();
  }

  function renderGuideUI() {
    var listEl = $('guideChapterList');
    if (!listEl) return;
    listEl.innerHTML = '';
    for (var i = 0; i < GUIDE_CHAPTERS.length; i++) {
      (function (idx, ch) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'guide-ch-btn' + (idx === activeGuideIdx ? ' active' : '');
        btn.innerHTML =
          '<span class="guide-ch-num">' + ch.num + '</span>' +
          '<span class="guide-ch-copy">' +
            '<span class="guide-ch-title">' + ch.title + '</span>' +
            '<span class="guide-ch-sub">' + ch.sub + '</span>' +
          '</span>' +
          '<span class="guide-ch-play">&#9654;</span>';
        btn.addEventListener('click', function () {
          activeGuideIdx = idx;
          renderGuideUI();
          runGuideChapter(idx);
        });
        listEl.appendChild(btn);
      })(i, GUIDE_CHAPTERS[i]);
    }

    var cur = GUIDE_CHAPTERS[activeGuideIdx] || GUIDE_CHAPTERS[0];
    if ($('guideStoryTitle')) $('guideStoryTitle').textContent = cur.num + ' · ' + cur.title;
    if ($('guideStoryFormula')) $('guideStoryFormula').textContent = cur.formula;
    if ($('guideStoryBody')) $('guideStoryBody').innerHTML = cur.body;
  }

  function toggleGuideTab() {
    if (state.activeTab === 'guide' && !dockCollapsed) {
      setActiveTab(lastNonGuideTab || 'scopes');
    } else {
      if (state.activeTab !== 'guide') lastNonGuideTab = state.activeTab;
      setDockCollapsed(false);
      setActiveTab('guide');
    }
  }

  if ($('btnThesis')) {
    $('btnThesis').addEventListener('click', toggleGuideTab);
  }
  if ($('btnGuideRun')) {
    $('btnGuideRun').addEventListener('click', function () {
      runGuideChapter(activeGuideIdx);
    });
  }
  if ($('btnGuidePrev')) {
    $('btnGuidePrev').addEventListener('click', function () {
      activeGuideIdx = (activeGuideIdx - 1 + GUIDE_CHAPTERS.length) % GUIDE_CHAPTERS.length;
      renderGuideUI();
      runGuideChapter(activeGuideIdx);
    });
  }
  if ($('btnGuideNext')) {
    $('btnGuideNext').addEventListener('click', function () {
      activeGuideIdx = (activeGuideIdx + 1) % GUIDE_CHAPTERS.length;
      renderGuideUI();
      runGuideChapter(activeGuideIdx);
    });
  }
  document.querySelectorAll('.guide-jump-btn[data-guide-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      setDockCollapsed(false);
      setActiveTab(btn.getAttribute('data-guide-tab'));
    });
  });
  renderGuideUI();

  // ---- §10 Cutaway Floor 3D Wavetable, MiniMeters 3D Spectrogram & Stage 5B Eikonal Tank ----
  var floorTank = null;
  function ensureFloorTank() {
    if (!floorTank && Engine && typeof Engine.createViscoelasticTank === 'function') {
      floorTank = Engine.createViscoelasticTank({ size: 56 });
      floorTank.injectPulse(0, 0, 1.15, 0.11);
    }
    return floorTank;
  }

  function syncFloorUI() {
    var on = !!(state.toggles && state.toggles.floorWt);
    var isSpec = state.floorMode === 'spectrogram';
    var isTank = state.floorMode === 'tank';
    var enBtn = $('btnFloorEnable');
    if (enBtn) {
      enBtn.classList.toggle('active', on);
      enBtn.innerHTML = on ? '&#9679; Floor Active' : '&#9679; Floor Off';
    }
    var dot = $('floorTabDot');
    if (dot) dot.classList.toggle('active', on);

    document.querySelectorAll('.floor-mode-btn[data-fmode]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-fmode') === state.floorMode);
    });
    if ($('floorTankBar')) $('floorTankBar').hidden = !isTank;
    document.querySelectorAll('.floor-tank-bnd[data-tbnd]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-tbnd') === (state.tankBoundary || 'osmosis'));
    });
    if ($('btnFloorTankRefract')) $('btnFloorTankRefract').classList.toggle('active', state.tankRefractive !== false);
    if ($('btnFloorTankRoll')) $('btnFloorTankRoll').classList.toggle('active', (state.fluidRoll || 0) > 0.05);
    if ($('floorSmoothLbl')) $('floorSmoothLbl').textContent = isSpec ? 'Disp' : (isTank ? 'Visc' : 'Smooth');
    if ($('floorModeTag')) $('floorModeTag').textContent = isSpec ? 'MINIMETERS 3D' : (isTank ? 'EIKONAL TANK' : 'WAVETABLE');
    if ($('floorScopeTitle')) {
      if (state.floorScopeView === 'itwave') {
        $('floorScopeTitle').innerHTML = 'ItWave 2D Slice Spectrogram &mdash; Fourier Re-Composition Morph &mu; on z = 0';
      } else if (state.floorScopeView === 'bitwave') {
        $('floorScopeTitle').innerHTML = 'BitWave 2D Register &mdash; Monotone-Cubic Spline (0x8 Zero-Crossing)';
      } else if (state.floorScopeView === 'pcm') {
        $('floorScopeTitle').innerHTML = 'RX 11-Style 2D PCM Needle Groove &mdash; Constant Cavity &amp; Zoom T';
      } else if (isTank) {
        $('floorScopeTitle').innerHTML = '2D Viscoelastic Eikonal Tank (Click/Drag Ripples) &amp; Propagation &part;u/&part;t';
      } else {
        $('floorScopeTitle').innerHTML = isSpec
          ? '2D MiniMeters Equalizer &mdash; Center 2D f(x) Slice &amp; 3D Cavity Dispersion'
          : '2D Active Slice &mdash; Synced to Auto z(t) &amp; Cutaway Floor';
      }
    }
    syncBitWaveUI();
    var iwOn = !!(state.toggles.itwaveSlice || (state.itwaveMorph || 0) > 1e-4 || state.floorScopeView === 'itwave');
    if ($('btnFloorItWaveToggle')) $('btnFloorItWaveToggle').classList.toggle('active', iwOn);
    if ($('floorItWaveBar')) $('floorItWaveBar').hidden = !iwOn;
    if ($('floorIwProfile')) $('floorIwProfile').value = state.itwaveProfile || 'physical-archive';
    if ($('btnFloorIwOutline')) $('btnFloorIwOutline').classList.toggle('active', state.itwaveOutline !== false);
    if ($('floorIwAxis')) $('floorIwAxis').value = state.itwaveAxis || 'auto';
    if ($('floorIwSlotDur') && document.activeElement !== $('floorIwSlotDur')) {
      $('floorIwSlotDur').value = String(Number(state.itwaveSlotDur || 0.45).toFixed(2));
    }
    document.querySelectorAll('.floor-iw-src[data-iwsrc]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-iwsrc') === (state.itwaveSourceMode || 'stft'));
    });
    document.querySelectorAll('.floor-iw-fmode[data-iwfmode]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-iwfmode') === (state.itwaveFrameMode || 'paged'));
    });
    document.querySelectorAll('.floor-iw-pal[data-iwpal]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-iwpal') === (state.itwavePalette || 'demod'));
    });
    document.querySelectorAll('.floor-iw-aspect[data-iwaspect]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-iwaspect') === (state.itwaveAspect || 'square'));
    });
    if ($('floorDepthSlider')) $('floorDepthSlider').value = String(state.floorDepth);
    if ($('floorDepthOut')) $('floorDepthOut').textContent = Math.round(state.floorDepth * 100) + '%';
    if ($('floorSmoothSlider')) $('floorSmoothSlider').value = String(state.floorSmooth);
    if ($('floorSmoothOut')) $('floorSmoothOut').textContent = Math.round(state.floorSmooth * 100) + '%';
    if ($('floorSizeSlider')) $('floorSizeSlider').value = String(state.floorSize);
    if ($('floorSizeOut')) $('floorSizeOut').textContent = Math.round(state.floorSize * 100) + '%';
    if ($('floorZoomSlider') && document.activeElement !== $('floorZoomSlider')) {
      $('floorZoomSlider').value = String(state.floorZoomLog);
    }
    if ($('floorZoomOut') && Engine.floorZoomSec && Engine.fmtZoomSec) {
      $('floorZoomOut').textContent = Engine.stateSpaceScale
        ? Engine.stateSpaceScale(state).timeLabel
        : Engine.fmtZoomSec(Engine.floorZoomSec(state.floorZoomLog));
    }
    updateSentinelReadout();
    document.querySelectorAll('.floor-scope-btn[data-fscope]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-fscope') === (state.floorScopeView || 'eq'));
    });
    if ($('floorBpmInput') && document.activeElement !== $('floorBpmInput')) {
      $('floorBpmInput').value = String(Math.round(state.floorBpm || 120));
    }
    if ($('floorBeatsSelect')) $('floorBeatsSelect').value = String(state.floorBeats || 4);
  }

  function fmtTwinVal(reg, width) {
    if (!reg) return '—';
    var h = reg.hex.length > 10 ? (reg.hex.slice(0, 8) + '…') : reg.hex;
    if (width <= 32) return '0x' + h + ' (' + reg.dec + ')';
    return '0x' + h + ' · p' + reg.popcount;
  }

  function updateFloorReadouts(field) {
    if (!field) return;
    if ($('floorPitchBadge')) $('floorPitchBadge').textContent = field.pitch ? field.pitch.label : '—';
    if ($('floorModeTag')) {
      $('floorModeTag').textContent = field.sourceLabel && field.sourceLabel !== 'SYNTH'
        ? field.sourceLabel
        : (field.mode === 'spectrogram' ? 'MINIMETERS 3D' : (field.mode === 'tank' ? 'EIKONAL TANK' : 'WAVETABLE'));
    }
    if (field.mode === 'tank' && field.tankMetrics) {
      if ($('floorTankAreaOut') && field.slice2d) $('floorTankAreaOut').textContent = field.slice2d.A.toFixed(2);
      if ($('floorTankTransOut')) $('floorTankTransOut').textContent = Math.round((field.tankMetrics.transmissionRatio || 0) * 100) + '%';
      if ($('floorTankVelOut')) $('floorTankVelOut').textContent = (field.tankMetrics.velRms || 0).toFixed(3);
    }

    var twinDec = (state.floorScopeView === 'bitwave' && field.bitwave && field.bitwave.twinDec)
      ? field.bitwave.twinDec
      : null;
    if ($('floorCavityReadouts') && $('floorTwinReadouts')) {
      $('floorCavityReadouts').hidden = !!twinDec;
      $('floorTwinReadouts').hidden = !twinDec;
    }
    if ($('floorInfoTitle')) {
      $('floorInfoTitle').textContent = twinDec ? 'Spherical Twin Decompiler' : 'Cavity & Time Window T';
    }
    if (twinDec) {
      if ($('bwTwinPOut')) {
        $('bwTwinPOut').textContent = fmtTwinVal(twinDec.P, twinDec.width);
        $('bwTwinPOut').title = '0x' + twinDec.P.hex + ' | dec ' + twinDec.P.decFull + ' | bin ' + twinDec.P.bin;
      }
      if ($('bwTwinConjOut')) {
        $('bwTwinConjOut').textContent = fmtTwinVal(twinDec.conj, twinDec.width);
        $('bwTwinConjOut').title = '0x' + twinDec.conj.hex + ' | dec ' + twinDec.conj.decFull + ' | bin ' + twinDec.conj.bin;
      }
      if ($('bwTwinNullOut')) {
        $('bwTwinNullOut').textContent = fmtTwinVal(twinDec.nullTwin, twinDec.width);
        $('bwTwinNullOut').title = '(' + twinDec.nullTwin.kind + ') 0x' + twinDec.nullTwin.hex + ' | dec ' + twinDec.nullTwin.decFull;
      }
      if ($('bwTwinObsLbl')) $('bwTwinObsLbl').textContent = 'Z · ' + twinDec.observed.label;
      if ($('bwTwinObsOut')) {
        $('bwTwinObsOut').textContent = fmtTwinVal(twinDec.observed, twinDec.width);
        $('bwTwinObsOut').title = '0x' + twinDec.observed.hex + ' | dec ' + twinDec.observed.decFull + ' | bin ' + twinDec.observed.bin;
      }
      if ($('bwTwinMetaOut')) {
        var meta = twinDec.thetaDeg.toFixed(0) + '° · k=' + twinDec.stepK + ' · Q' + twinDec.quadrant;
        if (twinDec.isNull) meta += ' · NULL';
        else if (twinDec.balanced) meta += ' · 50%★';
        $('bwTwinMetaOut').textContent = meta;
      }
      return;
    }

    if ($('floorWinOut')) {
      var wFmt = Engine.fmtZoomSec ? Engine.fmtZoomSec(field.windowSec) : (field.windowSec.toFixed(2) + 's');
      var cFmt = Engine.fmtZoomSec ? Engine.fmtZoomSec(field.cavityWindowSec) : (field.cavityWindowSec.toFixed(2) + 's');
      $('floorWinOut').textContent = wFmt + ' · Cav ' + cFmt;
    }
    if ($('floorVelOut')) {
      var v = field.floorVelocity || 0;
      $('floorVelOut').textContent = (v >= 10 ? v.toFixed(1) : v.toFixed(2)) + ' Ø/s';
    }
    if ($('floorDynOut')) {
      if (field.dynamics && isFinite(field.dynamics.rmsDb)) {
        $('floorDynOut').textContent = field.dynamics.rmsDb.toFixed(1) + ' dB · ' + field.dynamics.crestDb.toFixed(1) + ' dB CF';
      } else {
        $('floorDynOut').textContent = '— (' + (field.sourceLabel || 'synth').toLowerCase() + ')';
      }
    }
    if ($('floorPitchOut') && field.pitch) {
      var cs = (field.pitch.cents >= 0 ? '+' : '−') + Math.abs(field.pitch.cents) + '¢';
      $('floorPitchOut').textContent = field.pitch.note + ' (' + cs + ')';
    }
    if ($('floorIntOut') && field.syzygy) {
      $('floorIntOut').textContent = field.syzygy.ratioText + ' ' + field.syzygy.intervalName;
    }
  }

  if ($('btnFloorEnable')) {
    $('btnFloorEnable').addEventListener('click', function () {
      state.toggles.floorWt = !state.toggles.floorWt;
      if (state.toggles.floorWt && !state.toggles.cutaway) state.toggles.cutaway = true;
      syncHudToggles();
      syncFloorUI();
      bump();
    });
  }
  function exitBitWaveDisplay(opts) {
    opts = opts || {};
    if (opts.disableSync !== false) bwAutoSync = false;
    if (opts.clearFeed && BitWaveFeed) {
      BitWaveFeed.clear();
      if ($('floorBwInput')) $('floorBwInput').value = '';
    }
    if (opts.hideBar && $('floorBwBar')) $('floorBwBar').hidden = true;
    if (state.floorScopeView === 'bitwave') {
      state.floorScopeView = 'eq';
    }
  }

  document.querySelectorAll('.floor-mode-btn[data-fmode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.floorMode = btn.getAttribute('data-fmode') || 'wavetable';
      if (!state.toggles.floorWt) {
        state.toggles.floorWt = true;
        if (!state.toggles.cutaway) state.toggles.cutaway = true;
      }
      // Clicking MiniMeters 3D or Eikonal Tank (or switching modes when BitWave has no loaded feed) shows the main 2D scope
      if (state.floorMode === 'spectrogram' || state.floorMode === 'tank' || !(BitWaveFeed && BitWaveFeed.isActive && BitWaveFeed.isActive())) {
        if (state.floorScopeView === 'bitwave') state.floorScopeView = 'eq';
      }
      if (state.floorMode === 'tank') ensureFloorTank();
      syncHudToggles();
      syncFloorUI();
      bump();
    });
  });
  document.querySelectorAll('.floor-tank-bnd[data-tbnd]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.tankBoundary = btn.getAttribute('data-tbnd') === 'wavefold' ? 'wavefold' : 'osmosis';
      state.tankBoundaryBlend = state.tankBoundary === 'wavefold' ? 1.0 : 0.0;
      if (ModMatrix && typeof ModMatrix.captureBase === 'function') ModMatrix.captureBase(state, 'tankBoundaryBlend');
      syncFloorUI();
    });
  });
  if ($('btnFloorTankRefract')) {
    $('btnFloorTankRefract').addEventListener('click', function () {
      state.tankRefractive = !state.tankRefractive;
      state.tankRefractMix = state.tankRefractive ? 1.0 : 0.0;
      if (ModMatrix && typeof ModMatrix.captureBase === 'function') ModMatrix.captureBase(state, 'tankRefractMix');
      syncFloorUI();
    });
  }
  if ($('btnFloorTankRoll')) {
    $('btnFloorTankRoll').addEventListener('click', function () {
      state.fluidRoll = (state.fluidRoll || 0) > 0.05 ? 0.0 : 0.75;
      if (ModMatrix && typeof ModMatrix.captureBase === 'function') ModMatrix.captureBase(state, 'fluidRoll');
      syncFloorUI();
    });
  }
  if ($('btnFloorTankRipple')) {
    $('btnFloorTankRipple').addEventListener('click', function () {
      var tk = ensureFloorTank();
      if (tk) tk.injectPulse((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, 1.35, 0.09);
    });
  }
  if ($('btnFloorTankClear')) {
    $('btnFloorTankClear').addEventListener('click', function () {
      if (floorTank) floorTank.reset();
    });
  }
  if ($('floorDepthSlider')) {
    $('floorDepthSlider').addEventListener('input', function () {
      state.floorDepth = Engine.clamp(parseFloat($('floorDepthSlider').value) || 0.68, 0.15, 1.25);
      if (ModMatrix && typeof ModMatrix.captureBase === 'function') ModMatrix.captureBase(state, 'floorDepth');
      syncFloorUI();
    });
  }
  if ($('floorSmoothSlider')) {
    $('floorSmoothSlider').addEventListener('input', function () {
      state.floorSmooth = Engine.clamp(parseFloat($('floorSmoothSlider').value) || 0.52, 0, 1);
      if (ModMatrix && typeof ModMatrix.captureBase === 'function') ModMatrix.captureBase(state, 'floorSmooth');
      syncFloorUI();
    });
  }
  if ($('floorSizeSlider')) {
    $('floorSizeSlider').addEventListener('input', function () {
      state.floorSize = Engine.clamp(parseFloat($('floorSizeSlider').value) || 0.94, 0.45, 1);
      syncFloorUI();
    });
  }
  function prepareFloorForAudio() {
    exitBitWaveDisplay({ disableSync: true, hideBar: true });
    state.toggles.floorWt = true;
    state.toggles.cutaway = true;
    state.toggles.fourBitOrbit = false;
    state.floorMode = 'spectrogram';
    syncHudToggles();
    syncFloorUI();
  }
  if ($('btnFloorTone')) {
    $('btnFloorTone').addEventListener('click', function () {
      if (!FloorView) return;
      if (FloorView.getAudioMode && FloorView.getAudioMode() !== 'tone') prepareFloorForAudio();
      FloorView.toggleTone(state);
      syncFloorUI();
    });
  }
  if ($('btnFloorMic')) {
    $('btnFloorMic').addEventListener('click', function () {
      if (!FloorView) return;
      if (FloorView.getAudioMode && FloorView.getAudioMode() !== 'mic') prepareFloorForAudio();
      FloorView.toggleMic(function (msg) {
        if ($('floorModeTag')) $('floorModeTag').textContent = msg.toUpperCase();
      });
    });
  }
  if ($('btnFloorSys')) {
    $('btnFloorSys').addEventListener('click', function () {
      if (!FloorView) return;
      if (FloorView.getAudioMode && FloorView.getAudioMode() !== 'sys') prepareFloorForAudio();
      FloorView.toggleSystemAudio(function (msg) {
        if ($('floorModeTag')) $('floorModeTag').textContent = msg.toUpperCase();
      });
    });
  }
  function applyDetectedItWaveL2(l2) {
    if (!l2 || !l2.ok || !l2.fields) return;
    if (l2.profile) state.itwaveProfile = l2.profile;
    state.itwaveAxis = l2.fields.linearAxis ? 'linear' : 'log';
    if (l2.fields.slotDurS > 0.02) state.itwaveSlotDur = Engine.clamp(l2.fields.slotDurS, 0.05, 20);
    state.itwaveFrameMode = 'paged';
    state.toggles.itwaveSlice = true;
    state.toggles.sliceGrid = true;
    if ((state.itwaveMorph || 0) < 0.1) state.itwaveMorph = 1.0;
    syncParamUI();
    syncFloorUI();
    syncHudToggles();
    bump();
  }
  function handleFloorAudioFile(file) {
    if (!file || !FloorView) return;
    prepareFloorForAudio();
    FloorView.loadAudioFile(file, {
      onStatus: function (msg) {
        if ($('floorModeTag')) $('floorModeTag').textContent = msg.toUpperCase();
      },
      onLoaded: function (info) {
        if (info && info.bpm) state.floorBpm = info.bpm;
        snapFloorZoomToBeats();
        if (info && info.l2 && info.l2.ok && state.itwaveAutoL2 !== false) {
          applyDetectedItWaveL2(info.l2);
        }
      }
    });
  }
  // ItWave 2D Slice toolbar bindings
  if ($('btnFloorItWaveToggle')) {
    $('btnFloorItWaveToggle').addEventListener('click', function () {
      var next = !state.toggles.itwaveSlice;
      state.toggles.itwaveSlice = next;
      if (next) {
        state.toggles.sliceGrid = true;
        if ((state.itwaveMorph || 0) < 0.01) state.itwaveMorph = 1.0;
        state.floorScopeView = 'itwave';
      } else {
        state.itwaveMorph = 0;
        if (state.floorScopeView === 'itwave') state.floorScopeView = 'eq';
      }
      syncParamUI();
      syncFloorUI();
      syncHudToggles();
      bump();
    });
  }
  if ($('floorIwProfile')) {
    $('floorIwProfile').addEventListener('change', function () {
      state.itwaveProfile = $('floorIwProfile').value || 'physical-archive';
      bump();
    });
  }
  if ($('btnFloorIwOutline')) {
    $('btnFloorIwOutline').addEventListener('click', function () {
      state.itwaveOutline = !(state.itwaveOutline !== false);
      syncFloorUI();
      bump();
    });
  }
  if ($('floorIwAxis')) {
    $('floorIwAxis').addEventListener('change', function () {
      state.itwaveAxis = $('floorIwAxis').value || 'auto';
      bump();
    });
  }
  if ($('floorIwSlotDur')) {
    $('floorIwSlotDur').addEventListener('change', function () {
      var v = parseFloat($('floorIwSlotDur').value);
      if (isFinite(v)) state.itwaveSlotDur = Engine.clamp(v, 0.05, 20);
      syncFloorUI();
      bump();
    });
  }
  document.querySelectorAll('.floor-iw-src[data-iwsrc]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var nextSrc = btn.getAttribute('data-iwsrc') || 'stft';
      state.itwaveSourceMode = nextSrc;
      if (nextSrc === 'model' && state.itwavePalette === 'demod') state.itwavePalette = 'color';
      else if (nextSrc === 'stft' && state.itwavePalette === 'color') state.itwavePalette = 'demod';
      syncFloorUI();
      bump();
    });
  });
  document.querySelectorAll('.floor-iw-fmode[data-iwfmode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.itwaveFrameMode = btn.getAttribute('data-iwfmode') || 'paged';
      syncFloorUI();
      bump();
    });
  });
  document.querySelectorAll('.floor-iw-pal[data-iwpal]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.itwavePalette = btn.getAttribute('data-iwpal') || 'demod';
      syncFloorUI();
      bump();
    });
  });
  document.querySelectorAll('.floor-iw-aspect[data-iwaspect]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.itwaveAspect = btn.getAttribute('data-iwaspect') || 'square';
      syncFloorUI();
      bump();
    });
  });
  function handleItWaveAudioToggle() {
    if (!FloorView || typeof FloorView.toggleItWaveAudio !== 'function') return;
    // Only auto-engage the ItWave slice on an initial cold start (no audio loaded yet);
    // once audio is running, Sound/Mute is pure volume and NEVER clobbers 3D unwind (collapseLambda) or itwaveMorph!
    var hasLoadedAudio = !!(FloorView.hasFile && FloorView.hasFile() && FloorView.getAudioMode && FloorView.getAudioMode() === 'file');
    if (!hasLoadedAudio) {
      state.toggles.itwaveSlice = true;
      state.toggles.sliceGrid = true;
      if ((state.itwaveMorph || 0) < 0.05) state.itwaveMorph = 1.0;
    }
    FloorView.toggleItWaveAudio(state, {
      onLoaded: function () {
        syncParamUI();
        syncFloorUI();
        syncHudToggles();
        bump();
      }
    });
    syncParamUI();
    syncFloorUI();
    syncHudToggles();
    bump();
  }
  if ($('btnFloorIwDemo')) {
    $('btnFloorIwDemo').addEventListener('click', handleItWaveAudioToggle);
  }
  if ($('btnItWaveAudio')) {
    $('btnItWaveAudio').addEventListener('click', handleItWaveAudioToggle);
  }
  if ($('btnDockMute')) {
    $('btnDockMute').addEventListener('click', handleItWaveAudioToggle);
  }
  var bwAutoSync = false;
  var bwLastClip = '';

  function syncBitWaveUI(errMsg, errDetail) {
    var fd = (BitWaveFeed && typeof BitWaveFeed.getFeed === 'function') ? BitWaveFeed.getFeed() : null;
    var active = !!(fd && fd.active);
    var toggleBtn = $('btnFloorBwToggle');
    if (toggleBtn) toggleBtn.classList.toggle('active', active || bwAutoSync);
    var syncBtn = $('btnFloorBwSync');
    if (syncBtn) {
      syncBtn.classList.toggle('active', bwAutoSync);
      syncBtn.textContent = bwAutoSync ? 'Sync On' : 'Sync';
    }

    var badge = $('floorBwStatus');
    if (badge) {
      badge.classList.remove('live', 'err');
      if (errMsg) {
        badge.textContent = errMsg;
        badge.title = errDetail || errMsg;
        badge.classList.add('err');
      } else if (active) {
        var tag = fd.liveTransport === 'broadcast'
          ? ('BC LIVE · ' + fd.width + 'b')
          : (fd.liveTransport === 'sync'
            ? ('SYNC · ' + fd.width + 'b')
            : (fd.liveTransport === 'postMessage' ? ('MSG · ' + fd.width + 'b') : (fd.width + 'b · ' + fd.label)));
        badge.textContent = tag;
        badge.title = 'Loaded ' + fd.name + ' (' + fd.width + ' bits, Lane ' + fd.lane + ' ' + fd.label + ')';
        if (fd.liveTransport === 'broadcast' || fd.liveTransport === 'postMessage' || fd.liveTransport === 'sync' || bwAutoSync) {
          badge.classList.add('live');
        }
      } else {
        badge.textContent = bwAutoSync ? 'Sync Ready' : 'BW Ready';
        badge.title = bwAutoSync
          ? 'Auto-Sync active: copy a link in BitWave and switch back to this tab to update automatically'
          : 'Paste a BitWave #bw= share link, .bitwave JSON, or hex register — or enable Sync';
        if (bwAutoSync) badge.classList.add('live');
      }
    }

    var laneSel = $('floorBwLane');
    if (laneSel && active) {
      var wantKeys = fd.laneKeys && fd.laneKeys.length ? fd.laneKeys : ['1'];
      var curKeys = Array.from(laneSel.options).map(function (o) { return o.value; }).join(',');
      if (curKeys !== wantKeys.join(',')) {
        laneSel.innerHTML = '';
        for (var i = 0; i < wantKeys.length; i++) {
          var opt = document.createElement('option');
          opt.value = wantKeys[i];
          opt.textContent = 'L' + wantKeys[i];
          laneSel.appendChild(opt);
        }
      }
      laneSel.value = fd.lane || wantKeys[0];
    }
    document.querySelectorAll('.floor-bw-frame-btn[data-bwframe]').forEach(function (b) {
      var fr = b.getAttribute('data-bwframe');
      b.classList.toggle('active', fr === (active ? fd.frame : 'z'));
    });
    var twinCfg = (BitWaveFeed && typeof BitWaveFeed.getTwinConfig === 'function') ? BitWaveFeed.getTwinConfig() : null;
    if (twinCfg) {
      if ($('btnFloorBwTwin')) $('btnFloorBwTwin').classList.toggle('active', !!twinCfg.enabled);
      if ($('floorBwRule')) {
        $('floorBwRule').value = twinCfg.rule || 'twin';
      }
    }
    if ($('btnFloorBwBow')) $('btnFloorBwBow').classList.toggle('active', !!state.bowCrystallize);
  }

  function activateFloorForBitWave(switchScope) {
    if (FloorView && FloorView.getAudioMode && FloorView.getAudioMode() !== 'synth') {
      FloorView.stopAudio();
    }
    state.toggles.floorWt = true;
    state.toggles.cutaway = true;
    state.toggles.fourBitOrbit = false;
    if (switchScope !== false) state.floorScopeView = 'bitwave';
    syncHudToggles();
    syncFloorUI();
    bump();
  }

  function handleFloorBitWaveFile(file) {
    if (!file || !BitWaveFeed) return;
    var reader = new FileReader();
    reader.onload = function () {
      var res = BitWaveFeed.ingest(String(reader.result || ''), { transport: 'file', name: file.name || 'project.bitwave' });
      if (!res.ok) {
        if ($('floorBwBar')) $('floorBwBar').hidden = false;
        syncBitWaveUI('Parse error', res.error);
        return;
      }
      if ($('floorBwBar')) $('floorBwBar').hidden = false;
      activateFloorForBitWave(true);
    };
    reader.readAsText(file);
  }

  if ($('btnFloorBwToggle') && $('floorBwBar')) {
    $('btnFloorBwToggle').addEventListener('click', function () {
      var nextHidden = !$('floorBwBar').hidden;
      $('floorBwBar').hidden = nextHidden;
      if (nextHidden) {
        if (!(BitWaveFeed && BitWaveFeed.isActive && BitWaveFeed.isActive()) && state.floorScopeView === 'bitwave') {
          state.floorScopeView = 'eq';
          syncFloorUI();
        }
      } else if ($('floorBwInput')) {
        $('floorBwInput').focus();
      }
    });
  }
  function applyFloorBwInput(overrideRaw, transportMode, quietOnNoMatch) {
    if (!BitWaveFeed) return false;
    var raw = (overrideRaw != null ? String(overrideRaw) : ($('floorBwInput') ? $('floorBwInput').value : '')).trim();
    if (!raw) {
      if (!quietOnNoMatch) syncBitWaveUI('Paste #bw=/hex');
      return false;
    }
    var res = BitWaveFeed.ingest(raw, { transport: transportMode || 'paste' });
    if (!res.ok) {
      if (!quietOnNoMatch) syncBitWaveUI('Invalid link', res.error);
      return false;
    }
    if ($('floorBwInput') && overrideRaw != null) {
      $('floorBwInput').value = raw.length > 96 ? (raw.slice(0, 96) + '…') : raw;
    }
    activateFloorForBitWave(true);
    return true;
  }
  function pullBitWaveFromClipboard(transportMode, quietOnNoMatch) {
    if (!navigator.clipboard || !navigator.clipboard.readText) {
      if (!quietOnNoMatch) syncBitWaveUI('Use Ctrl+V', 'Clipboard API blocked on this origin — click the box and press Ctrl+V');
      if ($('floorBwInput') && !quietOnNoMatch) $('floorBwInput').focus();
      return;
    }
    navigator.clipboard.readText().then(function (txt) {
      var clean = String(txt || '').trim();
      if (!clean) {
        if (!quietOnNoMatch) syncBitWaveUI('Clip empty');
        return;
      }
      if (quietOnNoMatch && clean === bwLastClip) return;
      if (applyFloorBwInput(clean, transportMode, quietOnNoMatch)) {
        bwLastClip = clean;
      }
    }).catch(function () {
      if (!quietOnNoMatch) {
        syncBitWaveUI('Use Ctrl+V', 'Browser blocked clipboard read — paste directly into the box (auto-loads on Ctrl+V)');
        if ($('floorBwInput')) $('floorBwInput').focus();
      }
    });
  }
  if ($('btnFloorBwPaste')) {
    $('btnFloorBwPaste').addEventListener('click', function () {
      pullBitWaveFromClipboard('paste', false);
    });
  }
  if ($('btnFloorBwSync')) {
    $('btnFloorBwSync').addEventListener('click', function () {
      bwAutoSync = !bwAutoSync;
      syncBitWaveUI();
      if (bwAutoSync) pullBitWaveFromClipboard('sync', true);
    });
  }
  window.addEventListener('focus', function () {
    if (bwAutoSync) pullBitWaveFromClipboard('sync', true);
  });
  document.addEventListener('visibilitychange', function () {
    if (bwAutoSync && !document.hidden) pullBitWaveFromClipboard('sync', true);
  });
  if ($('btnFloorBwApply')) {
    $('btnFloorBwApply').addEventListener('click', function () { applyFloorBwInput(); });
  }
  if ($('floorBwInput')) {
    $('floorBwInput').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        applyFloorBwInput();
      }
    });
    $('floorBwInput').addEventListener('paste', function () {
      setTimeout(function () { applyFloorBwInput(); }, 0);
    });
  }
  if ($('btnFloorBwFile') && $('floorBwFileInput')) {
    $('btnFloorBwFile').addEventListener('click', function () {
      $('floorBwFileInput').value = '';
      $('floorBwFileInput').click();
    });
    $('floorBwFileInput').addEventListener('change', function () {
      var f = $('floorBwFileInput').files && $('floorBwFileInput').files[0];
      if (f) handleFloorBitWaveFile(f);
    });
  }
  if ($('floorBwLane')) {
    $('floorBwLane').addEventListener('change', function () {
      if (BitWaveFeed) BitWaveFeed.setLane($('floorBwLane').value);
    });
  }
  document.querySelectorAll('.floor-bw-frame-btn[data-bwframe]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (BitWaveFeed) BitWaveFeed.setFrame(btn.getAttribute('data-bwframe'));
    });
  });
  if ($('btnFloorBwTwin')) {
    $('btnFloorBwTwin').addEventListener('click', function () {
      if (!BitWaveFeed || !BitWaveFeed.getTwinConfig) return;
      var cur = BitWaveFeed.getTwinConfig();
      BitWaveFeed.setTwinConfig({ enabled: !cur.enabled });
      syncFloorUI();
    });
  }
  if ($('floorBwRule')) {
    $('floorBwRule').addEventListener('change', function () {
      if (!BitWaveFeed || !BitWaveFeed.setTwinConfig) return;
      BitWaveFeed.setTwinConfig({ enabled: true, rule: $('floorBwRule').value });
      syncFloorUI();
    });
  }
  document.querySelectorAll('.floor-bw-preset[data-bwpreset]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!BitWaveFeed) return;
      var pid = btn.getAttribute('data-bwpreset');
      BitWaveFeed.loadPreset(pid);
      if (pid === 'dipole8' && BitWaveFeed.setTwinConfig) {
        BitWaveFeed.setTwinConfig({ enabled: true });
      }
      activateFloorForBitWave(true);
    });
  });
  var lastBowCrystAt = 0;
  var lastBowHex = '';

  function runBowCrystallizeStep(forceNow) {
    if (!BitWaveFeed || !Engine.fourBitLockInYaw) return;
    var bowRes = Engine.fourBitLockInYaw(state, state.playT, {
      points: (state.points && state.points.length) ? state.points : undefined,
      sweepNibbles: 16,
      modular: !!state.toggles.strobeN,
      orderN: state.orderN,
      stride: state.n,
      gain: 1.8
    });
    if (bowRes && bowRes.extractedHex && (forceNow || bowRes.extractedHex !== lastBowHex)) {
      lastBowHex = bowRes.extractedHex;
      BitWaveFeed.ingest(lastBowHex, { transport: 'bow', name: 'Violin Bow 64b', preserveSelection: true });
      if (typeof BitWaveFeed.broadcastState === 'function') {
        BitWaveFeed.broadcastState(state, {
          hex: lastBowHex,
          widthBits: lastBowHex.length * 4,
          meta: {
            preset: presetIndexNow(),
            lambda: state.collapseLambda || 0,
            kappa: state.attractKappa || 0,
            contact: !!bowRes.cavityContact
          }
        });
      } else if (typeof BitWaveFeed.broadcastOut === 'function') {
        BitWaveFeed.broadcastOut(lastBowHex, {
          preset: presetIndexNow(),
          lambda: state.collapseLambda || 0,
          kappa: state.attractKappa || 0,
          contact: !!bowRes.cavityContact
        });
      }
      var inp = $('floorBwInput');
      if (inp && document.activeElement !== inp) inp.value = lastBowHex;
    }
  }

  if ($('btnFloorBwBow')) {
    $('btnFloorBwBow').addEventListener('click', function () {
      state.bowCrystallize = !state.bowCrystallize;
      if (state.bowCrystallize) {
        if ($('floorBwBar')) $('floorBwBar').hidden = false;
        runBowCrystallizeStep(true);
        activateFloorForBitWave(true);
      } else {
        syncBitWaveUI();
      }
    });
  }
  if ($('btnFloorBwExpand')) {
    $('btnFloorBwExpand').addEventListener('click', function () {
      if (!BitWaveFeed || !Engine.cavityCollapseProfile) return;
      var fd = BitWaveFeed.getFeed ? BitWaveFeed.getFeed() : null;
      var curHex = (fd && fd.active && fd.activeHex) ? fd.activeHex : '8ADEFEDA85210125';
      var col = Engine.cavityCollapseProfile(state, { hex: curHex, lambda: state.collapseLambda || 0, kappa: state.attractKappa || 0, bins: 32 });
      if (col && col.expandedHex) {
        BitWaveFeed.ingest(col.expandedHex, { transport: 'expand', name: 'Expanded ' + col.nextOuterBits + 'b', preserveSelection: true });
        if (typeof BitWaveFeed.broadcastState === 'function') {
          BitWaveFeed.broadcastState(state, {
            hex: col.expandedHex,
            widthBits: col.nextOuterBits,
            meta: {
              preset: presetIndexNow(),
              lambda: state.collapseLambda || 0,
              kappa: state.attractKappa || 0,
              expandedFromBits: col.registerBits,
              nextOuterBits: col.nextOuterBits
            }
          });
        } else if (typeof BitWaveFeed.broadcastOut === 'function') {
          BitWaveFeed.broadcastOut(col.expandedHex, { expandedFromBits: col.registerBits, nextOuterBits: col.nextOuterBits });
        }
        if ($('floorBwInput')) $('floorBwInput').value = col.expandedHex;
        activateFloorForBitWave(true);
      }
    });
  }
  if ($('btnFloorBwClear')) {
    $('btnFloorBwClear').addEventListener('click', function () {
      state.bowCrystallize = false;
      exitBitWaveDisplay({ disableSync: true, clearFeed: true, hideBar: true });
      syncFloorUI();
      bump();
    });
  }
  if (BitWaveFeed && typeof BitWaveFeed.subscribe === 'function') {
    BitWaveFeed.subscribe(function (fd) {
      if (fd && fd.active && (fd.liveTransport === 'broadcast' || fd.liveTransport === 'postMessage' || fd.liveTransport === 'api')) {
        if ($('floorBwBar')) $('floorBwBar').hidden = false;
        if (!state.toggles.floorWt) {
          activateFloorForBitWave(true);
          return;
        }
      }
      syncBitWaveUI();
    });
  }

  if ($('btnFloorUpload') && $('floorFileInput')) {
    $('btnFloorUpload').addEventListener('click', function () {
      // Pause clipboard Auto-Sync before opening OS file picker so closing the dialog doesn't re-pull an old BitWave link
      bwAutoSync = false;
      syncBitWaveUI();
      $('floorFileInput').value = '';
      $('floorFileInput').click();
    });
    $('floorFileInput').addEventListener('change', function () {
      var f = $('floorFileInput').files && $('floorFileInput').files[0];
      if (f) handleFloorAudioFile(f);
    });
  }
  if ($('tab-floorwt')) {
    $('tab-floorwt').addEventListener('dragover', function (ev) {
      ev.preventDefault();
      $('tab-floorwt').classList.add('drag-over');
    });
    $('tab-floorwt').addEventListener('dragleave', function () {
      $('tab-floorwt').classList.remove('drag-over');
    });
    $('tab-floorwt').addEventListener('drop', function (ev) {
      ev.preventDefault();
      $('tab-floorwt').classList.remove('drag-over');
      var f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
      if (!f) return;
      var nm = (f.name || '').toLowerCase();
      if (nm.endsWith('.bitwave') || nm.endsWith('.json')) {
        handleFloorBitWaveFile(f);
      } else {
        handleFloorAudioFile(f);
      }
    });
  }
  if ($('btnFloorFilePlay')) {
    $('btnFloorFilePlay').addEventListener('click', function () {
      if (FloorView && FloorView.toggleFilePlay) FloorView.toggleFilePlay();
    });
  }
  if ($('floorFileSeek')) {
    $('floorFileSeek').addEventListener('input', function () {
      if (FloorView && FloorView.seekFile) FloorView.seekFile(parseFloat($('floorFileSeek').value) || 0);
    });
  }
  if ($('btnFloorStop')) {
    $('btnFloorStop').addEventListener('click', function () {
      if (FloorView && FloorView.stopAudio) FloorView.stopAudio();
    });
  }
  function snapFloorZoomToBeats() {
    if (!Engine.floorZoomLogFromSec) return;
    var sec = (60 * (state.floorBeats || 4)) / Math.max(40, state.floorBpm || 120);
    state.floorZoomLog = Engine.floorZoomLogFromSec(sec);
    if (ModMatrix && ModMatrix.captureBase) ModMatrix.captureBase(state, 'floorZoomLog');
    syncFloorUI();
  }
  if ($('floorZoomSlider')) {
    $('floorZoomSlider').addEventListener('input', function () {
      state.xiLock = false;
      state.floorZoomLog = Engine.clamp(parseFloat($('floorZoomSlider').value) || 0.7295, 0, 1);
      if (ModMatrix && ModMatrix.captureBase) ModMatrix.captureBase(state, 'floorZoomLog');
      syncFloorUI();
      bump();
    });
  }
  document.querySelectorAll('.floor-scope-btn[data-fscope]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.floorScopeView = btn.getAttribute('data-fscope') || 'eq';
      if ($('floorBwBar')) {
        if (state.floorScopeView === 'bitwave') {
          $('floorBwBar').hidden = false;
        } else if (!(BitWaveFeed && BitWaveFeed.isActive && BitWaveFeed.isActive()) && !bwAutoSync) {
          $('floorBwBar').hidden = true;
        }
      }
      syncFloorUI();
    });
  });
  if ($('floorBpmInput')) {
    $('floorBpmInput').addEventListener('input', function () {
      var b = parseFloat($('floorBpmInput').value);
      if (isFinite(b)) {
        state.floorBpm = Engine.clamp(Math.round(b), 40, 240);
        snapFloorZoomToBeats();
      }
    });
  }
  if ($('floorBeatsSelect')) {
    $('floorBeatsSelect').addEventListener('change', function () {
      var bts = parseFloat($('floorBeatsSelect').value);
      if (isFinite(bts) && bts > 0) {
        state.floorBeats = bts;
        snapFloorZoomToBeats();
      }
    });
  }
  document.querySelectorAll('.floor-demo-btn[data-fdemo]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var d = btn.getAttribute('data-fdemo');
      if (d === 'mod') {
        setActiveTab('modlogic');
        return;
      }
      exitBitWaveDisplay({ disableSync: true, hideBar: true });
      state.toggles.cutaway = true;
      state.toggles.floorWt = true;
      state.toggles.fourBitOrbit = false;
      state.toggles.animate = true;
      if (d === 'wavetable') {
        state.floorMode = 'wavetable';
        state.floorDepth = 0.72;
        state.floorSmooth = 0.55;
      } else if (d === 'minimeters') {
        state.floorMode = 'spectrogram';
        state.floorDepth = 0.82;
        state.floorSmooth = 0.58;
      } else if (d === 'fifths') {
        state.floorMode = 'spectrogram';
        state.r = 1.0; state.rIn = 0.67; state.orderN = 12;
        syncParamUI();
        if (ModMatrix && ModMatrix.captureBase) ModMatrix.captureBase(state);
        if (ModMatrix && ModMatrix.applyPreset) ModMatrix.applyPreset('chimeFifths');
      }
      syncHudToggles();
      syncFloorUI();
      bump();
    });
  });
  syncFloorUI();

  $('clearTrace').addEventListener('click', function () { Lissajous2D.clearTrail(); });
  $('btnRefWaves').addEventListener('click', function () {
    state.toggles.refWaves = !state.toggles.refWaves;
    syncHudToggles();
    bump();
  });

  // ---- Presets Dropdown (with <optgroup> categories + Persistent User Presets) ----
  var USER_PRESETS_KEY = 'ramanujan-chime:user-presets:v1';
  var presetSelect = $('presetSelect');
  var userPresets = [];
  var activeUserPresetId = null;
  var userOptGroup = null;

  function loadUserPresetsFromStorage() {
    try {
      var raw = window.localStorage && window.localStorage.getItem(USER_PRESETS_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (item) {
        return item && typeof item === 'object' && typeof item.id === 'string' && typeof item.name === 'string' && item.patch;
      });
    } catch (e) {
      return [];
    }
  }

  function persistUserPresets() {
    try {
      if (window.localStorage) {
        window.localStorage.setItem(USER_PRESETS_KEY, JSON.stringify(userPresets));
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function findUserPreset(id) {
    for (var i = 0; i < userPresets.length; i++) {
      if (userPresets[i].id === id) return userPresets[i];
    }
    return null;
  }

  function rebuildUserPresetOptions() {
    if (!presetSelect) return;
    if (userOptGroup && userOptGroup.parentNode === presetSelect) {
      presetSelect.removeChild(userOptGroup);
    }
    userOptGroup = null;
    if (userPresets.length > 0) {
      userOptGroup = document.createElement('optgroup');
      userOptGroup.label = 'Saved Presets (' + userPresets.length + ')';
      userPresets.forEach(function (up) {
        var opt = document.createElement('option');
        opt.value = 'user:' + up.id;
        opt.textContent = '\u2605 ' + up.name;
        userOptGroup.appendChild(opt);
      });
      presetSelect.insertBefore(userOptGroup, presetSelect.firstChild);
    }
    if (activeUserPresetId && findUserPreset(activeUserPresetId)) {
      presetSelect.value = 'user:' + activeUserPresetId;
    }
    syncUserPresetControls();
  }

  function syncUserPresetControls(flashText) {
    var statusEl = $('savePresetStatus');
    var delBtn = $('btnDeletePreset');
    var saveBtn = $('btnSavePreset');
    var hasActive = !!(activeUserPresetId && findUserPreset(activeUserPresetId));
    if (delBtn) delBtn.hidden = !hasActive;
    if (saveBtn) {
      saveBtn.classList.toggle('has-saved', userPresets.length > 0);
      saveBtn.dataset.hintDetail = userPresets.length + ' saved preset' + (userPresets.length === 1 ? '' : 's');
    }
    if (statusEl) {
      statusEl.textContent = flashText || (userPresets.length + ' saved');
    }
  }

  function captureFullUserPatch() {
    var modSnap = (ModMatrix && typeof ModMatrix.exportState === 'function')
      ? ModMatrix.exportState()
      : null;
    var baseVals = (modSnap && modSnap.baseValues) ? modSnap.baseValues : {};
    function baseOrState(key) {
      if (modSnap && modSnap.routes && modSnap.routes.length && typeof baseVals[key] === 'number' && isFinite(baseVals[key])) {
        return baseVals[key];
      }
      if (key === 'phaseDeg') return (state.phaseRad || 0) * 180 / Math.PI;
      return state[key];
    }
    var togglesCopy = {};
    for (var tk in state.toggles) {
      if (hasOwn(state.toggles, tk)) togglesCopy[tk] = !!state.toggles[tk];
    }
    return {
      v: 1,
      basePreset: presetIndexNow(),
      formulas: { x: state.formulas.x, y: state.formulas.y, z: state.formulas.z },
      params: {
        r: baseOrState('r'),
        rIn: baseOrState('rIn'),
        amp: baseOrState('amp'),
        f: baseOrState('f'),
        K: baseOrState('K'),
        orderN: baseOrState('orderN'),
        a: baseOrState('a'),
        b: baseOrState('b'),
        n: baseOrState('n'),
        m: baseOrState('m'),
        k: baseOrState('k'),
        phaseDeg: baseOrState('phaseDeg')
      },
      twinMode: state.twinMode,
      bitSource: state.bitSource,
      magZoom: state.magZoom,
      magFocus: state.magFocus,
      lockVolume: !!state.lockVolume,
      lockedR0: state.lockedR0,
      stretchMode: state.stretchMode || 'off',
      sentinelOctave: state.sentinelOctave || 0,
      sentinelAuto: !!state.sentinelAuto,
      floorTimeOct: state.floorTimeOct || 0,
      floorZoomLog: baseOrState('floorZoomLog') != null ? baseOrState('floorZoomLog') : 0.7295,
      xiLock: !!state.xiLock,
      clefRoundM: state.clefRoundM || 0,
      lcsReduce: !!state.lcsReduce,
      tunerMode: state.tunerMode || 'ratio',
      helicalTurbine: !!state.helicalTurbine,
      collapseLambda: baseOrState('collapseLambda') || 0,
      attractKappa: baseOrState('attractKappa') || 0,
      itwaveMorph: baseOrState('itwaveMorph') || 0,
      itwaveProfile: state.itwaveProfile || 'mobile-air',
      itwaveAxis: state.itwaveAxis || 'auto',
      itwaveSlotDur: state.itwaveSlotDur || 0.45,
      itwaveFrameMode: state.itwaveFrameMode || 'paged',
      itwaveSourceMode: state.itwaveSourceMode || 'stft',
      itwaveOutline: state.itwaveOutline !== false,
      itwavePalette: state.itwavePalette || 'demod',
      itwaveAspect: state.itwaveAspect || 'square',
      bowCrystallize: !!state.bowCrystallize,
      floorMode: state.floorMode || 'wavetable',
      tankBoundary: state.tankBoundary || 'osmosis',
      tankBoundaryBlend: baseOrState('tankBoundaryBlend') != null ? baseOrState('tankBoundaryBlend') : 0.0,
      tankRefractive: state.tankRefractive !== false,
      tankRefractMix: baseOrState('tankRefractMix') != null ? baseOrState('tankRefractMix') : 1.0,
      tankExcite: baseOrState('tankExcite') != null ? baseOrState('tankExcite') : 0.0,
      fluidRoll: baseOrState('fluidRoll') != null ? baseOrState('fluidRoll') : 0.0,
      conductiveMode: state.conductiveMode || 'wave',
      conductiveModeBlend: baseOrState('conductiveModeBlend') != null ? baseOrState('conductiveModeBlend') : 0.0,
      conductiveBoundary: state.conductiveBoundary || 'osmosis',
      conductiveBoundaryBlend: baseOrState('conductiveBoundaryBlend') != null ? baseOrState('conductiveBoundaryBlend') : 0.0,
      conductiveHold: !!state.conductiveHold,
      conductiveHoldGate: baseOrState('conductiveHoldGate') != null ? baseOrState('conductiveHoldGate') : 0.0,
      conductiveViscosity: baseOrState('conductiveViscosity') != null ? baseOrState('conductiveViscosity') : 0.028,
      conductiveCoupling: baseOrState('conductiveCoupling') != null ? baseOrState('conductiveCoupling') : 0.09,
      foldCoupling: baseOrState('foldCoupling') != null ? baseOrState('foldCoupling') : 0.0,
      meshExcite: baseOrState('meshExcite') != null ? baseOrState('meshExcite') : 0.0,
      phase4dDeg: baseOrState('phase4dDeg') != null ? baseOrState('phase4dDeg') : 0.0,
      archDiffMorph: state.archDiffMorph != null ? state.archDiffMorph : null,
      archimedesAuto: state.archimedesAuto !== false,
      archimedesZNorm: state.archimedesZNorm || 0,
      toggles: togglesCopy,
      mod: modSnap
    };
  }

  function applyUserPreset(id) {
    var item = findUserPreset(id);
    if (!item || !item.patch) return false;
    var patch = item.patch;
    activeUserPresetId = item.id;
    isRestoringSlot = true;
    try {
      if (GroverLens && GroverLens.close) GroverLens.close();
      var baseIdx = (typeof patch.basePreset === 'number' && Presets.list[patch.basePreset]) ? patch.basePreset : 13;
      state.presetIndex = baseIdx;
      state.note = 'Saved Preset: ' + item.name + (patch.mod && patch.mod.routes && patch.mod.routes.length
        ? (' (' + patch.mod.routes.length + ' mod route' + (patch.mod.routes.length === 1 ? '' : 's') + ')')
        : '');
      if ($('patchNote')) $('patchNote').textContent = state.note;

      if (patch.formulas) {
        ['x', 'y', 'z'].forEach(function (axis) {
          if (patch.formulas[axis] != null) {
            state.formulas[axis] = String(patch.formulas[axis]);
            var inp = $('formula' + axis.toUpperCase());
            if (inp) {
              inp.value = state.formulas[axis];
              inp.classList.remove('invalid');
            }
            var err = $('err' + axis.toUpperCase());
            if (err) err.textContent = '';
          }
        });
      }

      var pr = patch.params || {};
      ['r', 'rIn', 'amp', 'f', 'K', 'orderN', 'a', 'b', 'n', 'm', 'k'].forEach(function (k) {
        if (typeof pr[k] === 'number' && isFinite(pr[k])) state[k] = pr[k];
      });
      if (typeof pr.phaseDeg === 'number' && isFinite(pr.phaseDeg)) setPhaseFromDeg(pr.phaseDeg);
      if (patch.twinMode) setTwinMode(patch.twinMode);
      if (patch.bitSource) setBitSourceUI(patch.bitSource);
      if (typeof patch.magZoom === 'number') state.magZoom = patch.magZoom;
      if (patch.magFocus) state.magFocus = patch.magFocus;
      state.lockVolume = !!patch.lockVolume;
      if (typeof patch.lockedR0 === 'number' && isFinite(patch.lockedR0)) state.lockedR0 = patch.lockedR0;
      state.stretchMode = patch.stretchMode || 'off';
      state.sentinelOctave = Engine.clamp(Math.round(patch.sentinelOctave || 0), -24, 64);
      state.sentinelAuto = !!patch.sentinelAuto;
      state.floorTimeOct = Engine.clamp(Math.round(patch.floorTimeOct || 0), -64, 24);
      state.floorZoomLog = (typeof patch.floorZoomLog === 'number' && isFinite(patch.floorZoomLog))
        ? Engine.clamp(patch.floorZoomLog, 0, 1) : 0.7295;
      state.xiLock = !!patch.xiLock;
      state.clefRoundM = Engine.clamp(Math.round(patch.clefRoundM || 0), 0, 12);
      state.lcsReduce = !!patch.lcsReduce;
      state.tunerMode = (patch.tunerMode === 'note') ? 'note' : 'ratio';
      state.helicalTurbine = !!patch.helicalTurbine;
      if ($('btnArchHelix')) $('btnArchHelix').classList.toggle('active', !!state.helicalTurbine);
      state.collapseLambda = (typeof patch.collapseLambda === 'number' && isFinite(patch.collapseLambda))
        ? Engine.clamp(patch.collapseLambda, 0, 1) : 0;
      state.attractKappa = (typeof patch.attractKappa === 'number' && isFinite(patch.attractKappa))
        ? Engine.clamp(patch.attractKappa, 0, 1) : 0;
      state.itwaveMorph = (typeof patch.itwaveMorph === 'number' && isFinite(patch.itwaveMorph))
        ? Engine.clamp(patch.itwaveMorph, 0, 1) : 0;
      if (patch.itwaveProfile) state.itwaveProfile = patch.itwaveProfile;
      if (patch.itwaveAxis) state.itwaveAxis = patch.itwaveAxis;
      if (typeof patch.itwaveSlotDur === 'number' && isFinite(patch.itwaveSlotDur)) {
        state.itwaveSlotDur = Engine.clamp(patch.itwaveSlotDur, 0.05, 20);
      }
      if (patch.itwaveFrameMode) state.itwaveFrameMode = patch.itwaveFrameMode;
      if (patch.itwaveSourceMode) state.itwaveSourceMode = patch.itwaveSourceMode;
      if (patch.itwaveOutline != null) state.itwaveOutline = !!patch.itwaveOutline;
      if (patch.itwavePalette) state.itwavePalette = patch.itwavePalette;
      if (patch.itwaveAspect) state.itwaveAspect = patch.itwaveAspect;
      state.bowCrystallize = !!patch.bowCrystallize;
      if ($('btnFloorBwBow')) $('btnFloorBwBow').classList.toggle('active', !!state.bowCrystallize);
      state.floorMode = (patch.floorMode === 'spectrogram' || patch.floorMode === 'tank') ? patch.floorMode : 'wavetable';
      state.tankBoundary = (patch.tankBoundary === 'wavefold') ? 'wavefold' : 'osmosis';
      state.tankBoundaryBlend = (typeof patch.tankBoundaryBlend === 'number' && isFinite(patch.tankBoundaryBlend))
        ? Engine.clamp(patch.tankBoundaryBlend, 0, 1) : (state.tankBoundary === 'wavefold' ? 1.0 : 0.0);
      state.tankRefractive = patch.tankRefractive !== false;
      state.tankRefractMix = (typeof patch.tankRefractMix === 'number' && isFinite(patch.tankRefractMix))
        ? Engine.clamp(patch.tankRefractMix, 0, 1) : (state.tankRefractive ? 1.0 : 0.0);
      state.tankExcite = (typeof patch.tankExcite === 'number' && isFinite(patch.tankExcite))
        ? Engine.clamp(patch.tankExcite, -1, 1) : 0.0;
      state.fluidRoll = (typeof patch.fluidRoll === 'number' && isFinite(patch.fluidRoll))
        ? Engine.clamp(patch.fluidRoll, 0, 1) : 0.0;
      state.conductiveMode = (patch.conductiveMode === 'diffusion') ? 'diffusion' : 'wave';
      state.conductiveModeBlend = (typeof patch.conductiveModeBlend === 'number' && isFinite(patch.conductiveModeBlend))
        ? Engine.clamp(patch.conductiveModeBlend, 0, 1) : (state.conductiveMode === 'diffusion' ? 1.0 : 0.0);
      state.conductiveBoundary = (patch.conductiveBoundary === 'wavefold') ? 'wavefold' : 'osmosis';
      state.conductiveBoundaryBlend = (typeof patch.conductiveBoundaryBlend === 'number' && isFinite(patch.conductiveBoundaryBlend))
        ? Engine.clamp(patch.conductiveBoundaryBlend, 0, 1) : (state.conductiveBoundary === 'wavefold' ? 1.0 : 0.0);
      state.conductiveHold = !!patch.conductiveHold;
      state.conductiveHoldGate = (typeof patch.conductiveHoldGate === 'number' && isFinite(patch.conductiveHoldGate))
        ? Engine.clamp(patch.conductiveHoldGate, 0, 1) : (state.conductiveHold ? 1.0 : 0.0);
      state.conductiveViscosity = (typeof patch.conductiveViscosity === 'number' && isFinite(patch.conductiveViscosity))
        ? Engine.clamp(patch.conductiveViscosity, 0.002, 0.16) : 0.028;
      state.conductiveCoupling = (typeof patch.conductiveCoupling === 'number' && isFinite(patch.conductiveCoupling))
        ? Engine.clamp(patch.conductiveCoupling, 0, 0.18) : 0.09;
      state.foldCoupling = (typeof patch.foldCoupling === 'number' && isFinite(patch.foldCoupling))
        ? Engine.clamp(patch.foldCoupling, -1, 1) : 0.0;
      state.meshExcite = (typeof patch.meshExcite === 'number' && isFinite(patch.meshExcite))
        ? Engine.clamp(patch.meshExcite, -1, 1) : 0.0;
      state.phase4dDeg = (typeof patch.phase4dDeg === 'number' && isFinite(patch.phase4dDeg))
        ? Engine.clamp(patch.phase4dDeg, -180, 180) : 0.0;
      state.archDiffMorph = (typeof patch.archDiffMorph === 'number' && isFinite(patch.archDiffMorph))
        ? Engine.clamp(patch.archDiffMorph, -1, 1) : null;
      if (state.floorMode === 'tank') ensureFloorTank();
      if (typeof syncFloorUI === 'function') syncFloorUI();
      state.archimedesAuto = patch.archimedesAuto !== false;
      if (typeof patch.archimedesZNorm === 'number' && isFinite(patch.archimedesZNorm)) {
        state.archimedesZNorm = Engine.clamp(patch.archimedesZNorm, -1, 1);
      }
      if ($('btnArchAuto')) $('btnArchAuto').classList.toggle('active', !!state.archimedesAuto);

      if (patch.toggles && typeof patch.toggles === 'object') {
        for (var tk in patch.toggles) {
          if (hasOwn(state.toggles, tk)) state.toggles[tk] = !!patch.toggles[tk];
        }
      }

      if (ModMatrix && typeof ModMatrix.importState === 'function') {
        ModMatrix.importState(patch.mod || null, state);
      }

      syncParamUI();
      syncHudToggles();
      syncMagChips();
      if (presetSelect) presetSelect.value = 'user:' + item.id;
      syncUserPresetControls('Loaded "' + item.name + '"');
    } finally {
      isRestoringSlot = false;
    }
    if (slots && state.activeSlot) slots[state.activeSlot] = captureSnapshot();
    if (ChimeRack && ChimeRack.refresh) ChimeRack.refresh();
    bump();
    return true;
  }

  function defaultSuggestedPresetName() {
    if (activeUserPresetId) {
      var cur = findUserPreset(activeUserPresetId);
      if (cur) return cur.name;
    }
    var base = presetNameNow().split(' — ')[0] || 'Custom Patch';
    var tag = (state.toggles.strobeN && state.orderN) ? (' N=' + Math.round(state.orderN)) : '';
    return base.slice(0, 32) + tag;
  }

  function saveCurrentAsUserPreset(rawName) {
    var name = String(rawName || '').trim() || defaultSuggestedPresetName();
    var patch = captureFullUserPatch();
    var existing = null;
    for (var i = 0; i < userPresets.length; i++) {
      if (userPresets[i].name.toLowerCase() === name.toLowerCase()) {
        existing = userPresets[i];
        break;
      }
    }
    if (existing) {
      existing.name = name;
      existing.patch = patch;
      existing.updatedAt = Date.now();
      activeUserPresetId = existing.id;
    } else {
      var id = 'up-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e4).toString(36);
      userPresets.unshift({ id: id, name: name, patch: patch, updatedAt: Date.now() });
      activeUserPresetId = id;
    }
    var ok = persistUserPresets();
    rebuildUserPresetOptions();
    syncUserPresetControls(ok ? ('Saved "' + name + '"') : 'Saved (session only)');
    return activeUserPresetId;
  }

  var groupsMap = {};
  Presets.list.forEach(function (p, i) {
    var gName = p.group || 'Patches';
    if (!groupsMap[gName]) {
      var og = document.createElement('optgroup');
      og.label = gName;
      presetSelect.appendChild(og);
      groupsMap[gName] = og;
    }
    var opt = document.createElement('option');
    opt.value = String(i);
    opt.textContent = p.name;
    groupsMap[gName].appendChild(opt);
  });

  userPresets = loadUserPresetsFromStorage();
  rebuildUserPresetOptions();

  function applyPreset(idx) {
    var p = Presets.list[Number(idx)];
    if (!p) return;
    activeUserPresetId = null;
    syncUserPresetControls();
    state.presetIndex = Number(idx);
    if (presetSelect) presetSelect.value = String(idx);
    state.note = p.note || '';
    $('patchNote').textContent = state.note;

    if (!p.formulas) {
      $('formulaDrawer').open = true;
      return;
    }
    if (GroverLens && GroverLens.close) GroverLens.close();

    ['x', 'y', 'z'].forEach(function (axis) {
      var expr = p.formulas[axis];
      var input = $('formula' + axis.toUpperCase());
      input.value = expr;
      input.classList.remove('invalid');
      $('err' + axis.toUpperCase()).textContent = '';
      state.formulas[axis] = expr;
    });

    var pr = p.params || {};
    PARAM_DEFS.forEach(function (d) {
      if (pr[d.key] != null) {
        state[d.key] = pr[d.key];
        $(d.id).setAttribute('data-default', String(pr[d.key]));
      }
    });
    if (pr.phaseDeg != null) {
      $('phaseSlider').setAttribute('data-default', String(pr.phaseDeg));
      setPhaseFromDeg(pr.phaseDeg);
    }

    if (p.hints) {
      if (p.hints.sliceGrid != null) state.toggles.sliceGrid = p.hints.sliceGrid;
      if (p.hints.cutaway != null) state.toggles.cutaway = p.hints.cutaway;
      if (p.hints.surface != null) state.toggles.surface = p.hints.surface;
      if (p.hints.wireframe != null) state.toggles.wireframe = p.hints.wireframe;
      if (p.hints.conductiveMesh != null) state.toggles.conductiveMesh = p.hints.conductiveMesh;
      if (p.hints.grid != null) state.toggles.grid = p.hints.grid;
      if (p.hints.axes != null) state.toggles.axes = p.hints.axes;
      if (p.hints.radiusVec != null) state.toggles.radiusVec = p.hints.radiusVec;
      if (p.hints.realTrace != null) state.toggles.realTrace = p.hints.realTrace;
      if (p.hints.magnifier != null) state.toggles.magnifier = p.hints.magnifier;
      if (p.hints.fourBitOrbit != null) state.toggles.fourBitOrbit = p.hints.fourBitOrbit;
      if (p.hints.resonanceMode != null) state.toggles.resonanceMode = p.hints.resonanceMode;
      if (p.hints.seedFormula != null) state.toggles.seedFormula = p.hints.seedFormula;
      state.toggles.strobeN = !!p.hints.strobeN;
      if (p.hints.magFocus) state.magFocus = p.hints.magFocus;
      if (p.hints.twinMode) setTwinMode(p.hints.twinMode);
    }

    if (p.stateSpace) {
      if (p.stateSpace.sentinelOctave != null) state.sentinelOctave = Engine.clamp(Math.round(p.stateSpace.sentinelOctave), -24, 64);
      if (p.stateSpace.floorTimeOct != null) state.floorTimeOct = Engine.clamp(Math.round(p.stateSpace.floorTimeOct), -64, 24);
      if (p.stateSpace.floorZoomLog != null) state.floorZoomLog = Engine.clamp(Number(p.stateSpace.floorZoomLog), 0, 1);
      if (p.stateSpace.xiLock != null) state.xiLock = !!p.stateSpace.xiLock;
      if (typeof syncFloorUI === 'function') syncFloorUI();
    } else if (state._presetInjectedMod) {
      state.sentinelOctave = 0;
      state.floorTimeOct = 0;
      state.floorZoomLog = 0.7295;
      state.xiLock = false;
      if (typeof syncFloorUI === 'function') syncFloorUI();
    }

    if (p.itwave) {
      state.toggles.itwaveSlice = p.itwave.enabled !== false;
      if (p.itwave.profile) state.itwaveProfile = p.itwave.profile;
      if (p.itwave.axis) state.itwaveAxis = p.itwave.axis;
      if (p.itwave.slotDur != null) state.itwaveSlotDur = Engine.clamp(Number(p.itwave.slotDur), 0.05, 20);
      if (p.itwave.frameMode) state.itwaveFrameMode = p.itwave.frameMode;
      if (p.itwave.sourceMode) state.itwaveSourceMode = p.itwave.sourceMode;
      if (p.itwave.outline != null) state.itwaveOutline = !!p.itwave.outline;
      if (p.itwave.palette) state.itwavePalette = p.itwave.palette;
      if (p.itwave.aspect) state.itwaveAspect = p.itwave.aspect;
      if (p.itwave.floorWt != null) state.toggles.floorWt = !!p.itwave.floorWt;
      if (p.itwave.floorMode) state.floorMode = p.itwave.floorMode;
      if (p.itwave.floorScopeView) state.floorScopeView = p.itwave.floorScopeView;
      state._presetInjectedItWave = true;
      if (typeof syncFloorUI === 'function') syncFloorUI();
      if (p.itwave.tab && typeof setActiveTab === 'function') setActiveTab(p.itwave.tab);
    } else if (state._presetInjectedItWave) {
      state.phase4dDeg = 0;
      state.collapseLambda = 0;
      state.attractKappa = 0;
      state.itwaveMorph = 0;
      state.toggles.itwaveSlice = false;
      state.toggles.floorWt = false;
      state.floorMode = 'wavetable';
      if (state.floorScopeView === 'itwave') state.floorScopeView = 'eq';
      state._presetInjectedItWave = false;
      if (typeof syncFloorUI === 'function') syncFloorUI();
    }

    if (p.pde) {
      var pde = p.pde;
      if (pde.foldCoupling != null) state.foldCoupling = Engine.clamp(Number(pde.foldCoupling), -1, 1);
      if (pde.conductiveModeBlend != null) {
        state.conductiveModeBlend = Engine.clamp(Number(pde.conductiveModeBlend), 0, 1);
        state.conductiveMode = state.conductiveModeBlend >= 0.5 ? 'diffusion' : 'wave';
      }
      if (pde.conductiveBoundaryBlend != null) {
        state.conductiveBoundaryBlend = Engine.clamp(Number(pde.conductiveBoundaryBlend), 0, 1);
        state.conductiveBoundary = state.conductiveBoundaryBlend >= 0.5 ? 'wavefold' : 'osmosis';
      }
      if (pde.conductiveHoldGate != null) {
        state.conductiveHoldGate = Engine.clamp(Number(pde.conductiveHoldGate), 0, 1);
        state.conductiveHold = state.conductiveHoldGate >= 0.5;
      }
      if (pde.conductiveViscosity != null) state.conductiveViscosity = Engine.clamp(Number(pde.conductiveViscosity), 0.002, 0.16);
      if (pde.conductiveCoupling != null) state.conductiveCoupling = Engine.clamp(Number(pde.conductiveCoupling), 0, 0.18);
      if (pde.meshExcite != null) state.meshExcite = Engine.clamp(Number(pde.meshExcite), -1, 1);
      if (pde.kleinMorph != null) state.kleinMorph = Engine.clamp(Number(pde.kleinMorph), 0, 3);
      if (pde.kleinCosMorph != null) state.kleinCosMorph = Engine.clamp(Number(pde.kleinCosMorph), 0, 3);
      if (pde.floorWt != null) state.toggles.floorWt = !!pde.floorWt;
      if (pde.floorMode) {
        state.floorMode = pde.floorMode;
        if (state.floorMode === 'tank') ensureFloorTank();
      }
      if (pde.tankBoundaryBlend != null) {
        state.tankBoundaryBlend = Engine.clamp(Number(pde.tankBoundaryBlend), 0, 1);
        state.tankBoundary = state.tankBoundaryBlend >= 0.5 ? 'wavefold' : 'osmosis';
      }
      if (pde.tankRefractMix != null) {
        state.tankRefractMix = Engine.clamp(Number(pde.tankRefractMix), 0, 1);
        state.tankRefractive = state.tankRefractMix >= 0.5;
      }
      if (pde.tankExcite != null) state.tankExcite = Engine.clamp(Number(pde.tankExcite), -1, 1);
      if (pde.fluidRoll != null) state.fluidRoll = Engine.clamp(Number(pde.fluidRoll), 0, 1);
      if (pde.archSpec != null) state.toggles.archSpec = !!pde.archSpec;
      if (pde.archDiffMorph != null) {
        state.archDiffMorph = Engine.clamp(Number(pde.archDiffMorph), -1, 1);
        state.archSpecMode = state.archDiffMorph < -0.33 ? 'null' : (state.archDiffMorph > 0.33 ? 'sum' : 'mod');
      }
      state._presetInjectedPde = true;
      if (typeof syncFloorUI === 'function') syncFloorUI();
    } else if (state._presetInjectedPde) {
      state.foldCoupling = 0;
      state.conductiveModeBlend = 0;
      state.conductiveMode = 'wave';
      state.conductiveBoundaryBlend = 0;
      state.conductiveBoundary = 'osmosis';
      state.conductiveHoldGate = 0;
      state.conductiveHold = false;
      state.meshExcite = 0;
      state.tankBoundaryBlend = 0;
      state.tankBoundary = 'osmosis';
      state.tankRefractMix = 1;
      state.tankRefractive = true;
      state.tankExcite = 0;
      state.fluidRoll = 0;
      state.archDiffMorph = null;
      state.toggles.archSpec = false;
      state.toggles.floorWt = false;
      state.floorMode = 'wavetable';
      state.phase4dDeg = 0;
      state.collapseLambda = 0;
      state.attractKappa = 0;
      state.kleinCosMorph = 0;
      state._presetInjectedPde = false;
      if (typeof syncFloorUI === 'function') syncFloorUI();
    }

    syncParamUI();
    if (ModMatrix) {
      if (p.mod && typeof ModMatrix.importState === 'function') {
        ModMatrix.importState(p.mod, state);
        state._presetInjectedMod = true;
      } else {
        if (state._presetInjectedMod && typeof ModMatrix.clearRoutes === 'function') {
          ModMatrix.clearRoutes();
          state._presetInjectedMod = false;
        }
        if (typeof ModMatrix.captureBase === 'function') ModMatrix.captureBase(state);
      }
    }
    syncHudToggles();
    syncMagChips();
    if (slots && state.activeSlot && !isRestoringSlot) {
      slots[state.activeSlot] = captureSnapshot();
    }
    if (ChimeRack && ChimeRack.refresh) ChimeRack.refresh();
    bump();
  }

  presetSelect.addEventListener('change', function () {
    var val = presetSelect.value;
    if (val && val.indexOf('user:') === 0) {
      applyUserPreset(val.slice(5));
    } else {
      applyPreset(val);
    }
  });

  // ---- Save / Manage Persistent User Presets UI ----
  if ($('btnSavePreset') && $('savePresetBar')) {
    $('btnSavePreset').addEventListener('click', function () {
      var bar = $('savePresetBar');
      var opening = bar.hidden;
      bar.hidden = !opening;
      $('btnSavePreset').classList.toggle('active', opening);
      if (opening && $('savePresetName')) {
        $('savePresetName').value = defaultSuggestedPresetName();
        $('savePresetName').focus();
        $('savePresetName').select();
        syncUserPresetControls();
      }
    });
  }
  if ($('btnConfirmSavePreset')) {
    $('btnConfirmSavePreset').addEventListener('click', function () {
      var inp = $('savePresetName');
      saveCurrentAsUserPreset(inp ? inp.value : '');
    });
  }
  if ($('savePresetName')) {
    $('savePresetName').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        saveCurrentAsUserPreset($('savePresetName').value);
      } else if (ev.key === 'Escape') {
        ev.preventDefault();
        if ($('savePresetBar')) $('savePresetBar').hidden = true;
        if ($('btnSavePreset')) $('btnSavePreset').classList.remove('active');
      }
    });
  }
  if ($('btnDeletePreset')) {
    $('btnDeletePreset').addEventListener('click', function () {
      if (!activeUserPresetId) return;
      var removed = findUserPreset(activeUserPresetId);
      userPresets = userPresets.filter(function (u) { return u.id !== activeUserPresetId; });
      activeUserPresetId = null;
      persistUserPresets();
      rebuildUserPresetOptions();
      if (presetSelect) presetSelect.value = String(presetIndexNow());
      syncUserPresetControls(removed ? ('Deleted "' + removed.name + '"') : null);
    });
  }
  if ($('btnExportPresets')) {
    $('btnExportPresets').addEventListener('click', function () {
      if (!userPresets.length) {
        syncUserPresetControls('No saved presets yet');
        return;
      }
      try {
        var payload = JSON.stringify({ app: 'ramanujan-chime', schemaVersion: 1, presets: userPresets }, null, 2);
        var blob = new Blob([payload], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'ramanujan-chime-presets.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        syncUserPresetControls('Exported ' + userPresets.length + ' JSON');
      } catch (e) {
        syncUserPresetControls('Export failed');
      }
    });
  }
  if ($('btnImportPresets') && $('importPresetsFile')) {
    $('btnImportPresets').addEventListener('click', function () {
      $('importPresetsFile').value = '';
      $('importPresetsFile').click();
    });
    $('importPresetsFile').addEventListener('change', function () {
      var file = $('importPresetsFile').files && $('importPresetsFile').files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var doc = JSON.parse(String(reader.result || ''));
          var list = Array.isArray(doc) ? doc : (doc && Array.isArray(doc.presets) ? doc.presets : []);
          var added = 0;
          for (var i = 0; i < list.length; i++) {
            var item = list[i];
            if (!item || typeof item.name !== 'string' || !item.patch) continue;
            var exists = false;
            for (var j = 0; j < userPresets.length; j++) {
              if (userPresets[j].name.toLowerCase() === item.name.toLowerCase()) {
                userPresets[j].patch = item.patch;
                userPresets[j].updatedAt = Date.now();
                exists = true;
                break;
              }
            }
            if (!exists) {
              userPresets.push({
                id: item.id || ('up-' + Date.now().toString(36) + '-' + i),
                name: item.name,
                patch: item.patch,
                updatedAt: Date.now()
              });
            }
            added++;
          }
          persistUserPresets();
          rebuildUserPresetOptions();
          syncUserPresetControls('Imported ' + added + ' preset' + (added === 1 ? '' : 's'));
        } catch (e) {
          syncUserPresetControls('Invalid preset JSON');
        }
      };
      reader.readAsText(file);
    });
  }

  // ---- Canonical Sphere Snapshot + VST A/B/C Slots & URL Hash Sharing ----
  var SLOT_ORDER = ['A', 'B', 'C'];

  // Snapshot helpers are AgentCore delegates so the legacy #patch= bytes, the
  // VST slots and the CLI/MCP share one implementation (contract §1).
  function captureSnapshot() {
    if (!AgentCore || typeof AgentCore.captureSnapshot !== 'function') return null;
    return AgentCore.captureSnapshot(state, presetIndexNow());
  }

  function snapshotFromPreset(idx, extra) {
    if (!AgentCore || typeof AgentCore.snapshotFromPreset !== 'function') return null;
    return AgentCore.snapshotFromPreset(idx, extra);
  }

  function sampleSnapshotPoints(snap) {
    if (!AgentCore || typeof AgentCore.sampleSnapshotPoints !== 'function') return [];
    return AgentCore.sampleSnapshotPoints(snap);
  }

  function applySnapshot(d) {
    if (!d) return false;
    isRestoringSlot = true;
    try {
      if (d.p != null && Presets.list[d.p]) {
        presetSelect.value = String(d.p);
        state.presetIndex = Number(d.p);
        var prObj = Presets.list[d.p];
        state.note = prObj.note || '';
        $('patchNote').textContent = state.note;
        var prDefaults = prObj.params || {};
        PARAM_DEFS.forEach(function (def) {
          if (prDefaults[def.key] != null && $(def.id)) {
            $(def.id).setAttribute('data-default', String(prDefaults[def.key]));
          }
        });
        if (prDefaults.phaseDeg != null && $('phaseSlider')) {
          $('phaseSlider').setAttribute('data-default', String(prDefaults.phaseDeg));
        }
      }
      ['x', 'y', 'z'].forEach(function (axis) {
        var key = 'f' + axis;
        if (d[key] != null) {
          state.formulas[axis] = d[key];
          var inp = $('formula' + axis.toUpperCase());
          if (inp) {
            inp.value = d[key];
            inp.classList.remove('invalid');
          }
          var err = $('err' + axis.toUpperCase());
          if (err) err.textContent = '';
        }
      });
      ['r', 'rIn', 'amp', 'f', 'K', 'orderN', 'a', 'b', 'n', 'm', 'k'].forEach(function (k) {
        if (typeof d[k] === 'number') state[k] = d[k];
      });
      if (typeof d.ph === 'number') setPhaseFromDeg(d.ph);
      if (d.tw) setTwinMode(d.tw);
      if (d.cut != null) state.toggles.cutaway = !!d.cut;
      if (d.sg != null) state.toggles.sliceGrid = !!d.sg;
      if (d.mag != null) state.toggles.magnifier = !!d.mag;
      if (d.str != null) state.toggles.strobeN = !!d.str;
      if (d.fb != null) state.toggles.fourBitOrbit = !!d.fb;
      if (d.qt != null) state.toggles.quadrayTetra = !!d.qt;
      if (d.mf) state.magFocus = d.mf;
      if (typeof d.mz === 'number') state.magZoom = d.mz;
      syncParamUI();
      if (ModMatrix && typeof ModMatrix.captureBase === 'function') ModMatrix.captureBase(state);
      syncHudToggles();
      syncMagChips();
    } finally {
      isRestoringSlot = false;
    }
    bump();
    return true;
  }

  function syncSlotTooltips() {
    if (!slots) return;
    document.querySelectorAll('.abc-btn[data-slot]').forEach(function (btn) {
      var s = btn.getAttribute('data-slot');
      var snap = slots[s];
      var pName = (snap && Presets.list[snap.p]) ? Presets.list[snap.p].name : 'Custom Patch';
      var idx = SLOT_ORDER.indexOf(s) + 1;
      btn.title = 'Slot ' + s + ' — ' + pName + ' (R=' + (snap ? snap.r.toFixed(2) : '1.00') +
        ', r=' + (snap ? snap.rIn.toFixed(2) : '0.45') + ') [Alt+' + idx + ']';
    });
  }

  function syncSlotUI() {
    document.querySelectorAll('.abc-btn[data-slot]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-slot') === state.activeSlot);
    });
    var bar = $('abcBar');
    if (bar) bar.classList.toggle('copy-armed', copyArmed);
    var copyBtn = $('btnSlotCopy');
    if (copyBtn) {
      copyBtn.classList.toggle('armed', copyArmed);
      if (copyArmed) copyBtn.textContent = 'Paste \u2192 ?';
      else if (copyBtn.textContent === 'Paste \u2192 ?') copyBtn.textContent = 'Copy \u2192';
    }
    var ghostBtn = $('btnSlotGhost');
    if (ghostBtn) {
      ghostBtn.classList.toggle('active', !!state.toggles.ghostRef);
    }
    syncSlotTooltips();
  }

  function initSlots() {
    slots = {
      A: captureSnapshot(),
      B: snapshotFromPreset(5),                 // Analytic Morlet ψ(t) — 3D Conjugate Helix
      C: snapshotFromPreset(9, { orderN: 41 })  // Finite Field Torus Knot — Order N=41 Cavity
    };
    syncSlotUI();
  }

  function selectSlot(targetSlot) {
    if (!slots || !slots[targetSlot]) return;

    if (copyArmed) {
      copyArmed = false;
      if (targetSlot !== state.activeSlot) {
        var srcSlot = state.activeSlot;
        var cloned = JSON.parse(JSON.stringify(captureSnapshot()));
        slots[srcSlot] = captureSnapshot();
        state.ghostSlot = srcSlot;
        state.ghostPoints = (dirty === lastRendered && state.points && state.points.length)
          ? state.points.slice()
          : sampleSnapshotPoints(slots[srcSlot]);
        state.ghostRev = (state.ghostRev || 0) + 1;
        slots[targetSlot] = cloned;
        state.activeSlot = targetSlot;
        var copyBtn = $('btnSlotCopy');
        if (copyBtn) {
          copyBtn.textContent = 'Copied \u2192 ' + targetSlot;
          setTimeout(function () {
            if (!copyArmed && copyBtn) copyBtn.textContent = 'Copy \u2192';
          }, 1000);
        }
      }
      syncSlotUI();
      bump();
      return;
    }

    if (targetSlot === state.activeSlot) return;

    var prevSlot = state.activeSlot;
    slots[prevSlot] = captureSnapshot();
    state.ghostSlot = prevSlot;
    state.ghostPoints = (dirty === lastRendered && state.points && state.points.length)
      ? state.points.slice()
      : sampleSnapshotPoints(slots[prevSlot]);
    state.ghostRev = (state.ghostRev || 0) + 1;

    state.activeSlot = targetSlot;
    Lissajous2D.clearTrail();
    applySnapshot(slots[targetSlot]);
    syncSlotUI();
    if (ChimeRack && ChimeRack.refresh) ChimeRack.refresh();
  }

  function cycleSlot(dir) {
    var idx = SLOT_ORDER.indexOf(state.activeSlot);
    var next = SLOT_ORDER[(idx + dir + SLOT_ORDER.length) % SLOT_ORDER.length];
    selectSlot(next);
  }

  var SPAWN_PRESET_CYCLE = [4, 2, 7, 1, 6, 8, 3, 12];

  function spawnChime(opts) {
    opts = opts || {};
    var maxChimes = (ChimeRack && ChimeRack.MAX_CHIMES) ? ChimeRack.MAX_CHIMES : 8;
    var allKeys = (ChimeRack && ChimeRack.ALL_KEYS) ? ChimeRack.ALL_KEYS : ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    if (SLOT_ORDER.length >= maxChimes) return null;

    var nextKey = null;
    for (var i = 0; i < allKeys.length; i++) {
      if (SLOT_ORDER.indexOf(allKeys[i]) < 0) { nextKey = allKeys[i]; break; }
    }
    if (!nextKey) return null;

    // Ensure current active slot is freshly snapshotted before spawning/cloning
    if (slots && state.activeSlot) {
      slots[state.activeSlot] = captureSnapshot();
    }

    var snap = null;
    if (opts.fromSlot && slots && slots[opts.fromSlot]) {
      snap = JSON.parse(JSON.stringify(slots[opts.fromSlot]));
    } else if (typeof opts.presetIndex === 'number' && Presets.list[opts.presetIndex]) {
      snap = snapshotFromPreset(opts.presetIndex);
    } else {
      var pickIdx = SPAWN_PRESET_CYCLE[(SLOT_ORDER.length - 3) % SPAWN_PRESET_CYCLE.length];
      snap = snapshotFromPreset(pickIdx);
    }
    if (!snap) snap = JSON.parse(JSON.stringify(captureSnapshot()));

    SLOT_ORDER.push(nextKey);
    slots[nextKey] = snap;
    selectSlot(nextKey);
    if (ChimeRack && ChimeRack.refresh) ChimeRack.refresh();
    return nextKey;
  }

  function removeChime(slotKey) {
    if (!slotKey || slotKey === 'A' || slotKey === 'B' || slotKey === 'C') return false;
    var idx = SLOT_ORDER.indexOf(slotKey);
    if (idx < 0) return false;
    SLOT_ORDER.splice(idx, 1);
    delete slots[slotKey];
    if (state.activeSlot === slotKey) {
      var fallback = SLOT_ORDER[Math.max(0, idx - 1)] || 'A';
      state.activeSlot = fallback;
      applySnapshot(slots[fallback]);
      syncSlotUI();
    }
    if (ChimeRack && ChimeRack.refresh) ChimeRack.refresh();
    return true;
  }

  function updateSlotParam(slotKey, paramKey, val) {
    if (!slots || !slots[slotKey]) return;
    if (slotKey === state.activeSlot) {
      if (paramKey === 'ph') {
        setPhaseFromDeg(val);
      } else if (paramKey === 'rIn') {
        state.rIn = Engine.clamp(val, 0, Math.min(2.4, state.r));
        updateShellReadout('rIn');
        syncParamUI();
        if (ModMatrix && ModMatrix.captureBase) {
          ModMatrix.captureBase(state, 'r');
          ModMatrix.captureBase(state, 'rIn');
        }
        bump();
      } else if (paramKey === 'tw') {
        setTwinMode(val);
      }
      slots[slotKey] = captureSnapshot();
    } else {
      if (paramKey === 'ph') slots[slotKey].ph = Engine.clamp(Math.round(val), -180, 180);
      else if (paramKey === 'rIn') slots[slotKey].rIn = Engine.clamp(val, 0, Math.min(2.4, slots[slotKey].r || 1));
      else if (paramKey === 'tw') slots[slotKey].tw = val;
    }
  }

  function toggleCopyArmed() {
    copyArmed = !copyArmed;
    syncSlotUI();
  }

  function toggleGhostRef() {
    state.toggles.ghostRef = !state.toggles.ghostRef;
    if (state.toggles.ghostRef && (!state.ghostPoints || !state.ghostPoints.length) && slots) {
      var refKey = state.activeSlot === 'A' ? 'B' : 'A';
      state.ghostSlot = refKey;
      state.ghostPoints = sampleSnapshotPoints(slots[refKey]);
      state.ghostRev = (state.ghostRev || 0) + 1;
    }
    syncSlotUI();
    bump();
  }

  document.querySelectorAll('.abc-btn[data-slot]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      selectSlot(btn.getAttribute('data-slot'));
    });
  });
  if ($('btnSlotCopy')) {
    $('btnSlotCopy').addEventListener('click', toggleCopyArmed);
  }
  if ($('btnSlotGhost')) {
    $('btnSlotGhost').addEventListener('click', toggleGhostRef);
  }

  function encodePatchHash() {
    return '#patch=' + encodeURIComponent(JSON.stringify(captureSnapshot()));
  }

  function restoreFromHash() {
    if (!location.hash || location.hash.indexOf('#patch=') !== 0) return false;
    try {
      var raw = decodeURIComponent(location.hash.slice(7));
      var d = JSON.parse(raw);
      return applySnapshot(d);
    } catch (e) {
      return false;
    }
  }

  $('btnShare').addEventListener('click', function () {
    var h = encodePatchHash();
    history.replaceState(null, '', h);
    var btn = $('btnShare');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(location.href).catch(function () {});
    }
    btn.textContent = 'Copied!';
    setTimeout(function () { btn.textContent = 'Share'; }, 1400);
  });

  // ---- Frobenius Controls ----
  $('frobK').addEventListener('input', function () {
    state.frobK = parseInt($('frobK').value, 10);
    $('frobKOut').textContent = String(state.frobK);
    bump();
  });
  $('frobN').addEventListener('input', function () {
    state.frobN = parseInt($('frobN').value, 10);
    $('frobNOut').textContent = String(state.frobN);
    bump();
  });
  $('frobP').addEventListener('change', function () {
    state.frobP = parseInt($('frobP').value, 10);
    bump();
  });
  $('frobCurve').addEventListener('change', function () {
    state.curveMode = $('frobCurve').value;
    applyFrobMode();
  });

  function applyFrobMode() {
    var secp = state.curveMode === 'secp';
    $('frobGeneric').style.display = secp ? 'none' : 'flex';
    $('secpSqrtRow').style.display = secp ? 'flex' : 'none';
    $('frobCurveOut').textContent = secp ? 'secp256k1' : 'generic pⁿ';
    $('frobPhasorTitle').innerHTML = secp
      ? 'secp256k1 &mdash; &lambda;<sup>k</sup> (main) &amp; &lambda;&#772;<sup>k</sup> (conjugate)'
      : 'Phasors &mdash; &lambda;<sup>k</sup> (main) &amp; &lambda;&#772;<sup>k</sup> (conjugate)';
    $('frobCountTitle').innerHTML = secp
      ? 'secp256k1 &mdash; S<sub>k</sub> = 2&middot;p<sup>k/2</sup>&middot;cos(k&phi;) &isin; &#8484;'
      : 'Hasse Trace &mdash; 2&middot;cos(k&phi;) over k';
    bump();
  }

  // ---- Telemetry & Bit Lab Readouts ----
  function updateReadouts(ph) {
    var r = Engine.readout(state, ph.point);
    $('angleReadout').textContent = r.angle;
    $('distReadout').textContent = r.dist;

    var badge = $('statusReadout');
    badge.textContent = r.status;
    var colorMap = {
      'ON SPHERE': '#4df3dd',
      'IN SHELL':  '#6ee7a0',
      'IN CAVITY': '#5aa9ff',
      'OUTSIDE':   '#ff6b6b',
      'NO EVAL':   '#7f8c9f'
    };
    var col = colorMap[r.status] || '#4df3dd';
    badge.style.color = col;
    badge.style.borderColor = col;

    var yInf = Engine.bitInspect(ph.point ? ph.point.y : NaN);
    $('quickHexReadout').textContent = yInf.hex;

    if (state.toggles.fourBitOrbit && $('fbNibbleBadge') && $('fbLiveCoord')) {
      var fb = Engine.fourBitOrbit(state, state.playT);
      $('fbNibbleBadge').textContent = fb.nibbleBin + ' (' + fb.nibbleHex + '·' + fb.nibbleVal + ')';
      $('fbLiveCoord').innerHTML =
        '8(1000) x=' + fb.real8.x.toFixed(2) +
        ' &harr; 1(0001) x=' + fb.real1.x.toFixed(2) +
        ' &middot; &theta;=' + fb.deg.toFixed(0) + '&deg;';
    }

    if (state.toggles.resonanceMode && Engine.sphereResonance && $('resonanceWidget')) {
      var res = Engine.sphereResonance(state, state.playT);
      updateResonanceWidget(res);
    }
    if (GroverLens && GroverLens.isActive && GroverLens.isActive()) {
      GroverLens.update(state);
    }
  }

  // ---- §§1–3 Floating Dual-Sphere Resonance & Archimedes Constant-Area Slice Canvas ----
  function drawArchimedesCanvas(res) {
    var c = $('archimedesCanvas');
    if (!c) return;
    var g = c.getContext('2d');
    var w = c.width, h = c.height;
    var harmor = !!(state.toggles && state.toggles.harmorVoid);

    g.clearRect(0, 0, w, h);
    g.fillStyle = harmor ? '#000000' : '#080c12';
    g.fillRect(0, 0, w, h);

    var R = Math.max(0.05, res.R);
    var rIn = Math.max(0, res.rIn);
    var maxArea = Math.PI * R * R;
    var padX = 12, padTop = 9, padBot = 13;
    var plotW = w - padX * 2;
    var plotH = h - padTop - padBot;

    function xForZ(z) { return padX + ((z + R) / (2 * R)) * plotW; }
    function yForArea(a) { return padTop + plotH * (1 - Engine.clamp(a / Math.max(1e-5, maxArea), 0, 1)); }

    // 1. Shaded Archimedes Constant-Area Plateau Corridor [-rIn, +rIn]
    if (res.cavityActive) {
      var xL = xForZ(-rIn), xR = xForZ(rIn);
      g.fillStyle = harmor ? 'rgba(0, 255, 102, 0.14)' : 'rgba(110, 231, 160, 0.12)';
      g.fillRect(xL, padTop, Math.max(1, xR - xL), plotH);

      g.strokeStyle = harmor ? 'rgba(0, 255, 102, 0.45)' : 'rgba(255, 107, 122, 0.55)';
      g.lineWidth = 1;
      g.setLineDash([2, 2]);
      g.beginPath();
      g.moveTo(xL, padTop); g.lineTo(xL, padTop + plotH);
      g.moveTo(xR, padTop); g.lineTo(xR, padTop + plotH);
      g.stroke();
      g.setLineDash([]);
    }

    // 2. Reference Outer Circle Area Curve pi*(R^2 - z^2) (faint dashed parabola)
    if (res.cavityActive) {
      g.strokeStyle = harmor ? 'rgba(57, 255, 20, 0.28)' : 'rgba(77, 243, 221, 0.28)';
      g.lineWidth = 1;
      g.setLineDash([3, 3]);
      g.beginPath();
      for (var s = 0; s <= 64; s++) {
        var u = (s / 64) * 2 - 1;
        var z = u * R;
        var aOut = Math.PI * Math.max(0, R * R - z * z);
        var px = xForZ(z), py = yForArea(aOut);
        if (s === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.stroke();
      g.setLineDash([]);
    }

    // 3. Archimedes Ring Area Curve A_ring(z) = pi*(rho_out^2 - rho_in^2):
    //    Flat horizontal plateau pi*(R^2 - r^2) across [-r, +r], parabolic taper in polar caps!
    g.beginPath();
    for (var i = 0; i <= 80; i++) {
      var ui = (i / 80) * 2 - 1;
      var zi = ui * R;
      var aO = Math.PI * Math.max(0, R * R - zi * zi);
      var aI = (res.cavityActive && Math.abs(zi) <= rIn) ? (Math.PI * Math.max(0, rIn * rIn - zi * zi)) : 0;
      var aRing = aO - aI;
      var xi = xForZ(zi), yi = yForArea(aRing);
      if (i === 0) g.moveTo(xi, yi); else g.lineTo(xi, yi);
    }
    g.strokeStyle = harmor ? '#00ff66' : '#6ee7a0';
    g.lineWidth = 2;
    g.stroke();

    // 4. Current Axial Slice Cursor at z = res.slice.z
    var sl = res.slice;
    var cx = xForZ(sl.z);
    var cy = yForArea(sl.areaRing);

    g.strokeStyle = sl.inCavitySpan ? '#ffd166' : '#4df3dd';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(cx, padTop);
    g.lineTo(cx, padTop + plotH);
    g.stroke();

    g.fillStyle = sl.inCavitySpan ? '#ffd166' : '#4df3dd';
    g.beginPath();
    g.arc(cx, cy, 3.3, 0, Math.PI * 2);
    g.fill();

    // 4b. Stage 3 Pollard-ρ 2x Hare Cursor when Helical Turbine mode is active
    if (state.helicalTurbine && Engine.pollardRhoSlice) {
      var rho = Engine.pollardRhoSlice(state, state.playT);
      var zHare = rho.zHare * R;
      var aOutH = Math.PI * Math.max(0, R * R - zHare * zHare);
      var aInH = (res.cavityActive && Math.abs(zHare) <= rIn) ? (Math.PI * Math.max(0, rIn * rIn - zHare * zHare)) : 0;
      var hx = xForZ(zHare);
      var hy = yForArea(aOutH - aInH);
      g.strokeStyle = rho.locked ? '#ffd166' : 'rgba(255, 92, 168, 0.72)';
      g.lineWidth = rho.locked ? 1.6 : 1;
      g.beginPath();
      g.moveTo(hx, padTop);
      g.lineTo(hx, padTop + plotH);
      g.stroke();
      g.fillStyle = rho.locked ? '#ffd166' : '#ff5ca8';
      g.beginPath();
      g.arc(hx, hy, rho.locked ? 3.8 : 2.6, 0, Math.PI * 2);
      g.fill();
    }

    // 5. Axis labels (-R, -r, +r, +R)
    g.fillStyle = '#8b9bb0';
    g.font = '9px "Cascadia Code", Consolas, monospace';
    g.textAlign = 'left';
    g.fillText('−R', 3, h - 3);
    g.textAlign = 'right';
    g.fillText('+R', w - 3, h - 3);
    if (res.cavityActive) {
      g.fillStyle = harmor ? '#00ff66' : '#6ee7a0';
      g.textAlign = 'center';
      g.fillText('[-r..+r] CONST AREA', w * 0.5, h - 3);
    } else {
      g.textAlign = 'center';
      g.fillText('z = 0 (Solid Sphere)', w * 0.5, h - 3);
    }
  }

  function updateResonanceWidget(res) {
    var triadBadge = $('resTriadBadge');
    if (triadBadge) {
      if (res.bowHalfPowerLock) {
        triadBadge.textContent = '★ −3 dB BOW LOCK';
      } else if (res.syzygy.locked && res.cavityActive) {
        triadBadge.textContent = '★ ' + res.syzygy.triadText + ' LOCK';
      } else {
        triadBadge.textContent = res.syzygy.triadText;
      }
      triadBadge.classList.toggle('locked', !!(res.syzygy.locked || res.bowHalfPowerLock));
    }

    if ($('resOutMult')) $('resOutMult').textContent = '1.00×';
    if ($('resOutK')) $('resOutK').textContent = 'k₁=' + res.modes.outer[0].toFixed(2);

    if ($('resInMult')) {
      $('resInMult').textContent = res.cavityActive ? (res.stretchRatio.toFixed(2) + '×') : 'OFF';
    }
    if ($('resInK')) {
      $('resInK').textContent = res.cavityActive ? ('k₁=' + res.modes.inner[0].toFixed(2)) : 'r = 0';
    }

    if ($('resWallMult')) {
      $('resWallMult').textContent = res.wallRatio ? (res.wallRatio.toFixed(2) + '×') : '—';
    }
    if ($('resWallK')) {
      $('resWallK').textContent = res.modes.shell[0] ? ('k₁=' + res.modes.shell[0].toFixed(2)) : '—';
    }

    var tunerBar = $('resTunerBar');
    if (tunerBar && Engine.tunerReadout) {
      var liveR = (ModMatrix && typeof ModMatrix.getLiveRates === 'function') ? ModMatrix.getLiveRates() : null;
      var tun = Engine.tunerReadout(state, state.playT, {
        mode: state.tunerMode || 'ratio',
        dR: liveR ? liveR.dR : 0,
        dr: liveR ? liveR.dr : 0
      });
      tunerBar.classList.toggle('locked', !!tun.locked);
      tunerBar.classList.toggle('mode-note', tun.mode === 'note');
      tunerBar.classList.toggle('sat-hi', tun.satDir > 0);
      tunerBar.classList.toggle('sat-lo', tun.satDir < 0);

      var idBtn = $('btnTunerMode');
      if (idBtn) {
        idBtn.textContent = tun.identity;
        idBtn.title = (tun.mode === 'note')
          ? ('Chromatic Pitch ' + tun.identity + ' (' + tun.subLabel + ') — click to switch to Modal Ratio')
          : ('Modal Ratio ' + tun.identity + ' (' + tun.subLabel + ') — click to switch to Chromatic Note');
      }
      var needle = $('resTunerNeedle');
      if (needle) {
        needle.style.left = (((tun.needleNorm + 1) * 50).toFixed(1)) + '%';
      }
      var centsEl = $('resTunerCents');
      if (centsEl) {
        var absC = Math.abs(tun.cents);
        var cSign = tun.cents >= 0 ? '+' : '−';
        var cTxt = (tun.mode === 'note' || absC >= 100) ? absC.toFixed(0) : absC.toFixed(1);
        centsEl.textContent = cSign + cTxt + '¢';
      }
      var rateEl = $('resTunerRate');
      if (rateEl) {
        rateEl.textContent = tun.vessel.rateTag;
        rateEl.classList.toggle('lock-v', !!(tun.vessel.lockVolume && tun.vessel.isLockedV));
        rateEl.classList.toggle('moving', tun.vessel.rateTag !== 'eq' && tun.vessel.rateTag !== 'V̇=0');
      }
    }

    var sentBar = $('resSentinelBar');
    if (sentBar && Engine.sentinelRegister) {
      var stSpBar = Engine.stateSpaceScale ? Engine.stateSpaceScale(state) : null;
      var showSent = (state.sentinelOctave !== 0) || (state.clefRoundM > 0) || !!state.lcsReduce ||
        !!(stSpBar && stSpBar.floorZoomActive);
      sentBar.hidden = !showSent;
      if (showSent) {
        var sr = Engine.sentinelRegister(state, { samples: SAMPLES });
        var rTxt = Math.abs(sr.sigma) <= 10
          ? sr.Rsent.toFixed(2)
          : (sr.Runit.toFixed(2) + '·' + sr.scaleTag);
        if ($('resSentinelScale')) {
          $('resSentinelScale').textContent = (stSpBar && stSpBar.floorZoomActive)
            ? ('T=' + stSpBar.timeLabel + ' · Φ=' + stSpBar.radiancePotential.toFixed(2))
            : ('R_sent=' + rTxt);
        }
        if ($('resSentinelPitch')) {
          if (stSpBar && stSpBar.floorZoomActive) {
            $('resSentinelPitch').textContent = 'Ξ=' + stSpBar.xiLabel;
          } else if (sr.sigma !== 0) {
            var pSign = sr.pitchOctaveShift > 0 ? '+' : '';
            $('resSentinelPitch').textContent = 'Pitch ' + pSign + sr.pitchOctaveShift + ' oct';
          } else {
            $('resSentinelPitch').textContent = 'LCS ' + sr.lcs.reducedLabel;
          }
        }
        var hEl = $('resSentinelHorizon');
        if (hEl) {
          if (stSpBar && stSpBar.floorZoomActive) {
            hEl.textContent = stSpBar.isObserverLocked ? 'Ξ=1 LOCK' : stSpBar.regime;
            hEl.className = 'horizon-chip' + (stSpBar.isObserverLocked ? ' lcs' : (stSpBar.beyondHorizon ? ' warn' : ''));
          } else if (sr.lcsReduce && sr.lcs.gcd > 1) {
            hEl.textContent = 'LCS ÷' + sr.lcs.gcd;
            hEl.className = 'horizon-chip lcs';
          } else if (sr.horizon.state === 'beyond_nyquist') {
            hEl.textContent = 'Edge→∞!';
            hEl.className = 'horizon-chip warn';
          } else if (sr.horizon.state === 'dense') {
            hEl.textContent = 'dense';
            hEl.className = 'horizon-chip dense';
          } else {
            hEl.textContent = sr.scaleTag;
            hEl.className = 'horizon-chip';
          }
        }
      }
    }

    var archBadge = $('resArchBadge');
    if (archBadge) {
      var rhoTag = '';
      if (state.helicalTurbine && Engine.pollardRhoSlice) {
        var rhoNow = Engine.pollardRhoSlice(state, state.playT);
        if (rhoNow.locked) {
          rhoTag = rhoNow.hasCompositeFactor ? (' · ρ÷' + rhoNow.factorHit) : ' · ρ-LOCK';
        }
      }
      if (res.slice.inCavitySpan) {
        archBadge.textContent = 'CONST π(R²−r²) = ' + res.slice.areaRing.toFixed(2) + rhoTag;
        archBadge.className = 'arch-chip plateau';
      } else {
        archBadge.textContent = 'CAP π(R²−z²) = ' + res.slice.areaRing.toFixed(2) + rhoTag;
        archBadge.className = 'arch-chip cap';
      }
    }

    if ($('resSliceZOut')) {
      $('resSliceZOut').textContent = 'z=' + (res.slice.z >= 0 ? '+' : '') + res.slice.z.toFixed(2);
    }
    if ($('resDiffOut')) {
      var asLive = state._lastArchSpec;
      if (asLive && state.toggles && state.toggles.archSpec) {
        var dbStr = !isFinite(asLive.nullDb) ? '−∞dB' : ((asLive.nullDb >= 0 ? '+' : '') + asLive.nullDb.toFixed(1) + 'dB');
        $('resDiffOut').textContent = 'α=' + asLive.alpha.toFixed(2) + ' ' + dbStr;
      } else {
        $('resDiffOut').textContent = 'α=off';
      }
    }
    if (state.archimedesAuto !== false && $('archimedesZSlider')) {
      $('archimedesZSlider').value = res.slice.zNorm.toFixed(2);
    }
    if ($('rackSliceZOut')) {
      var modActiveSlice = ModMatrix && ModMatrix.isTargetRouted && ModMatrix.isTargetRouted('archimedesZNorm');
      if (!modActiveSlice) {
        $('rackSliceZOut').textContent = (res.slice.zNorm >= 0 ? '+' : '') + res.slice.zNorm.toFixed(2);
        if (state.archimedesAuto !== false && $('rackSliceZ') && document.activeElement !== $('rackSliceZ')) {
          $('rackSliceZ').value = res.slice.zNorm.toFixed(2);
        }
      }
    }

    drawArchimedesCanvas(res);
  }

  var _bitCache = { x: '', y: '', z: '' };
  function writeBitCard(prefix, key, lbl, val) {
    var inf = Engine.bitInspect(val);
    var sig = lbl + '|' + inf.hex;
    if (_bitCache[key] === sig) return;
    _bitCache[key] = sig;

    $('bitLbl' + key.toUpperCase()).textContent = lbl;
    $(prefix + 'val').textContent = inf.val;
    $(prefix + 'exp').textContent = inf.expDesc;
    $(prefix + 'hex').textContent = inf.hex;

    var chip = $(prefix + 'kind');
    chip.textContent = inf.kind;
    chip.className = 'bit-chip ' + (inf.kind === 'NaN' ? 'nan' : (inf.kind === 'finite' ? 'finite' : 'inf'));

    $(prefix + 'bin').innerHTML =
      '<span class="b-sign">' + inf.signBit + '</span> ' +
      '<span class="b-exp">' + inf.expBits + '</span> ' +
      '<span class="b-mant">' + inf.mantBits + '</span>';
  }

  function updateBitInspector(ph) {
    if (!ph) ph = Engine.playhead(state, state.points, state.playT);
    var p = ph.point;
    var want = (state.twinMode !== 'off' && ph.twin) ? ph.twin : ph.point;
    window.__bitPoint = want ? { x: want.x, y: want.y, z: want.z } : null;

    if (state.bitSource === 'ramanujan') {
      var ram = Engine.ramanujanSeries(1);
      writeBitCard('bitx', 'x', 'π (true)', Math.fround(Math.PI));
      writeBitCard('bity', 'y', 'Ram k=0', ram.rows[0].piRamF32);
      writeBitCard('bitz', 'z', 'Four k=0', ram.rows[0].piFourF32);
      return;
    }

    var srcPt = (state.bitSource === 'main') ? p : want;
    var tag = (state.bitSource === 'main' || state.twinMode === 'off') ? '' : (state.twinMode === 'antipodal' ? ' (−P)' : ' (P̄)');
    if (!srcPt) {
      writeBitCard('bitx', 'x', 'x', NaN);
      writeBitCard('bity', 'y', 'y', NaN);
      writeBitCard('bitz', 'z', 'z', NaN);
      return;
    }
    writeBitCard('bitx', 'x', 'x' + tag, srcPt.x);
    writeBitCard('bity', 'y', 'y' + tag, srcPt.y);
    writeBitCard('bitz', 'z', 'z' + tag, srcPt.z);
  }

  function updateFrobReadouts() {
    if (state.curveMode === 'secp') {
      var r = Engine.secpReadout(state);
      $('frobPhi').textContent = r.frobPhi;
      $('frobTrace').textContent = r.frobTrace;
      $('frobCount').textContent = r.frobCount;
      $('secpSqrt').textContent = r.secpSqrt;
    } else {
      var g = Engine.frobReadout(state);
      $('frobPhi').textContent = g.frobPhi;
      $('frobTrace').textContent = g.frobTrace;
      $('frobCount').textContent = g.frobCount;
    }
  }

  // ---- Theatre / Fullscreen / Pop-Out Main Display Mode ----
  var theatreMode = false;
  var hudHidden = false;

  function isFullscreenNow() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function syncDisplayModeUI() {
    var fs = isFullscreenNow();
    var expanded = theatreMode || fs || IS_POPOUT;
    if (document.body) {
      document.body.classList.toggle('theatre-mode', theatreMode || IS_POPOUT);
      document.body.classList.toggle('is-fullscreen', fs);
      document.body.classList.toggle('popout-mode', IS_POPOUT);
      document.body.classList.toggle('hud-hidden', hudHidden && expanded);
    }
    if ($('btnTheatre')) $('btnTheatre').classList.toggle('active', theatreMode);
    if ($('btnFullscreen')) $('btnFullscreen').classList.toggle('active', fs);
    if ($('btnHudHide')) $('btnHudHide').hidden = !expanded;
    if ($('btnHudRestore')) $('btnHudRestore').hidden = !(hudHidden && expanded);
    if ($('theatreBar')) $('theatreBar').hidden = !expanded || hudHidden;
    if ($('btnExitTheatre')) {
      $('btnExitTheatre').textContent = (IS_POPOUT && !fs) ? '✕ Close' : '✕ Exit';
    }
    if ($('theatreOrderN')) $('theatreOrderN').value = Math.round(state.orderN || 19);
    if ($('theatreOrderNOut')) $('theatreOrderNOut').textContent = String(Math.round(state.orderN || 19));
    var pDeg = Math.round(((state.phaseRad || 0) * 180 / Math.PI));
    if ($('theatrePhase')) $('theatrePhase').value = pDeg;
    if ($('theatrePhaseOut')) $('theatrePhaseOut').textContent = pDeg + '°';
  }

  function setTheatreMode(on) {
    theatreMode = !!on;
    if (!theatreMode && !isFullscreenNow()) hudHidden = false;
    syncDisplayModeUI();
    requestAnimationFrame(function () { Scene3D.resize(); });
  }

  function setHudHidden(hidden) {
    hudHidden = !!hidden;
    syncDisplayModeUI();
  }

  function toggleFullscreen() {
    var vp = $('viewport3d');
    if (isFullscreenNow()) {
      var exitFn = document.exitFullscreen || document.webkitExitFullscreen;
      if (exitFn) {
        try { exitFn.call(document); } catch (e) { setTheatreMode(false); }
      }
      return;
    }
    var reqFn = vp && (vp.requestFullscreen || vp.webkitRequestFullscreen);
    if (reqFn) {
      try {
        var res = reqFn.call(vp);
        if (res && typeof res.catch === 'function') {
          res.catch(function () { setTheatreMode(true); });
        }
      } catch (e) {
        setTheatreMode(true);
      }
    } else {
      setTheatreMode(!theatreMode);
    }
  }

  function buildPopoutPayload(full) {
    if (!full) {
      return {
        kind: 'tick',
        playT: state.playT,
        phaseRad: state.phaseRad,
        orderN: state.orderN
      };
    }
    var tg = {};
    for (var k in state.toggles) {
      if (hasOwn(state.toggles, k)) tg[k] = state.toggles[k];
    }
    return {
      kind: 'full',
      presetIndex: presetIndexNow(),
      r: state.r, rIn: state.rIn, amp: state.amp, f: state.f,
      K: state.K, orderN: state.orderN, a: state.a, b: state.b,
      n: state.n, m: state.m, k: state.k, phaseRad: state.phaseRad,
      twinMode: state.twinMode,
      formulas: { x: state.formulas.x, y: state.formulas.y, z: state.formulas.z },
      toggles: tg,
      magZoom: state.magZoom,
      magFocus: state.magFocus,
      playT: state.playT,
      ghostSlot: state.ghostSlot,
      ghostRev: state.ghostRev,
      ghostPoints: (state.toggles.ghostRef && state.ghostPoints) ? state.ghostPoints : null,
      orderAutoMode: autoLanes.orderN.mode,
      phaseAutoMode: autoLanes.phase.mode
    };
  }

  function sendPopoutSync(full) {
    if (IS_POPOUT || !popoutWin) return;
    if (popoutWin.closed) {
      popoutWin = null;
      if ($('btnPopout')) $('btnPopout').classList.remove('active');
      return;
    }
    try {
      popoutWin.postMessage({ type: 'rs-sync', data: buildPopoutPayload(full) }, '*');
    } catch (e) { /* ignore closed/unreachable */ }
  }

  function sendPopoutCommand(cmd, value) {
    if (!IS_POPOUT || !window.opener || window.opener.closed) return;
    try {
      window.opener.postMessage({ type: 'rs-cmd', cmd: cmd, value: value }, '*');
    } catch (e) { /* ignore */ }
  }

  function applyRemoteSync(data) {
    if (!data || typeof data !== 'object') return;
    isApplyingRemoteSync = true;
    suppressAgentPublish = true;
    try {
      if (data.kind === 'tick') {
        var changed = (state.phaseRad !== data.phaseRad) || (state.orderN !== data.orderN);
        state.playT = data.playT;
        if (data.orderN != null && data.orderN !== state.orderN) {
          state.orderN = data.orderN;
          $('orderN').value = Math.round(data.orderN);
          $('orderNOut').textContent = String(Math.round(data.orderN));
          if ($('theatreOrderN')) $('theatreOrderN').value = Math.round(data.orderN);
          if ($('theatreOrderNOut')) $('theatreOrderNOut').textContent = String(Math.round(data.orderN));
          updateOrderNBadge();
        }
        if (data.phaseRad != null && data.phaseRad !== state.phaseRad) {
          setPhaseFromDeg((data.phaseRad * 180) / Math.PI, true);
        }
        if (changed) bumpAnimated();
        return;
      }
      if (data.presetIndex != null && data.presetIndex !== state.presetIndex) {
        applyPreset(data.presetIndex);
      }
      ['r', 'rIn', 'amp', 'f', 'K', 'orderN', 'a', 'b', 'n', 'm', 'k'].forEach(function (k) {
        if (typeof data[k] === 'number') state[k] = data[k];
      });
      if (data.formulas) {
        ['x', 'y', 'z'].forEach(function (axis) {
          if (data.formulas[axis] != null) state.formulas[axis] = data.formulas[axis];
        });
      }
      if (data.twinMode) setTwinMode(data.twinMode);
      if (data.toggles) {
        for (var tk in data.toggles) {
          if (hasOwn(data.toggles, tk)) state.toggles[tk] = !!data.toggles[tk];
        }
      }
      if (typeof data.magZoom === 'number') state.magZoom = data.magZoom;
      if (data.magFocus) state.magFocus = data.magFocus;
      if (typeof data.playT === 'number') state.playT = data.playT;
      if (data.ghostPoints) {
        state.ghostSlot = data.ghostSlot || '';
        state.ghostRev = data.ghostRev || 0;
        state.ghostPoints = data.ghostPoints;
      }
      if (data.orderAutoMode) {
        autoLanes.orderN.mode = data.orderAutoMode;
        syncAutoLaneUI(autoLanes.orderN);
      }
      if (data.phaseAutoMode) {
        autoLanes.phase.mode = data.phaseAutoMode;
        syncAutoLaneUI(autoLanes.phase);
      }
      syncParamUI();
      if (typeof data.phaseRad === 'number') {
        setPhaseFromDeg((data.phaseRad * 180) / Math.PI, true);
      }
      syncHudToggles();
      syncMagChips();
      bumpAnimated();
    } finally {
      suppressAgentPublish = false;
      isApplyingRemoteSync = false;
    }
  }

  function openPopout() {
    if (popoutWin && !popoutWin.closed) {
      popoutWin.focus();
      sendPopoutSync(true);
      return;
    }
    var baseUrl = deeplinkNow();
    var popUrl = baseUrl + (baseUrl.indexOf('?') >= 0 ? '&' : '?') + 'popout=1';
    popoutWin = window.open(popUrl, 'ramanujan-sphere-popout', 'popup=yes,width=1200,height=820');
    var btn = $('btnPopout');
    if (!popoutWin || popoutWin.closed) {
      popoutWin = null;
      if (btn) {
        var orig = btn.innerHTML;
        btn.textContent = 'Blocked — use Theatre';
        setTimeout(function () { btn.innerHTML = orig; }, 2200);
      }
      return;
    }
    if (btn) btn.classList.add('active');
    setTimeout(function () { sendPopoutSync(true); }, 350);
  }

  window.addEventListener('message', function (ev) {
    var msg = ev && ev.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'rs-popout-hello' && !IS_POPOUT && popoutWin && ev.source === popoutWin) {
      sendPopoutSync(true);
    } else if (msg.type === 'rs-sync' && IS_POPOUT && ev.source === window.opener) {
      hasOpenerSync = true;
      if ($('popoutSyncBadge')) $('popoutSyncBadge').hidden = false;
      applyRemoteSync(msg.data);
    } else if (msg.type === 'rs-cmd' && !IS_POPOUT && popoutWin && ev.source === popoutWin) {
      if (msg.cmd === 'orderN') {
        $('orderN').value = msg.value;
        $('orderN').dispatchEvent(new Event('input'));
      } else if (msg.cmd === 'phase') {
        setPhaseFromDeg(msg.value);
      } else if (msg.cmd === 'autoMode' && msg.value) {
        setAutoMode(msg.value.key, msg.value.mode);
        sendPopoutSync(true);
      } else if (msg.cmd === 'toggle' && hasOwn(state.toggles, msg.value)) {
        state.toggles[msg.value] = !state.toggles[msg.value];
        syncHudToggles();
        bump();
      }
    }
  });

  if ($('btnTheatre')) $('btnTheatre').addEventListener('click', function () { setTheatreMode(!theatreMode); });
  if ($('btnFullscreen')) $('btnFullscreen').addEventListener('click', toggleFullscreen);
  if ($('btnPopout')) $('btnPopout').addEventListener('click', openPopout);
  if ($('btnHudHide')) $('btnHudHide').addEventListener('click', function () { setHudHidden(true); });
  if ($('btnHudRestore')) $('btnHudRestore').addEventListener('click', function () { setHudHidden(false); });
  if ($('btnExitTheatre')) {
    $('btnExitTheatre').addEventListener('click', function () {
      if (isFullscreenNow()) toggleFullscreen();
      else if (IS_POPOUT) window.close();
      else setTheatreMode(false);
    });
  }
  if ($('theatreOrderN')) {
    $('theatreOrderN').addEventListener('input', function () {
      var v = parseInt($('theatreOrderN').value, 10);
      if (IS_POPOUT && hasOpenerSync && window.opener && !window.opener.closed) {
        sendPopoutCommand('orderN', v);
      } else {
        $('orderN').value = v;
        $('orderN').dispatchEvent(new Event('input'));
      }
    });
  }
  if ($('theatrePhase')) {
    $('theatrePhase').addEventListener('input', function () {
      var v = parseFloat($('theatrePhase').value);
      if (IS_POPOUT && hasOpenerSync && window.opener && !window.opener.closed) {
        sendPopoutCommand('phase', v);
      } else {
        setPhaseFromDeg(v);
      }
    });
  }
  document.addEventListener('fullscreenchange', function () {
    if (!isFullscreenNow() && !theatreMode) hudHidden = false;
    syncDisplayModeUI();
    requestAnimationFrame(function () { Scene3D.resize(); });
  });
  document.addEventListener('webkitfullscreenchange', function () {
    if (!isFullscreenNow() && !theatreMode) hudHidden = false;
    syncDisplayModeUI();
    requestAnimationFrame(function () { Scene3D.resize(); });
  });

  // ---- Collapsible Left Rack & Bottom Dock (Viewport stretches/compresses smoothly) ----
  var panelCollapsed = false;
  var dockCollapsed = false;

  function setPanelCollapsed(collapsed) {
    panelCollapsed = !!collapsed;
    if (document.body) document.body.classList.toggle('panel-collapsed', panelCollapsed);
    if ($('btnExpandPanel')) $('btnExpandPanel').hidden = !panelCollapsed;
    requestAnimationFrame(function () { if (Scene3D && Scene3D.resize) Scene3D.resize(); });
  }

  function setDockCollapsed(collapsed) {
    dockCollapsed = !!collapsed;
    if (document.body) document.body.classList.toggle('dock-collapsed', dockCollapsed);
    if ($('btnExpandDock')) $('btnExpandDock').hidden = !dockCollapsed;
    requestAnimationFrame(function () { if (Scene3D && Scene3D.resize) Scene3D.resize(); });
  }

  if ($('btnCollapsePanel')) $('btnCollapsePanel').addEventListener('click', function () { setPanelCollapsed(true); });
  if ($('btnExpandPanel')) $('btnExpandPanel').addEventListener('click', function () { setPanelCollapsed(false); });
  if ($('btnCollapseDock')) $('btnCollapseDock').addEventListener('click', function () { setDockCollapsed(true); });
  if ($('btnExpandDock')) $('btnExpandDock').addEventListener('click', function () { setDockCollapsed(false); });

  // ---- Keyboard Studio Shortcuts ----
  window.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') {
      if (SeedFormula && SeedFormula.isExpanded && SeedFormula.isExpanded()) {
        SeedFormula.setExpanded(false);
        return;
      }
      if (ChimeRack && ChimeRack.getView && ChimeRack.getView() !== 'stage') {
        ChimeRack.setView('stage');
        return;
      }
      if (theatreMode && !IS_POPOUT && !isFullscreenNow()) { setTheatreMode(false); return; }
      if (hudHidden) { setHudHidden(false); return; }
    }
    var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;

    if (ev.code === 'Space') {
      ev.preventDefault();
      state.toggles.animate = !state.toggles.animate;
      syncHudToggles();
      bump();
    } else if (ev.altKey && ev.key === '1') { ev.preventDefault(); selectSlot('A'); }
    else if (ev.altKey && ev.key === '2') { ev.preventDefault(); selectSlot('B'); }
    else if (ev.altKey && ev.key === '3') { ev.preventDefault(); selectSlot('C'); }
    else if (ev.key === '[') cycleSlot(-1);
    else if (ev.key === ']') cycleSlot(1);
    else if (ev.key === '\\') setPanelCollapsed(!panelCollapsed);
    else if (ev.key === '`') setDockCollapsed(!dockCollapsed);
    else if (ev.key === 'g' || ev.key === 'G') toggleGhostRef();
    else if (ev.key === '1') { setDockCollapsed(false); setActiveTab('scopes'); }
    else if (ev.key === '2') { setDockCollapsed(false); setActiveTab('harmonics'); }
    else if (ev.key === '3') { setDockCollapsed(false); setActiveTab('frobenius'); }
    else if (ev.key === '4') { setDockCollapsed(false); setActiveTab('bits'); }
    else if (ev.key === '5') { setDockCollapsed(false); setActiveTab('modlogic'); }
    else if (ev.key === '6') { setDockCollapsed(false); setActiveTab('floorwt'); }
    else if (ev.key === '7') { setDockCollapsed(false); setActiveTab('agent'); }
    else if (ev.key === '?') toggleGuideTab();
    else if (ev.key === 'w' || ev.key === 'W') {
      state.toggles.floorWt = !state.toggles.floorWt;
      if (state.toggles.floorWt && !state.toggles.cutaway) state.toggles.cutaway = true;
      syncHudToggles();
      syncFloorUI();
      bump();
    }
    else if (ev.key === 'z' || ev.key === 'Z') {
      state.toggles.magnifier = !state.toggles.magnifier;
      syncHudToggles();
      bump();
    } else if (ev.key === 'c' || ev.key === 'C') {
      state.toggles.cutaway = !state.toggles.cutaway;
      syncHudToggles();
      bump();
    } else if (ev.key === 'n' || ev.key === 'N') {
      state.toggles.strobeN = !state.toggles.strobeN;
      syncHudToggles();
      bump();
    } else if ((ev.key === 'f' || ev.key === 'F') && ev.shiftKey) {
      ev.preventDefault();
      toggleFullscreen();
    } else if (ev.key === 'f' || ev.key === 'F') {
      Scene3D.setCameraView('front', state);
      syncHudToggles();
      bump();
    } else if (ev.key === 't' || ev.key === 'T') {
      if (!IS_POPOUT) setTheatreMode(!theatreMode);
    } else if (ev.key === 'h' || ev.key === 'H') {
      if (theatreMode || isFullscreenNow() || IS_POPOUT) setHudHidden(!hudHidden);
    } else if (ev.key === 'b' || ev.key === 'B') {
      state.toggles.fourBitOrbit = !state.toggles.fourBitOrbit;
      syncHudToggles();
      bump();
    } else if (ev.key === 'r' || ev.key === 'R') {
      state.toggles.resonanceMode = !state.toggles.resonanceMode;
      syncHudToggles();
      bump();
    } else if (ev.key === 'v' || ev.key === 'V') {
      state.toggles.harmorVoid = !state.toggles.harmorVoid;
      syncHudToggles();
      bump();
    } else if (ev.key === 'k' || ev.key === 'K') {
      state.toggles.conductiveMesh = !state.toggles.conductiveMesh;
      syncHudToggles();
      bump();
    } else if (ev.key === 'e' || ev.key === 'E') {
      state.toggles.seedFormula = !state.toggles.seedFormula;
      syncHudToggles();
      bump();
    } else if (ev.key === 'm' || ev.key === 'M') {
      if (ChimeRack && ChimeRack.getView && ChimeRack.setView) {
        ChimeRack.setView(ChimeRack.getView() === 'rack' ? 'stage' : 'rack');
      }
    }
  });

  // ---- Init & Main 60fps Studio Loop ----
  function initAll() {
    document.body.setAttribute('data-agent-active-tab', state.activeTab);
    Engine.initSecp(state);
    Scene3D.init($('viewport3d'), state);
    Magnifier2D.init($('magnifierCanvas'));
    Lissajous2D.init($('lissajous'));
    TimeSeries.init($('timeseries'));
    Harmonics2D.init($('harmonicSpecCanvas'), $('ramanujanCanvas'));
    Frobenius.init($('frobPhasor'), $('frobCountCanvas'));
    if (FloorView && typeof FloorView.init === 'function') {
      FloorView.init($('floorViewCanvas'));
      if (typeof FloorView.setTankRippleHandler === 'function') {
        FloorView.setTankRippleHandler(function (nx, nz) {
          var tk = ensureFloorTank();
          if (tk) tk.injectPulse(nx, nz, 1.35, 0.085);
        });
      }
    }

    applyFrobMode();
    if (!restoreFromHash()) {
      // Contract §4 mount flow: parse the deeplink, apply its preset first, then
      // the pre-normalized patch (tolerant parser; never re-validate here).
      var mount = parseMountDeeplink();
      var mountPreset = (mount && typeof mount.presetIndex === 'number') ? mount.presetIndex : 12;
      presetSelect.value = String(mountPreset);
      applyPresetRebase(mountPreset);
      if (mount && patchHasKeys(mount.patch)) {
        suppressAgentPublish = true;
        try { applyNormalizedPatch(mount.patch); } finally { suppressAgentPublish = false; }
      }
      publishAgent();
    }
    initSlots();
    if (ChimeRack && typeof ChimeRack.init === 'function') {
      ChimeRack.init({
        getSlots: function () { return slots; },
        getSlotOrder: function () { return SLOT_ORDER; },
        getActiveSlot: function () { return state.activeSlot; },
        selectSlot: selectSlot,
        spawnChime: spawnChime,
        removeChime: removeChime,
        updateSlotParam: updateSlotParam,
        loadPresetIntoActive: function (idx) {
          applyPreset(idx);
          if (slots && state.activeSlot) slots[state.activeSlot] = captureSnapshot();
        }
      });
    }
    if (ModMatrix && typeof ModMatrix.init === 'function') {
      ModMatrix.init({
        getState: function () { return state; },
        setActiveTab: function (tabId) { setDockCollapsed(false); setActiveTab(tabId); },
        setPlayhead: function (t) {
          state.playT = Engine.clamp(Number(t) || 0, 0, 1);
          state.toggles.animate = false;
          syncHudToggles();
          bump();
        },
        setLockVolume: setLockVolumeMode,
        syncHudToggles: syncHudToggles,
        setPanelCollapsed: setPanelCollapsed,
        onParamsRestored: function () {
          syncParamUI();
          setPhaseFromDeg((state.phaseRad || 0) * 180 / Math.PI, true);
          bumpAnimated();
        }
      });
    }
    if (SeedFormula && typeof SeedFormula.init === 'function') {
      SeedFormula.init({
        getState: function () { return state; },
        onHide: function () {
          state.toggles.seedFormula = false;
          syncHudToggles();
          bump();
        },
        onSeedAction: function () {
          syncParamUI();
          syncHudToggles();
          bumpAnimated();
        }
      });
    }
    if (START_THEATRE) {
      theatreMode = true;
      syncDisplayModeUI();
      requestAnimationFrame(function () { Scene3D.resize(); });
    } else {
      syncDisplayModeUI();
    }
    if (IS_POPOUT && window.opener && !window.opener.closed) {
      try { window.opener.postMessage({ type: 'rs-popout-hello' }, '*'); } catch (e) { /* ignore */ }
    }
    // Signal the bridge (js/agent-bridge.js) that the app is initialized and the
    // state is stable; it installs window.ramanujanSphere and emits the single
    // mount `ramanujan-sphere:change` event after this point.
    appReady = true;
    var pendingReady = readyQueue;
    readyQueue = [];
    for (var ri = 0; ri < pendingReady.length; ri++) {
      try { pendingReady[ri](); } catch (e) { /* isolate */ }
    }
    requestAnimationFrame(frame);
  }

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (IS_POPOUT && hasOpenerSync && (!window.opener || window.opener.closed)) {
      hasOpenerSync = false;
      if ($('popoutSyncBadge')) $('popoutSyncBadge').hidden = true;
    }

    var remoteControlled = IS_POPOUT && hasOpenerSync;
    var autoMoved = false;
    if (!remoteControlled) {
      if (stepAutoLane(autoLanes.orderN, dt)) autoMoved = true;
      if (stepAutoLane(autoLanes.phase, dt)) autoMoved = true;
      if (state.toggles.animate) {
        var ssClk = Engine.stateSpaceScale ? Engine.stateSpaceScale(state) : null;
        var clkMul = ssClk ? ssClk.clockRate : 1;
        state.playT = (state.playT + dt * PLAY_SPEED * clkMul) % 1;
      }
      if (ModMatrix && typeof ModMatrix.evaluate === 'function') {
        var modRes = ModMatrix.evaluate(state, state.playT, dt);
        if (modRes && modRes.changed) {
          autoMoved = true;
          updateShellReadout();
          bumpAnimated();
        }
      }
      if (popoutWin && (autoMoved || state.toggles.animate)) {
        sendPopoutSync(false);
      }
    }

    if (dirty !== lastRendered) {
      var res = Engine.sample(state, SAMPLES);
      state.points = res.points;
      state.maxAbs = res.maxAbs;
      state.curveValid = res.valid;
      lastRendered = dirty;
    }

    // Unified Dual-Quadrature Collapse Projection (single source of truth across 3D, Strobe, Playhead, 1 · Scopes & Bit Lab)
    var lamNow = (typeof state.collapseLambda === 'number') ? Math.max(0, Math.min(1, state.collapseLambda)) : 0;
    var kapNow = (typeof state.attractKappa === 'number') ? Math.max(0, Math.min(1, state.attractKappa)) : 0;
    var activeBwHex = '8ADEFEDA85210125';
    if ((lamNow > 1e-4 || kapNow > 1e-4) && BitWaveFeed && typeof BitWaveFeed.getFeed === 'function') {
      var bwFdNow = BitWaveFeed.getFeed();
      if (bwFdNow && bwFdNow.active && bwFdNow.activeHex) activeBwHex = bwFdNow.activeHex;
    }
    var effSig = (lamNow > 1e-4 || kapNow > 1e-4)
      ? (lastRendered + '|' + lamNow.toFixed(3) + '|' + kapNow.toFixed(3) + '|' + activeBwHex)
      : ('0|' + lastRendered);
    if (effSig !== lastEffectiveSig) {
      lastEffectiveSig = effSig;
      if ((lamNow > 1e-4 || kapNow > 1e-4) && typeof Engine.effectiveCurveState === 'function') {
        var effState = Engine.effectiveCurveState(state, state.points, { hex: activeBwHex, bins: 256 });
        effectivePoints = effState.points;
        state._lastCollapseProfile = effState.profile;
      } else {
        effectivePoints = state.points;
        state._lastCollapseProfile = null;
      }
    }
    var activePts = (effectivePoints && effectivePoints.length) ? effectivePoints : state.points;

    // Goal 1 & 2: ItWave 2D Slice Spectrogram + Fourier Re-Composition Morph μ ∈ [0, 1]
    var muNow = (typeof state.itwaveMorph === 'number') ? Math.max(0, Math.min(1, state.itwaveMorph)) : 0;
    var iwAudioLoaded = !!(FloorView && typeof FloorView.getAudioMode === 'function' && FloorView.getAudioMode() === 'file');
    var iwSliceNeed = !!(muNow > 1e-4 || state.toggles.itwaveSlice || iwAudioLoaded || (state.activeTab === 'floorwt' && state.floorScopeView === 'itwave'));
    var itwaveFrame = (iwSliceNeed && FloorView && typeof FloorView.getItWaveSliceFrame === 'function')
      ? FloorView.getItWaveSliceFrame(state)
      : null;
    state._lastItWaveFrame = itwaveFrame;

    var itwaveMorphInfo = null;
    if (muNow > 1e-4 && itwaveFrame && typeof Engine.itwaveMorphCurve === 'function') {
      itwaveMorphInfo = Engine.itwaveMorphCurve(state, activePts, itwaveFrame, { bins: 256 });
      if (itwaveMorphInfo && itwaveMorphInfo.active && itwaveMorphInfo.points && itwaveMorphInfo.points.length) {
        activePts = itwaveMorphInfo.points;
      }
    }
    state._lastItWaveMorph = itwaveMorphInfo;

    // Unitary 4D Phase Rotation β ∈ [-180°, +180°] (exact analytic Hilbert rotation in ℂ², norm-preserving)
    var beta4dNow = (typeof state.phase4dDeg === 'number' && isFinite(state.phase4dDeg)) ? state.phase4dDeg : 0;
    var rot4dInfo = (Math.abs(beta4dNow) > 0.05 && typeof Engine.rotatePhase4D === 'function')
      ? Engine.rotatePhase4D(activePts, beta4dNow)
      : null;
    if (rot4dInfo && rot4dInfo.active && rot4dInfo.points && rot4dInfo.points.length) {
      activePts = rot4dInfo.points;
    }
    state._lastPhase4D = rot4dInfo;

    var curveDirtyKey = lastRendered;
    if (itwaveMorphInfo && itwaveMorphInfo.active && itwaveFrame) {
      var iwTick = (itwaveFrame.frameMode === 'rolling')
        ? Math.round(now / 33)
        : (lamNow < 0.99 ? Math.round((itwaveFrame.scanFrac || 0) * 60) : 0);
      curveDirtyKey = lastRendered + ':iw:' + muNow.toFixed(3) + ':' + lamNow.toFixed(3) + ':' +
        itwaveFrame.slotIndex + ':' + itwaveMorphInfo.activePartials + ':' + iwTick;
    }
    if (rot4dInfo && rot4dInfo.active) {
      curveDirtyKey = curveDirtyKey + ':p4d:' + rot4dInfo.betaDeg.toFixed(1);
    }

    var iwProv = $('floorItWaveProv');
    if (iwProv && itwaveFrame) {
      var isModel = itwaveFrame.provenance === 'model';
      iwProv.textContent = itwaveFrame.provenanceLabel || (isModel ? 'MODEL (Pre-STFT)' : 'AUDIO STFT ✓');
      iwProv.classList.toggle('is-model', isModel);
    }
    var iwBadge = $('floorItWaveBadge');
    if (iwBadge && itwaveFrame) {
      var kStr = (itwaveMorphInfo && itwaveMorphInfo.active)
        ? (' · K=' + itwaveMorphInfo.activePartials + '/' + itwaveMorphInfo.totalPartials)
        : '';
      var l2Str = itwaveFrame.l2Detected ? ' · L2✓' : '';
      iwBadge.textContent = 'Slot ' + (itwaveFrame.slotIndex + 1) + '/' + itwaveFrame.slotCount +
        ' · μ=' + muNow.toFixed(2) + kStr + l2Str;
    }

    var ph = Engine.playhead(state, activePts, state.playT);
    window.__lastPlayhead = ph;

    // §10 Cutaway Floor 3D Wavetable / MiniMeters 3D Spectrogram field (computed only when active)
    var floorFieldData = null;
    if (state.bowCrystallize && !state.staticMode && (now - lastBowCrystAt >= 160)) {
      lastBowCrystAt = now;
      runBowCrystallizeStep(false);
    }
    if ((state.toggles.floorWt || state.activeTab === 'floorwt') && Engine.floorField) {
      if (state.floorMode === 'tank' && typeof Engine.projectTankToFloorField === 'function') {
        var liveTank = ensureFloorTank();
        state._floorTankRef = liveTank;
        floorFieldData = Engine.projectTankToFloorField(liveTank, state, state.playT, {
          step: !!(state.toggles.animate && !state.staticMode)
        });
        state._lastTankInfo = {
          metrics: floorFieldData.tankMetrics,
          viscosity: floorFieldData.tankViscosity,
          refractive: floorFieldData.tankRefractive,
          boundary: floorFieldData.tankBoundary,
          eta: floorFieldData.eta,
          alpha: floorFieldData.alpha
        };
      } else {
        state._floorTankRef = null;
        state._lastTankInfo = null;
        var audioOpts = (FloorView && FloorView.getAudioOptions) ? FloorView.getAudioOptions(state) : null;
        floorFieldData = Engine.floorField(state, state.playT, audioOpts || undefined);
      }
      state._lastFloorInfo = floorFieldData ? {
        mode: floorFieldData.mode || state.floorMode || 'wavetable',
        peakFreqHz: Number(floorFieldData.peakFreqHz || 0),
        peakMag: Number(floorFieldData.peakMag || 0),
        bwRms: (floorFieldData.bitwave && floorFieldData.bitwave.dynamics)
          ? Number(floorFieldData.bitwave.dynamics.rms || 0) : 0
      } : null;
    } else {
      state._floorTankRef = null;
      state._lastTankInfo = null;
      state._lastFloorInfo = null;
    }

    // Always render Hero 3D Sphere + Zoom Lens (when open) + Multi-Chime Front f(x) Rack/Menu (when active)
    Scene3D.update(state, state.playT, activePts, lastRendered, floorFieldData, itwaveFrame, itwaveMorphInfo);
    var nullBadge = $('floorBwNullBadge');
    if (nullBadge) {
      var cp = state._lastCollapseProfile;
      if (cp) {
        nullBadge.hidden = false;
        nullBadge.textContent = 'λ ' + cp.lambda.toFixed(2) + ' · ' + (cp.isExactNull ? '−∞ dB ★' : (cp.nullDb.toFixed(1) + ' dB'));
      } else {
        nullBadge.hidden = true;
      }
    }
    var condOut = $('conductiveInfoOut');
    if (condOut && state.toggles.conductiveMesh && state._lastConductiveInfo) {
      var ci = state._lastConductiveInfo;
      var holdTxt = ci.hold ? 'HOLD · ' : '';
      var modeTxt = ci.modes
        ? ('ℓ=' + ci.modes.dominantL + ' ' + ci.modes.dominantLabel.split(' ')[0] + ' ' + ci.modes.dominantPct + '%')
        : (ci.dominantBand ? ci.dominantBand.label : 'Y0,0');
      var regTxt = ci.regime ? (' · ' + ci.regime) : '';
      var foldTxt = (state._lastFoldInfo && state._lastFoldInfo.active && state._lastFoldInfo.foldLock)
        ? (' · ' + (state._lastFoldInfo.polarity === 'NODAL-FOLD' ? 'Nodal' : 'Crest') + ' ' + state._lastFoldInfo.foldLock.pct + '%')
        : '';
      var radTxt = (ci.radiancePotential != null && Math.abs(ci.radiancePotential - 1) > 0.01)
        ? (' · Φ ' + ci.radiancePotential.toFixed(2))
        : '';
      condOut.textContent = holdTxt + modeTxt + regTxt +
        ' · uᵀLu ' + ci.metrics.dirichletEnergy.toFixed(2) +
        ' · K ' + ci.metrics.kineticEnergy.toFixed(2) +
        foldTxt + radTxt;
    }
    Magnifier2D.update(state, state.playT);
    if (ChimeRack && typeof ChimeRack.update === 'function') {
      ChimeRack.update(state, activePts, state.playT, floorFieldData);
    }

    // Update active dock tab views (plus Lissajous Crosshair for agreement hook)
    Lissajous2D.update(state, state.playT, activePts, curveDirtyKey);
    if (state.activeTab === 'scopes') {
      TimeSeries.update(state, activePts, curveDirtyKey, state.playT);
    } else if (state.activeTab === 'harmonics') {
      Harmonics2D.update(state);
    } else if (state.activeTab === 'frobenius') {
      Frobenius.update(state);
      updateFrobReadouts();
    } else if (state.activeTab === 'modlogic' && ModMatrix && typeof ModMatrix.drawScope === 'function') {
      ModMatrix.drawScope(state);
    } else if (state.activeTab === 'floorwt' && FloorView && floorFieldData) {
      FloorView.update(state, floorFieldData);
      updateFloorReadouts(floorFieldData);
    }

    updateReadouts(ph);
    updateBitInspector(ph);
    if (SeedFormula && typeof SeedFormula.update === 'function') {
      SeedFormula.update(state, state.playT);
    }

    // Verify single-source-of-truth cross-view invariant
    var m = window.__scene3dPoint;
    var l = window.__lissCross;
    var b = window.__bitPoint;
    var want = (state.twinMode !== 'off' && ph.twin) ? ph.twin : ph.point;
    window.__agree = !!(ph.point && m && b) &&
      m.x === ph.point.x && m.y === ph.point.y && m.z === ph.point.z &&
      (!l || (l.x === ph.point.x && l.y === ph.point.y && l.z === ph.point.z)) &&
      b.x === want.x && b.y === want.y && b.z === want.z;

    // Agent layer frame hook: body[data-agent-clock] every frame + hidden state
    // JSON refresh (no change events from animation ticks).
    refreshAgentFrame();

    requestAnimationFrame(frame);
  }

  window.Harmony.App = {
    getState: function () { return state; },
    getSlots: function () { return slots; },
    selectSlot: selectSlot,
    cycleSlot: cycleSlot,
    toggleCopyArmed: toggleCopyArmed,
    toggleGhostRef: toggleGhostRef,

    // ---- Agent layer (additive; consumed by js/agent-bridge.js) ----
    isReady: function () { return appReady; },
    onReady: function (fn) {
      if (typeof fn !== 'function') return function () {};
      if (appReady) { fn(); return function () {}; }
      readyQueue.push(fn);
      return function () {
        var i = readyQueue.indexOf(fn);
        if (i >= 0) readyQueue.splice(i, 1);
      };
    },
    getPresetIndex: presetIndexNow,
    getPoints: function () { return state.points; },
    getStaticMode: function () { return agentStaticMode(); },
    getAgentState: buildUiState,
    getDeeplink: deeplinkNow,
    applyAgentPatch: applyAgentPatch,
    resetAgentState: resetAgentState,
    subscribe: agentSubscribe,
    refreshAgentFrame: refreshAgentFrame,
    publishAgent: publishAgent
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
