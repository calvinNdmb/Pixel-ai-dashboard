"""Raspberry Pi health: temperature, CPU, memory, Wi-Fi, uptime, screen brightness."""
import asyncio
import glob
import logging
import os
import socket
import time
from pathlib import Path

import psutil

log = logging.getLogger("pixel")
BACKLIGHT = "/sys/class/backlight"     # his screen's light; a test points it to a temporary folder
RUN = "/run"                           # where deploy/curtain.py notes the light it turned off, while it hides the desktop


def read(path, default=None):
    try:
        return Path(path).read_text().strip()
    except OSError:
        return default


def cpu_temp():
    t = read("/sys/class/thermal/thermal_zone0/temp")
    if t:
        return int(t) / 1000
    for entries in (psutil.sensors_temperatures() if hasattr(psutil, "sensors_temperatures") else {}).values():
        if entries:
            return entries[0].current
    return None


def wifi_dbm():
    for line in (read("/proc/net/wireless", "") or "").splitlines()[2:]:
        parts = line.split()
        if len(parts) > 3:
            return float(parts[3].rstrip("."))
    return None


def local_ip():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("192.0.2.1", 80))       # no packet is sent: this only picks the outgoing interface
            return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"


class System:
    def __init__(self, hub):
        self.hub = hub
        self.backlight = next(iter(glob.glob(BACKLIGHT + "/*")), None)
        # the light as it is now: a restart at night must not light the screen at full power later. At 0, deploy/curtain.py
        # is hiding the desktop: the light it will give back is taken (1.0 without its note), and nothing is written here
        level = self._hardware() or self._curtain()
        bright = min(1.0, max(0.3, round(level / self._top(), 1))) if level else 1.0
        writable = bool(self.backlight) and os.access(self.backlight + "/brightness", os.W_OK)
        hub.s["sys"] = {"temps": [], "cpus": [], "bright": bright, "hw_bright": writable, "noir": False, "host": socket.gethostname()}
        psutil.cpu_percent(None)

        @hub.action("sys.bright")
        async def bright(d=0.1, to=None):
            """d: a step up or down (the old keys); to: the brightness itself, 0.3 to 1."""
            s = hub.s["sys"]
            if to is None:
                v = round(min(1.0, max(0.3, s["bright"] + float(d))), 1)
            elif isinstance(to, (int, float)) and not isinstance(to, bool) and 0.3 <= to <= 1:
                v = round(float(to), 2)
            else:
                return
            s["bright"] = v
            s["hw_bright"] = self._write_backlight(s["bright"])

        @hub.action("sys.ecran")
        async def ecran(on=None):
            """Turns his screen's light off or back on (his page at night, « Écran noir »)."""
            if isinstance(on, bool):
                self.light(on)

        @hub.action("sys.boot")
        async def boot():
            hub.s["boot_at"] = time.time() * 1000

        @hub.action("sys.power")
        async def power(what="poweroff"):
            """Powers the Pi off or restarts it (quick menu). Needs the sudoers rule that install.sh adds; not in --demo."""
            if what not in ("poweroff", "reboot"):
                return
            hub.toast("EXTINCTION… À BIENTÔT" if what == "poweroff" else "REDÉMARRAGE…", 6000)
            if hub.demo:
                return
            hub.mark()
            await asyncio.sleep(1.5)                # the screens get the toast first
            proc = await asyncio.create_subprocess_exec("sudo", "-n", "/usr/bin/systemctl", what,
                                                        stdout=asyncio.subprocess.DEVNULL, stderr=asyncio.subprocess.PIPE)
            _, err = await proc.communicate()
            if proc.returncode:
                log.warning("sys.power %s failed: %s", what, err.decode(errors="replace").strip())
                hub.toast("IMPOSSIBLE : " + ("ÉTEINDRE" if what == "poweroff" else "REDÉMARRER") + " (relance sh deploy/install.sh)", 8000)

    def _top(self):
        try:
            return max(1, int(read(self.backlight + "/max_brightness", "255")))
        except (TypeError, ValueError):
            return 255

    def _hardware(self):
        """What the backlight says now, or None without one."""
        try:
            return int(read(self.backlight + "/brightness")) if self.backlight else None
        except (TypeError, ValueError):
            return None

    def _curtain(self):
        """The light deploy/curtain.py gives back when Pixel shows (the third word of its note), or None."""
        try:
            return int(Path(glob.glob(RUN + "/pixel-curtain-*/saved")[0]).read_text().split()[2])
        except (IndexError, OSError, ValueError):
            return None

    def light(self, on):
        s = self.hub.s["sys"]
        if on and not s["noir"] and self._hardware() != 0:
            return                              # already lit: left as it is
        s["noir"] = not on
        s["hw_bright"] = self._write_backlight(s["bright"])
        self.hub.mark()

    def close(self):
        """The server stops: the light it turned off is given back."""
        if self.hub.s["sys"]["noir"]:
            self.light(True)

    def _write_backlight(self, v):
        """Writes this brightness, or 0 while the screen is off (brightness 0 is really off on the Pi's panel)."""
        if not self.backlight:
            return False
        try:
            level = 0 if self.hub.s["sys"]["noir"] else max(1, round(self._top() * v))
            Path(self.backlight + "/brightness").write_text(str(level))
            return True
        except OSError:
            return False                        # no permission: the screen dims in software instead

    async def sample(self):
        s = self.hub.s["sys"]
        vm = psutil.virtual_memory()
        s.update(temp=cpu_temp(), cpu=psutil.cpu_percent(None), ram_used=vm.used, ram_total=vm.total, wifi=wifi_dbm(),
                 uptime=time.time() - psutil.boot_time(), disk=psutil.disk_usage("/").percent, ip=local_ip())
        s["temps"] = (s["temps"] + [s["temp"] or 0])[-60:]
        s["cpus"] = (s["cpus"] + [s["cpu"]])[-60:]
        if s["noir"] and (self.hub.s.get("reveil") or {}).get("ring"):
            self.light(True)                    # the alarm rings: seen even with no page open
        self.hub.mark()
