---
version: 2.0
name: THP Region 6 Hub Design System (Modern Enterprise & Document-Centric)
description: "An elevated Notion-meets-Linear design system for Thailand Post Region 6. Built on a warm, paper-soft canvas with deep slate typography (Prompt/Inter), crisp Lucide iconography, layered micro-shadows, sleek floating dropdowns, animated modal alerts (SweetAlert2/Sonner style), and smooth spring micro-interactions."

colors:
  # Core Brand & Primary Actions
  primary: "#0284c7"           # Sky-600: Energetic, professional postal blue
  primary-hover: "#0369a1"     # Sky-700: Hover state
  primary-active: "#075985"    # Sky-800: Pressed state
  primary-subtle: "#e0f2fe"    # Sky-100: Soft badge fills & active indicator backgrounds
  primary-ring: "rgba(2, 132, 199, 0.2)"
  secondary-dark: "#0f172a"    # Slate-900: Sidebar and executive dark panels
  
  # Canvas & Surface (Paper Calm with Depth)
  canvas: "#f8fafc"            # Slate-50: Crisp app background
  canvas-soft: "#f1f5f9"       # Slate-100: Inner containers, search bars & disabled states
  surface: "#ffffff"           # Pure White: Cards, tables, modal bodies
  surface-hover: "#f8fafc"     # Row & interactive tile hover
  surface-active: "#f1f5f9"    # Pressed menu items
  surface-glass: "rgba(255, 255, 255, 0.85)" # Backdrop-blur cards & topbars
  
  # Borders & Separators
  border-subtle: "#f1f5f9"     # Very soft internal lines
  border-default: "#e2e8f0"    # Slate-200: Default crisp card & table borders
  border-strong: "#cbd5e1"     # Slate-300: Dropdown edges & focused inputs
  border-focus: "#0284c7"      # Focused input stroke
  
  # Text & Ink (High-legibility Slate Stack)
  ink: "#0f172a"               # Slate-900: Titles and primary labels
  ink-secondary: "#334155"     # Slate-700: Body copy and table cells
  ink-muted: "#64748b"         # Slate-500: Subtitles, helper text, timestamps
  ink-faint: "#94a3b8"         # Slate-400: Placeholders, disabled icons
  on-primary: "#ffffff"        # Text on primary blue / red actions
  
  # Semantic Alerts & Statuses (SweetAlert & Toast Palette)
  status-success: "#10b981"    # Emerald-500: Acknowledged, Saved, Active
  status-success-bg: "#ecfdf5" # Emerald-50
  status-warning: "#f59e0b"    # Amber-500: Pending, Waiting verification
  status-warning-bg: "#fffbeb" # Amber-50
  status-danger: "#ef4444"     # Rose-500: Delete confirm, Error, Most Urgent
  status-danger-bg: "#fef2f2"  # Rose-50
  status-info: "#3b82f6"       # Blue-500: General announcements & notes
  status-info-bg: "#eff6ff"    # Blue-50

  # Priority Badges (Semantic Only)
  priority-normal: "#64748b"
  priority-urgent: "#0284c7"
  priority-very-urgent: "#ea580c"
  priority-most-urgent: "#dc2626"

  # Department Tags (Notion-style Soft Tagging)
  dept-rp: { bg: "#e0f2fe", text: "#0369a1", border: "#bae6fd" } # รป.
  dept-tk: { bg: "#f3e8ff", text: "#7e22ce", border: "#e9d5ff" } # ทข.
  dept-tl: { bg: "#fce7f3", text: "#be185d", border: "#fbcfe8" } # ตล.
  dept-ob: { bg: "#ffedd5", text: "#c2410c", border: "#fed7aa" } # อบ.
  dept-bk: { bg: "#ccfbf1", text: "#0f766e", border: "#99f6e4" } # บค.
  dept-tp: { bg: "#dcfce7", text: "#15803d", border: "#bbf7d0" } # ทพ.
  dept-kg: { bg: "#fef3c7", text: "#b45309", border: "#fde68a" } # กง.

typography:
  font-primary: "'Prompt', 'Inter', -apple-system, sans-serif"
  font-mono: "'JetBrains Mono', 'Fira Code', monospace"
  
  display-1:
    fontSize: "36px"
    fontWeight: "700"
    lineHeight: "1.2"
    letterSpacing: "-0.5px"
  heading-1:
    fontSize: "24px"
    fontWeight: "600"
    lineHeight: "1.3"
    letterSpacing: "-0.2px"
  heading-2:
    fontSize: "18px"
    fontWeight: "600"
    lineHeight: "1.4"
  body-md:
    fontSize: "15px"
    fontWeight: "400"
    lineHeight: "1.5"
  body-sm:
    fontSize: "13.5px"
    fontWeight: "400"
    lineHeight: "1.4"
  caption:
    fontSize: "12px"
    fontWeight: "500"
    lineHeight: "1.3"

rounded:
  xs: "4px"
  sm: "6px"
  md: "10px"
  lg: "14px"
  xl: "20px"
  pill: "9999px"

shadows:
  # Multi-layer Soft Elevation (Linear / Raycast Style)
  card: "0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 1px 2px -1px rgba(15, 23, 42, 0.02)"
  card-hover: "0 10px 15px -3px rgba(15, 23, 42, 0.06), 0 4px 6px -4px rgba(15, 23, 42, 0.03)"
  dropdown: "0 12px 28px 0 rgba(15, 23, 42, 0.09), 0 4px 10px 0 rgba(15, 23, 42, 0.04)"
  modal: "0 25px 50px -12px rgba(15, 23, 42, 0.22)"
  glass: "0 8px 32px 0 rgba(15, 23, 42, 0.06)"

# ==============================================================================
# 2. ICONOGRAPHY SPECIFICATION (Lucide Icons)
# ==============================================================================
icons:
  library: "lucide-react"
  strokeWidth: 1.75
  defaultSize: 18
  rules:
    - "Never use raw plain buttons for actions. Always pair with a clear Lucide icon."
    - "Action icons inside data tables must be ghost/subtle by default and only illuminate on hover."
  mapping:
    create: "PlusCircle"
    search: "Search"
    view: "Eye"
    edit: "FileEdit"
    delete: "Trash2"
    acknowledge: "CheckCircle2"
    pending: "Clock3"
    pdf: "FileText"
    download: "ArrowDownToLine"
    external: "ExternalLink"
    filter: "SlidersHorizontal"
    chevron: "ChevronDown"
    department: "Building2"
    priority: "AlertCircle"
    menu: "LayoutGrid"
    success: "Check"
    warning: "AlertTriangle"
    error: "XCircle"

# ==============================================================================
# 3. ANIMATION & MICRO-INTERACTIONS (Framer Motion & Tailwind)
# ==============================================================================
animations:
  transitions:
    fast: "all 0.15s cubic-bezier(0.4, 0, 0.2, 1)"
    smooth: "all 0.25s cubic-bezier(0.16, 1, 0.3, 1)"
    spring: { type: "spring", stiffness: 400, damping: 25 }
  
  motion-presets:
    fade-up:
      initial: { opacity: 0, y: 8 }
      animate: { opacity: 1, y: 0 }
      transition: { duration: 0.2 }
    dropdown-pop:
      initial: { opacity: 0, scale: 0.96, y: -4 }
      animate: { opacity: 1, scale: 1, y: 0 }
      exit: { opacity: 0, scale: 0.96, y: -4 }
      transition: { duration: 0.15 }
    row-hover:
      hover: { x: 2, transition: { duration: 0.1 } }
    button-tap:
      tap: { scale: 0.98 }
    pulse-urgent:
      animate: "animate-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite"

# ==============================================================================
# 4. COMPONENTS REDESIGN
# ==============================================================================
components:
  # Action Buttons in Table (Fixes the ugly 3-button stack)
  table-action-group:
    description: "Replaces the clunky blue/gray/red block buttons with sleek ghost icon pills."
    wrapper: "flex items-center gap-1"
    view-btn:
      background: "hover:bg-sky-50 text-slate-500 hover:text-sky-600"
      rounded: "{rounded.sm}"
      padding: "6px"
      icon: "Eye"
    edit-btn:
      background: "hover:bg-slate-100 text-slate-500 hover:text-slate-800"
      rounded: "{rounded.sm}"
      padding: "6px"
      icon: "FileEdit"
    delete-btn:
      background: "hover:bg-rose-50 text-slate-400 hover:text-rose-600"
      rounded: "{rounded.sm}"
      padding: "6px"
      icon: "Trash2"

  # Modern Floating Dropdown & Select
  floating-dropdown:
    trigger:
      background: "{colors.surface}"
      border: "1px solid {colors.border-default}"
      hover: "border-slate-300 bg-slate-50/50"
      focus: "ring-2 ring-sky-500/20 border-sky-500"
      padding: "8px 12px"
      rounded: "{rounded.md}"
      typography: "{typography.body-sm}"
      iconRight: "ChevronDown (auto-rotates 180deg when open)"
    menu:
      background: "{colors.surface}"
      border: "1px solid {colors.border-default}"
      shadow: "{shadows.dropdown}"
      rounded: "{rounded.lg}"
      padding: "6px"
      animation: "{animations.motion-presets.dropdown-pop}"
    item:
      padding: "8px 12px"
      rounded: "{rounded.sm}"
      typography: "{typography.body-sm}"
      hover: "bg-slate-100 text-slate-900"
      selected: "bg-sky-50 text-sky-700 font-medium"

  # SweetAlert2 & Modern Confirmation Dialogs
  sweet-alert-modal:
    backdrop: "rgba(15, 23, 42, 0.45) with backdrop-blur-sm"
    container:
      background: "{colors.surface}"
      rounded: "{rounded.xl}"
      shadow: "{shadows.modal}"
      padding: "28px"
      maxWidth: "440px"
      animation: "{animations.motion-presets.dropdown-pop}"
    header-icon:
      size: "52px"
      rounded: "{rounded.pill}"
      warning: "bg-amber-50 text-amber-500 ring-8 ring-amber-50/50"
      danger: "bg-rose-50 text-rose-500 ring-8 ring-rose-50/50"
      success: "bg-emerald-50 text-emerald-500 ring-8 ring-emerald-50/50"
    title:
      typography: "{typography.heading-1}"
      textColor: "{colors.ink}"
    body:
      typography: "{typography.body-sm}"
      textColor: "{colors.ink-muted}"
    button-row:
      cancel: "px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-md font-medium"
      confirm-danger: "px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-md shadow-sm font-medium"
      confirm-primary: "px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-md shadow-sm font-medium"

  # Document Dynamic Data Table (Elevated)
  data-table-container:
    background: "{colors.surface}"
    border: "1px solid {colors.border-default}"
    rounded: "{rounded.lg}"
    shadow: "{shadows.card}"
    headerRow:
      background: "{colors.canvas}"
      borderBottom: "1px solid {colors.border-default}"
      typography: "{typography.caption}"
      textColor: "{colors.ink-muted}"
      padding: "10px 16px"
    bodyRow:
      borderBottom: "1px solid {colors.border-subtle}"
      hoverBackground: "{colors.surface-hover}"
      transition: "{animations.transitions.fast}"
      padding: "12px 16px"

  # Quick Action Cards (Landing & Dashboard)
  dashboard-widget:
    background: "{colors.surface}"
    border: "1px solid {colors.border-default}"
    rounded: "{rounded.lg}"
    padding: "20px"
    shadow: "{shadows.card}"
    hover:
      transform: "translateY(-2px)"
      shadow: "{shadows.card-hover}"
      border: "1px solid #cbd5e1"
      transition: "{animations.transitions.smooth}"