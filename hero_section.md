---
version: 4.0.0-architectural-luxury
name: Thailand-Post-Region-6-Sovereign-Design-System
description: |
  Complete ground-up architectural redesign for the Thailand Post Region 6 (สำนักงานไปรษณีย์เขต 6) Hero Section. 
  Engineered specifically around the exact visual geometry of `hero.png` (featuring the iconic white modernist headquarters, national flag on the left, holographic document nodes at top-left, holographic mail network at top-right, and a clean V-shaped central sky corridor). 
  Replaces generic "AI neon clutter" with Architectural Editorial Luxury: a floating Liquid-Glass Capsule Navbar, high-contrast metallic-white display typography nested cleanly in the V-shaped upper sky valley, a subtle kinetic architectural light trace, a bottom-docked frosted glass Command Bar with real-time operational pulse, and a clean pure-white canvas (`#ffffff`) directly below.

assets:
  hero-background:
    filename: "hero.png"
    publicPath: "/images/hero.png"
    aspectRatio: "16:9"
    # Calibrated specifically to frame the white headquarters, flag, and upper sky valley
    focalPoint: "center 58%"
    compositionZones:
      topLeftCluster: "0%–28% X, 8%–42% Y (Holographic Document & Cloud Nodes — Keep 100% Unobstructed)"
      topRightCluster: "70%–96% X, 6%–38% Y (Holographic Mail Network — Keep 100% Unobstructed)"
      centralSkyValley: "28%–70% X, 12%–42% Y (Prime Typography Safe Zone)"
      architecturalCenterpiece: "10%–92% X, 36%–76% Y (White Modernist Building & Red Sign — Keep 100% Unobstructed)"
      foregroundCourtyard: "0%–100% X, 76%–100% Y (Circuit-etched Asphalt — Anchor for Floating Command Dock)"

dependencies:
  icon-pack: "lucide-react"
  motion-engine: "framer-motion"
  magicui-text-animate: "npx shadcn@latest add @magicui/text-animate"
  magicui-word-rotate: "npx shadcn@latest add @magicui/word-rotate"
  magicui-shimmer-button: "npx shadcn@latest add @magicui/shimmer-button"
  magicui-border-beam: "npx shadcn@latest add @magicui/border-beam"

colors:
  # Sovereign Brand Palette (Refined, High-Trust Editorial Tones)
  primary: "#da291c"
  primary-deep: "#9e1910"
  primary-glow: "rgba(218, 41, 28, 0.45)"
  platinum-white: "#ffffff"
  silver-mist: "#e2e8f0"
  cyber-ice: "#7dd3fc"
  cyber-ice-subtle: "rgba(125, 211, 252, 0.35)"

  # Atmospheric Depth & Readability Scrims (Precision-Masked)
  hero-base-navy: "#090e24"
  # Central radial-top vignette that protects ONLY the V-shaped sky valley without dimming the left/right holograms
  hero-sky-valley-scrim: "radial-gradient(ellipse 52% 38% at 50% 22%, rgba(7, 11, 30, 0.72) 0%, rgba(9, 14, 36, 0.35) 58%, rgba(9, 14, 36, 0.00) 100%)"
  # Subtle bottom courtyard gradient to ground the floating architectural command dock
  hero-courtyard-grounding: "linear-gradient(180deg, rgba(9, 14, 36, 0.00) 72%, rgba(7, 11, 28, 0.58) 100%)"
  # Crisp architectural hairline divider into white canvas
  hero-bottom-hairline: "linear-gradient(90deg, rgba(218, 41, 28, 0.15) 0%, #da291c 35%, #38bdf8 65%, rgba(56, 189, 248, 0.15) 100%)"

  # Floating Liquid-Glass Pill Navbar (Over Hero -> Crisp White Bar on Scroll)
  nav-pill-glass-bg: "rgba(10, 16, 40, 0.48)"
  nav-pill-glass-border: "rgba(255, 255, 255, 0.16)"
  nav-pill-inner-highlight: "inset 0 1px 0 0 rgba(255, 255, 255, 0.22)"
  nav-scrolled-bg: "rgba(255, 255, 255, 0.94)"
  nav-scrolled-border: "rgba(15, 23, 42, 0.08)"

  # Reserved White Canvas Below Hero
  canvas: "#ffffff"
  ink-on-hero: "#ffffff"
  ink-secondary-on-hero: "#cbd5e1"
  ink-dark: "#0f172a"

typography:
  hero-editorial-display:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 60px
    fontWeight: 700
    lineHeight: 1.24
    letterSpacing: -0.8px
  hero-editorial-subtitle:
    fontFamily: "'IBM Plex Sans Thai', 'Inter', sans-serif"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0.2px
  hero-eyebrow-kicker:
    fontFamily: "'Inter', 'IBM Plex Sans Thai', sans-serif"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 2.4px
    textTransform: "uppercase"
  nav-pill-link:
    fontFamily: "'IBM Plex Sans Thai', 'Inter', sans-serif"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: 0.1px
  dock-label:
    fontFamily: "'IBM Plex Sans Thai', 'Inter', sans-serif"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.3

rounded:
  sm: 8px
  md: 16px
  lg: 24px
  full: 9999px

animations:
  # Ultra-smooth cinematic breathing zoom (slow & dignified, never dizzying)
  cinematic-architectural-drift:
    engine: "framer-motion"
    keyframes:
      scale: [1.02, 1.055, 1.02]
      y: [0, -6, 0]
    durationSec: 24
    ease: "easeInOut"
    repeat: "Infinity"

  # Subtle 3D perspective tilt responding gently to cursor position
  spatial-perspective-parallax:
    engine: "framer-motion"
    maxTranslatePx: 10
    spring: { stiffness: 90, damping: 28 }

  # Crisp editorial word reveal (Mask-up reveal, cleaner & more luxurious than morphing blobs)
  editorial-mask-reveal:
    engine: "framer-motion + @magicui/text-animate"
    initial: { opacity: 0, y: 24, clipPath: "inset(0% 0% 100% 0%)" }
    animate: { opacity: 1, y: 0, clipPath: "inset(0% 0% 0% 0%)" }
    transition: { duration: 0.85, ease: [0.16, 1, 0.3, 1] }

  # Floating navbar spring transition on scroll
  nav-morph-transition:
    engine: "framer-motion"
    transition: { type: "spring", stiffness: 260, damping: 28 }

components:
  # --- 1. Floating Liquid-Glass Capsule Navbar (Architectural & Uncluttered) ---
  floating-capsule-navbar:
    position: "fixed"
    top: "20px"
    left: "50%"
    transform: "translateX(-50%)"
    width: "min(92vw, 960px)"
    height: "58px"
    zIndex: 50
    rounded: "{rounded.full}"
    layout: "flex items-center justify-between px-3 pl-6"
    showBrandLogo: false
    defaultOverHero:
      backgroundColor: "{colors.nav-pill-glass-bg}"
      backdropFilter: "blur(20px) saturate(160%)"
      border: "1px solid {colors.nav-pill-glass-border}"
      boxShadow: "0 16px 40px -12px rgba(5, 8, 24, 0.65), {colors.nav-pill-inner-highlight}"
      textColor: "{colors.ink-on-hero}"
      iconColor: "{colors.cyber-ice}"
    scrolledOverWhiteSpace:
      triggerScrollY: 60
      top: "14px"
      backgroundColor: "{colors.nav-scrolled-bg}"
      backdropFilter: "blur(20px) saturate(180%)"
      border: "1px solid {colors.nav-scrolled-border}"
      boxShadow: "0 12px 32px -8px rgba(15, 23, 42, 0.10)"
      textColor: "{colors.ink-dark}"
      iconColor: "{colors.primary}"
    navigationItems:
      - label: "ระบบงาน / คู่มือ"
        icon: "Layers"
        href: "#systems-manuals"
      - label: "หมายเลขโทรศัพท์ ปข.6"
        icon: "Phone"
        href: "#directory"
      - label: "ทำเนียบผู้บริหาร"
        icon: "Award"
        href: "#executives"
    rightActionGroup:
      - type: "hotline-badge"
        label: "1545"
        icon: "Headphones"
        style: "subtle-glass-divider"
      - type: "shimmer-cta"
        component: "@magicui/shimmer-button"
        label: "เข้าสู่ระบบเจ้าหน้าที่"
        backgroundColor: "{colors.primary}"
        shimmerColor: "rgba(255,255,255,0.65)"
        height: "40px"
        padding: "0 20px"
        rounded: "{rounded.full}"

  # --- 2. Hero Section Shell (Full-Bleed Architectural Frame) ---
  hero-section-shell:
    backgroundColor: "{colors.hero-base-navy}"
    height: "92vh"
    minHeight: "720px"
    maxHeight: "960px"
    overflow: "hidden"
    position: "relative"

  hero-artwork-layer:
    src: "{assets.hero-background.publicPath}"
    objectFit: "cover"
    objectPosition: "{assets.hero-background.focalPoint}"
    animation: "{animations.cinematic-architectural-drift}"
    parallax: "{animations.spatial-perspective-parallax}"
    zIndex: 0

  hero-valley-readability-scrim:
    background: "{colors.hero-sky-valley-scrim}"
    zIndex: 1
    pointerEvents: "none"

  hero-courtyard-scrim:
    background: "{colors.hero-courtyard-grounding}"
    zIndex: 1
    pointerEvents: "none"

  # --- 3. V-Shaped Sky Valley Editorial Centerpiece ---
  hero-sky-valley-stage:
    position: "relative"
    zIndex: 10
    paddingTop: "118px"
    width: "100%"
    maxWidth: "780px" # Constrained strictly so left/right holographic artwork stays 100% clear
    margin: "0 auto"
    display: "flex flex-col items-center text-center px-4"

  hero-kicker-eyebrow:
    display: "inline-flex items-center gap-2.5"
    marginBottom: "14px"
    leftAccentRule: "w-6 h-[1px] bg-gradient-to-r from-transparent to-[#7dd3fc]"
    rightAccentRule: "w-6 h-[1px] bg-gradient-to-l from-transparent to-[#da291c]"
    text: "THAILAND POST • REGION 6 HEADQUARTERS"
    typography: "{typography.hero-eyebrow-kicker}"
    textColor: "{colors.silver-mist}"

  hero-primary-title:
    component: "@magicui/text-animate"
    animationType: "blurInUp"
    by: "word"
    text: "สำนักงานไปรษณีย์เขต 6"
    typography: "{typography.hero-editorial-display}"
    # Luxury metallic white gradient text with deep architectural drop-shadow
    backgroundImage: "linear-gradient(180deg, #ffffff 0%, #ffffff 68%, #cbd5e1 100%)"
    backgroundClip: "text"
    filter: "drop-shadow(0 6px 24px rgba(6, 10, 28, 0.90))"

  hero-rotating-value-line:
    display: "flex items-center justify-center gap-2 mt-2"
    typography: "{typography.hero-editorial-subtitle}"
    textColor: "{colors.ink-secondary-on-hero}"
    staticPrefix: "ศูนย์กลางเครือข่ายสื่อสารและโลจิสติกส์"
    rotatingComponent:
      component: "@magicui/word-rotate"
      duration: 3200
      words:
        - "ภาคเหนือตอนล่าง ครบวงจร"
        - "เชื่อมโยงทุกพื้นที่ ฉับไว แม่นยำ"
        - "ยกระดับบริการดิจิทัลภาครัฐ"
      highlightColor: "{colors.platinum-white}"
      fontWeight: 600

  hero-precision-divider:
    marginTop: "20px"
    width: "120px"
    height: "2px"
    rounded: "{rounded.full}"
    background: "linear-gradient(90deg, transparent 0%, {colors.primary} 30%, #ffffff 50%, {colors.cyber-ice} 70%, transparent 100%)"
    boxShadow: "0 0 14px rgba(125, 211, 252, 0.55)"

  # --- 4. Bottom-Docked Frosted Architectural Command Strip ---
  hero-bottom-command-dock:
    position: "absolute"
    bottom: "28px"
    left: "50%"
    transform: "translateX(-50%)"
    zIndex: 15
    width: "min(92vw, 720px)"
    height: "52px"
    rounded: "{rounded.full}"
    backgroundColor: "rgba(10, 16, 40, 0.62)"
    backdropFilter: "blur(20px) saturate(160%)"
    border: "1px solid rgba(255, 255, 255, 0.16)"
    boxShadow: "0 20px 44px -10px rgba(4, 7, 20, 0.75), inset 0 1px 0 0 rgba(255, 255, 255, 0.18)"
    borderBeam:
      component: "@magicui/border-beam"
      size: 90
      duration: 7
      colorFrom: "{colors.primary}"
      colorTo: "{colors.cyber-ice}"
    layout: "flex items-center justify-between px-5"
    leftMetadata:
      dotColor: "#22c55e"
      label: "พื้นที่รับผิดชอบ 8 จังหวัด"
    rightScrollAction:
      label: "เลื่อนสำรวจบริการ"
      icon: "ArrowDown"
      textColor: "{colors.platinum-white}"

  # --- 5. Reserved Empty White Space Below Hero ---
  below-hero-white-canvas:
    backgroundColor: "{colors.canvas}"
    borderTop: "2px solid transparent"
    topAccentGradient: "{colors.hero-bottom-hairline}"
    minHeight: "360px"
    width: "100%"
    contentState: "empty-placeholder"
---

## Architectural Design Philosophy (Why v4.0 Looks Truly Premium)

Instead of adding noisy AI particles or heavy neon text effects on top of an already rich digital artwork (`hero.png`), **v4.0 treats the illustration like an architectural photograph** and applies **Swiss-Editorial + Sovereign GovTech** restraint:

1. **Precision Composition Mapping (`hero.png` Geometry):**
   - Your artwork has holographic document/cloud nodes on the **top-left (`0%–28%`)**, holographic mail envelopes on the **top-right (`70%–96%`)**, the Thai flag on the left, and the white headquarters building across the middle.
   - This leaves a natural **V-shaped open sky corridor (`28%–70% X`)** right above the building's center pediment. The typography is constrained to `max-width: 780px` inside this exact corridor so **zero UI elements ever collide with the holographic icons or the building roof**.

2. **Floating Liquid-Glass Capsule Navbar (`floating-capsule-navbar`):**
   - Replaces the standard full-width edge-to-edge bar with a detached, floating **Liquid-Glass Pill (`max-width: 960px`, `top: 20px`)** featuring an inner top specular highlight (`inset 0 1px 0 rgba(255,255,255,0.22)`). This immediately gives the page a bespoke, modern product feel (similar to Apple / Linear / Stripe) rather than a default template.

3. **Editorial Typography Hierarchy over "Morphing Blobs":**
   - Uses a crisp uppercase architectural kicker (`THAILAND POST • REGION 6 HEADQUARTERS`) flanked by hairline rules, followed by a razor-sharp metallic-white `60px` headline (`สำนักงานไปรษณีย์เขต 6`) and a clean rotating subtitle line (`@magicui/word-rotate`). Removing text blur-morphing makes the Thai typography look infinitely sharper, calmer, and more authoritative.

4. **Bottom-Docked Architectural Command Strip (`hero-bottom-command-dock`):**
   - Anchored cleanly over the dark asphalt foreground at the bottom of the hero, this sleek frosted glass capsule balances the floating navbar at the top—displaying regional coverage status on the left and a smooth scroll cue on the right, framed by a subtle `@magicui/border-beam`.

---

## Setup & Dependencies

### 1. Install Required Packages

```bash
npm install lucide-react framer-motion
npx shadcn@latest add @magicui/text-animate
npx shadcn@latest add @magicui/word-rotate
npx shadcn@latest add @magicui/shimmer-button
npx shadcn@latest add @magicui/border-beam
```

### 2. Asset & Font Configuration

- Place the attached headquarters image at **`public/images/hero.png`** (`/images/hero.png`).
- Load **`IBM Plex Sans Thai`** (`400`, `500`, `600`, `700`) and **`Inter`** (`500`, `600`) in your root layout.

---

## Layer Choreography Stack

| Z-Index     | Layer Name                                | Visual & Motion Specification                                                                                                                                                                               |
| ----------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`z-0`**   | `hero-artwork-layer` (`/images/hero.png`) | Framed at `object-position: center 58%`. Slow, dignified `24s` breathing scale (`1.02 → 1.055 → 1.02`) paired with subtle `±10px` damped cursor parallax.                                                   |
| **`z-[1]`** | `hero-valley-readability-scrim`           | Elliptical radial vignette (`52% × 38%` at `50% 22%`) that darkens _only_ the empty sky behind the headline while leaving the left/right holograms and white building 100% luminous.                        |
| **`z-[1]`** | `hero-courtyard-scrim`                    | Gentle bottom gradient (`72% → 100% Y`) so the bottom command dock reads effortlessly against the circuit-etched pavement.                                                                                  |
| **`z-10`**  | `hero-sky-valley-stage`                   | Positioned at `pt-[118px]`, `max-w-[780px]`. Houses the hairline eyebrow kicker, metallic-white `60px` headline (`blurInUp`), rotating subtitle (`@magicui/word-rotate`), and `120px` precision light rule. |
| **`z-15`**  | `hero-bottom-command-dock`                | Floating `720px` dark-frosted capsule at `bottom: 28px` with `@magicui/border-beam`, regional status indicator, and scroll trigger.                                                                         |
| **`z-50`**  | `floating-capsule-navbar`                 | Detached `960px` Liquid-Glass Pill at `top: 20px`. Morphs smoothly into a crisp white floating pill (`rgba(255,255,255,0.94)`) when `scrollY > 60px`.                                                       |

---

## Do's and Don'ts

### Do

- Keep the central headline container constrained to `max-width: 780px` so the **top-left document holograms**, **Thai flag**, and **top-right envelope holograms** in `hero.png` remain completely unobstructed.
- Maintain generous `line-height: 1.24` on `hero-editorial-display` so Thai upper vowels and tone marks (`ิ ี ึ ื ่ ้ ๊ ๋`) render cleanly without clipping.
- Keep `below-hero-white-canvas` completely empty (`#ffffff`, `min-height: 360px`) below the `2px` hairline divider so future sections can be built cleanly.

### Don't

- **Don't** add artificial sparkles, floating confetti particles, or heavy neon outer glows over the artwork—the illustration already contains rich holographic lighting.
- **Don't** stretch the navbar edge-to-edge; keep it as a floating **Liquid-Glass Capsule** so the twilight sky frames it on all sides.
- **Don't** add any cards, directories, or footer content inside the reserved `#ffffff` space below the hero.

---

## Responsive Behavior

| Breakpoint  | Width             | Key Adaptations                                                                                                                                                                                                                                                                                 |
| ----------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Mobile**  | `< 744px`         | Hero height `82vh` (`min-h-[620px]`), `object-position: center 62%`; floating navbar adapts to `width: 92vw` with a clean mobile menu trigger; headline scales `60px → 32px`; bottom dock stacks into a compact pill (`เลื่อนสำรวจบริการ`); empty `#ffffff` canvas below holds `min-h-[280px]`. |
| **Tablet**  | `744px – 1128px`  | `hero-editorial-display` at `46px`; `max-w-[640px]` sky valley stage; floating navbar at `90vw`; empty `#ffffff` canvas below holds `min-h-[320px]`.                                                                                                                                            |
| **Desktop** | `1128px – 1440px` | Full `60px` metallic-white display typography nested cleanly in the V-shaped sky corridor; `960px` Liquid-Glass floating navbar; `720px` bottom command dock; empty `#ffffff` canvas below holds `min-h-[360px]`.                                                                               |
| **Wide**    | `> 1440px`        | `hero.png` spans `100vw` (`max-h-[960px]`); floating navbar and bottom dock remain centered at `960px` and `720px` for optimal visual proportion.                                                                                                                                               |
