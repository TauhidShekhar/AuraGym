---
name: Aura Gym
colors:
  surface: '#131313'
  surface-dim: '#131313'
  surface-bright: '#3a3939'
  surface-container-lowest: '#0e0e0e'
  surface-container-low: '#1c1b1b'
  surface-container: '#201f1f'
  surface-container-high: '#2a2a2a'
  surface-container-highest: '#353534'
  on-surface: '#e5e2e1'
  on-surface-variant: '#e4beb9'
  inverse-surface: '#e5e2e1'
  inverse-on-surface: '#313030'
  outline: '#ab8985'
  outline-variant: '#5b403d'
  surface-tint: '#ffb4ac'
  primary: '#ffb4ac'
  on-primary: '#690006'
  primary-container: '#ff544c'
  on-primary-container: '#5c0005'
  inverse-primary: '#bb171c'
  secondary: '#c8c6c5'
  on-secondary: '#303030'
  secondary-container: '#474746'
  on-secondary-container: '#b7b5b4'
  tertiary: '#ffb3ad'
  on-tertiary: '#68000a'
  tertiary-container: '#ff5450'
  on-tertiary-container: '#5c0007'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#ffdad6'
  primary-fixed-dim: '#ffb4ac'
  on-primary-fixed: '#410002'
  on-primary-fixed-variant: '#93000d'
  secondary-fixed: '#e4e2e1'
  secondary-fixed-dim: '#c8c6c5'
  on-secondary-fixed: '#1b1c1c'
  on-secondary-fixed-variant: '#474746'
  tertiary-fixed: '#ffdad7'
  tertiary-fixed-dim: '#ffb3ad'
  on-tertiary-fixed: '#410004'
  on-tertiary-fixed-variant: '#930012'
  background: '#131313'
  on-background: '#e5e2e1'
  surface-variant: '#353534'
typography:
  display:
    fontFamily: Manrope
    fontSize: 56px
    fontWeight: '800'
    lineHeight: 64px
    letterSpacing: -0.03em
  display-mobile:
    fontFamily: Manrope
    fontSize: 40px
    fontWeight: '800'
    lineHeight: 46px
    letterSpacing: -0.025em
  headline-lg:
    fontFamily: Manrope
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Manrope
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 34px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Manrope
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 30px
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: Manrope
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 26px
    letterSpacing: -0.01em
  title-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.005em
  title-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 22px
    letterSpacing: 0em
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: 0em
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0em
  label-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.04em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.08em
  caption:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
    letterSpacing: 0.01em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 3rem
  margin-mobile: 1.25rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style
The design system channels an uncompromising, high-performance athletic luxury aesthetic. Tailored for high-end boutique training facilities and digital fitness ecosystems, the interface delivers elite visual authority through disciplined restraint: dense blacks, precision surfaces, and visceral crimson energy.

The aesthetic fuses **Modern High-Contrast Minimalism** with **Industrial Luxury**:
- **Atmospheric Depth:** Rich, graded charcoal tiers replace flat dark mode tropes, evoking architectural concrete, powder-coated steel, and high-spec training environments.
- **Aggressive Focus:** Punctual, electric crimson accents slice through the darkness, directing athletic intent and high-priority interactions without causing visual exhaustion.
- **Editorial Precision:** Clean Swiss typographic hierarchy with stark weight contrasts—from tight, monumental titles to razor-sharp data readouts—creates an experience that feels like an avant-garde sports editorial.

## Colors
The palette leverages a dark hierarchy paired with an athletic kinetic crimson. All color implementations must prioritize contrast, legibility, and focused intent.

### Palette Architecture
- **Surface Hierarchy:**
  - `Canvas / Deep Base`: `#101010` (The ultimate background canvas).
  - `Surface 1 (Card & Section)`: `#181818` (Primary module and card background).
  - `Surface 2 (Elevated Tier)`: `#1F1F1F` (Hover states, active drawers, segmented controls).
  - `Surface 3 (Overlay / Contrast Tier)`: `#252525` (Dropdowns, modals, floating toolbars).
- **Accents:**
  - `Primary Action`: `#E53935` (High-energy crimson for primary triggers, membership badges, and live states).
  - `Primary Hover / Focus`: `#FF4545` (Vibrant electric crimson).
  - `Accent Glow / Tint`: `rgba(229, 57, 53, 0.12)` (Ambient states and subtle active backgrounds).
- **Typography & Monochrome:**
  - `Text Primary`: `#FFFFFF` (Pure white for impactful headlines and high-priority metrics).
  - `Text Secondary`: `#B3B3B3` (Refined neutral for labels, subheadings, and metadata).
  - `Text Tertiary / Muted`: `#777777` (Auxiliary details, structural dividers, inactive states).
- **Borders & Dividers:**
  - `Border Subtle`: `#303030` (Clean, hair-line structural boundaries).
  - `Border Focus / Accent`: `rgba(229, 57, 53, 0.4)` (Input focus and selected cards).
- **Functional & Telemetry States:**
  - `Success`: `#22C55E` (Completed sets, streaks, verified memberships).
  - `Warning`: `#F59E0B` (Capacity limits, expiration notices).
  - `Error`: `#EF4444` (Declined billing, missed milestones).

## Typography
Typographic rhythm sets the tempo for the interface. **Manrope** commands display and headline levels, projecting power, geometric balance, and athletic momentum. **Inter** drives operational data, body copy, and UI controls with clinical clarity.

### Implementation Principles
- **Display & Headlines:** Use tight negative letter spacing (`-0.02em` to `-0.03em`) on display tiers to evoke editorial impact and muscular tension.
- **Labels & Micro-Data:** Set utility badges, class tags, and analytical telemetry in `label-sm` or `label-md` using uppercase styling and deliberate positive letter-spacing (`0.04em` to `0.08em`) to guarantee quick recognition during physical workouts.
- **Numerical Performance:** Numerical telemetry (reps, sets, heart rate, timestamps) defaults to tabular figures (`font-variant-numeric: tabular-nums`) to prevent layout shifting across dynamic states.

## Layout & Spacing
The layout operates on a disciplined 12-column responsive fluid grid anchored by an 8pt architectural rhythm. White space is treated as negative air that isolates high-impact athletic data and editorial photography.

### Breakpoints & Grid Rules
- **Desktop (≥ 1280px):** 12-column fluid grid, `margin: 3rem` (48px), `gutter: 1.5rem` (24px). Max canvas containment width: 1440px.
- **Tablet (768px – 1279px):** 8-column fluid grid, `margin: 2rem` (32px), `gutter: 1.25rem` (20px).
- **Mobile (< 768px):** 4-column fluid grid, `margin: 1.25rem` (20px), `gutter: 1rem` (16px).

### Rhythmic Rules
- **Stacking:** Structural sections employ `space-xl` (40px) or double-scale steps (80px) to enforce a high-end spaciousness.
- **Component Clustering:** Related metadata (e.g., coach avatar, coach name, session capacity) is bounded with `space-sm` (8px) and `space-md` (16px) to reinforce immediate visual association.

## Elevation & Depth
In alignment with the deep charcoal palette, this design system avoids simulated diffuse drop shadows that wash out dark aesthetics. Depth is engineered strictly through **Tonal Tiering**, **Crisp Structural Outlines**, and **Directional Atmospheric Glows**.

### Surface Hierarchy & Stacking
1. **Level 0 (Canvas Base):** `#101010` — The ground canvas layer.
2. **Level 1 (Structural Modules & Cards):** `#181818` with a 1px border of `#303030`. No shadow.
3. **Level 2 (Interactive Floating Surfaces / Flyouts):** `#1F1F1F` bounded by a 1px border of `#303030`, reinforced by a deep ambient occlusion: `0 8px 32px rgba(0, 0, 0, 0.6)`.
4. **Level 3 (Modals & Full Overlays):** `#252525` backed by an opaque scrim: `rgba(10, 10, 10, 0.85)` with `backdrop-filter: blur(8px)`.

### Crimson Kinetic Energy
Active states, key progress milestones, and featured membership tiers leverage a hyper-focused, low-diffusion perimeter glow: `0 0 24px rgba(229, 57, 53, 0.25)`. This conveys active electricity rather than passive elevation.

## Shapes
A disciplined, architectural shape system (`roundedness: 1`) reflects precision machinery, metal framing, and muscular tension. Overly rounded geometry is rejected in favor of razor-sharp agility.

- **Micro Controls & Inputs (`rounded` / 0.25rem - 4px):** Form fields, interactive chips, badges, and tertiary utility buttons.
- **Containers & Surfaces (`rounded-lg` / 0.5rem - 8px):** Session cards, membership tiers, schedule blocks, modal windows.
- **Pill Exceptions (`9999px`):** Reserved exclusively for live status chips (e.g., "LIVE CLASS", "FULL"), countdown tickers, and segmented toggle pills to provide stark contrast against structural rectangles.

## Components

### Buttons
- **Primary:** Solid `#E53935` background, `#FFFFFF` text (`label-md`), 0.25rem radius. Vertical padding `0.75rem`, horizontal `1.5rem`. Hover: `#FF4545` with subtle box-shadow `0 0 16px rgba(229, 57, 53, 0.35)`. Active: scaled slightly to `0.98`.
- **Secondary / Ghost:** Transparent background with 1px border `#303030`, `#FFFFFF` text. Hover: `#1F1F1F` background with border `#B3B3B3`.
- **Destructive / Alert:** Background `#1F1F1F` with 1px solid `#EF4444`, text `#EF4444`. Hover: `#EF4444` background with `#FFFFFF` text.

### Chips & Badges
- **Status Badges:** Compact height (24px), uppercase `label-sm` font, 9999px pill radius, padding `0.25rem 0.625rem`. 
  - *Active/Booked:* Crimson tint background (`rgba(229, 57, 53, 0.15)`), border `1px solid rgba(229, 57, 53, 0.4)`, text `#FF4545`.
  - *Telemetry/Neutral:* Background `#1F1F1F`, border `1px solid #303030`, text `#B3B3B3`.
- **Filter Chips:** 0.25rem radius, background `#181818`, border `1px solid #303030`. When active: background `#FFFFFF`, text `#101010`, border `#FFFFFF`.

### Cards & Workout Modules
- Built on `#181818` with a 1px border `#303030` and 0.5rem radius.
- Padding follows `space-lg` (24px).
- Internal dividers leverage a 1px rule of `#252525`.
- Highlighted / Tier-1 membership cards introduce an absolute 1px highlight accent border in `#E53935` and subtle upper gradient sheen (`linear-gradient(180deg, rgba(229, 57, 53, 0.08) 0%, transparent 40%)`).

### Input Fields & Selectors
- Height: 44px. Background: `#101010`. Border: `1px solid #303030`. Corner radius: `0.25rem`.
- Typography: `#FFFFFF` text (`body-md`), placeholder in `#777777`.
- Focus state: Border transitions to `#E53935` with an outer ring outline of `2px solid rgba(229, 57, 53, 0.2)`. Error state uses `#EF4444`.

### Lists & Timetables
- Rows alternate with transparent base and `#141414` striping or separated by clean 1px `#252525` rules.
- Session time displayed in tabular bold typography (`#FFFFFF`), class title in `title-md`, coach names muted in `#777777`.
- Hovering over a list item transitions the row surface to `#1F1F1F` with a crimson indicator bar (2px wide) on the left border.

### Checkboxes & Radio Buttons
- 18px square (checkbox) or circle (radio), background `#101010`, border `1.5px solid #303030`. Radius for checkboxes is 3px.
- Checked state: Fill `#E53935`, border `#E53935`, with a crisp `#FFFFFF` icon mark. Focus: 2px glow ring `rgba(229, 57, 53, 0.3)`.

### Specialized Fitness UI Components
- **Heart Rate / Intensity Zone Bar:** Segmented bar charting 5 output zones, utilizing `#303030` for inactive segments and escalating from `#B3B3B3` to `#E53935` for maximum output capacity.
- **Class Capacity Gauge:** Sleek 4px tall horizontal track with `#252525` background. The active fill uses `#22C55E` when spaces are available, shifting dynamically to `#E53935` when fewer than 3 spots remain.