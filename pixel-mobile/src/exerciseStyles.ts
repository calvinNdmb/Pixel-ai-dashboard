/* Installed by the Android landscape adapter, including when a linked Pi still
   serves the older dashboard. Keep legacy markup readable without changing it. */
export const exerciseStyles = String.raw`
body.landscape #exos{
  --base:#231432;--card:#34214a;--raise:#432b60;--line:#5a3d7e;--top:#6b4a94;--bottom:#160b21;
  --mint:#37b26c;--blue:#3fa7ff;--gold:#ff8a3d;--text:#fff5fb;--muted:#dccdee;
  --k-font:VT323,monospace;--k-size:1;--f-ui:var(--k-font);--c-font:var(--k-font);--c-bg:var(--card);--c-fg:var(--text);--c-line:var(--line);
  --k-bg:var(--raise);--k-fg:var(--text);--k-cur:var(--blue);--k-curfg:var(--base);--k-act:var(--gold);--c-dim:var(--muted);
  --inset:clamp(12px,2.4vw,28px);--space:clamp(10px,2.4vh,18px);--pad:clamp(12px,4vh,22px);
  --gap:8px;--touch:48px;--key:24px;--note:20px;--head:64px;color-scheme:dark;
  width:100%;margin:0;background:var(--base);box-shadow:none;
  padding:0 max(var(--inset),env(safe-area-inset-right),var(--px-safe-right,0px)) var(--space) max(var(--inset),env(safe-area-inset-left),var(--px-safe-left,0px));
  font:var(--note)/1.08 var(--k-font);color:var(--text);scroll-padding-top:var(--head);font-synthesis:none}
body.landscape #exos .ex-head{
  margin:0;min-height:var(--head);display:flex;align-items:center;gap:14px;position:sticky;top:0;z-index:3;background:var(--base);
  border:0}
body.landscape #exos .ex-head::after{content:'';flex:1;height:4px;border-block:1px solid var(--line)}
body.landscape #exos .ex-head h2,body.landscape #exos h3{
  color:var(--mint);letter-spacing:.02em;text-transform:uppercase;font:26px/1 var(--k-font)}
body.landscape #exos .ex-head h2{flex:0 1 auto;font-size:clamp(26px,4vw,36px)}
body.landscape #exos .ex-head :is(.ex-day,.ex-x){order:1}
body.landscape #exos .ex-day{font:var(--note)/1 var(--k-font);letter-spacing:normal;color:var(--gold)}
body.landscape #exos:has(#exBody[hidden]) .ex-day{display:none}
body.landscape #exos :is(.ex-body,.ex-more,.ex-model,.ex-source,.ex-read,.ex-themes){
  min-width:0;margin:0;padding:var(--pad);background:var(--card);border:2px solid var(--line);border-radius:16px;
  color:var(--text);font:var(--note)/1.08 var(--k-font);box-shadow:none}
body.landscape #exos :is(button,summary,select){
  display:flex;align-items:center;justify-content:center;gap:9px;
  padding:6px 12px;min-width:0;min-height:48px;background:var(--raise);color:var(--text);
  border:2px solid var(--line);border-top-color:var(--top);border-bottom:4px solid var(--bottom);
  border-radius:16px;font:var(--key)/1 var(--k-font);touch-action:manipulation;letter-spacing:normal;
  overflow-wrap:anywhere;box-shadow:none}
body.landscape #exos summary{background:none;justify-content:flex-start;border:0;padding:4px 0}
body.landscape #exos summary::after{border-color:var(--muted)}
body.landscape #exos button.ex-x{width:auto;min-width:92px;padding:0 14px;font-size:var(--key);color:var(--mint);background:var(--card)}
body.landscape #exos:not(.ex-app) .ex-x{font-size:0;gap:0}
body.landscape #exos:not(.ex-app) .ex-x::before{content:'Fermer';font-size:var(--key)}
body.landscape #exos button:is(.main,.ok,.right,[aria-pressed=true]){
  color:var(--base);background:var(--k-cur);border-color:var(--k-cur);border-top-color:#bdffdb;border-bottom-color:#198048;font-weight:400}
body.landscape #exos button:active{filter:brightness(.85)}
body.landscape #exos :is(.ex-more,.ex-themes){padding:0 var(--pad)}
body.landscape #exos details[open]{padding-bottom:10px}
body.landscape #exos :is(.ex-note,.ex-skill,.ex-options label,.ex-n,.ex-troph li,.ex-texte){
  font:var(--note)/1.06 var(--k-font);color:var(--muted);margin:0}
body.landscape #exos .ex-why,body.landscape #exos .ex-msg{font-size:var(--note);color:var(--gold)}
body.landscape #exos .ex-seg button{min-width:42px}
body.landscape #exos .ex-seg output{font-size:16px}
body.landscape #exos .ex-big{gap:8px}
body.landscape #exos .ex-home{gap:10px}
body.landscape #exos .ex-home button{
  font-size:var(--key);min-height:clamp(64px,23vh,96px);justify-content:flex-start;text-align:left;padding-inline:16px;gap:12px}
body.landscape #exos #exPhotoGo{background:var(--mint);color:var(--base)}
body.landscape #exos #exQuick{color:var(--blue);background:var(--card)}
body.landscape #exos .ex-quick-count{margin-left:auto;font:var(--note)/1 var(--k-font);color:var(--muted)}
/* Small pixel silhouettes at integer scale, including linked pages. */
body.landscape #exos :is(.ex-camera,.ex-gallery,#exPhotoGo,#exQuick)::before{
  content:'';flex:none;width:24px;height:24px;background:currentColor;
  -webkit-mask:var(--glyph) center/contain no-repeat;mask:var(--glyph) center/contain no-repeat}
body.landscape #exos :is(.ex-camera,#exPhotoGo){
  --glyph:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath fill-rule='evenodd' d='M4 1h4v2h3v1h1v6h-1v1H1v-1H0V4h1V3h3zM5 4v1H4v1H3v2h1v1h1v1h2V9h1V8h1V6H8V5H7V4zM5 6h2v2H5zM10 4v1h1V4z'/%3E%3C/svg%3E")}
body.landscape #exos .ex-gallery{
  color:var(--blue);--glyph:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath fill-rule='evenodd' d='M0 1h12v10H0zM1 2v8h10V2zM2 3h2v2H2zM2 9V8h1V7h1v1h1V7h1V6h1V5h1v1h1v1h1v2z'/%3E%3C/svg%3E")}
body.landscape #exos #exQuick{
  --glyph:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='M5 0h5v1H9v2H8v1H7v1h3v1H9v1H8v1H7v1H6v1H5v1H4v1H3v-2h1V7H2V6h1V4h1V2h1z'/%3E%3C/svg%3E")}

/* Only the current Android page has the two explicit photo groups. */
body.landscape #exos #exCours{--k-cur:var(--mint)}
body.landscape #exos.ex-app #exCours:has(.ex-source){
  display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.08fr);align-content:stretch;align-items:stretch;
  margin-top:var(--space);min-height:calc(100dvh - var(--head) - 2 * var(--space));gap:var(--space);
  background:none;border:0;padding:0}
body.landscape #exos.ex-app #exCours>.ex-source,
body.landscape #exos.ex-app #exCours>:is(.ex-model,.ex-read){
  grid-area:auto;display:flex;flex-direction:column;justify-content:center;gap:10px;min-width:0}
body.landscape #exos.ex-app #exCours>.ex-source:only-child{grid-column:1/-1}
body.landscape #exos.ex-direct .ex-model-head button{display:none}
body.landscape #exos #exCours .ex-model-head button{padding-inline:10px}
body.landscape #exos .ex-model-head h3{margin:0}
body.landscape #exos .ex-source .ex-big,body.landscape #exos .ex-read .ex-big{grid-template-columns:minmax(0,1fr)}
body.landscape #exos .ex-source .ex-big button{justify-content:flex-start;padding-inline:16px;gap:12px}
body.landscape #exos .ex-source :is(.ex-note,.ex-msg){order:2}
body.landscape #exos #exCours .ex-model>label{font:26px/1 var(--k-font);text-transform:uppercase;color:var(--blue);letter-spacing:.02em}
body.landscape #exos #exCours input.ex-titre{
  min-height:48px;padding:6px 12px;border-radius:16px;border:2px solid var(--line);border-top-color:var(--bottom);border-bottom-color:var(--top);margin:0;
  font:30px/1 var(--k-font);color:var(--text);caret-color:var(--mint);background:var(--base)}
body.landscape #exos .ex-titre::placeholder{color:var(--muted);font-weight:400;opacity:.8}
body.landscape #exos #exCours input.ex-titre:focus{outline-color:var(--mint)}
body.landscape #exos #exCours :is(.ex-sources,.ex-reset,.ex-shots,.ex-adjust,.ex-model>button){margin:0}
body.landscape #exos .ex-sources:not([hidden]){display:flex;flex-wrap:nowrap;overflow-x:auto}
body.landscape #exos .ex-sources button{flex:none}
body.landscape #exos .ex-preview{padding:0;border:0}
body.landscape #exos .ex-shots figure:not(.expanded){width:100%;height:clamp(88px,33vh,170px)}
body.landscape #exos .ex-shot-x{width:48px}
body.landscape #exos .ex-model .ex-adjust summary{color:var(--muted);font-weight:400}
body.landscape #exos .ex-options{grid-template-columns:minmax(88px,1fr) minmax(0,1.4fr)}
body.landscape #exos .ex-options select{padding-inline:6px}

/* Maths. Keep the question and its answers in the same positions across steps. */
body.landscape #exos:has(#exBody:not([hidden]) .ex-home){
  display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);grid-template-rows:var(--head) auto auto;
  gap:var(--space);align-content:start}
body.landscape #exos #exBody:has(.ex-home):not([hidden]){display:contents}
body.landscape #exos .ex-home{grid-area:2/1/4/2;align-content:stretch}
body.landscape #exos:has(details[open]) .ex-home{align-self:start}
body.landscape #exos:not(:has(details[open])) :is(.ex-themes,.ex-more) summary{min-height:clamp(56px,18vh,84px)}
body.landscape #exos .ex-themes{grid-area:2/2}
body.landscape #exos #exMore{grid-area:3/2}
body.landscape #exos #exCours:has(.ex-lessons){grid-column:1/-1;padding:2px var(--pad)}
body.landscape #exos .ex-themes .ex-big{grid-template-columns:repeat(2,minmax(0,1fr))}
body.landscape #exos .ex-themes .ex-big button{font-size:var(--note);padding-inline:6px}
body.landscape #exos #exBody:not(:has(.ex-home)){
  min-height:calc(100dvh - var(--head) - 2 * var(--space));margin-top:var(--space)}
body.landscape #exos #exBody:has(.ex-question){
  display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.08fr);align-content:center;
  column-gap:clamp(14px,3vw,36px);padding:var(--pad)}
body.landscape #exos .ex-meta{color:var(--blue);font:var(--note)/1.08 var(--k-font)}
body.landscape #exos .ex-question{font:clamp(30px,5vw,46px)/1 var(--k-font);letter-spacing:-.02em;margin:8px 0}
body.landscape #exos .ex-hint{padding:4px 8px;color:var(--gold);font-size:15px}
body.landscape #exos .ex-choices button{font:28px/1 var(--k-font);min-height:clamp(60px,19vh,80px)}
body.landscape #exos .ex-choices button.right{background:var(--mint)}
body.landscape #exos .ex-choices button.wrong{color:var(--gold)}
body.landscape #exos .ex-pad button{padding:4px;font-size:24px}
body.landscape #exos .ex-typed{font-size:22px;text-align:left}
body.landscape #exos .ex-switch{border:none;text-decoration:none;background:none;color:var(--blue);font-weight:400}
body.landscape #exos .ex-actions button{padding-inline:5px}
body.landscape #exos .ex-result{padding:8px 10px;border-color:var(--gold)}
body.landscape #exos .ex-result.ok{border-color:var(--mint)}
body.landscape #exos .ex-verdict{font:24px/1 var(--k-font)}
body.landscape #exos .ex-score{font:38px/1 var(--k-font)}
body.landscape #exos .ex-result.ok .ex-verdict{color:var(--mint)}
body.landscape #exos .ex-head h2::after{content:'';display:inline-block;width:.38em;height:4px;margin-left:6px;background:currentColor}
body.landscape #exos .ex-source:has(.ex-camera) .ex-big button{min-height:clamp(50px,15vh,70px)}
body.landscape #exos .ex-model:focus-within{border-color:var(--blue)}
body.landscape #exos .ex-model #exStartSeries{min-height:48px}
body.landscape #exos :is(.ex-model-head h3,.ex-model>label){display:flex;align-items:center;gap:10px}
body.landscape #exos .ex-model-head h3::before,body.landscape #exos .ex-model>label::before{
  content:'';display:block;width:8px;height:16px;background:currentColor}
body.landscape #exos .ex-titre::placeholder{color:var(--muted)}
body.landscape #exos :is(.ex-themes,.ex-more,.ex-lessons)>summary{color:var(--mint)}
body.landscape #exos .ex-themes .ex-big button{color:var(--blue)}
body.landscape #exos button:active{transform:translateY(2px)}
@media(max-height:350px),(max-width:670px){
  body.landscape #exos{--head:56px;--key:22px;--note:18px}
  body.landscape #exos h3,body.landscape #exos #exCours .ex-model>label{font-size:22px}
  body.landscape #exos .ex-source .ex-big button{padding-inline:8px}
  body.landscape #exos .ex-model #exStartSeries{font-size:21px}
}
@media(max-height:350px){
  body.landscape #exos{--space:6px;--pad:10px;--inset:12px}
  body.landscape #exos.ex-app #exCours>.ex-source,
  body.landscape #exos.ex-app #exCours>:is(.ex-model,.ex-read){gap:5px}
  body.landscape #exos.ex-app #exCours>.ex-model:has(.ex-adjust:not([hidden])){gap:3px;padding-block:7px}
  body.landscape #exos .ex-source .ex-big{gap:6px}
  body.landscape #exos #exBody:has(.ex-pad:not([hidden])){padding:6px 10px}
  body.landscape #exos .ex-pad{gap:6px}
}
@media(max-width:670px){
  body.landscape #exos #exQuick{flex-wrap:wrap;row-gap:2px;justify-content:center}
  body.landscape #exos .ex-quick-count{width:100%;text-align:center}
  body.landscape #exos .ex-home button{padding-inline:8px;font-size:var(--note);justify-content:center}
  body.landscape #exos .ex-seg{gap:4px}
  body.landscape #exos .ex-seg button{padding-inline:4px;min-width:36px}
}
/* The phone held upright: one column. The photo above, the typed sum below; at Maths, the two big buttons, then the rest. */
@media(orientation:portrait) and (max-width:670px){
  body.landscape #exos.ex-app #exCours:has(.ex-source){grid-template-columns:minmax(0,1fr);align-content:start;min-height:0}
  body.landscape #exos:has(#exBody:not([hidden]) .ex-home){grid-template-columns:minmax(0,1fr);grid-template-rows:var(--head) auto auto auto}
  body.landscape #exos .ex-home{grid-area:2/1}
  body.landscape #exos .ex-themes{grid-area:3/1}
  body.landscape #exos #exMore{grid-area:4/1}
  body.landscape #exos #exBody:has(.ex-question){grid-template-columns:minmax(0,1fr);align-content:center;row-gap:18px}
  body.landscape #exos .ex-home button{min-height:72px;font-size:var(--key)}
  body.landscape #exos .ex-choices button{min-height:72px}
}
body.landscape #exos .ex-operators{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}
body.landscape #exos .ex-operators button{font:30px/1 monospace;padding:0;color:var(--blue)}
body.landscape #exos .ex-model:has(.ex-operators) #exExpression:placeholder-shown{min-height:clamp(50px,15vh,70px)}
@media(min-height:266px) {
  body.landscape #exos .ex-model:not(:focus-within):has(#exExpression:not(:placeholder-shown)) .ex-operators{display:none}
}
@media(min-height:351px) {
  body.landscape #exos .ex-operators button{min-height:clamp(50px,15vh,70px)}
}
/* With the landscape keyboard up, give the field and the action the first row. */
@media(max-height:265px) {
  body.landscape #exos:has(.ex-model input:focus){--head:0px;--space:4px;--pad:6px;--inset:10px}
  body.landscape #exos:has(.ex-model input:focus) :is(.ex-head,.ex-source,.ex-model>label){display:none!important}
  body.landscape #exos.ex-app #exCours>.ex-model:has(input:focus){
    grid-column:1/-1;display:grid;grid-template-columns:1.2fr 1fr;align-items:center;align-content:start;gap:6px 12px}
  body.landscape #exos .ex-model:has(input:focus)>*{grid-column:1/-1}
  body.landscape #exos .ex-model:has(input:focus) .ex-operators{grid-row:2}
  body.landscape #exos.ex-app #exCours>.ex-model:has(input:focus) {grid-row:1}
  body.landscape #exos.ex-app #exCours .ex-model:focus-within .ex-sources:not([hidden]){grid-row:3}
  body.landscape #exos .ex-model:has(input:focus) #exExpression{grid-column:1;grid-row:1}
  body.landscape #exos .ex-model:has(input:focus) #exExpression:placeholder-shown{grid-column:1/-1}
  body.landscape #exos .ex-model:has(input:focus) #exStartSeries{grid-column:2;grid-row:1}
}
`;
