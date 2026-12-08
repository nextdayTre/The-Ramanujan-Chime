# Research Swarm & Fresh-Session Brief — Real-World Grounding for *The Infinite Compassion*

> **Unified System & Publication Title — *The Infinite Compassion*:** Pairs italicized mathematical/musical **$\infty$** with ***Compass-ion*** — referencing directional $\mathbb{Z}_4$ compass polarity (`±cos / ±sin`, `P / P̄ / −P / −P̄`) and a **bidirectional, free-compute amorphic waveform model** (both 3D $\to$ 1D $\to$ 2D compression AND 2D Image/Event-Cam $\to$ 3D Cavity generative expansion), rather than one-way "compression".
>
> **How to use this document:** Paste this file (or point a fresh `/swarm`, `/boost`, or research session directly at `docs/TRIAD-RESEARCH-SWARM-BRIEF.md`) when you have access to **arXiv, OpenAlex, Europe PMC, PubMed, public physics/acoustics/neuro/astrophysics datasets, and MCP servers**. Every shard below is independent, parallelizable across swarm workers, and bound by a strict **numeric verification & zero-hallucination citation contract**.

---

## 0. Copy-Paste Kickoff Prompt (For `/swarm` or a Fresh Session)

```text
Read docs/TRIAD-RESEARCH-SWARM-BRIEF.md and docs/TRIAD-COMPRESSION-BRIDGE.md in
"C:\Users\trevor\Documents\Ramanujan Sphere".
Execute Shards 1–6 (in parallel if running as a swarm, or sequentially in a deep-research session)
using arXiv, OpenAlex, web search, and available public-database / MCP tools.
For every real-world example or published method you find:
  1. Ground every paper/dataset with verifiable IDs (arXiv ID, DOI, or public dataset URL) — never fabricate citations.
  2. Map the physical/mathematical phenomenon explicitly onto the Chime ⇌ BitWave ⇌ ItWave parameter contract (§2).
  3. Verify the parameter mapping numerically by running Node against `js/engine.js` (§3).
  4. Report honest physical limits and failure modes alongside every gain.
Deliver a unified synthesis report + concrete candidate presets / calibration experiments ready to drop into the triad.
```

---

## 1. Compact System Primer (What the Triad Actually Is)

The **Ramanujan Chime $\rightleftharpoons$ BitWave $\rightleftharpoons$ ItWave** suite is a zero-build, deterministic **3D $\to$ 1D $\to$ 2D/4D Fourier Compression System** backed by a single `float32` + `BigInt` core (`js/engine.js`):

1. **The Ramanujan Chime (3D Continuous Harmonic Vessel):**
   - Hollow sphere vessel $V = \frac{4}{3}\pi(R^3 - r^3)$ with radial sine/cosine symmetry: $\eta = r/R = \sin\psi$, $\cos\psi = \sqrt{1-\eta^2} = H/R$, $A_{\text{ring}} = \pi R^2\cos^2\psi$, $V_{\text{throat}} = \frac{4}{3}\pi R^3\cos^3\psi$.
   - Analytic Gabor-optimal Morlet core $\psi(t) = e^{-t^2/2}(\cos\omega_0 t + i\sin\omega_0 t)$ ($\Delta t \cdot \Delta f = \frac{1}{4\pi}$).
   - Two live PDE media inside the vessel: a **2D Viscoelastic Eikonal Wave Tank** ($c_{\text{in}}/c_{\text{out}} = R/r$, Osmosis vs. passive $C^1$ Wavefold) and a **3D Conductive Icosphere Graph Laplacian** ($\ddot{u} + 2\gamma\dot{u} + c^2 L u$, 25-band real spherical harmonics $Y_\ell^m$ filtered across the shell wall at exact $T_\ell(\eta) = \eta^\ell = -6.02\ell\text{ dB/oct}$).
   - Four unified dyadic octave exponents (`Engine.dyadicScaleState`): **Sentinel $\sigma$** ($2^\sigma$), **Floor Time-Zoom $\zeta$** ($\Xi = 2^\sigma T$, `Ξ=1` Observer Lock), **Clef $m$** ($2^{\text{clefM}}$ + `LCS` coprime period reduction), and **per-LFO Clef**.
   - Continuous dimensional collapse ($\lambda \in [0, 1]$, $d = 3 - 2\lambda$) and attraction ($\kappa \in [0, 1]$) preserving **both** Cosine (`I_cos`) and Sine (`Q_sin`) plus exact shed-dimension residual `Z = A − K`.
   - Free-compute **Phase $\phi$ P-Family Conductor** (`Engine.pFamilyPhaseState`): rotating one angle $\phi$ conducts Klein four-group twins ($P, \bar{P}, -P, -\bar{P}$), BitWave `ROL(W, bitShiftK)`, and ItWave's unitary 2×2 `iqMatrix`.

2. **BitWave (1D Discrete Translation Layer, zero-float integer algebra):**
   - 4-bit nibble registers $R_W \in \mathbb{Z}_{16}^M$ ($W \in \{8, 16, 32, 64, 128, 256\}$ bits, $M = W/4$ nibbles, centered on `0x8` void pivot).
   - **Pure Bitwise Octave-Tiling & Stride-$2^k$ Decimation Identity** (`Engine.bitwaveOctaveFamily`):
     $$R_W^{(2^k)}[j] = R_W[(2^k j) \bmod M] = R_{W/2^k} \cdot \frac{2^W - 1}{2^{W/2^k} - 1}$$
   - Exact parallel-lane integer differential algebra (`A − B → Z`, `XOR`, `AND`, `OR`, `ADD`) and $\mathbb{Z}_4$ quadrature (`sin = R_W`, `cos = rol(R_W, W/4)`).

3. **ItWave (2D/4D Physical Carrier & Optical Bench):**
   - Continuous-phase additive synthesis (direct ISTFT): $s(t) = \sum_p [x_p(t)\cos(2\pi f_p t) + y_p(t)\sin(2\pi f_p t)]$ with Schroeder minimum-crest phase ($\phi_p = \pi p(p-1)/P$), Parseval column energy ($\text{RMS}^2 = \frac{1}{2}\sum(x_p^2 + y_p^2)$), and Gabor pixel-rate bound ($R \times C_s \le B$).
   - Sparse contour / Event-Cam `+ON / -OFF` conditioning (+10 to +16 dB per-edge SNR over speaker-to-mic, walkie-talkie FM, vinyl, tape), parallel DAW tracks, lossless Red Cavity Rails (`±r`, `s_cavity + s_shell === s`), and a 64-byte (1-second) Slot-0 L2 acoustic preamble (`ST` + CRC16).

---

## 2. Six Parallel Research Shards (Target Domains & Questions)

Assign one worker (or one deep-dive pass) per shard. Look beyond toy math—prioritize **active arXiv papers (2018–2026), established signal-processing theorems, and real public datasets** that directly stress-test or unlock new efficiency for the triad.

### Shard 1 — Physical Acoustic / Narrowband Radio Channels & Parametric Recovery Beyond Blind Gabor
- **Target fields / arXiv classes:** `eess.SP`, `cs.IT`, `eess.AS`, acoustic communications, underwater sonar, narrowband HF/VHF/FRS OFDM & SSTV, synchrosqueezing transform (SST), superlet / reassigned spectrograms.
- **Core questions to answer:**
  1. What are the sharpest published results on **synchrosqueezing / reassignment / parametric Cramér–Rao bounds** when a receiver knows the signal sits on a low-dimensional harmonic or Morlet manifold (`FOURIER-SPEC` §6.4 Tier-2)?
  2. How do **sparse multi-carrier / visual-OFDM** schemes perform in real multipath room acoustics ($RT_{60} \in [0.3, 1.2]\text{ s}$) and narrowband FM (350–2950 Hz, companded + pre-emphasized) compared to classic SSTV and chirp-spread-spectrum (LoRa/acoustic chirp)?
  3. What concrete **adaptive speed-stretch / non-coherent multi-pass stacking** numbers (SNR gain vs. channel coherence time, Doppler/clock-drift limits between phone oscillators or vinyl wow/flutter) should govern ItWave's `Auto-Stretch Until ACK` loop?

### Shard 2 — Neuromorphic Event Cameras, Sparse Contours, 4-State Coding & 2D-Plane $\to$ 3D-Cavity Generative Expansion
- **Target fields / arXiv classes:** `cs.CV`, `eess.IV`, neuromorphic vision (DVS / Prophesee / DAVIS datasets), event-stream compression, spatio-temporal edge coding, image-to-sound / spectrogram-to-wavelet generative synthesis.
- **Core questions to answer:**
  1. How do real event-camera polarity streams (`+ON / -OFF`, active fill ratio 1–6%) map onto **ItWave's mono I/Q quadrature** ($I =$ `+ON` / structural outline, $Q =$ `-OFF` / motion delta) and **Chime's 4-state Red Cavity Rails** (`+shell / +cavity / -cavity / -shell`)?
  2. Are there published **4-state / DQPSK / phase-stepping** encodings for sparse time–frequency frames that beat pure amplitude-only spectrograms under reverberant standing-wave nulls?
  3. **Bidirectional `z = 0` Portal (`TRIAD-COMPRESSION-BRIDGE.md` Law 7):** When a sparse 2D Event-Cam or spectrogram contour frame on $z = 0$ is un-collapsed ($\lambda: 1 \to 0$) into a 3D quadrature cavity helix modulated by `Phase φ`, `Order N`, `Cavity r`, and `Clef m`, what existing work in **phase-space audio resynthesis, 3D ridge extraction, or visual-to-synth morphing** best informs this generative inverse?
  4. Identify 2–3 concrete public event-camera or high-contrast scientific image benchmarks to use as standard triad stress tests.

### Shard 3 — Spherical Harmonics ($\eta^\ell$), Graph Laplacians & Viscoelastic Eikonal Media (Mid-Collapse Calibration)
- **Target fields / arXiv classes:** `physics.class-ph`, `eess.AS` (Higher-Order Ambisonics, spherical microphone arrays, room acoustics), `math-ph`, `physics.geo-ph` (Eikonal wave propagation, seismic/elastic two-medium refraction, shell vibrations).
- **Core questions to answer:**
  1. In real spherical acoustics (Ambisonics orders $\ell = 0..4$, radial filters, rigid/hollow spherical shells), how does the exact potential transfer $T_\ell(\eta) = \eta^\ell$ (`-6.02·ℓ dB/oct`) behave as a **physical spatial-to-spectral filterbank**?
  2. What real-world physical boundary-value examples (e.g., two-medium acoustic lens / seismic core-mantle refraction with $c_{\text{in}}/c_{\text{out}} = R/r$, viscoelastic plate damping $Q = \omega / 2\gamma$) best calibrate **mid-collapse coupling ($0 < \lambda < 1$)** between Chime's Eikonal Tank, Conductive Mesh, and the emerging 1D BitWave/ItWave signal?
  3. What is the cleanest mathematically defensible coupling law when both the 3D Conductive Mesh and 2D Eikonal Tank are active at mid-collapse?

### Shard 4 — 4-Bit Quantized Harmonic Dictionaries, Repunit / Cyclotomic Codes & Bit-Exact Integer DSP
- **Target fields / arXiv classes:** `cs.IT`, `math.NT`, `eess.SP`, low-bitwidth / 4-bit quantization (NF4, uniform mid-tread/mid-rise), integer sinusoidal/wavetable synthesis, cyclotomic/repunit polynomials, Walsh–Hadamard / Haar / dyadic transforms.
- **Core questions to answer:**
  1. What are the exact spectral distortion / SQNR limits of **4-bit mid-tread (`0x8`-centered) monotone-cubic interpolated wavetables** vs. zero-order-hold vs. linear interpolation across register widths $W \in \{16, 32, 64, 128, 256\}$ bits?
  2. Does our **Stride-$2^k$ Decimation $\equiv$ Repunit Multiplication** law ($R_W^{(2^k)} = R_w \cdot \frac{2^W-1}{2^w-1}$) connect to known literature in **cyclotomic filterbanks, polyphase decimation, or shift-register sequences**—and does it reveal additional zero-trig bitwise operations (e.g., exact bitwise FM, ring modulation, or integer half-band filtering in BitWave)?
  3. How can BitWave's exact integer differential (`A − B`, `A ⊕ B`) quantify 4-bit quantization error against ItWave's dBFS null-test bench?

### Shard 5 — Real-World Scientific Time-Series & Harmonic Fingerprints (Public Datasets)
- **Target fields / databases:** LIGO/GWOSC gravitational-wave chirps (`gr-qc`, `astro-ph.IM`), PhysioNet ECG/EEG Morlet wavelets (`q-bio.QM`), bioacoustics (whale/bird narrowband tonal contours), pulsar/cyclostationary radio signals, structural-biology normal-mode/vibrational spectra (`PDB` / `NMA`).
- **Core questions to answer:**
  1. Select **3 concrete, open-access real-world signals** whose physics naturally aligns with the triad's primitives (e.g., a binary inspiral chirp for Morlet + `Floor T` Zoom + `Clef` octave escalation; an arrhythmia/EEG spindle for `±r` Cavity/Shell splitting; a tonal bioacoustic call for sparse-outline narrowband transmission).
  2. For each signal, show what **new diagnostic or compression insight** emerges when viewing it simultaneously across Chime (3D vessel + twins), BitWave (1D 4-bit register + differential), and ItWave (2D STFT/PCM + dBFS null).

### Shard 6 — Ultra-Low-Bitrate Parametric Additive "Seed DNA" vs. Modern Audio/Visual Codecs
- **Target fields / arXiv classes:** `cs.SD`, `eess.AS`, Sinusoidal Modeling (McAulay–Quatieri / SMS), Gabor frames, Differentiable DSP (DDSP), neural audio codecs (EnCodec / DAC) vs. interpretable analytical coding.
- **Core questions to answer:**
  1. How does a **~48-byte deterministic Parametric Seed DNA** (closed-form Schroeder minimum-crest / Morlet harmonic bank + `Phase φ` P-family automation lane + `dyadic` octave state) compare in bitrate, latency, interpretability, and physical-channel robustness against standard sinusoidal modeling and low-bitrate neural codecs?
  2. What minimal basis functions (beyond `schroederCos/Sin` and `morletBank`) would give the Chime's Patch Bay (`x(t), y(t), z(t)`) maximum expressive coverage per byte inside ItWave's 64-byte Slot-0 acoustic preamble?

---

## 3. Mandatory Numeric Verification Contract (Run Against `js/engine.js`)

Any swarm worker or fresh session MUST verify every proposed real-world example directly against the live engine in `"C:\Users\trevor\Documents\Ramanujan Sphere"` using Node (zero build, zero dependencies):

```javascript
const { engine: Engine } = require('./js/engine.js');

// 1. Verify radial sine/cosine monad & cavity/shell split
const monad = Engine.crossDimensionalMonad({ r: 1.0, rIn: 0.5 }, { M: 16, N: 3 });

// 2. Verify bitwise octave-tiling & unified 4-exponent dyadic pipeline
const fam   = Engine.bitwaveOctaveFamily('sine', 256, 3);
const dy    = Engine.dyadicScaleState({ r: 1.0, rIn: 0.5, f: 2, clefRoundM: 2, sentinelOctave: 8, floorTimeOct: -8, xiLock: true }, { widthBits: 256 });

// 3. Verify dual-quadrature collapse + Phase-phi P-family conductor
const col   = Engine.cavityCollapseProfile({ r: 1, rIn: 0.45, amp: 1, f: 2, phaseRad: 0, formulas: { x: 'r*morlet(u*3.2,6*f,phase,1)', y: 'r*morletIm(u*3.2,6*f,phase,1)', z: 'r*u' } }, { lambda: 1, kappa: 1, matchCycles: true, widthBits: 256 });
const pfam  = Engine.pFamilyPhaseState({ phaseRad: Math.PI / 2 }, 0, { widthBits: 64 });

// 4. Verify physical channel Gabor compliance, Parseval RMS & stpg-vec/1 export
const pkt   = Engine.buildTriadPacket({ r: 1, rIn: 0.45, f: 2, clefRoundM: 1, orderN: 19, collapseLambda: 0.5, attractKappa: 0.8 }, { widthBits: 256, laneMode: 'collapse' });
const vec   = Engine.exportStpgVec({ r: 1, rIn: 0.45, f: 1, formulas: { x: 'r*cos(TAU*f*t)', y: 'r*sin(TAU*f*t)', z: '0' } }, { profile: 'radio-narrow', rows: 128, slotDur: 0.25, frameCount: 4 });
const fork  = Engine.fourierTuningFork({ profile: 'mobile-air', rows: 64, slotDur: 0.25 });
```

---

## 4. Required Deliverable Structure for Every Case Study

For each real-world example returned by the swarm, require this exact 5-part card:

1. **Citation & Grounding:** Exact paper title, authors, year, arXiv ID / DOI, or public dataset URL (verified via tool call — no guesses).
2. **Triad Parameter Mapping:** Concrete JSON block mapping physical quantities to Chime (`r, rIn, f, clefRoundM, lcsReduce, sentinelOctave, floorTimeOct, collapseLambda, attractKappa, phaseRad, orderN, formulas`), BitWave (`widthBits, shape/hex, octave k, laneOp`), and ItWave (`profile, freqAxis, domain, rows, slotDur`).
3. **Engine Verification Output:** Exact numbers returned by running the §3 Node harness (including `gaborCompliant`, `nullDb`, `nullDbI`, `rms`, `recommendedWidthBits`, `aliased`, `quadrant`, `bitShiftK`).
4. **Why the Triad Wins Here:** Concrete efficiency, compression ratio, SNR, or analytical-lens gain over naive raw STFT/WAV workflows.
5. **Honest Physical Limits & Failure Modes:** Where Gabor uncertainty, Nyquist aliasing (`cycles > W/8`), 4-bit noise floor (~24 dB SQNR), `float32` dynamic range, or reverberation/CFL stability breaks the mapping.
