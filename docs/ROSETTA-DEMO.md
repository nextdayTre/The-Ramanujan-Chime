# The Ramanujan Chime — Rosetta Demo Guide

> **A Unified Control Surface for Musicians, DSP Engineers, and Scientific Researchers.**
>
> This guide translates the musical and synthesizer intuition behind **The Ramanujan Chime**
> into its exact mathematical, PDE, and spectral-geometry primitives—so sound designers feel
> immediately at home while physicists, chemists, and ML researchers can inspect the live
> `float32` invariants, explore coupled dynamics interactively, and extend the models.

---

## 1. The Core Thesis

Musicians have spent decades perfecting **real-time interactive control surfaces** for coupled
nonlinear dynamical systems (modular LFO matrices, gates, feedback taps, interferometric
phase nulls). Researchers typically study Graph Laplacians, Eikonal wavefronts, spherical
harmonics, and conformational relaxation through **offline scripts and batch runs**.

**The Ramanujan Chime** puts both worlds onto one deterministic, zero-build `float32`
instrument (`js/engine.js`, shared verbatim between the live WebGL browser stage and Node
CLI / MCP tools):

- **No manual-click silos:** The 3D Conductive Laplacian Mesh (Stage 5C), 2D Viscoelastic
  Eikonal Wave Tank (Stage 5B), and Archimedes Differential Slice are all unified under
  **`5 · Mod & Logic`** (32 LFO-routable targets, 19 live feedback taps).
- **Two-way physics, not decoration:** Trajectories sculpt the conductive mesh locally, the
  mesh's surface gradient pulls trajectories back into folded equilibria, and 3D crossings
  couple bidirectionally with the 2D refractive Eikonal Tank.
- **Honest scientific framing:** Biological and conformational analogies (helical supercoiling,
  β-barrel lattices, energy-landscape annealing) are presented as **spectral morphogenesis and
  coupled PDE primitives**—a physical-computing intuition pump, not a claim that literal
  biochemistry runs on free-space `float32` acoustics.

---

## 2. The Dual-Vocabulary Rosetta Table

| Musical / Synth Intuition | Mathematical / Physical Primitive | Live Implementation (`js/engine.js`) |
|---|---|---|
| **Hollow Vessel (`R`, `r`) & Epicenter Oscillator** | Odd-parity spherical standing mode ($f(-r) = -f(r)$) with central node; parametric cavity pumping | `V = 4/3·π(R³ − r³)`, `η = r/R = sin ψ`, `cos ψ = √(1 − η²)` (`crossDimensionalMonad`) |
| **Two-Way `Fold χ ∈ [−1, +1]` (Nodal ↔ Crest)** | Bipolar filament–membrane coupling with effective potential $V_{\text{eff}} = \pm\tfrac{1}{2}u^2$ on $S^2$ | `injectTrajectoryDrive` (Trace → Mesh) + `foldTrajectoryOnMesh` (Mesh → Trace via exact tangent gradient $\nabla_{S^2} u$) |
| **Subtractive Nodal Fold (`χ < 0`) vs. Additive Crest Lock (`χ > 0`)** | 3D Chladni nodal-valley relaxation ($-\nabla_{S^2}(\tfrac{1}{2}u^2)$) vs. antinodal ridge locking ($+\nabla_{S^2}(\tfrac{1}{2}u^2)$) | Unwarped free orbit stays visible as a faint ghost reference (`foldGhostLine`) to measure displacement |
| **`Mesh Wave ↔ Heat` (`0..1`)** | Convex PDE regime blend: hyperbolic normal modes ($\partial_t^2 u = -c^2 L u$) ↔ parabolic gradient-descent annealing ($\partial_t u = -D L u$) | `createSphericalWireframeGraph.step({ modeBlend })` (CFL-stable across `[0, 1]`) |
| **`Mesh Hold Gate` + `Mesh Excite`** | Potential storage ($\tfrac{1}{2} u^T L u$) + kinetic snap-back release ($\tfrac{1}{2}\|\dot{u}\|^2$) driven by playhead virtual bow | `conductiveMeshFrame` (`conductiveHoldGate`, `meshExcite`) |
| **Conductive Wire Telemetry (`ℓ`, Regime, Fold %)** | Orthonormal 25-band spherical harmonic decomposition ($Y_\ell^m, \; \ell = 0..4$) + energy flow $\dot{E}$ | `decomposeSH()` → `Monopole / Dipole / Quadrupole / Octupole·Quadray / Hexadecapole` + `PUMPING / RINGING / ANNEALING / LOCKED` |
| **Eikonal Tank (`Osmosis ↔ Wavefold`, `Refract α`)** | 2D CFL-stable two-medium wave PDE ($\nabla \cdot (c^2 \nabla u)$) with Snell contrast $c_{\text{in}}/c_{\text{out}} = R/r$ | `createViscoelasticTank` + `coupleMeshToTank` (3D slice crossings ⇄ 2D wavefield) |
| **Archimedes `Null ↔ Mod ↔ Sum`** | Continuous cross-dimensional differential interferometry (`−∞ dB` null residual ↔ ring carrier ↔ `+6 dB` constructive sum) | `archimedesSliceSpec({ diffMorph })` + `tap_archDiff` |
| **`Dim 4^d` (`Collapse λ` ↔ `Order N`)** | Holographic multi-scale dimensional resolution scaling $N(d) = 4^d$ ($d = 3 - 2\lambda \in [1, 3]$) | `dimensionalOrderN(λ)`: $4^1 = 4$ ($V_4$ spine) → $4^2 = 16$ (hex slice) → $4^3 = 64$ ($R_{64}$ barrel) |
| **`Phase 4D β` (`−180°..+180°`, Serum-2 Frame Flip)** | Unitary analytic Hilbert phase rotation in $\mathbb{C}^2$: $S_d(N; \beta) = A_d(e^{i\theta}, e^{i\beta})$, with boundary-ramp detrending (zero endpoint horn) and exact 4D norm conservation | `hilbertQuadrature` + `rotatePhase4D` (`+0°` Cyan RHCP ↔ `±90°` Gold Planar Wall ↔ `±180°` Magenta LHCP Invert) + `tap_polarity4d` |
| **`Fluid Roll` (`0..1`, Trackball on Floor Hinge)** | Two-way $\mathrm{SU}(2)$ rolling kinematics around fixed epicenter: Tank slope $\nabla u(0,0)$ torques the hollow sphere (inertia $\mu_I(\eta) = \frac{1-\eta^5}{1-\eta^3}$, scaled by Floor Depth, Gain & Octave Radiance $\Phi$), while rolling $\boldsymbol{\omega}$ pushes an odd-parity dipole wake back into the Tank | `hollowSphereInertiaRatio` + `stepTrackballRoll` + `tap_rollSpeed` (`Roll \|ω\|`) |

---

## 3. Three Curated Showcase Presets (Zero Manual Clicks)

Start the local server (`python -m http.server 8080 --bind 127.0.0.1`) and open any preset
directly from the dropdown under **`Rosetta Demos (Two-Way & 4^d)`** or via its deeplink:

### Demo 1 — `Seed ↔ Barrel Unfolding — N(d) = 4^d` (`preset=16`)
- **URL:** `http://127.0.0.1:8080/?preset=16`
- **What to watch:** `LFO 1` continuously breathes `Collapse λ` between $d = 1$ and $d = 3$
  while the **`Dim 4^d`** operator locks `Order N` onto $N(d) = 4^d$ (`5 ↔ 16 ↔ 64`).
  - At **$d = 1$ ($N = 5$, prime):** the system compresses into a minimal 1D/2D polygonal spine
    locked to its BitWave register.
  - At **$d = 3$ ($N = 64$, highly composite):** it blooms into a woven 3D hollow barrel,
    flashing through a commensurate cylindrical crystal lattice where parallel sub-orbits align
    into clean harmonic waves on `1 · Scopes`, while bipolar `Fold χ` gently sculpts the
    Conductive Laplacian Mesh around it.

### Demo 2 — `DNA Supercoil & Nodal Fold — Klein Cos ↔ χ` (`preset=17`)
- **URL:** `http://127.0.0.1:8080/?preset=17`
- **What to watch:** Parametric cavity pumping (`LFO 1 → R`, `LFO 2 → r`) + two-clef
  `Klein Cos` torsion winds and unwinds a double-helical trajectory through the pinched
  Conductive Laplacian Mesh. `LFO 2` sweeps bipolar **`Fold χ`** smoothly across `0`—watch the
  folded helix peel away from its faint unwarped ghost orbit as it flips polarity between
  **Subtractive Nodal Folding (`χ < 0`)** and **Additive Crest Locking (`χ > 0`)**, while the
  telemetry strip reports live $\ell$-mode symmetry and energy regime.

### Demo 3 — `Unified PDE Anneal — Mesh ⇄ Eikonal Tank ⇄ Slice` (`preset=18`)
- **URL:** `http://127.0.0.1:8080/?preset=18`
- **What to watch:** The complete closed-loop PDE ecosystem running autonomously:
  - `LFO 1 → Fold χ` (two-way filament–membrane coupling on a 3D Analytic Morlet wave packet)
  - `LFO 2 → Mesh Wave ↔ Heat` (excites hyperbolic normal modes, then anneals via parabolic heat diffusion)
  - `LFO 3 (Gate == 0x8) → Mesh Excite` (automated 3D virtual bow on zero-crossings)
  - `Tap: Mesh uᵀLu → Tank Excite` (3D Dirichlet tension drives 2D refractive Eikonal Tank ripples)
  - `Tap: Mesh Mode ℓ → Arch Null ↔ Sum` (dominant spherical-harmonic symmetry steers Archimedes differential interferometry)

---

## 4. Headless Inspection & Agent Verification (CLI / MCP)

Researchers and AI agents can inspect every preset headlessly with zero browser overhead:

```powershell
# Inspect Preset 16 (Seed <-> Barrel Unfolding) in headless float32
node agent/cli.mjs analyze_patch --preset 16 --samples 128 --json

# Inspect Preset 18 (Unified PDE Anneal) state projection
node agent/cli.mjs state --preset 18 --json

# Run all unit tests (including two-way PDE folding, 4^d scaling, and ModMatrix unification)
node --test
```
