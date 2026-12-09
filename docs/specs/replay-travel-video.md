# Spec: Travel Replay – a year of travel as a short video

- **Status:** approved by the product owner (2026-12-09) with the answers in §6; being built (§7).
- Read `ARCHITECTURE.md` §13 (privacy), Phase 3 spec §5.8 (yearly recap) and ADR 0033 first.
- **Builds on:** the yearly recap, the globe, route arcs (`arcPath`), the stamp outlines (`getStampShape`) and the canvas share cards that already exist.

## 1. Problem

The share cards show numbers and a map, which is still: a picture of a year. People share stories on Reels and TikTok as short vertical videos. Today a traveller who wants that has to cut one together by hand, so they don't.

## 2. Goal

One tap turns a year of travel into a 15-second vertical video that is worth posting. It shows:
- the globe turning to where they went;
- the routes drawn trip by trip, with flags;
- the year's numbers counting up;
- their stamps, and an end card with the brand.

Success (analytics, §5.8):
- at least a quarter of users with a past trip in a year make a Replay;
- at least half of those share or save it.

## 3. Users

Travellers with at least one past trip in a year, mostly on phones, sharing to Instagram, TikTok and WhatsApp.

## 4. Data

- **Nothing new is stored.** Everything comes from data already on the device: marks, trips (their stops, flights and dates), memories (only how many) and the yearly recap.
- **One year at a time:** only trips that ended in that year and are in the past.

## 5. Features

### 5.1 Where it starts

- **Seyahatler:** a "Yılı videoya dönüştür" button on each past year's recap (next to "Yılı paylaş").
- **Hidden** for a year with no dated past trips.

### 5.2 The video

- **Format:** 1080 × 1920, 30 fps, about 15 seconds. Shorter with little data, never over 20 seconds.
- **Scenes:**

| Time | Scene | Shows |
|---|---|---|
| 0–2 s | Opening | "2026", the brand mark, a short line such as "Yılın seyahatleri" |
| 2–6 s | Globe | The globe turns to the year's first trip; visited countries fill in teal, in the order of the trips |
| 6–10 s | Routes | Each trip's route drawn as an arc (flights first, then stops), its flag popping in, and its photo if the user picked one (§5.5a) |
| 10–13 s | Numbers | Countries, new countries, continents, km flown and days away count up |
| 13–15 s | Ending | Up to six of the year's stamps, then "Dünyam, anılarım. Postcards ile." and the domain |

- **Same look as the app:** "Modern Explorer" tokens, Plus Jakarta Sans, the stamp drawing from the passport. Text stays inside Instagram's safe area (the top 250 px and bottom 340 px of a story stay free).

### 5.3 Words from templates, no AI

- Lines are chosen by rules from the numbers, in TR and EN. Examples:
  - "2026'da 7 ülke, 3 kıta."
  - "4 yeni ülke: ilk kez Japonya."
  - "En uzun yolculuk: İstanbul → Tokyo, 8.981 km."
  - "42 gün yolda."
- Each template is a pure function with tests (wording, Turkish suffixes, singular and plural).
- No language model, no tokens, no account.

### 5.4 Music

- One short royalty-free track (CC0 or a licence that allows redistribution) is bundled with the app. Its licence is recorded in the ADR.
- **On by default;** a "Müzik" switch turns it off. The video is fine silent.

### 5.5 Privacy (ARCHITECTURE §13)

- **Only been-there data from that year's past trips.**
- **Never in the video:**
  - upcoming trips or any future date;
  - spending;
  - notes or the text of memories;
  - the wishlist;
  - who travelled along;
  - exact dates (only the year and month names).
- **Photos only if the user picks them** (§5.5a), and they never leave the device.
- **Nothing leaves the device** while the video is made.

### 5.5a Photos (2026-12-09, product owner)

- **One photo per trip, optional.** Before making the video, the dialog lists the year's trips (up to four, the longest first), each with "Fotoğraf seç".
- **From the device:** the file picker or the camera roll. The photo is used only while the video is made in the browser; it is not uploaded, not stored and not kept after the dialog closes.
- **On screen:** each photo appears as a tilted polaroid for about a second, during its trip's route, with the country's flag.
- **None picked:** that trip shows its route and flag only.
- **Later (Phase 4, R2):** a memory's photo can be offered first. The user still confirms it.

### 5.6 How it is made (ADR 0033)

- **In the browser:** frames are drawn on a canvas and recorded with `MediaRecorder`. No server, no paid service, works offline.
- **Format (2026-12-09):** MP4 (H.264) everywhere it can be made.
  - **First choice:** frames are encoded with WebCodecs and packed into an MP4 file. Faster than real time, and it does not break if the tab goes to the background.
  - **Fallback:** `MediaRecorder` in real time (MP4 or WebM, whichever the browser records), on browsers without WebCodecs H.264.
- **While recording:**
  - a preview plays;
  - a progress bar shows;
  - the screen is kept awake when the browser allows it;
  - "İptal" stops it.
  - Recording runs in real time, about 15 seconds.
- **Reduced motion:** the preview shows the still recap card. The video can still be made, but only on request.

### 5.7 Sharing

- **Phones:** "Paylaş" uses the system share sheet with the video file (Web Share Level 2).
- **Desktop:** "İndir".
- The file name is `postcards-2026.mp4`.

### 5.8 Analytics

- `replay_created` (year count bucket, length, format) and `replay_shared` (share or download).
- No country names, no content.

### 5.9 Layout and accessibility

- The dialog works on every width, like the share card dialog.
- Buttons are 44 px to tap, and focus stays inside the dialog.
- The preview has a text alternative listing the year's numbers.

## 6. Decided (2026-12-09, product owner)

1. **Length:** 15 seconds.
2. **Scope:** one year at a time.
3. **Music:** yes, with an on/off switch.
4. **Format:** MP4 wherever possible (WebCodecs + an MP4 muxer), `MediaRecorder` as the fallback. The muxer library is chosen in step 3, with its licence and reason in the PR.
5. **Price:** free while testing (it costs nothing to run).
6. **Name:** "Travel Replay" for now; changed if something more original comes up.
7. **Photos:** one per trip, picked by the user from the device (§5.5a).

## 7. Build order (one step per PR)

1. `packages/core`:
   - the Replay script: the year's scenes, countries in order, routes, numbers and template lines, as pure data;
   - tests for privacy (no future dates, no spending) and for wording.
2. `apps/web`: a frame renderer that draws the script at time t on a canvas, with unit tests on the scene timing.
3. The encoder (WebCodecs + MP4, recorder fallback), and the dialog with photo picking, preview, progress, cancel, share and download. E2E in all five browsers, checking that a file is produced.
4. Music and its switch, if approved.
5. Analytics, then a check of 3–4 real years together with the product owner before release.

## 8. Out of scope

- AI-written text.
- Server rendering (FFmpeg, Remotion, Shotstack).
- Photos stored with trips or memories (until Phase 4 R2); v1 only uses photos picked for the video.
- The mobile app (Phase 6 decides how to record natively).
- Templates or themes to choose from.

## 9. Acceptance criteria

- **The button:** a past year with at least one dated trip shows "Yılı videoya dönüştür"; a year without one does not.
- **The video:**
  - about 15 seconds, 1080 × 1920;
  - the year's countries, routes, numbers and up to six stamps;
  - the end card.
- **Privacy:** no future date, spending, note, memory text or wishlist country appears in the video. The core tests check the script; an e2e test checks the dialog.
- **Offline:** recording works with no network once the app is loaded.
- **Cancel:** stops recording; nothing is saved.
- **Sharing:**
  - the share sheet opens with the file on phones that support it;
  - other devices download it.
- **Accessibility:** reduced motion is respected, the dialog works with a keyboard and a screen reader, and there is no sideways scroll at 320 px.
