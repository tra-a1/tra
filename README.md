# TraTube

A modern monochrome YouTube-style video-sharing platform with a custom black brand identity, real HTML5 multi-quality video playback, vertical Shorts, YouTube URL import & API integration, and a dedicated Supabase backend.

## Features

- **Original TraTube Branding** — Black-primary geometric play emblem (`public/favicon.svg`, `favicon.png`, `apple-touch-icon.png`, responsive light/dark SVG wordmarks) and full **Light / Dark / System** theme support.
- **YouTube-style Homepage (`/`)** — Sticky header with live search suggestions, collapsible desktop sidebar & mobile drawer, category filter chips, Continue Watching strip, responsive 16:9 video grid with hover video previews, and a vertical 9:16 **Shorts** shelf.
- **Full Watch Page (`/watch/:id`)** — Custom HTML5 player with play/pause, seek scrub bar with chapter ticks & hover timestamp preview, volume slider + mute, playback speed (`0.5×–2×`), **real quality switching (`Auto` / `540p HD` / `360p SD`)**, WebM fallback, captions, Picture-in-Picture, Theater mode, Fullscreen, keyboard shortcuts (`Space`/`k`, `j`/`l`, `←`/`→`, `m`, `f`, `t`, `c`), resume playback, Up Next end screen, Like/Dislike, Subscribe, Share, Save to Playlist, expandable description with chapters, threaded comments (sort, post, like, reply, delete), and Recommended videos (right column on desktop, below on mobile).
- **Shorts Feed (`/shorts/:id`)** — Vertical 9:16 snap-scrolling player with real moving videos, mute/play toggle, progress bar, Likes, Comments drawer, Share, and Subscribe.
- **Search (`/results`)** — Live suggestions, type filters (All, Videos, Shorts, Channels), sorting, and optional **live YouTube Data API v3** results.
- **Channels (`/channel/:handle`)**, **Subscriptions (`/subscriptions`)**, **Library / History / Liked / Playlists (`/library`, `/history`, `/liked`, `/playlists`, `/playlist/:id`)**.
- **Creator Studio (`/upload`)** — Upload real MP4/WebM videos + thumbnails directly to Supabase Storage, or import any real YouTube URL / Video ID to play inside TraTube via the privacy-enhanced YouTube embed player.
- **Authentication & Google / YouTube Login (`/settings`)** — Email/Password sign up & sign in via Supabase Auth works immediately out of the box. Google / YouTube OAuth (`signInWithOAuth` with `youtube.readonly` scope) is wired up to sync your YouTube subscriptions and liked videos once configured in Supabase Auth.

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run typecheck
npm run build
```

## Environment Variables (Vercel)

Copy `.env.example` to `.env.local` (or configure in Vercel Project Settings):

| Variable | Description |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL (`https://pypucyylctplwrzzpxee.supabase.co`) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase client-side publishable key (safe with RLS enabled) |
| `VITE_YOUTUBE_API_KEY` | Optional YouTube Data API v3 key for live YouTube trending & search |

## Enabling Google / YouTube OAuth (Owner Setup)

1. In Google Cloud Console, enable **YouTube Data API v3** and create an **OAuth 2.0 Web Client**.
2. Add the Supabase callback URL as an authorized redirect URI:
   `https://pypucyylctplwrzzpxee.supabase.co/auth/v1/callback`
3. In **Supabase Dashboard → Authentication → Providers → Google**, enable Google and enter your Client ID and Client Secret.

## Media Attribution

Bundled demo video clips are Creative Commons / public domain footage (Blender Studio *Sintel* & *Big Buck Bunny*, W3C/MDN samples, and Charlie Chaplin *The Bank* 1915), stored with H.264/AAC MP4 (540p + 360p) and VP9/Opus WebM fallbacks for reliable cross-browser playback and byte-range seeking on Vercel.

## Deployment on Vercel

`vercel.json` is pre-configured with SPA rewrites for all routes and byte-range + immutable cache headers for `/media/*`.

## GitHub Actions (CI & Release)

- **`.github/workflows/ci.yml`** (`TraTube CI`) — Runs automatically on pushes to `main` / `arena/**`, pull requests to `main`, and manual dispatch. Installs dependencies (`npm ci`), runs `npm run typecheck`, builds `dist/` (`npm run build`), validates `manifest.webmanifest` and required PWA/media assets, smoke-tests routes & HTTP `206` range streaming via `vite preview`, and uploads `tratube-dist` as a downloadable artifact.
- **`.github/workflows/release.yml`** (`Release Package`) — Runs on `v*` tag pushes or manual dispatch to produce a downloadable `tratube-web-<ref>.zip` package with SHA-256 checksum and automatically publish it to GitHub Releases for version tags.

Optional GitHub repository variables/secrets: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_YOUTUBE_API_KEY`.
