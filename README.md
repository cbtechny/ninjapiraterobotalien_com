# Ninja Pirate Robot Alien: Spud Royale website

A static studio and game website, built in HTML, CSS and vanilla JavaScript. It introduces **Spud Royale**, a single-player card battler preparing for Android: play hands against the dealer, earn Coins, and use them in battles against potato rivals.

- **Live site:** [ninjapiraterobotalien.com](https://ninjapiraterobotalien.com/)
- **Launch updates:** [Spud Royale email signup](https://npragames.kit.com/b0c184c128)
- **Technical focus:** accessibility fallbacks, asset/link checks, a narrow publication manifest and a GitHub Pages workflow.

## How the website is built

- `index.html`, `style.css`, `script.js`: content, responsive presentation and progressive enhancement.
- `partials/`: shared navigation/footer fragments with static page fallbacks.
- [scripts/stage-site.py](scripts/stage-site.py): copy the intended public files into `_site`; keep development-only assets and notes outside the deployment artifact.
- [scripts/check-site.py](scripts/check-site.py): check staged references, fragments, encoding and publication exclusions.
- [GitHub Pages workflow](.github/workflows/deploy.yml): stage and validate before publishing from `main`.

## Run locally

From the repository root, with Python 3 installed:

```sh
python3 scripts/stage-site.py
python3 scripts/check-site.py _site
python3 -m http.server 8897 --directory _site
```

Open [127.0.0.1:8897](http://127.0.0.1:8897). On Windows use `python` in place of `python3` if that is the installed command. Move an existing `_site` output aside before staging again. Root-relative routes are intentional.

## Verification and deployment

GitHub Pages deploys on a push to `main` or a manual workflow dispatch. The production workflow publishes only the staged output, not the entire working tree.

Existing browser verification scripts (`scripts/verify-batata-site.cjs` and `scripts/verify-repair.cjs`) document earlier checks; some selectors need updating for the current homepage. Do not treat historical check results as a current browser pass. Set `SITE_URL` to the local preview URL when running a compatible browser check.

Public studio contact: info@ninjapiraterobotalien.com. The current signup link points to Kit; the website itself does not collect email addresses. Earlier itch builds are historical, not the upcoming Android release.

This repository contains studio-branded artwork and game marketing assets. Public visibility does not grant a general redistribution license.

See also: [handoff](BATATA_SITE_HANDOFF.md), [historical repair evidence](docs/currdev-repair-verification.md).
