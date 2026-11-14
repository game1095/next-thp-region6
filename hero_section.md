---
version: 2.3.0-hero-only
name: Thailand-Post-Region-6-Design-System
description: |
  Focused Hero-only design specification for the Thailand Post Region 6 (สำนักงานไปรษณีย์เขต 6) landing page. Features an upper-sky Hero Section built around `hero.png` with a symmetrical 3-column translucent adaptive navbar, multi-layered Ken Burns & 3D parallax artwork animations, an axis-locked Kinetic + Morphing Text centerpiece ("สำนักงานไปรษณีย์เขต 6"), a vivid Red-to-Cyan pulse beam, a frosted-white scroll bridge pill, and a clean, empty pure-white canvas area (`#ffffff`) reserved directly below the hero.

assets:
  hero-background:
    filename: "hero.png"
    publicPath: "/images/hero.png"
    aspectRatio: "16:9"
    focalPoint: "center 62%"

dependencies:
  icon-pack: "lucide-react"
  motion-engine: "framer-motion"
  magicui-morphing-text: "npx shadcn@latest add @magicui/morphing-text"
  magicui-text-animate: "npx shadcn@latest add @magicui/text-animate"
  magicui-sparkles-text: "npx shadcn@latest add @magicui/sparkles-text"
  magicui-shimmer-button: "npx shadcn@latest add @magicui/shimmer-button"

colors:
  # Brand & Cyber Accents
  primary: "#da291c"
  primary-active: "#b01e0a"
  primary-glow: "rgba(218, 41, 28, 0.72)"
  cyber-cyan: "#38bdf8"
  cyber-cyan-glow: "rgba(56, 189, 248, 0.65)"

  # Hero Twilight Sky Overlay (Restricted strictly to top sky readability)
  hero-backdrop-base: "#0b112e"
  hero-top-scrim: "linear-gradient(180deg, rgba(8, 13, 38, 0.74) 0%, rgba(11, 17, 46, 0.32) 30%, rgba(11, 17, 46, 0.00) 54%)"
  hero-light-sweep: "linear-gradient(115deg, transparent 30%, rgba(56, 189, 248, 0.16) 48%, rgba(255, 255, 255, 0.22) 50%, rgba(218, 41, 28, 0.14) 52%, transparent 70%)"
  hero-bottom-divider: "linear-gradient(90deg, #da291c 0%, #38bdf8 50%, #da291c 100%)"

  # Translucent Navbar States (Transparent over Hero -> Bright White Glass on Scroll)
  nav-transparent-bg: "rgba(255, 255, 255, 0.06)"
  nav-transparent-border: "rgba(255, 255, 255, 0.18)"
  nav-scrolled-light-bg: "rgba(255, 255, 255, 0.92)"
  nav-scrolled-light-border: "#ebebeb"

  # Reserved White Canvas Below Hero
  canvas: "#ffffff"

  # Text Tokens
  ink-on-hero: "#ffffff"
  ink: "#222222"
  on-primary: "#ffffff"

typography:
  hero-kinetic-display:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', -apple-system, system-ui, sans-serif"
    fontSize: 64px
    fontWeight: 700
    lineHeight: 1.24
    letterSpacing: -0.5px
  nav-link:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: 0
  button-sm:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: 0
  caption-sm:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: 0

rounded:
  none: 0px
  sm: 8px
  md: 14px
  full: 9999px

spacing:
  xs: 4px
  sm: 8px
  md: 12px
  base: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  section: 64px

animations:
  hero-image-ken-burns:
    engine: "framer-motion"
    keyframes:
      scale: [1.04, 1.09, 1.04]
      x: [0, -8, 0]
      y: [0, -5, 0]
    durationSec: 18
    ease: "easeInOut"
    repeat: "Infinity"
  hero-image-parallax:
    engine: "framer-motion"
    maxOffsetPx: 14
    spring: { stiffness: 120, damping: 24 }
  hero-hologram-light-sweep:
    blendMode: "screen"
    background: "{colors.hero-light-sweep}"
    durationSec: 7
    repeatDelaySec: 3
  kinetic-text-entrance:
    engine: "framer-motion + @magicui/text-animate"
    initial: { opacity: 0, y: 26, letterSpacing: "0.04em", filter: "blur(6px)" }
    animate: { opacity: 1, y: 0, letterSpacing: "-0.01em", filter: "blur(0px)" }
    spring: { type: "spring", stiffness: 240, damping: 22 }
  kinetic-scroll-drift:
    engine: "framer-motion (useScroll + useTransform)"
    scrollRange: [0, 420]
    yOutput: [0, 48]
    scaleOutput: [1, 0.96]
    opacityOutput: [1, 0.85]
  hero-pulse-beam-shimmer:
    engine: "framer-motion"
    keyframes:
      scaleX: [0.88, 1.08, 0.88]
      opacity: [0.85, 1, 0.85]
    durationSec: 3.2
    ease: "easeInOut"
    repeat: "Infinity"

components:
  # --- 1. Symmetrical 3-Column Translucent Adaptive Navbar ---
  top-nav-transparent:
    position: "fixed"
    top: 0
    width: "100%"
    height: 76px
    zIndex: 50
    layoutGrid: "grid-cols-[1fr_auto_1fr] items-center"
    showBrandLogo: false
    defaultOverHero:
      backgroundColor: "{colors.nav-transparent-bg}"
      backdropFilter: "blur(10px)"
      borderBottom: "1px solid {colors.nav-transparent-border}"
      textColor: "{colors.ink-on-hero}"
      iconColor: "{colors.cyber-cyan}"
    scrolledOverWhiteSpace:
      triggerScrollY: 48
      backgroundColor: "{colors.nav-scrolled-light-bg}"
      backdropFilter: "blur(16px)"
      borderBottom: "1px solid {colors.nav-scrolled-light-border}"
      textColor: "{colors.ink}"
      iconColor: "{colors.primary}"
    centerMenuGroup:
      gridColumn: "col-start-2 justify-self-center"
      items:
        - label: "ระบบงาน/คู่มือ"
          icon: "BookOpenCheck"
          href: "#systems-manuals"
        - label: "หมายเลขโทรศัพท์ ปข.6"
          icon: "PhoneCall"
          href: "#directory"
        - label: "ทำเนียบผู้บริหาร"
          icon: "Users"
          href: "#executives"
    rightUtilities:
      gridColumn: "col-start-3 justify-self-end"
      items:
        - type: "adaptive-pill"
          label: "THP 1545"
          icon: "Headphones"
        - type: "shimmer-cta"
          component: "@magicui/shimmer-button"
          label: "เข้าสู่ระบบเจ้าหน้าที่"
          backgroundColor: "{colors.primary}"
          shimmerColor: "#ffffff"
          rounded: "{rounded.full}"

  # --- 2. Hero Section (Upper-Sky Kinetic Stage) ---
  hero-section-shell:
    backgroundColor: "{colors.hero-backdrop-base}"
    minHeight: "86vh"
    maxHeight: "900px"
    overflow: "hidden"
    position: "relative"

  hero-artwork-layer:
    src: "{assets.hero-background.publicPath}"
    objectFit: "cover"
    objectPosition: "{assets.hero-background.focalPoint}"
    animation: "{animations.hero-image-ken-burns}"
    parallax: "{animations.hero-image-parallax}"
    zIndex: 0

  hero-light-sweep-layer:
    background: "{colors.hero-light-sweep}"
    mixBlendMode: "screen"
    zIndex: 1
    pointerEvents: "none"

  hero-top-readability-scrim:
    background: "{colors.hero-top-scrim}"
    zIndex: 2
    pointerEvents: "none"

  hero-upper-sky-stage:
    position: "relative"
    zIndex: 10
    paddingTop: "112px"
    width: "100%"
    maxWidth: "1024px"
    margin: "0 auto"
    display: "flex flex-col items-center justify-center text-center"

  hero-kinetic-heading:
    components:
      - "@magicui/text-animate"
      - "@magicui/morphing-text"
      - "@magicui/sparkles-text"
    axisAlignment: "w-full flex justify-center items-center text-center"
    primaryText: "สำนักงานไปรษณีย์เขต 6"
    morphTexts:
      - "สำนักงานไปรษณีย์เขต 6"
      - "เครือข่ายบริการภาคเหนือตอนล่าง"
      - "เชื่อมโยงทุกพื้นที่ ฉับไว ทันสมัย"
    textColor: "{colors.ink-on-hero}"
    typography: "{typography.hero-kinetic-display}"
    textShadow: "0 4px 24px rgba(8, 13, 38, 0.85), 0 0 32px {colors.cyber-cyan-glow}"
    sparklesCount: 6
    sparklesColors:
      first: "{colors.cyber-cyan}"
      second: "#ff6b6b"

  hero-cyber-pulse-beam:
    width: "156px"
    height: "4px"
    rounded: "{rounded.full}"
    background: "linear-gradient(90deg, transparent 0%, {colors.primary} 28%, #ffffff 50%, {colors.cyber-cyan} 72%, transparent 100%)"
    boxShadow: "0 0 16px {colors.primary-glow}, 0 0 24px {colors.cyber-cyan-glow}"
    animation: "{animations.hero-pulse-beam-shimmer}"
    marginTop: "14px"

  hero-scroll-bridge-pill:
    position: "bottom-center"
    bottom: "24px"
    zIndex: 10
    backgroundColor: "rgba(255, 255, 255, 0.92)"
    backdropFilter: "blur(12px)"
    border: "1px solid #ffffff"
    textColor: "{colors.ink}"
    accentDotColor: "{colors.primary}"
    typography: "{typography.caption-sm}"
    rounded: "{rounded.full}"
    padding: "8px 18px"
    boxShadow: "0 4px 16px rgba(8, 13, 38, 0.24)"
    label: "เลื่อนดูบริการ"

  # --- 3. Reserved Empty White Space Below Hero ---
  below-hero-white-canvas:
    backgroundColor: "{colors.canvas}"
    borderTop: "2px solid transparent"
    topAccentGradient: "{colors.hero-bottom-divider}"
    minHeight: "360px"
    width: "100%"
    contentState: "empty-placeholder"
---

## Overview

This specification defines the **Hero Section** and **Top Navigation** for the **Thailand Post Region 6 (สำนักงานไปรษณีย์เขต 6)** landing page, paired with a clean, **empty pure-white canvas (`#ffffff`)** directly below the fold so subsequent Light Theme sections can be added incrementally:

1. **Symmetrical Translucent Adaptive Navbar (`top-nav-transparent`):** Uses a `grid-cols-[1fr_auto_1fr]` layout with no left brand logo—keeping the three navigation items (`ระบบงาน/คู่มือ`, `หมายเลขโทรศัพท์ ปข.6`, `ทำเนียบผู้บริหาร`) locked to the **exact horizontal center** (`col-start-2`) while utility pills sit flush right (`col-start-3`). Over the Hero Section, it renders as ultra-clean translucent glass (`rgba(255, 255, 255, 0.06)` + `blur(10px)`). When scrolled into the white canvas area below (`scrollY > 48px`), it transitions into **frosted white glass (`rgba(255, 255, 255, 0.92)`) with `#222222` ink and `#da291c` red accents**.
2. **Axis-Locked Kinetic Hero Typography (`hero-kinetic-heading`):** Positioned in the open upper-sky corridor (`padding-top: 112px`) with a full-width symmetrical centering wrapper (`w-full flex justify-center text-center`) so every morphing phrase aligns directly above the red building sign (`สำนักงานไปรษณีย์ เขต 6`) without shifting horizontally. Combines **Kinetic Text** spring physics, `@magicui/morphing-text`, `@magicui/sparkles-text`, and a **Red-to-Cyan Pulse Beam**.
3. **Living Hero Artwork (`hero.png`):** Enhanced with a subtle continuous **Ken Burns breathing zoom**, **3D mouse parallax**, and an additive **`screen`-blended holographic light sweep** that highlights the cyber lines in `hero.png` without darkening the building.
4. **Reserved Blank White Space (`below-hero-white-canvas`):** Immediately beneath the hero's `2px` gradient accent edge, the page renders a clean, empty `#ffffff` canvas (`min-height: 360px`) with no cards, directories, or footer elements—ready for future Light Theme content blocks.

---

## Setup & Dependencies

### 1. Install Required Packages
```bash
npm install lucide-react framer-motion
npx shadcn@latest add @magicui/morphing-text
npx shadcn@latest add @magicui/text-animate
npx shadcn@latest add @magicui/sparkles-text
npx shadcn@latest add @magicui/shimmer-button
```

### 2. Asset & Font Setup
- Save the twilight headquarters image as **`public/images/hero.png`** (`/images/hero.png`).
- Configure **`IBM Plex Sans Thai`** (`400`, `500`, `600`, `700`) with `Inter` fallback in your root layout.

---

## Hero Layer Stack & Animation Choreography

| Z-Index | Layer Name | Animation & Visual Specification |
|---|---|---|
| **`z-0`** | `hero-artwork-layer` (`/images/hero.png`) | **Dual Motion:** (1) Continuous Ken Burns ambient breathe (`scale: 1.04 → 1.09 → 1.04`, `18s` ease-in-out infinite) + (2) Framer Motion cursor parallax (`±14px` X/Y inverse spring). Framed at `object-position: center 62%`. |
| **`z-[1]`** | `hero-light-sweep-layer` | Diagonal holographic light sheen (`mix-blend-mode: screen`) sweeping across the sky and roofline every `10s`, echoing the cyan and red cyber beams in `hero.png`. |
| **`z-[2]`** | `hero-top-readability-scrim` | Top-only directional gradient (`rgba(8, 13, 38, 0.74)` → `0%` at `54%` height). Ensures crisp contrast for the translucent navbar and white kinetic text while keeping the building brightly lit. |
| **`z-10`** | `hero-upper-sky-stage` | Centered flex column at `pt-[112px]` in the upper sky gap. Runs **Kinetic Text** entrance (`blur(6px) → blur(0)`, `y: 26 → 0`, letter-spacing settle), scroll-linked kinetic drift (`useScroll` + `useTransform`), axis-locked `@magicui/morphing-text` inside `@magicui/sparkles-text`, and `{components.hero-cyber-pulse-beam}`. |
| **`z-10`** | `hero-scroll-bridge-pill` | High-contrast frosted white capsule (`rgba(255, 255, 255, 0.92)`, `blur(12px)`, `#222222` ink, `#da291c` animated dot) anchored at `bottom: 24px` over the courtyard pavement to guide smoothly into the white canvas below. |
| **`z-50`** | `top-nav-transparent` | Fixed `76px` symmetrical 3-column translucent glass header (`grid-cols-[1fr_auto_1fr]`). Smoothly flips to bright white frosted glass (`rgba(255, 255, 255, 0.92)`) when `scrollY > 48px`. |

---

## Reserved White Canvas Below Hero

- **Container (`below-hero-white-canvas`):** Renders directly beneath `hero-section-shell` as a pure `#ffffff` (`{colors.canvas}`) full-width area with `min-height: 360px` (`~45vh`) and a crisp `2px` red-to-cyan-to-red gradient top edge (`{colors.hero-bottom-divider}`).
- **Intentional Blank State:** Contains **no cards, search bars, directories, or footer elements** in this phase—preserving clean white breathing room so the user can test the scroll transition (including the navbar's transition from translucent glass to frosted white glass) and build upcoming sections step by step.

---

## Do's and Don'ts

### Do
- Render **only** the `top-nav-transparent`, `hero-section-shell`, and the empty `below-hero-white-canvas` (`#ffffff`, `min-height: 360px`).
- Align the top navbar using a **symmetrical 3-column grid (`grid-cols-[1fr_auto_1fr]`)** so the 3 center navigation links (`ระบบงาน/คู่มือ`, `หมายเลขโทรศัพท์ ปข.6`, `ทำเนียบผู้บริหาร`) sit dead-center directly above the hero headline.
- Keep the Hero **Kinetic Text** locked on the horizontal center axis (`w-full flex justify-center text-center`) inside the **upper-sky safe zone** (`pt-[112px]`) with `line-height: 1.24` so Thai upper tone marks (`ิ ี ึ ื ่ ้ ๊ ๋`) never clip and the Region 6 building remains 100% visible.

### Don't
- **Don't** generate any content sections, service cards, phone directories, executive grids, or footers inside the white space below the hero—keep that space clean and empty (`#ffffff`).
- **Don't** use dark backgrounds below the hero section or in the scrolled navbar state.
- **Don't** restore the top-left brand logo block in the navbar.

---

## Responsive Behavior

| Breakpoint | Width | Key Adaptations |
|---|---|---|
| **Mobile** | `< 744px` | Hero height `76vh` (`min-h-[580px]`), `object-position: center 68%`; `hero-kinetic-display` scales `64px → 32px`; translucent navbar opens a **bright white frosted drawer** (`#ffffff`) with the 3 menus; empty `#ffffff` canvas below holds `min-h-[280px]`. |
| **Tablet** | `744px – 1128px` | `hero-kinetic-display` at `48px`; `pt-[104px]`; empty `#ffffff` canvas below holds `min-h-[320px]`. |
| **Desktop** | `1128px – 1440px` | Full `64px` axis-locked Kinetic + Morphing Text in upper sky; symmetrical 3-column translucent navbar; Ken Burns + 3D parallax + holographic light sweep on `hero.png`; empty `#ffffff` canvas below holds `min-h-[360px]`. |
| **Wide** | `> 1440px` | `hero.png` spans `100vw` (`max-h-[900px]`); empty `#ffffff` canvas spans `100vw` beneath. |