import { useEffect, useState } from 'react';
import { AppState, Keyboard } from 'react-native';

// In edge-to-edge landscape Android can draw the IME over the window. screenY
// is the visible bottom in dp. Using an upper bound also works when Android
// already resized the root, without subtracting the keyboard a second time.
function visibleBottom(y?: number) {
  return y && y > 0 && Number.isFinite(y) ? y : undefined;
}
export function useKeyboardLimit() {
  const [limit, setLimit] = useState(() => visibleBottom(Keyboard.metrics()?.screenY));
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', event => setLimit(visibleBottom(event.endCoordinates.screenY)));
    const hide = Keyboard.addListener('keyboardDidHide', () => setLimit(undefined));
    const app = AppState.addEventListener('change', state => {
      if (state === 'active') setLimit(visibleBottom(Keyboard.metrics()?.screenY));
    });
    return () => { show.remove(); hide.remove(); app.remove(); };
  }, []);
  return limit;
}
