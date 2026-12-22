// The « Cartes » look, on the home menu and the phone panels: plum, one frank colour per subject, round corners, no outlines.
// The names (CRT, green…) stay: every screen of the app uses them.
export const CRT = {
  font: 'VT323', bg: '#231432', green: '#37b26c', panel: '#34214a',
  line: '#5a3d7e', top: '#432b60', bottom: '#160b21', text: '#dccdee',
};
export const C = {
  desk: CRT.bg, bar: CRT.panel, raised: '#432b60', edge: CRT.line,
  plastic: '#fff5fb', soft: CRT.text, ink: '#b7a2d3',
  green: CRT.green, blue: '#3fa7ff', amber: '#ff8a3d', violet: '#7c5cff', rose: '#ff6fb5', coral: '#ff5a5f',
};
export const pixelText = { fontFamily: CRT.font, includeFontPadding: false };
// Narrower than this (a phone held upright), what stood side by side is stacked.
export const NARROW = 510;
// The border keeps its width in the panel's own colour: a focus or a warning still shows by colouring it.
export const panel = { backgroundColor: CRT.panel, borderWidth: 2, borderRadius: 16, borderColor: CRT.panel };
export const control = { ...panel, borderBottomWidth: 4, borderBottomColor: CRT.bottom };
export const primary = { ...control, backgroundColor: CRT.green, borderColor: CRT.green, borderBottomColor: '#21804a' };
export const inputFrame = { ...panel, backgroundColor: CRT.bg, borderColor: CRT.line };
