/* Android's own question about the camera pauses the app, and React Native calls that « background » (AppStateModule.kt): the
   screen that asked must not take it for the user leaving, or it would close under the question (App.tsx). */
let asking = false;
export const isAsking = () => asking;
export async function askingCamera<T>(ask: () => Promise<T>): Promise<T> {
  asking = true;
  try { return await ask(); } finally { asking = false; }
}
