---
name: "-board"
description: "A home server's rating plate on the iPhone: graphite, engraved, read in a second."
colors:
  graphite-ground: "#1a1a1c"
  plate-top: "#3d3d41"
  plate-mid: "#333337"
  plate-bottom: "#2b2b2f"
  group: "#232325"
  sheet: "#212123"
  raise: "#2c2c2f"
  raise-pressed: "#36363a"
  well: "#0f0f10"
  rate-track: "#0e0e0f"
  ink: "#e9e9eb"
  ink-secondary: "#ababb1"
  ink-tertiary: "#96969d"
  engraved-silver: "#e3e7eb"
  plate-label: "#909096"
  line: "rgba(255,255,255,.08)"
  line-strong: "rgba(255,255,255,.14)"
  signal-green: "#31b57a"
  signal-yellow: "#ffc21a"
  signal-yellow-ink: "#1a1300"
  signal-red: "#ef4136"
  signal-red-text: "#ff7468"
  action-blue: "#2a72dd"
  action-blue-ink: "#ffffff"
  log-ground: "#07080a"
typography:
  display:
    fontFamily: "Barlow Semi Condensed, -apple-system, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.01em"
  headline:
    fontFamily: "Barlow Semi Condensed, -apple-system, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "0.005em"
  plate-model:
    fontFamily: "Barlow Semi Condensed, -apple-system, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "0.07em"
  title:
    fontFamily: "Barlow Semi Condensed, -apple-system, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.15
  figure:
    fontFamily: "Barlow Semi Condensed, -apple-system, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.01em"
    fontFeature: "tnum"
  body:
    fontFamily: "-apple-system, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.3
  body-secondary:
    fontFamily: "-apple-system, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: 1.35
  label:
    fontFamily: "Barlow Semi Condensed, -apple-system, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.14em"
  mono:
    fontFamily: "ui-monospace, SF Mono, Menlo, monospace"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: 1.55
rounded:
  tag: "5px"
  inner: "9px"
  plate: "12px"
  card: "14px"
  sheet: "20px"
  pill: "999px"
spacing:
  hairline: "2px"
  xs: "6px"
  sm: "10px"
  md: "16px"
  lg: "18px"
  tab-bar: "56px"
  tap: "44px"
components:
  button:
    backgroundColor: "{colors.raise}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.card}"
    padding: "0 18px"
    height: "48px"
  button-pressed:
    backgroundColor: "{colors.raise-pressed}"
  button-primary:
    backgroundColor: "{colors.action-blue}"
    textColor: "{colors.action-blue-ink}"
    rounded: "{rounded.card}"
    height: "48px"
  button-destructive:
    backgroundColor: "{colors.signal-red}"
    textColor: "{colors.action-blue-ink}"
    rounded: "{rounded.card}"
    height: "48px"
  icon-button:
    backgroundColor: "{colors.raise}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    size: "44px"
  inset-list:
    backgroundColor: "{colors.group}"
    rounded: "{rounded.card}"
  list-row:
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    padding: "10px 16px"
    height: "52px"
  tag:
    backgroundColor: "{colors.raise}"
    textColor: "{colors.ink-secondary}"
    typography: "{typography.label}"
    rounded: "{rounded.tag}"
    padding: "0 7px"
    height: "20px"
  tag-warning:
    backgroundColor: "{colors.signal-yellow}"
    textColor: "{colors.signal-yellow-ink}"
  action-tile:
    backgroundColor: "{colors.raise}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    height: "70px"
  service-tile:
    backgroundColor: "{colors.group}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "12px 12px 11px"
  segmented:
    backgroundColor: "{colors.well}"
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.inner}"
    height: "32px"
  segmented-selected:
    backgroundColor: "{colors.raise-pressed}"
    textColor: "{colors.ink}"
  field:
    backgroundColor: "{colors.well}"
    textColor: "{colors.ink}"
    rounded: "11px"
    height: "50px"
  sheet:
    backgroundColor: "{colors.sheet}"
    rounded: "{rounded.sheet}"
  rating-plate:
    backgroundColor: "{colors.plate-mid}"
    textColor: "{colors.engraved-silver}"
    rounded: "{rounded.plate}"
    padding: "16px 18px 14px"
---

# Design System: -board

## Overview

**Creative North Star: "The Rating Plate"**

The dashboard is the server's rating plate: the machine's name, facts and live ratings engraved on one brushed graphite plate, read in a second. Everything around the plate is plain iOS in graphite: large titles, inset grouped lists, bottom sheets, segmented controls, a tab bar. The plate is the one piece of hardware on the screen; the rest is quiet so it can be.

Dark-first and neutral. The ground is anodized graphite, panels sit a step lighter, and colour appears only as ISO safety colour for state (green OK, yellow warning with black text, red stop) plus one blue for action. Density is phone-native: 16px gutters, 44px tap targets, rows of 52px. The system refuses the category default (and 3.0's own look): dark cards with glowing ring gauges and a neon accent.

Graphite is the look added in 4.0 and the system described here; users pick it in Settings > Appearance or in the setup guide. Classic (the default) and Liquid Glass are the 3.0 looks; they sit outside this system and keep their own rules.

**Key Characteristics:**
- One engraved plate per screen, with four screws; screws appear nowhere else.
- Neutral graphite greys; colour means state or action, never decoration.
- Uppercase, tracked Barlow Semi Condensed for labels and display; SF Pro for reading; SF Mono for technical values.
- Status as small indicator lamps, not glows.
- Values stamp into the plate when they arrive or change.

## Colors

Neutral graphite from near-black wells to a lighter plate, with safety colours held back for state.

### Primary
- **Action Blue** (action-blue): the one fill for the main action (primary buttons, "1 update", the guide's step bar, selected-language border). It is the Graphite default; the user's accent choice replaces it. As text it is lifted toward white (`color-mix(accent 70%, #fff)`) so it stays readable on graphite.

### Signal (state only)
- **Signal Green** (signal-green): running, LIVE, up lamps, switch on.
- **Signal Yellow** (signal-yellow): warning. Filled with near-black text (signal-yellow-ink), never yellow text on yellow tint. Ratings turn yellow from 80%.
- **Signal Red** (signal-red): stop, offline, destructive fills, ratings from 92%. As text use Signal Red Text (signal-red-text), which keeps contrast on graphite.

### Neutral
- **Graphite Ground** (graphite-ground): the page, under a vertical gradient from #222224 to #171718.
- **Plate Graphite** (plate-top / plate-mid / plate-bottom): the rating plate's three-stop gradient, lit from above.
- **Group** (group) and **Sheet** (sheet): inset lists, service tiles, cards; bottom sheets and popups.
- **Raise / Raise Pressed** (raise, raise-pressed): buttons, icon wells, selected segments; pressed state.
- **Well** (well) and **Rate Track** (rate-track): recessed surfaces: segmented-control troughs, fields, rating-bar tracks, icon recesses.
- **Ink, Ink Secondary, Ink Tertiary** (ink, ink-secondary, ink-tertiary): text in three steps; tertiary for section labels and hints.
- **Engraved Silver** (engraved-silver) and **Plate Label** (plate-label): type cut into the plate.
- **Line / Line Strong** (line, line-strong): hairline dividers and tile borders.
- **Log Ground** (log-ground): logs and command blocks; the compose editor sits on #0a0b0d.

### Named Rules
**The Safety Colour Rule.** Green, yellow and red mean OK, warning and stop, and nothing else. A screen with no problem shows no red and no yellow.

**The One Blue Rule.** Blue marks the action to take. One filled blue control per view at most; other actions are raised graphite.

## Typography

**Display / Label Font:** Barlow Semi Condensed 600 / 700 (embedded WOFF2, SIL OFL), falling back to -apple-system
**Body Font:** SF Pro (-apple-system, system-ui)
**Mono Font:** SF Mono (ui-monospace, Menlo)
**Widget faces:** DIN Condensed Bold for labels, DIN Alternate Bold for figures (both ship with iOS; widgets can't embed fonts)

**Character:** A narrow industrial face cut into metal for names, labels and figures, against the platform sans for everything the user reads or taps.

### Hierarchy
- **Display** (700, 32px, 1): the server name in the large-title row and the setup guide's headings.
- **Headline** (700, 30px, 1.05): large titles of the Control and Servers views.
- **Plate Model** (700, 19px, uppercase, 0.07em): the model line on the plate, with a one-pixel engraving shadow. Popup titles use the same cut.
- **Title** (700, 20px): sheet titles.
- **Figure** (600, 22px, tabular): rating values on the plate; units drop to 13px in a lighter grey.
- **Body** (SF Pro 600, 16px): row titles, buttons, tile names (15px).
- **Body Secondary** (SF Pro 400, 12.5px, ink-secondary): row subtitles, hints.
- **Label** (600, 11 to 12px, uppercase, 0.12 to 0.14em, ink-tertiary): plate fact labels, rating labels, section headings above inset groups, field labels, LIVE.
- **Mono** (11.5 to 13px): addresses, ports, versions, image tags, logs, compose files.

### Named Rules
**The Engraving Rule.** Barlow is always uppercase and tracked when it labels; it is never used for sentences. Anything the user reads as prose is SF Pro.

**The Technical Value Rule.** Addresses, ports, versions and tags are set in mono, even inside the plate's fact grid.

## Layout

A single phone column. Views pad 16px at the sides, sit below the safe area plus 56px, and stack sections with 14 to 18px gaps. The dashboard order is fixed: large-title row (name, lamp + LIVE, Search, Settings), the full-width plate, then Services in two columns of tiles (10px gap). A 56px tab bar (Overview, Control, Servers) is fixed at the bottom with a blurred graphite backdrop; content pads above it.

Inside the plate: a 2-column fact grid (8px by 14px gaps) and rating rows on a 62px / flexible / 58px grid. Sheets rise from the bottom with a grab handle, a header row, a scrolling body (16px sides, 18px gaps) and an optional footer of equal-width buttons. Action tiles in a sheet sit four across. Tap targets are 44px or more; rows are 52px, buttons 48px.

Text size scales every page font through `calc(Npx * var(--ts,1))`; long titles in other languages ellipsize while buttons keep their width.

## Elevation & Depth

Depth is material, not floating. Surfaces are flat tonal steps (ground, group, raise) with hairline borders; recessed parts (wells, rating tracks, icon recesses) are cut in with inset shadows. Only the plate, sheets and popups cast real shadows.

### Shadow Vocabulary
- **Plate** (`inset 0 1px 0 rgba(255,255,255,.13), inset 0 -1px 0 rgba(0,0,0,.55), 0 1px 0 rgba(0,0,0,.6), 0 14px 30px -12px rgba(0,0,0,.7)`): the lit top edge, shadowed bottom edge and drop of the rating plate.
- **Recess** (`inset 0 1px 2px rgba(0,0,0,.8), 0 1px 0 rgba(255,255,255,.06)`): rating tracks and service icon wells.
- **Engraving** (`text-shadow: 0 -1px 0 rgba(0,0,0,.6), 0 1px 0 rgba(255,255,255,.06)`): type cut into the plate.
- **Sheet** (`0 -10px 40px rgba(0,0,0,.45)`): bottom sheets.
- **Popup** (`0 24px 60px rgba(0,0,0,.6)`): centred popups and search.
- **Selected segment** (`0 1px 3px rgba(0,0,0,.35)`).

### Named Rules
**The One Plate Rule.** The brushed grain, screws, lit edge and engraved type belong to the plate alone. Lists, tiles and sheets stay flat graphite.

## Shapes

Gently rounded throughout: 14px for cards, lists, tiles, buttons and fields; 20px for sheet tops and popups; 12px for the plate with an 8px inner border ring; 9px for icon wells and segments; 5px for tags; 2px for rating tracks. Icon buttons and filter chips are full pills. Lamps are 9px circles with a dark 2px ring. The Corners option "sharp" tightens cards to 6px and the plate to 4px.

Icons are one drawn stroke family on a 24 grid (1.8px stroke, round caps and joins), 22px by default, 18px and 14px small.

## Components

### Buttons
Raised graphite, firm and plain.
- **Shape:** 14px corners, 48px tall, 18px sides.
- **Default:** raise fill, ink text, SF Pro 600 16px. Pressed: raise-pressed.
- **Primary:** action-blue fill with white text; pressed darkens by brightness .9.
- **Destructive:** signal-red fill with white text, used once the user has confirmed.
- **Ghost:** no fill, accent-as-text.
- **Icon button:** 44px circle, raise fill (Search, Settings, close).

### Tags
- **Style:** 20px tall, 5px corners, Barlow 700 11px uppercase, 0.08em.
- **State:** OK is green text on a 20% green tint; stop is red text on a 22% tint; action is blue on a 22% tint; warning is a solid yellow fill with black text.

### Inset Lists
- **Style:** group fill, 14px corners; rows 52px with 16px sides; hairline dividers inset 16px (62px after an icon).
- **Row parts:** a 34px icon well (raise, 9px corners) tinted by state, a bold title with a secondary line, a right value, a chevron. Destructive rows use signal-red-text.
- **Section heading:** the uppercase Barlow label above the group, 16px in.

### Action Tiles
The main actions of a sheet, four across, 70px tall, raise fill, 14px corners, icon over a 12px label; tinted by meaning (Open blue, Stop red). An armed destructive tile turns solid red before it acts.

### Service Tiles
Two columns, group fill with a hairline border, 14px corners. A 34px recessed icon well, the name in SF Pro 600 15px, the port in mono, and a status lamp top right.

### Segmented Controls and Switches
A well trough with 2px padding; selected segment raise-pressed with a small shadow. A long choice (server type) becomes an inset list with a drawn checkmark. Switches are #3c3c40 off, signal-green on.

### Fields
Well fill, hairline border, 11px corners, 17px input text, an uppercase Barlow label above and a tertiary hint below. Caret in the accent.

### Sheets
Bottom sheets over a 50% black scrim: sheet fill, 20px top corners, a 38px grab handle, header with icon, title and close; slide up in .42s on the house ease. Settings is the same kind of sheet with inset groups (no card inside a card).

### Navigation
Bottom tab bar, 56px plus safe area, graphite at 82% under a 20px blur, hairline top. Labels SF Pro 600 11px; inactive ink-tertiary, active accent-as-text. A red count badge marks problems.

### Status Lamp
A 9px lamp with a radial highlight (lighter at 40% 35%) in its safety colour, an inset shadow below and a dark 2px ring. Grey (#5e5e64) when waiting. Used for LIVE, service state, checks and toasts.

### The Rating Plate (signature)
Plate gradient with a brushed-grain overlay, a lit top edge, four screws in the corners each at its own slot angle, and an inner ring 5px in. Top row: the model in engraved silver and the OS at right, ruled off by a cut line. Then the fact grid (address, OS, uptime, processor, memory), then CPU / RAM / DISK rating rows: label, a recessed 10px track with tick marks at every tenth and a centre mark, a brushed-silver fill (yellow from 80%, red from 92%), and the figure. A network line closes the plate. Offline, the ratings dim to 40%.

**Stamp-in:** a value that arrives or changes presses into the plate (.26s: from 1.12 scale, blurred and faint, to a slight undershoot, to rest). The setup guide ends by stamping the new server's plate. Reduce Motion turns it off.

### Widgets
The Home Screen widgets carry the plate natively: a brushed graphite picture per widget size with four screws, rating rows drawn like the plate's (recessed track, silver fill, yellow from 80%, red from 92%), labels in DIN Condensed Bold and figures in DIN Alternate Bold. Lock Screen widgets are one colour by platform rule.

### Logs and Compose Editor
Log ground, mono 11.5px; errors in a soft red, warnings in soft yellow, search hits marked yellow. The editor adds a line-number gutter, YAML colouring and a key bar of 38px raised keys.

## Do's and Don'ts

### Do:
- **Do** keep one rating plate per screen and give it the full width.
- **Do** use green, yellow and red only for state, with yellow as a fill under black text.
- **Do** set labels in uppercase, tracked Barlow Semi Condensed (0.12 to 0.14em) and prose in SF Pro.
- **Do** put addresses, ports, versions and image tags in mono.
- **Do** show status with a 9px lamp, not a glow or a coloured card.
- **Do** build secondary screens from standard iOS parts in graphite: inset lists, sheets, segmented controls, switches.
- **Do** keep tap targets at 44px or more and let text follow the text-size setting.
- **Do** stamp a value in when it first arrives or changes, and skip it under Reduce Motion.

### Don't:
- **Don't** use glowing ring gauges, neon accents or coloured glows in Graphite.
- **Don't** put brushed grain, screws or engraved type on anything but the plate.
- **Don't** set sentences, hints or buttons in Barlow.
- **Don't** add a second filled blue control to a view.
- **Don't** use red or yellow as decoration, or yellow text on a yellow tint.
- **Don't** nest a card inside a card; groups sit directly on the sheet.
