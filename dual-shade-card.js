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

// Drawing geometry (200 x 200 viewBox, same proportions as the native cover control)
const VB = 200;
const FR = { x: 10, y: 10, w: 180, h: 180 };
const HR = 6, BB = 6;           // top rail / bottom bar thickness
const TRAVEL = FR.h - HR - BB;  // how far each rail can travel
const KNOB_R = 12, KNOB_DX = 28;

class DualShadeCard extends HTMLElement {
  setConfig(c) {
    if (!c.entity_top || !c.entity_bottom) throw new Error("entity_top and entity_bottom are required");
    this._c = c;
    this._built = false;
    this._pending = null;
    this._drag = null;
    this._seq = 0;
    this._cur = null;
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

  // Goal positions (what the user asked for): drag > pending request > actual.
  _pos() {
    const a = this._actual();
    if (this._drag) return { ...a, t: this._drag.t, b: this._drag.b };
    const p = this._pending;
    if (p) {
      const age = Date.now() - p.start;
      const match = !a.moving && Math.abs((a.t ?? 0) - p.t) <= 2 && Math.abs((a.b ?? 0) - p.b) <= 2;
      const done = (!a.moving && age > 5000) || age > 180000;
      if (match || done) this._pending = null;
      else return { ...a, t: p.t, b: p.b };
    }
    return { ...a, t: a.t ?? 0, b: a.b ?? 0 };
  }

  // Actual positions reported by the covers.
  _act() {
    const a = this._actual();
    return { ...a, t: a.t ?? 0, b: a.b ?? 0 };
  }

  _build() {
    this._built = true;
    const c = this._c;
    const T = (k) => tr(this._hass, c, k);
    const btn = (a, icon, label, sm) => `<button class="btn${sm ? " sm" : ""}" data-a="${a}" aria-label="${label}"><ha-icon icon="${icon}"></ha-icon><span>${label}</span><ha-ripple></ha-ripple></button>`;
    const row = (p, sm, openIcon, closeIcon) => `<div class="row">${btn(p + "open", openIcon, T("btn_open"), sm)}${btn(p + "stop", "mdi:stop", T("btn_stop"), sm)}${btn(p + "close", closeIcon, T("btn_close"), sm)}</div>`;
    this.shadowRoot.innerHTML = `
      <style>
        :host{display:block;
          --cd-sky-top:#9ed3f6;--cd-sky-bottom:#3f97e6;--cd-sky-warm:#ffffff;--cd-sky-cool:#2b86d9;
          --cd-frame:color-mix(in srgb,var(--disabled-color,#bdbdbd) 20%,var(--ha-dialog-surface-background,var(--card-background-color,#fff)));
          --cd-fabric:#e1e1e1;--cd-edge:#bdbdbd;--cd-seam:#bdbdbd;
          --cd-handle:#ffffff;--cd-handle-icon:#5f6a74;--cd-handle-shadow:rgba(0,0,0,.28)}
        ha-card.dark{
          --cd-sky-top:#1a2140;--cd-sky-bottom:#2c5490;--cd-sky-warm:#3e59a6;--cd-sky-cool:#0a1733;
          --cd-fabric:#5a6069;--cd-edge:#858e99;--cd-seam:#464b53;
          --cd-handle:#f2f4f6;--cd-handle-icon:#3a4149;--cd-handle-shadow:rgba(0,0,0,.6)}
        ha-card{padding:16px}
        ha-card.emb{background:none;box-shadow:none;border:none;padding:0}
        .name{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:500;color:var(--primary-text-color);margin-bottom:8px}
        .name ha-icon{--mdc-icon-size:20px;color:var(--secondary-text-color)}
        .hdr{cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation;text-align:center}
        .state{font-size:36px;font-weight:var(--ha-font-weight-normal,400);line-height:var(--ha-line-height-condensed,1.2);color:var(--primary-text-color)}
        .sub{font-size:var(--ha-font-size-l,16px);font-weight:var(--ha-font-weight-medium,500);letter-spacing:.1px;line-height:var(--ha-line-height-normal,1.5);padding:4px 0;color:var(--secondary-text-color)}
        .stage{display:flex;justify-content:center;width:100%;margin:var(--ha-space-4,16px) 0}
        .control{position:relative;flex:none;width:clamp(200px,45vh,300px);max-width:100%;aspect-ratio:1/1;border-radius:var(--ha-border-radius-4xl,28px);touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;-webkit-tap-highlight-color:transparent}
        .control.dragging{cursor:grabbing}
        .control.disabled{opacity:.4;pointer-events:none}
        svg{display:block;width:100%;height:100%;overflow:visible}
        .sky-top{stop-color:var(--cd-sky-top)} .sky-bottom{stop-color:var(--cd-sky-bottom)}
        .sky-warm{stop-color:var(--cd-sky-warm)} .sky-cool{stop-color:var(--cd-sky-cool)}
        .frame{fill:var(--cd-frame)}
        .opening-edge{fill:none;stroke:var(--cd-frame);stroke-width:3}
        .fabric{fill:var(--cd-fabric)}
        .pleat-line{fill:var(--cd-seam);opacity:.45}
        .rail{fill:var(--cd-edge)}
        .target-line{fill:none;stroke:var(--cd-handle);stroke-width:2;stroke-linecap:round;filter:drop-shadow(0 1px 1.5px var(--cd-handle-shadow))}
        .knob{cursor:grab}
        .knob-handle{fill:var(--cd-handle);filter:drop-shadow(0 1px 2px var(--cd-handle-shadow))}
        .knob-chevron{fill:none;stroke:var(--cd-handle-icon);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
        .row{display:flex;justify-content:center;gap:var(--ha-space-3,12px);width:100%;max-width:360px;margin:0 auto 12px}
        .btn{position:relative;overflow:hidden;flex:1;max-width:104px;height:64px;padding:8px;box-sizing:border-box;border:none;border-radius:var(--ha-border-radius-xl,16px);background:none;color:var(--primary-text-color);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--ha-space-1,4px);font:inherit;font-size:var(--ha-font-size-s,12px);font-weight:var(--ha-font-weight-medium,500);--mdc-icon-size:22px;--ha-ripple-color:var(--secondary-text-color);z-index:0;outline:none;-webkit-tap-highlight-color:transparent;transition:box-shadow 180ms ease-in-out}
        .btn::before{content:"";position:absolute;inset:0;background:var(--disabled-color,#bdbdbd);opacity:.2;pointer-events:none}
        .btn:focus-visible{box-shadow:0 0 0 2px var(--secondary-text-color)}
        .btn ha-icon{pointer-events:none;opacity:.95}
        .btn.sm{height:48px;flex-direction:row;gap:var(--ha-space-2,8px);--mdc-icon-size:20px}
        .cap{font-size:var(--ha-font-size-s,12px);font-weight:var(--ha-font-weight-medium,500);color:var(--secondary-text-color);text-align:center;margin:6px 0}
      </style>
      <ha-card class="${c.embedded ? "emb" : ""}">
        <div class="hdr">
          ${(c.embedded || c.hide_name) ? "" : `<div class="name"><ha-icon icon="mdi:blinds-horizontal"></ha-icon>${c.name || T("default_name")}</div>`}
          <div class="state"></div>
          <div class="sub"></div>
        </div>
        ${c.show_top_controls ? `<div class="cap">${T("lbl_top")}</div>${row("top-", true, "mdi:arrow-down", "mdi:arrow-up")}` : ""}
        <div class="stage"><div class="control">
          <svg viewBox="0 0 ${VB} ${VB}" aria-hidden="true">
            <defs>
              <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sky-top"></stop><stop offset="1" class="sky-bottom"></stop></linearGradient>
              <radialGradient id="sky-warm" cx="22%" cy="14%" r="58%"><stop offset="0" class="sky-warm" stop-opacity="0.55"></stop><stop offset="1" class="sky-warm" stop-opacity="0"></stop></radialGradient>
              <radialGradient id="sky-cool" cx="82%" cy="92%" r="62%"><stop offset="0" class="sky-cool" stop-opacity="0.45"></stop><stop offset="1" class="sky-cool" stop-opacity="0"></stop></radialGradient>
              <clipPath id="clip"><rect x="${FR.x}" y="${FR.y}" width="${FR.w}" height="${FR.h}" rx="12"></rect></clipPath>
              <filter id="rail-shadow" x="-5%" y="-50%" width="110%" height="300%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.2" flood-color="#000" flood-opacity="0.18"></feDropShadow></filter>
              <pattern id="pleat" width="${VB}" height="8" patternUnits="userSpaceOnUse"><rect class="pleat-line" y="7" width="${VB}" height="1"></rect></pattern>
            </defs>
            <rect class="frame" width="${VB}" height="${VB}" rx="22"></rect>
            <g clip-path="url(#clip)">
              <rect x="${FR.x}" y="${FR.y}" width="${FR.w}" height="${FR.h}" fill="url(#sky)"></rect>
              <rect x="${FR.x}" y="${FR.y}" width="${FR.w}" height="${FR.h}" fill="url(#sky-warm)"></rect>
              <rect x="${FR.x}" y="${FR.y}" width="${FR.w}" height="${FR.h}" fill="url(#sky-cool)"></rect>
              <rect class="fabric" id="fab" x="${FR.x}" width="${FR.w}" height="0"></rect>
              <rect id="pleat-r" x="${FR.x}" width="${FR.w}" height="0" fill="url(#pleat)"></rect>
              <rect class="rail" id="rt" x="${FR.x}" width="${FR.w}" height="${HR}" filter="url(#rail-shadow)"></rect>
              <rect class="rail" id="rb" x="${FR.x}" width="${FR.w}" height="${BB}"></rect>
              <path class="target-line" id="tlt" style="display:none"></path>
              <path class="target-line" id="tlb" style="display:none"></path>
            </g>
            <rect class="opening-edge" x="${FR.x - 0.5}" y="${FR.y - 0.5}" width="${FR.w + 1}" height="${FR.h + 1}" rx="12.5"></rect>
            <g class="knob" id="kt" data-rail="t"><circle class="knob-handle" r="${KNOB_R}"></circle><path class="knob-chevron" transform="rotate(90)" d="M-2.5 -3.5 L-6 0 L-2.5 3.5 M2.5 -3.5 L6 0 L2.5 3.5"></path></g>
            <g class="knob" id="kb" data-rail="b"><circle class="knob-handle" r="${KNOB_R}"></circle><path class="knob-chevron" transform="rotate(90)" d="M-2.5 -3.5 L-6 0 L-2.5 3.5 M2.5 -3.5 L6 0 L2.5 3.5"></path></g>
          </svg>
        </div></div>
        ${c.show_top_controls ? `<div class="cap">${T("lbl_bottom")}</div>${row("bot-", true, "mdi:arrow-up", "mdi:arrow-down")}` : ""}
        ${(!c.show_top_controls || c.show_both_controls) ? `${c.show_top_controls ? `<div class="cap">${T("lbl_both")}</div>` : ""}${row("", false, "mdi:arrow-up", "mdi:arrow-down")}` : ""}
      </ha-card>`;
    const q = (s) => this.shadowRoot.querySelector(s);
    this._ctl = q(".control"); this._svg = q("svg");
    this._el = { fab: q("#fab"), pleat: q("#pleat-r"), rt: q("#rt"), rb: q("#rb"), kt: q("#kt"), kb: q("#kb"), tlt: q("#tlt"), tlb: q("#tlb") };
    this._state = q(".state"); this._sub = q(".sub");
    this._ctl.addEventListener("pointerdown", (e) => this._onDown(e));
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

  disconnectedCallback() {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
  }

  _update() {
    if (!this._built) return;
    this.shadowRoot.querySelector("ha-card").classList.toggle("dark", !!(this._hass.themes && this._hass.themes.darkMode));
    const act = this._act(), goal = this._pos();
    const fit = (v) => { const t = Math.max(0, Math.min(100, v.t)); return { t, b: Math.max(0, Math.min(100 - t, v.b)) }; };
    const A = fit(act), G = fit(goal);
    const d = describeShade(act, this._hass, this._c);
    this._state.textContent = d.label;
    // While dragging, show the value the rail will be set to in parentheses next to its current value.
    const want = (rail) => (this._drag && this._dragRail === rail ? this._drag[rail] : null);
    const withWant = (tok, cur, w) => (m, unit) => cur + (unit || "") + (w === null ? "" : " (" + w + (unit || "") + ")");
    this._sub.textContent = tr(this._hass, this._c, "sub", { t: "\u0001", b: "\u0002" })
      .replace(/\u0001( ?%)?/g, withWant("t", d.t, want("t")))
      .replace(/\u0002( ?%)?/g, withWant("b", d.b, want("b")));
    this._ctl.classList.toggle("disabled", !!act.unavailable);
    if (this._drag) this._tgt = { at: G.t, ab: G.b, gt: G.t, gb: G.b };
    else this._tgt = { at: A.t, ab: A.b, gt: G.t, gb: G.b };
    if (!this._cur || this._drag) { this._cur = { ...this._tgt }; this._draw(); }
    else this._kick();
  }

  // Rails follow the real cover positions, eased so coarse updates still glide.
  _kick() {
    if (this._raf) return;
    this._last = performance.now();
    this._raf = requestAnimationFrame((n) => this._step(n));
  }

  _step(now) {
    this._raf = 0;
    const dt = Math.min(0.1, (now - this._last) / 1000);
    this._last = now;
    const k = 1 - Math.exp(-dt / 0.2);
    let busy = false;
    for (const key of ["at", "ab", "gt", "gb"]) {
      const diff = this._tgt[key] - this._cur[key];
      if (Math.abs(diff) > 0.05) { this._cur[key] += diff * k; busy = true; } else this._cur[key] = this._tgt[key];
    }
    this._draw();
    if (busy) this._kick();
  }

  _draw() {
    const c = this._cur, E = this._el;
    const topY = (v) => FR.y + TRAVEL * v / 100;
    const botY = (v) => FR.y + FR.h - TRAVEL * v / 100;
    const yt = topY(c.at), yb = botY(c.ab);
    E.rt.setAttribute("y", yt.toFixed(2));
    E.rb.setAttribute("y", (yb - BB).toFixed(2));
    const f0 = yt + HR, fh = Math.max(0, yb - BB - f0);
    [E.fab, E.pleat].forEach((el) => { el.setAttribute("y", f0.toFixed(2)); el.setAttribute("height", fh.toFixed(2)); });
    const kty = topY(c.gt) + HR / 2, kby = botY(c.gb) - BB / 2;
    E.kt.setAttribute("transform", `translate(${VB / 2 - KNOB_DX} ${kty.toFixed(2)})`);
    E.kb.setAttribute("transform", `translate(${VB / 2 + KNOB_DX} ${kby.toFixed(2)})`);
    const line = (el, y, show) => { el.style.display = show ? "" : "none"; if (show) el.setAttribute("d", `M${FR.x + 4} ${y.toFixed(2)} H${FR.x + FR.w - 4}`); };
    line(E.tlt, kty, Math.abs(c.gt - c.at) > 1 && !this._drag);
    line(E.tlb, kby, Math.abs(c.gb - c.ab) > 1 && !this._drag);
  }

  _onDown(e) {
    if (e.button > 0) return;
    const r = this._svg.getBoundingClientRect();
    const vy = (ev) => (ev.clientY - r.top) / r.height * VB;
    const vx = (e.clientX - r.left) / r.width * VB;
    const g = this._pos();
    const kt = FR.y + TRAVEL * Math.max(0, Math.min(100, g.t)) / 100 + HR / 2;
    const kb = FR.y + FR.h - TRAVEL * Math.max(0, Math.min(100 - g.t, g.b)) / 100 - BB / 2;
    const hit = e.target.closest && e.target.closest("[data-rail]");
    const y0 = vy(e);
    const dt = Math.abs(y0 - kt), db = Math.abs(y0 - kb);
    const which = hit ? hit.dataset.rail : (Math.abs(dt - db) < 1 ? (vx < VB / 2 ? "t" : "b") : (dt < db ? "t" : "b"));
    e.preventDefault();
    const el = this._ctl;
    el.setPointerCapture(e.pointerId);
    const start = this._pos();
    const base = { t: Math.round(start.t), b: Math.round(start.b) };
    let moved = false;
    const mv = (ev) => {
      if (!moved && Math.abs(ev.clientY - e.clientY) < 4) return;
      if (!moved) { moved = true; this._drag = { ...base }; this._dragRail = which; el.classList.add("dragging"); }
      const y = vy(ev), d = this._drag;
      if (which === "t") d.t = Math.round(Math.max(0, Math.min(100 - d.b, (y - HR / 2 - FR.y) / TRAVEL * 100)));
      else d.b = Math.round(Math.max(0, Math.min(100 - d.t, (FR.y + FR.h - BB / 2 - y) / TRAVEL * 100)));
      this._update();
    };
    const up = () => {
      el.removeEventListener("pointermove", mv);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.classList.remove("dragging");
      const d = this._drag;
      this._drag = null;
      this._dragRail = null;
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
        ha-card.dark .mini{background:linear-gradient(180deg,#1a2140,#2c5490)}
        ha-card.dark .mini .f{background:#5a6069;border-color:#858e99}
        .main{display:flex;align-items:center;gap:10px;width:100%;min-width:0;padding:10px;box-sizing:border-box}
        .btns{display:flex;gap:8px;width:100%;padding:0 12px 12px;box-sizing:border-box}
        .tb{flex:1;height:42px;padding:0;border:none;border-radius:12px;background:rgba(var(--rgb-primary-text-color,0,0,0),.06);color:var(--primary-text-color);display:flex;align-items:center;justify-content:center;cursor:pointer}
        .tb ha-icon{--mdc-icon-size:20px}
        .tb:active{transform:scale(.94)}
        .ico{flex:none;width:36px;height:36px;border-radius:50%;background:rgba(var(--rgb-primary-text-color,0,0,0),.06);display:flex;align-items:center;justify-content:center}
        .mini{position:relative;width:18px;height:22px;border-radius:3px;overflow:hidden;background:linear-gradient(180deg,#9ed3f6,#3f97e6)}
        .mini .f{position:absolute;left:0;right:0;transition:top .6s linear,height .6s linear;background:#e1e1e1;border-top:1.5px solid #bdbdbd;border-bottom:1.5px solid #bdbdbd;box-sizing:border-box}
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
