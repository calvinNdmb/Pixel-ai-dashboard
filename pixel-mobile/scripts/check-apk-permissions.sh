#!/bin/bash
# Check the final, merged manifest, including services which "aapt2 dump badging" omits.
set -euo pipefail
apk=${1:?Pass the APK to check}
aapt2=${2:-aapt2}
manifest=$("$aapt2" dump xmltree "$apk" --file AndroidManifest.xml)
require_entry() {
  if [[ "$manifest" != *"\"$1\""* ]]; then
    echo "Missing from the Android manifest: $1" >&2
    exit 1
  fi
}
reject_entry() {
  if [[ "$manifest" == *"\"$1\""* ]]; then
    echo "Unexpected Android manifest entry: $1" >&2
    exit 1
  fi
}
require_entry android.permission.CAMERA
require_entry com.android.alarm.permission.SET_ALARM
require_entry android.media.action.IMAGE_CAPTURE
require_entry android.permission.NFC
require_entry android.permission.CHANGE_NETWORK_STATE
require_entry com.mopi.pixelnative.ShareActivity
for permission in SYSTEM_ALERT_WINDOW READ_EXTERNAL_STORAGE WRITE_EXTERNAL_STORAGE READ_MEDIA_IMAGES \
  READ_MEDIA_VISUAL_USER_SELECTED ACCESS_COARSE_LOCATION ACCESS_FINE_LOCATION \
  USE_BIOMETRIC USE_FINGERPRINT READ_SMS RECEIVE_SMS BIND_ACCESSIBILITY_SERVICE QUERY_ALL_PACKAGES; do
  reject_entry "android.permission.$permission"
done
for entry in com.mopi.pixelnative.NotificationRelay android.service.notification.NotificationListenerService \
  android.permission.BIND_NOTIFICATION_LISTENER_SERVICE; do
  if [[ ${PIXEL_NOTIFICATIONS:-0} == 1 ]]; then
    require_entry "$entry"
  else
    reject_entry "$entry"
  fi
done
