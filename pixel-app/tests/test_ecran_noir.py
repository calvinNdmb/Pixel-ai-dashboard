"""His screen's light off at night (sys.ecran), on a fake backlight folder: what is written, at start, the alarm, a key, the stop.

    python3 tests/test_ecran_noir.py        (from pixel-app)"""
import asyncio
import json
import signal
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import aiohttp

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE))
from pixel import system  # noqa: E402
from pixel.deck import Deck  # noqa: E402
from pixel.state import Hub  # noqa: E402

rate = 0


def ok(nom, bon, plus=""):
    global rate
    print(f"{'ok  ' if bon else 'RATÉ'} {nom}{'' if bon else ' : ' + str(plus)}")
    rate += not bon


def dalle(valeur, haut=255):
    """A backlight folder as under /sys/class: (the folder to give System, its brightness file)."""
    racine = Path(tempfile.mkdtemp())
    d = racine / "dsi"
    d.mkdir()
    (d / "max_brightness").write_text(f"{haut}\n")
    (d / "brightness").write_text(f"{valeur}\n")
    return racine, d / "brightness"


def neuf(valeur, haut=255):
    racine, f = dalle(valeur, haut)
    system.BACKLIGHT = str(racine)
    hub = Hub({}, True)
    return hub, system.System(hub), f


def lu(f):
    return int(f.read_text())


async def lumiere():
    hub, sy, f = neuf(153)
    s = hub.s["sys"]
    ok("au démarrage : la lumière de la dalle est lue, rien n'est écrit", s["bright"] == 0.6 and s["hw_bright"] and not s["noir"] and f.read_text() == "153\n", (s, f.read_text()))
    await hub.dispatch("sys.ecran", {"on": False})
    ok("éteindre écrit 0", lu(f) == 0 and s["noir"], (lu(f), s["noir"]))
    await hub.dispatch("sys.bright", {"to": 0.8})
    ok("régler la lumière dans le noir : retenue, la dalle reste à 0", s["bright"] == 0.8 and lu(f) == 0 and s["hw_bright"], (s["bright"], lu(f)))
    for faux in (1, 0, "true", None):
        await hub.dispatch("sys.ecran", {"on": faux})
    await hub.dispatch("sys.ecran", {})
    ok("autre chose qu'un vrai booléen : ignoré", lu(f) == 0 and s["noir"], (lu(f), s["noir"]))
    await hub.dispatch("sys.ecran", {"on": True})
    ok("rallumer remet la bonne valeur", lu(f) == 204 and not s["noir"], lu(f))
    f.write_text("90\n")
    await hub.dispatch("sys.ecran", {"on": True})
    ok("un écran déjà allumé n'est pas touché", lu(f) == 90, lu(f))
    f.write_text("0\n")
    await hub.dispatch("sys.ecran", {"on": True})
    ok("à 0 sans que le serveur le sache : il est rallumé", lu(f) == 204, lu(f))

    system.RUN = tempfile.mkdtemp()
    hub, sy, f = neuf(0)
    ok("0 au démarrage, sans rideau : on garde 1.0 et on n'écrit pas", hub.s["sys"]["bright"] == 1.0 and f.read_text() == "0\n", (hub.s["sys"], f.read_text()))
    note = Path(system.RUN) / "pixel-curtain-pixel" / "saved"
    note.parent.mkdir()
    for texte, attendu in (("25 1234 76 72.9\n", 0.3), ("25 1234 178 72.9\n", 0.7), ("", 1.0), ("25 1234 x 72.9\n", 1.0)):
        note.write_text(texte)
        hub, sy, f = neuf(0)
        ok(f"0 au démarrage, derrière le rideau ({texte.strip() or 'note vide'}) : {attendu}, et on n'écrit pas", hub.s["sys"]["bright"] == attendu and f.read_text() == "0\n", (hub.s["sys"], f.read_text()))
    note.write_text("25 1234 76 72.9\n")
    hub, sy, f = neuf(153)
    ok("le rideau est levé : la dalle seule compte", hub.s["sys"]["bright"] == 0.6, hub.s["sys"])
    hub, sy, f = neuf(12)
    ok("une lumière très basse : pas sous 0.3", hub.s["sys"]["bright"] == 0.3 and lu(f) == 12, hub.s["sys"]["bright"])

    hub, sy, f = neuf(255)
    hub.s["reveil"] = {"ring": 0}
    await hub.dispatch("sys.ecran", {"on": False})
    await sy.sample()
    ok("pas de réveil : il reste éteint", lu(f) == 0, lu(f))
    hub.s["reveil"] = {"ring": int(time.time())}
    await sy.sample()
    ok("le réveil sonne : le serveur rallume de lui-même", lu(f) == 255 and not hub.s["sys"]["noir"], lu(f))

    hub, sy, f = neuf(255)
    dk = Deck(hub, {})
    ouvert = []

    @hub.action("screen.show")
    async def show(screen):
        ouvert.append(screen)

    hub.s["screen"] = "veille"
    await dk.press(0)
    ok("une touche est notée, même écran allumé", hub.s["sys"]["touche"] > 0 and lu(f) == 255, hub.s["sys"])
    await hub.dispatch("sys.ecran", {"on": False})
    ouvert.clear()
    await dk.press(3)
    ok("dans le noir, une touche rallume, puis fait son travail", lu(f) == 255 and ouvert == ["visage"], (lu(f), ouvert))

    hub, sy, f = neuf(255)
    sy.close()
    ok("à l'arrêt, écran allumé : rien n'est écrit", f.read_text() == "255\n", f.read_text())
    await hub.dispatch("sys.ecran", {"on": False})
    sy.close()
    ok("à l'arrêt, écran éteint : la lumière est rendue", lu(f) == 255, lu(f))


async def arret(signe):
    """The real server, stopped while the screen is off."""
    racine, f = dalle(128)
    data = Path(tempfile.mkdtemp())
    (data / "config.toml").write_text(f'data_dir = "{data}"\n[security]\ntoken = "essai"\n')
    with socket.socket() as sk:
        sk.bind(("127.0.0.1", 0))
        port = sk.getsockname()[1]
    code = f"import sys; sys.path.insert(0, '.'); from pixel import system; system.BACKLIGHT = {str(racine)!r}; import server; server.main()"
    srv = subprocess.Popen([sys.executable, "-c", code, "--demo", "--host", "127.0.0.1", "--port", str(port), "--config", str(data / "config.toml")],
                           cwd=str(HERE), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(100):
            with socket.socket() as sk:
                if not sk.connect_ex(("127.0.0.1", port)):
                    break
            await asyncio.sleep(0.1)
        async with aiohttp.ClientSession() as http:
            async with http.ws_connect(f"http://127.0.0.1:{port}/ws?t=essai") as ws:
                await ws.send_str(json.dumps({"action": "sys.ecran", "args": {"on": False}}))
                for _ in range(50):
                    if lu(f) == 0:
                        break
                    await asyncio.sleep(0.1)
        eteint = lu(f) == 0
        srv.send_signal(signe)
        fin = srv.wait(timeout=10)
        ok(f"{signe.name} dans le noir : la lumière revient, et le serveur s'arrête", eteint and lu(f) == 128 and (signe != signal.SIGTERM or fin == -signe), (eteint, lu(f), fin))
    finally:
        if srv.poll() is None:
            srv.kill()
            srv.wait()


async def main():
    await lumiere()
    await arret(signal.SIGTERM)
    await arret(signal.SIGINT)


asyncio.run(main())
print(f"{rate} raté(s)" if rate else "tout va bien")
sys.exit(1 if rate else 0)
