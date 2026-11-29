---
name: DeUnaAPP - Connect & Deal
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#464555'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#777587'
  outline-variant: '#c7c4d8'
  surface-tint: '#4d44e3'
  primary: '#3525cd'
  on-primary: '#ffffff'
  primary-container: '#4f46e5'
  on-primary-container: '#dad7ff'
  inverse-primary: '#c3c0ff'
  secondary: '#b90538'
  on-secondary: '#ffffff'
  secondary-container: '#dc2c4f'
  on-secondary-container: '#fffbff'
  tertiary: '#004c76'
  on-tertiary: '#ffffff'
  tertiary-container: '#00659a'
  on-tertiary-container: '#bedfff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e2dfff'
  primary-fixed-dim: '#c3c0ff'
  on-primary-fixed: '#0f0069'
  on-primary-fixed-variant: '#3323cc'
  secondary-fixed: '#ffdadb'
  secondary-fixed-dim: '#ffb2b7'
  on-secondary-fixed: '#40000d'
  on-secondary-fixed-variant: '#92002a'
  tertiary-fixed: '#cce5ff'
  tertiary-fixed-dim: '#93ccff'
  on-tertiary-fixed: '#001d31'
  on-tertiary-fixed-variant: '#004b73'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  headline-xl:
    fontFamily: Plus Jakarta Sans
    fontSize: 36px
    fontWeight: '800'
    lineHeight: 44px
    letterSpacing: -0.03em
  headline-xl-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '800'
    lineHeight: 34px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '700'
    lineHeight: 26px
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: -0.005em
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0em
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
    letterSpacing: 0em
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 18px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.04em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-mobile: 0.75rem
  margin: 1.5rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.25rem
---

## Brand & Style

This design system establishes a dynamic, peer-to-peer marketplace interface optimized for spontaneous connection, mutual trust, and decisive action ("Pedí, conectá y acordá") rooted in Mendoza, Argentina. 

### Visual Archetype & Mood
- **Style:** Tactile Modern / Fluid Card-Engine. Combines crisp, airy surfaces with physical kinetic feedback (card stacks, flick gestures, micro-elevations).
- **Personality:** Decisive, approachable, energetic, street-smart, and strictly reliable.
- **Atmosphere:** Clean digital street market meets fluid social discovery. Avoids the cold transactional sterility of corporate service directories and the visual clutter of classified boards.

### Experiential Tenets
1. **Frictionless Velocity ("De Una"):** Actions demand minimal cognitive overhead. Primary paths prioritize binary clarity: accept/pass, swipe/chat, book/confirm.
2. **Hyperlocal Grounding:** Clear contextual anchors (distance in kilometers, Mendoza neighborhood/department tags, verified neighbor badges).
3. **Transparent Safety:** Visual indicators prioritize verified identities, instant escrow indicators, and real-time community reputation.

## Colors

The palette balances the electric momentum of digital matchmaking with structural clarity and civic trust.

### Primary Spectrum (Action & Anchor)
- **Primary Base (`#4F46E5`):** Used for primary conversion triggers, active navigation markers, and authoritative elements.
- **Primary Bright (`#6366F1`):** Applied to active toggles, focus outlines, and swipe confirmation highlights.

### Secondary Spectrum (Spark & Connection)
- **Secondary Base (`#F43F5E`):** Represents matches, favorites, high-intent discovery, and direct deal agreements.
- **Secondary Glow (`#FB7185`):** Reserved for counter badges, heart/match reactions, and urgent flash offerings.

### Functional Status Indicators (Traffic-Light Semaphore)
- **Pending / Warning:** Base `#F59E0B` with Surface `#FEF3C7` (for incoming offers, unconfirmed dates, awaiting deposit).
- **Approved / Verified / Success:** Base `#10B981` with Surface `#D1FAE5` (identity verified, service finalized, payment cleared).
- **In-Progress / Escrow Active:** Base `#0284C7` with Surface `#E0F2FE` (in-transit, job underway, payment held in custody).
- **Rejected / Critical Alert:** Base `#EF4444` with Surface `#FEE2E2` (deal cancelled, report user, validation failed).

### Neutrals & Substrates
- **Canvas Base:** `#F8FAFC` provides an eye-resting warm slate background.
- **Card / Surface Container:** `#FFFFFF` creates contrast against the backdrop.
- **Structural Outlines:** `#E2E8F0` defines cards and tactile partitions without adding visual density.

## Typography

The typographic hierarchy relies on **Plus Jakarta Sans** for both structural data and character-rich headers. 

### Display Rules
- **Numerical Impact:** Pricing, ratings, and localized distance numbers use `headline-lg` with `fontWeight: 800` to anchor scanning patterns.
- **Card Metadata:** Micro-labels (such as zone indicators like *Godoy Cruz*, *Chacras*, *Capital*) require `label-sm` rendered in uppercase with tight tracking for swift parsing.
- **Legibility Safeguards:** On standard 390px mobile screens, text containers maintain a strict 2-line maximum for service descriptions inside the interactive swipe deck.

## Layout & Spacing

### Mobile-First Architecture (390px Reference)
The layout is built for direct single-thumb operation within a safe reach zone:
- **Card-Stack Deck:** Centered fluid frame constrained to `calc(100vh - 180px)` max height on mobile, enforcing an edge inset of `margin-mobile` (16px) left/right.
- **Action Control Bar:** Floats 24px above the bottom viewport edge, housing tactile trigger circles within natural thumb arcs.
- **Content Padding:** Interior card content uses `space-md` (16px) for compact efficiency and `space-lg` (24px) for expansive detail modals.

### Breakpoint Scaling
- **Mobile (< 640px):** Single-column layout. Swipe interaction dominates viewport.
- **Tablet / Desktop (>= 640px):** Centered phone shell (`420px` max-width container) or a two-column layout: left column for the interactive deck/filter controls, right column for active conversations, deal trackers, and verified details.

## Elevation & Depth

This system avoids heavy drop shadows, opting for ambient indigo-tinted depth, soft boundary rings, and clean tactile layering.

### Surface Tiers
- **Tier 0 (Backdrop Canvas):** Flat `#F8FAFC`. Zero elevation.
- **Tier 1 (Resting Cards & Listings):** Pure `#FFFFFF` surface with a 1px border (`#E2E8F0`) and micro-shadow: `0 2px 4px -1px rgba(79, 70, 229, 0.04), 0 1px 2px -1px rgba(0, 0, 0, 0.02)`.
- **Tier 2 (Primary Interactive Stack / Active Card):** Elevated to create a distinct plane: `0 12px 24px -4px rgba(79, 70, 229, 0.08), 0 4px 8px -2px rgba(15, 23, 42, 0.04)`.
- **Tier 3 (Floating Action Hubs & Bottom Sheets):** `0 20px 32px -6px rgba(15, 23, 42, 0.12), 0 8px 16px -4px rgba(79, 70, 229, 0.06)`. Accompanied by a 24% dark slate backdrop blur overlay.

### Kinetic Drag & Rotation
During active drag or swipe events:
- Rightward rotation (Deal/Accept): Shifts elevation to Tier 3 with an emerald border hint (`#10B981` at 30% opacity).
- Leftward rotation (Pass/Next): Lowers elevation toward Tier 1 with a neutral slate fade.

## Shapes

The interface utilizes a rounded, organic profile (`roundedness: 2`) that feels soft in the hand without compromising layout density.

### Shape Assignment Rules
- **Interactive Cards:** `rounded-xl` (24px / 1.5rem) on all four corners for cards in the stack; top corners only for dismissible bottom sheets.
- **Floating Action Buttons (Pass, Rewind, Chat, Deal):** Circular (`rounded-full`), balancing square profile cards.
- **Badges & Micro Chips:** `rounded-lg` (16px / 1rem) pill configuration to distinguish tags from structured fields.
- **Form Inputs & Search Fields:** `rounded-md` (8px / 0.5rem) to signify stable entry areas.

## Components

### 1. Swipe Cards (The Discovery Deck)
- **Structure:** Full-bleed image ratio (4:5) with an integrated bottom scrim gradient (`linear-gradient(180deg, transparent 40%, rgba(15, 23, 42, 0.85) 100%)`).
- **Data Layers:** 
  - *Top Row:* Distance badge (e.g., "A 2.4 km • Godoy Cruz") combined with the verified identity pill.
  - *Bottom Anchor:* Title (`headline-md`, White), budget range (`headline-sm`, `#10B981`), and categorical micro-tags.

### 2. Decision Triggers (The Action Bar)
- Center-aligned cluster consisting of 3 or 4 circular buttons:
  - **Pass Button:** White surface, `#64748B` icon, 48px diameter, subtle outline.
  - **Super Deal / Direct Ping:** White surface, `#0284C7` icon, 44px diameter.
  - **Deal / Accept Button:** `#F43F5E` background with white icon, 64px diameter, elevated shadow with secondary tint.

### 3. Verification & Trust Badges
- **Verified Worker/Neighbor Badge:** Background `#D1FAE5`, text and check icon `#10B981`. Always paired with clear textual consent markers (e.g., "Identidad Validada").
- **Escrow / Deal Shield:** Background `#E0F2FE`, text `#0284C7`. Indicates secured funds prior to in-person rendezvous.

### 4. Chips & Filter Tags
- **Default State:** Background `#FFFFFF`, border 1px solid `#E2E8F0`, text `#64748B`.
- **Selected State:** Background `#4F46E5`, border 1px solid `#4F46E5`, text `#FFFFFF`.
- **Padding:** 6px 14px; font `label-md`.

### 5. Input Fields & Search Bars
- **Container:** Background `#FFFFFF`, 1px solid `#E2E8F0`, height 48px, horizontal padding `space-md`.
- **Focused State:** 1.5px solid `#4F46E5`, paired with an indigo glow ring: `0 0 0 3px rgba(99, 102, 241, 0.15)`.

### 6. Deal Status Feed Cards (Negotiation & Active Jobs)
- Card layout displaying buyer/provider avatars, agreed price, job title, and a dual semaphore tag:
  - A subtle status banner spanning the top card border using the status indicator tokens (e.g., `#F59E0B` for "Esperando Confirmación").