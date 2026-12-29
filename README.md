# VIBE

Local-first audio player, DSP mastering rack, Cut & Merge desk, and canvas spectrum visualizer for Next.js.

## Features

- **Real-time Web Audio mastering** — 25 presets across smart, bass, warmth, clarity, genre, and flat categories; multi-band EQ shaping; stereo width control; dynamics compression; output profiles; A/B bypass; and a distortion-free booster stage.
- **Cut & Merge studio** — trim and toggle track segments, manage queues and playlists, preview transitions, and export merged WAV mixes with crossfade controls.
- **Reactive canvas visuals** — 60fps spectrum bars, peak caps, mood/song-type palettes, and a fullscreen Zen mode.
- **Local-first storage** — tracks, metadata, and settings stay in IndexedDB with PWA support and no required backend.
- **Optional song analysis** — pairs client-side metrics with a Node API route and Python WAV snippet analyzer when Gemini is configured.

## How It Works

1. **Upload & decode** — `Uploader.tsx` validates audio files, reads tags via `lib/id3.ts`, and saves tracks in IndexedDB through `lib/db.ts`.
2. **Local DSP & playback** — `hooks/useAudioEngine.ts` and `lib/dsp.ts` drive transport, A-B loops, speed modes, EQ, and booster gain while `store/useStore.ts` coordinates UI state.
3. **Visualizing** — `components/Visualizer.tsx` reads analyzer data and song-type palettes from `lib/songTypePalettes.ts` to render the spectrum canvas.
4. **Cutting & merging** — `components/MixPartsView.tsx`, `lib/segments.ts`, and `lib/audioMerge.ts` slice active ranges, apply crossfades, and encode stereo WAV exports.
5. **Enrichment (optional)** — `hooks/useSongAnalysis.ts` calls `app/api/analyze-song/route.ts` (which can invoke `api/python_analyze.py` and `lib/python/analyze_audio.py`) when `GEMINI_API_KEY` is set.

## What's Inside

- **App shell & routes (`app/`)**
  - `page.tsx` — main player, library, studio, and Zen stage views.
  - `layout.tsx` & `globals.css` — font setup, dark theme variables, and glassmorphism styles.
  - `manifest.ts` — PWA manifest metadata and icon definitions.
  - `api/analyze-song/route.ts` — server route for optional Gemini enrichment and Python acoustic checks.
- **UI & controls (`components/`)**
  - `Player.tsx` & `SeekBar.tsx` — transport controls, scrubbing, and A-B repeat UI.
  - `Visualizer.tsx` — reactive canvas spectrum renderer.
  - `EnhancementPanel.tsx` — preset selector, EQ bands, output profiles, and booster controls.
  - `Library.tsx`, `TrackCard.tsx` & `QueuePlaylistPanel.tsx` — library search/filtering, track actions, playlists, and queue management.
  - `MixPartsView.tsx` — segment cutting, crossfade setup, and WAV export workflow.
  - `Uploader.tsx`, `EditMetadataModal.tsx` & `MobileMusicDrawer.tsx` — file ingestion, tag/cover editing, and mobile navigation drawer.
  - `TopBar.tsx`, `TabBar.tsx`, `Toast.tsx`, `ErrorBoundary.tsx` & `ServiceWorkerRegistrar.tsx` — header, mobile tab bar, notifications, error boundary, and service worker setup.
  - `Icons.tsx` & `VibeMark.tsx` — UI icons and brand mark.
- **State & hooks (`store/`, `hooks/`)**
  - `store/useStore.ts` — Zustand state store and persistence actions.
  - `hooks/useAudioEngine.ts` — Web Audio graph, routing, and playback loop.
  - `hooks/usePlayer.ts` — player selectors and action wrappers.
  - `hooks/useSongAnalysis.ts` — client orchestration for song analysis requests.
  - `hooks/useKeyboardShortcuts.ts`, `useMetadata.ts` & `usePWAInstall.ts` — hotkeys, metadata helpers, and install prompt handling.
- **Audio DSP, storage & analysis (`lib/`, `api/`)**
  - `lib/dsp.ts` & `lib/presets.ts` — mastering curves, booster math, and preset definitions.
  - `lib/audioAnalyze.ts` & `lib/songTypePalettes.ts` — client acoustic metrics and mood/color palettes.
  - `lib/segments.ts` & `lib/audioMerge.ts` — segment normalization, crossfade math, and WAV encoding.
  - `lib/db.ts`, `lib/id3.ts` & `lib/libraryFilter.ts` — IndexedDB wrapper, tag extraction, and filtering/shuffle helpers.
  - `lib/errors.ts`, `lib/format.ts`, `lib/hash.ts` & `lib/types.ts` — validation, formatting, hashing, and shared types.
  - `lib/logic.test.ts` — unit tests for core logic.
  - `api/python_analyze.py` & `lib/python/analyze_audio.py` — Python WAV snippet analyzer.
- **Static & config files (`public/`, root)**
  - `public/` — SVG mark, PWA icons, and `sw.js`.
  - `package.json`, `next.config.ts`, `tsconfig.json`, `postcss.config.mjs`, `eslint.config.mjs`, `.gitignore` & `.env.example` — scripts and build/runtime configuration.[cite: 3, 4, 5]

## How to Use

1. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
