# Tourism domain preview

Preview only. Sample data. This folder deploys two Workers that share one preview D1 database. It never binds `walton-hub` and must never be deployed as `business-preview` or `tourism-preview`.

- `tourism-domain-preview` acts as waltontourism.org.
- `leaders-domain-preview` acts as waltonleaders.org, with tourism path redirects turned on.

From the repo root:

```bash
npx wrangler d1 migrations apply tourism-domain-preview --remote --config preview-domain/wrangler.tourism.toml
npx wrangler d1 execute tourism-domain-preview --remote --config preview-domain/wrangler.tourism.toml --file preview-domain/reset.sql
npx wrangler d1 execute tourism-domain-preview --remote --config preview-domain/wrangler.tourism.toml --file preview-domain/seed.sql
npx wrangler deploy --config preview-domain/wrangler.tourism.toml
npx wrangler deploy --config preview-domain/wrangler.leaders.toml
npx wrangler secret put STAFF_PREVIEW_PASSWORD --config preview-domain/wrangler.tourism.toml
npx wrangler secret put STAFF_PREVIEW_PASSWORD --config preview-domain/wrangler.leaders.toml
```

If the workers.dev hostnames change, update `TOURISM_HOST` and `BUSINESS_HOST` in both wrangler files and deploy again.

Open the tourism preview, enter the preview password, and pick Tourism only member, Multi-network member, or Admin view. Use Switch view to change. The leaders preview is for redirects and for signing in to Business or Builders after using the switcher.
