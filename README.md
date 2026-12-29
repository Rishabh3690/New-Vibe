# VIBE — Local DSP & Mood Music Player

Browser-local studio mastering music player with real-time Web Audio DSP, 25 studio presets, 400% distortion-free booster, Cut & Mix / Merge studio, and 60fps reactive spectrum visualizer.

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Deploy on Vercel

1. Extract this archive and push it to a GitHub repository.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Keep the default Next.js build settings (`npm run build`).
4. *(Optional)* Add `GEMINI_API_KEY` in **Project Settings -> Environment Variables** to enable cloud song recognition and metadata enrichment. Without it, all local DSP, mastering, visualizer, Cut & Mix, and Merge features work 100% client-side.
5. Click **Deploy**.
