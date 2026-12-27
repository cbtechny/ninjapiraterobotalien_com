# Narrow Pages manifest. Source artwork and temporary recordings stay in Git.
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / '_site'
FILES = ['index.html', 'script.js', 'effects.js', 'style.css', 'favicon.ico', 'sitemap.xml', 'robots.txt', 'assets/images/about/npra-studio-workshop.webp', 'assets/images/batata-spud-royale-logo.webp', 'assets/images/devlog/building-the-island.webp', 'assets/images/devlog/horizontal_2_junglevines.webp', 'assets/images/gallery/potatoes-characters.png', 'assets/images/gallery/sackjack-island-title.png', 'assets/images/home/ace-roster-v2.webp', 'assets/images/home/batata-hero-v2.webp', 'assets/images/home/horizontal_3_party.webp', 'assets/images/home/ninja_panel.webp', 'assets/images/home/pampa-roster-v2.webp', 'assets/images/placeholders/devlog-feature-placeholder.png', 'assets/images/social/facebook.webp', 'assets/images/social/instagram.webp', 'assets/images/social/threads.webp']
FILES += ['assets/videos/home/disco-ninja-21-attack-sfx.mp4', 'assets/videos/home/disco-ninja.webp',
          'assets/videos/home/spud-royale-demo-trailer.webp']
FILES += ['links/index.html', 'links/links.css', 'assets/images/links/BarlowCondensed-ExtraBold.ttf', 'assets/images/links/Barlow-OFL.txt']
FILES += [p.relative_to(ROOT).as_posix() for p in (ROOT / 'assets/images/links').iterdir() if p.suffix in {'.png', '.webp', '.svg'}]
FILES += ['assets/images/home/ace-and-king.webp']
FILES += ['assets/images/home/bout-coin.webp',
          'assets/images/home/bout-attack.webp', 'assets/images/home/bout-defend.webp',
          'assets/images/home/bout-heal.webp']
FILES += ['island.css']
FILES += ['assets/images/island/' + name + '.webp' for name in (
    'ace', 'pampa', 'disco_fry', 'yamanda', 'yamantha', 'ninja', 'king_potato', 'tater_swiss',
    'champion', 'dealer', 'cup', 'store', 'beach', 'result', 'attack', 'before', 'after')]
DIRS = ['partials', 'studio', 'sackjack-island', 'devlogs', 'about', 'devlog']

def stage():
    # No recursive deletion: each verification run must use a fresh output directory.
    if DEST.exists():
        raise SystemExit('_site already exists; move it aside before staging again.')
    DEST.mkdir()
    for name in FILES:
        target = DEST / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / name, target)
    for name in DIRS:
        source = ROOT / name
        for item in source.rglob('*'):
            # Public pages/partials and the existing generated bundle only.
            if item.is_file() and (item.suffix == '.html' or name == 'play/sackjack/build'):
                target = DEST / item.relative_to(ROOT)
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(item, target)
    print(f'Staged {sum(p.is_file() for p in DEST.rglob("*"))} files')

if __name__ == '__main__':
    stage()
