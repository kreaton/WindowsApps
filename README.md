# Windows Apps

An overview page of Per Hejndorf's free Windows programs.

**Live page:** https://kreaton.github.io/WindowsApps/

- `index.html` lists every program alphabetically, with its icon, a description, an Install link to its latest GitHub release and a link to its repository. Programs still in pre-release get an **Alfa** or **Beta** badge and a warning, and their Install link opens the releases page, because GitHub's "latest release" link skips pre-releases.
- The page explains how to get past the browser and SmartScreen warnings that show up when you install a program that isn't code-signed. It also covers other blockers and how to download with PowerShell or curl. The programs' READMEs link to `#install`, `#blocked` and `#command-line`, so keep those ids.
- `images/` holds the program icons, 176 × 176 pixels. Kreaton Releases also lists programs without a card here, and takes their icon from `images/<repository name in lower case>.png`.
- `packages.json` lists the latest release of every public repository, with its download files. A program still in beta, with only pre-releases, gets its newest pre-release, marked `"prerelease": true`. [Kreaton Releases](https://github.com/kreaton/KreatonReleases) reads it to install and update the programs. `.github/workflows/packages-manifest.yml` rebuilds it with `tools/generate-packages.mjs` on every push to `main`, at 0:17, 6:17, 12:17 and 18:17 CET/CEST, and from the **Run workflow** button, and commits it each time, so its `generated` time is that of the last rebuild.

The page is plain HTML and CSS with nothing to build. GitHub Pages serves it straight from the `main` branch.
