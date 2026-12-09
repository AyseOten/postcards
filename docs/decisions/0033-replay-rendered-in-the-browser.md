# 0033. Travel Replay is rendered in the browser, with words from templates

Date: 2026-12-09 · Status: proposed (waiting for the product owner, see the Replay spec §6)

## Context
The product owner wants a short vertical "year of travel" video to share (Replay spec). A suggestion from another assistant was to render it with Shotstack (paid per render minute), write the text with the OpenAI API (paid per token) and later move to Remotion or FFmpeg on a server.

## Decision
- **No server rendering.** The video is drawn on a canvas in the user's browser and recorded with `MediaRecorder`: MP4 where supported, WebM elsewhere.
- **No AI for the words.** Lines come from rule-based templates in TR and EN, tested like the rest of `packages/core`.
- **Music:** one bundled royalty-free track, with its licence recorded here before release.

## Why
- **Cost:** zero per video, whatever the usage. No account or card is needed. The project rule is no paid services, new accounts or cards without the owner.
- **Privacy:** trip data, and later photos, never leave the device. Sending them to a third-party renderer would need consent, a processor agreement under KVKK and the GDPR, and changes to the App Store privacy labels.
- **Offline:** like the rest of the app.
- **Reuse:** the share cards, globe, arcs and stamp drawing already draw in canvas.
- **Quality:** templates cannot invent facts or misspell a country; a model could.

## Consequences
- **Recording time:** recording runs in real time (about 15 s) and needs the tab in front. The dialog shows progress and keeps the screen awake where it can.
- **Firefox gives WebM**, which some apps do not accept. Either accept that or add a small MP4 muxer (open question).
- **Mobile (Phase 6)** needs its own recorder; the script from `packages/core` stays the same.
- **Revisit** if videos must be made without the app open (for example sent by email), or if users ask for effects a canvas cannot draw well.
