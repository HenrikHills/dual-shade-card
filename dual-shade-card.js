/* GENERATED FILE - edit src/dual-shade-card.src.js and translations/*.json, then run: python scripts/build.py */
/*
 * Dual Shade Card for Home Assistant
 * Cards: custom:dual-shade-card, custom:dual-shade-tile
 * Controls a top-down/bottom-up (plissé / honeycomb) shade that is exposed
 * as two cover entities.
 */
const MOVING = ["opening", "closing"];

// Translations live in translations/<code>.json and are inlined by scripts/build.py.
const I18N = {
  "en": {
    "lang_name": "English",
    "unavailable": "Unavailable",
    "moving": "Moving",
    "closed": "Closed",
    "open": "Open",
    "partial": "Partially open",
    "sub": "Top {t} % · Bottom {b} %",
    "btn_open": "Open",
    "btn_stop": "Stop",
    "btn_close": "Close",
    "lbl_top": "Top rail",
    "lbl_bottom": "Bottom rail",
    "lbl_both": "Both rails",
    "default_name": "Shade",
    "e_name": "Name",
    "e_entity_top": "Top cover (rail that moves down from the top)",
    "e_entity_bottom": "Bottom cover (rail that moves up from the bottom)",
    "e_invert_top": "Reverse top cover position",
    "e_help_invert_top": "Off: 100% on the top cover means the top rail is all the way down (open from the top). Turn on if your top cover works the opposite way.",
    "e_show_top_controls": "Show separate top rail controls",
    "e_show_both_controls": "Show a row that controls both rails (with separate rail controls)",
    "e_hide_name": "Hide card title",
    "e_show_buttons": "Show open/close buttons",
    "e_buttons_control": "Buttons control",
    "e_opt_both": "Both rails (open clears the window)",
    "e_opt_top": "Top rail only",
    "e_opt_bottom": "Bottom rail only",
    "e_tap_action": "Tap action",
    "e_hold_action": "Hold action",
    "e_language": "Language"
  },
  "nb": {
    "lang_name": "Norsk bokmål",
    "unavailable": "Utilgjengelig",
    "moving": "Beveger seg",
    "closed": "Lukket",
    "open": "Åpen",
    "partial": "Delvis åpen",
    "sub": "Øverst {t} % · Nederst {b} %",
    "btn_open": "Åpne",
    "btn_stop": "Stopp",
    "btn_close": "Lukk",
    "lbl_top": "Topp-skinne",
    "lbl_bottom": "Bunn-skinne",
    "lbl_both": "Begge skinner",
    "default_name": "Plisse",
    "e_name": "Navn",
    "e_entity_top": "Topp-cover (skinnen som går ned fra toppen)",
    "e_entity_bottom": "Bunn-cover (skinnen som går opp fra bunnen)",
    "e_invert_top": "Snu toppposisjon",
    "e_help_invert_top": "Av: 100 % på topp-cover betyr at toppskinnen er helt nede (åpent fra toppen). Slå på hvis topp-coveret fungerer motsatt.",
    "e_show_top_controls": "Vis egne kontroller for toppskinnen",
    "e_show_both_controls": "Vis rad som styrer begge skinner (sammen med egne skinnekontroller)",
    "e_hide_name": "Skjul korttittel",
    "e_show_buttons": "Vis åpne/lukk-knapper",
    "e_buttons_control": "Knappene styrer",
    "e_opt_both": "Begge skinner (åpne frigjør vinduet)",
    "e_opt_top": "Kun toppskinnen",
    "e_opt_bottom": "Kun bunnskinnen",
    "e_tap_action": "Trykk-handling",
    "e_hold_action": "Hold-handling",
    "e_language": "Språk"
  }
};
// Optional runtime additions from another dashboard resource (no rebuild needed):
//   set window.DualShadeI18N = { de: { ...keys... } } before this file loads.
Object.keys(window.DualShadeI18N || {}).forEach((k) => { I18N[k] = Object.assign({}, I18N[k], window.DualShadeI18N[k]); });
window.DualShadeI18N = I18N;

function tr(hass, cfg, key, vars) {
  let lang = "en";
  if (cfg && cfg.language && cfg.language !== "auto") lang = cfg.language;
  else if (hass) lang = (hass.locale && hass.locale.language) || hass.language || "en";
  lang = String(lang).toLowerCase();
  const base = lang.split("-")[0];
  const table = I18N[lang] || I18N[base] || (["no", "nn"].includes(base) ? I18N.nb : null) || I18N.en;
  let s = (cfg && cfg.strings && cfg.strings[key]) || table[key] || I18N.en[key] || key;
  if (vars) Object.keys(vars).forEach((k) => { s = s.split("{" + k + "}").join(vars[k]); });
  return s;
}

function flipTop(c, v) {
  return (c && c.invert_top && v !== null) ? 100 - v : v;
}

function describeShade(p, hass, cfg) {
  const t = Math.round(p.t), b = Math.round(p.b);
  const open = Math.min(100, t + b);
  let label = "";
  if (p.unavailable) label = tr(hass, cfg, "unavailable");
  else if (p.moving) label = tr(hass, cfg, "moving");
  else if (open <= 0) label = tr(hass, cfg, "closed");
  else if (open >= 100) label = tr(hass, cfg, "open");
  else label = tr(hass, cfg, "partial");
  return { label, t, b, open };
}

// Moves the two rails to (nt, nb) without letting them collide: moves that
// grow the gap run first, then we wait for the motors, then the shrinking ones.
async function shadeApply(getHass, cfg, nt, nb) {
  const pos = (id) => {
    const s = getHass().states[id];
    return (s && s.attributes && typeof s.attributes.current_position === "number") ? s.attributes.current_position : 0;
  };
  const cur = { t: Math.round(flipTop(cfg, pos(cfg.entity_top))), b: Math.round(pos(cfg.entity_bottom)) };
  nt = Math.max(0, Math.min(100, nt));
  nb = Math.max(0, Math.min(100 - nt, nb));
  const call = (e, v) => getHass().callService("cover", "set_cover_position", { entity_id: e, position: e === cfg.entity_top ? flipTop(cfg, v) : v });
  const grow = [], shrink = [];
  if (nt !== cur.t) (nt < cur.t ? grow : shrink).push([cfg.entity_top, nt]);
  if (nb !== cur.b) (nb < cur.b ? grow : shrink).push([cfg.entity_bottom, nb]);
  await Promise.all(grow.map(([e, v]) => call(e, v)));
  if (grow.length && shrink.length) {
    await new Promise((r) => setTimeout(r, 1500));
    const end = Date.now() + 120000;
    while (Date.now() < end) {
      const h = getHass();
      if (!grow.some(([e]) => { const s = h.states[e]; return s && MOVING.includes(s.state); })) break;
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  await Promise.all(shrink.map(([e, v]) => call(e, v)));
}

class DualShadeCard extends HTMLElement {
  setConfig(c) {
    if (!c.entity_top || !c.entity_bottom) throw new Error("entity_top and entity_bottom are required");
    this._c = c;
    this._built = false;
    this._pending = null;
    this._drag = null;
    this._seq = 0;
  }
  static getStubConfig(hass) {
    const covers = hass ? Object.keys(hass.states).filter((e) => e.startsWith("cover.")) : [];
    return { entity_top: covers[0] || "cover.shade_top", entity_bottom: covers[1] || covers[0] || "cover.shade_bottom" };
  }
  static getConfigElement() { return document.createElement("dual-shade-card-editor"); }
  getCardSize() { return 7; }

  set hass(h) {
    this._hass = h;
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    if (!this._built) this._build();
    this._update();
  }

  _st(id) { return this._hass.states[id]; }

  _actual() {
    const t = this._st(this._c.entity_top), b = this._st(this._c.entity_bottom);
    const n = (s) => (s && s.attributes && typeof s.attributes.current_position === "number") ? s.attributes.current_position : null;
    return {
      t: flipTop(this._c, n(t)), b: n(b),
      moving: [t, b].some((s) => s && MOVING.includes(s.state)),
      unavailable: [t, b].some((s) => !s || s.state === "unavailable"),
    };
  }

  _pos() {
    const a = this._actual();
    if (this._drag) return { ...a, t: this._drag.t, b: this._drag.b };
    const p = this._pending;
    if (p) {
      const age = Date.now() - p.start;
      const match = !a.moving && Math.abs((a.t ?? 0) - p.t) <= 2 && Math.abs((a.b ?? 0) - p.b) <= 2;
      const done = (!a.moving && age > 5000) || age > 180000;
      if (match || done) this._pending = null;
      // Show the commanded target until the motors report movement, then follow the real positions.
      else if (!(a.moving && age > 2500)) return { ...a, t: p.t, b: p.b };
    }
    return { ...a, t: a.t ?? 0, b: a.b ?? 0 };
  }

  _build() {
    this._built = true;
    const c = this._c;
    this.shadowRoot.innerHTML = `
      <style>
        :host{display:block}
        ha-card{padding:16px}
        ha-card.emb{background:none;box-shadow:none;border:none;padding:0}
        .emb .state{margin-top:0}
        .name{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:500;color:var(--primary-text-color)}
        .name ha-icon{--mdc-icon-size:20px;color:var(--secondary-text-color)}
        .state{font-size:20px;font-weight:500;text-align:center;margin-top:12px;color:var(--primary-text-color)}
        .sub{font-size:13px;text-align:center;color:var(--secondary-text-color);margin-top:2px}
        .stage{display:flex;justify-content:center;margin:16px 0}
        .frame{position:relative;width:min(230px,100%);padding:16px;box-sizing:border-box;background:var(--secondary-background-color);border-radius:28px}
        .win{position:relative;height:240px;border-radius:14px;overflow:hidden;background:linear-gradient(180deg,#e3f1fc,#9ccbf0)}
        .fab{position:absolute;left:0;right:0;background:color-mix(in srgb,var(--primary-text-color,#000) 12%,var(--card-background-color,#fff));border-top:3px solid color-mix(in srgb,var(--primary-text-color,#000) 25%,var(--card-background-color,#fff));border-bottom:3px solid color-mix(in srgb,var(--primary-text-color,#000) 25%,var(--card-background-color,#fff));box-sizing:border-box}
        .rails{position:absolute;inset:16px;pointer-events:none}
        .h{position:absolute;left:50%;width:72px;height:12px;margin-left:-36px;transform:translateY(-50%);border-radius:6px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.35);cursor:ns-resize;pointer-events:auto;touch-action:none}
        .row{display:flex;gap:12px;justify-content:center;margin-bottom:12px}
        .btn{width:104px;height:64px;border:none;border-radius:16px;background:var(--secondary-background-color);color:var(--primary-text-color);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:inherit;font-size:12px}
        .btn:active{transform:scale(.97)}
        .cap{font-size:12px;color:var(--secondary-text-color);text-align:center;margin:6px 0}
        .btn.sm{width:88px;height:44px;flex-direction:row;gap:6px}
        .fab,.h{transition:top .6s linear,height .6s linear}
        ha-card.dark .win{background:linear-gradient(180deg,#3a5675,#243a52)}
        .drag .fab,.drag .h{transition:none}
        .hdr{cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation}
      </style>
      <ha-card class="${c.embedded ? "emb" : ""}">
        <div class="hdr">
          ${(c.embedded || c.hide_name) ? "" : `<div class="name"><ha-icon icon="mdi:blinds-horizontal"></ha-icon>${c.name || tr(this._hass, c, "default_name")}</div>`}
          <div class="state"></div>
          <div class="sub"></div>
        </div>
        ${c.show_top_controls ? `<div class="cap">${tr(this._hass, c, "lbl_top")}</div>
        <div class="row">
          <button class="btn sm" data-a="top-open"><ha-icon icon="mdi:arrow-down"></ha-icon>${tr(this._hass, c, "btn_open")}</button>
          <button class="btn sm" data-a="top-stop"><ha-icon icon="mdi:stop"></ha-icon>${tr(this._hass, c, "btn_stop")}</button>
          <button class="btn sm" data-a="top-close"><ha-icon icon="mdi:arrow-up"></ha-icon>${tr(this._hass, c, "btn_close")}</button>
        </div>` : ""}
        <div class="stage"><div class="frame">
          <div class="win"><div class="fab"></div></div>
          <div class="rails"><div class="h ht"></div><div class="h hb"></div></div>
        </div></div>
        ${c.show_top_controls ? `<div class="cap">${tr(this._hass, c, "lbl_bottom")}</div>
        <div class="row">
          <button class="btn sm" data-a="bot-open"><ha-icon icon="mdi:arrow-up"></ha-icon>${tr(this._hass, c, "btn_open")}</button>
          <button class="btn sm" data-a="bot-stop"><ha-icon icon="mdi:stop"></ha-icon>${tr(this._hass, c, "btn_stop")}</button>
          <button class="btn sm" data-a="bot-close"><ha-icon icon="mdi:arrow-down"></ha-icon>${tr(this._hass, c, "btn_close")}</button>
        </div>` : ""}
        ${(!c.show_top_controls || c.show_both_controls) ? `${c.show_top_controls ? `<div class="cap">${tr(this._hass, c, "lbl_both")}</div>` : ""}
        <div class="row">
          <button class="btn" data-a="open"><ha-icon icon="mdi:arrow-up"></ha-icon>${tr(this._hass, c, "btn_open")}</button>
          <button class="btn" data-a="stop"><ha-icon icon="mdi:stop"></ha-icon>${tr(this._hass, c, "btn_stop")}</button>
          <button class="btn" data-a="close"><ha-icon icon="mdi:arrow-down"></ha-icon>${tr(this._hass, c, "btn_close")}</button>
        </div>` : ""}
      </ha-card>`;
    const q = (s) => this.shadowRoot.querySelector(s);
    this._win = q(".win"); this._fab = q(".fab"); this._ht = q(".ht"); this._hb = q(".hb");
    this._state = q(".state"); this._sub = q(".sub");
    this._ht.addEventListener("pointerdown", (e) => this._startDrag("t", e));
    this._hb.addEventListener("pointerdown", (e) => this._startDrag("b", e));
    this.shadowRoot.querySelectorAll(".btn").forEach((el) => el.addEventListener("click", () => {
      const a = el.dataset.a;
      if (a === "open") this._apply(0, 100);
      else if (a === "close") this._apply(0, 0);
      else if (a === "top-open") { const b = Math.round(this._pos().b); this._apply(100 - b, b); }
      else if (a === "top-close") this._apply(0, Math.round(this._pos().b));
      else if (a === "top-stop") this._stopTop();
      else if (a === "bot-open") { const t = Math.round(this._pos().t); this._apply(t, 100 - t); }
      else if (a === "bot-close") this._apply(Math.round(this._pos().t), 0);
      else if (a === "bot-stop") this._stopBottom();
      else this._stop();
    }));
    this._bindActions(q(".hdr"));
  }

  _bindActions(el) {
    let timer = null, held = false;
    const fire = (action) => {
      const c = this._c;
      const config = {
        entity: c.entity || c.entity_bottom,
        tap_action: c.tap_action || { action: "more-info" },
        hold_action: c.hold_action || { action: "none" },
        double_tap_action: c.double_tap_action || { action: "none" },
      };
      this.dispatchEvent(new CustomEvent("hass-action", { bubbles: true, composed: true, detail: { config, action } }));
    };
    el.addEventListener("pointerdown", () => {
      held = false;
      clearTimeout(timer);
      timer = setTimeout(() => { held = true; fire("hold"); }, 500);
    });
    const cancel = () => clearTimeout(timer);
    el.addEventListener("pointerleave", cancel);
    el.addEventListener("pointercancel", cancel);
    el.addEventListener("pointerup", () => {
      clearTimeout(timer);
      if (!held) fire("tap");
    });
    el.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  _update() {
    if (!this._built) return;
    this.shadowRoot.querySelector("ha-card").classList.toggle("dark", !!(this._hass.themes && this._hass.themes.darkMode));
    const p = this._pos();
    const t = Math.round(p.t), b = Math.round(p.b);
    // Draw with the rails never crossing, even if the reported positions overlap
    // (e.g. a wrong invert_top setting).
    const bd = Math.min(b, 100 - t);
    this._fab.style.top = t + "%";
    this._fab.style.height = Math.max(0, 100 - t - bd) + "%";
    this._ht.style.top = t + "%";
    this._hb.style.top = (100 - bd) + "%";
    const d = describeShade(p, this._hass, this._c);
    this._state.textContent = d.label;
    this._sub.textContent = tr(this._hass, this._c, "sub", { t, b });
  }

  _startDrag(which, e) {
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const a = this._pos();
    this._drag = { t: Math.round(a.t), b: Math.round(a.b) };
    this.shadowRoot.querySelector("ha-card").classList.add("drag");
    const mv = (ev) => {
      const r = this._win.getBoundingClientRect();
      const y = Math.min(100, Math.max(0, (ev.clientY - r.top) / r.height * 100));
      const d = this._drag;
      if (!d) return;
      if (which === "t") d.t = Math.round(Math.min(y, 100 - d.b));
      else d.b = Math.round(Math.min(100 - y, 100 - d.t));
      this._update();
    };
    const up = () => {
      el.removeEventListener("pointermove", mv);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      this.shadowRoot.querySelector("ha-card").classList.remove("drag");
      const d = this._drag;
      this._drag = null;
      if (!d) return;
      this._pending = { t: d.t, b: d.b, start: Date.now() };
      this._call(which === "t" ? this._c.entity_top : this._c.entity_bottom, which === "t" ? d.t : d.b);
      this._update();
    };
    el.addEventListener("pointermove", mv);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  }

  _call(entity, position) {
    if (entity === this._c.entity_top) position = flipTop(this._c, position);
    return this._hass.callService("cover", "set_cover_position", { entity_id: entity, position });
  }

  _stopBottom() {
    this._seq++;
    this._pending = null;
    this._hass.callService("cover", "stop_cover", { entity_id: this._c.entity_bottom });
    this._update();
  }

  _stopTop() {
    this._seq++;
    this._pending = null;
    this._hass.callService("cover", "stop_cover", { entity_id: this._c.entity_top });
    this._update();
  }

  _stop() {
    this._seq++;
    this._pending = null;
    this._hass.callService("cover", "stop_cover", { entity_id: [this._c.entity_top, this._c.entity_bottom] });
    this._update();
  }

  async _wait(ids) {
    await new Promise((r) => setTimeout(r, 1500));
    const end = Date.now() + 120000;
    while (Date.now() < end) {
      if (!ids.some((i) => { const s = this._st(i); return s && MOVING.includes(s.state); })) return;
      await new Promise((r) => setTimeout(r, 500));
    }
  }

  async _apply(nt, nb) {
    nt = Math.max(0, Math.min(100, nt));
    nb = Math.max(0, Math.min(100 - nt, nb));
    const cur = this._actual();
    const ct = cur.t ?? 0, cb = cur.b ?? 0;
    const seq = ++this._seq;
    this._pending = { t: nt, b: nb, start: Date.now() };
    this._update();
    const grow = [], shrink = [];
    const top = this._c.entity_top, bot = this._c.entity_bottom;
    if (nt !== ct) (nt < ct ? grow : shrink).push([top, nt]);
    if (nb !== cb) (nb < cb ? grow : shrink).push([bot, nb]);
    await Promise.all(grow.map(([e, v]) => this._call(e, v)));
    if (grow.length && shrink.length) {
      await this._wait(grow.map((g) => g[0]));
      if (seq !== this._seq) return;
    }
    await Promise.all(shrink.map(([e, v]) => this._call(e, v)));
  }
}

class DualShadeTile extends HTMLElement {
  setConfig(c) {
    if (!c.entity_top || !c.entity_bottom) throw new Error("entity_top and entity_bottom are required");
    this._c = c;
    this._built = false;
  }
  static getStubConfig(hass) {
    return DualShadeCard.getStubConfig(hass);
  }
  static getConfigElement() { return document.createElement("dual-shade-card-editor"); }
  getCardSize() { return 1; }
  getGridOptions() { return { columns: 6, rows: (this._c && this._c.show_buttons) ? 2 : 1, min_columns: 3, min_rows: (this._c && this._c.show_buttons) ? 2 : 1 }; }

  set hass(h) {
    this._hass = h;
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    if (!this._built) this._build();
    this._update();
  }

  _build() {
    this._built = true;
    const c = this._c;
    this.shadowRoot.innerHTML = `
      <style>
        :host{display:block;height:100%}
        ha-card{height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;gap:0;padding:0;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation}
        ha-card:active{opacity:.85}
        ha-card.dark .mini{background:linear-gradient(180deg,#3a5675,#243a52)}
        .main{display:flex;align-items:center;gap:10px;width:100%;min-width:0;padding:10px;box-sizing:border-box}
        .btns{display:flex;gap:8px;width:100%;padding:0 12px 12px;box-sizing:border-box}
        .tb{flex:1;height:42px;padding:0;border:none;border-radius:12px;background:rgba(var(--rgb-primary-text-color,0,0,0),.06);color:var(--primary-text-color);display:flex;align-items:center;justify-content:center;cursor:pointer}
        .tb ha-icon{--mdc-icon-size:20px}
        .tb:active{transform:scale(.94)}
        .ico{flex:none;width:36px;height:36px;border-radius:50%;background:rgba(var(--rgb-primary-text-color,0,0,0),.06);display:flex;align-items:center;justify-content:center}
        .mini{position:relative;width:18px;height:22px;border-radius:3px;overflow:hidden;background:linear-gradient(180deg,#e3f1fc,#9ccbf0)}
        .mini .f{position:absolute;left:0;right:0;transition:top .6s linear,height .6s linear;background:color-mix(in srgb,var(--primary-text-color,#000) 12%,var(--card-background-color,#fff));border-top:1.5px solid color-mix(in srgb,var(--primary-text-color,#000) 25%,var(--card-background-color,#fff));border-bottom:1.5px solid color-mix(in srgb,var(--primary-text-color,#000) 25%,var(--card-background-color,#fff));box-sizing:border-box}
        .txt{min-width:0;display:flex;flex-direction:column}
        .n{font-size:var(--ha-font-size-m,14px);font-weight:500;color:var(--primary-text-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .s{font-size:var(--ha-font-size-s,12px);color:var(--secondary-text-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      </style>
      <ha-card>
        <div class="main"><div class="ico"><div class="mini"><div class="f"></div></div></div>
        <div class="txt"><div class="n">${c.name || tr(this._hass, c, "default_name")}</div><div class="s"></div></div></div>
        ${c.show_buttons ? `<div class="btns">
          <button class="tb" data-a="open" aria-label="${tr(this._hass, c, "btn_open")}"><ha-icon icon="${c.buttons_control === "top" ? "mdi:arrow-down" : "mdi:arrow-up"}"></ha-icon></button>
          <button class="tb" data-a="stop" aria-label="${tr(this._hass, c, "btn_stop")}"><ha-icon icon="mdi:stop"></ha-icon></button>
          <button class="tb" data-a="close" aria-label="${tr(this._hass, c, "btn_close")}"><ha-icon icon="${c.buttons_control === "top" ? "mdi:arrow-up" : "mdi:arrow-down"}"></ha-icon></button>
        </div>` : ""}
      </ha-card>`;
    this._f = this.shadowRoot.querySelector(".f");
    this.shadowRoot.querySelectorAll(".tb").forEach((el) => {
      ["pointerdown", "pointerup", "contextmenu"].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation()));
      el.addEventListener("click", (e) => { e.stopPropagation(); this._btn(el.dataset.a); });
    });
    this._s = this.shadowRoot.querySelector(".s");
    this._bind(this.shadowRoot.querySelector("ha-card"));
  }

  _btn(a) {
    const c = this._c, ctl = c.buttons_control || "both";
    if (a === "stop") {
      const ids = ctl === "top" ? [c.entity_top] : ctl === "bottom" ? [c.entity_bottom] : [c.entity_top, c.entity_bottom];
      this._hass.callService("cover", "stop_cover", { entity_id: ids });
      return;
    }
    const cur = this._positions();
    const ct = Math.round(cur.t), cb = Math.round(cur.b);
    let nt, nb;
    if (ctl === "both") { nt = 0; nb = a === "open" ? 100 : 0; }
    else if (ctl === "bottom") { nt = ct; nb = a === "open" ? 100 - ct : 0; }
    else { nt = a === "open" ? 100 - cb : 0; nb = cb; }
    shadeApply(() => this._hass, c, nt, nb);
  }

  _positions() {
    const t = this._hass.states[this._c.entity_top], b = this._hass.states[this._c.entity_bottom];
    const n = (s) => (s && s.attributes && typeof s.attributes.current_position === "number") ? s.attributes.current_position : 0;
    return {
      t: flipTop(this._c, n(t)), b: n(b),
      moving: [t, b].some((s) => s && MOVING.includes(s.state)),
      unavailable: [t, b].some((s) => !s || s.state === "unavailable"),
    };
  }

  _update() {
    if (!this._built) return;
    this.shadowRoot.querySelector("ha-card").classList.toggle("dark", !!(this._hass.themes && this._hass.themes.darkMode));
    const d = describeShade(this._positions(), this._hass, this._c);
    this._f.style.top = d.t + "%";
    this._f.style.height = Math.max(0, 100 - d.t - Math.min(d.b, 100 - d.t)) + "%";
    this._s.textContent = d.label;
  }

  _bind(el) {
    let timer = null, held = false;
    const fire = (action) => {
      const c = this._c;
      // Default tap opens the full card in a browser_mod popup when browser_mod is installed,
      // otherwise it falls back to more-info. Set tap_action yourself to override.
      const popup = {
        action: "fire-dom-event",
        browser_mod: {
          service: "browser_mod.popup",
          data: {
            title: c.name || tr(this._hass, c, "default_name"),
            size: "normal",
            content: { type: "custom:dual-shade-card", entity_top: c.entity_top, entity_bottom: c.entity_bottom, name: c.name || tr(this._hass, c, "default_name"), invert_top: !!c.invert_top, embedded: true, language: c.language, strings: c.strings, show_top_controls: c.show_top_controls },
          },
        },
      };
      const config = {
        entity: c.entity || c.entity_bottom,
        tap_action: c.tap_action || (window.browser_mod ? popup : { action: "more-info" }),
        hold_action: c.hold_action || { action: "more-info" },
        double_tap_action: c.double_tap_action || { action: "none" },
      };
      this.dispatchEvent(new CustomEvent("hass-action", { bubbles: true, composed: true, detail: { config, action } }));
    };
    el.addEventListener("pointerdown", () => {
      held = false;
      clearTimeout(timer);
      timer = setTimeout(() => { held = true; fire("hold"); }, 500);
    });
    const cancel = () => clearTimeout(timer);
    el.addEventListener("pointerleave", cancel);
    el.addEventListener("pointercancel", cancel);
    el.addEventListener("pointerup", () => { clearTimeout(timer); if (!held) fire("tap"); });
    el.addEventListener("contextmenu", (e) => e.preventDefault());
  }
}

class DualShadeEditor extends HTMLElement {
  setConfig(c) {
    this._c = c;
    this._render();
  }
  set hass(h) {
    this._hass = h;
    if (this._form) this._form.hass = h;
  }
  _render() {
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (s) => tr(this._hass, this._c, "e_" + s.name);
      this._form.computeHelper = (s) => (s.name === "invert_top" ? tr(this._hass, this._c, "e_help_invert_top") : undefined);
      this._form.schema = [
        { name: "name", selector: { text: {} } },
        { name: "entity_top", required: true, selector: { entity: { domain: "cover" } } },
        { name: "entity_bottom", required: true, selector: { entity: { domain: "cover" } } },
        { name: "invert_top", selector: { boolean: {} } },
        { name: "show_top_controls", selector: { boolean: {} } },
        { name: "show_both_controls", selector: { boolean: {} } },
        { name: "hide_name", selector: { boolean: {} } },
        { name: "tap_action", selector: { ui_action: {} } },
        { name: "hold_action", selector: { ui_action: {} } },
        { name: "language", selector: { select: { mode: "dropdown", options: [{ value: "auto", label: "Auto" }].concat(Object.keys(I18N).map((k) => ({ value: k, label: I18N[k].lang_name || k }))) } } },
      ];
      if (this._c && this._c.type === "custom:dual-shade-tile") {
        const T = (k) => tr(this._hass, this._c, k);
        this._form.schema = this._form.schema.filter((s) => !["show_top_controls", "show_both_controls", "hide_name"].includes(s.name)).concat([
          { name: "show_buttons", selector: { boolean: {} } },
          { name: "buttons_control", selector: { select: { mode: "dropdown", options: [
            { value: "both", label: T("e_opt_both") },
            { value: "top", label: T("e_opt_top") },
            { value: "bottom", label: T("e_opt_bottom") },
          ] } } },
        ]);
      }
      this._form.addEventListener("value-changed", (e) => {
        const v = { ...e.detail.value };
        Object.keys(v).forEach((k) => { if (v[k] === undefined || v[k] === "" || (k === "language" && v[k] === "auto")) delete v[k]; });
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: v }, bubbles: true, composed: true }));
      });
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    this._form.data = this._c;
  }
}

if (!customElements.get("dual-shade-card-editor")) customElements.define("dual-shade-card-editor", DualShadeEditor);
if (!customElements.get("dual-shade-card")) customElements.define("dual-shade-card", DualShadeCard);
if (!customElements.get("dual-shade-tile")) customElements.define("dual-shade-tile", DualShadeTile);
window.customCards = window.customCards || [];
window.customCards.push(
  { type: "dual-shade-tile", name: "Dual shade tile", description: "Compact tile for a top-down/bottom-up pleated shade" },
  { type: "dual-shade-card", name: "Dual shade card", description: "Top-down/bottom-up pleated shade with two cover entities" }
);
