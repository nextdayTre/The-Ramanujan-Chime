/* ===== Harmony.SeedFormula — Constant-Density Gestalt Monad & Musical Key-Change Score =====
   Lives natively inside the main Ramanujan Chime 3D stage (#viewport3d), hidden by default
   behind the Σ Seed HUD toggle (E key).

   Stylistic Principle (Ramanujan Series & Primes/Phi Constant Visual Density):
   - One motionless serif equation stands on pure dark glass; ONLY the active dial/exponent
     ticks softly in emerald while a single converging digit/nibble stream glows beneath it.
   - Instead of piling on telemetry badges ("accidentals"), the Auto-Arranger shifts the
     musical Key Signature (V₃ · Lock V · P̄ · −P · αᵈ · d(λ) · 8^σ · δ↔∞) to whichever
     equivalent perspective expresses the current passage with the fewest accidentals.
   - Click the Monad to unfold the quiet Dual-Lens Sheet (Interchangeable Key Strip,
     Self-Similar 1 − ηᵈ = η Triad ψ / φ / 2, and Paired 5-Rung Closure ∂⁴V ≡ 0 ⇄ Z₄). */
(function (root) {
  'use strict';

  var Harmony = root.Harmony = root.Harmony || {};

  var hooks = null;
  var expanded = false;
  var foldPreview = false;
  var pinnedKey = 'auto';
  var pinnedRung = -1;
  var lastEqSig = '';
  var lastStreamSig = '';
  var lastDrawerSig = '';
  var dom = null;

  function $(id) { return document.getElementById(id); }

  function compactHex(hexStr, maxLen) {
    var s = String(hexStr || '');
    var cap = maxLen || 16;
    return s.length > cap ? (s.slice(0, cap) + '…') : s;
  }

  function renderConvergingStream(digits, lockedCount, activeIdx) {
    var s = String(digits || '');
    var limit = Math.min(s.length, 18);
    var clipped = s.length > limit;
    var lockN = Math.max(0, Math.min(limit, lockedCount || 0));
    var cur = (activeIdx >= 0 && activeIdx < limit) ? activeIdx : (lockN > 0 ? lockN - 1 : -1);
    var html = '';
    for (var i = 0; i < limit; i++) {
      var ch = s.charAt(i);
      if (i === cur) html += '<i class="gm-cur">' + ch + '</i>';
      else if (i < lockN) html += '<i class="gm-lit">' + ch + '</i>';
      else html += '<i class="gm-dim">' + ch + '</i>';
    }
    if (clipped) html += '<i class="gm-dim">&hellip;</i>';
    return html;
  }

  function renderSymbolHTML(sym) {
    if (sym === 'R64' || sym === 'R128' || sym === 'R32' || sym === 'R16' || sym === 'R256') {
      return '<i>R</i><sub>' + sym.slice(1) + '</sub>';
    }
    if (sym === 'P̄') return '<i>P&#772;</i>';
    if (sym === 'Δₓ') return '&Delta;<sub><i>x</i></sub>';
    if (sym === 'Ξ') return '&Xi;';
    if (sym === 'Φ') return '&Phi;';
    if (sym === '∫A') return '&int;<i>A</i>';
    return '<i>' + sym + '</i>';
  }

  function renderEquationHTML(activeKey) {
    var p = activeKey && activeKey.parts ? activeKey.parts : { kind: 'V3', R: '1.00', r: '0.45' };
    switch (p.kind) {
      case 'lockV':
        return '<i>R</i><sup>3</sup> &minus; <i>r</i><sup>3</sup> = <b class="gm-tick">' + p.R0 + '</b><sup>3</sup>' +
          '<span class="gm-sep">&middot;</span>' +
          '<span class="gm-frac"><span>d<i>R</i></span><span>d<i>r</i></span></span> = <b class="gm-tick">' + p.eta2 + '</b>';
      case 'conj':
        return '<span class="gm-frac"><span>1</span><span>2</span></span>(<i>P</i> + <i>P&#772;</i>) = <b class="gm-tick">' + p.re + '</b>' +
          '<span class="gm-sep">&middot;</span><i>x</i><sup><i>n</i></sup> + <i>x&#772;</i><sup><i>n</i></sup>' +
          (p.hasKleinCos ? ('<span class="gm-sep">&middot;</span><i>iP</i>&thinsp;<b class="gm-tick">' + p.alignmentTag + '</b>') : '');
      case 'null':
        return '<i>P</i> + (&minus;<i>P</i>) = <b class="gm-tick">0</b>' +
          '<span class="gm-sep">&middot;</span><i>P</i> + (~<i>P</i> + 1) = 0' +
          (p.hasKleinCos ? ('<span class="gm-sep">&middot;</span><i>iP</i>&thinsp;<b class="gm-tick">' + p.alignmentTag + '</b>') : '');
      case 'selfSim':
        return '1 &minus; <i>&eta;</i><sup><b class="gm-tick">' + p.d + '</b></sup> = <i>&eta;</i>' +
          '<span class="gm-sep">&middot;</span><i>&alpha;</i> = <b class="gm-tick">' + p.sym + '</b>';
      case 'collapse':
        if (p.hasItWave) {
          var v4Html = p.twinTag ? ('<span class="gm-sep">&middot;</span><i>' + p.twinTag + '</i>') : '';
          if (p.isPureItWave) {
            return '<i>S</i><sub><b class="gm-tick">' + p.d + '</b></sub>(<i>c</i>=<b class="gm-tick">' + p.slot1 + '</b>) = ' +
              '<i>A<sub>d</sub></i>(cos&thinsp;<b class="gm-tick">' + p.thetaDeg + '&deg;</b>,&thinsp;sin&thinsp;<b class="gm-tick">' + p.thetaDeg + '&deg;</b>)' +
              '<span class="gm-sep">&middot;</span>&Sigma;<sub>1..' + p.K + '</sub><i>I<sub>p</sub></i>' + v4Html;
          }
          return '<i>S</i><sub><b class="gm-tick">' + p.d + '</b></sub>(<b class="gm-tick">' + p.thetaDeg + '&deg;</b>) = ' +
            '<b class="gm-tick">' + p.gw + '</b><i>Z</i><sub>col</sub> &oplus; <b class="gm-tick">' + p.gs + '</b>&Sigma;<sub>1..<b class="gm-tick">' + p.K + '</b>/' + p.P + '</sub>' + v4Html;
        }
        if (p.hasBeta4D) {
          return '<i>S</i><sub><b class="gm-tick">' + p.d + '</b></sub>(<b class="gm-tick">' + p.thetaDeg + '&deg;</b>;&thinsp;<b class="gm-tick">' + p.betaDeg + '</b>) = ' +
            '<i>A<sub>d</sub></i>(<i>e</i><sup><i>i&theta;</i></sup>,&thinsp;<i>e</i><sup><i>i&beta;</i></sup>) &isin; &#8450;<sup>2</sup>' +
            '<span class="gm-sep">&middot;</span><b class="gm-tick">' + p.betaPol + '</b>';
        }
        return '<i>S</i><sub><b class="gm-tick">' + p.d + '</b></sub>(<b class="gm-tick">' + p.thetaDeg + '&deg;</b>) = ' +
          '<i>A<sub>d</sub></i>(cos&thinsp;<i>&theta;</i>,&thinsp;sin&thinsp;<i>&theta;</i>) &#8644; <i>R</i><sub>' + p.W + '</sub>' +
          '<span class="gm-sep">&middot;</span><b class="gm-tick">' + p.nibHex + '</b>';
      case 'clef':
        if (p.hasT) {
          return '<i>V</i><sub><i>&sigma;</i></sub> = 8<sup><b class="gm-tick">' + p.sigma + '</b></sup>&thinsp;<i>V</i><sub>0</sub>(' + p.R + '<sup>3</sup> &minus; ' + p.r + '<sup>3</sup>)' +
            '<span class="gm-sep">&middot;</span><i>&Xi;</i> = <b class="gm-tick">' + p.xi + '</b>';
        }
        return '<i>V</i><sub><i>&sigma;</i></sub> = 8<sup><b class="gm-tick">' + p.sigma + '</b></sup>&thinsp;<i>V</i><sub>0</sub>(' + p.R + '<sup>3</sup> &minus; ' + p.r + '<sup>3</sup>)';
      case 'delta':
        if (p.tank) {
          return '<i>s</i> = &minus;<i>&gamma;</i> + <i>i&omega;</i><span class="gm-sep">&middot;</span>' +
            (p.mesh
              ? ('<span class="gm-frac"><span>1</span><span>2</span></span><i>u</i><sup>T</sup><i>Lu</i> = <b class="gm-tick">' + p.dirE + '</b>')
              : (p.overdamped
                ? ('<i>Q</i> &le; <span class="gm-frac"><span>1</span><span>2</span></span> (damped)')
                : (p.wavefolding
                  ? ('fold <b class="gm-tick">' + p.peakAbs + '</b>')
                  : ('<i>Q</i> = <b class="gm-tick">' + p.Q + '</b>'))));
        }
        if (p.mesh && Math.abs(Number(p.foldCoupling || 0)) > 1e-3) {
          var chiSign = Number(p.foldCoupling) > 0 ? '+' : '&minus;';
          return '<span class="gm-frac"><span>1</span><span>2</span></span><i>u</i><sup>T</sup><i>Lu</i> = <b class="gm-tick">' + p.dirE + '</b>' +
            '<span class="gm-sep">&middot;</span><i>&chi;</i>=' + chiSign + Math.abs(Number(p.foldCoupling)).toFixed(2) +
            '<span class="gm-sep">&middot;</span><i>&ell;</i>=<b class="gm-tick">' + p.dominantL + '</b>' +
            '<span class="gm-sep">&middot;</span><b class="gm-tick">' + p.foldPct + '%</b>';
        }
        return '<i>&delta;</i><sub>0</sub> &#8644; &infin;<span class="gm-sep">&middot;</span>' +
          (p.mesh
            ? ('<span class="gm-frac"><span>1</span><span>2</span></span><i>u</i><sup>T</sup><i>Lu</i> = <b class="gm-tick">' + p.dirE + '</b>' +
               (p.dominantMode ? ('<span class="gm-sep">&middot;</span><i>&ell;</i>=<b class="gm-tick">' + p.dominantL + '</b>') : ''))
            : ('&Delta;<sub><i>x</i></sub> pk <b class="gm-tick">' + p.peak + '</b>@' + p.idx));
      default:
        if (p.hasSlice && p.hasArchSpec) {
          return '<i>A</i>(<b class="gm-tick">' + p.z + '</b>)&thinsp;' + p.archOp + '&thinsp;<i>&alpha;</i>(<b class="gm-tick">' + p.archAlpha + '</b>)&middot;<i>I</i><sub>arch</sub>' +
            '<span class="gm-sep">&middot;</span><b class="gm-tick">' + p.archDb + '</b>';
        }
        if (p.hasSlice) {
          return '<i>A</i>(<b class="gm-tick">' + p.z + '</b>) = &pi;(<i>R</i><sup>2</sup> &minus; ' +
            (p.inCavitySpan ? '<i>r</i>' : '<i>z</i>') +
            '<sup>2</sup>) = <b class="gm-tick">' + p.A + '</b>';
        }
        return '<i>V</i> = <span class="gm-frac"><span>4</span><span>3</span></span>&pi;&thinsp;(<b class="gm-tick">' + p.R + '</b><sup>3</sup> &minus; <b class="gm-tick">' + p.r + '</b><sup>3</sup>)';
    }
  }

  function collectDom() {
    var dock = $('seedFormulaDock');
    if (!dock) return null;
    return {
      dock: dock,
      ribbon: $('seedRibbon'),
      drawer: $('seedDrawer'),
      clef: $('gmClef'),
      equation: $('gmEquation'),
      streamSym: $('gmStreamSym'),
      streamDigits: $('gmStreamDigits'),
      streamScalar: $('gmStreamScalar'),
      expandIco: $('sfExpandIco'),
      drawerBridge: $('sfDrawerBridge'),
      keyBtns: dock.querySelectorAll('.gm-key-btn[data-gmkey]'),
      anchors: dock.querySelectorAll('.gm-anchor[data-anchor]'),
      ladderRows: dock.querySelectorAll('.sf-ladder-row[data-rung]'),
      twinChime: $('sfTwinChime'),
      twinBw: $('sfTwinBw'),
      radiusLine: $('sfRadiusLine'),
      discLine: $('sfDiscLine'),
      btnFold: $('btnSfFold'),
      btnBreathe: $('btnSfBreathe'),
      btnLockLfo: $('btnSfLockLfo'),
      btnSendBw: $('btnSfSendBw'),
      btnClose: $('btnSfClose'),
      btnHide: $('btnSfHide')
    };
  }

  function setExpanded(on) {
    expanded = !!on;
    if (!dom) return;
    dom.dock.classList.toggle('expanded', expanded);
    if (dom.drawer) dom.drawer.hidden = !expanded;
    if (dom.expandIco) dom.expandIco.textContent = expanded ? '▾' : '▴';
    lastDrawerSig = '';
  }

  function syncRungHighlight() {
    if (!dom || !dom.ladderRows) return;
    for (var i = 0; i < dom.ladderRows.length; i++) {
      var r = parseInt(dom.ladderRows[i].getAttribute('data-rung'), 10);
      dom.ladderRows[i].classList.toggle('pinned', r === pinnedRung);
    }
  }

  function syncKeyButtons(autoKeyId) {
    if (!dom || !dom.keyBtns) return;
    for (var i = 0; i < dom.keyBtns.length; i++) {
      var btn = dom.keyBtns[i];
      var kid = btn.getAttribute('data-gmkey');
      btn.classList.toggle('active', kid === pinnedKey);
      btn.classList.toggle('auto-picked', pinnedKey === 'auto' && kid === autoKeyId);
    }
  }

  function setPinnedKey(keyId) {
    pinnedKey = keyId || 'auto';
    lastEqSig = '';
    lastStreamSig = '';
    lastDrawerSig = '';
    syncKeyButtons('');
  }

  function init(appHooks) {
    hooks = appHooks || {};
    dom = collectDom();
    if (!dom) return;

    if (dom.ribbon) {
      dom.ribbon.addEventListener('click', function () {
        setExpanded(!expanded);
      });
      dom.ribbon.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          setExpanded(!expanded);
        }
      });
    }
    if (dom.btnHide) {
      dom.btnHide.addEventListener('click', function (ev) {
        ev.stopPropagation();
        setExpanded(false);
        if (hooks && typeof hooks.onHide === 'function') hooks.onHide();
        else if (dom && dom.dock) dom.dock.hidden = true;
      });
    }
    if (dom.btnClose) {
      dom.btnClose.addEventListener('click', function (ev) {
        ev.stopPropagation();
        setExpanded(false);
      });
    }

    if (dom.keyBtns) {
      for (var ki = 0; ki < dom.keyBtns.length; ki++) {
        (function (btn) {
          btn.addEventListener('click', function (ev) {
            ev.stopPropagation();
            setPinnedKey(btn.getAttribute('data-gmkey') || 'auto');
          });
        })(dom.keyBtns[ki]);
      }
    }

    if (dom.ladderRows) {
      for (var i = 0; i < dom.ladderRows.length; i++) {
        (function (row) {
          row.addEventListener('click', function () {
            var rIdx = parseInt(row.getAttribute('data-rung'), 10);
            pinnedRung = (pinnedRung === rIdx) ? -1 : rIdx;
            syncRungHighlight();
          });
        })(dom.ladderRows[i]);
      }
    }

    if (dom.btnFold) {
      dom.btnFold.addEventListener('click', function () {
        foldPreview = !foldPreview;
        dom.btnFold.classList.toggle('active', foldPreview);
        var Engine = Harmony.engine;
        var bwFeed = Harmony.BitWaveFeed;
        if (Engine && bwFeed && typeof bwFeed.ingest === 'function') {
          var targetHex = foldPreview ? Engine.bitwaveNaturalFoldHex(64) : Engine.bitwaveSineHex(64);
          bwFeed.ingest(targetHex, {
            transport: 'seed-formula',
            name: foldPreview ? 'BitWave Natural Fold W(128)→W(64)' : 'BitWave Sine R_64'
          });
        }
        lastEqSig = '';
        lastStreamSig = '';
        lastDrawerSig = '';
        if (hooks && typeof hooks.onSeedAction === 'function') hooks.onSeedAction('fold', foldPreview);
      });
    }

    if (dom.btnBreathe) {
      dom.btnBreathe.addEventListener('click', function () {
        var MM = Harmony.ModMatrix;
        if (!MM || typeof MM.applyPreset !== 'function') return;
        var active = dom.btnBreathe.classList.contains('active');
        if (active) {
          MM.applyPreset('clear');
          dom.btnBreathe.classList.remove('active');
        } else {
          MM.applyPreset('bwCollapse');
          dom.btnBreathe.classList.add('active');
          if (dom.btnLockLfo) dom.btnLockLfo.classList.remove('active');
        }
        if (hooks && typeof hooks.onSeedAction === 'function') hooks.onSeedAction('breathe', !active);
      });
    }

    if (dom.btnLockLfo) {
      dom.btnLockLfo.addEventListener('click', function () {
        var MM = Harmony.ModMatrix;
        if (!MM || typeof MM.applyPreset !== 'function') return;
        var active = dom.btnLockLfo.classList.contains('active');
        if (active) {
          MM.applyPreset('clear');
          dom.btnLockLfo.classList.remove('active');
        } else {
          MM.applyPreset('volBreath');
          dom.btnLockLfo.classList.add('active');
          if (dom.btnBreathe) dom.btnBreathe.classList.remove('active');
        }
        if (hooks && typeof hooks.onSeedAction === 'function') hooks.onSeedAction('lockLfo', !active);
      });
    }

    if (dom.btnSendBw) {
      dom.btnSendBw.addEventListener('click', function () {
        var bwFeed = Harmony.BitWaveFeed;
        var Engine = Harmony.engine;
        if (!bwFeed || typeof bwFeed.broadcastOut !== 'function' || !Engine) return;
        var st = hooks && hooks.getState ? hooks.getState() : {};
        var fd = typeof bwFeed.getFeed === 'function' ? bwFeed.getFeed() : null;
        var hex = foldPreview
          ? Engine.bitwaveNaturalFoldHex(64)
          : ((fd && fd.active && fd.activeHex) ? fd.activeHex : Engine.bitwaveSineHex(64));
        if (typeof bwFeed.broadcastState === 'function') {
          bwFeed.broadcastState(st, {
            hex: hex,
            widthBits: Math.max(8, hex.length * 4),
            meta: { source: 'seed-formula', foldPreview: !!foldPreview }
          });
        } else {
          bwFeed.broadcastOut(hex, {
            source: 'seed-formula',
            lambda: st.collapseLambda || 0,
            kappa: st.attractKappa || 0,
            r: st.r,
            rIn: st.rIn
          });
        }
        var orig = dom.btnSendBw.textContent;
        dom.btnSendBw.textContent = 'Sent ✓';
        setTimeout(function () { if (dom && dom.btnSendBw) dom.btnSendBw.textContent = orig; }, 1100);
      });
    }

    setExpanded(false);
  }

  function update(state, playT) {
    if (!dom || dom.dock.hidden || !Harmony.engine || typeof Harmony.engine.gestaltMonadScore !== 'function') return null;

    var MM = Harmony.ModMatrix;
    var liveRates = (MM && typeof MM.getLiveRates === 'function') ? MM.getLiveRates() : { dR: 0, dr: 0 };
    var routesRaw = (MM && typeof MM.getRoutes === 'function') ? MM.getRoutes() : [];
    var lfos = (MM && typeof MM.getLfos === 'function') ? MM.getLfos() : [];
    var shortMap = {
      tap_bitwave: 'bw',
      tap_slice: 'z',
      tap_eta2: 'η²',
      tap_nibble: '4b',
      tap_tuner: 'T',
      tap_dv: 'V̇',
      tap_itwave: 'IW'
    };
    for (var li = 0; li < lfos.length; li++) shortMap[lfos[li].id] = lfos[li].short || lfos[li].id;
    var routes = [];
    for (var ri = 0; ri < routesRaw.length; ri++) {
      var rt = routesRaw[ri];
      if (rt && rt.enabled) {
        routes.push({ enabled: true, src: rt.src, srcShort: shortMap[rt.src] || rt.src, dst: rt.dst });
      }
    }

    var bwFeed = Harmony.BitWaveFeed;
    var bwHex = null;
    if (!foldPreview && bwFeed && typeof bwFeed.getFeed === 'function') {
      var fd = bwFeed.getFeed();
      if (fd && fd.active && fd.activeHex) bwHex = fd.activeHex;
    }

    var phPoint = (root.__lastPlayhead && root.__lastPlayhead.point) ? root.__lastPlayhead.point : null;
    var monad = Harmony.engine.gestaltMonadScore(state, {
      playT: playT,
      liveRates: liveRates,
      routes: routes,
      bitwaveHex: bwHex,
      foldPreview: foldPreview,
      conductiveInfo: state._lastConductiveInfo || null,
      tankInfo: state._lastTankInfo || null,
      itwaveFrame: state._lastItWaveFrame || null,
      itwaveMorphInfo: state._lastItWaveMorph || null,
      playheadPoint: phPoint,
      pinnedKey: pinnedKey
    });

    var ak = monad.activeKey;
    var proj = monad.seed;
    var ss = monad.selfSimilar;

    // 1. Constant-Density Serif Equation (only live dials tick in place; key shifts smoothly)
    var eqSig = ak.id + '|' + ak.clef + '|' + ak.formulaText + '|' + (monad.isAuto ? 'A' : 'P');
    if (eqSig !== lastEqSig) {
      lastEqSig = eqSig;
      if (dom.clef) {
        dom.clef.textContent = (monad.isAuto ? '𝄞 ' : '◉ ') + ak.clef;
        dom.clef.classList.toggle('key-shifted', ak.id !== 'V3' || !!(ak.parts && ak.parts.hasSlice));
      }
      if (dom.equation) {
        dom.equation.innerHTML = renderEquationHTML(ak);
      }
    }

    // 2. Quiet Converging Identity Stream (evoking Ramanujan's glowing converged digits)
    var st = ak.stream;
    var streamSig = st.symbol + '|' + st.digits + '|' + st.lockedCount + '|' + st.activeIdx + '|' + st.scalar;
    if (streamSig !== lastStreamSig) {
      lastStreamSig = streamSig;
      if (dom.streamSym) dom.streamSym.innerHTML = renderSymbolHTML(st.symbol);
      if (dom.streamDigits) dom.streamDigits.innerHTML = renderConvergingStream(st.digits, st.lockedCount, st.activeIdx);
      if (dom.streamScalar) dom.streamScalar.textContent = st.scalar;
    }

    // 3. Unfolded Serene Dual-Lens Sheet (updated only while open!)
    if (expanded && dom.drawer) {
      var stSp = monad.stateSpace;
      var sl = monad.slice;
      var endoNow = monad.endomorphism || null;
      var iwFrNow = state._lastItWaveFrame || null;
      var iwMNow = state._lastItWaveMorph || null;
      var drawerSig = [
        monad.activeKeyId, monad.autoKeyId, monad.isAuto ? 1 : 0,
        proj.R.toFixed(2), proj.rIn.toFixed(2), proj.lambda.toFixed(2), proj.kappa.toFixed(2),
        (state.itwaveMorph || 0).toFixed(2),
        iwFrNow ? (iwFrNow.slotIndex + ':' + Math.round(iwFrNow.peakFreqHz || 0)) : '0',
        iwMNow && iwMNow.active ? iwMNow.activePartials : 0,
        proj.bitwave.hex, proj.activeNibble.idx, state.twinMode, proj.activeRouteTags.join(','),
        proj.sigma, foldPreview ? 1 : 0,
        stSp ? (stSp.timeLabel + ':' + stSp.xiLabel + ':' + stSp.radiancePotential.toFixed(2)) : '',
        sl && sl.active ? (sl.z.toFixed(2) + ':' + sl.areaRing.toFixed(2) + ':' + sl.sweptV.toFixed(2)) : '0',
        monad.medium ? (monad.medium.activeMedium + ':' + monad.medium.gamma.toFixed(3) + ':' + monad.medium.tank.transmissionPct + ':' + monad.medium.mesh.dirichletEnergy.toFixed(1)) : ''
      ].join('|');
      if (drawerSig !== lastDrawerSig) {
        lastDrawerSig = drawerSig;
        syncKeyButtons(monad.autoKeyId);
        if (dom.drawerBridge) {
          dom.drawerBridge.textContent = (monad.isAuto ? 'Auto Key · ' : 'Pinned · ') + '𝄞 ' + ak.clef + ' · ' + ak.role;
        }
        // Dimensional Self-Similarity Triad (1 - eta^d = eta: d=3 psi, d=2 phi, d=1 2:1)
        if (dom.anchors && ss && ss.anchors) {
          for (var ai = 0; ai < dom.anchors.length; ai++) {
            var aEl = dom.anchors[ai];
            var aid = aEl.getAttribute('data-anchor');
            var an = null;
            for (var aj = 0; aj < ss.anchors.length; aj++) {
              if (ss.anchors[aj].id === aid) { an = ss.anchors[aj]; break; }
            }
            if (!an) continue;
            aEl.classList.toggle('nearest', ss.nearestAnchor && ss.nearestAnchor.id === aid);
            aEl.classList.toggle('locked', !!an.locked);
            var em = aEl.querySelector('em');
            if (em && isFinite(an.deltaCents)) {
              em.textContent = an.locked ? '★ lock' : ((an.deltaCents >= 0 ? '+' : '') + Math.round(an.deltaCents) + '¢');
            }
          }
        }
        // Paired 5-rung dual closure (Chime nilpotent ∂⁴V ≡ 0 ↔ BitWave cyclic Z₄)
        for (var rIdx = 0; rIdx < dom.ladderRows.length; rIdx++) {
          var row = dom.ladderRows[rIdx];
          var k = parseInt(row.getAttribute('data-rung'), 10);
          var cR = proj.chimeRungs[k];
          var bR = proj.bitwave.rungs[k];
          if (!cR || !bR) continue;
          var cVal = row.querySelector('.sf-c-val');
          var bHex = row.querySelector('.sf-b-hex');
          var bExpr = row.querySelector('.sf-b-expr');
          if (cVal) cVal.textContent = cR.valText;
          if (bExpr) bExpr.textContent = bR.symbol + ' · ' + bR.expr;
          if (bHex) bHex.textContent = compactHex(bR.hex, 16);
        }
        if (dom.twinChime) dom.twinChime.textContent = proj.twinAlgebra.chime;
        if (dom.twinBw) dom.twinBw.textContent = proj.twinAlgebra.bitwave;
        if (dom.radiusLine) {
          var routeTxt = proj.activeRouteTags.length ? (' · [' + proj.activeRouteTags.slice(0, 3).join(' ') + ']') : '';
          dom.radiusLine.textContent = 'R=' + proj.R.toFixed(2) + ' · Ø=' + proj.diameter.toFixed(2) +
            ' · C=' + proj.circumference.toFixed(2) + ' · Δ=' + proj.wallDelta.toFixed(2) + routeTxt;
        }
        if (dom.discLine) {
          var med = monad.medium;
          var radTag = (stSp && stSp.sigma !== 0) ? (' · Φ=' + stSp.radiancePotential.toFixed(2)) : '';
          if (endoNow && (state.itwaveMorph || 0) > 0.005) {
            var kDisp = (iwMNow && iwMNow.active) ? (iwMNow.activePartials + '/' + iwMNow.totalPartials) : '—';
            var slDisp = iwFrNow ? ('Slot ' + ((iwFrNow.slotIndex || 0) + 1) + '/' + (iwFrNow.slotCount || 24)) : 'ItWave';
            dom.discLine.textContent = 'Φ(μ): g_w=' + endoNow.waveGain.toFixed(2) + ' · g_s=' + endoNow.sliceGain.toFixed(2) +
              ' (cos²+sin²=1) · K=' + kDisp + ' · ' + slDisp;
          } else if (med && med.tankActive) {
            dom.discLine.textContent = 'γ=' + med.gamma.toFixed(3) + ' · Q=' + (Number.isFinite(med.Q) ? med.Q.toFixed(1) : '∞') +
              ' · N_obs=' + (Number.isFinite(med.observableCycles) ? med.observableCycles.toFixed(1) : '∞') +
              ' · c_in/c_out=' + med.refractiveIndex.toFixed(2) + radTag;
          } else if (med && med.meshActive) {
            dom.discLine.textContent = '½uᵀLu=' + med.mesh.dirichletEnergy.toFixed(2) +
              ' · ηˡ ' + med.mesh.transmissionPct + '% · ' + med.mesh.dominantBand +
              ' · Q=' + (Number.isFinite(med.Q) ? med.Q.toFixed(1) : '∞') + radTag;
          } else if (stSp && !stSp.isIdle) {
            dom.discLine.textContent = 'Ξ=' + stSp.xiLabel + ' · T=' + stSp.timeLabel +
              ' · Φ=' + stSp.radiancePotential.toFixed(2) + ' · ' + stSp.regime;
          } else if (sl && sl.active) {
            var slZT = (sl.z >= 0 ? '+' : '−') + Math.abs(sl.z).toFixed(2);
            dom.discLine.textContent = 'z=' + slZT + ' · A=' + sl.areaRing.toFixed(2) +
              ' · ∫A=' + sl.sweptV.toFixed(2) + '/' + sl.totalV.toFixed(2) +
              ' (rem ' + sl.remV.toFixed(2) + ')';
          } else {
            dom.discLine.textContent = 'Δₓ=' + compactHex(proj.bitwave.grayDxHex, 16) +
              ' (pk 0x' + proj.bitwave.grayPeakVal.toString(16).toUpperCase() + '@' + proj.bitwave.grayPeakIdx + ')' +
              ' · P+~P+1=0';
          }
        }
      }
    }

    if (dom.btnFold) dom.btnFold.classList.toggle('active', foldPreview);
    if (routes.length === 0) {
      if (dom.btnBreathe) dom.btnBreathe.classList.remove('active');
      if (dom.btnLockLfo) dom.btnLockLfo.classList.remove('active');
    }

    return monad;
  }

  Harmony.SeedFormula = {
    init: init,
    update: update,
    isExpanded: function () { return expanded; },
    setExpanded: setExpanded,
    toggleExpanded: function () { setExpanded(!expanded); },
    getPinnedKey: function () { return pinnedKey; },
    setPinnedKey: setPinnedKey,
    isFoldPreview: function () { return foldPreview; }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Harmony.SeedFormula;
  }
})(typeof window !== 'undefined' ? window : globalThis);
