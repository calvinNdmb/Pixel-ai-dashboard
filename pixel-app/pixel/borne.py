"""Pixel's own Wi-Fi (« sa borne »): how a phone gives him the house's Wi-Fi when he is on no network at all.

NetworkManager makes the Pi an access point, « Pixel-XXXX », with a password of its own (data_dir/borne.json, 0600; the same
one every time, so an NFC tag written once stays good). His screen shows it as a QR code; the app joins it by itself from
that code or from the tag, then opens the /nfc page (pixel/nfc.py) at 10.42.0.1, where the house's network is chosen.

It opens:
  - when asked: Réglages → Wi-Fi → « Avec l’appli » (borne.ouvrir);
  - by itself, when he has had no network for 45 s, or 3 minutes when a network he knows is near (it may just be slow).
It closes when a network is chosen, when asked (borne.fermer), or when no phone came for a while: a Pi has one radio, so
while it is open he cannot find the house's Wi-Fi again by himself. Then he looks for a minute, and opens it again if need be.
The one radio also means that the networks around him are read just before it opens, and stay as they were until it closes.

The snapshot's wifi.borne: None (closed), or {ssid, cle, qr, page, auto}. The password is there for his screen to draw, as
the access code is in settings.qr; it opens nothing but this small network, and only while he has no other.
Its right is one more line in deploy/50-pixel-wifi.rules (deploy/install.sh): without it, `droit` is False and he says so.
"""
import asyncio
import ipaddress
import json
import logging
import os
import secrets
import time
from pathlib import Path

log = logging.getLogger("pixel")

NOM = "Pixel (son Wi-Fi)"                                    # the profile's name in NetworkManager
ADRESSE = "10.42.0.1"
DROIT = "org.freedesktop.NetworkManager.wifi.share.protected"
SEUL, PROCHE = 45, 180                                       # seconds without a network before it opens by itself
PERSONNE = {True: 180, False: 900}                           # opened by itself, or asked: closed after so long without a phone
CHERCHE = 60                                                 # …and this long to find a network he knows
PARTIR = 1.5                                                 # the page gets its answer before its network goes
LETTRES = "abcdefghjkmnpqrstuvwxyz23456789"                  # nothing that reads like something else


def identite(datadir):
    """His network's name and password, made once."""
    path = Path(datadir) / "borne.json"
    try:
        d = json.loads(path.read_text(encoding="utf-8"))
        if isinstance(d["ssid"], str) and d["ssid"].startswith("Pixel-") and isinstance(d["cle"], str) and 8 <= len(d["cle"]) <= 63:
            return d["ssid"], d["cle"]
    except (OSError, ValueError, KeyError, TypeError):
        pass
    d = {"ssid": "Pixel-" + "".join(secrets.choice(LETTRES) for _ in range(4)).upper(),
         "cle": "".join(secrets.choice(LETTRES) for _ in range(10))}
    try:
        fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(d, f)
    except OSError:
        log.warning("borne: borne.json not written: another password next time")
    return d["ssid"], d["cle"]


class Borne:
    def __init__(self, hub, wifi, datadir, qr, port=8080, cfg=None):
        self.hub, self.wifi, self.port = hub, wifi, port
        self.ssid, self.cle = identite(datadir)
        self.qr = qr(f"WIFI:T:WPA;S:{self.ssid};P:{self.cle};;")     # what a phone's own camera understands too
        self.seule = (cfg or {}).get("borne", True) is not False     # [wifi] borne = false: only when asked
        self.reseau = ipaddress.ip_network("127.0.0.0/8" if hub.demo else ADRESSE + "/24", strict=False)
        self.uuid, self.auto, self.avant = "", False, ""             # its profile; opened by itself; the profile he was on
        self.t0 = self.vu = self.pause = 0.0                         # opened at, a phone's last request, not again before
        self.verrou = asyncio.Lock()
        self.menage = False
        wifi.s.update(borne=None, droit=None)
        wifi.borne = self

        @hub.action("borne.ouvrir")
        async def ouvrir():
            """« Avec l’appli », on his screen."""
            wifi.spawn(self.ouvrir())

        @hub.action("borne.fermer")
        async def fermer():
            wifi.spawn(self.fermer())

    @property
    def ouverte(self):
        return bool(self.uuid)

    def dedans(self, remote):
        """This request comes from a phone on his own Wi-Fi: it was given the QR code or the tag."""
        try:
            ip = ipaddress.ip_address((remote or "").split("%")[0])
        except ValueError:
            return False
        if not self.ouverte or (getattr(ip, "ipv4_mapped", None) or ip) not in self.reseau:
            return False
        self.vu = time.time()
        return True

    def adresse_du_tag(self):
        """What the NFC tag holds: his page as before, and his own Wi-Fi for the app when that page does not answer."""
        return f"http://pixel.local:{self.port}/nfc?w={self.ssid}&p={self.cle}"

    # ---- open, close ----
    async def _droit(self):
        rc, out, _ = await self.wifi.nm("-t", "-f", "PERMISSION,VALUE", "general", "permissions")
        self.wifi.s["droit"] = rc == 0 and f"{DROIT}:yes" in out.splitlines()
        return self.wifi.s["droit"]

    async def ouvrir(self, auto=False, regarde=True):
        """True once it is up. regarde: read the networks around first (they cannot be read after)."""
        async with self.verrou:
            s = self.wifi.s
            if self.ouverte:
                return True
            if not s["ok"] or (s["job"] or {}).get("state") == "connecting":
                return False
            if not await self._droit():
                self.pause = time.time() + 3600
                log.warning("borne: Pixel may not make his own Wi-Fi (polkit): run sh deploy/install.sh again")
                if not auto:
                    self.hub.toast("Il me manque un droit sur le Pi : relance sh deploy/install.sh", 9000)
                self.hub.mark()
                return False
            if regarde:
                await self.wifi.read_known()
                await self.wifi.read_nets("yes")
            self.avant = next(iter(self.wifi.known.get(s["ssid"], [])), "")
            args = ["connection", "add", "type", "wifi", "con-name", NOM, "ssid", self.ssid, "connection.autoconnect", "no",
                    "802-11-wireless.mode", "ap", "802-11-wireless.band", "bg", "ipv4.method", "shared", "ipv4.addresses", ADRESSE + "/24",
                    "ipv6.method", "disabled", "wifi-sec.key-mgmt", "wpa-psk", "wifi-sec.psk", self.cle,
                    "wifi-sec.proto", "rsn", "wifi-sec.pairwise", "ccmp", "wifi-sec.group", "ccmp"]
            if self.wifi.ifname:
                args += ["ifname", self.wifi.ifname]
            rc, out, err = await self.wifi.nm(*args)
            m = self.wifi.uuid_dans(out)
            if rc == 0 and m:
                rc, out, err = await self.wifi.up(m)
                if rc:
                    await self.wifi.nm("connection", "delete", "uuid", m)
            if rc or not m:
                self.pause = time.time() + 300
                log.warning("borne: not opened (nmcli code %s): %s", rc, (err or out).strip()[:200].replace(self.cle, "…"))
                if not auto:
                    self.hub.toast("Je n'arrive pas à créer mon Wi-Fi. Choisis ton réseau ici.", 7000)
                self.hub.mark()
                return False
            self.uuid, self.auto, self.t0, self.vu = m, auto, time.time(), 0.0
            for n in s["nets"]:
                n["on"] = False
            s.update(ssid="", signal=0, online=s["eth"], offline_at=0 if s["eth"] else (s["offline_at"] or time.time() * 1000),
                     borne={"ssid": self.ssid, "cle": self.cle, "qr": self.qr, "page": f"{ADRESSE}:{self.port}/nfc", "auto": auto})
            log.info("borne: %s is open%s", self.ssid, " (no network)" if auto else "")
            self.hub.mark()
            return True

    async def _baisser(self):
        """The access point goes, its profile too. True if it was up."""
        async with self.verrou:
            if not self.ouverte:
                return False
            u, self.uuid = self.uuid, ""
            self.wifi.s["borne"] = None
            await self.wifi.nm("connection", "down", "uuid", u)
            await self.wifi.nm("connection", "delete", "uuid", u)
            log.info("borne: closed")
            self.hub.mark()
            return True

    async def fermer(self):
        """Closed without a network chosen: back to the one he was on."""
        if await self._baisser():
            self.pause = time.time() + CHERCHE
            if self.avant:
                await self.wifi.up(self.avant)
            await self.wifi.read_devices()
            self.hub.mark()

    # ---- a network was chosen (Wifi._join) ----
    async def laisser(self):
        """Gives the radio to the join. Returns what `reprendre` needs, or None when it was not open."""
        if not self.ouverte:
            return None
        auto = self.auto
        await asyncio.sleep(0 if self.hub.demo else PARTIR)
        await self._baisser()
        await self.wifi.read_nets("yes")                      # NetworkManager has to see the network again before joining it
        return {"auto": auto}

    async def reprendre(self, avant):
        """The join failed: his Wi-Fi again, for the phone to try once more."""
        if avant is not None:
            await self.ouvrir(auto=avant["auto"], regarde=False)

    # ---- by itself ----
    async def tick(self):
        """Every 5 s (server.py)."""
        s, t = self.wifi.s, time.time()
        if not s["ok"] or not s["perm"]:
            return
        if not self.menage:                                   # left open by a Pixel that stopped: closed
            self.menage = True
            if not self.ouverte:
                await self.wifi.nm("connection", "delete", "id", NOM)
        if self.ouverte:
            if (s["job"] or {}).get("state") == "connecting":
                return
            personne = t - max(self.t0, self.vu) > PERSONNE[self.auto]
            if (self.auto and s["eth"]) or (personne and (self.wifi.known or not self.auto)):
                await self.fermer()
            return
        if not self.seule or s["online"] or not s["offline_at"] or t < self.pause or (s["job"] or {}).get("state") == "connecting":
            return
        if t - s["offline_at"] / 1000 >= (PROCHE if any(n.get("known") for n in s["nets"]) else SEUL):
            await self.ouvrir(auto=True)


def setup(hub, wifi, datadir, qr, port=8080, cfg=None):
    """His own Wi-Fi: hub.s["wifi"]["borne"] and the borne.* actions; server.py calls .tick every 5 s."""
    return Borne(hub, wifi, datadir, qr, port, cfg)
