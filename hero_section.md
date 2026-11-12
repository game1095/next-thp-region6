---
version: 1.1.0
name: Thailand-Post-Region-6-Design-System
description: |
  A high-impact, minimalist public-service and internal portal anchored on a pure white canvas (`#ffffff`) and Thailand Post Red (`#da291c`). Modeled after clean white-canvas architectural clarity, the system strips away visual clutter in the Hero Section to create a commanding spatial stage: a dense, high-visibility `Floating 3D Particles` field (120–160 floating 3D geometric forms) paired with a monumental, vertically-centered `Morphing Text` display headline ("สำนักงานไปรษณีย์เขต 6" at `76px`) and a signature red geometric accent bar. Top navigation is streamlined to three core organizational portals: ระบบงาน/คู่มือ, หมายเลขโทรศัพท์ ปข.6, and ทำเนียบผู้บริหาร.

dependencies:
  icon-pack: "lucide-react"
  magicui-particles: "npx shadcn@latest add @magicui/floating-3d-particles"
  magicui-morphing-text: "npx shadcn@latest add @magicui/morphing-text"

colors:
  primary: "#da291c"
  primary-active: "#b01e0a"
  primary-disabled: "#fad2cf"
  primary-error-text: "#c13515"
  primary-error-text-hover: "#b32505"
  accent-gold: "#d97706"
  accent-navy: "#1e3a8a"
  ink: "#222222"
  body: "#3f3f3f"
  muted: "#6a6a6a"
  muted-soft: "#929292"
  hairline: "#dddddd"
  hairline-soft: "#ebebeb"
  border-strong: "#c1c1c1"
  canvas: "#ffffff"
  surface-soft: "#f7f7f7"
  surface-card: "#ffffff"
  surface-strong: "#f2f2f2"
  on-primary: "#ffffff"
  on-dark: "#ffffff"
  legal-link: "#428bff"
  status-success: "#03904a"
  scrim: "#000000"
  particle-primary: "rgba(218, 41, 28, 0.55)"
  particle-soft-red: "rgba(218, 41, 28, 0.24)"
  particle-ink: "rgba(34, 34, 34, 0.28)"
  particle-muted: "rgba(120, 120, 120, 0.30)"

typography:
  hero-morph-display:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', -apple-system, system-ui, Roboto, sans-serif"
    fontSize: 76px
    fontWeight: 700
    lineHeight: 1.18
    letterSpacing: -1.2px
  display-xl:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', -apple-system, system-ui, sans-serif"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1.43
    letterSpacing: 0
  display-lg:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 22px
    fontWeight: 500
    lineHeight: 1.18
    letterSpacing: -0.44px
  display-md:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 21px
    fontWeight: 700
    lineHeight: 1.43
    letterSpacing: 0
  display-sm:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.20
    letterSpacing: -0.18px
  title-md:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: 0
  title-sm:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: 0
  body-md:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.50
    letterSpacing: 0
  body-sm:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
    letterSpacing: 0
  caption:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.29
    letterSpacing: 0
  caption-sm:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.23
    letterSpacing: 0
  badge:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1.18
    letterSpacing: 0
  micro-label:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 1.33
    letterSpacing: 0
  uppercase-tag:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 9px
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: 0.32px
    textTransform: uppercase
  button-md:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: 0
  button-sm:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.29
    letterSpacing: 0
  link:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
    letterSpacing: 0
  nav-link:
    fontFamily: "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: 0

rounded:
  none: 0px
  xs: 4px
  sm: 8px
  md: 14px
  lg: 20px
  xl: 32px
  full: 9999px

spacing:
  xxs: 2px
  xs: 4px
  sm: 8px
  md: 12px
  base: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  section: 64px

components:
  hero-section-shell:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    minHeight: 720px
    padding: 80px 24px
  hero-particles-layer:
    component: "@magicui/floating-3d-particles"
    particleCount: 140
    sizeRange: [6, 28]
    opacityRange: [0.25, 0.65]
    colors: ["{colors.particle-primary}", "{colors.particle-soft-red}", "{colors.particle-ink}", "{colors.particle-muted}"]
    zIndex: 0
    pointerEvents: "none"
  hero-morphing-heading:
    component: "@magicui/morphing-text"
    primaryText: "สำนักงานไปรษณีย์เขต 6"
    morphTexts:
      - "สำนักงานไปรษณีย์เขต 6"
      - "เครือข่ายบริการภาคเหนือตอนล่าง"
      - "เชื่อมโยงทุกพื้นที่ ฉับไว ทันสมัย"
    textColor: "{colors.ink}"
    typography: "{typography.hero-morph-display}"
    zIndex: 10
  hero-accent-bar:
    backgroundColor: "{colors.primary}"
    width: 64px
    height: 5px
    rounded: "{rounded.full}"
  top-nav:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.nav-link}"
    height: 80px
    menuItems:
      - label: "ระบบงาน/คู่มือ"
        icon: "FolderKanban"
      - label: "หมายเลขโทรศัพท์ ปข.6"
        icon: "PhoneCall"
      - label: "ทำเนียบผู้บริหาร"
        icon: "Users"
  product-tab-active:
    backgroundColor: transparent
    textColor: "{colors.ink}"
    typography: "{typography.nav-link}"
    rounded: "{rounded.none}"
  product-tab-inactive:
    backgroundColor: transparent
    textColor: "{colors.muted}"
    typography: "{typography.nav-link}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button-md}"
    rounded: "{rounded.sm}"
    padding: 14px 24px
    height: 48px
  button-primary-active:
    backgroundColor: "{colors.primary-active}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
  button-primary-disabled:
    backgroundColor: "{colors.primary-disabled}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
  button-secondary:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.button-md}"
    rounded: "{rounded.sm}"
    padding: 13px 23px
    height: 48px
  button-tertiary-text:
    backgroundColor: transparent
    textColor: "{colors.ink}"
    typography: "{typography.button-md}"
  button-pill-red:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button-sm}"
    rounded: "{rounded.full}"
    padding: 10px 20px
  icon-button-circle:
    backgroundColor: "{colors.surface-strong}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    height: 32px
  icon-button-outline:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    height: 40px
  category-strip:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.muted}"
    typography: "{typography.button-sm}"
  category-tab-active:
    backgroundColor: transparent
    textColor: "{colors.ink}"
    typography: "{typography.button-sm}"
    rounded: "{rounded.none}"
  service-card:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
  service-card-photo:
    rounded: "{rounded.md}"
  news-card:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.title-md}"
    rounded: "{rounded.md}"
  branch-link-block:
    backgroundColor: transparent
    textColor: "{colors.ink}"
    typography: "{typography.title-sm}"
  highlight-badge:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    padding: 4px 10px
  announcement-row:
    backgroundColor: transparent
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    padding: 12px 0
  contact-card:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: 24px
  text-input:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 14px 12px
    height: 56px
  footer-light:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    padding: 48px 80px
  footer-link:
    backgroundColor: transparent
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
  legal-band:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.muted}"
    typography: "{typography.caption-sm}"
---

## Overview

**Thailand Post Region 6 (สำนักงานไปรษณีย์เขต 6)** uses a clean, modern white-canvas architecture (`#ffffff`) paired with deep near-black ink (`#222222`) and **Thailand Post Red** (`#da291c`) as the single brand voltage.

To achieve a bold, uncluttered visual identity, all secondary hero widgets (eyebrow pills, descriptive paragraphs, search bars, quick-action chips, and metric rows) have been stripped from the fold. Instead, the **Hero Section** acts as a pure, monumental spatial centerpiece:

1. **Rich 3D Particle Field (`z-0`):** `@magicui/floating-3d-particles` populates the entire hero viewport with **120–160 tactile 3D floating spheres and geometric forms** in multi-tonal Thailand Post Red and warm charcoal grays, creating unmistakable 3D depth across the white floor.
2. **Monumental Morphing Typography (`z-10`):** `@magicui/morphing-text` commands the center of the stage at **`76px`** (`{typography.hero-morph-display}`), displaying **"สำนักงานไปรษณีย์เขต 6"** anchored above a crisp `{colors.primary}` red geometric accent bar (`{component.hero-accent-bar}`).
3. **Focused Top Navigation:** The top header organizes access into three clear organizational menus: **ระบบงาน/คู่มือ**, **หมายเลขโทรศัพท์ ปข.6**, and **ทำเนียบผู้บริหาร**.

**Key Characteristics:**
- **Zero-Clutter Hero Stage:** Removing extra badges, subtitles, search inputs, and KPI strips elevates the `MorphingText` headline into an unmistakable focal point.
- **High-Density 3D Particles:** `140` particles with larger radii (`6px–28px`) and higher contrast opacity (`0.25–0.65`) ensure the floating 3D objects are prominently visible across desktop and mobile viewports.
- **Streamlined 3-Menu Header:** Direct navigation to `ระบบงาน/คู่มือ`, `หมายเลขโทรศัพท์ ปข.6`, and `ทำเนียบผู้บริหาร` paired with `lucide-react` icons.
- **Thai-Optimized Typography:** `IBM Plex Sans Thai` with `1.18` line-height and generous vertical padding so upper Thai vowels and tone marks (`ิ ี ึ ื ่ ้ ๊ ๋`) remain crisp during morphing transitions.

---

## Setup & Dependencies

Install the required icon library and Magic UI components via CLI:

### 1. Icon Pack (`lucide-react`)
```bash
npm install lucide-react
```
**Standard Icon Mapping:**
- **Top Navigation Menus:**
  - `FolderKanban` (or `BookOpenCheck`): **ระบบงาน/คู่มือ**
  - `PhoneCall`: **หมายเลขโทรศัพท์ ปข.6**
  - `Users`: **ทำเนียบผู้บริหาร**
- **Header Utilities:** `Phone` (THP 1545), `ArrowRight` (เข้าสู่ระบบเจ้าหน้าที่), `Menu` (Mobile drawer)
- **Hero Scroll Indicator:** `ChevronDown`

### 2. Magic UI — Floating 3D Particles (Hero Background)
```bash
npx shadcn@latest add @magicui/floating-3d-particles
```
- **Placement:** `absolute inset-0 z-0 pointer-events-none` inside `{component.hero-section-shell}`.
- **High-Density Configuration:**
  - **Particle Count:** `140` particles on desktop (`85` on mobile) so floating 3D shapes are visibly abundant across the entire canvas.
  - **Size & Depth:** Mix small (`6px–10px`), medium (`12px–18px`), and foreground (`20px–28px`) 3D spheres/particles with varied Z-depth parallax and mouse-repel/tilt responsiveness.
  - **Color Distribution:** ~45% `{colors.particle-primary}` (`rgba(218, 41, 28, 0.55)`), ~25% `{colors.particle-soft-red}` (`rgba(218, 41, 28, 0.24)`), and ~30% `{colors.particle-ink}` / `{colors.particle-muted}` for balanced red-and-charcoal spatial contrast.

### 3. Magic UI — Morphing Text (Hero Headline)
```bash
npx shadcn@latest add @magicui/morphing-text
```
- **Placement:** Centered both vertically and horizontally (`z-10`) inside `{component.hero-section-shell}`.
- **Text Sequence:** Anchored on `"สำนักงานไปรษณีย์เขต 6"` and cycling smoothly with `"เครือข่ายบริการภาคเหนือตอนล่าง"` and `"เชื่อมโยงทุกพื้นที่ ฉับไว ทันสมัย"`.

---

## Hero Section Specification (Monumental Redesign)

Because all secondary hero components (eyebrow pill, subtitle text, search bar, action chips, and stat counters) are intentionally excluded, the Hero Section relies on **scale, spatial depth, and precision alignment** to command attention:

1. **Full-Viewport Stage (`{component.hero-section-shell}`):**
   - `min-height: 720px` (or `calc(100vh - 80px)`), `display: flex`, `flex-direction: column`, `align-items: center`, `justify-content: center`, on a pure `{colors.canvas}` (`#ffffff`) floor.
2. **Dense 3D Particle Layer (`z-0` — `{component.hero-particles-layer}`):**
   - Renders `140` floating 3D shapes across the full width and height of the section.
   - Instead of a heavy white gradient that hides the particles, use only a **tight, subtle text-halo mask** (`radial-gradient(ellipse 52% 28% at center, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0.25) 65%, rgba(255,255,255,0) 100%)`) at `z-[1]`. This keeps the letters razor-sharp while allowing abundant 3D red and charcoal shapes to float visibly around and near the headline.
3. **Monumental Centerpiece (`z-10` — `{component.hero-morphing-heading}`):**
   - `<MorphingText />` scaled up to **`76px`** on desktop (`56px` on tablet, `40px` on mobile) in bold `{colors.ink}` (`#222222`) with tight `-1.2px` tracking.
   - Container enforces `min-h-[96px] md:min-h-[120px] w-full max-w-[1120px] px-4 py-3 overflow-visible` so wide Thai phrases fit comfortably on a single line on desktop without clipping upper vowels or tone marks.
4. **Signature Red Geometric Anchor (`z-10` — `{component.hero-accent-bar}`):**
   - Placed `20px` beneath the `MorphingText` headline: a crisp `64px × 5px` pill bar (`{rounded.full}`) in `{colors.primary}` (`#da291c`), giving the floating typography a strong visual anchor without adding extra text.

---

## Colors

### Brand & Accent
- **Thailand Post Red** (`{colors.primary}` — `#da291c`): Primary brand voltage — hero accent bar, primary CTAs, active nav highlights, and dominant 3D particles.
- **Thailand Post Red Active** (`{colors.primary-active}` — `#b01e0a`): Pressed state for `{component.button-primary-active}`.
- **Thailand Post Red Disabled** (`{colors.primary-disabled}` — `#fad2cf`): Disabled action fill.

### Particle Palette (High-Visibility 3D Forms)
- **Particle Primary** (`{colors.particle-primary}` — `rgba(218, 41, 28, 0.55)`): Bold translucent Thailand Post Red for foreground and mid-ground 3D particles.
- **Particle Soft Red** (`{colors.particle-soft-red}` — `rgba(218, 41, 28, 0.24)`): Softer red tint for background depth particles.
- **Particle Ink** (`{colors.particle-ink}` — `rgba(34, 34, 34, 0.28)`): Crisp charcoal tint providing architectural contrast against the white canvas.
- **Particle Muted** (`{colors.particle-muted}` — `rgba(120, 120, 120, 0.30)`): Mid-gray tint for distant depth layering.

### Surface & Text
- **Canvas** (`{colors.canvas}` — `#ffffff`): Pure white floor across the hero and body sections.
- **Surface Soft** (`{colors.surface-soft}` — `#f7f7f7`): Light neutral fill for secondary surfaces.
- **Surface Strong** (`{colors.surface-strong}` — `#f2f2f2`): Circular icon-button surface.
- **Hairline** (`{colors.hairline}` — `#dddddd`): `1px` border tone for nav bottom rule and cards.
- **Hairline Soft** (`{colors.hairline-soft}` — `#ebebeb`): Subtle bottom divider at the base of the Hero Section.
- **Ink** (`{colors.ink}` — `#222222`): Primary display headline, active nav items, and card titles.
- **Body** (`{colors.body}` — `#3f3f3f`): Standard running body copy below the fold.
- **Muted** (`{colors.muted}` — `#6a6a6a`): Inactive nav labels and secondary metadata.
- **On Primary** (`{colors.on-primary}` — `#ffffff`): White text/icons on `{colors.primary}`.

---

## Typography

### Font Family
**IBM Plex Sans Thai** paired with `'Noto Sans Thai', 'Inter', -apple-system, system-ui, Roboto, sans-serif`.

### Hierarchy

| Token | Size | Weight | Line Height | Letter Spacing | Use |
|---|---|---|---|---|---|
| `{typography.hero-morph-display}` | 76px (Desktop) / 40px (Mobile) | 700 | 1.18 | -1.2px | Hero `@magicui/morphing-text` ("สำนักงานไปรษณีย์เขต 6") |
| `{typography.display-xl}` | 28px | 700 | 1.43 | 0 | Major section headings below the fold |
| `{typography.display-lg}` | 22px | 500 | 1.18 | -0.44px | Detail page headings |
| `{typography.display-md}` | 21px | 700 | 1.43 | 0 | Sub-section headings |
| `{typography.display-sm}` | 20px | 600 | 1.20 | -0.18px | Modal titles & directory headings |
| `{typography.title-md}` | 16px | 600 | 1.25 | 0 | Card titles, executive names, branch names |
| `{typography.title-sm}` | 16px | 500 | 1.25 | 0 | Footer column heads |
| `{typography.body-md}` | 16px | 400 | 1.50 | 0 | Default running body text |
| `{typography.body-sm}` | 14px | 400 | 1.43 | 0 | Card metadata, phone numbers, positions |
| `{typography.nav-link}` | 16px | 600 | 1.25 | 0 | Top nav items (`ระบบงาน/คู่มือ`, `หมายเลขโทรศัพท์ ปข.6`, `ทำเนียบผู้บริหาร`) |
| `{typography.button-md}` | 16px | 500 | 1.25 | 0 | Primary & secondary button labels |
| `{typography.button-sm}` | 14px | 500 | 1.29 | 0 | Compact pill & filter labels |
| `{typography.caption-sm}` | 13px | 400 | 1.23 | 0 | Footer copyright line |

---

## Components

### Top Navigation (`{component.top-nav}`)
- **Structure:** White surface (`{colors.canvas}`), `80px` height, `1px` bottom `{colors.hairline}`.
- **Left:** Thailand Post Region 6 logo (`ปณ.6` red rounded badge + `"สำนักงานไปรษณีย์เขต 6"` / `"Thailand Post Region 6 Portal"`).
- **Center Menu Tabs (Exact 3 Items):**
  1. **`ระบบงาน/คู่มือ`** (`FolderKanban` icon) — Portal to internal operational systems, SOPs, and user manuals.
  2. **`หมายเลขโทรศัพท์ ปข.6`** (`PhoneCall` icon) — Quick directory of internal extensions, divisions, and provincial post office phone numbers.
  3. **`ทำเนียบผู้บริหาร`** (`Users` icon) — Organizational leadership directory of Region 6 executives and heads of divisions.
- **Right Utilities:** `THP 1545` outline pill (`{rounded.full}`) + `"เข้าสู่ระบบเจ้าหน้าที่"` primary red button (`{colors.primary}`, `{rounded.full}`).

### Hero Components
- **`hero-section-shell`** — Full-width relative flex container (`min-height: 720px`), pure `{colors.canvas}` (`#ffffff`), `overflow-hidden`.
- **`hero-particles-layer`** — `@magicui/floating-3d-particles` configured with `140` particles, `6px–28px` size range, and `0.25–0.65` opacity using `{colors.particle-primary}`, `{colors.particle-soft-red}`, `{colors.particle-ink}`, and `{colors.particle-muted}`.
- **`hero-morphing-heading`** — `@magicui/morphing-text` centered at `z-10` displaying `"สำนักงานไปรษณีย์เขต 6"` in `{typography.hero-morph-display}` (`76px` / `700`).
- **`hero-accent-bar`** — `64px × 5px` rounded pill bar in `{colors.primary}` (`#da291c`) centered `20px` below the morphing headline.

### Content & Directory Components (Below the Fold)
- **`service-card` & `news-card`** — Clean white cards with `{rounded.md}` (`14px`) clipping and `1px` `{colors.hairline}` borders for systems/manuals, phone lists, and executive profiles.
- **`branch-link-block`** — Clean typographic directory cells for provincial offices and phone extensions.
- **`footer-light` & `legal-band`** — Pure white footer with `1px` top `{colors.hairline}` rule.

---

## Do's and Don'ts

### Do
- Keep the Hero Section strictly focused on the **`Morphing Text` headline**, the **red accent bar**, and the **dense `Floating 3D Particles` background** — do not re-introduce eyebrow pills, subtitles, search bars, or stat rows into the hero fold.
- Render at least `120–140` 3D particles with varied sizes (`6px–28px`) and `0.25–0.65` opacity so the floating 3D shapes are clearly visible against the white canvas.
- Keep the center navigation menu strictly limited to the three specified items: **`ระบบงาน/คู่มือ`**, **`หมายเลขโทรศัพท์ ปข.6`**, and **`ทำเนียบผู้บริหาร`**.
- Maintain generous vertical padding (`py-4`) inside `@magicui/morphing-text` so Thai upper vowels and tone marks never clip at `76px`.

### Don't
- Don't apply an overly wide or opaque white radial mask over the particles; keep the text-halo tight so 3D particles remain visible across the hero canvas.
- Don't add extra marketing badges (`NEW`), hero search bars, or KPI counter grids inside the Hero Section.
- Don't use pure `#000000` for display text; always use `{colors.ink}` (`#222222`).

---

## Responsive Behavior

| Breakpoint | Width | Key Changes |
|---|---|---|
| **Mobile** | `< 744px` | Top nav collapses to Region 6 logo + hamburger menu drawer containing the 3 items (`ระบบงาน/คู่มือ`, `หมายเลขโทรศัพท์ ปข.6`, `ทำเนียบผู้บริหาร`); `hero-section-shell` at `min-height: 560px`; `hero-morph-display` scales `76px → 40px`; `Floating3DParticles` renders `85` particles (`5px–20px`) for smooth 60fps mobile GPU performance. |
| **Tablet** | `744px – 1128px` | Top nav displays the 3 menu items cleanly centered; `hero-morph-display` at `56px`; `Floating3DParticles` renders `115` particles. |
| **Desktop** | `1128px – 1440px` | Full `80px` top nav with all 3 menus; full `76px` `MorphingText` ("สำนักงานไปรษณีย์เขต 6") + red accent bar; `Floating3DParticles` at full `140` particles (`6px–28px`). |
| **Wide** | `> 1440px` | `Floating3DParticles` stretches edge-to-edge (`100vw`) with `160` particles; foreground container caps at `1280px`. |