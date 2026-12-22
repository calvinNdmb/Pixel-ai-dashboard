// Shared by the packaged WebView and by Pi pages predating the landscape layout.
// Scope the palette here so the theme of the actual face and games stays intact.
export const companionStyles = String.raw`
body.landscape :is(.hab-sheet,.car-sheet,#souv,#amis) {
  --k-bg:#231432;--k-fg:#37b26c;--k-cur:#37b26c;--k-curfg:#231432;--k-act:#ff8a3d;
  --c-bg:#34214a;--c-fg:#dccdee;--c-dim:#dccdee;--c-line:#5a3d7e;
  --k-font:"VT323",monospace;--c-font:var(--k-font);--k-size:1;
  --px-top:#6b4a94;--px-bottom:#160b21;--px-ice:#3fa7ff;--px-rose:#ff6fb5;
  --pad:clamp(12px,2.6vw,22px);--head:64px;--key:24px;
  inset:0;padding:0;background:var(--k-bg);color-scheme:dark;letter-spacing:normal;
}
body.landscape :is(.hab-box,.car-box,#souv .souv-sheet,#amis .amis-sheet) {
  --cd:#dccdee;--hd:#dccdee;
  width:100%;height:100%;max-width:none;max-height:100%;margin:0;gap:0;
  border:none;border-radius:0;padding:0;background:var(--k-bg);box-shadow:none;text-shadow:none;
  font:20px/1.1 var(--k-font);color:var(--c-fg);scroll-padding-top:var(--head);
}
body.landscape :is(.hab-top,.car-top,#souv .souv-head,#amis .amis-head) {
  position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:14px;flex:none;
  height:var(--head);padding:4px var(--pad);background:var(--k-bg);border:0;margin:0;
}
body.landscape :is(.hab-top,.car-top,#souv .souv-head,#amis .amis-head)::after {
  content:"";height:4px;flex:1 1 32px;border-block:1px solid var(--c-line);
}
body.landscape :is(.hab-title,.car-title,#souv h2,#amis h2) {
  flex:0 1 auto;min-width:0;font:34px/1 var(--k-font);color:var(--k-fg);
  letter-spacing:.02em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}
body.landscape :is(.hab-title,.car-title,#souv h2,#amis h2)::after {
  content:"";display:inline-block;width:12px;height:4px;margin-left:7px;background:currentColor;
}
body.landscape :is(.hab-body,.car-body,.souv-pane,.amis-body) {
  padding:8px var(--pad) 20px;gap:12px;width:100%;max-width:1120px;margin:0 auto;
}
body.landscape :is(.hab-sheet,.car-sheet,#souv,#amis) :is(button,input,select,a,summary) {
  touch-action:manipulation;letter-spacing:normal;min-width:0;max-width:100%;
  font:var(--key)/1 var(--k-font);-webkit-tap-highlight-color:transparent;
}
body.landscape :is(.hab-sheet,.car-sheet,#souv,#amis) :is(button,.souv-btn,summary) {
  background:var(--c-bg);color:var(--k-fg);border:2px solid var(--c-line);
  border-top-color:var(--px-top);border-bottom:4px solid var(--px-bottom);border-radius:16px;
  padding:6px 12px;min-height:48px;cursor:pointer;overflow-wrap:anywhere;
}
body.landscape :is(.hab-sheet,.car-sheet,#souv,#amis) :is(button,.souv-btn,summary):active:not(:disabled) {
  transform:translateY(2px);filter:brightness(.85);
}
body.landscape :is(.hab-sheet,.car-sheet,#souv,#amis) :is(button,.souv-btn,input,select,summary):focus-visible {
  outline:2px solid var(--k-act);outline-offset:1px;
}
body.landscape :is(.hab-sheet,.car-sheet,#souv,#amis) :is(button:disabled,select:disabled) {opacity:.55}
body.landscape :is(.hab-sheet,.car-sheet,#souv,#amis) :is(.hab-x,.car-x,.souv-x,.amis-x) {
  order:1;flex:none;font-size:0!important;height:48px;width:auto;min-width:96px;padding:0 14px;
}
body.landscape :is(.hab-x,.car-x,#souv .souv-x,#amis .amis-x)::after {content:"FERMER";font:24px/1 var(--k-font)}
body.landscape :is(.hab-sheet,.car-sheet,#souv,#amis) :is(.hab-play,.hab-learn,.hab-wake,.car-try,
  .car-preset[aria-pressed=true],.hab-chip[aria-pressed=true],.souv-chip[aria-pressed=true],
  .souv-btn.main,.souv-tab[aria-selected=true],.amis-btn.main) {
  background:var(--k-cur);color:var(--k-curfg);border-color:#37b26c #37b26c #21804a;
}
body.landscape :is(.hab-sheet,.car-sheet,#souv,#amis) :is(.hab-btn,.car-actions button,.souv-tab,.souv-btn,.amis-btn,.car-hab) {
  text-transform:uppercase;
}
body.landscape :is(.hab-sheet,.car-sheet,#souv,#amis) :is(.hab-del,.car-reset,.souv-btn.warn,.amis-btn.warn) {color:var(--px-rose)!important}
body.landscape :is(.hab-box,.car-box,#souv,#amis) :is(select,input:not([type=range])) {
  min-height:48px;border:2px solid var(--c-line);border-bottom-color:var(--px-top);padding:4px 10px;
  background:var(--k-bg);color:#fff5fb;border-radius:12px;caret-color:var(--k-fg);font-size:22px;
}
body.landscape :is(.hab-box,.car-box,#souv,#amis) input::placeholder {color:#b7a2d3;opacity:1}
body.landscape :is(.hab-h,.car-h,#souv h3,#amis h3) {font:25px/1 var(--k-font);text-transform:uppercase;letter-spacing:.025em;color:var(--k-act);margin:0}
body.landscape :is(.hab-sheet,.car-sheet,#souv,#amis) :is(.hab-now,.car-now,.car-calme,.hab-expr,.souv-card,.amis-body>section,.amis-off) {
  min-width:0;padding:12px;border:2px solid var(--c-line);border-radius:16px;background:var(--c-bg);
}
body.landscape :is(.hab-sheet,.car-sheet,#souv,#amis) :is(small,.hab-note,.car-field,.hab-time,.souv-note,.amis-note,.amis-tip,.amis-hint) {
  color:var(--c-dim);font:20px/1.04 var(--k-font);
}
body.landscape :is(.hab-sheet,.car-sheet,#souv,#amis) button[role=switch],
body.landscape #souv button.souv-sw {min-height:56px;row-gap:2px;column-gap:10px;padding:8px 10px}
body.landscape :is(.hab-sheet,.car-sheet,#souv,#amis) :is(.car-knob,.hab-knob,.souv-sw i,.amis-knob) {border-radius:12px}
body.landscape :is(.hab-sheet,.car-sheet,#souv,#amis) :is(.car-knob,.hab-knob,.souv-sw i,.amis-knob)::after {border-radius:2px}
body.landscape :is(.hab-sheet,.car-sheet) details > summary {
  display:flex;align-items:center;justify-content:space-between;text-transform:uppercase;
}
body.landscape :is(.hab-body,.car-body) summary::after {content:"+";font:28px/1 var(--k-font);color:var(--k-act)}
body.landscape :is(.hab-body,.car-body) details[open] summary::after {content:"−"}
body.landscape :is(.hab-body,.car-body) details > :not(summary) {margin:10px 0 0}

/* Four games, one row. Each favourite and play control has its own 48px target. */
body.landscape .games-only .hab-body {padding-bottom:4px}
body.landscape .hab-jeux {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(8px,1.4vw,14px)}
body.landscape .hab-jeu {
  border:2px solid var(--c-line);background:var(--c-bg);border-radius:16px;
  gap:8px;padding:clamp(8px,1.6vw,16px);align-items:stretch;
}
body.landscape .hab-jeu.fav {border-color:var(--px-top)}
body.landscape .hab-jeu-top {height:52px}
body.landscape .hab-jeu-ic {width:48px;height:48px;display:grid;place-items:center}
body.landscape .hab-ic {width:44px;height:44px}
body.landscape :is(.hab-sheet,#souv) .hab-fav {height:48px;width:48px;color:var(--c-dim);margin:0;font:26px/1 sans-serif;padding:0}
body.landscape :is(.hab-sheet,#souv) .hab-fav[aria-pressed=true] {color:var(--px-rose);background:#351425;border-color:#b75c7a #783e56 #512339}
body.landscape .hab-jeu-name {
  font:clamp(20px,3vw,26px)/.98 var(--k-font);color:#fff5fb;text-transform:uppercase;
  overflow-wrap:anywhere;hyphens:manual;
}
body.landscape .hab-sheet .hab-rec {color:var(--c-dim);margin-top:auto}
body.landscape .hab-games .hab-play {margin-top:4px}
body.landscape .hab-body > .hab-h:first-of-type {display:none}
body.landscape .hab-sheet .hab-now {padding:8px 12px;color:var(--px-ice)}
body.landscape .hab-sched {
  display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;align-items:stretch;
}
body.landscape .hab-sched > .hab-note {grid-column:1/-1}
body.landscape .hab-time {gap:3px}
body.landscape :is(.hab-peurs,.car-opts,.car-traits) {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
body.landscape .hab-teach {grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto}
body.landscape .hab-msg {grid-column:1/-1}
body.landscape :is(.hab-courage-t,.hab-msg,.hab-expr-t,.hab-none,.car-ends,.car-jour) {font-size:19px}

/* Character presets and custom settings. */
body.landscape .car-sheet .car-now {padding:8px 12px}
body.landscape .car-now-name {margin-right:8px;font:24px/1 var(--k-font);text-transform:uppercase;color:var(--k-act)}
body.landscape .car-now-desc {font-size:20px;color:var(--c-dim)}
body.landscape .car-presets {grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
body.landscape :is(.car-sheet,#souv) .car-box .car-preset {min-height:50px;align-items:center;text-align:center;padding:4px}
body.landscape .car-preset b {font:var(--key)/1 var(--k-font);color:inherit;text-transform:uppercase;overflow-wrap:anywhere}
body.landscape .car-preset span {display:none}
body.landscape .car-actions {position:static;background:none;padding:0;margin:0;border:0}
body.landscape .car-box .car-reset {border-bottom-color:var(--px-bottom)!important;border-top-color:var(--px-top)!important}
body.landscape .car-trait input[type=range]::-webkit-slider-thumb {border-radius:3px}
body.landscape .car-trait input[type=range]::-webkit-slider-runnable-track {border-radius:2px}

/* The journal, photo roll and mood calendar share one stable tab strip. */
body.landscape #souv .souv-sheet {scroll-padding-top:calc(var(--head) + 56px)}
body.landscape #souv .souv-tabs {top:var(--head);z-index:4;padding:4px var(--pad);background:var(--k-bg);gap:8px}
body.landscape #souv .souv-tab {font-size:var(--key)!important}
body.landscape #souv .souv-pane {padding-top:6px}
body.landscape #souv .souv-card {overflow-wrap:anywhere}
body.landscape #souv .souv-card h3 {margin:0 0 8px}
body.landscape #souv .souv-big {font:22px/1.08 var(--k-font);color:#fff5fb}
body.landscape :is(#souvPane-souvenirs,#souvPane-carnet) {
  display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);align-items:start;
}
body.landscape #souv :is(.souv-fete,.souv-today) {grid-column:1/-1}
body.landscape #souv :is(.souv-row,.souv-grid,.souv-vbar) {gap:8px;min-width:0}
body.landscape #souv .souv-row > * {max-width:100%;flex-grow:1}
body.landscape #souv :is(.souv-tx time,.souv-wd,.souv-dn,.souv-mh,.souv-legend) {font-size:18px}
body.landscape #souv .souv-grid {grid-template-columns:repeat(4,minmax(0,1fr))}
body.landscape #souv .souv-grid > p {grid-column:1/-1;padding:14px;text-align:center}
body.landscape #souvPane-album .souv-card {display:flex;align-items:center;gap:12px;padding:10px}
body.landscape #souvPane-album .souv-btn {font-size:var(--key)!important;flex:none;width:auto;margin:0;min-height:48px}
body.landscape #souvPane-album .souv-note {margin:0}
body.landscape #souv .souv-view {background:var(--k-bg);padding:8px}
body.landscape #souv .souv-view .souv-x {top:6px;right:12px}
body.landscape #souv :is(.souv-vbar .souv-btn,.souv-ic) {min-width:48px;min-height:48px}
body.landscape #souv .souv-face {font-size:20px!important;padding:4px 2px}
body.landscape #souv .souv-face[aria-pressed=true] {border-color:var(--mood);box-shadow:inset 0 0 0 2px var(--mood)}
body.landscape #souv :is(.souv-big-img,.souv-day,.souv-thumb,.souv-fete) {border-radius:12px}
body.landscape #souv .souv-big-img {border:2px solid var(--c-line);box-shadow:none}
body.landscape #souv .souv-cap {font:20px/1 var(--k-font);color:var(--c-fg)}
body.landscape #souv button.souv-ph {padding:0}
body.landscape #souv .souv-tl li.pin {background:none}
body.landscape #souv .souv-grid .souv-ph.new {border-color:var(--k-cur)}
body.landscape #souv .souv-ic {padding:0}

/* Friends are supplied by a linked Pi. The QR code stays unscaled and crisp. */
body.landscape #amis .amis-body {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}
body.landscape #amis :is(.amis-etat,.amis-off,.amis-visite,.amis-liste) {grid-column:1/-1}
body.landscape #amis .amis-cards {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr))}
body.landscape #amis .amis-card {background:var(--k-bg);min-width:0}
body.landscape #amis :is(.amis-card,.amis-face,.amis-qr,.amis-mots span) {border-radius:12px}
body.landscape #amis :is(.amis-mots,.amis-nom,.amis-big) {font-size:24px}
body.landscape #amis .amis-sw-t {font-size:22px}
body.landscape #amis .amis-form {flex-wrap:wrap}
body.landscape #amis .amis-form input {flex:1 1 188px}
body.landscape #amis :is(.amis-btn,.amis-sticker) {flex-grow:1}
body.landscape #amis .amis-sticker {padding:4px}
body.landscape #amis .amis-journal time {font-size:18px}

@media (max-width:720px),(max-height:352px) {
  body.landscape :is(.hab-sheet,.car-sheet,#souv,#amis) {--head:56px;--key:22px;--pad:12px}
  body.landscape :is(.hab-title,.car-title,#souv h2,#amis h2) {font-size:31px}
  body.landscape :is(.hab-body,.car-body,.souv-pane,.amis-body) {gap:8px;padding-top:6px}
  body.landscape :is(.hab-sheet,.car-sheet,#souv,#amis) :is(small,.hab-note,.car-field,.hab-time,.souv-note,.amis-note) {font-size:18px}
  body.landscape .hab-sheet.games-only .hab-body {padding-top:4px;gap:4px}
  body.landscape .hab-jeu {gap:3px;padding:4px 5px}
  body.landscape .hab-jeu-top {height:48px}
  body.landscape .hab-ic {width:36px;height:36px}
  body.landscape .hab-games .hab-sw small {display:none}
  body.landscape :is(.hab-sheet,#souv) .hab-games button.hab-sw {min-height:48px;padding-block:4px}
  body.landscape .hab-jeu-name {font-size:18px;min-height:36px}
  body.landscape .car-presets {grid-template-columns:repeat(4,minmax(0,1fr))}
  body.landscape #souv .souv-grid {grid-template-columns:repeat(3,minmax(0,1fr))}
  body.landscape #souvPane-album .souv-card {flex-wrap:wrap}
  body.landscape #souvPane-album .souv-card .souv-note {flex:1 1 190px}
  body.landscape #souv .souv-vbar .souv-btn {font-size:19px;padding-inline:6px}
  body.landscape #souvPane-carnet {grid-template-columns:minmax(0,1fr)}
}
@media (max-width:510px) {
  body.landscape :is(.hab-jeux,.car-presets) {grid-template-columns:repeat(2,minmax(0,1fr))}
  body.landscape :is(.hab-sched,.car-opts,.car-traits,.hab-peurs,.hab-teach,#souvPane-souvenirs,#souvPane-carnet,#amis .amis-body) {grid-template-columns:minmax(0,1fr)}
}
`;
