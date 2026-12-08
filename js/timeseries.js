/* ===== Harmony.TimeSeries — Dual-Channel Oscilloscope (x(t), y(t) & Twins) =====
   Plots x(t) (white) and y(t) (cyan — the f(x) slice or quadrature channel)
   across t = 0..1, with optional reference sin/saw/tan waves, Hollow Sphere
   R & rIn rails, and a live synchronized playhead cursor. */
(function () {
  'use strict';

  var canvas, ctx, staticCanvas, staticCtx;
  var lastSig = '';
  var halfRange = 2;

  function init(el) {
    canvas = el;
    ctx = el.getContext('2d');
  }

  function ensureSize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return null;
    var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return [w, h, dpr];
  }

  function drawLine(g, values, w, h, color, width, dash) {
    var pad = 12, cy = h / 2, halfH = h / 2 - 10;
    g.strokeStyle = color;
    g.lineWidth = width;
    if (dash) g.setLineDash(dash); else g.setLineDash([]);
    g.beginPath();
    var n = values.length, started = false;
    for (var i = 0; i < n; i++) {
      var t = i / (n - 1);
      var v = values[i];
      var x = pad + t * (w - 2 * pad);
      var y = cy - (v / halfRange) * halfH;
      if (isFinite(v) && y > -1e4 && y < 1e4) {
        if (started) g.lineTo(x, y); else { g.moveTo(x, y); started = true; }
      } else {
        started = false;
      }
    }
    g.stroke();
    g.setLineDash([]);
  }

  function renderStatic(state, points, w, h, dpr) {
    if (!staticCanvas) {
      staticCanvas = document.createElement('canvas');
      staticCtx = staticCanvas.getContext('2d');
    }
    staticCanvas.width = Math.round(w * dpr);
    staticCanvas.height = Math.round(h * dpr);
    staticCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var g = staticCtx;
    halfRange = Math.max(1.35 * state.r, state.maxAbs * 1.12, 1.2);
    var pad = 12, cy = h / 2, halfH = h / 2 - 10;

    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(9,12,17,0.65)';
    g.fillRect(0, 0, w, h);

    // Zero axis
    g.strokeStyle = 'rgba(124,135,154,0.32)';
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(pad, cy); g.lineTo(w - pad, cy); g.stroke();

    // ±R rails (outer sphere ceiling) & ±rIn rails (inner cavity)
    var rY = (state.r / halfRange) * halfH;
    g.strokeStyle = 'rgba(54,214,200,0.22)';
    g.setLineDash([4, 4]);
    g.beginPath();
    g.moveTo(pad, cy - rY); g.lineTo(w - pad, cy - rY);
    g.moveTo(pad, cy + rY); g.lineTo(w - pad, cy + rY);
    g.stroke();

    var rIn = Math.min(state.rIn != null ? state.rIn : 0, state.r);
    if (rIn > 0.02) {
      var rInY = (rIn / halfRange) * halfH;
      g.strokeStyle = 'rgba(255,107,122,0.20)';
      g.beginPath();
      g.moveTo(pad, cy - rInY); g.lineTo(w - pad, cy - rInY);
      g.moveTo(pad, cy + rInY); g.lineTo(w - pad, cy + rInY);
      g.stroke();
    }
    g.setLineDash([]);

    g.save();
    g.beginPath(); g.rect(pad, 2, w - 2 * pad, h - 4); g.clip();

    // Optional reference waveforms (saw / tan)
    if (state.toggles.refWaves) {
      var N = 500, refSaw = [], refTan = [];
      for (var r = 0; r < N; r++) {
        var tr = r / (N - 1);
        refSaw.push(state.r * (2 * (tr - Math.floor(tr)) - 1));
        refTan.push(state.r * Math.tan(Math.PI * 2 * tr));
      }
      drawLine(g, refSaw, w, h, 'rgba(110,231,160,0.45)', 1.1, [3, 3]);
      drawLine(g, refTan, w, h, 'rgba(224,113,255,0.45)', 1.1);
    }

    if (state.toggles && state.toggles.ghostRef && state.ghostPoints && state.ghostPoints.length > 1) {
      var gStep = Math.max(1, Math.floor(state.ghostPoints.length / 900));
      var gYs = [];
      for (var gi = 0; gi < state.ghostPoints.length; gi += gStep) {
        var gp = state.ghostPoints[gi];
        gYs.push(gp.valid ? gp.y : NaN);
      }
      drawLine(g, gYs, w, h, 'rgba(157,140,255,0.52)', 1.25, [4, 3]);
    }

    if (points && points.length > 1) {
      var cp = state._lastCollapseProfile;
      var step = Math.max(1, Math.floor(points.length / 900));
      var xs = [], ys = [], negYs = [];
      for (var i = 0; i < points.length; i += step) {
        var p = points[i];
        // When dual-quadrature collapse is active, show preserved Cosine (I) in white & Sine (Q) in cyan
        var xVal = (cp && p.i !== undefined) ? p.i : p.x;
        var yVal = (cp && p.q !== undefined) ? p.q : p.y;
        xs.push(p.valid ? xVal : NaN);
        ys.push(p.valid ? yVal : NaN);
        negYs.push(p.valid ? -yVal : NaN);
      }
      var kv = (Harmony.engine && Harmony.engine.kleinV4State)
        ? Harmony.engine.kleinV4State(state.kleinMorph, state.twinMode || 'both')
        : null;
      var mode = state.twinMode || 'both';
      var showConj = kv ? kv.showConj : (mode === 'conjugate' || mode === 'both');
      var showAnti = kv ? kv.showAnti : (mode === 'antipodal' || mode === 'both');
      if (showConj) {
        var cScale = kv ? kv.conjYScale : -1;
        var cAlpha = (0.62 * (kv ? kv.conjWeight : 1)).toFixed(3);
        var conjYs = (cScale === -1) ? negYs : ys.map(function (v) { return isNaN(v) ? NaN : v * cScale; });
        drawLine(g, conjYs, w, h, 'rgba(255,176,77,' + cAlpha + ')', 1.2, [3, 3]);
      }
      if (showAnti && (!showConj || (kv && kv.antiScale !== kv.conjYScale))) {
        var aScale = kv ? kv.antiScale : -1;
        var aAlpha = (0.62 * (kv ? kv.antiWeight : 1)).toFixed(3);
        var antiYs = (aScale === -1) ? negYs : ys.map(function (v) { return isNaN(v) ? NaN : v * aScale; });
        drawLine(g, antiYs, w, h, 'rgba(255,92,168,' + aAlpha + ')', 1.2, [3, 3]);
      }
      // Klein_State mod Cosine (+90° clef: x(t) cosine branch under Klein V4)
      var kcTs = (Harmony.engine && Harmony.engine.kleinCosineState && (state.kleinCosMorph || 0) > 0.01)
        ? Harmony.engine.kleinCosineState(state.kleinCosMorph, state.orderN, state.n)
        : null;
      if (kcTs && kcTs.showConj) {
        var kcYs = xs.map(function (v) { return isNaN(v) ? NaN : v * kcTs.conjYScale; });
        drawLine(g, kcYs, w, h, 'rgba(56,189,248,' + (0.58 * kcTs.conjWeight).toFixed(3) + ')', 1.15, [2, 3]);
      }
      if (kcTs && kcTs.showAnti) {
        var kaYs = xs.map(function (v) { return isNaN(v) ? NaN : v * kcTs.antiScale; });
        drawLine(g, kaYs, w, h, 'rgba(167,139,250,' + (0.55 * kcTs.antiWeight).toFixed(3) + ')', 1.15, [4, 2]);
      }
      if (cp && cp.residual && cp.residual.length > 1) {
        var resArr = new Array(cp.residual.length);
        for (var ri = 0; ri < cp.residual.length; ri++) resArr[ri] = cp.residual[ri] * state.r;
        drawLine(g, resArr, w, h, 'rgba(74,242,138,0.52)', 1.05, [2, 3]);
      }
      var b4dTs = (typeof state.phase4dDeg === 'number' && isFinite(state.phase4dDeg)) ? state.phase4dDeg : 0;
      var p4Ts = (Math.abs(b4dTs) > 0.5 && Harmony.engine && Harmony.engine.phase4dColor)
        ? Harmony.engine.phase4dColor(b4dTs) : null;
      drawLine(g, xs, w, h, 'rgba(255,255,255,0.78)', 1.35);
      drawLine(g, ys, w, h, p4Ts ? p4Ts.css : 'rgba(77,243,221,0.95)', 1.75);
    }

    g.restore();

    // Compact legend
    var b4dLeg = (typeof state.phase4dDeg === 'number' && isFinite(state.phase4dDeg)) ? state.phase4dDeg : 0;
    var p4Leg = (Math.abs(b4dLeg) > 0.5 && Harmony.engine && Harmony.engine.phase4dColor)
      ? Harmony.engine.phase4dColor(b4dLeg) : null;
    var yColHex = p4Leg ? p4Leg.css : '#4df3dd';
    var items = state._lastCollapseProfile
      ? [[yColHex, 'Q sin'], ['#ffffff', 'I cos'], ['#4af28a', 'Z = A−K']]
      : [[yColHex, 'y(t) / f(x)'], ['#ffffff', 'x(t)']];
    if (p4Leg) {
      var bRnd = Math.round(b4dLeg);
      items.push([p4Leg.css, '4D β=' + (bRnd > 0 ? '+' : '') + bRnd + '° ' + p4Leg.label]);
    }
    if (state.twinMode && state.twinMode !== 'off') {
      items.push([state.twinMode === 'antipodal' ? '#ff5ca8' : '#ffb04d', 'twin (−y)']);
    }
    if (state.toggles && state.toggles.ghostRef) {
      items.push(['#9d8cff', 'ghost ' + (state.ghostSlot || 'ref')]);
    }
    if (state.toggles.refWaves) {
      items.push(['#6ee7a0', 'saw']);
      items.push(['#e071ff', 'tan']);
    }
    var lx = pad + 4, ly = 13;
    g.font = '10px "Cascadia Code", Consolas, monospace';
    g.textBaseline = 'middle';
    for (var k = 0; k < items.length; k++) {
      g.fillStyle = items[k][0];
      g.fillRect(lx, ly - 3, 8, 6);
      g.fillStyle = 'rgba(215,221,230,0.88)';
      var txt = items[k][1];
      g.fillText(txt, lx + 12, ly);
      lx += g.measureText(txt).width + 24;
    }
  }

  function update(state, points, dirty, playT) {
    if (!ctx) return;
    var sz = ensureSize();
    if (!sz) return;
    var w = sz[0], h = sz[1], dpr = sz[2];

    var cpSig = state._lastCollapseProfile ? (state._lastCollapseProfile.hex + '|' + (state.collapseLambda || 0).toFixed(3) + '|' + (state.attractKappa || 0).toFixed(3)) : '0';
    var kmSig = (typeof state.kleinMorph === 'number' && isFinite(state.kleinMorph)) ? Math.round(state.kleinMorph * 100) : -1;
    var kcmSig = (typeof state.kleinCosMorph === 'number' && isFinite(state.kleinCosMorph)) ? Math.round(state.kleinCosMorph * 100) : 0;
    var p4dSig = (typeof state.phase4dDeg === 'number' && isFinite(state.phase4dDeg)) ? Math.round(state.phase4dDeg * 10) : 0;
    var sig = [dirty, w, h, dpr, state.twinMode, kmSig, kcmSig, p4dSig, !!state.toggles.refWaves, !!state.toggles.ghostRef, state.ghostRev || 0, (state.rIn || 0).toFixed(3), cpSig].join('|');
    if (sig !== lastSig) {
      lastSig = sig;
      renderStatic(state, points, w, h, dpr);
    }

    ctx.clearRect(0, 0, w, h);
    if (staticCanvas) ctx.drawImage(staticCanvas, 0, 0, w, h);

    // Live synchronized playhead cursor
    if (playT != null) {
      var pad = 12, cy = h / 2, halfH = h / 2 - 10;
      var px = pad + playT * (w - 2 * pad);
      ctx.strokeStyle = 'rgba(255,194,68,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px, 4); ctx.lineTo(px, h - 4); ctx.stroke();

      var ph = Harmony.engine.playhead(state, points, playT);
      if (ph.point) {
        var phX = (state._lastCollapseProfile && ph.point.i !== undefined) ? ph.point.i : ph.point.x;
        var phY = (state._lastCollapseProfile && ph.point.q !== undefined) ? ph.point.q : ph.point.y;
        var pyY = cy - (phY / halfRange) * halfH;
        var pyX = cy - (phX / halfRange) * halfH;
        if (isFinite(pyX)) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(px, pyX, 2.6, 0, Math.PI * 2); ctx.fill();
        }
        if (isFinite(pyY)) {
          ctx.fillStyle = '#4df3dd';
          ctx.beginPath(); ctx.arc(px, pyY, 3.0, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }

  window.Harmony.TimeSeries = { init: init, update: update };
})();
