# Tamga
Picture medicine cards for patients who cannot read the label. Static site: no server, no database, no build step.

    npx serve .          # run locally
    node --test          # core tests

Every push to `main` runs the tests and publishes the site to the `gh-pages` branch, which GitHub Pages serves at https://inomovhusan5-prog.github.io/tamga/. Any other static host works too. On a real host the QR code opens the picture card; inside a sandboxed preview it holds the text instructions instead.

- `core.js` phrasebook, validation, link codec
- `i18n.js` the page's own words in the same seven languages
- `art.js` pictograms and the card
- `app.js` pharmacist and patient screens
- `tools.js` translation review (`#review`) and comprehension test (`#study`)
- `scene.js` 3D scroll story and matching game (pharmacist page only, never sent to patients' phones)
- `three.min.js` three.js r128, MIT
- `qrcode.js` qrcode-generator 1.4.4 by Kazuhiko Arase, MIT

Before any patient uses it: have a native-speaking pharmacist approve the language on the `#review` screen, then put the approval code from their review in place of `false` for that language in `core.js`. Changing any phrase afterwards turns it back into a draft. Links carry a checksum against damage, not a signature against forgery. Cards do not check dose safety or interactions.
