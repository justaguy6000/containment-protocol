# Containment Protocol

A first-person browser game (Three.js r128): a security guard's shift at a virus lab that turns into an open-world crime sandbox.
Open `index.html` through a local web server, or play the hosted copy.

Third-party models, textures and sounds are credited in `assets/CREDITS.txt` (Microsoft Rocketbox MIT, Poly Haven / ambientCG CC0,
Sketchfab CC-BY models by their named authors).

## Tests
Headless Chrome (software rendering), no GPU needed:
- `tests/run-logic.sh [name…]` runs the logic tests in `tests/logic/` and fails on unexpected errors.
- `tests/run-shots.sh view…` renders screenshots of views defined in `tests/shots/views.js` into `out/shots/`.

GitHub Actions (`.github/workflows/tests.yml`) runs every logic test in parallel on each push. "Run workflow" renders any list of screenshot views; the PNGs are attached to the run as artifacts.
