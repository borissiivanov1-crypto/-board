---
version: 1
slug: "ios-4-0-board-ios-4-0-js"
primary_target: "ios-4.0/-board-ios-4.0.js"
related_targets: []
---

# Surface: -board iOS dashboard page (4.0 look "Graphite"; Classic stays the default)

Scope: the whole page shown in Scriptable's WebView: dashboard (Overview), Control (containers, stacks, VMs, storage,
ZimaOS), Servers, Settings sheet, setup wizard, hold-menu action sheet, compose editor, toasts. Mode: Operate.
Audience and job: home-server owners checking and controlling their server from an iPhone (PRODUCT.md).
Constraints: one inline HTML page, ASCII source, no page network requests, Classic and Liquid Glass stay as options,
themes/accent/corners/font/text size/Reduce Motion keep working. Dark-first: evenings, couch, dim cupboard.

## Direction contract

THESIS: The dashboard is the server's rating plate: the machine's identity and live ratings engraved on one graphite
plate and read in a second. It refuses the category default (and 3.0's own look): dark cards with glowing ring gauges
and a neon accent.

OWN-WORLD: Graphite anodized aluminium ground with a fine brushed grain; panels a step lighter; engraved light-silver
type with a one-pixel engraving shadow. ISO safety colours only for state: green OK, yellow warning (black text),
red stop, blue action needed / tint. Plate labels and display type in Barlow Semi Condensed (embedded, SIL OFL), uppercase and tracked
(adapted from SF Pro small-caps: the platform sans may not be the display voice); widgets, which can't embed
fonts, use the DIN Condensed / DIN Alternate faces that ship with iOS. Technical values (addresses, ports,
versions, image tags) in SF Mono; everything else SF Pro. Standard iOS inset grouped lists, sheets, segmented
controls and switches in graphite; status as small indicator lamps; screw heads appear only on the plate.

STORY: The visitor knows at once which server this is and whether it is healthy (lamp + LIVE), reads its facts and
ratings (CPU, RAM, storage, network) on the plate, then opens or controls a service. Deeper work (containers, compose
stacks, VMs, storage, ZimaOS system) lives in Control; every risky step asks first.

FIRST VIEWPORT: Below Scriptable's close bar: large-title row with the server name, the status lamp + LIVE, and Search
and Settings buttons. Then the rating plate, full width: model line, fact grid (address, OS, uptime, CPU, memory),
rating bars for CPU / RAM / DISK with tick marks, and the network line. Then the Services section in two columns of
tiles. A bottom tab bar: Overview, Control, Servers. Primary action: tap a service tile; next: the Control tab.

FORM: Rating plate, grounded candidate 7 of 7 (assigned by the roll), seed:1df04afa6d42eea8. Signature move: values
stamp into the plate when they first arrive or change (a short press-in), and the setup wizard ends by stamping the
new server's plate.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Open decisions
- Light appearance (silver plate) is out of scope for 4.0.
