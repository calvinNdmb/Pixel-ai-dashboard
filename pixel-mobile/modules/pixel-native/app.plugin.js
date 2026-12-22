// Pixel's native parts in the app's AndroidManifest.xml (expo prebuild):
// - ShareActivity in Android's share sheet: a text or a link, one or several photos, GIFs or videos;
// - the main activity opens when the phone touches Pixel's NFC tag (an address ending in /nfc, on any host: his Pi's page
//   server.py serves to a phone without the app); the system reads the tag itself;
// - NFC, to write that tag, and CHANGE_NETWORK_STATE, to join Pixel's own Wi-Fi: Android asks the user for neither, and a
//   phone without NFC can still install the app;
// - <queries> for the camera activity (no QUERY_ALL_PACKAGES).
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

const PKG = 'com.mopi.pixelnative';
const name = n => ({ $: { 'android:name': n } });
const send = (action, types) => ({
  action: [name(action)],
  category: [name('android.intent.category.DEFAULT')],
  data: types.map(t => ({ $: { 'android:mimeType': t } })),
});

module.exports = function withPixelNative(config) {
  return withAndroidManifest(config, c => {
    const manifest = c.modResults.manifest;
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults);
    const mine = e => String(e.$['android:name']).startsWith(PKG + '.');

    // Ask the Android Clock app to set an alarm. Pixel never schedules exact alarms itself.
    const permissions = manifest['uses-permission'] ??= [];
    for (const wanted of ['com.android.alarm.permission.SET_ALARM', 'android.permission.NFC', 'android.permission.CHANGE_NETWORK_STATE']) {
      if (!permissions.some(p => p.$['android:name'] === wanted)) permissions.push(name(wanted));
    }
    const features = manifest['uses-feature'] ??= [], nfc = 'android.hardware.nfc';
    if (!features.some(f => f.$['android:name'] === nfc)) features.push({ $: { 'android:name': nfc, 'android:required': 'false' } });

    app.activity = (app.activity || []).filter(a => !mine(a));
    app.activity.push({
      $: {
        'android:name': `${PKG}.ShareActivity`,
        'android:label': '@string/app_name',
        'android:theme': '@style/PixelShare',
        'android:exported': 'true',
        'android:excludeFromRecents': 'true',
        'android:taskAffinity': '',
        'android:configChanges': 'orientation|screenSize|screenLayout|smallestScreenSize|keyboard|keyboardHidden|uiMode',
      },
      'intent-filter': [
        send('android.intent.action.SEND', ['text/plain', 'image/*', 'video/*']),
        send('android.intent.action.SEND_MULTIPLE', ['image/*', 'video/*']),
      ],
    });

    const main = AndroidConfig.Manifest.getMainActivityOrThrow(c.modResults);
    const NFC = 'android.nfc.action.NDEF_DISCOVERED';
    main['intent-filter'] = (main['intent-filter'] || []).filter(f => !(f.action || []).some(a => a.$['android:name'] === NFC));
    main['intent-filter'].push({
      action: [name(NFC)],
      category: [name('android.intent.category.DEFAULT')],
      data: ['http', 'https'].map(scheme => ({ $: { 'android:scheme': scheme, 'android:host': '*', 'android:pathPrefix': '/nfc' } })),
    });

    // Clear the old relay and launcher query on incremental prebuilds. Only the optional
    // Android source set now contributes them, together with the listener implementation.
    app.service = (app.service || []).filter(s => !mine(s));
    manifest.queries = manifest.queries?.length ? manifest.queries : [{}];
    for (const q of manifest.queries) {
      if (q.intent) q.intent = q.intent.filter(i => !(
        i.action?.some(a => a.$['android:name'] === 'android.intent.action.MAIN') &&
        i.category?.some(a => a.$['android:name'] === 'android.intent.category.LAUNCHER')
      ));
    }
    // On Android 11+, WebView's <input capture> checks resolveActivity before opening the camera.
    const capture = 'android.media.action.IMAGE_CAPTURE';
    if (!manifest.queries.some(q => (q.intent || []).some(i => i.action?.some(a => a.$['android:name'] === capture)))) {
      manifest.queries[0].intent = [...(manifest.queries[0].intent || []), { action: [name(capture)] }];
    }
    return c;
  });
};
