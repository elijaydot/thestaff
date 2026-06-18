# Blog Proxy Rollout Checklist (Vercel)

## Scope

- Public blog canonical path: `https://thestaffjournal.app/blog`
- Blog origin host: `https://online.thestaffjournal.app/blog`
- Admin origin URL: `https://online.thestaffjournal.app/admin`
- Auth origin URL: `https://online.thestaffjournal.app/auth`

## Pre-Deploy

1. Confirm `vercel.json` contains redirects for admin/auth isolation.
2. Confirm `vercel.json` contains rewrites for `/blog` and `/blog/:path*`.
3. Confirm marketing links use `/blog` (or `VITE_BLOG_URL=/blog`).
4. Confirm no local duplicate blog route rendering exists in the marketing app.

## Preview QA

1. Open `/blog` and verify content loads from origin through proxy.
2. Open a known post URL under `/blog/...` and verify no host switch.
3. Open `/blog/admin` and verify redirect to `https://online.thestaffjournal.app/admin`.
4. Open `/admin` and verify redirect to `https://online.thestaffjournal.app/admin`.
5. Open `/auth/test` and verify redirect to origin auth host/path.
6. Open `/rss.xml` and `/sitemap-blog.xml` if those endpoints are used.
7. Verify no redirect loops in browser network panel.

## SEO QA

1. Verify blog page canonical URL points to `https://thestaffjournal.app/blog/...`.
2. Verify `og:url` points to `https://thestaffjournal.app/blog/...`.
3. Verify sitemap entries use canonical host URLs.
4. Verify origin-host public post URLs are not competing for indexation.

## Post-Deploy Monitoring

1. Monitor `/blog` 4xx and 5xx rates.
2. Monitor `/blog` latency and origin response health.
3. Verify newly published posts appear within expected freshness window.
4. Spot-check top 10 post URLs and category pages.

## Rollback

1. Disable blog rewrites in `vercel.json`.
2. Temporarily point marketing Blog CTAs to origin host directly.
3. Re-deploy and verify `/blog` no longer proxies.
