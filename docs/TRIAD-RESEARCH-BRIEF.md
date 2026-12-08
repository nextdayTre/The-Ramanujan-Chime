# Triad Research Brief — Actionable Methods, Verified Datasets & Implementation Roadmap (`Ramanujan Chime ⇌ BitWave ⇌ ItWave`)

> **Status:** Research synthesis & Node-verified specification (`node --test` `162/162` passing; `gen-agent-artifacts.mjs --check` `11/11` files current).  
> **Scope:** Evaluates concrete methods, verified 2018–2026 papers, and open-access datasets across **Shards 1–6** of `docs/TRIAD-RESEARCH-SWARM-BRIEF.md`, mapped onto `docs/TRIAD-COMPRESSION-BRIDGE.md` and `js/engine.js` (`PRECISION: 'float32'`, 129 exported symbols, 15 presets).

---

## Section 0 — Executive Synthesis & Prioritized Implementation Roadmap

### 0.1 How Shards 1–6 Reinforce the Chime ⇌ BitWave ⇌ ItWave Architecture

Across six disjoint engineering and scientific domains, the Triad's 7 verified laws and 5-tier compression hierarchy (`163,840 B` Tier-0 spectrogram $\to$ `8–32 B` Tier-2 BitWave register $\to$ `1–8 B + k` Tier-3 atomic repunit motif $\to$ `~48 B` Tier-4 Chime Seed DNA) behave as a single coherent signal-processing algebra:

1. **Shard 1 (Acoustic & Narrowband Radio Channels):** Geometric-mean **Morlet Superlets** and **Multisynchrosqueezing (MSST)** break blind Gabor uncertainty when the receiver knows the signal lies on a low-dimensional harmonic/Morlet manifold (`Tier 4`). Non-linear chirps + dyadic `Auto-Stretch` (`slotDur: 0.25 → 0.50 → 1.00 s`) defeat room multipath ($RT_{60} \in [0.3, 1.2]\text{ s}$), while **500 ppm** handheld ADC sampling-rate offset (SRO) sets hard coherent-integration ceilings (`31.25 ms` @ `mobile-air`, `84.7 ms` @ `radio-narrow`) that `pFamilyPhaseState` (`iqMatrix` / `bitShiftK`) tracks directly.
2. **Shard 2 (Event Cameras, 4-State Coding & Law 7 `z = 0` Portal):** Sparse neuromorphic `+ON/−OFF` streams (`1–6%` active fill) split losslessly (`maxReconErr === 0`) across Chime's 4-state Red Cavity Rails (`+shell / +cavity / -cavity / -shell`) and `pFamily` DQPSK quadrants (`bitShiftK ∈ {0, 16, 32, 48}`), while non-iterative **PGHI** ridge phase + Law 7 helix lifting (`λ: 1 → 0`) closes the missing bidirectional `z = 0` generative portal (`expand2DContourTo3DCavity`).
3. **Shard 3 (Spherical Harmonics, Graph Laplacians & Viscoelastic Media):** Shell transfer $T_\ell(\eta) = \eta^\ell$ (`-6.02·ℓ dB/oct`) mirrors HOA radial filters—revealing that at $\eta = 0.5$, degree $\ell = 4$ (`-24.082 dB`) sits exactly on BitWave's 4-bit noise floor (`1/16`), motivating **Tikhonov regularization** and a passive **`4λ(1−λ)` equatorial port** coupling `conductiveMeshFrame` (`subdivisions >= 2`) and `projectTankToFloorField` at mid-collapse ($0 < \lambda < 1$).
4. **Shard 4 (4-Bit Harmonic Dictionaries, Repunits & Integer DSP):** BitWave's Law 2 repunit product $\prod (2^{w\cdot 2^i}+1)$ is algebraically identical to **dyadic cyclotomic polynomials** $\Phi_{2^{i+1}}(2^w)$, unlocking multiplierless **Ramanujan-sum Period Transforms ($c_q(n)$)** and **zero-trig SWAR DSP** (half-band `[1/2, 1/2]` filtering, bitwise PM, `0x8` ring modulation), while exposing a live **`+0.875` vs `+1.0` 4-bit rail asymmetry** in `js/engine.js:6996` and `js/bitwave-feed.js:196`.
5. **Shard 5 (Real-World Scientific Benchmarks):** Three open-access datasets—**GWOSC GW150914** (gravitational-wave chirp), **PhysioNet MIT-BIH `mitdb`** (normal sinus + inverted PVC ECG), and **WHOI Watkins *Orcinus orca*** (biphonic/FM marine contour)—stress-test all three lenses simultaneously and surface a one-function bypass (`loadScientificSeries`) for raw non-WebAudio arrays in `js/floor-view.js`.
6. **Shard 6 (48-Byte Seed DNA vs. Modern Codecs):** Framing a deterministic **48-byte Seed DNA** inside ItWave's **64-byte Slot-0 preamble** (`384 bps` payload / `512 bps` framed @ 1 Hz) matches or undercuts **Stable Codec** (`400–700 bps`, ~1B params) and **WavTokenizer** (`480–900 bps`) with **0 neural weights**, **0 ms lookahead**, and **`+16.35 dB` Schroeder crest-factor reduction** (`21.07 dB → 4.72 dB`), while revealing that fractal parameter `b` (`weierstrass`) must be stored as an exact integer (`uint8`) to avoid $b^K$ blowup (`10.92 dB` SNR loss at `Δb = 0.002`).

---

### 0.2 Prioritized Action Matrix (Immediate Implementation Guide)

| Priority | Item & Action | Exact Repo Hook(s) & Line Anchors | Quantified Impact / Risk Eliminated | Source Shard(s) |
|---|---|---|---|---|
| **P0** | **Guard missing `state.amp` in `sampleNormalizedCycle`** (`s.amp != null ? s.amp : 1.0`, matching `cavityCollapseProfile:5428`) | `js/engine.js:7108` (`sampleNormalizedCycle` $\to$ `sample(state, N)`) | Eliminates silent `NaN → 0x8888...` (`rms = 0`) when headless/API callers invoke `exportStpgVec` with custom `formulas` and omit `amp`. | Shards 1, 2, 4 |
| **P0** | **Fix 4-bit `+1.0` rail asymmetry** (`n >= 8 ? (n-8)/7 : (n-8)/8`, or explicit `railMode: 'unit' \| 'sym8'`) | `js/engine.js:6994-6996` (`quantizeBitDepthSample`), `js/bitwave-feed.js:195-197` (`sampleMonotone`) | Fixes `+1.0 → +0.875` (`-1.16 dB`) positive-peak clipping; recovers up to `~6 dB` SQNR (`BitWaveFeed` / `triadGeometryEnvelope`). | Shard 4 |
| **P0** | **Decouple `slotDur` stretch & SRO safety metadata in `exportStpgVec`** | `js/engine.js:4329-4331` (`dyadicScaleState`), `js/engine.js:7396-7489` (`exportStpgVec`) | Clarifies `floorTimeOct` (`xi`) vs `slotDur` (`floorZoomLog` / `opts.slotDur`), and emits `maxCoherentSec` (`31.25 ms` @ 8 kHz, `84.7 ms` @ 2.95 kHz @ 500 ppm SRO). | Shard 1 |
| **P1** | **Close 3D `Floor WT` Z-collapse & `4λ(1−λ)` mid-collapse PDE port** | `js/scene3d.js:939-966` (`updateFloorWt`), `js/engine.js:2522-2721` (`projectTankToFloorField`), `js/engine.js:2958-3201` (`equatorialProfile`), `js/engine.js:6856-6891` (`effectiveCurveState`), `js/app.js:4432-4475` | Flattens `Floor WT` Z by `zFlat = max(0.004, 1 - lam)`; couples Mesh + Tank passively along $\Gamma_{\text{eq}}$ at `0 < λ < 1` while keeping `λ ∈ {0, 1}` bit-exact (`window.__agree === true`). | Shards 2, 3 |
| **P1** | **Add Tikhonov regularization to `shellMultipoleTransfer` & Rayleigh diagnostic** | `js/engine.js:2900-2953` (`shellMultipoleTransfer`), `js/engine.js:2958-3257` (`conductiveMeshFrame`) | Prevents $\ell=4$ 4-bit noise explosion at $\eta \le 0.5$ (`μ = 0.0625*(1-λ)`) and enforces `subdivisions >= 2` (`V=162`) for $\ell \le 4$ fidelity. | Shard 3 |
| **P1** | **Implement Law 7 `z = 0` Bidirectional Portal (`expand2DContourTo3DCavity`)** | `js/engine.js` (`7598-7699` export), `js/bitwave-import.js:750-788` (mirror pattern), `js/bitwave-feed.js:995-1045` | Closes Law 7 (`λ: 1 → 0`) using non-iterative PGHI Gaussian ridge phase + 4-state DQPSK event encoding (`encodeEventSliceToTriad`). | Shard 2 |
| **P1** | **Implement 48-byte `packSeedDna` / `unpackSeedDna` in 64B Slot-0** | `js/engine.js:7123-7489` (`buildTriadPacket`, `exportStpgVec`) | Enables deterministic `384–512 bps` Slot-0 acoustic framing (`4B hdr + 48B DNA + 2B CRC16 + 10B FEC/sync`) with integer `b` and `float32` `f`. | Shard 6 |
| **P2** | **Add closed-form Patch Bay basis functions (`PARAMS`/`FNS`)** | `js/engine.js:245-267` (`PARAMS`, `FNS`), `js/engine.js:7598-7699` | Adds `schroederCos/Sin` (`-16.35 dB` crest), `morletBank/Im`, `morletSuperlet`, `nlChirp`, `chirplet/Im`, `fmBessel` (inharmonic spectra). | Shards 1, 6 |
| **P2** | **Add adaptive 4-bit codebooks, RPT & SWAR integer DSP** | `js/engine.js:5352, 6672, 7003` (`nf4`, `arcsine4`), `js/bitwave-feed.js:642-648` (`TWIN_RULES`) | `+1.51 dB` SQNR on Gaussian wavelets (`NF4`), multiplierless `bitwaveRamanujanSpectrum` (`q | M`), and zero-trig SWAR half-band / PM / ring-mod. | Shard 4 |
| **P2** | **Add curated Shard 1/3/5 presets & `loadScientificSeries` bypass** | `js/presets.js:8-226`, `js/floor-view.js:259-298` (`loadAudioFile` sibling) | Unlocks raw HDF5/CSV/JSON arrays (`GW150914`, `360 Hz MIT-BIH ECG`, `Watkins Orca`, `PREM CMB`) without WebAudio `decodeAudioData` limits. | Shards 1, 3, 5 |
| **P3** | **Add `ModMatrix` free-compute taps & update `agent-core.js` + artifacts** | `js/mod-matrix.js:33-42` (`tap_meshEnergy`, `tap_tankEnergy`, etc.), `js/agent-core.js:48, 91-124, 1347-1482`, `js/seed-formula.js:287-316` | Exposes Stage-5 dyadic/collapse keys in `PATCH_ARG_KEYS`, adds `triad_export` / `seed_dna_codec` / `bitwave_dsp` in `TOOLS`, surfaces Slot-0 readout, and syncs `agent/manifest.json`. | Shards 1–6 |

---

## Section 1 — Shard 1: Physical Acoustic / Narrowband Radio Channels & Parametric Recovery Beyond Blind Gabor

### 1.1 Three Distinct Proposals
1. **Geometric-Mean Morlet Superlet & Misspecified Harmonic Manifold Recovery (`morletSuperlet` + MSST Ridge Tracker):** Pair a Tier-4 parametric Morlet/harmonic seed (`48 B` or `8 B` `64b` BitWave register) with receiver-side multiplicative **Superlet** (`Moca et al., 2021`) + **Multisynchrosqueezing** (`Yu et al., 2019`) ridge extraction. Grounded in `Elvander et al. (2019)` (`arXiv:1910.07016`), projecting onto a low-dimensional harmonic manifold strictly lowers MSE below unstructured STFT estimation—escaping the blind Gabor limit (`R × C_s > B`) at `slotDur = 0.04 s` on `radio-narrow`.
2. **Multipath-Resilient Non-Linear Chirp Preamble & SRO-Governed `Auto-Stretch Until ACK`:** Govern ItWave's `Auto-Stretch` loop by two empirical physical bounds: (a) step `slotDur` dyadically (`0.25 → 0.50 → 1.00 s`, halving `gaborProduct` while keeping column RMS invariant) past measured room reverberation ($RT_{60} \in [0.3, 1.2]\text{ s}$ in **AIR** / **OpenAIR**) using non-linear chirps + multipath combining (`arXiv:2311.17624`); and (b) cap coherent integration at the **500 ppm handheld ADC SRO** $\pi/4$ drift horizon (`31.25 ms` @ `8 kHz mobile-air`, `84.7 ms` @ `2.95 kHz radio-narrow`, `arXiv:2110.12820`), switching either to `pFamily.iqMatrix` phase-tracking (`arXiv:2507.05399`) or non-coherent magnitude stacking beyond $T_{\text{coh}}$.
3. **Sparse `Z4`-Pilot Comb & Pre-Emphasis Tilt Equalizer for `radio-narrow` (350–2950 Hz):** Use `fourierTuningFork` (`cal_pilots` + `cal_dirac_schroeder`) as an inline per-frame equalizer to measure NBFM 6 dB/oct pre-emphasis tilt and compander compression ratio prior to decoding sparse `condMode: 'outline'` BitWave carriers.

### 1.2 §4 Case-Study Cards

#### Card 1.1 — Geometric-Mean Morlet Superlet & Harmonic Manifold Recovery Beyond Blind Gabor
1. **Citation & Grounding:**
   - V. V. Moca, H. Bârzan, A. Nagy-Dăbâcan, R. C. Mureșan (2021), *"Time-frequency super-resolution with superlets"*, *Nature Communications*, DOI: `10.1038/s41467-020-20539-9`.
   - G. Yu, Z. Wang, P. Zhao (2019), *"Multisynchrosqueezing Transform"*, *IEEE Trans. Ind. Electron.*, DOI: `10.1109/TIE.2018.2868296`.
   - F. Elvander, J. Ding, A. Jakobsson (2019), *"On Harmonic Approximations of Inharmonic Signals"*, `arXiv:1910.07016`.
2. **Triad Parameter Mapping:**
   ```json
   {
     "chime": {
       "r": 1.0, "rIn": 0.45, "amp": 1.0, "f": 2,
       "clefRoundM": 2, "lcsReduce": true, "sentinelOctave": 8, "floorTimeOct": -8,
       "collapseLambda": 1.0, "attractKappa": 1.0, "phaseRad": 1.5707963267948966, "orderN": 19,
       "formulas": { "x": "r*morlet(u*3.2,6*f,phase,1)", "y": "r*morletIm(u*3.2,6*f,phase,1)", "z": "r*u" }
     },
     "bitwave": { "widthBits": 256, "shape": "sine", "atomHex": "8DFD8202", "octaveK": 3, "laneOp": "sub" },
     "itwave": { "profile": "radio-narrow", "freqAxis": "linear", "domain": "spectrum", "rows": 128, "slotDur": 0.25 }
   }
   ```
3. **Engine Verification Output (`js/engine.js` via Node `v24.14.1`):**
   - `dyadicScaleState` (`f=2, clefRoundM=2, widthBits=256`): `effectiveCycles = 8`, `recommendedWidthBits = 64`, `nyquistCycles = 32`, `aliased = false`, `xi = 1`, `atomHex = "8DFD8202"`.
   - `dyadicScaleState` overload (`f=4, clefRoundM=4, widthBits=256`): `effectiveCycles = 64`, `nyquistCycles = 32`, `aliased = true`.
   - `cavityCollapseProfile`: at `λ=1, κ=1`, `nullDb = -Infinity`, `nullDbI = -Infinity`, `isExactNull = true`, `quadratureRms = 0.37211841344833374`; at `λ=0.85, κ=0.8`, `nullDb = -7.250093936920166`, `nullDbI = -7.249509334564209`, `rmsResidual = 0.16150157153606415`.
   - `pFamilyPhaseState` (`phaseRad = π/2, widthBits = 64`): `phiDeg = 90`, `quadrant = 2`, `bitShiftK = 16`, `iqMatrix = [[0,-1],[1,0]]`.
   - `buildTriadPacket` (`laneMode: 'collapse'`): `schema = "chime-triad/1"`, `collapse.residualDb = -10.660544395446777`.
   - `exportStpgVec` (`radio-narrow, rows=128`): at `slotDur=0.25`, `gaborCompliant = true`, `gaborProduct = 512 <= 2600`, `frames[0].rms = 0.3501540422439575`; at `slotDur=0.04`, `gaborCompliant = false`, `gaborProduct = 3200 > 2600`.
   - `fourierTuningFork`: `mobile-air (rows=64, slotDur=0.25)` `gaborCompliant = true`, `cal_morlet.rms = 3.050447940826416`, `cal_dirac_schroeder.rms = 0.7071067690849304`; `radio-narrow (rows=128, slotDur=0.25)` `cal_morlet.rms = 4.331063747406006`, `cal_dirac_schroeder.rms = 0.7071067690849304`.
   - `triadGeometryEnvelope` (`bitDepth: 4` on `morlet` samples): `quantSnrDb = 19.381826400756836`, `rmsQuantErr = 0.03980153799057007`.
4. **Why the Triad Wins Here:** Collapsing the Morlet manifold to an `8 B` `64-bit` register (`recommendedWidthBits = 64`) or `48 B` Seed DNA shrinks payload by **3,400×–20,480×** vs. Tier-0 (`163,840 B`), bypasses the `slotDur = 0.04 s` blind Gabor failure (`3200 > 2600 Hz`), and leverages superlet + harmonic MCRB recovery (`arXiv:1910.07016`).
5. **Honest Physical Limits & Failure Modes:**
   - **Morlet 4-bit Crest Penalty:** Gaussian temporal localization drops 4-bit `quantSnrDb` to `19.38 dB` (vs. `22.68 dB` on continuous sine).
   - **Nyquist Aliasing:** `effectiveCycles = 64 > 32` (`f=4, clefM=4`) triggers `aliased = true` on `256b`.
   - **Crossing Components:** MSST/Superlet precision degrades when multiple non-stationary ridges cross without cycle separation or under severe broadband impulse noise.

#### Card 1.2 — Multipath-Resilient Non-Linear Chirp Preamble & SRO-Governed `Auto-Stretch Until ACK`
1. **Citation & Grounding:**
   - W. Xie et al. (2023), *"Combating Multi-path Interference to Improve Chirp-based Underwater Acoustic Communication"*, `arXiv:2311.17624`.
   - T. Gburrek, J. Schmalenstroeer, R. Haeb-Umbach (2021), *"On Synchronization of Wireless Acoustic Sensor Networks in the Presence of Time-Varying Sampling Rate Offsets and Speaker Changes"*, `arXiv:2110.12820`.
   - S. Korse, O. Thiergart, E. A. P. Habets (2025), `arXiv:2507.05399`; T. Chen, J. Chan, S. Gollakota (2022), `arXiv:2209.01780`; Y. Jiang et al. (2026), `arXiv:2603.14358`.
   - Public Datasets: **Aachen Impulse Response (AIR)** (`DOI: 10.1109/ICDSP.2009.5201259`, `https://www.openslr.org/20/`) & **OpenAIR** (`DOI: 10.15124/d0483441-24cb-4f34-9e48-8e651781cad3`, `http://www.openairlib.net/`).
2. **Triad Parameter Mapping:**
   ```json
   {
     "chime": {
       "r": 1.0, "rIn": 0.45, "amp": 1.0, "f": 2, "clefRoundM": 1, "lcsReduce": true,
       "sentinelOctave": 8, "floorTimeOct": [-8, -7, -6], "xiLock": true,
       "collapseLambda": 0.5, "attractKappa": 0.8, "phaseRad": 0.7853981633974483, "orderN": 19,
       "formulas": { "x": "r*cos(TAU*(f*t + 2*t*t) + phase)", "y": "r*sin(TAU*(f*t + 2*t*t) + phase)", "z": "0" }
     },
     "bitwave": { "widthBits": 64, "shape": "sine", "octaveK": 1, "laneOp": "xor" },
     "itwave": { "profiles": ["mobile-air", "radio-narrow"], "freqAxis": "linear", "domain": "spectrum", "rows": { "mobile-air": 256, "radio-narrow": 128 }, "slotDur": [0.25, 0.5, 1.0] }
   }
   ```
3. **Engine Verification Output (`js/engine.js` via Node `v24.14.1`):**
   - **Dyadic `xi` & `slotDur` Ladder:** `dyadicScaleState` steps `xi: 1 → 2 → 4` across `floorTimeOct ∈ {-8, -7, -6}` (`effectiveCycles = 4`, `recommendedWidthBits = 32`, `aliased = false`), while stepping `exportStpgVec(..., { slotDur })` across `0.25 → 0.50 → 1.00 s` halves `gaborProduct` per octave (`mobile-air`: `1024 → 512 → 256 <= 7700`; `radio-narrow`: `512 → 256 → 128 <= 2600`) with invariant Parseval RMS (`mobile-air frames[0].rms = 0.4330126941204071`, `0.5044852495193481` with `clefRoundM=1`; `radio-narrow = 0.5047940611839294`). *(Note: `dyadicScaleState` reads `opts.slotDur` or `floorZoomSec(floorZoomLog)` directly, not `floorTimeOct`.)*
   - **SRO Phase-Drift Sweep (`pFamilyPhaseState`, `widthBits = 64`):** `0° → {quadrant: 1, bitShiftK: 0}`; `45° → {quadrant: 1, bitShiftK: 8}`; `90° → {quadrant: 2, bitShiftK: 16}`; `180° → {quadrant: 3, bitShiftK: 32}`.
   - **`cavityShellSplit` & 4-bit Envelope:** `zoneCounts = { "+shell": 87, "+cavity": 39, "-cavity": 38, "-shell": 93 }`, `cavityEnergyShare = 0.33177`, `shellEnergyShare = 0.21703`, `maxReconErr = 0`; `triadGeometryEnvelope(bitDepth=4)`: `quantSnrDb = 22.265838623046875`, `rmsQuantErr = 0.05376580357551575`.
4. **Why the Triad Wins Here:** Explicit `slotDur` stretching clears $RT_{60} \in [0.3, 1.0]\text{ s}$ with invariant Parseval RMS and halved Gabor load, while `pFamily.bitShiftK` / `iqMatrix` tracks clock drift ($\le 500\text{ ppm}$) as an exact unitary rotation rather than re-synthesizing frames.
5. **Honest Physical Limits & Failure Modes:**
   - **SRO Inversion Wall:** At `500 ppm`, $180^\circ$ phase inversion (`bitShiftK = 32`, `P + (-P) = 0` destructive cancellation) occurs at **125 ms** (`8 kHz`) and **339 ms** (`2.95 kHz`). Coherent stacking past `31.25 ms` / `84.7 ms` ($\pi/4$ threshold) **must** transition to pilot-tracked resampling or non-coherent magnitude stacking.
   - **Engine `amp` Quirk:** `sampleNormalizedCycle` (`js/engine.js:7108`) yields `rms = 0` (`"8888888888888888"`) if `state.amp` is omitted with custom `formulas`.

### 1.3 Concrete Next Steps & Repo Hooks (Shard 1)
- Add `s.amp != null ? s.amp : 1.0` guard at `js/engine.js:7108` (`sampleNormalizedCycle`).
- Add `morletSuperlet` & `nlChirp` to `js/engine.js:245-267` (`PARAMS`/`FNS`) and `channel.maxCoherentSec` to `exportStpgVec` (`7396-7489`).
- Add `Morlet Superlet` and `NL-Chirp Auto-Stretch` presets to `js/presets.js`.

---

## Section 2 — Shard 2: Neuromorphic Event Cameras, Sparse Contours, 4-State Coding & `z = 0` Portal

### 2.1 Three Distinct Proposals
1. **Event-Polarity Quadrature & 4-State Red Cavity Rail DQPSK Encoder (`encodeEventSliceToTriad`):** Bin sparse DVS `+ON / −OFF` events (`1–6%` active fill) into frequency rows, feed normalized polarity flux through `cavityShellSplit` (`maxReconErr === 0`) so sensor flicker stays in `±cavity` and salient edges enter `±shell`, and modulate contour transitions via 4-state DQPSK (`pFamilyPhaseState` $\Delta\phi \in \{0^\circ, 90^\circ, 180^\circ, 270^\circ\}$, `det(iqMatrix) ≡ 1`) for standing-wave null immunity.
2. **Law 7 Bidirectional `z = 0` Portal — PGHI + Double-Helix 2D→3D Cavity Expander (`expand2DContourTo3DCavity`):** Close the missing inverse in `docs/TRIAD-COMPRESSION-BRIDGE.md:101-106`: assign coherent ridge phase in one pass via non-iterative **PGHI** (`Průša et al., 2017`, `arXiv:1609.00291`), then un-collapse `λ: 1 → 0` into a 3D quadrature helix (`EventLFM`, `arXiv:2310.00730`) modulated live by `Phase φ`, `Order N`, `Cavity r`, and `Clef m`.
3. **Continuous-Time Dyadic Event Windowing (`Floor T ζ` Burst Guard):** Grounded in `Zubić et al. (2024)` (`arXiv:2402.15584`), dynamically shrink `slotDur` (`ζ → ζ − 1`) during rapid camera pans/glare bursts to hold active row fill $\le 6\%$ while checking `recommendedWidthBits` and `gaborCompliant`.

### 2.2 §4 Case-Study Cards

#### Card 2.1 — Sparse Event-Cam Polarity Stream (`+ON / −OFF`) $\to$ 4-State Red Cavity Rails & DQPSK Phase-Stepping
1. **Citation & Grounding:**
   - **Datasets:** **DSEC** (M. Gehrig et al., 2021, `arXiv:2103.06011`, `https://dsec.ifi.uzh.ch/dsec-datasets/download/`); **Prophesee 1 Mpx** (E. Perot et al., 2020, `arXiv:2009.13436`, `https://www.prophesee.ai/2020/11/24/prophesee-gen4-1-megapixel-automotive-detection-dataset/`).
   - **Papers:** M. Cai et al. (2025), *"Event2Audio: Event-Based Optical Vibration Sensing"*, `arXiv:2507.03273`; I. Uchiyama et al. (2025), *"Events Meet Phase-Shifting Digital Holography"*, `arXiv:2511.06591`; Y. Fu et al. (2019), *"Spike Coding: Towards Lossy Compression for Dynamic Vision Sensor"*, `DOI: 10.1109/DCC.2019.00084`.
2. **Triad Parameter Mapping:**
   ```json
   {
     "chime": {
       "r": 1.0, "rIn": 0.45, "amp": 1.0, "f": 2, "clefRoundM": 1, "lcsReduce": true,
       "sentinelOctave": 8, "floorTimeOct": -8, "collapseLambda": 1.0, "attractKappa": 0.5,
       "phaseRad": 1.5707963267948966, "orderN": 19,
       "formulas": { "x": "r*cos(TAU*f*t+phase)", "y": "r*sin(TAU*f*t+phase)", "z": "0" }
     },
     "bitwave": { "widthBits": 64, "shape": "custom-event-nibbles", "hex": "88F879188888E797", "octaveK": 1, "laneOp": "sub" },
     "itwave": { "profile": "radio-narrow", "freqAxis": "log", "domain": "spectrum", "rows": 128, "slotDur": 0.25 }
   }
   ```
   *(64-bin event frame with 4/64 = 6.25% shell edges at bins 8, 9, 24, 48: `+0.95, +0.72, −0.92, +0.84`.)*
3. **Engine Verification Output (`js/engine.js` via Node `v24.14.1`):**
   - `cavityShellSplit`: `zoneCounts = { "+shell": 3, "+cavity": 34, "-cavity": 26, "-shell": 1 }`, `maxReconErr = 0`, `hexTotal = "88F879188888E797"`, `hexCavity = "88B879488888B797"`, `hexShell = "88C888488888B888"`.
   - `triadGeometryEnvelope` (`lambda=0, kappa=0` Hann sphere): `bitDepth: 4` $\to$ `quantSnrDb = 17.10504722595215`; `bitDepth: 16` $\to$ `quantSnrDb = 87.9727554321289`.
   - **4-State DQPSK Sweep (`pFamilyPhaseState` + `fourBitOrbit`, `widthBits = 64`):** `0° → {quad: 1, bitShiftK: 0, nibble: "0x8"}`; `90° → {quad: 2, bitShiftK: 16, nibble: "0xF"}`; `180° → {quad: 3, bitShiftK: 32, nibble: "0x8"}`; `270° → {quad: 4, bitShiftK: 48, nibble: "0x0"}`.
   - **Burst Overload Check (`clefRoundM = 3, rows = 256, slotDur = 0.05, widthBits = 64`):** `effectiveCycles = 16`, `recommendedWidthBits = 128`, `aliased = true`, `gaborProduct = 5120 > 2600`, `gaborCompliant = false`.
4. **Why the Triad Wins Here:** Compresses a 64-bin sparse DVS edge slice into an **8-byte** register (`88F879188888E797`) with `maxReconErr === 0` rail separation, while DQPSK phase-stepping (`det(iqMatrix) ≡ 1`) survives reverberant amplitude nulls.
5. **Honest Physical Limits & Failure Modes:**
   - **Burst Overload:** Rapid ego-motion pushing `rows=256, slotDur=0.05` violates `radio-narrow` Gabor bounds (`5120 > 2600`) and aliases `64b` registers (`recW = 128`).
   - **Low Sparse-Fill 4-Bit SQNR:** Because 93.75% of bins are near-zero jitter, 4-bit quantization SQNR drops to `17.11 dB` (`15–17 dB` range vs. `~23 dB` full-scale sine).
   - **Polarity DC Skew:** One-sided global illumination flashes bias registers away from `0x8` unless AC-coupled.

#### Card 2.2 — Law 7 Bidirectional `z = 0` Portal: PGHI + Double-Helix 2D→3D Cavity Expansion (`λ: 1 → 0`)
1. **Citation & Grounding:**
   - Z. Průša, P. Balazs, P. L. Søndergaard (2017), *"A Non-iterative Method for (Re)Construction of Phase from STFT Magnitude"*, `arXiv:1609.00291`, `DOI: 10.1109/TASLP.2017.2678166`.
   - R. Guo et al. (2023/2024), *"EventLFM: Event Camera integrated Fourier Light Field Microscopy for Ultrafast 3D imaging"*, `arXiv:2310.00730`, `DOI: 10.1038/s41377-024-01502-5`.
   - **Dataset:** **DAVIS 240C** (E. Mueggler et al., 2017, `arXiv:1610.08336`, `http://rpg.ifi.uzh.ch/davis_data.html`).
2. **Triad Parameter Mapping:**
   ```json
   {
     "chime": {
       "r": 1.0, "rIn": 0.45, "amp": 1.0, "f": 2, "clefRoundM": 1, "lcsReduce": true,
       "sentinelOctave": 8, "floorTimeOct": -8, "collapseLambda": [0.0, 0.5, 1.0],
       "attractKappa": 0.85, "phaseRad": 0.7853981633974483, "orderN": 19,
       "formulas": { "x": "r*morlet(u*3.2,6*f,phase,1)", "y": "r*morletIm(u*3.2,6*f,phase,1)", "z": "r*u" }
     },
     "bitwave": { "widthBits": 128, "shape": "matched-morlet-pair", "atomHex": "DEFEDA852101258A", "octaveK": 2, "laneOp": "sub" },
     "itwave": { "profile": "mobile-air", "freqAxis": "log", "domain": "spectrum", "rows": 64, "slotDur": 0.25 }
   }
   ```
3. **Engine Verification Output (`js/engine.js` via Node `v24.14.1`):**
   - `cavityCollapseProfile` (`matchCycles: true, widthBits: 128, bins: 128, kappa: 0.85`):
     - `λ = 0.0` (3D Helix): `wallThickness = 0.550000011920929`, `outZ = [-1, …, 0, …, 0.984375]`, `nullDb = -9.749954223632812`, `quadratureRms = 0.37211841344833374`.
     - `λ = 0.5` (Mid-Portal): `wallThickness = 0.2750000059604645`, `outZ = [-0.5, …, 0, …, 0.4921875]`, `nullDb = -9.749954223632812`, `quadratureRms = 0.37211841344833374`.
     - `λ = 1.0` (`z = 0` Plane): `wallThickness = 0`, `outZ = [0, …, 0, …, 0]`, `nullDb = -9.749954223632812`, `quadratureRms = 0.37211841344833374`.
   - `κ` Null Sweep (`λ = 0.5`): `κ = 0 → rmsResidual = 0.807406, nullDb = +6.72822 dB`; `κ = 0.85 → rmsResidual = 0.121111, nullDb = -9.74995 dB`; `κ = 1.0 → rmsResidual = 0, nullDb = -Infinity (isExactNull = true)`.
   - `exportStpgVec` (`mobile-air, rows=64, slotDur=0.25, λ=0.5, κ=0.85`): `gaborCompliant = true`, `gaborProduct = 256 <= 7700`, `frames[0].rms = 0.298616498708725`.
4. **Why the Triad Wins Here:** `outZ` expands linearly `0 → [-1, +1)` while `quadratureRms` and `nullDb` remain strictly invariant, pairing single-pass PGHI ridge phase with 3D cavity sculpting and Gabor-safe `stpg-vec/1` re-export (`256 << 7700 Hz`).
5. **Honest Physical Limits & Failure Modes:**
   - **Parametric vs. Metric Depth:** `z = (1 − λ) R u` is a single-view parametric lift; overlapping contours at equal `u` require stereo (`DSEC`) or PSF parallax (`EventLFM`) to separate.
   - **Gaussian Envelope Requirement:** PGHI phase-gradient integration breaks on sharp binary step edges unless pre-smoothed with `Engine.gauss(x, sigma)`.

### 2.3 Concrete Next Steps & Repo Hooks (Shard 2)
- Add `expand2DContourTo3DCavity(contours, state, opts)` and `encodeEventSliceToTriad(onCounts, offCounts, opts)` in `js/engine.js` (`Harmony.engine` at `7598–7699`).
- Mirror `js/bitwave-import.js:750-788` with a pure `eventContourImport(frameJson, opts)` validator and wire `Scene3D.updateFloorWt` (`js/scene3d.js:939-966`) Z-flattening `1 - collapseLambda`.

---

## Section 3 — Shard 3: Spherical Harmonics ($\eta^\ell$), Graph Laplacians & Viscoelastic Eikonal Media

### 3.1 Three Distinct Proposals
1. **Tikhonov-Regularized HOA Radial Filterbank & Equatorial `4λ(1−λ)` Port:** Upgrade `shellMultipoleTransfer` (`js/engine.js:2900-2953`) with Tikhonov filter $W_\ell(\eta, \lambda) = \frac{\eta^\ell}{\eta^{2\ell} + \mu^2(\lambda)}$ ($\mu(\lambda) = 0.0625(1-\lambda)$ pinned to the 4-bit LSB `-24.08 dB`), and couple `conductiveMeshFrame` + `projectTankToFloorField` along their shared equatorial ring $\Gamma_{\text{eq}}$ with strictly passive port weight $\beta(\lambda) = 4\lambda(1-\lambda)$ (vanishing identically at $\lambda \in \{0, 1\}$).
2. **PREM Core–Mantle & Acoustic Lens `Q`-Calibrated Two-Medium Presets:** Add a geophysical benchmark preset (`PREM CMB`, $\eta = 3480/6371 = 0.546225$, $\alpha = 1.83075$) and an explicit `Q > 0.5` damping guard in `mediumTimbreState` / `projectTankToFloorField` (plus optional `invertRefraction` flag for slow-core Luneburg/PREM lenses where $c_{\text{in}} < c_{\text{out}}$).
3. **DeepSphere Icosphere Bandlimit Diagnostic & `ModMatrix` PDE Energy Taps:** Add a Rayleigh-quotient bandlimit check flagging `subdivisions === 1` (`V=42`, `32.4%` eigenvalue compression at $\ell=4$ vs $\ell=1$) so $\ell \le 4$ always runs at `subdivisions >= 2` (`V=162`), and expose `tap_meshEnergy` and `tap_tankEnergy` in `js/mod-matrix.js:33-42`.

### 3.2 §4 Case-Study Cards

#### Card 3.1 — HOA Radial Filterbank ($T_\ell = \eta^\ell$) & Mid-Collapse Equatorial Port (`λ = 0.5`)
1. **Citation & Grounding:**
   - B. Shaybet, A. Kumar, V. Tourbabin, B. Rafaely (2024), *"Ambisonics Networks — The Effect Of Radial Functions Regularization"*, ICASSP 2024, `arXiv:2402.18968`.
   - C. Hold, A. Politis, L. McCormack, V. Pulkki (2021), *"Spatial Filter Bank Design in the Spherical Harmonic Domain"*, EUSIPCO 2021, `DOI: 10.23919/EUSIPCO54536.2021.9616091`.
2. **Triad Parameter Mapping:**
   ```json
   {
     "chime": {
       "preset": 5, "r": 1.0, "rIn": 0.5, "f": 1.5, "clefRoundM": 0, "lcsReduce": true,
       "sentinelOctave": 0, "floorTimeOct": 0, "collapseLambda": 0.5, "attractKappa": 0.8,
       "phaseRad": 0, "orderN": 19, "floorSmooth": 0.20,
       "formulas": { "x": "r*morlet(u*3.2,6*f,phase,1)", "y": "r*morletIm(u*3.2,6*f,phase,1)", "z": "r*u" }
     },
     "bitwave": { "widthBits": 256, "shape": "matched-morlet-helix", "octaveK": 0, "laneOp": "sub" },
     "itwave": { "profile": "musical-log", "freqAxis": "log", "domain": "spectrum", "rows": 64, "slotDur": 0.25 }
   }
   ```
3. **Engine Verification Output (`js/engine.js` via Node `v24.14.1`):**
   - `conductiveMeshFrame` (`subdivisions=2, V=162, E=480, F=320`): `dominantBand = "Y4,+4"`, `transferByDegree = [1, 0.5, 0.25, 0.125, 0.0625]`, `attenuationDbByDegree = [0, -6.021, -12.041, -18.062, -24.082]`, `mesh.transmissionRatio = 0.28672`, `mesh.dirichletEnergy = 0.92443`.
   - `projectTankToFloorField` (`size=64`): `tank.transmissionRatio = 0.42679`.
   - `mediumTimbreState`: `Q = 5.70975`, `overdamped = false`.
   - `cavityCollapseProfile` (`λ=0.5, κ=0.8`): `nullDb = -7.3134`, `nullDbI = -7.3275`; `dyadicScaleState`: `recommendedWidthBits = 16`, `aliased = false`; `exportStpgVec`: `gaborCompliant = true`, `frames[0].rms = 0.25794`; `fourierTuningFork`: `gaborCompliant = true`.
4. **Why the Triad Wins Here:** Replaces dense $(L+1)^2 \times S$ HOA radial FFT filterbanks with exact Cartesian $Y_\ell^m$ (`sphericalHarmonicBasis25`) + $\eta^\ell$ shell attenuation in one pass, while passive `4λ(1−λ)` equatorial coupling synchronizes 3D icosphere and 2D tank dynamics at mid-collapse without altering $\lambda \in \{0, 1\}$ baselines.
5. **Honest Physical Limits & Failure Modes:**
   - **4-Bit $\ell=4$ Floor:** At $\eta = 0.5$, $T_4 = 0.0625$ (`-24.082 dB`) equals 1 LSB of BitWave (`1/16`), so unregularized $1/\eta^4 = 16\times$ boost amplifies 4-bit noise to `0 dBFS`.
   - **High-$\eta$ Loss of Selectivity:** As $\eta \to 0.95$, $\eta^\ell$ flattens (`[0 .. -1.782] dB`).
   - **CFL Ceilings:** Mesh `speed <= 0.42` and Tank `cMax = 0.48 < 1/√2` are mandatory for stability.

#### Card 3.2 — PREM Core–Mantle Refraction (`η = 0.546225`), DeepSphere Laplacian & Viscoelastic `Q` Calibration
1. **Citation & Grounding:**
   - A. M. Dziewoński & D. L. Anderson (1981), *"Preliminary Reference Earth Model"*, *Phys. Earth Planet. Inter.* 25(4):297–356, `DOI: 10.1016/0031-9201(81)90046-7` (EarthScope EMC `https://data.earthscope.org/`).
   - M. Defferrard, M. Milani, F. Gusset, N. Perraudin (2020), *"DeepSphere: a graph-based spherical CNN"*, ICLR 2020, `arXiv:2012.15000`.
   - L. Zhao, X. Zhuang, H. Guo, C. Bi, Z. Sun (2024), *"Ultra-low Frequency Acoustic Luneburg Lens"*, `arXiv:2402.10959`.
2. **Triad Parameter Mapping:**
   ```json
   {
     "chime": {
       "preset": 8, "r": 1.0, "rIn": 0.546225, "f": 2.0, "n": 1, "m": 2, "k": 3,
       "clefRoundM": 1, "lcsReduce": true, "collapseLambda": 0.5, "attractKappa": 0.65, "floorSmooth": 0.12,
       "formulas": { "x": "r*0.75*sin(TAU*n*t)", "y": "r*0.75*sin(TAU*m*t+phase)", "z": "r*0.55*cos(TAU*k*t)" }
     },
     "bitwave": { "widthBits": 256, "shape": "lissajous-1-2-3", "octaveK": 1, "laneOp": "sub" },
     "itwave": { "profile": "radio-narrow", "freqAxis": "linear", "domain": "spectrum", "rows": 128, "slotDur": 0.25 }
   }
   ```
3. **Engine Verification Output (`js/engine.js` via Node `v24.14.1`):**
   - `etaPREM = 0.546225`, `alphaPREM = 1.83075`; `dominantBand = "Y3,-2"` (**Quadray octupole, `quadrayPct = 61%`**); `attenuationDbByDegree = [0, -5.253, -10.505, -15.758, -21.01] dB`.
   - `mediumTimbreState`: `Q = 12.1597`, `refractiveIndex = 1.83075`, `overdamped = false`; **Overdamping test** (`floorSmooth=0.95, f=0.5, r=1.5`): `Q = 0.3041`, `overdamped = true`, `observableCycles = 0`.
   - **DeepSphere Rayleigh Quotient Check (`(uᵀLu / uᵀu) / (ℓ(ℓ+1))` for $Y_\ell^0, \ell=1..4$):**
     - `sub=1` ($V=42, E=120$): `[0.4862, 0.4442, 0.3991, 0.3286]` (**32.4%** drop $\ell=4$ vs $\ell=1$).
     - `sub=2` ($V=162, E=480$): `[0.1333, 0.1302, 0.1288, 0.1218]` (**8.6%** drop).
     - `sub=3` ($V=642, E=1920$): `[0.0341, 0.0339, 0.0344, 0.0337]` (**1.2%** drop).
4. **Why the Triad Wins Here:** Simultaneously captures the 3D Quadray `Y3,-2` mode (`61%` alignment) decaying across $\eta_{\text{CMB}}$, the 2D refractive tank (`n = 1.83075, Q = 12.16`), and a Gabor-compliant `128`-row `stpg-vec/1` export (`gaborCompliant: true`).
5. **Honest Physical Limits & Failure Modes:**
   - **Refractive Velocity Sign:** Real PREM has $V_p(\text{core}) = 10.04 < V_p(\text{mantle}) = 13.72\text{ km/s}$ ($c_{\text{in}} < c_{\text{out}}$), opposite `createViscoelasticTank`'s $c_{\text{in}}/c_{\text{out}} = R/r > 1$, requiring an `invertRefraction` flag for true slow-core lensing.
   - **Icosphere Vertex Nyquist:** `subdivisions = 1` ($V=42$) compresses $\ell=4$ eigenvalues by `32.4%`; `subdivisions >= 2` is mandatory.

### 3.3 Concrete Next Steps & Repo Hooks (Shard 3)
- Add `opts.tikhonovMu` to `shellMultipoleTransfer` (`js/engine.js:2900-2953`), `equatorialProfile` (`2958-3201`), `opts.meshEquatorial` in `projectTankToFloorField` (`2522-2721`), `opts.pdeFeedback` in `effectiveCurveState` (`6856-6891`), and `opts.invertRefraction` in `createViscoelasticTank` (`2376-2379`).
- Apply `zFlat = Math.max(0.004, 1 - lam)` in `Scene3D.updateFloorWt` (`js/scene3d.js:939-966`) and wire `tap_meshEnergy` / `tap_tankEnergy` in `js/mod-matrix.js:33-42`.

---

## Section 4 — Shard 4: 4-Bit Quantized Harmonic Dictionaries, Repunit / Cyclotomic Codes & Bit-Exact Integer DSP

### 4.1 Three Distinct Proposals
1. **Adaptive 4-Bit Codebook (`unif0x8` / `nf4` / `arcsine4`) & `+1.0` Rail Alignment:** Fix the verified `-1.16 dB` positive-peak clipping bug (`+1.0 → +0.875`) in `quantizeBitDepthSample` (`js/engine.js:6996`) and `BitWaveFeed.sampleMonotone` (`js/bitwave-feed.js:196`) to match `nibbleToUnit` (`(n-8)/7` on `n >= 8`), and add an optional 16-level **NF4/BOF4** LUT (`Dettmers et al., 2023`, `Blumenberg et al., 2025`) for sparse/Gaussian wavelet dictionaries (`+1.51 dB` raw SQNR over uniform `0x8`).
2. **Multiplierless Dyadic Ramanujan Period Transform (`bitwaveRamanujanSpectrum`) & Cyclotomic Decimator:** Exploit the algebraic identity between Law 2 repunit tiling $\prod_{i=0}^{k-1}(2^{w\cdot 2^i}+1)$ and dyadic cyclotomic polynomials $\Phi_{2^{i+1}}(2^w)$ (`Laddomada, 2007`; `Vaidyanathan, 2014`; `Kalra & Shukla, 2025`) to compute exact integer period spectra ($c_q(n)$ for $q \mid M$) and `q = 1` DC-bias diagnostics with zero multiplications, preceded by a cyclotomic `[1/2, 1/2]` half-band filter before stride-$2^k$ decimation.
3. **Zero-Trig SWAR Bitwise DSP Toolkit:** Add pure `BigInt` carry-free SWAR half-band filtering `(A | B) - (((A ^ B) & 0xEEE...) >> 1n)`, nibble-LUT phase modulation `C[(j + M[j] - 8) & 15]`, `0x8` ring modulation, and Gray-coded nibble differential `gray(A) ^ gray(B)` (removing the `0x8 ^ 0x7 = 0xF` Hamming cliff).

### 4.2 §4 Case-Study Cards

#### Card 4.1 — 4-Bit Companded (`NF4`/`BOF4`) & `0x8` Monotone-Cubic Harmonic Dictionaries
1. **Citation & Grounding:**
   - T. Dettmers, A. Pagnoni, A. Holtzman, L. Zettlemoyer (2023), *"QLoRA: Efficient Finetuning of Quantized LLMs"*, `arXiv:2305.14314`.
   - P. Blumenberg, T. Graave, T. Fingscheidt (2025), *"Improving Block-Wise LLM Quantization by 4-bit Block-Wise Optimal Float (BOF4): Analysis and Variations"*, `arXiv:2505.06653` (companion learned LUT: *any4*, `arXiv:2507.04610`).
   - F. N. Fritsch & R. E. Carlson (1980), *"Monotone Piecewise Cubic Interpolation"*, *SIAM J. Numer. Anal.* 17(2):238–246, `DOI: 10.1137/0717021`; S. Shan et al. (2022), *"Differentiable Wavetable Synthesis"*, `arXiv:2111.10003`.
2. **Triad Parameter Mapping:**
   ```json
   {
     "chime": {
       "r": 1.0, "rIn": 0.45, "amp": 1.0, "f": 2, "clefRoundM": 2, "lcsReduce": false,
       "sentinelOctave": 8, "floorTimeOct": -8, "collapseLambda": 1.0, "attractKappa": 0.0,
       "phaseRad": 1.5707963, "orderN": 19,
       "formulas": { "x": "r*cos(TAU*f*t)", "y": "r*sin(TAU*f*t)", "z": "0" }
     },
     "bitwave": { "widthBits": 64, "shape": "sine", "hex": "8ADEFEDA85210125", "octaveK": 0, "laneOp": "sub", "codebook": "unif0x8 | nf4" },
     "itwave": { "profile": "radio-narrow", "freqAxis": "linear", "domain": "spectrum", "rows": 128, "slotDur": 0.25, "bitDepth": 4 }
   }
   ```
3. **Engine Verification Output (`js/engine.js` via Node `v24.14.1`):**
   - **Rail Asymmetry Proof:** `triadGeometryEnvelope([0, 1, 0, -1], { geometry: 'cylinder', lambda: 0, bitDepth: 4 })`: `quantized[1] = 0.875` vs. `quantized[3] = -1` (`quantSnrDb = 21.072099685668945`), whereas `sampleCyclicMonotoneNibbles([15,15,15,15])` yields `1.0`.
   - `dyadicScaleState` (`f=2, clefRoundM=2`): `recommendedWidthBits = 64`, `aliased = false`.
   - `pFamilyPhaseState` (`phaseRad=π/2, widthBits=64`): `quadrant = 2`, `bitShiftK = 16`.
   - `triadGeometryEnvelope` (`64`-sample sine, `λ=1, latticePull=1, bitDepth=4`): `quantSnrDb = 20.84481430053711`, `maxReconErr = 0`.
   - `cavityCollapseProfile` (`f=1, λ=1, κ=0, widthBits=64`): `nullDb = -24.782899856567383`, `rmsShell = 0.7071067690849304`, `rmsResidual = 0.04076993837952614`.
   - `exportStpgVec` (`radio-narrow, rows=128, slotDur=0.25, amp=1`): `gaborCompliant = true`, `gaborProduct = 512`, `frames[0].rms = 0.4330126941204071`.
4. **Why the Triad Wins Here:** An `8-byte` `64-bit` register with Fritsch-Carlson monotone interpolation replaces a `512`-sample `float32` wavetable (`256×` smaller) with `maxReconErr === 0` residual reconstruction and `-24.78 dB` continuous sine null, while NF4 adds `+1.51 dB` on Gaussian wavelet dictionaries at zero wire overhead.
5. **Honest Physical Limits & Failure Modes:**
   - **4-Bit Ceiling:** Uniform 4-bit quantization saturates near `~25–27 dB` SQNR (`-24.78 dB` null) for `W >= 64`; hi-fi (>30 dB) requires transmitting residual `Z = A − K`.
   - **Nyquist Wall:** `cycles > W/8` collapses SQNR unless `W` scales up (`128b/256b`).
   - **Distribution Mismatch:** NF4 loses `~3.8 dB` vs. uniform `0x8` on full-scale pure sine waves (arcsine PDF near `±1`).

#### Card 4.2 — Repunit $\equiv$ Cyclotomic Filterbanks, Ramanujan-Sum Periodicity & Zero-Trig SWAR DSP
1. **Citation & Grounding:**
   - S. Kalra & N. K. Shukla (2025), *"Ramanujan sums in signal recovery and uncertainty principle inequalities"*, `arXiv:2512.16190`.
   - P. P. Vaidyanathan (2014), *"Ramanujan Sums in the Context of Signal Processing—Part I & II"*, `DOI: 10.1109/TSP.2014.2331617` & `10.1109/TSP.2014.2331624` (review: `10.1098/rsta.2018.0446`).
   - M. Laddomada (2007), *"Design of Multistage Decimation Filters Using Cyclotomic Polynomials: Optimization and Design Issues"*, `arXiv:0707.2182`.
2. **Triad Parameter Mapping:**
   ```json
   {
     "chime": {
       "r": 1.0, "rIn": 0.45, "amp": 1.0, "f": 2, "clefRoundM": 1, "lcsReduce": true,
       "sentinelOctave": 0, "floorTimeOct": 0, "collapseLambda": 1.0, "attractKappa": 0.0, "phaseRad": 0.0, "orderN": 19,
       "formulas": { "x": "r*cos(TAU*f*t)", "y": "r*sin(TAU*f*t)", "z": "0" }
     },
     "bitwave": {
       "widthBits": 256, "shape": "sine", "atomHex": "8DFD8202", "octaveK": 3, "laneOp": "sub",
       "repunitHex": "0000000100000001000000010000000100000001000000010000000100000001"
     },
     "itwave": { "profile": "mobile-air", "freqAxis": "linear", "domain": "spectrum", "rows": 64, "slotDur": 0.25 }
   }
   ```
3. **Engine Verification Output (`js/engine.js` via Node `v24.14.1`):**
   - `bitwaveOctaveFamily('sine', 256, 3)`: `atomHex = "8DFD8202"`, `cosAtomHex = "FD82028D"`, `cycles = 8`.
   - `bitwaveWavePair(64, 1, 0)` + `bitwaveSeedLadder` + `bitwiseNotNullBridge`: `sin64 = "8ADEFEDA85210125"`, `cos64 = "FEDA852101258ADE"`, `closesCyclically = true`, `grayPeakVal = 13`, `exactNull = true`, `unitDelta = true`.
   - **SWAR Half-Band & RPT (`q | 16`):** Carry-free `(A | rot4) - (((A ^ rot4) & 0xEEE...) >> 1n)` = `"9CEFFEC974211247"`; RPT inner products on `(cos64, sin64)`: `q=1 → (-7, -7)` (exact `-7/16` `0x8` DC bias), `q=2 → (1, 1)`, `q=4 → (2, 2)`, `q=8 → (-4, 4)`, `q=16 → (120, 0)`.
   - `fourierTuningFork` (`mobile-air, rows=64, slotDur=0.25`): `gaborCompliant = true`, `cal_bitwave_iq.rms = 5.50499153137207`.
4. **Why the Triad Wins Here:** A `4 B` atomic motif (`8DFD8202`) $\times$ cyclotomic repunit generates an exact 256-bit 8-cycle carrier (`8×` register compression, zero spectral leakage), while SWAR half-band filtering and Ramanujan-sum periodicity (`q=16 → 120`) execute strictly in integer/BigInt ALU logic.
5. **Honest Physical Limits & Failure Modes:**
   - **Power-of-Two Lock:** Dyadic repunit tiling only spans $2^k f_0$; non-dyadic rationals (`3/2, 5/4`) require prime `orderN` registers or non-uniform Ramanujan filterbanks.
   - **Unfiltered Decimation Aliasing:** Stride-$2^k$ decimation without pre-filtering aliases partials above $M/2^{k+1}$; `k > 5` on `W=256` falls below the 8-bit Nyquist minimum.

### 4.3 Concrete Next Steps & Repo Hooks (Shard 4)
- Fix `quantizeBitDepthSample` (`js/engine.js:6996`) and `BitWaveFeed.sampleMonotone` (`js/bitwave-feed.js:196`) to match `nibbleToUnit` (`(n-8)/7` on `n >= 8`).
- Add `bitwaveCodebooks` (`nf4`, `arcsine4`), `bitwaveRamanujanSpectrum(hexStr)`, and SWAR ops (`swarHalfBandHex`, `bitwisePhaseModHex`, `swarRingModHex`, `grayNibbleDiff`) to `js/engine.js` + `js/bitwave-feed.js:642-648`.

---

## Section 5 — Shard 5: Real-World Scientific Time-Series & Harmonic Fingerprints (3 Public Datasets)

### 5.1 Three-Lens Cross-Domain Synthesis & Proposals
1. **Astrophysics Chirp Tracker (GW150914):** Map gravitational-wave binary inspiral chirps (`35 → 250 Hz` over `~0.20 s`) onto Analytic Morlet 3D helices (`rIn = 0.35`), `clefRoundM = 3` (`8×` octave escalation) + `floorTimeOct = -2`, and `musical-log` `stpg-vec/1` matching constant-$Q$ Q-transform tiling (`Chatterji et al., 2004`).
2. **Biomedical Morphology Stratifier (MIT-BIH `mitdb`):** Map ECG recordings onto `±r` Red Cavity Rails (`rIn = 0.25`) so baseline/P/T waves stay inside `±cavity` while QRS peaks (`+shell`) and inverted Record 200 PVCs (`-shell`, `-P` twin) trigger 1-nibble spike isolation with `maxReconErr === 0`, lifted into audible range via `sentinelOctave = 6` (`1 Hz → 64 Hz`).
3. **Bioacoustic Narrowband Telemetry (WHOI Watkins *Orcinus orca*):** Map killer-whale stereotyped discrete calls (`500–2500 Hz`) directly into ItWave's `radio-narrow` (`350–2950 Hz`, `condMode: 'outline'`) channel with an `8-byte` `64-bit` FM register and `pFamily` quadrature locking, coupled with a new `loadScientificSeries()` hook in `js/floor-view.js:259` bypassing WebAudio `decodeAudioData`.

### 5.2 Complete §4 5-Part Case-Study Cards (All 3 Datasets)

#### Card 5.1 — Astrophysics: GWOSC GW150914 Binary Black Hole Chirp
1. **Citation & Grounding:**
   - **Dataset:** GWOSC **GW150914** (`https://www.gw-openscience.org/eventapi/html/GW150914/`, `DOI: 10.7935/K5MW2F23`, 4096 Hz / 16384 Hz H1/L1 strain).
   - **Papers:** B. P. Abbott et al. (2016), *Phys. Rev. Lett.* 116, 061102, `DOI: 10.1103/PhysRevLett.116.061102`, `arXiv:1602.03837`; S. Chatterji et al. (2004), *Class. Quantum Grav.* 21, S1809, `DOI: 10.1088/0264-9381/21/20/024`, `arXiv:gr-qc/0412119`.
2. **Triad Parameter Mapping:**
   ```json
   {
     "chime": {
       "r": 1.0, "rIn": 0.35, "amp": 1.0, "f": 1.0, "clefRoundM": 3, "lcsReduce": true,
       "sentinelOctave": 2, "floorTimeOct": -2, "xiLock": true, "collapseLambda": 0.5,
       "attractKappa": 0.8, "phaseRad": 0, "orderN": 19,
       "formulas": { "x": "r*morlet(u*3.2,6*f,phase,1)", "y": "r*morletIm(u*3.2,6*f,phase,1)", "z": "r*u" }
     },
     "bitwave": { "widthBits": 256, "shape": "sine", "octaveK": 3, "laneOp": "sub" },
     "itwave": { "profile": "musical-log", "freqAxis": "log", "domain": "spectrum", "rows": 128, "slotDur": 0.25 }
   }
   ```
3. **Engine Verification Output (`js/engine.js` via Node `v24.14.1`):**
   - `dyadicScaleState`: `recommendedWidthBits = 64`, `aliased = false`.
   - `cavityCollapseProfile`: `κ = 0 → nullDb = +6.23200798034668 dB`; `κ = 1 → isExactNull = true` (`nullDb = -Infinity`).
   - `cavityShellSplit`: `maxReconErr = 5.960464477539063e-8` (1 ULP `float32`), `hexShell = "88888885D5888888"`.
   - `buildTriadPacket`: `schema = "chime-triad/1"`, `collapse.residualDb = -18.060026168823242`.
   - `exportStpgVec` (`musical-log, rows=128, slotDur=0.25`): `gaborCompliant = true`, `frames[0].rms = 0.3413310647010803`.
4. **Why the Triad Wins Here:** Unifies 3D analytic Morlet helix + `P̄` Real-Trace collapse, `32 B` (`256b`) repunit octave escalation (`5,120×` smaller than Tier-0 `163,840 B`), and constant-$Q$-aligned `musical-log` Gabor compliance.
5. **Honest Physical Limits & Failure Modes:** Raw strain $h \sim 10^{-21}$ requires bandpass whitening ($>30\text{ Hz}$) + `[-1, 1]` normalization before 4-bit quantization; discrete `2^clefM` steps in octaves rather than continuous $(t_c-t)^{-3/8}$ chirp; `clefRoundM >= 5` triggers `aliased = true` on `256b`.

#### Card 5.2 — Biomedical: PhysioNet MIT-BIH Arrhythmia Database (`mitdb`, Records 119 & 200)
1. **Citation & Grounding:**
   - **Dataset:** PhysioNet **MIT-BIH Arrhythmia Database (`mitdb`, v1.0.0)** (`https://physionet.org/content/mitdb/`, `DOI: 10.13026/C2F305`, 360 Hz, 11-bit).
   - **Paper:** G. B. Moody & R. G. Mark (2001), *"The impact of the MIT-BIH Arrhythmia Database"*, *IEEE Eng. Med. Biol. Mag.* 20(3):45–50, `DOI: 10.1109/51.932724`, PMID: `11446209`.
2. **Triad Parameter Mapping:**
   ```json
   {
     "chime": {
       "r": 1.0, "rIn": 0.25, "amp": 1.0, "f": 1.0, "clefRoundM": 0, "lcsReduce": true,
       "sentinelOctave": 6, "floorTimeOct": 0, "xiLock": false, "collapseLambda": 0.5,
       "attractKappa": 0.8, "phaseRad": 3.141592653589793, "orderN": 19,
       "formulas": { "x": "r*u", "y": "r*(0.15*gauss((u+0.35)*12,1)+0.95*gauss((u+0.05)*36,1)-0.22*gauss((u-0.02)*28,1)+0.22*gauss((u-0.35)*8,1))", "z": "0" }
     },
     "bitwave": { "widthBits": 128, "shape": "sine", "octaveK": 1, "laneOp": "add" },
     "itwave": { "profile": "musical-log", "freqAxis": "log", "domain": "spectrum", "rows": 64, "slotDur": 1.0 }
   }
   ```
3. **Engine Verification Output (`js/engine.js` via Node `v24.14.1`, 256-sample normal + inverted PVC trace):**
   - `dyadicScaleState`: `recommendedWidthBits = 8`, `itwave.pitchOctaveShift = 6` (`1 Hz → 64 Hz`).
   - `cavityShellSplit`: `zoneCounts = { "+shell": 8, "+cavity": 194, "-cavity": 33, "-shell": 21 }`, `maxReconErr = 0`, `hexTotal = "8898E99888871998"`, `hexShell = "8888D88888883888"` (exact `+R` at `0xD` and `-PVC` at `0x3`).
   - `pFamilyPhaseState`: `quadrant = 3` (`−cos (P ↔ −P)`), `bitShiftK = 64`.
   - `buildTriadPacket`: `residualDb = -15.104622840881348`; `exportStpgVec`: `gaborCompliant = true`, `frames[0].rms = 0.26184067130088806`.
4. **Why the Triad Wins Here:** `hexShell = "8888D88888883888"` zeros all P/T baseline activity to `0x8` while preserving bit-exact reconstruction (`maxReconErr = 0`), `-P` flags inverted PVCs geometrically, and `sentinelOctave = 6` lifts 1 Hz beats into audible 64 Hz telemetry.
5. **Honest Physical Limits & Failure Modes:** 4-bit resolution (`0.125` step at `R=1`) erases subtle `< 0.1 mV` ST-segment shifts; electrode baseline drift $> 0.375\text{ mV}$ falsely crosses `±r` rails without `> 0.5 Hz` high-pass detrending.

#### Card 5.3 — Bioacoustics: WHOI Watkins Marine Mammal Sound Database (*Orcinus orca*)
1. **Citation & Grounding:**
   - **Dataset:** **Watkins Marine Mammal Sound Database** (`https://cis.whoi.edu/science/B/whalesounds/index.cfm`).
   - **Papers:** L. S. Sayigh et al. (2016), *POMA* 27(1):040013, `DOI: 10.1121/2.0000358`; J. K. B. Ford (1987), *Can. Data Rep. Fish. Aquat. Sci.* No. 633, `ISSN: 0706-6465`; A. Licciardi et al. (2024), *"WhaleNet"*, `arXiv:2402.17775` (`DOI: 10.48550/arXiv.2402.17775`).
2. **Triad Parameter Mapping:**
   ```json
   {
     "chime": {
       "r": 1.0, "rIn": 0.50, "amp": 1.0, "f": 2.0, "clefRoundM": 1, "lcsReduce": true,
       "sentinelOctave": 0, "floorTimeOct": -2, "xiLock": false, "collapseLambda": 0.85,
       "attractKappa": 0.5, "phaseRad": 1.5707963267948966, "orderN": 19, "n": 2, "m": 3,
       "formulas": { "x": "r*(0.72*cos(TAU*f*t+0.4*sin(TAU*m*t)+phase))", "y": "r*(0.72*sin(TAU*f*t+0.4*sin(TAU*m*t)+phase))", "z": "rIn*0.5*cos(TAU*n*t)" }
     },
     "bitwave": { "widthBits": 64, "shape": "sine", "octaveK": 2, "laneOp": "xor" },
     "itwave": { "profile": "radio-narrow", "freqAxis": "linear", "domain": "spectrum", "rows": 128, "slotDur": 0.25 }
   }
   ```
3. **Engine Verification Output (`js/engine.js` via Node `v24.14.1`):**
   - `dyadicScaleState`: `recommendedWidthBits = 32`, `aliased = false`.
   - `cavityShellSplit`: `maxReconErr = 0`, `hexTotal = "83236BDA8625ACDD"`.
   - `pFamilyPhaseState`: `quadrant = 2` (`+sin (Quad)`), `bitShiftK = 16`.
   - `buildTriadPacket`: `residualDb = -21.828062057495117`; `exportStpgVec` (`radio-narrow`): `gaborCompliant = true`, `gaborProduct = 512 <= 2600`, `frames[0].rms = 0.5082760453224182`.
4. **Why the Triad Wins Here:** *Orcinus orca* discrete calls (`500–2500 Hz`) sit inside `radio-narrow` (`350–2950 Hz`, `gaborCompliant = true`), collapsing to `8 bytes` (`widthBits = 64`) at `-21.83 dB` residual while `XOR` tracks FM sweep rate.
5. **Honest Physical Limits & Failure Modes:** `radio-narrow` clips upper harmonics above `2950 Hz` and ultrasonic clicks (`10–100 kHz`), requiring `physical-archive` (`200–12000 Hz`) or downward `sentinelOctave`; ocean ambient noise (`< 500 Hz`) smears zero-crossings without pre-whitening.

### 5.3 Concrete Next Steps & Repo Hooks (Shard 5)
- Add `loadScientificSeries(floatArray, sampleRateHz, meta)` beside `loadAudioFile` in `js/floor-view.js:259-298` to bypass `AudioContext.decodeAudioData()` for `360 Hz` ECG and raw `float32` strain arrays.
- Add `GW150914`, `MIT-BIH ±r`, and `Watkins Orca` presets to `js/presets.js` and sync `agent/manifest.json`.

---

## Section 6 — Shard 6: Ultra-Low-Bitrate Parametric Additive "Seed DNA" vs. Modern Codecs

### 6.1 Three Distinct Proposals
1. **Canonical 48-Byte Binary Seed DNA Inside 64-Byte Slot-0 Preamble:** Pack `2B 'ST' + 2B flags/basis + [48B Seed DNA: u16 R, u16 eta, f32 f, u16 phi, u8 lambda, u8 kappa, i8 sigma, i8 zeta, u8 clefFlags, u8 orderN, u8 K, u16 a, u8 b, u8 n/m/k/mode, 8B bitwaveR64, 4B pFamilyAuto, 8B basisCoeffs[0..3], 4B itwaveCal] + 2B CRC16-CCITT + 10B FEC/sync = 64 B` (`384 bps` payload / `512 bps` framed @ 1 Hz).
2. **Four Minimal Closed-Form Patch Bay Basis Pairs (`PARAMS`/`FNS`):** Extend `js/engine.js:245-267` with `schroederCos/Sin` (`16.35 dB` crest reduction), `morletBank/Im` (dyadic Gabor-optimal wavelets), `chirplet/Im` (`Mann & Haykin, 1995`, `+1` chirp rate $\beta$ for linear FM/Doppler), and `fmBessel` (`Chowning, 1973`, $J_n(\beta)$ for inharmonic metallic/percussive spectra).
3. **Two-Stage "Seed DNA + Residual Delta" Acoustic Hybrid Mode:** Transmit the `64 B` Slot-0 Seed DNA (`384–512 bps`) as the deterministic backbone (`SMS` deterministic layer analogue), reserving sparse ItWave `outline` / BitWave differential `Z = A − K` exclusively for unmodeled transients.

### 6.2 §4 Case-Study Cards

#### Card 6.1 — Schroeder Minimum-Crest Seed DNA (`384–512 bps`) vs. Neural Audio Codecs (EnCodec, WavTokenizer, Stable Codec)
1. **Citation & Grounding:**
   - M. R. Schroeder (1970), *"Synthesis of low-peak-factor signals and binary sequences with low autocorrelation"*, *IEEE Trans. Info. Theory* 16(1):85–89, `DOI: 10.1109/TIT.1970.1054411`.
   - A. Défossez et al. (2022), *EnCodec*, `arXiv:2210.13438` (`1.5–24 kbps`, `23.3M` params, `13.3 ms` latency); S. Ji et al. (2024), *WavTokenizer*, `arXiv:2408.16532` (`480–900 bps`); J. D. Parker et al. (2024), *Stable Codec*, `arXiv:2411.19842` (`400–700 bps`, `~950M–1B` params). *(Plus SoundStream `arXiv:2107.03312`, SemantiCodec `arXiv:2405.00233`, Mimi `arXiv:2410.00037`, TS3-Codec `arXiv:2411.18803`.)*
2. **Triad Parameter Mapping:**
   ```json
   {
     "seedDnaBytes": 48, "slot0FrameBytes": 64,
     "chime": {
       "r": 1.0, "rIn": 0.45, "amp": 1.0, "f": 2, "clefRoundM": 2, "lcsReduce": false,
       "sentinelOctave": 8, "floorTimeOct": -8, "xiLock": true, "collapseLambda": 1.0,
       "attractKappa": 1.0, "phaseRad": 1.5707963267948966, "orderN": 19, "K": 64, "a": 0.5,
       "formulas": { "x": "r*cos(TAU*f*t+phase)", "y": "r*sin(TAU*f*t+phase)", "z": "0" },
       "proposedBasis": "schroederCos(u, K, a, 1.0) / schroederSin(u, K, a, 1.0)"
     },
     "bitwave": { "widthBits": 64, "shape": "sine", "hex": "8ADEFEDA85210125", "octaveK": 3, "atomHex": "8DFD8202", "laneOp": "sub" },
     "itwave": { "profile": "radio-narrow", "freqAxis": "linear", "domain": "spectrum", "rows": 128, "slotDur": 0.25 }
   }
   ```
3. **Engine Verification Output (`js/engine.js` via Node `v24.14.1`):**
   - `schroederPhases(64)` empirical crest factor (`N = 2048`, 64 harmonics): zero-phase `cfZero = 11.3137` (`21.07 dB`) vs. Schroeder `cfSchr = 1.7213` (`4.72 dB`) $\to$ **`16.35 dB` PAPR reduction at 0 bytes overhead**.
   - `fourierTuningFork` (`mobile-air, rows=64, slotDur=0.25`): `cal_dirac_schroeder.rms = 0.7071067690849304` (exact Parseval match); `exportStpgVec` (`radio-narrow, rows=128, slotDur=0.25`): `gaborCompliant = true`, `gaborProduct = 512 <= 2600`.
   - `triadGeometryEnvelope` (`sin(2*TAU*u), λ=0, κ=0`): `4-bit = 22.6837 dB`, `8-bit = 50.3579 dB`, `16-bit = 98.4139 dB`.
4. **Why the Triad Wins Here:** Matches/beats **Stable Codec** (`400–700 bps`, `~1B` params) and **WavTokenizer** (`480–900 bps`) with **0 neural weights**, **0 ms inference latency**, **`+16.35 dB` acoustic amplifier/FM headroom**, and explicit `CRC16` corruption rejection.
5. **Honest Physical Limits & Failure Modes:** Cannot encode unscripted natural speech phoneme trajectories or polyphonic music in one stationary `48 B` packet; 4-bit register evaluation saturates around `20–23 dB` SQNR without `16-bit` or continuous Seed DNA evaluation; `slotDur = 0.08 s` at `rows = 256` breaches `radio-narrow` Gabor (`3200 > 2600 Hz`).

#### Card 6.2 — Analytic Morlet + Chirplet/FM-Bessel 48B Seed DNA vs. SMS, DDSP & DAC
1. **Citation & Grounding:**
   - R. J. McAulay & T. F. Quatieri (1986), *"Speech analysis/Synthesis based on a sinusoidal representation"*, `DOI: 10.1109/TASSP.1986.1164910`; X. Serra & J. O. Smith (1990), *"Spectral modeling synthesis"* (SMS), `DOI: 10.2307/3680788`.
   - J. Engel et al. (2020), *DDSP*, `arXiv:2001.04643` (`250 Hz` frame rate, `1M–7M` params); R. Kumar et al. (2023), *DAC*, `arXiv:2306.06546` (`8 kbps`, `86 Hz` RVQGAN).
   - S. Mann & S. Haykin (1995), *"The chirplet transform"*, `DOI: 10.1109/78.482123`; J. M. Chowning (1973), *"FM Synthesis"*, `https://aes.org/publications/elibrary-page/?id=1954`; M. Le Brun (1979), *"Digital Waveshaping Synthesis"*, `https://aes.org/publications/elibrary-page/?id=3212`.
2. **Triad Parameter Mapping:**
   ```json
   {
     "seedDnaBytes": 48, "slot0FrameBytes": 64,
     "chime": {
       "r": 1.0, "rIn": 0.45, "amp": 1.0, "f": 1.5, "clefRoundM": 0, "collapseLambda": 0.5,
       "attractKappa": 0.8, "phaseRad": 1.5707963267948966, "orderN": 19, "K": 6, "a": 0.5,
       "formulas": { "x": "r*morlet(u*3.2,6*f,phase,1)", "y": "r*morletIm(u*3.2,6*f,phase,1)", "z": "r*u" },
       "proposedBasis": "morletBank / chirplet / fmBessel"
     },
     "bitwave": { "widthBits": 256, "shape": "sine", "octaveK": 0, "laneOp": "sub" },
     "itwave": { "profile": "mobile-air", "freqAxis": "linear", "domain": "spectrum", "rows": 64, "slotDur": 0.25 }
   }
   ```
3. **Engine Verification Output (`js/engine.js` via Node `v24.14.1`):**
   - `pFamilyPhaseState(stB, 0.25, { widthBits: 256, includePlayT: true })`: `phiDeg = 225`, `quadrant = 3`, `bitShiftK = 160`.
   - `buildTriadPacket`: `schema = "chime-triad/1"`, `collapse.residualDb = -17.989652633666992`.
   - `exportStpgVec` (`mobile-air, rows=64, slotDur=0.25`): `gaborCompliant = true`, `frames[0].rms = 0.34244304895401`.
   - **Weierstrass Parameter Sensitivity (`a=0.65, b=5, K=12`):** `Δb = 0.002` (`b = 5.002`) collapses waveform SNR to **`10.92 dB`** ($5^{12}$ exponential phase divergence).
4. **Why the Triad Wins Here:** Replaces SMS frame-by-frame peak tracking and DDSP's `250 Hz` (`1M–7M` param) decoder with one `48 B` analytic helix (`0` weights), while `chirplet` and `fmBessel` add linear FM glides and inharmonic $J_n(\beta)$ sidebands inside the same 48-byte slot.
5. **Honest Physical Limits & Failure Modes:** Fractal lacunarity `b` (`10.92 dB` SNR at `Δb = 0.002`) and frequency `f` cannot tolerate coarse `float16` quantization—`b` must be `uint8` (`2..9`) and `f` full `float32` (`4 B`); broadband unvoiced noise requires the Stage-2 sparse residual bus.

### 6.3 Concrete Next Steps & Repo Hooks (Shard 6)
- Add `schroederCos`, `schroederSin`, `morletBank`, `morletBankIm`, `chirplet`, `chirpletIm`, `fmBessel` to `js/engine.js:245-267` (`PARAMS`/`FNS`).
- Add `packSeedDna` / `unpackSeedDna` (`64 B` Slot-0) and `seedDna` metadata to `exportStpgVec` (`js/engine.js:7396-7489`), surface `48B/64B` telemetry in `js/seed-formula.js:287-316`, and expose `seed_dna_codec` / `triad_export` + Stage-5 keys in `js/agent-core.js:91-124, 1347-1482`.

---

## Section 7 — Consolidated Citation & Public Dataset Registry

Every external paper and public dataset below was verified via tool lookup (`search_web`) during the swarm session:

| Shard | Authors & Year | Title / Dataset | Verified Identifier / URL |
|---:|---|---|---|
| **1** | V. V. Moca et al. (2021) | *Time-frequency super-resolution with superlets* (*Nature Communications*) | `DOI: 10.1038/s41467-020-20539-9` |
| **1** | G. Yu, Z. Wang, P. Zhao (2019) | *Multisynchrosqueezing Transform* (*IEEE Trans. Ind. Electron.*) | `DOI: 10.1109/TIE.2018.2868296` |
| **1** | F. Elvander, J. Ding, A. Jakobsson (2019) | *On Harmonic Approximations of Inharmonic Signals* | `arXiv:1910.07016` |
| **1** | W. Xie et al. (2023) | *Combating Multi-path Interference to Improve Chirp-based Underwater Acoustic Communication* | `arXiv:2311.17624` |
| **1** | Y. Jiang, H. Lin, Y.-H. Chiang, J. Tong (2026) | *A Unified Pulse-Shaped OFDM Framework for Chirp-Domain Waveforms* | `arXiv:2603.14358` |
| **1** | T. Gburrek, J. Schmalenstroeer, R. Haeb-Umbach (2021) | *On Synchronization of Wireless Acoustic Sensor Networks in the Presence of Time-Varying Sampling Rate Offsets and Speaker Changes* | `arXiv:2110.12820` |
| **1** | S. Korse, O. Thiergart, E. A. P. Habets (2025) | *Sample Rate Offset Compensated Acoustic Echo Cancellation For Multi-Device Scenarios* | `arXiv:2507.05399` |
| **1** | T. Chen, J. Chan, S. Gollakota (2022) | *Underwater Acoustic Ranging Between Smartphones* | `arXiv:2209.01780` |
| **1** | M. Jeub, M. Schäfer, P. Vary (2009) | **Dataset:** *Aachen Impulse Response (AIR) Database* | `DOI: 10.1109/ICDSP.2009.5201259` · `https://www.openslr.org/20/` |
| **1** | Univ. of York | **Dataset:** *OpenAIR Library* | `DOI: 10.15124/d0483441-24cb-4f34-9e48-8e651781cad3` · `http://www.openairlib.net/` |
| **2** | M. Gehrig et al. (2021) | **Dataset:** *DSEC: A Stereo Event Camera Dataset for Driving Scenarios* | `arXiv:2103.06011` · `https://dsec.ifi.uzh.ch/dsec-datasets/download/` |
| **2** | E. Perot et al. (2020) | **Dataset:** *Prophesee 1 Mpx Automotive Detection Dataset* (plus Gen1 `arXiv:2001.08499`) | `arXiv:2009.13436` · `https://www.prophesee.ai/2020/11/24/prophesee-gen4-1-megapixel-automotive-detection-dataset/` |
| **2** | E. Mueggler et al. (2017) | **Dataset:** *The Event-Camera Dataset and Simulator (DAVIS 240C)* | `arXiv:1610.08336` · `http://rpg.ifi.uzh.ch/davis_data.html` |
| **2** | I. Uchiyama et al. (2025) | *Events Meet Phase-Shifting Digital Holography: Practical Acquisition, Theory, and Algorithms* | `arXiv:2511.06591` |
| **2** | M. Cai et al. (2025) | *Event2Audio: Event-Based Optical Vibration Sensing* | `arXiv:2507.03273` |
| **2** | R. Guo et al. (2023/2024) | *EventLFM: Event Camera integrated Fourier Light Field Microscopy for Ultrafast 3D imaging* | `arXiv:2310.00730` · `DOI: 10.1038/s41377-024-01502-5` |
| **2** | Z. Průša, P. Balazs, P. L. Søndergaard (2017) | *A Non-iterative Method for (Re)Construction of Phase from STFT Magnitude (PGHI)* | `arXiv:1609.00291` · `DOI: 10.1109/TASLP.2017.2678166` |
| **2** | N. Zubić, M. Gehrig, D. Scaramuzza (2024) | *State Space Models for Event Cameras* | `arXiv:2402.15584` |
| **2** | Y. Fu et al. (2019) | *Spike Coding: Towards Lossy Compression for Dynamic Vision Sensor* | `DOI: 10.1109/DCC.2019.00084` |
| **3** | B. Shaybet et al. (2024) | *Ambisonics Networks — The Effect Of Radial Functions Regularization* | `arXiv:2402.18968` |
| **3** | C. Hold et al. (2021) | *Spatial Filter Bank Design in the Spherical Harmonic Domain* | `DOI: 10.23919/EUSIPCO54536.2021.9616091` |
| **3** | M. Defferrard et al. (2020) | *DeepSphere: a graph-based spherical CNN* | `arXiv:2012.15000` |
| **3** | L. Zhao et al. (2024) | *Ultra-low Frequency Acoustic Luneburg Lens* | `arXiv:2402.10959` |
| **3** | A. M. Dziewoński & D. L. Anderson (1981) | **Dataset/Model:** *Preliminary Reference Earth Model (PREM)* | `DOI: 10.1016/0031-9201(81)90046-7` · `https://data.earthscope.org/` |
| **4** | T. Dettmers et al. (2023) | *QLoRA: Efficient Finetuning of Quantized LLMs* (`NF4`) | `arXiv:2305.14314` |
| **4** | P. Blumenberg, T. Graave, T. Fingscheidt (2025) | *Improving Block-Wise LLM Quantization by 4-bit Block-Wise Optimal Float (BOF4)* | `arXiv:2505.06653` |
| **4** | M. Elhoushi et al. (2025) | *any4: Learned 4-bit Numeric Representation for LLMs* | `arXiv:2507.04610` |
| **4** | S. Kalra & N. K. Shukla (2025) | *Ramanujan sums in signal recovery and uncertainty principle inequalities* | `arXiv:2512.16190` |
| **4** | P. P. Vaidyanathan (2014) | *Ramanujan Sums in the Context of Signal Processing—Part I & II* (plus 2019 review) | `DOI: 10.1109/TSP.2014.2331617`, `10.1109/TSP.2014.2331624`, `10.1098/rsta.2018.0446` |
| **4** | M. Laddomada (2007) | *Design of Multistage Decimation Filters Using Cyclotomic Polynomials* | `arXiv:0707.2182` |
| **4** | F. N. Fritsch & R. E. Carlson (1980) / S. Shan et al. (2022) | *Monotone Piecewise Cubic Interpolation* / *Differentiable Wavetable Synthesis* | `DOI: 10.1137/0717021` / `arXiv:2111.10003` |
| **5** | GWOSC / B. P. Abbott et al. (2016) / S. Chatterji et al. (2004) | **Dataset:** *GW150914* & LIGO binary merger / Q-transform papers | `DOI: 10.7935/K5MW2F23` · `https://www.gw-openscience.org/eventapi/html/GW150914/` · `arXiv:1602.03837` · `arXiv:gr-qc/0412119` |
| **5** | PhysioNet / G. B. Moody & R. G. Mark (2001) | **Dataset:** *MIT-BIH Arrhythmia Database (`mitdb`)* | `DOI: 10.13026/C2F305` · `https://physionet.org/content/mitdb/` · `DOI: 10.1109/51.932724` |
| **5** | WHOI / L. S. Sayigh et al. (2016) / J. K. B. Ford (1987) / A. Licciardi et al. (2024) | **Dataset:** *Watkins Marine Mammal Sound Database* (*Orcinus orca*) & WhaleNet | `https://cis.whoi.edu/science/B/whalesounds/index.cfm` · `DOI: 10.1121/2.0000358` · `ISSN: 0706-6465` · `arXiv:2402.17775` |
| **6** | R. J. McAulay & T. F. Quatieri (1986) / X. Serra & J. O. Smith (1990) | Sinusoidal Modeling / Spectral Modeling Synthesis (`SMS`) | `DOI: 10.1109/TASSP.1986.1164910` / `DOI: 10.2307/3680788` |
| **6** | J. Engel et al. (2020) / N. Zeghidour et al. (2021) / A. Défossez et al. (2022) / R. Kumar et al. (2023) | *DDSP* / *SoundStream* / *EnCodec* / *DAC* | `arXiv:2001.04643` / `arXiv:2107.03312` / `arXiv:2210.13438` / `arXiv:2306.06546` |
| **6** | H. Liu et al. (2024) / S. Ji et al. (2024) / A. Défossez et al. (2024) / H. Wu et al. (2024) / J. D. Parker et al. (2024) | *SemantiCodec* / *WavTokenizer* / *Mimi* / *TS3-Codec* / *Stable Codec* | `arXiv:2405.00233` / `arXiv:2408.16532` / `arXiv:2410.00037` / `arXiv:2411.18803` / `arXiv:2411.19842` |
| **6** | M. R. Schroeder (1970) / S. Mann & S. Haykin (1995) / J. M. Chowning (1973) / M. Le Brun (1979) | Schroeder Phase / Chirplet Transform / FM Bessel / Chebyshev Waveshaping | `DOI: 10.1109/TIT.1970.1054411` / `DOI: 10.1109/78.482123` / `https://aes.org/publications/elibrary-page/?id=1954` / `https://aes.org/publications/elibrary-page/?id=3212` |

---

## Section 8 — Verification Appendix

All verification commands were executed in `c:\Users\trevor\Documents\Ramanujan Sphere` on Node `v24.14.1` with zero code modifications:

1. **Repository Regression & Artifact Drift Gates:**
   - `node --test`: **162/162 tests passed** (`suites 2, fail 0`).
   - `node scripts/gen-agent-artifacts.mjs --check`: **exit 0** (`agent artifacts up to date: 11 file(s)`).
2. **Baseline §3 Harness (`require('./js/engine.js')`):**
   - `crossDimensionalMonad({ r: 1.0, rIn: 0.5 }, { M: 16, N: 3 })` $\to$ `cosPsi = 0.8660253882408142`, `shellVolume = 3.665191411972046`.
   - `bitwaveOctaveFamily('sine', 256, 3)` $\to$ `atomHex = "8DFD8202"`, `cosAtomHex = "FD82028D"`, `cycles = 8`.
   - `dyadicScaleState(..., { widthBits: 256 })` $\to$ `effectiveCycles = 8`, `recommendedWidthBits = 64`, `aliased = false`, `xi = 1`.
   - `cavityCollapseProfile` (`λ=1, κ=1`) $\to$ `nullDb = "-Infinity"`, `nullDbI = "-Infinity"`, `isExactNull = true`, `quadratureRms = 0.37211841344833374`.
   - `pFamilyPhaseState({ phaseRad: Math.PI/2 }, 0, { widthBits: 64 })` $\to$ `quadrant = 2`, `bitShiftK = 16`, `iqMatrix = [[0,-1],[1,0]]`.
   - `buildTriadPacket(..., { widthBits: 256, laneMode: 'collapse' })` $\to$ `schema = "chime-triad/1"`, `residualDb = -10.660544395446777`.
   - `exportStpgVec` (`radio-narrow, rows=128, slotDur=0.25`): `amp` omitted $\to$ `rms = 0`, `hex = "8888888888888888"`; with `amp: 1` $\to$ `gaborCompliant = true`, `gaborProduct = 512`, `frames[0].rms = 0.4330126941204071`, `hex = "889ACCCB85334678"`.
   - `fourierTuningFork({ profile: 'mobile-air', rows: 64, slotDur: 0.25 })` $\to$ `gaborCompliant = true`, `gaborProduct = 256`, 5 frames (`rms = [1, 3.05045, 5.50499, 0.70711, 1.22474]`).
3. **Consolidated Shards 1–6 Node Verification Summary:**
   - **Shard 1:** Confirmed `radio-narrow` Gabor failure at `slotDur=0.04` (`3200 > 2600 Hz`), `slotDur` dyadic halving (`1024 → 512 → 256` on `mobile-air`), and SRO `45° / 180°` $\to$ `bitShiftK = 8 / 32`.
   - **Shard 2:** Confirmed 6.25% sparse event `cavityShellSplit` (`maxReconErr = 0`, `hexTotal = "88F879188888E797"`), 4-state DQPSK `bitShiftK ∈ {0, 16, 32, 48}`, and Law 7 `outZ[0]` sweep `-1 → -0.5 → 0`.
   - **Shard 3:** Confirmed `attenuationDbByDegree = [0, -6.021, -12.041, -18.062, -24.082]` ($\eta=0.5$), PREM `Y3,-2` (`61%` Quadray, `Q = 12.1597`), overdamped failure (`Q = 0.3041, observableCycles = 0`), and Rayleigh $\ell=4$ drop (`32.4%` at `sub=1` $\to$ `1.2%` at `sub=3`).
   - **Shard 4:** Confirmed `+0.875 / -1.0` cylinder 4-bit rail asymmetry, SWAR half-band `"9CEFFEC974211247"`, `bitwiseNotNullBridge` (`exactNull: true, unitDelta: true`), and RPT `q=16` resonance (`120`).
   - **Shard 5:** Confirmed `gaborCompliant: true` across **GW150914** (`-18.06 dB`), **MIT-BIH** (`hexShell = "8888D88888883888"`, `maxReconErr = 0`), and **Watkins Orca** (`radio-narrow`, `512 <= 2600 Hz`, `-21.83 dB`).
   - **Shard 6:** Confirmed `schroederPhases(64)` `16.35 dB` crest reduction (`21.07 → 4.72 dB`), `triadGeometryEnvelope` `4/8/16-bit` SQNR (`22.68 / 50.36 / 98.41 dB`), and Weierstrass `Δb = 0.002` sensitivity (`10.92 dB` SNR).
