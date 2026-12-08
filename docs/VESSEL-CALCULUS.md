# The Vessel Calculus

### Deriving The Ramanujan Chime from a Single Seed: Derivatives, Multitudes, and Time-Zoom Granularity of $V = \frac{4}{3}\pi(R^3 - r^3)$

> **Thesis.** Just as [`HARMONY_ENGINE.md`](../HARMONY_ENGINE.md) proves that the *Syzygy Twin* and the *Phasor Trace* are two faces of one complex object ($\lambda^k + \bar\lambda^k = 2\,q^{k/2}\cos(k\phi)$), this paper shows that the **radial vessel physics of The Ramanujan Chime** — conserved volume (`Lock V`), the radial Jacobian $\eta^2$, Archimedes' constant-area slice, the Dual-Sphere resonance triad (`OSC A : OSC B : Wall`), the antipodal $\pm 8\pi$ null, Sentinel octave scaling, integer-cube prime & Taxicab locks, and multi-scale time-zoom observation — all descend from **one seed expression**:
>
> $$V(R, r) \;=\; \frac{4}{3}\pi\big(R^3 - r^3\big)$$
>
> Rather than stacking independent formulas, gauges, and alert widgets on top of the instrument, every radial state and modulation across arbitrary scales is governed by three orthogonal operations on that single seed:
> 1. **Derivatives** of $V$ (spatial $\partial_R, \partial_r$ and unit-time $\dot{V}/V$),
> 2. **Multitudes** of $V$ ($2V, 3V, \dots, (N+1)V$ and base-8 Sentinel shells $d_\sigma \cdot 8^\sigma V_0$), and
> 3. **Observer Time-Zoom** ($t(\tau) = t_0 + T\tau$, RX 11-style granularity — distinct from audio time-stretch).

---

## 0. Notation and Conventions

| Symbol | Definition | Role in The Ramanujan Chime |
| :--- | :--- | :--- |
| $V_0$ | $\frac{4}{3}\pi$ | Unit-sphere volume quantum (`R = 1, r = 0`). |
| $V(R, r)$ | $\frac{4}{3}\pi(R^3 - r^3) = V_0(R^3 - r^3)$ | Hollow-sphere carrier vessel (`Engine.shellMetrics`). |
| $v$ | $R^3 - r^3 = V / V_0$ | Dimensionless cubic volume count (integer when $R, r \in \mathbb{Z}$). |
| $\eta$ | $r / R \in [0, 1)$ | Cavity-to-carrier radius ratio (`0` = solid ball, $\to 1$ = thin shell). |
| $\alpha$ | $R / r = 1/\eta$ | Dual-Sphere pitch / time-stretch ratio (`OSC B / OSC A`). |
| $\Delta$ | $R - r = R(1 - \eta)$ | Shell wall thickness (`Wall` mode $\propto 1/\Delta$). |
| $\sigma$ | $\mathbb{Z}$ | Unseen Sentinel radius octave ($R_{\text{sent}} = R \cdot 2^\sigma$, volume $\times 8^\sigma$). |
| $m$ | $\mathbb{Z}_{>0}$ (or $N + 1$) | Volume multitude ($mV$ stacked or composite vessel). |
| $(t_0, T)$ | $t(\tau) = t_0 + T\tau,\;\tau \in [0, 1]$ | RX 11 observer time-zoom window ($T = 2^\zeta$, granularity without stretching). |
| $\Lambda_{\text{obs}}$ | `max_observable_cycles` (`SAMPLES / 2`) | Subjective observer horizon (*The Edge to Infinity*). |

All numeric evaluations in the Chime execute through the single `float32` (`Math.fround`) and `BigInt` core in [`js/engine.js`](../js/engine.js).

---

## 1. The Spatial Derivative Ladder of $V = \frac{4}{3}\pi(R^3 - r^3)$

Treat $V(R, r) = \frac{4}{3}\pi(R^3 - r^3)$ as the **natural resonance potential** of the hollow cavity. Taking successive partial derivatives with respect to outer radius $R$ and inner cavity radius $r$ produces a closed four-rung ladder that terminates cleanly at order 4:

| Order | Exact Derivative | Generated Invariant in The Ramanujan Chime |
| :--- | :--- | :--- |
| **0th** | $V = \frac{4}{3}\pi(R^3 - r^3)$ | **Conserved Shell Energy (`Lock V`):** Holding $V = V_0 R_0^3$ defines the isochoric manifold $R(r) = (r^3 + R_0^3)^{1/3}$. |
| **1st** | $\partial_R V = 4\pi R^2,\quad \partial_r V = -4\pi r^2$ | **Boundary Flux, Jacobian $\eta^2$, and Archimedes' Ring:** Surface areas $A_{\text{out}}, -A_{\text{in}}$; isochoric rate $dR/dr\|_V = \eta^2$; uniform-shift derivative $(\partial_R + \partial_r)V = 4\,A_{\text{ring}}$. |
| **2nd** | $\partial_R^2 V = 8\pi R,\quad \partial_r^2 V = -8\pi r$ | **Great Circles, Shell Wall & Full Modal Triad:** Circumferences $2\pi R, 2\pi r$; ratio $\alpha = R/r$; wall thickness $\Delta = R - r$; full Dual-Sphere triad $1/R : 1/r : 1/\Delta$. |
| **3rd** | $\partial_R^3 V = +8\pi,\quad \partial_r^3 V = -8\pi$ | **Pure $\pi$ Carrier & Antipodal Null:** Both radii vanish, leaving $\pm 8\pi$ anchored to `π_f32 = 0x40490FDB`, summing identically to $0$. |
| **4th** | $\partial^4 V \equiv 0$ | **Exact Closure:** Zero higher-order spatial drift. |

### 1.1 Proof of the Key Rungs

1. **Isochoric Jacobian (`Lock V`, 1st derivative):**
   On a constant-volume contour ($dV = 0$):
   $$dV = \frac{\partial V}{\partial R}\,dR + \frac{\partial V}{\partial r}\,dr = 4\pi R^2\,dR - 4\pi r^2\,dr = 0 \quad\Longrightarrow\quad \boxed{\left.\frac{dR}{dr}\right|_{V} = -\frac{\partial_r V}{\partial_R V} = \frac{r^2}{R^2} = \eta^2 = \frac{A_{\text{in}}}{A_{\text{out}}}}$$

2. **Archimedes' Constant-Area Slice Theorem (1st directional derivative):**
   Moving both spheres outward together at fixed wall thickness ($\delta R = \delta r$, directional operator $\partial_R + \partial_r$) gives:
   $$\boxed{(\partial_R + \partial_r)V \;=\; 4\pi(R^2 - r^2) \;=\; 4\,A_{\text{ring}}(z) \qquad (\forall\,|z| \le r)}$$
   where $A_{\text{ring}}(z) = \pi\big((R^2 - z^2) - (r^2 - z^2)\big) = \pi(R^2 - r^2)$ is the constant cross-sectional ring area across the cavity plateau $[-r, +r]$ (`Engine.sphereResonance`).

3. **The Entire Dual-Sphere Resonance Triad from $V^{(2)}$ Alone:**
   Because the mixed partial vanishes ($\partial_R \partial_r V = 0$), the two pure second derivatives carry the outer circumference ($8\pi R$), inner circumference ($-8\pi r$), and their sum carries the wall thickness ($\partial_R^2 V + \partial_r^2 V = 8\pi(R - r) = 8\pi\Delta$). Taking reciprocals yields the exact $\ell = 0$ radial breathing-mode triad (`OSC A : OSC B : Wall`):
   $$\boxed{\frac{8\pi}{\partial_R^2 V} \;:\; \frac{8\pi}{-\partial_r^2 V} \;:\; \frac{8\pi}{\partial_R^2 V + \partial_r^2 V} \;=\; \frac{1}{R} \;:\; \frac{1}{r} \;:\; \frac{1}{R - r} \;=\; k_1^{\text{out}} : k_1^{\text{in}} : k_1^{\text{shell}}}$$
   Meanwhile, the negative ratio of the second derivatives recovers the exact time-stretch / interval ratio:
   $$\alpha \;=\; -\frac{\partial_R^2 V}{\partial_r^2 V} \;=\; \frac{R}{r}$$
   And any **Guitar-Tuner detuning residual** (`detuneCents`) is simply the logarithmic distance of this $V^{(2)}$ ratio from its nearest simple rational lock $p/q$:
   $$\delta_{\text{cents}} \;=\; 1200\log_2\!\left(\frac{\alpha}{p/q}\right)$$

4. **Pure $\pi$ & Antipodal Null (3rd derivative):**
   $$\partial_R^3 V + \partial_r^3 V \;=\; (+8\pi) + (-8\pi) \;=\; 0$$
   Outer carrier and inner cavity separate into an exact antipodal null pair whose magnitude is purely $8\pi$, linking directly to the `float32` $\pi$ anchor (`0x40490FDB`) locked by Ramanujan's $1/\pi$ series at $k = 0$.

---

## 2. Unit-Time Modulations ($\dot{V}/V$), Cubic Perturbation & The Ramanujan Series Link

Factor $V(R, r)$ into **external scale** ($R^3$) and **internal cavity shape** ($1 - \eta^3$):

$$V(R, r) \;=\; \frac{4}{3}\pi\,R^3\,(1 - \eta^3)$$

Taking the natural logarithm separates the three physical layers additively:

$$\ln V \;=\; \underbrace{\ln\!\left(\frac{4}{3}\pi\right)}_{\pi\text{ carrier}} \;+\; \underbrace{3\ln R}_{\text{Scale / Sentinel Clef }\sigma} \;+\; \underbrace{\ln(1 - \eta^3)}_{\text{Cavity Shape / Tuning}}$$

### 2.1 The Master Unit-Time Modulation Equation

Differentiating $\ln V(t)$ with respect to unit time $t \in [0, 1]$ yields **one exact modulation law** governing every continuous deformation $(R(t), r(t))$ of the vessel:

$$\boxed{\frac{\dot{V}(t)}{V(t)} \;=\; 3\,\frac{\dot{R}(t)}{R(t)} \;-\; \frac{3\eta(t)^2}{1 - \eta(t)^3}\,\dot{\eta}(t)}$$

Every dynamical regime in the Chime is a special case of this one identity:

1. **Natural Conserved Resonance (`Lock V`, $\dot{V} \equiv 0$):**
   The two terms cancel identically ($3\dot{R}/R = \frac{3\eta^2}{1-\eta^3}\dot{\eta}$, equivalently $\dot{R} = \eta^2 \dot{r}$). The vessel breathes at constant volume energy while its internal tuning sweeps at instantaneous octave velocity:
   $$\frac{d}{dt}\log_2 \alpha(t) \;=\; -\frac{\dot{\eta}(t)}{\eta(t)\ln 2}$$
2. **Pure Homothetic / Sentinel Scale Drift ($\dot{\eta} \equiv 0$):**
   Only the first term is active:
   $$\frac{\dot{V}}{V} \;=\; 3\,\frac{\dot{R}}{R} \;=\; 3\ln(2)\,\dot{\sigma}$$
   Global scale and pitch shift together while every internal chord ratio (`OSC A : OSC B : Wall`) remains strictly invariant.
3. **Driven / Perturbed Cavity ($\Delta V(t)$):**
   Expanding $V(R_0 + \delta R(t),\, r_0 + \delta r(t))$ around any resting equilibrium $(R_0, r_0)$ **terminates identically at order 3** (zero infinite Taylor remainder):
   $$\Delta V(t) \;=\; \underbrace{4\pi\big(R_0^2\delta R - r_0^2\delta r\big)}_{\text{1st-order linear flux}} \;+\; \underbrace{4\pi\big(R_0\delta R^2 - r_0\delta r^2\big)}_{\text{2nd-order curvature}} \;+\; \underbrace{\frac{4}{3}\pi\big(\delta R^3 - \delta r^3\big)}_{\text{3rd-order self-similar vessel}}$$
   The cubic nonlinear correction is literally a miniature hollow sphere formed by the modulation amplitudes $(\delta R, \delta r)$ themselves.

### 2.2 The Hypergeometric Link to Ramanujan's $1/\pi$ Series

Inverting the constant-volume law $V = \frac{4}{3}\pi R^3(1 - \eta^3) = \frac{4}{3}\pi R_0^3$ for the breathing outer radius $R(\eta)$ produces a classical **hypergeometric series** ${}_1F_0(\tfrac{1}{3};\,;\,\eta^3)$ in the cavity volume fraction $\eta^3 = V_{\text{cavity}} / V_{\text{outer}}$:

$$\boxed{R(\eta) \;=\; R_0\big(1 - \eta^3\big)^{-1/3} \;=\; R_0 \sum_{k=0}^{\infty} \frac{(1/3)_k}{k!}\,\eta^{3k} \;=\; R_0\left(1 + \frac{1}{3}\eta^3 + \frac{2}{9}\eta^6 + \frac{14}{81}\eta^9 + \dots\right)}$$

where $(a)_k = a(a+1)\cdots(a+k-1)$ is the rising Pochhammer symbol — the same hypergeometric building block underlying Ramanujan's 1914 modular $1/\pi$ series (`Engine.ramanujanSeries`). At the Chime's default $\eta = 0.45$ ($\eta^3 = 0.091125$):
- $k = 0..2$ already reaches `1.032220` vs. exact `1.032362` (relative error $\approx 0.014\%$),
- $k = 0..3$ reaches `1.032351` (relative error $\approx 0.001\%$),
- matching Ramanujan's design philosophy: **one compact anchor state plus rapidly decaying corrections**, rather than disconnected meters.

---

## 3. Multitudes of $V$: Telescoping $(N+1)V$, Base-8 Sentinel Shells, Cuban Primes & `1729`

Derivatives look *inside* a single vessel $V$. **Multitudes** ($2V, 3V, \dots, mV$, up to $(N+1)V$ for immense prime chimes) build *outward* from the exact same seed.

### 3.1 Telescoping Equal-Volume Shells & Duality with $\partial_R V$

Stack $m = N + 1$ concentric hollow shells of equal volume $V_0 = \frac{4}{3}\pi$ ($r_0 < r_1 < \dots < r_m$):

$$\sum_{k=1}^{m} \frac{4}{3}\pi\big(r_k^3 - r_{k-1}^3\big) \;=\; \frac{4}{3}\pi\big(r_m^3 - r_0^3\big) \;=\; m V_0, \qquad r_k \;=\; \big(r_0^3 + k\big)^{1/3}$$

- All internal boundaries telescope cleanly, leaving one outer-minus-inner vessel.
- Stepping from $N \cdot V_0$ to $(N + 1) \cdot V_0$ adds a skin of thickness:
  $$\Delta_m = r_m - r_{m-1} \approx \frac{1}{3 r_m^2} = \frac{V_0}{\partial_R V}\Big|_{r_m}$$
  Thus **discrete $+1V$ multitude addition** and the **1st spatial derivative $\partial_R V = 4\pi R^2$** are exact inverses of each other.

### 3.2 Base-8 (Octal) Sentinel Volume Shells & The `secp256k1` Vessel

Under our dyadic Sentinel register (`Engine.sentinelRegister`), stepping radius by $+1$ octave ($R \mapsto 2R$, shifting only the `float32` exponent with **0-bit mantissa drift**) multiplies volume by **$2^3 = 8$**.

Therefore, **base-8 is the native volume radix of the Sentinel hierarchy**:
- Between Sentinel octave $\sigma$ and $\sigma + 1$, local multitudes **$1V, 2V, 3V, 4V, 5V, 6V, 7V$** (or balanced signed shells $d_\sigma \in \{-4, \dots, +4\}$, where negative terms are nested inner cavities) fill the exact 3-bit cubic span.
- Any enormous integer multitude $M \cdot V_0$ decomposes uniquely across concentric Sentinel octaves:
  $$M \cdot V_0 \;=\; \sum_{\sigma \ge 0} d_\sigma \cdot \big(8^\sigma V_0\big)$$

**Worked Example — `secp256k1`'s 256-Bit Prime Field Order:**
The prime already living in Tab 3 (`Frobenius`) of [`js/engine.js`](../js/engine.js) is:
$$p_{\text{secp256k1}} \;=\; 2^{256} - 2^{32} - 977$$
Writing $256 = 3 \cdot 85 + 1$ gives $2^{256} = 2 \cdot (2^{85})^3 = 2 \cdot 8^{85}$. In Vessel Calculus, $p_{\text{secp256k1}} \cdot V_0$ is literally:
- a **$2V$ outer vessel at Sentinel radius octave $\sigma = 85$**,
- minus a nested **inner cavity** of volume $2^{32} + 977$ (cavity radius ratio $\eta = r/R = \big((2^{32}+977)/2^{256}\big)^{1/3} \approx 2^{-224/3} \approx 2^{-74.67}$)!

### 3.3 Integer-Cube Factorization, Cuban Primes, and Taxicab `1729`

Factor the normalized volume count $v = R^3 - r^3$:

$$\boxed{R^3 - r^3 \;=\; \underbrace{(R - r)}_{\text{Shell Wall }\Delta} \cdot \underbrace{(R^2 + Rr + r^2)}_{\text{Hexagonal / Eisenstein Norm}}}$$

**Unit-Wall Prime Theorem.** For positive integers $R > r \ge 1$, both factors are positive integers, so $v = R^3 - r^3$ can be prime **only when shell wall thickness $\Delta = R - r = 1$**:

$$P \;=\; (r + 1)^3 - r^3 \;=\; 3r^2 + 3r + 1 \qquad (\text{Cuban primes / centered hexagonal numbers})$$

This single condition immediately hits the exact landmark primes of The Ramanujan Chime:
- $r = 1, R = 2 \implies 2^3 - 1^3 = \mathbf{7}$ (the curve constant $b = 7$ in `secp256k1`'s $y^2 = x^3 + 7$),
- $r = 2, R = 3 \implies 3^3 - 2^3 = \mathbf{19}$ (the Chime's default `Order N = 19`!),
- $r = 3, R = 4 \implies 4^3 - 3^3 = \mathbf{37}$,
- $r = 4, R = 5 \implies 5^3 - 4^3 = \mathbf{61}$ (highest prime inside the Order-$N$ slider range `[5..64]`),
- $r = 6, R = 7 \implies 7^3 - 6^3 = \mathbf{127} = 2^7 - 1$ (simultaneously a Cuban prime and a Mersenne prime!).

**Ramanujan's Taxicab `1729` Hollow-Sphere Isomorphisms:**
1. **Product of two unit-wall shells:**
   $$1729 \;=\; 19 \times 91 \;=\; (3^3 - 2^3)(6^3 - 5^3) \qquad (\text{with } 91 = 6^3 - 5^3 = 4^3 + 3^3)$$
2. **Isochoric (`Lock V`) twin vessels:**
   Rearranging $12^3 + 1^3 = 10^3 + 9^3 = 1729$ gives the exact difference-of-cubes identity $12^3 - 10^3 = 9^3 - 1^3 = 728$. Normalized by $12$ into the Unit Vessel ($R \le 1$):
   - **Thin Shell A:** $R_A = 1.00,\quad r_A = \frac{5}{6} \approx 0.8333$
   - **Thick Core B:** $R_B = \frac{3}{4} = 0.75,\quad r_B = \frac{1}{12} \approx 0.0833$
   - **Identical Conserved Volume:** $V_A = V_B = \frac{4}{3}\pi \cdot \frac{728}{1728} = \frac{4}{3}\pi \cdot \frac{91}{216}$

> **Honest Mathematical Boundary.** Only Cuban primes ($3r^2 + 3r + 1$) equal a single *integer*-radius difference $R^3 - r^3$. An arbitrary huge prime $P$ still lives cleanly inside Vessel Calculus either via continuous `Lock V` radius $R = (r^3 + P)^{1/3}$ or as a sparse signed Sentinel-shell sum $\sum d_\sigma 8^\sigma V_0$ (as with `secp256k1` above), snapping to an integer-radius lock (`★`) specifically when $P$ lies on the cubic lattice.

---

## 4. RX 11 Time-Zoom ($T$) as an Expression Vector

A critical physical distinction separates **modifying the chime** from **changing the observer's temporal granularity**:

| Control | Transform | What Changes | Physical Meaning |
| :--- | :--- | :--- | :--- |
| **Audio Time-Stretch** (`Stretch`, $\alpha = R/r$) | $f(t) \mapsto f(t/\alpha)$ or $\sigma_{\text{env}} \mapsto \alpha\sigma_{\text{env}}$ | **The signal itself** (pitch, duration, wavelet width). | Alters how fast or wide the chime physically rings. |
| **RX 11 Time-Zoom** (`Zoom T`, observer window) | $t(\tau) = t_0 + T\tau,\quad \tau \in [0, 1]$ | **Only the observation window** $[t_0, t_0 + T]$. | The giant $(N+1)V$ chime rings untouched; the observer slides granularity $T = 2^\zeta$ across unit viewport time $\tau$. |

### 4.1 Exact Modular Entry Phase (Zero `float32` Collapse at Giant Primes)

For any harmonic or prime frequency $M$ (even a 256-bit `BigInt`!) observed through time-zoom window $t(\tau) = t_0 + T\tau$:

$$\boxed{\phi(\tau) \;=\; \underbrace{\text{frac}(M \cdot t_0)}_{\text{Exact modular entry phase (Coda ROTR)}} \;+\; \underbrace{(M \cdot T)}_{\text{Effective cycles in view}}\,\tau}$$

- Reducing $M \cdot t_0 \pmod 1$ in exact arithmetic *before* entering `float32` prevents catastrophic mantissa cancellation (naive `float64` multiplication of $2^{256} \times t_0$ destroys all fractional phase bits).
- Zooming $T$ down to $2^{-256}$ renders **one single cycle** of a 256-bit prime across $\tau \in [0, 1]$ at full 24-bit `float32` smoothness — using the exact same master formula!

### 4.2 Scale-Space Regimes Across $T$ (Same Master Formula)

Expanding the vessel state $V(t_0 + T\tau)$ around anchor time $t_0$:

$$V(t_0 + T\tau) \;=\; V(t_0) \;+\; \big(T\,\dot{V}(t_0)\big)\tau \;+\; \frac{1}{2}\big(T^2\,\ddot{V}(t_0)\big)\tau^2 + \dots$$

Sweeping $T$ cleanly traverses three perceptual regimes without altering the underlying chime:

1. **Macro Zoom ($M \cdot T > \Lambda_{\text{obs}}$, beyond *The Edge to Infinity*):**
   Fast micro-cycles exceed the observer's spatial Nyquist (`max_observable_cycles`) and coarse-grain into the **macro volume multitude $mV$**, smooth amplitude envelope, and slow `lcm` Round closures — just as RX 11 collapses dense audio samples into an envelope waveform at `12s`.
2. **Meso Zoom ($M \cdot T \sim 1 \dots 10^2$):**
   Standard quadrature trajectories, Dual-Sphere triad (`OSC A : OSC B : Wall`), and clockwork gear clicks (`gcd > 1`).
3. **Micro Zoom ($T \ll 1/f_{\text{slow}}$):**
   Slow vessel drift flattens into a crisp linear tangent $T\,\dot{V}(t_0)\tau$, while fine structure — a single $-1$ prime phase deficit, a single $+1V$ shell step, or Weierstrass micro-ripples — fills the entire unit viewport $\tau \in [0, 1]$ at full `float32` resolution, just as RX 11 reveals individual PCM sample dots at `16ms`.

---

## 5. Parallel Sends, Perspective Operators (`P / P̄ / −P / ~P`), and Master-Bus Coherence

Promoting a vessel multitude $V$ into an oriented state $\mathcal{P}$ closes the loop between **this paper** (radial vessel calculus) and **[`HARMONY_ENGINE.md`](../HARMONY_ENGINE.md)** (complex phasors and twins) — and turns the seed equation into an exact **parallel-processing bus architecture**.

### 5.1 The Seed Is Already a Parallel Differential Bus

Look again at the seed equation itself:

$$V(R, r) \;=\; \frac{4}{3}\pi\big(R^3 - r^3\big) \;=\; \underbrace{+\frac{4}{3}\pi R^3}_{\text{Send 1: Outer Carrier } (+P)} \;+\; \underbrace{\left(-\frac{4}{3}\pi r^3\right)}_{\text{Send 2: Inverted Cavity } (-P)}$$

Even before adding external tracks, the hollow sphere is already a **two-send differential bus**:
- When $r = R$, the two sends cancel identically ($V = 0$, exact audio polarity null).
- When $r = 0$, the inverted send is muted, leaving the dry solid sphere $V_{\text{out}}$.
- When $0 < r < R$, the hollow shell $V$ is the surviving **master-bus residual** — and equivalently the **complement (`NOT`)** of the inner cavity inside the outer carrier ($V_{\text{in}} + V_{\text{shell}} = V_{\text{out}}$).

### 5.2 The Complexified Seed $\mathcal{P}(t)$ & The Complex-Frequency Law

Pair the hollow vessel volume $V(t)$ with its angular phase $\theta(t)$ into **one unified complex state**:

$$\mathcal{P}(t) \;=\; V(t)\,e^{i\theta(t)} \;=\; \frac{4}{3}\pi\big(R(t)^3 - r(t)^3\big)\,e^{i\theta(t)}$$

Differentiating $\mathcal{P}(t)$ over unit time $t$ and dividing by $\mathcal{P}(t)$ unifies both foundational papers in **one line**:

$$\boxed{\frac{\dot{\mathcal{P}}(t)}{\mathcal{P}(t)} \;=\; \underbrace{\frac{\dot{V}(t)}{V(t)}}_{\substack{\text{Real: Vessel Calculus} \\ 3\frac{\dot{R}}{R} - \frac{3\eta^2}{1-\eta^3}\dot{\eta}}} \;+\; i\,\underbrace{\dot{\theta}(t)}_{\substack{\text{Imag: Harmony Engine} \\ \text{Instantaneous Freq }\omega(t)}}}$$

This is literally the **complex frequency $s = \sigma_{\text{rad}} + i\omega$ of the Laplace transform** (`HARMONY_ENGINE.md`):
- When `Lock V` holds ($\dot{V} = 0$), the real damping/growth rate vanishes ($\text{Re}(s) = 0$) — the chime rings as a **purely conservative, undamped oscillator** on the imaginary axis.
- When the vessel expands or contracts ($\dot{V} \neq 0$), the real part records the exact volumetric breathing / Sentinel scale rate, while the imaginary part records instantaneous angular frequency / tape varispeed.

### 5.3 Amorphous Seed, Coherent Perspectives (`P`, `−P`, `P̄`, `Both`, `~P`)

The four spatial-twin symmetries form the **Klein four-group** $V_4 = \{I, -I, C, -C\}$ acting on the single seed $\mathcal{P} = V e^{i\theta}$:

| Perspective / Send | Operator on $\mathcal{P}$ | Bus Sum / Effect | Role |
| :--- | :--- | :--- | :--- |
| **Main (`P`)** | $I(\mathcal{P}) = +V e^{+i\theta}$ | Dry carrier send | Reference state. |
| **Antipodal Null (`−P`)** | $-I(\mathcal{P}) = -V e^{+i\theta}$ | $\mathcal{P} + (-\mathcal{P}) = 0$ | Exact polarity inversion; summing dry `−P` with modulated wet `P` isolates the pure modulation delta $\Delta \mathcal{P}(t)$. |
| **Conjugate (`P̄`)** | $C(\mathcal{P}) = +V e^{-i\theta}$ | $E_+(\mathcal{P}) = \frac{1}{2}(\mathcal{P} + \overline{\mathcal{P}}) = V\cos\theta$ | Standing-wave real projection (Euler / Morlet / elliptic negation). |
| **Anti-Conjugate (`−P̄`)** | $-C(\mathcal{P}) = -V e^{-i\theta}$ | $E_-(\mathcal{P}) = \frac{1}{2}(\mathcal{P} - \overline{\mathcal{P}}) = iV\sin\theta$ | Pure quadrature / imaginary projection. |
| **Bitwise / Cavity `NOT` (`~P`)** | $\sim P = (2^N - 1) - P$ | $P + (\sim P) = 2^N - 1$ (`1111/F` full vessel) | Complement inside a bounded register or carrier ($V_{\text{in}} + V_{\text{shell}} = V_{\text{out}}$). |

**Why the seed can remain "amorphous" yet harmonically coherent on every observed state:**
1. **Orthogonal Resolution of the Identity:** The Conjugate/Quadrature bus projections satisfy:
   $$E_+^2 = E_+, \qquad E_-^2 = E_-, \qquad E_+ E_- = 0, \qquad E_+ + E_- = I$$
   and conserve total vessel energy identically (Parseval identity):
   $$|E_+ \mathcal{P}|^2 + |E_- \mathcal{P}|^2 \;=\; V(t)^2\cos^2\theta + V(t)^2\sin^2\theta \;=\; V(t)^2 \;=\; |\mathcal{P}(t)|^2$$
   No matter which perspective (`P`, `P̄`, `−P`, `Both`) an observer chooses, they are projecting the exact same underlying seed without losing or double-counting energy.
2. **Exact `+1` Bridge Between `NOT` (`~P`) and `Null` (`−P`):**
   In any $N$-bit discrete register (from the 4-bit orbit `0x0..0xF` to 256-bit BitWave/Frobenius registers):
   $$-P \;\equiv\; (\sim P) + 1 \pmod{2^N} \quad\Longrightarrow\quad \boxed{(-P) - (\sim P) \;\equiv\; +1 \pmod{2^N}}$$
   `P + (~P)` saturates to the full outer vessel (`1111/F`), while `P + (−P)` wraps past the boundary by **one single unit quantum (`+1`)** into exact modular `0` (`Null`) — the exact same `±1` quantum that separates an even Clef carrier $E$ from an adjacent prime $P = E - 1$ and separates $N \cdot V_0$ from $(N + 1)V_0$.

### 5.4 Summing Parallel Modulated Sends Back to One Master Bus & Delta Validity

Split the seed into $K$ parallel sends (like DAW parallel FX buses or `ChimeRack` slots `A..H`), each applying a perspective operator $\mathcal{O}_j \in \{I, -I, C, -C, \sim\}$, weight $w_j$, and independent modulation $(V_j(t), \theta_j(t))$, then sum back onto **one master bus**:

$$\mathcal{B}(t) \;=\; \sum_{j=1}^{K} w_j\,\mathcal{O}_j\big(\mathcal{P}_j(t)\big), \qquad V_{\text{bus}}(t) = |\mathcal{B}(t)|, \qquad \theta_{\text{bus}}(t) = \arg\mathcal{B}(t)$$

**Three Exact Validity & Coherence Laws for the Master Bus:**
1. **Linearity of the Unit-Time Delta (Parallel Processing Equivalence):**
   $$\boxed{\dot{\mathcal{B}}(t) \;=\; \sum_{j=1}^{K} w_j\,\mathcal{O}_j\big(\dot{\mathcal{P}}_j(t)\big) \;=\; \sum_{j=1}^{K} w_j\,\mathcal{O}_j\!\left[\left(\frac{\dot{V}_j}{V_j} + i\dot{\theta}_j\right)\mathcal{P}_j(t)\right]}$$
   Computing modulated deltas independently in parallel across $K$ sends and summing them to one bus produces the **exact** derivative of the summed master vessel — zero order-of-operations drift.
2. **Coherent Collapse to a Single Effective Seed:**
   - **In-phase sends ($\theta_j \equiv \theta_0$):** $V_{\text{bus}} = \sum w_j V_j$ (pure multitude addition $mV$).
   - **Antipodal pair ($\theta_2 = \theta_1 + \pi$, $V_2 = V_1$):** $V_{\text{bus}} = 0$ (exact null).
   - **Conjugate pair ($\theta_2 = -\theta_1$, $V_2 = V_1$):** $V_{\text{bus}} = 2V_1|\cos\theta_1|$ (real standing wave along the $f(x)$ axis).
3. **Exact Validity Domain & Null-Crossing Sentinels:**
   - The normalized master-bus delta $\dot{\mathcal{B}}/\mathcal{B}$ is smooth and finite everywhere except at an **exact bus null $\mathcal{B}(t) = 0$**, where $\dot{\mathcal{B}}/\mathcal{B}$ has a simple pole — corresponding directly to a $\pi$ phase-inversion / polarity zero-crossing (and IEEE-754 sentinel `0x7F800000` / `0x7FC00000` in the `tan()` / Bit Lab regime).
   - In the pure real-vessel limit ($\theta = 0$), a negative summed volume $V_{\text{bus}} < 0$ remains algebraically valid: it simply represents the **polarity-inverted dual vessel** $R^3 - r^3 = -(r^3 - R^3)$ where cavity and carrier swap roles.

### 5.5 Pressure, Timbre (Harmonic Osmosis vs. Wavefolding) & Diatonic Modal Symmetry

The Vessel Calculus also gives exact physical meaning to **acoustic pressure**, **timbre**, and **musical mode shifts** inside concentric Sentinel layers:

1. **Acoustic Pressure ($\dot{p}$) & Membrane Surface Tension:**
   In an elastic spherical vessel with bulk modulus $B$, pressure change is literally the negated real part of the master complex-frequency law:
   $$\dot{p}(t) \;=\; -B\,\frac{\dot{V}(t)}{V(t)} \;=\; -B\left(3\,\frac{\dot{R}}{R} - \frac{3\eta^2}{1 - \eta^3}\,\dot{\eta}\right)$$
   - Under `Lock V` ($\dot{V} = 0$), net pressure buildup vanishes ($\dot{p} = 0$) — incompressible flow transferring energy smoothly into wall geometry.
   - When unlocked and compressed ($\dot{V} < 0$), positive pressure presses against the shell boundary, whose Young–Laplace surface tension $\Delta p_{\text{tension}} = \frac{2\gamma}{R} = \frac{16\pi\gamma}{\partial_R^2 V}$ scales directly with the $V^{(2)}$ triad reciprocals (`1/R`, `1/r`, `1/Δ`).

2. **Harmonic Osmosis vs. Surface-Tension Wavefolding (Acoustic Impedance Matching):**
   Grouping the 64 Sentinel radius octaves into **8 octal bloom tiers** (`8 × 8 = 64`, matching the 8-slot `ChimeRack` `A..H`) splits cavity energy into two exact wave-scattering regimes:
   - **Harmonic Osmosis (Impedance-Matched Transmission):** When cavities lock to a simple rational ratio (`★ LOCK`, shared `LCS` `gcd > 1`, high Kuramoto/bus coherence), energy transmits cleanly outward across concentric tiers like a centrifugal harmonic bloom.
   - **Surface-Tension Wavefolding (Impedance Mismatch / Reflection):** When detuned pressure or excess amplitude presses against the boundary without a resonant exit, energy reflects and **folds back inside $[-R, +R]$** — generating Bessel intermodulation sidebands $J_k(\beta)$ (West-Coast wavefolder timbre) and wireframe surface modulation.

3. **Key Signature vs. Diatonic Modes (`Aeolian → Phrygian → Dorian`) under Conjugate Reflection (`P̄`):**
   Holding the outer Sentinel layers constant fixes the **Key Signature** (the invariant pitch-class container), while modulating inner cavity parameters (`r/R`, `Phase φ`) rotates which internal degree anchors the tonic — walking cleanly across musical modes without rewriting the outer staff. Under **Conjugate Twin `P̄` inversion (Negative Harmony)**, the 7 diatonic modes form exact group involutions:
   $$\text{Ionian} \leftrightarrow \text{Phrygian}, \qquad \text{Lydian} \leftrightarrow \text{Locrian}, \qquad \text{Mixolydian} \leftrightarrow \text{Aeolian}, \qquad \boxed{\text{Dorian} \leftrightarrow \text{Dorian}}$$
   Dorian (`2-1-2-2-2-1-2`) is an **exact palindrome**, sitting on the self-conjugate mirror axis just as `1000 ↔ 0001` does on the Four-Bit Orbit.

### 5.6 Dimensional Descent (2D Annular Slice), $\eta^\ell$ Spherical Multipole Filtering & Harmor Void Extraction

Generalizing the hollow-vessel seed $V_d = c_d(R^d - r^d) = c_d R^d(1 - \eta^d)$ across dimension $d$ yields one unified logarithmic rate law:

$$\frac{\dot{V}_d}{V_d} \;=\; d\,\frac{\dot{R}}{R} \;-\; \frac{d\,\eta^{d-1}}{1 - \eta^d}\,\dot{\eta}$$

From this single dimensional ladder emerge the three Stage 4 field laws proven in [`js/engine.js`](../js/engine.js) and auditioned in [`spike/`](../spike/README.md):

1. **2D Annular Slice Descent ($d = 2$) & Two-Medium Eikonal Dispersion (`viscoelastic-slice.html`):**
   - The equatorial 2D slice $A(R, r) = \pi(R^2 - r^2) = \frac{1}{4}(\partial_R + \partial_r)V$ is literally the first directional derivative of the 3D seed (Archimedes' constant-area ring), whose first derivatives are the exact great circles $\pm 2\pi R, -2\pi r$, whose second derivatives form the exact $\pm 2\pi$ antipodal null, and whose vertical Cavalieri integral $\int_{-R}^{+R} A_{\text{ring}}(z)\,dz$ reconstructs exact 3D volume $V$.
   - Coupling orthogonal vantage slices (**Chime A `Front XY`** $\ominus$ **Chime B `Top XZ`**) drives a CFL-stable self-adjoint 2D viscoelastic wave tank:
     $$\frac{\partial^2 u}{\partial t^2} \;=\; \nabla \cdot \big(c^2(\rho)\,\nabla u\big) \;-\; \gamma(\eta)\,\frac{\partial u}{\partial t}, \qquad \frac{c_{\text{in}}}{c_{\text{out}}} = \alpha = \frac{R}{r}$$
     with exact flux conservation across the refractive cavity ring $\rho = \eta$ and selectable **Osmosis (absorbing sponge rim)** vs. **Wavefold (Neumann reflection + strictly passive $C^1$ sine wavefolder $|f(x)| \le |x|$)**.

2. **The Hollow Shell as an Exact $6\ell\text{ dB/octave}$ Spherical Multipole Filter ($T_\ell = \eta^\ell$) & Graph Laplacian Wireframe (`spherical-harmonics.html`):**
   - Lifting the 2D slice back onto the 3D spherical boundaries $S^2_r \subset S^2_R$, the eigenfunctions of the spherical Laplacian $\Delta_{S^2} Y_\ell^m = -\ell(\ell+1)Y_\ell^m$ ($\ell = 0..4$, **25 orthonormal real bands**) transfer across the hollow shell wall $r \le \rho \le R$ by the exact potential-theory factor:
     $$\boxed{T_\ell(\eta) \;=\; \eta^\ell \;=\; \left(\frac{r}{R}\right)^\ell \qquad \big(-6.02\,\ell\text{ dB/octave}\big)}$$
     - $\ell = 0$ (Monopole): $\eta^0 = 1$ (breathing vessel $V$ passes unattenuated).
     - $\ell = 1$ (Dipole): $\eta^1 = r/R$ (`X / Y / Z` polarity).
     - $\ell = 2$ (Quadrupole): $\eta^2 = dR/dr\big|_V$ (our exact **`Lock V` radial Jacobian**!).
     - $\ell = 3$ (Octupole): $\eta^3 = V_{\text{cavity}}/V_{\text{outer}}$ (our exact **cavity volume fraction** — and $Y_3^{-2} \propto xyz$ peaks on the **exact 4 vertices of the inscribed Quadray tetrahedron**!).
     - $\ell = 4$ (Hexadecapole): $\eta^4$ (8-lobe octal bloom symmetry).
   - Stepping Sentinel Octave $\sigma$ inward **recursively unpacks** higher-$\ell$ angular structure coarse-grained behind the hollow shell while scaling child volume by $2^{-3\sigma}$. On the discrete geodesic wireframe $G = (V, E)$ ($V - E + F = 2$), the **Graph Laplacian** $\mathbf{L} = \mathbf{D} - \mathbf{A}$ governs conductive wave propagation ($\ddot{\mathbf{u}} = -c^2\mathbf{L}\mathbf{u} - \gamma\dot{\mathbf{u}}$) and heat diffusion ($\dot{\mathbf{u}} = -\kappa\mathbf{L}\mathbf{u}$) with exact surface-tension Dirichlet energy $E_{\text{tension}} = \frac{1}{2}\mathbf{u}^\top\mathbf{L}\mathbf{u}$.

3. **Harmor Void Collapse ($\lambda \in [0, 1]$) & 4-Bit "Violin Bow" Richter-Yaw Extraction (`violin-bow-collapse.html`):**
   - Collapsing wall thickness $\Delta(\lambda) = (1-\lambda)(R-r) \to 0$ and depth $z(\lambda) = (1-\lambda)z \to 0$ morphs a 3D luminous green hollow shell smoothly into a 2D monotone-cubic green BitWave spline over `#000000` silence, pivoted cleanly at nibble `0x8` (`1000₂` $\equiv 0.0$) with Resonant Attraction ($\kappa = 1 \implies -\infty\text{ dB}$ null lock) and next-shell width doubling $S_k \to S_{k+1}$ ($M \to 2M$ nibbles).
   - Reusing `fourBitOrbit()`'s rotating antipodal right-triangle bows (`1000 ↔ 0001`) yields instantaneous quadrature power area $\mathcal{A}_\triangle(\theta) = \frac{1}{2}(R\sin\theta)^2$ and closest midpoint approach $d_{\text{mid}}(\theta) = R\sqrt{1 - \frac{1}{2}\sin^2\theta} \in [R/\sqrt{2},\, R]$ — placing a built-in **$-3\text{ dB}$ half-power cavity contact threshold** at $\eta = 1/\sqrt{2} \approx 0.7071$ that deflects a top-down Richter-Scale yaw needle $\delta\psi(t)$ to crystallize live 4-bit BitWave hex registers directly from cavity signals.

### 5.8 Topological Extension: Wormhole Windchime Throats, Archimedes' Napkin-Ring Seed & BitWave $W(N)\to W(N/2)$ Sawtooth Compaction

Whereas the hollow sphere $V_{\text{hollow}} = \frac{4}{3}\pi(R^3 - r^3)$ is genus $0$ ($\chi = 2$), boring a cylindrical resonant throat (chime pipe) of radius $r_0$ straight through the sphere of radius $R$ shifts the vessel to genus $\ge 1$ and produces **Archimedes' Napkin-Ring Seed** (`Engine.throatCalculus`), with pipe half-height $H = \sqrt{R^2 - r_0^2}$ (total pipe length $h = 2H$):

$$\boxed{V_{\text{throat}}(R, r_0) \;=\; \frac{4}{3}\pi\big(R^2 - r_0^2\big)^{3/2} \;=\; \frac{4}{3}\pi H^3 \;=\; \frac{4}{3}\pi R^3\big(1 - \eta^2\big)^{3/2}}$$

1. **Exact Throat Derivative Ladder & Ellis Wormhole `Lock V` Hyperbola:**
   - **1st derivatives:** $\partial_R V_{\text{throat}} = +4\pi R H = +A_{\text{zone}}$ (outer spherical zone area) and $\partial_{r_0} V_{\text{throat}} = -4\pi r_0 H = -A_{\text{pipe}}$ (inner cylindrical throat wall area).
   - **Master unit-time rate law & $\ell = 1$ Dipole Jacobian:**
     $$\frac{\dot{V}_{\text{throat}}}{V_{\text{throat}}} \;=\; 3\,\frac{\dot{R}}{R} \;-\; \frac{3\eta}{1 - \eta^2}\,\dot{\eta}, \qquad \left.\frac{dR}{dr_0}\right|_{V_{\text{throat}}} \;=\; \frac{r_0}{R} \;=\; \eta$$
     Holding $V_{\text{throat}}$ constant locks the chime pipe length $h = 2H = \text{const}$ while sweeping the outer sphere along the **exact Ellis–Bronnikov wormhole hyperbola** $R(r_0) = \sqrt{H^2 + r_0^2} = H\,{}_1F_0(\tfrac{1}{2};\,;\,\eta^2)$.
   - **Exact $-3\text{ dB}$ Maximum-Area Pipe Lock ($\eta = 1/\sqrt{2}$):**
     The second derivative with respect to throat radius,
     $$\partial_{r_0}^2 V_{\text{throat}} \;=\; -\frac{dA_{\text{pipe}}}{dr_0} \;=\; 4\pi\,\frac{2r_0^2 - R^2}{H} \;=\; 0 \quad\Longleftrightarrow\quad \eta \;=\; \frac{r_0}{R} \;=\; \frac{1}{\sqrt{2}}$$
     vanishes at the exact same $-3\text{ dB}$ half-power threshold as the 4-Bit Violin Bow (§5.6), where the inner pipe hits **maximum possible lateral surface area** ($A_{\text{pipe,max}} = 2\pi R^2 = \frac{1}{2}\cdot 4\pi R^2$, exact $-3.01\text{ dB}$ area parity) and becomes a **1:1 square cylinder** ($H/r_0 = 1$). Unlike the hollow sphere ($\partial_R \partial_r V = 0$), the mixed partial $\partial_R \partial_{r_0} V_{\text{throat}} = -4\pi R r_0 / H \neq 0$ couples the throat bore directly to the outer rim.

2. **The Analytic Harmonic Staff $F_n(w)$ & Subtractive Voice Composition (`SOLO = V − NOT(Voice)`):**
   Rather than simulating separate discrete cylinders, all $2n$ alternating throats ($+4\pi q$ red mouths at $w_{\text{even}}$ and $-4\pi q$ blue mouths at $w_{\text{odd}}$ on ring radius $a$), both sheets, every equipotential ring ($\Phi = \text{const}$), and every electric field line ($\Psi = \text{const}$) descend from **one closed-form complex potential** (`Engine.windchimeStaffPotential`, `Engine.windchimeHarmonicSeries`):
   $$\boxed{F_n(w) \;=\; \Phi(w) + i\Psi(w) \;=\; \ln\!\left(\frac{w^n - a^n}{w^n + a^n}\right) \;=\; -2\sum_{m=0}^{\infty}\frac{1}{2m+1}\left(\frac{a}{w}\right)^{n(2m+1)}}$$
   - **Free Algebraic Symmetries (Zero Extra Compute):**
     - *Antipodal Null (`−F`):* Rotating by $\pi/n$ negates the staff identically: $F_n(w e^{i\pi/n}) = -F_n(w) \implies F + F_- \equiv 0$.
     - *Cavity ↔ Carrier Radial Inversion:* Reflecting across the throat ring ($w \mapsto a^2/w$) leaves the potential invariant and shifts the stream function by $\pi$: $F_n(a^2/w) = F_n(w) + i\pi$.
     - *Ramanujan / Fourier Odd-Harmonic Bridge:* The exterior expansion is literally `fourierSquare`'s odd-harmonic weights $\frac{1}{2m+1}$ multiplied by `shellMultipoleTransfer`'s multipole decay $\eta^\ell = (a/|w|)^{n(2m+1)}$.
   - **The Staff as Sheet Music (`VOICE_SOLO = V − μ·NOT(Voice)` over $t_0..t_n$):**
     Just as $V_{\text{shell}} = V_{\text{outer}} - V_{\text{cavity}}$ and $\text{Re}(P) = \frac{1}{2}(P + \bar{P})$, isolating any musical voice (a single resonant pipe, a dipole pair, the `+` choir, or a single odd Ramanujan harmonic $m$) is pure algebraic complement subtraction $F_\mu = F_{\text{all}} - \mu\,F_{\neg\text{voice}}$, with dynamics ($\eta(t)$ along the `Lock V` hyperbola), tempo ($\theta(t)$), and key ($n \in \{1..4\}$) modulating one living expression.
   - **Discrete Conductive Companion (`Engine.createWormholeWindchimeGraph`):** Splicing $M \in \{1,2,4,6\}$ waveguide pipes between two circular sheets gives the matching discrete Graph Laplacian ($\mathbf{L} = \mathbf{D} - \mathbf{A}$, genus $g = M - 1$, $\chi = 4 - 2M$) satisfying Discrete Gauss's Law at every mouth.

3. **BitWave Sine Compaction $R = W(N) \to R = W(N/2)$ & $+X$ (`0001`) Camera PoV Sawtooth Duality (`Engine.bitwaveCompactSaw`):**
   - Viewing the 4-Bit Orbit (`1000 ↔ 0001`) + stock `Sawtooth Wrap` from the camera PoV straight behind fixed `0001` (`+R, 0, 0`) collapses the `z = 0` plane edge-on into a vertical `1111 → 0000` cliff flanked by the rising diagonal Violin Bow ramps.
   - Keeping the matching `0001`-facing front hemisphere ($\cos\theta \ge 0$, outer quarters `[0..N/4)` + `[3N/4..N)`) of a 128-bit (32-nibble) BitWave Sine compacts $W(N) \to W(N/2)$ bit-for-bit into the 64-bit register **`89ACDEEF00112356`** — rising from `0x8` to `0xF`, plunging vertically through `∞` (`F → 0`) at the midpoint, and climbing from `0x0` back to `0x8`. Auditioned live in [`spike/wormhole-windchime.html`](../spike/wormhole-windchime.html).

---

### 5.9 The Bijective Seed Formula ($V \rightleftarrows R_W$: *"a is to b as b is to a"*)

The **Ramanujan Chime** and **BitWave** (`docs/BITWAVE-SEED-CALCULUS.md`) are two halves of a single algebraic duality: the Chime computes the **continuous 3D volumetric radial ladder** over the hollow sphere (terminating nilpotently at $\partial^4 V \equiv 0$, scaling in Base-8 $2^3$ Sentinel shells), while BitWave computes the **discrete 2D/1D cyclic phase ladder** over a bit-register circular Sine (closing cyclically under $\mathbb{Z}_4$ at $\operatorname{rol}(R_W, W) \equiv R_W$, permanently quantized on a Base-16 $Y \times$ 4-Bit $X$ dual radix):

$$\underbrace{V = \frac{4}{3}\pi\big(R^3 - r^3\big)}_{\text{Chime 3D Seed (Base-8 · }\partial^4 V \equiv 0\text{)}} \quad\xrightleftharpoons[\text{3D Unfold }\lambda \to 0]{\text{2D Collapse }\lambda \to 1}\quad \underbrace{R_W[j] = \operatorname{clamp}_{0..15}\!\left(\operatorname{round}\!\left(7.5 + 7.5\sin\frac{2\pi j}{M}\right)\right) \in \mathbb{Z}_{16}}_{\text{BitWave Radial Seed (Base-16 × 4-Bit · }\mathbb{Z}_4\text{)}}$$

1. **The Paired 5-Rung Dual Closure Table (`Engine.bitwaveSeedLadder`, `Engine.bijectiveSeedState`):**
   Every Chime radial derivative rung mirrors an exact BitWave quarter-register rotation rung (`64-bit Sine = 8ADEFEDA85210125`):

   | Rung | Side A — Chime 3D Radial Ladder (`js/engine.js`) | Duality | Side B — BitWave Cyclic $\mathbb{Z}_4$ Phase Ladder | Exact 64-Bit Vector |
   | :---: | :--- | :---: | :--- | :--- |
   | **0** | **Volume $V$:** $\frac{4}{3}\pi(R^3 - r^3)$ *(Conserved Staff · Lock V)* | `0 ↔ 0` | **`+sin θ`:** $R_W$ *(Circular Sine Carrier $P$)* | `8ADEFEDA85210125` |
   | **1** | **Surface Flux $\partial V$:** $+4\pi R^2,\; -4\pi r^2$ *(Gauss $\pm 4\pi q$ · Jacobian $\eta^2$)* | `1 ↔ 1` | **`+cos θ`:** $\operatorname{rol}(R_W, W/4)$ *(+90° Quadrature)* | `FEDA852101258ADE` |
   | **2** | **Circumf. & Tension $\partial^2 V$:** $8\pi R,\; -8\pi r \to 2\pi R$, Young–Laplace $2\gamma/R$, Triad | `2 ↔ 2` | **`−sin θ`:** $\operatorname{rol}(R_W, W/2)$ *(180° Phase Inverse)* | `852101258ADEFEDA` |
   | **3** | **Pure $\pi$ Null $\partial^3 V$:** $+8\pi - 8\pi = 0$ *(float32 `0x40490FDB`)* | `3 ↔ 3` | **`−cos θ`:** $\operatorname{ror}(R_W, W/4)$ *(−90° Anti-Quadrature)* | `01258ADEFEDA8521` |
   | **4** | **Nilpotent Radial Closure:** $\partial^4 V \equiv 0$ *(exact finite termination)* | `4 ↔ 4` | **Cyclic $\mathbb{Z}_4$ Closure:** $\operatorname{rol}(R_W, W) \equiv R_W$ *(exact period-4 return)* | `8ADEFEDA85210125` |

2. **Exact Klein Four-Group ($V_4$), Nodal Masks & Discrete Derivatives:**
   - **Nodal Masks:** $0\text{th} \oplus 2\text{nd} = \texttt{0FFFFFFF0FFFFFFF}$ (isolates zero-crossings $0\text{x}8 \oplus 0\text{x}8 = 0$), and $1\text{st} \oplus 3\text{rd} = \texttt{FFFF0FFFFFFF0FFF}$ (shifted by $W/4$).
   - **The $+1$ Null Bridge:** $P + (\sim P) = \texttt{FFFFFFFFFFFFFFFF}$ (full-scale complement), whereas $P + (\sim P + 1) \equiv \texttt{0000000000000000} \pmod{2^W}$ (exact two's-complement null, matching Chime's $P + (-P) = 0$), and nibble-wise SWAR antipodal $P + \operatorname{anti}(P) = \texttt{1111111111101110}$. Palindrome nibble-reversal $\bar{P} = \operatorname{pal}(R_W)$ mirrors Chime's conjugate twin $\bar{P} = (x, -y, z)$.
   - **Spatial Gray Edge Derivative ($\Delta_x$):** $\Delta_x(H) = H \oplus \operatorname{rol}(H, 4)$ gives `27311372D731137D` on smooth 64-bit Sine, and `1361301F0103163E` on the Natural Fold — where the isolated peak `0xF` at nibble index `7` flags the exact `∞` cliff seam (`F → 0`).
   - **Width Natural Fold Derivative ($\Delta_W$):** Halving a $2W$-bit Sine across its centre seam (`Engine.bitwaveNaturalFoldHex`) produces `89ACDEEF00112356` ($128\text{b} \to 64\text{b}$) and `889AABCCDDEEEFFF0000111223345567` ($256\text{b} \to 128\text{b}$), with exact fold residuals $\Delta_W^{\oplus} = \texttt{0372203585302273}$ and $\Delta_W^{-} = \texttt{FECDE0147AF02231}$.

3. **Pure Bitwise Octave-Tiling & Stride-$2^k$ Decimation Identity (`Engine.bitwaveOctaveFamily`, `Engine.dyadicScaleState`):**
   Stepping any root BitWave preset ($R_W$ of width $W \in \{8, 16, 32, 64, 128, 256\}$ bits, $M = W/4$ nibbles) evenly up the harmonic octaves ($2^k$ cycles per register, atomic width $w = W / 2^k \ge 8$ bits) requires **zero trigonometry** and introduces zero floating-point drift—it is simultaneously **stride-$2^k$ nibble decimation** and a **single BigInt repunit multiplication**:
   $$\boxed{R_W^{(2^k)}[j] \;=\; R_W\big[(2^k\,j) \bmod M\big] \;=\; R_{W/2^k} \cdot \frac{2^W - 1}{2^{W/2^k} - 1} \;=\; R_w \cdot \prod_{i=0}^{k-1}\!\left(2^{w\cdot 2^i} + 1\right)}$$
   - **Complete 256-Bit Harmonic Octave Ladder (Root $1\times \to$ Nyquist $32\times$):**
     - $k = 2$ ($4\times$, $w = 64\text{b}$): Sine `8ADEFEDA85210125` · Cosine `FEDA852101258ADE` tiled $4\times$
     - $k = 3$ ($8\times$, $w = 32\text{b}$): Sine `8DFD8202` · Cosine `FD82028D` tiled $8\times$
     - $k = 4$ ($16\times$, $w = 16\text{b}$): Sine `8F80` · Cosine `F808` tiled $16\times$
     - $k = 5$ ($32\times$ Nyquist, $w = 8\text{b}$): Sine `88` (exact zero-node) · Cosine `F0` tiled $32\times$ — and any 8-bit differential pair (e.g. `A = E7`, `B = ~A = 18`, `Z1 = A − B = CF`) scales bit-for-bit across 256 bits via `× 0x0101…01` into `E7E7…`, `1818…`, `CFCF…`.
   - **Unified Dyadic Pipeline across the Triad (`Engine.dyadicScaleState`):** Chime's four independent power-of-2 octave registers — **Sentinel $\sigma$** ($2^\sigma$), **Floor Time-Zoom $\zeta$** ($T = T_{\text{fine}}\cdot 2^\zeta$, $\Xi = 2^\sigma T$), **Clef $m$** ($m_{\text{eff}} = m\cdot 2^{\text{clefM}}$ with `LCS` primitive period), and **per-LFO Clef** ($2^{\text{lfoClef}}$) — map directly onto BitWave's octave-tiled family ($w = W / 2^k$) and ItWave's dyadic harmonic transposition ($f_p \mapsto 2^k f_p$) & `T`-window `slotDur`, keeping the root note harmonically valid at every octave.
   - **Symmetric Cosine Partner ($\sin\psi = r/R$, $\cos\psi = H/R$) & Bidirectional *Infinite Compassion* Portal:** Pairing `bitwaveSineHex(W, cycles, φ)` with its exact twin `bitwaveCosineHex(W, cycles, φ)` (with `|raw| < 1e-12 → 0` zero-crossing guard preserving `0x8` across all quadrants) and elevating the hollow sphere's radial cosine complement $\cos\psi = \sqrt{1 - \eta^2} = H/R$ ($\sin^2\psi + \cos^2\psi = 1$, $A_{\text{ring}} = \pi R^2\cos^2\psi$, $V_{\text{throat}} = \frac{4}{3}\pi R^3\cos^3\psi$) restores complete directional $\mathbb{Z}_4$ compass polarity across both compression ($\lambda: 0 \to 1$) and its generative inverse — expanding any 2D ItWave spectrogram / Event-Cam frame on $z = 0$ back out into 3D cavity space ($\lambda: 1 \to 0$; see [`docs/TRIAD-COMPRESSION-BRIDGE.md`](./TRIAD-COMPRESSION-BRIDGE.md), unified system title ***The Infinite Compassion***).

4. **Live Gestalt Monad Expression Inside the Main Chime (`js/seed-formula.js`, `#seedFormulaDock`, `Σ Seed` / `E` key):**
   Rather than living in an isolated spike—and without permanently occupying the stage—the seed expression is implemented as a toggleable, constant-density **Gestalt Monad** HUD overlay (§5.10) hidden by default (`state.toggles.seedFormula = false`) and controlled via **`Σ Seed`**, **`E`**, or its inline **`×`** button.

---

### 5.10 The Gestalt Monad, Musical Key-Changes & Dimensional Self-Similarity ($1 - \eta^d = \eta$)

All expressions in The Ramanujan Chime share one stylistic and mathematical standard—the **Gestalt Monad**:

> **Constant Visual Density & Fewest-Accidentals Scoring.** Just as Ramanujan's $1/\pi$ series increments a single upper bound while the surrounding equation stands motionless and converged digits illuminate beneath it—and just as a musical arranger writes a 4-measure **key change** rather than annotating every note with accidentals—the Chime expresses any moment through **one motionless core form** in whichever equivalent key eliminates the most clutter (`P`, `P̄`, `−P`, `V`, `Lock V`, `αᵈ`, `d(λ)`, `8^σ`, or `δ ↔ ∞`).

1. **Origin $0 \leftrightarrow \infty$ & Audio Dirac $\delta$ Duality:**
   - In audio DSP, a Dirac impulse $\delta_0$ concentrates total energy at the **Origin** ($t = 0$) yet spans all frequencies uniformly to **Infinity** ($\mathcal{F}\{\delta_0\}(\omega) \equiv 1$). On the Riemann sphere $\widehat{\mathbb{C}} = \mathbb{C} \cup \{\infty\}$, $0$ and $\infty$ are antipodal poles exchanged by inversion $w \mapsto 1/w$.
   - Balancing an outward vector $x^n$ against its reciprocal return $x^{-n}$ preserves **constant visual density** regardless of scale: circular phase gives the Frobenius/Conjugate trace $P + \bar{P} = 2R\cos\theta$ (`HARMONY_ENGINE.md`), while real quadratic scale gives the exact Lucas prime balance $L_n = \varphi^n + (-\varphi)^{-n}$ ($\sqrt{3}, \sqrt{5} = \varphi^2 - \varphi^{-2}, \sqrt{7}, \sqrt{11}, \sqrt{29}, \sqrt{47}$).

2. **Exact Dimensional Self-Similarity Law across Collapse $d = 3 - 2\lambda$ (`Engine.selfSimilarDimensionState`):**
   Asking where the $d$-dimensional vessel shell fraction $(1 - \eta^d)$ equals the 1-dimensional linear radius ratio $\eta = r/R$ yields **one continuous equilibrium law** linking 3D Supergolden space ($\psi$), 2D Golden geometry ($\varphi$), and 1D BitWave halving ($2:1$):

   $$\boxed{1 - \eta^d \;=\; \eta \quad\Longleftrightarrow\quad \alpha^d \;=\; \alpha^{d-1} + 1 \qquad (\alpha = R/r = 1/\eta)}$$

   | Dimension $d$ | Collapse $\lambda$ | Vessel Geometry | Self-Similar Law | Exact Ratio $\alpha^*$ | Cavity $\eta^*$ | Acoustic Interval | Cavity / Shell Ratio |
   | :---: | :---: | :--- | :---: | :---: | :---: | :---: | :---: |
   | **$d = 3$** | $\lambda = 0$ | **3D Hollow Sphere** $V = \frac{4}{3}\pi(R^3 - r^3)$ | $\psi^3 = \psi^2 + 1$ | **Supergolden $\psi \approx 1.4656$** | $0.6823$ | **661.8¢** *(Narayana 3D; hits Cuban `19`)* | $\eta^2 = \left.\frac{dR}{dr}\right|_V$ |
   | **$d = 2$** | $\lambda = \frac{1}{2}$ | **2D Archimedes Slice** $A = \pi(R^2 - r^2)$ | $\varphi^2 = \varphi + 1$ | **Golden $\varphi \approx 1.6180$** | $0.6180$ | **833.1¢** *(Bohlen Golden; $\varphi \pm 1 = \varphi^{2,-1}$)* | $\eta = \left.\frac{dR}{dr}\right|_A$ |
   | **$d = 1$** | $\lambda = 1$ | **1D Collapsed BitWave** $L = 2(R - r)$ | $2^1 = 2^0 + 1$ | **Octave $2$** | $0.5000$ | **1200.0¢** *(Exact $W \to W/2$ fold)* | $1 = \left.\frac{dR}{dr}\right|_L$ |

   At every $d \in [1, 3]$, this equilibrium automatically satisfies the exact Jacobian conservation identity:
   $$\frac{V_{\text{cavity}}}{V_{\text{shell}}} \;=\; \frac{\eta^d}{1 - \eta^d} \;=\; \eta^{d-1} \;=\; \left.\frac{dR}{dr}\right|_{V_d}$$
   In 3D, $\psi^3 - 1^3 = \psi^2$ has one real radial axis $\psi$ and one complex conjugate pair $(\zeta, \bar{\zeta})$—literally a 1D radial scale paired with a 2D circular oscillation—and its Narayana recurrence $A(n) = A(n-1) + A(n-3)$ (`1, 1, 1, 2, 3, 4, 6, 9, 13, 19…`) lands directly on the Chime's default Cuban prime `19` ($3^3 - 2^3$).

3. **The Musical Key-Change Auto-Arranger (`Engine.gestaltMonadScore`):**
   Every frame while `Σ Seed` is visible, `gestaltMonadScore(state, opts)` evaluates **eight interchangeable keys** (`V₃`, `Lock V`, `P̄`, `−P`, `αᵈ`, `d(λ)`, `8^σ`, `δ ↔ ∞`) of the exact same Chime moment and automatically conducts a key change to whichever form carries the fewest accidentals—rendering one motionless serif equation with live-ticking numerals above a single quiet converging digit/nibble stream. Clicking the Monad unfolds the **Interchangeable Key Strip** (`Auto` or any manual key), the live **$1 - \eta^d = \eta$ Triad**, and the paired **5-Rung Dual Closure**.

4. **Timbral Medium & Fluid Observability ($s = -\gamma + i\omega$, `Engine.mediumTimbreState`):**
   Both existing physical media—the 3D **Conductive Wireframe Mesh** (§5.6, golden-ratio icosahedron Laplacian $L = D - A$ with $\eta^\ell$ multipole filter) and the 2D **Viscoelastic Eikonal Tank** (§5.6, refractive $c_{\text{in}}/c_{\text{out}} = \alpha = R/r$ across $\rho = \eta$)—obey **one unified damped wave operator**:
   $$\ddot{u} + 2\gamma\dot{u} + c^2 L u \;=\; g\,\eta^2(u_{\text{in}} - u) \quad\Longrightarrow\quad s_k \;=\; -\gamma \pm i\sqrt{\omega_k^2 - \gamma^2}, \qquad Q_k \;=\; \frac{\omega_k}{2\gamma}$$
   Whereas the empty ("Oxygen") hollow sphere has $\gamma = 0$ (lossless chromatic scale), inserting fluid viscosity or shell damping acts as a **timbral modifier** (tuba / baritone-sax low-pass tilt & passive $C^1$ sine wavefold above $|u| > 0.85$) governed by two exact observability laws:
   - **Overdamped Cutoff ($Q_k \le \frac{1}{2}$):** When $\gamma \ge \omega_k$ (or in `Heat` diffusion mode), oscillation vanishes before a single cycle completes.
   - **Fluid Cycle-Completion Threshold:** For a pitch $\omega_k$ to complete $N_{\text{obs}}$ measurable cycles above observation floor $A_{\min}$ (`1/16`, one 4-bit nibble quantum / $-24\text{ dB}$) before viscous extinction, its amplitude must exceed $A_0 > A_{\min}\exp(\pi N_{\text{obs}} / Q_k)$—equivalently $N_{\text{obs}} = \frac{Q_k}{\pi}\ln(|u|_{\max} / A_{\min})$. When `Floor WT` runs in `Tank` mode, `gestaltMonadScore` automatically surfaces $s = -\gamma + i\omega$ and live $Q, N_{\text{obs}}, E_{\text{shell}}/E_{\text{tot}}$ inside the existing `δ ↔ ∞` key with zero extra UI chrome.

5. **State-Space Coupling ($\Xi = 2^\sigma T$), Observer Lock ($\sigma + \log_2 T = 0$) & Sentinel Radiance Potential (`Engine.stateSpaceScale`):**
   Coupling the spatial Sentinel octave register $\sigma \in [-24, +64]$ ($V_\sigma = 8^\sigma V_0(R^3 - r^3)$) with the logarithmic/dyadic **Floor Time-Zoom** aperture $T = T_{\text{fine}}\cdot 2^\zeta$ ($\zeta \in [-64, +24]$) yields **one dimensionless state-space clock ratio** without dragging or recomputing any cavity, fluid, mesh, or Order-$N$ geometry:
   $$\mathcal{P}_{\sigma, T}(\tau) \;=\; 8^{\sigma}\,V_0\big(R^3 - r^3\big)\,\exp\!\Big(i\,\omega\big(t_0 + \Xi\,\tau\big)\Big), \qquad \Xi \;=\; 2^{\sigma}\,T \quad\Longleftrightarrow\quad \log_2 \Xi \;=\; \sigma + \log_2 T$$
   - **Exact Observer Lock ($\sigma + \log_2 T = 0 \implies \Xi = 1$):** Zooming Floor Time $T$ down to $2^{-\sigma}$ cancels $+64$ octaves of Sentinel frequency doubling cleanly back to `1.00×` live observation with zero `float32` drift.
   - **Radiance / Propagation Potential ($\Phi_{\text{rad}}(\sigma)$):** Enclosing Sentinel tiers elevate boundary propagation potential ($\Phi_{\text{rad}} = 1 + 0.22\log_2(1+\sigma)$ for $\sigma \ge 0$, surface flux $\mathcal{F}_{\text{rad}} = \eta^2 \Phi_{\text{rad}}$) across the CFL-stable Conductive Graph Laplacian mesh and Eikonal Wave Tank while the 3D `Floor` renders smooth RX 11-style logarithmic ruler subdivisions and outer radiance rings around the untouched sphere.

6. **Live Archimedes Slice & Exact Cavalieri Seed Decomposition (`Engine.archimedesSliceState`):**
   Wiring the sweeping axial Archimedes plane $z \in [-R, +R]$ directly into the volumetric seed $V_3$ closes the Cavalieri Fundamental Theorem of Calculus live inside the Gestalt Monad (`Σ Seed`, key `V₃ → A(z)` whenever `Resonance` is active, keeping all 8 keys intact):
   $$V(R, r) \;=\; \int_{-R}^{+R} A_{\text{slice}}(\zeta)\,d\zeta \;=\; V_{\text{swept}}(z) + V_{\text{rem}}(z), \qquad \frac{dV_{\text{swept}}}{dz} \;=\; A_{\text{slice}}(z) \;=\; \pi\Big((R^2 - z^2) - (r^2 - z^2)_+\Big)$$
   with exact closed-form cumulative volume $V_{\text{swept}}(z) = \pi\big(\tfrac{2}{3}R^3 + R^2 z - \tfrac{1}{3}z^3\big) - \pi\big(\tfrac{2}{3}r^3 + r^2 z_r - \tfrac{1}{3}z_r^3\big)$ ($z_r = \operatorname{clamp}(z, -r, r)$) and exact complement residual $V_{\text{rem}}(z) = V - V_{\text{swept}}(z)$:
   - **Constant-Area Corridor ($|z| \le r$, $r > 0$):** $A_{\text{slice}}(z) \equiv \pi(R^2 - r^2) = \frac{1}{4}(\partial_R + \partial_r)V$ holds strictly invariant while $z$ ticks — giving a constant-energy spectral aperture across the cavity span (fraction $\frac{3\eta(1+\eta)}{2(1+\eta+\eta^2)}$ of total volume $V$).
   - **Spherical Caps ($|z| > r$ or solid sphere $r = 0$):** $A_{\text{slice}}(z) = \pi(R^2 - z^2)$ tapers smoothly to $0$ at the poles $z = \pm R$, passing through exact $50\%$ volume symmetry ($V_{\text{swept}} = V_{\text{rem}} = \frac{1}{2}V$) as the slice crosses the $z = 0$ Cartesian $f(x)$ plane.
   - **Foundation for Masked / Colander Resynthesis:** Splitting the conserved slice into swept/passed energy plus complement residual ($V_{\text{swept}} + V_{\text{rem}} \equiv V$) establishes the exact algebraic container for Harmor-style additive pass masks $M(x, y)$ and inverted null-colander masks $1 - M(x, y)$ on the sweeping plane.

7. **Continuous Klein $V_4$ Dial & Two-Clef `Klein_State mod Cosine` Counterpoint (`Engine.kleinV4State`, `Engine.kleinCosineState`):**
   Promoting the four discrete `Twin` toggles (`Off`, `−P`, `P̄`, `Both`) into a continuous LFO-routable **Klein $V_4$ dial** `kleinMorph` $\in [0, 3]$ lets `ModMatrix` sweep smoothly across $V_4 = \{I, -I, C, -C\}$ with Parseval quadrature weights ($\text{antiWeight}^2 + \text{conjWeight}^2 \equiv 1$ on $[1, 2]$), breathing through the exact origin null $(0, 0, 0)$ at `0.5 / 2.5` and folding across the Real Trace plane $y = 0$ at `1.5`. Pairing it with an independent LFO-routable **`Klein cos`** dial (`kleinCosMorph` $\in [0, 3]$) acts on the zero-cost $90^\circ$ quadrature clef transposition $iP = (-y, x, z)$ (preserving $|iP| = |P|$ and leaving `R, r` untouched) at quarter-cycle offset $+\frac{1}{4}T$ — like Bass Clef playing the exact same sheet-music arrangement as Treble Clef with deterministic **Order $N \bmod 4$ intervalic guarantees**:
   - **$N \equiv 0 \pmod 4$ (`4|N LOCK`):** quarter-cycle shift $N/4$ lands identically on an existing Order-$N$ vertex.
   - **$N \equiv 2 \pmod 4$ (`2|N HALF`):** exact half-step antipodal mirror alignment.
   - **$N \equiv 1, 3 \pmod 4$ (`INTERLEAVE`, including all odd primes):** strict quadrature interleaving between primary Order-$N$ vertices without breaking the cofactor-1 cyclic guarantee.

8. **Sweeping Archimedes Slice Spectrogram & Zero-Compute Differential Cartesian Analysis (`Engine.archimedesSliceSpec`):**
   Turning the sweeping Archimedes axial disc (`resSliceMesh`) itself into a live spectrogram / synthesizer plane couples it differentially with the stationary $z = 0$ Cartesian ItWave plane using only the clean/blank mathematical identity of the two slices (zero extra FFT):
   $$p(z) \;=\; \frac{\rho_{\text{out}}(z)}{R} \;=\; \sqrt{1 - (z/R)^2}, \qquad \alpha(z) \;=\; \exp\!\Big(-4.5\,(z/R)^2\Big), \qquad I_{\text{arch}}(p, c) \;=\; I_{\text{cart}}\big(\lfloor p \cdot p(z)\rceil,\; c + \Delta c(\theta_{\text{helix}})\big)$$
   - **`Null −` (Differential Search):** $I_{\text{out}} = I_{\text{cart}} - \alpha(z)\,I_{\text{arch}}$ — cancels matching content to **exact `0` RMS ($-\infty\text{ dB}$)** at $z = 0, \theta_{\text{helix}} = 0$, leaving pure differential derivative residuals glowing as $z$ or `Helix` moves.
   - **`Sum +` (Constructive Cross):** $I_{\text{out}} = I_{\text{cart}} + \alpha(z)\,I_{\text{arch}}$ (+6 dB on axial crossing).
   - **`Mod ×` (Quadrature Ring Modulation):** modulates the Cartesian plane by the sweeping Archimedes slice and helical phase carrier. When `Spec` is active, `gestaltMonadScore` surfaces $A(z)\,\{\!-\!,\oplus,\times\}\,\alpha(z)\cdot I_{\text{arch}}$ and live dB residual directly inside key `V₃ → A(z) · ΔΦ`.

---

## 6. The Unified 3-Axis Master Frame & Scope Boundary

```mermaid
flowchart LR
    SEED["THE UNIFIED SEED\nP(t) = (4/3)*pi*(R^3 - r^3) * exp(i*theta)"]
    SEED --> MULT["AXIS 1: Multitudes & Sentinel Scale\nm * 2^(3*sigma) * V\nTelescoping (N+1)V | Base-8 Shells\nCuban Primes (7, 19, 37, 61) | 1729"]
    SEED --> DERIV["AXIS 2: Derivative & Modulation Ladder\nV^(0..3) & d(ln P)/dt = d(ln V)/dt + i*omega\nLock V | Jacobian eta^2 | Archimedes Ring\nTriad 1/R:1/r:1/Delta | +/-8*pi Null | Tuner"]
    SEED --> ZOOM["AXIS 3: RX 11 Time-Zoom Vector\nt(tau) = t_0 + T*tau  (T = 2^zeta)\nModular Entry Phase frac(M*t_0)\nMacro Envelope <-> Meso <-> Micro Cycle"]
    SEED --> BUS["PARALLEL PERSPECTIVE BUS\nP | -P (Null) | P_bar (Conj) | ~P (NOT)\nB(t) = Sum w_j * O_j(P_j)\nLinear Delta & Energy Conservation"]
    MULT --> CORE["Single Engine Core (js/engine.js)\nQuiet, unified telemetry — zero widget sprawl"]
    DERIV --> CORE
    ZOOM --> CORE
    BUS --> CORE
```

### Two Complementary Papers, One Engine
- **[`HARMONY_ENGINE.md`](../HARMONY_ENGINE.md)** establishes the **angular / phase / conjugate** proof: complex phasors $e^{\pm i\theta}$, Frobenius eigenvalues $\lambda^k + \bar\lambda^k$, Morlet atoms, and winding ratios (`n : m : k`, `Order N`, `Phase φ`).
- **This paper (`docs/VESSEL-CALCULUS.md`)** establishes the **radial / volumetric / scale / temporal-granularity** calculus rooted in $V = \frac{4}{3}\pi(R^3 - r^3)$ — and shows via $\mathcal{P}(t) = V(t)e^{i\theta(t)}$ and $\dot{\mathcal{P}}/\mathcal{P} = \dot{V}/V + i\dot{\theta}$ how parallel perspective sends (`P / P̄ / −P / ~P`), 2D slices, 3D $\eta^\ell$ spherical multipoles, and 4-bit Violin Bow extractors all descend from one seed.

### Implemented Primitives in [`js/engine.js`](../js/engine.js) *(All Verified in `tests/vessel-calculus.test.mjs`)*

| Vessel Calculus Axis | Pure Engine Primitives in `js/engine.js` | Live Surface / Prototype |
| :--- | :--- | :--- |
| **Axis 1 (Multitudes & Sentinel)** | `sentinelRegister`, `sentinelHysteresisStep`, `clefFactor`, `pseudoMersenneDecomp`, `multitudeShell`, `sentinelOctalDecomp`, `cubeLatticeCheck` | Main app (`Hollow Vessel` Sentinel $\sigma$ + `Equations` Clef/LCS) |
| **Axis 2 (Derivative Ladder & Tuner)** | `vesselCalculus`, `vesselPerturbation`, `hypergeometricLockV`, `tunerReadout`, `keySignatureLattice`, `snapToKeySignature` | Main app (`#resTunerBar` hairline tuner + LFO Clef & Key-Sig ops) |
| **Axis 3 (RX 11 Time-Zoom)** | `sampleWindow`, `floorZoomSec`, `floorZoomLogFromSec`, `modularZoomPhase` | Main app (`Zoom Lens` & `6 · Floor WT`) |
| **Parallel Bus & Clockwork (§5.3–5.5)** | `parallelVesselBus`, `bitwiseNotNullBridge`, `diatonicModeConjugate`, `clockworkCoupling`, `pollardRhoSlice` | Main app (`ChimeRack` Master Bus `#chimeBusBar` + `Helix` toggle) |
| **Stage 4 Field Laws (§5.6)** | `sliceCalculus2D`, `cavalieriVolume`, `crossChimeSlice`, `createViscoelasticTank`, `sphericalHarmonicBasis25`, `sphericalHarmonicSpectrum`, `shellMultipoleTransfer`, `createSphericalWireframeGraph`, `cavityCollapseProfile`, `fourBitLockInYaw` | Standalone R&D spikes in [`spike/`](../spike/README.md) (`viscoelastic-slice.html`, `spherical-harmonics.html`, `violin-bow-collapse.html`) |
| **Throat & Windchime Extension (§5.8)** | `solveThroatLockVR`, `throatCalculus`, `bitwaveCompactSaw`, `windchimeStaffPotential`, `windchimeHarmonicSeries`, `windchimeStaffStreamline`, `createWormholeWindchimeGraph` | Standalone R&D spike [`spike/wormhole-windchime.html`](../spike/wormhole-windchime.html) |
| **Bijective Seed & Gestalt Monad (§§5.9–5.10)** | `bitwaveWaveHex`, `bitwaveSineHex`, `bitwaveCosineHex`, `bitwaveWavePair`, `bitwaveOctaveFamily`, `bitwaveMatchState`, `dyadicScaleState`, `bitwaveNaturalFoldHex`, `bitwaveSeedLadder`, `bijectiveSeedState`, `selfSimilarDimensionState`, `mediumTimbreState`, `archimedesSliceState`, `archimedesSliceSpec`, `kleinV4State`, `kleinCosineState`, `dimensionalOrderN`, `gestaltMonadScore` | Main app (`Σ Seed` / `E` Gestalt Monad $S_d(\theta;\,\beta) = A_d(e^{i\theta}, e^{i\beta}) \in \mathbb{C}^2$, `Klein V4`/`Klein cos`, `Dim 4^d`, Archimedes `Spec`) & `tests/triad-foundations.test.mjs`, `tests/mod-matrix.test.mjs` |
| **Two-Way PDE Folding, 4D Phase & Trackball Roll (§§5C-II–5K)** | `foldTrajectoryOnMesh` (exact $C^\infty$ $\nabla_{S^2} u$ bipolar $\chi \in [-1, +1]$), `decomposeSH` ($\ell=0..4$ modal energy & regime), `coupleMeshToTank`, `hilbertQuadrature` (boundary-detrended), `rotatePhase4D`, `phase4dColor`, `hollowSphereInertiaRatio` ($\mu_I(\eta)=\frac{1-\eta^5}{1-\eta^3}$), `createTrackballRoll`, `stepTrackballRoll` | Main app (`Fold χ` + ghost reference, unified 34-target / 21-tap `ModMatrix`, `Phase 4D β`, `Fluid Roll`, Rosetta Presets `#16–#18`, [`docs/ROSETTA-DEMO.md`](./ROSETTA-DEMO.md), `tests/two-way-folding.test.mjs`) |
| **Unified Triad Carrier & Wire (§6)** | `crossDimensionalMonad`, `cavityShellSplit`, `classifyTriadGeometry`, `triadGeometryEnvelope`, `schroederPhases`, `channelFreqGrid`, `parsevalColumnRms`, `buildTriadPacket`, `exportStpgVec`, `fourierTuningFork` | Cross-suite bridge (`chime-triad/1` + `stpg-vec/1`, verified in `tests/triad-foundations.test.mjs`) |

---

## 7. Open Questions & Edge Cases to Stress-Test Next

Before deciding how (or whether) any of this surfaces in the GUI, the math should be stress-tested against five concrete edge cases:

1. **Boundary Singularities ($\eta \to 0^+$ and $\eta \to 1^-$):**
   - As $\eta \to 0^+$ (solid ball), $\alpha = 1/\eta \to \infty$ while $\dot{\eta}/\eta$ diverges unless guarded.
   - As $\eta \to 1^-$ (zero-thickness shell), $1 - \eta^3 \to 0$ and the tuning sensitivity factor $\frac{3\eta^2}{1 - \eta^3}$ in $\dot{V}/V$ blows up smoothly — matching the physical divergence of the shell wall mode $1/(R - r)$. How should `float32` clamp or report approaching sentinels (`0x7F800000`)?
2. **Exact Bus-Null Zero Crossings ($\mathcal{B}(t) = 0$):**
   When parallel sends cancel momentarily on the master bus ($\mathcal{B}(t) \to 0$), $\dot{\mathcal{B}}(t)$ stays finite and smooth, while $\dot{\mathcal{B}}/\mathcal{B}$ exhibits a $\pi$ phase-flip pole. Separating the **raw delta $\dot{\mathcal{B}}$** (always finite) from the **normalized rate $\dot{\mathcal{B}}/\mathcal{B}$** (sentinel-guarded near $|\mathcal{B}| < \epsilon$) keeps bus telemetry rock-solid across nulls.
3. **Exact Dyadic Representation of Anchor Time $t_0$:**
   To compute $\text{frac}(M \cdot t_0)$ with zero precision loss for 256-bit `BigInt` $M$, $t_0$ should be represented as an exact dyadic rational $t_0 = a / 2^b$ (or `BigInt` numerator/denominator) rather than a naive `float64`.
4. **Closed-Loop Feedback with `ModMatrix` & Formulas:**
   When an LFO or internal formula modulates $R(t)$ or $r(t)$ inside a single frame, computing $\dot{R}, \dot{r}$ analytically (from the known LFO waveform derivative) vs. finite-difference over $\Delta t$ avoids frame-rate dependence and keeps `?static=1` 100% deterministic.
5. **Minimal GUI Expression (Zero Clutter):**
   Resolve how the unified vessel state should present itself quietly — e.g., letting the existing formula/resonance surface reflect live equilibrium vs. modulation rather than adding stacked tuner strips and alert badges.
