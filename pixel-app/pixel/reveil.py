"""Morning alarm on the Pi. Local clock, local sound, no browser or network required.

Independent of Pixel's character's bedtime and of any phone alarm. Day numbers
follow datetime.weekday(). The pending snooze and the ringing occurrence survive
a server restart. No wake-up by surprise if the Pi comes back hours later.
"""
import asyncio
import datetime as dt
import io
import json
import logging
import math
import os
import re
import shutil
import struct
import time
import wave
from functools import lru_cache

log = logging.getLogger("pixel.reveil")
SNOOZE = 300
RING_MAX = 15 * 60
LATE = 180
DAYS = ("lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim.")


def defaults():
    return {"times": ["07:00", "09:00"], "days": [], "last": "", "snooze": 0, "ring": 0, "version": 0}


def schedule(times, days):
    if (not isinstance(times, list) or len(times) != 2 or
            not all(isinstance(t, str) and re.fullmatch(r"(?:[01][0-9]|2[0-3]):[0-5][0-9]", t) for t in times)
            or not isinstance(days, list) or len(days) > 7
            or not all(type(d) is int and 0 <= d < 7 for d in days) or len(set(days)) != len(days)):
        raise ValueError("Horaires invalides")
    return {"times": times.copy(), "days": sorted(days)}


def occurrence(cfg, day):
    """First occurrence on a repeated hour. A skipped 02:15 becomes 03:15."""
    hh, mm = map(int, cfg["times"][int(day.weekday() >= 5)].split(":"))
    return int(dt.datetime.combine(day, dt.time(hh, mm)).timestamp())


def next_ring(cfg, now):
    if cfg["snooze"]:
        return cfg["snooze"]
    if not cfg["days"]:
        return None
    today = dt.date.fromtimestamp(now)
    for offset in range(8):
        day = today + dt.timedelta(days=offset)
        if day.weekday() in cfg["days"] and day.isoformat() != cfg["last"]:
            stamp = occurrence(cfg, day)
            if stamp >= now:
                return stamp
    return None


@lru_cache(maxsize=3)
def melody(level):
    """Short, soft-edged G-C-E motif. Each repeat is cancellable."""
    rate = 22050
    frames = bytearray()
    for note in (392, 523.25, 659.25, 523.25):
        for i in range(rate // 4):
            t = i / rate
            env = min(1, t * 80) * (1 - 4 * t) ** 2
            sample = (4500, 8500, 14000)[level] * env * math.sin(math.tau * note * t)
            frames.extend(struct.pack("<h", int(sample)))
    with io.BytesIO() as data:
        with wave.open(data, "wb") as w:
            w.setparams((1, 2, rate, 0, "NONE", "not compressed"))
            w.writeframes(frames)
        return data.getvalue()


async def play(level):
    # The system service runs as the desktop user, outside their graphical session.
    env = os.environ.copy()
    env.setdefault("XDG_RUNTIME_DIR", f"/run/user/{os.getuid()}")
    proc = await asyncio.create_subprocess_exec("aplay", "-q", "-", stdin=asyncio.subprocess.PIPE,
                                               stderr=asyncio.subprocess.DEVNULL, env=env)
    try:
        await asyncio.wait_for(proc.communicate(melody(level)), timeout=5)
        if proc.returncode:
            raise OSError("aplay")
    finally:
        if proc.returncode is None:
            try:
                proc.kill()
            except ProcessLookupError:
                pass
            await proc.wait()


class Alarm:
    def __init__(self, hub, datadir):
        self.hub = hub
        self.path = datadir / "reveil.json"
        self.cfg = defaults()
        self.issue = ""
        self.audio_error = False
        self.sound = None
        self.last_test = -100.
        try:
            state = json.loads(self.path.read_text())
            fields = schedule(state["times"], state["days"])
            if (not all(type(state[k]) is int and 0 <= state[k] < 10**11 for k in ("snooze", "ring", "version"))
                    or (state["ring"] and state["snooze"]) or not isinstance(state["last"], str)):
                raise ValueError
            if state["last"]:
                dt.date.fromisoformat(state["last"])
            self.cfg.update(fields, **{k: state[k] for k in ("last", "ring", "snooze", "version")})
        except FileNotFoundError:
            pass
        except (ValueError, KeyError, TypeError, OSError):
            self.issue = "Horaires illisibles. Vérifie le réveil puis enregistre-le."
            log.warning("Restauration impossible du réveil", exc_info=True)
        self.publish()
        hub.action("reveil.set")(self.configure)
        hub.action("reveil.stop")(self.stop)
        hub.action("reveil.snooze")(self.snooze)
        hub.action("reveil.test")(self.test)

    def active_ring(self, now):
        ring = self.cfg["ring"]
        return ring if 0 <= now - ring < RING_MAX else 0

    def publish(self):
        now = int(time.time())
        stamp = next_ring(self.cfg, now)
        local = dt.datetime.fromtimestamp(stamp) if stamp else None
        ring = self.active_ring(now)
        state = {**self.cfg, "next": local.strftime("%H:%M") if local else "",
                 "ring": ring, "clock": dt.datetime.fromtimestamp(now).strftime("%H:%M") if ring else "",
                 "day": DAYS[local.weekday()] if local else "", "error": self.issue,
                 "audio": "demo" if self.hub.demo else "error" if self.audio_error or not shutil.which("aplay") else "ready"}
        if self.hub.s.get("reveil") != state:
            self.hub.s["reveil"] = state
            self.hub.mark()

    def save(self, changes, *, settings=False):
        data = {**self.cfg, **changes, "version": self.cfg["version"] + 1}
        try:
            tmp = self.path.with_suffix(".tmp")
            tmp.write_text(json.dumps(data))
            tmp.chmod(0o600)
            tmp.replace(self.path)
            self.issue = ""
        except OSError:
            self.issue = "Écriture impossible sur le Pi. Vérifie la carte mémoire."
            log.warning("Écriture impossible du réveil", exc_info=True)
            if settings:
                self.publish()
                return
            # A full disk must not prevent ringing, postponing or stopping an alarm.
        self.cfg = data
        self.publish()

    async def configure(self, times, days, version):
        now = int(time.time())
        if self.active_ring(now) or type(version) is not int or self.cfg["version"] != version:
            return self.hub.toast("Les horaires ont changé. Rouvre le réveil.")
        try:
            changes = schedule(times, days)
        except ValueError:
            return self.hub.toast("Vérifie l’heure et les jours.")
        today = dt.date.fromtimestamp(now)
        # When editing today's alarm after it went off, setting a later time re-arms it.
        changes.update(ring=0, snooze=0, last=today.isoformat() if occurrence(changes, today) <= now else "")
        self.save(changes, settings=True)

    async def stop(self, ring):
        if ring and ring == self.cfg["ring"]:
            self.save({"ring": 0})
            self.silence()

    async def snooze(self, ring):
        if ring and ring == self.cfg["ring"]:
            self.save({"ring": 0, "snooze": int(time.time()) + SNOOZE})
            self.silence()

    def silence(self):
        if self.sound:
            self.sound.cancel()
            self.sound = None

    async def test(self):
        if (not self.cfg["ring"] and time.monotonic() - self.last_test >= 4 and not self.hub.demo
                and (not self.sound or self.sound.done())):
            self.last_test = time.monotonic()
            self.sound = asyncio.create_task(self.tune(preview=True))

    async def tune(self, preview=False):
        while preview or self.cfg["ring"]:
            level = 1 if preview else min(2, max(0, int(time.time() - self.cfg["ring"]) // 15))
            try:
                await play(level)
                self.audio_error = False
            except (OSError, asyncio.TimeoutError):
                if not self.audio_error:
                    log.warning("Réveil sans son. Vérifie aplay et l’enceinte du Pi.")
                self.audio_error = True
            self.publish()
            if preview:
                break
            await asyncio.sleep(2 - level * 0.6)

    async def tick(self):
        now = int(time.time())
        cfg = self.cfg
        if not (cfg["ring"] or cfg["snooze"] or cfg["days"]):
            return
        today = dt.date.fromtimestamp(now)
        # A Pi without a clock battery can start up earlier than its last saved
        # ring. Leave the occurrence on disk until the system clock catches up.
        if cfg["ring"] > now:
            self.silence()
            self.publish()
            return
        if cfg["ring"] and now - cfg["ring"] >= RING_MAX:
            self.silence()
            self.save({"ring": 0})
        elif not cfg["ring"]:
            due = (today.weekday() in cfg["days"] and cfg["last"] != today.isoformat()
                   and 0 <= now - occurrence(cfg, today) < LATE)
            if cfg["snooze"]:
                if now >= cfg["snooze"]:
                    # A snooze crossing midnight can coincide with the next day's alarm.
                    self.save({"ring": now if due or now - cfg["snooze"] < LATE else 0, "snooze": 0,
                               "last": today.isoformat() if due else cfg["last"]})
            elif due:
                self.save({"last": today.isoformat(), "ring": now})
        if self.cfg["ring"] and not self.hub.demo and (not self.sound or self.sound.done()):
            self.sound = asyncio.create_task(self.tune())
        self.publish()


def setup(hub, datadir):
    hub.reveil = Alarm(hub, datadir)
    return hub.reveil
