# Dual Shade Card

> **Disclaimer:** entirely vibecoded.

A Home Assistant dashboard card for **top-down / bottom-up (plissé / honeycomb) shades** that show up as **two cover entities**: one for the top rail and one for the bottom rail.

It draws the window with both rails, lets you drag either rail, and has open / stop / close buttons. It follows your theme, including dark mode.

## Cards

### `custom:dual-shade-card`

Full card with draggable rails and buttons.

![Dual Shade Card](docs/screenshot.png)

### `custom:dual-shade-tile`

Compact tile that matches the native tile card, with an optional open / stop / close row.

![Dual Shade Tile](docs/tile.png)

## Installation

### HACS (custom repository)

1. Open **HACS** in Home Assistant, then the ⋮ menu → **Custom repositories**.
2. Add `https://github.com/HenrikHills/dual-shade-card` with type **Dashboard**.
3. Find **Dual Shade Card** and click **Download**.
4. Hard-refresh the browser (Ctrl+Shift+R).

HACS normally adds the resource itself. If the card isn't found, add `/hacsfiles/dual-shade-card/dual-shade-card.js` as a **JavaScript module** under *Settings → Dashboards → ⋮ → Resources*.

### Manual

Copy `dual-shade-card.js` to `config/www/` and add `/local/dual-shade-card.js` as a **JavaScript module** under *Settings → Dashboards → ⋮ → Resources*.

## Requirements

- Two cover entities that support `set_cover_position` and `stop_cover`.
- **[browser_mod](https://github.com/thomasloven/hass-browser_mod) is needed for the tile's popup.** Tapping the tile opens the full card in a popup only when browser_mod is installed. Without it, tapping opens the normal more-info dialog. Everything else works without browser_mod.

## Quick start

Both cards can be set up in the visual editor. In YAML:

```yaml
type: custom:dual-shade-card
entity_top: cover.living_room_shade_top
entity_bottom: cover.living_room_shade_bottom
name: Living room shade
```

```yaml
type: custom:dual-shade-tile
entity_top: cover.living_room_shade_top
entity_bottom: cover.living_room_shade_bottom
name: Living room shade
show_buttons: true
```

## How positions work

| Cover | 0 % | 100 % |
| --- | --- | --- |
| Bottom | Bottom rail all the way down (closed) | Bottom rail all the way up (open) |
| Top | Top rail all the way up (nothing open from the top) | Top rail all the way down (open from the top) |

- **Open** moves the fabric to the top (top 0 %, bottom 100 %). **Close** sets both to 0 %.
- The rails can't cross: the opening from the top plus the opening from the bottom is at most 100 %.
- When one rail is in the way of the other, the card moves the other one first, waits for its motor to stop, then moves the second. This keeps the rails from colliding.
- If your top cover works the opposite way, turn on **Reverse top cover position** (`invert_top: true`).

## Options

### Both cards

| Option | Default | Description |
| --- | --- | --- |
| `entity_top` | required | Cover that moves the top rail |
| `entity_bottom` | required | Cover that moves the bottom rail |
| `name` | "Shade" | Title |
| `invert_top` | `false` | Reverse the top cover's position |
| `tap_action` | see below | Standard [Home Assistant action](https://www.home-assistant.io/dashboards/actions/) |
| `hold_action` | see below | Standard Home Assistant action |
| `language` | `auto` | `auto` follows your Home Assistant language, or set a code such as `en` or `nb` |
| `strings` | none | Override single texts, e.g. `strings: { closed: "Shut" }` |

### Card only (`custom:dual-shade-card`)

| Option | Default | Description |
| --- | --- | --- |
| `hide_name` | `false` | Hide the title row |
| `show_top_controls` | `false` | Show separate open / stop / close rows for the top rail and the bottom rail, instead of the single row that controls both. The top row's arrows are reversed, since the top rail opens by moving down |
| `show_both_controls` | `false` | With `show_top_controls`, also show a row that controls both rails (open clears the window) |

Defaults: tap = `more-info`, hold = `none`.

### Tile only (`custom:dual-shade-tile`)

| Option | Default | Description |
| --- | --- | --- |
| `show_buttons` | `false` | Add a row with open / stop / close |
| `buttons_control` | `both` | `both` (open clears the window), `top` (top rail only) or `bottom` (bottom rail only) |

Defaults: tap = popup with the full card (needs browser_mod, otherwise more-info), hold = `more-info`.

## Languages

English (`en`) and Norwegian Bokmål (`nb`) are built in. With `language: auto` the card follows your Home Assistant language and uses English for anything missing.

- **Add a language to the project:** add a JSON file to [`translations/`](translations) and open a pull request. See [CONTRIBUTING.md](CONTRIBUTING.md).
- **Add a language just for yourself:** add a small JavaScript module under *Dashboards → Resources* that loads **before** the card:

  ```js
  window.DualShadeI18N = {
    de: {
      lang_name: "Deutsch",
      closed: "Geschlossen", open: "Offen", partial: "Teilweise offen",
      // Missing keys fall back to English. All keys are in translations/en.json.
    },
  };
  ```

- **Change a few texts in one card:** use `strings` in that card's config.

## Good to know

The tile's stop button sends `stop_cover` straight to the covers. It does not cancel a two-step move that is waiting for the first rail to finish. The full card's stop button does.

## Development

`dual-shade-card.js` is generated, because HACS installs only that one file. Edit `src/dual-shade-card.src.js` and `translations/*.json`, then run `python scripts/build.py`. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
