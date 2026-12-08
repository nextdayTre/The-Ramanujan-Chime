# *The Infinite Compassion* — Unified System Bridge & Gap Audit

**Chime (3D Continuous Vessel) $\rightleftharpoons$ BitWave (1D Discrete Translation Layer) $\rightleftharpoons$ ItWave (2D/4D Physical Carrier)**
*Version 1.1 · Companion to [`docs/VESSEL-CALCULUS.md`](./VESSEL-CALCULUS.md), [`HARMONY_ENGINE.md`](../HARMONY_ENGINE.md), `BitWave/docs/BITWAVE-SEED-CALCULUS.md`, `ItWave/docs/FOURIER-SPEC.md`, and `ItWave/docs/SUITE-CAUSALITY.md`*

> **On the Unified Publication Title — *The Infinite Compassion* ($\infty$ / *Compass-ion*):**
> The eventual publication and unified system title is ***The Infinite Compassion*** — pairing italicized mathematical/musical **$\infty$** (*Infinite*, spanning Sentinel scales $8^\sigma$, continuous harmonic spectra, and $0 \leftrightarrow \infty$ Riemann duality) with ***Compass-ion*** (referencing the directional $\mathbb{Z}_4$ polarity of a compass — `N/S/E/W`, `±cos / ±sin`, `P / P̄ / −P / −P̄` — and a **bidirectional, free-compute amorphic waveform model** rather than one-way "compression"). Compression ($\lambda: 0 \to 1$) and Generative Cavity Expansion ($\lambda: 1 \to 0$) are exact duals across the same central $z = 0$ portal.

---

## 1. Thesis: BitWave as the Exact 1D Translation Layer Between Chime and ItWave

The **Ramanujan Chime**, **BitWave**, and **ItWave** are equal components of one closed, bidirectional **Fourier & Polarity System (*The Infinite Compassion*)**:

- **The Ramanujan Chime (3D Continuous Source, `float32` + `BigInt`):** Generates continuous harmonic geometry inside a hollow-sphere carrier $V = \frac{4}{3}\pi(R^3 - r^3)$ with radial sine/cosine symmetry ($\sin\psi = r/R$, $\cos\psi = H/R$), analytic Gabor-optimal Morlet cores, 25-band spherical harmonic ($\eta^\ell$) Laplacians, 2D viscoelastic Eikonal wavefields, and four dyadic octave exponents.
- **BitWave (1D Discrete Translation Layer, zero-float integer algebra):** Compresses continuous 3D vessel dynamics into compact, bit-exact 4-bit nibble registers $R_W \in \mathbb{Z}_{16}^M$ ($W \in \{8, 16, 32, 64, 128, 256\}$ bits, $M = W/4$ nibbles, centered on the `0x8` void pivot), where phase rotation is `ROL/ROR`, quadrature is a $\mathbb{Z}_4$ quarter-turn, octave transposition is a single BigInt repunit multiplication, and differential analysis is exact integer `SUB / XOR / AND / OR / ADD`.
- **ItWave (2D/4D Physical Carrier & Optical Bench, Continuous ISTFT):** Projects BitWave's translated registers and Chime's quadrature parameters into phase-continuous additive waveforms $s(t) = \sum_p [x_p(t)\cos(2\pi f_p t) + y_p(t)\sin(2\pi f_p t)]$ capable of surviving air gaps, narrowband FM voice radio, vinyl, and magnetic tape—while offering an RX 11-grade STFT/PCM optical bench down to individual sample dots (`spp < 1`) and absolute dBFS null testing.

```mermaid
flowchart LR
    subgraph CHIME["1. RAMANUJAN CHIME (3D Continuous Vessel)"]
      C1["Hollow Vessel Seed\nV = (4/3)π(R³−r³)\nsin ψ = r/R · cos ψ = H/R"]
      C2["Dual-Quadrature Core\n(I_cos, Q_sin) + Phase φ P-Family\nMorlet · Torus · Mesh η^l · Tank"]
      C3["4 Dyadic Exponents\nSentinel σ · Floor T ζ (Ξ=2^σ·T)\nClef m (2^clef + LCS) · LFO Clef"]
    end

    subgraph BITWAVE["2. BITWAVE (1D Discrete Translation Layer)"]
      B1["4-Bit Nibble Register R_W\nW ∈ {8..256}b · M = W/4 · 0x8 Pivot\nSine / Cosine / Tri / Saw / Square"]
      B2["Zero-Trig Bitwise Operators\nZ₄ Phase: ROL(W/4) · V₄ Twins: ~P, −P\nOctave Tiling: R_w · (2^W−1)/(2^w−1)"]
      B3["Parallel Lanes (A, B → Z)\nExact Differential Algebra\nSUB (A−B) · XOR · ADD · AND · OR"]
    end

    subgraph ITWAVE["3. ITWAVE (2D/4D Physical Carrier & Bench)"]
      I1["AdditiveCore ISTFT (Cos/Sin I-Q)\nSchroeder Phase · Parseval RMS\nGabor Ceiling: R × C_s ≤ B"]
      I2["Slice-B Parallel DAW Tracks\nTrack A · Track B · Null Bus Z\nRed Cavity Rails (±r) · Bit-Depth Lens"]
      I3["Physical Channels & Slot-0 DNA\nWAV · Speaker→Mic · Walkie-Talkie\nVinyl · Tape · 64B Acoustic Preamble"]
    end

    C1 -->|"Collapse λ + Attract κ\nDual (I_cos, Q_sin) + Residual A−K"| B1
    C2 -->|"Phase φ → ROL bitShiftK\nCavity ±r → 4-State Gate"| B2
    C3 -->|"dyadicScaleState\nCycles f·2^clef → Atom w = W/2^k"| B2
    B1 --> B3
    B2 --> B3
    B3 -->|"chime-triad/1 + stpg-vec/1\nWaveform ↔ Spectrum Duality"| I1
    B3 -->|"Parallel lanes[] → Same T-Window"| I2
    C2 -->|"pFamily iqMatrix Automation Lane"| I1
    C3 -->|"slotDur T · floorSpeed Ξ · Pitch σ"| I2
    I1 --> I3
    I2 --> I3
```

---

## 2. The Six Verified Mathematical Laws Linking the Triad

Every law below is implemented as a pure, zero-dependency, deterministic primitive in [`js/engine.js`](../js/engine.js) and verified in [`tests/triad-foundations.test.mjs`](../tests/triad-foundations.test.mjs) (`165/165` repo tests passing + `34/34` agent checks).

### Law 1 — Complete Sine/Cosine Symmetry (Radial & Angular)
- **Radial (`Engine.crossDimensionalMonad`, Patch Bay `eta` & `cosPsi`):**
  Writing $\eta = r/R = \sin\psi$ immediately reveals the hollow sphere's radial cosine partner $\cos\psi = \sqrt{1 - \eta^2} = H/R$:
  $$\sin^2\psi + \cos^2\psi = 1, \qquad A_{\text{ring}} = \pi R^2\cos^2\psi, \qquad V_{\text{throat}} = \frac{4}{3}\pi R^3\cos^3\psi$$
- **Angular & Discrete (`Engine.bitwaveWaveHex`, `bitwaveSineHex`, `bitwaveCosineHex`, `bitwaveWavePair`):**
  Every 1D BitWave wave shape (`sine | cosine | tri | sawUp | sawDown | square`) is parameterized by `(widthBits, cycles, phaseRad)` with an IEEE-754 zero-crossing guard (`|raw| < 1e-12 → 0`) ensuring exact `0x8` void pivots on every quadrant crossing (`bitwaveSineHex(64) = 8ADEFEDA85210125`, `bitwaveCosineHex(64) = FEDA852101258ADE ≡ rol(sin, 16)`).
- **Dual-Quadrature Collapse (`Engine.cavityCollapseProfile`, `Engine.effectiveCurveState`):**
  Collapsing $\lambda: 0 \to 1$ preserves **both** Cosine (`outI = lerp(x, attI·R, λ)`) and Sine (`outQ = lerp(y, attQ·R, λ)`) alongside the shed-dimension residual `Z = A − K`, keeping `3D Stage`, `Order N Strobe`, `Playhead`, `Archimedes Slice`, `1 · Scopes`, and `4 · Bit Lab` bit-identical (`window.__agree === true`).

### Law 2 — Pure Bitwise Octave-Tiling & Stride-$2^k$ Decimation (`Engine.bitwaveOctaveFamily`)
Stepping any root BitWave preset ($R_W$, width $W \in \{8..256\}$ bits, $M = W/4$ nibbles) up $k$ octaves ($2^k$ cycles, atomic width $w = W / 2^k \ge 8$ bits) requires **zero trigonometry** and introduces zero floating-point drift—it is simultaneously stride-$2^k$ nibble decimation and one BigInt repunit multiplication:

$$R_W^{(2^k)}[j] \;=\; R_W\big[(2^k j) \bmod M\big] \;=\; R_{W/2^k} \cdot \frac{2^W - 1}{2^{W/2^k} - 1} \;=\; R_w \cdot \prod_{i=0}^{k-1}\!\left(2^{w\cdot 2^i} + 1\right)$$

- **256-bit Harmonic Octave Ladder (Root $1\times \to$ Nyquist $32\times$):**
  - $k = 2$ ($4\times$, $w = 64\text{b}$): `8ADEFEDA85210125` (sin) · `FEDA852101258ADE` (cos) tiled $4\times$
  - $k = 3$ ($8\times$, $w = 32\text{b}$): `8DFD8202` (sin) · `FD82028D` (cos) tiled $8\times$
  - $k = 4$ ($16\times$, $w = 16\text{b}$): `8F80` (sin) · `F808` (cos) tiled $16\times$
  - $k = 5$ ($32\times$ Nyquist, $w = 8\text{b}$): `88` (sin zero-node) · `F0` (cos) tiled $32\times$; any 8-bit differential pair (`A = E7`, `B = ~A = 18`, `Z1 = A − B = CF`) multiplies cleanly by `0x0101…01` into `E7E7…`, `1818…`, `CFCF…` with zero borrow drift.
- **ItWave Spectral Consequence:** Tiling $2^k$ exact copies inside one `T`-window transposes every non-zero Fourier partial cleanly from $p \mapsto 2^k p$ (exact octave comb, zero spectral leakage).

### Law 3 — Unified 4-Exponent Dyadic Scale Pipeline (`Engine.dyadicScaleState`)
Chime's four $2^k$ octave registers—**`Sentinel σ`** ($2^\sigma$), **`Floor T ζ`** ($T = T_{\text{fine}}\cdot 2^\zeta$, $\Xi = 2^\sigma T$, `Ξ=1` Observer Lock), **`Clef m` (`clefRoundM`) + `LCS`** ($m_{\text{eff}} = m\cdot 2^{\text{clefM}}$ reduced by `gcd`), and **per-LFO `Clef`** ($2^{\text{lfoClef}}$)—project into one coherent structure:
- **BitWave:** `effectiveCycles = f · 2^clefM`, `recommendedWidthBits` (smallest width in `{8..256}` with Nyquist $W/8 \ge \text{effectiveCycles}$), active `atomHex` & `repunitHex`.
- **ItWave:** `slotDur` (`T`), `floorSpeed` ($\Xi$), `pitchOctaveShift` ($\sigma$), `harmonicMul` ($2^{\text{clefM}}$), `lcsPeriod` (minimal seamless loop period), `lfoMul` ($2^{\text{lfoClef}}$).

### Law 4 — Free-Compute Phase $\phi$ "P-Family" Conductor (`Engine.pFamilyPhaseState`)
One scalar angle $\phi$ simultaneously rotates the entire Klein four-group P-Family ($P, \bar{P}, -P, -\bar{P}$) across all three tools at zero FFT / zero envelope recompute cost:
- **Chime:** $e^{i\phi} = \cos\phi + i\sin\phi$ sweeps standing-wave Mid ($P+\bar{P}$ at $0^\circ$) $\to$ Quadrature ($90^\circ$) $\to$ Antipodal Null ($P \leftrightarrow -P$ at $180^\circ$).
- **BitWave:** `bitShiftK = floor((φ / 2π) · W) mod W` executes `ROL(R_W, bitShiftK)`.
- **ItWave:** Unitary 2×2 rotation `iqMatrix = [[cos φ, −sin φ], [sin φ, cos φ]]` (`det ≡ 1`) drives `AdditiveCore`'s `(I, Q)` mix directly as a DAW automation lane (`automation.pFamily[]`).

### Law 5 — Lossless Cavity/Shell Additive Split & Envelope Regimes (`Engine.cavityShellSplit`, `Engine.triadGeometryEnvelope`)
- **Red Cavity Rails ($\pm r$):** $s_{\text{cavity}}(t) = \operatorname{clamp}(s(t), -r, +r)$, $s_{\text{shell}}(t) = s(t) - s_{\text{cavity}}(t)$, with bit-exact `float32` reconstruction `cavity + shell === total` (`maxReconErr === 0`) and 4-state zone counts (`+shell / +cavity / -cavity / -shell`).
- **Geometry & Bit-Depth Lens:** Distinguishes `cylinder` (unwindowed loop), `sphere` (tapered Hann/Gaussian/Blackman-Harris grain), and `collapse` (1D BitWave skeleton `K`) with exact lossless residual `dry = out + residual`, continuous `latticePull` onto the `0x8` nibble grid, and analytical bit-depth quantization (`4 / 8 / 16 / 24 / 32`).

### Law 6 — Deterministic Physical Carrier & Calibration Contract (`Engine.buildTriadPacket`, `Engine.exportStpgVec`, `Engine.fourierTuningFork`)
- Emits both live `chime-triad/1` wire packets (backward-compatible with `BroadcastChannel('bitwave-feed')` `type: 'bitwave-chime-out'`) and `stpg-vec/1` frame arrays obeying Parseval column RMS ($\sqrt{\frac{1}{2}\sum (x_p^2 + y_p^2)}$), Schroeder minimum-crest phase ($\phi_p = \pi p(p-1)/P$), and Gabor's pixel-rate conservation law ($R \times C_s \le B$) across all four canonical channel profiles (`musical-log`, `mobile-air`, `radio-narrow`, `physical-archive`).

### Law 7 — The Bidirectional `z = 0` Portal: ItWave 2D Image/Event-Cam $\to$ 3D Cavity Expansion *(Generative Inverse)*
Laws 1–6 describe the **compression path** ($\text{Chime 3D} \xrightarrow{\lambda \to 1} \text{BitWave 1D} \xrightarrow{\text{ISTFT}} \text{ItWave 2D/Audio}$). Reversing $\lambda: 1 \to 0$ turns the Chime's central `2D f(x)` plane ($z = 0$) into a **bidirectional generative synthesizer portal**:

- **At $\lambda = 1$ (2D Image / Event-Cam / Spectrogram Plane on $z = 0$):** A sparse ItWave `outline` or `event` time-window frame (3–6% active luminous ridges $(u_k, v_k)$ with amplitude $a_k$) sits flat on the Chime's central slice at $(R u_k,\; R v_k,\; 0)$—the exact same plane where the collapsed 2D Morlet lives today.
- **Un-Collapsing $\lambda: 1 \to 0$ (3D Cavity Helix Expansion):** Every ridge/pixel $(u, v, a)$ on the 2D spectrogram plane lifts and winds out along the 3D hollow-vessel Z-axis into a live complex quadrature oscillator:
  $$\begin{aligned}
  x(u, v; \lambda) &= \operatorname{lerp}\!\Big(R\,a(u,v)\,\cos\big(\theta(u,v) + \phi\big),\; R\,u,\; \lambda\Big) \\
  y(u, v; \lambda) &= \operatorname{lerp}\!\Big(R\,a(u,v)\,\sin\big(\theta(u,v) + \phi\big),\; R\,v,\; \lambda\Big) \\
  z(u, v; \lambda) &= (1 - \lambda)\,R\,u
  \end{aligned}$$
  Notice that for a Morlet ridge, $\lambda = 1$ is the exact 2D real/imag slice and $\lambda = 0$ is the exact 3D Analytic Morlet helix—generalized directly to **arbitrary ItWave spectrogram / Event-Cam frames**!
- **Every Chime Control Becomes a 3D Image-to-Synth Modulator:**
  - **`ItWave Morph μ` (Quadrature Endomorphism $\cos^2(\frac{\pi}{2}\mu) + \sin^2(\frac{\pi}{2}\mu) \equiv 1$):** Transforms the collapsed 1D waveform & Klein-Group $V_4$ traces (`waveGain = cos(πμ/2)`) endomorphically into the 2D ItWave spectrogram (`sliceGain = sin(πμ/2)`) via progressive top-$K(\mu) = P^\mu$ Fourier partial re-composition (`Engine.itwaveMorphCurve`, `Engine.itwaveEndomorphismWeights`)—while the `Σ Seed` ribbon dynamically renders the live Cross-Dimensional Harmonic Monad $\mathcal{S}_d(N) = A_d(\cos\theta_N, \sin\theta_N)$ alongside active partials, slot index, and quantized spectral hex stream.
  - **`Phase φ` & Klein Four-Group $V_4$ (`Engine.applyKleinV4ToPlane`):** Instead of overlapping wireframe lines over the 2D spectrogram, `Twin` (`Off | Conjugate P̄ | Antipodal −P | Both`) + `Phase φ` act as continuous-amplitude harmonic reflections directly inside the 2D $z = 0$ spectrogram plane.
  - **`Order N` Strobe, `Cavity r` ($\pm r$ rails & `Lock V`), `Freq f`, `Clef m` ($\times 2^k$), `LFOs`, and Patch Bay formulas** modulate the expanded 3D image-waveform live when `Collapse λ` is pulled back toward `0` (`waveGain` smoothly restores to `1.0`), ready to re-collapse and stream back to ItWave via `stpg-vec/1`.
  - **Zero-Decoder Audio-to-Slice & L2 Auto-Detect (`Engine.itwaveSpectrogramFrame`, `Engine.decodeItWaveL2Preamble`, Preset `#15`):** Any imported ItWave WAV/MP3 (or live `Sys`/`Mic` audio, or the built-in 24-frame Plasma-Orb + Golden Aura + Impact Cut demo) decodes directly onto the $z = 0$ slice with automatic 64-byte L2 Slot-0 preamble locking and `Floor WT` Z-collapse (`zFlat = 1 − λ`).

---

## 3. Information-Theoretic Compression Hierarchy (Efficiency Audit)

Viewing the triad as a single **Fourier Compression System** clarifies *why* BitWave sits between Chime and ItWave:

| Representation Tier | Layer | Payload Size (Single Frame / State) | Fidelity & Physical Role |
|---|---|---|---|
| **Tier 0 — Raw Spectrogram Plane** | ItWave (`Model` / WAV) | $256 \times 160 \times 4\text{ B} = \mathbf{163,840\text{ B}}$ *(40,960 floats)* | Blind zero-decoder visual/audio carrier; Gabor-bound ($R \times C_s \le B$). |
| **Tier 1 — Sparse Contour / Event-Cam Plane** | ItWave (`outline` / `event`) | ~3–6% active rows (+10 to +16 dB per-edge SNR) | Maximizes physical channel legibility over speakers, FM walkie-talkie, vinyl. |
| **Tier 2 — BitWave 1D Register Skeleton** | BitWave (`R_W`, 64b / 256b) | **8 bytes (64b) – 32 bytes (256b)** per lane | **5,000×–20,000×** smaller than raw plane; exact integer quadrature (`sin/cos`), `0x8` pivot, exact differential `A − B`. |
| **Tier 3 — Octave-Tiled Atomic Motif** | BitWave (`atomHex + k + W`) | **1–8 bytes + 1 byte octave `k`** | Repunit multiplication $R_w \cdot \frac{2^W-1}{2^w-1}$ generates entire harmonic family across 256 bits from 1–8 bytes! |
| **Tier 4 — Parametric Chime Seed DNA** | Chime (`Slot-0` Preamble) | **~48 bytes** (`R, r, f, φ, λ, κ, σ, ζ, clefM, K, a, N`) | Fits inside ItWave's existing **64-byte (1-second) L2 acoustic preamble**; allows lossless 3D un-collapse & Tier-2 parametric recovery beyond blind Gabor (`FOURIER-SPEC` §6.4). |

---

## 4. Honest Cross-Repo Gap Matrix (Before Proceeding Further)

This table tracks every remaining alignment gap across all **three repositories** so no repo drifts out of sync.

### 4.1 Chime Repo (`Ramanujan Sphere`) — Present Gaps
| Area | Current State | Specific Gap to Close Later |
|---|---|---|
| **3D Floor WT / Eikonal Tank Collapse** | **Closed for Floor WT Z-collapse & ItWave $z = 0$ Slice** (`Scene3D.updateFloorWt` flattens Z by `1 − λ` and hands off via `cos(πμ/2)`; `itwaveSliceGroup` + L2 auto-detect + Plasma-Orb demo + Preset `#15` live). | Explore real-world-calibrated mid-collapse Eikonal Tank feedback (`equatorialProfile` + Conductive Mesh $\eta^\ell$ bands → mid-collapsed curve). |
| **`5 · Mod & Logic` Free-Compute Taps & Exponents** | 8 existing taps, 16 targets (`collapseLambda`, `attractKappa`, `floorZoomLog` present). | Add zero-cost taps (`tap_cosPsi`, `tap_cosPhi`, `tap_sinPhi`, `tap_residual`, `tap_cavitySplit`, `tap_meshEnergy`, `tap_tankEnergy`) and dyadic targets (`sentinelOctave`, `clefRoundM`). |
| **Patch Bay Additive-Synth DNA** | `PARAMS` now exposes `cosPsi, lambda, kappa, sigma, clefM`; formulas have `morlet`, `weierstrass`, `fourierSquare`. | Add closed-form Schroeder/Morlet additive bank functions (`schroederCos`, `schroederSin`, `morletBank`, `morletBankIm`) + `seedDna` descriptor in `exportStpgVec` so the center slice directly authors ItWave-native minimum-crest spectra. |
| **Unmapped Existing Levers** | `stretchMode` (`Off \| Pitch \| Tape \| Jacob.`), `helicalTurbine` (Pollard-ρ), `lockVolume`, `archimedesZNorm`, and `ChimeRack` (`A..H`) work locally in Chime. | Wire `ChimeRack` active slots directly into `buildTriadPacket(..., { laneMode: 'rack', rackLanes })`, include `stretchMode` & `lockVolume` in `seedDna`, and add opt-in `Live Stream` + `Export stpg-vec` actions inside `Σ Seed` / `6 · Floor WT`. |
| **Agent Layer (`js/agent-core.js`, `ECOSYSTEM-MAP.md`)** | 9 pure tools, deterministic deeplinks & manifest (predating Stage 5 & Triad). | Expose a pure `triad_export` tool (`packet \| stpg-vec \| tuning-fork`), regenerate `agent/manifest.json` + examples, and promote BitWave / ItWave honestly in `docs/ECOSYSTEM-MAP.md` once round-trips are verified. |

### 4.2 BitWave Repo (`BitWave`) — Docs & Translation-Layer Sync Items
| Area | Gap / Opportunity to Align in BitWave |
|---|---|
| **`BITWAVE-SEED-CALCULUS.md`** | Document the **Pure Bitwise Octave-Tiling & Stride-$2^k$ Decimation Identity** ($R_W^{(2^k)} = R_w \cdot \frac{2^W-1}{2^w-1}$), the complete 256-bit sine/cosine octave ladder, and the `|raw| < 1e-12 → 0` zero-crossing guard that locks `cos(3π/2)` cleanly onto `0x8` (`FEDA852101258ADE`). |
| **`03 // OPERATE` Multi-Cycle / Octave Step** | Connect `STEP-DOWN` / `FOLD` and wave presets (`sine | cosine | tri | saw | square`) explicitly to octave index $k$ / atomic motif tiling so BitWave users can step up/down harmonically valid octaves in 1 click. |
| **`BroadcastChannel('bitwave-feed')` Receiver** | Accept incoming `chime-triad/1` packets (`type: 'bitwave-chime-out'`) reading `lanes[]`, `cosHex/sinHex`, `dyadic.{clefM, sigma, atomHex}`, and `pFamily.bitShiftK` alongside legacy `{ hex, width }`. |

### 4.3 ItWave Repo (`itWave`) — Docs & Slice-B Sync Items
| Area | Gap / Opportunity to Align in ItWave |
|---|---|
| **`Attract κ` vs. `latticePull` Convention (`SUITE-CAUSALITY.md` §2.1)** | Note explicitly that Chime's `Attract κ` slider pulls BitWave $\to$ continuous Chime (`κ = 1` = continuous curve / exact null), while `latticePull` (`1 − κ` on the wire) pulls continuous amplitudes onto the discrete 4-bit `0x8` nibble grid. Both values are now emitted unambiguously in `chime-triad/1` (`collapse.kappa` + `collapse.latticePull`). |
| **Parallel `lanes[]` Ingestion (`src/agent/triad.mjs` & Slice B)** | Consume `chime-triad/1` `lanes[]` as **simultaneous parallel DAW Tracks** sharing the same `T`-window (instead of flattening sequentially into consecutive time slots), and route `pFamily` (`iqMatrix` / `phiDeg`) as a zero-compute Phase automation lane. |
| **Dyadic Exponents & Tuning Fork (`FOURIER-SPEC.md` §6.3)** | Consume `dyadic.{sigma, zeta, xi, clefM, lcsPeriod, effectiveCycles}` to auto-lock pitch octave, harmonic transposition, and `slotDur`, and accept Chime's `Engine.fourierTuningFork()` (`stpg-vec/1`) as the cross-suite calibration card. |
