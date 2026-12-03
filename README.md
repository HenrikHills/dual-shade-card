# Dual Shade Card

A Home Assistant Lovelace card for **top-down / bottom-up (plissé / honeycomb) shades** that show up as **two cover entities**: one motor for the top rail, one for the bottom rail.

It draws the window with both rails, lets you drag either rail, and gives you open / stop / close buttons. It looks like the native cover dialog. It comes with two cards:

| Card | Use |
| --- | --- |
| `custom:dual-shade-card` | Full card with draggable rails and buttons |
| `custom:dual-shade-tile` | Compact tile that matches the native tile card, optional open/stop/close row |

## Installation (HACS custom repository)

1. In Home Assistant open **HACS**.
2. Open the three-dot menu, then **Custom repositories**.
3. Add `https://github.com/<your-user>/dual-shade-card` with category **Dashboard** (called *Lovelace* in older HACS versions).
4. Find **Dual Shade Card** in HACS, click **Download**.
5. Hard-refresh the browser (Ctrl+Shift+R). HACS normally registers the resource itself. If it doesn't, add `/hacsfiles/dual-shade-card/dual-shade-card.js` as a **JavaScript module** under *Settings → Dashboards → Resources*.

## How the position model works

- **Bottom cover:** 100 % = bottom rail all the way up (window open at the bottom), 0 % = closed.
- **Top cover:** 0 % = top rail all the way up (nothing open from the top), 100 % = rail all the way down (window open from the top).
- The rails can't cross, so top opening + bottom opening is at most 100 %.
- **Open** stacks the fabric at the top (top 0 %, bottom 100 %). **Close** sets both to 0 %.
- When one rail has to move out of the way of the other, the card runs the gap-growing move first, waits for the motor to stop, then runs the other move. This keeps the rails from colliding.

If your top cover works the opposite way, turn on **Reverse top cover position** (`invert_top: true`).

## Configuration

Everything can be set in the visual editor, or in YAML.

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
| `show_top_controls` | `false` | Extra open/stop/close row for the top rail only (its open/close is the opposite of the bottom rail's) |
| `tap_action` | `more-info` (bottom cover) | Tap on the header, standard HA action |
| `hold_action` | `none` | Hold on the header, standard HA action |
| `language` | `auto` | `auto`, `en`, `nb` or any language you add |
| `strings` | – | Override single texts, e.g. `strings: { closed: "Shut" }` |

### `custom:dual-shade-tile`

```yaml
type: custom:dual-shade-tile
entity_top: cover.living_room_shade_top
entity_bottom: cover.living_room_shade_bottom
name: Shade
show_buttons: true
buttons_control: both
```

Takes the same options as the card (except `hide_name` and `show_top_controls`), plus:

| Option | Default | Description |
| --- | --- | --- |
| `show_buttons` | `false` | Add a second row with open / stop / close |
| `buttons_control` | `both` | `both` (open clears the window), `top` (top rail only), `bottom` (bottom rail only) |

By default, tapping the tile opens the full card in a popup and holding opens more-info. The popup needs [browser_mod](https://github.com/thomasloven/hass-browser_mod). Without it, set your own `tap_action`, for example:

```yaml
tap_action:
  action: more-info
  entity: cover.living_room_shade_bottom
```

## Adding a language

English (`en`) and Norwegian Bokmål (`nb`) are built in. To add another, register it before or after the card loads, from any other dashboard resource:

```js
window.DualShadeI18N.de = {
  lang_name: "Deutsch",
  unavailable: "Nicht verfügbar", moving: "Fährt", closed: "Geschlossen", open: "Offen", partial: "Teilweise offen",
  sub: "Oben {t} % · Unten {b} %",
  btn_open: "Öffnen", btn_stop: "Stopp", btn_close: "Schließen",
  // ...copy the remaining keys from the `en` table in dual-shade-card.js
};
```

Missing keys fall back to English. With `language: auto` the card follows the Home Assistant user's language. Pull requests with new languages are welcome: add a block to the `I18N` object in `dual-shade-card.js`.

## Notes

- The tile's stop button sends `stop_cover` straight to the covers. It does not cancel a two-step move already waiting for the first rail to finish. The full card's stop button does.
- The colours follow your theme, so dark mode works.

## License

MIT
