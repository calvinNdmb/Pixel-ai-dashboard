// The same phosphor display, type and bevels on the home menu and the phone panels.
export const CRT = {
  font: 'VT323', bg: '#061009', green: '#46ff82', panel: '#0b2116',
  line: '#29794b', top: '#43ae70', bottom: '#17472f', text: '#bbddc7',
};
export const C = {
  desk: CRT.bg, bar: CRT.panel, raised: '#103421', edge: CRT.line,
  plastic: '#e1ffea', soft: CRT.text, ink: '#90c7a6',
  green: CRT.green, blue: '#82cfff', amber: '#ffcd70', violet: '#c4a5ff', rose: '#ff94ac',
};
export const pixelText = { fontFamily: CRT.font, includeFontPadding: false };
export const panel = { backgroundColor: CRT.panel, borderWidth: 2, borderRadius: 5, borderColor: CRT.line };
export const control = {
  ...panel, borderTopColor: CRT.top, borderBottomWidth: 4, borderBottomColor: CRT.bottom,
};
export const primary = {
  ...control, backgroundColor: CRT.green, borderColor: CRT.green, borderTopColor: '#a5ffc4', borderBottomColor: '#209655',
};
export const inputFrame = {
  ...panel, backgroundColor: CRT.bg, borderTopColor: CRT.bottom, borderBottomColor: CRT.top,
};
