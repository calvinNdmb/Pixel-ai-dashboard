"""Pixel's own Wi-Fi (pixel/borne.py), with the pretend NetworkManager and no server:   python3 tests/test_borne.py

- its name and password: made once, kept in a private file, in the QR code and on the tag;
- opened when asked, closed when asked: back on the network he was on, nothing left behind;
- by itself without a network, not with a cable, later when a network he knows is near, closed when no phone comes;
- a network chosen from the phone: his Wi-Fi closes, he joins; a wrong password opens it again; the list stays while it is open;
- who is « on his Wi-Fi »; no right (the polkit rule): said, never open; his password never in the log.
"""
import asyncio
import json
import logging
import os
import stat
import sys
import tempfile
import time
from pathlib import Path

APP = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(APP))
from pixel import borne, wifi  # noqa: E402
from pixel.state import Hub  # noqa: E402

fails, lines = [], []


def check(name, cond, info=""):
    print(("OK   " if cond else "FAIL ") + name + (f"  [{info}]" if info and not cond else ""))
    if not cond:
        fails.append(name)


class Logs(logging.Handler):
    def emit(self, record):
        lines.append(record.getMessage())


async def neuf(tmp, **demo):
    hub = Hub({}, True)
    w = wifi.Wifi(hub, {}, wifi.DemoNM(**demo))
    b = borne.setup(hub, w, tmp, lambda url: [url], 8080)
    await w.poll()
    return hub, w, b


async def fini(w):
    for _ in range(400):
        if not w.tasks:
            return
        await asyncio.sleep(0.01)
    raise AssertionError("une tâche ne finit pas")


def seul(w, depuis):
    """No network since `depuis` seconds."""
    w.run.active = None
    w.s.update(online=False, ssid="", offline_at=(time.time() - depuis) * 1000)


async def run(tmp):
    hub, w, b = await neuf(tmp)
    f = Path(tmp) / "borne.json"
    check("a name and a password, kept in a private file", b.ssid.startswith("Pixel-") and len(b.cle) == 10 and json.loads(f.read_text())["cle"] == b.cle
          and (os.name == "nt" or stat.S_IMODE(f.stat().st_mode) == 0o600))
    check("the same ones next time", borne.identite(tmp) == (b.ssid, b.cle))
    check("the QR code: a Wi-Fi network, as a phone's camera reads it", b.qr == [f"WIFI:T:WPA;S:{b.ssid};P:{b.cle};;"], b.qr)
    check("the tag: his page, and his Wi-Fi", b.adresse_du_tag() == f"http://pixel.local:8080/nfc?w={b.ssid}&p={b.cle}")
    check("closed at first", w.s["borne"] is None and not b.ouverte and not b.dedans("127.0.0.1"))

    avant, profils = w.run.active, len(w.run.profiles)
    await hub.dispatch("borne.ouvrir")
    await fini(w)
    s = w.s["borne"]
    check("asked: open, with what his screen draws", b.ouverte and s and s["ssid"] == b.ssid and s["qr"] == b.qr and s["auto"] is False, s)
    check("…he is on no network, the list as it was", not w.s["online"] and w.s["ssid"] == "" and len(w.s["nets"]) == 5 and not any(n["on"] for n in w.s["nets"]))
    await w.poll()
    check("…and still so after he looks around", not w.s["online"] and len(w.s["nets"]) == 5 and w.s["borne"])
    check("a phone on his Wi-Fi, and one that is not", b.dedans("127.0.0.1") and not b.dedans("192.168.1.20") and not b.dedans("") and not b.dedans("n'importe quoi"))
    await hub.dispatch("borne.fermer")
    await fini(w)
    check("closed: back on his network, nothing left behind", w.s["borne"] is None and w.run.active == avant and len(w.run.profiles) == profils, w.run.profiles)

    await hub.dispatch("borne.ouvrir")
    await fini(w)
    await hub.dispatch("wifi.connect", {"ssid": "Les voisins:5G", "password": "mauvais-mdp"})
    await fini(w)
    check("a wrong password: said, and his Wi-Fi is open again", w.s["job"]["code"] == "password" and b.ouverte and w.s["borne"], w.s["job"])
    await hub.dispatch("wifi.connect", {"ssid": "Les voisins:5G", "password": "voisins123"})
    await fini(w)
    check("the right one: joined, his Wi-Fi closed", w.s["job"]["state"] == "ok" and not b.ouverte and w.s["borne"] is None and w.s["ssid"] == "Les voisins:5G", w.s["job"])
    check("…and no access point left in the profiles", not any(p["mode"] == "ap" for p in w.run.profiles.values()))

    hub, w, b = await neuf(tmp)
    seul(w, 20)
    await b.tick()
    check("no network for 20 s: he waits", not b.ouverte)
    seul(w, 60)
    await b.tick()
    check("…for a minute, one he knows is near: he waits still", not b.ouverte)
    seul(w, 200)
    await b.tick()
    check("…for 3 minutes: it opens by itself", b.ouverte and w.s["borne"]["auto"] is True)
    b.t0 -= 170
    b.dedans("127.0.0.1")
    b.t0 -= 60
    await b.tick()
    check("a phone is there: it stays", b.ouverte)
    b.vu -= 200
    await b.tick()
    check("nobody for 3 minutes: it closes, he goes back to the network he knows", not b.ouverte and b.pause > time.time())
    seul(w, 500)
    await b.tick()
    check("…and gives himself a minute to find it", not b.ouverte)
    b.pause = 0
    w.run.eth = True
    w.s["online"] = True
    await b.tick()
    check("with a cable: never by itself", not b.ouverte)

    hub, w, b = await neuf(tmp)
    w.run.profiles.clear()
    w.run.nets.clear()
    seul(w, 50)
    await w.poll()
    w.s["offline_at"] = (time.time() - 50) * 1000
    await b.tick()
    check("a new house, nothing he knows: open after 45 s", b.ouverte)
    b.t0 -= 4000
    await b.tick()
    check("…and it stays open: nothing else to look for", b.ouverte)

    hub, w, b = await neuf(tmp)
    b.seule = False
    seul(w, 999)
    await b.tick()
    check("[wifi] borne = false: not by itself", not b.ouverte)

    hub, w, b = await neuf(tmp)
    w.run.add(borne.NOM, b.ssid, b.cle, "ap")
    await b.tick()
    check("one left by a Pixel that stopped: taken away", not any(p["name"] == borne.NOM for p in w.run.profiles.values()))

    hub, w, b = await neuf(tmp, perm=False)
    await hub.dispatch("borne.ouvrir")
    await fini(w)
    check("without the right: said, not open", not b.ouverte and w.s["droit"] is False and "install.sh" in (hub.s["toast"] or {}).get("msg", ""), hub.s["toast"])
    check("his password is not in the log", not any(b.cle in ln for ln in lines), lines)


def pieces():
    rule = (APP / "deploy" / "50-pixel-wifi.rules").read_text(encoding="utf-8")
    inst = (APP / "deploy" / "install.sh").read_text(encoding="utf-8")
    srv = (APP / "server.py").read_text(encoding="utf-8")
    check("the polkit rule has the right, install.sh the DHCP server", f'"{borne.DROIT}"' in rule and "dnsmasq-base" in inst)
    check("server.py: started, and looked at every 5 s", "borne.setup" in srv and "hub.every(5, ap.tick)" in srv)


def main():
    logging.getLogger("pixel").addHandler(Logs())
    logging.getLogger("pixel").setLevel(logging.DEBUG)
    with tempfile.TemporaryDirectory() as tmp:
        asyncio.run(run(tmp))
    pieces()
    print(f"\n{len(fails)} failure(s)")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
