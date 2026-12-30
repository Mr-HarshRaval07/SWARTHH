# SWARTHH on GitHub Pages

**Status: live since 30 December 2026** at <https://mr-harshraval07.github.io/SWARTHH/>. The site changes only when someone runs the workflow, not on every push.

## How it works

- All addresses in the site are relative. A browser test runs it under `/SWARTHH/`, checks that every file loads from inside that folder, and opens it again with the server switched off.
- `.github/workflows/pages.yml` tests the rules and publishes `site/`. It starts only when someone presses the button.
- There is no build step, and no secrets are needed.

## Read this first

- **Anyone can open the site.** Each visitor still has only their own data, in their own browser.
- **All project sites of one GitHub account share one browser address**, `mr-harshraval07.github.io`. Scripts on another project page of the same account can read SWARTHH's stored data. Publish only pages you trust there, or use a separate address (a custom domain costs money; Cloudflare Pages has a free one per project).
- Data doesn't move by itself from `localhost:4173` to the new address. Save a backup there and restore it on the new one.

## Publishing a new version

1. Bring the finished work into `main`.
2. Actions, "Deploy to GitHub Pages", **Run workflow**.
3. Open the address, then switch off the internet and reload to check offline use.

A copy of the project also needs this once: Settings, Pages, Source: **GitHub Actions**.

To take it down: Settings, Pages, Unpublish site.

GitHub Pages is free for public repositories. It allows a 1 GB site and about 100 GB of traffic a month ([limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)).
