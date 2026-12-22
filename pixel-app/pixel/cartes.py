"""Cartes 3D, the new app of Pixel's screen and of the phone (web/cartes): what it keeps on the Pi.

- Its look: theme, skin, habit (what he wears there), what was bought (« sorte:id »), the volume.
- The coins won at its games today (30 at most; the coins themselves are the shop's, pixel/boutique.py).
- The bus and the school diary the phone sends (pixel-mobile: busTimes.ts, timetable.ts, homework.ts).

- Which card is on Pixel's screen, and the one his keyboard asks for (pixel/touches.py): never saved.

Actions: cartes.regle, cartes.acheter, cartes.jeu, cartes.agenda, cartes.devoir, cartes.ecran, cartes.ouvrir. State: « cartes ». Saved in
data_dir/cartes.json. Everything from a page or from the file is checked: a wrong value is dropped, never a crash.
With --demo, an empty bus or diary shows an example, never saved."""
import asyncio
import datetime as dt
import json
import logging
import math
import os
import re
import time
import unicodedata
from pathlib import Path

log = logging.getLogger("pixel.cartes")

PRIX = {"skins": {"corail": 60, "ocean": 60, "rose": 80, "nuit": 100},
        "themes": {"poche": 120, "bonbon": 150, "neon": 200},
        "habits": {"noeud": 40, "bonnet": 60, "helice": 120, "sorcier": 150, "couronne": 300}}
GRATUITS = {"skins": ("violet", "menthe", "mangue", "retro"), "themes": ("prune", "ocean", "retro"), "habits": ()}
SKIN_DU_THEME = {"prune": "violet", "ocean": "mangue", "poche": "retro", "bonbon": "rose", "neon": "nuit", "retro": "retro"}     # themes.js: skin
PLAFOND = 30                    # coins won at the games in a day
GAIN_MAX = 10                   # … and by one game
LIGNES, HEURES, TRAJET = 400, 24, 96
ECRANS = ("accueil", "ecole", "exo", "pixel", "jeux", "parler", "lumieres", "minuteur", "meteo", "reglages", "nuit")   # what a key opens
_HEURE = re.compile(r"(?:[01]\d|2[0-3]):[0-5]\d")
_DATE = re.compile(r"20\d\d-\d\d-\d\d")
_RIEN = object()                # « this key was not sent »


# ---- checks ----
def texte(v, n, vide=False):
    """A plain line of at most n characters (spaces collapsed, no control or half characters), else None."""
    if not isinstance(v, str) or len(v) > 4 * n:
        return None
    s = unicodedata.normalize("NFC", "".join(c if not c.isspace() else " " for c in v))
    s = " ".join("".join(c for c in s if unicodedata.category(c) not in ("Cc", "Cf", "Cs", "Cn")).split())
    return s if len(s) <= n and (s or vide) else None


def heure(v):
    return v if isinstance(v, str) and _HEURE.fullmatch(v) else None


def date(v):
    if not isinstance(v, str) or not _DATE.fullmatch(v):
        return None
    try:
        dt.date.fromisoformat(v)
    except ValueError:
        return None
    return v


def jour(v):
    return isinstance(v, int) and not isinstance(v, bool) and 1 <= v <= 7


def direct(v, times):
    """When today's buses really pass, as the phone just learned it (busDirect.ts); None when it is not that."""
    if not isinstance(v, dict) or date(v.get("date")) is None or not isinstance(v.get("heures"), dict):
        return None
    vu = v.get("vu")
    if not isinstance(vu, (int, float)) or isinstance(vu, bool) or not math.isfinite(vu) or not 0 <= vu < 1e14:
        return None
    h = v["heures"]
    return {"date": v["date"], "vu": int(vu), "heures": {t: h[t] for t in sorted(set(times)) if t in h and (h[t] is None or heure(h[t]))}}


def bus(v):
    """BusSchedule, or None when anything in it is wrong."""
    if not isinstance(v, dict):
        return None
    o, d, line = texte(v.get("origin"), TRAJET), texte(v.get("destination"), TRAJET), texte(v.get("line", ""), TRAJET, True)
    days, times = v.get("days"), v.get("times")
    if o is None or d is None or line is None or not isinstance(days, list) or not isinstance(times, list):
        return None
    if len(days) > 7 or len(times) > HEURES or not all(map(jour, days)) or not all(map(heure, times)) or bool(days) != bool(times):
        return None
    out, vrai = {"origin": o, "destination": d, "line": line, "days": sorted(set(days)), "times": sorted(set(times))}, direct(v.get("direct"), times)
    return {**out, "direct": vrai} if vrai else out


def sans_direct(b):
    return {k: x for k, x in b.items() if k != "direct"} if b else b


def lecon(v):
    if not isinstance(v, dict):
        return None
    d, start, end, week = v.get("date", ""), heure(v.get("start")), v.get("end", ""), v.get("week")
    subject = texte(v.get("subject"), 42)
    if subject is None or start is None or (d != "" and date(d) is None) or (end != "" and (heure(end) is None or end <= start)):
        return None
    day = dt.date.fromisoformat(d).isoweekday() if d else v.get("day")
    if not jour(day) or week not in (None, "", "A", "B", "C"):
        return None
    out = {"day": day, "date": d, "start": start, "end": end, "subject": subject}
    if week and not d:
        out["week"] = week
    if v.get("uncertain") is True:
        out["uncertain"] = True
    return out


def devoir(v):
    if not isinstance(v, dict):
        return None
    task, subject = texte(v.get("task"), 240), texte(v.get("subject") or "", 42, True)
    d = v.get("date") or ""
    if task is None or subject is None or (d != "" and date(d) is None):
        return None
    out = {"subject": subject, "date": d, "task": task}
    for k in ("uncertain", "done"):
        if v.get(k) is True:
            out[k] = True
    return out


def ecole(v):
    """The diary: its lists cut at LIGNES, the wrong lines left out; None when it is not a diary."""
    if not isinstance(v, dict) or not isinstance(v.get("lessons"), list) or not isinstance(v.get("homework"), list):
        return None
    vac = v.get("vacances") if isinstance(v.get("vacances"), list) else []
    return {"lessons": [x for x in map(lecon, v["lessons"][:LIGNES]) if x],
            "homework": [x for x in map(devoir, v["homework"][:LIGNES]) if x],
            "semaine": v.get("semaine") if v.get("semaine") in ("A", "B", "C") else None,
            "vacances": [[p[0], p[1]] for p in vac[:LIGNES]
                         if isinstance(p, list) and len(p) == 2 and date(p[0]) and date(p[1]) and p[0] <= p[1]]}


def cle(h):
    return f"{h['date']}|{h['subject']}|{h['task']}"


# ---- the demo's example (--demo only, never saved) ----
def bus_demo():
    return {"origin": "Les Tilleuls", "destination": "Collège", "line": "4", "days": [1, 2, 3, 4, 5], "times": ["07:25", "16:35"]}


def ecole_demo(today):
    semaine = (("Maths", "Français", "Anglais", "EPS"), ("Histoire-géo", "Maths", "SVT", "Musique"),
               ("Français", "Anglais", "Technologie"), ("Physique-chimie", "Maths", "Français", "Arts plastiques"),
               ("Anglais", "Histoire-géo", "Maths", "Espagnol"))
    horaires = (("08:00", "09:00"), ("09:00", "10:00"), ("10:15", "11:15"), ("13:30", "14:30"))
    demain = (today + dt.timedelta(days=1)).isoformat()
    return {"lessons": [{"day": i + 1, "date": "", "start": horaires[j][0], "end": horaires[j][1], "subject": s}
                        for i, cours in enumerate(semaine) for j, s in enumerate(cours)],
            "homework": [{"subject": "Maths", "date": demain, "task": "Exercices 12 et 13 page 48"},
                         {"subject": "Français", "date": demain, "task": "Lire le chapitre 3"},
                         {"subject": "Anglais", "date": demain, "task": "Apprendre les verbes", "done": True}],
            "semaine": None, "vacances": []}


class Cartes:
    def __init__(self, hub, datadir, now=time.time):
        self.hub, self.now = hub, now
        self.ecran, self.ouvre = None, None     # the Pi's page says the first (None: not there yet) and follows the second
        self.file = Path(datadir) / "cartes.json"
        d = {}
        try:
            if self.file.exists():
                d = json.loads(self.file.read_text(encoding="utf-8"))
            self._restore(d)
        except Exception as e:                  # whatever the file holds, Pixel starts
            log.warning("cartes.json: %r, started again", e)
            self._restore({})
        self.demo_bus = hub.demo and self.bus is None
        self.demo_ecole = hub.demo and self.ecole is None
        if self.demo_bus:
            self.bus = bus_demo()
        if self.demo_ecole:
            self.ecole = ecole_demo(dt.date.fromtimestamp(now()))
        self.tick()
        self.publish()

    def _restore(self, d):
        d = d if isinstance(d, dict) else {}
        acquis = d.get("acquis") if isinstance(d.get("acquis"), list) else []
        self.acquis = self._ranges(acquis)
        self.theme = d["theme"] if self.a("themes", d.get("theme")) else "prune"
        self.skin = d["skin"] if self.a("skins", d.get("skin")) else "violet"
        self.habit = d["habit"] if self.a("habits", d.get("habit")) else None
        son, maj, n = d.get("son"), d.get("maj"), d.get("gagne")
        self.son = self._son(son) if self._son(son) is not None else 60
        self.maj = int(maj) if isinstance(maj, (int, float)) and math.isfinite(maj) and 0 <= maj < 1e14 else 0
        self.jour = date(d.get("jour")) or ""
        self.gagne = n if isinstance(n, int) and not isinstance(n, bool) and 0 <= n <= PLAFOND else 0
        self.bus, self.ecole = bus(d.get("bus")), ecole(d.get("ecole"))
        coches = d.get("coches") if isinstance(d.get("coches"), dict) else {}
        self.coches = {k: v for k, v in coches.items() if isinstance(v, bool) and any(cle(h) == k for h in (self.ecole or {}).get("homework", []))}

    @staticmethod
    def _son(v):
        ok = isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)
        return max(0, min(100, int(v))) if ok else None

    @staticmethod
    def _ranges(acquis):
        """The bought things, known ones only, once each, in the price list's order."""
        return [f"{s}:{i}" for s, p in PRIX.items() for i in p if f"{s}:{i}" in acquis]

    def a(self, sorte, id):
        """He may use it: it is free, or bought."""
        return isinstance(id, str) and (id in GRATUITS[sorte] or f"{sorte}:{id}" in self.acquis)

    def save(self):
        d = {"theme": self.theme, "skin": self.skin, "habit": self.habit, "acquis": self.acquis, "son": self.son,
             "jour": self.jour, "gagne": self.gagne, "maj": self.maj,
             "bus": None if self.demo_bus else sans_direct(self.bus), "ecole": None if self.demo_ecole else self.ecole, "coches": self.coches}
        try:
            tmp = self.file.with_suffix(".tmp")
            tmp.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
            os.replace(tmp, self.file)
        except OSError:
            log.exception("cartes.json not saved")

    def publish(self):
        self.hub.s["cartes"] = {"theme": self.theme, "skin": self.skin, "habit": self.habit, "acquis": list(self.acquis),
                                "son": self.son, "jeux": {"gagne": self.gagne, "max": PLAFOND, "jour": self.jour}, "bus": self.bus, "ecole": self.ecole,
                                "coches": dict(self.coches), "maj": self.maj, "ecran": self.ecran, "ouvre": self.ouvre}
        self.hub.mark()

    def _change(self):
        self.publish()
        self.save()

    def tick(self):
        """A new day: the games pay again."""
        d = dt.date.fromtimestamp(self.now()).isoformat()
        if d == self.jour:
            return False
        self.jour, self.gagne = d, 0
        return True

    async def atick(self):
        if self.tick():
            self._change()

    # ---- his screen and his keyboard ----
    def ici(self, ecran):
        """The Pi's page: this is what is shown (« menu »: all his cards; « noir »: the screen is off)."""
        if ecran in ECRANS or ecran in ("menu", "noir"):
            self.ecran = ecran
            self.publish()

    def ouvrir(self, ecran):
        """A key: the Pi's page opens this card, over whatever is shown."""
        if ecran in ECRANS:
            self.hub.s["cast"] = None               # as screen.show does
            self.ouvre = {"id": max(int(self.now() * 1000), (self.ouvre or {}).get("id", 0) + 1), "ecran": ecran}
            self.publish()

    # ---- actions ----
    def _theme(self, id):
        self.theme = id
        skin = SKIN_DU_THEME.get(id)
        if self.a("skins", skin):
            self.skin = skin

    def regle(self, theme=_RIEN, skin=_RIEN, habit=_RIEN, son=_RIEN):
        if self.a("themes", theme):
            self._theme(theme)
        if self.a("skins", skin):              # after the theme: a skin sent with it wins
            self.skin = skin
        if habit is None or self.a("habits", habit):
            self.habit = habit
        if son is not _RIEN and self._son(son) is not None:
            self.son = self._son(son)
        self._change()

    def acheter(self, sorte, id):
        if not isinstance(sorte, str) or not isinstance(id, str) or sorte not in PRIX:
            return
        if not self.a(sorte, id):
            prix, shop = PRIX[sorte].get(id), getattr(self.hub, "boutique", None)
            if prix is None:
                return
            if shop is None:
                return self.hub.toast("La boutique est fermée pour le moment.")
            if not shop.depenser(prix):
                m = prix - shop.pieces
                return self.hub.toast(f"Il te manque {m} pièce{'s' if m > 1 else ''}.", 4000)
            self.acquis.append(f"{sorte}:{id}")
            skin = SKIN_DU_THEME.get(id) if sorte == "themes" else None
            if skin in PRIX["skins"] and not self.a("skins", skin):     # a bought theme gives the right to its skin
                self.acquis.append(f"skins:{skin}")
            self.acquis = self._ranges(self.acquis)
        self.regle(**{sorte[:-1]: id})

    def jeu(self, n):
        if not isinstance(n, int) or isinstance(n, bool) or not 1 <= n <= GAIN_MAX:
            return 0
        shop = getattr(self.hub, "boutique", None)
        self.tick()
        n = min(n, PLAFOND - self.gagne)
        won = shop.gagner(n, "jeu") if shop and n > 0 else 0
        self.gagne += won
        self._change()
        return won

    def agenda(self, b=_RIEN, e=_RIEN):
        """What the phone sends. A key left out: unchanged; null: erased; a value that is wrong: unchanged."""
        recu, avant = False, (self.bus, self.demo_bus)
        if b is None or (b is not _RIEN and bus(b)):
            self.bus, self.demo_bus, recu = bus(b), False, True
        if e is None or (e is not _RIEN and ecole(e)):
            self.ecole, self.demo_ecole, recu = self._recocher(ecole(e)), False, True
            self.maj = int(self.now() * 1000)       # the week A, B or C is the one of this day: a bus alone does not move it
        if recu and e is _RIEN and not avant[1] and sans_direct(avant[0]) == sans_direct(self.bus):
            self.publish()                          # only the real time, every minute: shown, never written on the card
        elif recu:
            self._change()

    def _recocher(self, e):
        """The phone's diary, with what was ticked on Pixel's screen and that the phone does not know yet (coches: cle -> fait;
        its page tells its app: aller.js). Once the phone says the same, the phone alone decides again."""
        garde = {}
        for h in (e or {}).get("homework", []):
            fait = self.coches.get(cle(h))
            if fait is None or fait == bool(h.get("done")):
                continue
            garde[cle(h)] = fait
            if fait:
                h["done"] = True
            else:
                del h["done"]
        self.coches = garde
        return e

    def devoir(self, k, fait):
        k = texte(k, 300)
        if k is None or not isinstance(fait, bool) or not self.ecole:
            return
        liste = [dict(h) for h in self.ecole["homework"]]
        trouve = [h for h in liste if cle(h) == k]
        for h in trouve:
            if fait:
                h["done"] = True
            else:
                h.pop("done", None)
        if trouve:
            self.ecole = {**self.ecole, "homework": liste}
            if not self.demo_ecole:
                self.coches[k] = fait
            self._change()


def setup(hub, datadir, now=time.time):
    C = Cartes(hub, datadir, now)
    hub.cartes = C

    @hub.action("cartes.regle")
    async def regle(theme=_RIEN, skin=_RIEN, habit=_RIEN, son=_RIEN):
        C.regle(theme, skin, habit, son)

    @hub.action("cartes.acheter")
    async def acheter(sorte, id):
        C.acheter(sorte, id)

    @hub.action("cartes.jeu")
    async def jeu(n):
        C.jeu(n)

    @hub.action("cartes.agenda")
    async def agenda(bus=_RIEN, ecole=_RIEN):
        C.agenda(bus, ecole)

    @hub.action("cartes.ecran")
    async def ecran_(ecran):
        C.ici(ecran)

    @hub.action("cartes.ouvrir")
    async def ouvrir(ecran):
        C.ouvrir(ecran)

    @hub.action("cartes.devoir")
    async def devoir_(cle, fait):
        C.devoir(cle, fait)

    try:
        C.task = asyncio.get_running_loop().create_task(hub.every(60, C.atick, 60))     # midnight
    except RuntimeError:                         # no loop (tests): they call tick() themselves
        C.task = None
    return C
