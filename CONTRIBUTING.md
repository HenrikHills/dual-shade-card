# Contributing

## Adding a language

All texts live in `translations/`, one JSON file per language, named by its language code (`en.json`, `nb.json`, `de.json`, `fr.json`, `pt-br.json`, ...).

1. Copy `translations/en.json` to `translations/<code>.json`.
2. Translate the values. Keep the keys, and keep placeholders such as `{t}` and `{b}` exactly as they are.
3. Set `lang_name` to the name of the language in that language (shown in the editor's language dropdown).
4. Run `python scripts/build.py`. This checks the file and regenerates `dual-shade-card.js`, which is the single file HACS installs.
5. Commit both your JSON file and the regenerated `dual-shade-card.js`, then open a pull request.

Missing keys fall back to English, so a partial translation still works. The build tells you which keys are missing.

Without Python, just add the JSON file in a pull request and say so in the description.

## Code changes

Edit `src/dual-shade-card.src.js`, never `dual-shade-card.js` directly, then run `python scripts/build.py`. CI fails if the generated file is out of date.
