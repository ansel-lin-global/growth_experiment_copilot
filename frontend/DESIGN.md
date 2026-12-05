---
version: alpha
name: growth-experiment-copilot
description: "Warm cream canvas, olive-charcoal ink, IBM Plex Sans, flat white cards with thin olive borders, and one saturated yellow-orange action colour. Numbers are set in Source Code Pro with tabular figures. Adapted from the PostHog-inspired DESIGN.md in VoltAgent/awesome-design-md (MIT). Style only: no PostHog marks, mascots or names."

colors:
  primary: "#f7a501"
  primary-pressed: "#dd9001"
  primary-active: "#b17816"
  on-primary: "#23251d"
  ink: "#23251d"
  body: "#4d4f46"
  charcoal: "#33342d"
  mute: "#6c6e63"
  ash: "#9b9c92"
  stone: "#b6b7af"
  canvas: "#eeefe9"
  surface-soft: "#e5e7e0"
  surface-card: "#ffffff"
  surface-doc: "#fcfcfa"
  hairline: "#bfc1b7"
  hairline-soft: "#dcdfd2"
  on-dark: "#ffffff"
  link: "#1078a3"
  info: "#2c84e0"
  info-soft: "#dceaf6"
  positive: "#2c8c66"
  positive-soft: "#d9eddf"
  negative: "#cd4239"
  negative-soft: "#f7d6d3"
  note: "#7c44a6"
  note-soft: "#e7d8ee"

typography:
  page-title: { fontFamily: IBM Plex Sans, fontSize: 30px, fontWeight: 700, letterSpacing: -0.6px }
  card-title: { fontFamily: IBM Plex Sans, fontSize: 18px, fontWeight: 600 }
  body: { fontFamily: IBM Plex Sans, fontSize: 16px, fontWeight: 400, lineHeight: 1.5 }
  report: { fontFamily: IBM Plex Sans, fontSize: 15px, fontWeight: 400, lineHeight: 1.71 }
  label: { fontFamily: IBM Plex Sans, fontSize: 14px, fontWeight: 500 }
  eyebrow: { fontFamily: IBM Plex Sans, fontSize: 12px, fontWeight: 700, textTransform: uppercase }
  button: { fontFamily: IBM Plex Sans, fontSize: 14px, fontWeight: 700 }
  figure: { fontFamily: Source Code Pro, fontSize: 20px, fontWeight: 500, fontVariantNumeric: tabular-nums }

rounded: { xs: 2px, sm: 4px, md: 6px, lg: 8px, full: 9999px }

components:
  button-primary: { backgroundColor: "{colors.primary}", textColor: "{colors.on-primary}", rounded: "{rounded.md}", height: 40px }
  button-secondary: { backgroundColor: "{colors.surface-soft}", textColor: "{colors.ink}", rounded: "{rounded.md}", height: 40px }
  card: { backgroundColor: "{colors.surface-card}", border: "1px {colors.hairline}", rounded: "{rounded.md}", padding: 24px }
  report-card: { backgroundColor: "{colors.surface-doc}", border: "1px {colors.hairline}", rounded: "{rounded.md}" }
  input: { backgroundColor: "{colors.surface-card}", border: "1px {colors.hairline}", focusBorder: "2px {colors.info}", rounded: "{rounded.md}", height: 36px }
  pill-tab-active: { backgroundColor: "{colors.ink}", textColor: "{colors.on-dark}", rounded: "{rounded.full}" }
  ci-strip: { interval: "{colors.primary} when the CI excludes zero, {colors.stone} otherwise", estimate: "ring {colors.ink}", zero: "{colors.mute}" }
---

## Overview

A calm, paper-like workspace for reading statistics. The page is one continuous cream sheet (`canvas`); content sits in flat white cards with 1px olive borders and no shadows. Colour is scarce so that it can carry meaning: yellow-orange `primary` is the only loud colour and marks the single main action per view, while `positive` / `negative` mean "significant and better / worse" and nothing else.

Implementation lives in `app/globals.css` (`@theme` tokens) and `components/ui.tsx` (Button, Card, Field, Banner, Badge, PillTabs, Stat).

## Rules

- **One primary button per view.** Everything else is `secondary` or `tertiary`.
- **No shadows, gradients, glows or blur.** Depth comes from a white card on cream, or `surface-doc` for long text.
- **Numbers are figures.** Every metric, p-value and count uses `font-mono tabular`. Rates show as `%`, differences in rates as `pp`, means in raw units.
- **Significance colour is earned.** Use `positive`/`negative` only when `is_significant` is true; a CI strip turns `primary` only when it excludes zero.
- **Banners are for status, not decoration.** `negative-soft` = blocking problem (SRM, request failed), `note-soft` = caveats, `info-soft` = tips.
- **Uppercase only for eyebrows** (`text-xs font-bold uppercase text-mute`).
- **Radius 6px** for cards, inputs and buttons; `rounded-full` only for pill tabs and badges.
- **Focus** is a 2px `info` border on inputs and a translucent blue outline elsewhere.

## Layout

- Content max width 1280px with 16px (mobile) / 24px gutters.
- Tool pages: form card on the left (5/12), results on the right (7/12); single column below `lg`.
- Grids that hold tables use `grid-cols-[minmax(0,1fr)]` on mobile so wide tables scroll inside their card instead of widening the page.
- Agent chat fills the viewport under the 56px nav; the session list is a 260px column on desktop and a drawer on mobile.
