#!/bin/sh
# Opens Pixel's screen in full screen once the server answers.
# Started by the desktop at login (see install.sh: labwc or wayfire autostart).
URL="http://localhost:8080/?kiosk=1"
if [ -f "$HOME/.config/pixel/startup-direct" ]; then URL="$URL&startup=direct"; fi
# Don't leave Chromium's error page covering the desktop if the service never came up.
attempts=0
until curl -fs --max-time 2 -o /dev/null "http://localhost:8080/"; do
  attempts=$((attempts + 1))
  if [ "$attempts" -ge 60 ]; then
    echo "Pixel ne répond pas. Le bureau reste disponible." >&2
    exit 1
  fi
  sleep 1
done
# After a power cut Chromium thinks it crashed and shows a "restore pages" bubble over Pixel:
# mark the last exit as clean before starting.
PREF="$HOME/.config/chromium/Default/Preferences"
[ -f "$PREF" ] && sed -i 's/"exit_type":"Crashed"/"exit_type":"Normal"/; s/"exited_cleanly":false/"exited_cleanly":true/' "$PREF"
BROWSER=$(command -v chromium-browser || command -v chromium)
# A shared screen (WebRTC): Pixel's real address goes to the computer through the Chromium policy install.sh writes
# (pixel-ecran.json, for http://localhost:8080 only), not --disable-features=WebRtcHideLocalIpsWithMdns, which would give
# it to every site this screen shows (and a second --disable-features would silently replace the first).
# --autoplay-policy: Pixel's bleeps (web/son.js), and the videos cast from a phone with their sound, play without a first touch
# A Pi 4 draws the page (WebGL and CSS) with its graphics chip, under Wayland or X11. Without one, these change nothing:
# --ignore-gpu-blocklist: the chip is used even if Chromium's list is wary of its driver
# --enable-gpu-rasterization: the page itself (not only WebGL) is painted by the chip, not by the processor
# --enable-zero-copy: painted tiles go straight to the chip's memory, without a copy
# --disk-cache-size: 50 Mo of cache at most, to spare the SD card (everything comes from the Pi itself anyway)
# --disable-background-networking, --disable-component-update, --disable-sync, --disable-default-apps, --disable-extensions:
#   nothing of Chromium's own runs or downloads behind Pixel
# --disable-features: no translation bubble, no looking for Chromecasts on the network. Only one such flag (see above).
# No --renderer-process-limit: a cast video's player keeps its own process, and a crash there must not take Pixel with it.
# The desktop's arrow stays drawn over Pixel until the pointer moves: only then does the page hide it. So it moves by a pixel
# every second of the first minute, while the page opens (wlrctl, Wayland only; without it, the first touch hides the arrow).
if command -v wlrctl >/dev/null; then
  (n=0; while [ "$n" -lt 60 ]; do sleep 1; wlrctl pointer move 1 1; n=$((n + 1)); done) >/dev/null 2>&1 </dev/null &
fi
exec "$BROWSER" --kiosk --password-store=basic --autoplay-policy=no-user-gesture-required --noerrdialogs --disable-infobars --no-first-run --disable-session-crashed-bubble \
  --check-for-update-interval=31536000 --overscroll-history-navigation=0 \
  --ignore-gpu-blocklist --enable-gpu-rasterization --enable-zero-copy --disk-cache-size=52428800 \
  --disable-background-networking --disable-component-update --disable-sync --disable-default-apps --disable-extensions \
  --disable-features=Translate,MediaRouter --app="$URL"
