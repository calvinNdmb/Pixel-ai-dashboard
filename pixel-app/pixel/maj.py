"""Pixel's updates: what the `main` branch of his GitHub repository has that he does not, and installing it from his own
screen (Réglages, « Mises à jour », web/cartes/ecrans/reglages.js).

The snapshot's "maj":
  ok       he can update himself: his folder is a git clone (False: why, in msg)
  etat     "" (not looked yet) | "cherche" | "ajour" | "dispo" | "installe" | "redemarre" | "erreur"
  version  the commit his server started from: a page that sees it change loads its new files (web/cartes/pont.js)
  date     when that version was written (ms)
  n, nouv  how many novelties wait, and the last ones' titles (3 at most)
  msg      one short sentence: the step he is at, or why it failed
  afaire   once installed, what is left to do: "redemarrer" (the Pi), "installer" (sh deploy/install.sh, with a password), ""

He looks by himself, a little after his start and then every 6 hours ([maj] auto = false in config.toml: never); he installs
only when somebody touches « Installer ». The repository is public: no account, no key.

How an update goes:
  - `git fetch` of main, whatever branch his folder is on, then a fast-forward only: nothing made by hand on the Pi is ever
    overwritten (files changed there, commits of its own: he says so and changes nothing);
  - requirements.txt changed: pip installs what is new in his .venv;
  - the new server is loaded once, apart; if it cannot even be loaded, he goes back to the version before;
  - his server restarts. data_dir/maj.json remembers the version before until the new one has run for 20 s: after 3 starts
    that did not get there, or a power cut in the middle of the copy, reprendre() puts the version before back.
--demo: no git at all, two pretend novelties.
"""
import asyncio
import json
import logging
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

import psutil

log = logging.getLogger("pixel")

APP = Path(__file__).resolve().parent.parent     # pixel-app
BRANCHE = "main"
LOIN = "refs/remotes/origin/" + BRANCHE
FIRST, EVERY = 90, 6 * 3600                      # seconds: his first look after a start, then between two
SUR = 20                                         # seconds the new version must run to be kept
ESSAIS = 3                                       # starts that did not last that long, before the version before comes back
SYSTEME = ("install.sh", "70-pixel.rules", "50-pixel-wifi.rules", "pixel@.service")      # deploy/: what only install.sh puts in place
RIDEAU = ("curtain.py", "pixel-curtain@.service", "quiet_boot.py", "demarrage.sh")       # the same, for a quiet start (deploy/demarrage.sh)
INSTALL = "maj-install"                          # in data_dir: install.sh is to be run again (it removes this file)
ENV = {"GIT_TERMINAL_PROMPT": "0", "GIT_SSH_COMMAND": "ssh -o BatchMode=yes -o ConnectTimeout=15", "LC_ALL": "C",
       "GIT_COMMITTER_NAME": "Pixel", "GIT_COMMITTER_EMAIL": "pixel@localhost"}
OCCUPE = ("cherche", "installe", "redemarre")


def lance(args, wait=30, cwd=None):
    """Runs a command to its end: (its code, its output, its errors); 124 when it takes too long, 127 when it is not there."""
    try:
        p = subprocess.run([str(a) for a in args], cwd=cwd or APP, env={**os.environ, **ENV}, stdin=subprocess.DEVNULL, capture_output=True,
                           text=True, errors="replace", timeout=wait)
        return p.returncode, p.stdout.strip(), re.sub(r"//[^/@\s]+@", "//", p.stderr.strip())       # an address never shows its password
    except subprocess.TimeoutExpired:
        return 124, "", "trop long"
    except OSError as e:
        return 127, "", str(e)


def git(*args, wait=30):
    return lance(["git", "-c", "core.fileMode=false", "-c", "core.hooksPath=/dev/null", *args], wait)


def relancer():
    """The server starts again with the files that are there now. Under systemd (pixel@.service, Restart=on-failure): ends with
    an error code, so that it is started again with nothing left of the old one; by hand: takes its own place."""
    logging.shutdown()
    if os.getppid() == 1 and "INVOCATION_ID" in os.environ:
        os._exit(75)
    os.execv(sys.executable, [sys.executable, *sys.argv])


class Note:
    """data_dir/maj.json: the update under way, and how the last one ended."""
    def __init__(self, datadir):
        self.dir, self.f = Path(datadir), Path(datadir) / "maj.json"

    def lit(self):
        try:
            d = json.loads(self.f.read_text())
            return d if isinstance(d, dict) else {}
        except (OSError, ValueError):
            return {}

    def ecrit(self, **d):
        tmp = self.f.with_suffix(".tmp")
        with open(tmp, "w") as f:                # a power cut must find the note, not half of it
            f.write(json.dumps(d, ensure_ascii=False))
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp, self.f)


def revenir(avant, apres="", coupee=False):
    """Puts the version before back: True once done. Whatever was changed by hand is left alone (--keep).
    coupee: the copy itself stopped half-way, in a folder where nothing had been changed: what it left there goes."""
    if coupee:
        lock = git("rev-parse", "--git-path", "index.lock")[1]
        if lock:
            (APP / lock).unlink(missing_ok=True)
        rc, _, err = git("reset", "--hard", "--quiet", avant, wait=120)
        haut = git("rev-parse", "--show-toplevel")[1]
        for f in git("diff", "--name-only", "--no-renames", "--diff-filter=A", avant, apres)[1].splitlines() if not rc and haut else ():
            (Path(haut) / f).unlink(missing_ok=True)     # a new file, already copied: it would stop the next update
    else:
        rc, _, err = git("reset", "--keep", "--quiet", avant, wait=120)
    if rc:
        log.error("mise à jour : impossible de revenir à %s : %s", avant[:7], err)
    return rc == 0


def reprendre(datadir):
    """At each start, before the server: an update that was cut short or that does not hold is undone. True: start again."""
    note = Note(datadir)
    d = note.lit()
    etat, avant, apres = d.get("etat"), d.get("avant") or "", d.get("apres") or ""
    if etat not in ("pose", "essai") or not avant:
        return False
    if etat == "essai" and d.get("essais", 0) < ESSAIS:
        note.ecrit(**{**d, "essais": d.get("essais", 0) + 1})
        return False
    coupee = etat == "pose"
    log.error("mise à jour : %s, retour à %s", "coupée au milieu" if coupee else "la nouvelle version ne tient pas", avant[:7])
    fait = revenir(avant, apres, coupee and bool(d.get("propre")))
    note.ecrit(etat="rate", refus="" if coupee else apres, msg="La mise à jour a raté : il me faut un adulte." if not fait
               else "La mise à jour a été coupée : j'ai remis la version d'avant." if coupee
               else "La nouvelle version ne démarrait pas : j'ai remis celle d'avant.")
    return fait


class Maj:
    def __init__(self, hub, cfg, datadir, close=None):
        self.hub, self.auto, self.note, self.close = hub, cfg.get("auto", True) is not False, Note(datadir), close or (lambda: None)
        self.s = hub.s["maj"] = {"ok": True, "etat": "", "version": "", "date": 0, "n": 0, "nouv": [], "msg": "", "afaire": ""}
        d = self.note.lit()
        self.refus = d.get("refus", "")          # a version that did not hold here: not offered again
        if hub.demo:
            self.s.update(version="demo", date=time.time() * 1000 - 3 * 86400e3)
        else:
            self._qui()
            self._reste()
            if d.get("etat") == "rate":
                self.s.update(etat="erreur", msg=d.get("msg", ""))
                asyncio.get_running_loop().call_later(12, hub.toast, self.s["msg"], 8000)
                self.note.ecrit(refus=self.refus)
            elif d.get("etat") == "essai":
                asyncio.get_running_loop().call_later(SUR, self._tient)

        @hub.action("maj.chercher")
        async def chercher():
            await self.chercher()

        @hub.action("maj.installer")
        async def installer():
            await self.installer()

    def _qui(self):
        """Is this folder a clone, and which version is it?"""
        s = self.s
        if not shutil.which("git"):
            return s.update(ok=False, msg="Il manque « git » sur le Pi.")
        rc, haut, err = git("rev-parse", "--show-toplevel")
        if rc:
            log.info("mises à jour : %s", err)
            return s.update(ok=False, msg="Mon dossier n'est pas relié à GitHub.")
        nom = APP.relative_to(Path(haut).resolve()).as_posix()      # what changes his app: not the phone's, nor the tests, nor the READMEs
        self.la = [f":(top){nom}", f":(top,exclude){nom}/tests", ":(top,exclude,glob)**/*.md"] if nom != "." else ["."]
        rc, out, _ = git("log", "-1", "--format=%H %ct")
        if rc or not git("remote", "get-url", "origin")[1]:
            return s.update(ok=False, msg="Mon dossier n'est pas relié à GitHub.")
        sha, t = out.split()
        s.update(version=sha[:12], date=int(t) * 1000)

    def _reste(self):
        self.s["afaire"] = "installer" if (self.note.dir / INSTALL).exists() else \
            "redemarrer" if self.note.lit().get("redemarrer", 0) > psutil.boot_time() else ""

    def _tient(self):
        """The new version has run long enough: it stays."""
        if self.s["etat"] in ("installe", "redemarre"):
            return                               # the next one is already on its way
        d = self.note.lit()
        self.note.ecrit(redemarrer=d.get("redemarrer", 0))
        self.s["etat"] = self.s["etat"] or "ajour"
        log.info("mise à jour : %s tient, elle reste", self.s["version"])
        self.hub.toast("Je suis à jour !", 5000)

    def dit(self, etat, msg="", **plus):
        self.s.update(etat=etat, msg=msg, **plus)
        self.hub.mark()

    async def git(self, *args, wait=30):
        return await asyncio.to_thread(git, *args, wait=wait)

    # ---- looking ----
    async def voir(self):
        """What main has: ("ajour" | "dispo" | "erreur" | "loin", a sentence, his commit, main's)."""
        url = (await self.git("remote", "get-url", "origin"))[1]
        url = re.sub(r"^(?:ssh://)?git@github\.com[:/]", "https://github.com/", url)     # public: no key needed
        rc, _, err = await self.git("fetch", "--no-tags", "--quiet", url, f"+refs/heads/{BRANCHE}:{LOIN}", wait=300)
        if rc:
            log.warning("mises à jour : git fetch : %s", err)
            seul = (self.hub.s.get("wifi") or {}).get("online") is False
            return "loin", "Je n'ai pas d'Internet." if seul else "Je n'arrive pas à joindre GitHub.", "", ""
        ici, la = (await self.git("rev-parse", "HEAD"))[1], (await self.git("rev-parse", LOIN))[1]
        if ici == la or (await self.git("merge-base", "--is-ancestor", la, ici))[0] == 0:
            return "ajour", "", ici, la
        if (await self.git("merge-base", "--is-ancestor", ici, la))[0]:
            return "erreur", "J'ai des changements faits à la main : je n'écrase rien.", ici, la
        if la == self.refus:
            return "ajour", "La dernière version ne marche pas chez moi : j'attends la suivante.", ici, la
        if (await self.git("diff", "--quiet", ici, la, "--", *self.la))[0] == 0:
            return "ajour", "", ici, la                 # only the phone's app, or the docs
        titres = (await self.git("log", "--no-merges", "--format=%s", f"{ici}..{la}", "--", *self.la))[1].splitlines()
        self.s.update(n=max(1, len(titres)), nouv=[t[:140] for t in titres[:3]])
        return "dispo", "", ici, la

    async def chercher(self, seul=False):
        """seul: he looks by himself; then a failure stays silent."""
        s = self.s
        if not s["ok"] or s["etat"] in OCCUPE:
            return
        avant = {k: s[k] for k in ("etat", "msg", "n", "nouv")}
        self._reste()
        self.dit("cherche")
        try:
            if self.hub.demo:
                await asyncio.sleep(1.2)
                return self.dit("dispo", n=2, nouv=["Pixel sait se mettre à jour tout seul", "Un nouveau thème pour l'hiver"])
            etat, msg, *_ = await self.voir()
            if etat == "loin" and seul:
                return s.update(avant)
            if etat != "dispo":
                s.update(n=0, nouv=[])
            self.dit("erreur" if etat == "loin" else etat, msg)
        finally:
            if s["etat"] == "cherche":                  # something unexpected: he does not stay stuck there
                s.update(avant)

    async def seul(self):
        """Every EVERY seconds."""
        if self.auto and not self.hub.demo and self.note.lit().get("etat") != "essai":
            await self.chercher(True)

    # ---- installing ----
    async def installer(self):
        s = self.s
        if not s["ok"] or s["etat"] in OCCUPE:
            return
        if self.hub.s["timer"]["running"]:
            return self.hub.toast("Le minuteur tourne : on fait ça juste après.", 5000)
        self.dit("installe", "Je télécharge…")
        try:
            if self.hub.demo:
                await asyncio.sleep(1.5)
                self.dit("redemarre")
                await asyncio.sleep(1.5)
                self.dit("ajour", n=0, nouv=[], date=time.time() * 1000)
                return self.hub.toast("Je suis à jour !", 5000)
            await self._installer()
        except Exception:
            log.exception("mise à jour")
            self.dit("erreur", "Ça n'a pas marché.")

    async def _installer(self):
        etat, msg, avant, apres = await self.voir()
        if etat != "dispo":
            return self.dit("erreur" if etat == "loin" else etat, msg, n=0, nouv=[])
        propre = await self.git("status", "--porcelain", "--untracked-files=no") == (0, "", "")
        self.note.ecrit(etat="pose", avant=avant, apres=apres, propre=propre)
        rc, _, err = await self.git("merge", "--ff-only", "--quiet", apres, wait=300)
        if rc:
            log.warning("mise à jour : git merge : %s", err)
            main = "would be overwritten" in err
            if not main:
                await asyncio.to_thread(revenir, avant, apres, propre)      # the card is full: the copy stopped half-way
            self.note.ecrit(refus=self.refus)
            return self.dit("erreur", "Des fichiers ont été changés à la main sur le Pi : je n'écrase rien." if main
                            else "La copie a raté : j'ai gardé la version d'avant.")
        change = (await self.git("diff", "--name-only", "--relative", avant, apres))[1].splitlines()
        pourquoi = ""
        if "requirements.txt" in change:
            self.dit("installe", "J'ajoute ce qu'il me faut…")
            if not await asyncio.to_thread(self._pip):
                pourquoi = "Il me manque une pièce : j'ai gardé la version d'avant."
        if not pourquoi:
            self.dit("installe", "Je vérifie que tout marche…")
            rc, _, err = await asyncio.to_thread(lance, [sys.executable, "-c", "import server"], 180)
            if rc:
                log.error("mise à jour : la nouvelle version ne se charge pas : %s", err[-1500:])
                pourquoi, self.refus = "La nouvelle version ne marche pas : j'ai gardé celle d'avant.", apres
        if pourquoi:
            await asyncio.to_thread(revenir, avant)
            self.note.ecrit(refus=self.refus)
            return self.dit("erreur", pourquoi, n=0, nouv=[])
        deploy = {c.removeprefix("deploy/") for c in change if c.startswith("deploy/")}
        if deploy & {*SYSTEME, *(RIDEAU if (self.note.dir / "startup-direct").exists() else ())}:
            (self.note.dir / INSTALL).touch()
        self.note.ecrit(etat="essai", essais=0, avant=avant, apres=apres, redemarrer=time.time() if "kiosk.sh" in deploy else 0)
        log.info("mise à jour : %s -> %s, redémarrage", avant[:7], apres[:7])
        self.dit("redemarre")
        await asyncio.sleep(1.5)                        # the screens hear it first
        self.close()
        relancer()

    def _pip(self):
        """As install.sh: without « cryptography » if that one does not install (only his friends need it)."""
        pip = [sys.executable, "-m", "pip", "install", "-q", "--disable-pip-version-check", "-r"]
        rc, _, err = lance([*pip, "requirements.txt"], 1200)
        if rc:
            sans = self.note.dir / "maj-requirements.txt"
            sans.write_text("".join(x for x in (APP / "requirements.txt").read_text().splitlines(True) if not x.startswith("cryptography")))
            rc, _, err = lance([*pip, sans], 1200)
            sans.unlink(missing_ok=True)
        if rc:
            log.error("mise à jour : pip : %s", err[-1500:])
        return rc == 0


def setup(hub, cfg, datadir, close=None):
    return Maj(hub, cfg or {}, datadir, close)
