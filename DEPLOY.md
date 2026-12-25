# Deploy — swappy-ops/csi-roomj

Static site, nothing to build. Push this folder to the repo; the included
workflow (`.github/workflows/pages.yml`) publishes it.

## Push (from this folder)

```bash
git init -b main
git add -A
git commit -m "PHONEDATA investigation room build"
git remote add origin https://github.com/swappy-ops/csi-roomj.git
git push -f origin main
```

`-f` replaces the starter README commit currently on main.

## Pages

- The workflow runs on every push to `main` and enables Pages itself
  (`actions/configure-pages` with `enablement: true`).
- Watch it in the repo's **Actions** tab. Live URL:
  <https://swappy-ops.github.io/csi-roomj/>
- If the deploy fails because Pages can't be enabled: **Settings → Pages →
  Build and deployment → Source: "GitHub Actions"**, then re-run the job.
- Private repos need a paid plan for Pages. If Pages 404s after a green
  run, make the repo public: **Settings → General → Danger Zone → Change
  repository visibility**.

## Integrity

The four byte-level artefacts (three PDFs, one ZIP) carry their SHA-256 in
`manifest.json` and are re-verified in the browser at load time by
`assets/binserve.js` before anything is served.

This file is part of the repo; safe to delete after deploy.
