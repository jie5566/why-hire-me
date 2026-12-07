# Why hire me? — Jie Chen's portfolio

A single-page portfolio: plain HTML, CSS and JavaScript, no build step. All images are in `assets/`.

## Deploy (Cloudflare Workers, static assets)
1. In Cloudflare: Workers & Pages → Create → Import a repository → pick `why-hire-me`.
2. Leave the build command empty. Cloudflare reads `wrangler.jsonc` and serves the folder as a static site.
3. Add a custom domain (e.g. `new.jiechen.design`) under the worker's Settings → Domains & Routes.

Every push to `main` deploys automatically.

## Case studies
Each case opens in an in-page reader (`/#coop`) and also has its own real page (`/work/coop/`) that search engines can index.

## Search (SEO)
After editing a case study in `index.html`, or when the site moves to another domain, run:

```
node scripts/build-pages.mjs
```

It rebuilds `work/<case>/index.html`, `sitemap.xml`, `robots.txt` and the SEO block at the top of `index.html` (title, description, share image, structured data). The domain is set once at the top of the script (`SITE`).
