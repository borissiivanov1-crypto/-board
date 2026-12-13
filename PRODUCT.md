# Product

<!-- impeccable:product-schema 1 -->

## Platform

ios

(The iOS version is a Scriptable script: the dashboard, Settings and every panel are one HTML page shown in Scriptable's
WKWebView, and the Home Screen / Lock Screen widgets are drawn natively by Scriptable. iOS conventions apply to the page.
The Android version is a separate native app with its own design and is out of scope here.)

## Users

People who run a server at home or in a small office (ZimaOS, Proxmox VE, TrueNAS, Unraid, Synology DSM,
OpenMediaVault or plain Linux) and look after it from their iPhone. They glance at the widget many times a day to see
that the server is up and not full or hot, and open the dashboard when something needs attention: an app is down,
storage is filling, an update is waiting, a reboot is needed. Sometimes they do a longer admin session on the phone:
reading logs, restarting or updating containers, editing a compose file. The current maintainer runs ZimaOS 1.8.

## Product Purpose

A live dashboard and home screen widget for a home server, inside the free Scriptable app: LIVE / OFFLINE status,
monitoring from Glances (CPU, RAM, storage, network, temperatures, history), the server's services as buttons with
up/down dots, and control of the server: Reboot / Shut down, apps and containers (start, stop, restart, logs, update),
the ZimaOS App Store, alerts as notifications, Siri / Shortcuts. Version 4.0 adds a guided first-run setup, full control
of containers, compose stacks and virtual machines, compose file editing, and seven languages besides English.
Success: the answer to "is my server OK?" in a glance, and routine admin done from the phone without a laptop.

## Positioning

One free script that speaks each server system's own API, so most server types need nothing installed on the server
(Linux and OpenMediaVault use a small helper). Everything runs on the phone and stays there: settings in a local file,
logins in the iOS Keychain. One interface across seven server types and several servers; exports move between the iOS
script and the Android app.

## Operating Context

- iPhone first (iPad works), at home on the local network or away over a VPN; often one-handed, often in the evening.
- Quick checks of a few seconds from the Home Screen or Lock Screen widget; the dashboard opens from a widget tap.
- Occasional longer sessions on a small screen with the iOS keyboard, which has no Tab key (compose files, logs).
- The server itself is a physical box: a ZimaBoard, mini PC or NAS in a cupboard or on a shelf.

## Capabilities and Constraints

- The whole app is one JavaScript file pasted into Scriptable; releases are numbered folders `ios-X.Y/`.
- The source must stay pure ASCII (other characters as `\u` escapes), because copies get read with the wrong encoding.
- The page is a single inline HTML document: no external fonts, no network requests from the page (CSP); images from
  https addresses may load. Page-to-script requests go through one queue (`go()`).
- Scriptable has no haptics, no background work except widget refreshes, no sockets. Widgets are drawn with
  Scriptable's ListWidget / DrawContext; Lock Screen widgets are one colour.
- Appearance options exist and stay: themes, accent colours, glow, corners, font, button size, text size (follows
  Dynamic Type), Reduce Motion; the looks Classic and Liquid Glass stay available. 4.0 adds a new default look.
- Languages in 4.0: English, Deutsch, Espanol, Francais, Italiano, Portugues, Nederlands, Polski.
- Destructive actions (stop, delete, uninstall, reboot) ask twice or confirm.

## Brand Commitments

- The name is written "-board" with a leading hyphen (the iOS manual uses a plain hyphen).
- User-facing text stays plain and short: hints, toasts, the manual.
- Classic and Liquid Glass remain selectable looks (user decision, 4.0).

## Evidence on Hand

README.md, CLAUDE.md, the user manuals (`ios-X.Y/board_User_Manual_iOS.docx`, `android-X.Y/...`), the Android app.
No testimonials, user counts or benchmarks exist; none may be invented.

## Product Principles

1. Glanceable first: whether the server is fine reads in under a second, on the widget and on the dashboard.
2. Control without a laptop: routine admin is possible from the phone, and every risky step asks first.
3. Nothing on the server unless unavoidable; the phone keeps the data, and saving never loses it.
4. Plain words over jargon, in every language.

## Accessibility & Inclusion

Text size follows Dynamic Type (or 100 / 115 / 130 %), Reduce Motion turns animation off, VoiceOver roles and labels,
keyboard focus, tap targets of at least 44 points, readable contrast on dark grounds.
