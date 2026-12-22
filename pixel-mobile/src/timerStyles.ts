// The phone and linked Pi supply the dialogs. Keep their open/closed state and tab order intact.
export const timerStyles = String.raw`
body.landscape :is(#compTimer,#reveil,#pixelRing)[open] {
  --pad:clamp(12px,2.4vw,28px);--gap:clamp(12px,2.5vw,32px);
  --touch:clamp(48px,14vh,64px);--space:clamp(6px,10vh - 24px,20px);
  inset:0;margin:0;width:100%;height:100%;max-width:none;max-height:none;box-sizing:border-box;
  padding:0 max(var(--pad),env(safe-area-inset-right)) 0 max(var(--pad),env(safe-area-inset-left));
  display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:var(--gap);
  background:#231432;color:#dccdee;color-scheme:dark;border:none;border-radius:0;
  font:20px/1.1 VT323,monospace;letter-spacing:normal;text-align:left;
  overflow:auto;overscroll-behavior:contain;
}
body.landscape :is(#compTimer h2,#pxAlarmLabel,#pixelRing .px-alarm-title) {
  font:32px/1 VT323,monospace;color:#37b26c;margin:0;text-transform:uppercase;
}
body.landscape :is(#compTimer h2,#reveil > .px-alarm-line:first-child) {
  grid-area:1/1/2/-1;display:flex;align-items:center;height:56px;border-bottom:2px solid #5a3d7e;
}
body.landscape :is(#compTimer,#reveil,#pixelRing) :is(button,select) {
  min-width:0;min-height:var(--touch);padding:4px 8px;margin:0;box-sizing:border-box;
  font:24px/1 VT323,monospace;letter-spacing:normal;
  background:#34214a;color:#dccdee;border:2px solid #5a3d7e;border-radius:16px;
  border-top-color:#6b4a94;border-bottom:4px solid #160b21;touch-action:manipulation;
}
body.landscape :is(#compTimer > button:last-child,#reveil #pxAlarmClose) {
  width:auto;min-width:92px;min-height:48px;height:48px;padding:0 16px;
  grid-area:1/2;place-self:center end;color:#37b26c;
}
body.landscape #reveil #pxAlarmClose {font-size:0}
body.landscape #reveil #pxAlarmClose::after {content:"Fermer";font:24px/1 VT323,monospace}
body.landscape :is(#compTimer,#reveil,#pixelRing) button:active {filter:brightness(.85);transform:translateY(2px)}
body.landscape :is(#compTimer .toggle,#reveil .px-alarm-main,#reveil button[aria-pressed=true],#pixelRing .px-alarm-main) {
  background:#37b26c;color:#231432;border-color:#37b26c;border-top-color:#37b26c;border-bottom-color:#20844a;
}

/* The countdown spans the two action rows, including three-digit minutes. */
body.landscape #compTimer {grid-template-rows:56px 1fr 1fr}
body.landscape #compTimer output {
  grid-area:2/1/4/2;align-self:center;text-align:center;color:#37b26c;
  font:min(16vw,35vh,160px)/1 VT323,monospace;letter-spacing:.01em;
  padding-block:clamp(10px,4vh,24px);background:#34214a;border:2px solid #5a3d7e;
  border-top-color:#6b4a94;border-bottom:4px solid #160b21;border-radius:16px;
}
body.landscape #compTimer .toggle {
  grid-area:2/2;align-self:end;margin-bottom:6px;min-height:clamp(60px,19vh,82px);text-transform:uppercase;
}
body.landscape #compTimer > div {
  grid-area:3/2;align-self:start;margin-top:6px;display:grid;
  grid-template-columns:.8fr 1.2fr;gap:8px;
}
body.landscape #compTimer > div button {padding-inline:3px;font-size:clamp(22px,3vw,24px)}
body.landscape #compTimer > div button:first-child {color:#3fa7ff}

/* Group each time with its own days. */
body.landscape #reveil {
  --inset:clamp(5px,1vw,14px);
  grid-template-rows:56px minmax(min-content,1fr) auto auto auto minmax(min-content,1fr);
}
body.landscape #reveil #pxAlarmNext {
  grid-area:2/1/3/-1;align-self:center;color:#dccdee;margin:5px 0;font-size:20px;
}
body.landscape #reveil :is(.px-alarm-line,.px-alarm-days):where(:not(:first-child)) {
  min-width:0;margin:0;padding-inline:var(--inset);background:#34214a;border:2px solid #5a3d7e;
}
body.landscape #reveil .px-alarm-line:not(:first-child) {
  grid-row:3;border-bottom:none;border-top-color:#6b4a94;border-radius:16px 5px 0 0;
  padding-block:var(--space) 4px;padding-left:clamp(10px,1.8vw,22px);
}
body.landscape #reveil strong {font:24px/1 VT323,monospace;color:#37b26c;text-transform:uppercase}
body.landscape #reveil .px-alarm-time {color:#dccdee;gap:clamp(4px,1vw,10px)}
body.landscape #reveil select {
  font-size:clamp(26px,4vw,34px);color:#ff8a3d;background:#231432;border:2px solid #5a3d7e;
  min-width:clamp(52px,8vw,80px);padding:2px;text-align:center;
}
body.landscape #reveil .px-alarm-days {
  grid-row:4;border-top:none;border-bottom:4px solid #160b21;border-radius:0 0 5px 5px;
  padding-block:4px var(--space);gap:clamp(3px,.7vw,10px);
}
body.landscape #reveil .px-alarm-days button {
  max-width:none;padding:2px;font-size:22px;
}
body.landscape :is(#reveil #pxAlarmError,#pixelRing #pxRingIssue) {
  margin:5px 0 0;color:#ff8a3d;font-size:18px;
}
body.landscape #reveil #pxAlarmError {grid-area:5/1/6/-1}
body.landscape #reveil .px-alarm-footer {
  grid-area:6/1/7/-1;align-self:center;gap:var(--gap);margin:6px 0;
}
body.landscape #reveil #pxAlarmTest {color:#3fa7ff}

/* The ringing dialog has no close button. Acknowledge or snooze on the Pi. */
body.landscape #pixelRing[open] {
  grid-template-columns:minmax(0,680px);justify-content:center;align-content:center;
  text-align:center;row-gap:8px;
}
body.landscape #pixelRingTime {
  color:#ff8a3d;margin:0;font:clamp(72px,33vh,144px)/1 VT323,monospace;
}
body.landscape #pixelRing .px-alarm-footer {gap:var(--gap)}
body.landscape #pixelRing .px-alarm-footer button {font:24px/1 VT323,monospace;min-height:clamp(56px,17vh,84px)}
@media (max-width:620px) {
  body.landscape #reveil[open] {--inset:4px;--pad:12px;--gap:12px}
}
@media (max-width:530px) {
  body.landscape #reveil[open] {grid-template-columns:minmax(0,1fr);grid-template-rows:56px auto}
  body.landscape #reveil :is(.px-alarm-line:not(:first-child),.px-alarm-days,#pxAlarmError,.px-alarm-footer) {grid-row:auto}
  body.landscape #reveil .px-alarm-days {margin-bottom:6px}
  body.landscape #compTimer > div {grid-template-columns:1fr}
}
`;
