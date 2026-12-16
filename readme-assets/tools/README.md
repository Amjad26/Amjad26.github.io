# tools

`gen_assets.py` writes every SVG in `readme-assets/` (hero, wordmark, buttons, divider,
featured labs card, lab cards, stats strip, research icons, project illustrations,
toolkit and honours icons).

    pip install fonttools
    python3 readme-assets/tools/gen_assets.py

The wordmark is drawn from Inter Display Black and saved as plain paths, so it looks
the same on every device. All art is original; the animations are SVG SMIL, which
GitHub shows in the browser.
