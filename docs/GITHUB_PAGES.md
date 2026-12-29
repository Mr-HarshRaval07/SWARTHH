# Putting SWARTHH on GitHub Pages

**Status: prepared, not deployed.** Nothing here runs by itself.

## What is ready

- All addresses in the site are relative. A browser test runs it under `/SWARTHH/`, checks that every file loads from inside that folder, and opens it again with the server switched off.
- `.github/workflows/pages.yml` tests the rules and publishes `site/`. It starts only when someone presses the button.
- There is no build step, and no secrets are needed.

## Read this first

- **Anyone can open the site.** Each visitor still has only their own data, in their own browser.
- **All project sites of one GitHub account share one browser address**, `mr-harshraval07.github.io`. Scripts on another project page of the same account can read SWARTHH's stored data. Publish only pages you trust there, or use a separate address (a custom domain costs money; Cloudflare Pages has a free one per project).
- Data doesn't move by itself from `localhost:4173` to the new address. Save a backup there and restore it on the new one.

## Steps, when you decide to

1. Bring the finished branch into `main`.
2. On GitHub: Settings, Pages, Source: **GitHub Actions**.
3. Actions, "Deploy to GitHub Pages", **Run workflow**.
4. Open the address it shows, then switch off the internet and reload to check offline use.

To take it down: Settings, Pages, Unpublish site.

GitHub Pages is free for public repositories. It allows a 1 GB site and about 100 GB of traffic a month ([limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)).
