# Spud Royale Android launch preview

## Preview locally

Use the attached `codex/spud-royale-android-preview` worktree, based on production `main` at `c14b522`. From its root, stage into a fresh `_site` directory. If one exists, move it aside before restaging.

```powershell
python scripts/stage-site.py
python scripts/check-site.py _site
python -m http.server 8897 --bind 127.0.0.1 --directory _site
```

Open [Home](http://127.0.0.1:8897/) or [Links](http://127.0.0.1:8897/links/). The staged preview uses root-relative paths. With Playwright on Node’s module path and Microsoft Edge installed, run these from a second terminal in the same worktree.

```powershell
$env:SITE_URL = 'http://127.0.0.1:8897'
node scripts/verify-batata-site.cjs
node scripts/verify-repair.cjs
git diff --check
```

## Switch the launch action

In `index.html`, locate the hero link with `id="primary-game-action"`. Change its link text and `href` together.

| When | Link text | Destination |
| --- | --- | --- |
| This preview | Watch Gameplay | `#gameplay-video` |
| An approved public signup works with a signed-out visitor | Get the Android launch email | The verified public signup URL |
| The Google Play listing is public and accessible to the intended audience | Get it on Google Play | The public listing URL |

Keep a secondary in-page gameplay link when the main action leaves the site. Keep `/links/` pointing to the homepage. Update the browser assertions for the selected action and run the staged checks again.

## Current gameplay capture

The approved silent 13-second Ace vs. Ninja clip at `assets/videos/home/spud-royale-gameplay.mp4` and its matching WebP poster are wired into Watch Gameplay. Gameplay was captured against game `dev` at `d8f687f`. The game is shown without cropping. The clip is click-to-play; the still and written example remain available without JavaScript or after a playback error.

The previous Ace and Pampa video and poster pairs remain in source history but are omitted from Pages staging. After deployment, confirm that all four direct old media URLs return 404. Check that the new clip, homepage jump and the first link on /links/ work on a phone.

## Press kit

The public studio address is `info@ninjapiraterobotalien.com`, as shown on the live About and Links pages. The Drive Press Kit folder contains draft copy. A public kit still needs an approved page or download, current cleared logos and gameplay screenshots, and approved fact-sheet copy, credits, and press contact. Once those are available, add **Press Kit** to About and to the shared and static footer navigation.

## Game wording

Checked against local Batata `dev` at `d8f687f` and the current checkout’s bout rules. `gameplay/scripts/batata_rules.gd` covers the 21 reward and Coin actions. `data/game_session.gd` grants Gold and spends it on fighter unlocks, while `gameplay/scripts/scene_manager.gd` awards it for completed player tournament match results. `tournament/tournament_state.gd` tracks tournament Hearts separately from bout HP.
