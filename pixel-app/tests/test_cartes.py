#!/usr/bin/env python3
"""« Cartes 3D » on the server (pixel/cartes.py):  python3 tests/test_cartes.py

Without a server: buying (enough coins or not, the skin of a theme), the games' daily ceiling, every check on what the phone
sends, a homework ticked, a broken cartes.json, the demo's example never saved, the hours of the weather, sys.bright.
On a real demo server (port 8480 or CARTES_PY_PORT): / and /ancien, with and without [ui] interface = "ancienne".
"""
import asyncio
import datetime as dt
import json
import os
import socket
import subprocess
import sys
import tempfile
from pathlib import Path

import aiohttp

APP = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(APP))
from pixel import boutique, cartes, system, weather  # noqa: E402
from pixel.state import Hub  # noqa: E402

PORT = int(os.environ.get("CARTES_PY_PORT") or 8480)
fails = []


def check(name, cond, info=""):
    print(("OK   " if cond else "FAIL ") + name + (f"  [{info}]" if info and not cond else ""))
    if not cond:
        fails.append(name)


class Clock:
    t = dt.datetime(2026, 11, 9, 9).timestamp()

    def __call__(self):
        return self.t


def pixel(tmp, demo=False):
    hub, clock = Hub({}, demo=demo), Clock()
    hub.boutique = boutique.Boutique(hub, tmp, clock)
    return hub, cartes.setup(hub, tmp, clock), clock


def said(hub):
    return (hub.s.get("toast") or {}).get("msg", "")


LESSON = {"day": 1, "date": "", "start": "08:00", "end": "09:00", "subject": "Maths"}
WORK = {"subject": "Maths", "date": "2026-11-10", "task": "Page 12"}
BUS = {"origin": "A", "destination": "B", "line": "4", "days": [1, 2], "times": ["07:25"]}


async def units():
    with tempfile.TemporaryDirectory() as tmp:
        hub, C, clock = pixel(tmp)
        s = lambda: hub.s["cartes"]
        check("a new start", s()["theme"] == "prune" and s()["skin"] == "violet" and s()["habit"] is None and s()["bus"] is None
              and s()["ecole"] is None and (s()["jeux"]["gagne"], s()["jeux"]["max"]) == (0, 30) and s()["jeux"]["jour"] == dt.date.fromtimestamp(clock.t).isoformat(), str(s()["jeux"]))
        await hub.dispatch("cartes.acheter", {"sorte": "habits", "id": "couronne"})
        check("not enough coins: a word, nothing taken", hub.boutique.pieces == 20 and s()["acquis"] == [] and "280" in said(hub), said(hub))
        await hub.dispatch("cartes.acheter", {"sorte": "habits", "id": "noeud"})
        check("not enough for 40 either", hub.boutique.pieces == 20 and s()["habit"] is None)
        hub.boutique.gagner(300, "labo")
        await hub.dispatch("cartes.acheter", {"sorte": "themes", "id": "neon"})
        check("a theme bought: paid, worn, its skin too", hub.boutique.pieces == 120 and s()["theme"] == "neon" and s()["skin"] == "nuit"
              and s()["acquis"] == ["skins:nuit", "themes:neon"] and hub.s["boutique"]["pieces"] == 120, str(s()))
        await hub.dispatch("cartes.acheter", {"sorte": "themes", "id": "neon"})
        check("bought once only", hub.boutique.pieces == 120)
        await hub.dispatch("cartes.regle", {"theme": "ocean"})
        check("a free theme puts its free skin", s()["theme"] == "ocean" and s()["skin"] == "mangue")
        await hub.dispatch("cartes.regle", {"theme": "poche", "skin": "rose", "habit": "couronne", "son": 999})
        check("what is not bought is refused, the volume is bounded", s()["theme"] == "ocean" and s()["skin"] == "mangue" and s()["habit"] is None and s()["son"] == 100)
        for bad in ({"theme": []}, {"skin": 3}, {"habit": {}}, {"son": "fort"}, {"x": 1}):
            await hub.dispatch("cartes.regle", bad)
        await hub.dispatch("cartes.acheter", {"sorte": [], "id": "x"})
        check("junk changes nothing", s()["theme"] == "ocean" and s()["son"] == 100 and hub.boutique.pieces == 120)
        for n in (0, 11, True, "5", 2.5):
            await hub.dispatch("cartes.jeu", {"n": n})
        check("a game pays 1 to 10", hub.boutique.pieces == 120)
        for _ in range(5):
            await hub.dispatch("cartes.jeu", {"n": 8})
        check("30 coins a day at the games", hub.boutique.pieces == 150 and s()["jeux"]["gagne"] == 30, str(s()["jeux"]))
        clock.t += 86400
        await C.atick()
        check("a new day: the count starts again", s()["jeux"]["gagne"] == 0)

        many = [dict(WORK, task=f"Page {i}") for i in range(450)]
        await hub.dispatch("cartes.agenda", {"bus": BUS, "ecole": {"lessons": [LESSON, dict(LESSON, start="25:00"), dict(LESSON, date="1999-01-01"),
                           dict(LESSON, subject="x" * 43), 5], "homework": [dict(WORK, task="y" * 241), dict(WORK, date="2026-02-30"), dict(WORK, evil="<x>")] + many,
                           "semaine": "Z", "vacances": [["2026-12-19", "2027-01-04"], ["2027-01-04", "2026-12-19"], "x"], "evil": 1}})
        e = s()["ecole"]
        check("the diary is checked: wrong lines out, lists at 400, nothing unknown kept", e["lessons"] == [LESSON] and len(e["homework"]) == 398
              and e["homework"][0] == WORK and e["semaine"] is None and e["vacances"] == [["2026-12-19", "2027-01-04"]] and "evil" not in e, str(e)[:300])
        check("the bus is kept, the diary dated", s()["bus"] == BUS and s()["maj"] == int(clock.t * 1000))
        clock.t += 7 * 86400
        await hub.dispatch("cartes.agenda", {"bus": BUS})
        check("a week later, a phone that has only a bus: the week A or B still counts from the diary's day", s()["maj"] == int((clock.t - 7 * 86400) * 1000))
        clock.t -= 7 * 86400
        vrai = {"date": "2026-11-10", "vu": 1.7e12, "heures": {"07:25": "07:29"}}
        ecrit = C.file.read_text(encoding="utf-8")
        await hub.dispatch("cartes.agenda", {"bus": dict(BUS, direct=dict(vrai, heures={"07:25": "07:29", "09:00": "09:01"}, evil=1))})
        check("the real time is shown, checked, and never written on the card", s()["bus"] == dict(BUS, direct=vrai) and C.file.read_text(encoding="utf-8") == ecrit)
        await hub.dispatch("cartes.agenda", {"bus": dict(BUS, direct=dict(vrai, heures={"07:25": None}))})
        check("a cancelled bus", s()["bus"]["direct"]["heures"] == {"07:25": None})
        for bad in (dict(vrai, date="x"), dict(vrai, vu=float("nan")), dict(vrai, vu=True), dict(vrai, heures=[]), "x"):
            await hub.dispatch("cartes.agenda", {"bus": dict(BUS, direct=bad)})
            check("a wrong real time is dropped, the bus stays", s()["bus"] == BUS)
        await hub.dispatch("cartes.agenda", {"bus": dict(BUS, direct=dict(vrai, heures={"07:25": "7h29"}))})
        check("a wrong hour is dropped", s()["bus"]["direct"]["heures"] == {})
        await hub.dispatch("cartes.agenda", {"bus": BUS})
        for bad in (dict(BUS, times=["7:25"]), dict(BUS, days=[8]), dict(BUS, origin="o" * 97), dict(BUS, days=[]), "x", 3):
            await hub.dispatch("cartes.agenda", {"bus": bad})
        await hub.dispatch("cartes.agenda", {"ecole": {"lessons": 1}})
        check("a wrong bus or diary leaves the old one", s()["bus"] == BUS and s()["ecole"] == e)
        await hub.dispatch("cartes.agenda", {"bus": dict(BUS, line="\ud800 4")})
        json.dumps(hub.s["cartes"], ensure_ascii=False).encode()          # half a character would stop every screen
        check("no half character in the state", s()["bus"]["line"] == "4")
        await hub.dispatch("cartes.devoir", {"cle": "2026-11-10|Maths|Page 3", "fait": True})
        check("a homework ticked", [h["task"] for h in s()["ecole"]["homework"] if h.get("done")] == ["Page 3"])
        _, C2, clock2 = pixel(tmp)
        check("kept across a restart", C2.ecole == C.ecole and C2.bus == C.bus and C2.theme == "ocean" and C2.acquis == C.acquis and C2.coches == {"2026-11-10|Maths|Page 3": True})
        phone = {"lessons": [LESSON], "homework": [WORK, dict(WORK, task="Page 3")]}
        done = lambda: [h["task"] for h in s()["ecole"]["homework"] if h.get("done")]
        await hub.dispatch("cartes.agenda", {"ecole": phone})
        check("the phone's next diary does not untick it", done() == ["Page 3"] and s()["coches"] == {"2026-11-10|Maths|Page 3": True}, str(s()["coches"]))
        await hub.dispatch("cartes.agenda", {"ecole": {"lessons": [LESSON], "homework": [WORK, dict(WORK, task="Page 3", done=True)]}})
        check("the phone knows it now", done() == ["Page 3"] and s()["coches"] == {})
        await hub.dispatch("cartes.agenda", {"ecole": phone})
        check("then the phone may untick it", done() == [] and s()["coches"] == {})
        await hub.dispatch("cartes.devoir", {"cle": "2026-11-10|Maths|Page 3", "fait": True})
        await hub.dispatch("cartes.agenda", {"ecole": {"lessons": [], "homework": [WORK]}})
        check("a homework gone from the phone's diary is forgotten", s()["coches"] == {} and len(s()["ecole"]["homework"]) == 1)
        await hub.dispatch("cartes.agenda", {"ecole": phone})
        await hub.dispatch("cartes.devoir", {"cle": "2026-11-10|Maths|Page 3", "fait": False})
        check("and unticked", not any(h.get("done") for h in s()["ecole"]["homework"]))
        await hub.dispatch("cartes.agenda", {"bus": None})
        check("null erases, a key left out changes nothing", s()["bus"] is None and s()["ecole"] is not None)

    for junk in ("{", "[1]", "null", "\x00\xff", "[" * 100000, '{"acquis": 3, "son": 1e999, "maj": "x", "gagne": -4, "bus": [], "ecole": {"lessons": null}, "theme": {}}'):
        with tempfile.TemporaryDirectory() as tmp:
            (Path(tmp) / "cartes.json").write_text(junk, encoding="utf-8")
            hub, C, _ = pixel(tmp)
            check(f"a broken cartes.json never stops him: {junk[:20]!r}", hub.s["cartes"]["theme"] == "prune" and hub.s["cartes"]["bus"] is None)

    with tempfile.TemporaryDirectory() as tmp:
        hub, C, _ = pixel(tmp, demo=True)
        e = hub.s["cartes"]["ecole"]
        check("demo: an example bus and diary", hub.s["cartes"]["bus"]["line"] == "4" and len(e["homework"]) == 3 and e == cartes.ecole(e))
        await hub.dispatch("cartes.regle", {"son": 10})
        saved = json.loads((Path(tmp) / "cartes.json").read_text())
        check("never saved", saved["bus"] is None and saved["ecole"] is None)
        _, C2, _ = pixel(tmp)
        check("never outside --demo", C2.bus is None and C2.ecole is None)

    hours = {"time": [f"2026-11-{9 + i // 24:02d}T{i % 24:02d}:00" for i in range(72)], "temperature_2m": [5.6] * 72,
             "weather_code": [61] * 72, "precipitation_probability": [None] + [80] * 71}
    h = weather.heures(hours, "2026-11-09T16:45")
    check("24 hours from the current one", len(h) == 24 and h[0] == {"h": 16, "t": 6, "kind": "pluie", "pluie": 80} and h[-1]["h"] == 15, str(h[:1]))
    check("demo weather has them too", len(weather.demo()["heures"]) == 24)

    hub = Hub({}, demo=True)
    system.System(hub)
    await hub.dispatch("sys.bright", {"to": 0.6})
    a = hub.s["sys"]["bright"]
    for bad in (2, 0, "1", float("nan")):
        await hub.dispatch("sys.bright", {"to": bad})
    await hub.dispatch("sys.bright", {"d": 0.1})
    check("sys.bright: to=0.6, wrong values refused, steps as before", a == 0.6 and hub.s["sys"]["bright"] == 0.7, str(hub.s["sys"]["bright"]))


async def addresses(interface):
    with tempfile.TemporaryDirectory() as tmp:
        cfg = Path(tmp) / "config.toml"
        cfg.write_text(f'data_dir = "{tmp}"\n[ui]\ninterface = "{interface}"\n')
        srv = subprocess.Popen([sys.executable, str(APP / "server.py"), "--demo", "--host", "127.0.0.1", "--port", str(PORT), "--config", str(cfg)],
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, cwd=str(APP))
        try:
            for _ in range(100):
                with socket.socket() as sk:
                    if not sk.connect_ex(("127.0.0.1", PORT)):
                        break
                await asyncio.sleep(0.1)
            old = (APP / "web" / "index.html").read_text()
            new = APP / "web" / "cartes" / "index.html"
            want = new.read_text() if interface == "cartes" and new.exists() else old
            async with aiohttp.ClientSession() as http:
                for path, text in (("/?kiosk=1", want), ("/ancien", old), ("/ancien?t=x", old)):
                    async with http.get(f"http://127.0.0.1:{PORT}{path}") as r:
                        check(f"[{interface}] {path}", r.status == 200 and await r.text() == text and r.headers["Cache-Control"] == "no-cache", str(r.status))
                async with http.ws_connect(f"http://127.0.0.1:{PORT}/ws") as ws:
                    d = (await ws.receive_json(timeout=5))["data"]
                    check(f"[{interface}] the state: cartes, the coins, the hours; no old shop", d["cartes"]["bus"]["line"] == "4"
                          and d["boutique"]["pieces"] == 20 and len(d["weather"]["heures"]) == 24 and "look" not in d)
        finally:
            srv.terminate()
            srv.wait()


async def main():
    await units()
    with socket.socket() as sk:
        busy = not sk.connect_ex(("127.0.0.1", PORT))
    if busy:
        check(f"port {PORT} is free (CARTES_PY_PORT=… for another)", False)
    else:
        for interface in ("cartes", "ancienne"):
            await addresses(interface)


if __name__ == "__main__":
    asyncio.run(main())
    print("\n%d failure(s)" % len(fails))
    sys.exit(1 if fails else 0)
