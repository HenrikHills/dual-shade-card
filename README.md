# Disclaimer - Entirely vibecoded
# Dual Shade Card

A Home Assistant dashboard card for **top-down / bottom-up (plissé / honeycomb) shades** that show up as **two cover entities**: one for the top rail and one for the bottom rail.

![Dual Shade Card](docs/screenshot.png)

It draws the window with both rails, lets you drag either rail, and has open / stop / close buttons. The look follows your theme, including dark mode. Two cards are included:

| Card | Use |
| --- | --- |
| `custom:dual-shade-card` | Full card with draggable rails and buttons |
| `custom:dual-shade-tile` | Compact tile that matches the native tile card, with an optional open/stop/close row |

## Installation

### HACS (custom repository)

1. In Home Assistant open **HACS**.
2. Open the three-dot menu and choose **Custom repositories**.
3. Add `https://github.com/HenrikHills/dual-shade-card` with type **Dashboard**.
4. Find **Dual Shade Card** in HACS and click **Download**.
5. Hard-refresh the browser (Ctrl+Shift+R). HACS normally adds the resource for you. If the card isn't found, add `/hacsfiles/dual-shade-card/dual-shade-card.js` as a **JavaScript module** under *Settings → Dashboards → ⋮ → Resources*.

### Manual

Copy `dual-shade-card.js` to `config/www/`, then add `/local/dual-shade-card.js` as a **JavaScript module** under *Settings → Dashboards → ⋮ → Resources*.

## How the positions work

- **Bottom cover:** 100 % = bottom rail all the way up (window open at the bottom), 0 % = closed.
- **Top cover:** 0 % = top rail all the way up (nothing open from the top), 100 % = rail all the way down (window open from the top).
- The rails can't cross, so the opening from the top plus the opening from the bottom is at most 100 %.
- **Open** stacks the fabric at the top (top 0 %, bottom 100 %). **Close** sets both covers to 0 %.
- When a rail has to get out of the way of the other, the card first runs the move that widens the gap, waits for the motor to stop, then runs the other move. This keeps the rails from colliding.

If your top cover works the opposite way, turn on **Reverse top cover position** (`invert_top: true`).

## Configuration

Everything can be set in the visual editor or in YAML.

### `custom:dual-shade-card`

```yaml
type: custom:dual-shade-card
entity_top: cover.living_room_shade_top
entity_bottom: cover.living_room_shade_bottom
name: Living room shade
```

| Option | Default | Description |
| --- | --- | --- |
| `entity_top` | required | Cover that moves the top rail |
| `entity_bottom` | required | Cover that moves the bottom rail |
| `name` | translated "Shade" | Card title |
| `hide_name` | `false` | Hide the title row |
| `invert_top` | `false` | Reverse the position of the top cover |
| `show_top_controls` | `false` | Extra open/stop/close row for the top rail only. Its open/close arrows are the opposite of the bottom row's, because the top rail opens by moving down |
| `tap_action` | `more-info` | Tap on the header. Standard [Home Assistant action](https://www.home-assistant.io/dashboards/actions/); `more-info` shows the bottom cover |
| `hold_action` | `none` | Hold on the header. Standard Home Assistant action |
| `language` | `auto` | `auto` follows your Home Assistant language, or set a code such as `en` or `nb` |
| `strings` | none | Override single texts, e.g. `strings: { closed: "Shut" }` |

### `custom:dual-shade-tile`

```yaml
type: custom:dual-shade-tile
entity_top: cover.living_room_shade_top
entity_bottom: cover.living_room_shade_bottom
name: Shade
show_buttons: true
buttons_control: both
```

It takes the same options as the card, except `hide_name` and `show_top_controls`, plus:

| Option | Default | Description |
| --- | --- | --- |
| `show_buttons` | `false` | Add a second row with open / stop / close |
| `buttons_control` | `both` | `both` (open clears the window), `top` (top rail only) or `bottom` (bottom rail only) |

Tap and hold on the tile default to:

- **Tap:** a popup with the full card if [browser_mod](https://github.com/thomasloven/hass-browser_mod) is installed, otherwise more-info.
- **Hold:** more-info.

Set `tap_action` / `hold_action` to change either.

## Languages

English (`en`) and Norwegian Bokmål (`nb`) are built in. With `language: auto` the card uses the language of the Home Assistant user, and falls back to English for anything missing.

**Add a language to the project:** put a JSON file in [`translations/`](translations) and open a pull request. See [CONTRIBUTING.md](CONTRIBUTING.md).

**Add a language just for yourself**, without touching the repository: add a small JavaScript module under *Dashboards → Resources* that runs **before** the card, containing

```js
window.DualShadeI18N = {
  de: {
    lang_name: "Deutsch",
    unavailable: "Nicht verfügbar", moving: "Fährt", closed: "Geschlossen", open: "Offen", partial: "Teilweise offen",
    sub: "Oben {t} % · Unten {b} %",
    btn_open: "Öffnen", btn_stop: "Stopp", btn_close: "Schließen",
    // keys you leave out fall back to English; the full list is translations/en.json
  },
};
```

To change only a few texts in one card, use `strings` in the card config instead.

## Notes

- The tile's stop button sends `stop_cover` straight to the covers. It does not cancel a two-step move that is waiting for the first rail to finish. The full card's stop button does.
- Card actions need working `cover.set_cover_position` and `cover.stop_cover` on both entities.

## Development

`dual-shade-card.js` is generated, because HACS installs only that one file. Edit `src/dual-shade-card.src.js` and `translations/*.json`, then run `python scripts/build.py`. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
