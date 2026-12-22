"""Pixel's keyboard (the Stream Deck, 15 keys) with « Cartes » on his screen: every card has its key.

- Rows 1-2: the home screen and his cards, in their colours and with their drawings (touches.json, made from web/cartes by
  tools/touches.js). The open one has a frame.
- Row 3: four keys that act on the open card, then « Veille », always in the bottom right corner.
- Pixel asleep, or his screen off: the keyboard goes dark, and any key wakes him (eteint).

Pressing a card asks the Pi's page to open it (cartes.ouvrir); the page answers with what is really shown (cartes.ecran)."""
import json
import os

from .keys import K

HERE = os.path.dirname(__file__)
WEB = os.path.join(HERE, "..", "web")
CARTES = [("accueil", "Accueil"), ("ecole", "École"), ("exo", "Exos"), ("pixel", "Mon Pixel"), ("jeux", "Jeux"),
          ("parler", "Parler"), ("lumieres", "Lumières"), ("minuteur", "Minuteur"), ("meteo", "Météo"), ("reglages", "Réglages")]
# the server's own screens (screen.show), while the page has not said which card is shown
ECRAN_DE = {"visage": "accueil", "lumieres": "lumieres", "claude": "parler", "meteo": "meteo", "minuteur": "minuteur",
            "agenda": "ecole", "systeme": "reglages", "reglages": "reglages", "veille": "nuit"}
NOIR = ("", (0, 0, 0), (0, 0, 0), (), None, False)         # a key that is off


def _rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


with open(os.path.join(HERE, "touches.json"), encoding="utf-8") as f:
    _D = json.load(f)
ICONES = _D["icones"]
THEMES = {nom: {k: v if k == "pixels" else tuple(map(_rgb, v)) for k, v in t.items()} for nom, t in _D["themes"].items()}
_FIN = ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", os.path.join(WEB, "Fredoka.ttf"))
POLICES = {False: (os.path.join(WEB, "cartes", "polices", "rubik-700.woff2"), *_FIN),
           True: (os.path.join(WEB, "cartes", "polices", "jersey-10.woff2"), *_FIN)}


def ici(s):
    """The card on Pixel's screen: the page says it; before that, the server's screen."""
    e = (s.get("cartes") or {}).get("ecran") or ECRAN_DE.get(s.get("screen"), "accueil")
    return "accueil" if e == "menu" else e


def eteint(s):
    """Asleep, or his screen off: the keys are dark."""
    return s.get("screen") == "veille" or ici(s) in ("nuit", "noir")


def actions(ecran, s):
    """The four keys that act on the open card."""
    if ecran == "accueil":
        return [K("Coucou", "anim.play", id="salut"), K("Danse", "anim.play", id="danse"), K("Rire", "anim.play", id="rire"), K("Câlin", "anim.play", id="amoureux")]
    if ecran == "lumieres":
        scenes = [K(n[:9], "lights.scene", name=n) for n in s["lights"]["scenes"][:2]]
        return [K("Tout\nallumer", "lights.set", room="*", on=True), K("Tout\néteindre", "lights.set", room="*", on=False), *scenes, *[None] * (2 - len(scenes))]
    if ecran == "minuteur":
        return [K("Pause" if s["timer"]["running"] else "Démarrer", "timer.toggle"), K("+5 min", "timer.add", minutes=5),
                K("25 min", "timer.start", minutes=25), K("Remettre\nà zéro", "timer.reset")]
    if ecran == "parler":
        return [K("Stop" if (s.get("voix") or {}).get("on") else "Micro", "voix.toggle"), None, None, None]
    if ecran == "reglages":
        return [K("Lumière\n−", "sys.bright", d=-0.1), K("Lumière\n+", "sys.bright", d=0.1), None, None]
    return [None] * 4


def touches(s):
    """The 15 keys: {label, action, args} or None."""
    return [*[K(nom, "cartes.ouvrir", ecran=i) for i, nom in CARTES], *actions(ici(s), s), K("Veille", "cartes.ouvrir", ecran="nuit")]


def theme(s):
    return THEMES.get((s.get("cartes") or {}).get("theme"), THEMES["prune"])


def dessin(s):
    """What each key shows: (label, ink, background, fonts, drawing, framed)."""
    t, la = theme(s), ici(s)
    police = POLICES[t["pixels"]]
    out = [(nom, t[i][1], t[i][0], police, i, i == la) for i, nom in CARTES]
    fond, encre = t["action"][:2]
    out += [(k["label"], encre, fond, police, None, False) if k else NOIR for k in actions(la, s)]
    return [*out, ("Veille", t["veille"][1], t["veille"][0], police, "veille", False)]


def styles(s, carte):
    """The colours of an exercise or of the alarm on the keys, from this card's: as deck.STYLES."""
    t = theme(s)
    fond, encre, clair = t[carte]
    return {"fg": encre, "bg": clair, "cur": (fond, encre), "act": encre, "act_bg": fond, "vide": (0, 0, 0), "font": POLICES[t["pixels"]]}


def image(ImageDraw, img, icone, encre, fond, cadre):
    """The card's drawing at the top of the key, and its frame when it is open."""
    d, (w, h) = ImageDraw.Draw(img), img.size
    if cadre:
        d.rounded_rectangle((1, 1, w - 2, h - 2), radius=10, outline=encre, width=3)
    lignes = ICONES[icone]
    n = max(1, round(w * .67) // len(lignes))
    cote = n * len(lignes)
    x0, y0 = (w - cote) // 2, max(2, round(h * .37) - cote // 2)
    second = tuple(round(a * .55 + b * .45) for a, b in zip(encre, fond))
    for y, ligne in enumerate(lignes):
        for x, c in enumerate(ligne):
            if c != " ":
                d.rectangle((x0 + x * n, y0 + y * n, x0 + x * n + n - 1, y0 + y * n + n - 1), fill=encre if c == "#" else second)
