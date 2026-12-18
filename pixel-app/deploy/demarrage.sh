#!/bin/sh
# Optional. Run as the account that starts Pixel, after the regular installation.
set -eu
cd "$(dirname "$0")"
action=${1:-check}
case "$action" in
    direct|enable|disable|check) ;;
    *) echo "Utilisation : sh deploy/demarrage.sh [check|direct|enable|disable]" >&2; exit 2 ;;
esac
if [ "$(id -u)" -eq 0 ]; then
    echo "Lance ce script depuis le compte de Pixel, sans sudo." >&2
    exit 1
fi

user=$(id -un)
service="pixel-curtain@$user.service"
unit=/etc/systemd/system/pixel-curtain@.service
flag="$HOME/.config/pixel/startup-direct"
direct() {
    mkdir -p "$HOME/.config/pixel"
    touch "$flag"
    echo "Au prochain lancement de Pixel, son visage remplacera le diagnostic."
}
if [ "$action" = direct ]; then direct; exit 0; fi
if [ "$action" = disable ]; then
    if [ -f "$unit" ]; then sudo systemctl disable --now "$service"; fi
    if [ -f /var/lib/pixel-quiet-boot.json ]; then sudo /usr/bin/python3 -I quiet_boot.py disable; fi
    rm -f "$flag"
    echo "Le lancement classique de Pixel est rétabli."
    exit
fi

/usr/bin/python3 -I quiet_boot.py check
# Do not enable a black screen if the local Pixel session isn't installed.
if ! systemctl is-enabled --quiet "pixel@$user.service" || ! grep -Fq '/deploy/kiosk.sh' "$HOME/.config/autostart/pixel-kiosk.desktop" 2>/dev/null; then
    echo "Installation de Pixel incomplète pour $user. Vérifie le service et le lancement automatique." >&2
    exit 1
fi
set -- /sys/class/backlight/*/brightness
guard=no
if [ "$#" -eq 1 ] && [ -w "$1" ] && [ -r "$1" ]; then
    guard=yes
    echo "Le rétroéclairage est accessible. Pixel pourra tenter de masquer le bureau pendant 60 s au maximum."
else
    echo "Aucun rétroéclairage unique accessible. Le bureau pourra rester visible avant Pixel."
fi
echo "Le logo interne Freenove peut apparaître avant Linux."
if [ "$action" = check ]; then exit 0; fi

sudo /usr/bin/python3 -I quiet_boot.py enable
direct
if [ "$guard" = yes ]; then
    sudo install -D -m 0644 curtain.py /usr/local/lib/pixel/curtain.py
    sudo install -m 0644 pixel-curtain@.service "$unit"
    sudo systemctl daemon-reload
    # Never start the guard from an already running desktop.
    sudo systemctl enable "$service"
elif [ -f "$unit" ]; then
    sudo systemctl disable "$service"
fi
