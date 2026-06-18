# The Staff Journal Marketing Site

Standalone informational website for The Staff Journal, built with:

- Vite
- React + TypeScript
- Tailwind CSS
- Framer Motion

## Run locally

1. Install dependencies:
   - `npm install`
2. Start dev server:
   - `npm run dev`

## Optional configuration

Set the app handoff URL used by CTA buttons and `/app` route:

- `VITE_APP_URL=https://online.thestaffjournal.app`
- `VITE_BLOG_URL=/blog`
- `VITE_DONATE_URL=https://donate.example.org/campaign/the-staff-journal`
- `VITE_PLAY_STORE_URL=https://play.google.com/store/apps/details?id=com.thestaffjournal.app`
- `VITE_APP_STORE_URL=https://apps.apple.com/us/search?term=the%20staff%20journal`

If omitted, defaults are configured in `src/App.tsx`.

## Blog Reverse Proxy (Vercel)

This project includes `vercel.json` rules so public blog traffic resolves through:

- `https://thestaffjournal.app/blog`

Backed by the origin blog host:

- `https://online.thestaffjournal.app/blog`

Admin/auth paths remain origin-hosted and are not served from the marketing domain.

Admin URL:

- `https://online.thestaffjournal.app/admin`

Auth URL:

- `https://online.thestaffjournal.app/auth`
