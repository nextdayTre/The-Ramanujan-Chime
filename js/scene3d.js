/* ===== Harmony.Scene3D — Hero Hollow Sphere + Internal 2D f(x)/x Slice =====
   Renders:
   1. Constant Hollow Sphere Carrier (Outer R + Inner Cavity rIn + Cutaway mode
      with glowing annular cross-section V = 4/3·π(R³ − r³))
   2. Inscribed 2D f(x)/x Cartesian Slice Plane at z = 0 inside the sphere
   3. 4-zone vertex-colored patch trajectory (On Sphere / In Shell / Cavity / Outside)
   4. Both Harmony Engine Twins (§7):
      - Antipodal Twin (−P) in magenta
      - Conjugate Twin (P̄ = (x, −y, z)) in gold + Real Trace (P + P̄)/2 + chord
   5. Playhead markers, radius vector, magnifier target ring, & camera presets */
(function () {
  'use strict';

  var renderer, scene, camera, controls, container, resizeObs;
  var sphereGroup, sliceGroup, strobeGroup, fourBitGroup, quadrayGroup, resonanceGroup, gridHelper, axesHelper;
  var curveLine, antipodalLine, conjugateLine, realTraceLine, ghostLine, foldGhostLine;
  var cosAntiLine, cosConjLine;
  var marker, antipodalMarker, conjugateMarker, realTraceMarker, magTargetRing;
  var cosAntiMarker, cosConjMarker;
  var vectorLine, conjugateChordLine;
  var strobeNodeGeo, strobeMatIdent, strobeMatActive, strobeMatCoset;
  var fbLblTop1111, fbLblBot0000, fbLblBack0100, fbLblFront0010;
  var fbMerNode8, fbMerNode1, fbEqNode8, fbEqNode1;
  var fbMerBadge8, fbMerBadge1, fbEqBadge8, fbEqBadge1;
  var fbMerChord, fbEqChord, fbBridgeLines;
  var resSliceMesh, resSliceOuterRim, resSliceInnerRim, resSliceSpokes;
  var resSliceCv = null, resSliceCtx = null, resSliceImgData = null, resSliceTex = null, lastResSliceTexSig = '';
  var resModeOuterRing, resModeInnerRing, resModeWallRing, resHalfPowerRing;

  // §10 Cutaway Floor 3D Wavetable & MiniMeters 3D Spectrogram objects
  var FLOOR_SLICES = 28;
  var FLOOR_BINS = 72;
  var floorWtGroup;
  var floorSurfaceMesh, floorWireLines, floorFrontLine, floorActiveLine;
  var floorEqCurtain, floorTiltLine;
  var floorSurfPos, floorSurfCol, floorWirePos, floorWireCol;
  var floorFrontPos, floorActivePos, floorEqPos, floorEqCol, floorTiltPos;

  // Goal 1 & 2: ItWave 2D Spectrogram Display & Coherent Quadrature Wireframe Oscillator Mesh on z = 0
  var itwaveSliceGroup = null;
  var itwaveSquareMesh = null, itwaveDiscMesh = null;
  var itwaveSliceCv = null, itwaveSliceCtx = null, itwaveSliceImgData = null, itwaveSliceTex = null;
  var itwaveBorderLine = null, itwaveScanLine = null, itwaveProgBg = null, itwaveProgLine = null;
  var WIRE_R = 26, WIRE_C = 26;
  var itwaveWireLines = null, itwaveWirePos = null, itwaveWireCol = null;
  var lastItWaveTexSig = '';

  // Stage 5C: Opt-in Graph Laplacian Conductive Icosphere Wireframe & Y_l^m Osmosis Struts
  var conductiveGroup = null;
  var conductiveGraph = null;
  var conductiveWireLines = null, conductiveWirePos = null, conductiveWireCol = null;
  var conductiveStrutLines = null, conductiveStrutPos = null, conductiveStrutCol = null;
  var conductiveHitSphere = null;
  var conductiveRaycaster = null;
  var cachedSHSpectrum = null;
  var cachedSHDirty = -1;
  var trackballState = null;

  var lastRendered = -1;
  var lastSphereSig = '';
  var lastCollapseSig = '';
  var lastResSliceKey = '';
  var lastFloorMetricSig = '';
  var floorMajorLines = null, floorMinorLines = null, floorAxesLines = null, floorBorderLines = null;
  var floorRadRing1 = null, floorRadRing2 = null, floorScaleSprite = null;
  var floorScaleCanvas = null, floorScaleCtx = null, floorScaleTex = null;
  var cameraMoved = true;

  // 4-zone color relative to Hollow Sphere (Cavity rIn .. Shell .. Outer R)
  // In Harmor Void mode (§5.6), [Cavity_Shell_Color] = [Bitwave_Color] = Luminous Green over #000000 silence
  function distColor(x, y, z, R, rIn, harmorVoid) {
    var d = Math.sqrt(x * x + y * y + z * z);
    var tol = R * 0.045;
    if (harmorVoid) {
      if (Math.abs(d - R) <= tol) return [0.22, 1.00, 0.45];          // ON SPHERE (neon Harmor green)
      if (d > R + tol) return [0.75, 1.00, 0.32];                     // OUTSIDE (lime harmonic peak)
      if (rIn > 0.02 && d < rIn - tol * 0.5) return [0.00, 0.96, 0.42];// IN CAVITY (same luminous green substance)
      return [0.15, 0.92, 0.48];                                      // IN SHELL (emerald green)
    }
    if (Math.abs(d - R) <= tol) return [0.30, 0.95, 0.87];          // ON SPHERE (cyan)
    if (d > R + tol) return [1.00, 0.42, 0.42];                     // OUTSIDE (coral red)
    if (rIn > 0.02 && d < rIn - tol * 0.5) return [0.35, 0.66, 1.0];// IN CAVITY (sky blue)
    return [0.43, 0.91, 0.63];                                      // IN SHELL (emerald)
  }

  // Tiny crisp text sprite for axis labels inside the sphere
  function makeLabelSprite(text, colorHex, scaleSize) {
    var c = document.createElement('canvas');
    c.width = 128; c.height = 48;
    var g = c.getContext('2d');
    g.font = '600 22px "Cascadia Code", Consolas, monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = colorHex || '#6ee7a0';
    g.fillText(text, 64, 24);
    var tex = new THREE.CanvasTexture(c);
    var mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    var sp = new THREE.Sprite(mat);
    var s = scaleSize || 0.28;
    sp.scale.set(s * (128 / 48), s, 1);
    return sp;
  }

  // High-contrast 4-Bit & Quadray badge sprite (with optional subtitle & subtle glass pill)
  function makeBitSprite(mainText, subText, fgHex, borderHex, scaleSize, plainTextOnly) {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 96;
    var g = c.getContext('2d');
    if (!plainTextOnly) {
      g.fillStyle = 'rgba(9, 14, 22, 0.84)';
      g.strokeStyle = borderHex || fgHex || '#4df3dd';
      g.lineWidth = 3;
      var rx = 18, ry = 10, rw = 220, rh = 76, rad = 16;
      g.beginPath();
      g.moveTo(rx + rad, ry);
      g.lineTo(rx + rw - rad, ry);
      g.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rad);
      g.lineTo(rx + rw, ry + rh - rad);
      g.quadraticCurveTo(rx + rw, ry + rh, rx + rw - rad, ry + rh);
      g.lineTo(rx + rad, ry + rh);
      g.quadraticCurveTo(rx, ry + rh, rx, ry + rh - rad);
      g.lineTo(rx, ry + rad);
      g.quadraticCurveTo(rx, ry, rx + rad, ry);
      g.closePath();
      g.fill();
      g.stroke();
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = fgHex || '#ffffff';
    if (subText) {
      g.font = '700 32px Georgia, "Times New Roman", "Cascadia Code", serif';
      g.fillText(mainText, 128, 36);
      g.font = '600 18px "Cascadia Code", Consolas, monospace';
      g.fillStyle = borderHex || '#9de8c0';
      g.fillText(subText, 128, 66);
    } else {
      g.font = '700 38px Georgia, "Times New Roman", "Cascadia Code", serif';
      g.fillText(mainText, 128, 48);
    }
    var tex = new THREE.CanvasTexture(c);
    var mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    var sp = new THREE.Sprite(mat);
    var s = scaleSize || 0.30;
    sp.scale.set(s * (256 / 96), s, 1);
    sp.renderOrder = 12;
    return sp;
  }

  function makeCircleLoop(radius, segments, color, opacity, plane) {
    var pts = [];
    for (var i = 0; i <= segments; i++) {
      var a = (i / segments) * Math.PI * 2;
      var c = Math.cos(a) * radius, s = Math.sin(a) * radius;
      if (plane === 'xz') pts.push(new THREE.Vector3(c, 0, s));
      else pts.push(new THREE.Vector3(c, s, 0));
    }
    var geo = new THREE.BufferGeometry().setFromPoints(pts);
    return new THREE.Line(geo, new THREE.LineBasicMaterial({
      color: color, transparent: true, opacity: opacity
    }));
  }

  function init(el, state) {
    container = el;
    var w = el.clientWidth || 640;
    var h = el.clientHeight || 420;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(46, w / h, 0.01, 200);
    camera.position.set(2.55, 1.65, 2.85);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    el.insertBefore(renderer.domElement, el.firstChild);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotateSpeed = 1.1;
    controls.addEventListener('change', function () { cameraMoved = true; });

    scene.add(new THREE.AmbientLight(0xffffff, 0.62));
    var dir = new THREE.DirectionalLight(0xffffff, 0.85);
    dir.position.set(3, 5, 4);
    scene.add(dir);
    var rim = new THREE.DirectionalLight(0x55bbff, 0.4);
    rim.position.set(-4, -2, -3);
    scene.add(rim);

    // Floor grid (Stage 5H live RX-style Logarithmic / Exponential State-Space Floor Metric) + 3D axes
    gridHelper = new THREE.Group();
    initFloorMetric();
    axesHelper = new THREE.AxesHelper(2.2);
    scene.add(gridHelper);
    scene.add(axesHelper);

    // Vessel, internal 2D slice, Discrete Order N Strobe, Four-Bit Orbit, and §§1-3 Resonance groups
    sphereGroup = new THREE.Group();
    sliceGroup = new THREE.Group();
    strobeGroup = new THREE.Group();
    fourBitGroup = new THREE.Group();
    resonanceGroup = new THREE.Group();
    conductiveGroup = new THREE.Group();
    conductiveGroup.visible = false;
    scene.add(sphereGroup);
    scene.add(sliceGroup);
    scene.add(strobeGroup);
    scene.add(fourBitGroup);
    scene.add(resonanceGroup);
    scene.add(conductiveGroup);

    conductiveRaycaster = new THREE.Raycaster();
    renderer.domElement.addEventListener('pointerdown', function (ev) {
      if (!ev.shiftKey || !conductiveGroup || !conductiveGroup.visible || !conductiveGraph || !conductiveHitSphere) return;
      var rect = renderer.domElement.getBoundingClientRect();
      var mx = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      var my = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      conductiveRaycaster.setFromCamera(new THREE.Vector2(mx, my), camera);
      var hits = conductiveRaycaster.intersectObject(conductiveHitSphere, false);
      if (hits.length > 0) {
        var pt = hits[0].point;
        conductiveGraph.injectDirection(pt.x, pt.y, pt.z, 1.45, 0.28);
        cameraMoved = true;
      }
    });

    strobeNodeGeo = new THREE.SphereGeometry(0.024, 12, 12);
    strobeMatIdent = new THREE.MeshBasicMaterial({ color: 0x6ee7a0 });
    strobeMatActive = new THREE.MeshBasicMaterial({ color: 0xffd166 });
    strobeMatCoset = new THREE.MeshBasicMaterial({ color: 0x4c5d73, transparent: true, opacity: 0.55 });

    // Main curve (vertex-colored by hollow-sphere zone)
    curveLine = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 1.0 })
    );
    scene.add(curveLine);

    // Antipodal twin (−P) in magenta
    antipodalLine = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xff5ca8, transparent: true, opacity: 0.58 })
    );
    scene.add(antipodalLine);

    // Conjugate twin (P̄ = (x, −y, z)) in warm gold
    conjugateLine = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xffb04d, transparent: true, opacity: 0.68 })
    );
    scene.add(conjugateLine);

    // Real-part sum midpoint trace (P + P̄)/2 = (x, 0, z) in emerald/white
    realTraceLine = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x6ee7a0, transparent: true, opacity: 0.55 })
    );
    scene.add(realTraceLine);

    // Klein_State mod Cosine (+90° quadrature clef iP = (−y, x, z)) traces
    cosAntiLine = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.55 })
    );
    cosAntiLine.visible = false;
    scene.add(cosAntiLine);

    cosConjLine = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.62 })
    );
    cosConjLine.visible = false;
    scene.add(cosConjLine);

    // VST A/B/C Reference Ghost Trajectory in soft violet
    ghostLine = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x9d8cff, transparent: true, opacity: 0.38 })
    );
    ghostLine.visible = false;
    scene.add(ghostLine);

    // Unwarped Ideal Orbit Ghost Reference during Two-Way Mesh <-> Trace Folding (chi != 0)
    foldGhostLine = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.28 })
    );
    foldGhostLine.visible = false;
    scene.add(foldGhostLine);

    // Playhead markers
    marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 18, 18),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    scene.add(marker);

    antipodalMarker = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xff5ca8 })
    );
    scene.add(antipodalMarker);

    conjugateMarker = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffb04d })
    );
    scene.add(conjugateMarker);

    realTraceMarker = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0x6ee7a0 })
    );
    scene.add(realTraceMarker);

    cosAntiMarker = new THREE.Mesh(
      new THREE.SphereGeometry(0.026, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xa78bfa })
    );
    cosAntiMarker.visible = false;
    scene.add(cosAntiMarker);

    cosConjMarker = new THREE.Mesh(
      new THREE.SphereGeometry(0.026, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    cosConjMarker.visible = false;
    scene.add(cosConjMarker);

    // Magnifier focus reticle ring (matches the red zoom callout in Weierstrass!)
    magTargetRing = makeCircleLoop(0.08, 36, 0xff5252, 0.95, 'xy');
    magTargetRing.visible = false;
    scene.add(magTargetRing);

    // Origin -> Playhead radius vector
    vectorLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xffc244, transparent: true, opacity: 1.0 })
    );
    scene.add(vectorLine);

    // Conjugate chord connecting P <-> P̄ across the real axis
    conjugateChordLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xffd28a, transparent: true, opacity: 0.55 })
    );
    scene.add(conjugateChordLine);

    initFloorWt();
    initItWaveSlice();

    if (window.ResizeObserver) {
      resizeObs = new ResizeObserver(onResize);
      resizeObs.observe(el);
    }
    window.addEventListener('resize', onResize);

    rebuildVesselAndSlice(state);
  }

  // ---- Stage 5H: Live Logarithmic / Exponential Floor Metric (Zero Cavity Drag) ----
  // Renders the ambient XZ floor ruler around the untouched sphere:
  // - At default (σ=0, T=2.00s): exact calm 12x12 grid matching baseline GridHelper(6, 12)
  // - Sweeping Floor Time-Zoom T: smooth fractal major/minor ruler subdivision without dragging cavity
  // - Stepping Sentinel σ: subtle concentric radiance rings around R & quiet corner scale readout
  function initFloorMetric() {
    if (!gridHelper) return;
    var y0 = -0.002;
    var ext = 3.0;

    // 1. Crisp outer floor frame (±3)
    var borderGeo = new THREE.BufferGeometry();
    borderGeo.setAttribute('position', new THREE.Float32BufferAttribute([
      -ext, y0, -ext,  ext, y0, -ext,
       ext, y0, -ext,  ext, y0,  ext,
       ext, y0,  ext, -ext, y0,  ext,
      -ext, y0,  ext, -ext, y0, -ext
    ], 3));
    floorBorderLines = new THREE.LineSegments(borderGeo, new THREE.LineBasicMaterial({
      color: 0x1b2733, transparent: true, opacity: 0.9
    }));
    gridHelper.add(floorBorderLines);

    // 2. Principal Floor X & Floor Z centerlines
    var axGeo = new THREE.BufferGeometry();
    axGeo.setAttribute('position', new THREE.Float32BufferAttribute([
      -ext, y0, 0, ext, y0, 0,
      0, y0, -ext, 0, y0, ext
    ], 3));
    floorAxesLines = new THREE.LineSegments(axGeo, new THREE.LineBasicMaterial({
      color: 0x22303d, transparent: true, opacity: 0.95
    }));
    gridHelper.add(floorAxesLines);

    // 3. Dynamic logarithmic major & minor subdivision lines (updated only when T/σ changes)
    floorMajorLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x151e27, transparent: true, opacity: 0.92 })
    );
    floorMinorLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x244658, transparent: true, opacity: 0.0 })
    );
    gridHelper.add(floorMinorLines);
    gridHelper.add(floorMajorLines);

    // 4. Outer Sentinel Radiance / Propagation Potential rings (hidden when σ === 0)
    floorRadRing1 = makeCircleLoop(1.0, 96, 0x36d6c8, 0.22, 'xz');
    floorRadRing2 = makeCircleLoop(1.0, 96, 0x6ee7a0, 0.14, 'xz');
    floorRadRing1.position.y = y0 + 0.001;
    floorRadRing2.position.y = y0 + 0.001;
    floorRadRing1.visible = false;
    floorRadRing2.visible = false;
    gridHelper.add(floorRadRing1, floorRadRing2);

    // 5. Quiet corner state-space readout sprite (hidden when idle; visible in Top XZ / 3D when active)
    floorScaleCanvas = document.createElement('canvas');
    floorScaleCanvas.width = 512;
    floorScaleCanvas.height = 64;
    floorScaleCtx = floorScaleCanvas.getContext('2d');
    floorScaleTex = new THREE.CanvasTexture(floorScaleCanvas);
    floorScaleSprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: floorScaleTex, transparent: true, depthTest: false, opacity: 0.88
    }));
    floorScaleSprite.scale.set(2.35, 0.30, 1);
    floorScaleSprite.position.set(1.75, 0.02, 2.76);
    floorScaleSprite.visible = false;
    floorScaleSprite.renderOrder = 10;
    gridHelper.add(floorScaleSprite);
  }

  function updateFloorMetric(state, playT) {
    if (!gridHelper || !gridHelper.visible || !floorMajorLines) return;
    var ss = (Harmony.engine && Harmony.engine.stateSpaceScale)
      ? Harmony.engine.stateSpaceScale(state)
      : null;
    if (!ss) return;

    var R = Math.max(0.1, state.r || 1);
    var harmor = !!(state.toggles && state.toggles.harmorVoid);
    var sig = [
      ss.sigma,
      ss.log2T.toFixed(3),
      ss.regime,
      R.toFixed(2),
      harmor ? 1 : 0
    ].join('|');

    if (sig !== lastFloorMetricSig) {
      lastFloorMetricSig = sig;
      var ext = 3.0;
      var y0 = -0.002;
      var stepMaj = Math.max(0.25, ss.gridMajorStep || 0.5);
      var stepMin = stepMaj * 0.5;

      var majPos = [];
      for (var km = 1; km * stepMaj < ext - 1e-4; km++) {
        var cm = km * stepMaj;
        majPos.push(-ext, y0,  cm, ext, y0,  cm);
        majPos.push(-ext, y0, -cm, ext, y0, -cm);
        majPos.push( cm, y0, -ext,  cm, y0, ext);
        majPos.push(-cm, y0, -ext, -cm, y0, ext);
      }
      floorMajorLines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(majPos, 3));

      var minPos = [];
      if (!ss.isIdle) {
        for (var kn = 0; (kn + 0.5) * stepMaj < ext - 1e-4; kn++) {
          var cn = (kn + 0.5) * stepMaj;
          minPos.push(-ext, y0,  cn, ext, y0,  cn);
          minPos.push(-ext, y0, -cn, ext, y0, -cn);
          minPos.push( cn, y0, -ext,  cn, y0, ext);
          minPos.push(-cn, y0, -ext, -cn, y0, ext);
        }
      }
      floorMinorLines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(minPos, 3));

      // Subtle chromatic shift only when actively scaled; calm original palette when idle
      if (ss.isIdle) {
        floorAxesLines.material.color.setHex(0x22303d);
        floorMajorLines.material.color.setHex(0x151e27);
        floorMinorLines.material.opacity = 0;
        floorBorderLines.material.color.setHex(0x1b2733);
      } else {
        var accentAx = harmor ? 0x26b868 : (ss.isObserverLocked ? 0x3ad6a0 : (ss.beyondHorizon ? 0xd99b44 : 0x2a6a82));
        floorAxesLines.material.color.setHex(accentAx);
        floorMajorLines.material.color.setHex(harmor ? 0x133824 : 0x1b3040);
        floorMinorLines.material.color.setHex(harmor ? 0x1a5e36 : 0x264d63);
        floorMinorLines.material.opacity = ss.gridMinorAlpha;
        floorBorderLines.material.color.setHex(harmor ? 0x194d2f : 0x223c4e);
      }

      // Corner state-space readout sprite (hidden when idle)
      if (floorScaleSprite && floorScaleCtx) {
        if (ss.isIdle) {
          floorScaleSprite.visible = false;
        } else {
          floorScaleSprite.visible = true;
          var g = floorScaleCtx;
          g.clearRect(0, 0, 512, 64);
          var sigPart = ss.sigma !== 0 ? ('8^' + (ss.sigma > 0 ? '+' : '−') + Math.abs(ss.sigma) + ' · ') : '';
          var txt = sigPart + 'T=' + ss.timeLabel + ' · Ξ=' + ss.xiLabel;
          g.font = '600 22px "Cascadia Code", Consolas, monospace';
          g.textAlign = 'right';
          g.textBaseline = 'middle';
          g.fillStyle = ss.isObserverLocked
            ? '#6ee7a0'
            : (ss.beyondHorizon ? '#ffd166' : (harmor ? '#4af28a' : '#7dd3fc'));
          g.fillText(txt, 502, 32);
          floorScaleTex.needsUpdate = true;
        }
      }
    }

    // Concentric Sentinel radiance rings around outer radius R (subtle breathing pulse when σ !== 0)
    if (floorRadRing1 && floorRadRing2) {
      var showRad = ss.sigma !== 0;
      floorRadRing1.visible = showRad;
      floorRadRing2.visible = showRad;
      if (showRad) {
        var radNorm = Math.max(0, Math.min(1, (ss.radiancePotential - 1.0) / 1.35));
        var pulse = 1 + 0.018 * Math.sin(Math.PI * 2 * (playT || 0));
        var r1 = Math.min(2.92, R * 1.32 * pulse);
        var r2 = Math.min(2.96, R * 1.72 * (2 - pulse));
        floorRadRing1.scale.set(r1, 1, r1);
        floorRadRing2.scale.set(r2, 1, r2);
        var radCol1 = harmor ? 0x39ff14 : (ss.sigma > 0 ? 0x4df3dd : 0x5aa9ff);
        var radCol2 = harmor ? 0x00ff66 : (ss.isObserverLocked ? 0x6ee7a0 : (ss.beyondHorizon ? 0xffd166 : 0x36d6c8));
        floorRadRing1.material.color.setHex(radCol1);
        floorRadRing2.material.color.setHex(radCol2);
        floorRadRing1.material.opacity = 0.16 + 0.24 * radNorm;
        floorRadRing2.material.opacity = 0.09 + 0.16 * radNorm;
      }
    }
  }

  function clearGroup(grp) {
    while (grp.children.length) {
      var ch = grp.children[0];
      grp.remove(ch);
      if (ch.geometry) ch.geometry.dispose();
    }
  }

  // Build both the Constant Hollow Sphere (Outer R + Inner Cavity rIn + Cutaway)
  // AND the Inscribed 2D f(x)/x Cartesian Slice Plane at z = 0
  function rebuildVesselAndSlice(state) {
    if (!sphereGroup) return;
    clearGroup(sphereGroup);
    clearGroup(sliceGroup);

    var R = Math.max(0.1, state.r);
    var rIn = Math.min(Math.max(0, state.rIn != null ? state.rIn : 0), R * 0.98);
    var cutaway = !!state.toggles.cutaway;
    var showSurface = state.toggles.surface !== false;
    var showWire = state.toggles.wireframe !== false;
    var harmor = !!(state.toggles && state.toggles.harmorVoid);

    var colOuterSurf = harmor ? 0x0b5229 : 0x1b7a91;
    var colOuterWire = harmor ? 0x147a3e : 0x2e506c;
    var colInnerSurf = harmor ? 0x00ff66 : 0xd95b72;
    var colInnerWire = harmor ? 0x39ff14 : 0x7b4c63;
    var colCutOuter  = harmor ? 0x0e6b36 : 0x1d88a2;
    var colCutWire   = harmor ? 0x1c8c4b : 0x366485;
    var colCutRing   = harmor ? 0x00ff66 : 0x36d6c8;
    var colCutRimOut = harmor ? 0x39ff14 : 0x4df3dd;
    var colCutInner  = harmor ? 0x00ff66 : 0xff6b7a;

    if (!cutaway) {
      // Full Outer Carrier Sphere (OSC A)
      var outerGeo = new THREE.SphereGeometry(R, 52, 34);
      if (showSurface) {
        sphereGroup.add(new THREE.Mesh(outerGeo, new THREE.MeshPhongMaterial({
          color: colOuterSurf, transparent: true, opacity: harmor ? 0.12 : 0.14,
          side: THREE.DoubleSide, depthWrite: false
        })));
      }
      if (showWire) {
        var outerWireMesh = new THREE.Mesh(outerGeo, new THREE.MeshBasicMaterial({
          color: colOuterWire, wireframe: true, transparent: true, opacity: harmor ? 0.34 : 0.36
        }));
        outerWireMesh.userData.vesselRole = 'outerWire';
        outerWireMesh.userData.baseColorHex = colOuterWire;
        sphereGroup.add(outerWireMesh);
      }
      // Inner Cavity Core Sphere (OSC B)
      if (rIn > 0.02) {
        var innerGeo = new THREE.SphereGeometry(rIn, 36, 24);
        if (showSurface) {
          sphereGroup.add(new THREE.Mesh(innerGeo, new THREE.MeshPhongMaterial({
            color: colInnerSurf, transparent: true, opacity: harmor ? 0.22 : 0.11,
            side: THREE.DoubleSide, depthWrite: false
          })));
        }
        if (showWire) {
          var innerWireMesh = new THREE.Mesh(innerGeo, new THREE.MeshBasicMaterial({
            color: colInnerWire, wireframe: true, transparent: true, opacity: harmor ? 0.48 : 0.25
          }));
          innerWireMesh.userData.vesselRole = 'innerWire';
          innerWireMesh.userData.baseColorHex = colInnerWire;
          sphereGroup.add(innerWireMesh);
        }
      }
    } else {
      // Cutaway Hollow Sphere — brings the V = 4/3·π(R³ − r³) diagram to 3D life!
      // Lower hemisphere solid + upper hemisphere gossamer wireframe + glowing annular wall
      var botOuterGeo = new THREE.SphereGeometry(R, 56, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
      if (showSurface) {
        sphereGroup.add(new THREE.Mesh(botOuterGeo, new THREE.MeshPhongMaterial({
          color: colCutOuter, transparent: true, opacity: 0.24,
          side: THREE.DoubleSide, depthWrite: false
        })));
      }
      if (showWire) {
        var topWireGeo = new THREE.SphereGeometry(R, 40, 18, 0, Math.PI * 2, 0, Math.PI / 2);
        var topCutWire = new THREE.Mesh(topWireGeo, new THREE.MeshBasicMaterial({
          color: colCutWire, wireframe: true, transparent: true, opacity: 0.24
        }));
        topCutWire.userData.vesselRole = 'outerWire';
        topCutWire.userData.baseColorHex = colCutWire;
        sphereGroup.add(topCutWire);
        var botCutWire = new THREE.Mesh(botOuterGeo, new THREE.MeshBasicMaterial({
          color: colCutWire, wireframe: true, transparent: true, opacity: 0.42
        }));
        botCutWire.userData.vesselRole = 'outerWire';
        botCutWire.userData.baseColorHex = colCutWire;
        sphereGroup.add(botCutWire);
      }

      // Annular Hollow Shell Wall Cap at y = 0 (between rIn and R)
      if (showSurface && R > rIn + 0.005) {
        var ringGeo = new THREE.RingGeometry(rIn, R, 72);
        ringGeo.rotateX(-Math.PI / 2);
        sphereGroup.add(new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
          color: colCutRing, transparent: true, opacity: 0.25,
          side: THREE.DoubleSide, depthWrite: false
        })));
      }
      sphereGroup.add(makeCircleLoop(R, 96, colCutRimOut, 0.75, 'xz'));

      // Inner Cavity Bowl & Rim (rIn)
      if (rIn > 0.02) {
        var botInnerGeo = new THREE.SphereGeometry(rIn, 40, 18, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
        if (showSurface) {
          sphereGroup.add(new THREE.Mesh(botInnerGeo, new THREE.MeshPhongMaterial({
            color: colCutInner, transparent: true, opacity: harmor ? 0.30 : 0.22,
            side: THREE.DoubleSide, depthWrite: false
          })));
          var cavDisk = new THREE.CircleGeometry(rIn, 64);
          cavDisk.rotateX(-Math.PI / 2);
          sphereGroup.add(new THREE.Mesh(cavDisk, new THREE.MeshBasicMaterial({
            color: colCutInner, transparent: true, opacity: harmor ? 0.22 : 0.16,
            side: THREE.DoubleSide, depthWrite: false
          })));
        }
        sphereGroup.add(makeCircleLoop(rIn, 72, colCutInner, 0.88, 'xz'));
      }
    }

    // Store base opacities so §5.6 Cavity Collapse (λ) can fade shells into void without rebuilding geometry
    for (var sm = 0; sm < sphereGroup.children.length; sm++) {
      var ch = sphereGroup.children[sm];
      if (ch && ch.material && typeof ch.material.opacity === 'number') {
        ch.userData.baseOpacity = ch.material.opacity;
      }
    }

    // ---- Internal 2D f(x)/x Cartesian Slice Plane at z = 0 ----
    // Inscribed cleanly inside x² + y² ≤ R² so it floats inside the sphere like a precision scope dial
    var gridPos = [];
    var divs = 4; // 4 subdivisions per half-axis => step = R / 4
    var step = R / divs;
    for (var i = -divs + 1; i <= divs - 1; i++) {
      if (i === 0) continue;
      var coord = i * step;
      var span = Math.sqrt(Math.max(0, R * R - coord * coord));
      // Vertical grid line at x = coord
      gridPos.push(coord, -span, 0, coord, span, 0);
      // Horizontal grid line at y = coord
      gridPos.push(-span, coord, 0, span, coord, 0);
    }
    var gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPos, 3));
    sliceGroup.add(new THREE.LineSegments(gridGeo, new THREE.LineBasicMaterial({
      color: 0x36d6c8, transparent: true, opacity: 0.16
    })));

    // Principal x and f(x) axes with tick marks
    var axisPos = [
      -R, 0, 0, R, 0, 0,
      0, -R, 0, 0, R, 0
    ];
    var tickLen = R * 0.032;
    for (var tIdx = -divs; tIdx <= divs; tIdx++) {
      if (tIdx === 0) continue;
      var tc = tIdx * step;
      axisPos.push(tc, -tickLen, 0, tc, tickLen, 0);
      axisPos.push(-tickLen, tc, 0, tickLen, tc, 0);
    }
    var axGeo = new THREE.BufferGeometry();
    axGeo.setAttribute('position', new THREE.Float32BufferAttribute(axisPos, 3));
    sliceGroup.add(new THREE.LineSegments(axGeo, new THREE.LineBasicMaterial({
      color: 0x6ee7a0, transparent: true, opacity: 0.55
    })));

    // Outer R rim & Inner rIn circle on the z = 0 slice plane
    sliceGroup.add(makeCircleLoop(R, 96, 0x36d6c8, 0.52, 'xy'));
    if (rIn > 0.02) {
      sliceGroup.add(makeCircleLoop(rIn, 72, 0xff7b89, 0.42, 'xy'));
    }

    // Subtle z=0 translucent glass disc
    var discGeo = new THREE.CircleGeometry(R, 72);
    sliceGroup.add(new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({
      color: 0x0d2530, transparent: true, opacity: 0.14,
      side: THREE.DoubleSide, depthWrite: false
    })));

    // Axis labels inside the sphere
    var lblScale = Math.max(0.16, R * 0.18);
    var lblX = makeLabelSprite('x (+R)', '#6ee7a0', lblScale);
    lblX.position.set(R * 0.86, -R * 0.09, 0.01);
    sliceGroup.add(lblX);

    var lblFx = makeLabelSprite('f(x)', '#4df3dd', lblScale);
    lblFx.position.set(R * 0.13, R * 0.88, 0.01);
    sliceGroup.add(lblFx);

    sliceGroup.visible = state.toggles.sliceGrid !== false;
    rebuildFourBit(state);
    rebuildResonance(state);
  }

  // ---- §§1–3 Active Dual-Sphere Coupled Modal Resonance & Archimedes Constant-Area Slice ----
  function rebuildResonance(state) {
    if (!resonanceGroup) return;
    clearGroup(resonanceGroup);
    lastResSliceKey = '';

    var R = Math.max(0.1, state.r);
    var rIn = Math.min(Math.max(0, state.rIn != null ? state.rIn : 0), R * 0.98);
    var harmor = !!(state.toggles && state.toggles.harmorVoid);

    // 1. Coupled Radial Breathing Mode Nodal Rings (l = 0, §3.1):
    //    - Outer Mode (OSC A): k_1 = pi / R (1x)
    //    - Inner Cavity Mode (OSC B): k_1 = pi / r (alpha = R/r)
    //    - Hollow Shell Wall Mode: k_1 = pi / (R - r) at mid-shell radius (R + r) / 2
    resModeOuterRing = makeCircleLoop(1.0, 96, harmor ? 0x39ff14 : 0x4df3dd, 0.72, 'xz');
    resModeOuterRing.scale.set(R, 1, R);
    resonanceGroup.add(resModeOuterRing);

    resModeInnerRing = makeCircleLoop(1.0, 72, harmor ? 0x00ff66 : 0xff6b7a, 0.85, 'xz');
    resModeInnerRing.scale.set(Math.max(0.001, rIn), 1, Math.max(0.001, rIn));
    resModeInnerRing.visible = rIn > 0.01;
    resonanceGroup.add(resModeInnerRing);

    var rMid = 0.5 * (R + rIn);
    resModeWallRing = makeCircleLoop(1.0, 84, 0xffd166, 0.78, 'xz');
    resModeWallRing.scale.set(rMid, 1, rMid);
    resModeWallRing.visible = (R - rIn) > 0.01;
    resonanceGroup.add(resModeWallRing);

    // 2. -3 dB Half-Power Bow Tangency Reference Ring at R / sqrt(2) ≈ 0.7071 R (§5.7 preview)
    var rHalf = R * Math.SQRT1_2;
    resHalfPowerRing = makeCircleLoop(rHalf, 72, 0x9d8cff, 0.36, 'xy');
    resonanceGroup.add(resHalfPowerRing);

    // 3. Archimedes Constant-Area Corridor Boundary Rings at z = -rIn and z = +rIn
    if (rIn > 0.02 && rIn < R * 0.99) {
      var rhoCap = Math.sqrt(Math.max(0, R * R - rIn * rIn));
      var capFront = makeCircleLoop(rhoCap, 64, 0x6ee7a0, 0.35, 'xy');
      capFront.position.z = rIn;
      var capBack = makeCircleLoop(rhoCap, 64, 0x6ee7a0, 0.35, 'xy');
      capBack.position.z = -rIn;
      resonanceGroup.add(capFront, capBack);
    }

    // 4. Archimedes Moving Cross-Sectional Annular Disc perpendicular to Z-axis at z = sliceZ (§3.3)
    resSliceMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.01, R, 72),
      new THREE.MeshBasicMaterial({
        color: harmor ? 0x00ff66 : 0x6ee7a0,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    resonanceGroup.add(resSliceMesh);

    resSliceOuterRim = makeCircleLoop(1.0, 84, harmor ? 0x39ff14 : 0x4df3dd, 0.92, 'xy');
    resSliceInnerRim = makeCircleLoop(1.0, 64, harmor ? 0x00ff66 : 0xff6b7a, 0.95, 'xy');
    resonanceGroup.add(resSliceOuterRim, resSliceInnerRim);

    resSliceSpokes = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.72 })
    );
    resonanceGroup.add(resSliceSpokes);
  }

  // ---- §10 Cutaway Floor 3D Wavetable (GitWave Aesthetic) & MiniMeters 3D Spectrogram ----
  function initFloorWt() {
    floorWtGroup = new THREE.Group();
    floorWtGroup.visible = false;
    scene.add(floorWtGroup);

    var S = FLOOR_SLICES, B = FLOOR_BINS;
    var vCount = S * B;
    floorSurfPos = new Float32Array(vCount * 3);
    floorSurfCol = new Float32Array(vCount * 3);
    var indices = new Uint16Array((S - 1) * (B - 1) * 6);
    var ptr = 0;
    for (var s = 0; s < S - 1; s++) {
      for (var b = 0; b < B - 1; b++) {
        var i0 = s * B + b;
        var i1 = i0 + 1;
        var i2 = (s + 1) * B + b;
        var i3 = i2 + 1;
        indices[ptr++] = i0; indices[ptr++] = i2; indices[ptr++] = i1;
        indices[ptr++] = i1; indices[ptr++] = i2; indices[ptr++] = i3;
      }
    }
    var surfGeom = new THREE.BufferGeometry();
    surfGeom.setAttribute('position', new THREE.BufferAttribute(floorSurfPos, 3));
    surfGeom.setAttribute('color', new THREE.BufferAttribute(floorSurfCol, 3));
    surfGeom.setIndex(new THREE.BufferAttribute(indices, 1));
    floorSurfaceMesh = new THREE.Mesh(
      surfGeom,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    floorWtGroup.add(floorSurfaceMesh);

    // Delicate wireframe ribs (every depth slice + every 6th spine)
    var ribSegs = S * (B - 1);
    var spineCount = Math.floor((B - 1) / 6) + 1;
    var spineSegs = spineCount * (S - 1);
    var totalWireVerts = (ribSegs + spineSegs) * 2;
    floorWirePos = new Float32Array(totalWireVerts * 3);
    floorWireCol = new Float32Array(totalWireVerts * 3);
    var wireGeom = new THREE.BufferGeometry();
    wireGeom.setAttribute('position', new THREE.BufferAttribute(floorWirePos, 3));
    wireGeom.setAttribute('color', new THREE.BufferAttribute(floorWireCol, 3));
    floorWireLines = new THREE.LineSegments(
      wireGeom,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.45,
        depthWrite: false
      })
    );
    floorWtGroup.add(floorWireLines);

    // Luminous front rim edge (z = +zSpan)
    floorFrontPos = new Float32Array(B * 3);
    var frontGeom = new THREE.BufferGeometry();
    frontGeom.setAttribute('position', new THREE.BufferAttribute(floorFrontPos, 3));
    floorFrontLine = new THREE.Line(
      frontGeom,
      new THREE.LineBasicMaterial({ color: 0xb8e8ff, transparent: true, opacity: 0.96 })
    );
    floorWtGroup.add(floorFrontLine);

    // Travelling golden WT POS slice (Wavetable) or 2D EQ Peak Contour at z = 0 (Spectrogram)
    floorActivePos = new Float32Array(B * 3);
    var actGeom = new THREE.BufferGeometry();
    actGeom.setAttribute('position', new THREE.BufferAttribute(floorActivePos, 3));
    floorActiveLine = new THREE.Line(
      actGeom,
      new THREE.LineBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 1.0 })
    );
    floorWtGroup.add(floorActiveLine);

    // MiniMeters 2D Animated Equalizer Curtain standing vertically on z = 0 (2D f(x) Slice)
    floorEqPos = new Float32Array(B * 2 * 3);
    floorEqCol = new Float32Array(B * 2 * 3);
    var eqIdx = new Uint16Array((B - 1) * 6);
    var ep = 0;
    for (var eb = 0; eb < B - 1; eb++) {
      var bot0 = eb * 2, top0 = bot0 + 1;
      var bot1 = (eb + 1) * 2, top1 = bot1 + 1;
      eqIdx[ep++] = bot0; eqIdx[ep++] = top0; eqIdx[ep++] = bot1;
      eqIdx[ep++] = bot1; eqIdx[ep++] = top0; eqIdx[ep++] = top1;
    }
    var eqGeom = new THREE.BufferGeometry();
    eqGeom.setAttribute('position', new THREE.BufferAttribute(floorEqPos, 3));
    eqGeom.setAttribute('color', new THREE.BufferAttribute(floorEqCol, 3));
    eqGeom.setIndex(new THREE.BufferAttribute(eqIdx, 1));
    floorEqCurtain = new THREE.Mesh(
      eqGeom,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    floorEqCurtain.visible = false;
    floorWtGroup.add(floorEqCurtain);

    // MiniMeters Cyan Spectral Tilt Line across z = 0
    floorTiltPos = new Float32Array(B * 3);
    var tiltGeom = new THREE.BufferGeometry();
    tiltGeom.setAttribute('position', new THREE.BufferAttribute(floorTiltPos, 3));
    floorTiltLine = new THREE.Line(
      tiltGeom,
      new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.85 })
    );
    floorTiltLine.visible = false;
    floorWtGroup.add(floorTiltLine);
  }

  // MiniMeters vibrant spectrum ramp: deep violet -> magenta -> hot crimson (low/mid peaks) -> electric cyan (highs)
  function miniMetersRgb(u, mag, harmor) {
    if (harmor) {
      var g = 0.25 + 0.75 * Math.min(1, mag * 1.15);
      return [0.04 + 0.22 * mag, g, 0.16 + 0.28 * mag];
    }
    var e = Math.max(0, Math.min(1, mag));
    if (u < 0.42) {
      // Bass & low-mid: deep purple -> vivid magenta -> hot crimson peak
      if (e > 0.68) {
        var t1 = (e - 0.68) / 0.32;
        return [0.92 + 0.08 * t1, 0.09 + 0.14 * (1 - t1), 0.52 * (1 - t1) + 0.24 * t1];
      }
      var t0 = e / 0.68;
      return [0.22 + 0.68 * t0, 0.06 + 0.08 * t0, 0.45 + 0.35 * t0];
    }
    // Mid-to-highs: royal indigo -> electric sky blue -> bright cyan shimmer
    var hi = (u - 0.42) / 0.58;
    return [
      0.16 * (1 - hi) + 0.38 * e * hi,
      0.20 + 0.68 * e * (0.55 + 0.45 * hi),
      0.56 + 0.42 * e
    ];
  }

  // GitWave volumetric wavetable ramp: vivid indigo trough -> luminous violet/cyan body -> ice-cyan crests
  function wavetableRgb(yNorm, inCavity, depthFade, harmor) {
    var a = Math.max(0, Math.min(1, 0.5 + 0.5 * yNorm));
    var f = 0.52 + 0.48 * depthFade;
    if (harmor) {
      return [0.06 * f, (0.38 + 0.62 * a) * f, (0.18 + 0.30 * a) * f];
    }
    var cr = (0.34 + 0.28 * a + (inCavity ? 0.08 : 0)) * f;
    var cg = (0.24 + 0.64 * a + (inCavity ? 0.14 : 0)) * f;
    var cb = (0.82 + 0.18 * a) * f;
    return [Math.min(1, cr), Math.min(1, cg), Math.min(1, cb)];
  }

  // Viscoelastic Eikonal Tank ramp: cyan positive crest, coral negative trough, gold propagation velocity shimmer
  function tankRgb(yNorm, velNorm, inCavity, harmor) {
    var pos = Math.max(0, Math.min(1, yNorm * 1.35));
    var neg = Math.max(0, Math.min(1, -yNorm * 1.35));
    var spd = Math.max(0, Math.min(1, Math.abs(velNorm) * 4.5));
    if (harmor) {
      var lum = Math.min(1, (pos + neg) * 0.92 + spd * 0.55);
      return [0.06 * pos + 0.24 * spd, (inCavity ? 0.20 : 0.10) + 0.90 * lum, 0.14 * neg + 0.35 * spd];
    }
    var baseR = inCavity ? 0.18 : 0.06;
    var baseG = inCavity ? 0.10 : 0.14;
    var baseB = inCavity ? 0.22 : 0.28;
    return [
      Math.min(1, baseR + 0.88 * neg + 0.42 * spd + 0.14 * pos),
      Math.min(1, baseG + 0.84 * pos + 0.52 * spd + 0.16 * neg),
      Math.min(1, baseB + 0.82 * pos + 0.44 * neg + 0.28 * spd)
    ];
  }

  function updateFloorWt(playT, state, field) {
    if (!floorWtGroup) return;
    var on = !!(state.toggles && state.toggles.floorWt);
    floorWtGroup.visible = on;
    if (!on) return;

    if (!field && Harmony.engine && Harmony.engine.floorField) {
      field = Harmony.engine.floorField(state, playT, { slices: FLOOR_SLICES, bins: FLOOR_BINS });
    }
    if (!field) return;

    var S = field.slices, B = field.bins;
    var R = field.R;
    var isSpec = field.mode === 'spectrogram';
    var isTank = field.mode === 'tank';
    var harmor = !!(state.toggles && state.toggles.harmorVoid);
    var yScale = isSpec ? (R * 0.68) : (isTank ? (R * 0.42) : (R * 0.36));
    var lamFloor = (typeof state.collapseLambda === 'number') ? Math.max(0, Math.min(1, state.collapseLambda)) : 0;
    var muFloor = (typeof state.itwaveMorph === 'number') ? Math.max(0, Math.min(1, state.itwaveMorph)) : 0;
    var endoFloor = (Harmony.engine && Harmony.engine.itwaveEndomorphismWeights)
      ? Harmony.engine.itwaveEndomorphismWeights(lamFloor, muFloor)
      : { waveGain: 1, sliceGain: 0 };
    var zFlatFloor = lamFloor > 1e-4 ? Math.max(0.002, 1 - lamFloor) : 1;
    var floorFade = endoFloor.waveGain * (1 - lamFloor * 0.35);

    if (endoFloor.waveGain <= 0.02 && lamFloor > 0.85) {
      floorWtGroup.visible = false;
      return;
    }

    floorSurfaceMesh.material.opacity = (isSpec ? 0.74 : (isTank ? 0.78 : 0.66)) * floorFade;
    floorWireLines.material.opacity = (isSpec ? 0.38 : (isTank ? 0.48 : 0.54)) * floorFade;
    if (floorFrontLine && floorFrontLine.material) {
      floorFrontLine.material.transparent = true;
      floorFrontLine.material.opacity = 0.9 * endoFloor.waveGain;
    }
    if (floorActiveLine && floorActiveLine.material) {
      floorActiveLine.material.transparent = true;
      floorActiveLine.material.opacity = 0.95 * endoFloor.waveGain;
    }

    // 1. Update 3D Floor Surface vertices & vertex colors (Z collapses smoothly with Collapse λ -> 1)
    for (var s = 0; s < S; s++) {
      var z = field.rowZ[s] * zFlatFloor;
      var halfW = field.rowHalfW[s];
      var inCav = field.rowInCavity[s] === 1;
      var row = field.rows[s];
      var vRow = (isTank && field.velRows) ? field.velRows[s] : null;
      var depthFade = S > 1 ? (s / (S - 1)) : 1;

      for (var b = 0; b < B; b++) {
        var u = B > 1 ? (b / (B - 1)) : 0.5;
        var x = (u * 2 - 1) * halfW;
        var y = row[b] * yScale;
        var vi = (s * B + b) * 3;
        floorSurfPos[vi]     = x;
        floorSurfPos[vi + 1] = y;
        floorSurfPos[vi + 2] = z;

        var invD = 1 / Math.max(0.25, field.depth);
        var rgb = isSpec
          ? miniMetersRgb(u, row[b] * invD, harmor)
          : (isTank
            ? tankRgb(row[b] * invD, vRow ? (vRow[b] * invD) : 0, inCav, harmor)
            : wavetableRgb(row[b] * invD, inCav, depthFade, harmor));
        floorSurfCol[vi]     = rgb[0];
        floorSurfCol[vi + 1] = rgb[1];
        floorSurfCol[vi + 2] = rgb[2];
      }
    }
    floorSurfaceMesh.geometry.attributes.position.needsUpdate = true;
    floorSurfaceMesh.geometry.attributes.color.needsUpdate = true;

    // 2. Update wireframe ribs & spines
    var wp = 0;
    for (var rs = 0; rs < S; rs++) {
      for (var rb = 0; rb < B - 1; rb++) {
        var a0 = (rs * B + rb) * 3;
        var a1 = a0 + 3;
        floorWirePos[wp] = floorSurfPos[a0]; floorWirePos[wp + 1] = floorSurfPos[a0 + 1] + 0.002; floorWirePos[wp + 2] = floorSurfPos[a0 + 2];
        floorWireCol[wp] = Math.min(1, floorSurfCol[a0] * 1.25); floorWireCol[wp + 1] = Math.min(1, floorSurfCol[a0 + 1] * 1.25); floorWireCol[wp + 2] = Math.min(1, floorSurfCol[a0 + 2] * 1.25);
        wp += 3;
        floorWirePos[wp] = floorSurfPos[a1]; floorWirePos[wp + 1] = floorSurfPos[a1 + 1] + 0.002; floorWirePos[wp + 2] = floorSurfPos[a1 + 2];
        floorWireCol[wp] = Math.min(1, floorSurfCol[a1] * 1.25); floorWireCol[wp + 1] = Math.min(1, floorSurfCol[a1 + 1] * 1.25); floorWireCol[wp + 2] = Math.min(1, floorSurfCol[a1 + 2] * 1.25);
        wp += 3;
      }
    }
    for (var sb = 0; sb < B; sb += 6) {
      for (var ss = 0; ss < S - 1; ss++) {
        var c0 = (ss * B + sb) * 3;
        var c1 = ((ss + 1) * B + sb) * 3;
        floorWirePos[wp] = floorSurfPos[c0]; floorWirePos[wp + 1] = floorSurfPos[c0 + 1] + 0.002; floorWirePos[wp + 2] = floorSurfPos[c0 + 2];
        floorWireCol[wp] = floorSurfCol[c0]; floorWireCol[wp + 1] = floorSurfCol[c0 + 1]; floorWireCol[wp + 2] = floorSurfCol[c0 + 2];
        wp += 3;
        floorWirePos[wp] = floorSurfPos[c1]; floorWirePos[wp + 1] = floorSurfPos[c1 + 1] + 0.002; floorWirePos[wp + 2] = floorSurfPos[c1 + 2];
        floorWireCol[wp] = floorSurfCol[c1]; floorWireCol[wp + 1] = floorSurfCol[c1 + 1]; floorWireCol[wp + 2] = floorSurfCol[c1 + 2];
        wp += 3;
      }
    }
    floorWireLines.geometry.attributes.position.needsUpdate = true;
    floorWireLines.geometry.attributes.color.needsUpdate = true;

    // 3. Front luminous edge (s = S - 1)
    var frontRowStart = (S - 1) * B * 3;
    for (var fb = 0; fb < B; fb++) {
      var fi = frontRowStart + fb * 3;
      floorFrontPos[fb * 3]     = floorSurfPos[fi];
      floorFrontPos[fb * 3 + 1] = floorSurfPos[fi + 1] + 0.005;
      floorFrontPos[fb * 3 + 2] = floorSurfPos[fi + 2];
    }
    floorFrontLine.material.color.setHex(harmor ? 0x7affad : (isSpec ? 0x67e8f9 : 0xb8e8ff));
    floorFrontLine.geometry.attributes.position.needsUpdate = true;

    // 4. Active Slice / 2D EQ Center Plane (hands off cleanly to 2D ItWave Spectrogram as μ -> 1)
    var actZ = isSpec ? 0 : (field.activeZ * zFlatFloor);
    var actHalfW = Math.sqrt(Math.max(0.01, field.rEff * field.rEff - (isSpec ? 0 : field.activeZ * field.activeZ)));
    var eqPeakScale = R * 0.78 * Math.min(1.2, field.depth + 0.25);
    if (floorEqCurtain && floorEqCurtain.material) {
      floorEqCurtain.material.opacity = 0.86 * endoFloor.waveGain;
    }

    for (var ab = 0; ab < B; ab++) {
      var au = B > 1 ? (ab / (B - 1)) : 0.5;
      var ax = (au * 2 - 1) * actHalfW;
      var ay = isSpec ? (field.eqCenter[ab] * eqPeakScale) : (field.activeSlice[ab] * yScale);
      floorActivePos[ab * 3]     = ax;
      floorActivePos[ab * 3 + 1] = ay + 0.008;
      floorActivePos[ab * 3 + 2] = actZ;

      if (isSpec) {
        var botVi = (ab * 2) * 3;
        var topVi = botVi + 3;
        var er = miniMetersRgb(au, field.eqCenter[ab], harmor);
        floorEqPos[botVi] = ax; floorEqPos[botVi + 1] = 0;  floorEqPos[botVi + 2] = 0;
        floorEqPos[topVi] = ax; floorEqPos[topVi + 1] = ay; floorEqPos[topVi + 2] = 0;
        floorEqCol[botVi] = er[0] * 0.35; floorEqCol[botVi + 1] = er[1] * 0.35; floorEqCol[botVi + 2] = er[2] * 0.45;
        floorEqCol[topVi] = Math.min(1, er[0] * 1.15); floorEqCol[topVi + 1] = Math.min(1, er[1] * 1.15); floorEqCol[topVi + 2] = Math.min(1, er[2] * 1.15);

        floorTiltPos[ab * 3]     = ax;
        floorTiltPos[ab * 3 + 1] = field.tiltLine[ab] * eqPeakScale * 0.85;
        floorTiltPos[ab * 3 + 2] = 0.006;
      }
    }
    floorActiveLine.material.color.setHex(isSpec ? (harmor ? 0x7affad : 0x67e8f9) : 0xffb84d);
    floorActiveLine.geometry.attributes.position.needsUpdate = true;

    floorEqCurtain.visible = isSpec;
    floorTiltLine.visible = isSpec;
    if (isSpec) {
      floorEqCurtain.geometry.attributes.position.needsUpdate = true;
      floorEqCurtain.geometry.attributes.color.needsUpdate = true;
      floorTiltLine.geometry.attributes.position.needsUpdate = true;
    }
  }

  // ---- Goal 1 & 2: ItWave 2D Spectrogram Display on the central z = 0 f(x) Slice ----
  function initItWaveSlice() {
    itwaveSliceGroup = new THREE.Group();
    itwaveSliceGroup.visible = false;
    itwaveSliceGroup.position.z = -0.003; // sit directly behind foreground curve on z = 0
    scene.add(itwaveSliceGroup);

    itwaveSliceCv = document.createElement('canvas');
    itwaveSliceCv.width = 96;
    itwaveSliceCv.height = 96;
    itwaveSliceCtx = itwaveSliceCv.getContext('2d');
    itwaveSliceImgData = itwaveSliceCtx.createImageData(96, 96);

    itwaveSliceTex = new THREE.CanvasTexture(itwaveSliceCv);
    itwaveSliceTex.minFilter = THREE.LinearFilter;
    itwaveSliceTex.magFilter = THREE.LinearFilter;
    itwaveSliceTex.generateMipmaps = false;

    var mat = new THREE.MeshBasicMaterial({
      map: itwaveSliceTex,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    // Inscribed square [-1, 1]^2 scaled to R * sqrt(2) / 2 so corners kiss the outer sphere rim x^2 + y^2 = R^2
    itwaveSquareMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    itwaveSquareMesh.renderOrder = 2;
    itwaveSliceGroup.add(itwaveSquareMesh);

    // Full circular disc fill (radius 1 scaled to R)
    itwaveDiscMesh = new THREE.Mesh(new THREE.CircleGeometry(1, 72), mat);
    itwaveDiscMesh.visible = false;
    itwaveDiscMesh.renderOrder = 2;
    itwaveSliceGroup.add(itwaveDiscMesh);

    // Subtle square frame border (matching 2d_slice_display.mp4 neon-green frame)
    var bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.Float32BufferAttribute([
      -1, -1, 0.001,  1, -1, 0.001,
       1, -1, 0.001,  1,  1, 0.001,
       1,  1, 0.001, -1,  1, 0.001,
      -1,  1, 0.001, -1, -1, 0.001
    ], 3));
    itwaveBorderLine = new THREE.LineSegments(bGeo, new THREE.LineBasicMaterial({
      color: 0x4af28a, transparent: true, opacity: 0.45
    }));
    itwaveBorderLine.renderOrder = 3;
    itwaveSliceGroup.add(itwaveBorderLine);

    // Live vertical playhead scanline sweeping across the current ItWave slot
    var sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.Float32BufferAttribute([
      0, -1, 0.002,  0, 1, 0.002
    ], 3));
    itwaveScanLine = new THREE.Line(sGeo, new THREE.LineBasicMaterial({
      color: 0x7affad, transparent: true, opacity: 0.55
    }));
    itwaveScanLine.renderOrder = 4;
    itwaveSliceGroup.add(itwaveScanLine);

    // Bottom slot progress bar (matching 2d_slice_display.mp4)
    var pBgGeo = new THREE.BufferGeometry();
    pBgGeo.setAttribute('position', new THREE.Float32BufferAttribute([
      -1, -1.045, 0.002,  1, -1.045, 0.002
    ], 3));
    itwaveProgBg = new THREE.Line(pBgGeo, new THREE.LineBasicMaterial({
      color: 0x1b4d3e, transparent: true, opacity: 0.65
    }));
    itwaveSliceGroup.add(itwaveProgBg);

    var pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.Float32BufferAttribute([
      -1, -1.045, 0.003,  -1, -1.045, 0.003
    ], 3));
    itwaveProgLine = new THREE.Line(pGeo, new THREE.LineBasicMaterial({
      color: 0x4af28a, transparent: true, opacity: 0.92
    }));
    itwaveSliceGroup.add(itwaveProgLine);

    // Coherent Quadrature Wireframe Oscillator Lattice (WIRE_R x WIRE_C horizontal + vertical segments)
    // Driven live by the unified STFT time-window state: Sine mag + Cosine freq-gradient + Event-Cam Δ + Klein V4!
    var segCount = WIRE_R * (WIRE_C - 1) + WIRE_C * (WIRE_R - 1);
    itwaveWirePos = new Float32Array(segCount * 2 * 3);
    itwaveWireCol = new Float32Array(segCount * 2 * 3);
    var wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.BufferAttribute(itwaveWirePos, 3));
    wGeo.setAttribute('color', new THREE.BufferAttribute(itwaveWireCol, 3));
    itwaveWireLines = new THREE.LineSegments(wGeo, new THREE.LineBasicMaterial({
      vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false
    }));
    itwaveWireLines.visible = false;
    itwaveWireLines.renderOrder = 5;
    itwaveSliceGroup.add(itwaveWireLines);
  }

  function updateItWaveSlice(state, specFrame, morphInfo) {
    if (!itwaveSliceGroup) return;
    var lam = (state && typeof state.collapseLambda === 'number') ? Math.max(0, Math.min(1, state.collapseLambda)) : 0;
    var mu = (state && typeof state.itwaveMorph === 'number') ? Math.max(0, Math.min(1, state.itwaveMorph)) : 0;
    var endo = (morphInfo && morphInfo.endomorphism)
      ? morphInfo.endomorphism
      : (Harmony.engine && Harmony.engine.itwaveEndomorphismWeights
        ? Harmony.engine.itwaveEndomorphismWeights(lam, mu)
        : { waveGain: 1, sliceGain: 0 });

    // Pure quadrature endomorphism: at μ = 0, sliceGain = 0 (zero ItWave clutter over 1D wave);
    // at λ = 1, μ = 1, sliceGain = 1.0 (full crisp ItWave display, waveGain = 0).
    var show = (endo.sliceGain > 0.015) && !!(specFrame && specFrame.plane && specFrame.rows && specFrame.cols);
    itwaveSliceGroup.visible = show;
    if (!show) return;

    var R = Math.max(0.1, state.r || 1);
    var isDisc = (state.itwaveAspect === 'disc');
    var halfExt = isDisc ? R : (R * Math.SQRT1_2); // R/sqrt(2) inscribed square fits strictly inside x^2+y^2 <= R^2
    itwaveSquareMesh.visible = !isDisc;
    itwaveDiscMesh.visible = isDisc;
    itwaveBorderLine.visible = !isDisc;
    itwaveProgBg.visible = !isDisc;
    itwaveProgLine.visible = !isDisc;
    if (isDisc) {
      itwaveDiscMesh.scale.set(R, R, 1);
      itwaveScanLine.scale.set(1, R, 1);
    } else {
      itwaveSquareMesh.scale.set(halfExt, halfExt, 1);
      itwaveBorderLine.scale.set(halfExt, halfExt, 1);
      itwaveProgBg.scale.set(halfExt, halfExt, 1);
      itwaveScanLine.scale.set(1, halfExt, 1);
    }

    // Quadrature amplitude sin(π/2·μ) * (0.20 + 0.80·λ)
    itwaveSquareMesh.material.opacity = Math.min(0.98, endo.sliceGain * 0.98);
    if (itwaveBorderLine && itwaveBorderLine.material) itwaveBorderLine.material.opacity = 0.48 * endo.sliceGain;
    if (itwaveScanLine && itwaveScanLine.material) itwaveScanLine.material.opacity = 0.55 * endo.sliceGain;

    // Live playhead scanline & bottom progress bar
    var scanFrac = Math.max(0, Math.min(1, Number(specFrame.scanFrac || 0)));
    var scanX = (scanFrac * 2 - 1) * halfExt;
    itwaveScanLine.position.x = scanX;
    itwaveScanLine.visible = specFrame.frameMode !== 'rolling';

    if (!isDisc && itwaveProgLine) {
      var pArr = itwaveProgLine.geometry.attributes.position.array;
      pArr[0] = -halfExt; pArr[1] = -halfExt * 1.045; pArr[2] = 0.003;
      pArr[3] = scanX;    pArr[4] = -halfExt * 1.045; pArr[5] = 0.003;
      itwaveProgLine.geometry.attributes.position.needsUpdate = true;
    }

    // Repaint canvas texture when frame, palette, active partial count K(μ), or Klein V4 phase/twin changes
    var pal = state.itwavePalette || 'demod';
    var kvTex = (Harmony.engine && Harmony.engine.kleinV4State)
      ? Harmony.engine.kleinV4State(state.kleinMorph, state.twinMode || 'off')
      : null;
    var twinMode = kvTex ? kvTex.mode : (state.twinMode || 'off');
    var kmBucket = kvTex ? Math.round(kvTex.kleinMorph * 50) : 0;
    var phBucket = (twinMode !== 'off') ? Math.round((state.phaseRad || 0) * 18) : 0;
    var activeK = (morphInfo && morphInfo.active) ? morphInfo.activePartials : specFrame.rows;
    var archSpecLive = (state && state.toggles && state.toggles.resonanceMode && state.toggles.archSpec && state._lastArchSpec && state._lastArchSpec.outPlane && state._lastArchSpec.rows === specFrame.rows && state._lastArchSpec.cols === specFrame.cols)
      ? state._lastArchSpec
      : null;
    var archSig = archSpecLive
      ? (archSpecLive.mode + ':' + Math.round(archSpecLive.zNorm * 40) + ':' + Math.round(archSpecLive.helixAngleRad * 12))
      : '0';
    var texSig = [
      specFrame.source, specFrame.profile, specFrame.freqAxis,
      specFrame.slotIndex, specFrame.rows, specFrame.cols,
      pal, twinMode, kmBucket, phBucket, activeK, mu.toFixed(2), archSig,
      specFrame.frameMode === 'rolling' ? Math.round(performance.now() / 33) : 0
    ].join('|');

    if (texSig === lastItWaveTexSig) return;
    lastItWaveTexSig = texSig;

    var P = specFrame.rows, C = specFrame.cols;
    if (itwaveSliceCv.width !== C || itwaveSliceCv.height !== P) {
      itwaveSliceCv.width = C;
      itwaveSliceCv.height = P;
      itwaveSliceImgData = itwaveSliceCtx.createImageData(C, P);
    }
    var data = itwaveSliceImgData.data;
    var rowMask = (morphInfo && morphInfo.active && morphInfo.rowMask && mu < 0.995) ? morphInfo.rowMask : null;
    var src = archSpecLive
      ? archSpecLive.outPlane
      : ((pal === 'event' && specFrame.deltaPlane) ? specFrame.deltaPlane : specFrame.plane);

    // Klein Four-Group V4 = {P, P̄, -P, -P̄} operating continuously inside the 2D spectrogram plane
    var klein = ((kvTex ? (kvTex.showAnti || kvTex.showConj) : (twinMode !== 'off')) && Harmony.engine && Harmony.engine.applyKleinV4ToPlane)
      ? Harmony.engine.applyKleinV4ToPlane(src, P, C, { twinMode: twinMode, kleinMorph: state.kleinMorph, phaseRad: state.phaseRad || 0 })
      : null;

    for (var p = 0; p < P; p++) {
      var mW = rowMask ? rowMask[p] : 1.0;
      var yImg = P - 1 - p;
      var rowOff = p * C;
      var imgOff = yImg * C * 4;
      for (var c = 0; c < C; c++) {
        var idxSrc = rowOff + c;
        var raw = src[idxSrc];
        var v = rowMask ? (raw * (0.04 + 0.96 * mW)) : raw;
        var r = 0, g = 0, b = 0, a = 0;
        if (pal === 'color' && specFrame.colorRgba) {
          var maskF = rowMask ? (0.04 + 0.96 * mW) : 1.0;
          var co = idxSrc * 4;
          r = Math.round(specFrame.colorRgba[co] * maskF);
          g = Math.round(specFrame.colorRgba[co + 1] * maskF);
          b = Math.round(specFrame.colorRgba[co + 2] * maskF);
          a = Math.round(specFrame.colorRgba[co + 3] * (0.25 + 0.75 * maskF));
        } else if (pal === 'event') {
          if (v > 0.015) {
            var pv = Math.min(1, v);
            r = Math.round(pv * 48);
            g = Math.round(pv * 245);
            b = Math.round(pv * 255);
            a = Math.round(Math.min(255, 25 + pv * 230));
          } else if (v < -0.015) {
            var nv = Math.min(1, -v);
            r = Math.round(nv * 255);
            g = Math.round(nv * 134);
            b = Math.round(nv * 30);
            a = Math.round(Math.min(255, 25 + nv * 230));
          } else {
            r = 2; g = 6; b = 10; a = 90;
          }
        } else if (pal === 'spectrum') {
          var sv = Math.max(0, Math.min(1, v));
          r = Math.round(Math.min(255, sv * 265));
          g = Math.round(Math.min(255, Math.pow(sv, 1.35) * 185));
          b = Math.round(Math.min(255, (0.35 + 0.65 * sv) * sv * 255));
          a = sv > 0.02 ? Math.round(Math.min(255, 45 + sv * 210)) : 85;
        } else {
          // Demod Neon Green (matches 2d_slice_display.mp4 & Harmor green)
          var gv = Math.max(0, Math.min(1, v));
          r = Math.round(Math.pow(gv, 2.2) * 118);
          g = Math.round(Math.pow(gv, 0.82) * 255);
          b = Math.round(Math.pow(gv, 1.55) * 96);
          a = gv > 0.02 ? Math.round(Math.min(255, 45 + gv * 210)) : 88;
        }

        // Continuous Klein V4 oscillator reflections inside the 2D plane (warm gold P̄, magenta -P)
        if (klein) {
          if (klein.conj && klein.cWeight > 0.01) {
            var vc = Math.abs(klein.conj[idxSrc]) * klein.cWeight * 0.62 * (rowMask ? (0.1 + 0.9 * mW) : 1);
            if (vc > 0.02) {
              r = Math.min(255, Math.round(r + vc * 255));
              g = Math.min(255, Math.round(g + vc * 176));
              b = Math.min(255, Math.round(b + vc * 64));
              a = Math.min(255, Math.max(a, Math.round(45 + vc * 200)));
            }
          }
          if (klein.anti && klein.aWeight > 0.01) {
            var va = Math.abs(klein.anti[idxSrc]) * klein.aWeight * 0.58 * (rowMask ? (0.1 + 0.9 * mW) : 1);
            if (va > 0.02) {
              r = Math.min(255, Math.round(r + va * 255));
              g = Math.min(255, Math.round(g + va * 88));
              b = Math.min(255, Math.round(b + va * 172));
              a = Math.min(255, Math.max(a, Math.round(45 + va * 200)));
            }
          }
        }

        var idx = imgOff + c * 4;
        data[idx] = r; data[idx + 1] = g; data[idx + 2] = b; data[idx + 3] = a;
      }
    }
    itwaveSliceCtx.putImageData(itwaveSliceImgData, 0, 0);
    itwaveSliceTex.needsUpdate = true;
  }

  // Coherent Quadrature Wireframe Oscillator Field on the collapsed z = 0 slice:
  // Modulates the collapsed wireframe grid in Z-relief and luminance using the exact same STFT time-window
  // (Magnitude Q + Frequency-Gradient Cosine I + Event-Cam Δ + Klein V4 phase breathing).
  function updateItWaveWire(state, playT, specFrame, morphInfo) {
    if (!itwaveWireLines) return;
    var lam = (state && typeof state.collapseLambda === 'number') ? Math.max(0, Math.min(1, state.collapseLambda)) : 0;
    var mu = (state && typeof state.itwaveMorph === 'number') ? Math.max(0, Math.min(1, state.itwaveMorph)) : 0;
    var endo = (morphInfo && morphInfo.endomorphism)
      ? morphInfo.endomorphism
      : (Harmony.engine && Harmony.engine.itwaveEndomorphismWeights
        ? Harmony.engine.itwaveEndomorphismWeights(lam, mu)
        : { waveGain: 1, sliceGain: 0 });
    var wireOn = !!(state && state.toggles && state.toggles.wireframe);
    var show = wireOn && (endo.sliceGain > 0.04) && (lam > 0.25) && !!(specFrame && specFrame.plane && specFrame.rows && specFrame.cols);
    itwaveWireLines.visible = show;
    if (!show) return;

    var R = Math.max(0.1, state.r || 1);
    var isDisc = (state.itwaveAspect === 'disc');
    var halfExt = isDisc ? R : (R * Math.SQRT1_2);
    var P = specFrame.rows, C = specFrame.cols;
    var plane = specFrame.plane;
    var delta = specFrame.deltaPlane || null;
    var rowMask = (morphInfo && morphInfo.active && morphInfo.rowMask && mu < 0.995) ? morphInfo.rowMask : null;
    var pal = state.itwavePalette || 'demod';
    var harmor = !!(state.toggles && state.toggles.harmorVoid);
    var twinMode = state.twinMode || 'off';
    var showConj = (twinMode === 'conjugate' || twinMode === 'both');
    var showAnti = (twinMode === 'antipodal' || twinMode === 'both');
    var phi = Number(state.phaseRad || 0) + (Number(playT || 0) * Math.PI * 2);
    var cosPhi = Math.cos(phi), sinPhi = Math.sin(phi);
    var reliefScale = R * 0.22 * endo.sliceGain * lam;

    // Precompute grid vertex positions (x, y, z) and RGB colors once per vertex
    var vN = WIRE_R * WIRE_C;
    var vx = new Float32Array(vN);
    var vy = new Float32Array(vN);
    var vz = new Float32Array(vN);
    var vr = new Float32Array(vN);
    var vg = new Float32Array(vN);
    var vb = new Float32Array(vN);

    for (var gr = 0; gr < WIRE_R; gr++) {
      var fv = gr / (WIRE_R - 1); // 0..1 bottom..top
      var pIdx = Math.min(P - 1, Math.round(fv * (P - 1)));
      var pUp = Math.min(P - 1, pIdx + 1);
      var pDn = Math.max(0, pIdx - 1);
      var mW = rowMask ? (0.08 + 0.92 * rowMask[pIdx]) : 1.0;
      var lat = (fv - 0.5) * Math.PI; // -pi/2 .. +pi/2 for collapsed sphere disc
      var sinLat = Math.sin(lat), cosLat = Math.cos(lat);

      for (var gc = 0; gc < WIRE_C; gc++) {
        var fu = gc / (WIRE_C - 1); // 0..1 left..right
        var cIdx = Math.min(C - 1, Math.round(fu * (C - 1)));
        var idxSrc = pIdx * C + cIdx;
        var mag = plane[idxSrc] * mW;
        // Orthogonal frequency-gradient Cosine quadrature partner
        var quadCos = 0.5 * (plane[pUp * C + cIdx] - plane[pDn * C + cIdx]) * mW;
        var vel = delta ? (delta[idxSrc] * mW) : 0;

        // Continuous Klein V4 counter-oscillation inside the wire relief
        var v4Boost = 0;
        if (showConj) v4Boost += plane[(P - 1 - pIdx) * C + cIdx] * 0.45 * cosPhi;
        if (showAnti) v4Boost -= plane[(P - 1 - pIdx) * C + (C - 1 - cIdx)] * 0.45 * sinPhi;

        var x, y;
        if (isDisc) {
          var lon = (fu - 0.5) * Math.PI; // -pi/2 .. +pi/2 front hemisphere projection
          x = R * cosLat * Math.sin(lon);
          y = R * sinLat;
        } else {
          x = (fu * 2 - 1) * halfExt;
          y = (fv * 2 - 1) * halfExt;
        }
        var z = 0.006 + reliefScale * (mag * 0.62 + quadCos * 1.15 * cosPhi + vel * 0.72 + v4Boost * 0.55);

        // Coherent color: quiet background wires stay subtle; active contours + quadrature gradients glow!
        var energy = Math.min(1, mag * 1.1 + Math.abs(quadCos) * 1.6 + Math.abs(vel) * 0.9);
        var cr, cg, cb;
        if (harmor || pal === 'demod') {
          cr = 0.05 + energy * 0.28;
          cg = 0.14 + Math.pow(energy, 0.75) * 0.86;
          cb = 0.10 + energy * 0.36;
        } else if (pal === 'event') {
          if (vel >= 0) {
            cr = 0.05 + energy * 0.18;
            cg = 0.14 + energy * 0.82;
            cb = 0.18 + energy * 0.82;
          } else {
            cr = 0.14 + energy * 0.86;
            cg = 0.08 + energy * 0.46;
            cb = 0.05 + energy * 0.14;
          }
        } else {
          cr = 0.08 + energy * 0.78;
          cg = 0.12 + energy * 0.56;
          cb = 0.18 + energy * 0.82;
        }
        if (showConj && Math.abs(v4Boost) > 0.05) { cr = Math.min(1, cr + 0.32); cg = Math.min(1, cg + 0.20); }
        if (showAnti && Math.abs(v4Boost) > 0.05) { cr = Math.min(1, cr + 0.34); cb = Math.min(1, cb + 0.28); }

        var vi = gr * WIRE_C + gc;
        vx[vi] = x; vy[vi] = y; vz[vi] = z;
        vr[vi] = cr; vg[vi] = cg; vb[vi] = cb;
      }
    }

    var wp = 0;
    // Horizontal frequency rows
    for (var hr = 0; hr < WIRE_R; hr++) {
      for (var hc = 0; hc < WIRE_C - 1; hc++) {
        var a = hr * WIRE_C + hc, b = a + 1;
        itwaveWirePos[wp] = vx[a]; itwaveWirePos[wp + 1] = vy[a]; itwaveWirePos[wp + 2] = vz[a];
        itwaveWireCol[wp] = vr[a]; itwaveWireCol[wp + 1] = vg[a]; itwaveWireCol[wp + 2] = vb[a];
        wp += 3;
        itwaveWirePos[wp] = vx[b]; itwaveWirePos[wp + 1] = vy[b]; itwaveWirePos[wp + 2] = vz[b];
        itwaveWireCol[wp] = vr[b]; itwaveWireCol[wp + 1] = vg[b]; itwaveWireCol[wp + 2] = vb[b];
        wp += 3;
      }
    }
    // Vertical time meridians
    for (var vc = 0; vc < WIRE_C; vc++) {
      for (var vr2 = 0; vr2 < WIRE_R - 1; vr2++) {
        var c0 = vr2 * WIRE_C + vc, c1 = (vr2 + 1) * WIRE_C + vc;
        itwaveWirePos[wp] = vx[c0]; itwaveWirePos[wp + 1] = vy[c0]; itwaveWirePos[wp + 2] = vz[c0];
        itwaveWireCol[wp] = vr[c0]; itwaveWireCol[wp + 1] = vg[c0]; itwaveWireCol[wp + 2] = vb[c0];
        wp += 3;
        itwaveWirePos[wp] = vx[c1]; itwaveWirePos[wp + 1] = vy[c1]; itwaveWirePos[wp + 2] = vz[c1];
        itwaveWireCol[wp] = vr[c1]; itwaveWireCol[wp + 1] = vg[c1]; itwaveWireCol[wp + 2] = vb[c1];
        wp += 3;
      }
    }
    itwaveWireLines.material.opacity = Math.min(0.92, 0.25 + 0.65 * endo.sliceGain * lam);
    itwaveWireLines.geometry.attributes.position.needsUpdate = true;
    itwaveWireLines.geometry.attributes.color.needsUpdate = true;
  }

  // Apply exact quadrature endomorphism gain g_wave(λ, μ) to 1D curve, P-Family lines & playhead dots
  // so 1D waveform & 2D ItWave display are endomorphic instead of cluttered on top of each other.
  function applyEndomorphismEnvelope(state, morphInfo) {
    var lam = (state && typeof state.collapseLambda === 'number') ? Math.max(0, Math.min(1, state.collapseLambda)) : 0;
    var mu = (state && typeof state.itwaveMorph === 'number') ? Math.max(0, Math.min(1, state.itwaveMorph)) : 0;
    var endo = (morphInfo && morphInfo.endomorphism)
      ? morphInfo.endomorphism
      : (Harmony.engine && Harmony.engine.itwaveEndomorphismWeights
        ? Harmony.engine.itwaveEndomorphismWeights(lam, mu)
        : { waveGain: 1, sliceGain: 0 });
    var gw = endo.waveGain;
    var showWave = gw > 0.02;
    var kvE = (Harmony.engine && Harmony.engine.kleinV4State)
      ? Harmony.engine.kleinV4State(state && state.kleinMorph, (state && state.twinMode) || 'both')
      : null;
    var mode = (state && state.twinMode) || 'both';
    var showAnti = kvE ? kvE.showAnti : (mode === 'antipodal' || mode === 'both');
    var showConj = kvE ? kvE.showConj : (mode === 'conjugate' || mode === 'both');
    var aW = kvE ? kvE.antiWeight : (showAnti ? 1 : 0);
    var cW = kvE ? kvE.conjWeight : (showConj ? 1 : 0);
    var showReal = showConj && (state && state.toggles && state.toggles.realTrace !== false);

    if (curveLine) {
      curveLine.visible = showWave;
      if (curveLine.material) curveLine.material.opacity = gw;
    }
    if (antipodalLine) {
      antipodalLine.visible = showWave && showAnti;
      if (antipodalLine.material) antipodalLine.material.opacity = 0.58 * gw * aW;
    }
    if (conjugateLine) {
      conjugateLine.visible = showWave && showConj;
      if (conjugateLine.material) conjugateLine.material.opacity = 0.68 * gw * cW;
    }
    if (realTraceLine) {
      realTraceLine.visible = showWave && showReal;
      if (realTraceLine.material) realTraceLine.material.opacity = 0.55 * gw * cW;
    }
    if (conjugateChordLine) {
      if (!showWave || !showConj) conjugateChordLine.visible = false;
      if (conjugateChordLine.material) conjugateChordLine.material.opacity = 0.55 * gw * cW;
    }
    if (vectorLine) {
      if (!showWave) vectorLine.visible = false;
      if (vectorLine.material) vectorLine.material.opacity = gw;
    }
    var mkScale = Math.max(0.001, gw);
    [marker, antipodalMarker, conjugateMarker, realTraceMarker].forEach(function (mk) {
      if (!mk) return;
      if (!showWave) mk.visible = false;
      mk.scale.setScalar(mkScale);
    });
  }

  // ---- Stage 5C: Opt-In Graph Laplacian Conductive Icosphere & Y_l^m (eta^l) Radial Osmosis Struts ----
  function ensureConductiveObjects() {
    if (conductiveGraph || !conductiveGroup || !Harmony.engine || !Harmony.engine.createSphericalWireframeGraph) return;
    conductiveGraph = Harmony.engine.createSphericalWireframeGraph({ subdivisions: 2 });
    conductiveGraph.injectDirection(0.577, 0.577, 0.577, 1.25, 0.32);

    var E = conductiveGraph.edgeCount;
    var wGeo = new THREE.BufferGeometry();
    conductiveWirePos = new THREE.BufferAttribute(new Float32Array(E * 2 * 3), 3);
    conductiveWireCol = new THREE.BufferAttribute(new Float32Array(E * 2 * 3), 3);
    wGeo.setAttribute('position', conductiveWirePos);
    wGeo.setAttribute('color', conductiveWireCol);
    conductiveWireLines = new THREE.LineSegments(wGeo, new THREE.LineBasicMaterial({
      vertexColors: true, transparent: true, opacity: 0.88
    }));
    conductiveWireLines.renderOrder = 6;
    conductiveGroup.add(conductiveWireLines);

    var V = conductiveGraph.vertexCount;
    var sGeo = new THREE.BufferGeometry();
    conductiveStrutPos = new THREE.BufferAttribute(new Float32Array(V * 2 * 3), 3);
    conductiveStrutCol = new THREE.BufferAttribute(new Float32Array(V * 2 * 3), 3);
    sGeo.setAttribute('position', conductiveStrutPos);
    sGeo.setAttribute('color', conductiveStrutCol);
    conductiveStrutLines = new THREE.LineSegments(sGeo, new THREE.LineBasicMaterial({
      vertexColors: true, transparent: true, opacity: 0.36
    }));
    conductiveStrutLines.renderOrder = 4;
    conductiveGroup.add(conductiveStrutLines);

    conductiveHitSphere = new THREE.Mesh(
      new THREE.SphereGeometry(1, 20, 14),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    conductiveGroup.add(conductiveHitSphere);
  }

  function updateGlassWireframeHeat(state, info) {
    if (!sphereGroup) return;
    var harmor = !!(state.toggles && state.toggles.harmorVoid);
    var lam = (typeof state.collapseLambda === 'number') ? Math.max(0, Math.min(1, state.collapseLambda)) : 0;
    var kap = (typeof state.attractKappa === 'number') ? Math.max(0, Math.min(1, state.attractKappa)) : 0;
    var collapseActive = (lam > 1e-4 || kap > 1e-4);
    var fadeMul = collapseActive ? Math.max(0.04, 1 - lam * 0.90) : 1;

    for (var i = 0; i < sphereGroup.children.length; i++) {
      var ch = sphereGroup.children[i];
      if (!ch || !ch.material || !ch.userData || !ch.userData.vesselRole) continue;
      var role = ch.userData.vesselRole;
      var baseHex = ch.userData.baseColorHex;
      var baseOp = typeof ch.userData.baseOpacity === 'number' ? ch.userData.baseOpacity : 0.34;
      if (!info) {
        if (baseHex != null) ch.material.color.setHex(baseHex);
        ch.material.opacity = baseOp * fadeMul;
        continue;
      }
      var pot = info.potentialNorm || 0;
      var kin = info.kineticNorm || 0;
      var flux = info.fluxNorm || 0;
      var heat = info.glassHeat || 0;

      if (role === 'outerWire') {
        // Glass plasma-orb enclosure at exact equilibrium radius R:
        // Cool glass -> charged plasma violet/cyan (potential) -> boiling amber/magenta (kinetic release)
        var br = ((baseHex >> 16) & 255) / 255;
        var bg = ((baseHex >> 8) & 255) / 255;
        var bb = (baseHex & 255) / 255;
        var rOut, gOut, bOut;
        if (harmor) {
          rOut = Math.min(1, br + 0.55 * kin + 0.20 * pot);
          gOut = Math.min(1, bg + 0.52 * heat);
          bOut = Math.min(1, bb + 0.30 * kin);
        } else {
          // Potential charges glass toward electric violet/cyan; kinetic snap-back heats toward incandescent coral-gold
          rOut = Math.min(1, br + 0.28 * pot + 0.78 * kin);
          gOut = Math.min(1, bg + 0.34 * pot + 0.24 * kin - 0.08 * flux);
          bOut = Math.min(1, bb + 0.48 * pot - 0.12 * kin + 0.16 * flux);
        }
        ch.material.color.setRGB(Math.max(0, rOut), Math.max(0, gOut), Math.max(0, bOut));
        ch.material.opacity = Math.min(0.84, baseOp + 0.38 * heat) * fadeMul;
      } else if (role === 'innerWire') {
        // Inner cavity core glass glows with radial conductance flux across the 162 struts
        var ir = ((baseHex >> 16) & 255) / 255;
        var ig = ((baseHex >> 8) & 255) / 255;
        var ib = (baseHex & 255) / 255;
        if (harmor) {
          ch.material.color.setRGB(Math.min(1, ir + 0.35 * flux), Math.min(1, ig + 0.45 * flux), Math.min(1, ib + 0.25 * kin));
        } else {
          ch.material.color.setRGB(Math.min(1, ir + 0.52 * flux + 0.25 * kin), Math.min(1, ig + 0.38 * flux + 0.20 * kin), Math.min(1, ib + 0.10 * pot));
        }
        ch.material.opacity = Math.min(0.82, baseOp + 0.36 * flux + 0.15 * kin) * fadeMul;
      }
    }
  }

  function updateConductiveMesh(playT, state, dirty, activePts, collapseSig) {
    if (!conductiveGroup) return;
    var on = !!(state.toggles && state.toggles.conductiveMesh);
    conductiveGroup.visible = on;
    if (!on) {
      if (state._lastConductiveInfo) {
        state._lastConductiveInfo = null;
        updateGlassWireframeHeat(state, null);
      }
      return;
    }
    ensureConductiveObjects();
    if (!conductiveGraph || !Harmony.engine.conductiveMeshFrame) return;

    var lam = (typeof state.collapseLambda === 'number') ? Math.max(0, Math.min(1, state.collapseLambda)) : 0;
    var kap = (typeof state.attractKappa === 'number') ? Math.max(0, Math.min(1, state.attractKappa)) : 0;
    var shKey = dirty + '|' + (collapseSig || '0');
    if (!cachedSHSpectrum || cachedSHDirty !== shKey) {
      cachedSHSpectrum = Harmony.engine.sphericalHarmonicSpectrum(state, {
        maxL: 4,
        samples: 128,
        points: (lam > 1e-4 || kap > 1e-4) ? activePts : undefined
      });
      cachedSHDirty = shKey;
    }

    var info = Harmony.engine.conductiveMeshFrame(conductiveGraph, state, playT, {
      spectrum: cachedSHSpectrum,
      points: activePts,
      tank: state._floorTankRef || null,
      step: !state.staticMode && !state.conductiveHold
    });
    state._lastConductiveInfo = info;
    updateGlassWireframeHeat(state, info);

    var R = Math.max(0.1, state.r || 1);
    var rIn = Math.min(Math.max(0, state.rIn || 0), R * 0.98);
    var zFlat = Math.max(0.004, 1 - lam);
    var harmor = !!(state.toggles && state.toggles.harmorVoid);

    if (conductiveHitSphere) conductiveHitSphere.scale.set(R * 1.03, R * 1.03, R * 1.03 * zFlat);

    var pos = conductiveGraph.positions;
    var edges = conductiveGraph.edges;
    var u = conductiveGraph.getField();
    var uIn = conductiveGraph.getInnerField();
    var vel = conductiveGraph.getVelocity();
    var E = conductiveGraph.edgeCount;
    var V = conductiveGraph.vertexCount;
    var outerR = R * 1.018;

    var wp = conductiveWirePos.array;
    var wc = conductiveWireCol.array;
    for (var e = 0; e < E; e++) {
      var a = edges[e * 2], b = edges[e * 2 + 1];
      for (var side = 0; side < 2; side++) {
        var vi = side === 0 ? a : b;
        var val = u[vi];
        var spd = Math.min(1, Math.abs(vel[vi]) * 3.8);
        var rad = outerR * (1 + 0.14 * val);
        var outOff = (e * 2 + side) * 3;
        wp[outOff]     = pos[vi * 3] * rad;
        wp[outOff + 1] = pos[vi * 3 + 1] * rad;
        wp[outOff + 2] = pos[vi * 3 + 2] * rad * zFlat;

        var pVal = Math.max(0, Math.min(1, val * 1.15));
        var nVal = Math.max(0, Math.min(1, -val * 1.15));
        if (harmor) {
          wc[outOff]     = 0.15 * spd;
          wc[outOff + 1] = 0.34 + 0.66 * Math.min(1, pVal + nVal + spd);
          wc[outOff + 2] = 0.18 * spd;
        } else {
          wc[outOff]     = Math.min(1, 0.18 + 0.82 * nVal + 0.50 * spd);
          wc[outOff + 1] = Math.min(1, 0.42 + 0.58 * pVal + 0.45 * spd);
          wc[outOff + 2] = Math.min(1, 0.58 + 0.42 * pVal + 0.28 * nVal);
        }
      }
    }
    conductiveWirePos.needsUpdate = true;
    conductiveWireCol.needsUpdate = true;

    conductiveStrutLines.visible = rIn > 0.04;
    if (conductiveStrutLines.visible) {
      var radGain = (info && info.radiancePotential != null) ? info.radiancePotential : 1.0;
      conductiveStrutLines.material.opacity = Math.max(0.18, Math.min(0.76, 0.36 * radGain));
      var sp = conductiveStrutPos.array;
      var sc = conductiveStrutCol.array;
      for (var i = 0; i < V; i++) {
        var px = pos[i * 3], py = pos[i * 3 + 1], pz = pos[i * 3 + 2] * zFlat;
        var r0 = rIn * (1 + 0.10 * uIn[i]);
        var r1 = outerR * (1 + 0.14 * u[i]);
        var flux = Math.min(1, Math.abs(uIn[i] - u[i]) * 1.15 * Math.min(1.8, radGain));
        var o0 = i * 6;
        sp[o0] = px * r0; sp[o0 + 1] = py * r0; sp[o0 + 2] = pz * r0;
        sp[o0 + 3] = px * r1; sp[o0 + 4] = py * r1; sp[o0 + 5] = pz * r1;
        if (harmor) {
          sc[o0] = 0.04; sc[o0 + 1] = 0.26 + 0.74 * flux; sc[o0 + 2] = 0.06;
          sc[o0 + 3] = 0.02; sc[o0 + 4] = 0.20 + 0.62 * flux; sc[o0 + 5] = 0.04;
        } else {
          sc[o0] = Math.min(1, 0.94 * flux + 0.20); sc[o0 + 1] = Math.min(1, 0.72 * flux + 0.15); sc[o0 + 2] = 0.34;
          sc[o0 + 3] = Math.min(1, 0.24 + 0.35 * flux); sc[o0 + 4] = Math.min(1, 0.85 * Math.min(1.18, radGain)); sc[o0 + 5] = Math.min(1, 0.84 * Math.min(1.18, radGain));
        }
      }
      conductiveStrutPos.needsUpdate = true;
      conductiveStrutCol.needsUpdate = true;
    }
  }

  function pingConductive(nx, ny, nz) {
    ensureConductiveObjects();
    if (!conductiveGraph) return;
    if (nx == null) {
      var a = Math.random() * Math.PI * 2;
      var y = (Math.random() * 2 - 1) * 0.85;
      var rr = Math.sqrt(Math.max(0, 1 - y * y));
      nx = Math.cos(a) * rr; ny = y; nz = Math.sin(a) * rr;
    }
    conductiveGraph.injectDirection(nx, ny, nz, 1.45, 0.30);
    cameraMoved = true;
  }

  function resetConductive() {
    if (conductiveGraph) conductiveGraph.reset();
    cachedSHSpectrum = null;
    cachedSHDirty = -1;
    cameraMoved = true;
  }

  function updateResonance(playT, state, specFrame) {
    if (!resonanceGroup) return;
    var on = !!(state.toggles && state.toggles.resonanceMode);
    resonanceGroup.visible = on;
    if (!on || !Harmony.engine.sphereResonance) {
      state._lastArchSpec = null;
      return;
    }

    var res = Harmony.engine.sphereResonance(state, playT);
    var R = res.R, rIn = res.rIn;
    var harmor = !!(state.toggles && state.toggles.harmorVoid);
    var f = (state.f != null) ? state.f : 1;
    var ph = state.phaseRad || 0;
    var basePhase = Math.PI * 2 * f * (playT || 0) + ph;

    // 1. Coupled Radial Standing-Wave Breathing Pulse (l = 0, §3.1):
    //    Outer pulses at 1x, Inner pulses at alpha = R/r, Wall node pulses at beta = R/(R-r)
    var pulseAmp = 0.022;
    if (resModeOuterRing) {
      var sOut = R * (1 + pulseAmp * Math.cos(basePhase));
      resModeOuterRing.scale.set(sOut, 1, sOut);
    }
    if (resModeInnerRing) {
      resModeInnerRing.visible = res.cavityActive;
      if (res.cavityActive && res.stretchRatio) {
        var sIn = rIn * (1 + pulseAmp * Math.cos(basePhase * res.stretchRatio));
        resModeInnerRing.scale.set(Math.max(0.001, sIn), 1, Math.max(0.001, sIn));
      }
    }
    if (resModeWallRing) {
      resModeWallRing.visible = res.thickness > 0.01;
      if (res.thickness > 0.01 && res.wallRatio) {
        var rMid = 0.5 * (R + rIn);
        var sWall = rMid * (1 + pulseAmp * Math.cos(basePhase * res.wallRatio));
        resModeWallRing.scale.set(sWall, 1, sWall);
        resModeWallRing.material.color.setHex(res.syzygy.locked ? 0xffd166 : (harmor ? 0x39ff14 : 0x6ee7a0));
        resModeWallRing.material.opacity = res.syzygy.locked ? 0.92 : 0.55;
      }
    }
    if (resHalfPowerRing) {
      resHalfPowerRing.material.opacity = res.bowTouchesCavity ? 0.78 : 0.28;
      resHalfPowerRing.material.color.setHex(res.bowHalfPowerLock ? 0xffd166 : 0x9d8cff);
    }

    // 2. Archimedes Axial Slice Disc at z = res.slice.z (§3.3) — flattens coherently with Collapse λ
    var sl = res.slice;
    var lamRes = (state && typeof state.collapseLambda === 'number') ? Math.max(0, Math.min(1, state.collapseLambda)) : 0;
    var zSlice = sl.z * Math.max(0.004, 1 - lamRes);
    var rhoOut = Math.max(0.002, sl.rhoOut);
    var rhoIn = sl.inCavitySpan ? Math.max(0.001, sl.rhoIn) : 0.0005;
    var archSpecOn = !!(state.toggles && state.toggles.archSpec && Harmony.engine && Harmony.engine.archimedesSliceSpec);
    var sliceKey = rhoIn.toFixed(3) + '|' + rhoOut.toFixed(3) + '|' + (sl.inCavitySpan ? 1 : 0) + '|' + (harmor ? 1 : 0) + '|' + (archSpecOn ? 1 : 0);

    if (resSliceMesh && sliceKey !== lastResSliceKey) {
      lastResSliceKey = sliceKey;
      if (resSliceMesh.geometry) resSliceMesh.geometry.dispose();
      resSliceMesh.geometry = new THREE.RingGeometry(rhoIn, rhoOut, 64);
      if (!archSpecOn) {
        if (resSliceMesh.material.map) {
          resSliceMesh.material.map = null;
          resSliceMesh.material.needsUpdate = true;
        }
        // Inside [-r, +r], A_ring(z) = pi*(R^2 - r^2) is strictly constant (emerald/green plateau);
        // in the polar caps |z| > r, it tapers parabolically (cyan/gold cap)
        resSliceMesh.material.color.setHex(
          harmor ? (sl.inCavitySpan ? 0x00ff66 : 0x16a34a)
                 : (sl.inCavitySpan ? 0x6ee7a0 : 0x36d6c8)
        );
        resSliceMesh.material.opacity = sl.inCavitySpan ? 0.26 : 0.16;
      }
    }

    if (archSpecOn) {
      var archSpec = Harmony.engine.archimedesSliceSpec(state, playT, specFrame);
      state._lastArchSpec = archSpec;
      if (resSliceMesh) {
        if (!resSliceCv) {
          resSliceCv = document.createElement('canvas');
          resSliceCv.width = archSpec.cols;
          resSliceCv.height = archSpec.rows;
          resSliceCtx = resSliceCv.getContext('2d');
          resSliceImgData = resSliceCtx.createImageData(archSpec.cols, archSpec.rows);
          resSliceTex = new THREE.CanvasTexture(resSliceCv);
          resSliceTex.minFilter = THREE.LinearFilter;
          resSliceTex.magFilter = THREE.LinearFilter;
          resSliceTex.generateMipmaps = false;
        }
        if (resSliceMesh.material.map !== resSliceTex) {
          resSliceMesh.material.map = resSliceTex;
          resSliceMesh.material.color.setHex(0xffffff);
          resSliceMesh.material.needsUpdate = true;
        }
        resSliceMesh.material.opacity = sl.inCavitySpan ? 0.78 : 0.62;
        var aSig = archSpec.rows + '|' + archSpec.cols + '|' + archSpec.mode + '|' + Math.round(archSpec.zNorm * 40) + '|' + Math.round(archSpec.helixAngleRad * 12) + '|' + (specFrame ? specFrame.slotIndex : -1) + '|' + Math.round((state.phaseRad || 0) * 12);
        if (aSig !== lastResSliceTexSig) {
          lastResSliceTexSig = aSig;
          var aP = archSpec.rows, aC = archSpec.cols;
          if (resSliceCv.width !== aC || resSliceCv.height !== aP) {
            resSliceCv.width = aC;
            resSliceCv.height = aP;
            resSliceImgData = resSliceCtx.createImageData(aC, aP);
          }
          var aData = resSliceImgData.data;
          var aPlane = archSpec.archPlane;
          for (var ap = 0; ap < aP; ap++) {
            var aRow = ap * aC;
            var aImgRow = (aP - 1 - ap) * aC * 4;
            for (var ac = 0; ac < aC; ac++) {
              var av = Math.max(0, Math.min(1, Math.abs(aPlane[aRow + ac])));
              var aIdx = aImgRow + ac * 4;
              // Cyan/Emerald synthesizer spectrogram palette on the sweeping Archimedes disc
              aData[aIdx]     = Math.round(Math.pow(av, 1.8) * 110);
              aData[aIdx + 1] = Math.round(Math.pow(av, 0.78) * 248);
              aData[aIdx + 2] = Math.round(Math.pow(av, 1.15) * 235);
              aData[aIdx + 3] = Math.round(Math.min(255, 42 + av * 213));
            }
          }
          resSliceCtx.putImageData(resSliceImgData, 0, 0);
          resSliceTex.needsUpdate = true;
        }
      }
    } else {
      state._lastArchSpec = null;
    }
    if (resSliceMesh) resSliceMesh.position.z = zSlice;

    var rho = (state.helicalTurbine && Harmony.engine.pollardRhoSlice)
      ? Harmony.engine.pollardRhoSlice(state, playT)
      : null;
    var hAng = rho ? rho.helixAngleRad : 0;

    if (resSliceMesh) resSliceMesh.rotation.z = hAng;
    if (resSliceOuterRim) {
      resSliceOuterRim.position.z = zSlice;
      resSliceOuterRim.scale.set(rhoOut, rhoOut, 1);
      resSliceOuterRim.rotation.z = hAng;
    }
    if (resSliceInnerRim) {
      resSliceInnerRim.visible = sl.inCavitySpan && sl.rhoIn > 0.005;
      resSliceInnerRim.position.z = zSlice;
      resSliceInnerRim.scale.set(Math.max(0.001, sl.rhoIn), Math.max(0.001, sl.rhoIn), 1);
      resSliceInnerRim.rotation.z = hAng;
    }
    if (resSliceSpokes) {
      var r0 = sl.inCavitySpan ? sl.rhoIn : 0;
      var ca = Math.cos(hAng), sa = Math.sin(hAng);
      var spPos = [
         r0 * ca,  r0 * sa, zSlice,   rhoOut * ca,  rhoOut * sa, zSlice,
        -r0 * ca, -r0 * sa, zSlice,  -rhoOut * ca, -rhoOut * sa, zSlice,
        -r0 * sa,  r0 * ca, zSlice,  -rhoOut * sa,  rhoOut * ca, zSlice,
         r0 * sa, -r0 * ca, zSlice,   rhoOut * sa, -rhoOut * ca, zSlice
      ];
      resSliceSpokes.geometry.setAttribute('position', new THREE.Float32BufferAttribute(spPos, 3));
      if (resSliceSpokes.material && resSliceSpokes.material.color) {
        resSliceSpokes.material.color.setHex(
          (rho && rho.locked) ? 0xffd166 : (harmor ? 0x00ff66 : 0x6ee7a0)
        );
      }
    }
  }

  // Build Four-Bit Orbit (1000 ↔ 0001 Palindrome, 1111/F Top Pole, 0000 Bottom Pole & Quadray Tetrahedron)
  function rebuildFourBit(state) {
    if (!fourBitGroup) return;
    clearGroup(fourBitGroup);

    var R = Math.max(0.1, state.r);
    var fb = Harmony.engine.fourBitOrbit(state, 0);
    var badgeScale = Math.max(0.22, R * 0.25);
    var smallScale = Math.max(0.18, R * 0.20);

    // 1. Equatorial XZ Ring (y = 0) & Meridian XY Ring (z = 0)
    fourBitGroup.add(makeCircleLoop(R, 96, 0xffb04d, 0.65, 'xz'));
    fourBitGroup.add(makeCircleLoop(R, 96, 0x4df3dd, 0.65, 'xy'));

    // 2. X-Axis Palindrome Diameter (1000 at -R <-> 0001 at +R) & Y-Axis Nibble Pole Axis (0000 <-> 1111/F)
    var axisLineGeo = new THREE.BufferGeometry();
    axisLineGeo.setAttribute('position', new THREE.Float32BufferAttribute([
      -R, 0, 0,  R, 0, 0,
       0, -R, 0, 0, R, 0
    ], 3));
    fourBitGroup.add(new THREE.LineSegments(axisLineGeo, new THREE.LineBasicMaterial({
      color: 0x6ee7a0, transparent: true, opacity: 0.52
    })));

    // 3. Cardinal X-Axis Labels: 1000 (8) on Left (-R) & 0001 (1) on Right (+R)
    // Matches the white 1000 / 0001 labels in both Front f(x) and Top XZ screenshots!
    var lbl1000 = makeBitSprite('1000', '8 · MSB (−R)', '#ffffff', '#4df3dd', badgeScale);
    lbl1000.position.set(-R * 1.20, 0, 0);
    fourBitGroup.add(lbl1000);

    var lbl0001 = makeBitSprite('0001', '1 · LSB (+R)', '#ffffff', '#ffb04d', badgeScale);
    lbl0001.position.set(R * 1.20, 0, 0);
    fourBitGroup.add(lbl0001);

    // 4. North Pole (+Y): 1111 / F (Max 4-bit Nibble = 15) & South Pole (-Y): 0000 / 0 (Min Nibble = 0)
    fbLblTop1111 = makeBitSprite('1111', '0xF · 15 TOP', '#ffffff', '#ffd166', badgeScale * 1.04);
    fbLblTop1111.position.set(0, R * 1.12, 0);
    fourBitGroup.add(fbLblTop1111);

    fbLblBot0000 = makeBitSprite('0000', '0x0 · 0 BOT', '#dce3ec', '#5aa9ff', badgeScale * 0.96);
    fbLblBot0000.position.set(0, -R * 1.12, 0);
    fourBitGroup.add(fbLblBot0000);

    // Companion inner nibble bit positions on XZ Equator: 0100 (4) and 0010 (2)
    fbLblBack0100 = makeBitSprite('0100', '4 · (−Z)', '#dce3ec', '#6ee7a0', smallScale);
    fbLblBack0100.position.set(0, 0, -R * 1.18);
    fourBitGroup.add(fbLblBack0100);

    fbLblFront0010 = makeBitSprite('0010', '2 · (+Z)', '#dce3ec', '#6ee7a0', smallScale);
    fbLblFront0010.position.set(0, 0, R * 1.18);
    fourBitGroup.add(fbLblFront0010);

    // 5. Inscribed Quadray Tetrahedron & Blue Basis Vectors from Origin (0,0,0,0)
    // Directly brings the QuadraysResearch.ipynb diagram inside the Ramanujan Sphere!
    quadrayGroup = new THREE.Group();
    var q = fb.quadray;
    var qVerts = [q.D_0001, q.A_1000, q.B_0100, q.C_0010];

    // Blue basis vectors from origin (0,0,0,0) -> (0,0,0,1), (1,0,0,0), (0,1,0,0), (0,0,1,0)
    var blueRayPos = [];
    for (var qi = 0; qi < qVerts.length; qi++) {
      var qv = qVerts[qi];
      blueRayPos.push(0, 0, 0, qv.x, qv.y, qv.z);
    }
    var blueRayGeo = new THREE.BufferGeometry();
    blueRayGeo.setAttribute('position', new THREE.Float32BufferAttribute(blueRayPos, 3));
    quadrayGroup.add(new THREE.LineSegments(blueRayGeo, new THREE.LineBasicMaterial({
      color: 0x3b82f6, transparent: true, opacity: 0.92
    })));

    // 6 Tetrahedral Edges connecting all 4 Quadray basis vertices
    var edgePairs = [
      [q.D_0001, q.A_1000], [q.D_0001, q.B_0100], [q.D_0001, q.C_0010],
      [q.A_1000, q.B_0100], [q.B_0100, q.C_0010], [q.C_0010, q.A_1000]
    ];
    var tetEdgePos = [];
    for (var ei = 0; ei < edgePairs.length; ei++) {
      var ea = edgePairs[ei][0], eb = edgePairs[ei][1];
      tetEdgePos.push(ea.x, ea.y, ea.z, eb.x, eb.y, eb.z);
    }
    var tetEdgeGeo = new THREE.BufferGeometry();
    tetEdgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(tetEdgePos, 3));
    quadrayGroup.add(new THREE.LineSegments(tetEdgeGeo, new THREE.LineBasicMaterial({
      color: 0xe2e8f0, transparent: true, opacity: 0.68
    })));

    // Quadray Vertex Spheres & Tuple Labels: (0,0,0,1), (1,0,0,0), (0,1,0,0), (0,0,1,0)
    var qNodeGeo = new THREE.SphereGeometry(Math.max(0.02, R * 0.028), 14, 14);
    var qNodeMat = new THREE.MeshBasicMaterial({ color: 0x5aa9ff });
    for (var vi = 0; vi < qVerts.length; vi++) {
      var v = qVerts[vi];
      var qMesh = new THREE.Mesh(qNodeGeo, qNodeMat);
      qMesh.position.set(v.x, v.y, v.z);
      quadrayGroup.add(qMesh);

      var qSp = makeLabelSprite(v.label, '#8ec5ff', Math.max(0.15, R * 0.17));
      qSp.position.set(v.x * 1.08, v.y * 1.08 - R * 0.06, v.z * 1.08);
      quadrayGroup.add(qSp);
    }
    fourBitGroup.add(quadrayGroup);

    // 6. Dynamic Orbiting Nodes for 1000 (8) and 0001 (1) on both Meridian (XY) and Equator (XZ)
    var orbGeo = new THREE.SphereGeometry(Math.max(0.028, R * 0.038), 18, 18);
    var mat8 = new THREE.MeshBasicMaterial({ color: 0x4df3dd });
    var mat1 = new THREE.MeshBasicMaterial({ color: 0xffb04d });

    fbMerNode8 = new THREE.Mesh(orbGeo, mat8);
    fbMerNode1 = new THREE.Mesh(orbGeo, mat1);
    fbEqNode8  = new THREE.Mesh(orbGeo, mat8);
    fbEqNode1  = new THREE.Mesh(orbGeo, mat1);
    fourBitGroup.add(fbMerNode8, fbMerNode1, fbEqNode8, fbEqNode1);

    var orbBadgeScale = Math.max(0.18, R * 0.20);
    fbMerBadge8 = makeBitSprite('1000 (8)', 'f(x) Orbit', '#4df3dd', '#4df3dd', orbBadgeScale);
    fbMerBadge1 = makeBitSprite('0001 (1)', 'f(x) Orbit', '#ffd166', '#ffb04d', orbBadgeScale);
    fbEqBadge8  = makeBitSprite('1000 (8)', 'XZ Orbit', '#4df3dd', '#4df3dd', orbBadgeScale);
    fbEqBadge1  = makeBitSprite('0001 (1)', 'XZ Orbit', '#ffd166', '#ffb04d', orbBadgeScale);
    fourBitGroup.add(fbMerBadge8, fbMerBadge1, fbEqBadge8, fbEqBadge1);

    fbMerChord = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x4df3dd, transparent: true, opacity: 0.65 })
    );
    fbEqChord = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xffb04d, transparent: true, opacity: 0.65 })
    );
    fbBridgeLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x9de8c0, transparent: true, opacity: 0.52 })
    );
    fourBitGroup.add(fbMerChord, fbEqChord, fbBridgeLines);
  }

  function updateFourBit(playT, state) {
    if (!fourBitGroup) return;
    var on = !!(state.toggles && state.toggles.fourBitOrbit);
    fourBitGroup.visible = on;
    if (!on) return;

    if (quadrayGroup) {
      quadrayGroup.visible = state.toggles.quadrayTetra !== false;
    }

    var fb = Harmony.engine.fourBitOrbit(state, playT);
    var R = fb.R;
    var m8 = fb.meridian8, m1 = fb.meridian1;
    var e8 = fb.equator8,  e1 = fb.equator1;
    var x8 = fb.real8,     x1 = fb.real1;

    // Camera-aware pole & badge placement so both Front f(x) and Top XZ views look crystal clear
    var camLen = Math.max(1e-4, camera.position.length());
    var camY = camera.position.y / camLen;
    var camZ = camera.position.z / camLen;
    var isTopView   = camY > 0.78;
    var isBotView   = camY < -0.78;
    var isFrontView = Math.abs(camZ) > 0.78 && Math.abs(camY) < 0.35;

    if (fbLblTop1111 && fbLblBot0000) {
      if (isTopView) {
        // In Top XZ view, center 1111/F right inside the sphere cavity (matching 4bitOrbitTop.png!)
        fbLblTop1111.position.set(0, R, 0);
        fbLblTop1111.visible = true;
        fbLblBot0000.visible = false;
      } else if (isBotView) {
        fbLblBot0000.position.set(0, -R, 0);
        fbLblBot0000.visible = true;
        fbLblTop1111.visible = false;
      } else {
        fbLblTop1111.position.set(0, R * 1.13, 0);
        fbLblBot0000.position.set(0, -R * 1.13, 0);
        fbLblTop1111.visible = true;
        fbLblBot0000.visible = true;
      }
    }

    if (fbLblBack0100 && fbLblFront0010) {
      var showEqBits = !isFrontView;
      fbLblBack0100.visible = showEqBits;
      fbLblFront0010.visible = showEqBits;
    }

    // Update Meridian (XY) and Equatorial (XZ) 8 <-> 1 harmonic orbiters
    if (fbMerNode8 && fbMerNode1 && fbEqNode8 && fbEqNode1) {
      fbMerNode8.position.set(m8.x, m8.y, m8.z);
      fbMerNode1.position.set(m1.x, m1.y, m1.z);
      fbEqNode8.position.set(e8.x, e8.y, e8.z);
      fbEqNode1.position.set(e1.x, e1.y, e1.z);

      var bOff = R * 0.14;
      fbMerBadge8.position.set(m8.x * 1.06, m8.y * 1.06 + (m8.y >= 0 ? bOff : -bOff), m8.z);
      fbMerBadge1.position.set(m1.x * 1.06, m1.y * 1.06 + (m1.y >= 0 ? bOff : -bOff), m1.z);
      fbEqBadge8.position.set(e8.x * 1.06, bOff * 0.65, e8.z * 1.08);
      fbEqBadge1.position.set(e1.x * 1.06, bOff * 0.65, e1.z * 1.08);

      // In Top XZ view, highlight the XZ equatorial orbit badges; in Front f(x) view, highlight the XY meridian badges
      fbMerBadge8.visible = !isTopView && !isBotView;
      fbMerBadge1.visible = !isTopView && !isBotView;
      fbEqBadge8.visible  = !isFrontView;
      fbEqBadge1.visible  = !isFrontView;

      fbMerChord.geometry.setFromPoints([
        new THREE.Vector3(m8.x, m8.y, m8.z),
        new THREE.Vector3(m1.x, m1.y, m1.z)
      ]);
      fbEqChord.geometry.setFromPoints([
        new THREE.Vector3(e8.x, e8.y, e8.z),
        new THREE.Vector3(e1.x, e1.y, e1.z)
      ]);

      // Harmonic phase bridges connecting Meridian (m8, m1) <-> Real X-Axis (x8, x1) <-> Equator (e8, e1)
      var brPos = [
        m8.x, m8.y, m8.z,  x8.x, x8.y, x8.z,
        x8.x, x8.y, x8.z,  e8.x, e8.y, e8.z,
        m8.x, m8.y, m8.z,  e8.x, e8.y, e8.z,
        m1.x, m1.y, m1.z,  x1.x, x1.y, x1.z,
        x1.x, x1.y, x1.z,  e1.x, e1.y, e1.z,
        m1.x, m1.y, m1.z,  e1.x, e1.y, e1.z
      ];
      fbBridgeLines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(brPos, 3));
    }
  }

  function updateCurve(points, state) {
    if (!points || !points.length) {
      curveLine.geometry.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
      return;
    }
    var R = state.r, rIn = Math.min(state.rIn != null ? state.rIn : 0, R);
    var harmor = !!(state.toggles && state.toggles.harmorVoid);
    var b4d = (typeof state.phase4dDeg === 'number' && isFinite(state.phase4dDeg)) ? state.phase4dDeg : 0;
    var p4Col = (!harmor && Math.abs(b4d) > 0.5 && Harmony.engine && Harmony.engine.phase4dColor)
      ? Harmony.engine.phase4dColor(b4d) : null;
    var p4Mix = p4Col ? Math.min(0.85, Math.abs(Math.sin((b4d * Math.PI) / 360)) * 0.85 + 0.15) : 0;
    var pos = [], col = [];
    for (var i = 0; i < points.length - 1; i++) {
      var a = points[i], b = points[i + 1];
      if (!a.valid || !b.valid) continue;
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      var ca = distColor(a.x, a.y, a.z, R, rIn, harmor);
      var cb = distColor(b.x, b.y, b.z, R, rIn, harmor);
      if (p4Col) {
        col.push(
          ca[0] * (1 - p4Mix) + p4Col.r * p4Mix,
          ca[1] * (1 - p4Mix) + p4Col.g * p4Mix,
          ca[2] * (1 - p4Mix) + p4Col.b * p4Mix,
          cb[0] * (1 - p4Mix) + p4Col.r * p4Mix,
          cb[1] * (1 - p4Mix) + p4Col.g * p4Mix,
          cb[2] * (1 - p4Mix) + p4Col.b * p4Mix
        );
      } else {
        col.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2]);
      }
    }
    curveLine.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    curveLine.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    curveLine.geometry.computeBoundingSphere();
  }

  function updateTwins(points, state) {
    var kv = (Harmony.engine && Harmony.engine.kleinV4State)
      ? Harmony.engine.kleinV4State(state.kleinMorph, state.twinMode || 'both')
      : null;
    var mode = state.twinMode || 'both';
    var showAnti = kv ? kv.showAnti : (mode === 'antipodal' || mode === 'both');
    var showConj = kv ? kv.showConj : (mode === 'conjugate' || mode === 'both');
    var aS = kv ? kv.antiScale : -1;
    var cS = kv ? kv.conjYScale : -1;
    var showReal = showConj && (state.toggles.realTrace !== false);

    antipodalLine.visible = showAnti;
    conjugateLine.visible = showConj;
    realTraceLine.visible = showReal;
    if (kv) {
      if (antipodalLine.material) antipodalLine.material.opacity = 0.58 * kv.antiWeight;
      if (conjugateLine.material) conjugateLine.material.opacity = 0.68 * kv.conjWeight;
      if (realTraceLine.material) realTraceLine.material.opacity = 0.55 * kv.conjWeight;
    }

    if (!points || !points.length) return;

    if (showAnti) {
      var posA = [];
      for (var i = 0; i < points.length - 1; i++) {
        var a = points[i], b = points[i + 1];
        if (!a.valid || !b.valid) continue;
        posA.push(aS * a.x, aS * a.y, aS * a.z, aS * b.x, aS * b.y, aS * b.z);
      }
      antipodalLine.geometry.setAttribute('position', new THREE.Float32BufferAttribute(posA, 3));
      antipodalLine.geometry.computeBoundingSphere();
    }

    if (showConj) {
      var posC = [], posR = [];
      for (var j = 0; j < points.length - 1; j++) {
        var p1 = points[j], p2 = points[j + 1];
        if (!p1.valid || !p2.valid) continue;
        posC.push(p1.x, cS * p1.y, p1.z, p2.x, cS * p2.y, p2.z);
        if (showReal) {
          posR.push(p1.x, 0, p1.z, p2.x, 0, p2.z);
        }
      }
      conjugateLine.geometry.setAttribute('position', new THREE.Float32BufferAttribute(posC, 3));
      conjugateLine.geometry.computeBoundingSphere();
      if (showReal) {
        realTraceLine.geometry.setAttribute('position', new THREE.Float32BufferAttribute(posR, 3));
        realTraceLine.geometry.computeBoundingSphere();
      }
    }

    // Klein_State mod Cosine (+90° quadrature clef iP = (−y, x, z))
    var kc = (Harmony.engine && Harmony.engine.kleinCosineState && (state.kleinCosMorph || 0) > 0.01)
      ? Harmony.engine.kleinCosineState(state.kleinCosMorph, state.orderN, state.n)
      : null;
    if (cosAntiLine) {
      cosAntiLine.visible = !!(kc && kc.showAnti);
      if (kc && kc.showAnti) {
        if (cosAntiLine.material) cosAntiLine.material.opacity = 0.55 * kc.antiWeight;
        var posCA = [];
        var caS = kc.antiScale;
        for (var i2 = 0; i2 < points.length - 1; i2++) {
          var qa = points[i2], qb = points[i2 + 1];
          if (!qa.valid || !qb.valid) continue;
          posCA.push(caS * (-qa.y), caS * qa.x, caS * qa.z, caS * (-qb.y), caS * qb.x, caS * qb.z);
        }
        cosAntiLine.geometry.setAttribute('position', new THREE.Float32BufferAttribute(posCA, 3));
        cosAntiLine.geometry.computeBoundingSphere();
      }
    }
    if (cosConjLine) {
      cosConjLine.visible = !!(kc && kc.showConj);
      if (kc && kc.showConj) {
        if (cosConjLine.material) cosConjLine.material.opacity = 0.62 * kc.conjWeight;
        var posCC = [];
        var ccS = kc.conjYScale;
        for (var j2 = 0; j2 < points.length - 1; j2++) {
          var q1 = points[j2], q2 = points[j2 + 1];
          if (!q1.valid || !q2.valid) continue;
          posCC.push(-q1.y, ccS * q1.x, q1.z, -q2.y, ccS * q2.x, q2.z);
        }
        cosConjLine.geometry.setAttribute('position', new THREE.Float32BufferAttribute(posCC, 3));
        cosConjLine.geometry.computeBoundingSphere();
      }
    }
  }

  function updateFoldGhost(unwarpedPts, active) {
    if (!foldGhostLine) return;
    var on = !!(active && unwarpedPts && unwarpedPts.length > 1);
    foldGhostLine.visible = on;
    if (!on) return;
    var pos = [];
    for (var i = 0; i < unwarpedPts.length - 1; i++) {
      var a = unwarpedPts[i], b = unwarpedPts[i + 1];
      if (!a || !b || !a.valid || !b.valid) continue;
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    foldGhostLine.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    foldGhostLine.geometry.computeBoundingSphere();
  }

  function updateGhost(state) {
    if (!ghostLine) return;
    var gp = state.ghostPoints;
    var on = !!(state.toggles && state.toggles.ghostRef && gp && gp.length > 1);
    ghostLine.visible = on;
    if (!on) return;
    var pos = [];
    for (var i = 0; i < gp.length - 1; i++) {
      var a = gp[i], b = gp[i + 1];
      if (!a.valid || !b.valid) continue;
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    ghostLine.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    ghostLine.geometry.computeBoundingSphere();
  }

  // Render Discrete Order N Cyclic Group Strobe (nodes P_0..P_{N-1} + generator chords)
  function updateStrobe(points, state) {
    if (!strobeGroup) return;
    while (strobeGroup.children.length) {
      var ch = strobeGroup.children[0];
      strobeGroup.remove(ch);
      if (ch.geometry && ch.geometry !== strobeNodeGeo) ch.geometry.dispose();
    }

    var on = !!(state.toggles && state.toggles.strobeN);
    strobeGroup.visible = on;
    if (curveLine && curveLine.material) {
      curveLine.material.opacity = on ? 0.36 : 1.0;
    }
    if (!on) return;

    var dg = Harmony.engine.discreteGroup(state, points);
    var nodes = dg.nodes;
    var nodeScale = Math.max(0.65, Math.min(1.5, state.r * 0.95));

    // Generator hop chords: P_{orbit[i]} -> P_{orbit[i+1]}
    var chordPos = [];
    for (var s = 0; s < dg.orbit.length - 1; s++) {
      var nA = nodes[dg.orbit[s]];
      var nB = nodes[dg.orbit[s + 1]];
      if (nA && nB && nA.valid && nB.valid) {
        chordPos.push(nA.x, nA.y, nA.z, nB.x, nB.y, nB.z);
      }
    }
    if (chordPos.length) {
      var chordGeo = new THREE.BufferGeometry();
      chordGeo.setAttribute('position', new THREE.Float32BufferAttribute(chordPos, 3));
      strobeGroup.add(new THREE.LineSegments(chordGeo, new THREE.LineBasicMaterial({
        color: 0x4df3dd, transparent: true, opacity: 0.55
      })));
    }

    // Discrete cyclic group nodes
    for (var j = 0; j < nodes.length; j++) {
      var nd = nodes[j];
      if (!nd.valid) continue;
      var mat = (j === 0) ? strobeMatIdent : (nd.inSubgroup ? strobeMatActive : strobeMatCoset);
      var m = new THREE.Mesh(strobeNodeGeo, mat);
      m.position.set(nd.x, nd.y, nd.z);
      var sc = (j === 0) ? nodeScale * 1.35 : (nd.inSubgroup ? nodeScale : nodeScale * 0.75);
      m.scale.set(sc, sc, sc);
      strobeGroup.add(m);
    }
  }

  function updatePlayhead(points, playT, state) {
    var ph = Harmony.engine.playhead(state, points, playT);
    var p = ph.point;
    window.__scene3dPoint = p ? { x: p.x, y: p.y, z: p.z } : null;

    var kvP = ph.klein || null;
    var mode = state.twinMode || 'both';
    var showAnti = kvP ? kvP.showAnti : (mode === 'antipodal' || mode === 'both');
    var showConj = kvP ? kvP.showConj : (mode === 'conjugate' || mode === 'both');
    var showReal = showConj && (state.toggles.realTrace !== false);

    if (p) {
      marker.position.set(p.x, p.y, p.z);
      marker.visible = true;

      antipodalMarker.visible = showAnti;
      if (showAnti && ph.antipodal) {
        antipodalMarker.position.set(ph.antipodal.x, ph.antipodal.y, ph.antipodal.z);
      }

      conjugateMarker.visible = showConj;
      if (showConj && ph.conjugate) {
        conjugateMarker.position.set(ph.conjugate.x, ph.conjugate.y, ph.conjugate.z);
        conjugateChordLine.visible = true;
        conjugateChordLine.geometry.setFromPoints([
          new THREE.Vector3(p.x, p.y, p.z),
          new THREE.Vector3(ph.conjugate.x, ph.conjugate.y, ph.conjugate.z)
        ]);
      } else {
        conjugateChordLine.visible = false;
      }

      realTraceMarker.visible = showReal;
      if (showReal && ph.realTrace) {
        realTraceMarker.position.set(ph.realTrace.x, ph.realTrace.y, ph.realTrace.z);
      }

      // Klein_State mod Cosine playhead markers on iP = (−y, x, z)
      var kcP = ph.kleinCos || null;
      if (cosAntiMarker) {
        cosAntiMarker.visible = !!(kcP && kcP.showAnti);
        if (kcP && kcP.showAnti) {
          var caSm = kcP.antiScale;
          cosAntiMarker.position.set(caSm * (-p.y), caSm * p.x, caSm * p.z);
        }
      }
      if (cosConjMarker) {
        cosConjMarker.visible = !!(kcP && kcP.showConj);
        if (kcP && kcP.showConj) {
          cosConjMarker.position.set(-p.y, kcP.conjYScale * p.x, p.z);
        }
      }

      if (state.toggles.radiusVec) {
        vectorLine.visible = true;
        vectorLine.geometry.setFromPoints([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(p.x, p.y, p.z)
        ]);
      } else {
        vectorLine.visible = false;
      }
    } else {
      marker.visible = false;
      antipodalMarker.visible = false;
      conjugateMarker.visible = false;
      realTraceMarker.visible = false;
      vectorLine.visible = false;
      conjugateChordLine.visible = false;
    }

    // Magnifier target ring on the 3D curve (matches Weierstrass red zoom callout!)
    if (state.toggles.magnifier && Harmony.Magnifier2D) {
      var focusPt = Harmony.Magnifier2D.focusPoint(state, playT);
      if (focusPt && focusPt.valid) {
        magTargetRing.position.set(focusPt.x, focusPt.y, focusPt.z);
        var ringScale = Math.max(0.4, state.r * 0.9);
        magTargetRing.scale.set(ringScale, ringScale, ringScale);
        magTargetRing.visible = true;
      } else {
        magTargetRing.visible = false;
      }
    } else {
      magTargetRing.visible = false;
    }
  }

  function setCameraView(viewName, state) {
    if (!camera || !controls) return;
    var R = Math.max(0.8, state.r);
    controls.target.set(0, 0, 0);
    if (viewName === 'front') {
      state.toggles.autoRotate = false;
      camera.position.set(0, 0, R * 2.75);
    } else if (viewName === 'top') {
      state.toggles.autoRotate = false;
      camera.position.set(0, R * 2.95, 0.001);
    } else {
      camera.position.set(R * 2.45, R * 1.6, R * 2.75);
    }
    controls.update();
    cameraMoved = true;
  }

  function onResize() {
    if (!container || !renderer) return;
    var w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    cameraMoved = true;
  }

  function update(state, playT, points, dirty, floorFieldData, itwaveFrame, itwaveMorphInfo) {
    if (!renderer) return;
    var rInVal = state.rIn != null ? state.rIn : 0;
    var sphereSig = [
      state.r.toFixed(3),
      rInVal.toFixed(3),
      state.toggles.cutaway ? 1 : 0,
      state.toggles.surface ? 1 : 0,
      state.toggles.wireframe ? 1 : 0,
      state.toggles.harmorVoid ? 1 : 0
    ].join('|');

    var lam = (state && typeof state.collapseLambda === 'number') ? Math.max(0, Math.min(1, state.collapseLambda)) : 0;
    var kap = (state && typeof state.attractKappa === 'number') ? Math.max(0, Math.min(1, state.attractKappa)) : 0;
    var mu = (state && typeof state.itwaveMorph === 'number') ? Math.max(0, Math.min(1, state.itwaveMorph)) : 0;
    var collapseActive = (lam > 1e-4 || kap > 1e-4) && Harmony.engine && typeof Harmony.engine.cavityCollapseProfile === 'function';
    var activeBwHex = '8ADEFEDA85210125';
    if (collapseActive && Harmony.BitWaveFeed && typeof Harmony.BitWaveFeed.getFeed === 'function') {
      var bwFd = Harmony.BitWaveFeed.getFeed();
      if (bwFd && bwFd.active && bwFd.activeHex) activeBwHex = bwFd.activeHex;
    }
    var iwScanTick = (itwaveFrame && (itwaveFrame.frameMode === 'rolling' || lam < 0.99))
      ? Math.round((itwaveFrame.frameMode === 'rolling' ? playT : (itwaveFrame.scanFrac || 0)) * 60)
      : 0;
    var iwSig = (mu > 1e-4 && itwaveFrame)
      ? ('|iw:' + mu.toFixed(3) + ':' + lam.toFixed(3) + ':' + itwaveFrame.slotIndex + ':' + (itwaveMorphInfo ? itwaveMorphInfo.activePartials : 0) + ':' + iwScanTick)
      : '';
    var b4dSig = (state && typeof state.phase4dDeg === 'number' && Math.abs(state.phase4dDeg) > 0.05)
      ? ('|p4d:' + state.phase4dDeg.toFixed(1)) : '';
    var collapseSig = (collapseActive ? (lam.toFixed(3) + '|' + kap.toFixed(3) + '|' + activeBwHex) : '0') + iwSig + b4dSig;

    var dirtyDidChange = (dirty !== lastRendered) || (sphereSig !== lastSphereSig) || (collapseSig !== lastCollapseSig);
    var chiFold = (state && typeof state.foldCoupling === 'number' && isFinite(state.foldCoupling))
      ? Math.max(-1, Math.min(1, state.foldCoupling)) : 0;
    var twoWayFoldActive = !!(state.toggles && state.toggles.conductiveMesh && Math.abs(chiFold) > 1e-4 &&
      Harmony.engine && typeof Harmony.engine.foldTrajectoryOnMesh === 'function');

    var renderPoints = points;
    if (dirtyDidChange || twoWayFoldActive) {
      if (sphereSig !== lastSphereSig) {
        rebuildVesselAndSlice(state);
        lastSphereSig = sphereSig;
      }
      if (sphereGroup) {
        var zFlat = collapseActive ? Math.max(0.003, 1 - lam) : 1;
        sphereGroup.scale.set(1, 1, zFlat);
        var wireHandoff = (mu > 0.04 && lam > 0.25 && state.toggles && state.toggles.wireframe) ? (1 - mu * lam * 0.92) : 1;
        var fadeMul = (collapseActive ? Math.max(0.04, 1 - lam * 0.90) : 1) * wireHandoff;
        for (var fi = 0; fi < sphereGroup.children.length; fi++) {
          var fch = sphereGroup.children[fi];
          if (fch && fch.material && typeof fch.userData.baseOpacity === 'number') {
            fch.material.opacity = fch.userData.baseOpacity * fadeMul;
          }
        }
      }
      if (collapseActive && (!state._lastCollapseProfile || !points || !points.length || points[0].i === undefined)) {
        // Standalone fallback if Scene3D.update is called without precomputed effectivePoints from app.js
        var colProf = Harmony.engine.cavityCollapseProfile(state, {
          hex: activeBwHex,
          lambda: lam,
          kappa: kap,
          bins: 256
        });
        state._lastCollapseProfile = colProf;
        var colPts = new Array(colProf.bins);
        for (var ci = 0; ci < colProf.bins; ci++) {
          colPts[ci] = { x: colProf.outX[ci], y: colProf.outY[ci], z: colProf.outZ[ci], i: colProf.outI[ci], q: colProf.outQ[ci], valid: true };
        }
        renderPoints = colPts;
      } else if (!collapseActive) {
        state._lastCollapseProfile = null;
      }

      if (twoWayFoldActive) {
        // Step conductive mesh FIRST with forward Trace->Mesh (+ Tank->Mesh) drive, then back-react Mesh->Trace
        updateConductiveMesh(playT, state, dirty, renderPoints, collapseSig);
        var foldRes = Harmony.engine.foldTrajectoryOnMesh(conductiveGraph, state, renderPoints, { foldCoupling: chiFold });
        state._lastFoldInfo = foldRes;
        updateFoldGhost(foldRes.unwarpedPoints, foldRes.active);
        var drawPts = foldRes.active ? foldRes.points : renderPoints;
        updateCurve(drawPts, state);
        updateTwins(drawPts, state);
        updateGhost(state);
        updateStrobe(drawPts, state);
      } else {
        state._lastFoldInfo = null;
        updateFoldGhost(null, false);
        updateCurve(renderPoints, state);
        updateTwins(renderPoints, state);
        updateGhost(state);
        updateStrobe(renderPoints, state);
      }
      lastRendered = dirty;
      lastCollapseSig = collapseSig;
    }

    if (sliceGroup) sliceGroup.visible = state.toggles.sliceGrid !== false;
    if (gridHelper) gridHelper.visible = !!state.toggles.grid;
    if (axesHelper) axesHelper.visible = !!state.toggles.axes;
    controls.autoRotate = !!state.toggles.autoRotate;

    updatePlayhead(points, playT, state);
    updateFourBit(playT, state);
    updateResonance(playT, state, itwaveFrame);
    updateFloorMetric(state, playT);
    updateFloorWt(playT, state, floorFieldData);
    updateItWaveSlice(state, itwaveFrame, itwaveMorphInfo);
    updateItWaveWire(state, playT, itwaveFrame, itwaveMorphInfo);
    applyEndomorphismEnvelope(state, itwaveMorphInfo);
    if (!twoWayFoldActive) {
      updateConductiveMesh(playT, state, dirty, points, collapseSig);
    }

    // Stage 5K: Fluid-Driven Trackball Roll (Eikonal Tank slope nabla u <-> Rolling Hollow Sphere SU(2) quaternion)
    if (Harmony.engine && typeof Harmony.engine.stepTrackballRoll === 'function') {
      var frVal = (state && typeof state.fluidRoll === 'number' && isFinite(state.fluidRoll)) ? state.fluidRoll : 0;
      if (frVal > 1e-4 || (trackballState && (trackballState.rollSpeed > 1e-4 || Math.abs(trackballState.q[0] - 1) > 1e-4))) {
        if (!trackballState && typeof Harmony.engine.createTrackballRoll === 'function') {
          trackballState = Harmony.engine.createTrackballRoll();
        }
        var tbInfo = Harmony.engine.stepTrackballRoll(trackballState, state._floorTankRef || null, state, {
          step: !state.staticMode
        });
        state._lastTrackball = tbInfo;
        var tq = tbInfo.q;
        if (conductiveGroup) conductiveGroup.quaternion.set(tq[1], tq[2], tq[3], tq[0]);
        if (sphereGroup) sphereGroup.quaternion.set(tq[1], tq[2], tq[3], tq[0]);
      } else {
        state._lastTrackball = null;
        if (conductiveGroup) conductiveGroup.quaternion.set(0, 0, 0, 1);
        if (sphereGroup) sphereGroup.quaternion.set(0, 0, 0, 1);
      }
    }
    controls.update();

    var iwActive = !!(mu > 1e-4 || (state.toggles && state.toggles.itwaveSlice));
    var resActive = !!(state.toggles.resonanceMode || state.toggles.floorWt || state.toggles.conductiveMesh || iwActive);
    if (state.toggles.autoRotate || state.toggles.animate || resActive || dirtyDidChange || cameraMoved) {
      renderer.render(scene, camera);
      cameraMoved = false;
    }
  }

  window.Harmony.Scene3D = {
    init: init,
    update: update,
    setCameraView: setCameraView,
    pingConductive: pingConductive,
    resetConductive: resetConductive,
    resize: onResize
  };
})();
