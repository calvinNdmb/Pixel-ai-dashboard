"""Pixel's updates (pixel/maj.py), with real git folders in a temporary place and no server:   python3 tests/test_maj.py

- looking: up to date, novelties (their titles), only the phone's app or the docs changed (nothing for him), no Internet;
- installing: main's files are there, on whatever branch his folder is, and he starts again;
- nothing made by hand is ever overwritten: a file changed on the Pi, a new one with the same name, commits of its own;
- a version that cannot be loaded, or a missing piece (pip): the version before is back, and that one is not offered again;
- a version that does not hold: back after 3 starts; one that holds: kept; a copy cut short by a power cut: undone;
- what is left to do (restart the Pi, run install.sh again); not a clone; the timer; --demo; what a log may show.
"""
import asyncio
import json
import logging
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

APP = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(APP))
from pixel import maj  # noqa: E402
from pixel.state import Hub  # noqa: E402

fails, lines, relances = [], [], []
G = {**os.environ, "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t",
     "GIT_CONFIG_GLOBAL": "/dev/null", "GIT_CONFIG_SYSTEM": "/dev/null"}
os.environ.update({k: G[k] for k in ("GIT_CONFIG_GLOBAL", "GIT_CONFIG_SYSTEM")})


def check(name, cond, info=""):
    print(("OK   " if cond else "FAIL ") + name + (f"  [{info}]" if info != "" and not cond else ""))
    if not cond:
        fails.append(name)


class Logs(logging.Handler):
    def emit(self, record):
        lines.append(record.getMessage())


def g(ou, *a):
    return subprocess.run(["git", *a], cwd=ou, env=G, check=True, capture_output=True, text=True).stdout.strip()


class Monde:
    """github: the repository's main, as it is written; pi: his clone, with its data folder."""
    def __init__(self, tmp):
        self.t = Path(tempfile.mkdtemp(dir=tmp))
        self.hub_, self.pi, self.data = self.t / "github", self.t / "pi", self.t / "data"
        self.data.mkdir()
        self.hub_.mkdir()
        g(self.hub_, "init", "-q", "-b", "main")
        self.pousse("Le début", {"pixel-app/server.py": "VERSION = 1\n", "pixel-app/web/a.js": "un", "pixel-app/requirements.txt": "",
                                 "pixel-app/deploy/kiosk.sh": "#", "pixel-app/deploy/install.sh": "#", "pixel-mobile/app.ts": "1", "README.md": "lis"})
        g(self.t, "clone", "-q", str(self.hub_), str(self.pi))
        self.app = self.pi / "pixel-app"
        maj.APP = self.app
        relances.clear()

    def pousse(self, titre, fichiers):
        for f, t in fichiers.items():
            p = self.hub_ / f
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(t)
        g(self.hub_, "add", "-A")
        g(self.hub_, "commit", "-qm", titre)
        return g(self.hub_, "rev-parse", "HEAD")

    @property
    def tete(self):
        return g(self.pi, "rev-parse", "HEAD")

    @property
    def note(self):
        return maj.Note(self.data).lit()

    def lit(self, f):
        p = self.pi / f
        return p.read_text() if p.exists() else None

    def neuf(self, demo=False, **cfg):
        self.hub = Hub({}, demo)
        self.m = maj.setup(self.hub, cfg, self.data, lambda: relances.append("lumière"))
        return self.m.s

    async def fait(self, action):
        await self.hub.dispatch("maj." + action)
        return self.m.s


async def chercher(tmp):
    w = Monde(tmp)
    s = w.neuf()
    check("his version is his commit, with its date", s["ok"] and s["version"] == w.tete[:12] and abs(s["date"] / 1000 - time.time()) < 60, s)
    await w.fait("chercher")
    check("nothing new: up to date", s["etat"] == "ajour" and s["n"] == 0, s)
    w.pousse("L'appli du téléphone", {"pixel-mobile/app.ts": "2", "README.md": "lis bien", "pixel-app/README.md": "x", "pixel-app/tests/t.py": "x"})
    await w.fait("chercher")
    check("only the phone's app, the tests and the docs: nothing for him", s["etat"] == "ajour", s)
    for i in range(4):
        w.pousse(f"Nouveauté {i}", {"pixel-app/web/a.js": f"v{i}"})
    await w.fait("chercher")
    check("novelties: how many, and the last three titles", s["etat"] == "dispo" and s["n"] == 4 and s["nouv"] == ["Nouveauté 3", "Nouveauté 2", "Nouveauté 1"], s)
    check("looking changes nothing in his folder", w.lit("pixel-app/web/a.js") == "un" and g(w.pi, "status", "--porcelain") == "")
    os.rename(w.hub_, w.t / "parti")
    await w.m.seul()
    check("by himself without Internet: silent, he still knows what waits", s["etat"] == "dispo" and s["n"] == 4, s)
    await w.fait("chercher")
    check("asked without Internet: said", s["etat"] == "erreur" and "GitHub" in s["msg"], s)
    w.hub.s["wifi"] = {"online": False}
    await w.fait("chercher")
    check("and when it is his Wi-Fi: said too", "Internet" in s["msg"], s)
    os.rename(w.t / "parti", w.hub_)
    s = w.neuf(auto=False)
    await w.m.seul()
    check("[maj] auto = false: he never looks by himself", s["etat"] == "", s)
    g(w.pi, "remote", "set-url", "origin", "https://moi:secret@127.0.0.1:1/depot.git")
    lines.clear()
    await w.fait("chercher")
    check("an address with a password never goes in the log whole", s["etat"] == "erreur" and lines and not any("secret" in ln for ln in lines), lines)


async def installer(tmp):
    w = Monde(tmp)
    g(w.pi, "checkout", "-q", "-b", "une-autre-branche")
    s, avant = w.neuf(), w.tete
    neuf = w.pousse("Mieux", {"pixel-app/web/a.js": "deux", "pixel-app/web/b.js": "neuf"})
    w.hub.s["timer"]["running"] = True
    await w.fait("chercher")
    await w.fait("installer")
    check("not while the timer runs: said", w.tete == avant and "minuteur" in w.hub.s["toast"]["msg"] and s["etat"] == "dispo", s)
    w.hub.s["timer"]["running"] = False
    await w.fait("installer")
    check("installed, on whatever branch his folder is", w.tete == neuf and w.lit("pixel-app/web/a.js") == "deux" and w.lit("pixel-app/web/b.js") == "neuf")
    check("the screen's light is given back, then he starts again", relances == ["lumière", "relance"] and s["etat"] == "redemarre", relances)
    check("the version before is remembered", w.note.get("etat") == "essai" and w.note["avant"] == avant, w.note)
    await w.fait("installer")
    check("touched twice: once is enough", len(relances) == 2, relances)
    check("a start on trial goes on", maj.reprendre(w.data) is False and w.note["essais"] == 1)
    maj.SUR = 0.05
    s = w.neuf()
    await asyncio.sleep(0.2)
    check("it holds: kept, and said", not w.note.get("etat") and s["etat"] == "ajour" and "à jour" in w.hub.s["toast"]["msg"] and s["afaire"] == "", (w.note, s))
    check("after that, a start changes nothing", maj.reprendre(w.data) is False and w.tete == neuf)
    w.pousse("Le lanceur", {"pixel-app/deploy/kiosk.sh": "# 2"})
    await w.fait("installer")
    s = w.neuf()
    await asyncio.sleep(0.2)
    check("kiosk.sh changed: the Pi is to be restarted", s["afaire"] == "redemarrer", s)
    w.pousse("Le service", {"pixel-app/deploy/install.sh": "# 2"})
    await w.fait("installer")
    s = w.neuf()
    await asyncio.sleep(0.2)
    check("install.sh changed: it is to be run again", s["afaire"] == "installer", s)
    (w.data / maj.INSTALL).unlink()
    await w.fait("chercher")
    check("once it has run: nothing left", s["afaire"] == "", s)


async def a_la_main(tmp):
    w = Monde(tmp)
    s, avant = w.neuf(), w.tete
    (w.app / "web/a.js").write_text("à moi")
    w.pousse("Mieux", {"pixel-app/web/a.js": "deux", "pixel-app/web/c.js": "trois"})
    await w.fait("installer")
    check("a file changed by hand: nothing overwritten, and said", s["etat"] == "erreur" and "main" in s["msg"] and w.lit("pixel-app/web/a.js") == "à moi" and w.tete == avant
          and w.lit("pixel-app/web/c.js") is None and not relances and not w.note.get("etat"), s)
    g(w.pi, "checkout", "-q", "--", ".")
    (w.app / "web/c.js").write_text("à moi aussi")
    await w.fait("installer")
    check("a new file with the same name: the same", s["etat"] == "erreur" and w.lit("pixel-app/web/c.js") == "à moi aussi" and w.tete == avant and not relances, s)
    (w.app / "web/c.js").unlink()
    (w.app / "server.py").write_text("VERSION = 1  # à moi\n")
    await w.fait("installer")
    check("a file changed by hand that main left alone: kept, the rest comes", w.lit("pixel-app/server.py").endswith("à moi\n") and w.lit("pixel-app/web/a.js") == "deux" and relances, s)
    w = Monde(tmp)
    s = w.neuf()
    (w.app / "web/a.js").write_text("mon commit")
    g(w.pi, "commit", "-qam", "à moi")
    avant = w.tete
    await w.fait("chercher")
    check("commits of his own that main has not, main has none: up to date", s["etat"] == "ajour", s)
    w.pousse("Mieux", {"pixel-app/web/b.js": "deux"})
    await w.fait("installer")
    check("and when main went on: nothing overwritten, and said", s["etat"] == "erreur" and "main" in s["msg"] and w.tete == avant and not relances, s)


async def rates(tmp):
    w = Monde(tmp)
    s, avant = w.neuf(), w.tete
    w.pousse("Cassé", {"pixel-app/server.py": "import nexistepas\n", "pixel-app/web/z.js": "z"})
    await w.fait("installer")
    check("a version that cannot be loaded: the one before is back", s["etat"] == "erreur" and w.tete == avant and w.lit("pixel-app/server.py") == "VERSION = 1\n"
          and w.lit("pixel-app/web/z.js") is None and not relances, s)
    await w.fait("chercher")
    check("and it is not offered again", s["etat"] == "ajour" and "suivante" in s["msg"], s)
    s = w.neuf()
    await w.fait("chercher")
    check("even after a restart", s["etat"] == "ajour" and "suivante" in s["msg"], s)
    bon = w.pousse("Réparé", {"pixel-app/server.py": "VERSION = 3\n"})
    await w.fait("installer")
    check("the next one is", w.tete == bon and len(relances) == 2, s)

    for _ in range(maj.ESSAIS):
        check("a start that does not hold: tried again", maj.reprendre(w.data) is False)
    check("after three, the version before is back, and he starts again", maj.reprendre(w.data) is True and w.tete == avant and w.lit("pixel-app/server.py") == "VERSION = 1\n")
    s = w.neuf()
    check("and he says it", s["etat"] == "erreur" and "avant" in s["msg"] and maj.reprendre(w.data) is False, s)
    await w.fait("chercher")
    check("that version is not offered again", s["etat"] == "ajour" and "suivante" in s["msg"], s)

    w = Monde(tmp)
    s, avant = w.neuf(), w.tete
    w.pousse("Une pièce", {"pixel-app/requirements.txt": "cryptography>=1\nautre\n"})
    vus = []

    def pip(args, wait=30, cwd=None, vrai=maj.lance):
        if "pip" in args:
            vus.append(Path(args[-1]).name if args[-1] == "requirements.txt" else Path(args[-1]).read_text())
            return (0 if pip.va and "cryptography" not in vus[-1] and vus[-1] != "requirements.txt" else 1), "", "raté"
        return vrai(args, wait, cwd)
    vrai, maj.lance, pip.va = maj.lance, pip, False
    try:
        await w.fait("installer")
        check("a piece does not install: the version before is back", s["etat"] == "erreur" and "pièce" in s["msg"] and w.tete == avant and not relances, s)
        check("tried again without cryptography, as install.sh does", vus == ["requirements.txt", "autre\n"], vus)
        pip.va = True
        await w.fait("installer")
        check("only cryptography missing: installed all the same, nothing left behind", w.tete != avant and relances and not (w.data / "maj-requirements.txt").exists(), s)
    finally:
        maj.lance = vrai


async def coupure(tmp):
    """The power goes in the middle of the copy: some files are the new ones, some not, git's lock is still there."""
    w = Monde(tmp)
    s, avant = w.neuf(), w.tete
    apres = w.pousse("Mieux", {"pixel-app/server.py": "VERSION = 2\n", "pixel-app/web/a.js": "deux", "pixel-app/web/neuf.js": "neuf"})
    await w.fait("chercher")
    (w.app / "server.py").write_text("VERS")
    (w.app / "web/neuf.js").write_text("ne")
    (w.pi / ".git/index.lock").write_text("")
    maj.Note(w.data).ecrit(etat="pose", avant=avant, apres=apres, propre=True)
    check("a copy cut short: undone at the next start", maj.reprendre(w.data) is True and w.tete == avant and w.lit("pixel-app/server.py") == "VERSION = 1\n"
          and g(w.pi, "status", "--porcelain") == "" and not (w.pi / ".git/index.lock").exists(), g(w.pi, "status", "--porcelain"))
    s = w.neuf()
    check("he says it, and only once", "coupée" in s["msg"] and maj.reprendre(w.data) is False, s)
    await w.fait("installer")
    check("and it installs at the next try", w.tete == apres and w.lit("pixel-app/web/neuf.js") == "neuf", s)
    (w.data / "maj.json").write_text('{"etat": "es')
    check("a broken note stops nothing", maj.reprendre(w.data) is False and w.neuf()["ok"])


async def autres(tmp):
    w = Monde(tmp)
    nu = w.t / "sans-git" / "pixel-app"
    nu.mkdir(parents=True)
    maj.APP = nu
    s = w.neuf()
    await w.fait("chercher")
    check("not a clone: said, nothing tried", not s["ok"] and "GitHub" in s["msg"] and s["etat"] == "", s)
    maj.APP = w.app
    s = w.neuf(demo=True)
    await w.fait("chercher")
    check("--demo: two pretend novelties", s["etat"] == "dispo" and s["n"] == 2 == len(s["nouv"]), s)
    tete = w.tete
    await w.fait("installer")
    check("--demo: pretends to install, touches nothing", s["etat"] == "ajour" and w.tete == tete and not relances and not w.note, s)
    json.dumps(w.hub.snapshot())


def pieces():
    inst, srv = (APP / "deploy/install.sh").read_text(), (APP / "server.py").read_text()
    unit = (APP / "deploy/pixel@.service").read_text()
    check("install.sh says it has run", f".config/pixel/{maj.INSTALL}" in inst and all((APP / "deploy" / f).exists() for f in (*maj.SYSTEME, *maj.RIDEAU)))
    check("the service starts again after an error", "Restart=on-failure" in unit)
    check("server.py: undone before anything else, looked at every 6 h", srv.index("maj.reprendre") < srv.index("asyncio.run(serve") and "mj.seul, maj.FIRST" in srv)


def main():
    logging.getLogger("pixel").addHandler(Logs())
    logging.getLogger("pixel").setLevel(logging.DEBUG)
    vu, garde = [], (os.getppid, os._exit, os.execv)
    os._exit, os.execv = lambda n: (_ for _ in ()).throw(SystemExit(n)), lambda *a: vu.append(a)
    os.environ["INVOCATION_ID"] = "x"
    try:
        os.getppid = lambda: 1
        maj.relancer()
    except SystemExit as e:
        vu.append(e.code)
    os.getppid = lambda: 2
    maj.relancer()
    os.getppid, os._exit, os.execv = garde
    check("starting again: an error code under systemd (Restart=on-failure), his own place by hand", vu[0] == 75 and vu[1] == (sys.executable, [sys.executable, *sys.argv]), vu)
    maj.relancer = lambda: relances.append("relance")
    vrai = asyncio.sleep
    maj.asyncio.sleep = lambda s, *a: vrai(min(s, 0.05))
    with tempfile.TemporaryDirectory() as tmp:
        for f in (chercher, installer, a_la_main, rates, coupure, autres):
            maj.SUR = 60
            asyncio.run(f(tmp))
    pieces()
    print(f"\n{len(fails)} failure(s)")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
