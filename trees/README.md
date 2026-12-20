# Trees of Old Northeast

An independent, static preview of the HONNA favorite-tree map. The two pins are
fictional examples placed to exercise the interface, not actual or approved trees.
The illustrated Old Northeast basemap and Leaflet renderer are shared with This Way.
The app entry point is deliberately outside the other site's public directory.

From the repo root, with Node 22+:

```sh
node trees/build.mjs /tmp/old-ne-trees-preview
python3 -m http.server 5174 --bind 127.0.0.1 --directory /tmp/old-ne-trees-preview
```

Open http://127.0.0.1:5174/. Use a fresh output directory for each build.

Each approved tree needs a stable ID and exact latitude/longitude. Name, species,
description and image are optional. The sample image is an illustration. For a
real photo, include publish permission, meaningful alt text and credit. Add approved
image files to the build's asset list. Do not include contributor contact information,
draft nominations, or any Fright This Way records in the public dataset.

The output is an allowlisted static bundle: no API, database, secrets, or unrelated
This Way pages. The future GitHub Actions release should use this bundle and a
separate Cloudflare Worker, not the existing This Way release script. This PR
does not deploy or change a production workflow.

With the repository's pinned Playwright dependencies and browser binaries installed,
run `node trees/smoke.mjs http://127.0.0.1:5174/` against that static server. It checks
desktop Chromium, phone-sized WebKit, and a narrow touch viewport. An optional second
argument names a directory to save browser screenshots.
